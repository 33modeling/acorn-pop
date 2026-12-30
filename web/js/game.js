// 한 판의 상태와 한 장면 갱신. 화면을 모르고 일어난 일은 game.events 에 쌓는다. 시험과 봇이 그대로 쓴다.
import { getCell, setCell, groundAt, FLOOR, HARD, SOFT, WATER, SHROOM, CAGE, BELL, VENT, MUD, ICE, DIRS, key, unkey, bfs, cloneGrid } from './grid.js';
import { resolveChain, dangerMap } from './blast.js';
import { applyItem, absorbHit, freshStats, moveSpeed } from './items.js';
import { makeEnemy, updateEnemy, hurtEnemy, enemyPassable, touchable, ENEMY_TYPES } from './enemies.js';
import { buildLevel, buildVersus } from './levels.js';
import { makeRng } from './rng.js';
import { botThink } from './bot.js';

export const FUSE = 2.4, FLAME_TIME = 0.5, SUDDEN_AT = 60; // 도화선 · 불꽃이 남는 시간 · 대전에서 바위가 조여 오는 때
export const HEARTS = 3, BUFFER = 0.15, VENT_CYCLE = 5, BELL_TIME = 12;
// 다람쥐마다 다른 재주와 다시 쓰기까지 걸리는 시간
export const SQUIRRELS = [
  { id: 'dodam', name: '도담', skill: 'roll', skillName: '구르기', desc: '세 칸을 굴러 불꽃과 적을 지나간다', cd: 4 },
  { id: 'bori', name: '보리', skill: 'pop', skillName: '지금 펑', desc: '내 도토리를 모두 바로 터뜨린다', cd: 5 },
  { id: 'dallae', name: '달래', skill: 'leap', skillName: '건너뛰기', desc: '앞의 바위나 덤불을 뛰어넘는다', cd: 4.5 },
  { id: 'meok', name: '먹쇠', skill: 'dig', skillName: '덤불 파기', desc: '둘레 덤불을 파고 가까운 아이템을 끌어온다', cd: 5 },
];
export const GOALS = {
  clear: { name: '적 물리치기', text: '적을 모두 물리치면 굴이 열린다' }, seeds: { name: '씨앗 찾기', text: '덤불 속 씨앗을 모두 찾는다' },
  bells: { name: '등돌 밝히기', text: '등돌을 불꽃으로 모두 밝힌다. 꺼지기 전에 이어서 밝힌다' }, cages: { name: '아기 다람쥐 구하기', text: '우리를 두 번 터뜨려 아기를 꺼낸다' },
  survive: { name: '버티기', text: '시간이 다 될 때까지 버틴다' }, boss: { name: '대장', text: '대장을 물리치면 굴이 열린다' },
};

const idle = () => ({ dx: 0, dy: 0, bomb: false, skill: false });
function makePlayer(slot, at, stats, cpu, char, hp) {
  return { id: 'p' + slot, slot, char, x: at.x, y: at.y, alive: true, stats, hp, maxHp: hp, hurts: 0, dir: 'down', moving: false, inv: 0, cpu, deadT: 0, hurtT: 9, castT: 9, placeT: 9, walkT: 0, wantBomb: 0, wantSkill: 0, cd: 0, push: 0, roll: null, leap: null, ammo: null, slip: null, kills: 0 };
}

// opts.mode 'campaign': { level, stats?, char?, ease?(거듭 진 횟수), hp? }  'versus': { players:[{kind, level?, char?}], seed }
export function createGame(opts) {
  const mode = opts.mode || 'campaign', solo = mode !== 'versus', seed = opts.seed ?? (opts.level ? opts.level.seed : 1);
  const built = solo ? buildLevel(opts.level) : buildVersus(seed, opts.density ?? 0.66), rng = makeRng(seed ^ 0x5bd1e995 ^ ((opts.tries || 0) * 7919)), ease = Math.min(3, opts.ease || 0);
  const game = {
    mode, solo, def: opts.level || null, grid: cloneGrid(built.grid), land: built.kind || null, rng, time: 0, timeLeft: built.time, bombs: [], flames: new Map(), items: new Map(), hidden: new Map(built.hidden), syrup: new Map(),
    exit: built.exit ? { ...built.exit, revealed: false, open: false } : null, bells: (built.bells || []).map((b) => ({ ...b, t: 0 })), cages: new Map((built.cages || []).map((c) => [key(c.x, c.y), 2])), babies: [], marks: [], regrow: [],
    vents: [], players: [], enemies: [], events: [], score: 0, status: 'play', endT: 0, winner: null, godMode: !!opts.godMode, sudden: null, suddenT: 0, cache: null, nextBombId: 1, ease, stats0: null,
    goal: solo ? { type: opts.level.goal, n: 0, need: built.need || 0, done: false } : null, spawnT: 4, combo: 0, trail: [],
  };
  for (let i = 0; i < game.grid.ground.length; i++) if (game.grid.ground[i] === VENT) game.vents.push({ x: i % game.grid.w, y: Math.floor(i / game.grid.w), off: rng() * VENT_CYCLE, state: 0 });
  if (solo) {
    const stats = { ...freshStats(), ...(opts.stats || {}) }, base = opts.level.baseStats || {};
    for (const k of ['power', 'bombs', 'speed']) stats[k] = Math.max(stats[k], base[k] || 0);
    game.stats0 = { ...stats };
    const p = makePlayer(0, built.spawn[0], stats, null, opts.char ?? 0, HEARTS + ease); if (opts.hp) p.hp = Math.min(p.maxHp, opts.hp); if (opts.ammo) p.ammo = { ...opts.ammo }; game.players.push(p); p.haste = opts.haste || 0;
    for (const e of built.enemies) { const m = makeEnemy(e.type, e.x, e.y, rng); m.wake = m.boss ? 1.4 : 1.6; game.enemies.push(m); }
  } else (opts.players || [{ kind: 'human' }, { kind: 'cpu', level: 2 }]).forEach((pl, i) => game.players.push(makePlayer(i, built.spawn[i], freshStats(), pl.kind === 'cpu' ? { level: pl.level ?? 2, t: 0, input: idle() } : null, pl.char ?? i, 1)));
  return game;
}

export const bombAt = (game, x, y) => game.bombs.find((b) => !b.exploded && b.x === x && b.y === y) || null;
export const cellOf = (e) => ({ x: Math.round(e.x), y: Math.round(e.y) });
const overlaps = (a, b, r = 0.9) => Math.abs(a.x - b.x) < r && Math.abs(a.y - b.y) < r;
export const worldView = (game) => ({ grid: game.grid, bombAt: (x, y) => bombAt(game, x, y), itemAt: (x, y) => game.items.has(key(x, y)) && game.items.get(key(x, y)) !== 'seed' });
export const liveBombsOf = (game, owner) => game.bombs.filter((b) => !b.exploded && b.owner === owner).length;
const emit = (game, type, x, y, more) => game.events.push({ type, x, y, ...more });

function blockedForPlayer(game, p, x, y) {
  if (getCell(game.grid, x, y) !== FLOOR) return true;
  if (p.roll) return false;
  const b = bombAt(game, x, y); return !!(b && !b.passers.has(p.id));
}
// 한 축으로만 움직이고, 모퉁이에 살짝 걸치면 길 가운데로 미끄러뜨려 준다
export function movePlayer(game, p, dx, dy, dist) {
  if (!dx && !dy) { p.moving = false; p.push = 0; return; }
  p.moving = true; p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
  const H = dx !== 0, along = H ? 'x' : 'y', side = H ? 'y' : 'x', s = H ? dx : dy, cell = (a, l) => (H ? [a, l] : [l, a]), blocked = (a, l) => blockedForPlayer(game, p, ...cell(a, l));
  let c = Math.round(p[along]), lane = Math.round(p[side]), off = p[side] - lane;
  if (Math.abs(off) > 1e-6) {
    if (!blocked(c + s, lane)) {
      const m = Math.min(dist, Math.abs(off)); p[side] -= Math.sign(off) * m; dist -= m; if (Math.abs(p[side] - lane) < 1e-6) p[side] = lane;
    } else {
      const other = lane + Math.sign(off);
      if (Math.abs(off) > 0.24 && !blocked(c + s, other) && !blocked(c, other)) { const m = Math.min(dist, 1 - Math.abs(off)); p[side] += Math.sign(off) * m; if (Math.abs(p[side] - other) < 1e-6) p[side] = other; return; }
      if (bombAt(game, ...cell(c + s, lane))) { const m = Math.min(dist, Math.abs(off)); p[side] -= Math.sign(off) * m; } // 찰 도토리 앞에서는 가운데로 맞춘다
      return;
    }
  }
  if (dist <= 0) return;
  lane = Math.round(p[side]); off = p[side] - lane; if (Math.abs(off) > 1e-6) return;
  c = Math.round(p[along]); let nv = p[along] + s * dist;
  if (blocked(c + s, lane)) nv = s > 0 ? Math.min(nv, Math.max(p[along], c)) : Math.max(nv, Math.min(p[along], c));
  p[along] = nv;
}

export function placeBomb(game, p) {
  if (!p.alive || p.leap) return false;
  const { x, y } = cellOf(p);
  if (getCell(game.grid, x, y) !== FLOOR || bombAt(game, x, y) || game.flames.has(key(x, y)) || liveBombsOf(game, p.id) >= p.stats.bombs) return false;
  const kind = p.ammo ? p.ammo.kind : 'a', b = { id: game.nextBombId++, x, y, px: x, py: y, power: p.stats.power + (kind === 'thorn' ? 2 : 0), fuse: FUSE, owner: p.id, kind, exploded: false, passers: new Set(), roll: null, spin: 0 };
  if (p.ammo && --p.ammo.n <= 0) p.ammo = null;
  for (const q of game.players) if (q.alive && overlaps(q, b)) b.passers.add(q.id);
  game.bombs.push(b); p.placeT = 0; emit(game, 'place', x, y, { who: p.id }); return true;
}
// 도토리 차기: 앞이 비었으면 굴러간다. 찬 사람의 것이 된다.
export function kick(game, b, D, owner) {
  if (b.roll || rollBlocked(game, b, b.x + D.dx, b.y + D.dy)) return false;
  b.roll = { dx: D.dx, dy: D.dy }; if (b.kind === 'ember') { b.owner = owner; b.fuse = Math.max(b.fuse, 1); } b.passers.clear(); emit(game, 'kick', b.x, b.y); return true;
}
function rollBlocked(game, b, x, y) {
  const c = getCell(game.grid, x, y); if (c !== FLOOR && c !== WATER) return true;
  const spot = { x, y }; return !!bombAt(game, x, y) || game.players.some((p) => p.alive && !p.leap && overlaps(p, spot, 0.7)) || game.enemies.some((e) => e.alive && !(e.air > 0) && !(e.under > 0) && !e.fly && overlaps(e, spot, 0.8));
}
function rollBombs(game, dt) {
  for (const b of [...game.bombs]) {
    if (!b.roll) continue;
    let left = (groundAt(game.grid, b.x, b.y) === ICE ? 10 : 7.5) * dt; b.spin += left;
    while (left > 1e-9 && b.roll) {
      const tx = b.x, ty = b.y, d = Math.abs(tx - b.px) + Math.abs(ty - b.py);
      if (d > 1e-9) { const m = Math.min(d, left); b.px += Math.sign(tx - b.px) * m; b.py += Math.sign(ty - b.py) * m; left -= m; if (d - m > 1e-9) break; b.px = tx; b.py = ty; }
      if (getCell(game.grid, b.x, b.y) === WATER) { game.bombs = game.bombs.filter((q) => q !== b); emit(game, 'sink', b.x, b.y); break; }
      const nx = b.x + b.roll.dx, ny = b.y + b.roll.dy;
      if ((groundAt(game.grid, b.x, b.y) === MUD && d > 1e-9) || rollBlocked(game, b, nx, ny)) {
        for (const e of game.enemies) if (e.alive && touchable(e) && overlaps(e, { x: nx, y: ny }, 0.8) && !(e.stun > 0.4)) { e.stun = Math.max(e.stun, e.boss ? 0.8 : 1.6); e.dash = 0; e.tell = 0; emit(game, 'bonk', e.x, e.y); }
        b.roll = null; emit(game, 'stop', b.x, b.y); break;
      }
      b.x = nx; b.y = ny;
    }
  }
}

function ctxFor(game) {
  const cache = game.cache || (game.cache = {}), alive = game.players.filter((p) => p.alive), at = (x, y) => bombAt(game, x, y), can = (x, y, e) => enemyPassable(game.grid, at, x, y, e);
  return {
    grid: game.grid, rng: game.rng, players: alive, bombs: game.bombs, syrup: game.syrup, ease: 1 - 0.08 * game.ease, passable: can, event: (type, x, y) => emit(game, type, x, y),
    playerDist: (e) => {
      const k = e.ghost ? 'g' : 'n'; if (cache[k] !== undefined) return cache[k]; let best = null;
      for (const p of alive) { const c = cellOf(p), d = bfs(game.grid, c.x, c.y, (x, y) => can(x, y, e)); if (!best) best = d; else for (let i = 0; i < d.length; i++) if (d[i] >= 0 && (best[i] < 0 || d[i] < best[i])) best[i] = d[i]; }
      return (cache[k] = best);
    },
    danger: () => cache.danger || (cache.danger = dangerOf(game)), countType: (t) => game.enemies.filter((e) => e.alive && e.type === t).length,
    spawnEnemy: (t, x, y) => { const e = makeEnemy(t, x, y, game.rng); e.wake = 0.8; e.called = true; game.enemies.push(e); emit(game, 'spawn', x, y); },
    layBomb: (x, y, power, owner) => {
      if (at(x, y) || getCell(game.grid, x, y) !== FLOOR) return false;
      game.bombs.push({ id: game.nextBombId++, x, y, px: x, py: y, power, fuse: FUSE + 0.4, owner, kind: 'ember', exploded: false, passers: new Set(), roll: null, spin: 0 }); emit(game, 'place', x, y); return true;
    },
    mark: (x, y, t, kind, owner) => game.marks.push({ x, y, t, dur: t, kind, owner }),
    // 사람에게서 lo~hi 칸 떨어진 빈 바닥
    spot: (lo, hi) => { if (!alive.length) return null; const p = cellOf(game.rng.pick(alive)), l = []; for (let y = 1; y < game.grid.h - 1; y++) for (let x = 1; x < game.grid.w - 1; x++) { const d = Math.abs(p.x - x) + Math.abs(p.y - y); if (d >= lo && d <= hi && getCell(game.grid, x, y) === FLOOR && !at(x, y) && !game.marks.some((m) => m.x === x && m.y === y && m.kind !== 'path')) l.push({ x, y }); } return l.length ? game.rng.pick(l) : null; },
    loot: () => [...game.items].filter(([, t]) => t !== 'seed').map(([k]) => unkey(k)),
    steal: (e) => { const k = key(e.tx, e.ty), t = game.items.get(k); if (!e.loot && t && t !== 'seed') { e.loot = t; game.items.delete(k); emit(game, 'steal', e.x, e.y, { item: t }); } },
    eat: (e) => { const b = at(e.tx, e.ty); if (!b || b.roll) return false; game.bombs = game.bombs.filter((q) => q !== b); e.fat = 1.5; e.meal = b; emit(game, 'eat', e.x, e.y); return true; },
    burst: (e) => { e.alive = false; down(game, e, e.meal.owner); explode(game, [{ ...e.meal, x: Math.round(e.x), y: Math.round(e.y), power: Math.min(3, e.meal.power), exploded: false, passers: new Set() }]); },
    slideShell: (e, dt) => slideShell(game, e, dt),
  };
}
export const dangerOf = (game) => dangerMap(worldView(game), game.bombs, [...game.flames.entries()].map(([k]) => unkey(k)), [...game.marks.filter((m) => m.kind !== 'dirt'), ...game.vents.filter((v) => v.state).map((v) => ({ x: v.x, y: v.y, t: v.left }))]);

function hitPlayer(game, p, why) {
  if (!p.alive || p.inv > 0 || p.leap || p.roll || game.godMode || game.status !== 'play' || game.endT > 0 && game.solo) return;
  if (absorbHit(p.stats)) { p.inv = 1.6; emit(game, 'shield', p.x, p.y); return; }
  p.hp--; p.hurts++; p.hurtT = 0; p.why = why;
  if (p.hp > 0) { p.inv = 2.2; emit(game, 'hurt', p.x, p.y, { who: p.id }); return; }
  p.alive = false; p.deadT = 0; emit(game, 'die', p.x, p.y, { who: p.id });
}
function down(game, e, owner, mult = 1) {
  const T = ENEMY_TYPES[e.type], gain = T.score * mult; game.score += gain; const p = game.players.find((q) => q.id === owner); if (p) p.kills++;
  if (e.loot) { const c = cellOf(e); let k = key(c.x, c.y); if (getCell(game.grid, c.x, c.y) !== FLOOR) { const D = DIRS.find((d) => getCell(game.grid, c.x + d.dx, c.y + d.dy) === FLOOR); k = D ? key(c.x + D.dx, c.y + D.dy) : null; } if (k !== null) game.drops = [...(game.drops || []), [k, e.loot]]; }
  emit(game, e.boss ? 'bossDown' : 'kill', e.x, e.y, { enemy: e.type, gain, mult, look: e.look, id: e.id });
  if (e.boss) { for (const q of game.enemies) if (q.alive && q !== e) { q.alive = false; emit(game, 'flee', q.x, q.y, { enemy: q.type }); } game.marks = []; }
}
function openCell(game, x, y) { // 덤불이 없어진 자리
  setCell(game.grid, x, y, FLOOR); const k = key(x, y);
  if (game.hidden.has(k)) { game.items.set(k, game.hidden.get(k)); game.hidden.delete(k); }
  if (game.exit && game.exit.x === x && game.exit.y === y && !game.exit.revealed) { game.exit.revealed = true; emit(game, 'exit', x, y); }
}
function crack(game, c) {
  const k = key(c.x, c.y), n = (game.cages.get(k) || 1) - 1; if (n > 0) { game.cages.set(k, n); emit(game, 'crack', c.x, c.y); return; }
  game.cages.delete(k); setCell(game.grid, c.x, c.y, FLOOR); game.babies.push({ x: c.x, y: c.y, look: 'down', t: 0 }); game.score += 300; if (game.goal) game.goal.n++; emit(game, 'free', c.x, c.y);
}
function explode(game, list) {
  const r = resolveChain(worldView(game), list), owners = new Set(r.order.map((b) => b.owner)), chain = r.order.length + r.shrooms.length;
  for (const [k, f] of r.flames) { const prev = game.flames.get(k); game.flames.set(k, { ...f, ttl: FLAME_TIME, owners: new Set([...(prev?.owners || []), ...owners]), hits: new Set(), blast: list[0].id }); }
  for (const it of r.items) { game.items.delete(key(it.x, it.y)); emit(game, 'burn', it.x, it.y); }
  for (const s of r.soft) { openCell(game, s.x, s.y); game.score += 10; emit(game, 'bush', s.x, s.y); }
  for (const c of r.cages) crack(game, c);
  for (const s of r.shrooms) { setCell(game.grid, s.x, s.y, FLOOR); game.regrow.push({ ...s, t: 9 }); emit(game, 'shroom', s.x, s.y); }
  for (const s of r.bells) { const b = game.bells.find((q) => q.x === s.x && q.y === s.y); if (b && !game.goal?.done) { if (!b.t) emit(game, 'bell', b.x, b.y); b.t = BELL_TIME + (game.bells.length > 3 ? 7 : 0); } }
  if (r.order.some((b) => b.kind === 'honey')) for (const [k] of r.flames) { const c = unkey(k); if (getCell(game.grid, c.x, c.y) === FLOOR) game.syrup.set(k, 7); }
  game.bombs = game.bombs.filter((b) => !b.exploded);
  if (chain > 1 && [...owners].some((o) => o[0] === 'p')) game.score += 50 * (chain - 1);
  emit(game, 'boom', list[0].x, list[0].y, { chain, cells: r.flames.size }); return r;
}
function flameAt(game, x, y, owner, look = 'ember') { if (getCell(game.grid, x, y) !== FLOOR) return; game.flames.set(key(x, y), { x, y, part: 'center', dir: null, look, ttl: 0.4, owners: new Set([owner]), hits: new Set(), blast: 0 }); }

function slideShell(game, e, dt) {
  let left = 8.5 * dt; const s = e.slide;
  while (left > 1e-9 && e.slide) {
    const d = Math.abs(e.tx - e.x) + Math.abs(e.ty - e.y);
    if (d > 1e-9) { const m = Math.min(d, left); e.x += Math.sign(e.tx - e.x) * m; e.y += Math.sign(e.ty - e.y) * m; left -= m; if (d - m > 1e-9) break; e.x = e.tx; e.y = e.ty; }
    const nx = e.tx + s.dx, ny = e.ty + s.dy;
    if (getCell(game.grid, nx, ny) !== FLOOR || bombAt(game, nx, ny)) { e.alive = false; if (getCell(game.grid, nx, ny) === SOFT) { openCell(game, nx, ny); emit(game, 'bush', nx, ny); } down(game, e, s.owner); break; }
    e.tx = nx; e.ty = ny;
  }
  for (const q of game.enemies) if (q !== e && q.alive && !q.boss && touchable(q) && overlaps(q, e, 0.75)) { q.alive = false; s.n++; down(game, q, s.owner, 1 + s.n); }
}

// ── 재주 ──
export function useSkill(game, p) {
  if (!p.alive || p.cd > 0 || p.leap || p.roll) return false;
  const S = SQUIRRELS[p.char], D = DIRS.find((d) => d.name === p.dir), c = cellOf(p);
  if (S.skill === 'roll') { p.roll = { dx: D.dx, dy: D.dy, t: 0.3 }; p.inv = Math.max(p.inv, 0.5); }
  else if (S.skill === 'pop') { const l = game.bombs.filter((b) => b.owner === p.id && !b.exploded); if (!l.length) return false; for (const b of l) { b.fuse = 0; b.roll = null; b.px = b.x; b.py = b.y; } }
  else if (S.skill === 'leap') { const free = (n) => getCell(game.grid, c.x + D.dx * n, c.y + D.dy * n) === FLOOR && !bombAt(game, c.x + D.dx * n, c.y + D.dy * n), n = free(2) ? 2 : free(3) ? 3 : free(1) ? 1 : 0; if (!n) return false; p.leap = { fx: p.x, fy: p.y, tx: c.x + D.dx * n, ty: c.y + D.dy * n, t: 0, dur: 0.16 + n * 0.08 }; }
  else {
    let hit = 0; for (const d of DIRS) { const x = c.x + d.dx, y = c.y + d.dy, v = getCell(game.grid, x, y); if (v === SOFT) { openCell(game, x, y); emit(game, 'bush', x, y); hit++; } else if (v === CAGE) { crack(game, { x, y }); hit++; } }
    for (const e of game.enemies) if (e.alive && !e.boss && touchable(e) && overlaps(e, c, 1.6)) { e.stun = Math.max(e.stun, 1.6); emit(game, 'bonk', e.x, e.y); hit++; }
    for (const [k, t] of [...game.items]) { const q = unkey(k); if (Math.abs(q.x - c.x) + Math.abs(q.y - c.y) <= 3 && !(q.x === c.x && q.y === c.y)) { game.items.delete(k); take(game, p, t, q.x, q.y); hit++; } }
    if (!hit) return false;
  }
  p.cd = S.cd * (1 - (p.haste || 0) * 0.18); p.castT = 0; emit(game, 'skill', p.x, p.y, { skill: S.skill, who: p.id }); return true;
}
function take(game, p, t, x, y) { applyItem(p.stats, t, game, p); game.score += t === 'seed' ? 200 : 50; emit(game, 'item', x, y, { item: t, who: p.id }); }

function suddenOrder(g) {
  const out = []; let x0 = 1, y0 = 1, x1 = g.w - 2, y1 = g.h - 2;
  while (x0 <= x1 && y0 <= y1) { for (let x = x0; x <= x1; x++) out.push([x, y0]); for (let y = y0 + 1; y <= y1; y++) out.push([x1, y]); if (y0 < y1) for (let x = x1 - 1; x >= x0; x--) out.push([x, y1]); if (x0 < x1) for (let y = y1 - 1; y > y0; y--) out.push([x0, y]); x0++; y0++; x1--; y1--; }
  return out;
}

function stepPlayer(game, p, dt, inp) {
  for (const k of ['castT', 'placeT', 'hurtT']) p[k] += dt;
  if (p.inv > 0) p.inv -= dt; if (p.cd > 0) p.cd -= dt; p.wantBomb -= dt; p.wantSkill -= dt; if (inp.bomb) p.wantBomb = BUFFER; if (inp.skill) p.wantSkill = BUFFER;
  if (p.leap) { const l = p.leap; l.t += dt; const k = Math.min(1, l.t / l.dur); p.x = l.fx + (l.tx - l.fx) * k; p.y = l.fy + (l.ty - l.fy) * k; if (k >= 1) { p.x = l.tx; p.y = l.ty; p.leap = null; p.inv = Math.max(p.inv, 0.25); emit(game, 'thud', p.x, p.y); } return; }
  if (inp.dx || inp.dy) p.dir = inp.dx > 0 ? 'right' : inp.dx < 0 ? 'left' : inp.dy > 0 ? 'down' : 'up';
  if (p.wantSkill > 0 && useSkill(game, p)) p.wantSkill = 0;
  if (p.wantBomb > 0 && !p.roll && !p.leap && placeBomb(game, p)) p.wantBomb = 0;
  if (p.leap) return;
  if (p.roll) {
    const r = p.roll; r.t -= dt; movePlayer(game, p, r.dx, r.dy, 10.5 * dt);
    for (const e of game.enemies) if (e.alive && !e.boss && touchable(e) && overlaps(e, p, 0.8) && !(e.stun > 0.5)) { e.stun = 1.4; e.dash = 0; e.tell = 0; emit(game, 'bonk', e.x, e.y); }
    if (r.t <= 0) { p.roll = null; for (const b of game.bombs) if (overlaps(p, b)) b.passers.add(p.id); } return;
  }
  const c = cellOf(p), g = groundAt(game.grid, c.x, c.y); let dx = Math.sign(inp.dx || 0), dy = inp.dx ? 0 : Math.sign(inp.dy || 0), v = moveSpeed(p.stats);
  if (g === MUD) v *= 0.6; else if (g === ICE) { v *= 1.15; if (!dx && !dy && p.slip && dangerOf(game)[(c.y + p.slip.dy) * game.grid.w + c.x + p.slip.dx] < 1) p.slip = null; /* 불꽃 쪽으로는 미끄러지지 않는다 */ if (!dx && !dy && p.slip) { dx = p.slip.dx; dy = p.slip.dy; p.slip.left -= v * dt; if (p.slip.left <= 0) p.slip = null; } else if (dx || dy) p.slip = { dx, dy, left: 0.45 }; } if (g !== ICE) p.slip = null;
  if (game.syrup.has(key(c.x, c.y))) v *= 0.8;
  let far = v * dt; if (inp.stop) { far = Math.min(far, dx ? Math.max(0, (inp.stop.x - p.x) * dx) : Math.max(0, (inp.stop.y - p.y) * dy)); if (far < 1e-6) dx = dy = 0; } // 봇이 칸 가운데에 설 때
  const px = p.x, py = p.y; movePlayer(game, p, dx, dy, far); const d = Math.abs(p.x - px) + Math.abs(p.y - py); p.moving = d > 1e-6; if (p.moving) { p.walkT = (p.walkT + d) % 1; p.push = 0; }
  // 앞의 도토리나 거북 껍데기를 찬다
  if ((dx || dy) && !p.moving) { p.push += dt; if (p.push > 0.09) { const b = bombAt(game, c.x + dx, c.y + dy); if (b && !b.passers.has(p.id) && kick(game, b, { dx, dy }, p.id)) p.push = 0; } }
}

// 한 장면. inputs[slot] = {dx, dy, bomb, skill}
export function stepGame(game, dt, inputs = []) {
  game.events = []; game.cache = null; if (game.status !== 'play') return game;
  game.time += dt; game.timeLeft -= dt; const g = game.grid;
  // 1) 사람
  for (const p of game.players) {
    if (!p.alive) { p.deadT += dt; continue; }
    let inp = inputs[p.slot] || idle();
    if (p.cpu) { p.cpu.t -= dt; if (p.cpu.t <= 0) { p.cpu.input = botThink(game, p); p.cpu.t = [0.34, 0.2, 0.1, 0.05][p.cpu.level] ?? 0.1; } inp = p.cpu.input; if (inp.bomb || inp.skill) p.cpu.input = { ...inp, bomb: false, skill: false }; }
    stepPlayer(game, p, dt, inp);
  }
  rollBombs(game, dt);
  for (const b of game.bombs) for (const id of [...b.passers]) { const q = game.players.find((p) => p.id === id); if (!q || !overlaps(q, b)) b.passers.delete(id); }
  // 2) 적과 예고
  const ctx = ctxFor(game); for (const e of [...game.enemies]) updateEnemy(e, dt, ctx);
  for (const m of [...game.marks]) {
    m.t -= dt; if (m.t > 0) continue; game.marks.splice(game.marks.indexOf(m), 1);
    if (m.kind === 'flame' || m.kind === 'quake') flameAt(game, m.x, m.y, m.owner);
    else if (m.kind === 'rock' || m.kind === 'snow') {
      const spot = { x: m.x, y: m.y }; for (const p of game.players) if (p.alive && overlaps(p, spot, 0.65)) hitPlayer(game, p, 'rock'); emit(game, m.kind, m.x, m.y);
      if (getCell(g, m.x, m.y) === FLOOR && !bombAt(game, m.x, m.y) && !game.items.has(key(m.x, m.y)) && !game.players.some((p) => p.alive && overlaps(p, spot, 1)) && !game.enemies.some((e) => e.alive && overlaps(e, spot, 1)) && !(game.exit?.x === m.x && game.exit.y === m.y)) setCell(g, m.x, m.y, SOFT);
    }
  }
  for (const v of game.vents) { const k = (game.time + v.off) % VENT_CYCLE, was = v.state; v.state = game.goal?.done ? 0 : k > VENT_CYCLE - 0.5 ? 2 : k > VENT_CYCLE - 1.7 ? 1 : 0; v.left = v.state === 1 ? VENT_CYCLE - 0.5 - k : 0; if (v.state === 2 && was !== 2) { flameAt(game, v.x, v.y, 'vent'); emit(game, 'vent', v.x, v.y); } }
  // 3) 도토리와 불꽃
  const due = []; for (const b of game.bombs) { b.fuse -= dt; if (b.fuse <= 0 || game.flames.has(key(b.x, b.y))) { b.roll = null; due.push(b); } }
  if (due.length) explode(game, due);
  for (const [k, f] of game.flames) { f.ttl -= dt; if (f.ttl <= 0) game.flames.delete(k); }
  for (const [k, t] of game.syrup) { if (t - dt <= 0) game.syrup.delete(k); else game.syrup.set(k, t - dt); }
  if (game.goal?.done) game.regrow.length = 0; // 굴로 가는 길을 버섯이 다시 막지 않게
  for (const r of [...game.regrow]) { r.t -= dt; if (r.t <= 0) { const s = { x: r.x, y: r.y }; if (bombAt(game, r.x, r.y) || game.items.has(key(r.x, r.y)) || game.players.some((p) => p.alive && overlaps(p, s, 1)) || game.enemies.some((e) => overlaps(e, s, 1))) { r.t = 0.5; continue; } setCell(g, r.x, r.y, SHROOM); game.regrow.splice(game.regrow.indexOf(r), 1); emit(game, 'grow', r.x, r.y); } }
  // 4) 불꽃에 닿음
  for (const p of game.players) { if (!p.alive) continue; const c = cellOf(p); if (game.flames.has(key(c.x, c.y))) hitPlayer(game, p, 'fire'); }
  let killed = 0;
  for (const e of game.enemies) {
    if (!e.alive || e.fat > 0) continue; const f = game.flames.get(key(Math.round(e.x), Math.round(e.y))); if (!f || (e.boss && [...f.owners].every((o) => o === e.id || o === 'vent'))) continue;
    const r = hurtEnemy(e); if (r === 'down') { killed++; game.combo = game.comboT > 0 ? game.combo + 1 : 1; game.comboT = 1.2; down(game, e, [...f.owners].find((o) => o[0] === 'p') || null, game.combo); }
    else if (r === 'hurt') emit(game, 'bossHit', e.x, e.y, { hp: e.hp, boss: e.boss }); else if (r === 'block') emit(game, 'tink', e.x, e.y);
  }
  game.comboT = (game.comboT || 0) - dt; if (killed > 1) emit(game, 'multi', 0, 0, { n: killed });
  for (const [k, t] of game.drops || []) if (!game.items.has(k)) game.items.set(k, t); game.drops = null;
  // 5) 부딪힘. 숨은 거북 껍데기는 차서 굴린다
  for (const p of game.players) if (p.alive) for (const e of game.enemies) {
    if (!e.alive) continue;
    if (e.shell > 0 && !e.slide && overlaps(p, e, 0.8)) { const dx = e.x - p.x, dy = e.y - p.y, D = Math.abs(dx) > Math.abs(dy) ? { dx: Math.sign(dx), dy: 0 } : { dx: 0, dy: Math.sign(dy) || 1 }; if (getCell(g, Math.round(e.x) + D.dx, Math.round(e.y) + D.dy) === FLOOR) { e.slide = { ...D, owner: p.id, n: 0 }; p.inv = Math.max(p.inv, 0.5); emit(game, 'kick', e.x, e.y); } continue; }
    if (touchable(e) && !e.slide && overlaps(p, e, e.boss ? 0.85 : 0.62)) hitPlayer(game, p, 'enemy');
  }
  game.enemies = game.enemies.filter((e) => e.alive);
  // 6) 아이템과 아기
  for (const p of game.players) { if (!p.alive || p.leap) continue; const c = cellOf(p), k = key(c.x, c.y), t = game.items.get(k); if (t) { game.items.delete(k); take(game, p, t, c.x, c.y); } }
  if (game.babies.length) { const p = game.players[0], last = game.trail[0]; if (!last || Math.hypot(last.x - p.x, last.y - p.y) > 0.12) { game.trail.unshift({ x: p.x, y: p.y }); if (game.trail.length > 60) game.trail.pop(); } game.babies.forEach((b, i) => { b.t += dt; const q = game.trail[Math.min(game.trail.length - 1, (i + 1) * 6)]; if (!q || b.t < 0.5) return; const dx = q.x - b.x, dy = q.y - b.y, d = Math.hypot(dx, dy), m = Math.min(d, 6 * dt); b.moving = d > 0.05; if (b.moving) { b.x += (dx / d) * m; b.y += (dy / d) * m; b.look = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; } }); }
  if (!game.solo) versusEnd(game, dt); else campaignEnd(game, dt, ctx);
  return game;
}

// 할 일을 마치면 굴까지 가장 가까운 길의 덤불이 스스로 비켜 준다
function clearPath(game, p, X) {
  const g = game.grid, cost = new Map([[key(X.x, X.y), 0]]), from = new Map(), todo = [[X.x, X.y]], me = cellOf(p), soft = (x, y) => [SOFT, SHROOM, CAGE].includes(getCell(g, x, y));
  while (todo.length) { todo.sort((a, b) => cost.get(key(...a)) - cost.get(key(...b))); const [x, y] = todo.shift(); if (x === me.x && y === me.y) break; for (const D of DIRS) { const nx = x + D.dx, ny = y + D.dy, k = key(nx, ny); if (getCell(g, nx, ny) !== FLOOR && !soft(nx, ny)) continue; const c = cost.get(key(x, y)) + (soft(nx, ny) ? 4 : 1); if (cost.has(k) && cost.get(k) <= c) continue; cost.set(k, c); from.set(k, key(x, y)); todo.push([nx, ny]); } }
  for (let k = key(me.x, me.y); k !== undefined; k = from.get(k)) { const c = unkey(k); if (soft(c.x, c.y)) { game.cages.delete(k); openCell(game, c.x, c.y); emit(game, 'bush', c.x, c.y); } }
}

function campaignEnd(game, dt, ctx) {
  const p = game.players[0], G = game.goal, X = game.exit;
  if (!G.done && !p.alive) { if (p.deadT > 1.5) game.status = 'lost'; return; }
  if (!G.done) {
    if (G.type === 'bells') { for (const b of game.bells) if (b.t > 0) { b.t -= dt; if (b.t <= 0) { b.t = 0; emit(game, 'dim', b.x, b.y); } } G.n = game.bells.filter((b) => b.t > 0).length; }
    if (G.type === 'survive') {
      G.n = Math.min(G.need, Math.floor(game.time)); game.spawnT -= dt;
      if (game.spawnT <= 0) { game.spawnT = Math.max(3.5, 7.5 - game.def.world * 0.4 - game.time / 25); if (game.enemies.length < 4 + Math.ceil(game.def.world / 2)) { const c = ctx.spot(5, 12); if (c) { game.marks.push({ ...c, t: 1.2, dur: 1.2, kind: 'dirt', owner: 'den' }); (game.dens ||= []).push({ ...c, t: 1.2, type: game.rng.pick(game.def.enemyTypes) }); } } }
      for (const d of [...(game.dens || [])]) { d.t -= dt; if (d.t <= 0) { game.dens.splice(game.dens.indexOf(d), 1); if (getCell(game.grid, d.x, d.y) === FLOOR) ctx.spawnEnemy(d.type, d.x, d.y); } }
    }
    const done = G.type === 'clear' || G.type === 'boss' ? !game.enemies.some((e) => G.type === 'clear' || e.boss) : G.n >= G.need && G.need > 0;
    if (done) {
      G.done = true; emit(game, 'goal', p.x, p.y); for (const b of game.bells) b.t = 1;
      if (G.type === 'survive') { for (const e of game.enemies) emit(game, 'flee', e.x, e.y, { enemy: e.type }); game.enemies = []; game.marks = []; game.dens = []; }
      if (X) { clearPath(game, p, X); X.revealed = X.open = true; emit(game, 'open', X.x, X.y); }
    }
    if (game.timeLeft <= 0 && G.type !== 'survive') { p.stats.shield = 0; p.inv = 0; p.hp = 1; p.roll = p.leap = null; game.timeLeft = 0; game.godMode = false; hitPlayer(game, p, 'time'); }
  }
  if (G.done && p.alive && (!X || (!p.leap && Math.abs(p.x - X.x) < 0.4 && Math.abs(p.y - X.y) < 0.4))) { game.endT += dt; if (X && game.endT === dt) emit(game, 'enter', X.x, X.y); if (game.endT > (X ? 0.5 : 1.1)) { game.status = 'won'; game.used = game.time; game.score += Math.max(0, Math.round(game.timeLeft)) * 5; emit(game, 'win', p.x, p.y); } }
  if (!p.alive && p.deadT > 1.5) game.status = 'lost';
}
// 별 셋: 깨기 · 정한 시간 안 · 안 다치기 (비트로 남긴다)
export const starsOf = (game) => (game.status === 'won' ? 1 | (game.time <= (game.def.par || 90) ? 2 : 0) | (game.players[0].hurts === 0 ? 4 : 0) : 0);

function versusEnd(game, dt) {
  if (game.timeLeft <= SUDDEN_AT) {
    if (!game.sudden) game.sudden = { list: suddenOrder(game.grid), i: 0 }; game.suddenT -= dt;
    while (game.suddenT <= 0 && game.sudden.i < game.sudden.list.length) {
      const [x, y] = game.sudden.list[game.sudden.i++]; if (getCell(game.grid, x, y) === HARD) continue; game.suddenT += 0.3; setCell(game.grid, x, y, HARD);
      game.bombs = game.bombs.filter((b) => !(b.x === x && b.y === y)); game.items.delete(key(x, y)); game.hidden.delete(key(x, y));
      for (const p of game.players) if (p.alive && Math.round(p.x) === x && Math.round(p.y) === y) { p.inv = 0; p.stats.shield = 0; p.hp = 1; p.roll = p.leap = null; hitPlayer(game, p, 'wall'); } emit(game, 'wall', x, y);
    }
  }
  const alive = game.players.filter((p) => p.alive);
  if (alive.length <= 1 || game.timeLeft <= 0) { game.endT += dt; if (game.endT > 1.2 || game.timeLeft <= 0) { const still = game.players.filter((p) => p.alive); game.winner = still.length === 1 ? still[0].slot : null; game.status = 'roundEnd'; emit(game, 'roundEnd'); } }
}
void BELL;
