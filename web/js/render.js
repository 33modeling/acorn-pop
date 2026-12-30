// 그리기: 판(240×208)을 정수 배로 또렷하게 그린 뒤 창에 맞춰 줄인다. 판 바깥은 그 세계의 나무로 채운다.
// 그림(art/acorn.webp)을 못 읽으면 같은 자리에 색 도형을 그려 그대로 놀 수 있다.
import { ART } from './art-map.js';
import { HARD, SOFT, WATER, CRYSTAL, SHROOM, BELL, CAGE, MUD, ICE, VENT, unkey } from './grid.js';
import { dangerOf } from './game.js';
import { angry } from './enemies.js';

export const TS = 16;
export const art = { img: null, ready: false };
export function loadArt(url = 'art/acorn.webp') { const i = new Image(); i.onload = () => { const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; k.getContext('2d').drawImage(i, 0, 0); art.img = k; art.ready = true; }; i.onerror = () => {}; i.src = url; }
export const PLAYER_COLORS = [{ name: '도담', scarf: '#4b9bff' }, { name: '보리', scarf: '#ff5b7d' }, { name: '달래', scarf: '#35b36a' }, { name: '먹쇠', scarf: '#ffb52e' }];
export const calm = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const THEMES = {
  forest: { floor: '#6fa53a', edge: '#33591f', shade: 'rgba(24,48,10,.35)', dust: '#c5e86c' }, marsh: { floor: '#4f7d70', edge: '#1f3f3a', shade: 'rgba(8,34,30,.4)', dust: '#a6e0b4' },
  cave: { floor: '#65589a', edge: '#241f45', shade: 'rgba(18,12,50,.42)', dust: '#b9a8ff' }, snow: { floor: '#dfe9f5', edge: '#7f9fbd', shade: 'rgba(70,100,140,.32)', dust: '#ffffff' }, volcano: { floor: '#6b4038', edge: '#2e1613', shade: 'rgba(28,6,2,.45)', dust: '#ff9b5e' },
};
const FALL = { sq: '#e8883a', roll: '#e8883a', lie: '#e8883a', baby: '#ffc98a', ac: '#c98a3c', ar: '#c98a3c', f: '#ffb52e', i: '#ffe17a', boss: '#d6503f', h: '#7b6a55', s: '#3f8f35', t: '#2f6b2a', pine: '#8a5a2b', frog: '#7dc142', wisp: '#e8f6ff', fox: '#ff6b2e', mole: '#8a5648', turtle: '#4fb08e', crow: '#4a5aa8', slime: '#f38ac0', beetle: '#d23440', shell: '#4fb08e', curl: '#d23440', water: '#4fb4e8', mud: '#7a5a3c', ice: '#bfe6ff', shroom: '#e84b4b', crystal: '#ff9bc0', cage: '#c98a3c', bell0: '#7f8a70', bell1: '#ffc94f', exit0: '#8a4a2a', exit1: '#2a1410', syrup: '#ffcf57', vent: '#3a1c18', hole: '#2a1a14', dirt: '#8a4a2a', lotus: '#7fdc5a' };
const DIRCOL = { down: 0, up: 1, left: 2, right: 3 };

// 걸음은 움직인 거리로만 넘어간다. 벽을 밀거나 서 있으면 발이 멈춘다.
export function squirrelPose(p, t) {
  if (p.roll) return { row: 0, stride: 0, reach: 0, roll: true }; if (p.leap) return { row: 1, stride: 0, reach: 0 };
  if (p.placeT < 0.16) return { row: 5, stride: 0, reach: 1 }; if (p.castT < 0.14) return { row: 5, stride: 0, reach: 0 };
  if (p.moving) return { row: Math.floor(((p.walkT * 1.1) % 1) * 4), stride: 1, reach: 0 }; return { row: Math.floor(t * 2.2) % 2 ? 4 : 0, stride: 0, reach: 0 };
}

let c = null, K = 4; // 지금 그리는 판과 배율
// 그림 하나: 발 자리를 (x, y) 에 맞춘다. o: {sx, sy, a, rot, white}
function spr(name, col, row, x, y, o) {
  const m = ART[name]; if (!m) return; const [ax, ay, w, h, cols, rows, fx, fy] = m, ch = c; ch.save(); ch.translate(Math.round(x * K) / K, Math.round(y * K) / K); if (o) { if (o.a !== undefined) ch.globalAlpha *= o.a; if (o.rot) ch.rotate(o.rot); if (o.sx || o.sy) ch.scale(o.sx || 1, o.sy || 1); }
  if (art.ready) ch.drawImage(art.img, ax + (((col % cols) + cols) % cols) * w, ay + Math.min(rows - 1, row) * h, w, h, -fx, -fy, w, h);
  else { ch.fillStyle = FALL[name] || FALL[name.split('_')[0].replace(/\d$/, '')] || (name.startsWith('boss') ? FALL.boss : name[1] === '_' ? '#888' : '#fff'); if (fx === 0) ch.fillRect(0, 0, w, h); else { ch.beginPath(); ch.ellipse(w / 2 - fx, h / 2 - fy, w * 0.42, h * 0.42, 0, 0, 7); ch.fill(); } }
  ch.restore();
}
const shadow = (x, y, r = 5, a = 0.28) => { c.fillStyle = `rgba(0,0,0,${a})`; c.beginPath(); c.ellipse(x, y, r, r * 0.42, 0, 0, 7); c.fill(); };
export const drawSprite = (ctx, name, col, row, x, y, k = 1) => { const pc = c, pk = K; c = ctx; K = k; ctx.imageSmoothingEnabled = false; spr(name, col, row, x, y); c = pc; K = pk; };

export function createView(canvas) {
  const main = canvas.getContext('2d'), bg = document.createElement('canvas'), ground = document.createElement('canvas'); bg.className = 'cvbg'; canvas.before?.(bg); // 바깥 숲은 뒤에 깔아 두고 다시 그리지 않는다
  const V = { x: 0, y: 0, s: 2, w: 0, h: 0, dpr: 1, fx: [], bits: [], texts: [], shake: 0, flash: 0, key: '', groundKey: '', shakeOn: true };
  // 놀이판 자리. insets: 위 막대와 아래 조작 자리
  V.resize = (insets) => {
    V.dpr = Math.min(2, window.devicePixelRatio || 1); V.w = window.innerWidth; V.h = window.innerHeight; 
    const aw = V.w - insets.left - insets.right, ah = V.h - insets.top - insets.bottom; V.s = Math.max(0.8, Math.min((aw + 10) / 240, ah / 208)); V.x = insets.left + (aw - 240 * V.s) / 2; V.y = insets.top + Math.max(0, Math.min((ah - 208 * V.s) / 2, insets.bottom ? 24 : 999)); K = Math.max(1, Math.min(6, Math.round(V.s * V.dpr))); V.k = K;
    // 매 장면 다시 그리는 곳은 놀이판 둘레까지만. 정수 배로 그리고 창에 맞추는 일은 CSS 크기에 맡긴다
    V.mx = Math.max(0, Math.floor(Math.min(14, V.x / V.s))); V.my = Math.max(0, Math.floor(Math.min(26, V.y / V.s))); const uw = 240 + V.mx * 2, uh = 208 + V.my + 3; canvas.width = uw * K; canvas.height = uh * K; canvas.style.left = V.x - V.mx * V.s + 'px'; canvas.style.top = V.y - V.my * V.s + 'px'; canvas.style.width = uw * V.s + 'px'; canvas.style.height = uh * V.s + 'px';
    ground.width = 240 * K; ground.height = 208 * K; V.key = V.groundKey = '';
  };
  // 판 바깥 숲
  function backdrop(theme) {
    const key = theme + art.ready + V.w + V.h + V.s; if (V.key === key) return; V.key = key; const T = THEMES[theme], z = V.s * V.dpr; bg.width = Math.round(V.w * V.dpr); bg.height = Math.round(V.h * V.dpr); bg.style.width = V.w + 'px'; bg.style.height = V.h + 'px'; const g = bg.getContext('2d'); g.fillStyle = T.edge; g.fillRect(0, 0, bg.width, bg.height); g.imageSmoothingEnabled = false;
    const pc = c, pk = K; c = g; K = z; const ox = V.x * V.dpr, oy = V.y * V.dpr, x0 = -Math.ceil(ox / z / 16) - 1, y0 = -Math.ceil(oy / z / 16) - 1, x1 = Math.ceil((bg.width - ox) / z / 16) + 1, y1 = Math.ceil((bg.height - oy) / z / 16) + 2; g.setTransform(z, 0, 0, z, ox, oy);
    const n = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5; return v - Math.floor(v); }; for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) spr('g_' + theme, Math.floor(n(x, y) * 4), 0, x * 16, y * 16, { sx: 1.05, sy: 1.05 });
    for (let y = y0; y < y1 + 1; y++) for (let x = x0; x < x1; x += 2) { const X = x * 16 + (y & 1 ? 16 : 0) + n(x, y) * 5, Y = y * 16 + n(y, x) * 4; if (X > -14 && X < 254 && Y > 2 && Y < 236) continue; shadow(X, Y - 1, 13, 0.3); spr('t_' + theme, 0, 0, X, Y, n(x + 3, y) < 0.5 ? { sx: -1 } : null); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = { forest: '#6f8a78', marsh: '#6f8c92', cave: '#7a78a4', snow: '#8fa3c4', volcano: '#8a7078' }[theme]; g.fillRect(0, 0, bg.width, bg.height); g.globalCompositeOperation = 'source-over'; const v = g.createLinearGradient(0, 0, 0, bg.height); v.addColorStop(0, 'rgba(10,8,20,.42)'); v.addColorStop(0.25, 'rgba(10,8,20,.12)'); v.addColorStop(0.75, 'rgba(10,8,20,.12)'); v.addColorStop(1, 'rgba(10,8,20,.4)'); g.fillStyle = v; g.fillRect(0, 0, bg.width, bg.height); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(ox - 3 * V.dpr, oy - 2 * V.dpr, 240 * z + 6 * V.dpr, 208 * z + 6 * V.dpr); c = pc; K = pk;
  }
  function floor(game, theme) {
    const G = game.grid; let h = theme + art.ready; for (let i = 0; i < G.cells.length; i++) h += G.cells[i] + (G.ground[i] << 3); if (V.groundKey === h) return; V.groundKey = h; const g = ground.getContext('2d'), pc = c; c = g; g.setTransform(K, 0, 0, K, 0, 0); g.imageSmoothingEnabled = false; const T = THEMES[theme];
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) { spr('g_' + theme, (x * 7 + y * 5 + ((x * y) % 3)) % 4, 0, x * 16, y * 16); if ((x + y) & 1) { g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(x * 16, y * 16, 16, 16); } const d = G.ground[y * G.w + x]; if (d === ICE) spr('ice', 0, 0, x * 16, y * 16, { a: 0.85 }); }
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (G.ground[y * G.w + x] === MUD) { g.fillStyle = '#5d4630'; g.beginPath(); g.ellipse(x * 16 + 8, y * 16 + 8, 8.2, 7.4, 0, 0, 7); g.fill(); g.fillStyle = '#765b3f'; g.beginPath(); g.ellipse(x * 16 + 8, y * 16 + 7, 6, 5, 0, 0, 7); g.fill(); }
    // 막힌 칸이 드리우는 그늘
    g.fillStyle = T.shade; for (let y = 0; y < G.h - 1; y++) for (let x = 0; x < G.w; x++) { const v = G.cells[y * G.w + x], u = G.cells[(y + 1) * G.w + x]; if (v && v !== WATER && !u) g.fillRect(x * 16, y * 16 + 16, 16, 3); }
    // 움직이지 않는 바위는 땅과 함께 한 장으로 묶어 둔다
    for (let y = 0; y < G.h; y++) for (let x = 0; x < G.w; x++) if (G.cells[y * G.w + x] === HARD) spr('h_' + theme, 0, 0, x * 16 + 8, y * 16 + 15); c = pc;
  }
  V.event = (e, game, theme) => {
    const X = (e.x + 0.5) * TS, Y = (e.y + 0.5) * TS, T = THEMES[theme], still = calm(), fx = (name, dur, more) => V.fx.push({ name, x: X, y: Y, t: 0, dur, ...more }), bits = (n, colors, v = 46, g = 90) => { for (let i = 0; i < (still ? Math.ceil(n / 3) : n); i++) { const a = Math.random() * 7, s = v * (0.4 + Math.random() * 0.8); V.bits.push({ x: X, y: Y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - v * 0.5, g, t: 0, dur: 0.35 + Math.random() * 0.35, r: 1 + Math.random() * 1.6, c: colors[i % colors.length] }); } }, text = (s, col = '#fff') => { V.texts.push({ s, x: X, y: Y - 8, t: 0, c: col }); if (V.texts.length > 8) V.texts.shift(); }, jolt = (n) => { if (V.shakeOn && !still) V.shake = Math.min(5, Math.max(V.shake, n)); };
    switch (e.type) {
      case 'boom': jolt(1.4 + e.chain * 0.6); fx('puff', 0.42); bits(6, ['#ffe17a', '#ff9b3d'], 60); if (e.chain > 1) text(`연쇄 ${e.chain}`, '#ffe17a'); break;
      case 'bush': bits(7, theme === 'snow' ? ['#fff', '#bfe0ff'] : theme === 'cave' ? ['#7fb2ff', '#cfe2ff'] : theme === 'volcano' ? ['#c9b6aa', '#6a5148'] : ['#9fd34a', '#4e8f2d']); break;
      case 'place': fx('ring', 0.18, { k: 0.45 }); break; case 'kick': fx('puff', 0.3, { k: 0.5 }); break; case 'stop': bits(3, [T.dust], 26); break; case 'sink': fx('splash', 0.4); break;
      case 'item': fx('spark', 0.35); { const p = game.players.find((q) => q.id === e.who), n = { fire: `불꽃 ${p?.stats.power}칸`, bomb: `도토리 ${p?.stats.bombs}개`, speed: '빨라졌다', shield: '방패', heart: '하트', time: '+30초', thorn: '밤송이', honey: '꿀 도토리', seed: `씨앗 ${game.goal?.n}/${game.goal?.need}` }[e.item]; text(n || '', '#fff3b0'); } break;
      case 'kill': fx('flash', 0.3); bits(9, ['#fff', T.dust, '#ffd76a']); V.fx.push({ gone: e.enemy, x: X, y: Y, t: 0, dur: 0.5 }); text(`+${e.gain}`, e.mult > 1 ? '#ffb52e' : '#fff'); jolt(1.5); break;
      case 'flee': fx('puff', 0.4, { k: 0.7 }); break; case 'bossHit': fx('burst', 0.4, { k: 1.3 }); bits(10, ['#fff', '#ff8a4a'], 70); jolt(3.5); V.flash = 0.12; break;
      case 'bossDown': for (let i = 0; i < 6; i++) V.fx.push({ name: 'puff', x: X + (Math.random() - 0.5) * 34, y: Y + (Math.random() - 0.5) * 30, t: -i * 0.1, dur: 0.5, k: 1.3 }); V.fx.push({ gone: e.enemy, x: X, y: Y, t: 0, dur: 1 }); bits(24, ['#ffe17a', '#fff', '#ff9b3d'], 90); text(`+${e.gain}`, '#ffe17a'); jolt(5); break;
      case 'hurt': case 'die': fx('burst', 0.35); jolt(3); V.flash = 0.16; break; case 'shield': fx('ring', 0.4); bits(8, ['#8ff09a', '#fff']); break; case 'bonk': fx('flash', 0.28, { k: 0.8 }); jolt(1.5); break; case 'tink': fx('spark', 0.25, { k: 0.7 }); text('막았다', '#d6e2ff'); break;
      case 'eat': text('꿀꺽', '#ffd1ea'); break; case 'steal': text('훔쳤다', '#cfd8ff'); break; case 'land': fx('puff', 0.4, { k: 1.4 }); jolt(4); break; case 'rock': case 'snow': bits(8, ['#cdd6ff', '#fff'], 40); jolt(1); break; case 'pop': case 'dig': bits(7, ['#7a4a30', '#a86b45'], 40); break; case 'spawn': fx('puff', 0.35, { k: 0.8 }); break;
      case 'crack': bits(6, ['#c98a3c', '#7a4a22']); text('한 번 더', '#ffe17a'); break; case 'free': fx('spark', 0.4, { k: 1.3 }); bits(10, ['#c98a3c', '#ffe17a']); text(`구했다 ${game.goal?.n}/${game.goal?.need}`, '#b9ffb0'); break;
      case 'bell': fx('ring', 0.5, { k: 1.2 }); text(`${game.bells.filter((b) => b.t > 0).length}/${game.bells.length}`, '#ffe17a'); break; case 'open': fx('ring', 0.6, { k: 1.5 }); bits(12, ['#ffe17a', '#fff'], 60); break; case 'skill': if (e.skill === 'pop') fx('ring', 0.3, { k: 1.2 }); else if (e.skill === 'dig') { fx('puff', 0.35, { k: 1.1 }); bits(8, ['#a86b45', '#7a4a30']); } else fx('puff', 0.3, { k: 0.6 }); break;
      case 'thud': fx('puff', 0.25, { k: 0.5 }); break; case 'win': bits(26, ['#ffe17a', '#ff7da8', '#7fd0ff', '#9ff09a'], 95); break; case 'vent': bits(5, ['#ff9b3d', '#ffe17a'], 50, -20); break; case 'shroom': fx('puff', 0.4, { k: 1.1 }); bits(6, ['#ff8a8a', '#fff']); break; default: break;
    }
  };
  V.clear = () => { V.fx.length = V.bits.length = V.texts.length = 0; V.shake = V.flash = 0; };

  function actor(p, t) {
    const x = (p.x + 0.5) * TS, y = (p.y + 1) * TS - 1, pose = squirrelPose(p, t), col = DIRCOL[p.dir] ?? 0;
    if (!p.alive) { const k = Math.min(1, p.deadT / 0.4), hop = Math.sin(k * 3.14) * 8; shadow(x, y - 0.5, 5); spr('lie' + p.char, 0, 0, x, y - hop, { rot: k < 1 ? k * 6.28 : 0 }); if (p.deadT > 0.4) for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; c.fillStyle = '#ffe17a'; c.fillRect(x + Math.cos(a) * 7 - 1, y - 15 + Math.sin(a) * 2.4, 2, 2); } return; }
    if (p.inv > 0 && !p.roll && !p.leap && Math.floor(t * 14) % 2) c.globalAlpha = 0.45;
    if (p.leap) { const k = p.leap.t / p.leap.dur, z = Math.sin(k * 3.14) * 14; shadow(x, y - 0.5, 4, 0.22); spr('sq' + p.char, col, 1, x, y - z, { sx: 0.94, sy: 1.08 }); }
    else if (pose.roll) { shadow(x, y - 0.5, 5); spr('roll' + p.char, Math.floor((0.3 - p.roll.t) * 34) * (p.dir === 'left' || p.dir === 'up' ? -1 : 1), 0, x, y - 2); }
    else { shadow(x, y - 0.5, 5); const q = p.placeT < 0.16 ? { sx: 1.1, sy: 0.9 } : p.hurtT < 0.2 ? { sx: 0.88, sy: 1.12 } : null; spr('sq' + p.char, col, pose.row, x, y, q); }
    c.globalAlpha = 1; if (p.stats.shield) { c.strokeStyle = 'rgba(140,255,160,.85)'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y - 7, 9.5 + Math.sin(t * 5) * 0.6, 0, 7); c.stroke(); }
    if (p.ammo) spr('i_' + p.ammo.kind, 0, 0, x + 8, y - 11, { sx: 0.5, sy: 0.5 });
  }
  function foe(e, t) {
    let x = (e.x + 0.5) * TS, y = (e.y + 1) * TS - 1; const col = DIRCOL[e.look] ?? 0, boss = e.boss, r = boss ? 11 : 5; if (e.under > 0) return;
    if (e.shell > 0) { const near = e.shell < 1 && !e.slide; shadow(x, y - 0.5, 6); spr('shell', e.slide ? Math.floor(t * 16) : 0, 0, x + (near ? Math.sin(t * 60) * 0.8 : 0), y); return; }
    if (e.curl > 0) { shadow(x, y - 0.5, 6); spr('curl', e.curl < 0.4 ? 1 : 0, 0, x, y); return; }
    let row = Math.floor((e.walkT * (boss ? 1.4 : 1.8)) % 1 * 4), sx = 1, sy = 1, z = 0; const still = e.stun > 0 || e.wake > 0 || (!e.dir && !e.fly);
    if (still) row = Math.floor(t * 3 + e.x) % 2 ? 0 : 1; if (e.fly || e.type === 'wisp' || e.type === 'bossBat') { row = Math.floor(t * 9 + e.y) % 4; z = 2 + Math.sin(t * 4 + e.x) * 1.5; if (e.fly) z += 5; }
    if (e.type === 'frog' && e.phase < 0.45 && !still) { const k = e.phase / 0.45; z = Math.sin(k * 3.14) * 6; sx = 0.92; sy = 1.1; } if (e.type === 'slime' && !still) { const k = Math.sin(e.walkT * 6.28); sx = 1 + k * 0.1; sy = 1 - k * 0.1; }
    if (e.fat > 0) { const k = 1.15 + (1.5 - e.fat) * 0.35 + Math.sin(t * 26) * 0.05; sx = sy = k; } if (e.tell > 0) { x += Math.sin(t * 70) * 1.1; sx = 1.08; sy = 0.92; } if (e.dash > 0) { sx = e.dir?.dx ? 1.14 : 0.92; sy = e.dir?.dx ? 0.9 : 1.12; } if (e.hitT < 0.2) { sx = 1.18; sy = 0.84; }
    if (e.air > 0) { const k = 1 - e.air / 1.25; z = Math.sin(k * 3.14) * 46; shadow(x, y - 1, 12 - z * 0.08, 0.35); } else shadow(x, y - 0.5, r, 0.3);
    if (e.inv > 0 && Math.floor(t * 16) % 2) c.globalAlpha = 0.5; const o = { sx, sy }; if (e.type === 'bossBat') spr('bossBat', row, 0, x, y - z, o); else spr(e.type, col, row, x, y - z, o); c.globalAlpha = 1;
    if (boss && angry(e) && !(e.air > 0)) { c.fillStyle = 'rgba(255,90,40,.9)'; for (let i = 0; i < 3; i++) c.fillRect(x - 8 + ((t * 22 + i * 7) % 16), y - 30 - ((t * 26 + i * 9) % 12), 2, 2); }
    if (e.stun > 0 && e.wake <= 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; c.fillStyle = '#ffe17a'; c.fillRect(x + Math.cos(a) * r * 1.2 - 1, y - (boss ? 34 : 17) + Math.sin(a) * 2, 2, 2); }
    if (e.tell > 0 || (e.curl <= 0 && e.fat > 0)) { c.fillStyle = '#fff'; c.fillRect(x - 1.5, y - (boss ? 45 : 25), 3, 6); c.fillRect(x - 1.5, y - (boss ? 37 : 17), 3, 2.5); } if (e.loot) spr('i_' + e.loot, 0, 0, x, y - z + 4, { sx: 0.6, sy: 0.6 });
  }

  V.draw = (game, theme, t, dt) => {
    backdrop(theme); K = V.k; c = main; floor(game, theme); const G = game.grid; let ox = V.mx * K, oy = V.my * K; if (V.shake > 0) { ox += Math.round((Math.random() - 0.5) * V.shake * K * 0.7); oy += Math.round((Math.random() - 0.5) * V.shake * K * 0.7); V.shake = Math.max(0, V.shake - dt * 12); }
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, canvas.width, canvas.height); c.drawImage(ground, ox, oy); c.setTransform(K, 0, 0, K, ox, oy); c.imageSmoothingEnabled = false;
    // 바닥에 놓인 것
    for (const v of game.vents) { spr('vent', v.state, 0, v.x * 16, v.y * 16); if (v.state === 1) { c.fillStyle = `rgba(255,120,40,${0.18 + 0.14 * Math.sin(t * 18)})`; c.fillRect(v.x * 16, v.y * 16, 16, 16); } }
    for (const [k, left] of game.syrup) { const q = unkey(k); spr('syrup', 0, 0, q.x * 16, q.y * 16, { a: Math.min(1, left) * 0.9 }); }
    // 곧 탈 칸을 미리 비춘다
    if (game.bombs.length || game.marks.length) { const D = dangerOf(game); for (let y = 1; y < G.h - 1; y++) for (let x = 1; x < G.w - 1; x++) { const d = D[y * G.w + x]; if (d > 0 && d < 0.85 && !game.flames.has(y * 64 + x)) { c.fillStyle = `rgba(255,70,40,${0.4 * (1 - d / 0.95)})`; c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); } } }
    for (const m of game.marks) {
      const X = m.x * 16 + 8, Y = m.y * 16 + 8, k = 1 - m.t / m.dur; if (m.kind === 'dirt') { spr('dirt', 0, 0, X + Math.sin(t * 40), Y + 7); if (k > 0.6) spr('hole', 0, 0, X, Y + 7, { a: (k - 0.6) * 2.5 }); }
      else if (m.kind === 'path') { c.fillStyle = `rgba(255,240,160,${0.35 + 0.35 * k})`; c.fillRect(X - 2, Y - 2, 4, 4); }
      else if (m.kind === 'shadow' || m.kind === 'rock' || m.kind === 'snow') { shadow(X, Y, 3 + k * (m.kind === 'shadow' ? 9 : 4), 0.25 + k * 0.3); c.strokeStyle = `rgba(255,80,60,${0.35 + k * 0.6})`; c.lineWidth = 1; c.beginPath(); c.arc(X, Y, 7.5 - k * 2, 0, 7); c.stroke(); if (m.kind !== 'shadow' && k > 0.55) spr(m.kind === 'rock' ? 's_cave' : 's_snow', 0, 0, X, Y + 7 - (1 - k) * 170); }
      else { c.strokeStyle = `rgba(255,120,40,${0.4 + k * 0.6})`; c.lineWidth = 1.2; c.strokeRect(m.x * 16 + 2 + k * 2, m.y * 16 + 2 + k * 2, 12 - k * 4, 12 - k * 4); }
    }
    for (const [k, type] of game.items) { const q = unkey(k), X = q.x * 16 + 8, Y = q.y * 16 + 13; shadow(X, Y + 0.5, 4.5, 0.3); c.fillStyle = 'rgba(255,248,200,.35)'; c.beginPath(); c.arc(X, Y - 5, 7.4 + Math.sin(t * 4 + q.x) * 0.5, 0, 7); c.fill(); spr('i_' + type, 0, 0, X, Y + Math.sin(t * 4 + q.x) * 1.1); }
    // 뒤에서 앞으로
    const rows = Array.from({ length: G.h + 1 }, () => []), at = (y, f) => rows[Math.max(0, Math.min(G.h, Math.round(y)))].push(f);
    for (const p of game.players) at(p.y, () => actor(p, t)); for (const b of game.babies) at(b.y, () => { const x = (b.x + 0.5) * 16, y = (b.y + 1) * 16 - 2; shadow(x, y, 4); spr('baby', DIRCOL[b.look], b.moving ? Math.floor(b.t * 10) % 4 : 0, x, y - (b.t < 0.5 ? Math.sin(b.t * 6.28) * 8 : 0)); });
    for (const e of game.enemies) if (!(e.air > 0)) at(e.y, () => foe(e, t));
    for (const b of game.bombs) at(b.y, () => { const x = (b.px + 0.5) * 16, y = (b.py + 1) * 16 - 2, k = b.fuse / 2.4, q = b.roll ? 0 : Math.sin((2.4 - b.fuse) * (5 + (1 - k) * 12)) * (0.05 + (1 - k) * 0.08); shadow(x, y, 5.5); if (b.roll) spr('ar_' + b.kind, Math.floor(b.spin * 5) * (b.roll.dx < 0 || b.roll.dy < 0 ? -1 : 1), 0, x, y - 3); else spr('ac_' + b.kind, Math.floor((1 - k) * 4), 0, x, y, { sx: 1 + q, sy: 1 - q }); if (!b.roll) { c.fillStyle = Math.floor(t * 20) % 2 ? '#fff6c0' : '#ff9b3d'; c.fillRect(x - 1, y - 19 + (1 - k) * 4, 2, 2); } });
    for (let y = 0; y < G.h; y++) {
      for (let x = 0; x < G.w; x++) {
        const v = G.cells[y * G.w + x], X = x * 16 + 8, Y = y * 16 + 15; if (game.exit?.revealed && game.exit.x === x && game.exit.y === y && !v) { spr(game.exit.open ? 'exit1' : 'exit0', 0, 0, X, Y); if (game.exit.open) { c.strokeStyle = `rgba(255,230,120,${0.55 + 0.4 * Math.sin(t * 5)})`; c.lineWidth = 1.5; c.strokeRect(x * 16 + 0.7, y * 16 + 0.7, 14.6, 14.6); } } if (!v) continue;
        if (v === HARD) continue; if (v === SOFT) { const sway = theme === 'cave' || theme === 'snow' ? 0 : Math.sin(t * 1.6 + x * 1.3 + y) * 0.03; spr('s_' + theme, 0, 0, X, Y, { sx: 1 + sway }); }
        else if (v === WATER) { spr('water', Math.floor(t * 3 + x + y) % 4, 0, x * 16, y * 16); c.fillStyle = 'rgba(12,62,92,.45)'; c.fillRect(x * 16, y * 16, 16, 16); if (G.cells[(y - 1) * G.w + x] !== WATER) { c.fillStyle = 'rgba(6,30,44,.6)'; c.fillRect(x * 16, y * 16, 16, 2.5); } if ((x * 3 + y) % 4 === 0) spr('lotus', 0, 0, X, y * 16 + 8 + Math.sin(t * 2 + x) * 0.6); } else if (v === CRYSTAL) { spr('crystal', 0, 0, X, Y); const k = (t * 0.6 + x * 0.37 + y * 0.21) % 1; if (k < 0.15) { c.fillStyle = '#fff'; c.fillRect(X - 5 + k * 40, Y - 12, 2, 2); } }
        else if (v === SHROOM) spr('shroom', 0, 0, X, Y + 1, { sy: 1 + Math.sin(t * 2 + x) * 0.04 }); else if (v === BELL) { const b = game.bells.find((q) => q.x === x && q.y === y), on = b && (b.t > 0 || game.goal.done); if (on) { c.fillStyle = `rgba(255,205,90,${0.25 + 0.1 * Math.sin(t * 7)})`; c.beginPath(); c.arc(X, Y - 8, 13, 0, 7); c.fill(); } spr(on && !(b.t < 3 && !game.goal.done && Math.floor(t * 8) % 2) ? 'bell1' : 'bell0', 0, 0, X, Y); if (on && !game.goal.done) { c.strokeStyle = '#ffe17a'; c.lineWidth = 1.6; c.beginPath(); c.arc(X, Y - 8, 9, -1.57, -1.57 + 6.28 * Math.min(1, b.t / (game.bells.length > 3 ? 19 : 12))); c.stroke(); } }
        else if (v === CAGE) { spr('baby', 0, Math.floor(t * 4) % 4, X, Y - 2); spr('cage', game.cages.get(y * 64 + x) > 1 ? 0 : 1, 0, X + (Math.floor(t * 0.7 + x) % 3 === 0 ? Math.sin(t * 30) * 0.5 : 0), Y); }
      }
      for (const f of rows[y]) f();
      for (const [k, f] of game.flames) { const q = unkey(k); if (q.y !== y) continue; const age = 1 - Math.max(0, f.ttl) / 0.5, flat = f.dir === 'left' || f.dir === 'right', R = f.part === 'center' ? 0 : f.part === 'arm' ? (flat ? 1 : 2) : { right: 3, down: 4, left: 5, up: 6 }[f.dir]; spr('f_' + f.look, Math.min(4, Math.floor(age * 5)), R, q.x * 16 + 8, q.y * 16 + 8); }
    }
    for (const f of rows[G.h]) f(); for (const e of game.enemies) if (e.air > 0) foe(e, t);
    // 효과
    for (const f of V.fx) { f.t += dt; if (f.t < 0) continue; const k = f.t / f.dur; if (k >= 1) continue; if (f.gone) spr(f.gone, f.gone === 'bossBat' ? 0 : 0, 0, f.x, f.y + 7 - k * 10, { a: 1 - k, sx: 1 - k * 0.5, sy: 1 + k * 0.4, rot: k * 0.7 }); else spr(f.name, Math.floor(k * ART[f.name][4]), 0, f.x, f.y, { sx: f.k || 1, sy: f.k || 1 }); } V.fx = V.fx.filter((f) => f.t < f.dur);
    for (const b of V.bits) { b.t += dt; b.vy += b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; c.globalAlpha = Math.max(0, 1 - b.t / b.dur); c.fillStyle = b.c; c.fillRect(b.x - b.r / 2, b.y - b.r / 2, b.r, b.r); } c.globalAlpha = 1; V.bits = V.bits.filter((b) => b.t < b.dur);
    // 떠오르는 글자. D: 창의 1점이 여기서 몇 점인가
    const z = K, D = K / V.s; main.setTransform(1, 0, 0, 1, 0, 0); main.textAlign = 'center'; main.textBaseline = 'middle'; main.lineJoin = 'round'; for (const q of V.texts) { q.t += dt; const k = q.t / 0.9; if (k >= 1) continue; const pop = k < 0.15 ? 0.7 + k * 2.6 : 1.06; main.globalAlpha = k > 0.7 ? (1 - k) / 0.3 : 1; main.font = `800 ${Math.round(Math.max(16, 8 * V.s) * D * pop)}px "Pretendard","Apple SD Gothic Neo","Noto Sans KR",sans-serif`; main.lineWidth = 4 * D; main.strokeStyle = 'rgba(30,14,8,.85)'; const X = Math.max(46 * D, Math.min(canvas.width - 46 * D, ox + q.x * z)), Y = oy + (q.y - k * 14) * z; main.strokeText(q.s, X, Y); main.fillStyle = q.c; main.fillText(q.s, X, Y); } main.globalAlpha = 1; V.texts = V.texts.filter((q) => q.t < 0.9);
    if (V.flash > 0) { main.fillStyle = `rgba(255,${calm() ? '240,220,.12' : '236,210,' + V.flash * 1.6})`; main.fillRect(V.mx * K, V.my * K, 240 * K, 208 * K); V.flash -= dt; }
  };
  return V;
}
