#!/usr/bin/env node
/* _ti-claims-2026-11-20.mjs — tint-inline（underline-coded 第 2 份）主張腳本。
 *
 * 外殼從 _di-claims-2026-11-19.mjs 複製。
 * 🔴 截圖一律整個視窗、captureBeyondViewport:false、先 scrollIntoView；像素用視窗座標取（不用 clip ⇒ 沒有 G-214；G-215 forced-colors 會套到）。
 * 🔴 顏色比較一律畫到 canvas 讀 getImageData（G-39／G-212③）；alpha 要保留 ⇒ __rgba 畫在透明畫布上讀 [r,g,b,a]。
 * 🔴 底線在哪一排不靠推算：有底線／注入 text-decoration-line:none 兩張截圖的差（反事實定位）。
 * 🔴 輸出最後一行 ASCII `REDS=,T1,T6,` 給負向控制讀（G-208）。
 * DPR 1（啟動旗標 --force-device-scale-factor=1，G-216）。
 * 主張：
 *   T1  所有 .ti-link（兩主題文章）：underline／solid／1px；底線色 RGB＝字色 RGB（±3）且 alpha .45（±.02）
 *   T2  偏移純 em：#sz-16 2.56px、#sz-24 3.84px、#sz-32 5.12px（.16em，無下限）
 *   T3  hover（forcePseudoState）：字色＝--ti-text、底線＝字色 alpha 1、thickness 2px、offset 不變；
 *       真的 Tab 進入：:focus-visible 同上＋外框 2px solid
 *   T4  致謝 .ti-link--credit：字色＝父層 p 的字色；底線 RGB＝--ti-accent（canvas 解析後）alpha .5；offset .25em；hover → alpha 1
 *   T5  「只改 color」那列 4 顆：底線 RGB 各自＝自己的字色、alpha .45；🔴 反事實（底線改寫成 var(--ti-link) 混色）⇒ 至少 3 顆不符
 *   T6  像素（16px、1 倍）：底線排均色≈「字色 45% 疊在頁底」（距離 < 30）、只有 1 排；hover 後均色≈正文色、≥ 2 排
 *   T7  像素：致謝底線是紅（R − G > 60），字是中性灰（|R − B| < 12）
 *   T8  例外：.ti-header__link／.ti-tag／.ti-card__link／.ti-button 預設 none，各有非顏色線索（深色條／框／字重 ≥ 700／框）；
 *       hover：header、card 標題 → underline；tag、button 仍 none
 *   T9  transition：.ti-link「color, text-decoration-color」.15s；credit「text-decoration-color」；reduced-motion 0s
 *   T10 深色：連結字 ≈ (250,111,107)、底線同 RGB alpha .45；hover 字＝--ti-text 深色值 (228,228,228)
 *   T11 Link() 只收 role inline／credit；dotted／solid／wavy／red throw
 *   T12 靜態：bundle CSS 去註解無 text-decoration 簡寫；layout.css 的 text-decoration-color 沒有字面色、沒有「var(--ti-link)」；
 *       layout.css 的 text-underline-offset 只有 var()
 *   T13 對比：layout.css 所有 `color: var(--ti-*)` 字色 token × 兩主題對頁底 ≥ 4.5
 *   T14 forced-colors 像素（24px 行內、致謝）：底線仍在（on 比例 ≥ .6）、畫面與非 forced 不同；
 *       🔴 G-218①「不該出現的」：tag 雲外圍（ul 本身沒有框）在 forced 下不可長出框
 *   T15 版面：1280 與 390 寬都無水平溢出
 * 用法：node scripts/_ti-claims-2026-11-20.mjs [bundleDir]     TI_DUMP=1 把每張截圖存 scratch
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'tint-inline';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const DUMP = process.env.TI_DUMP ? path.join(os.homedir(), '.hermes/cache/scratch') : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nOk = 0, nBad = 0; const reds = [];
const claim = (id, ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); if (ok) nOk++; else { nBad++; reds.push(id); } };
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');
const near3 = (a, b) => Math.abs(a[0]-b[0]) <= 3 && Math.abs(a[1]-b[1]) <= 3 && Math.abs(a[2]-b[2]) <= 3;

/* ── T12 靜態 ── */
{
  const css = [];
  const walk = d => { for (const f of readdirSync(path.join(BD, d), { withFileTypes: true })) { const p = path.join(d, f.name); if (f.isDirectory()) walk(p); else if (f.name.endsWith('.css')) css.push(p); } };
  walk('.');
  const bad = [];
  for (const f of css) {
    const src = stripC(readFileSync(path.join(BD, f), 'utf8'));
    for (const m of src.matchAll(/text-decoration\s*:/g)) bad.push(`${f}: 簡寫 ${m[0]}`);
  }
  const lay = stripC(readFileSync(path.join(BD, 'components/layout.css'), 'utf8'));
  for (const m of lay.matchAll(/text-decoration-color\s*:\s*([^;}]+)/g)) {
    const v = m[1].trim();
    if (/#[0-9a-f]{3,8}\b|rgb|hsl|oklch\(|oklab\(/i.test(v.replace(/color-mix\(in oklch/gi, ''))) bad.push(`layout.css: 字面底線色 ${v}`);
    if (/var\(--ti-link\)/.test(v)) bad.push(`layout.css: 底線色寫死對象 ${v}`);
  }
  for (const m of lay.matchAll(/text-underline-offset\s*:\s*([^;}]+)/g)) if (!/^var\(/.test(m[1].trim())) bad.push(`layout.css: 字面 offset ${m[1].trim()}`);
  claim('T12', !bad.length && css.length >= 4, bad.length ? bad.join('、') : `${css.length} 個 CSS 去註解後無 text-decoration 簡寫；底線色只有 currentColor／token 混色；offset 只用 var()`);
}
/* ── T11 ── */
{
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const leak = ['dotted', 'solid', 'wavy', 'red'].map(r => { try { api.Link({ text: 'x', role: r }); return r + ' 沒擋'; } catch { return null; } }).filter(Boolean);
  let ok = false; try { ok = /class="ti-link"/.test(api.Link({ text: 'x' })) && /class="ti-link--credit"/.test(api.Link({ text: 'x', role: 'credit' })); } catch {}
  claim('T11', !leak.length && ok, leak.length ? leak.join('、') : "Link() 只收 role inline／credit，dotted／solid／wavy／red throw");
}

const server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_KIT = `http://127.0.0.1:${server.address().port}/examples/ui-kit.html`;
const port = 9500 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ti-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--force-device-scale-factor=1',
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { server.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) { try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); wsUrl = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsUrl) await sleep(250); }
if (!wsUrl) { console.log('✗ 啟動 Chrome 失敗'); console.log('REDS=,BOOT,'); process.exit(2); }
const sock = new WebSocket(wsUrl); await new Promise(r => sock.addEventListener('open', r));
let mid = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++mid; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ error: 'timeout ' + method }); } }, 20000); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || 'eval error'); return r.result?.result?.value; };
const LIGHT = [{ name: 'prefers-color-scheme', value: 'light' }];
await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: LIGHT });
await send('Page.navigate', { url: URL_KIT }); await sleep(1200);

const HELPERS = `(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const g = cv.getContext('2d', { willReadFrequently: true });
  window.__rgba = css => { g.clearRect(0,0,1,1); g.fillStyle = 'rgba(0,0,0,0)'; g.fillStyle = css; g.fillRect(0,0,1,1); const d = g.getImageData(0,0,1,1).data; return [d[0], d[1], d[2], Math.round(d[3] / 255 * 100) / 100]; };
  window.__rgb = css => { g.fillStyle = '#000'; g.fillRect(0,0,1,1); g.fillStyle = css; g.fillRect(0,0,1,1); return [...g.getImageData(0,0,1,1).data].slice(0,3); };
  window.__lum = p => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(p[0]) + .7152 * f(p[1]) + .0722 * f(p[2]); };
  window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
  window.__at = (img, dx, dy) => { if (dx < 0 || dy < 0 || dx >= img.width || dy >= img.height) return [-999,-999,-999]; const i = (dy * img.width + dx) * 4; return [img.data[i], img.data[i+1], img.data[i+2]]; };
  window.__shots = {};
  window.__tok = (host, v) => { const s = document.createElement('span'); s.style.color = 'var(' + v + ')'; host.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  return true; })()`;
await ev(HELPERS);

async function shoot(tag, scrollExpr) {
  if (scrollExpr) { await ev(scrollExpr); await sleep(200); }
  const b64 = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
  if (DUMP) writeFileSync(path.join(DUMP, `_ti-dump-${tag}.png`), Buffer.from(b64, 'base64'));
  await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); window.__shots[${JSON.stringify(tag)}] = g.getImageData(0, 0, im.width, im.height); res(true); }; im.src = 'data:image/png;base64,${b64}'; })`);
}
const noTrans = on => ev(`(() => { let s = document.getElementById('__notrans'); if (${on}) { if (!s) { s = document.createElement('style'); s.id = '__notrans'; s.textContent = '*{transition:none!important}'; document.head.append(s); } } else if (s) s.remove(); return true; })()`);
const inject = (idn, css) => ev(`(() => { let s = document.getElementById(${JSON.stringify(idn)}); if (${JSON.stringify(css)} === '') { s && s.remove(); return true; } if (!s) { s = document.createElement('style'); s.id = ${JSON.stringify(idn)}; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return true; })()`);
const nodeOf = async sel => { const doc = await send('DOM.getDocument', { depth: -1 }); return (await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: sel })).result?.nodeId; };

/* 定位底線排：shot A（現狀）vs B（底線拿掉），在第一行 rect 範圍內找差的那幾排 */
const LOCATE = (sel, A, B) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return { err: 'no ' + ${JSON.stringify(sel)} };
  const r = el.getClientRects()[0]; const a = __shots[${JSON.stringify(A)}], b = __shots[${JSON.stringify(B)}];
  const x0 = Math.round(r.left) + 2, x1 = Math.round(r.right) - 2; let best = -1, bestN = 0; const rows = [];
  for (let y = Math.round(r.top); y <= Math.round(r.bottom) + 16; y++) { let n = 0; for (let x = x0; x < x1; x++) if (__dist(__at(a, x, y), __at(b, x, y)) > 20) n++; if (n > bestN) { bestN = n; best = y; } rows.push([y, n]); }
  if (best < 0) return { err: '找不到底線排', x0, x1 };
  const thick = rows.filter(([y, n]) => n >= bestN * .5).length;
  const on = []; for (let x = x0; x < x1; x++) on.push(__dist(__at(a, x, best), __at(b, x, best)) > 20);
  const frac = on.filter(Boolean).length / on.length;
  const px = []; for (let x = x0; x < x1; x++) if (on[x - x0]) px.push(__at(a, x, best));
  const bg = __at(b, x0, best);
  const avg = px.length ? [0,1,2].map(i => Math.round(px.reduce((s, p) => s + p[i], 0) / px.length)) : null;
  return { row: best, thick, frac: +frac.toFixed(3), width: on.length, avg, bg };
})()`;

/* ── T1 ── */
{
  const r = await ev(`(() => { const out = []; for (const a of document.querySelectorAll('.themes .ti-link')) { const c = getComputedStyle(a);
    out.push({ th: a.closest('[data-scheme]').dataset.scheme, line: c.textDecorationLine, sty: c.textDecorationStyle, thk: c.textDecorationThickness, col: __rgba(c.color), dcol: __rgba(c.textDecorationColor) }); } return out; })()`);
  const bad = r.filter(x => x.line !== 'underline' || x.sty !== 'solid' || x.thk !== '1px' || !near3(x.col, x.dcol) || Math.abs(x.dcol[3] - .45) > .02);
  claim('T1', r.length >= 10 && !bad.length, `${r.length} 顆 .ti-link（兩主題文章）` + (bad.length ? `；不合 ${bad.length}：` + JSON.stringify(bad[0]) : '：underline／solid／1px、底線＝字色 RGB × alpha .45'));
}
/* ── T2 ── */
{
  const r = await ev(`[16, 24, 32].map(px => { const a = document.querySelector('#sz-' + px + ' .ti-link'); return a ? [px, parseFloat(getComputedStyle(a).fontSize), parseFloat(getComputedStyle(a).textUnderlineOffset)] : [px, null, null]; })`);
  const bad = r.filter(([px, fs, off]) => fs !== px || Math.abs(off - .16 * px) > .01);
  claim('T2', !bad.length, r.map(([px, fs, off]) => `${px}px→${off}px`).join('、') + (bad.length ? '（應為 2.56／3.84／5.12）' : '＝.16em，無下限'));
}
/* ── T3 hover／focus ── */
{
  await noTrans(true);
  const SEL = '#prose-light p:not(.ti-byline) .ti-link';
  const nid = await nodeOf(SEL);
  const pre = await ev(`parseFloat(getComputedStyle(document.querySelector('${SEL}')).textUnderlineOffset)`);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(100);
  const h = await ev(`(() => { const a = document.querySelector('${SEL}'); const c = getComputedStyle(a); return { col: __rgba(c.color), dcol: __rgba(c.textDecorationColor), want: __rgba(__tok(a.parentElement, '--ti-text')), thk: c.textDecorationThickness, off: parseFloat(c.textUnderlineOffset) }; })()`);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  const okH = h.col.join() === h.want.join() && h.dcol.join() === h.col.join() && h.thk === '2px' && Math.abs(h.off - pre) < .01;
  await ev(`document.activeElement && document.activeElement.blur()`);
  await ev(`document.querySelector('#t-light .ti-header a:last-of-type').focus()`);
  let fr = null;
  for (let i = 0; i < 8; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(60);
    fr = await ev(`(() => { const a = document.activeElement; if (!a || !a.classList.contains('ti-link')) return null; const c = getComputedStyle(a); return { txt: a.textContent, fv: a.matches(':focus-visible'), ol: c.outlineStyle + ' ' + c.outlineWidth, col: __rgba(c.color), dcol: __rgba(c.textDecorationColor), thk: c.textDecorationThickness, want: __rgba(__tok(a.parentElement, '--ti-text')) }; })()`);
    if (fr) break;
  }
  const okF = fr && fr.fv && fr.ol === 'solid 2px' && fr.dcol.join() === fr.col.join() && fr.col.join() === fr.want.join() && fr.thk === '2px';
  await ev(`document.activeElement && document.activeElement.blur()`);
  await noTrans(false);
  claim('T3', okH && okF, `hover 字 ${h.col.join('/')}（應 ${h.want.join('/')}）底線 ${h.dcol.join('/')} ${h.thk} offset ${pre}→${h.off}；Tab focus ` + (fr ? `「${fr.txt}」fv=${fr.fv} 外框 ${fr.ol} 字 ${fr.col.join('/')} 底線${fr.dcol.join() === fr.col.join() ? '＝' : '≠'}字 ${fr.thk}` : 'Tab 8 次都沒落到 .ti-link'));
}
/* ── T4 致謝 ── */
{
  await noTrans(true);
  const r = await ev(`(() => { const out = []; for (const a of document.querySelectorAll('.ti-link--credit')) { const c = getComputedStyle(a);
    out.push({ col: __rgba(c.color), pcol: __rgba(getComputedStyle(a.parentElement).color), dcol: __rgba(c.textDecorationColor), acc: __rgba(__tok(a.parentElement, '--ti-accent')), off: parseFloat(c.textUnderlineOffset), fs: parseFloat(c.fontSize), line: c.textDecorationLine }); } return out; })()`);
  const bad = r.filter(x => x.line !== 'underline' || x.col.join() !== x.pcol.join() || !near3(x.dcol, x.acc) || Math.abs(x.dcol[3] - .5) > .02 || Math.abs(x.off - .25 * x.fs) > .01);
  const nid = await nodeOf('#t-light .ti-link--credit');
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(100);
  const h = await ev(`__rgba(getComputedStyle(document.querySelector('#t-light .ti-link--credit')).textDecorationColor)`);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  await noTrans(false);
  claim('T4', r.length >= 4 && !bad.length && h[3] === 1 && near3(h, r[0].acc), `${r.length} 顆致謝連結` + (bad.length ? `；不合：${JSON.stringify(bad[0])}` : `：字＝父層 ${r[0].col.slice(0, 3).join('/')}、底線 ${r[0].dcol.join('/')}（品牌色 ${r[0].acc.slice(0, 3).join('/')} × .5）、offset ${r[0].off}px`) + `；hover 底線 ${h.join('/')}`);
}
/* ── T5 只改 color ── */
{
  const READ = `[...document.querySelectorAll('#tints .ti-link')].map(a => { const c = getComputedStyle(a); const f = __rgba(c.color), d = __rgba(c.textDecorationColor); return { ok: Math.abs(f[0]-d[0]) <= 3 && Math.abs(f[1]-d[1]) <= 3 && Math.abs(f[2]-d[2]) <= 3 && Math.abs(d[3] - .45) <= .02, f: f.slice(0,3).join('/'), d: d.join('/') }; })`;
  // 🔴 第一輪反事實 0/4：.ti-link 有 transition（color、text-decoration-color .15s），注入後當下讀到的是過場起點＝舊值 ⇒ 先關 transition
  await noTrans(true);
  const base = await ev(READ);
  await inject('__cf', '.ti-link{text-decoration-color:color-mix(in oklch,var(--ti-link) 45%,transparent)!important}');
  const cf = await ev(READ);
  if (process.env.TI_DBG) console.log('DBG', await ev(`(() => { const s = document.getElementById('__cf'); return s ? s.textContent + ' | sheet rules ' + (s.sheet && s.sheet.cssRules.length) : 'no style'; })()`));
  await inject('__cf', '');
  await noTrans(false);
  const miss = cf.filter(x => !x.ok).length;
  claim('T5', base.length === 4 && base.every(x => x.ok) && miss >= 3, `4 顆只改 color：${base.map(x => x.ok ? '✓' : '✗' + x.f + '≠' + x.d).join(' ')}；反事實「混 var(--ti-link)」不符 ${miss}/4` + (miss < 3 ? '（反事實讀值 ' + cf.map(x => x.d).join(' ') + '）' : ''));
}
/* ── T6 像素（16px）── */
{
  const SEL = '#sz-16 .ti-link'; const sc = `document.querySelector('#sz-16').scrollIntoView({ block: 'center' })`;
  await noTrans(true);
  await shoot('a16', sc);
  await inject('__ul', '.ti-link{text-decoration-line:none!important}'); await shoot('b16', null); await inject('__ul', '');
  const base = await ev(LOCATE(SEL, 'a16', 'b16'));
  const exp = await ev(`(() => { const a = document.querySelector('${SEL}'); const f = __rgba(getComputedStyle(a).color); const bg = __rgb(getComputedStyle(document.body).backgroundColor); return [0,1,2].map(i => Math.round(f[i] * .45 + bg[i] * .55)); })()`);
  const nid = await nodeOf(SEL);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(100);
  await shoot('h16', null);
  await inject('__ul', '.ti-link{text-decoration-line:none!important}'); await shoot('hb16', null); await inject('__ul', '');
  const hov = await ev(LOCATE(SEL, 'h16', 'hb16'));
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  await noTrans(false);
  const d = (a, b) => a && b ? Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]) : 999;
  const ink = await ev(`__rgb(__tok(document.body, '--ti-text'))`);
  const ok = !base.err && !hov.err && d(base.avg, exp) < 30 && base.thick === 1 && d(hov.avg, ink) < 40 && hov.thick >= 2;
  claim('T6', ok, base.err || hov.err || `預設底線 ${base.thick} 排、均色 ${base.avg.join('/')}（預期 45% 疊色 ${exp.join('/')}，距 ${d(base.avg, exp).toFixed(1)}）；hover ${hov.thick} 排、均色 ${hov.avg.join('/')}（正文色 ${ink.join('/')}，距 ${d(hov.avg, ink).toFixed(1)}）`);
}
/* ── T7 像素：致謝 ── */
{
  const SEL = '#t-light .ti-link--credit'; const sc = `document.querySelector('${SEL}').scrollIntoView({ block: 'center' })`;
  await noTrans(true);
  await shoot('c1', sc);
  await inject('__ul', '.ti-link--credit{text-decoration-line:none!important}'); await shoot('c0', null); await inject('__ul', '');
  const r = await ev(LOCATE(SEL, 'c1', 'c0'));
  const glyph = await ev(`(() => { const a = document.querySelector('${SEL}'); const r = a.getClientRects()[0]; const img = __shots.c1; let best = null; for (let y = Math.round(r.top) + 2; y < Math.round(r.bottom) - 4; y++) for (let x = Math.round(r.left); x < Math.round(r.right); x++) { const p = __at(img, x, y); if (!best || __lum(p) < __lum(best)) best = p; } return best; })()`);
  await noTrans(false);
  const ok = !r.err && r.avg[0] - r.avg[1] > 60 && Math.abs(glyph[0] - glyph[2]) < 12;
  claim('T7', ok, r.err || `致謝底線均色 ${r.avg.join('/')}（R−G ${r.avg[0] - r.avg[1]}）；字最深點 ${glyph.join('/')}（中性灰）`);
}
/* ── T8 例外 ── */
{
  await noTrans(true);
  const r = await ev(`(() => { const bad = []; const sel = '.ti-header__link, .ti-tag, .ti-card__link, .ti-button'; const els = [...document.querySelectorAll(sel)];
    for (const a of els) { const c = getComputedStyle(a); if (c.textDecorationLine !== 'none') bad.push(a.className + ' 預設有底線');
      if (a.matches('.ti-header__link')) { const bg = __rgb(getComputedStyle(a.closest('.ti-header')).backgroundColor); if (__lum(bg) > .1) bad.push('站頭不是深色條'); }
      if (a.matches('.ti-tag, .ti-button') && !(parseFloat(c.borderTopWidth) >= 1 && c.borderTopStyle === 'solid')) bad.push(a.className + ' 沒框');
      if (a.matches('.ti-card__link') && parseInt(getComputedStyle(a.closest('h3')).fontWeight) < 700) bad.push('卡片標題字重 < 700'); }
    return { n: els.length, bad }; })()`);
  const hv = {};
  for (const [k, sel] of [['header', '#t-light .ti-header__link'], ['card', '.ti-card__link'], ['tag', '.ti-tag'], ['button', '.ti-button']]) {
    const nid = await nodeOf(sel); await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(80);
    hv[k] = await ev(`getComputedStyle(document.querySelector('${sel}')).textDecorationLine`);
    await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  }
  await noTrans(false);
  const okH = hv.header === 'underline' && hv.card === 'underline' && hv.tag === 'none' && hv.button === 'none';
  claim('T8', r.n >= 13 && !r.bad.length && okH, `${r.n} 顆例外連結` + (r.bad.length ? '：' + r.bad.slice(0, 4).join('、') : '：預設全無底線，各有深色條／框／粗體') + `；hover header=${hv.header} card=${hv.card} tag=${hv.tag} button=${hv.button}`);
}
/* ── T9 transition ── */
{
  const get = () => ev(`(() => { const a = getComputedStyle(document.querySelector('#prose-light .ti-link')), b = getComputedStyle(document.querySelector('.ti-link--credit')); return [a.transitionProperty, a.transitionDuration, b.transitionProperty, b.transitionDuration]; })()`);
  const a = await get();
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'prefers-reduced-motion', value: 'reduce' }] }); await sleep(150);
  const b = await get();
  await send('Emulation.setEmulatedMedia', { features: LIGHT });
  const ok = a[0] === 'color, text-decoration-color' && a[1] === '0.15s' && a[2] === 'text-decoration-color' && a[3] === '0.15s' && b[1] === '0s' && b[3] === '0s';
  claim('T9', ok, `.ti-link「${a[0]}」${a[1]}；credit「${a[2]}」${a[3]}；reduced-motion ${b[1]}／${b[3]}`);
}
/* ── T10 深色 ── */
{
  await noTrans(true);
  const SEL = '#prose-dark p:not(.ti-byline) .ti-link';
  const d0 = await ev(`(() => { const c = getComputedStyle(document.querySelector('${SEL}')); return [__rgba(c.color), __rgba(c.textDecorationColor)]; })()`);
  const nid = await nodeOf(SEL);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(100);
  const hc = await ev(`__rgba(getComputedStyle(document.querySelector('${SEL}')).color)`);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  await noTrans(false);
  const ok = near3(d0[0], [250, 111, 107]) && near3(d0[1], d0[0]) && Math.abs(d0[1][3] - .45) <= .02 && near3(hc, [228, 228, 228]);
  claim('T10', ok, `深色字 ${d0[0].join('/')}（原站 250/111/107）底線 ${d0[1].join('/')}；hover 字 ${hc.join('/')}（原站 228/228/228）`);
}
/* ── T13 對比 ── */
{
  const lay = stripC(readFileSync(path.join(BD, 'components/layout.css'), 'utf8'));
  const textToks = [...new Set([...lay.matchAll(/(?:^|[;{\s])color\s*:\s*var\((--ti-[\w-]+)\)/g)].map(m => m[1]))];
  const r = await ev(`(() => { const out = []; for (const t of ['light', 'dark']) { const host = document.getElementById('t-' + t); const bg = __rgb(getComputedStyle(host).backgroundColor);
      for (const v of ${JSON.stringify(textToks)}) out.push({ t, v, cr: +__cr(__rgb(__tok(host, v)), bg).toFixed(2) }); } return out; })()`);
  const bad = r.filter(x => x.cr < 4.5);
  claim('T13', textToks.length >= 3 && !bad.length, `字色 token ${textToks.length} 個（${textToks.join(' ')}）× 兩主題` + (bad.length ? '；不足：' + bad.map(x => `${x.t} ${x.v} ${x.cr}`).join('、') : `：最低 ${Math.min(...r.map(x => x.cr))}`));
}
/* ── T14 forced-colors ── */
{
  const FORCED = [...LIGHT, { name: 'forced-colors', value: 'active' }];
  await noTrans(true);
  const res = {};
  for (const [k, sel, rule] of [['inline', '#sz-24 .ti-link', '.ti-link'], ['credit', '#t-light .ti-link--credit', '.ti-link--credit']]) {
    const sc = `document.querySelector('${sel}').scrollIntoView({ block: 'center' })`;
    await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
    await shoot('n-' + k, sc);
    await send('Emulation.setEmulatedMedia', { features: FORCED }); await sleep(300);
    await shoot('f-' + k, sc);
    await inject('__ul', rule + '{text-decoration-line:none!important}'); await shoot('fb-' + k, null); await inject('__ul', '');
    const loc = await ev(LOCATE(sel, 'f-' + k, 'fb-' + k));
    const diff = await ev(`(() => { const a = __shots['n-${k}'], b = __shots['f-${k}']; let n = 0; for (let i = 0; i < a.data.length; i += 4 * 97) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i+2] - b.data[i+2]) > 30) n++; return n; })()`);
    res[k] = { loc, diff };
  }
  const mq = await ev(`matchMedia('(forced-colors: active)').matches`);
  // 不該出現的：tag 雲 ul 本身（沒有框）在 forced 下外緣仍＝外側底色。⚠ 第一輪取 ul 左緣＝第一顆 tag 自己的框（LinkText）⇒ 假紅；改取最後一顆 tag 右邊 40px 的空白處 ul 上緣
  await shoot('f-tags', `document.querySelector('.ti-tags').scrollIntoView({ block: 'center' })`);
  const tagEdge = await ev(`(() => { const ul = document.querySelector('.ti-tags'); const r = ul.getBoundingClientRect(); const img = __shots['f-tags']; const y = Math.round(r.top + r.height / 2); const last = [...ul.children].at(-1).getBoundingClientRect(); const ex = Math.round(Math.min(r.right - 2, last.right + 40)); return { edge: __at(img, ex, Math.round(r.top)), out: __at(img, ex, Math.round(r.top) - 4) }; })()`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
  await noTrans(false);
  const okLoc = x => !x.loc.err && x.loc.frac >= .6 && x.diff > 30;
  const edgeOk = Math.hypot(tagEdge.edge[0] - tagEdge.out[0], tagEdge.edge[1] - tagEdge.out[1], tagEdge.edge[2] - tagEdge.out[2]) < 20;
  claim('T14', mq && okLoc(res.inline) && okLoc(res.credit) && edgeOk, `forced=${mq}；行內底線 on ${res.inline.loc.frac}、均色 ${res.inline.loc.avg?.join('/')}、與非 forced 不同 ${res.inline.diff} 點；致謝 on ${res.credit.loc.frac}、均色 ${res.credit.loc.avg?.join('/')}、不同 ${res.credit.diff} 點；tag 雲外緣 ${tagEdge.edge.join('/')} vs 外側 ${tagEdge.out.join('/')}（不該長出框）`);
}
/* ── T15 版面 ── */
{
  const ov1 = await ev(`document.documentElement.scrollWidth - innerWidth`);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }); await sleep(400);
  const ov2 = await ev(`document.documentElement.scrollWidth - innerWidth`);
  await send('Emulation.clearDeviceMetricsOverride');
  claim('T15', ov1 <= 0 && ov2 <= 0, `水平溢出 1280：${ov1}px、390：${ov2}px`);
}
console.log(`\n主張 ${nOk}/${nOk + nBad}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
process.exit(nBad ? 1 : 0);
