#!/usr/bin/env node
/* _gh-orig-2026-11-21.mjs — visually-hidden 第 1 份：原站 design-system.service.gov.uk/styles/layout/ 實測
 * 輸出 captures/govuk-hidden/_gh-orig.json
 *
 * 量：
 *   A  每個 .govuk-visually-hidden（含 -focusable、skip link）的 computed：position／寬高／margin／padding／border／overflow／clip／clip-path／white-space／user-select
 *      ＋ ::before／::after 的 content（原站補空白防「字黏在一起」）
 *   B  無障礙名稱（CDP Accessibility.getPartialAXTree）：「Open this example in a new tab」連結的名稱是否帶上隱藏的尾巴、彼此是否唯一
 *   C  !important 是否真的贏：在 .govuk-visually-hidden 上注入同類別 position:static／width:auto，computed 是否仍 absolute／1px
 *   D  複製：選取連結所在段落 → getSelection().toString() 是否含隱藏文字（user-select:none）
 *   E  skip link：未聚焦 rect；el.focus({focusVisible}) 後 rect／背景色／字色／outline；forcePseudoState :active 也還原？
 *      click 後 activeElement 是誰、它的 outline
 *   F  aria-live：Copy code 按鈕裡的隱藏 live region 數量、空字串
 * 🔴 G-218②：Emulation.setEmulatedMedia 固定 light，印 matchMedia。
 * 🔴 headless 沒有焦點：Emulation.setFocusEmulationEnabled（_vh-live self-test 第一輪 REVEAL=0/2）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const URL_ = 'https://api.example.com/styles/layout/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-gh-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable'); await send('Accessibility.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: URL_ });
await sleep(7000);
// cookie 橫幅：點「Reject」讓它收起（不然 skip link 被推到 y=255）
out_cookie: {
  await ev(`(() => { const b = document.querySelector('.js-cookie-banner-reject'); if (b) b.click(); const h = document.querySelector('.js-cookie-banner-hide--reject'); if (h) h.click(); return !!b; })()`);
}
await sleep(600);

const out = { url: URL_, at: new Date().toISOString(), dark: await ev(`matchMedia('(prefers-color-scheme: dark)').matches`) };

out.A = await ev(String.raw`(() => {
  const P = ['position','width','height','marginTop','paddingTop','borderTopWidth','overflow','clip','clipPath','whiteSpace','userSelect'];
  const rows = []; const tally = {};
  for (const el of document.querySelectorAll('.govuk-visually-hidden, .govuk-visually-hidden-focusable, .govuk-skip-link')) {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    const o = { cls: el.className, tag: el.tagName.toLowerCase(), text: el.textContent.trim().slice(0, 60), w: +r.width.toFixed(2), h: +r.height.toFixed(2), live: el.getAttribute('aria-live') };
    for (const p of P) o[p] = cs[p];
    o.before = getComputedStyle(el, '::before').content; o.after = getComputedStyle(el, '::after').content;
    const k = P.map(p => o[p]).join('|') + '|' + o.before + '|' + o.after; tally[k] = (tally[k] || 0) + 1;
    rows.push(o);
  }
  return { n: rows.length, distinctSignatures: Object.keys(tally).length, tally, rows };
})()`);

// B 無障礙名稱
{
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: 'a' });
  const names = [];
  for (const nid of q.result.nodeIds) {
    const t = await send('Accessibility.getPartialAXTree', { nodeId: nid, fetchRelatives: false });
    const n = t.result?.nodes?.[0]; if (!n) continue;
    const nm = n.name?.value || '';
    if (/Open this example/i.test(nm)) names.push(nm);
  }
  out.B = { n: names.length, unique: new Set(names).size, visibleTextOnly: names.filter(x => /^Open this example in a new tab$/i.test(x.trim())).length, names };
}

// C !important
out.C = await ev(String.raw`(() => {
  const el = document.querySelector('.govuk-visually-hidden'); const s = document.createElement('style');
  s.textContent = '.govuk-visually-hidden{position:static;width:auto;height:auto;clip:auto;clip-path:none;overflow:visible}'; document.head.append(s);
  const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
  const res = { position: cs.position, w: r.width, h: r.height, clipPath: cs.clipPath };
  s.remove(); return res;
})()`);

// D 複製
out.D = await ev(String.raw`(() => {
  const link = [...document.querySelectorAll('a')].find(a => /Open this example/.test(a.textContent));
  const host = link.parentElement; const sel = getSelection(); sel.removeAllRanges(); const rg = document.createRange(); rg.selectNodeContents(host); sel.addRange(rg);
  const s = sel.toString(); sel.removeAllRanges();
  return { selected: s.trim().slice(0, 120), containsHidden: /common two-thirds/.test(s), linkText: link.textContent.trim().slice(0, 120) };
})()`);

// E skip link
out.E = {};
out.E.before = await ev(`(() => { const a = document.querySelector('.govuk-skip-link'); const r = a.getBoundingClientRect(); return { w: r.width, h: r.height, x: r.left, y: r.top, href: a.getAttribute('href') }; })()`);
out.E.focus = await ev(String.raw`(async () => { const a = document.querySelector('.govuk-skip-link'); a.focus({ focusVisible: true });
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
  return { w: r.width, h: r.height, x: r.left, y: r.top, bg: cs.backgroundColor, color: cs.color, outline: cs.outlineStyle + ' ' + cs.outlineWidth + ' ' + cs.outlineColor, outlineOffset: cs.outlineOffset, padding: cs.padding, display: cs.display, deco: cs.textDecorationLine + ' ' + cs.textDecorationThickness, font: cs.fontSize + '/' + cs.lineHeight, active: document.activeElement === a }; })()`);
await ev(`document.activeElement.blur()`);
{
  const doc = await send('DOM.getDocument', { depth: 1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '.govuk-skip-link' });
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: ['active'] });
  out.E.activeOnly = await ev(`(() => { const r = document.querySelector('.govuk-skip-link').getBoundingClientRect(); return { w: r.width, h: r.height }; })()`);
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: [] });
}
out.E.afterEnter = await ev(String.raw`(async () => { const a = document.querySelector('.govuk-skip-link'); a.focus(); a.click();
  await new Promise(r => setTimeout(r, 400)); const el = document.activeElement; const cs = getComputedStyle(el);
  return { tag: el.tagName.toLowerCase(), id: el.id, cls: el.className, tabindex: el.getAttribute('tabindex'), outline: cs.outlineStyle + ' ' + cs.outlineWidth, hash: location.hash }; })()`);

// F live region
out.F = await ev(String.raw`(() => { const L = [...document.querySelectorAll('.govuk-visually-hidden[aria-live]')]; return { n: L.length, empty: L.filter(x => !x.textContent.trim()).length, inButton: L.filter(x => x.closest('button')).length, values: [...new Set(L.map(x => x.getAttribute('aria-live')))] }; })()`);

const f = path.join(ROOT, 'captures/govuk-hidden/_gh-orig.json');
writeFileSync(f, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ dark: out.dark, A: { n: out.A.n, distinct: out.A.distinctSignatures, tally: out.A.tally }, B: { n: out.B.n, unique: out.B.unique, visibleTextOnly: out.B.visibleTextOnly, ex: out.B.names.slice(0, 3) }, C: out.C, D: out.D, E: out.E, F: out.F }, null, 1));
process.exit(0);
