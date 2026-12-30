import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, stepGame, placeBomb, FUSE, starsOf, SQUIRRELS } from '../web/js/game.js';
import { makeEnemy } from '../web/js/enemies.js';
import { getCell, SOFT, SHROOM, CAGE, FLOOR, key } from '../web/js/grid.js';
import { LEVELS } from '../web/js/levels.js';
import { gameFrom, run, bomb } from './helpers.mjs';

const LANE = ['###########', '#.........#', '###########'], OPEN = ['#########', '#.......#', '#.......#', '#.......#', '#########'];
test('놓은 도토리에서는 비켜날 수 있고, 벗어난 뒤 밀면 굴러간다', () => {
  const g = gameFrom(LANE), p = g.players[0]; p.x = 3; run(g, 1 / 60, { bomb: true }); assert.equal(g.bombs.length, 1); run(g, 0.4, { dx: -1, dy: 0 }); assert.ok(p.x < 2.1); const ev = run(g, 0.6, { dx: 1, dy: 0 }); assert.ok(ev.some((e) => e.type === 'kick')); assert.ok(g.bombs[0].x > 5);
});
test('구르는 도토리는 적을 어지럽게 하고 진흙에서 멈추고 물에 빠진다', () => {
  const g = gameFrom(LANE); g.players[0].x = 2; const e = makeEnemy('pine', 6, 1, g.rng); e.wake = 0; g.enemies.push(e); g.goal.done = false; g.bombs.push(bomb(3, 1, 1, 9)); const ev = run(g, 0.6, { dx: 1, dy: 0 }); assert.ok(ev.some((q) => q.type === 'bonk')); assert.ok(e.stun > 0);
  const m = gameFrom(['###########', '#....m....#', '###########']); m.players[0].x = 2; m.bombs.push(bomb(3, 1, 1, 9)); run(m, 0.12, { dx: 1, dy: 0 }); run(m, 0.6); assert.equal(m.bombs[0].x, 5);
  const w = gameFrom(['###########', '#....~....#', '###########']); w.players[0].x = 2; w.bombs.push(bomb(3, 1, 1, 9)); run(w, 0.12, { dx: 1, dy: 0 }); const sank = run(w, 0.6); assert.equal(w.bombs.length, 0); assert.ok(sank.some((q) => q.type === 'sink')); assert.ok(!sank.some((q) => q.type === 'boom'));
});
test('도화선이 다 타면 터지고 이어진 도토리와 버섯도 터진다. 버섯은 다시 난다', () => {
  const g = gameFrom(['###########', '#.....o...#', '###########']); g.players[0].x = 1; g.godMode = true; g.goal.done = false; g.enemies.push(Object.assign(makeEnemy('bossPine', 9, 1, g.rng), { wake: 999 })); g.bombs.push(bomb(3, 1, 1, FUSE), bomb(4, 1, 1, 9), bomb(5, 1, 1, 9)); let ev = run(g, FUSE - 0.1); assert.ok(!ev.some((e) => e.type === 'boom')); ev = run(g, 0.2); assert.equal(ev.find((e) => e.type === 'boom').chain, 4); assert.equal(getCell(g.grid, 6, 1), FLOOR); run(g, 10); assert.equal(getCell(g.grid, 6, 1), SHROOM);
});
test('맞으면 하트가 하나 줄고 잠깐 무적이며, 다 닳으면 쓰러진다', () => {
  const g = gameFrom(LANE), p = g.players[0]; g.goal.done = false; g.enemies.push(Object.assign(makeEnemy('bossPine', 9, 1, g.rng), { wake: 999 })); p.x = 3; assert.equal(p.hp, 3);
  for (let n = 1; n <= 3; n++) { g.bombs.push(bomb(3, 1, 1, 0.01)); run(g, 0.05); assert.equal(p.hp, 3 - n); g.bombs.push(bomb(3, 1, 1, 0.01)); if (p.alive) { run(g, 0.05); assert.equal(p.hp, 3 - n, '무적'); run(g, 2.4); } } assert.ok(!p.alive); assert.equal(p.why, 'fire'); run(g, 1.8); assert.equal(g.status, 'lost');
});
test('거듭 지면 하트가 늘고 적이 느려진다', () => { const a = createGame({ level: LEVELS[3] }), b = createGame({ level: LEVELS[3], ease: 2 }); assert.equal(a.players[0].hp, 3); assert.equal(b.players[0].hp, 5); assert.equal(b.ease, 2); });
test('재주 넷: 굴러 피하고, 바로 터뜨리고, 건너뛰고, 판다', () => {
  assert.equal(SQUIRRELS.length, 4); let g = gameFrom(LANE), p = g.players[0]; p.dir = 'right'; run(g, 0.35, { skill: true }); assert.ok(p.x > 3.5); assert.ok(p.cd > 3); assert.equal(run(g, 0.05, { skill: true }).filter((e) => e.type === 'skill').length, 0);
  g = gameFrom(LANE, { char: 1 }); g.players[0].x = 7; g.bombs.push(bomb(3, 1, 1, 2)); assert.ok(run(g, 0.05, { skill: true }).some((e) => e.type === 'boom'));
  g = gameFrom(['###########', '#.+.......#', '###########'], { char: 2 }); p = g.players[0]; p.dir = 'right'; run(g, 0.6, { skill: true }); assert.equal(p.x, 3); assert.equal(getCell(g.grid, 2, 1), SOFT);
  g = gameFrom(['#####', '#.+.#', '#+..#', '#####'], { char: 3 }); run(g, 0.05, { skill: true }); assert.equal(getCell(g.grid, 2, 1), FLOOR); assert.equal(getCell(g.grid, 1, 2), FLOOR);
});
test('미리 누른 도토리는 0.15초까지 기억한다', () => { const g = gameFrom(LANE), p = g.players[0]; g.flames.set(key(1, 1), { x: 1, y: 1, ttl: 0.08, owners: new Set(), hits: new Set() }); g.godMode = true; run(g, 1 / 60, { bomb: true }); assert.equal(g.bombs.length, 0); run(g, 0.12); assert.equal(g.bombs.length, 1); assert.ok(p.alive); });
test('할 일을 마치면 굴이 열리고 그리 가는 길의 덤불이 비켜 준다', () => {
  const g = gameFrom(['#########', '#..+.+..#', '#########']); g.goal = { type: 'clear', n: 0, need: 0, done: false }; run(g, 0.05); assert.ok(g.exit.open); assert.ok(!g.grid.cells.includes(SOFT)); run(g, 2.4, { dx: 1, dy: 0 }); assert.equal(g.status, 'won'); assert.equal(starsOf(g), 7);
});
test('할 일을 마친 뒤에는 버섯이 다시 나 굴을 막지 않는다', () => { const g = gameFrom(['#########', '#...o...#', '#########']); g.players[0].x = 1; g.goal = { type: 'clear', n: 0, need: 0, done: false }; g.enemies.push(Object.assign(makeEnemy('pine', 5, 1, g.rng), { wake: 99 })); g.bombs.push(bomb(3, 1, 1, 0.01)); run(g, 0.2); assert.ok(g.goal.done); run(g, 11); assert.equal(getCell(g.grid, 4, 1), FLOOR); });
test('등돌은 제한 시간 안에 모두 밝혀야 하고, 우리는 두 번 만에 열린다', () => {
  const g = gameFrom(['#########', '#..b.b..#', '#.......#', '#########']); g.godMode = true; g.bells = [{ x: 3, y: 1, t: 0 }, { x: 5, y: 1, t: 0 }]; g.goal = { type: 'bells', n: 0, need: 2, done: false }; g.bombs.push(bomb(3, 2, 1, 0.01)); run(g, 0.1); assert.equal(g.goal.n, 1); run(g, 13); assert.equal(g.goal.n, 0); g.bombs.push(bomb(3, 2, 1, 0.01), bomb(5, 2, 1, 1)); run(g, 1.2); assert.ok(g.goal.done);
  const c = gameFrom(['#######', '#..c..#', '#######']); c.godMode = true; c.cages = new Map([[key(3, 1), 2]]); c.goal = { type: 'cages', n: 0, need: 1, done: false }; c.bombs.push(bomb(2, 1, 1, 0.01)); run(c, 0.7); assert.equal(getCell(c.grid, 3, 1), CAGE); c.bombs.push(bomb(2, 1, 1, 0.01)); run(c, 0.1); assert.equal(c.babies.length, 1); assert.ok(c.goal.done);
});
test('여러 마리를 함께 잡으면 점수가 커진다', () => { const g = gameFrom(OPEN); g.godMode = true; for (const x of [3, 4]) g.enemies.push(Object.assign(makeEnemy('pine', x, 2, g.rng), { wake: 99 })); g.bombs.push(bomb(2, 2, 3, 0.01)); run(g, 0.1); assert.equal(g.score, 100 + 200); });
test('얼음에서 미끄러져도 불꽃으로 들어가지 않는다', () => { const g = gameFrom(['###########', '#iiiiiiiii#', '###########']), p = g.players[0]; g.goal.done = false; g.enemies.push(Object.assign(makeEnemy('bossPine', 9, 1, g.rng), { wake: 999 })); run(g, 0.3, { dx: 1, dy: 0 }); const x = p.x; run(g, 0.3); assert.ok(p.x > x + 0.2, '미끄러짐'); });
test('시간이 다 되면 진다', () => { const g = createGame({ level: LEVELS[0] }); g.timeLeft = 0.1; run(g, 2.2); assert.equal(g.status, 'lost'); assert.equal(g.players[0].why, 'time'); });
test('대전: 도화선이 다르고 마지막 1분에 바위가 조여 온다', () => { const g = createGame({ mode: 'versus', seed: 3, players: [{ kind: 'human' }, { kind: 'human' }] }); g.timeLeft = 60.1; const ev = []; for (let i = 0; i < 120; i++) { stepGame(g, 1 / 60, []); ev.push(...g.events); } assert.ok(ev.filter((e) => e.type === 'wall').length >= 3); assert.equal(g.players[0].alive, false); assert.equal(placeBomb(g, g.players[0]), false); });
