#!/usr/bin/env node
/* _svgpaint-live-2026-11-07.mjs — 新維度「圖示的筆畫與填色由 CSS 決定」線上實測
 *
 * ── 為什麼問這個維度（資料找出來的）──
 *   bash scripts/_gap-2026-11-07.sh（83 bundle / 94 capture）BN 組：
 *     fill:          bundle=0  capture=581（innocent-drinks 543 ⇒ 單站撐起，G-20 型要小心）
 *     stroke-width   bundle=0  capture=186（patternfly 29、cloudscape 28、polypane 17、stateofcss 9、oddbird 9、neobrutalism 8、monkeytype 7、supabase 6 …）
 *   stroke-width 分散在 10 站以上 —— 不是單站假象。其中 oddbird／polypane 有 `:root { stroke-width: N }`（全站線寬 token）。
 *
 * ── G-203：CSS 文字裡有 ≠ 頁面上有 → 真瀏覽器量 ──
 *   S   頁面上可見的 inline <svg> 數
 *   P   其中至少一個繪製元素（path/circle/rect/line/polyline/polygon/ellipse）的 stroke 或 fill 計算值
 *       **不是來自屬性**（＝CSS 決定的）—— 判法：該屬性沒寫在元素與祖先 svg 上，或屬性值是 currentColor
 *   CC  stroke/fill 計算值＝祖先文字 color（currentColor 跟字走）的 svg 數
 *   SW  可見 svg 的 stroke-width 計算值 distinct 集合（線寬 token 收斂度）
 *   VE  vector-effect: non-scaling-stroke 的元素數
 *   RS  :root/html 上有 stroke-width／stroke-linecap 宣告（全站線寬 token）
 *   USE <use href> 引用 sprite 的數（sprite 時 CSS 是唯一能改色的路）
 *
 * 用法：node scripts/_svgpaint-live-2026-11-07.mjs <url> [...]    W=390 改寬度  V=1 印例子
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const W = Number(process.env.W || 1280);
const profile = mkdtempSync(path.join(os.tmpdir(), 'svgpaint-'));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  `--window-size=${W},900`, '--hide-scrollbars',
], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function ws() {
  for (let i = 0; i < 100; i++) {
    try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`); return (await r.json()).webSocketDebuggerUrl; }
    catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}

const EVAL = `(() => {
  const SHAPES = 'path,circle,rect,line,polyline,polygon,ellipse';
  const svgs = [...document.querySelectorAll('body svg')].filter(s => {
    if (s.parentElement?.closest('svg')) return false;          /* 巢狀 svg 算在外層 */
    const r = s.getBoundingClientRect(); const cs = getComputedStyle(s);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  });
  const attrOn = (el, a, root) => { for (let n = el; n; n = n.parentElement) { if (n.hasAttribute && n.hasAttribute(a)) return n.getAttribute(a); if (n === root) break; } return null; };
  let P = 0, CC = 0, VE = 0, USE = 0, SWC = 0, STK = 0; const SW = {}; const ex = [];
  for (const s of svgs) {
    const shapes = [...s.querySelectorAll(SHAPES)];
    USE += s.querySelectorAll('use').length;
    const textColor = getComputedStyle(s).color;
    let cssDriven = false, followsText = false;
    for (const el of shapes) {
      const cs = getComputedStyle(el);
      if (cs.vectorEffect === 'non-scaling-stroke') VE++;
      for (const prop of ['stroke', 'fill']) {
        const val = cs[prop]; if (!val || val === 'none') continue;
        const a = attrOn(el, prop, s);
        if (a === null || /currentcolor/i.test(a)) cssDriven = true;
        if (val === textColor) followsText = true;
      }
      if (cs.stroke && cs.stroke !== 'none') {
        SW[cs.strokeWidth] = (SW[cs.strokeWidth] || 0) + 1;
        /* SWC：線寬由 CSS 決定 ＝ 元素與祖先 svg 都沒寫 stroke-width 屬性、或屬性值被 CSS 蓋掉 */
        const a = attrOn(el, 'stroke-width', s);
        if (a === null ? cs.strokeWidth !== '1px' : parseFloat(a) !== parseFloat(cs.strokeWidth)) SWC++;
        STK++;
      }
    }
    if (shapes.length === 0 && s.querySelector('use')) {   /* sprite：看 svg 本身 */
      const cs = getComputedStyle(s); if (cs.fill === textColor || cs.stroke === textColor) followsText = true; cssDriven = true;
    }
    if (cssDriven) P++; if (followsText) CC++;
    if (cssDriven && ex.length < 6) ex.push((s.getAttribute('class') || s.parentElement?.className || '').toString().slice(0, 50) + ' sw=' + getComputedStyle(shapes[0] || s).strokeWidth);
  }
  const rcs = getComputedStyle(document.documentElement);
  let RS = 0, blocked = 0; const rootRules = [];
  const walk = (list) => { for (const r of list) { if (r.cssRules) walk(r.cssRules); if (r.style && /^(:root|html)\\b/.test(String(r.selectorText||'')) && /stroke-(width|linecap|linejoin)/.test(r.cssText)) { RS++; if (rootRules.length < 3) rootRules.push(r.cssText.slice(0, 160)); } } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch { blocked++; } }
  const overlays = [...document.querySelectorAll('body *')].filter(e => { const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.position==='fixed' && r.width*r.height > innerWidth*innerHeight*0.25 && cs.display!=='none' && cs.visibility!=='hidden'; }).length;
  return JSON.stringify({ SWC, STK, S: svgs.length, P, CC, VE, USE, SW, RS, rootRules, blocked, ex, overlays, rootSW: rcs.strokeWidth });
})()`;

const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await ws()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws fail')); });
let id = 0; const pending = new Map();
sock.onmessage = (ev) => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise((res) => { const myId = ++id; pending.set(myId, res); sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) })); });

for (const url of process.argv.slice(2)) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId); await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 }, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 7000));
  const r = await Promise.race([
    send('Runtime.evaluate', { expression: EVAL, returnByValue: true }, sessionId),
    new Promise(r => setTimeout(() => r({ timeout: true }), 30000)),
  ]);
  const v = r.result?.result?.value;
  if (!v) console.log(`### ${url}  ✗ ${JSON.stringify(r).slice(0, 200)}`);
  else {
    const o = JSON.parse(v);
    const sw = Object.entries(o.SW).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k}×${n}`).join(' ');
    console.log(`### ${url}  W=${W}  線寬CSS決定=${o.SWC}/${o.STK}筆畫  svg=${o.S}  CSS決定=${o.P}  跟字色=${o.CC}  VE=${o.VE}  use=${o.USE}  rootStroke規則=${o.RS}(root sw=${o.rootSW})  blocked=${o.blocked}  overlays=${o.overlays}\n    stroke-width: ${sw || '—'}`);
    if (process.env.V) console.log(JSON.stringify({ ex: o.ex, rootRules: o.rootRules }, null, 1));
  }
  await send('Target.closeTarget', { targetId });
}
sock.close();
kill();
