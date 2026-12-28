import { HEIGHT, MAX_TANKS, WIDTH, createArena } from './arena';

const STILL = { way: { x: 0, y: 0 } };
const people = (count) =>
  Array.from({ length: count }, (_, i) => ({ id: `p${i}`, name: `P${i}`, color: '#fff' }));

/** Lets the battle run for some seconds. */
const run = (arena, seconds, input = STILL) => {
  for (let i = 0; i < seconds * 60; i++) arena.step(1000 / 60, input);
};

test('tanks stay on the field and out of the walls', () => {
  const arena = createArena({ tanks: people(1), myId: 'p0' });
  run(arena, 20, { way: { x: -1, y: -1 } });
  expect(arena.me.x).toBeGreaterThan(0);
  expect(arena.me.y).toBeGreaterThan(0);
  run(arena, 20, { way: { x: 1, y: 1 } });
  expect(arena.me.x).toBeLessThan(WIDTH);
  expect(arena.me.y).toBeLessThan(HEIGHT);
});

test('is as fast on every screen', () => {
  const at60 = createArena({ tanks: people(1), myId: 'p0' });
  const at30 = createArena({ tanks: people(1), myId: 'p0' });
  for (let i = 0; i < 60; i++) at60.step(1000 / 60, { way: { x: 1, y: 0 } });
  for (let i = 0; i < 30; i++) at30.step(1000 / 30, { way: { x: 1, y: 0 } });
  expect(at30.me.x).toBeCloseTo(at60.me.x, 3);
});

test('everybody decides over hits on the own tank only', () => {
  const events = [];
  const arena = createArena({
    tanks: people(2),
    myId: 'p0',
    onEvent: (event, data) => events.push([event, data]),
  });
  const { me } = arena;
  const [, other] = arena.tanks;
  arena.addBullet({ id: 'p1', x: me.x + 60, y: me.y, angle: Math.PI });
  arena.addBullet({ id: 'p0', x: other.x - 60, y: other.y, angle: 0 });
  run(arena, 0.5);
  expect(me.health).toBe(75);
  expect(other.health).toBe(100);
  expect(events).toEqual([['hurt', { id: 'p0' }]]);
});

test('a shield stops bullets for a while', () => {
  const arena = createArena({ tanks: people(2), myId: 'p0' });
  const hitMe = () => {
    arena.addBullet({ id: 'p1', x: arena.me.x + 60, y: arena.me.y, angle: Math.PI });
    run(arena, 0.3);
  };
  arena.shield();
  hitMe();
  expect(arena.me.health).toBe(100);
  run(arena, 5);
  hitMe();
  expect(arena.me.health).toBe(75);
});

test('the last one out comes before the first one', () => {
  const arena = createArena({ tanks: people(6), myId: 'p0' });
  expect(arena.tanks).toHaveLength(MAX_TANKS);
  arena.defeat('p2');
  arena.defeat('p2');
  arena.defeat('p1');
  expect(arena.isOver()).toBe(false);
  arena.defeat('p0');
  expect(arena.isOver()).toBe(true);
  expect(arena.ranking().map((tank) => tank.id)).toEqual(['p3', 'p0', 'p1', 'p2']);
});
