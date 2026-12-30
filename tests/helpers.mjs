// 시험용 작은 판 만들기: 문자열 지도로 격자를 만든다. '#' 바위, '+' 덤불, '.' 바닥, '~' 물, '*' 수정, 'o' 버섯, 'b' 등돌, 'c' 우리, 'm' 진흙, 'i' 얼음
import { makeGrid, setCell, HARD, SOFT, WATER, CRYSTAL, SHROOM, BELL, CAGE, MUD, ICE } from '../web/js/grid.js';
export function gridFrom(rows) {
  const g = makeGrid(rows[0].length, rows.length);
  rows.forEach((r, y) => [...r].forEach((ch, x) => setCell(g, x, y, { '#': HARD, '+': SOFT, '~': WATER, '*': CRYSTAL, o: SHROOM, b: BELL, c: CAGE }[ch] || 0)));
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === 'm' || ch === 'i') g.ground[y * g.w + x] = ch === 'm' ? MUD : ICE; }));
  return g;
}
export function worldOf(grid, bombs = [], items = new Set()) {
  return { grid, bombAt: (x, y) => bombs.find((b) => !b.exploded && b.x === x && b.y === y) || null, itemAt: (x, y) => items.has(`${x},${y}`) };
}
export const bomb = (x, y, power = 1, fuse = 2.4) => ({ x, y, power, fuse, exploded: false, owner: 'p0', kind: 'a', px: x, py: y, roll: null, spin: 0, passers: new Set() });

// 규칙 시험용 판: 첫 판을 지도로 바꾸고 적을 치운다
import { createGame, stepGame } from '../web/js/game.js';
import { LEVELS } from '../web/js/levels.js';
export function gameFrom(rows, opts = {}) {
  const g = createGame({ mode: 'campaign', level: LEVELS[0], ...opts }); g.grid = gridFrom(rows); g.enemies = []; g.hidden.clear(); g.items.clear(); g.exit = { x: rows[0].length - 2, y: rows.length - 2, revealed: false, open: false }; g.goal = { type: 'boss', n: 0, need: 0, done: true }; g.vents = []; g.def = { ...LEVELS[0] }; return g;
}
export const run = (g, sec, input = null) => { const all = []; for (let i = 0; i < Math.round(sec * 60); i++) { stepGame(g, 1 / 60, [input || {}]); all.push(...g.events); if (input) input = { ...input, bomb: false, skill: false }; } return all; };
