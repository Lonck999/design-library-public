#!/usr/bin/env node
/* _md-orig-2026-11-20.mjs — 原站實測：blog.master.dev 文章頁的底線規則（computed，不是讀 CSS 文字）。
 *
 * 量（hover 用 CSS.forcePseudoState；focus 用真的 .focus()，因為原站寫 :focus）：
 *   ① 正文 .article-content a：line／style／thickness／offset／color／decoration-color（canvas 正規化成 rgba，G-39）
 *      底線色是不是「字色同 RGB、alpha .45」＝color-mix(in oklch, var(--link-color), transparent 55%)
 *   ② 同一顆 hover／focus：字色 → var(--text)、底線色 → currentColor、thickness 1→2px
 *   ③ offset .16em × 字級（12～48px）
 *   ④ 頁尾 .contributions a：字色（繼承）／底線＝品牌紅 50%／offset .25em；hover → 品牌紅實色
 *   ⑤ 其他位置（header、作者／tag、標題、側欄 shoutout）的 decoration-line 分佈：預設 none、hover 才 underline？
 *   ⑥ 深色（Emulation prefers-color-scheme dark；G-218②：印 matchMedia）
 *   ⑦ forced-colors 下 ① 的值
 *   ⑧ transition-property／duration
 * 🔴 G-218②：固定主題用 Emulation.setEmulatedMedia，不用 --force-prefers-color-scheme 旗標。
 * ⚠ 盲區：DPR 1；shadow DOM 不數；只量一個文章頁。
 * 用法：node scripts/_md-orig-2026-11-20.mjs [url] → 寫 captures/masterdev-links/_md-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL_ = process.argv[2] || 'https://api.example.com/my-interop-2027-picks/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-mdo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: URL_ });
await sleep(7000);

// 頁面內 helper：canvas 正規化色值（G-39）
await ev(String.raw`(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  window.__rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], Math.round(d[3] / 255 * 100) / 100]; };
  window.__read = el => { if (!el) return null; const c = getComputedStyle(el);
    return { txt: el.textContent.trim().slice(0, 24), line: c.textDecorationLine, style: c.textDecorationStyle, thk: c.textDecorationThickness,
      off: c.textUnderlineOffset, fs: c.fontSize, color: c.color, dcol: c.textDecorationColor, rgba: __rgba(c.color), drgba: __rgba(c.textDecorationColor),
      skip: c.textDecorationSkipInk, trans: c.transitionProperty + ' ' + c.transitionDuration, outline: c.outlineStyle + ' ' + c.outlineWidth }; };
  return true; })()`);
const scheme = async () => ev(`({ prefersDark: matchMedia('(prefers-color-scheme: dark)').matches, forced: matchMedia('(forced-colors: active)').matches })`);

const out = { url: URL_, when: new Date().toISOString(), scheme: await scheme() };
out.prose = await ev(String.raw`(() => {
  const as = [...document.querySelectorAll('.article-content a')].filter(a => { const r = a.getBoundingClientRect(); return r.width > 0 && r.height > 0 && [...a.parentElement.childNodes].some(n => n.nodeType === 3 && n.textContent.trim().length > 2); });
  as.forEach((a, i) => a.setAttribute('data-md-p', i));
  const keys = {}; let tinted = 0;
  for (const a of as) { const r = __read(a); const k = r.line + '|' + r.style + '|' + r.thk + '|a=' + r.drgba[3]; keys[k] = (keys[k] || 0) + 1;
    if (r.drgba[3] < 1 && Math.abs(r.drgba[0] - r.rgba[0]) <= 3 && Math.abs(r.drgba[1] - r.rgba[1]) <= 3 && Math.abs(r.drgba[2] - r.rgba[2]) <= 3) tinted++; }
  return { n: as.length, keys, tinted, first: __read(as[0]) }; })()`);

await ev(`(() => { const s = document.createElement('style'); s.id = 'md-notrans'; s.textContent = '*{transition:none!important}'; document.head.append(s); })()`);
const doc = await send('DOM.getDocument', { depth: -1 });
const nodeOf = async sel => (await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel })).result?.nodeId;
const forced = async (sel, st) => { const nid = await nodeOf(sel); if (!nid) return null; await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: st }); await sleep(150); const r = await ev(`__read(document.querySelector('${sel}'))`); await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] }); return r; };

out.proseHover = await forced('[data-md-p="0"]', ['hover']);
out.proseFocusForced = await forced('[data-md-p="0"]', ['focus']);
// 第一輪真 .focus()：activeElement 是它但 :focus 樣式沒套（headless 頁面沒有焦點）⇒ 開 focus emulation 再量
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
out.proseFocusReal = await ev(`(() => { const a = document.querySelector('[data-md-p="0"]'); a.focus({ focusVisible: true }); const r = __read(a); r.focused = document.activeElement === a; r.fv = a.matches(':focus-visible'); r.fm = a.matches(':focus'); a.blur(); return r; })()`);
out.bodyText = await ev(`__rgba(getComputedStyle(document.querySelector('.article-content p')).color)`);
out.pageBg = await ev(`__rgba(getComputedStyle(document.documentElement).backgroundColor)`);

out.offsetBySize = {};
for (const fs of [12, 16, 19.2, 24, 32, 48]) out.offsetBySize[fs] = await ev(`(() => { const a = document.querySelector('[data-md-p="0"]'); a.style.fontSize = '${fs}px'; const c = getComputedStyle(a); return c.textUnderlineOffset + ' / thk ' + c.textDecorationThickness; })()`);
await ev(`document.querySelector('[data-md-p="0"]').style.fontSize = ''`);

out.contrib = await ev(`(() => { const as = [...document.querySelectorAll('.contributions a')]; as.forEach((a, i) => a.setAttribute('data-md-c', i)); return { n: as.length, first: __read(as[0]), parentColor: as[0] ? __rgba(getComputedStyle(as[0].parentElement).color) : null }; })()`);
out.contribHover = await forced('[data-md-c="0"]', ['hover']);

// ⑤ 其他位置
out.elsewhere = await ev(String.raw`(() => {
  const groups = { header: '.site-header a', 'entry-title/h1-h3': 'h1 a, h2 a, h3 a', author: '.author-link, a[rel=author], .byline a', tags: 'a[rel=tag], .tags a, [class*=tag] a', shoutout: '.sidebar-shoutout a', footer: 'footer a', 'article(all)': '.article-content a' };
  const res = {};
  for (const [k, sel] of Object.entries(groups)) {
    const els = [...document.querySelectorAll(sel)].filter(a => a.getBoundingClientRect().width > 0);
    els.forEach((a, i) => a.setAttribute('data-md-g-' + k.replace(/[^a-z]/g, ''), i));
    res[k] = els.reduce((m, a) => { const c = getComputedStyle(a); const key = c.textDecorationLine + '|' + c.textDecorationThickness; m[key] = (m[key] || 0) + 1; return m; }, { n: els.length, sample: els[0] ? __read(els[0]) : null });
  }
  return res; })()`);
for (const g of ['header', 'author', 'tags', 'entrytitlehh']) {
  const sel = `[data-md-g-${g}="0"]`;
  const r = await forced(sel, ['hover']);
  out['hover_' + g] = r ? { line: r.line, thk: r.thk, dcol: r.dcol, color: r.color } : null;
}

// ⑥ 深色
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'dark' }] }); await sleep(500);
out.darkScheme = await scheme();
out.dark = { prose: await ev(`__read(document.querySelector('[data-md-p="0"]'))`), proseHover: await forced('[data-md-p="0"]', ['hover']),
  bodyText: await ev(`__rgba(getComputedStyle(document.querySelector('.article-content p')).color)`), pageBg: await ev(`__rgba(getComputedStyle(document.documentElement).backgroundColor)`),
  contrib: await ev(`__read(document.querySelector('[data-md-c="0"]'))`) };

// ⑦ forced-colors
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] }); await sleep(500);
out.forcedScheme = await scheme();
out.forced = { prose: await ev(`__read(document.querySelector('[data-md-p="0"]'))`), contrib: await ev(`__read(document.querySelector('[data-md-c="0"]'))`) };
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }); await sleep(300);
// ⑧ transition（拿掉 notrans）
await ev(`document.getElementById('md-notrans').remove()`);
out.transition = await ev(`(() => { const c = getComputedStyle(document.querySelector('[data-md-p="0"]')); return c.transitionProperty + ' / ' + c.transitionDuration + ' / ' + c.transitionTimingFunction; })()`);
out.reducedMotionRules = await ev(String.raw`(() => { let n = 0; const walk = rs => { for (const r of rs) { if (r.media && /reduced-motion/.test(r.media.mediaText)) n++; if (r.cssRules) try { walk(r.cssRules); } catch {} } }; for (const s of document.styleSheets) try { walk(s.cssRules); } catch {} return n; })()`);

const file = path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'captures', 'masterdev-links', '_md-orig.json');
writeFileSync(file, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 1));
process.exit(0);
