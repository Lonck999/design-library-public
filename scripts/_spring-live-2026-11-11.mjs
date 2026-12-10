#!/usr/bin/env node
/* _spring-live-2026-11-11.mjs — 新分類候選實測：linear() 多停點（彈簧／回彈曲線）在頁面上「真的被元素用」的有幾個。
 *
 * 承 _gap-2026-11-09.sh BT 組：`linear(` 多停點 bundle=0／capture=34（8 站）。
 * G-203：CSS 文字裡有 ≠ 頁面上有（Open Props 會把 --ease-spring-* 整包帶進來但沒人用）。
 * 所以這支量兩件事：
 *   DECL  樣式表裡 linear( 停點 ≥3 的宣告數（走 cssRules ＋ @import 子表＋@media/@layer 巢狀；跨源讀不到記 blocked）
 *   USE   可見元素的 computed transition/animation-timing-function 含 linear(（使用者真的會看到的彈簧）
 *   HOVER hover 第一批可互動元素後新增的 USE（有些曲線只掛在 :hover 的 transition 上）
 *   RM    @media (prefers-reduced-motion) 區塊數（有彈簧卻沒降級＝不合格）
 *   VARS  名字像 --ease-xxx／--spring-xxx 且值是 linear( 的自訂屬性數（曲線是不是 token）
 * ⚠ 盲區（G-207）：shadow DOM、iframe、canvas、JS 動畫（WAAPI 的 easing 不出現在 computed style）不數；只量 1280 寬。
 * 用法：node scripts/_spring-live-2026-11-11.mjs <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-spr-'));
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
  const multi = s => { const m = s.match(/linear\\(([^()]*(?:\\([^()]*\\)[^()]*)*)\\)/g) || []; return m.filter(x => x.split(',').length >= 3); };
  let decl = 0, rm = 0, blocked = 0, sheets = 0, vars = 0; const varNames = new Set();
  const walk = rules => { for (const r of rules) {
      if (r.styleSheet) { try { sheets++; walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.media && /prefers-reduced-motion/.test(r.media.mediaText) && r.cssRules) rm++;
      if (r.style) { const t = r.style.cssText; decl += multi(t).length;
        for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; if (p.startsWith('--') && multi(r.style.getPropertyValue(p)).length) { varNames.add(p); } } }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { sheets++; walk(s.cssRules); } catch { blocked++; } }
  const use = []; const curves = new Set();
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    const t = cs.transitionTimingFunction + ' ' + cs.animationTimingFunction;
    if (!t.includes('linear(')) continue;
    const ms = multi(t); if (!ms.length) continue;
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || cs.visibility === 'hidden') continue;
    ms.forEach(m => curves.add(m.slice(0, 40)));
    use.push(el);
  }
  const ex = use.slice(0, 4).map(el => el.tagName.toLowerCase() + '.' + (el.getAttribute('class') || '').slice(0, 40) + ' prop=' + getComputedStyle(el).transitionProperty.slice(0, 40));
  return { decl, rm, blocked, sheets, vars: varNames.size, varEx: [...varNames].slice(0, 4), use: use.length, curves: curves.size, ex, title: document.title.slice(0, 50) };
})()`;

await send('Page.enable');
const urls = process.argv.slice(2);
for (const url of urls) {
  try {
    await send('Page.navigate', { url });
    await sleep(6000);
    for (let i = 1; i <= 4; i++) { await ev(`scrollTo(0, innerHeight*${i})`); await sleep(400); }
    await ev('scrollTo(0,0)'); await sleep(400);
    const r = await ev(SCAN);
    console.log(`\n== ${url}  「${r.title}」  USE=${r.use} curves=${r.curves} DECL=${r.decl} VARS=${r.vars} RM=${r.rm} sheets=${r.sheets} blocked=${r.blocked}`);
    for (const s of r.ex || []) console.log(`   use ${s}`);
    if (r.varEx?.length) console.log(`   vars ${r.varEx.join(' ')}`);
  } catch (e) { console.log(`\n== ${url}  ERROR ${e.message}`); }
}
kill(); process.exit(0);
