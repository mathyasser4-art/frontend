import { answeredCount, formatElapsed } from '../../../utils/competitionRanking';
import { COLORS, MARGIN, createPdf, fileName, loadArabicFont } from '../../../utils/pdfPrinter';
import { isPicture } from '../../../utils/questionText';
import { reportRows } from './questionStats';

/**
 * The competition as a PDF: the ranking on the first page, then a page for
 * every student with all questions.
 */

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
  print.banner(
    player.student?.userName,
    `#${player.displayRank} · ${competition.title}`,
    COLORS.purple,
  );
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
  const { doc, print } = createPdf(arabicFont);
  standings(print, { competition, players, t });
  players.forEach((player) => studentPage(print, { competition, player, t }));
  return doc;
};

export const exportCompetitionReport = async ({ competition, players, t }) => {
  const arabicFont = await loadArabicFont();
  buildCompetitionReport({ competition, players, t, arabicFont }).save(
    fileName(competition.title, 'pdf'),
  );
};
