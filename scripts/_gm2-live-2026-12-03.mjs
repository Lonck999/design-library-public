#!/usr/bin/env node
/* _gm2-live-2026-12-03.mjs — 複製自 _gm-live-2026-12-02.mjs，多分 GVARS 成 GA（透明度階 -aN）／GS（實心階 -N）／GO（其他）—— gamut-graded 第 2 份要補「實心色階也分級」（BACKLOG 12-02）。原本 — 新分類候選「色域分級（sRGB 地板＋廣色域升級）」選站：真瀏覽器量頁上被畫出來的顏色（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _gap-2026-12-02.sh：color-gamut／display-p3 bundle=6（snap-compass 5 是附帶、fluid-measure 1）／capture=1756（radix-input 1583）。
 *   ⚠ 同一張表的 font-palette 0/72、dynamic-range 1/79 是 `all: unset` 展開的假命中（raw 模式不濾 unset），不是缺口。
 *
 * 量（1280×900，light；同一頁在 color-gamut 模擬 srgb 與 p3 下各掃一次）：
 *   EL     可見元素（≥ 1×1、非 display:none／visibility:hidden），上限 4000
 *   P3     p3 模擬下，任一上色屬性（color／background-color／border-*-color／outline-color／fill／stroke／background-image 裡的色）computed 值含 color(display-p3 的元素
 *   OK     同上但是 oklch／oklab／lab／lch
 *   OOG    P3∪OK 裡至少有一個值換算到 sRGB 後超出 [0,1]（真的用到 sRGB 畫不出來的色）—— lab／lch 不換算、不計
 *   FLIP   🔴 主指標：srgb 與 p3 兩次模擬下，上色屬性 computed 值不同的元素數 ⇒ 顏色依螢幕色域分級（不是每台螢幕都拿同一個值讓瀏覽器自己壓）
 *   GATE   樣式表裡條件含 color-gamut 的 @media 規則數；GVARS 其中宣告的自訂屬性數（分級在 token 層）、GPROPS 其中非自訂屬性宣告數（分級散在元件）
 *   SUP    條件含 display-p3／oklch／lab( 的 @supports 規則數
 * 🔴 --self-test：data: 頁三組（@media 分級 token ⇒ FLIP≥1 GATE 1 GVARS 1 OOG≥1；純 sRGB ⇒ 全 0；未分級的域內 p3 灰 ⇒ P3 1 OOG 0 FLIP 0）
 * ⚠ 盲區：跨網域樣式表（blocked 計數）；shadow DOM；canvas／圖片；@supports 分級在 Chrome 恆成立，FLIP 量不到它（看 SUP 與 OOG）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-gm2-'));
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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const SCAN = String.raw`(() => {
  const P = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','fill','stroke','backgroundImage','textDecorationColor'];
  const toLin = c => { const a = Math.abs(c); return Math.sign(c) * (a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4); };
  const oogP3 = (r, g, b) => { const [R, G, B] = [r, g, b].map(toLin);
    const s = [1.2249401 * R - 0.2249404 * G, -0.0420569 * R + 1.0420571 * G, -0.0196376 * R - 0.0786361 * G + 1.0982735 * B];
    return s.some(v => v < -0.002 || v > 1.002); };
  const oogLab = (L, a, b) => { const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.2914855480 * b) ** 3;
    const o = [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s];
    return o.some(v => v < -0.002 || v > 1.002); };
  const num = t => t === 'none' ? 0 : t.endsWith('%') ? parseFloat(t) / 100 : parseFloat(t);
  const sigs = []; let el = 0, p3 = 0, ok = 0, oog = 0; const ex = [];
  for (const e of document.querySelectorAll('body, body *')) {
    if (el >= 4000) break;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') { sigs.push(''); continue; }
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) { sigs.push(''); continue; }
    el++;
    const vals = P.map(p => cs[p]); const s = vals.join('|'); sigs.push(s);
    let hasP3 = false, hasOk = false, isOog = false;
    for (const m of s.matchAll(/color\(display-p3 ([^)]*)\)/g)) { hasP3 = true; const [r1, g1, b1] = m[1].split(/[\s\/]+/).map(num); if (oogP3(r1, g1, b1)) isOog = true; }
    for (const m of s.matchAll(/(oklch|oklab|lab|lch)\(([^)]*)\)/g)) { hasOk = true; const t = m[2].split(/[\s\/]+/).map(num);
      if (m[1] === 'oklch') { const h = t[2] * Math.PI / 180; if (oogLab(t[0], t[1] * Math.cos(h), t[1] * Math.sin(h))) isOog = true; }
      else if (m[1] === 'oklab') { if (oogLab(t[0], t[1], t[2])) isOog = true; } }
    if (hasP3) p3++; if (hasOk) ok++; if (isOog) { oog++; if (ex.length < 5) ex.push((typeof e.className === 'string' && e.className ? e.className.slice(0, 30) : e.tagName) + ' ' + (s.match(/(color\(display-p3[^)]*\)|oklch\([^)]*\))/) || [''])[0]); }
  }
  let gate = 0, gvars = 0, gprops = 0, sup = 0, blocked = 0, ga = 0, gs = 0, go = 0; const gex = [], gsx = [];
  const walk = (rs, inGate) => { for (const x of rs) {
    let g = inGate;
    if (x instanceof CSSMediaRule && /color-gamut/.test(x.conditionText || x.media.mediaText)) { gate++; g = true; if (gex.length < 3) gex.push(x.conditionText || x.media.mediaText); }
    if (x instanceof CSSSupportsRule && /display-p3|oklch|lab\(/.test(x.conditionText)) sup++;
    if (g && x.style) for (const p of x.style) { if (p.startsWith('--')) { gvars++; if (/-a\d+$/.test(p)) ga++; else if (/-\d+$/.test(p)) gs++; else go++; if (gsx.length < 6 && /-\d+$/.test(p) && !/-a\d+$/.test(p) && !gsx.includes(p)) gsx.push(p); } else gprops++; }
    if (x.cssRules) { try { walk(x.cssRules, g); } catch {} } } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, false); } catch { blocked++; } }
  return { el, p3, ok, oog, sigs, ex, gate, gvars, gprops, sup, blocked, gex, ga, gs, go, gsx };
})()`;

async function scanAt(gamut) {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'color-gamut', value: gamut }] });
  await sleep(500);
  const g = await ev(`matchMedia('(color-gamut: p3)').matches`);
  const d = await ev(SCAN);
  return { ...d, mmP3: g };
}
async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : +(process.env.WAIT || 7000));
  const a = await scanAt('srgb');
  if (!a || a.el === undefined) return { err: String(JSON.stringify(a)).slice(0, 200) };
  const b = await scanAt('p3');
  let flip = 0; const n = Math.min(a.sigs.length, b.sigs.length);
  const PN = ['color','backgroundColor','borderTopColor','borderRightColor','borderBottomColor','borderLeftColor','outlineColor','fill','stroke','backgroundImage','textDecorationColor'];
  const diff = {};
  for (let i = 0; i < n; i++) if (a.sigs[i] && a.sigs[i] !== b.sigs[i]) {
    flip++;
    if (process.env.DIFF) { const x = a.sigs[i].split('|'), y = b.sigs[i].split('|');
      PN.forEach((p, k) => { if (x[k] !== y[k]) { const key = p + '  ' + x[k].slice(0, 46) + '  →  ' + (y[k] || '').slice(0, 56); diff[key] = (diff[key] || 0) + 1; } }); }
  }
  if (process.env.DIFF) for (const [k, v] of Object.entries(diff).sort((p, q) => q[1] - p[1]).slice(0, +process.env.DIFF || 20)) console.log(`     ${String(v).padStart(4)}× ${k}`);
  return { ...b, flip, sameLen: a.sigs.length === b.sigs.length, mmSrgb: a.mmP3, p3Srgb: a.p3, oogSrgb: a.oog };
}

const page = css => 'data:text/html,' + encodeURIComponent(`<style>${css}</style><body><div class=a>x</div><p>y</p>`);
const SELF = [
  ['self:gated', page(':root{--a:rgb(255 0 0)}@media (color-gamut: p3){:root{--a:color(display-p3 1 0 0)}}.a{color:var(--a)}'), { gate: 1, gvars: 1, gprops: 0, flipMin: 1, oogMin: 1, mmSrgb: false, mmP3: true }],
  ['self:srgb', page('.a{color:#c00;background:#eee}'), { p3: 0, ok: 0, oog: 0, flip: 0, gate: 0 }],
  ['self:p3-ingamut', page('.a{color:color(display-p3 .5 .5 .5)}'), { p3: 1, oog: 0, flip: 0, gate: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await Promise.race([run(url), sleep(60000).then(() => ({ err: 'timeout 60s' }))]); } catch (e) { console.log(`✗ ${label} ${e.message}`); if (exp) bad++; continue; }
  if (r.err) { console.log(`✗ ${label} ${r.err}`); if (exp) bad++; continue; }
  let mark = '';
  if (exp) {
    const ok = Object.entries(exp).every(([k, v]) => k === 'flipMin' ? r.flip >= v : k === 'oogMin' ? r.oog >= v : r[k] === v);
    mark = ok ? '✓ ' : '✗ '; if (!ok) bad++;
  }
  console.log(`${mark}${label.slice(0, 44).padEnd(44)} EL=${r.el} P3=${r.p3} OK=${r.ok} OOG=${r.oog} FLIP=${r.flip} GATE=${r.gate} GVARS=${r.gvars}(a${r.ga}/s${r.gs}/o${r.go}) GPROPS=${r.gprops} SUP=${r.sup} blocked=${r.blocked} ｜srgb: P3=${r.p3Srgb} OOG=${r.oogSrgb} mm=${r.mmSrgb}/${r.mmP3}${r.sameLen ? '' : ' ⚠DOM長度變了'}`);
  if (r.gex?.length) console.log(`     gate: ${r.gex.join(' ｜ ')}`);
  if (r.gsx?.length) console.log(`     solid: ${r.gsx.join(' ')}`);
  if (process.env.V && r.ex.length) console.log(`     ex: ${r.ex.join(' ｜ ')}`);
}
kill();
process.exit(bad ? 1 : 0);
