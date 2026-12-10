#!/usr/bin/env node
/* _tdh-dump-2026-11-18.mjs — 從 _hair-live 複製 CDP 外殼（啟動旗標 DPR，G-216）。dump 偽元素髮絲線 hack 的規則與 computed，選 device-hairline 第 2 份用。
 * 原檔頭： — 新分類候選實測：次像素髮絲線（0.5px 邊框／resolution media）在頁面上是不是有規則的設計手法。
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


const DUMP = `(() => {
  const rules = [], vars = new Set(); let blocked = 0;
  const walk = (rs, cond) => { for (const r of rs) {
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules, cond); } catch { blocked++; } }
    let c = cond; if (r.conditionText !== undefined) c = (cond ? cond + ' & ' : '') + r.conditionText;
    if (r.style) { const t = r.style.cssText;
      if (/scale[XY]?\\(\\s*0?\\.5|scale\\(\\s*0?\\.5|matrix\\(/.test(t) || /hairline|border-width|--[a-z-]*border[a-z-]*:/.test(t) && /\\.5px|0\\.5|hairline|scale/.test(t)) { if (rules.length < 60) rules.push((c ? '@' + c + ' ' : '') + (r.selectorText||'').slice(0,90) + ' { ' + t.slice(0, 260)); }
      for (let k = 0; k < r.style.length; k++) { const p = r.style[k]; if (p.startsWith('--') && /border|hairline|line|divider|split/.test(p)) vars.add(p + ': ' + r.style.getPropertyValue(p).trim().slice(0,60) + '   [' + (r.selectorText||'').slice(0,30) + ']'); }
    }
    if (r.cssRules) walk(r.cssRules, c);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, ''); } catch { blocked++; } }
  const pe = [];
  for (const el of document.querySelectorAll('body *')) { for (const ps of ['::before','::after']) { const p = getComputedStyle(el, ps); if (p.content === 'none') continue;
     if (/matrix/.test(p.transform) && pe.length < 12) pe.push(el.tagName.toLowerCase() + '.' + String(el.className).split(/\\s+/).slice(0,2).join('.') + ps + ' pos=' + p.position + ' w=' + p.width + ' h=' + p.height + ' T=' + p.transform + ' origin=' + p.transformOrigin + ' bT=' + p.borderTopWidth + ' ' + p.borderTopStyle + ' ' + p.borderTopColor + ' bB=' + p.borderBottomWidth + ' bg=' + p.backgroundColor + ' inset=' + [p.top,p.right,p.bottom,p.left].join('/') + ' radius=' + p.borderTopLeftRadius + ' pe=' + p.pointerEvents); } }
  return { dpr: devicePixelRatio, blocked, rules, vars: [...vars].slice(0, 80), pe };
})()`;
await send('Page.enable'); await send('Runtime.enable');
for (const url of process.argv.slice(2)) {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url }); await sleep(6000);
  const r = await ev(DUMP);
  console.log('=== ' + url + ' dpr=' + r.dpr + ' blocked=' + r.blocked);
  console.log('-- rules'); for (const x of r.rules) console.log('  ' + x);
  console.log('-- vars'); for (const x of r.vars) console.log('  ' + x);
  console.log('-- pseudo'); for (const x of r.pe) console.log('  ' + x);
}
process.exit(0);
