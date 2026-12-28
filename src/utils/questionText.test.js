import {
  asColumn,
  getRowOp,
  getRowVal,
  parseGridRows,
  parseSum,
  questionLine,
  readableQuestion,
  withPlusSigns,
} from './questionText';

const TABLE = '[{"op":"+","val":"8"},{"op":"-","val":"5"},{"OP":"","VAL":"2"}]';

test('reads a sum from a table and from lines', () => {
  const sum = [
    { sign: '', value: '8' },
    { sign: '-', value: '5' },
    { sign: '+', value: '2' },
  ];
  expect(parseSum(TABLE)).toEqual(sum);
  expect(parseSum('8\n-5\n2')).toEqual(sum);
  expect(parseSum(' 8 \n\n - 5 \n +2 ')).toEqual(sum);
});

test('leaves everything else alone', () => {
  ['What is 3 + 4?', '12', '', null, undefined, '[1,2]', '[]', '[broken', 'one\ntwo'].forEach(
    (question) => expect(parseSum(question)).toBeNull(),
  );
});

test('writes a sum on one line for lists and reports', () => {
  expect(questionLine(TABLE)).toBe('8 - 5 + 2');
  expect(questionLine('A text\n  in two lines')).toBe('A text in two lines');
  expect(questionLine(null)).toBe('');
  expect(readableQuestion(TABLE)).toBe('8 - 5 + 2');
  expect(readableQuestion('A text\nin two lines')).toBe('A text\nin two lines');
});

test('gives the worksheet pages the rows as they are saved', () => {
  const rows = parseGridRows(TABLE);
  expect(rows.map(getRowOp)).toEqual(['+', '-', '+']);
  expect(rows.map(getRowVal)).toEqual(['8', '5', '2']);
  expect(parseGridRows('8\n-5')).toBeNull();
  expect(parseGridRows('[]')).toBeNull();
});

test('writes one number per line for the games', () => {
  expect(asColumn('8 - 5 + 2 = ?')).toBe('8\n-5\n+2');
  expect(asColumn(' 8 \n -5 ')).toBe('8\n-5');
  expect(asColumn('What is this?')).toBe('What is this?');
  expect(withPlusSigns('8\n-5\n٢')).toBe('+8\n-5\n+٢');
});
