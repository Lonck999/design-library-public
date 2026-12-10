#!/usr/bin/env node
/* _en-claims-2026-12-09.mjs — ebb-numeral（marker-glyphed 2/2）主張
 * 用法：node scripts/_en-claims-2026-12-09.mjs [bundle 根目錄，預設 bundles/ebb-numeral]
 * 輸出：每條 ✓／✗ ＋ 最後一行 `CLAIMS n/m REDS=…`（負向控制讀這行）
 *
 * 🔴 G-231：集合從夾具定義（#posts 14 項、#prose 7 項、talks 3 項、註腳 2 則），不從受測 CSS 列；每條「每一個 X」都先比數量。
 * 🔴 G-234①：數字門檻寫出處。
 * 🔴 G-235：PNG 解碼讀 IHDR（抄自 _dh-claims-2026-12-08，原份有 P0 正向對照）；本份另有 P0 正向對照（第 1 項記號一定有墨水）。
 * 🔴 G-236②：顏色一律交給瀏覽器轉 sRGB（canvas），帶 alpha 的疊在實際底色上再算。
 * 🔴 KNOWN-ISSUES 11-15：不用 clip —— scrollIntoView 後截整個視窗，用 getBoundingClientRect 視窗座標取像素。
 * 🔴 G-230⑤：溢出跟 390 比。KNOWN-ISSUES 12-07 WATCH：forced-colors 量像素；先載入一次頁面再設 forced-colors。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { inflateSync } from 'node:zlib';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/ebb-numeral'));
const URL_ = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;
const N_POSTS = 14;        // 夾具：#posts 14 項（> 淡出步數 10，地板看得到）
const FADE_STEPS = 10;     // 設計常數：第 1 項最深、第 11 項起停在地板
const N_PROSE_LI = 7;      // 夾具：#prose ul 3 項＋巢狀 1 項＋ol 3 項
const N_TALKS = 3, N_NOTES = 2;
const N_LISTS = 7;         // 夾具：導覽 1＋posts 1＋talks 1＋prose ul 2（含巢狀）＋prose ol 1＋註腳 1
const AA = 4.5;            // WCAG 2 AA 一般文字（記號數字 20.8px 400 不算大字）
const INK = 60;            // 墨水判準：與底色 RGB 差總和 > 60（同 _dh-claims／_lo-orig；原站 alpha .05 的記號量到 max 20 ⇒ 0 點，有鑑別力）

const results = []; let crashed = false;
const claim = (id, ok, msg) => { results.push({ id, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); };
const finish = () => { const reds = results.filter(r => !r.ok).map(r => r.id); console.log(`\nCLAIMS ${results.length - reds.length}/${results.length} REDS=${reds.join(',') || '-'}${crashed ? ',CRASH' : ''}`); };
process.on('uncaughtException', e => { crashed = true; console.log('CRASH', e.stack || e); finish(); process.exit(2); });

/* ── 原始碼主張 ── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(BUNDLE).filter(f => /\.(css|js|html)$/.test(f));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const rel = f => path.relative(BUNDLE, f);
const markFiles = files.filter(f => /list-style|::marker|counter-(reset|increment)|sibling-index|--en-i\b/.test(strip(readFileSync(f, 'utf8')))).map(rel);
claim('A1', markFiles.length === 1 && markFiles[0] === 'tokens/marker.css', `寫 list-style／::marker／counter／sibling-index／--en-i 的檔：${markFiles.join(', ') || '無'}（應只有 tokens/marker.css）`);
const comp = strip(readFileSync(path.join(BUNDLE, 'components/site.css'), 'utf8'));
const compRead = (comp.match(/--en-(marker|i\b|fade|num-hang|note-col)/g) || []).length;
claim('A2', compRead === 0, `components/site.css 讀記號 token ${compRead} 處（應 0）`);
const js = strip(readFileSync(path.join(BUNDLE, 'components/components.bundle.js'), 'utf8'));
const jsTouch = (js.match(/\.style\b|setProperty|getComputedStyle|color|--en-/g) || []).length;
claim('A3', jsTouch === 0, `JS 碰樣式／顏色／token ${jsTouch} 處（應 0：JS 只改 data-markers 的字）`);
const html = readFileSync(path.join(BUNDLE, 'examples/ui-kit.html'), 'utf8');
claim('A4', (strip(html).match(/style\s*=/g) || []).length === 0, `HTML inline style ${(strip(html).match(/style\s*=/g) || []).length} 處（應 0）`);
const mk = strip(readFileSync(path.join(BUNDLE, 'tokens/marker.css'), 'utf8'));
const nthDecl = [...mk.matchAll(/([^{}]*):nth-child\([^)]*\)\s*\{[^{}]*--[\w-]+\s*:/g)].length;
const iDecl = [...mk.matchAll(/([^{}]+)\{[^{}]*--en-i\s*:/g)].map(m => m[1].trim());
claim('A5', nthDecl === 0 && iDecl.length === 1 && iDecl[0] === '[data-markers~="fade"] > li', `位置變數：:nth-child 宣告自訂屬性 ${nthDecl} 條（應 0）；--en-i 宣告處 ${JSON.stringify(iDecl)}（應只有 fade 清單的 li）`);

/* ── PNG（抄自 _dh-claims-2026-12-08：讀 IHDR color type；原份 P0 驗過）── */
const png = buf => { let o = 8, w, h, ct, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); ct = buf[o + 17]; } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = ct === 6 ? 4 : ct === 2 ? 3 : NaN, stride = w * bpp;
  if (!bpp) throw new Error('PNG color type ' + ct + ' 不支援'); const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, ct, px: (x, y) => [out[y * stride + x * bpp], out[y * stride + x * bpp + 1], out[y * stride + x * bpp + 2]] }; };

/* ── 瀏覽器 ── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 120);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-enc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
const load = async () => { await send('Page.navigate', { url: URL_ }); await sleep(700); await ev('document.fonts.ready.then(() => true)'); await sleep(150); };
const shot = async () => png(Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
const setView = async (w, h, scheme, forced = false) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'forced-colors', value: forced ? 'active' : 'none' }] });
  await load();
};
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');

/* 頁內 helper：顏色交給 canvas 轉 sRGB（G-39）；帶 alpha 疊在底上 */
const HELP = String.raw`(() => { if (window._h) return true;
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgba = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const over = (f, b) => f.slice(0, 3).map((v, i) => v * f[3] + b[i] * (1 - f[3]));
  const lum = c => { const g = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * g(c[0]) + .7152 * g(c[1]) + .0722 * g(c[2]); };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const bg = () => rgba(getComputedStyle(document.body).backgroundColor);
  const cr = c => { const b = bg(); return ratio(over(rgba(c), b), b); };
  window._h = { rgba, over, ratio, bg, cr }; return true; })()`;

const STATE = String.raw`(() => { const H = window._h;
  const mk = li => { const m = getComputedStyle(li, '::marker'); return { mc: m.color, mrgb: H.rgba(m.color).slice(0, 3).join(','), tc: getComputedStyle(li).color, trgb: H.rgba(getComputedStyle(li).color).slice(0, 3).join(','), num: m.fontVariantNumeric, cr: +H.cr(m.color).toFixed(2), lst: getComputedStyle(li).listStyleType }; };
  const posts = [...document.querySelectorAll('#posts > li')].map(mk);
  const prose = [...document.querySelectorAll('#prose li')].map(mk);
  const talks = [...document.querySelectorAll('#talks ~ ul[data-markers] > li')].map(mk);
  const notes = [...document.querySelectorAll('.en-notes li')].map(li => { const b = getComputedStyle(li, '::before'); return { content: b.content, js: b.justifySelf, fs: parseFloat(b.fontSize), liFs: parseFloat(getComputedStyle(li).fontSize), cr: +H.cr(b.color).toFixed(2) }; });
  const title = document.querySelector('.en-post__title'), meta = document.querySelector('.en-posts time'), btn = document.querySelector('.en-cta:not(.en-cta--secondary)'), sec = document.querySelector('.en-cta--secondary');
  return { posts, prose, talks, notes, sw: document.documentElement.scrollWidth,
    cInk: +H.cr(getComputedStyle(document.body).color).toFixed(2), cTitle: +H.cr(getComputedStyle(title).color).toFixed(2), cMeta: +H.cr(getComputedStyle(meta).color).toFixed(2), cSec: +H.cr(getComputedStyle(sec).color).toFixed(2),
    cBtn: +H.ratio(H.rgba(getComputedStyle(btn).color), H.rgba(getComputedStyle(btn).backgroundColor)).toFixed(2), markers: document.getElementById('posts').dataset.markers }; })()`;

const GEOM = i => String.raw`(() => { const li = document.querySelectorAll('#posts > li')[${i - 1}]; li.scrollIntoView({ block: 'center' });
  const r = document.createRange(); r.selectNodeContents(li); const first = [...r.getClientRects()].filter(x => x.width > 0)[0];
  return { textL: first.left, top: first.top, bottom: first.bottom, fs: parseFloat(getComputedStyle(li).fontSize), colL: document.querySelector('.en-col').getBoundingClientRect().left, bg: window._h.bg().slice(0, 3) }; })()`;
const inkIn = (img, bg, x0, x1, y0, y1) => { let n = 0, max = 0, L = null, R = null;
  for (let y = Math.max(0, Math.floor(y0)); y < Math.min(img.h, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(img.w, Math.ceil(x1)); x++) {
    const p = img.px(x, y), d = Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]); if (d > max) max = d; if (d > INK) { n++; if (L === null || x < L) L = x; if (R === null || x > R) R = x; } }
  return { n, max, L, R }; };
const markerInk = async i => { const g = await ev(GEOM(i)); await sleep(100); const img = await shot(); return { g, ct: img.ct, ...inkIn(img, g.bg, g.textL - 3 * g.fs, g.textL - 0.5, g.top, g.bottom) }; };

for (const [W, H, scheme] of [[1280, 900, 'light'], [1280, 900, 'dark'], [390, 844, 'light']]) {
  await setView(W, H, scheme); await ev(HELP);
  const tag = `${W}/${scheme}`, S = await ev(STATE);
  const P = S.posts;
  // S1：每一篇的編號 ≥ AA
  claim(`S1-${tag}`, P.length === N_POSTS && P.every(x => x.cr >= AA), `posts ${P.length}/${N_POSTS} 記號對比 ${P.map(x => x.cr).join(' ')}（每個 ≥ ${AA}）`);
  // S2：前 11 項逐項變淡（嚴格遞減），第 11 項起停在地板（相同）
  const head = P.slice(0, FADE_STEPS + 1), tail = P.slice(FADE_STEPS);
  claim(`S2-${tag}`, P.length === N_POSTS && head.every((x, k) => k === 0 || x.cr < head[k - 1].cr) && tail.every(x => x.mrgb === tail[0].mrgb),
    `前 ${FADE_STEPS + 1} 項嚴格遞減：${head.every((x, k) => k === 0 || x.cr < head[k - 1].cr)}；第 ${FADE_STEPS + 1}～${N_POSTS} 項同色：${[...new Set(tail.map(x => x.mrgb))].join(' / ')}`);
  // S3：posts 記號色 ≠ 字色（自己的角色）；正文清單記號＝字色
  const proseBad = S.prose.filter(x => x.mrgb !== x.trgb);
  claim(`S3-${tag}`, P.every(x => x.mrgb !== x.trgb) && S.prose.length === N_PROSE_LI && proseBad.length === 0,
    `posts 記號≠字色 ${P.filter(x => x.mrgb !== x.trgb).length}/${N_POSTS}；正文 ${S.prose.length}/${N_PROSE_LI} 項記號≠字色 ${proseBad.length}（應 0）`);
  // S4：talks（subtle 不淡出）記號＝地板色＝posts 最後一項
  claim(`S4-${tag}`, S.talks.length === N_TALKS && S.talks.every(x => x.mrgb === P[N_POSTS - 1].mrgb), `talks ${S.talks.length}/${N_TALKS} 記號 ${[...new Set(S.talks.map(x => x.mrgb))].join('/')}（應＝地板 ${P[N_POSTS - 1].mrgb}）`);
  // S5：註腳：counter、靠右、75%、≥ AA
  claim(`S5-${tag}`, S.notes.length === N_NOTES && S.notes.every(n => /counter\(en-note\)/.test(n.content) && n.js === 'end' && Math.abs(n.fs - .75 * n.liFs) < .05 && n.cr >= AA),
    `註腳 ${S.notes.length}/${N_NOTES}：${S.notes.map(n => `${n.content} ${n.js} ${n.fs.toFixed(2)}/${n.liFs.toFixed(2)} cr ${n.cr}`).join(' ｜ ')}`);
  // S6：數字等寬
  claim(`S6-${tag}`, P.every(x => x.num === 'tabular-nums'), `posts 記號 font-variant-numeric：${[...new Set(P.map(x => x.num))].join('/')}`);
  // C1：其他文字對比（WCAG AA）
  claim(`C1-${tag}`, [S.cInk, S.cTitle, S.cMeta, S.cBtn, S.cSec].every(c => c >= AA), `正文 ${S.cInk}、標題連結 ${S.cTitle}、日期 ${S.cMeta}、主按鈕 ${S.cBtn}、次按鈕字 ${S.cSec}（皆 ≥ ${AA}）`);
  if (W === 390) claim(`R1-${tag}`, S.sw <= 390, `scrollWidth ${S.sw}（應 ≤ 390）`);

  // P：像素 —— 第 1／7／11／14 項記號都畫得出來；第 1 項是正向對照（量不到就是量測壞了）
  const ink = {}; for (const i of [1, 7, 11, 14]) ink[i] = await markerInk(i);
  claim(`P0-${tag}`, (ink[1].ct === 2 || ink[1].ct === 6) && ink[1].n > 0, `正向對照：第 1 項記號區墨水 ${ink[1].n} 點（max 色差 ${ink[1].max}、PNG ct ${ink[1].ct}）`);
  claim(`P1-${tag}`, [1, 7, 11, 14].every(i => ink[i].n > 0) && ink[1].max > ink[14].max, `記號墨水點數 ${[1, 7, 11, 14].map(i => `#${i} ${ink[i].n}（max ${ink[i].max}）`).join('、')}；第 1 項應比第 14 項深`);
  // H1：寬視窗編號整個懸在欄外（墨水右緣 < 欄左緣）；窄視窗編號整個在欄內（墨水左緣 ≥ 欄左緣）
  const L1 = ink[14].L, R1 = ink[14].R, colL = ink[14].g.colL;
  if (W > 800) claim(`H1-${tag}`, R1 !== null && R1 < colL, `第 14 項「233.」墨水 ${L1}～${R1}、欄左緣 ${colL.toFixed(1)}（寬 > 800：右緣應 < 欄左緣 —— 懸進留白）`);
  else claim(`H1-${tag}`, L1 !== null && L1 >= Math.floor(colL), `第 14 項「233.」墨水 ${L1}～${R1}、欄左緣 ${colL.toFixed(1)}（窄：左緣應 ≥ 欄左緣 —— padding＝編號寬）`);
}

/* E：AX role */
await setView(1280, 900, 'light'); await ev(HELP);
const roles = []; const doc = await send('DOM.getDocument', { depth: -1 });
const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: 'ul, ol' });
for (const n of q.result.nodeIds) { const ax = await send('Accessibility.getPartialAXTree', { nodeId: n, fetchRelatives: false }); roles.push(ax.result?.nodes?.[0]?.role?.value); }
claim('E1', roles.length === N_LISTS && roles.every(r => r === 'list'), `ul／ol ${roles.length} 個（應 ${N_LISTS}）AX role：${roles.join('/')}`);

/* G：淡出開關（＝不支援 sibling-index() 時的樣子）*/
const g1 = await ev(String.raw`(() => { document.querySelector('[data-fade-toggle]').click(); const lis = document.querySelectorAll('#posts > li');
  const c = i => window._h.rgba(getComputedStyle(lis[i], '::marker').color).slice(0, 3).join(','); const b = document.querySelector('[data-fade-toggle]');
  return { markers: document.getElementById('posts').dataset.markers, pressed: b.getAttribute('aria-pressed'), first: c(0), last: c(lis.length - 1), talks: window._h.rgba(getComputedStyle(document.querySelector('#talks ~ ul[data-markers] > li'), '::marker').color).slice(0, 3).join(',') }; })()`);
const g2 = await ev(String.raw`(() => { document.querySelector('[data-fade-toggle]').click(); const lis = document.querySelectorAll('#posts > li');
  return { markers: document.getElementById('posts').dataset.markers, pressed: document.querySelector('[data-fade-toggle]').getAttribute('aria-pressed'), first: window._h.rgba(getComputedStyle(lis[0], '::marker').color).slice(0, 3).join(',') }; })()`);
claim('G1', !/\bfade\b/.test(g1.markers) && g1.pressed === 'false' && g1.first === g1.last && g1.first === g1.talks && /\bfade\b/.test(g2.markers) && g2.pressed === 'true' && g2.first !== g1.first,
  `關：data-markers="${g1.markers}" pressed=${g1.pressed} 第 1 項 ${g1.first}＝最後 ${g1.last}＝talks ${g1.talks}；再開："${g2.markers}" pressed=${g2.pressed} 第 1 項 ${g2.first}`);

/* F：forced-colors（已載入過 ⇒ 再設模擬再載入）：第 1、14 項記號都畫得出來 */
await setView(1280, 900, 'light', true); await ev(HELP);
const fc = await ev('matchMedia("(forced-colors: active)").matches');
const f1 = await markerInk(1), f14 = await markerInk(14);
claim('F1', fc && f1.n > 0 && f14.n > 0, `forced=${fc}；記號墨水 #1 ${f1.n}（max ${f1.max}）、#14 ${f14.n}（max ${f14.max}）`);

finish();
kill(); process.exit(0);
