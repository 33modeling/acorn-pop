// 화면 글과 단추. 게임 상태를 받아 그리기만 하고, 무엇을 할지는 main.js 가 정한다.
import { ART, SIZE } from './art-map.js';
import { WORLDS, LEVELS, STAGES_PER_WORLD } from './levels.js';
import { SQUIRRELS, GOALS } from './game.js';
import { ITEMS } from './items.js';
import { ENEMY_TYPES } from './enemies.js';
import { charOpen, starCount } from './save.js';
import { PLAYER_COLORS, art } from './render.js';

export const $ = (s) => document.querySelector(s);
// 받침에 따라 을/를
export const eul = (w) => w + ((w.charCodeAt(w.length - 1) - 0xac00) % 28 ? '을' : '를');
// 묶음 그림에서 한 칸을 오려 글 속에 넣는다
export function ic(name, k = 1.5, col = 0) { const m = ART[name]; if (!m) return ''; const [x, y, w, h] = m; return `<i class="ic" aria-hidden="true" style="width:${w * k}px;height:${h * k}px;background-size:${SIZE[0] * k}px ${SIZE[1] * k}px;background-position:${-(x + col * w) * k}px ${-y * k}px"></i>`; }
const set = (el, html) => { if (el.__h !== html) { el.__h = html; el.innerHTML = html; } };
export const stars = (bits, k = 1.25) => `<span class="st" aria-label="별 ${starCount(bits)}개">${[1, 2, 4].map((b) => ic(bits & b ? 'i_star' : 'i_star0', k)).join('')}</span>`;
export const goalIcon = (g) => ({ clear: 'i_foe', boss: 'i_foe', seeds: 'i_seed', bells: 'bell1', cages: 'cage', survive: 'i_time' })[g];
export const STORY = ['솔방울 대왕이 씨앗을 덤불 속에 숨겼다. 붉은 버섯은 함께 터진다.', '물에 빠진 도토리는 터지지 않고, 진흙에서는 걸음이 느리다.', '분홍 수정은 불꽃을 양옆으로 꺾는다.', '얼음에서는 미끄러지고 도토리도 멀리 구른다.', '불구멍은 붉어진 뒤 불을 뿜는다. 용이 놓은 불씨는 차서 돌려준다.'];
export const TERRAIN_TIP = { shroom: ['shroom', '붉은 버섯은 불꽃이 닿으면 크게 터진다'], water: ['lotus', '물에 굴러간 도토리는 사라진다. 진흙은 걸음이 느리다'], crystal: ['crystal', '수정에 닿은 불꽃은 양옆으로 꺾인다'], ice: ['ice', '얼음에서는 손을 떼도 조금 미끄러진다'], vent: ['vent', '불구멍이 붉어지면 비킨다. 적도 불에 맞는다'] };

export function show(id) { for (const el of document.querySelectorAll('.screen')) el.classList.toggle('on', el.id === 'scr-' + id); $('#play').hidden = id !== 'game'; const s = document.getElementById('scr-' + id); if (s) s.scrollTop = 0; }

export function title(save, day, pickChar) {
  const L = LEVELS[save.unlocked], done = save.cleared['5-7']; $('#btn-continue').textContent = done ? '한 번 더 모험' : save.unlocked > 0 || save.cleared['1-1'] ? `이어하기 ${L.id}` : '모험 시작';
  const run = save.endless.run; $('#btn-endless').textContent = run ? `끝없는 숲 ${run.wave}물결부터` : '끝없는 숲'; $('#btn-daily').textContent = save.daily.day === day && save.daily.wave ? `오늘의 숲 ${save.daily.wave}물결` : '오늘의 숲';
  const box = $('#chars'); box.innerHTML = ''; SQUIRRELS.forEach((s, i) => {
    const open = charOpen(save, i), b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(save.char === i)); b.innerHTML = `<span class="${open ? '' : 'lock'}">${ic('sq' + i, 2.5)}</span>${open ? s.name : '잠김'}`;
    b.setAttribute('aria-label', open ? `${s.name}, 재주 ${s.skillName}` : `잠김, ${eul(WORLDS[i - 1].bossName)} 이기면 열림`); b.addEventListener('click', () => (open ? pickChar(i) : (($('#char-desc').textContent = `${eul(WORLDS[i - 1].bossName)} 이기면 함께한다`)))); box.appendChild(b);
  }); const c = SQUIRRELS[save.char]; $('#char-desc').textContent = `${c.name}의 재주 ${c.skillName}: ${c.desc}`;
}
export function map(save, world, go, turn) {
  const tabs = $('#world-tabs'), grid = $('#stage-grid'); tabs.innerHTML = grid.innerHTML = ''; $('#star-sum').innerHTML = `${ic('i_star')}${LEVELS.reduce((a, L) => a + starCount(save.stars[L.id] || 0), 0)}/${LEVELS.length * 3}`;
  WORLDS.forEach((w, i) => { const b = document.createElement('button'), open = i * STAGES_PER_WORLD <= save.unlocked; b.innerHTML = open ? w.name.split(' ')[1] : '잠김'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', w.name); b.setAttribute('aria-selected', String(i === world)); b.disabled = !open; b.addEventListener('click', () => turn(i)); tabs.appendChild(b); });
  $('#world-desc').textContent = `${WORLDS[world].name} · ${STORY[world]}`;
  for (const L of LEVELS.filter((l) => l.world === world)) { const b = document.createElement('button'), open = L.index <= save.unlocked; b.disabled = !open; if (L.boss) b.className = 'boss'; b.innerHTML = `<span>${L.id} ${stars(save.stars[L.id] || 0)}</span><span>${open ? L.name : '잠김'}</span><span class="g">${ic(goalIcon(L.goal), 1.25)}${GOALS[L.goal].name}</span>`; if (save.best[L.id]) b.title = `최고 ${save.best[L.id]}점`; b.addEventListener('click', () => go(L.index)); grid.appendChild(b); }
}
export function help(touch) {
  const li = (icon, name, text) => `<li>${icon}<span><b>${name}</b> ${text}</span></li>`, box = $('#help-body');
  box.innerHTML = `<section><h3>조작</h3><ul>${touch ? li('', '걷기', '화면 왼쪽 아래를 누른 채 민다') + li(ic('i_acorn', 2), '도토리', '오른쪽 큰 단추') + li(ic('i_k_roll', 2), '재주', '오른쪽 작은 단추. 다시 차면 밝아진다') : li('', '걷기', '방향키 또는 W A S D') + li(ic('i_acorn', 2), '도토리', '스페이스 (Z, F, J)') + li(ic('i_k_roll', 2), '재주', 'E (X, K, 시프트)') + li('', '그 밖에', 'R 다시 하기, Esc 멈춤. 게임패드는 A 도토리, B 재주')}</ul></section>
  <section><h3>도토리</h3><ul>${li(ic('ac_a', 2), '놓기', '2.4초 뒤 네 방향으로 터진다. 붉게 비친 칸은 곧 탄다') + li(ic('ar_a', 2, 2), '차기', '도토리 쪽으로 계속 걸으면 굴러간다. 적이 맞으면 어지럽다') + li(ic('f_fire', 2, 1), '연쇄', '불꽃이 닿은 도토리와 버섯도 바로 터진다')}</ul></section>
  <section><h3>할 일</h3><ul>${Object.entries(GOALS).map(([k, g]) => li(ic(goalIcon(k), 2), g.name, g.text)).join('')}</ul></section>
  <section><h3>아이템</h3><ul>${Object.entries(ITEMS).map(([k, v]) => li(ic('i_' + k, 2), v.name, v.desc)).join('')}</ul></section>
  <section><h3>다람쥐</h3><ul>${SQUIRRELS.map((s, i) => li(ic('sq' + i, 2), s.name, `${s.skillName}: ${s.desc}`)).join('')}</ul></section>
  <section><h3>적과 대장</h3><ul>${Object.entries(ENEMY_TYPES).map(([k, v]) => li(ic(k, v.boss ? 1.25 : 2), v.name, `${v.desc}${v.tip ? '. ' + v.tip : ''}`)).join('')}</ul></section>`;
}
// 놀이 위 막대
export function hud(S, touch) {
  const g = S.game, p = g.players[0], t = Math.max(0, Math.ceil(g.timeLeft)), G = g.goal, warn = g.goal?.type !== 'survive' && !G?.done && t <= 30; let hearts, goal;
  if (g.solo) { hearts = !art.ready ? '♥'.repeat(Math.max(0, p.hp)) : Array.from({ length: Math.min(8, p.maxHp) }, (_, i) => ic(i < p.hp ? 'i_heart' : 'i_heart0', 1.6)).join('') + (p.stats.shield ? ic('i_shield', 1.5) : '');
    const boss = g.enemies.find((e) => e.boss), num = G.done ? (g.exit ? '굴로 들어간다' : '넘겼다') : G.type === 'clear' ? `남은 적 ${g.enemies.length}` : G.type === 'boss' ? '대장' : G.type === 'survive' ? `버티기 ${Math.max(0, G.need - G.n)}초` : `${{ seeds: '씨앗', bells: '등돌', cages: '아기' }[G.type]} ${G.n}/${G.need}`; goal = ic(G.done && g.exit ? 'exit1' : goalIcon(G.type), 1.5) + (S.run ? `${S.run.wave}물결 · ` : '') + num;
    const bar = $('#boss'); bar.hidden = !boss; if (boss) { bar.firstElementChild.textContent = ENEMY_TYPES[boss.type].name; bar.querySelector('i').style.width = (boss.hp / boss.maxHp) * 100 + '%'; }
  } else { hearts = g.players.map((q) => `<span style="opacity:${q.alive ? 1 : 0.35};display:flex;align-items:center;color:${PLAYER_COLORS[q.slot].scarf}">${ic('sq' + q.char, 1.6)}${S.series.wins[q.slot]}</span>`).join(''); goal = `${S.series.round}번째 판`; $('#boss').hidden = true; }
  set($('#hearts'), hearts); set($('#goal'), goal); set($('#clock'), G?.type === 'survive' ? '' : `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`); $('#clock').classList.toggle('warn', warn);
  set($('#stats'), g.solo ? `<span>${ic('i_fire', 1.4)}${p.stats.power}</span><span>${ic('i_bomb', 1.4)}${p.stats.bombs}</span><span>${ic('i_speed', 1.4)}${p.stats.speed + 1}</span>${p.ammo ? `<span>${ic('i_' + p.ammo.kind, 1.3)}${p.ammo.n}</span>` : ''}${touch ? '' : `<span>${ic('i_k_' + SQUIRRELS[p.char].skill, 1.4)}${p.cd > 0 ? Math.ceil(p.cd) : 'E'}</span>`}` : ''); set($('#score'), g.solo ? `${(S.run ? S.run.score : 0) + g.score}` : '');
  if (touch) { const s = SQUIRRELS[p.char], b = $('#btn-skill'), cd = p.cd > 0 ? Math.round((1 - p.cd / s.cd) * 100) : 100; b.style.setProperty('--cd', cd + '%'); b.classList.toggle('wait', cd < 100); set(b.querySelector('b'), s.skillName.split(' ').pop()); }
}
export function touchIcons(char, kind) { for (const [id, name, k] of [['#btn-skill', 'i_k_' + SQUIRRELS[char].skill, 1.9], ['#btn-bomb', kind && kind !== 'a' ? 'i_' + kind : 'i_acorn', 2.6]]) { const b = $(id), t = document.createElement('i'); t.innerHTML = ic(name, k); if (b.__n !== name) { b.__n = name; b.replaceChild(t.firstElementChild, b.firstElementChild); } } }
export function banner(big, small = '') { const b = $('#banner'); b.innerHTML = `${big}${small ? `<small>${small}</small>` : ''}`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(b.__t); b.__t = setTimeout(() => { b.classList.remove('show'); b.innerHTML = ''; }, 1750); }
export function tip(html) { const t = $('#tip'); t.hidden = !html; if (html) set(t, html); }
// 가운데 창. buttons: [글, 할 일, 큰 단추?]
export function card(html, buttons = []) {
  const o = $('#overlay'); o.innerHTML = `<div class="card">${html}<div class="btns"></div></div>`; const box = o.querySelector('.btns'); for (const [label, fn, big] of buttons) { const b = document.createElement('button'); b.innerHTML = label; if (big) b.className = big === true ? 'big' : big; b.addEventListener('click', fn); box.appendChild(b); } o.hidden = false; setTimeout(() => { if (!o.hidden) box.querySelector('button')?.focus({ preventScroll: true }); }, 260);
}
export const closeCard = () => { $('#overlay').hidden = true; $('#overlay').innerHTML = ''; };
