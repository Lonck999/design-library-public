#!/usr/bin/env node
/* _di-claims-2026-11-19.mjs — dash-inline（underline-coded 第 1 份）主張腳本。
 *
 * 外殼從 _ss-claims-2026-11-18.mjs 複製。
 * 🔴 截圖一律整個視窗、captureBeyondViewport:false、先 scrollIntoView；像素用「視窗座標 × DPR」取（不用 clip ⇒ 沒有 G-214 文件座標問題；G-215 forced-colors 也會套到）。
 * 🔴 顏色比較一律畫到 canvas 讀 getImageData（G-212③）；自訂屬性的顏色讀元素 computed，不用 getPropertyValue（G-205②，light-dark 未解析）。
 * 🔴 底線在哪一排不靠推算：同一點截兩張（有底線／注入 text-decoration-line:none），兩張不同的那一排就是底線（反事實定位，G-212④）。
 * 🔴 輸出最後一行 ASCII `REDS=,C1,C5,` 給負向控制讀（G-208：不要用 sed／grep 處理全形序號）。
 * DPR 1（線型與 DPR 無關；1 倍螢幕是虛線最難看見的情況 —— claude -p 第一輪看圖的疑慮）。
 * 主張：
 *   C1  所有 .di-link：line underline／style dashed／thickness 1px／底線色 ≠ 字色（兩主題）
 *   C2  偏移隨字級：#sz-16 5px、#sz-24 6.72px、#sz-32 8.96px（max(5px, .28em)）
 *   C3  hover（forcePseudoState）：字色＝link-hover、底線色＝字色、offset＝max(6px,.33em)、線型仍 dashed；
 *       Tab 鍵進入的 :focus-visible：同上＋外框 3px solid
 *   C4  例外位置（nav／麵包屑／卡片連結清單／CTA）全部 text-decoration-line none，且各有非顏色線索
 *       （nav 目前頁 3px 指示條、麵包屑 › 分隔、清單與 CTA 有可見箭頭）
 *   C5  像素（1 倍、16px 那顆）：底線那一排是虛線 —— on 段 ≥ 4、on 比例 .3～.85；反事實（solid）on 比例 > .9
 *   C6  像素：預設底線是灰（|R−B| < 24）、hover 後底線是字的藍（B−R > 60）；底線最深那點對頁底 ≥ 3:1
 *   C7  forced-colors 像素（24px 那顆）：底線仍是虛線（on 段 ≥ 4），且畫面跟非 forced 不同
 *   C8  對比：字色 token（從 layout.css 所有 `color: var(--di-*)` 產生，G-217②）對頁底 ≥ 4.5、底線色 ≥ 3（兩主題）
 *   C9  transition-property 恰為 text-underline-offset, color, text-decoration-color、.3s；reduced-motion 下 0s
 *   C10 靜態：bundle CSS 去註解後沒有 text-decoration 簡寫；layout.css 沒有字面線型（dashed|dotted|wavy|double）與字面 underline-offset
 *   C11 主題：淺 #0066cc／#707070、深 #92c5f9／#a3a3a3（canvas 比對 computed）
 *   C12 版面：無水平溢出；每顆 .di-link 有尺寸
 *   C14 forced-colors 像素：導覽只有目前頁有指示條（非目前頁左緣＝外側底色）——claude -p 看 forced 截圖抓到三條全長出來
 *   C13 Link() 只收 role 'inline'；'dotted'／'solid' throw
 * 用法：node scripts/_di-claims-2026-11-19.mjs [bundleDir]     DI_DUMP=1 把每張截圖存 /tmp/_di-dump-*.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = process.argv[2] || 'dash-inline';
const BD = arg.includes('/') ? arg : path.join(ROOT, 'bundles', arg);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nOk = 0, nBad = 0; const reds = [];
const claim = (id, ok, msg) => { console.log(`${ok ? '✓' : '✗'} ${id} ${msg}`); if (ok) nOk++; else { nBad++; reds.push(id); } };
const stripC = s => s.replace(/\/\*[\s\S]*?\*\//g, '');

/* ── C10 靜態 ── */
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
  for (const m of lay.matchAll(/\b(dashed|dotted|wavy|double)\b/g)) bad.push(`layout.css: 字面線型 ${m[0]}`);
  for (const m of lay.matchAll(/text-underline-offset\s*:\s*[^;]*\d(px|em|rem)/g)) bad.push(`layout.css: 字面 offset ${m[0]}`);
  claim('C10', !bad.length && css.length >= 4, bad.length ? bad.join('、') : `${css.length} 個 CSS 去註解後無 text-decoration 簡寫；layout.css 無字面線型／offset`);
}
/* ── C13 ── */
{
  const api = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const leak = ['dotted', 'solid', 'wavy'].map(r => { try { api.Link({ text: 'x', role: r }); return r + ' 沒擋'; } catch { return null; } }).filter(Boolean);
  let ok = false; try { ok = /class="di-link"/.test(api.Link({ text: 'x' })) && /class="di-link"/.test(api.Link({ text: 'x', role: 'inline' })); } catch {}
  claim('C13', !leak.length && ok, leak.length ? leak.join('、') : "Link() 只收 role 'inline'，dotted／solid／wavy throw");
}

const server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const URL_KIT = `http://127.0.0.1:${server.address().port}/examples/ui-kit.html`;
const port = 9500 + Math.floor(Math.random() * 300);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-di-'));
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
  window.__rgb = css => { const c = document.createElement('canvas'); c.width = c.height = 1; const g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0,0,1,1); g.fillStyle = css; g.fillRect(0,0,1,1); return [...g.getImageData(0,0,1,1).data].slice(0,3); };
  window.__lum = p => { const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; }; return .2126 * f(p[0]) + .7152 * f(p[1]) + .0722 * f(p[2]); };
  window.__cr = (a, b) => { const x = __lum(a), y = __lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  window.__dist = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1], a[2]-b[2]);
  window.__at = (img, dx, dy) => { if (dx < 0 || dy < 0 || dx >= img.width || dy >= img.height) return [-999,-999,-999]; const i = (dy * img.width + dx) * 4; return [img.data[i], img.data[i+1], img.data[i+2]]; };
  window.__shots = {};
  /* 探針用的字色：插子節點 color: var(--x) 讀 computed（G-205②）*/
  window.__tok = (host, v) => { const s = document.createElement('span'); s.style.color = 'var(' + v + ')'; host.append(s); const c = getComputedStyle(s).color; s.remove(); return c; };
  return true; })()`;
await ev(HELPERS);

async function shoot(tag, scrollExpr) {
  if (scrollExpr) { await ev(scrollExpr); await sleep(200); }
  const b64 = (await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).result.data;
  if (process.env.DI_DUMP) writeFileSync(`/tmp/_di-dump-${tag}.png`, Buffer.from(b64, 'base64'));
  await ev(`new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); window.__shots[${JSON.stringify(tag)}] = g.getImageData(0, 0, im.width, im.height); res(true); }; im.src = 'data:image/png;base64,${b64}'; })`);
}
const noTrans = on => ev(`(() => { let s = document.getElementById('__notrans'); if (${on}) { if (!s) { s = document.createElement('style'); s.id = '__notrans'; s.textContent = '*{transition:none!important}'; document.head.append(s); } } else if (s) s.remove(); return true; })()`);
const inject = (idn, css) => ev(`(() => { let s = document.getElementById(${JSON.stringify(idn)}); if (${JSON.stringify(css)} === '') { s && s.remove(); return true; } if (!s) { s = document.createElement('style'); s.id = ${JSON.stringify(idn)}; document.head.append(s); } s.textContent = ${JSON.stringify(css)}; return true; })()`);

/* 定位底線那一排：shot A（現狀）vs shot B（底線拿掉），在第一行 rect 下方 ±16px、左右內縮 2px 的範圍裡找差最多的那一排 */
const LOCATE = (sel, A, B) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return { err: 'no ' + ${JSON.stringify(sel)} };
  const r = el.getClientRects()[0]; const a = __shots[${JSON.stringify(A)}], b = __shots[${JSON.stringify(B)}];
  const x0 = Math.round(r.left) + 2, x1 = Math.round(r.right) - 2; let best = -1, bestN = 0;
  for (let y = Math.round(r.top); y <= Math.round(r.bottom) + 16; y++) { let n = 0; for (let x = x0; x < x1; x++) if (__dist(__at(a, x, y), __at(b, x, y)) > 30) n++; if (n > bestN) { bestN = n; best = y; } }
  if (best < 0) return { err: '找不到底線排', x0, x1 };
  const on = []; for (let x = x0; x < x1; x++) on.push(__dist(__at(a, x, best), __at(b, x, best)) > 30);
  let runs = 0; for (let i = 0; i < on.length; i++) if (on[i] && (i === 0 || !on[i - 1])) runs++;
  const frac = on.filter(Boolean).length / on.length;
  const px = []; for (let x = x0; x < x1; x++) if (on[x - x0]) px.push(__at(a, x, best));
  const bg = __at(b, x0, best);
  let darkest = px[0] || bg; for (const p of px) if (__lum(p) < __lum(darkest)) darkest = p;
  const avg = px.length ? [0,1,2].map(i => Math.round(px.reduce((s, p) => s + p[i], 0) / px.length)) : null;
  return { row: best, runs, frac: +frac.toFixed(3), width: on.length, avg, darkest, bg, cr: +__cr(darkest, bg).toFixed(2) };
})()`;

/* ── C1／C11 ── */
{
  const r = await ev(`(() => { const out = []; for (const a of document.querySelectorAll('.di-link')) { const c = getComputedStyle(a); const th = a.closest('[data-scheme]')?.dataset.scheme || 'root';
    out.push({ th, line: c.textDecorationLine, sty: c.textDecorationStyle, thk: c.textDecorationThickness, col: __rgb(c.color), dcol: __rgb(c.textDecorationColor) }); } return out; })()`);
  const bad = r.filter(x => x.line !== 'underline' || x.sty !== 'dashed' || x.thk !== '1px' || x.col.join() === x.dcol.join());
  claim('C1', r.length >= 9 && !bad.length, `${r.length} 顆 .di-link` + (bad.length ? `；不合 ${bad.length}：` + JSON.stringify(bad[0]) : '：underline／dashed／1px、底線色 ≠ 字色'));
  const want = { light: ['0,102,204', '112,112,112'], dark: ['146,197,249', '163,163,163'] };
  const th = ['light', 'dark'].map(t => { const x = r.find(y => y.th === t); return x ? { t, ok: x.col.join() === want[t][0] && x.dcol.join() === want[t][1], got: x.col.join('/') + ' ' + x.dcol.join('/') } : { t, ok: false, got: '找不到' }; });
  claim('C11', th.every(x => x.ok), th.map(x => `${x.t} 字／底線 ${x.got}`).join('；'));
}
/* ── C2 ── */
{
  const r = await ev(`[16, 24, 32].map(px => { const a = document.querySelector('#sz-' + px + ' .di-link'); return a ? [px, parseFloat(getComputedStyle(a).fontSize), parseFloat(getComputedStyle(a).textUnderlineOffset)] : [px, null, null]; })`);
  const exp = { 16: 5, 24: 6.72, 32: 8.96 };
  const bad = r.filter(([px, fs, off]) => fs !== px || Math.abs(off - exp[px]) > .01);
  claim('C2', !bad.length, r.map(([px, fs, off]) => `${px}px→${off}px`).join('、') + (bad.length ? '（應為 5／6.72／8.96）' : '＝max(5px, .28em)'));
}
/* ── C3 hover／focus ── */
{
  await noTrans(true);
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#prose-light .di-link' });
  const nid = q.result?.nodeId;
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: ['hover'] }); await sleep(100);
  const h = await ev(`(() => { const a = document.querySelector('#prose-light .di-link'); const c = getComputedStyle(a); return { col: __rgb(c.color), dcol: __rgb(c.textDecorationColor), want: __rgb(__tok(a.parentElement, '--di-link-hover')), sty: c.textDecorationStyle, off: parseFloat(c.textUnderlineOffset), fs: parseFloat(c.fontSize) }; })()`);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  const expOff = Math.max(6, .33 * h.fs);
  const okH = h.col.join() === h.want.join() && h.dcol.join() === h.col.join() && h.sty === 'dashed' && Math.abs(h.off - expOff) < .01;
  // 真的鍵盤 Tab：從 #prose-light 前一顆可聚焦元素開始按，直到焦點落在 .di-link
  const f = await ev(`(async () => { document.activeElement && document.activeElement.blur(); return true; })()`);
  await ev(`document.querySelector('#prose-light').previousElementSibling.querySelector('a').focus()`);
  let fr = null;
  for (let i = 0; i < 8; i++) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
    await sleep(60);
    fr = await ev(`(() => { const a = document.activeElement; if (!a || !a.classList.contains('di-link')) return null; const c = getComputedStyle(a); return { fv: a.matches(':focus-visible'), ol: c.outlineStyle + ' ' + c.outlineWidth, col: __rgb(c.color), dcol: __rgb(c.textDecorationColor), off: parseFloat(c.textUnderlineOffset), fs: parseFloat(c.fontSize) }; })()`);
    if (fr) break;
  }
  void f;
  const okF = fr && fr.fv && fr.ol === 'solid 3px' && fr.dcol.join() === fr.col.join() && Math.abs(fr.off - Math.max(6, .33 * fr.fs)) < .01;
  await ev(`document.activeElement && document.activeElement.blur()`);
  await noTrans(false);
  claim('C3', okH && okF, `hover 字 ${h.col.join('/')}（應 ${h.want.join('/')}）底線 ${h.dcol.join('/')} ${h.sty} offset ${h.off}；Tab focus ` + (fr ? `fv=${fr.fv} 外框 ${fr.ol} 底線${fr.dcol.join() === fr.col.join() ? '＝' : '≠'}字 offset ${fr.off}` : 'Tab 8 次都沒落到 .di-link'));
}
/* ── C4 例外 ── */
{
  const r = await ev(`(() => { const sel = '.di-nav__link, .di-crumb__link, .di-linklist__link, .di-cta'; const els = [...document.querySelectorAll(sel)]; const bad = [];
    for (const a of els) { const c = getComputedStyle(a); if (c.textDecorationLine !== 'none') bad.push(a.className + ' 有底線');
      if (a.matches('.di-linklist__link, .di-cta')) { const ar = a.querySelector('[aria-hidden="true"]'); if (!ar || !ar.textContent.trim() || !ar.getBoundingClientRect().width) bad.push(a.className + ' 沒有可見箭頭'); }
      if (a.matches('.di-nav__link') && !a.closest('nav')) bad.push('nav__link 不在 nav 裡');
      if (a.matches('.di-nav__link[aria-current="page"]')) { if (parseFloat(c.borderInlineStartWidth) < 3 || __rgb(c.borderInlineStartColor).join() === __rgb(getComputedStyle(a.parentElement).backgroundColor).join()) bad.push('目前頁沒有指示條'); }
    }
    const sep = [...document.querySelectorAll('.di-crumbs li + li')].filter(li => getComputedStyle(li, '::before').content.includes('›')).length;
    const seps = document.querySelectorAll('.di-crumbs li + li').length;
    if (!seps || sep !== seps) bad.push('麵包屑分隔 ' + sep + '/' + seps);
    return { n: els.length, bad, cur: document.querySelectorAll('.di-nav__link[aria-current="page"]').length }; })()`);
  claim('C4', r.n >= 14 && r.cur >= 2 && !r.bad.length, `${r.n} 顆例外連結` + (r.bad.length ? '：' + r.bad.slice(0, 4).join('、') : '：全部無底線，各有指示條／分隔符／箭頭'));
}
/* ── C5／C6 像素（16px 那顆、1 倍）── */
{
  const SEL = '#sz-16 .di-link';
  const sc = `document.querySelector('#sz-16').scrollIntoView({ block: 'center' })`;
  await noTrans(true);
  await shoot('a16', sc);
  await inject('__ul', '.di-link{text-decoration-line:none!important}'); await shoot('b16', null);
  const base = await ev(LOCATE(SEL, 'a16', 'b16'));
  await inject('__ul', '.di-link{text-decoration-style:solid!important}'); await shoot('s16', null);
  await inject('__ul', '.di-link{text-decoration-line:none!important}');
  const solid = await ev(LOCATE(SEL, 's16', 'b16'));
  await inject('__ul', '');
  const ok5 = !base.err && !solid.err && base.runs >= 4 && base.frac >= .3 && base.frac <= .85 && solid.frac > .9;
  claim('C5', ok5, base.err ? base.err : `16px 底線排 y=${base.row}：on 段 ${base.runs}、on 比例 ${base.frac}（寬 ${base.width}px）；反事實 solid：on 段 ${solid.runs}、比例 ${solid.frac}`);
  // C6：hover 後底線變藍
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: SEL });
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: ['hover'] }); await sleep(100);
  await shoot('h16', null);
  await inject('__ul', '.di-link{text-decoration-line:none!important}'); await shoot('hb16', null); await inject('__ul', '');
  const hov = await ev(LOCATE(SEL, 'h16', 'hb16'));
  await send('CSS.forcePseudoState', { nodeId: q.result.nodeId, forcedPseudoClasses: [] });
  await noTrans(false);
  const gray = base.avg && Math.abs(base.avg[0] - base.avg[2]) < 24;
  const blue = hov.avg && hov.avg[2] - hov.avg[0] > 60;
  claim('C6', !!(gray && blue && base.cr >= 3), `預設底線均色 ${base.avg?.join('/')}（灰）、最深點對頁底 ${base.cr}:1；hover 底線均色 ${hov.avg?.join('/')}（藍）`);
}
/* ── C7 forced-colors 像素（24px 那顆）── */
{
  const SEL = '#sz-24 .di-link'; const sc = `document.querySelector('#sz-24').scrollIntoView({ block: 'center' })`;
  await noTrans(true);
  await shoot('n24', sc);
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'forced-colors', value: 'active' }] }); await sleep(300);
  await shoot('f24', sc);
  await inject('__ul', '.di-link{text-decoration-line:none!important}'); await shoot('fb24', null); await inject('__ul', '');
  const fr = await ev(LOCATE(SEL, 'f24', 'fb24'));
  const mq = await ev(`matchMedia('(forced-colors: active)').matches`);
  const diff = await ev(`(() => { const a = __shots.n24, b = __shots.f24; let n = 0; for (let i = 0; i < a.data.length; i += 4 * 97) if (Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i+2] - b.data[i+2]) > 30) n++; return n; })()`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
  await noTrans(false);
  claim('C7', mq && !fr.err && fr.runs >= 4 && fr.frac <= .85 && diff > 50, fr.err ? fr.err : `forced=${mq}：底線 on 段 ${fr.runs}、比例 ${fr.frac}、均色 ${fr.avg?.join('/')}；與非 forced 不同的取樣點 ${diff}`);
}
/* ── C14 forced-colors：導覽目前頁的指示條仍可分辨（非目前頁那一條不可以也長出來）── */
{
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'forced-colors', value: 'active' }] }); await sleep(300);
  await shoot('fnav', `document.querySelector('#t-light .di-nav').scrollIntoView({ block: 'center' })`);
  const r = await ev(`(() => { const img = __shots.fnav; return [...document.querySelectorAll('#t-light .di-nav__link')].map(a => { const b = a.getBoundingClientRect(); const y = Math.round(b.top + b.height / 2);
      return { cur: a.getAttribute('aria-current') === 'page', bar: __at(img, Math.round(b.left) + 1, y), inside: __at(img, Math.round(b.left) + 8, y), outside: __at(img, Math.round(b.left) - 3, y) }; }); })()`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT }); await sleep(200);
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  const cur = r.filter(x => x.cur), non = r.filter(x => !x.cur);
  const curOk = cur.length === 1 && d(cur[0].bar, cur[0].outside) > 60;
  const nonOk = non.length >= 2 && non.every(x => d(x.bar, x.outside) < 20);
  claim('C14', curOk && nonOk, `forced 下目前頁指示條 ${cur.map(x => x.bar.join('/')).join()}（外側 ${cur.map(x => x.outside.join('/')).join()}）；非目前頁左緣 ${non.map(x => x.bar.join('/')).join(' ')}（應＝外側底色）`);
}
/* ── C8 對比（字色 token 從 layout.css 產生）── */
{
  const lay = stripC(readFileSync(path.join(BD, 'components/layout.css'), 'utf8'));
  const textToks = [...new Set([...lay.matchAll(/(?:^|[;{\s])color\s*:\s*var\((--di-[\w-]+)\)/g)].map(m => m[1]))];
  const ulToks = [...new Set([...lay.matchAll(/text-decoration-color\s*:\s*var\((--di-[\w-]+)\)/g)].map(m => m[1]))];
  const r = await ev(`(() => { const out = []; for (const t of ['light', 'dark']) { const host = document.getElementById('t-' + t); const bg = __rgb(getComputedStyle(host).backgroundColor);
      for (const v of ${JSON.stringify(textToks)}) out.push({ t, v, kind: 'text', cr: +__cr(__rgb(__tok(host, v)), bg).toFixed(2) });
      for (const v of ${JSON.stringify(ulToks)}) out.push({ t, v, kind: 'ul', cr: +__cr(__rgb(__tok(host, v)), bg).toFixed(2) }); } return out; })()`);
  const bad = r.filter(x => x.cr < (x.kind === 'text' ? 4.5 : 3));
  claim('C8', textToks.length >= 4 && ulToks.length >= 1 && !bad.length, `字色 token ${textToks.length} 個、底線色 ${ulToks.length} 個 × 兩主題` + (bad.length ? '；不足：' + bad.map(x => `${x.t} ${x.v} ${x.cr}`).join('、') : `：最低 ${Math.min(...r.filter(x => x.kind === 'text').map(x => x.cr))}（字）／${Math.min(...r.filter(x => x.kind === 'ul').map(x => x.cr))}（底線）`));
}
/* ── C9 transition ── */
{
  const a = await ev(`(() => { const c = getComputedStyle(document.querySelector('#prose-light .di-link')); return [c.transitionProperty, c.transitionDuration]; })()`);
  await send('Emulation.setEmulatedMedia', { features: [...LIGHT, { name: 'prefers-reduced-motion', value: 'reduce' }] }); await sleep(150);
  const b = await ev(`getComputedStyle(document.querySelector('#prose-light .di-link')).transitionDuration`);
  await send('Emulation.setEmulatedMedia', { features: LIGHT });
  const ok = a[0] === 'text-underline-offset, color, text-decoration-color' && a[1].split(', ').every(x => x === '0.3s') && b.split(', ').every(x => x === '0s');
  claim('C9', ok, `transition-property「${a[0]}」${a[1]}；reduced-motion ${b}`);
}
/* ── C12 版面 ── */
{
  const r = await ev(`(() => ({ ov: document.documentElement.scrollWidth - innerWidth, zero: [...document.querySelectorAll('.di-link')].filter(a => !a.getClientRects().length || !a.getClientRects()[0].width).length }))()`);
  claim('C12', r.ov <= 0 && !r.zero, `水平溢出 ${r.ov}px、無尺寸連結 ${r.zero}`);
}
console.log(`\n主張 ${nOk}/${nOk + nBad}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
process.exit(nBad ? 1 : 0);
