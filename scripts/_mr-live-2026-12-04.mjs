#!/usr/bin/env node
/* _mr-live-2026-12-04.mjs — 新分類候選「遮罩合成畫出的輪廓（漸層環）」選站：真瀏覽器量頁上被畫出來的環（G-203：CSS 文字裡有 ≠ 頁面上有）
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
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-mr-'));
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
  let el = 0, mc = 0, ring = 0, grad = 0, rad = 0; const ex = [];
  const name = e => (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\s+/)[0].slice(0, 34) : e.tagName.toLowerCase());
  const layers = v => (v || '').split(/,(?![^(]*\))/).map(s => s.trim()).filter(Boolean);
  const look = (cs, label) => {
    const comp = (cs.maskComposite || '') + ',' + (cs.webkitMaskComposite || '');
    if (!/exclude|xor|subtract|intersect|source-out|destination-out|source-in/.test(comp)) return;
    mc++;
    const imgs = layers(cs.maskImage || cs.webkitMaskImage).filter(x => x !== 'none');
    const boxes = (cs.maskClip || cs.webkitMaskClip || '') + ',' + (cs.maskOrigin || cs.webkitMaskOrigin || '');
    if (imgs.length >= 2 && /content-box|padding-box/.test(boxes)) {
      ring++;
      const g = /gradient\(/.test(cs.backgroundImage); if (g) grad++;
      const r = cs.borderRadius && !/^0px( 0px)*$/.test(cs.borderRadius); if (r) rad++;
      if (ex.length < 6) ex.push(label + ' pad=' + cs.paddingTop + ' r=' + cs.borderRadius.slice(0, 12) + (g ? ' grad' : ''));
    }
  };
  for (const e of document.querySelectorAll('body, body *')) {
    if (el >= 5000) break;
    const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const r = e.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    el++; look(cs, name(e));
    for (const p of ['::before', '::after']) { const ps = getComputedStyle(e, p); if (ps.content && ps.content !== 'none' && ps.display !== 'none') { el++; look(ps, name(e) + p); } }
  }
  let rules = 0, tokr = 0, blocked = 0; const rx = [];
  const walk = rs => { for (const x of rs) {
    // 簡寫 mask: … exclude 的 cssText 不含 mask-composite 字樣 ⇒ 讀展開後的長寫值
    const mcv = x.style ? (x.style.getPropertyValue('mask-composite') + ',' + x.style.getPropertyValue('-webkit-mask-composite')) : '';
    if (x.style && /exclude|xor|subtract|intersect/.test(mcv)) { rules++;
      const t = /(^|[;{\s])padding[^:;]*:\s*[^;]*var\(--/.test(x.cssText) || /(^|[;{\s])background(-image)?\s*:\s*[^;]*var\(--/.test(x.cssText);
      if (t) { tokr++; if (rx.length < 4) rx.push((x.selectorText || '').slice(0, 60)); } }
    if (x.cssRules) { try { walk(x.cssRules); } catch {} } } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  return { el, mc, ring, grad, rad, ex, rules, tokr, rx, blocked };
})()`;

async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : +(process.env.WAIT || 6000));
  if (!url.startsWith('data:')) {
    await ev(`(async () => { const H = () => Math.max(document.documentElement.scrollHeight, document.body ? document.body.scrollHeight : 0); for (let y = 0; y < Math.min(H(), 30000); y += 700) { scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } scrollTo(0, 0); })()`);
    await sleep(1200);
  }
  return await ev(SCAN);
}

const page = (css, body = '<div class=a>x</div>') => 'data:text/html,' + encodeURIComponent(`<style>${css}</style><body>${body}`);
const RINGCSS = ':root{--ring-w:2px;--ring-bg:linear-gradient(90deg,red,blue)}.a{position:relative;width:200px;height:60px;border-radius:12px}.a::before{content:"";position:absolute;inset:0;border-radius:inherit;padding:var(--ring-w);background:var(--ring-bg);mask:linear-gradient(#000 0 0) content-box exclude,linear-gradient(#000 0 0)}';
const SELF = [
  ['self:ring', page(RINGCSS), { ring: 1, grad: 1, rad: 1, tokr: 1 }],
  ['self:border-image', page('.a{width:200px;height:60px;border:2px solid;border-image:linear-gradient(red,blue) 1}'), { mc: 0, ring: 0, rules: 0 }],
  ['self:fade', page('.a{width:200px;height:60px;background:#000;mask-image:linear-gradient(#000,transparent)}'), { mc: 0, ring: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await Promise.race([run(url), sleep(70000).then(() => ({ err: 'timeout 70s' }))]); } catch (e) { console.log(`✗ ${label} ${e.message}`); if (exp) bad++; continue; }
  if (!r || r.err || r.el === undefined) { console.log(`✗ ${label} ${String(r?.err || JSON.stringify(r)).slice(0, 160)}`); if (exp) bad++; continue; }
  let mark = '';
  if (exp) { const ok = Object.entries(exp).every(([k, v]) => r[k] === v); mark = ok ? '✓ ' : '✗ '; if (!ok) bad++; }
  console.log(`${mark}${label.slice(0, 44).padEnd(44)} EL=${r.el} MC=${r.mc} RING=${r.ring} GRAD=${r.grad} RAD=${r.rad} RULES=${r.rules} TOKR=${r.tokr} blocked=${r.blocked}`);
  if (process.env.V && r.ex.length) console.log(`     ex: ${r.ex.join(' ｜ ')}`);
  if (process.env.V && r.rx.length) console.log(`     tokr: ${r.rx.join(' ｜ ')}`);
}
kill();
process.exit(bad ? 1 : 0);
