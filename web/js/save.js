// 저장(localStorage). 첫 판(2026-10)의 칸을 그대로 읽고 새 칸만 더한다. 저장소를 못 쓰는 브라우저에서도 게임은 돈다.
export const SAVE_KEY = 'acorn-pop-save-v1';
export function defaultSave() {
  return { v: 1, unlocked: 0, cleared: {}, best: {}, carry: null, sound: true, touch: 'auto', vs: { p2: 'cpu', level: 2, p3: 'none', p4: 'none', rounds: 3 }, vsWins: [0, 0, 0, 0],
    stars: {}, lost: {}, char: 0, met: [], taught: [], music: true, shake: true, endless: { wave: 0, score: 0, run: null }, daily: {} };
}
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), arr = (v) => (Array.isArray(v) ? v : []);
export function loadSave(storage = globalThis.localStorage) {
  try {
    const raw = storage && storage.getItem(SAVE_KEY); if (!raw) return defaultSave();
    const d = obj(JSON.parse(raw)), b = defaultSave(), s = { ...b, ...d, vs: { ...b.vs, ...obj(d.vs) }, cleared: obj(d.cleared), best: obj(d.best), stars: { ...obj(d.stars) }, lost: obj(d.lost), met: arr(d.met), taught: arr(d.taught), endless: { ...b.endless, ...obj(d.endless) }, daily: obj(d.daily) };
    s.unlocked = Math.max(0, Math.min(34, Math.floor(+s.unlocked || 0))); for (const id in s.cleared) if (s.cleared[id]) s.stars[id] = (s.stars[id] || 0) | 1; // 예전에 깬 판은 별 하나
    if (!charOpen(s, s.char)) s.char = 0; return s;
  } catch { return defaultSave(); }
}
export function writeSave(save, storage = globalThis.localStorage) { try { storage && storage.setItem(SAVE_KEY, JSON.stringify(save)); return true; } catch { return false; } }
// 보리·달래·먹쇠는 첫 세 대장을 이기면 함께한다
export const charOpen = (save, i) => i === 0 || (i > 0 && i < 4 && !!save.cleared[`${i}-7`]);
export const starCount = (bits) => (bits & 1) + ((bits >> 1) & 1) + ((bits >> 2) & 1);
export const easeOf = (save, id) => Math.max(0, Math.min(3, (save.lost[id] || 0) - 1));
// 판을 깼을 때(새 객체를 돌려준다)
export function recordClear(save, levelIndex, levelId, score, stats, total, stars = 1) {
  const s = { ...save, cleared: { ...save.cleared, [levelId]: true }, best: { ...save.best }, stars: { ...save.stars }, lost: { ...save.lost, [levelId]: 0 } };
  if (!(s.best[levelId] >= score)) s.best[levelId] = score;
  s.stars[levelId] = (s.stars[levelId] || 0) | stars; s.unlocked = Math.min(Math.max(save.unlocked, levelIndex + 1), total - 1);
  s.carry = { power: stats.power, bombs: stats.bombs, speed: stats.speed, shield: 0 }; return s;
}
export const recordLoss = (save, id) => ({ ...save, lost: { ...save.lost, [id]: (save.lost[id] || 0) + 1 } });
