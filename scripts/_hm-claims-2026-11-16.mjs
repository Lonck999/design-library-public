#!/usr/bin/env node
/* _hm-claims-2026-11-16.mjs — hairline-mark 主張驗證（每條都有植入能讓它變紅，見 _hm-negctl）
 *   ① 描邊寬＝階：display 1.5／entry 0.8／ornament 0.6px，390 與 1280 兩寬都一樣（hero 字級會變、描邊不變）
 *   ② 遞減比值：字越小 stroke/fs 越大（0.0268 < 0.0357 < 0.0375 @1280），而且絕對值嚴格遞減
 *   ③ 元件 CSS 描邊寬只走 var(--hm-stroke-*)（不准字面值、不准 em）
 *   ④ 空心：display 的 fill 透明，截圖量字框內墨像素（灰階<128）≤ 實心反事實的 0.6 倍
 *   ⑤ 暗色：display 描邊色＝muted（#B5A898），亮色＝ink（#0E0B09）；兩主題頁底不同
 *   ⑥ 星號 aria-hidden：hero 的無障礙名稱＝「textualist」（不含 *）；條目星號不在 AX tree
 *   ⑦ forced-colors：截圖 hero 字框內墨像素 ≥ 非 forced 的 1.5 倍（實心化）且描邊寬 computed 0
 *   ⑧ 對比：空心字描邊色 vs 頁底 ≥ 4.5（兩主題）；星號描邊紅 vs 頁底 ≥ 3（裝飾，大字）；紅色專案名 ≥ 4.5（audit-render 抓到暗色 3.95）
 *   ⑨ 元件 API：Mark size 非法 throw；星號都帶 aria-hidden
 * 用法：node scripts/_hm-claims-2026-11-16.mjs [bundleDir]   （預設 bundles/hairline-mark）
 *   HM_DUMP=1 把量測截圖存 /tmp/_tmp-hm-*.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/hairline-mark'));
const KIT = 'file://' + path.join(BUNDLE, 'examples/ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hmc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', '--allow-file-access-from-files', '--hide-scrollbars', '--window-size=1280,900'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const S = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await S('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await S('Page.enable'); await S('Runtime.enable'); await S('Accessibility.enable');

const load = async (w, features = []) => {
  await S('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 600 });
  await S('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'forced-colors', value: 'none' }, ...features] });
  await S('Page.navigate', { url: KIT });
  for (let i = 0; i < 60; i++) { await sleep(120); if (await ev('document.readyState === "complete" && document.fonts.status === "loaded"')) break; }
  await sleep(200);
};
/* 🔴 截圖不可帶 captureBeyondViewport: true —— 那條路徑不套 forced-colors 模擬（KNOWN-ISSUES 2026-11-16）
   ⇒ 先把元素捲進視窗，再用「視窗座標＋scrollY」= 文件座標截 */
const shoot = async (sel) => {
  const r = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return { x: b.x, y: b.y + scrollY, w: b.width, h: b.height }; })()`);
  await sleep(150);
  const shot = await S('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
  return Buffer.from(shot.result.data, 'base64');
};
/* PNG 解碼（只為量像素；用 Chrome 自己解）*/
const pixels = async (buf, tag) => {
  if (process.env.HM_DUMP) writeFileSync(`/tmp/_tmp-hm-${tag}.png`, buf);
  return ev(`(async () => { const img = new Image(); img.src = 'data:image/png;base64,${buf.toString('base64')}'; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; const n = d.length / 4; const cnt = new Map();
    for (let i = 0; i < d.length; i += 4) { const k = d[i] + ',' + d[i+1] + ',' + d[i+2]; cnt.set(k, (cnt.get(k) || 0) + 1); }
    const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]);
    /* 🔴 不用「最常見色＝底」：紙紋（feTurbulence multiply .3）讓底色散成上百個近似色，最常見色只佔 1～2%。
       改量「墨像素」＝灰階 < 128 的比例（亮主題下字是深色、紙是亮色）。 */
    let dark = 0; for (let i = 0; i < d.length; i += 4) if (.299 * d[i] + .587 * d[i+1] + .114 * d[i+2] < 128) dark++;
    return { n, top: top.slice(0, 3), ink: dark / n };
  })()`);
};

const results = [];
const claim = (n, ok, detail) => { results.push({ n, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${n}  ${detail}`); };
const STROKES = `[...document.querySelectorAll('#demo-light .hm-mark--display, #demo-light .hm-entry .hm-star, #demo-light .hm-footer .hm-star')].map(el => { const cs = getComputedStyle(el); return { cls: el.className, fs: parseFloat(cs.fontSize), w: parseFloat(cs.webkitTextStrokeWidth), sc: cs.webkitTextStrokeColor, fill: cs.webkitTextFillColor, color: cs.color }; })`;

/* ① ② */
await load(1280); const s1280 = await ev(STROKES);
await load(390); const s390 = await ev(STROKES);
const pick = (arr, re) => arr.find(x => re.test(x.cls));
const want = [[/display/, 1.5], [/entry/, 0.8], [/ornament/, 0.6]];
const bad1 = [];
for (const [arr, tag] of [[s1280, 1280], [s390, 390]]) for (const [re, w] of want) { const it = pick(arr, re); if (!it || Math.abs(it.w - w) > 0.01) bad1.push(`${tag} ${re} w=${it?.w}`); }
const d1280 = pick(s1280, /display/), d390 = pick(s390, /display/);
claim('① 描邊寬＝階（1.5／0.8／0.6px，兩寬一致；hero 字級隨寬變）', bad1.length === 0 && d1280 && d390 && d1280.fs !== d390.fs,
  `hero fs 1280=${d1280?.fs} 390=${d390?.fs}；不符 ${bad1.length} ${JSON.stringify(bad1)}`);
const rel = want.map(([re]) => { const it = pick(s1280, re); return it ? it.w / it.fs : NaN; });
const abs = want.map(([re]) => pick(s1280, re)?.w);
claim('② 遞減：stroke/fs 隨字級變小而變大、絕對值嚴格遞減', rel[0] < rel[1] && rel[1] < rel[2] && abs[0] > abs[1] && abs[1] > abs[2],
  `rel ${rel.map(x => x.toFixed(4)).join(' < ')}，abs ${abs.join(' > ')}`);

/* ③ 原始碼：元件 CSS 的 -webkit-text-stroke(-width) 值只准 var(--hm-stroke-*) 或 0 */
const css = readFileSync(path.join(BUNDLE, 'components/layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const decls = [...css.matchAll(/-webkit-text-stroke(?:-width)?\s*:\s*([^;}]+)/g)].map(m => m[1].trim());
const bad3 = decls.filter(v => !/^var\(--hm-stroke-(display|entry|ornament)\)(\s+var\(--hm-outline\))?$/.test(v) && v !== '0');
claim('③ 元件 CSS 描邊寬只走 var(--hm-stroke-*)', decls.length >= 4 && bad3.length === 0, `${decls.length} 條宣告，違規 ${bad3.length} ${JSON.stringify(bad3)}`);

/* ④ 空心：hero 字框內 near-bg 像素占比 */
await load(1280);
const pHollow = await pixels(await shoot('#demo-light .hm-mark--display'), 'hollow');
const fillT = /rgba\(0, 0, 0, 0\)/.test(d1280.fill);
await ev(`document.querySelector('#demo-light .hm-mark--display').style.color = 'var(--hm-ink)'`);
const pSolid = await pixels(await shoot('#demo-light .hm-mark--display'), 'solid');
claim('④ 空心：fill 透明、字框內墨像素 ≤ 實心反事實的 0.6 倍', fillT && pHollow.ink > 0.02 && pHollow.ink <= 0.6 * pSolid.ink,
  `fill=${d1280.fill}；墨像素 空心 ${(pHollow.ink * 100).toFixed(1)}%、反事實實心 ${(pSolid.ink * 100).toFixed(1)}%`);

/* ⑤ 暗色描邊色＝muted */
await load(1280);
const th = await ev(`['light','dark'].map(t => { const d = document.querySelector('#demo-' + t); const m = d.querySelector('.hm-mark--display'); return { t, bg: getComputedStyle(d).backgroundColor, sc: getComputedStyle(m).webkitTextStrokeColor }; })`);
await load(1280, [{ name: 'prefers-color-scheme', value: 'dark' }]);
const sys = await ev(`(() => { const m = document.querySelector('.scale .hm-mark--display'); return { bg: getComputedStyle(document.body).backgroundColor, sc: getComputedStyle(m).webkitTextStrokeColor }; })()`);
const L = th[0], D = th[1];
claim('⑤ 描邊色：亮＝ink、暗＝muted；兩主題頁底不同；系統 dark 也生效', L.sc === 'rgb(14, 11, 9)' && D.sc === 'rgb(181, 168, 152)' && L.bg !== D.bg && sys.sc === 'rgb(181, 168, 152)',
  `light ${L.sc} on ${L.bg}；dark ${D.sc} on ${D.bg}；prefers-dark ${sys.sc} on ${sys.bg}`);

/* ⑥ AX：hero 名稱不含 *，條目星號不在 AX tree */
await load(1280);
const ax = await S('Accessibility.getFullAXTree');
const nodes = ax.result.nodes || [];
const heading = nodes.find(n => n.role?.value === 'heading' && /textualist/.test(n.name?.value || ''));
const starText = nodes.filter(n => !n.ignored && (n.role?.value === 'StaticText' || n.role?.value === 'text') && (n.name?.value || '').trim() === '*').length;
claim('⑥ 星號不念：hero 名稱＝「textualist」、可見 * 的 AX 文字節點 0', heading && heading.name.value.trim() === 'textualist' && starText === 0,
  `heading「${heading?.name?.value}」；* 文字節點 ${starText}`);

/* ⑦ forced-colors */
await load(1280);
const pN = await pixels(await shoot('#demo-light .hm-mark--display'), 'fc-none');
await load(1280, [{ name: 'forced-colors', value: 'active' }]);
const fcOn = await ev(`matchMedia('(forced-colors: active)').matches`);
const fcW = await ev(`[...document.querySelectorAll('.hm-mark--display, .hm-star')].map(e => parseFloat(getComputedStyle(e).webkitTextStrokeWidth))`);
const pF = await pixels(await shoot('#demo-light .hm-mark--display'), 'fc-active');
claim('⑦ forced-colors：描邊歸 0、畫面實心化（墨像素 ≥ 非 forced 的 1.5 倍）', fcOn && fcW.every(w => w === 0) && pF.ink >= 1.5 * pN.ink,
  `forced=${fcOn}；描邊寬 ${[...new Set(fcW)].join('/')}；墨像素 ${(pN.ink * 100).toFixed(1)}% → ${(pF.ink * 100).toFixed(1)}%（forced 最常見色 ${pF.top[0][0]}）`);

/* ⑧ 對比 */
await load(1280);
const cr = await ev(`(() => { const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const r = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  return ['light', 'dark'].map(t => { const d = document.querySelector('#demo-' + t); const bg = getComputedStyle(d).backgroundColor;
    const m = d.querySelector('.hm-mark--display'); const s = d.querySelector('.hm-hero .hm-star');
    const ti = d.querySelector('.hm-entry__title');
    return { t, outline: +r(getComputedStyle(m).webkitTextStrokeColor, bg).toFixed(2), star: +r(getComputedStyle(s).webkitTextStrokeColor, bg).toFixed(2), title: +r(getComputedStyle(ti).color, bg).toFixed(2) }; }); })()`);
claim('⑧ 對比：空心字描邊 ≥ 4.5、星號描邊 ≥ 3、紅色專案名 ≥ 4.5（兩主題）', cr.every(c => c.outline >= 4.5 && c.star >= 3 && c.title >= 4.5), JSON.stringify(cr));

/* ⑨ 元件 API */
const require = createRequire(import.meta.url);
const HM = require(path.join(BUNDLE, 'components/components.bundle.js'));
let threw = false; try { HM.Mark({ size: 'huge' }); } catch { threw = true; }
const outs = [HM.Mark({}), HM.Mark({ size: 'entry' }), HM.Mark({ size: 'ornament' }), HM.Brand({}), HM.Entry({ title: 'x' }), HM.Footer({})].join('');
const stars = (outs.match(/>\*</g) || []).length, hidden = (outs.match(/aria-hidden="true">\*</g) || []).length;
claim('⑨ API：非法 size throw；每顆星號都 aria-hidden', threw && stars > 0 && stars === hidden, `throw=${threw}；星號 ${stars}、aria-hidden ${hidden}`);

const fail = results.filter(r => !r.ok).length;
console.log(`\n${results.length - fail}/${results.length} ${fail ? '✗' : '✓'}`);
process.exit(fail ? 1 : 0);
