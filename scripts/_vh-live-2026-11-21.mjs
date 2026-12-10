#!/usr/bin/env node
/* _vh-live-2026-11-21.mjs — 新分類候選 visually-hidden 選站：頁面上「看不見但念得到」的文字到底有沒有被當成系統用。
 *
 * 承 _gap-2026-11-21.sh DC 組：`clip: rect(` bundle=1／capture=270（linear 22、oatly 21、primer 12、ibm 10、gov-uk 10…）。
 * 既有 60 份 bundle 有 `.xx-skip`，但全是 top:-60px 的離屏樣板，`clip`／focus 還原變體 0（_vh-bundles-2026-11-21.sh）。
 * G-203：CSS 文字裡有 ≠ 頁面上有 ⇒ 只數 1280 寬當下 DOM。
 *
 * 量（「隱藏」＝ 有自己的文字、且 rect 寬高皆 ≤ 2px 或完全在視窗外 x/y < -500；排除 display:none／visibility:hidden）：
 *   VH        這種元素的總數
 *   CLIP      其中 computed clip 是 rect(…) 或 clip-path 是 inset(50%) 一類（＝標準 visually-hidden 寫法）
 *   OFF       其中靠「推到畫面外」（left/top < -500）
 *   NOWRAP    其中 white-space: nowrap（避免 1px 寬盒子把字擠成一字一行、讀屏逐字念）
 *   ROLE      VH 依最近祖先分：btn（button／[role=button]）、link（a 內，例：「（另開視窗）」）、tbl（table／caption）、
 *             form（label／legend／fieldset）、head（h1–h6）、live（自己或祖先 aria-live／role=status|alert）、self（自己就是 a／button＝skip link 類）、other
 *   REVEAL    自己可聚焦（a[href]／button）且隱藏的元素，el.focus({focusVisible:true}) 後 rect 變 > 2px 的數量 / 總數
 *   RULES     樣式表中含 clip:rect( 或 clip-path:inset(50%) 的規則條數（例：前 4 條選擇器）
 * 🔴 G-218②：Emulation.setEmulatedMedia 固定 light，並印 matchMedia。
 * 🔴 G-216②：--self-test 先跑 data: 頁（預期 VH=5 CLIP=4 OFF=1 NOWRAP=4 REVEAL=1/2 RULES=2）。
 * ⚠ 盲區：shadow DOM／iframe 不數；跨網域樣式表讀不到（blocked）；aria-label 這種「不是元素」的替代文字不在本量測裡。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-vh-'));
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

// 送進頁面的字串；regex 反斜線只寫一層（G-218⑥）
const SCAN = String.raw`(async () => {
  let rules = 0, blocked = 0; const ruleEx = [];
  const walk = rs => { for (const r of rs) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) { const t = r.style.cssText;
        if (/(^|[ ;])clip\s*:\s*rect\(|clip-path\s*:\s*inset\(\s*50%/.test(t)) { rules++; if (ruleEx.length < 4) ruleEx.push((r.selectorText || '').slice(0, 60)); } }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const hidden = el => { const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden') return null;
    const r = el.getBoundingClientRect(); const tiny = r.width <= 2 && r.height <= 2; const off = r.right < -500 || r.bottom < -500 || r.left < -500 || r.top < -500;
    return (tiny || off) ? { cs, tiny, off } : false; };
  const ownText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
  let vh = 0, clip = 0, off = 0, nowrap = 0; const role = {}; const ex = []; const seen = new Set(); const foc = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (!ownText(el)) continue;
    const h = hidden(el); if (!h) continue;
    // 祖先已經是隱藏盒的，只數最外層那個
    let p = el.parentElement, inner = false; while (p && p !== document.body) { const hp = hidden(p); if (hp === null) { inner = true; break; } if (hp) { inner = true; break; } p = p.parentElement; }
    if (inner) continue;
    vh++;
    const cs = h.cs;
    if (/^rect\(/.test(cs.clip) || /inset\(\s*50%/.test(cs.clipPath)) clip++;
    if (h.off) off++;
    if (cs.whiteSpace === 'nowrap' || cs.textWrapMode === 'nowrap') nowrap++;
    let k = 'other';
    if (el.matches('a[href],button')) k = 'self';
    else if (el.closest('[aria-live],[role=status],[role=alert]')) k = 'live';
    else if (el.closest('button,[role=button]')) k = 'btn';
    else if (el.closest('a[href]')) k = 'link';
    else if (el.closest('table,caption')) k = 'tbl';
    else if (el.closest('label,legend,fieldset')) k = 'form';
    else if (el.closest('h1,h2,h3,h4,h5,h6')) k = 'head';
    role[k] = (role[k] || 0) + 1;
    if (el.matches('a[href],button')) foc.push(el);
    const sig = k + '|' + (typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '');
    if (!seen.has(sig) && ex.length < 8) { seen.add(sig); ex.push(k + ' ' + el.tagName.toLowerCase() + '.' + sig.split('|')[1].slice(0, 28) + ' clip=' + cs.clip + ' cp=' + cs.clipPath.slice(0, 14) + ' ws=' + cs.whiteSpace + ' "' + el.textContent.trim().slice(0, 24) + '"'); }
  }
  let rev = 0; const revEx = [];
  for (const el of foc) { el.focus({ focusVisible: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    const r = el.getBoundingClientRect(); if (r.width > 2 && r.height > 2 && r.right > 0 && r.bottom > 0) { rev++; if (revEx.length < 3) revEx.push('"' + el.textContent.trim().slice(0, 20) + '" → ' + Math.round(r.width) + '×' + Math.round(r.height) + ' @' + Math.round(r.left) + ',' + Math.round(r.top)); }
    el.blur(); }
  return { title: document.title.slice(0, 50), dark: matchMedia('(prefers-color-scheme: dark)').matches, vh, clip, off, nowrap, role, rev, focN: foc.length, rules, blocked, ruleEx, ex, revEx };
})()`;

const SELF = 'data:text/html,' + encodeURIComponent('<meta charset=utf-8><style>.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}.vhf:not(:focus){position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}.off{position:absolute;left:-9999px}</style><a class="vhf" href="#m">略過</a><a class="off" href="#m">offskip</a><button><svg width=16 height=16></svg><span class="vh">搜尋</span></button><table><caption class="vh">表</caption><tr><td>x</td></tr></table><p role="status"><span class="vh">已儲存</span></p><p>visible</p>');

await send('Page.enable'); await send('Runtime.enable');
// headless 頁面沒有焦點 ⇒ el.focus() 不觸發 :focus（self-test 第一輪 REVEAL=0/2）
await send('Emulation.setFocusEmulationEnabled', { enabled: true });
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
let urls = process.argv.slice(2);
if (urls[0] === '--self-test') urls = [SELF, ...urls.slice(1)];
for (const url of urls) {
  try {
    await send('Page.navigate', { url });
    await sleep(url.startsWith('data:') ? 800 : 6000);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.vh === undefined) { console.log(`✗ ${url.slice(0, 80)}  ${JSON.stringify(r).slice(0, 300)}`); continue; }
    console.log(`${url.startsWith('data:') ? '[self-test 預期 VH=5 CLIP=4 OFF=1 NOWRAP=4 REVEAL=1/2 RULES=2]' : url}  "${r.title}" dark=${r.dark}\n   VH=${r.vh} CLIP=${r.clip} OFF=${r.off} NOWRAP=${r.nowrap} REVEAL=${r.rev}/${r.focN} RULES=${r.rules} blocked=${r.blocked} ROLE=${JSON.stringify(r.role)}`);
    for (const e of r.ruleEx) console.log('   rule: ' + e);
    for (const e of r.ex) console.log('   el:   ' + e);
    for (const e of r.revEx) console.log('   rev:  ' + e);
  } catch (e) { console.log(`✗ ${url.slice(0, 80)}  ${e.message}`); }
}
process.exit(0);
