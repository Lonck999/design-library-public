#!/usr/bin/env node
/* _hair-live-2026-11-17.mjs — 新分類候選實測：次像素髮絲線（0.5px 邊框／resolution media）在頁面上是不是有規則的設計手法。
 *
 * 承 _gap-2026-11-13.sh CE 組：0.5px 邊框 b=0／c=62、@media resolution b=0／c=93（11-17 重跑同值）。
 * 量（deviceScaleFactor=2 與 1 各一輪，同一批元素）：
 *   HIT    可見元素任一邊 computed border-width 介於 0 與 1px（不含）的數量
 *   🔴 DPR 用 Chrome 啟動旗標 --force-device-scale-factor（環境變數 DSF，預設 2）。
 *      2026-11-17 實測：CDP Emulation.setDeviceMetricsOverride 的 deviceScaleFactor **不影響**邊框進位 ——
 *      設 2 時 .5px 邊框 computed 仍是 1px、版面高也多 1px；只有啟動旗標會讓 computed 變 0.5px。
 *      要看 DPR1 的退路就 DSF=1 再跑一次。
 *   SH     box-shadow 含 0.5px（或 <1px）擴張／位移的可見元素
 *   SCL    1px 高／寬的偽元素或元素帶 transform scale(…0.5) 的（舊式髮絲線 hack）
 *   VAR    樣式表裡 border 寬值含 var( 且變數解析 <1px 的規則數
 *   MQ     樣式表 @media 條件含 resolution／device-pixel-ratio 的規則數與範例
 * ⚠ 盲區：shadow DOM／iframe 不數；只量 1280 寬首屏後半捲一次的 DOM；hover 才出現的量不到。
 * 用法：node scripts/_hair-live-2026-11-17.mjs <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ts-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--force-device-scale-factor=' + (process.env.DSF || '2'), '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); setTimeout(() => { if (pend.has(i)) { pend.delete(i); r({ result: { timeout: method } }); } }, 20000); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const SCAN = `(() => {
  let mqN = 0, rule05 = 0, blocked = 0; const mqEx = [], ruleEx = [];
  const walk = (rules, cond) => { for (const r of rules) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules, cond); } catch { blocked++; } }
      let c = cond;
      if (r.media && r.conditionText !== undefined) { c = r.conditionText; if (/resolution|pixel-ratio/.test(c)) { mqN++; if (mqEx.length < 4) mqEx.push(c.slice(0,60) + ' → ' + [...(r.cssRules||[])].slice(0,1).map(x => (x.cssText||'').slice(0,70)).join('')); } }
      if (r.style) { const t = r.style.cssText; if (/(^|[\\s:;(,])0?\\.5px/.test(t) && /border|box-shadow|outline/.test(t)) { rule05++; if (ruleEx.length < 5) ruleEx.push((r.selectorText||'').slice(0,40) + ' { ' + (t.match(/[a-z-]*(border|shadow|outline)[a-z-]*:[^;]*0?\\.5px[^;]*/)||[''])[0].slice(0,70)); } }
      if (r.cssRules) walk(r.cssRules, c);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, ''); } catch { blocked++; } }
  const hits = [], sh = [], scl = [];
  let i = 0;
  for (const el of document.querySelectorAll('body *')) {
    i++;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
    const sides = ['Top','Right','Bottom','Left'].filter(s => { const w = parseFloat(cs['border'+s+'Width']); return w > 0 && w < 1 && cs['border'+s+'Style'] !== 'none'; });
    if (sides.length) { el.dataset.hairProbe = String(i); hits.push({ i, tag: el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(/\\s+/)[0].slice(0,28) : ''), sides: sides.join(''), w: cs['border'+sides[0]+'Width'], col: cs['border'+sides[0]+'Color'] }); }
    if (/(^|\\s)0?\\.5px/.test(cs.boxShadow)) sh.push(el.tagName.toLowerCase() + (typeof el.className === 'string' && el.className ? '.' + el.className.split(/\\s+/)[0].slice(0,24) : '') + ' ' + cs.boxShadow.slice(0,60));
    for (const pe of ['::before','::after']) { const p = getComputedStyle(el, pe); if (p.content === 'none') continue; if (/matrix\\(1, 0, 0, 0\\.5|matrix\\(0\\.5, 0, 0, 1/.test(p.transform) && (parseFloat(p.height) <= 1 || parseFloat(p.width) <= 1)) scl.push(el.tagName.toLowerCase() + pe + ' ' + p.transform); }
  }
  return { title: document.title.slice(0, 50), hit: hits.length, sh: sh.length, scl: scl.length, mqN, rule05, blocked, mqEx, ruleEx, ex: hits.slice(0, 8), shEx: sh.slice(0,3), sclEx: scl.slice(0,3) };
})()`;
const D1 = `(() => [...document.querySelectorAll('[data-hair-probe]')].slice(0, 400).map(el => { const cs = getComputedStyle(el); return ['Top','Right','Bottom','Left'].map(s => cs['border'+s+'Width']).join(' '); }))()`;

await send('Page.enable'); await send('Runtime.enable');
for (const url of process.argv.slice(2)) {
  try {
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
    await send('Page.navigate', { url });
    await sleep(6000);
    await ev('window.scrollTo(0, document.body.scrollHeight/2)'); await sleep(800); await ev('window.scrollTo(0, 0)'); await sleep(400);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.hit === undefined) { console.log(`✗ ${url}  ${JSON.stringify(r).slice(0, 200)}`); continue; }
    console.log(`[DSF=${process.env.DSF || 2}] ${url}  "${r.title}"\n   HIT=${r.hit} SH=${r.sh} SCL=${r.scl} RULE05=${r.rule05} MQ=${r.mqN} blocked=${r.blocked}`);
    for (const e of r.ruleEx) console.log('   rule: ' + e);
    for (const e of r.mqEx) console.log('   mq: ' + e);
    for (const h of r.ex) console.log(`   el: ${h.tag} ${h.sides} w=${h.w} ${h.col}`);
    for (const h of r.shEx) console.log('   sh: ' + h);
    for (const h of r.sclEx) console.log('   scl: ' + h);
  } catch (e) { console.log(`✗ ${url}  ${e.message}`); }
}
process.exit(0);
