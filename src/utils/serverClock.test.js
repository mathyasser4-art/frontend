import { createServerClock, formatClock, toMinutes } from './serverClock';

test('follows the time of the server, whatever the device says', () => {
  let device = 1000;
  const clock = createServerClock(() => device);
  // Asked at 1000, answered at 1200; in the middle the server had 61100
  clock.learn(61100, 1000, 1200);
  expect(clock.now()).toBe(61000);
  device = 2000;
  expect(clock.now()).toBe(62000);
});

test('believes the fastest answer most', () => {
  const clock = createServerClock(() => 0);
  clock.learn(5000, 0, 100);
  const exact = clock.now();
  clock.learn(5900, 0, 1000); // slow, half a second off
  expect(clock.now()).toBe(exact);
  clock.learn(5010, 0, 40); // even faster
  expect(clock.now()).toBe(4990);
});

test('learns again when somebody changed the clock of the device', () => {
  const clock = createServerClock(() => 0);
  clock.learn(5000, 0, 10);
  clock.learn(5000 + 60 * 60 * 1000, 0, 800);
  expect(clock.now()).toBe(5000 + 60 * 60 * 1000 - 400);
});

test('ignores an answer without a time', () => {
  const clock = createServerClock(() => 7);
  clock.learn(undefined, 0, 10);
  clock.learn('no date', 0, 10);
  expect(clock.now()).toBe(7);
});

test('writes times the way people read them', () => {
  expect([0, 9, 65, 3599, -3, null].map(formatClock)).toEqual([
    '00:00',
    '00:09',
    '01:05',
    '59:59',
    '00:00',
    '00:00',
  ]);
  expect([60, 90, 300].map(toMinutes)).toEqual([1, 1.5, 5]);
});
