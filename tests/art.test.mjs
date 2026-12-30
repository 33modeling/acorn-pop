// 그림 이름·용량·출처와 조작 도우미, 기록 옮기기, 끝없는 숲
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ART, SIZE } from '../web/js/art-map.js';
import { ENEMY_TYPES } from '../web/js/enemies.js';
import { ITEMS } from '../web/js/items.js';
import { WORLDS } from '../web/js/levels.js';
import { SQUIRRELS } from '../web/js/game.js';
import { stickDir } from '../web/js/input.js';
import { loadSave, SAVE_KEY, charOpen, easeOf, recordLoss, starCount } from '../web/js/save.js';
import { newRun, startWave, endWave, pickPower, POWERS, dayKey, daySeed } from '../web/js/endless.js';

test('쓰는 그림이 묶음 안에 모두 있고 용량이 작다', () => {
  const need = [...Object.keys(ENEMY_TYPES), ...Object.keys(ITEMS).map((k) => 'i_' + k), ...SQUIRRELS.flatMap((s, i) => ['sq' + i, 'roll' + i, 'lie' + i, 'i_k_' + s.skill]), ...WORLDS.flatMap((w) => ['g_', 'h_', 's_', 't_'].map((p) => p + w.id)), ...['a', 'thorn', 'honey', 'ember'].flatMap((k) => ['ac_' + k, 'ar_' + k]), 'f_fire', 'f_sweet', 'f_ember', ...POWERS.map((p) => p.icon)];
  for (const n of need) assert.ok(ART[n], n); for (const [n, [x, y, w, h, c, r]] of Object.entries(ART)) assert.ok(x + w * c <= SIZE[0] && y + h * r <= SIZE[1], n);
  for (const k in ENEMY_TYPES) assert.ok(ART[k][4] * ART[k][5] >= 4, `${k} 움직임`); assert.ok(fs.statSync('web/art/acorn.webp').size < 200e3); assert.match(fs.readFileSync('web/art/LICENSE.txt', 'utf8'), /CC0/);
});
test('손잡이: 조금 밀면 무시하고, 비스듬하면 가던 쪽을 지킨다', () => { assert.equal(stickDir(4, 3), null); assert.deepEqual(stickDir(30, 5), [1, 0]); assert.deepEqual(stickDir(20, 22, [1, 0]), [1, 0]); assert.deepEqual(stickDir(20, 22, [0, 1]), [0, 1]); assert.deepEqual(stickDir(10, 40, [1, 0]), [0, 1]); });
test('첫 판(2026-10)의 기록을 그대로 잇는다', () => {
  const old = { v: 1, unlocked: 15, cleared: { '1-1': true, '1-7': true, '2-7': true }, best: { '1-1': 4321 }, carry: { power: 4, bombs: 3, speed: 2, shield: 0 }, sound: false, touch: 'auto', vs: { p2: 'human', level: 3, p3: 'cpu', p4: 'none', rounds: 5 }, vsWins: [4, 2, 0, 0] }, s = loadSave({ getItem: (k) => (k === SAVE_KEY ? JSON.stringify(old) : null) });
  for (const k of ['unlocked', 'cleared', 'best', 'carry', 'sound', 'vs', 'vsWins']) assert.deepEqual(s[k], old[k]); assert.equal(starCount(s.stars['1-1']), 1); assert.ok(charOpen(s, 1) && charOpen(s, 2) && !charOpen(s, 3));
});
test('엉뚱한 기록도 고쳐 읽는다', () => { const s = loadSave({ getItem: () => JSON.stringify({ unlocked: 999, cleared: 3, stars: null, char: 3, endless: 'x', met: {} }) }); assert.equal(s.unlocked, 34); assert.equal(s.char, 0); assert.deepEqual(s.met, []); assert.equal(s.endless.wave, 0); });
test('두 번째 패배부터 응원한다', () => { let s = loadSave({ getItem: () => null }); s = recordLoss(s, '1-3'); assert.equal(easeOf(s, '1-3'), 0); s = recordLoss(s, '1-3'); assert.equal(easeOf(s, '1-3'), 1); });
test('끝없는 숲: 물결을 넘기면 힘 셋이 나오고, 저장한 뒤에도 같은 판이 나온다', () => {
  const run = newRun(5), g = startWave(run); g.score = 50; endWave(run, g); assert.equal(run.wave, 2); assert.equal(new Set(run.choices).size, 3); assert.equal(pickPower(run, '없는 힘'), false); const id = run.choices[0]; assert.ok(pickPower(run, id)); assert.equal(run.have[id], 1); const copy = JSON.parse(JSON.stringify(run)); assert.deepEqual([...startWave(copy).grid.cells], [...startWave(run).grid.cells]);
  assert.equal(daySeed('2026-12-30'), daySeed('2026-12-30')); assert.notEqual(daySeed('2026-12-30'), daySeed('2026-12-31')); assert.match(dayKey(), /^\d{4}-\d\d-\d\d$/);
});
