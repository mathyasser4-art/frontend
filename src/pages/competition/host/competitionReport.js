import { jsPDF } from 'jspdf';
import arabicFontUrl from '../../../fonts/Amiri-Regular.ttf';
import { answeredCount, formatElapsed } from '../../../utils/competitionRanking';
import { isPicture } from '../shared/questionText';
import { reportRows } from './questionStats';

/**
 * The competition as a PDF: the ranking on the first page, then a page for
 * every student with all questions.
 */

const MARGIN = 40;
const ROW = 20;
const COLORS = {
  dark: [30, 41, 59],
  purple: [124, 58, 237],
  text: [51, 65, 85],
  muted: [148, 163, 184],
  line: [226, 232, 240],
  band: [241, 245, 249],
  right: [5, 150, 105],
  wrong: [220, 38, 38],
  white: [255, 255, 255],
};

/** The built-in fonts of a PDF only know western letters. */
const needsArabicFont = (text) => /[^\u0020-\u00ff\u2013\u2014\u2018-\u201d\u2022]/.test(text);
// Signs the western fonts do not have
const plain = (text) => String(text ?? '').replace(/[−]/g, '-').replace(/[×]/g, 'x');

const toBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return window.btoa(binary);
};

const loadArabicFont = async () => {
  const response = await fetch(arabicFontUrl);
  if (!response.ok) throw new Error(`The font could not be loaded (${response.status})`);
  return toBase64(await response.arrayBuffer());
};

/** Draws texts and tables from top to bottom and starts a new page when one is full. */
const createPrinter = (doc) => {
  const width = doc.internal.pageSize.getWidth();
  const height = doc.internal.pageSize.getHeight();
  let y = MARGIN;

  const write = (text, x, top, { size = 10, bold = false, color = COLORS.text, room } = {}) => {
    let line = plain(text);
    const isArabic = needsArabicFont(line);
    doc.setFont(isArabic ? 'Amiri' : 'helvetica', !isArabic && bold ? 'bold' : 'normal');
    doc.setFontSize(isArabic ? size + 1 : size);
    doc.setTextColor(...color);
    if (room) {
      const full = line;
      while (line.length > 1 && doc.getTextWidth(line === full ? line : `${line}...`) > room) {
        line = line.slice(0, -1);
      }
      if (line !== full) line = `${line}...`;
    }
    doc.text(line, x, top);
  };

  const fill = (color, x, top, w, h) => {
    doc.setFillColor(...color);
    doc.rect(x, top, w, h, 'F');
  };

  return {
    get y() {
      return y;
    },
    set y(value) {
      y = value;
    },
    write,
    fill,
    width,
    newPage() {
      doc.addPage();
      y = MARGIN;
    },
    banner(title, subtitle, color) {
      fill(color, 0, 0, width, 84);
      write(title, MARGIN, 42, {
        size: 20,
        bold: true,
        color: COLORS.white,
        room: width - 2 * MARGIN,
      });
      write(subtitle, MARGIN, 64, { size: 11, color: COLORS.line, room: width - 2 * MARGIN });
      y = 112;
    },
    /** columns: [{ label, x, room }], rows: [[cell | { text, color, bold }]] */
    table(columns, rows) {
      const head = () => {
        fill(COLORS.band, MARGIN, y - 13, width - 2 * MARGIN, ROW);
        columns.forEach(({ label, x, room }) => write(label, x, y, { size: 9, bold: true, room }));
        y += ROW + 2;
      };
      head();
      rows.forEach((cells) => {
        if (y > height - MARGIN) {
          doc.addPage();
          y = MARGIN + 10;
          head();
        }
        cells.forEach((cell, index) => {
          const { x, room } = columns[index];
          const { text, ...style } = typeof cell === 'object' ? cell : { text: cell };
          write(text, x, y, { size: 9.5, room, ...style });
        });
        doc.setDrawColor(...COLORS.line);
        doc.setLineWidth(0.5);
        doc.line(MARGIN, y + 7, width - MARGIN, y + 7);
        y += ROW;
      });
      y += 10;
    },
  };
};

const standings = (print, { competition, players, t }) => {
  const { questionsCount, startedAt } = competition;
  print.banner('ABACUS HEROES', competition.title, COLORS.dark);
  const facts = [
    new Date(startedAt || competition.createdAt).toLocaleString(),
    t('battle.host.players', { count: players.length }),
    t('battle.questionsCount', { count: questionsCount }),
  ];
  print.write(facts[0], MARGIN, print.y, { size: 10 });
  print.write(facts[1], MARGIN + 190, print.y, { size: 10 });
  print.write(facts[2], MARGIN + 320, print.y, { size: 10 });
  print.y += 34;
  print.write(t('battle.leaderboard'), MARGIN, print.y, {
    size: 14,
    bold: true,
    color: COLORS.purple,
  });
  print.y += 26;
  print.table(
    [
      { label: t('battle.rank'), x: 48, room: 36 },
      { label: t('battle.player'), x: 92, room: 180 },
      { label: t('battle.correct'), x: 284, room: 54 },
      { label: t('battle.wrongCount'), x: 344, room: 50 },
      { label: t('battle.host.accuracy'), x: 400, room: 60 },
      { label: t('battle.time'), x: 466, room: 86 },
    ],
    players.map((player) => [
      { text: `#${player.displayRank}`, bold: true },
      player.student?.userName,
      { text: `${player.score} / ${questionsCount}`, color: COLORS.right },
      { text: player.wrongAnswers || 0, color: COLORS.wrong },
      `${questionsCount ? Math.round((player.score / questionsCount) * 100) : 0}%`,
      formatElapsed(player.finishedAt, startedAt),
    ]),
  );
};

const studentPage = (print, { competition, player, t }) => {
  const { questions, questionsCount, startedAt } = competition;
  const shown = (value) => {
    if (!value) return '-';
    return isPicture(value) ? t('battle.pictureAnswer') : value;
  };
  print.newPage();
  print.banner(player.student?.userName, `#${player.displayRank} · ${competition.title}`, COLORS.purple);
  [
    [t('battle.correct'), player.score, COLORS.right],
    [t('battle.wrongCount'), player.wrongAnswers || 0, COLORS.wrong],
    [t('battle.unanswered'), Math.max(0, questionsCount - answeredCount(player)), COLORS.muted],
    [t('battle.time'), formatElapsed(player.finishedAt, startedAt), COLORS.dark],
  ].forEach(([label, value, color], index) => {
    const x = MARGIN + index * 128;
    print.write(label, x, print.y, { size: 9 });
    print.write(value, x, print.y + 18, { size: 14, bold: true, color });
  });
  print.y += 52;
  print.table(
    [
      { label: '#', x: 48, room: 22 },
      { label: t('battle.question'), x: 76, room: 236 },
      { label: t('battle.host.studentAnswer'), x: 322, room: 104 },
      { label: t('battle.rightAnswer'), x: 436, room: 112 },
    ],
    reportRows(questions, player).map((row) => [
      { text: row.number, bold: true },
      row.text || t('battle.pictureQuestion'),
      {
        text: shown(row.studentAnswer),
        bold: true,
        color: { right: COLORS.right, wrong: COLORS.wrong, open: COLORS.muted }[row.state],
      },
      shown(row.rightAnswer),
    ]),
  );
};

/** Builds the document. Separate from saving, so it can be tested. */
export const buildCompetitionReport = ({ competition, players, t, arabicFont }) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  if (arabicFont) {
    doc.addFileToVFS('Amiri-Regular.ttf', arabicFont);
    doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
  }
  const print = createPrinter(doc);
  standings(print, { competition, players, t });
  players.forEach((player) => studentPage(print, { competition, player, t }));
  return doc;
};

const fileName = (title) =>
  `${title.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '') || 'competition'}.pdf`;

export const exportCompetitionReport = async ({ competition, players, t }) => {
  const arabicFont = await loadArabicFont();
  buildCompetitionReport({ competition, players, t, arabicFont }).save(fileName(competition.title));
};
