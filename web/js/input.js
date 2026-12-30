// 입력: 키보드(두 사람) · 터치(떠다니는 손잡이와 단추 둘) · 게임패드(1·2번). 사람마다 {dx, dy, bomb, skill} 하나로 모은다.
const P1 = { KeyW: [0, -1], KeyS: [0, 1], KeyA: [-1, 0], KeyD: [1, 0] }, P2 = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const BOMB = [['Space', 'KeyF'], ['Enter', 'NumpadEnter', 'Slash', 'Numpad0']], SKILL = [['KeyE', 'ShiftLeft', 'KeyQ'], ['ShiftRight', 'Period', 'NumpadDecimal']], SOLO_BOMB = ['KeyZ', 'KeyJ'], SOLO_SKILL = ['KeyX', 'KeyK'];
const DEAD = 9, REACH = 46; // 손잡이: 이만큼 밀면 걷고, 이보다 멀리 밀면 손잡이가 따라온다

// 손가락이 밀린 만큼(dx, dy)과 지금 방향으로 새 방향을 정한다. 비스듬할 때 앞서던 방향을 조금 더 지킨다.
export function stickDir(dx, dy, now = null) {
  const ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < DEAD) return null; const bias = now ? (now[0] ? 1.35 : 1 / 1.35) : 1; return ax * bias > ay ? [Math.sign(dx), 0] : [0, Math.sign(dy)];
}
export function createInput(target = window) {
  const st = [0, 1].map(() => ({ stack: [], tap: null, tapN: 0, bomb: false, skill: false, touch: null, pad: null })); let solo = true, pause = false, on = false, last = 'key'; const prev = [{}, {}], slot = (s) => (solo ? 0 : s);
  const inField = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName || '');
  target.addEventListener('keydown', (e) => {
    if (inField(e) || e.ctrlKey || e.metaKey || e.altKey) return; const n = P1[e.code] ? 0 : P2[e.code] ? 1 : -1; if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) pause = true; e.preventDefault(); return; } if (!on) return; last = 'key';
    if (n >= 0) { const s = st[slot(n)]; if (!e.repeat) { s.stack = s.stack.filter((q) => q !== e.code); s.stack.push(e.code); s.tap = (P1[e.code] || P2[e.code]); s.tapN = 4; } e.preventDefault(); return; }
    for (const i of [0, 1]) { if (BOMB[i].includes(e.code) || (solo && SOLO_BOMB.includes(e.code))) { if (!e.repeat) st[slot(i)].bomb = true; e.preventDefault(); return; } if (SKILL[i].includes(e.code) || (solo && SOLO_SKILL.includes(e.code))) { if (!e.repeat) st[slot(i)].skill = true; e.preventDefault(); return; } }
  });
  target.addEventListener('keyup', (e) => { for (const s of st) s.stack = s.stack.filter((q) => q !== e.code); });
  const drop = () => { for (const s of st) { s.stack = []; s.tap = null; s.touch = null; s.pad = null; s.bomb = s.skill = false; } }; target.addEventListener('blur', drop);
  function pollPads() {
    let n = 0; for (const gp of navigator.getGamepads?.() || []) {
      if (!gp || n > 1) continue; const s = st[slot(n)], b = (i) => !!gp.buttons[i]?.pressed, ax = gp.axes[0] || 0, ay = gp.axes[1] || 0; let d = b(12) ? [0, -1] : b(13) ? [0, 1] : b(14) ? [-1, 0] : b(15) ? [1, 0] : null; if (!d && Math.max(Math.abs(ax), Math.abs(ay)) > 0.4) d = Math.abs(ax) > Math.abs(ay) ? [Math.sign(ax), 0] : [0, Math.sign(ay)];
      s.pad = d; const now = { bomb: b(0) || b(3), skill: b(1) || b(2) || b(5), start: b(9) }; if (on && now.bomb && !prev[n].bomb) s.bomb = true; if (on && now.skill && !prev[n].skill) s.skill = true; if (now.start && !prev[n].start) pause = true; if (d || now.bomb) last = 'pad'; prev[n] = now; n++;
    }
  }
  // zone 어디를 눌러도 그 자리에 손잡이가 생긴다. 단추는 누르는 순간 듣고, 손가락 여러 개를 함께 받는다
  function bindTouch(zone, stick, bombBtn, skillBtn) {
    let id = null, ox = 0, oy = 0; const s = st[0], knob = stick.firstElementChild, put = () => { const r = zone.getBoundingClientRect(); stick.style.left = ox - r.left + 'px'; stick.style.top = oy - r.top + 'px'; };
    const move = (e) => { let dx = e.clientX - ox, dy = e.clientY - oy; const d = Math.hypot(dx, dy); if (d > REACH) { ox += (dx / d) * (d - REACH); oy += (dy / d) * (d - REACH); dx = e.clientX - ox; dy = e.clientY - oy; put(); } s.touch = stickDir(dx, dy, s.touch); if (s.touch) { s.tap = s.touch; s.tapN = 3; } knob.style.transform = `translate(${dx * 0.7}px, ${dy * 0.7}px)`; };
    zone.addEventListener('pointerdown', (e) => { if (id !== null) return; id = e.pointerId; last = 'touch'; ox = e.clientX; oy = e.clientY; try { zone.setPointerCapture(id); } catch { /* 가짜 포인터 */ } stick.classList.add('on'); put(); move(e); e.preventDefault(); }); zone.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
    const end = (e) => { if (e.pointerId !== id) return; id = null; s.touch = null; stick.classList.remove('on'); stick.style.left = stick.style.top = ''; knob.style.transform = ''; }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) zone.addEventListener(n, end);
    for (const [b, k] of [[bombBtn, 'bomb'], [skillBtn, 'skill']]) { b.addEventListener('pointerdown', (e) => { last = e.pointerType === 'mouse' ? 'key' : 'touch'; s[k] = true; b.classList.add('on'); navigator.vibrate?.(8); e.preventDefault(); }); for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => b.classList.remove('on')); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
    zone.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  return {
    setSolo(v) { solo = v; drop(); }, setOn(v) { if (on !== v) drop(); on = v; }, bindTouch, clear: drop, get last() { return last; }, pollPads, takePause() { const p = pause; pause = false; return p; },
    // 아주 짧게 누른 방향도 몇 장면은 듣는다
    read() { return st.map((s) => { const k = s.stack[s.stack.length - 1]; let d = s.touch || s.pad || (k ? P1[k] || P2[k] : null); if (!d && s.tapN > 0) d = s.tap; if (s.tapN > 0) s.tapN--; const o = { dx: d ? d[0] : 0, dy: d ? d[1] : 0, bomb: s.bomb, skill: s.skill }; s.bomb = s.skill = false; return o; }); },
  };
}
