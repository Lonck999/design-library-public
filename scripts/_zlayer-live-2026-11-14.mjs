#!/usr/bin/env node
/* _zlayer-live-2026-11-14.mjs — （11-13 版＋修 G-212②＋ALIAS 欄）新分類候選實測：疊層序（z-index）是不是「有名字的層級 token」、而且頁面真的在用。
 *
 * 承 _gap-2026-11-13.sh CC 組：`z-index: var(` bundle=2／capture=366（8 站以上），而 `z-index ≥1000 字面值` bundle=8。
 * G-203：CSS 文字裡有 ≠ 頁面上有。所以量四件事：
 *   TIER   :root computed 上名字像 z-index／layer／zindex／elevation-z 且值是整數的自訂屬性（層級表本身）
 *   VDECL  樣式表裡 z-index: var(…) 的規則數（走 cssRules＋@import＋@media/@layer 巢狀；跨源記 blocked）
 *   LDECL  z-index 字面值 ≥ 10 的規則數（魔術數字；比 VDECL 高很多 ＝ token 只是點綴）
 *   USE    VDECL 那些規則的 selector 在本頁實際命中的元素數（且元素 position 非 static ＝ z-index 有效）
 *   LIST   命中元素的 computed z-index 前幾名（看是不是落在 TIER 值上）
 * ⚠ 盲區（G-207）：shadow DOM、iframe 不數；浮層多半要打開才出現，USE 只算當下 DOM 裡的；只量 1280 寬。
 * 用法：node scripts/_zlayer-live-2026-11-13.mjs <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-zl-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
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
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const SCAN = `(() => {
  const NAME = /(z-?index|zindex|layer|stack|elevation-z|(^|-)z-|(^|-)index(-|$))/i;
  const tier = {};
  const rcs = getComputedStyle(document.documentElement);
  for (let i = 0; i < rcs.length; i++) { const p = rcs[i]; if (!p.startsWith('--') || !NAME.test(p)) continue;
    const v = rcs.getPropertyValue(p).trim(); if (/^-?\\d+$/.test(v)) tier[p] = +v; }
  let vdecl = 0, ldecl = 0, blocked = 0, alias = 0; const aliasEx = []; const vsel = []; const varNames = new Set();
  const walk = rules => { for (const r of rules) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) { for (let k = 0; k < r.style.length; k++) { const p = r.style[k]; if (!p.startsWith('--') || !NAME.test(p)) continue; const v = r.style.getPropertyValue(p).trim(); if (/^var\\(--/.test(v) && r.selectorText && r.selectorText.trim() !== ':root') { alias++; if (aliasEx.length < 8) aliasEx.push(r.selectorText.slice(0,30) + ' ' + p + '→' + v.slice(4, 40)); } }
        const z = r.style.getPropertyValue('z-index').trim();
        if (z.startsWith('var(')) { vdecl++; if (r.selectorText) vsel.push(r.selectorText); const m = z.match(/var\\((--[\\w-]+)/); if (m) varNames.add(m[1]); }
        else if (/^\\d+$/.test(z) && +z >= 10) ldecl++; }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const hit = new Set(); let badSel = 0;
  for (const s of vsel) { try { for (const el of document.querySelectorAll(s)) { const cs = getComputedStyle(el); if (cs.position !== 'static' || el.parentElement && /flex|grid/.test(getComputedStyle(el.parentElement).display)) hit.add(el); } } catch { badSel++; } }
  const zs = {}; for (const el of hit) { const z = getComputedStyle(el).zIndex; zs[z] = (zs[z] || 0) + 1; }
  const iso = [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).isolation === 'isolate').length;
  return { title: document.title.slice(0, 50), tierN: Object.keys(tier).length, tier: Object.entries(tier).sort((a,b)=>a[1]-b[1]).slice(0, 24),
    vdecl, ldecl, blocked, use: hit.size, badSel, zs: Object.entries(zs).sort((a,b)=>b[1]-a[1]).slice(0, 8), varNames: [...varNames].slice(0, 16), iso, alias, aliasEx };
})()`;

await send('Page.enable'); await send('Runtime.enable');
for (const url of process.argv.slice(2)) {
  try {
    await send('Page.navigate', { url });
    await sleep(6000);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.tierN === undefined) { console.log(`✗ ${url}  ${JSON.stringify(r).slice(0, 200)}`); continue; }
    console.log(`${url}  "${r.title}"\n   TIER=${r.tierN} VDECL=${r.vdecl} LDECL=${r.ldecl} USE=${r.use} ALIAS=${r.alias} iso=${r.iso} blocked=${r.blocked}`);
    if (r.tierN) console.log('   tier: ' + r.tier.map(([k, v]) => `${k}=${v}`).join(' '));
    if (r.alias) console.log('   alias: ' + r.aliasEx.join(' | '));
    if (r.use) console.log('   use z: ' + r.zs.map(([k, v]) => `${k}×${v}`).join(' ') + '   vars: ' + r.varNames.join(' '));
  } catch (e) { console.log(`✗ ${url}  ${e.message}`); }
}
sock.close(); kill(); process.exit(0);
