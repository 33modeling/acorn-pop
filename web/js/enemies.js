// 적과 대장. 칸 가운데에서 가운데로만 움직이고, 가운데에 닿을 때마다 다음 할 일을 고른다.
// 위험한 짓은 모두 예고(tell·marks)가 먼저 나오고 뒤에 빈틈(stun)이 온다.
import { DIRS, SOFT, WATER, FLOOR, groundAt, getCell, inside, key, MUD, ICE } from './grid.js';

export const ENEMY_TYPES = {
  pine: { name: '솔방울이', speed: 1.6, hp: 1, score: 100, desc: '아무 데나 굴러다닌다', tip: '지나갈 길에 도토리를 놓고 비켜난다' },
  frog: { name: '통통개구리', speed: 3.4, hp: 1, score: 150, desc: '도토리와 덤불을 한 칸 뛰어넘는다', tip: '가두지 말고 내려앉을 자리를 노린다' },
  slime: { name: '먹보', speed: 1.5, hp: 1, score: 200, desc: '도토리를 삼키고 부풀어 터진다', tip: '도토리를 먹이고 멀리 떨어진다' },
  wisp: { name: '안개불', speed: 1.2, hp: 1, score: 200, desc: '덤불과 물을 지나다닌다', ghost: true, tip: '덤불이 없는 줄에서 기다린다' },
  crow: { name: '도둑까치', speed: 2.4, hp: 1, score: 250, desc: '떨어진 아이템을 훔쳐 난다', fly: true, tip: '터뜨리면 훔친 것을 떨어뜨린다' },
  turtle: { name: '돌껍질 거북', speed: 1.1, hp: 2, score: 400, desc: '맞으면 껍데기에 숨는다', tip: '숨은 껍데기를 차서 다른 적에게 굴린다' },
  beetle: { name: '딱정이', speed: 1.8, hp: 1, score: 300, desc: '위험하면 등껍질을 닫는다', tip: '닫은 등이 열릴 때 터지게 놓는다' },
  fox: { name: '여우불', speed: 1.8, hp: 1, score: 300, desc: '줄이 맞으면 몸을 떨고 돌진한다', tip: '떨 때 옆으로 비키면 벽에 박고 어지럽다' },
  mole: { name: '꾀돌이 두더지', speed: 2.1, hp: 1, score: 400, desc: '불꽃을 피하고 땅속으로 다가온다', tip: '흙이 솟는 자리에 도토리를 놓는다' },
  bossPine: { name: '솔방울 대왕', speed: 1.7, hp: 3, score: 2000, boss: true, desc: '줄을 따라 구르고 벽에 박으면 어지럽다' },
  bossToad: { name: '늪두꺼비 할멈', speed: 1.8, hp: 6, score: 2500, boss: true, desc: '높이 뛰어 그림자가 진 곳에 내려앉는다' },
  bossBat: { name: '수정 박쥐', speed: 1.4, hp: 4, score: 3000, boss: true, ghost: true, desc: '줄이 맞으면 돌진하고 수정을 떨어뜨린다' },
  bossBear: { name: '눈보라 곰', speed: 2.0, hp: 7, score: 3500, boss: true, desc: '눈덩이를 던지고, 돌진하다 박으면 어지럽다' },
  bossDragon: { name: '잿불 용', speed: 2.4, hp: 12, score: 5000, boss: true, desc: '불을 뿜고 불씨를 놓는다. 불씨를 차서 되돌린다' },
};

let nextId = 1;
export function makeEnemy(type, x, y, rng) {
  const T = ENEMY_TYPES[type];
  if (!T) throw new Error('모르는 적: ' + type);
  return { id: 'e' + nextId++, type, x, y, tx: x, ty: y, dir: null, hp: T.hp, maxHp: T.hp, alive: true, boss: !!T.boss, ghost: !!T.ghost, fly: !!T.fly,
    inv: 0, wake: 0, t: rng ? rng() * 2 : 0, phase: 0, air: 0, under: 0, dash: 0, tell: 0, stun: 0, shell: 0, curl: 0, rest: 0, fat: 0, loot: null, face: 1, look: 'down', walkT: 0, hitT: 9, slide: null, n: 0 };
}
// 이 칸에 들어갈 수 있나
export function enemyPassable(g, bombAt, x, y, e) {
  if (!inside(g, x, y) || x < 1 || y < 1 || x > g.w - 2 || y > g.h - 2) return false;
  if (e.fly) return true;
  const c = getCell(g, x, y);
  if (c !== FLOOR && !(e.ghost && (c === SOFT || c === WATER))) return false;
  return e.type === 'slime' || !bombAt(x, y);
}
export const touchable = (e) => !(e.air > 0) && !(e.under > 0) && !(e.shell > 0 && !e.slide) && !(e.fat > 0);

const options = (e, ctx) => DIRS.filter((D) => ctx.passable(e.tx + D.dx, e.ty + D.dy, e));
const isReverse = (a, b) => a && b && a.dx === -b.dx && a.dy === -b.dy;
const same = (a, b) => a && b && a.dx === b.dx && a.dy === b.dy;
function wander(e, ctx, keep = 0.7) {
  const opts = options(e, ctx); if (!opts.length) return null;
  if (e.dir && opts.some((D) => same(D, e.dir)) && ctx.rng() < keep) return e.dir;
  const fwd = opts.filter((D) => !isReverse(D, e.dir)); return ctx.rng.pick(fwd.length ? fwd : opts);
}
function chase(e, ctx, range) {
  const dist = ctx.playerDist(e); if (!dist) return null;
  const w = ctx.grid.w, here = dist[e.ty * w + e.tx]; if (here < 0 || here > range) return null;
  let best = null, bd = here;
  for (const D of options(e, ctx)) { const d = dist[(e.ty + D.dy) * w + e.tx + D.dx]; if (d >= 0 && d < bd) { bd = d; best = D; } }
  return best;
}
function toward(e, ctx, t, range = 99) {
  let best = null, bd = Math.abs(t.x - e.tx) + Math.abs(t.y - e.ty); if (bd > range) return null;
  for (const D of options(e, ctx)) { const d = Math.abs(t.x - e.tx - D.dx) + Math.abs(t.y - e.ty - D.dy); if (d < bd) { bd = d; best = D; } } return best;
}
function smart(e, ctx) {
  if (ctx.rng() < 0.2) return wander(e, ctx, 0.5); // 다섯 번에 한 번은 허둥댄다
  const danger = ctx.danger(), w = ctx.grid.w, at = (D) => danger[(e.ty + D.dy) * w + e.tx + D.dx], opts = options(e, ctx), safe = opts.filter((D) => at(D) > 1.2);
  if (danger[e.ty * w + e.tx] < Infinity) return opts.length ? opts.slice().sort((a, b) => at(b) - at(a))[0] : null;
  const c = chase(e, ctx, 10); if (c && safe.includes(c) && ctx.rng() < 0.7) return c;
  if (!safe.length) return null;
  return e.dir && safe.some((D) => same(D, e.dir)) && ctx.rng() < 0.6 ? e.dir : ctx.rng.pick(safe);
}
// 사람이 곧은 줄에 있고 사이가 트였으면 그 방향
export function aligned(e, ctx, range = 14) {
  for (const p of ctx.players) {
    const px = Math.round(p.x), py = Math.round(p.y); if ((px !== e.tx && py !== e.ty) || (px === e.tx && py === e.ty)) continue;
    const D = DIRS.find((d) => d.dx === Math.sign(px - e.tx) && d.dy === Math.sign(py - e.ty)), n = Math.abs(px - e.tx) + Math.abs(py - e.ty); if (n > range) continue;
    let ok = true; for (let i = 1; i < n && ok; i++) ok = ctx.passable(e.tx + D.dx * i, e.ty + D.dy * i, e); if (ok) return { D, n };
  }
  return null;
}
const near = (e, ctx) => ctx.players.reduce((b, p) => { const d = Math.abs(p.x - e.tx) + Math.abs(p.y - e.ty); return !b || d < b.d ? { p, d } : b; }, null);

function choose(e, ctx) {
  if (e.dash > 0) { if (e.dir && ctx.passable(e.tx + e.dir.dx, e.ty + e.dir.dy, e)) return e.dir; e.dash = 0; e.stun = e.boss ? 1.7 : 1.2; e.t = 0; ctx.event('bonk', e.x, e.y); return null; }
  switch (e.type) {
    case 'frog': {
      // 막힌 도토리·덤불 너머 한 칸이 비었으면 뛰어넘는다
      const D = e.dir; if (D && !ctx.passable(e.tx + D.dx, e.ty + D.dy, e) && ctx.passable(e.tx + D.dx * 2, e.ty + D.dy * 2, e) && [FLOOR, SOFT].includes(getCell(ctx.grid, e.tx + D.dx, e.ty + D.dy))) return { ...D, long: 2 };
      const opts = options(e, ctx); return opts.length ? (D && opts.some((o) => same(o, D)) && ctx.rng() < 0.85 ? D : ctx.rng.pick(opts)) : null;
    }
    case 'slime': { let b = null; for (const q of ctx.bombs) if (!q.roll) { const d = Math.abs(q.x - e.tx) + Math.abs(q.y - e.ty); if (d <= 5 && (!b || d < b.d)) b = { q, d }; } return (b && toward(e, ctx, b.q)) || wander(e, ctx, 0.7); }
    case 'crow': { let b = null; if (!e.loot) for (const q of ctx.loot()) { const d = Math.abs(q.x - e.tx) + Math.abs(q.y - e.ty); if (!b || d < b.d) b = { q, d }; } if (b) return toward(e, ctx, b.q) || wander(e, ctx); const p = near(e, ctx); return (!e.loot && p && ctx.rng() < 0.35 && toward(e, ctx, { x: Math.round(p.p.x), y: Math.round(p.p.y) })) || wander(e, ctx, 0.75); }
    case 'wisp': return wander(e, ctx, 0.5);
    case 'fox': return (ctx.rng() < 0.5 && chase(e, ctx, 7)) || wander(e, ctx, 0.6);
    case 'mole': return smart(e, ctx);
    case 'bossBat': return (ctx.rng() < 0.6 && chase(e, ctx, 30)) || wander(e, ctx, 0.6);
    case 'bossBear': return (ctx.rng() < 0.75 && chase(e, ctx, 40)) || wander(e, ctx, 0.6);
    case 'bossDragon': case 'bossPine': case 'bossToad': return (ctx.rng() < 0.5 ? chase(e, ctx, 40) : null) || wander(e, ctx, 0.7);
    default: return wander(e, ctx, e.type === 'turtle' ? 0.8 : 0.7);
  }
}
export const angry = (e) => e.boss && e.hp <= e.maxHp / 2;
export function enemySpeed(e, ctx = null) {
  let s = ENEMY_TYPES[e.type].speed; if (angry(e)) s *= 1.2; if (e.dash > 0) s = e.boss ? 8 : 7;
  if (ctx) { s *= ctx.ease || 1; if (!e.fly && !e.ghost) { const x = Math.round(e.x), y = Math.round(e.y), g = groundAt(ctx.grid, x, y); if (g === MUD) s *= 0.65; else if (g === ICE) s *= 1.2; if (ctx.syrup.has(key(x, y))) s *= 0.3; } }
  return s;
}
function step(e, D) { e.dir = D; const n = D.long || 1; e.tx += D.dx * n; e.ty += D.dy * n; e.long = n; if (D.dx) e.face = D.dx; e.look = D.name; }

// 한 칸씩 걷기. 가는 중에 앞 칸이 막히면 왔던 칸으로 돌아선다.
export function walk(e, dist, ctx) {
  let left = dist;
  for (let guard = 0; guard < 8 && left > 1e-9; guard++) {
    if (Math.abs(e.x - e.tx) < 1e-6 && Math.abs(e.y - e.ty) < 1e-6) {
      e.x = e.tx; e.y = e.ty; if (atCenter(e, ctx)) return;
      const D = choose(e, ctx); if (!D) { if (!e.stun) e.dir = null; return; } step(e, D);
    } else if (e.dir && !ctx.passable(e.tx, e.ty, e)) {
      const n = e.long || 1; e.tx -= e.dir.dx * n; e.ty -= e.dir.dy * n; e.dir = DIRS.find((d) => isReverse(d, e.dir)); e.dash = 0; e.look = e.dir.name;
    }
    const dx = e.tx - e.x, dy = e.ty - e.y, d = Math.abs(dx) + Math.abs(dy), m = Math.min(d, left); e.walkT += m;
    if (d <= left) { e.x = e.tx; e.y = e.ty; left -= d; } else { e.x += Math.sign(dx) * left; e.y += Math.sign(dy) * left; left = 0; }
  }
}
function charge(e, ctx, D, tell) { e.tell = tell; e.aim = D; e.look = D.name; if (D.dx) e.face = D.dx; e.t = 0; ctx.event('tell', e.x, e.y); for (let i = 1; i < 14 && ctx.passable(e.tx + D.dx * i, e.ty + D.dy * i, e); i++) ctx.mark(e.tx + D.dx * i, e.ty + D.dy * i, tell, 'path', e.id); }

// 칸 가운데에 닿을 때 하는 일. true 면 이번 장면은 더 움직이지 않는다.
function atCenter(e, ctx) {
  if (e.dash > 0) return false;
  const mad = angry(e);
  switch (e.type) {
    case 'frog': return e.phase > 0.45; // 0.45초 뛰고 0.35초 쉰다
    case 'slime': return ctx.eat(e);
    case 'crow': ctx.steal(e); return false;
    case 'fox': { if (e.t < 2.2) return false; const a = aligned(e, ctx, 7); if (!a) return false; charge(e, ctx, a.D, 0.6); return true; }
    case 'beetle': if (e.rest <= 0) { const a = near(e, ctx); if (ctx.danger()[e.ty * ctx.grid.w + e.tx] < 0.9 || (a && a.d < 1.6)) { e.curl = 1.5; e.rest = 3.6; ctx.event('curl', e.x, e.y); return true; } } return false;
    case 'mole': if (e.t > 6) { const c = ctx.spot(2, 4); if (c) { e.t = 0; e.under = 1.7; e.land = c; ctx.mark(c.x, c.y, 1.7, 'dirt', e.id); ctx.event('dig', e.x, e.y); return true; } } return false;
    case 'bossPine': {
      if (e.t > (mad ? 2.6 : 3.4)) { const a = aligned(e, ctx) || { D: options(e, ctx).sort((p, q) => run(e, ctx, q) - run(e, ctx, p))[0] }; if (a.D && run(e, ctx, a.D) >= 2) { if (++e.n % 2 === 0 && ctx.countType('pine') < (mad ? 3 : 2)) ctx.spawnEnemy('pine', e.tx, e.ty); charge(e, ctx, a.D, mad ? 0.55 : 0.75); return true; } } return false;
    }
    case 'bossToad': if (e.t > (mad ? 2.4 : 3.4)) { const c = ctx.spot(0, 3); if (c) { e.t = 0; e.air = 1.25; e.land = c; e.from = { x: e.x, y: e.y }; ctx.mark(c.x, c.y, 1.25, 'shadow', e.id); for (const D of DIRS) for (let i = 1; i <= (mad ? 2 : 1); i++) { if (getCell(ctx.grid, c.x + D.dx * i, c.y + D.dy * i) !== FLOOR) break; ctx.mark(c.x + D.dx * i, c.y + D.dy * i, 1.35, 'quake', e.id); } ctx.event('jump', e.x, e.y); return true; } } return false;
    case 'bossBat': {
      if (e.t > (mad ? 2 : 2.8)) { const a = aligned(e, ctx, 9); if (a && ++e.n % 2) { charge(e, ctx, a.D, 0.7); return true; } }
      if (e.t > 3.6) { e.t = 0; e.stun = 0.9; for (let i = 0; i < (mad ? 7 : 5); i++) { const c = ctx.spot(0, 4); if (c) ctx.mark(c.x, c.y, 1.1, 'rock', e.id); } ctx.event('cry', e.x, e.y); return true; } return false;
    }
    case 'bossBear': {
      const a = e.t > (mad ? 2.2 : 3) && aligned(e, ctx); if (!a) return false;
      if (++e.n % 2) { e.t = 0; e.stun = 0.5; e.look = a.D.name; for (let i = 1; i <= (mad ? 6 : 4) && ctx.passable(e.tx + a.D.dx * i, e.ty + a.D.dy * i, e); i++) ctx.mark(e.tx + a.D.dx * i, e.ty + a.D.dy * i, 0.7 + i * 0.07, 'snow', e.id); ctx.event('cry', e.x, e.y); } else charge(e, ctx, a.D, 0.6);
      return true;
    }
    case 'bossDragon': {
      const a = e.t > (mad ? 2.4 : 3.2) && aligned(e, ctx, 9);
      if (a) { e.t = 0; e.stun = 1.3; e.look = a.D.name; const ways = mad ? [a.D, DIRS.find((d) => isReverse(d, a.D))] : [a.D]; for (const D of ways) for (let i = 1; i <= 8 && ctx.passable(e.tx + D.dx * i, e.ty + D.dy * i, e); i++) ctx.mark(e.tx + D.dx * i, e.ty + D.dy * i, 0.75 + i * 0.04, 'flame', e.id); ctx.event('cry', e.x, e.y); return true; }
      if (e.rest <= 0 && ctx.layBomb(e.tx, e.ty, mad ? 3 : 2, e.id)) e.rest = mad ? 2.6 : 3.6; return false;
    }
    default: return false;
  }
}
const run = (e, ctx, D) => { let n = 0; while (D && n < 13 && ctx.passable(e.tx + D.dx * (n + 1), e.ty + D.dy * (n + 1), e)) n++; return n; };

// 한 장면 갱신
export function updateEnemy(e, dt, ctx) {
  if (!e.alive) return;
  e.hitT += dt; if (e.inv > 0) e.inv -= dt; if (e.rest > 0) e.rest -= dt;
  if (e.wake > 0) { e.wake -= dt; return; } // 판을 시작하고 잠깐은 졸고 있다
  if (e.fat > 0) { e.fat -= dt; if (e.fat <= 0) ctx.burst(e); return; }
  if (e.air > 0) { e.air -= dt; const k = 1 - Math.max(0, e.air) / 1.25; if (e.from) { e.x = e.from.x + (e.land.x - e.from.x) * k; e.y = e.from.y + (e.land.y - e.from.y) * k; } if (e.air <= 0) { e.x = e.tx = e.land.x; e.y = e.ty = e.land.y; e.dir = null; e.stun = 1.4; ctx.event('land', e.x, e.y); } return; }
  if (e.under > 0) { e.under -= dt; if (e.under <= 0) { e.x = e.tx = e.land.x; e.y = e.ty = e.land.y; e.dir = null; e.stun = 0.7; ctx.event('pop', e.x, e.y); } return; }
  if (e.slide) { ctx.slideShell(e, dt); return; }
  if (e.shell > 0) { e.shell -= dt; if (e.shell <= 0) { e.tx = Math.round(e.x); e.ty = Math.round(e.y); e.dir = null; } return; }
  if (e.stun > 0) { e.stun -= dt; if (e.stun <= 0) e.t = 0; return; }
  if (e.tell > 0) { e.tell -= dt; if (e.tell <= 0) { e.dash = 9; e.dir = e.aim; ctx.event('dash', e.x, e.y); } return; }
  if (e.curl > 0) { e.curl -= dt; return; }
  e.t += dt; if (e.type === 'frog') e.phase = (e.phase + dt) % 0.8;
  walk(e, enemySpeed(e, ctx) * dt, ctx);
}
// 불꽃에 맞았을 때: 'down' 쓰러짐 · 'hurt' 아직 버팀 · 'block' 막음 · null 안 맞음
export function hurtEnemy(e) {
  if (!e.alive || e.inv > 0 || e.air > 0 || e.under > 0) return null;
  if (e.curl > 0) { e.inv = 0.6; return 'block'; }
  e.hp--; e.hitT = 0;
  if (e.hp <= 0) { e.alive = false; return 'down'; }
  if (e.type === 'turtle') { e.shell = 4.5; e.inv = 0.7; e.x = e.tx = Math.round(e.x); e.y = e.ty = Math.round(e.y); e.dir = null; } else { e.inv = e.boss ? 1.5 : 1; if (e.boss) { e.tell = 0; e.dash = 0; e.stun = Math.min(e.stun, 0.3); } }
  return 'hurt';
}
