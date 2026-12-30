// 판 35개(세계 5개 × 일반 6판 + 대장 1판)와 끝없는 숲의 물결, 대전 판. 씨앗과 무늬로 정해져 늘 똑같이 만들어진다.
import { baseArena, cloneGrid, getCell, setCell, bfs, isSolid, FLOOR, HARD, SOFT, WATER, CRYSTAL, SHROOM, BELL, CAGE, MUD, ICE, VENT, DIRS, key } from './grid.js';
import { makeRng } from './rng.js';

// terrain: 그 세계에만 있는 땅. 둘째 판부터 나온다. foes 는 [처음 나오는 판, 종류]
export const WORLDS = [
  { id: 'forest', name: '도토리 숲', boss: 'bossPine', bossName: '솔방울 대왕', terrain: 'shroom', foes: [[0, 'pine'], [2, 'frog'], [4, 'slime']],
    stages: ['숲 입구', '이끼 오솔길', '버섯 마당', '그루터기 갈림길', '나뭇잎 미로', '큰 참나무 아래'] },
  { id: 'marsh', name: '안개 늪', boss: 'bossToad', bossName: '늪두꺼비 할멈', terrain: 'water', foes: [[0, 'frog'], [0, 'pine'], [1, 'wisp'], [3, 'crow']],
    stages: ['갈대밭', '징검돌 다리', '물안개 웅덩이', '연잎 섬', '반딧불 둑', '늪 한가운데'] },
  { id: 'cave', name: '수정 동굴', boss: 'bossBat', bossName: '수정 박쥐', terrain: 'crystal', foes: [[0, 'turtle'], [0, 'slime'], [2, 'beetle'], [4, 'wisp']],
    stages: ['동굴 어귀', '종유석 복도', '빛나는 굴', '거꾸로 고드름', '메아리 방', '수정 심장'] },
  { id: 'snow', name: '눈꽃 고개', boss: 'bossBear', bossName: '눈보라 곰', terrain: 'ice', foes: [[0, 'fox'], [0, 'frog'], [2, 'mole'], [4, 'crow']],
    stages: ['첫눈 언덕', '얼음 개울', '눈사람 마을', '바람 골짜기', '고드름 숲', '고개 마루'] },
  { id: 'volcano', name: '잿빛 화산', boss: 'bossDragon', bossName: '잿불 용', terrain: 'vent', foes: [[0, 'beetle'], [0, 'fox'], [1, 'slime'], [2, 'mole'], [4, 'turtle']],
    stages: ['재 들판', '용암 개울', '검은 바위길', '숯불 굴', '연기 기둥', '분화구 가장자리'] },
];
export const STAGES_PER_WORLD = 7;
const PATTERNS = ['classic', 'rooms', 'ring', 'cross', 'zigzag', 'islands', 'spiral'];
const GOAL_ORDER = [['clear', 'seeds', 'bells', 'clear', 'cages', 'survive'], ['clear', 'cages', 'seeds', 'bells', 'clear', 'survive'], ['seeds', 'clear', 'bells', 'cages', 'survive', 'clear'], ['clear', 'bells', 'cages', 'survive', 'seeds', 'clear'], ['cages', 'clear', 'survive', 'seeds', 'bells', 'clear']];
export const SPAWN = { x: 1, y: 1 };
const SAFE = [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3]];

export const LEVELS = [];
for (let w = 0; w < WORLDS.length; w++) for (let s = 0; s < STAGES_PER_WORLD; s++) {
  const boss = s === STAGES_PER_WORLD - 1, W = WORLDS[w], goal = boss ? 'boss' : GOAL_ORDER[w][s], n = Math.min(3 + Math.floor(s * 0.5) + Math.floor(w * 0.6), 7);
  const items = boss ? ['fire', 'bomb', 'heart', 'shield', 'honey'] : ['fire', 'bomb', ['speed', 'thorn', 'heart'][s % 3], ['honey', 'heart', 'shield'][(s + w) % 3]];
  if (!boss && s >= 3) items.push('fire', 'thorn');
  LEVELS.push({
    id: `${w + 1}-${s + 1}`, index: LEVELS.length, world: w, stage: s, boss: boss ? W.boss : null, goal, name: boss ? `${W.bossName}의 둥지` : W.stages[s], seed: 9173 + w * 101 + s * 17,
    pattern: boss ? 'classic' : PATTERNS[(s + w) % 6], softDensity: boss ? 0.16 : Math.min(0.3 + 0.03 * s + 0.02 * w, 0.52) - (goal === 'survive' ? 0.12 : 0), terrain: s || w ? W.terrain : null,
    enemyTypes: goal === 'survive' && w === 3 ? ['frog', 'pine', 'fox'] : W.foes.filter(([at]) => s >= at).map(([, t]) => t), enemyCount: boss ? 0 : goal === 'clear' ? n : goal === 'survive' ? 2 : Math.max(2, n - 2), items,
    time: goal === 'survive' ? 45 + w * 3 : boss ? 240 : 200 + w * 10 + (s === 5 ? 30 : 0), par: boss ? 75 + w * 12 : goal === 'survive' ? 999 : goal === 'clear' ? 80 + n * 6 : 90 + w * 6,
    // 세계에 처음 들어가도 너무 약하지 않게 받는 기본 능력
    baseStats: { power: Math.min(1 + Math.ceil(w * 0.75) + (s > 2 ? 1 : 0), 4), bombs: Math.min(1 + Math.ceil(w * 0.75) + (s > 0 ? 1 : 0), 4), speed: Math.min(Math.floor((w + 1) / 2), 2), shield: 0 },
  });
}
// 끝없는 숲의 n 번째 물결(1부터). 세 물결마다 세계가 바뀌고 다섯 번째마다 대장이 온다.
export function waveDef(n, seed) {
  const boss = n % 5 === 0, w = boss ? (n / 5 - 1) % 5 : Math.floor((n - 1) / 3) % 5, W = WORLDS[w], r = makeRng(seed + n * 977), pool = [...new Set(WORLDS.slice(0, Math.min(5, 1 + Math.floor(n / 2.5))).flatMap((q) => q.foes.map(([, t]) => t)))];
  return { id: `w${n}`, index: -1, wave: n, world: w, stage: 6, boss: boss ? W.boss : null, goal: boss ? 'boss' : 'clear', name: `${n}번째 물결`, seed: seed + n * 131, pattern: boss ? 'classic' : r.pick(PATTERNS), softDensity: boss ? 0.14 : 0.24 + r() * 0.12, terrain: W.terrain,
    enemyTypes: r.shuffle(pool).slice(0, 4), enemyCount: boss ? Math.min(3, Math.floor(n / 10)) : Math.min(3 + Math.floor(n * 0.55), 11), items: boss ? ['heart', 'fire', 'honey'] : ['fire', r.pick(['bomb', 'speed', 'thorn', 'honey']), ...(n % 3 === 0 ? ['heart'] : [])], time: 180, par: 60, noExit: true, baseStats: { power: 2, bombs: 2, speed: 1, shield: 0 } };
}

function patternCells(name) {
  const out = [];
  const add = (x, y) => out.push([x, y]);
  switch (name) {
    case 'rooms':
      for (let y = 1; y <= 11; y++) if (y !== 3 && y !== 9 && y % 2 === 1) { add(5, y); add(9, y); }
      break;
    case 'ring':
      for (let x = 3; x <= 11; x++) if (x !== 7 && x % 2 === 1) { add(x, 3); add(x, 9); }
      for (let y = 3; y <= 9; y++) if (y !== 6 && y % 2 === 1) { add(3, y); add(11, y); }
      break;
    case 'cross':
      for (let x = 3; x <= 11; x += 2) if (x !== 7) add(x, 6);
      for (let y = 3; y <= 9; y += 2) if (y !== 5 && y !== 7) add(7, y);
      break;
    case 'zigzag':
      for (let i = 0; i < 6; i++) { add(3 + i * 2, 1 + ((i * 3) % 5) * 2); add(1 + ((i * 2) % 6) * 2 + 1, 4 + (i % 3) * 2); }
      break;
    case 'islands':
      for (const [cx, cy] of [[4, 4], [10, 4], [4, 8], [10, 8]]) { add(cx + 1, cy); add(cx - 1, cy); add(cx, cy + 1); }
      break;
    case 'spiral':
      for (let x = 3; x <= 11; x += 2) add(x, 3);
      for (let y = 5; y <= 9; y += 2) add(11, y);
      for (let x = 9; x >= 5; x -= 2) add(x, 9);
      add(5, 7); add(7, 5);
      break;
    default: break;
  }
  return out;
}

// 끝까지 못 지나가는 칸을 뺀 나머지가 모두 한 덩어리로 이어져 있는지
export function connectedNonHard(g, from = SPAWN) {
  const dist = bfs(g, from.x, from.y, (x, y) => !isSolid(getCell(g, x, y)));
  for (let i = 0; i < g.cells.length; i++) if (!isSolid(g.cells[i]) && dist[i] < 0) return false;
  return true;
}
// 세계의 땅을 놓는다. 길을 끊는 자리에는 놓지 않는다.
function lay(g, kind, rng, floors, n = 1) {
  const free = () => floors.filter((c) => getCell(g, c.x, c.y) === FLOOR && !g.ground[c.y * g.w + c.x]), put = (c, v) => { setCell(g, c.x, c.y, v); if (connectedNonHard(g)) return true; setCell(g, c.x, c.y, FLOOR); return false; };
  const spread = (many, gap, v) => { const got = []; for (const c of rng.shuffle(free())) { if (got.length >= many) break; if (got.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < gap)) continue; if (put(c, v)) got.push(c); } return got; };
  const paint = (many, v) => { for (const c of rng.shuffle(free()).slice(0, many)) g.ground[c.y * g.w + c.x] = v; };
  if (kind === 'shroom') spread(Math.round(4 * n), 3, SHROOM);
  else if (kind === 'crystal') spread(Math.round(5 * n), 3, CRYSTAL);
  else if (kind === 'water') {
    for (const c of spread(Math.round(4 * n), 4, WATER)) for (const D of rng.shuffle([...DIRS]).slice(0, 3)) { const q = { x: c.x + D.dx, y: c.y + D.dy }; if (getCell(g, q.x, q.y) === FLOOR && floors.some((f) => f.x === q.x && f.y === q.y)) put(q, WATER); }
    paint(Math.round(12 * n), MUD);
  } else if (kind === 'ice') { for (let y = 1; y < g.h - 1; y++) if (rng() < 0.45) for (let x = 1; x < g.w - 1; x++) if (getCell(g, x, y) === FLOOR && floors.some((f) => f.x === x && f.y === y)) g.ground[y * g.w + x] = ICE; }
  else if (kind === 'vent') { const got = []; for (const c of rng.shuffle(free())) if (got.length < Math.round(7 * n) && !got.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 3)) { got.push(c); g.ground[c.y * g.w + c.x] = VENT; } }
}

export function buildLevel(def) {
  const rng = makeRng(def.seed), g = baseArena(), safe = new Set(SAFE.map(([x, y]) => key(x, y))), far = (c) => Math.abs(c.x - SPAWN.x) + Math.abs(c.y - SPAWN.y);
  // 1) 무늬 바위
  for (const [x, y] of patternCells(def.pattern)) { if (getCell(g, x, y) !== FLOOR || safe.has(key(x, y))) continue; setCell(g, x, y, HARD); if (!connectedNonHard(g)) setCell(g, x, y, FLOOR); }
  const floors = []; for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) if (getCell(g, x, y) === FLOOR && !safe.has(key(x, y))) floors.push({ x, y });
  const exit = def.noExit ? null : def.boss ? { x: g.w - 2, y: g.h - 2 } : null;
  // 대장이 설 가운데는 비운다
  const keep = new Set(); if (def.boss) { for (const [x, y] of [[7, 7], [6, 7], [8, 7], [7, 6], [7, 8]]) { if (y % 2 || x % 2) setCell(g, x, y, FLOOR); keep.add(key(x, y)); } keep.add(key(g.w - 2, g.h - 2)); }
  // 2) 땅과 등돌
  if (def.terrain) lay(g, def.terrain, rng, floors.filter((c) => !keep.has(key(c.x, c.y))), def.boss ? 0.6 : 1);
  const bells = [];
  if (def.goal === 'bells') for (const c of rng.shuffle([[4, 4], [10, 4], [4, 8], [10, 8], [8, 6], [6, 2], [2, 6], [12, 6]].map(([x, y]) => ({ x, y })))) { if (bells.length >= (def.world > 2 ? 4 : 3)) break; if (getCell(g, c.x, c.y) === HARD && !bells.some((b) => Math.abs(b.x - c.x) + Math.abs(b.y - c.y) < 4) && DIRS.some((D) => !isSolid(getCell(g, c.x + D.dx, c.y + D.dy)))) { setCell(g, c.x, c.y, BELL); bells.push(c); } }
  // 3) 덤불
  const open = () => floors.filter((c) => getCell(g, c.x, c.y) === FLOOR && !keep.has(key(c.x, c.y))), softs = () => floors.filter((c) => getCell(g, c.x, c.y) === SOFT);
  for (const c of open()) if (g.ground[c.y * g.w + c.x] !== VENT && rng() < def.softDensity) setCell(g, c.x, c.y, SOFT);
  const seeds = def.goal === 'seeds' ? 5 : 0, need = def.items.length + seeds + 5;
  while (softs().length < need) { const c = rng.pick(open()); setCell(g, c.x, c.y, SOFT); }
  // 4) 굴, 우리, 숨은 것
  let out = exit; if (!out && !def.noExit) { const l = softs().sort((a, b) => far(b) - far(a)); out = rng.pick(l.slice(0, Math.max(3, Math.floor(l.length * 0.3)))); }
  const cages = []; if (def.goal === 'cages') { for (const c of rng.shuffle([...floors])) { if (cages.length >= 3) break; if (![FLOOR, SOFT].includes(getCell(g, c.x, c.y)) || far(c) < 5 || (out.x === c.x && out.y === c.y) || cages.some((q) => Math.abs(q.x - c.x) + Math.abs(q.y - c.y) < 5)) continue; g.ground[c.y * g.w + c.x] = 0; setCell(g, c.x, c.y, CAGE); cages.push({ x: c.x, y: c.y }); } }
  const hidden = new Map(), pool = rng.shuffle(softs().filter((c) => !(out && c.x === out.x && c.y === out.y))); [...Array(seeds).fill('seed'), ...def.items].forEach((t, i) => { const c = pool[i]; if (c) hidden.set(key(c.x, c.y), t); });
  // 5) 적: 출발점에서 먼 빈 바닥
  const enemies = [], used = new Set(), spots = () => open().filter((c) => far(c) >= 7 && !used.has(key(c.x, c.y)) && !(out && c.x === out.x && c.y === out.y));
  if (def.boss) { enemies.push({ type: def.boss, x: 7, y: 7 }); used.add(key(7, 7)); }
  for (let i = 0; i < def.enemyCount; i++) {
    let l = spots(); if (!l.length) { const c = softs().filter((c) => far(c) >= 7 && !hidden.has(key(c.x, c.y)) && !(out && c.x === out.x && c.y === out.y))[0]; if (!c) break; setCell(g, c.x, c.y, FLOOR); l = spots(); }
    const c = rng.pick(l); used.add(key(c.x, c.y)); enemies.push({ type: def.enemyTypes[i % def.enemyTypes.length], x: c.x, y: c.y });
  }
  return { grid: g, spawn: [{ ...SPAWN }], enemies, hidden, exit: out ? { x: out.x, y: out.y } : null, bells: bells.map((c) => ({ x: c.x, y: c.y })), cages, need: { seeds, bells: bells.length, cages: cages.length, survive: def.time }[def.goal] || 0, time: def.time };
}

// 대전 판: 네 귀퉁이 출발, 덤불 70%, 덤불 40% 에 아이템
export function buildVersus(seed, density = 0.7) {
  const rng = makeRng(seed);
  const g = baseArena();
  const spawns = [{ x: 1, y: 1 }, { x: 13, y: 11 }, { x: 13, y: 1 }, { x: 1, y: 11 }];
  const safe = new Set();
  for (const s of spawns) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) safe.add(key(s.x + dx, s.y + dy));
  const hidden = new Map();
  const bag = ['fire', 'fire', 'fire', 'bomb', 'bomb', 'bomb', 'speed', 'speed', 'shield', 'thorn', 'honey'];
  // 양쪽이 같게 놓는다(가운데를 돌려 겹침)
  const kind = ['shroom', 'crystal', 'ice', null][Math.floor(rng() * 4)], spots = []; if (kind === 'ice') { for (let y = 3; y < 10; y += 3) for (let x = 1; x < g.w - 1; x++) if (getCell(g, x, y) === FLOOR && !safe.has(key(x, y))) g.ground[y * g.w + x] = ICE; } else if (kind) for (const [x, y] of [[4, 5], [7, 3]]) spots.push([x, y], [g.w - 1 - x, g.h - 1 - y]);
  for (const [x, y] of spots) { setCell(g, x, y, kind === 'shroom' ? SHROOM : CRYSTAL); if (!connectedNonHard(g)) setCell(g, x, y, FLOOR); }
  for (let y = 1; y < g.h - 1; y++) for (let x = 1; x < g.w - 1; x++) {
    if (getCell(g, x, y) !== FLOOR || safe.has(key(x, y))) continue;
    if (rng() < density) {
      setCell(g, x, y, SOFT);
      if (rng() < 0.4) hidden.set(key(x, y), rng.pick(bag));
    }
  }
  return { grid: g, spawn: spawns, enemies: [], hidden, exit: null, time: 150, kind };
}

export function levelGrid(def) { return cloneGrid(buildLevel(def).grid); }
