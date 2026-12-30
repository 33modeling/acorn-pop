import test from 'node:test';
import assert from 'node:assert/strict';
import { makeEnemy, ENEMY_TYPES } from '../web/js/enemies.js';
import { getCell, FLOOR, SOFT, WATER } from '../web/js/grid.js';
import { makeRng } from '../web/js/rng.js';
import { gameFrom, run, bomb } from './helpers.mjs';

const ROOM = ['###########', '#.........#', '#.#.#.#.#.#', '#.........#', '#.#.#.#.#.#', '#.........#', '###########'];
const LANE = ['###########', '#.........#', '###########'];
function put(g, type, x, y, more = {}) { const e = Object.assign(makeEnemy(type, x, y, makeRng(3)), more); g.enemies.push(e); return e; }
const away = (g, x = 1, y = 1) => { g.players[0].x = x; g.players[0].y = y; g.goal.done = true; g.godMode = true; };

test('적은 막힌 칸에 들어가지 않고 칸 가운데 길을 따라 움직인다', () => {
  for (const type of Object.keys(ENEMY_TYPES)) {
    const g = gameFrom(['###########', '#....+....#', '#.#.#.#.#.#', '#..~...+..#', '#.#.#.#.#.#', '#.........#', '###########']); away(g); const e = put(g, type, 7, 5); g.bombs.push(bomb(3, 5, 1, 99));
    let moved = 0, px = e.x, py = e.y; for (let i = 0; i < 900 && e.alive; i++) {
      run(g, 1 / 60); if (!e.alive) break; moved += Math.abs(e.x - px) + Math.abs(e.y - py); px = e.x; py = e.y; if (e.air > 0 || e.under > 0) continue;
      const c = getCell(g.grid, Math.round(e.x), Math.round(e.y)); if (!e.fly) assert.ok(c === FLOOR || c === SOFT || (e.ghost && c === WATER), `${type} 칸 ${c}`);
      assert.ok(Math.abs(e.x - Math.round(e.x)) < 1e-6 || Math.abs(e.y - Math.round(e.y)) < 1e-6 || e.fly, `${type} 두 축`);
    }
    if (type !== 'slime') assert.ok(moved > 3, `${type} 움직인 거리 ${moved}`);
  }
});
test('통통개구리는 도토리를 뛰어넘는다', () => {
  const g = gameFrom(LANE); away(g, 1, 1); const e = put(g, 'frog', 3, 1); g.bombs.push(bomb(5, 1, 1, 99)); let over = false; for (let i = 0; i < 1200 && !over; i++) { run(g, 1 / 60); over = e.x > 5.5; } assert.ok(over);
});
test('먹보는 도토리를 삼키고 부풀어 터진다', () => {
  const g = gameFrom(LANE); away(g); const e = put(g, 'slime', 6, 1); g.bombs.push(bomb(4, 1, 1, 99)); const ev = run(g, 6); assert.ok(ev.some((q) => q.type === 'eat')); assert.ok(!e.alive); assert.ok(ev.some((q) => q.type === 'boom')); assert.equal(g.bombs.length, 0);
});
test('도둑까치는 아이템을 훔치고, 물리치면 떨어뜨린다', () => {
  const g = gameFrom(ROOM); away(g); g.items.set(7 + 5 * 64, 'fire'); const e = put(g, 'crow', 5, 5); run(g, 3); assert.equal(e.loot, 'fire'); g.bombs.push(bomb(Math.round(e.x), Math.round(e.y), 3, 0.01)); const ev = run(g, 0.3); assert.ok(!e.alive, '맞지 않음'); assert.ok(ev.some((q) => q.type === 'kill')); assert.ok([...g.items.values()].includes('fire'));
});
test('거북은 껍데기에 숨고, 차면 굴러가 다른 적을 쓰러뜨린다', () => {
  const g = gameFrom(LANE); const e = put(g, 'turtle', 4, 1), f = put(g, 'pine', 8, 1, { wake: 99 }); e.wake = 99; g.bombs.push(bomb(4, 1, 1, 0.01)); g.players[0].x = 1; run(g, 0.7); assert.ok(e.alive && e.shell > 0); e.wake = 0; g.players[0].x = 1; g.players[0].hp = 3; const ev = run(g, 1.5, { dx: 1, dy: 0 }); assert.ok(!f.alive, '솔방울이가 남음'); assert.ok(ev.some((q) => q.type === 'kill' && q.enemy === 'pine' && q.mult > 1)); assert.equal(g.players[0].hurts, 0);
});
test('딱정이는 등을 닫으면 불꽃을 막는다', () => {
  const g = gameFrom(LANE); away(g); const e = put(g, 'beetle', 6, 1, { curl: 1 }); g.bombs.push(bomb(5, 1, 2, 0.01)); const ev = run(g, 0.3); assert.ok(e.alive); assert.ok(ev.some((q) => q.type === 'tink'));
});
test('여우불은 예고한 뒤 돌진하고 벽에 박으면 어지럽다', () => {
  const g = gameFrom(LANE); g.godMode = true; g.goal.done = false; g.goal.type = 'boss'; g.enemies = []; const e = put(g, 'fox', 7, 1, { t: 9 }); const ev = run(g, 2.4).map((q) => q.type); assert.ok(ev.indexOf('tell') >= 0 && ev.indexOf('dash') > ev.indexOf('tell') && ev.indexOf('bonk') > ev.indexOf('dash'), ev.join()); assert.ok(e.alive);
});
test('두더지는 흙으로 알리고 솟는다', () => {
  const g = gameFrom(ROOM); g.godMode = true; const e = put(g, 'mole', 7, 5, { t: 9 }); run(g, 0.4); assert.ok(e.under > 0); const m = g.marks.find((q) => q.kind === 'dirt'); assert.ok(m); run(g, 1.7); assert.ok(e.under <= 0 && Math.abs(e.x - m.x) + Math.abs(e.y - m.y) < 1.5);
});
test('대장 다섯은 큰 공격 전에 예고하고, 공격 뒤에 빈틈이 있다', () => {
  for (const [type, sign, more] of [['bossPine', 'tell', { t: 9 }], ['bossToad', 'jump', { t: 9 }], ['bossBat', 'cry', { t: 9, n: 1 }], ['bossBear', 'cry', { t: 9 }], ['bossDragon', 'cry', { t: 9 }]]) {
    const g = gameFrom(ROOM); g.godMode = true; const e = put(g, type, 5, 1, more), ev = []; let stun = false, warned = 9; for (let i = 0; i < 300; i++) { ev.push(...run(g, 1 / 60).map((q) => q.type)); if (g.marks.length) warned = Math.min(warned, Math.max(...g.marks.map((m) => m.dur))); stun ||= e.stun > 0; } assert.ok(ev.includes(sign), `${type} ${[...new Set(ev)]}`); assert.ok(stun, `${type} 빈틈`); assert.ok(warned >= 0.55 && warned < 9, `${type} 예고 ${warned}`);
  }
});
test('용이 놓은 불씨는 차면 내 것이 되어 용을 다치게 한다', () => {
  const g = gameFrom(LANE); g.goal.done = false; const e = put(g, 'bossDragon', 8, 1, { wake: 99 }); g.bombs.push({ ...bomb(3, 1, 2, 1.4), owner: e.id, kind: 'ember' }); g.players[0].x = 1; const hp = e.hp; run(g, 0.9, { dx: 1, dy: 0 }); assert.equal(g.bombs[0]?.owner, 'p0'); g.players[0].x = 1; run(g, 1); assert.equal(e.hp, hp - 1);
});
