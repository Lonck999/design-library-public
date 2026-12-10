#!/usr/bin/env node
/* _vm-claims-2026-12-06.mjs — void-mark（strike-voided 1/2）主張
 * 用法：node scripts/_vm-claims-2026-12-06.mjs [bundle 根目錄，預設 bundles/void-mark]
 * 輸出：每條 ✓／✗ ＋ 最後一行 `CLAIMS n/m REDS=…`（負向控制讀這行）
 *
 * 🔴 G-231：「每一個 X」的 X 不從受測的 CSS 列。作廢集合的定義來自**資料**：
 *     superseded ＝ .vm-price 裡的 <s> ＋ 規則表那一格（夾具設計 7 個）
 *     unavailable ＝ input[data-available="false"] 的 label（夾具設計 6 個）
 *   不讀 .vm-void class 決定誰該有線（class 是受測物）；每條「每一個」都加 length === 夾具數 守門（G-233③）。
 *   預期顏色從 Dawn 方案常數（SCHEME，逐字抄 captures/dawn-strike/page.html）＋ 預期透明度常數算，不讀 void.css。
 * 🔴 G-230⑤：溢出跟模擬寬度常數 390 比，不跟 innerWidth 比。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BUNDLE = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/void-mark'));
const URL_ = pathToFileURL(path.join(BUNDLE, 'examples/ui-kit.html')).href;
const N_SUPERSEDED = 7, N_UNAVAILABLE = 6;                    // 夾具設計（ui-kit.html 註解 ①～⑤）
const SCHEME = {                                              // Dawn 逐字：fg／bg 三元組
  'vm-scheme-1': { fg: [18, 18, 18], bg: [255, 255, 255] },
  'vm-scheme-2': { fg: [18, 18, 18], bg: [243, 243, 243] },
  'vm-scheme-inverse': { fg: [255, 255, 255], bg: [36, 40, 51] },
  'vm-scheme-accent-1': { fg: [255, 255, 255], bg: [18, 18, 18] },
  'vm-scheme-accent-2': { fg: [255, 255, 255], bg: [51, 79, 180] },
};
const ALPHA = { superseded: .75, unavailable: .6, 'unavailable@vm-scheme-accent-2': .85, 'unavailable@vm-scheme-inverse': .7 };   // 原站 .75／.6；accent-2／inverse 是本份的決定（V9 第一輪紅後定）

const results = []; let crashed = false;
const claim = (id, ok, msg) => { results.push({ id, ok: !!ok }); console.log(`${ok ? '✓' : '✗'} ${id}  ${msg}`); };
const finish = () => {
  const reds = results.filter(r => !r.ok).map(r => r.id);
  console.log(`\nCLAIMS ${results.length - reds.length}/${results.length} REDS=${reds.join(',') || '-'}${crashed ? ',CRASH' : ''}`);
};
process.on('uncaughtException', e => { crashed = true; console.log('CRASH', e.stack || e); finish(); process.exit(2); });

/* ── 原始碼主張 ─────────────────────────────────────────────── */
const walk = d => readdirSync(d).flatMap(f => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(BUNDLE).filter(f => /\.(css|js|html)$/.test(f));
const strip = s => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/<!--[\s\S]*?-->/g, '');
const cssFiles = files.filter(f => f.endsWith('.css'));
const decls = [];
for (const f of cssFiles) { const s = strip(readFileSync(f, 'utf8')); for (const m of s.matchAll(/text-decoration(-line)?\s*:[^;}]*line-through/g)) decls.push(path.relative(BUNDLE, f)); }
claim('V1', decls.length === 1 && decls[0] === path.join('tokens', 'void.css'), `line-through 宣告 ${decls.length} 處：${decls.join(', ') || '—'}（應為 tokens/void.css 1 處）`);
const htmlStyle = files.filter(f => f.endsWith('.html')).some(f => /line-through/.test(strip(readFileSync(f, 'utf8')).replace(/<code>[\s\S]*?<\/code>/g, '')));
const site = strip(readFileSync(path.join(BUNDLE, 'components/site.css'), 'utf8'));
claim('V2', !/--vm-void-[a-z-]+\s*:/.test(site) && !/line-through/.test(site) && !htmlStyle, `components/site.css 不宣告 --vm-void-* 也不寫 line-through；HTML 沒有 inline line-through（${!htmlStyle}）`);
const precomposed = [];
for (const f of cssFiles) { const s = strip(readFileSync(f, 'utf8')); for (const m of s.matchAll(/(--[\w-]+)\s*:\s*(rgba?|color-mix)\([^;]*var\(--vm-(fg|bg)/g)) precomposed.push(`${path.basename(f)} ${m[1]}`); }
claim('V3', precomposed.length === 0, `沒有自訂屬性把方案色先組好（var() 在宣告處解析 ⇒ 巢狀方案換不了色）：${precomposed.join(', ') || '0 個'}`);
const js = strip(readFileSync(path.join(BUNDLE, 'components/components.bundle.js'), 'utf8'));
claim('V4', !/vm-void|line-through|textDecoration/.test(js), 'JS 不碰作廢（class、line-through、textDecoration 皆 0）');

/* ── 瀏覽器 ─────────────────────────────────────────────────── */
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-vmc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsUrl; for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsUrl = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(300); }
const sock = new WebSocket(wsUrl); await new Promise(r => sock.addEventListener('open', r));
let mid = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++mid; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('Accessibility.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
const load = async () => { await send('Page.navigate', { url: URL_ }); await sleep(1200); await ev('document.fonts.ready.then(() => 1)'); };
await load();

// 夾具：從資料定義作廢集合（不讀 .vm-void）
const FIX = String.raw`(() => {
  const schemeOf = el => { let e = el; while (e) { const c = [...(e.classList || [])].find(x => /^vm-scheme-/.test(x)); if (c) return c; e = e.parentElement; } return 'vm-scheme-1'; };
  const sup = [...document.querySelectorAll('.vm-price s, .vm-table s')];
  const una = [...document.querySelectorAll('input[data-available="false"]')].map(i => document.querySelector('label[for="' + i.id + '"]'));
  const okPills = [...document.querySelectorAll('input[data-available="true"]')].map(i => document.querySelector('label[for="' + i.id + '"]'));
  const now = [...document.querySelectorAll('.vm-price__now')];
  const rgb = s => (s.match(/[\d.]+/g) || []).map(Number);
  const info = (el, kind) => { const c = getComputedStyle(el); const inp = el.htmlFor ? document.getElementById(el.htmlFor) : null;
    // 這個字實際疊在哪個底上：自己有底色就用自己（pill），否則往上找第一個不透明底
    let e = el, bg = null; while (e) { const b = getComputedStyle(e).backgroundColor; const v = rgb(b); if (v.length >= 3 && (v.length < 4 || v[3] > 0)) { bg = v; break; } e = e.parentElement; }
    return { kind, text: el.textContent.trim().slice(0, 40), scheme: schemeOf(el), checked: !!inp?.checked, line: c.textDecorationLine, thick: c.textDecorationThickness,
      fs: parseFloat(c.fontSize), color: rgb(c.color), deco: rgb(c.textDecorationColor), bg, border: c.borderTopWidth + ' ' + c.borderTopStyle + ' ' + c.borderTopColor };
  };
  return { sup: sup.map(e => info(e, 'superseded')), una: una.map(e => info(e, 'unavailable')), ok: okPills.map(e => info(e, 'ok')), now: now.map(e => info(e, 'now')),
    btn: [...document.querySelectorAll('[data-submit]')].map(b => getComputedStyle(b).textDecorationLine) };
})()`;
const f0 = await ev(FIX);
const lineCount = () => ev(`[...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).textDecorationLine.includes('line-through') && !(e.parentElement && getComputedStyle(e.parentElement).textDecorationLine.includes('line-through'))).length`);

// V5 每一個作廢：有線、線色＝字色、線寬＝max(1px, .075em)
const voided = [...f0.sup, ...f0.una];
const v5bad = voided.filter(v => !v.line.includes('line-through') || v.deco.slice(0, 4).join() !== v.color.slice(0, 4).join() || Math.abs(parseFloat(v.thick) - Math.max(1, .075 * v.fs)) > .05);
claim('V5', f0.sup.length === N_SUPERSEDED && f0.una.length === N_UNAVAILABLE && v5bad.length === 0,
  `作廢 ${f0.sup.length}/${N_SUPERSEDED} ＋ ${f0.una.length}/${N_UNAVAILABLE}：有線、線色＝字色、線寬＝max(1px,.075em)；不符 ${v5bad.length}${v5bad.length ? ' e.g. ' + JSON.stringify(v5bad[0]) : ''}`);

// V6 顏色＝方案三元組 × 預期透明度（已選取的讀底三元組）
const expColor = v => { const s = SCHEME[v.scheme]; const a = v.kind === 'superseded' ? ALPHA.superseded : (ALPHA['unavailable@' + v.scheme] ?? ALPHA.unavailable); return [...(v.checked ? s.bg : s.fg), a]; };
const v6bad = voided.filter(v => { const e = expColor(v); const c = v.color.length === 3 ? [...v.color, 1] : v.color; return e.some((x, i) => Math.abs(x - c[i]) > (i === 3 ? .011 : 1)); });
const schemesSeen = [...new Set(voided.map(v => v.scheme + (v.checked ? ':checked' : '')))];
claim('V6', voided.length === N_SUPERSEDED + N_UNAVAILABLE && v6bad.length === 0,
  `作廢色＝所在方案的 fg（已選取讀 bg）× 預期 α；涵蓋 ${schemesSeen.join(' ')}；不符 ${v6bad.length}${v6bad.length ? ' e.g. ' + v6bad.slice(0, 2).map(v => `${v.text}@${v.scheme}${v.checked ? ':checked' : ''} 量 ${v.color} 預期 ${expColor(v)}`).join(' ｜ ') : ''}`);
const needSchemes = ['vm-scheme-1', 'vm-scheme-1:checked', 'vm-scheme-inverse', 'vm-scheme-accent-2', 'vm-scheme-accent-2:checked'];
claim('V6b', needSchemes.every(s => schemesSeen.includes(s)), `夾具涵蓋 ${needSchemes.join('、')}（巢狀方案與填色底都有樣本）`);

// V7 意思寫成文字：無障礙名稱／前一個隱藏兄弟
const doc = await send('DOM.getDocument', { depth: -1 });
const qa = async sel => (await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: sel })).result.nodeIds;
const axOf = async nodeId => { const r = await send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false }); const n = r.result?.nodes?.[0]; return { role: n?.role?.value, name: n?.name?.value || '' }; };
const unaInputs = await qa('input[data-available="false"]');
const unaNames = []; for (const id of unaInputs) unaNames.push((await axOf(id)).name);
const supPrev = await ev(`[...document.querySelectorAll('.vm-price s, .vm-table s')].map(s => { const p = s.previousElementSibling; return p && p.classList.contains('vm-vh') && getComputedStyle(p).clip.includes('rect(0') ? p.textContent.trim() : ''; })`);
const sRoles = []; for (const id of await qa('.vm-price s')) sRoles.push((await axOf(id)).role);
claim('V7', unaNames.length === N_UNAVAILABLE && unaNames.every(n => /sold out or unavailable/i.test(n)) && supPrev.length === N_SUPERSEDED && supPrev.every(t => t === 'Regular price'),
  `售完 radio 的無障礙名稱含「sold out or unavailable」${unaNames.filter(n => /sold out/i.test(n)).length}/${unaNames.length}（${unaNames[0]}）；舊價前一個隱藏兄弟＝Regular price ${supPrev.filter(t => t === 'Regular price').length}/${supPrev.length}。（資訊：<s> 在 Chrome AX 樹的 role＝${[...new Set(sRoles)].join('/')}）`);

// V8 沒作廢的不准有線
const v8bad = [...f0.ok, ...f0.now].filter(v => v.line.includes('line-through'));
claim('V8', f0.ok.length === 5 && f0.now.length === 7 && v8bad.length === 0 && f0.btn.every(l => !l.includes('line-through')),
  `可買的 pill ${f0.ok.length}、現價 ${f0.now.length}、送出鈕 ${f0.btn.length}：line-through 0（不符 ${v8bad.length}）`);

// V9 對比：每一個作廢字 vs 它實際疊的底（含未選取／已選取兩態）
const lum = c => { const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }; return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]); };
const over = (c, b) => { const a = c.length > 3 ? c[3] : 1; return [0, 1, 2].map(i => c[i] * a + b[i] * (1 - a)); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05); };
const crs = [];
const measureContrast = f => { for (const v of [...f.sup, ...f.una]) crs.push({ t: `${v.text.slice(0, 12)}@${v.scheme.replace('vm-scheme-', '')}${v.checked ? ':checked' : ''}`, r: ratio(over(v.color, v.bg), v.bg) }); };
measureContrast(f0);
// 翻轉每一組的選取：把每個 unavailable 都點成 checked 量一次、再點回第一個可買的量一次
await ev(`(() => { for (const i of document.querySelectorAll('input[data-available="false"]')) { i.checked = true; i.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
await sleep(150); measureContrast(await ev(FIX));
await ev(`(() => { for (const fs of document.querySelectorAll('fieldset')) { const a = fs.querySelector('input[data-available="true"]'); a.checked = true; a.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
await sleep(150); measureContrast(await ev(FIX));
const minC = crs.reduce((m, c) => c.r < m.r ? c : m, { r: 99 });
const states = new Set(crs.map(c => c.t.split('@')[1]));
claim('V9', crs.length >= 3 * (N_SUPERSEDED + N_UNAVAILABLE) && minC.r >= 4.5 && [...states].some(s => s.includes('accent-2:checked')) && [...states].some(s => s === 'accent-2'),
  `作廢字對比 ${crs.length} 次量測（三種選取狀態），最低 ${minC.r.toFixed(2)}（${minC.t}）；狀態 ${[...states].join(' ')}`);

// V12 JS：換選取 ⇒ 送出鈕換字／disabled；刪除線數量不變
await load();
const lc0 = await lineCount();
const flip = await ev(`(() => { const f = document.querySelector('[data-fixture="form-light"]'); const b = f.querySelector('[data-submit]'); const r = [b.textContent + '/' + b.disabled];
  const a = f.querySelector('input[data-available="true"]'); a.checked = true; a.dispatchEvent(new Event('change', { bubbles: true })); r.push(b.textContent + '/' + b.disabled);
  const u = f.querySelector('input[data-available="false"]'); u.checked = true; u.dispatchEvent(new Event('change', { bubbles: true })); r.push(b.textContent + '/' + b.disabled); return r; })()`);
const lc1 = await lineCount();
claim('V12', flip.join('|') === 'Sold out/true|Add to cart/false|Sold out/true' && lc0 === lc1 && lc0 === N_SUPERSEDED + N_UNAVAILABLE + 1,
  `送出鈕 ${flip.join(' → ')}；頁上刪除線 ${lc0} → ${lc1}（應恆為 ${N_SUPERSEDED + N_UNAVAILABLE + 1}：7 舊價＋6 pill＋表格 1 例）`);

// V15 線寬只有一個來源：根上改 --vm-void-line ⇒ 每一個作廢都跟著變
await ev(`document.documentElement.style.setProperty('--vm-void-line', '4px')`);
const f15 = await ev(FIX);
const t15 = [...f15.sup, ...f15.una].map(v => v.thick);
claim('V15', t15.length === N_SUPERSEDED + N_UNAVAILABLE && t15.every(t => t === '4px'), `根上 --vm-void-line: 4px ⇒ ${t15.filter(t => t === '4px').length}/${t15.length} 條線 4px`);
await ev(`document.documentElement.style.removeProperty('--vm-void-line')`);

// V16 像素：線真的畫在字身中段（有線 vs 去線逐點相減）
const shot = async (clip) => Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: { ...clip, scale: 1 } })).result.data, 'base64');
await ev(`document.querySelector('[data-fixture="form-light"] .vm-price s').scrollIntoView({ block: 'center' })`); await sleep(100);
// captureScreenshot 的 clip 是文件座標 ⇒ 要加 scrollY（KNOWN-ISSUES 11-15 那一條）
const box = await ev(`(() => { const r = document.querySelector('[data-fixture="form-light"] .vm-price s').getBoundingClientRect(); return { x: Math.floor(r.x + scrollX), y: Math.floor(r.y + scrollY), width: Math.ceil(r.width), height: Math.ceil(r.height) }; })()`);
const withLine = await shot(box);
await ev(`(() => { const s = document.createElement('style'); s.id = '_noline'; s.textContent = '.vm-void{text-decoration-line:none!important}'; document.head.append(s); })()`); await sleep(80);
const noLine = await shot(box);
await ev(`document.getElementById('_noline').remove()`);
const { inflateSync } = await import('node:zlib');
const png = buf => { let o = 8, w, h, idat = []; while (o < buf.length) { const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8); if (type === 'IHDR') { w = buf.readUInt32BE(o + 8); h = buf.readUInt32BE(o + 12); } if (type === 'IDAT') idat.push(buf.subarray(o + 8, o + 8 + len)); o += 12 + len; }
  const raw = inflateSync(Buffer.concat(idat)); const bpp = 4, stride = w * bpp; const out = Buffer.alloc(h * stride); let p = 0;
  for (let y = 0; y < h; y++) { const ft = raw[p++]; for (let x = 0; x < stride; x++) { const a = x >= bpp ? out[y * stride + x - bpp] : 0, b = y ? out[(y - 1) * stride + x] : 0, c = x >= bpp && y ? out[(y - 1) * stride + x - bpp] : 0; let v = raw[p++];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1; else if (ft === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; } out[y * stride + x] = v & 255; } }
  return { w, h, px: (x, y) => [out[y * stride + x * 4], out[y * stride + x * 4 + 1], out[y * stride + x * 4 + 2]] }; };
const A = png(withLine), B = png(noLine);
const rows = []; for (let y = 0; y < A.h; y++) { let n = 0; for (let x = 0; x < A.w; x++) { const p = A.px(x, y), q = B.px(x, y); if (Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) + Math.abs(p[2] - q[2]) > 60) n++; } rows.push(n); }
const hitRows = rows.map((n, y) => n > A.w * .5 ? y : -1).filter(y => y >= 0);
console.log('   V16 每列變色數：' + rows.join(','));
claim('V16', hitRows.length >= 1 && hitRows.every(y => y > A.h * .3 && y < A.h * .75), `舊價 ${A.w}×${A.h}：有線/去線相減後「整列一半以上變色」的列 ${hitRows.join(',') || '無'}（應在字身中段 30%～75%）`);

// V13 390 寬不溢出（跟 390 比，不跟 innerWidth 比）
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
await load();
const sw = await ev('document.documentElement.scrollWidth');
claim('V13', sw <= 390, `390 寬 scrollWidth ${sw}`);
await send('Emulation.clearDeviceMetricsOverride');

// V10 forced-colors：售完退成 GrayText 且線還在；已選取（含「已選取＋售完」）有框可辨
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await load(); await sleep(300);
const fc = await ev(String.raw`(() => {
  const gray = (() => { const d = document.createElement('span'); d.style.color = 'GrayText'; document.body.append(d); const c = getComputedStyle(d).color; d.remove(); return c; })();
  const una = [...document.querySelectorAll('input[data-available="false"]')].map(i => { const l = document.querySelector('label[for="' + i.id + '"]'); const c = getComputedStyle(l); return { t: i.value, checked: i.checked, line: c.textDecorationLine, color: c.color, bw: c.borderTopWidth, bc: c.borderTopColor }; });
  const all = [...document.querySelectorAll('.vm-pill-input')].map(i => { const c = getComputedStyle(document.querySelector('label[for="' + i.id + '"]')); return { checked: i.checked, una: i.dataset.available === 'false', bw: c.borderTopWidth, bc: c.borderTopColor, line: c.textDecorationLine }; });
  return { gray, una, all };
})()`);
const fcBad = fc.una.filter(u => u.color !== fc.gray || !u.line.includes('line-through'));
const chk = fc.all.filter(a => a.checked), unchk = fc.all.filter(a => !a.checked);
const chkUna = chk.filter(a => a.una);
const distinct = chk.every(c => unchk.every(u => c.bw !== u.bw || c.bc !== u.bc));
claim('V10', fc.una.length === N_UNAVAILABLE && fcBad.length === 0 && chkUna.length >= 2 && distinct,
  `forced-colors：售完 ${fc.una.length - fcBad.length}/${fc.una.length} 是 GrayText（${fc.gray}）且保留線；已選取 ${chk.length} 個（其中售完 ${chkUna.length}）框 ${[...new Set(chk.map(c => c.bw + ' ' + c.bc))].join('/')} ≠ 未選取 ${[...new Set(unchk.map(c => c.bw + ' ' + c.bc))].join('/')}`);

finish();
kill(); process.exit(0);
