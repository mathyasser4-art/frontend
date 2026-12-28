import { mergePlayers, updatePlayer } from './useHostBattle';

const player = (id, facts) => ({ student: { _id: id, userName: `Name ${id}` }, ...facts });

test('news that arrived in the meantime beat an older answer of the server', () => {
  const current = [player('a', { score: 4, liveAt: 200 }), player('b', { score: 1, liveAt: 50 })];
  const fromServer = [
    player('a', { score: 3 }),
    player('b', { score: 2 }),
    player('c', { score: 0 }),
  ];
  expect(mergePlayers(current, fromServer, 100).map((item) => item.score)).toEqual([4, 2, 0]);
});

test('changes one player and adds a new one', () => {
  const players = [player('a', { score: 1 })];
  expect(updatePlayer(players, 'a', { score: 2 })[0]).toMatchObject({
    score: 2,
    student: { userName: 'Name a' },
  });
  const more = updatePlayer(players, 'b', { student: { _id: 'b', userName: 'New' } });
  expect(more).toHaveLength(2);
  expect(more[1]).toMatchObject({ score: 0, totalAnswered: 0 });
});

test('ignores news about somebody nobody knows', () => {
  const players = [player('a', { score: 1 })];
  expect(updatePlayer(players, 'x', { score: 2 })).toBe(players);
});
