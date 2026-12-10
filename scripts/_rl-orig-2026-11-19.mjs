#!/usr/bin/env node
/* _rl-orig-2026-11-19.mjs — 原站實測：ux.redhat.com 的行內連結底線規則，在頁面上實際長什麼樣（不是讀文件／CSS 文字）。
 *
 * 量（全部讀 computed，hover／focus 用 CSS.forcePseudoState，不靠滑鼠）：
 *   ① 正文行內連結（main 內 p／li 裡的 a）預設：line／style／thickness／offset／color／decoration-color
 *   ② 同一顆 hover、focus 後的同一組值 —— 🔴 文件寫「dashed underlines that solidify on hover」，要量 style 到底有沒有變 solid
 *   ③ offset 是 max(5px, .28em)：把同一顆字級改 12～48px，量 offset 是否跟著長（交界 17.86px）
 *   ④ 例外：側欄導覽、On this page、tab、masthead 裡的 a 的 decoration-line 分佈
 *   ⑤ forced-colors（CDP Emulation.setEmulatedMedia）下 ① 的 style 還是不是 dashed
 *   ⑥ 深色（color-scheme dark 切換）時 decoration-color
 * ⚠ 盲區：只走 light DOM 的 a（shadow root 內的不數）；DPR 1（線型不涉 DPR，不必用啟動旗標）。
 * 用法：node scripts/_rl-orig-2026-11-19.mjs [url]   → 寫 captures/rhds-links/_rl-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/foundations/interactions/links/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rlo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-prefers-color-scheme=light'], { stdio: 'ignore' });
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

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
// 🔴 本機 OS 深色 ⇒ headless 回報 prefers dark（KNOWN-ISSUES 10-27）。--force-prefers-color-scheme 旗標第一輪實測無效（連結全是 dark 色），改用 emulation 固定 light
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: URL_ });
await sleep(7000);
const scheme0 = await ev(`({ prefersDark: matchMedia('(prefers-color-scheme: dark)').matches, html: getComputedStyle(document.documentElement).colorScheme, body: getComputedStyle(document.body).colorScheme })`);

const PICK = `(() => {
  const main = document.querySelector('main') || document.body;
  const cands = [...main.querySelectorAll('p a[href], li a[href]')].filter(a => {
    if (a.closest('nav, header, [role=navigation], uxdot-toc, uxdot-sidenav, rh-tabs, rh-tab')) return false;
    const p = a.parentElement; const own = [...p.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 3);
    const r = a.getBoundingClientRect(); return own && r.width > 0 && r.height > 0;
  });
  cands.forEach((a, i) => a.setAttribute('data-rl-probe', i));
  return cands.length;
})()`;
const READ = sel => `(() => { const a = document.querySelector('${sel}'); if (!a) return null; const c = getComputedStyle(a);
  return { txt: a.textContent.trim().slice(0, 24), line: c.textDecorationLine, style: c.textDecorationStyle, thk: c.textDecorationThickness,
    off: c.textUnderlineOffset, color: c.color, dcol: c.textDecorationColor, fs: c.fontSize, skip: c.textDecorationSkipInk, trans: c.transitionProperty + ' ' + c.transitionDuration }; })()`;

const out = { url: URL_, when: new Date().toISOString(), scheme: scheme0 };
out.inlineCount = await ev(PICK);
out.inlineAll = await ev(`[...document.querySelectorAll('[data-rl-probe]')].map(a => { const c = getComputedStyle(a); return c.textDecorationLine + '|' + c.textDecorationStyle + '|' + c.textDecorationThickness + '|' + c.textUnderlineOffset; }).reduce((m, k) => (m[k] = (m[k] || 0) + 1, m), {})`);
out.default = await ev(READ('[data-rl-probe="0"]'));

// ② hover / focus（forcePseudoState；先關 transition 免讀到中間值 —— G-206⑥）
await ev(`(() => { const s = document.createElement('style'); s.id = 'rl-notrans'; s.textContent = '*{transition:none!important}'; document.head.append(s); })()`);
const doc = await send('DOM.getDocument', { depth: -1 });
const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '[data-rl-probe="0"]' });
const nid = q.result?.nodeId;
out.nodeId = nid;
for (const st of [['hover'], ['focus'], ['focus-visible', 'focus'], ['visited']]) {
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: st });
  await sleep(150);
  out['state_' + st.join('+')] = await ev(READ('[data-rl-probe="0"]'));
}
await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
// ②b 真的 focus（原站 focus 規則寫在 :focus-within，forcePseudoState 'focus' 不會讓 :focus-within 成立）
//     先把探針換成「淺色區塊裡」的第一顆（probe 0 在深色示範區）
out.lightPick = await ev(`(() => { const a = [...document.querySelectorAll('[data-rl-probe]')].find(x => getComputedStyle(x).color === 'rgb(0, 102, 204)'); if (!a) return null; a.setAttribute('data-rl-light', ''); return a.textContent.trim().slice(0, 24); })()`);
const LSEL = out.lightPick ? '[data-rl-light]' : '[data-rl-probe="0"]';
out.lightDefault = await ev(READ(LSEL));
out.realFocus = await ev(`(() => { const a = document.querySelector('${LSEL}'); a.focus({ focusVisible: true }); const c = getComputedStyle(a);
  return { focused: document.activeElement === a, fv: a.matches(':focus-visible'), outline: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, offset: c.outlineOffset, off: c.textUnderlineOffset, dcol: c.textDecorationColor, color: c.color, style: c.textDecorationStyle, radius: c.borderRadius }; })()`);
await ev(`document.activeElement && document.activeElement.blur()`);
{
  const q2 = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: LSEL });
  await send('CSS.forcePseudoState', { nodeId: q2.result.nodeId, forcedPseudoClasses: ['hover'] }); await sleep(150);
  out.lightHover = await ev(READ(LSEL));
  await send('CSS.forcePseudoState', { nodeId: q2.result.nodeId, forcedPseudoClasses: ['visited'] }); await sleep(150);
  out.lightVisitedForced = await ev(READ(LSEL));
  await send('CSS.forcePseudoState', { nodeId: q2.result.nodeId, forcedPseudoClasses: [] });
}

// ③ 字級 → offset
out.offsetBySize = {};
for (const fs of [12, 16, 17.86, 20, 24, 32, 48]) {
  out.offsetBySize[fs] = await ev(`(() => { const a = document.querySelector('[data-rl-probe="0"]'); a.style.fontSize = '${fs}px'; const c = getComputedStyle(a); return c.textUnderlineOffset + ' / thk ' + c.textDecorationThickness; })()`);
}
await ev(`document.querySelector('[data-rl-probe="0"]').style.fontSize = ''`);

// ④ 例外：非行內位置的 a
out.exceptions = await ev(`(() => {
  const groups = { 'nav/sidenav': 'nav a, uxdot-sidenav a, [role=navigation] a', 'toc(On this page)': 'uxdot-toc a, .toc a, [class*=toc] a', 'tabs': 'rh-tabs a, rh-tab a', 'masthead': 'header a, uxdot-masthead a' };
  const res = {};
  for (const [k, sel] of Object.entries(groups)) {
    const els = [...document.querySelectorAll(sel)].filter(a => a.getBoundingClientRect().width > 0);
    res[k] = els.reduce((m, a) => { const c = getComputedStyle(a); const key = c.textDecorationLine + '|' + c.textDecorationStyle; m[key] = (m[key] || 0) + 1; return m; }, { n: els.length });
  }
  return res; })()`);

// ⑤ forced-colors
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await sleep(400);
out.forced = await ev(READ('[data-rl-probe="0"]'));
out.forcedMatch = await ev(`matchMedia('(forced-colors: active)').matches`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });

// ⑥ 深色：站上用 light-dark()，切 color-scheme
await ev(`(() => { document.documentElement.style.colorScheme = 'dark'; document.body.style.colorScheme = 'dark'; })()`);
await sleep(300);
out.dark = await ev(READ('[data-rl-probe="0"]'));

const file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'captures', 'rhds-links', '_rl-orig.json');
writeFileSync(file, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(0);
