// 소리와 배경 음악: WebAudio 로 그 자리에서 만든다(소리 파일 없음). 첫 누름 뒤에 켜진다.
let ac = null, out = null, on = true, musicOn = true, song = null, next = 0, beat = 0;
export function setSound(v, m = musicOn) { on = v; musicOn = m; }
export function unlockAudio() { if (typeof window === 'undefined') return; if (ac) { if (ac.state === 'suspended') ac.resume().catch(() => {}); return; } const C = window.AudioContext || window.webkitAudioContext; if (C) try { ac = new C(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); } catch { ac = null; } }
function tone(f, dur, type = 'square', vol = 0.05, slide = 0, at = 0) {
  if (!ac || !on) return; const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(out); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.12, cut = 900) {
  if (!ac || !on) return; const t = ac.currentTime, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cut; s.buffer = buf; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(t);
}
const run = (l, gap = 0.07, type = 'triangle', vol = 0.06, dur = 0.12) => l.forEach((f, i) => tone(f, dur, type, vol, 0, i * gap));
const SOUNDS = {
  place: () => tone(420, 0.07, 'triangle', 0.07, -120), kick: () => tone(240, 0.12, 'square', 0.04, 260), stop: () => tone(150, 0.05, 'square', 0.03), sink: () => tone(500, 0.25, 'sine', 0.06, -380), boom: (e) => { noise(0.3 + Math.min(0.35, e.chain * 0.06), 0.16, 700 + e.chain * 160); tone(95, 0.3, 'sine', 0.14, -45); }, bush: () => noise(0.09, 0.035, 3200),
  item: (e) => run(e.item === 'seed' ? [784, 988, 1319] : [660, 880, 1175]), kill: (e) => run([392, 523, 659].map((f) => f * (1 + (e.mult - 1) * 0.12)), 0.05, 'square', 0.035), bossHit: () => { tone(180, 0.2, 'sawtooth', 0.07, -80); noise(0.15, 0.08); }, bossDown: () => { noise(0.7, 0.16); run([392, 523, 659, 784, 1046], 0.1); },
  hurt: () => { tone(330, 0.22, 'square', 0.06, -170); noise(0.1, 0.06); }, die: () => tone(440, 0.55, 'square', 0.06, -380), shield: () => tone(990, 0.16, 'sine', 0.08, -400), bonk: () => tone(200, 0.12, 'square', 0.05, -90), tink: () => tone(1500, 0.08, 'square', 0.03), tell: () => tone(620, 0.12, 'sawtooth', 0.03, 120), dash: () => noise(0.2, 0.05, 1800), eat: () => tone(160, 0.16, 'sine', 0.09, 140), steal: () => run([700, 520], 0.06, 'square', 0.035), curl: () => tone(900, 0.05, 'square', 0.025), jump: () => tone(200, 0.3, 'sine', 0.08, 300), land: () => { noise(0.25, 0.14, 400); tone(80, 0.25, 'sine', 0.14, -30); }, cry: () => tone(240, 0.35, 'sawtooth', 0.045, -110),
  rock: () => noise(0.12, 0.05, 1200), snow: () => noise(0.1, 0.04, 2400), skill: (e) => tone({ roll: 380, pop: 760, leap: 480, dig: 200 }[e.skill], 0.16, 'triangle', 0.08, 260), thud: () => noise(0.06, 0.05, 700), crack: () => noise(0.08, 0.08, 2600), free: () => run([659, 784, 988, 1319], 0.06), bell: () => { tone(880, 0.6, 'sine', 0.08); tone(1320, 0.5, 'sine', 0.04); }, dim: () => tone(440, 0.3, 'sine', 0.04, -160), goal: () => run([523, 659, 784], 0.09), open: () => run([523, 784], 0.1), enter: () => tone(400, 0.35, 'triangle', 0.07, 500), win: () => run([523, 659, 784, 1046, 1319], 0.1, 'triangle', 0.07, 0.18), wall: () => tone(140, 0.08, 'square', 0.03), vent: () => noise(0.18, 0.04, 1500), shroom: () => tone(300, 0.2, 'sine', 0.08, -160), pop: () => noise(0.1, 0.05, 900), dig: () => noise(0.14, 0.04, 700),
};
export function playEvents(events) { const seen = new Set(); for (const e of events) if (SOUNDS[e.type] && !seen.has(e.type)) { seen.add(e.type); SOUNDS[e.type](e); } }
export const blip = (good = true) => (good ? run([660, 880], 0.05) : tone(180, 0.12, 'square', 0.04));
// 고장마다 다른 가락. 네 마디를 돌리며 조금씩 바꾼다
const SONGS = { forest: [196, [0, 2, 4, 7, 9], 0.2, 'triangle'], marsh: [174.6, [0, 3, 5, 7, 10], 0.24, 'sine'], cave: [164.8, [0, 2, 3, 7, 8], 0.26, 'sine'], snow: [220, [0, 2, 4, 7, 11], 0.22, 'triangle'], volcano: [146.8, [0, 3, 5, 6, 10], 0.17, 'triangle'] };
const TUNE = [0, 2, 4, 2, 3, -1, 2, 1, 0, 2, 4, 5, 4, -1, 2, -1, 0, 3, 5, 3, 4, -1, 3, 1, 2, 1, 0, -1, 1, -1, 0, -1];
export function setSong(name) { if (song !== name) { song = name; beat = 0; next = 0; } }
export function musicTick() {
  if (!ac || !on || !musicOn || !song || ac.state !== 'running') { next = 0; return; } const [root, scale, len, type] = SONGS[song]; if (!next || next < ac.currentTime - 0.5) next = ac.currentTime + 0.05;
  while (next < ac.currentTime + 0.15) { const n = TUNE[beat % 32], at = next - ac.currentTime, f = (k) => root * 2 ** ((scale[((k % 5) + 5) % 5] + 12 * Math.floor(k / 5)) / 12); if (n >= 0) tone(f(n + 5 + (Math.floor(beat / 32) % 2 && beat % 8 > 4 ? 1 : 0)), len * 1.7, type, 0.022, 0, at); if (beat % 4 === 0) tone(f([0, 3, 2, 1][Math.floor(beat / 8) % 4]) / 2, len * 3, 'sine', 0.045, 0, at); beat++; next += len; }
}
