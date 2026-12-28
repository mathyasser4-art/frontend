import { parseSum } from '../../competition/shared/questionText';

const same = (a, b) => String(a ?? '').trim() === String(b ?? '').trim();

const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const tidy = (text) =>
  String(text ?? '')
    .replace(/[٠-٩]/g, (digit) => ARABIC_DIGITS.indexOf(digit))
    .replace(/\s+/g, '')
    .toLowerCase();

/** The possible answers in a new order, the right one not in the same place as last time. */
export const mixOptions = (options, rightAnswer, lastPlace, random = Math.random) => {
  const mixed = options
    .map((option) => ({ option, draw: random() }))
    .sort((a, b) => a.draw - b.draw)
    .map(({ option }) => option);
  const place = mixed.findIndex((option) => same(option, rightAnswer));
  if (place !== -1 && place === lastPlace && mixed.length > 1) {
    const other = (place + 1) % mixed.length;
    [mixed[place], mixed[other]] = [mixed[other], mixed[place]];
  }
  return mixed;
};

/** What the racer sees for a question, and the answers that count as right. */
export const makeProblem = (question, lastPlace = -1) => {
  const type = question.typeOfAnswer;
  const answers =
    type === 'Essay'
      ? [question.answer, question.correctAnswer].flat().filter(Boolean)
      : [type === 'Graph' ? question.correctPicAnswer : question.correctAnswer];
  const options = (type === 'Graph' ? question.wrongPicAnswer : question.wrongAnswer) || [];
  const mixed = type === 'Essay' ? [] : mixOptions(options, answers[0], lastPlace);
  return {
    id: question._id,
    type,
    rows: parseSum(question.question),
    text: question.question || '',
    picture: question.questionPic || '',
    options: mixed,
    answers,
    rightPlace: mixed.findIndex((option) => same(option, answers[0])),
  };
};

export const isRight = (problem, given) =>
  problem.type === 'Essay'
    ? tidy(given) !== '' && problem.answers.some((answer) => tidy(answer) === tidy(given))
    : problem.answers.some((answer) => same(answer, given));

/** "1:05.3" for results. */
export const formatRaceTime = (ms) => {
  const tenths = Math.round(ms / 100);
  const minutes = Math.floor(tenths / 600);
  const seconds = ((tenths % 600) / 10).toFixed(1);
  return minutes > 0 ? `${minutes}:${seconds.padStart(4, '0')}` : `${seconds}s`;
};
