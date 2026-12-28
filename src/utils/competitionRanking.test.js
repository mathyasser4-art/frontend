import {
  formatElapsed,
  getsCertificate,
  podiumOf,
  rankPlayers,
} from './competitionRanking';

const player = (name, facts) => ({ name, ...facts });
const names = (players) => players.map(({ name }) => name).join(' ');

test('ranks by right answers, then by time', () => {
  const ranked = rankPlayers([
    player('slow', { score: 5, finishedAt: '2026-01-01T10:02:00Z' }),
    player('fast', { score: 5, finishedAt: '2026-01-01T10:01:00Z' }),
    player('best', { score: 6 }),
    player('open', { score: 5 }),
  ]);
  expect(names(ranked)).toBe('best fast slow open');
  expect(ranked.map((item) => item.displayRank)).toEqual([1, 2, 3, 4]);
});

test('decides ties by fewer mistakes, more answers, then who was there first', () => {
  const same = { score: 3 };
  expect(
    names(
      rankPlayers([
        player('late', { ...same, wrongAnswers: 1, totalAnswered: 4, joinedAt: '2026-01-02' }),
        player('early', { ...same, wrongAnswers: 1, totalAnswered: 4, joinedAt: '2026-01-01' }),
        player('more', { ...same, wrongAnswers: 1, totalAnswered: 5 }),
        player('clean', { ...same, wrongAnswers: 0, totalAnswered: 3 }),
      ]),
    ),
  ).toBe('clean more early late');
});

test('uses the places of the server once it is over', () => {
  const players = [player('b', { score: 9, finalRank: 2 }), player('a', { score: 1, rank: 1 })];
  expect(names(rankPlayers(players, true))).toBe('a b');
  expect(names(rankPlayers(players, false))).toBe('b a');
});

test('only players with points get on the podium and get a certificate', () => {
  const ranked = rankPlayers([
    player('one', { score: 4 }),
    player('two', { score: 1 }),
    player('none', { score: 0 }),
  ]);
  expect(names(podiumOf(ranked))).toBe('one two');
  expect(ranked.map(getsCertificate)).toEqual([true, true, false]);
  expect(getsCertificate({ score: 5, displayRank: 11 })).toBe(false);
});

test('shows how long somebody needed', () => {
  const start = '2026-01-01T10:00:00.000Z';
  expect(formatElapsed('2026-01-01T10:00:05.320Z', start)).toBe('5s 320ms');
  expect(formatElapsed('2026-01-01T10:01:05.320Z', start)).toBe('1min 5s 320ms');
  expect(formatElapsed(null, start)).toBe('—');
  expect(formatElapsed('2026-01-01T09:00:00Z', start)).toBe('—');
});

test('copes with missing players', () => {
  expect(rankPlayers(null)).toEqual([]);
  expect(rankPlayers([undefined, player('a', {})])).toHaveLength(1);
});
