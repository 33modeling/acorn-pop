// 화면 없이 봇으로 균형을 잰다.
//   node scripts/sim.mjs levels|endless [판 수] [idle|random|good|all] [세계 1~5] [다람쥐 0~3] [판 이름]
// 가만히 · 아무거나(아무 쪽으로 걷고 아무 때나 누름) · 잘하는(bot.js, 0.12초에 한 번 생각)
import { LEVELS } from '../web/js/levels.js';
import { createGame, stepGame, starsOf } from '../web/js/game.js';
import { botThink } from '../web/js/bot.js';
import { newRun, startWave, endWave, pickPower } from '../web/js/endless.js';
import { makeRng } from '../web/js/rng.js';

export function play(g, kind, seed, limit = 400) {
  const R = makeRng(seed + 99); let inp = { dx: 0, dy: 0 }, k = 0, t = 0;
  while (g.status === 'play' && g.time < limit) {
    if (kind === 'random') { if (--k < 0) { k = 15 + R() * 45; const d = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(R() * 4)]; inp = { dx: d[0], dy: d[1], bomb: R() < 0.45, skill: R() < 0.3 }; } }
    else if (kind === 'good' && (t -= 1 / 60) <= 0) { inp = botThink(g, g.players[0]); t = 0.12; }
    stepGame(g, 1 / 60, [inp]); inp = { ...inp, bomb: false, skill: false };
  }
  return g;
}
export function endless(kind, seed, char = 0) {
  const run = newRun(seed, char), order = ['heart', 'fire', 'bomb', 'shield', 'speed', 'haste', 'rest', 'honey', 'thorn']; let time = 0;
  while (run.wave < 60) { const g = play(startWave(run), kind, seed + run.wave, 240); time += g.time; if (g.status !== 'won') { run.score += g.score; break; } endWave(run, g); pickPower(run, kind === 'good' ? order.find((o) => run.choices.includes(o)) : run.choices[0]); }
  return { wave: run.wave, score: run.score, time };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , mode = 'levels', n = '10', kinds = 'all', world = '0', char = '0', only = ''] = process.argv, N = +n, avg = (l, f) => l.reduce((a, b) => a + f(b), 0) / (l.length || 1);
  for (const kind of kinds === 'all' ? ['idle', 'random', 'good'] : [kinds]) {
    if (mode === 'endless') { const l = Array.from({ length: N }, (_, i) => endless(kind, 1000 + i * 37, +char)); console.log(`끝없는 숲 ${kind}: 물결 평균 ${avg(l, (r) => r.wave).toFixed(1)} 최고 ${Math.max(...l.map((r) => r.wave))} 최저 ${Math.min(...l.map((r) => r.wave))} · ${avg(l, (r) => r.time).toFixed(0)}초 · ${avg(l, (r) => r.score).toFixed(0)}점`); continue; }
    for (const L of LEVELS) { if ((+world && L.world !== +world - 1) || (only && L.id !== only)) continue; const l = Array.from({ length: N }, (_, i) => play(createGame({ level: L, tries: i, char: +char }), kind, i)), won = l.filter((g) => g.status === 'won'), why = {}; for (const g of l) if (g.status !== 'won') why[g.status === 'lost' ? g.players[0].why : '못 끝냄'] = (why[g.status === 'lost' ? g.players[0].why : '못 끝냄'] || 0) + 1; console.log(`${L.id} ${L.goal} ${kind}: ${won.length}/${N} · ${avg(l, (g) => g.time).toFixed(0)}초 · 맞음 ${avg(l, (g) => g.players[0].hurts).toFixed(1)} · 별 ${avg(won, (g) => { const s = starsOf(g); return (s & 1) + ((s >> 1) & 1) + ((s >> 2) & 1); }).toFixed(1)} ${JSON.stringify(why)}`); }
  }
}
