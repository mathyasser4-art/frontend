import { questionStats, reportRows, rightAnswerOf } from './questionStats';

const QUESTIONS = [
  { _id: 'q1', question: '1\n+1', typeOfAnswer: 'Essay', answer: ['2', 'two'] },
  { _id: 'q2', question: '9\n-4', typeOfAnswer: 'MCQ', correctAnswer: '5' },
  { _id: 'q3', question: 'Which?', typeOfAnswer: 'Graph', correctPicAnswer: 'https://x/a.png' },
];
const answer = (question, studentAnswer, isCorrect) => ({ question, studentAnswer, isCorrect });
const PLAYERS = [
  { answers: [answer('q1', '2', true), answer('q2', '13', false)] },
  { answers: [answer('q1', '2', true), answer('q2', '13', false)] },
  { answers: [answer('q1', '3', false), answer('q2', '5', true)] },
  { answers: [] },
];

test('knows the right answer of every kind of question', () => {
  expect(QUESTIONS.map(rightAnswerOf)).toEqual(['2 / two', '5', 'https://x/a.png']);
  expect(rightAnswerOf({ typeOfAnswer: 'Essay', answer: [], correctAnswer: '7' })).toBe('7');
});

test('shows a player what was right, wrong and left open', () => {
  const rows = reportRows(QUESTIONS, PLAYERS[0]);
  expect(rows.map((row) => row.state)).toEqual(['right', 'wrong', 'open']);
  expect(rows[1]).toMatchObject({
    number: 2,
    text: '9 - 4',
    studentAnswer: '13',
    rightAnswer: '5',
  });
});

test('lists the hardest question first, with the mistake most of them made', () => {
  const stats = questionStats(QUESTIONS, PLAYERS);
  expect(stats.map(({ number, percent }) => [number, percent])).toEqual([
    [3, 0],
    [2, 25],
    [1, 50],
  ]);
  expect(stats[1].commonMistake).toBe('13');
  // Made only once: no pattern
  expect(stats[2].commonMistake).toBeNull();
});

test('works before anybody has answered', () => {
  expect(questionStats(QUESTIONS, [])[0]).toMatchObject({ percent: 0, answered: 0 });
});
