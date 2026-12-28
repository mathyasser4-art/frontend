/**
 * Questions are stored as text. Sums come in two shapes: a table saved as JSON
 * ([{"op":"+","val":"5"}, …]) or one number per line. Both are shown as a
 * column with the signs under each other, the way they are done on an abacus.
 */
const SIGNED_NUMBER = /^([+\-−–×x*÷/]?)\s*(\d+(?:[.,]\d+)*)$/i;

const fromTable = (text) => {
  if (!text.startsWith('[')) return null;
  try {
    const rows = JSON.parse(text);
    if (!Array.isArray(rows) || rows.length === 0) return null;
    const sum = rows.map((row) => ({
      sign: String(row.op ?? row.OP ?? '').trim(),
      value: String(row.val ?? row.VAL ?? '').trim(),
    }));
    return sum.some((row) => row.value) ? sum : null;
  } catch (error) {
    return null;
  }
};

const fromLines = (text) => {
  const lines = text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  if (lines.length < 2) return null;
  const rows = lines.map((line) => SIGNED_NUMBER.exec(line));
  return rows.every(Boolean) ? rows.map(([, sign, value]) => ({ sign, value })) : null;
};

/** The rows of a sum, or null when the question is something else. */
export const parseSum = (question) => {
  const text = String(question ?? '').trim();
  const rows = fromTable(text) || fromLines(text);
  if (!rows) return null;
  // The first number needs no plus sign
  return rows.map(({ sign, value }, index) => ({
    sign: index === 0 && sign === '+' ? '' : sign || (index === 0 ? '' : '+'),
    value,
  }));
};

/** One line of plain text, for lists and reports: "8 − 5 + 2". */
export const questionLine = (question) => {
  const rows = parseSum(question);
  if (!rows) return String(question ?? '').replace(/\s+/g, ' ').trim();
  return rows
    .map(({ sign, value }, index) => (index === 0 ? `${sign}${value}` : `${sign} ${value}`))
    .join(' ');
};

/** Answers to picture questions are addresses of pictures. */
export const isPicture = (text) => /^(https?:\/\/|data:image\/)/.test(String(text ?? ''));
