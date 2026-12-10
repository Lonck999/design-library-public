#!/usr/bin/env node
/* _sr-live-2026-12-05.mjs —（由 _mr-live 改）sentry.io 環的實況：每個環的顏料、寬、圓角、宿主填色與 hover 前後。原註解：新分類候選「遮罩合成畫出的輪廓（漸層環）」選站：真瀏覽器量頁上被畫出來的環（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _gap-2026-12-04.sh：mask-composite bundle=1（device-rule 一個元件附帶）／capture=104（linear 59、resend 14、vercel 9、linear-hairline 8、primer 3）。
 *   capture 文字裡的形狀：linear `.gradientBorder:before{padding:var(--gradientBorder-size,1px);background:var(--gradientBorder-gradient);mask:… content-box, …; mask-composite:exclude}`、
 *   primer brand `Label::before{padding:var(--brand-borderWidth-thin);background:var(--brand-Label-background);mask-composite:exclude}`
 *   ⇒ 邊框不是 border，是「填滿漸層的偽元素 ＋ padding 當邊寬 ＋ 兩層遮罩 exclude 挖掉內容區」
 *
 * 量（1280×900，light；捲到底再回頂，等 lazy）：元素＋::before／::after（content≠none）
 *   EL     可見元素數（上限 5000，含偽元素）
 *   MC     computed mask-composite（或 -webkit-mask-composite）任一層不是 add 的盒子數
 *   RING   🔴 主指標：MC 且 mask-image ≥2 層且 mask-clip 或 mask-origin 有一層是 content-box／padding-box（＝中央挖空、剩一圈）
 *   GRAD   RING 裡底圖是漸層（linear/radial/conic-gradient）的數
 *   RAD    RING 裡 border-radius ≠ 0 的數（border-image 做不到的那件事）
 *   TOKR   樣式表裡含 mask-composite 的規則中，padding 或 background 讀 var(-- 的規則數（環寬／環色是 token）
 *   RULES  樣式表裡含 mask-composite 的規則數；blocked 讀不到的跨網域樣式表數
 * 🔴 --self-test：data: 頁三組（漸層環 ⇒ RING 1 GRAD 1 RAD 1 TOKR 1；border-image 邊框 ⇒ 全 0；mask 淡出單層 ⇒ MC 0 RING 0）
 * ⚠ 盲區：跨網域樣式表（blocked）；shadow DOM；SVG <mask>；用 mask 做「淡出」或「圖示」不算環（MC 但非 RING）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sr-'));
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


const SCAN = String.raw`(() => {
  const out = [];
  for (const e of document.querySelectorAll('.btn-new, .btn')) {
    const ps = getComputedStyle(e, '::before'); const cs = getComputedStyle(e);
    const r = e.getBoundingClientRect(); if (r.width < 1 || cs.display === 'none' || cs.visibility==='hidden') continue;
    const ring = /exclude|xor/.test(ps.maskComposite + ps.webkitMaskComposite) && ps.content !== 'none';
    out.push({ cls: e.className.slice(0, 60), text: e.textContent.trim().slice(0, 24), x: Math.round(r.x), y: Math.round(r.y + scrollY), w: Math.round(r.width), h: Math.round(r.height), ring,
      paint: ring ? ps.backgroundImage : '', pad: ps.paddingTop, rad: ps.borderRadius, op: ps.opacity, z: ps.zIndex, inset: ps.top,
      hostBg: cs.backgroundImage.slice(0, 200), hostBgPos: cs.backgroundPosition, hostBgSize: cs.backgroundSize, hostBgColor: cs.backgroundColor, color: cs.color, border: cs.borderTopWidth + ' ' + cs.borderTopStyle, hostZ: cs.zIndex, b: cs.getPropertyValue('--b'), trans: cs.transition.slice(0,120), ptrans: ps.transition });
  }
  return out;
})()`;
async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url }); await sleep(7000);
  const before = await ev(SCAN);
  const hov = [];
  for (const b of before.filter(x => x.ring)) {
    await ev('scrollTo(0,' + Math.max(0, b.y - 300) + ')'); await sleep(400);
    const vy = await ev('scrollY');
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x + b.w / 2, y: b.y - vy + b.h / 2 }); await sleep(600);
    const after = await ev(SCAN);
    const m = after.find(a => a.cls === b.cls && a.y === b.y);
    hov.push({ cls: b.cls, op: m?.op, hostBgPos: m?.hostBgPos, color: m?.color });
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 5, y: 5 }); await sleep(300);
  }
  return { before, hov };
}
const r = await Promise.race([run(process.argv[2] || 'https://api.example.com/'), sleep(90000).then(() => ({ err: 'timeout' }))]);
console.log(JSON.stringify(r, null, 1));
kill(); process.exit(0);
