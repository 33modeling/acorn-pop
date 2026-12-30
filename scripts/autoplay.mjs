// 자동 플레이: 판마다 봇이 끝까지 깨는지 본다. node scripts/autoplay.mjs [판 번호...]
import { LEVELS } from '../web/js/levels.js';
import { createGame } from '../web/js/game.js';
import { play } from './sim.mjs';

export function autoplay(def, { tries = 0, god = false } = {}) {
  const g = play(createGame({ mode: 'campaign', level: def, tries, godMode: god }), 'good', tries);
  return { id: def.id, status: g.status, seconds: Math.round(g.time), why: g.players[0].why, enemiesLeft: g.enemies.length, stats: { ...g.players[0].stats } };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const pick = process.argv.slice(2).map(Number);
  for (const def of pick.length ? pick.map((i) => LEVELS[i]) : LEVELS) console.log(JSON.stringify(autoplay(def)));
}
