#!/usr/bin/env node
/* _fs-orig-2026-12-01.mjs — 原站 ashgrove.bdgr-demo.co.uk（Badger Commerce，Atelier on Nova）取景量測（focal-framed 第 2 份 ashgrove-focal 的依據）
 *
 * 原站焦點＝兩個 class：nova-focal-x-NN nova-focal-y-NN（NN = 0,5,…,100；bdgr.css 42 條一行規則設 --focal-x／--focal-y），
 *   讀取端：<img> 的 object-position 與 hero 背景圖的 background-position 都讀 var(--focal-x,50%) var(--focal-y,50%)。
 * 每個寬度量：
 *   A. 每張 object-fit:cover 的可見 <img>：cls、框 w×h、原圖比、computed object-position、焦點 class（自己或祖先）、--focal-x/-y computed
 *   B. 每個 background-size:cover 且有 background-image:url() 的元素（hero）：同上，原圖尺寸用 new Image() 讀
 *   fx,fy = 焦點 class 指的那一點落在框內的位置（0～1）；cx,cy = 假如改成 50% 50%，同一點落在框的哪裡（<0 或 >1 ＝裁出框外）
 *   carousel：每張 slide 都量（不只可見的那張；切換用 scrollLeft／class 都不碰，直接量 rect）
 * 另外：數 bdgr.css 的 .nova-focal-* 規則條數與讀取端（由 document.styleSheets 數，不寫死）
 * 輸出 captures/ashgrove-focal/_fs-orig.json
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const URL0 = process.argv[2] || 'https://api.example.com/';
const OUT = process.argv[3] || 'captures/ashgrove-focal/_fs-orig.json';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-fso-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: URL0 });
await sleep(7000);
// G-228：先確認捲動根（app shell 就捲那個容器）
const ROOT = `(() => { const h = getComputedStyle(document.documentElement).overflowY, b = getComputedStyle(document.body).overflowY; return { html: h, body: b, docH: document.documentElement.scrollHeight }; })()`;
const SCROLL = `(async () => { const w = document.scrollingElement; for (let y = 0; y < w.scrollHeight; y += 500) { w.scrollTop = y; await new Promise(r => setTimeout(r, 150)); } w.scrollTop = 0; document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager'); await new Promise(r => setTimeout(r, 1500)); return w.scrollHeight; })()`;
const RULES = String.raw`(() => {
  let cls = 0, readers = [], blocked = 0; const steps = new Set();
  const walk = rules => { for (const r of rules) { if (r.cssRules && !r.selectorText) { walk(r.cssRules); continue; } const t = r.cssText || '';
    const m = (r.selectorText || '').match(/^\.nova-focal-([xy])-(\d+)$/); if (m) { cls++; steps.add(m[1] + m[2]); continue; }
    if (/var\(--focal-x/.test(t)) readers.push(t.slice(0, 220)); if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  return { focalClassRules: cls, steps: [...steps].sort(), readers, blocked };
})()`;
const MEASURE = String.raw`(async () => {
  const pct = (s, i) => { const p = s.split(' ')[i]; return p && p.endsWith('%') ? parseFloat(p) / 100 : (p === 'left' || p === 'top') ? 0 : (p === 'right' || p === 'bottom') ? 1 : 0.5; };
  const focalOf = el => { const h = el.closest('[class*="nova-focal-"]'); if (!h) return null; const x = (h.className.match(/nova-focal-x-(\d+)/) || [])[1], y = (h.className.match(/nova-focal-y-(\d+)/) || [])[1]; return { on: h === el ? 'self' : h.tagName.toLowerCase() + '.' + h.className.split(/\s+/)[0], x: x == null ? null : +x, y: y == null ? null : +y }; };
  const land = (fxI, fyI, nw, nh, W, H, px, py) => { const s = Math.max(W / nw, H / nh), ow = nw * s - W, oh = nh * s - H; return [(fxI * nw * s - ow * px) / W, (fyI * nh * s - oh * py) / H]; };
  const row = (el, kind, nw, nh, pos) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); const f = focalOf(el);
    const fxI = f && f.x != null ? f.x / 100 : 0.5, fyI = f && f.y != null ? f.y / 100 : 0.5;
    const [fx, fy] = land(fxI, fyI, nw, nh, r.width, r.height, pct(pos, 0), pct(pos, 1));
    const [cx, cy] = land(fxI, fyI, nw, nh, r.width, r.height, 0.5, 0.5);
    return { kind, cls: (el.className || '').toString().trim().split(/\s+/).filter(c => !c.startsWith('nova-focal')).slice(0, 3).join('.'), focal: f,
      fxVar: cs.getPropertyValue('--focal-x').trim(), fyVar: cs.getPropertyValue('--focal-y').trim(),
      w: Math.round(r.width), h: Math.round(r.height), ar: +(r.width / r.height).toFixed(3), nat: +(nw / nh).toFixed(3), pos, aspect: cs.aspectRatio, parentAspect: getComputedStyle(el.parentElement).aspectRatio,
      fx: +fx.toFixed(3), fy: +fy.toFixed(3), cx: +cx.toFixed(3), cy: +cy.toFixed(3), top: Math.round(r.top + scrollY) }; };
  const out = [];
  for (const el of document.querySelectorAll('img')) { const cs = getComputedStyle(el); if (cs.objectFit !== 'cover') continue; const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue; if (!el.naturalWidth) { out.push({ kind: 'img', cls: el.className, err: 'naturalWidth 0' }); continue; } out.push(row(el, 'img', el.naturalWidth, el.naturalHeight, cs.objectPosition)); }
  for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.backgroundSize !== 'cover') continue; const m = cs.backgroundImage.match(/url\("?([^")]+)"?\)/); if (!m) continue; const r = el.getBoundingClientRect(); if (r.width < 20 || r.height < 20) continue;
    const im = new Image(); im.src = m[1]; try { await im.decode(); } catch {} if (!im.naturalWidth) { out.push({ kind: 'bg', cls: el.className, err: 'bg natural 0' }); continue; }
    out.push(row(el, 'bg', im.naturalWidth, im.naturalHeight, cs.backgroundPosition)); }
  return out;
})()`;
const out = { url: URL0, at: new Date().toISOString(), root: await ev(ROOT), rules: await ev(RULES), widths: {} };
console.log('root', JSON.stringify(out.root), '｜ focal class rules', out.rules.focalClassRules, 'steps', out.rules.steps.length, 'blocked', out.rules.blocked);
for (const r of out.rules.readers) console.log('   reader:', r);
for (const [w, h, mobile] of [[1440, 900, false], [1280, 800, false], [1024, 768, false], [768, 1024, false], [767, 900, false], [390, 844, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await sleep(1200);
  const sh = await ev(SCROLL);
  const rows = await ev(MEASURE);
  out.widths[w] = { h, scrollH: sh, rows };
  console.log(`== ${w}×${h} scrollH=${sh} rows=${rows.length}`);
  for (const i of rows) {
    if (i.err) { console.log(`   ${i.kind} ${i.cls} ✗ ${i.err}`); continue; }
    if (!i.focal && Math.abs(i.ar / i.nat - 1) < 0.08) continue;
    const f = i.focal ? `x${i.focal.x}/y${i.focal.y}@${i.focal.on}` : '—';
    console.log(`   ${i.kind.padEnd(3)} ${i.cls.slice(0, 40).padEnd(40)} ${String(i.w + '×' + i.h).padEnd(10)} ar=${i.ar} nat=${i.nat} pos=${i.pos.padEnd(12)} focal=${f.padEnd(22)} 落點 (${i.fx},${i.fy}) 置中時 (${i.cx},${i.cy}) y@${i.top}`);
  }
}
writeFileSync(OUT, JSON.stringify(out, null, 1));
kill(); process.exit(0);
