import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame, stepGame, placeBomb } from '../web/js/game.js';
import { LEVELS } from '../web/js/levels.js';
import { squirrelPose } from '../web/js/render.js';

test('벽을 밀 때와 멈췄을 때는 발을 디디고 이동 거리만 걸음에 더한다', () => {
  const g = createGame({ level: LEVELS[0] }), p = g.players[0];
  stepGame(g, 1 / 60, [{ dx: -1 }]);
  assert.equal(p.walkT, 0); assert.equal(p.moving, false);
  const x = p.x;
  stepGame(g, 1 / 60, [{ dx: 1 }]);
  assert.ok(squirrelPose(p, g.time).stride > 0);
  assert.ok(Math.abs(p.walkT - (p.x - x)) < 1e-9);
  stepGame(g, 1 / 60);
  assert.equal(squirrelPose(p, g.time).stride, 0);
});
test('폭탄 놓기 성공 시에만 손을 내밀고 실패 시 타이머를 연장하지 않는다', () => {
  const g = createGame({ level: LEVELS[0] }), p = g.players[0];
  assert.equal(placeBomb(g,p), true); assert.equal(squirrelPose(p, g.time).reach, 1);
  for (let i = 0; i < 20; i++) stepGame(g, 1 / 60);
  assert.equal(placeBomb(g,p), false); assert.equal(squirrelPose(p, g.time).reach, 0);
});
