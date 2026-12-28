import { formatRaceTime, isRight, makeProblem, mixOptions } from './problems';

const choice = {
  _id: 'q',
  question: '8\n-5',
  typeOfAnswer: 'MCQ',
  correctAnswer: '3',
  wrongAnswer: ['2', '3', '4', '5'],
};

test('a sum becomes rows, and the right answer is among the choices', () => {
  const problem = makeProblem(choice);
  expect(problem.rows).toHaveLength(2);
  expect([...problem.options].sort()).toEqual(['2', '3', '4', '5']);
  expect(problem.options[problem.rightPlace]).toBe('3');
  expect(isRight(problem, ' 3 ')).toBe(true);
  expect(isRight(problem, '2')).toBe(false);
});

test('the right answer is never twice in the same place', () => {
  let place = -1;
  for (let i = 0; i < 200; i++) {
    const problem = makeProblem(choice, place);
    expect(problem.rightPlace).not.toBe(place);
    place = problem.rightPlace;
  }
  expect(mixOptions(['only'], 'only', 0)).toEqual(['only']);
});

test('typed answers may use Arabic digits, spaces and any letter case', () => {
  const problem = makeProblem({ typeOfAnswer: 'Essay', answer: ['15', 'Ten five'] });
  ['15', '١٥', ' 1 5 ', 'TEN five'].forEach((given) => expect(isRight(problem, given)).toBe(true));
  ['', '  ', '51', undefined].forEach((given) => expect(isRight(problem, given)).toBe(false));
});

test('writes race times', () => {
  expect([2140, 59940, 59960, 65300].map(formatRaceTime)).toEqual([
    '2.1s',
    '59.9s',
    '1:00.0',
    '1:05.3',
  ]);
});
