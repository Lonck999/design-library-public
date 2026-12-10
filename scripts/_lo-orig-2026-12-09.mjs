#!/usr/bin/env node
/* _lo-orig-2026-12-09.mjs — lea.verou.me 原站清單記號實測：marker-glyphed 第 2 份（補 dash-hang「記號色＝字色」的空洞）
 *
 * 承 _mg2-curl-2026-12-09.sh（文字層）：style.css
 *   `.subtle-markers { & li::marker { color: var(--color-gray-60) } &[reversed] li::marker { color: hsl(var(--gray) 50% / calc(1 - var(--index) * .05)) } }`
 *   `:nth-child(1) { --index: 1 } … :nth-child(n + 20) { --index: 20 }`
 *   首頁 `<ol class="subtle-markers posts compact" reversed start="246">` 30 項
 *   —— 文字層只證明規則存在；推論「第 20 項起 alpha＝0 看不見」要量（G-7：推論寫推論，量到才寫實測）
 *
 * 量（G-233：寫出每一項量什麼）：
 *   L  首頁 ol.subtle-markers 每一項：computed --index、::marker color（含 alpha）、li 字色、li.value（記號數字）
 *   P  像素：第 1／10／19／20／25／30 項「記號區」（li 第一行字左緣往左 4em 到字左緣 −0.5px）的墨水點數
 *      正向對照（G-235 動作 1）：第 1 項必須量得到墨水；另一個對照：同一區塊在 li 上加 `color` 不影響記號時……不做，只用第 1 項
 *      🔴 KNOWN-ISSUES 11-15：不用 clip —— scrollIntoView 後截整個視窗，用 getBoundingClientRect 視窗座標取像素
 *   B  /blog/：article 內正文 ul／ol 的 li 依（list-style-type、::marker color、li color）分組；.footnotes li::before content／justify-self／font-size
 *   E  AX role：首頁 ol.subtle-markers
 *   G  遮罩：視窗內 fixed／sticky 面積 > 5%
 * 視窗：1280×900 light／dark、390×844 light
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateSync } from 'node:zlib';

const HOME = 'https://api.example.com/';
const BLOG = 'https://api.example.com/blog/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-lo-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) return { ERR: JSON.stringify(r.result.exceptionDetails).slice(0, 300) }; return r.result?.result?.value; };

/* PNG：抄自 _dh-claims-2026-12-08.mjs（讀 IHDR color type；在原份有 P0 正向對照＋H1 對照字串量到墨水 —— 驗過）*/
const png = buf => { let o = 8, w, h, ct, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = ct === 6 ? 4 : ct === 2 ? 3 : NaN, stride = w * bpp;
  if (!bpp) throw new Error('PNG color type ' + ct + ' 不支援'); const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, ct, px: (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]] }; };
const shot = async () => png(Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const rgb = s => (s.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
const diff = (p, bg) => Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]);

const setView = async (w, h, scheme, url) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
  await send('Page.navigate', { url }); await sleep(5000); await ev('document.fonts.ready.then(() => true)');
};

const LIST = String.raw`(() => {
  const ol = document.querySelector('ol.subtle-markers'); if (!ol) return null;
  const lis = [...ol.children];
  return { cls: ol.className, reversed: ol.reversed, start: ol.getAttribute('start'), n: lis.length, olLeft: ol.getBoundingClientRect().left,
    bg: getComputedStyle(document.body).backgroundColor,
    items: lis.map((li, i) => { const c = getComputedStyle(li), m = getComputedStyle(li, '::marker');
      return { i: i + 1, value: li.value, index: c.getPropertyValue('--index').trim(), mcolor: m.color, mfs: m.fontSize, mfw: m.fontWeight, mff: m.fontFamily.slice(0, 30), color: c.color, titleColor: getComputedStyle(li.querySelector('a') || li).color, lst: c.listStyleType, fs: c.fontSize }; }) };
})()`;
const GEOM = i => String.raw`(() => { const li = document.querySelector('ol.subtle-markers').children[${i - 1}]; li.scrollIntoView({ block: 'center' });
  const r = document.createRange(); r.selectNodeContents(li); const first = [...r.getClientRects()].filter(x => x.width > 0)[0];
  return { textL: first.left, top: first.top, bottom: first.bottom, fs: parseFloat(getComputedStyle(li).fontSize), bg: getComputedStyle(document.body).backgroundColor }; })()`;
// L＝記號區最左的墨水 x（0 ＝ 貼到視窗左緣，可能被裁掉）
const inkIn = (img, bg, x0, x1, y0, y1) => { let n = 0, max = 0, L = null;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(img.h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(img.w, Math.ceil(x1)); x++) { const d = diff(img.px(x, y), bg); if (d > 60) { n++; if (L === null || x < L) L = x; } if (d > max) max = d; }
  return { n, max, L }; };

const BLOGQ = String.raw`(() => {
  const vis = e => e.checkVisibility();
  const G = {};
  for (const li of [...document.querySelectorAll('main li, article li')].filter(vis)) {
    if (li.closest('nav, header, footer')) continue;
    const c = getComputedStyle(li), m = getComputedStyle(li, '::marker');
    const k = [li.parentElement.tagName.toLowerCase() + '.' + li.parentElement.className.slice(0, 30), c.display, JSON.stringify(c.listStyleType), 'mk:' + m.color, 'li:' + c.color, 'pl:' + getComputedStyle(li.parentElement).paddingInlineStart].join(' | ');
    G[k] = (G[k] || 0) + 1;
  }
  const fn = document.querySelector('.footnotes li');
  const F = fn && (() => { const b = getComputedStyle(fn, '::before'); return { content: b.content, justify: b.justifySelf, fs: b.fontSize, liFs: getComputedStyle(fn).fontSize, color: b.color, display: getComputedStyle(fn).display, n: document.querySelectorAll('.footnotes li').length }; })();
  return { G, F };
})()`;
const MASK = String.raw`[...document.querySelectorAll('body *')].filter(e => { const p = getComputedStyle(e).position; if (p !== 'fixed' && p !== 'sticky') return false; const r = e.getBoundingClientRect(); return e.checkVisibility() && r.width * r.height > innerWidth * innerHeight * 0.05 && r.bottom > 0 && r.top < innerHeight; }).map(e => e.tagName + '.' + e.className)`;

const out = {};
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
for (const [W, H, scheme] of [[1280, 900, 'light'], [1280, 900, 'dark'], [390, 844, 'light']]) {
  const tag = `${W}-${scheme}`;
  await setView(W, H, scheme, HOME);
  const L = await ev(LIST); out[tag] = { L, mask: await ev(MASK) };
  if (!L) { console.log(tag, '沒有 ol.subtle-markers'); continue; }
  const P = [];
  for (const i of [1, 10, 19, 20, 25, 30]) {
    if (i > L.n) continue;
    const g = await ev(GEOM(i)); await sleep(120);
    const img = await shot();
    P.push({ i, ...inkIn(img, rgb(g.bg), g.textL - 4 * g.fs, g.textL - 0.5, g.top, g.bottom), ct: img.ct, x0: +(g.textL - 4 * g.fs).toFixed(1), x1: +(g.textL - .5).toFixed(1), y: [Math.round(g.top), Math.round(g.bottom)] });
  }
  out[tag].P = P;
  console.log(`\n== ${tag}  ol ${L.cls} reversed=${L.reversed} start=${L.start} n=${L.n}  mask=${JSON.stringify(out[tag].mask)}`);
  for (const it of L.items) console.log(`  #${String(it.i).padStart(2)} value=${it.value} --index=${it.index}  ::marker ${it.mcolor} ${it.mfs}/${it.mfw}  li ${it.color}  title ${it.titleColor}`);
  console.log('  像素（記號區墨水點數 n、最大色差 max；PNG ct）:', P.map(p => `#${p.i} n=${p.n} max=${p.max} L=${p.L} x0=${p.x0} ct=${p.ct}`).join(' ｜ '));
}
await setView(1280, 900, 'light', HOME);
const doc = await send('DOM.getDocument', { depth: -1 });
const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: 'ol.subtle-markers' });
const ax = q.result?.nodeId ? await send('Accessibility.getPartialAXTree', { nodeId: q.result.nodeId, fetchRelatives: false }) : null;
out.E = ax?.result?.nodes?.[0]?.role?.value || 'no node';
console.log('\nE  ol.subtle-markers AX role:', out.E);
for (const scheme of ['light', 'dark']) {
  await setView(1280, 900, scheme, BLOG);
  out['blog-' + scheme] = await ev(BLOGQ);
  console.log(`\n== /blog/ ${scheme}`); console.log(JSON.stringify(out['blog-' + scheme], null, 1));
}
const f = path.join(process.env.TMPDIR || '/tmp', '_tmp-lo-orig.json');
writeFileSync(f, JSON.stringify(out, null, 1)); console.log('\n寫入', f);
kill(); process.exit(0);
