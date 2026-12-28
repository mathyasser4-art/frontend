import { countdownStep } from './countdownStep';

test('counts 3, 2, 1, go', () => {
  expect([3600, 2700, 2600, 1601, 1600, 700, 600, 100, 0, -50].map(countdownStep)).toEqual([
    3, 3, 2, 2, 1, 1, 0, 0, 0, 0,
  ]);
});
