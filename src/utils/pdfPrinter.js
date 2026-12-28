import { jsPDF } from 'jspdf';
import arabicFontUrl from '../fonts/Amiri-Regular.ttf';

/**
 * Makes simple reports as PDF: a coloured banner, texts and tables that go on
 * over several pages. Arabic is written with a font of its own, because the
 * fonts built into every PDF reader only know western letters.
 */

export const MARGIN = 40;
const ROW = 20;
export const COLORS = {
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
/** Without pictures like 🏆 and with simple signs: no font in the document has the others. */
const plain = (text) =>
  String(text ?? '')
    .replace(/\p{Extended_Pictographic}|\u200d|\ufe0f/gu, '')
    .replace(/−/g, '-')
    .replace(/×/g, 'x')
    .trim();

const toBase64 = (buffer) => {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return window.btoa(binary);
};

export const loadArabicFont = async () => {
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

/** A new A4 document, ready to write on. */
export const createPdf = (arabicFont) => {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  if (arabicFont) {
    doc.addFileToVFS('Amiri-Regular.ttf', arabicFont);
    doc.addFont('Amiri-Regular.ttf', 'Amiri', 'normal');
  }
  return { doc, print: createPrinter(doc) };
};

/** A title as a file name that every system accepts. */
export const fileName = (title, ending) =>
  `${title.replace(/[\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '') || 'report'}.${ending}`;
