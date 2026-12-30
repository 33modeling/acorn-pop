// 불꽃이 뻗는 칸과 연쇄. 화면을 모르는 순수 함수다.
//
// - 놓인 칸에서 네 쪽으로 power 칸까지 뻗는다. 바위·등돌 앞에서 멈추고 물은 지나간다.
// - 덤불과 우리는 그 칸까지 태우고 멈춘다(밤송이 도토리는 덤불을 뚫고 간다). 한 연쇄 안에서는 다 계산한 뒤 한꺼번에 부순다.
// - 바닥의 아이템은 타고 불꽃이 멈춘다. 씨앗은 타지 않는다(itemAt 이 거짓을 돌려준다).
// - 다른 도토리나 통통버섯에 닿으면 그것도 같은 순간에 터진다. 버섯은 두 칸씩 뻗는다.
// - 수정에 닿으면 양옆으로 꺾여 간다. 한 번 터질 때 수정마다 한 번만 꺾인다.
import { getCell, HARD, SOFT, WATER, CRYSTAL, SHROOM, BELL, CAGE, DIRS, key } from './grid.js';

export const SHROOM_POWER = 2;

// world: { grid, bombAt(x,y) -> bomb|null, itemAt?(x,y) -> bool }
export function blastCells(world, ox, oy, power, kind = 'a') {
  const out = { cells: [{ x: ox, y: oy, part: 'center', dir: null }], soft: [], bombs: [], items: [], bells: [], cages: [], shrooms: [] };
  const bent = new Set();
  const ray = (sx, sy, D, n) => {
    for (let i = 1; i <= n; i++) {
      const x = sx + D.dx * i, y = sy + D.dy * i, c = getCell(world.grid, x, y);
      if (c === HARD) return;
      if (c === BELL) { out.bells.push({ x, y }); return; }
      const add = (part, more) => out.cells.push({ x, y, part, dir: D.name, ...more });
      if (c === CRYSTAL) {
        add('end', { glow: true });
        if (bent.has(key(x, y))) return;
        bent.add(key(x, y));
        for (const P of DIRS) if ((P.dx === 0) !== (D.dx === 0)) ray(x, y, P, Math.max(2, n - i));
        return;
      }
      if (c === SOFT) { out.soft.push({ x, y }); add('end', { soft: true }); if (kind === 'thorn' && i < n) continue; return; }
      if (c === CAGE) { out.cages.push({ x, y }); add('end', { soft: true }); return; }
      if (c === SHROOM) { out.shrooms.push({ x, y }); add('end'); return; }
      const b = c === WATER ? null : world.bombAt(x, y);
      if (b) { add('end'); out.bombs.push(b); return; }
      if (world.itemAt && world.itemAt(x, y)) { add('end'); out.items.push({ x, y }); return; }
      add(i === n ? 'end' : 'arm');
    }
  };
  for (const D of DIRS) ray(ox, oy, D, power);
  return out;
}

const RANK = { arm: 1, end: 0, center: 2 };
const flat = (dir) => dir === 'left' || dir === 'right';

// 터질 도토리에서 시작해 연쇄를 모두 푼다. 도토리는 {x,y,power,kind?,exploded} 이고 exploded 를 바꾼다.
// 돌려주는 값: order(터진 도토리), flames(칸 → 모양), soft·items·bells·cages·shrooms, depth(연쇄 깊이)
export function resolveChain(world, startBombs) {
  const queue = startBombs.filter((b) => !b.exploded).map((b) => ({ b, depth: 0 }));
  for (const q of queue) q.b.exploded = true;
  const order = [], flames = new Map(), depth = new Map(), found = { soft: new Map(), items: new Map(), bells: new Map(), cages: new Map(), shrooms: new Map() };
  for (let i = 0; i < queue.length; i++) {
    const { b, depth: d } = queue[i], r = blastCells(world, b.x, b.y, b.power, b.kind), look = b.kind === 'honey' ? 'sweet' : b.kind === 'ember' ? 'ember' : 'fire';
    if (!b.shroom) order.push(b);
    depth.set(b, d);
    for (const c of r.cells) {
      const k = key(c.x, c.y), prev = flames.get(k);
      if (!prev || RANK[c.part] > RANK[prev.part] || (prev.dir && c.dir && prev.dir !== c.dir && c.part !== 'center')) {
        flames.set(k, { ...c, ...(prev && prev.dir && c.dir && flat(prev.dir) !== flat(c.dir) ? { part: 'center' } : null), look: prev?.look === 'sweet' ? 'sweet' : look });
      }
    }
    for (const name in found) for (const s of r[name]) {
      if (name === 'shrooms' && !found.shrooms.has(key(s.x, s.y))) queue.push({ b: { x: s.x, y: s.y, power: SHROOM_POWER, shroom: true, exploded: true, owner: b.owner }, depth: d + 1 });
      found[name].set(key(s.x, s.y), s);
    }
    for (const nb of r.bombs) if (!nb.exploded) { nb.exploded = true; queue.push({ b: nb, depth: d + 1 }); }
  }
  const list = (n) => [...found[n].values()];
  return { order, flames, soft: list('soft'), items: list('items'), bells: list('bells'), cages: list('cages'), shrooms: list('shrooms'), depth };
}

// 버섯이 이어 주는 칸까지 더한 불꽃 칸
export function reachOf(world, b) {
  const first = blastCells(world, b.x, b.y, b.power, b.kind), out = { cells: [...first.cells], bombs: [...first.bombs], soft: [...first.soft], bells: [...first.bells], cages: [...first.cages] }, seen = new Set(), todo = [...first.shrooms];
  while (todo.length) {
    const s = todo.pop(), k = key(s.x, s.y); if (seen.has(k)) continue; seen.add(k);
    const r = blastCells(world, s.x, s.y, SHROOM_POWER); for (const n in out) out[n].push(...r[n]); todo.push(...r.shrooms);
  }
  return out;
}

// 아직 안 터진 도토리들이 언제 어느 칸을 태울지 미리 센다(연쇄로 앞당겨지는 시간까지).
// 돌려주는 값: 칸마다 남은 초, 안전하면 Infinity
export function dangerMap(world, bombs, flames = [], marks = []) {
  const g = world.grid, danger = new Float32Array(g.w * g.h).fill(Infinity), live = bombs.filter((b) => !b.exploded);
  const t = new Map(live.map((b) => [b, b.fuse])), reach = new Map(live.map((b) => [b, reachOf(world, b)]));
  let changed = true;
  for (let guard = 0; changed && guard < live.length + 1; guard++) {
    changed = false;
    for (const b of live) for (const nb of reach.get(b).bombs) if (t.has(nb) && t.get(b) < t.get(nb)) { t.set(nb, t.get(b)); changed = true; }
  }
  const low = (c, v) => { const i = c.y * g.w + c.x; if (v < danger[i]) danger[i] = v; };
  for (const b of live) for (const c of reach.get(b).cells) low(c, t.get(b));
  for (const m of marks) low(m, Math.max(0, m.t));
  for (const f of flames) low(f, 0);
  return danger;
}
