#!/usr/bin/env node
/* _bdb-shadow-2026-11-06.mjs — 由 _bdb-live-2026-11-05 衍生：①走訪補 @import（G-204①）②加 box-shadow 欄（fragment-cloned 第2份空洞：陰影跨行）
 * 原： 新維度「行內裝飾跨行時每段各自完整」（box-decoration-break: clone）線上實測
 *
 * ── 為什麼問這個維度（資料找出來的）──
 *   bash scripts/_gap-2026-11-05.sh（81 bundle / 92 capture）BF 組：
 *     box-decoration-break  bundle=2（cjk-measure 一處）  capture=173（gov-uk 78、linear 48、vic-gov 12、primer 10、gwern 6…）
 *   排除 unset/initial/inherit/revert 後仍有 8 站以上 —— 不是 G-20 型單站假象。
 *
 * ── G-203：fetch 分數不能當選站依據 → 一律真瀏覽器量「頁面上真的有」──
 *   A clone 實例：computed boxDecorationBreak==='clone' 且 getClientRects()>1（真的斷行）且有可見裝飾  核心
 *   B clone 但沒斷：clone 宣告了、這個寬度沒斷行（1280 下）——390 下再量一次                       證據
 *   C slice 斷裂：沒宣告 clone、真的斷行、且有可見裝飾（＝原站自己沒處理的那些）                    對照
 *   D 樣式表裡的 clone 規則數（CSSOM 可讀的；跨網域表會擲例外，記數）                               證據
 *   E :focus 才出現的（gov-uk 型）—— 對 a 逐一 focus 後重量 A                                       配套
 *
 * 用法：node scripts/_bdb-live-2026-11-05.mjs <url> [...]    W=390 改寬度
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const W = Number(process.env.W || 1280);
const profile = mkdtempSync(path.join(os.tmpdir(), 'bdblive-'));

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

const EVAL = `(async () => {
  const vis = (cs) => {
    const bg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
    const img = cs.backgroundImage !== 'none';
    const bd = ['Top','Right','Bottom','Left'].some(s => parseFloat(cs['border'+s+'Width'])>0 && cs['border'+s+'Style']!=='none');
    const sh = cs.boxShadow !== 'none';
    const rad = parseFloat(cs.borderTopLeftRadius)>0;
    const pad = parseFloat(cs.paddingLeft)>0 || parseFloat(cs.paddingRight)>0;
    return { any: bg||img||bd||sh, bg, img, bd, sh, rad, pad };
  };
  const all = [...document.querySelectorAll('body *')];
  const measure = () => {
    const A=[], B=[], C=[];
    for (const el of all) {
      const cs = getComputedStyle(el);
      if (cs.display !== 'inline') continue;
      const rects = el.getClientRects().length;
      const v = vis(cs);
      const clone = (cs.boxDecorationBreak || cs.webkitBoxDecorationBreak) === 'clone';
      const tag = el.tagName.toLowerCase()+'.'+String(el.className?.baseVal ?? el.className).trim().split(/\\s+/).slice(0,2).join('.');
      const row = { tag, rects, txt: (el.textContent||'').trim().slice(0,40), v: Object.entries(v).filter(([k,x])=>x&&k!=='any').map(([k])=>k).join('+') };
      if (clone && v.any && rects>1) A.push(row);
      else if (clone) B.push(row);
      else if (v.any && rects>1) C.push(row);
    }
    return { A, B, C };
  };
  const base = measure();
  let rules = 0, blocked = 0, shRules = 0; const ruleSel = [];
  const walk = (list) => { for (const r of list) { if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } } if (r.cssRules) walk(r.cssRules); if (r.style && /box-decoration-break:\\s*clone/.test(r.cssText)) { rules++; if (/box-shadow/.test(r.cssText)) shRules++; if (ruleSel.length<12) ruleSel.push(String(r.selectorText).slice(0,80)); } } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  /* E：focus 每個連結，看有沒有 clone＋裝飾＋斷行 */
  let focusHits = 0, focusClone = 0; const focusEx = [];
  const links = [...document.querySelectorAll('a[href]')].slice(0, 400);
  for (const a of links) {
    a.focus({ preventScroll: true });
    const cs = getComputedStyle(a);
    if ((cs.boxDecorationBreak||cs.webkitBoxDecorationBreak)==='clone') focusClone++;
    if ((cs.boxDecorationBreak||cs.webkitBoxDecorationBreak)==='clone' && vis(cs).any && a.getClientRects().length>1) { focusHits++; if (focusEx.length<4) focusEx.push((a.textContent||'').trim().slice(0,40)); }
  }
  document.activeElement?.blur?.();
  const overlays = all.filter(e => { const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return cs.position==='fixed' && r.width*r.height > innerWidth*innerHeight*0.25 && cs.display!=='none' && cs.visibility!=='hidden'; }).length;
  return JSON.stringify({ total: all.length, A: base.A.length, Ash: base.A.filter(r=>/sh/.test(r.v)).length, Csh: base.C.filter(r=>/sh/.test(r.v)).length, shRules, B: base.B.length, C: base.C.length,
    Aex: base.A.slice(0,6), Bex: base.B.slice(0,3), Cex: base.C.slice(0,5), rules, ruleSel, blocked, focusHits, focusClone, focusEx, links: links.length, overlays });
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
    send('Runtime.evaluate', { expression: EVAL, returnByValue: true, awaitPromise: true }, sessionId),
    new Promise(r => setTimeout(() => r({ timeout: true }), 30000)),
  ]);
  const v = r.result?.result?.value;
  if (!v) { console.log(`### ${url}  ✗ ${JSON.stringify(r).slice(0, 200)}`); }
  else {
    const o = JSON.parse(v);
    console.log(`### ${url}  W=${W}  el=${o.total}  A(clone且斷行有裝飾)=${o.A} Ash=${o.Ash} Csh(slice斷裂帶陰影)=${o.Csh} shRules=${o.shRules}  B(clone未斷)=${o.B}  C(slice斷裂)=${o.C}  rules=${o.rules} blocked=${o.blocked}  focusA=${o.focusHits}(clone=${o.focusClone})/${o.links}  overlays=${o.overlays}`);
    if (process.env.V) console.log(JSON.stringify({ Aex: o.Aex, Bex: o.Bex, Cex: o.Cex, ruleSel: o.ruleSel, focusEx: o.focusEx }, null, 1));
  }
  await send('Target.closeTarget', { targetId });
}
sock.close();
kill();
