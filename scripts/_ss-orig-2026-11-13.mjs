#!/usr/bin/env node
/* _ss-orig-2026-11-13.mjs — 原站實測：Bootstrap v6 的兩段式疊層序在真頁面上「怎麼生效」。
 *
 * 量什麼（全部在 getbootstrap.com/docs/6.0 的真頁面、強制淺色）：
 *   T  :root computed 的 --bs-z-*（全域八階）與元件別名 --bs-*-zindex 解析後的值
 *   A  input-group：找「輸入框右邊緊貼一顆按鈕」的那組，focus 輸入框 → 讀兩者 computed z-index、
 *      量接縫（兩者重疊的那 1px）與輸入框右緣外 2px 的像素：focus 外框有沒有蓋過按鈕
 *   A' 同一組注入 `.input-group > * { z-index: auto !important }` 再量一次（拿掉狀態層的反事實）
 *   B  btn-group：forcePseudoState hover 第 2 顆 → computed z-index；量它左邊重疊那 1px 是誰的邊框色
 *   C  元件 computed：.form-control 邊框色／高度／圓角、outline 寬與色、.input-group-text 底色、按鈕色
 * ⚠ 盲區：只量 1280 寬；hover 用 CSS.forcePseudoState（不是真滑鼠）
 * 用法：node scripts/_ss-orig-2026-11-13.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const PAGE_URL = process.argv[2] || 'https://getbootstrap.com/docs/6.0/forms/input-group/';
const BG_URL = 'https://getbootstrap.com/docs/6.0/components/button-group/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sso-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-device-scale-factor=1'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

// 像素：截一小塊回傳 RGBA（用頁面裡的 canvas 解 PNG）
async function px(x, y) {
  // 整個視窗截一張再取點（clip 座標系在捲動後不可靠）；x,y 為視窗座標
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const b64 = shot.result.data;
  return ev(`new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); r([...g.getImageData(${x},${y},1,1).data].slice(0,3)); }; i.src = 'data:image/png;base64,${b64}'; })`);
}

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
const out = {};

async function go(u) {
  await send('Page.navigate', { url: u }); await sleep(5000);
  await ev(`document.documentElement.setAttribute('data-bs-theme','light'); document.querySelectorAll('#carbonads,.carbon-wrap').forEach(e=>e.remove()); true`);
}

await go(PAGE_URL);
out.T = await ev(`(() => { const cs = getComputedStyle(document.documentElement); const o = {};
  for (let i = 0; i < cs.length; i++) { const p = cs[i]; if (/^--bs-z-/.test(p)) o[p] = cs.getPropertyValue(p).trim(); }
  const alias = {}; for (const [sel, v] of [['.menu','--bs-menu-zindex'],['.popover','--bs-popover-zindex'],['.tooltip','--bs-tooltip-zindex'],['.toast-container','--bs-toast-zindex'],['.drawer','--bs-drawer-zindex']]) {
    const el = document.createElement('div'); el.className = sel.slice(1); el.style.display='none'; document.body.append(el);
    alias[v] = getComputedStyle(el).getPropertyValue(v).trim() + ' → z ' + getComputedStyle(el).zIndex; el.remove(); }
  return { tier: o, alias }; })()`);

// A：輸入框右邊緊貼按鈕的那組
const setupA = `(() => { window.__g = [...document.querySelectorAll('.input-group')].find(g => { const k = [...g.children]; const i = k.findIndex(c => c.matches('input.form-control:not([type=file])')); return i >= 0 && k[i+1] && k[i+1].matches('.btn, .input-group-btn, button'); });
  if (!__g) return null; const k = [...__g.children]; const i = k.findIndex(c => c.matches('input.form-control:not([type=file])')); window.__in = k[i]; window.__bt = k[i+1];
  __g.scrollIntoView({ block: 'center' }); return __g.outerHTML.slice(0, 400); })()`;
out.A_html = await ev(setupA);
async function measureA(tag) {
  await ev(`__in.focus({ preventScroll: true }); true`); await sleep(400);
  const g = await ev(`(() => { const a = __in.getBoundingClientRect(), b = __bt.getBoundingClientRect(), ca = getComputedStyle(__in), cb = getComputedStyle(__bt);
    return { inZ: ca.zIndex, btZ: cb.zIndex, inPos: ca.position, btPos: cb.position, inRight: a.right, btLeft: b.left, midY: (a.top + a.bottom) / 2, outlineW: ca.outlineWidth, outlineC: ca.outlineColor, outlineOff: ca.outlineOffset, btBg: cb.backgroundColor, btBorder: cb.borderLeftColor, inBorder: ca.borderRightColor, overlap: a.right - b.left, focused: document.activeElement === __in, matchesFocus: __in.matches(':focus') }; })()`);
  // 接縫內 1px（輸入框最右那一欄＝與按鈕重疊處）與按鈕內 +2px
  g.pxSeam = await px(Math.floor(g.inRight) - 1, Math.floor(g.midY));
  g.pxInBtn = await px(Math.floor(g.btLeft) + 1, Math.floor(g.midY));
  out[tag] = g;
}
if (out.A_html) {
  await measureA('A');
  await ev(`(() => { const s = document.createElement('style'); s.id = '__noz'; s.textContent = '.input-group > * { z-index: auto !important }'; document.head.append(s); document.activeElement.blur(); return true; })()`);
  await sleep(200);
  await measureA('A_noz');
  await ev(`document.getElementById('__noz').remove(); document.activeElement.blur(); true`);
}

out.C = await ev(`(() => { const c = document.querySelector('.form-control'); const t = document.querySelector('.input-group-text'); const b = document.querySelector('.input-group .btn');
  const pick = (el, ps) => el ? Object.fromEntries(ps.map(p => [p, getComputedStyle(el)[p]])) : null;
  return { control: pick(c, ['borderTopColor','borderTopWidth','borderTopLeftRadius','height','paddingLeft','fontSize','fontFamily','color','backgroundColor','lineHeight']),
    text: pick(t, ['backgroundColor','color','borderTopColor','paddingLeft']), btn: b ? { cls: b.className, ...pick(b, ['backgroundColor','color','borderTopColor','borderTopLeftRadius','fontWeight']) } : null,
    body: pick(document.body, ['backgroundColor','color','fontFamily','fontSize']) }; })()`);

// B：btn-group hover 第 2 顆
await go(BG_URL);
out.B_html = await ev(`(() => { window.__bg = [...document.querySelectorAll('.btn-group')].find(g => g.children.length >= 3 && [...g.children].every(c => c.matches('[class*="btn-"]')) && !g.matches('.btn-group-vertical'));
  if (!__bg) return null; __bg.scrollIntoView({ block: 'center' }); return __bg.outerHTML.slice(0, 300); })()`);
if (out.B_html) {
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: '.btn-group' });
  const idx = await ev(`[...document.querySelectorAll('.btn-group')].indexOf(__bg)`);
  const kids = await send('DOM.querySelectorAll', { nodeId: q.result.nodeIds[idx], selector: ':scope > *' });
  const second = kids.result.nodeIds[1];
  const before = await ev(`(() => { const b = __bg.children[1]; return { z: getComputedStyle(b).zIndex, ml: getComputedStyle(b).marginInlineStart }; })()`);
  await send('CSS.forcePseudoState', { nodeId: second, forcedPseudoClasses: ['hover'] }); await sleep(300);
  const hov = await ev(`(() => { const b = __bg.children[1], c = getComputedStyle(b); return { z: c.zIndex, border: c.borderLeftColor, bg: c.backgroundColor, left: b.getBoundingClientRect().left, prevRight: __bg.children[0].getBoundingClientRect().right, y: (b.getBoundingClientRect().top + b.getBoundingClientRect().bottom) / 2, prevBorder: getComputedStyle(__bg.children[0]).borderRightColor }; })()`);
  hov.pxSeam = await px(Math.floor(hov.left), Math.floor(hov.y));
  await send('CSS.forcePseudoState', { nodeId: second, forcedPseudoClasses: ['focus'] }); await sleep(200);
  const foc = await ev(`getComputedStyle(__bg.children[1]).zIndex`);
  await send('CSS.forcePseudoState', { nodeId: second, forcedPseudoClasses: ['active'] }); await sleep(200);
  const act = await ev(`getComputedStyle(__bg.children[1]).zIndex`);
  out.B = { before, hover: hov, focusZ: foc, activeZ: act };
}

console.log(JSON.stringify(out, null, 1));
writeFileSync(path.join(path.dirname(new globalThis.URL(import.meta.url).pathname), '..', 'captures', 'bootstrap-zindex', '_ss-orig.json'), JSON.stringify(out, null, 1));
sock.close(); kill(); process.exit(0);
