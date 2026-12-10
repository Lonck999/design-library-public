#!/usr/bin/env node
/* _hg-claims-2026-11-04.mjs — hydrate-gate 主張驗證（真瀏覽器、量 computed／幾何）
 *
 * 用法：node scripts/_hg-claims-2026-11-04.mjs            # 驗 bundles/part-seam
 *       BUNDLE_DIR=/tmp/x node scripts/_hg-claims-2026-11-04.mjs   # 驗副本（負向控制用）
 * exit 0 = 全過；1 = 有紅
 *
 * 每條主張的預期值都寫死（原站實測值來自 _hg-live-2026-11-04.mjs 線上量測）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'hydrate-gate');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'hgclaims-'));

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://api.example.com').pathname));
  if (!p.startsWith(DIR) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--window-size=1440,900',
], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { server.close(); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}
const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await wsUrl()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws')); });
let id = 0; const pending = new Map();
sock.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

async function open(url, w = 1440, h = 900) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  /* G-？(bulkhead ⑤)：headless 會跟 macOS 外觀切深色 —— 鎖淺色，本份不跟系統 */
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 1500));
  await ev(sessionId, 'document.fonts.ready.then(()=>1)');
  return { targetId, sessionId };
}
async function ev(sessionId, expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
}

const results = [];
const claim = (n, title, ok, detail) => { results.push({ n, title, ok }); console.log(`${ok ? '✓' : '✗'} ${n} ${title}${detail ? '  — ' + detail : ''}`); };

const HELP = `
  window.__q = (sel) => document.querySelector('[data-hg-probe="'+sel+'"]');
  window.__p = (sel, part) => { const h = __q(sel); return h && h.shadowRoot && h.shadowRoot.querySelector('[part="'+part+'"]'); };
  window.__cs = (el, pseudo) => { if (!el) return null; const c = getComputedStyle(el, pseudo||null); const r = el.getBoundingClientRect();
    return { bg: c.backgroundColor, color: c.color, bs: c.borderTopStyle, bw: c.borderTopWidth, bc: c.borderTopColor, r: c.borderTopLeftRadius, sh: c.boxShadow,
             pad: c.paddingTop+' '+c.paddingRight, fs: c.fontSize, fw: c.fontWeight, td: c.textDecorationLine, vis: c.visibility, w: r.width, h: r.height, x: r.x, y: r.y }; };
  window.__boxes = () => JSON.stringify([...document.querySelectorAll('hg-button,hg-link,hg-link-action,hg-icon,hg-text-input')].map(e => { const r = e.getBoundingClientRect();
    return { t: e.tagName.toLowerCase() + (e.dataset.hgProbe ? '#' + e.dataset.hgProbe : ''), w: r.width, h: r.height, x: r.x, y: r.y + scrollY, vis: getComputedStyle(e).visibility }; }));
  1`;
const waitFor = async (sid, expr, ms = 3000) => { for (let t = 0; t < ms; t += 100) { if (await ev(sid, expr)) return true; await new Promise(r => setTimeout(r, 100)); } return false; };

/* ── 主頁（已升級）── */
const A = await open(`${BASE}/examples/ui-kit.html`);
await ev(A.sessionId, HELP);

const up = JSON.parse(await ev(A.sessionId, `JSON.stringify({ all: [...document.querySelectorAll('hg-button,hg-link,hg-link-action,hg-icon,hg-text-input')].map(e => [e.tagName, e.classList.contains('hydrated'), !!e.shadowRoot, getComputedStyle(e).visibility]),
  gate: document.documentElement.classList.contains('hg-gate') })`));
{ const bad = up.all.filter(([, h, s, v]) => !h || !s || v !== 'visible');
  claim('①', '閘門開著時：每個 hg-* 都有 shadow、帶 .hydrated、visibility visible', up.gate && up.all.length >= 20 && bad.length === 0, `${up.all.length} 個，未放行 ${bad.length}`); }

const b = JSON.parse(await ev(A.sessionId, `JSON.stringify({ p: __cs(__p('btn-primary','button')), s: __cs(__p('btn-secondary','button')) })`));
claim('②', 'primary 按鈕 part＝原站 va-button 實測：#005EA2、白字 700、4px 圓角、高 38、9.6px 20px',
  b.p.bg === 'rgb(0, 94, 162)' && b.p.color === 'rgb(255, 255, 255)' && b.p.fw === '700' && b.p.r === '4px' && Math.abs(b.p.h - 38) <= 1 && b.p.pad === '9.6px 20px',
  JSON.stringify({ bg: b.p.bg, r: b.p.r, h: b.p.h, pad: b.p.pad }));
claim('③', 'secondary＝同一份 shadow 樣式、只換宿主值：白底、inset 2px #005EA2、藍字',
  b.s.bg === 'rgb(255, 255, 255)' && /rgb\(0, 94, 162\) 0px 0px 0px 2px inset/.test(b.s.sh) && b.s.color === 'rgb(0, 94, 162)', `${b.s.bg} / ${b.s.sh} / ${b.s.color}`);

/* ④ 文字在屬性裡、畫在 shadow 裡 ⇒ 全域 a{color} 碰不到；同頁的 light DOM <a> 被它改到（證明那條規則真的生效） */
const ink = JSON.parse(await ev(A.sessionId, `(() => { const s = document.createElement('style'); s.id='__inj'; s.textContent = 'a{color:rgb(255,0,255)!important} button{background:rgb(255,0,255)!important}'; document.head.append(s);
  const r = { link: getComputedStyle(__p('link','anchor')).color, btn: getComputedStyle(__p('btn-primary','button')).backgroundColor, plain: getComputedStyle(__q('plain-link')).color,
    slotted: [...document.querySelectorAll('hg-button,hg-link,hg-link-action,hg-text-input')].filter(e => e.children.length > 0).length };
  s.remove(); return JSON.stringify(r); })()`));
claim('④', '外部 a{}／button{}（含 !important）碰不到元件的字；同頁 light DOM 連結有被改到；宿主沒有 light DOM 子節點',
  ink.link === 'rgb(0, 94, 162)' && ink.btn === 'rgb(0, 94, 162)' && ink.plain === 'rgb(255, 0, 255)' && ink.slotted === 0, JSON.stringify(ink));

const shared = JSON.parse(await ev(A.sessionId, `(() => { const bs = [...document.querySelectorAll('hg-button')].map(e => e.shadowRoot.adoptedStyleSheets[0]);
  return JSON.stringify({ n: bs.length, same: bs.every(x => x && x === bs[0]), secInShadow: [...bs[0].cssRules].some(r => /secondary|reverse/.test(r.cssText)) }); })()`));
claim('⑤', 'variant 不進 shadow：所有 hg-button 共用同一張 adopted 表、表內沒有 secondary 選擇器', shared.n >= 3 && shared.same && !shared.secInShadow, JSON.stringify(shared));

const ac = JSON.parse(await ev(A.sessionId, `JSON.stringify({ a: __cs(__p('action','anchor')), i: __cs(__p('action','icon')), ri: __cs(__p('action-reverse','icon')), ra: __cs(__p('action-reverse','anchor')), l: __cs(__p('link','anchor')), ic: __cs(__q('icon')) })`));
claim('⑥', 'link-action＝原站實測：粗體藍字 ＋ 24px 圓形 #005EA2 icon；reverse 白字＋白圓；hub 徽章 40px #3F57A6',
  ac.a.color === 'rgb(0, 94, 162)' && ac.a.fw === '700' && ac.i.w === 24 && ac.i.r === '50%' && ac.i.bg === 'rgb(0, 94, 162)' &&
  ac.ra.color === 'rgb(255, 255, 255)' && ac.ri.bg === 'rgb(255, 255, 255)' && ac.ic.w === 40 && ac.ic.bg === 'rgb(63, 87, 166)' && ac.l.td === 'underline',
  JSON.stringify({ a: ac.a.color, i: [ac.i.w, ac.i.bg], ra: ac.ra.color, ic: [ac.ic.w, ac.ic.bg] }));

/* ⑦ 🔴 本份紅線：閘門關著時位置已經留好 —— ?nodefine 與已升級頁，每個宿主的盒子 Δ ≤ 2px */
const boxUp = JSON.parse(await ev(A.sessionId, `__boxes()`));
const B = await open(`${BASE}/examples/ui-kit.html?nodefine`);
await ev(B.sessionId, HELP);
const boxGate = JSON.parse(await ev(B.sessionId, `__boxes()`));
{ let worst = { d: 0 }; let hidden = 0;
  boxGate.forEach((g, i) => { const u = boxUp[i]; if (g.vis === 'hidden') hidden++;
    const d = Math.max(Math.abs(g.w - u.w), Math.abs(g.h - u.h), Math.abs(g.y - u.y)); if (d > worst.d) worst = { d, t: u.t, gate: [g.w, g.h, g.y].map(Math.round), up: [u.w, u.h, u.y].map(Math.round) }; });
  if (process.env.V) boxGate.forEach((g, i) => { const u = boxUp[i]; const a = [g.w, g.h, g.y].map(Math.round), c = [u.w, u.h, u.y].map(Math.round); if (a.join() !== c.join()) console.log('   ⑦', u.t, a, '→', c); });
  claim('⑦', '閘門關著（未升級）時每個宿主都 hidden，且盒子與升級後 Δ ≤ 2px（寬／高／y）', hidden === boxGate.length && boxGate.length === boxUp.length && worst.d <= 2,
    `hidden ${hidden}/${boxGate.length}，最大差 ${worst.d.toFixed(1)}px ${worst.t || ''} ${worst.gate ? JSON.stringify(worst.gate) + '→' + JSON.stringify(worst.up) : ''}`); }

/* ⑧ JS 檔壞掉 ⇒ 閘門自動打開，頁面不會永遠隱形；JS 被關掉 ⇒ 根本沒有閘門 */
const C = await open(`${BASE}/examples/ui-kit.html?failfast`);
await ev(C.sessionId, HELP);
const opened = await waitFor(C.sessionId, `!document.documentElement.classList.contains('hg-gate')`, 2000);
const failVis = JSON.parse(await ev(C.sessionId, `JSON.stringify([...document.querySelectorAll('hg-button')].map(e => [getComputedStyle(e).visibility, Math.round(e.getBoundingClientRect().width)]))`));
const D = await open(`${BASE}/examples/ui-kit.html?nogate&nodefine`);
await ev(D.sessionId, HELP);
const noJs = JSON.parse(await ev(D.sessionId, `JSON.stringify({ vis: getComputedStyle(__q('btn-primary')).visibility, txt: getComputedStyle(__q('btn-primary'),'::before').content, bg: getComputedStyle(__q('btn-primary'),'::before').backgroundColor })`));
claim('⑧', '元件沒註冊 ⇒ 閘門逾時自動打開、佔位可見且有寬度；沒有閘門的頁面佔位直接可見並帶屬性文字',
  opened && failVis.every(([v, w]) => v === 'visible' && w > 40) && noJs.vis === 'visible' && noJs.txt === '"Create account"' && noJs.bg === 'rgb(0, 94, 162)',
  `opened=${opened} ${JSON.stringify(failVis)} noJs=${JSON.stringify(noJs)}`);

/* ⑨ ::part 只改得到開放的部位 */
const part = JSON.parse(await ev(A.sessionId, `(() => { const s = document.createElement('style'); s.textContent = 'hg-link-action .text{color:rgb(255,0,255)} hg-link-action::part(text){color:rgb(255,0,255)} hg-button::part(button){letter-spacing:3px}'; document.head.append(s);
  const r = { text: getComputedStyle(__p('action','anchor').querySelector('.text')).color, ls: getComputedStyle(__p('btn-primary','button')).letterSpacing }; s.remove(); return JSON.stringify(r); })()`));
claim('⑨', '縫以外改不到：.text 沒開 part，外部 .text／::part(text) 都無效；::part(button) 有效', part.text === 'rgb(0, 94, 162)' && part.ls === '3px', JSON.stringify(part));

/* ⑩ 焦點環：原站 #FACE00 2px */
await ev(A.sessionId, `__p('btn-primary','button').focus({focusVisible:true}); 1`);
await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Shift' }, A.sessionId); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Shift' }, A.sessionId);
const fo = JSON.parse(await ev(A.sessionId, `(() => { const c = getComputedStyle(__p('btn-primary','button')); return JSON.stringify({ fv: __p('btn-primary','button').matches(':focus-visible'), o: c.outlineStyle + ' ' + c.outlineWidth + ' ' + c.outlineColor, off: c.outlineOffset }); })()`));
claim('⑩', '鍵盤焦點落在 shadow 內的 button，畫 #FACE00 2px 外框', fo.fv && fo.o === 'solid 2px rgb(250, 206, 0)', JSON.stringify(fo));

const fonts = JSON.parse(await ev(A.sessionId, `JSON.stringify([...document.fonts].filter(f => f.family.replace(/["']/g,'') === 'Public Sans').map(f => f.status))`));
claim('⑪', '內嵌 Public Sans 有載到（document.fonts status=loaded）', fonts.includes('loaded'), JSON.stringify(fonts));

/* ⑫ 390 寬不溢出 */
const N = await open(`${BASE}/examples/ui-kit.html`, 390, 844);
const nw = JSON.parse(await ev(N.sessionId, `JSON.stringify({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth })`));
claim('⑫', '390 寬不溢出', nw.sw <= nw.cw, JSON.stringify(nw));

/* ⑬ 對比：量「使用者看到的字」對它實際所在的底 */
const lum = (rgb) => { const [r, g, b2] = rgb.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number).map(v => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b2; };
const cr = (a, c) => { const [x, y] = [lum(a), lum(c)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const pairs = JSON.parse(await ev(A.sessionId, `(() => { const bgOf = (el) => { for (let e = el; e; e = e.parentElement || (e.getRootNode() && e.getRootNode().host)) { const c = getComputedStyle(e).backgroundColor; if (!/rgba\\(0, 0, 0, 0\\)/.test(c)) return c; } return 'rgb(255, 255, 255)'; };
  const out = []; for (const h of document.querySelectorAll('hg-button,hg-link,hg-link-action')) { const t = h.shadowRoot.querySelector('[part=button],[part=anchor] .text,[part=anchor]'); out.push([h.tagName.toLowerCase() + ' ' + (h.getAttribute('text')||'').slice(0,14), getComputedStyle(t).color, bgOf(t)]); } return JSON.stringify(out); })()`));
const crs = pairs.map(([n, f, bg]) => [n, cr(f, bg)]);
const low = crs.filter(([, v]) => v < 4.5);
claim('⑬', '每個元件的字（shadow 內）對它實際所在底色 ≥ 4.5（底色沿 shadow→宿主→light DOM 找）', crs.length >= 15 && low.length === 0,
  `${crs.length} 個，最低 ${crs.reduce((m, x) => x[1] < m[1] ? x : m)[0]} ${Math.min(...crs.map(x => x[1])).toFixed(2)}${low.length ? ' 低：' + JSON.stringify(low) : ''}`);

/* ⑭ forced-colors：按鈕有實線邊界 */
const F = await open(`${BASE}/examples/ui-kit.html`);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] }, F.sessionId);
await new Promise(r => setTimeout(r, 400));
await ev(F.sessionId, HELP);
const fc = JSON.parse(await ev(F.sessionId, `JSON.stringify({ m: matchMedia('(forced-colors: active)').matches, b: ['btn-primary','btn-secondary'].map(s => { const c = getComputedStyle(__p(s,'button')); return c.borderTopStyle + ' ' + c.borderTopWidth; }) })`));
claim('⑭', 'forced-colors：primary／secondary 按鈕的 part 都有實線邊界', fc.m && fc.b.every(x => /^solid [1-9]/.test(x)), JSON.stringify(fc));

const red = results.filter(r => !r.ok);
console.log(`\n${results.length - red.length}/${results.length}${red.length ? '  紅：' + red.map(r => r.n).join(' ') : ''}`);
sock.close(); kill();
process.exit(red.length ? 1 : 0);
