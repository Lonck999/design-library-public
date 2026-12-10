#!/usr/bin/env node
/* _rtl-live-2026-11-23.mjs — 新分類候選「書寫方向鏡像」選站：真瀏覽器量頁面上的方向機制（G-203：CSS 文字裡有 ≠ 頁面上有）
 *
 * 承 _cand-rtl-2026-11-23.mjs 初篩（fetch，看不到 JS 注入）：apple ae-ar 邏輯比例 .88、分支 123 只有 6 條物理；
 *   haaretz .89 但 class 是 atomic hash；careem .80 有 :dir()；aljazeera .21（控制組：寫兩遍）。
 *
 * 量（1280×900，Emulation.setEmulatedMedia light，印 matchMedia —— G-218②）：
 *   DIR        <html dir> 與 body computed direction
 *   TOK        樣式表裡「宣告方向 token」的規則數：自訂屬性名含 start|end|logical-factor|dir 且值是 left/right/±1/env(safe-area-inset-left|right)
 *   TOKUSE     頁面上 computed 值有用到方向 token 的可見元素數（逐元素讀 rule 匹配：只數 TOKRULE 規則選中、且 rect>0 的元素）
 *   FLIP       可見元素中 computed transform 含 matrix(-1, …) 或 scale 為 -1 的數量（＝圖示翻面）
 *   BIDI       可見元素 computed unicode-bidi 非 normal 的數量
 *   MIRROR     header 區（y<120）可見葉節點，把 html 與所有 [dir] 換成 ltr 後，
 *              中心 x 是否 ≈ W − 原中心 x（±3px）的比例 ⇒ 1 ＝整條導覽鏡像、0 ＝不動
 * 🔴 --self-test：data: 頁兩組（邏輯＋factor token ⇒ MIRROR=1 TOK≥2 FLIP=1；物理 left ⇒ MIRROR=0）
 * ⚠ 盲區：跨網域樣式表讀不到（blocked 計數）；shadow DOM 不數；MIRROR 只看頁頂 120px
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rtl-'));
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

const SCAN = String.raw`(async () => {
  const TOKNAME = /^--[a-z0-9-]*(start|end|logical-factor|dir)[a-z0-9-]*$/i;
  const TOKVAL = /^\s*(left|right|-?1|env\(safe-area-inset-(left|right)\)|var\(--[a-z0-9-]+,\s*(left|right)\))\s*$/i;
  let tok = 0, blocked = 0; const tokNames = new Set(); const tokEx = []; const useSels = [];
  const walk = rs => { for (const r of rs) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) {
        let decl = false;
        for (let i = 0; i < r.style.length; i++) { const p = r.style[i];
          if (TOKNAME.test(p) && TOKVAL.test(r.style.getPropertyValue(p))) { decl = true; tokNames.add(p); } }
        if (decl) { tok++; if (tokEx.length < 4) tokEx.push((r.selectorText || '').slice(0, 50)); }
        else if (/var\(--[a-z0-9-]*(start|end|logical-factor)[a-z0-9-]*/i.test(r.style.cssText) && r.selectorText) useSels.push(r.selectorText);
      }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  let tokUse = 0; const seen = new Set();
  for (const s of useSels) { let els; try { els = document.querySelectorAll(s); } catch { continue; } for (const el of els) if (!seen.has(el) && vis(el)) { seen.add(el); tokUse++; } }
  let flip = 0, bidi = 0;
  for (const el of document.body.querySelectorAll('*')) { if (!vis(el)) continue; const cs = getComputedStyle(el);
    if (/^matrix\(-1,/.test(cs.transform) || /^-1( |$)/.test(cs.scale)) flip++;
    if (cs.unicodeBidi && cs.unicodeBidi !== 'normal') bidi++; }
  // MIRROR：頁頂葉節點
  const W = document.documentElement.clientWidth;
  const leaves = [...document.body.querySelectorAll('*')].filter(el => !el.children.length && vis(el)).filter(el => { const r = el.getBoundingClientRect(); return r.top >= 0 && r.bottom <= 120 && r.width < W * 0.6; }).slice(0, 60);
  const before = leaves.map(el => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; });
  const dirEls = [...document.querySelectorAll('[dir]')].map(el => [el, el.getAttribute('dir')]);
  const wasRtl = (document.documentElement.getAttribute('dir') || getComputedStyle(document.body).direction) === 'rtl';
  for (const [el, d] of dirEls) if (d === 'rtl' || d === 'ltr') el.setAttribute('dir', wasRtl ? 'ltr' : 'rtl');
  if (!document.documentElement.hasAttribute('dir')) document.documentElement.setAttribute('dir', wasRtl ? 'ltr' : 'rtl');
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  let mir = 0, moved = 0;
  leaves.forEach((el, i) => { const r = el.getBoundingClientRect(); const c = r.left + r.width / 2; if (Math.abs(c - (W - before[i])) <= 3) mir++; if (Math.abs(c - before[i]) > 3) moved++; });
  for (const [el, d] of dirEls) el.setAttribute('dir', d);
  return { dir: document.documentElement.getAttribute('dir'), bodyDir: getComputedStyle(document.body).direction, dark: matchMedia('(prefers-color-scheme: dark)').matches,
    tok, tokNames: [...tokNames].slice(0, 8), tokEx, tokUse, flip, bidi, leaves: leaves.length, mirror: leaves.length ? +(mir / leaves.length).toFixed(2) : null, moved, blocked };
})()`;

async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url });
  await sleep(url.startsWith('data:') ? 800 : 9000);
  return ev(SCAN);
}

const SELF = [
  ['self:logical', 'data:text/html,' + encodeURIComponent(`<html dir=rtl><style>html[dir=rtl]{--x-start:right;--x-logical-factor:-1}html:not([dir=rtl]){--x-start:left;--x-logical-factor:1}
    nav{display:flex;gap:20px;padding-inline-start:40px;height:60px;align-items:center}.a{translate:calc(10px*var(--x-logical-factor))}html[dir=rtl] .ic{transform:scaleX(-1)}.n{unicode-bidi:isolate}</style>
    <body style=margin:0><nav><span>甲</span><span class=a>乙</span><span class=ic>→</span><span class=n>123</span></nav>`), { mirror: 1, flipMin: 1, tokMin: 2 }],
  ['self:physical', 'data:text/html,' + encodeURIComponent(`<html dir=rtl><style>nav{position:relative;height:60px}nav span{position:absolute;top:20px}.p1{left:40px}.p2{left:120px}</style>
    <body style=margin:0><nav><span class=p1>甲</span><span class=p2>乙</span></nav>`), { mirror: 0 }],
];
const args = process.argv.slice(2);
const urls = args.includes('--self-test') ? SELF : args.map(u => [u, u, null]);
let bad = 0;
for (const [label, url, exp] of urls) {
  let r; try { r = await run(url); } catch (e) { console.log(`✗ ${label} ${e.message}`); continue; }
  if (!r || r.tok === undefined) { console.log(`✗ ${label} ${JSON.stringify(r).slice(0, 200)}`); continue; }
  let mark = '';
  if (exp) { const ok = r.mirror === exp.mirror && (exp.flipMin == null || r.flip >= exp.flipMin) && (exp.tokMin == null || r.tok >= exp.tokMin); mark = ok ? '✓ ' : '✗ '; if (!ok) bad++; }
  console.log(`${mark}${label.slice(0, 48).padEnd(48)} dir=${r.dir}/${r.bodyDir} dark=${r.dark} TOK=${r.tok} TOKUSE=${r.tokUse} FLIP=${r.flip} BIDI=${r.bidi} MIRROR=${r.mirror}(${r.leaves}葉,動${r.moved}) blocked=${r.blocked}`);
  if (r.tokNames.length) console.log(`     token: ${r.tokNames.join(' ')} ｜ 規則: ${r.tokEx.join(' ｜ ')}`);
}
kill();
process.exit(bad ? 1 : 0);
