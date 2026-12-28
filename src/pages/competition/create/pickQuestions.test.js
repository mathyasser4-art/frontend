import { MAX_QUESTIONS, pickQuestions, sizesFor } from './pickQuestions';

const questions = Array.from({ length: 12 }, (_, i) => i);

test('offers round numbers and "all"', () => {
  expect(sizesFor(12)).toEqual([5, 10, 12]);
  expect(sizesFor(10)).toEqual([5, 10]);
  expect(sizesFor(3)).toEqual([3]);
  expect(sizesFor(0)).toEqual([]);
  expect(sizesFor(1000).pop()).toBe(MAX_QUESTIONS);
});

test('picks different questions, in the order of the worksheet', () => {
  const picked = pickQuestions(questions, 5);
  expect(new Set(picked).size).toBe(5);
  expect([...picked].sort((a, b) => a - b)).toEqual(picked);
});

test('takes all when there are not more', () => {
  expect(pickQuestions(questions, 12)).toEqual(questions);
  expect(pickQuestions(questions, 50)).toEqual(questions);
});

test('gives every question the same chance', () => {
  const times = questions.map(() => 0);
  for (let i = 0; i < 6000; i++) pickQuestions(questions, 6).forEach((q) => (times[q] += 1));
  times.forEach((count) => expect(Math.abs(count - 3000)).toBeLessThan(300));
});
