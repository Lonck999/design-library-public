#!/usr/bin/env node
/* _sf-orig-2026-11-25.mjs — short-fold 原站實測：apple.com/apple-vision-pro 的 hero 在各種視窗高度下怎麼變
 *
 * 量（真瀏覽器、Emulation.setDeviceMetricsOverride；light）：
 *   每個視窗：.section-hero 的 height／margin-bottom／--hero-min-height、
 *            .sticky-container 的 position／top／height、捲 400px 後 sticky-container 的 rect.top（釘住＝不變）、
 *            .hero-gradient 的 height（佔 hero 比例）與漸層、.hero-copy padding-bottom、.copy-wrap margin-bottom、
 *            --r-globalnav-height、--locale-switcher-offset
 *   以及：樣式表裡上述選擇器在「條件含 height」的 @media 下的完整條件字串（＝門檻表）
 * 🔴 對照組（G-223②）：同一頁 1440×900 與 1440×726 應該「都釘住」—— 若 726 已經不釘，門檻就不是 725
 * 輸出 captures/short-fold/_sf-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sfo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const READ = String.raw`(async () => {
  window.scrollTo(0, 0); await new Promise(r => setTimeout(r, 250));
  const q = s => document.querySelector(s);
  const hero = q('.section-hero'), sc = q('.section-hero .sticky-container'), gr = q('.section-hero .hero-gradient'), hc = q('.section-hero .hero-copy'), cw = q('.section-hero .copy-wrap');
  if (!hero || !sc) return { err: 'no hero' };
  const cs = el => el ? getComputedStyle(el) : null;
  const h = cs(hero), s = cs(sc), g = cs(gr);
  const top0 = sc.getBoundingClientRect().top;
  window.scrollTo(0, 400); await new Promise(r => setTimeout(r, 250));
  const top400 = sc.getBoundingClientRect().top;
  window.scrollTo(0, 0);
  return { vw: innerWidth, vh: innerHeight,
    heroH: h.height, heroMB: h.marginBottom, heroMin: h.getPropertyValue('--hero-min-height').trim(), lso: h.getPropertyValue('--locale-switcher-offset').trim(),
    nav: getComputedStyle(document.documentElement).getPropertyValue('--r-globalnav-height').trim(),
    scPos: s.position, scTop: s.top, scH: s.height, pinned: s.position === 'sticky' && Math.abs(top400 - parseFloat(s.top)) < 2, /* 第一版寫成 top400≈top0：hero 起點在 localnav 下方（114）不是 sticky top（52）⇒ 全判 false，對照組抓到 */ top0: Math.round(top0), top400: Math.round(top400),
    grH: gr ? +(gr.getBoundingClientRect().height / sc.getBoundingClientRect().height).toFixed(2) : null, grBg: g ? g.backgroundImage.slice(0, 120) : null,
    hcPB: hc ? cs(hc).paddingBottom : null, ctaBottom: (() => { const c = q('.section-hero .hero-ctas'); return c ? Math.round(c.getBoundingClientRect().bottom) : null; })(), ctaVisible: (() => { const c = q('.section-hero .hero-ctas'); return c ? c.getBoundingClientRect().bottom <= innerHeight : null; })(), cwMB: cw ? cs(cw).marginBottom : null };
})()`;

const CONDS = String.raw`(() => {
  const HQ = /\((?:max-|min-)?height\b|height\s*[<>]/i; const want = /\.section-hero|--hero-min-height/;
  const out = [];
  const walk = (rs, conds) => { for (const r of rs) {
    if (r.constructor.name === 'CSSMediaRule') { walk(r.cssRules, conds.concat(r.conditionText)); continue; }
    if (r.selectorText && want.test(r.selectorText + r.style.cssText) && conds.length) out.push({ sel: r.selectorText, conds: conds.join(' ∧ '), hq: conds.some(c => HQ.test(c)), css: r.style.cssText.slice(0, 200) });
    if (r.cssRules) walk(r.cssRules, conds);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, []); } catch {} }
  return out;
})()`;

const VIEWS = [
  ['desk-900', 1440, 900, false], ['desk-726', 1440, 726, false], ['desk-725', 1440, 725, false], ['desk-600', 1440, 600, false],
  ['tab-900', 1024, 900, false], ['tab-700', 1024, 700, false],
  ['phone-844', 390, 844, true], ['phone-600', 390, 600, true],
  ['land-844x390', 844, 390, true], ['land-667x375', 667, 375, true],
];
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'https://www.apple.com/apple-vision-pro/' });
await sleep(10000);
const conds = await ev(CONDS);
const rows = [];
for (const [name, w, h, mobile] of VIEWS) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await sleep(1200);
  const r = await ev(READ); rows.push({ name, ...r });
  console.log(name.padEnd(14), JSON.stringify(r));
}
console.log('\n高度條件下的 hero 規則：');
for (const c of conds.filter(c => c.hq)) console.log(`  ${c.sel.slice(0, 50).padEnd(50)} @ ${c.conds}\n      ${c.css}`);
writeFileSync(new URL('../captures/short-fold/_sf-orig.json', import.meta.url), JSON.stringify({ measuredAt: new Date().toISOString(), url: 'https://www.apple.com/apple-vision-pro/', rows, conds }, null, 2));
// 對照組判定
const d9 = rows.find(r => r.name === 'desk-900'), d6 = rows.find(r => r.name === 'desk-726'), d5 = rows.find(r => r.name === 'desk-725');
console.log(`\n對照：900 pinned=${d9?.pinned} ｜ 726 pinned=${d6?.pinned} ｜ 725 pinned=${d5?.pinned}  ⇒ 門檻${d9?.pinned && d6?.pinned && !d5?.pinned ? '＝725 ✓' : ' 不是 725 ✗'}`);
kill();
