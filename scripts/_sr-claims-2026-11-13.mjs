#!/usr/bin/env node
/* _sr-claims-2026-11-13.mjs — seam-rank 主張驗證（真瀏覽器，開 bundles/<b>/examples/ui-kit.html）
 *
 * 每條主張量「壞掉長什麼樣」（G-210⑤），並且至少一條量終點位置／像素（G-211④）。
 *   ① 全域八階 computed 等於原站 $zindex-levels（1000…1070，每階 +10），且段一 1～5、空檔 ≥ 995
 *   ② 元件 CSS（components/layout.css）沒有 z-index 數字字面值（0／auto 以外）—— 紅線 1
 *   ③ input-group：按鈕平時 z = --sr-z-selected、輸入框 auto；focus 輸入框後 z = --sr-z-focus ＞ 按鈕
 *   ④ 像素：focus 輸入框時，ring 的右段（按鈕框內 +1px）是 ring 色；拿掉段一 token 時那一點變回按鈕框色（反事實）
 *   ⑤ 共用框線：每組相鄰元件 margin-inline-start ＝ −border-w（實際重疊 1px）
 *   ⑥ btn-group：hover／pressed／focus 的 z 嚴格遞增（forcePseudoState）
 *   ⑦ 例頁「放大看接縫」左欄：pager 目前頁與 invalid 輸入框的 computed z 是 token 值；右欄是 auto（兩欄真的不同）
 *   ⑧ 像素：左欄 invalid 輸入框右緣中點是紅框色、右欄同一點不是（是鄰居的灰框）
 *   ⑨ 浮層：打開的選單 z = --sr-z-menu，elementFromPoint 在選單與下排元件重疊處拿到選單（不是下排元件）
 *   ⑩ 紅線 3：所有元件容器（.sr-ig/.sr-bg/.sr-pager/.sr-dd）isolation 非 isolate、z-index auto
 *   ⑪ 紅線 4：每個吃段一 token 的元素 position 非 static（否則 z-index 無效）
 *   ⑫ toast z = --sr-z-toast 且是所有元素裡最高；sticky z = --sr-z-sticky
 *   ⑬ 元件 JS 輸出不帶 style 的 z-index（字串層，PROBE 全部元件）
 *   ⑭ 實心鈕白字對比 ≥ 4.5（偏離 #1 的理由要成立）
 * 最後一行輸出 REDS=,n,n,（負向控制只讀這行，G-208）
 * 用法：node scripts/_sr-claims-2026-11-13.mjs [bundle]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = process.argv[2] || 'seam-rank';
const BD = path.join(ROOT, 'bundles', B);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-src-'));
let server;
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,1000', '--hide-scrollbars', '--force-device-scale-factor=1'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { server && server.close(); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const results = [];
const claim = (n, ok, msg) => { results.push({ n, ok }); console.log(`${ok ? '✓' : '✗'} ${'①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭'[n - 1]} ${msg}`); };

/* ⑬ 字串層：不需要瀏覽器 */
{
  const SR = createRequire(import.meta.url)(path.join(BD, 'components/components.bundle.js'));
  const outs = [SR.InputGroup({ prefix: 'a', action: 'b', state: 'invalid' }), SR.ButtonGroup({ pressed: 1 }), SR.Pager({ current: 2 }), SR.Dropdown({ open: true }), SR.Toast({ open: true }), SR.Ladder()].join('');
  const bad = outs.match(/style="[^"]*z-index[^"]*"/g) || [];
  claim(13, bad.length === 0, `元件輸出 inline z-index：${bad.length} 處`);
}
/* ② 字串層 */
{
  const css = readFileSync(path.join(BD, 'components/layout.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const lit = (css.match(/z-index\s*:\s*-?\d+/g) || []).filter(x => !/:\s*0$/.test(x));
  claim(2, lit.length === 0, `元件 CSS z-index 數字字面值：${lit.length} 處 ${lit.slice(0, 3).join(' ')}`);
}

server = http.createServer((req, res) => {
  const p = path.join(BD, decodeURIComponent(req.url.split('?')[0]));
  if (!p.startsWith(BD)) { res.writeHead(403); return res.end(); }
  try { const b = readFileSync(p); const ext = path.extname(p); res.writeHead(200, { 'content-type': { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' }[ext] || 'application/octet-stream' }); res.end(b); }
  catch { res.writeHead(404); res.end(); }
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const HTTP = server.address().port;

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
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result?.result?.value; };
/* 像素：整個視窗截一張，回傳多個點的 RGB（視窗座標）*/
async function pxs(points) {
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const b64 = shot.result.data;
  return ev(`new Promise(r => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0);
    r(${JSON.stringify(points)}.map(([x, y]) => [...g.getImageData(Math.floor(x), Math.floor(y), 1, 1).data].slice(0, 3))); }; i.src = 'data:image/png;base64,${b64}'; })`);
}
/* 🔴 第一版讀 ctx.fillStyle 字串再拆數字 —— Chrome 157 對 oklch 色回 "oklch(0.76 0.012 245)"，拆出來是 L/C/h 不是 RGB（G-210③ 同型）
   ⇒ 改成畫一個像素、讀 getImageData（與截圖同一個色彩空間）*/
const toRGB = `(c => { const k = document.createElement('canvas'); k.width = k.height = 1; const g = k.getContext('2d'); g.fillStyle = '#000'; g.fillStyle = c; g.fillRect(0, 0, 1, 1); return [...g.getImageData(0, 0, 1, 1).data].slice(0, 3); })`;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

await send('Page.enable'); await send('Runtime.enable'); await send('DOM.enable'); await send('CSS.enable');
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Page.navigate', { url: `http://127.0.0.1:${HTTP}/examples/ui-kit.html` });
await sleep(1500);

const T = await ev(`(() => { const cs = getComputedStyle(document.documentElement); const g = n => cs.getPropertyValue('--sr-z-' + n).trim();
  return Object.fromEntries(['under','rest','hover','selected','valid','invalid','focus','menu','sticky','fixed','drawer','dialog','popover','tooltip','toast'].map(n => [n, g(n)])); })()`);
/* ① */
{
  const want = { menu: 1000, sticky: 1010, fixed: 1020, drawer: 1030, dialog: 1040, popover: 1050, tooltip: 1060, toast: 1070 };
  const bad2 = Object.entries(want).filter(([k, v]) => +T[k] !== v);
  const s1 = ['rest', 'hover', 'selected', 'valid', 'invalid', 'focus'].map(k => +T[k]);
  const inc = s1.every((v, i) => i === 0 || v > s1[i - 1]);
  const gap = +T.menu - +T.focus;
  claim(1, bad2.length === 0 && inc && gap >= 995, `段二 ${bad2.length ? '錯 ' + bad2.map(([k]) => k).join(',') : '8/8 對'}；段一 ${s1.join('<')} ${inc ? '遞增' : '🔴非遞增'}；空檔 ${gap}`);
}

/* ③ ④ input-group（第一組：@ | input | 查詢） */
await ev(`(() => { window.__g = document.querySelector('.kit .row .col .sr-ig'); window.__in = __g.querySelector('.sr-control'); window.__bt = __g.querySelector('.sr-btn'); __g.scrollIntoView({ block: 'center' }); return true; })()`);
await sleep(200);
const igRest = await ev(`({ inZ: getComputedStyle(__in).zIndex, btZ: getComputedStyle(__bt).zIndex })`);
await ev(`__in.focus({ preventScroll: true }); true`); await sleep(250);
const igFoc = await ev(`(() => { const a = __in.getBoundingClientRect(), b = __bt.getBoundingClientRect(), ca = getComputedStyle(__in);
  return { inZ: ca.zIndex, btZ: getComputedStyle(__bt).zIndex, ring: ${toRGB}(ca.outlineColor), btBorder: ${toRGB}(getComputedStyle(__bt).borderLeftColor), x: b.left + 0.5, y: (a.top + a.bottom) / 2, focused: document.activeElement === __in }; })()`);
claim(3, igRest.btZ === T.selected && igRest.inZ === 'auto' && igFoc.focused && igFoc.inZ === T.focus && +igFoc.inZ > +igFoc.btZ,
  `平時 按鈕 z ${igRest.btZ}／輸入框 ${igRest.inZ}；focus 後 輸入框 ${igFoc.inZ} ＞ 按鈕 ${igFoc.btZ}`);
const [pOn] = await pxs([[igFoc.x, igFoc.y]]);
await ev(`(() => { const s = document.createElement('style'); s.id = '__noz'; s.textContent = ':root { --sr-z-focus: auto !important; --sr-z-selected: auto !important; }'; document.head.append(s); return true; })()`);
await sleep(150);
const [pOff] = await pxs([[igFoc.x, igFoc.y]]);
await ev(`document.getElementById('__noz').remove(); __in.blur(); true`);
claim(4, dist(pOn, igFoc.ring) < 40 && dist(pOff, igFoc.ring) > 60,
  `ring 右段（按鈕左框那 1px）有 token ${pOn} 距 ring ${dist(pOn, igFoc.ring).toFixed(0)}；拿掉 token ${pOff} 距 ring ${dist(pOff, igFoc.ring).toFixed(0)}（按鈕框 ${igFoc.btBorder}）`);

/* ⑤ 共用框線 */
{
  const r = await ev(`(() => { const out = []; for (const g of document.querySelectorAll('.sr-ig, .sr-bg, .sr-pager')) { if (g.closest('.zoom')) continue;  /* 放大區 scale(2.2)，rect 是放大後的 */ const k = g.matches('.sr-pager') ? [...g.querySelectorAll('.sr-pager__link')] : [...g.children];
    for (let i = 1; i < k.length; i++) { const a = k[i - 1].getBoundingClientRect(), b = k[i].getBoundingClientRect(); if (Math.abs(a.top - b.top) > 2) continue; out.push(+(a.right - b.left).toFixed(2)); } } return out; })()`);
  const bad = r.filter(v => Math.abs(v - 1) > 0.05);
  claim(5, r.length >= 12 && bad.length === 0, `相鄰接縫 ${r.length} 處，重疊量≠1px 的 ${bad.length} 處 ${bad.slice(0, 4).join(' ')}`);
}

/* ⑥ btn-group 狀態遞增（outline 組第 3 顆：未 pressed）*/
{
  const doc = await send('DOM.getDocument', { depth: -1 });
  const q = await send('DOM.querySelectorAll', { nodeId: doc.result.root.nodeId, selector: '.sr-bg--outline > .sr-btn' });
  const nid = q.result.nodeIds[2];
  const zOf = async st => { await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: st }); await sleep(80); return ev(`getComputedStyle(document.querySelectorAll('.sr-bg--outline > .sr-btn')[2]).zIndex`); };
  const zr = await zOf([]), zh = await zOf(['hover']), zf = await zOf(['focus-visible']);
  await send('CSS.forcePseudoState', { nodeId: nid, forcedPseudoClasses: [] });
  const zp = await ev(`(() => { const b = document.querySelectorAll('.sr-bg--outline > .sr-btn')[1]; return getComputedStyle(b).zIndex; })()`);   // 第 2 顆是 pressed
  const seq = [zr === 'auto' ? 0 : +zr, +zh, +zp, +zf];
  claim(6, seq.every((v, i) => i === 0 || v > seq[i - 1]), `rest ${zr} < hover ${zh} < pressed ${zp} < focus ${zf}`);
}

/* ⑦ ⑧ 放大看接縫 */
{
  await ev(`document.getElementById('zoom-on').scrollIntoView({ block: 'center' }); true`); await sleep(200);
  const z = await ev(`(() => { const f = id => { const r = document.getElementById(id); const cur = r.querySelector('[aria-current=page]'); const inv = r.querySelector('.sr-control.is-invalid'); const bt = inv.parentElement.querySelector('.sr-btn');
      const a = inv.getBoundingClientRect(); return { cur: getComputedStyle(cur).zIndex, inv: getComputedStyle(inv).zIndex, red: ${toRGB}(getComputedStyle(inv).borderRightColor), grey: ${toRGB}(getComputedStyle(bt).borderLeftColor), x: a.right - 1.5, y: (a.top + a.bottom) / 2 }; };
    return { on: f('zoom-on'), off: f('zoom-off') }; })()`);
  claim(7, z.on.cur === T.focus && z.on.inv === T.invalid && z.off.cur === 'auto' && z.off.inv === 'auto', `左欄 目前頁 ${z.on.cur}／invalid ${z.on.inv}；右欄 ${z.off.cur}／${z.off.inv}`);
  const [pa, pb] = await pxs([[z.on.x, z.on.y], [z.off.x, z.off.y]]);
  claim(8, dist(pa, z.on.red) < dist(pa, z.on.grey) && dist(pb, z.off.grey) < dist(pb, z.off.red),
    `右緣中點 左欄 ${pa}（近紅 ${dist(pa, z.on.red).toFixed(0)}／近灰 ${dist(pa, z.on.grey).toFixed(0)}）右欄 ${pb}（近紅 ${dist(pb, z.off.red).toFixed(0)}／近灰 ${dist(pb, z.off.grey).toFixed(0)}）`);
}

/* ⑨ 浮層蓋過下排：讓下排輸入框 focus（z 5）且第一顆 pressed（z 2），在重疊處 elementFromPoint */
{
  await ev(`document.querySelector('.sr-dd').scrollIntoView({ block: 'start' }); window.scrollBy(0, -80); true`); await sleep(200);
  /* 🔴 例頁上 pressed 那顆（靠右對齊）在選單外面 —— 為了讓「選單贏 pressed」真的被量到，量測時把被蓋住的第一顆設成 pressed */
  const r = await ev(`(() => { const m = document.querySelector('.sr-dd .sr-menu'); const col = m.closest('.col'); const bg = col.querySelector('.sr-bg'); const ig = col.querySelector('.sr-ig .sr-control'); ig.focus({ preventScroll: true });
    [...bg.children].forEach((b, i) => b.setAttribute('aria-pressed', i === 0 ? 'true' : 'false'));
    const mr = m.getBoundingClientRect(); const hits = []; const zs = []; let over = 0;
    for (const el of [...bg.children, ig]) { const r = el.getBoundingClientRect(); const x0 = Math.max(r.left, mr.left) + 2, x1 = Math.min(r.right, mr.right) - 2, y0 = Math.max(r.top, mr.top) + 2, y1 = Math.min(r.bottom, mr.bottom) - 2;
      if (x1 <= x0 || y1 <= y0) continue; over++; zs.push(getComputedStyle(el).zIndex); const h = document.elementFromPoint((x0 + x1) / 2, (y0 + y1) / 2); hits.push(m.contains(h) ? 'menu' : (h.className || h.tagName)); }
    return { z: getComputedStyle(m).zIndex, over, hits, zs }; })()`);
  claim(9, r.z === T.menu && r.over >= 2 && r.zs.includes(T.selected) && r.zs.includes(T.focus) && r.hits.every(h => h === 'menu'), `選單 z ${r.z}；與下排重疊 ${r.over} 處（被蓋住的 z：${r.zs.join(',')}），命中 ${r.hits.join(',')}`);
}

/* ⑩ ⑪ */
{
  const r = await ev(`(() => { const box = [...document.querySelectorAll('.sr-ig, .sr-bg, .sr-pager, .sr-dd, nav')].filter(e => e.closest('.kit'));
    const badBox = box.filter(e => { const c = getComputedStyle(e); return c.isolation === 'isolate' || c.zIndex !== 'auto' || +c.opacity < 1 || c.transform !== 'none' || c.filter !== 'none' || c.contain.includes('paint') || c.willChange !== 'auto'; }).map(e => e.className || e.tagName);
    const tok = [...document.querySelectorAll('.sr-ig > *, .sr-bg > .sr-btn, .sr-pager__link')]; const st = tok.filter(e => getComputedStyle(e).position === 'static').map(e => e.className);
    return { n: box.length, badBox, nt: tok.length, st }; })()`);
  claim(10, r.n >= 8 && r.badBox.length === 0, `元件容器 ${r.n} 個，開了堆疊脈絡的 ${r.badBox.length} 個 ${r.badBox.slice(0, 3).join(' ')}`);
  claim(11, r.nt >= 20 && r.st.length === 0, `吃段一 token 的元素 ${r.nt} 個，position static 的 ${r.st.length} 個 ${r.st.slice(0, 3).join(' ')}`);
}

/* ⑫ */
{
  const r = await ev(`(() => { const t = document.querySelector('.sr-toast'), s = document.querySelector('.sr-sticky'); let max = 0, who = '';
    for (const e of document.querySelectorAll('body *')) { if (e === t) continue; const z = parseInt(getComputedStyle(e).zIndex, 10); if (!isNaN(z) && z >= max) { max = z; who = e.className; } }
    return { t: getComputedStyle(t).zIndex, s: getComputedStyle(s).zIndex, max, who }; })()`);
  claim(12, r.t === T.toast && r.s === T.sticky && +r.t > r.max, `toast z ${r.t}（其餘最高 ${r.max} ${r.who}）；sticky z ${r.s}`);
}

/* ⑭ 實心鈕對比 */
{
  const r = await ev(`(() => { const b = document.querySelector('.sr-btn--solid'); const lum = c => { const v = c.map(x => { x /= 255; return x <= .04045 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const f = ${toRGB}(getComputedStyle(b).color), g = ${toRGB}(getComputedStyle(b).backgroundColor); const a = lum(f), c = lum(g); return { f, g, cr: (Math.max(a, c) + .05) / (Math.min(a, c) + .05) }; })()`);
  claim(14, r.cr >= 4.5, `實心鈕 ${r.f} on ${r.g} 對比 ${r.cr.toFixed(2)}`);
}

const reds = results.filter(r => !r.ok).map(r => r.n).sort((a, b) => a - b);
console.log(`\n${results.length - reds.length}/${results.length}`);
console.log(`REDS=,${reds.join(',')}${reds.length ? ',' : ''}`);
sock.close(); kill(); process.exit(0);
