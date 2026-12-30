// 시작 파일: 화면 전환, 판 진행, 저장, 고리(1초 60번).
import { LEVELS, WORLDS } from './levels.js';
import { createGame, stepGame, starsOf, SQUIRRELS, GOALS } from './game.js';
import { botThink } from './bot.js';
import { ENEMY_TYPES } from './enemies.js';
import { loadSave, writeSave, recordClear, recordLoss, easeOf } from './save.js';
import { newRun, startWave, endWave, pickPower, POWERS, dayKey, daySeed } from './endless.js';
import { createView, loadArt, PLAYER_COLORS } from './render.js';
import { createInput } from './input.js';
import { playEvents, unlockAudio, setSound, setSong, musicTick, blip } from './audio.js';
import * as ui from './ui.js';

const { $, ic } = ui, view = createView($('#cv')), input = createInput(window); let save = loadSave();
const S = { game: null, kind: null, levelIndex: 0, theme: 'forest', paused: false, ended: false, series: null, run: null, auto: false, t: 0, stop: 0, slow: 0, demo: null, mapWorld: null, lesson: null, tipQ: [], tipT: 0, seed: null };
const coarse = matchMedia('(pointer: coarse)').matches || new URLSearchParams(location.search).has('touch'); let touch = coarse;
const keep = () => writeSave(save), sound = () => setSound(save.sound, save.music); sound(); view.shakeOn = save.shake; loadArt();

// ── 자리 잡기: 세로 휴대폰은 판 아래, 가로 휴대폰은 판 양옆이 조작 자리다
function layout() {
  const w = innerWidth, h = innerHeight, tall = h > w; document.body.classList.toggle('touch', touch); const top = S.game ? (tall && w <= 720 ? 88 : h < 500 ? 46 : 58) : 0, boss = S.game && LEVELS[S.levelIndex]?.boss && h >= 500 ? 26 : 0;
  view.resize(!S.game ? { top: 0, left: 0, right: 0, bottom: 0 } : touch ? (tall ? { top: top + boss, left: 0, right: 0, bottom: Math.min(270, Math.max(190, h - top - boss - w * 0.89)) } : { top, left: Math.max(150, w * 0.17), right: Math.max(150, w * 0.17), bottom: 4 }) : { top: top + boss, left: 0, right: 0, bottom: 10 });
  const z = $('#zone').style, b = $('#btn-bomb').style, k = $('#btn-skill').style, bottom = view.y + 208 * view.s, tip = $('#tip').style; tip.top = tall && touch ? bottom + 8 + 'px' : 'auto'; tip.bottom = tall && touch ? 'auto' : Math.max(6, h - bottom + 5) + 'px';
  if (tall) { z.width = '56%'; z.height = Math.max(150, h - bottom - 56) + 'px'; const mid = (h - bottom - 56) / 2; b.right = '20px'; b.bottom = Math.max(24, mid - 62) + 'px'; k.right = '118px'; k.bottom = Math.max(20, Math.min(mid + 12, h - bottom - 140)) + 'px'; } else { z.width = Math.max(150, view.x) + 'px'; z.height = h - 50 + 'px'; b.right = '18px'; b.bottom = '46px'; k.right = '30px'; k.bottom = '150px'; }
}
addEventListener('resize', layout); addEventListener('orientationchange', layout);

// ── 화면 전환
function show(id) {
  if (id !== 'game') { S.game = null; S.kind = null; S.run = null; ui.closeCard(); ui.tip(null); view.clear(); input.setOn(false); setSong('forest'); } ui.show(id); layout();
  if (id === 'title') ui.title(save, dayKey(), (i) => { save.char = i; keep(); blip(); show('title'); $(`#chars button:nth-child(${i + 1})`).focus(); });
  if (id === 'map') { if (S.mapWorld === null) S.mapWorld = LEVELS[save.unlocked].world; ui.map(save, S.mapWorld, startStage, (i) => { S.mapWorld = i; show('map'); }); }
  if (id === 'help') ui.help(touch); if (id === 'set') for (const k of ['sound', 'music', 'shake']) $('#set-' + k).setAttribute('aria-checked', String(!!save[k]));
}
for (const b of document.querySelectorAll('[data-go]')) b.addEventListener('click', () => show(b.dataset.go));
$('#btn-continue').addEventListener('click', () => startStage(save.unlocked)); $('#btn-map').addEventListener('click', () => { S.mapWorld = null; show('map'); }); $('#btn-help').addEventListener('click', () => show('help')); $('#btn-set').addEventListener('click', () => show('set'));
for (const k of ['sound', 'music', 'shake']) $('#set-' + k).addEventListener('click', () => { save[k] = !save[k]; keep(); sound(); view.shakeOn = save.shake; blip(); show('set'); });
$('#btn-vs').addEventListener('click', () => { for (const k of ['p2', 'p3', 'p4', 'level', 'rounds']) $('#vs-' + k).value = String(save.vs[k]); show('vs'); });
$('#btn-vs-start').addEventListener('click', () => { save.vs = { p2: $('#vs-p2').value, level: +$('#vs-level').value, p3: $('#vs-p3').value, p4: $('#vs-p4').value, rounds: +$('#vs-rounds').value }; keep(); startVersus(save.vs); });
$('#btn-endless').addEventListener('click', () => { save.endless.run ||= newRun(Math.floor(Math.random() * 1e8), save.char); keep(); startRun(save.endless.run); });
$('#btn-daily').addEventListener('click', () => { const day = dayKey(); if (save.daily.day !== day) save.daily = { day, wave: 0, score: 0 }; startRun(newRun(daySeed(day), save.char, day)); });

// ── 시작
const LAND = { shroom: 'forest', crystal: 'cave', ice: 'snow' }, landOf = (g, n) => LAND[g.land] || (n % 2 ? 'volcano' : 'marsh'); // 대전 판은 놓인 땅에 맞는 고장으로
function begin(kind, game, theme) {
  theme ||= landOf(game, S.series.round);
  Object.assign(S, { kind, game, theme, paused: false, ended: false, stop: 0, slow: 0, lesson: null, tipQ: [], tipT: 0 }); ui.closeCard(); ui.tip(null); view.clear(); ui.show('game'); input.setSolo(game.players.filter((p) => !p.cpu).length === 1); input.setOn(true); setSong(theme); layout(); ui.touchIcons(game.players[0].char, null); $('#btn-bomb b').textContent = '도토리'; document.activeElement?.blur?.();
}
function startStage(i) {
  const L = LEVELS[Math.max(0, Math.min(i, LEVELS.length - 1))]; S.levelIndex = L.index; S.run = null; const easy = easeOf(save, L.id);
  begin('campaign', createGame({ mode: 'campaign', level: L, stats: save.carry || undefined, char: save.char, ease: easy, tries: save.lost[L.id] || 0 }), WORLDS[L.world].id); ui.banner(`${L.id} ${L.name}`, easy ? `응원: 하트 ${3 + easy}개, 적이 조금 느리다` : GOALS[L.goal].text);
  if (L.index === 0 && !save.taught.includes('basic')) S.lesson = { step: 0, x: 1, y: 1, t: 0 };
  else { if (L.index === 1 && !save.taught.includes('kick')) teach('kick', ic('ar_a', 1.6, 2) + '도토리 쪽으로 계속 걸으면 차서 굴린다'); else if (L.index > 1 && !save.taught.includes('skill' + save.char)) teach('skill' + save.char, `${ic('i_k_' + SQUIRRELS[save.char].skill, 1.6)}${touch ? '파란 단추' : 'E'}: ${SQUIRRELS[save.char].skillName}. ${SQUIRRELS[save.char].desc}`); const T = L.terrain && ui.TERRAIN_TIP[L.terrain]; if (T && !save.taught.includes(L.terrain)) teach(L.terrain, ic(T[0], 1.6) + T[1]); }
}
function teach(id, html) { S.tipQ.push(html); if (id && !save.taught.includes(id)) { save.taught.push(id); keep(); } }
function startRun(run) { S.run = run; S.levelIndex = -1; const g = startWave(run); begin('endless', g, WORLDS[g.def.world].id); ui.banner(`${run.wave}번째 물결`, g.def.boss ? ENEMY_TYPES[g.def.boss].name : WORLDS[g.def.world].name); if (run.wave === 1) S.tipQ.push('물결을 넘길 때마다 힘을 하나 고른다'); }
function startVersus(cfg, again = false) {
  const cpu = { kind: 'cpu', level: cfg.level }, players = [{ kind: 'human' }, cfg.p2 === 'human' && !touch ? { kind: 'human' } : cpu]; if (cfg.p3 === 'cpu') players.push(cpu); if (cfg.p4 === 'cpu') players.push(cpu);
  if (!again || !S.series) S.series = { cfg, wins: players.map(() => 0), round: 0, need: Math.ceil(cfg.rounds / 2) }; S.series.round++; S.run = null; S.levelIndex = -1;
  begin('versus', createGame({ mode: 'versus', players, seed: S.seed ?? Math.floor(Math.random() * 1e9) }), null); ui.banner(`${S.series.round}번째 판`, players.map((p, i) => PLAYER_COLORS[i].name).join(' · '));
}
const again = () => (S.kind === 'campaign' ? startStage(S.levelIndex) : S.kind === 'versus' ? startVersus(S.series.cfg, true) : startRun(S.run)), leave = () => { if (S.kind === 'campaign') { S.mapWorld = LEVELS[S.levelIndex].world; show('map'); } else show('title'); };
function pause() { if (!S.game || S.ended || S.paused) return; S.paused = true; input.setOn(false); ui.card('<h2>잠깐 멈춤</h2>', [['계속', resume, true], ...(S.kind === 'endless' ? [] : [['처음부터', () => { if (S.kind === 'versus') S.series.round--; again(); }]]), [save.sound ? '소리 끄기' : '소리 켜기', () => { save.sound = !save.sound; keep(); sound(); S.paused = false; pause(); }], ['나가기', leave]]); }
function resume() { S.paused = false; ui.closeCard(); input.setOn(true); }
$('#btn-pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
addEventListener('keydown', (e) => { if (e.code === 'KeyR' && !e.repeat && !e.ctrlKey && !e.metaKey && S.kind === 'campaign' && (S.ended || !S.paused)) startStage(S.levelIndex); });

// ── 끝
function end() {
  const g = S.game; S.ended = true; input.setOn(false); ui.tip(null);
  if (S.kind === 'campaign') {
    const L = LEVELS[S.levelIndex]; if (g.status === 'won') {
      const bits = starsOf(g), was = save.best[L.id] || 0, firstBoss = L.boss && !save.cleared[L.id]; save = recordClear(save, L.index, L.id, g.score, g.players[0].stats, LEVELS.length, bits); keep(); const last = L.index === LEVELS.length - 1, mark = (b, t) => `<div>${ic(bits & b ? 'i_star' : 'i_star0', 3)}<span>${t}</span></div>`;
      ui.card(`<h2>${last ? '모든 씨앗을 되찾았다' : L.boss ? `${ui.eul(ENEMY_TYPES[L.boss].name)} 물리쳤다` : `${L.id} 깼다`}</h2><div class="stars3">${mark(1, '깨기')}${mark(2, L.goal === 'survive' ? '버티기' : `${L.par}초 안`)}${mark(4, '안 다치기')}</div><p>${Math.round(g.time)}초 · ${g.score}점${g.score > was && was ? ' · 새 기록' : ''}</p>${firstBoss && L.world < 3 ? `<p>${ic('sq' + (L.world + 1), 2)} <b>${SQUIRRELS[L.world + 1].name}</b> 합류. ${SQUIRRELS[L.world + 1].skillName}: ${SQUIRRELS[L.world + 1].desc}</p>` : ''}`, last ? [['끝없는 숲으로', () => { show('title'); $('#btn-endless').click(); }, true], ['판 고르기', leave]] : [[`다음 판 ${LEVELS[L.index + 1].id}`, () => startStage(L.index + 1), true], ...(bits === 7 ? [] : [['다시 하기', () => startStage(L.index)]]), ['판 고르기', leave]]);
    } else {
      save = recordLoss(save, L.id); keep(); const why = { enemy: '적에게 닿았다', fire: '불꽃에 데었다', time: '시간이 다 됐다', rock: '떨어진 것에 맞았다' }[g.players[0].why] || '쓰러졌다', G = g.goal, left = G.type === 'clear' ? `적 ${g.enemies.length}마리 남음` : G.type === 'boss' ? '대장의 힘 ' + Math.ceil(((g.enemies.find((e) => e.boss)?.hp || 0) / (g.enemies.find((e) => e.boss)?.maxHp || 1)) * 100) + '% 남음' : `${GOALS[G.type].name} ${G.n}/${G.need}`;
      ui.card(`<h2>${why}</h2><p>${left}</p>${easeOf(save, L.id) ? '<p>응원을 받아 하트가 늘고 적이 느려진다</p>' : ''}`, [['다시 하기', () => startStage(L.index), true], ['판 고르기', leave]]);
    }
  } else if (S.kind === 'endless') endRun(g);
  else {
    const se = S.series; if (g.winner !== null) { se.wins[g.winner]++; save.vsWins[g.winner] = (save.vsWins[g.winner] || 0) + 1; keep(); } const score = se.wins.map((w, i) => `${PLAYER_COLORS[i].name} ${w}`).join(' · '), champ = se.wins.findIndex((w) => w >= se.need);
    if (champ >= 0) ui.card(`<h2>${PLAYER_COLORS[champ].name} 우승</h2>${ic('sq' + champ, 4)}<p>${score}</p>`, [['다시 대전', () => { S.series = null; startVersus(se.cfg); }, true], ['처음으로', () => show('title')]]); else ui.card(`<h2>${g.winner === null ? '비겼다' : `${PLAYER_COLORS[g.winner].name} 승리`}</h2><p>${score}</p>`, [['다음 판', () => startVersus(se.cfg, true), true], ['그만하기', () => show('title')]]);
  }
}
function endRun(g) {
  const run = S.run, store = () => { if (run.day) { const d = save.daily; if (d.day !== run.day) save.daily = { day: run.day, wave: 0, score: 0 }; save.daily.wave = Math.max(save.daily.wave, run.wave); save.daily.score = Math.max(save.daily.score, run.score); } else { save.endless.wave = Math.max(save.endless.wave, run.wave); save.endless.score = Math.max(save.endless.score, run.score); } };
  if (g.status === 'won') { endWave(run, g); store(); keep(); offer(); return; }
  run.score += g.score; const best = run.day ? save.daily : save.endless, rec = run.score > best.score; store(); if (!run.day) save.endless.run = null; keep(); const top = run.day ? save.daily : save.endless;
  ui.card(`<h2>${run.wave}번째 물결까지 갔다</h2><p>${run.score}점${rec ? ' · 새 기록' : ''}</p><p>최고 ${top.wave}물결 · ${top.score}점</p>`, [['다시 하기', () => (run.day ? $('#btn-daily') : $('#btn-endless')).click(), true], ['처음으로', () => show('title')]]);
}
function offer() { const run = S.run; ui.card(`<h2>${run.wave - 1}번째 물결을 넘겼다</h2><p>힘을 하나 고른다</p>`, run.choices.map((id) => { const q = POWERS.find((w) => w.id === id), n = run.have[id] || 0; return [`${ic(q.icon, 2.2)}<b>${q.name}${n && q.max < 99 ? ` ${n + 1}` : ''}</b><span>${q.desc}</span>`, () => { if (pickPower(run, id)) { blip(); keep(); startRun(run); } }, 'pow']; })); }

// ── 한 줄 도움말: 처음 배우기 → 새 적 → 새 땅
function guide(dt) {
  const L = S.lesson, g = S.game, p = g.players[0]; if (L) {
    L.t += dt; const say = [touch ? '왼쪽 아래를 누른 채 밀어 걷는다' : '방향키로 걷는다', ic('i_acorn', 1.6) + (touch ? '덤불 옆에서 도토리 단추를 누른다' : '덤불 옆에서 스페이스로 도토리를 놓는다'), '붉게 비친 칸 밖으로 비킨다', ic('i_foe', 1.6) + '적이 지나갈 길에 놓고 비킨다'];
    if (L.step === 0 && Math.hypot(p.x - 1, p.y - 1) > 1) L.step = 1; if (L.step < 2 && g.events.some((e) => e.type === 'place')) { L.step = 2; L.t = 0; } if (L.step === 2 && g.events.some((e) => e.type === 'boom')) { L.step = 3; L.t = 0; } if (L.step === 3 && (L.t > 6 || g.events.some((e) => e.type === 'kill'))) { S.lesson = null; save.taught.push('basic'); keep(); ui.tip(null); return; } ui.tip(say[L.step]); return;
  }
  if (S.kind !== 'versus') for (const e of g.enemies) if (!save.met.includes(e.type) && e.wake < 1.2) { save.met.push(e.type); keep(); const T = ENEMY_TYPES[e.type]; S.tipQ.push(`${ic(e.type, T.boss ? 0.8 : 1.6)}${T.name}: ${T.tip || T.desc}`); }
  if (S.tipT > 0) { S.tipT -= dt; if (S.tipT <= 0) ui.tip(null); } else if (S.tipQ.length) { ui.tip(S.tipQ.shift()); S.tipT = 4.2; }
}

// ── 고리
const DT = 1 / 60;
function tick() {
  const g = S.game; if (!g || S.paused || S.ended || S.hold) return; if (S.stop > 0) { S.stop -= DT; return; }
  let inputs = input.read(); if (S.poke) { inputs = [S.poke]; S.poke = null; } if (S.auto) inputs = [botThink(g, g.players[0])]; stepGame(g, DT, inputs); playEvents(g.events); for (const e of g.events) { view.event(e, g, S.theme); if (e.type === 'kill') S.stop = Math.max(S.stop, 0.035); else if (e.type === 'bossHit' || e.type === 'hurt') S.stop = 0.08; else if (e.type === 'die') S.stop = 0.12; else if (e.type === 'bossDown') { S.stop = 0.14; S.slow = 0.8; } else if (e.type === 'goal' && g.exit) ui.banner('굴이 열렸다'); else if (e.type === 'item') ui.touchIcons(g.players[0].char, g.players[0].ammo?.kind); else if (e.type === 'place') ui.touchIcons(g.players[0].char, g.players[0].ammo?.kind); }
  guide(DT); if (g.status !== 'play') end();
}
// 첫 화면 뒤에서 컴퓨터 넷이 겨룬다
function demo() { let d = S.demo; if (!d || d.game.status !== 'play') { const n = (d?.n ?? -1) + 1; d = S.demo = { n, game: createGame({ mode: 'versus', seed: 40 + n * 7, players: [0, 1, 2, 3].map(() => ({ kind: 'cpu', level: 2 })) }) }; d.theme = landOf(d.game, n); view.clear(); } stepGame(d.game, DT, []); for (const e of d.game.events) view.event(e, d.game, d.theme); return d; }
let last = performance.now(), acc = 0;
function frame(now) {
  const real = Math.min(0.1, (now - last) / 1000); last = now; if (S.slow > 0) S.slow -= real; acc += real * (S.slow > 0 ? 0.35 : 1); input.pollPads(); if (input.takePause() && S.game) S.paused ? resume() : pause(); let n = 0;
  if (S.game) { while (acc >= DT && n++ < 6) { tick(); acc -= DT; } if (!S.paused) S.t += real; view.draw(S.game, S.theme, S.t, S.paused ? 0 : real); if (S.game) ui.hud(S, touch); } else { while (acc >= DT && n++ < 3) { demo(); acc -= DT; } if (S.demo) { S.t += real; view.shake = 0; view.draw(S.demo.game, S.demo.theme, S.t, real); } }
  if (acc > 0.2) acc = 0; musicTick(); requestAnimationFrame(frame);
}
input.bindTouch($('#zone'), $('#stick'), $('#btn-bomb'), $('#btn-skill')); for (const n of ['pointerdown', 'keydown', 'touchend']) addEventListener(n, unlockAudio, { passive: true });
addEventListener('pointerdown', (e) => { const t = e.pointerType === 'touch'; if (t && !touch) { touch = true; layout(); } }, { passive: true }); addEventListener('keydown', () => { if (touch && !coarse) { touch = false; layout(); } }); document.addEventListener('gesturestart', (e) => e.preventDefault());
show('title'); requestAnimationFrame(frame);

// 시험에서 쓰는 손잡이
window.__acorn = { get game() { return S.game; }, get state() { return { kind: S.kind, paused: S.paused, ended: S.ended, status: S.game?.status, levelIndex: S.levelIndex, series: S.series, run: S.run, theme: S.theme }; }, save: () => save, view, startStage, startVersus, startRun, newRun, autopilot(v) { S.auto = v; }, fast(n) { for (let i = 0; i < n && S.game && !S.ended; i++) { S.stop = 0; const h = S.hold; S.hold = false; tick(); S.hold = h; } return S.game?.status; }, step(i) { S.poke = i; const h = S.hold; S.hold = false; S.stop = 0; tick(); S.hold = h; }, freeze(v) { S.hold = v; }, setSeed(v) { S.seed = v; } };
