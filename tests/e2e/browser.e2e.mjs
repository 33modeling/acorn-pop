// 헤드리스 브라우저 시험. PLAYWRIGHT_MODULE(다른 곳의 playwright/index.mjs)이나 node_modules 의 playwright 를 쓴다. 없으면 건너뛴다. 사진은 shots/ 에 남긴다.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer } from '../../scripts/server.mjs';

async function chromium() { try { const mod = await import(process.env.PLAYWRIGHT_MODULE || 'playwright'); return (mod.chromium ? mod : mod.default).chromium; } catch { return null; } }
const pw = await chromium(), skip = pw ? false : 'playwright 없음'; fs.mkdirSync('shots', { recursive: true });
async function site(opts, f) {
  const srv = await startServer(0), browser = await pw.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, args: ['--disable-gpu', '--mute-audio'] });
  try { const ctx = await browser.newContext(opts), page = await ctx.newPage(), errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); await page.goto(srv.url); await page.waitForTimeout(500); await f(page, ctx, srv); assert.deepEqual(errors, []); } finally { await browser.close(); srv.close(); }
}
const st = (page) => page.evaluate(() => { const s = window.__acorn.state; return { kind: s.kind, status: s.status, paused: s.paused, wave: s.run?.wave }; });
const win = (page, i) => page.evaluate((i) => { const a = window.__acorn; for (let k = 0; k < 8; k++) { a.startStage(i); a.autopilot(true); for (let j = 0; j < 300 && a.game.status === 'play'; j++) a.fast(60); if (a.game.status === 'won') break; } a.autopilot(false); return a.game.status; }, i);

test('PC: 키보드로 걷고 놓고 재주를 쓰고 멈추고, 깨면 저장된다', { skip, timeout: 180000 }, () => site({ viewport: { width: 1280, height: 800 } }, async (page) => {
  assert.equal(await page.title(), '도토리 펑'); await page.screenshot({ path: 'shots/title.png' }); await page.click('#btn-continue'); assert.equal((await st(page)).kind, 'campaign');
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(350); await page.keyboard.up('ArrowRight'); assert.ok(await page.evaluate(() => window.__acorn.game.players[0].x) > 1.5);
  await page.keyboard.press('Space'); await page.waitForTimeout(120); assert.equal(await page.evaluate(() => window.__acorn.game.bombs.length), 1); await page.keyboard.press('KeyE'); await page.waitForTimeout(120); assert.ok(await page.evaluate(() => window.__acorn.game.players[0].cd) > 0); await page.screenshot({ path: 'shots/game.png' });
  await page.keyboard.press('Escape'); await page.waitForTimeout(150); assert.equal((await st(page)).paused, true); await page.click('#overlay .big'); assert.equal((await st(page)).paused, false);
  assert.equal(await win(page, 0), 'won'); await page.waitForTimeout(300); assert.match(await page.textContent('#overlay'), /1-1 깼다/); const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('acorn-pop-save-v1'))); assert.equal(saved.unlocked, 1); assert.ok(saved.stars['1-1'] & 1);
  await page.reload(); await page.waitForTimeout(400); assert.match(await page.textContent('#btn-continue'), /1-2/);
}));
test('PC: 옛 기록을 잇고, 지면 바로 다시 하고, 끝없는 숲을 이어 한다', { skip, timeout: 180000 }, () => site({ viewport: { width: 1280, height: 800 } }, async (page) => {
  await page.evaluate(() => localStorage.setItem('acorn-pop-save-v1', JSON.stringify({ v: 1, unlocked: 9, cleared: { '1-1': true, '1-7': true }, best: { '1-1': 900 }, carry: { power: 2, bombs: 2, speed: 1, shield: 0 }, sound: true, vs: { p2: 'cpu', level: 1, p3: 'none', p4: 'none', rounds: 1 } }))); await page.reload(); await page.waitForTimeout(400); assert.match(await page.textContent('#btn-continue'), /2-3/);
  await page.click('#chars button:nth-child(2)'); await page.click('#btn-map'); await page.click('#world-tabs button:nth-child(1)'); await page.click('#stage-grid button:nth-child(1)'); assert.equal(await page.evaluate(() => window.__acorn.game.players[0].char), 1);
  for (let i = 0; i < 40 && (await st(page)).status === 'play'; i++) { await page.keyboard.press('Space'); await page.waitForTimeout(500); } await page.waitForTimeout(300); assert.equal((await st(page)).status, 'lost'); await page.click('#overlay .big'); assert.equal((await st(page)).status, 'play'); await page.keyboard.press('Escape'); await page.waitForTimeout(100); await page.click('#overlay .btns button:last-child'); await page.click('#scr-map [data-go]');
  await page.click('#btn-endless'); await page.waitForTimeout(200); await page.evaluate(() => { const a = window.__acorn; a.state.run.hp = 9; a.game.players[0].hp = 9; a.autopilot(true); for (let j = 0; j < 300 && a.game.status === 'play'; j++) a.fast(60); a.autopilot(false); }); await page.waitForTimeout(300); await page.click('.pow'); assert.equal((await st(page)).wave, 2); await page.reload(); await page.waitForTimeout(400); assert.match(await page.textContent('#btn-endless'), /2물결/);
}));
test('PC: 컴퓨터와 대전해 한 판을 끝낸다', { skip, timeout: 120000 }, () => site({ viewport: { width: 1280, height: 800 } }, async (page) => {
  await page.click('#btn-vs'); await page.selectOption('#vs-p3', 'cpu'); await page.selectOption('#vs-rounds', '1'); await page.evaluate(() => window.__acorn.setSeed(5)); await page.click('#btn-vs-start'); await page.waitForTimeout(700); assert.equal(await page.evaluate(() => window.__acorn.game.players.length), 3); await page.screenshot({ path: 'shots/versus.png' });
  assert.equal(await page.evaluate(() => { for (let i = 0; i < 250 && window.__acorn.game.status === 'play'; i++) window.__acorn.fast(60); return window.__acorn.game.status; }), 'roundEnd'); await page.waitForTimeout(200); assert.match(await page.textContent('#overlay'), /우승|비겼다|승리/);
}));
test('휴대폰: 넘침이 없고 손잡이로 걸으며 도토리를 놓는다', { skip, timeout: 120000 }, () => site({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }, async (page, ctx) => {
  await page.screenshot({ path: 'shots/mobile-title.png' }); await page.tap('#btn-continue'); await page.waitForTimeout(300); const cdp = await ctx.newCDPSession(page), T = (type, l) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: l.map(([x, y, id]) => ({ x, y, id })) });
  const r = await page.evaluate(() => { const q = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height }; }, v = window.__acorn.view; return { sw: document.documentElement.scrollWidth, zone: q('#zone'), bomb: q('#btn-bomb'), skill: q('#btn-skill'), pause: q('#btn-pause'), bottom: v.y + 208 * v.s }; }); assert.ok(r.sw <= 390); for (const k of ['bomb', 'skill', 'pause']) assert.ok(r[k].w >= 44 && r[k].h >= 44, k); assert.ok(r.bomb.y > r.bottom && r.skill.y > r.bottom, '단추가 판을 가림');
  const x = r.zone.x + 80, y = r.zone.y + 90; await T('touchStart', [[x, y, 1]]); await T('touchMove', [[x, y + 40, 1]]); await page.waitForTimeout(350); await T('touchStart', [[x, y + 40, 1], [r.bomb.x + 40, r.bomb.y + 40, 2]]); await page.waitForTimeout(150); const g = await page.evaluate(() => ({ y: window.__acorn.game.players[0].y, n: window.__acorn.game.bombs.length })); await T('touchEnd', []); assert.ok(g.y > 1.4); assert.equal(g.n, 1); await page.waitForTimeout(400); await page.screenshot({ path: 'shots/mobile-game.png' });
}));
test('그림을 못 읽어도 시작하고 놀 수 있다', { skip, timeout: 60000 }, async () => {
  const srv = await startServer(0), browser = await pw.launch({ executablePath: process.env.BROWSER_EXECUTABLE || undefined, args: ['--disable-gpu', '--mute-audio'] }); try { const page = await browser.newPage(), bad = []; page.on('pageerror', (e) => bad.push(String(e))); await page.route('**/*.webp', (r) => r.abort()); await page.goto(srv.url); await page.click('#btn-continue'); await page.keyboard.press('Space'); await page.waitForTimeout(400); assert.equal(await page.evaluate(() => window.__acorn.game.bombs.length), 1); assert.deepEqual(bad, []); } finally { await browser.close(); srv.close(); }
});
