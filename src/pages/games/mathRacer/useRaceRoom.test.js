import { mergeRoster, packQuestions, rankRacers } from './useRaceRoom';

const racer = (id, facts) => ({ id, isInRace: true, finishedMs: null, distance: 0, ...facts });
const ids = (racers) => racers.map(({ id }) => id).join(' ');

test('finished racers come first, by time, then the others by their way', () => {
  expect(
    ids(
      rankRacers([
        racer('far', { distance: 80 }),
        racer('second', { finishedMs: 9000, distance: 100 }),
        racer('near', { distance: 20 }),
        racer('first', { finishedMs: 7000, distance: 100 }),
        racer('watching', { isSpectator: true }),
        racer('late', { isInRace: false }),
      ]),
    ),
  ).toBe('first second far near');
});

test('an older list of the host does not push anybody back', () => {
  const known = [racer('a', { distance: 50, score: 5 }), racer('b', { distance: 10 })];
  const roster = [racer('a', { distance: 30, score: 3 }), racer('b', { distance: 20 }), racer('c')];
  expect(mergeRoster(known, roster).map(({ distance }) => distance)).toEqual([50, 20, 0]);
});

test('sends only the needed parts of the questions, and only what fits', () => {
  const questions = Array.from({ length: 30 }, (_, i) => ({
    _id: `q${i}`,
    question: 'x'.repeat(5000),
    createdBy: 'secret',
  }));
  const packed = packQuestions(questions, 20);
  expect(packed.length).toBeGreaterThan(5);
  expect(packed.length).toBeLessThan(10);
  expect(JSON.stringify(packed).length).toBeLessThan(50 * 1024);
  expect(packed[0]).not.toHaveProperty('createdBy');
  expect(packQuestions(questions.slice(0, 3), 2)).toHaveLength(2);
  expect(packQuestions(null, 5)).toEqual([]);
});
