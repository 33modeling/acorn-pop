// 끝없는 숲과 오늘의 숲: 물결마다 힘을 하나 고르고, 쓰러질 때까지 간다.
import { waveDef } from './levels.js';
import { createGame } from './game.js';
import { makeRng } from './rng.js';

export const POWERS = [
  { id: 'fire', icon: 'i_fire', name: '큰 불씨', desc: '불꽃 +1칸', max: 5 }, { id: 'bomb', icon: 'i_bomb', name: '큰 주머니', desc: '도토리 +1개', max: 5 }, { id: 'speed', icon: 'i_speed', name: '바람 신', desc: '걸음 +14%', max: 3 },
  { id: 'heart', icon: 'i_heart', name: '튼튼한 마음', desc: '하트 칸 +1, 하트 둘 채움', max: 4 }, { id: 'rest', icon: 'i_heart', name: '단잠', desc: '하트를 모두 채운다', max: 99 }, { id: 'shield', icon: 'i_shield', name: '잎사귀 갑옷', desc: '물결마다 방패 하나', max: 1 },
  { id: 'haste', icon: 'i_k_roll', name: '날쌘 재주', desc: '재주가 18% 빨리 찬다', max: 3 }, { id: 'thorn', icon: 'i_thorn', name: '밤송이 자루', desc: '물결마다 밤송이 넷', max: 1 }, { id: 'honey', icon: 'i_honey', name: '꿀단지', desc: '물결마다 꿀 도토리 넷', max: 1 },
];
export const newRun = (seed, char = 0, day = null) => ({ v: 1, seed, char, day, wave: 1, score: 0, hp: 3, maxHp: 3, stats: { power: 2, bombs: 2, speed: 1, shield: 0 }, have: {}, choices: null });
export function startWave(run) {
  const def = waveDef(run.wave, run.seed), g = createGame({ mode: 'endless', level: def, stats: { ...run.stats, shield: run.have.shield ? 1 : run.stats.shield }, char: run.char, seed: def.seed, haste: run.have.haste || 0, ammo: run.have.thorn && (!run.have.honey || run.wave % 2) ? { kind: 'thorn', n: 4 } : run.have.honey ? { kind: 'honey', n: 4 } : null });
  g.players[0].maxHp = run.maxHp; g.players[0].hp = run.hp; return g;
}
// 물결을 넘겼다: 점수와 몸을 옮기고 힘 셋을 뽑는다
export function endWave(run, game) {
  const p = game.players[0], r = makeRng(run.seed + run.wave * 57 + 5); run.score += game.score + run.wave * 100 + (p.hurts === 0 ? 200 : 0); run.hp = p.hp; run.stats = { ...p.stats }; run.wave++;
  const can = POWERS.filter((q) => (run.have[q.id] || 0) < q.max && !(q.id === 'rest' && run.hp >= run.maxHp - 1)); run.choices = r.shuffle(can).slice(0, 3).map((q) => q.id); return run;
}
export function pickPower(run, id) {
  if (!run.choices?.includes(id)) return false; run.have[id] = (run.have[id] || 0) + 1; const s = run.stats;
  if (id === 'fire') s.power = Math.min(8, s.power + 1); if (id === 'bomb') s.bombs = Math.min(8, s.bombs + 1); if (id === 'speed') s.speed = Math.min(4, s.speed + 1);
  if (id === 'heart') { run.maxHp++; run.hp = Math.min(run.maxHp, run.hp + 2); } if (id === 'rest') run.hp = run.maxHp; run.choices = null; return true;
}
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const daySeed = (k) => [...k].reduce((a, c) => (Math.imul(a, 31) + c.charCodeAt(0)) >>> 0, 7) % 1e8;
