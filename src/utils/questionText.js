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
  if (!rows)
    return String(question ?? '')
      .replace(/\s+/g, ' ')
      .trim();
  return rows
    .map(({ sign, value }, index) => (index === 0 ? `${sign}${value}` : `${sign} ${value}`))
    .join(' ');
};

/** Answers to picture questions are addresses of pictures. */
export const isPicture = (text) => /^(https?:\/\/|data:image\/)/.test(String(text ?? ''));

/** A sum on one line, everything else just as it was written. */
export const readableQuestion = (question) =>
  parseSum(question) ? questionLine(question) : String(question ?? '');

// --- Used by the worksheet pages and games, which draw the rows themselves -----------

/** The rows of a sum that is stored as a table, or null. */
export const parseGridRows = (question) => {
  const text = String(question ?? '').trim();
  if (!text.startsWith('[')) return null;
  try {
    const rows = JSON.parse(text);
    const first = Array.isArray(rows) ? rows[0] : null;
    return first && ['op', 'OP', 'val', 'VAL'].some((key) => first[key] !== undefined)
      ? rows
      : null;
  } catch (error) {
    return null;
  }
};

export const getRowOp = (row) => {
  const sign = row.op ?? row.OP ?? '';
  return sign.trim() === '' ? '+' : sign;
};
export const getRowVal = (row) => row.val ?? row.VAL ?? '';

const PLAIN_NUMBER = /^[\d٠-٩]+(?:[.,][\d٠-٩]+)?$/;

/** Lines with only a number get a plus sign in front. */
export const withPlusSigns = (question) => {
  const text = String(question ?? '');
  if (text.trim().startsWith('[')) return text;
  return text
    .split('\n')
    .map((line) => (PLAIN_NUMBER.test(line.trim()) ? `+${line.trim()}` : line))
    .join('\n');
};

/** "8 - 5 + 2 = ?" with every number on a line of its own. */
export const asColumn = (question) => {
  const text = String(question ?? '').trim();
  if (text.startsWith('[')) return text;
  if (text.includes('\n')) {
    return text
      .split('\n')
      .map((line) => line.trim())
      .join('\n');
  }
  const parts = text
    .replace(/=\s*\?$/, '')
    .trim()
    .split(/\s+/);
  if (parts.length < 3 || !parts.some((part) => part === '+' || part === '-')) return text;

  const lines = [];
  let sign = '+';
  parts.forEach((part) => {
    if (part === '+' || part === '-') sign = part;
    else if (Number.isNaN(Number(part)) && !/^[\d٠-٩]+$/.test(part)) lines.push(part);
    else lines.push(`${sign === '-' ? '-' : lines.length ? '+' : ''}${part}`);
  });
  return lines.length > 1 ? lines.join('\n') : text;
};
