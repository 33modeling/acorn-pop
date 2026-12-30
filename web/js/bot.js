// 컴퓨터 상대(대전)와 시험용 자동 플레이어.
// 1) 곧 탈 칸이면 가장 가까운 안전한 칸으로(막혔으면 재주) 2) 놓고도 피할 곳이 있으면 놓기 3) 목표 쪽으로 안전한 칸만 밟기
import { getCell, bfs, FLOOR, SOFT, CAGE, DIRS, key, unkey } from './grid.js';
import { reachOf, dangerMap } from './blast.js';
import { moveSpeed } from './items.js';
import { dangerOf, worldView, liveBombsOf, SQUIRRELS, FUSE } from './game.js';
import { touchable, ENEMY_TYPES } from './enemies.js';

const cellOf = (e) => ({ x: Math.round(e.x), y: Math.round(e.y) });
// 칸에 닿는 때보다 그 칸이 늦게 탈 때만 들어간다
function search(game, v, me, danger, speed, avoid) {
  const g = game.grid, w = g.w, dist = new Int16Array(w * g.h).fill(-1), parent = new Int16Array(w * g.h).fill(-1), q = [me.x, me.y]; dist[me.y * w + me.x] = 0;
  for (let i = 0; i < q.length; i += 2) {
    const x = q[i], y = q[i + 1], d = dist[y * w + x];
    for (const D of DIRS) {
      const nx = x + D.dx, ny = y + D.dy, ni = ny * w + nx; if (getCell(g, nx, ny) !== FLOOR || dist[ni] >= 0 || v.bombAt(nx, ny) || avoid?.has(ni)) continue;
      const t = (d + 1) / speed; if (danger[ni] !== Infinity && danger[ni] - t < 0.35 && danger[ni] + 0.6 > t) continue;
      dist[ni] = d + 1; parent[ni] = y * w + x; q.push(nx, ny);
    }
  }
  return { dist, parent };
}
function firstStep(res, w, me, t) { let i = t.y * w + t.x; const s = me.y * w + me.x; if (i === s) return null; while (res.parent[i] !== s && res.parent[i] >= 0) i = res.parent[i]; return { x: i % w, y: Math.floor(i / w) }; }
function nearest(res, w, test) { let best = -1, bd = 1e9; for (let i = 0; i < res.dist.length; i++) { const d = res.dist[i]; if (d >= 0 && d < bd && test(i % w, Math.floor(i / w), i)) { bd = d; best = i; } } return best < 0 ? null : { x: best % w, y: Math.floor(best / w), d: bd }; }
function strikeSpots(game, t, power, out) {
  const w = game.grid.w; if (getCell(game.grid, t.x, t.y) === FLOOR) out.add(t.y * w + t.x);
  for (const D of DIRS) for (let i = 1; i <= power; i++) { const x = t.x + D.dx * i, y = t.y + D.dy * i; if (getCell(game.grid, x, y) !== FLOOR) break; out.add(y * w + x); }
}
function predict(game, e, sec) {
  if (!e.dir || e.air > 0 || e.stun > 0) return null; let { tx: x, ty: y } = e;
  for (let n = Math.floor(ENEMY_TYPES[e.type].speed * 0.7 * sec); n > 0; n--) { const c = getCell(game.grid, x + e.dir.dx, y + e.dir.dy); if (c !== FLOOR && !(c === SOFT && e.ghost)) break; x += e.dir.dx; y += e.dir.dy; } return { x, y };
}

export function botThink(game, p) {
  const g = game.grid, w = g.w, me = cellOf(p), v = worldView(game), speed = moveSpeed(p.stats) * 0.95, danger = dangerOf(game), level = p.cpu ? p.cpu.level : 3, rng = game.rng, skill = SQUIRRELS[p.char].skill, solo = game.solo;
  if (p.roll || p.leap) return { dx: 0, dy: 0, bomb: false, skill: false };
  const foes = game.enemies.filter((e) => e.alive), walk = solo ? bfs(g, me.x, me.y, (x, y) => getCell(g, x, y) === FLOOR) : null, scary = foes.filter((e) => { if (!touchable(e) || e.stun > 0.6 || e.wake > 0.5) return false; if (e.ghost || e.fly || e.type === 'frog') return true; const c = cellOf(e); return walk[c.y * w + c.x] >= 0; }), at = me.y * w + me.x, aligned = Math.abs(p.x - me.x) < 0.22 && Math.abs(p.y - me.y) < 0.22;
  let avoid = null;
  if (!game.godMode && scary.length) { avoid = new Set(); for (const e of scary) { const c = cellOf(e); for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], ...(e.boss ? [[1, 1], [-1, 1], [1, -1], [-1, -1]] : [])]) avoid.add((c.y + dy) * w + c.x + dx); } avoid.delete(at); }
  const out = (o) => ({ dx: 0, dy: 0, bomb: false, skill: false, ...o });
  const center = () => { const ox = me.x - p.x, oy = me.y - p.y; return Math.abs(ox) > 0.05 ? out({ dx: Math.sign(ox), stop: me }) : Math.abs(oy) > 0.05 ? out({ dy: Math.sign(oy), stop: me }) : out(); };
  const go = (s) => (s ? out({ dx: Math.sign(s.x - me.x), dy: s.x === me.x ? Math.sign(s.y - me.y) : 0 }) : center());
  const face = DIRS.find((d) => d.name === p.dir), can = p.cd <= 0, res = search(game, v, me, danger, speed, avoid);
  // 1) 피하기
  if (danger[at] !== Infinity) {
    const safe = nearest(res, w, (x, y, i) => danger[i] === Infinity); if (safe) return go(firstStep(res, w, me, safe));
    const wide = search(game, v, me, danger, speed * 3, null), late = nearest(wide, w, (x, y, i) => danger[i] === Infinity), step = late && firstStep(wide, w, me, late);
    if (can && level >= 1 && (skill === 'roll' || skill === 'leap') && danger[at] < 0.9) { const D = step ? { dx: Math.sign(step.x - me.x), dy: Math.sign(step.y - me.y) } : face; return out({ dx: D.dx, dy: D.dx ? 0 : D.dy, skill: true }); }
    // 막은 도토리는 찬다
    if (!step) for (const D of DIRS) if (v.bombAt(me.x + D.dx, me.y + D.dy) && getCell(g, me.x + D.dx * 2, me.y + D.dy * 2) === FLOOR) return out(D);
    return go(step);
  }
  const score = (x, y) => Math.min(...scary.map((e) => Math.abs(e.x - x) + Math.abs(e.y - y)));
  if (!game.godMode && solo && scary.length && score(p.x, p.y) < 2.3) {
    let best = null, bs = score(p.x, p.y); for (const D of DIRS) { const nx = me.x + D.dx, ny = me.y + D.dy; if (getCell(g, nx, ny) !== FLOOR || v.bombAt(nx, ny) || danger[ny * w + nx] !== Infinity) continue; const s = score(nx, ny) + (DIRS.some((q) => (q.dx !== -D.dx || q.dy !== -D.dy) && getCell(g, nx + q.dx, ny + q.dy) === FLOOR) ? 0.5 : 0); if (s > bs) { bs = s; best = { x: nx, y: ny }; } }
    const drop = aligned && !v.bombAt(me.x, me.y) && liveBombsOf(game, p.id) < p.stats.bombs;
    if (best) return { ...go(best), bomb: drop }; if (can && skill === 'roll') return out({ skill: true });
  }
  // 맞힐 것
  const targets = []; if (!solo) { for (const q of game.players) if (q.alive && q !== p) targets.push(cellOf(q)); } else for (const e of foes) if (!(e.air > 0) && !(e.under > 0)) { targets.push(cellOf(e)); const f = predict(game, e, FUSE * 0.6); if (f) targets.push(f); }
  const bells = game.goal?.type === 'bells' && !game.goal.done ? game.bells.filter((b) => b.t < 4) : [], armed = liveBombsOf(game, p.id), ready = armed < p.stats.bombs && !v.bombAt(me.x, me.y);
  if (skill === 'pop' && can && armed && danger[at] === Infinity) { const hot = game.bombs.filter((b) => b.owner === p.id).flatMap((b) => reachOf(v, b).cells); if (targets.some((t) => hot.some((c) => c.x === t.x && c.y === t.y))) return out({ skill: true }); }
  if (skill === 'dig' && can && DIRS.some((D) => getCell(g, me.x + D.dx, me.y + D.dy) === SOFT)) return out({ skill: true });
  // c 에 놓아도 되나: 맞는 것이 있고 피할 곳까지 갈 수 있으면 첫걸음(이미 안전하면 제자리)
  const plan = (c) => {
    const fake = { x: c.x, y: c.y, power: p.stats.power, fuse: FUSE, exploded: false, owner: p.id, kind: p.ammo?.kind || 'a' }, r = reachOf(v, fake), hit = targets.some((t) => r.cells.some((q) => q.x === t.x && q.y === t.y)), ring = bells.length && r.bells.some((q) => bells.some((b) => b.x === q.x && b.y === q.y)), soft = r.soft.length || r.cages.length;
    if (!((hit && (level >= 2 || rng() < 0.5)) || soft || ring)) return null;
    const v2 = { ...v, bombAt: (x, y) => (x === c.x && y === c.y ? fake : v.bombAt(x, y)) }, d2 = dangerMap(v2, [...game.bombs, fake]), ci = c.y * w + c.x; for (let i = 0; i < d2.length; i++) if (danger[i] < d2[i]) d2[i] = danger[i];
    const r2 = search(game, v2, c, d2, speed, avoid), esc = nearest(r2, w, (x, y, i) => d2[i] === Infinity && i !== ci); return esc && esc.d <= 7 ? go(firstStep(r2, w, c, esc)) : null;
  };
  const busy = game.goal?.done; if (ready && aligned && !busy) { const s = plan(me); if (s) return { ...s, bomb: true }; }
  // 3) 걷기
  const safe = { dist: res.dist.map((d, i) => (danger[i] === Infinity ? d : -1)), parent: res.parent }, pick = (t) => nearest(safe, w, t), X = game.exit, cells = (list) => { const s = new Set(); for (const t of list) strikeSpots(game, t, p.stats.power, s); return s; };
  // 놓을 만한 자리 가운데 정말 놓을 수 있는 가장 가까운 곳. 도토리가 다 나가 있으면 자리만 본다
  const spot = (t) => { const bad = new Set(); for (let n = 0; n < 7; n++) { const c = pick((x, y, i) => !bad.has(i) && t(x, y, i)); if (!c) return null; if (!(c.d === 0 && aligned && ready) && (!ready || plan(c))) return c; bad.add(c.y * w + c.x); } return null; };
  const beside = (x, y) => DIRS.some((D) => { const c = getCell(g, x + D.dx, y + D.dy); return c === SOFT || c === CAGE; }), soft = () => spot(beside), quiet = (x, y) => !solo || game.godMode || !scary.length || score(x, y) >= 2.4;
  const strike = () => { if (!targets.length || (!solo && !level)) return null; const s = cells(targets); return spot((x, y, i) => s.has(i) && quiet(x, y)); };
  const open = solo && X && X.open, survive = game.goal?.type === 'survive'; let goal = open ? pick((x, y) => x === X.x && y === X.y) : null, item = (x, y, i) => game.items.has(key(x, y)) && (safe.dist[i] <= 8 || game.items.get(key(x, y)) === 'seed');
  if (!goal) goal = pick(item);
  // 정한 자리는 잠깐 지킨다(두 자리 사이에서 떨지 않게)
  if (!goal && p.aim && game.time < p.aim.until) { const d = safe.dist[p.aim.y * w + p.aim.x]; if (d > 0 || (d === 0 && !aligned)) goal = { x: p.aim.x, y: p.aim.y, d }; }
  if (!goal && !survive) {
    if (bells.length) { const s = cells(bells); goal = spot((x, y, i) => s.has(i)); }
    if (!goal && game.cages.size) { const s = cells([...game.cages.keys()].map(unkey)); goal = spot((x, y, i) => s.has(i)); }
    if (!goal) { const s = strike(); if (s && s.d <= (solo && game.goal?.type !== 'boss' ? 6 : 9)) goal = s; }
    if (!goal) goal = soft() || strike(); if (goal) p.aim = { x: goal.x, y: goal.y, until: game.time + 1.5 };
  }
  if (goal && goal.d === 0 && !aligned) return center();
  if (!goal || goal.d === 0) {
    if (scary.length && solo) { const far = nearest(safe, w, (x, y, i) => safe.dist[i] <= 6 && score(x, y) > score(me.x, me.y) + 2); if (far) return go(firstStep(res, w, me, far)); }
    if (!survive && !(p.aim && game.time < p.aim.until)) { const o = []; safe.dist.forEach((d, i) => { if (d > 1 && d < 9 && quiet(i % w, Math.floor(i / w))) o.push(i); }); if (o.length) { const i = rng.pick(o); p.aim = { x: i % w, y: Math.floor(i / w), until: game.time + 1.5 }; } }
    return center();
  }
  return go(firstStep(res, w, me, goal));
}
