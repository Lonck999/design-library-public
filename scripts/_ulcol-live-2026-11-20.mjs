#!/usr/bin/env node
/* _ulcol-live-2026-11-20.mjs — underline-coded 第 2 份選站：底線「顏色／粗細／偏移」是不是從 currentColor 推出來的（相對關係），
 * 而不是第 1 份 dash-inline 那種「獨立灰 token」。
 *
 * 承 BACKLOG 11-19「第 2 份」第三列：底線色用 color-mix(currentColor …) 而非獨立灰 —— 未量。
 * 量（只數 1280 寬當下 DOM、自己有可見文字、computed text-decoration-line 含 underline 的 <a>）：
 *   UL      這種 <a> 的數量
 *   DIFF    底線色 ≠ 字色的數量（底線色有自己的值）
 *   ALPHA   底線色 alpha < 1 的數量（「字色的半透明版」是 color-mix(currentColor, transparent) 的典型結果）
 *   SAMEHUE 底線色 alpha<1 且 RGB 與字色相同（＝真的由字色推出；ALPHA 不保證這點）
 *   THK     thickness 不是 auto／from-font 的數量；OFF offset 不是 auto 的數量
 *   RULES   樣式表中 text-decoration-color 值含 color-mix／currentcolor 的條數（例：前 4 條）
 *   HOVRULE :hover／:focus 規則改 text-decoration-color／thickness／offset 的條數
 * 🔴 G-218②：主題用 Emulation.setEmulatedMedia 固定 light，並印 matchMedia 結果。
 * 🔴 G-216②：--self-test 先跑保證有的 data: 頁（預期 UL=3 DIFF=2 ALPHA=1 SAMEHUE=1 RULES=2 HOVRULE=1）。
 * ⚠ 盲區：shadow DOM／iframe 不數；跨網域樣式表讀不到（blocked）；color-mix 在 computed 已解析成 rgb，只能靠 SAMEHUE 與 RULES 推。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ulcol-'));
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

// 注意：這段是送進頁面的字串；regex 反斜線只寫一層（G-218⑥）
const SCAN = String.raw`(() => {
  // G-39：色彩解析交給瀏覽器 —— computed 會回 color(srgb …/a)、lab()、oklab()，正則抓不到（self-test 第一輪 ALPHA=0 就是這個）
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const parse = c => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = 'rgba(0,0,0,0)'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: Math.round(d[3] / 255 * 100) / 100 }; };
  let rules = 0, hov = 0, blocked = 0; const ruleEx = [], hovEx = [];
  const walk = rs => { for (const r of rs) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) { const t = r.style.cssText; const sel = r.selectorText || '';
        const dc = t.match(/text-decoration-color\s*:\s*[^;]+/g) || [];
        const sh = t.match(/text-decoration\s*:\s*[^;]+/g) || [];
        if ([...dc, ...sh].some(d => /color-mix|currentcolor/i.test(d))) { rules++; if (ruleEx.length < 4) ruleEx.push(sel.slice(0, 40) + ' { ' + [...dc, ...sh].join('; ').slice(0, 90)); }
        if (/:(hover|focus)/.test(sel) && /(text-decoration-color|text-decoration-thickness|text-underline-offset)\s*:/.test(t)) { hov++; if (hovEx.length < 4) hovEx.push(sel.slice(0, 40) + ' { ' + (t.match(/(text-decoration-[a-z]+|text-underline-offset)\s*:\s*[^;]+/g) || []).join('; ').slice(0, 90)); }
      }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  let ul = 0, diff = 0, alpha = 0, same = 0, thk = 0, off = 0; const ex = []; const seen = new Set();
  for (const el of document.querySelectorAll('a')) {
    const cs = getComputedStyle(el);
    if (!/underline/.test(cs.textDecorationLine)) continue;
    if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height || cs.visibility === 'hidden') continue;
    ul++;
    const fc = parse(cs.color), dc = parse(cs.textDecorationColor);
    const near = (x, y) => Math.abs(x - y) <= 3; // canvas 讀回會有 ±1～2 的取整
    const d = fc && dc && (!near(fc.r, dc.r) || !near(fc.g, dc.g) || !near(fc.b, dc.b) || Math.abs(fc.a - dc.a) > .02);
    if (d) diff++;
    if (dc && dc.a < .98) { alpha++; if (fc && near(fc.r, dc.r) && near(fc.g, dc.g) && near(fc.b, dc.b)) same++; }
    if (!/^(auto|from-font)$/.test(cs.textDecorationThickness)) thk++;
    if (cs.textUnderlineOffset !== 'auto') off++;
    const k = cs.color + '|' + cs.textDecorationColor + '|' + cs.textDecorationThickness + '|' + cs.textUnderlineOffset;
    if (!seen.has(k) && ex.length < 6) { seen.add(k); ex.push(el.tagName.toLowerCase() + '.' + (typeof el.className === 'string' ? el.className.split(/\s+/)[0] : '').slice(0, 24) + ' fg=' + cs.color + ' ul=' + cs.textDecorationColor + ' ' + cs.textDecorationStyle + ' thk=' + cs.textDecorationThickness + ' off=' + cs.textUnderlineOffset + ' "' + el.textContent.trim().slice(0, 18) + '"'); }
  }
  return { title: document.title.slice(0, 50), dark: matchMedia('(prefers-color-scheme: dark)').matches, ul, diff, alpha, same, thk, off, rules, hov, blocked, ruleEx, hovEx, ex };
})()`;

const SELF = 'data:text/html,' + encodeURIComponent('<style>.m{text-decoration-color:color-mix(in srgb,currentColor 40%,transparent)}.m:hover{text-decoration-color:currentColor}</style><p><a href="#">plain</a> <a class="m" href="#" style="color:rgb(10,20,30)">mix</a> <a href="#" style="text-decoration-color:red;text-underline-offset:4px">red</a></p>');

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
let urls = process.argv.slice(2);
if (urls[0] === '--self-test') urls = [SELF, ...urls.slice(1)];
for (const url of urls) {
  try {
    await send('Page.navigate', { url });
    await sleep(url.startsWith('data:') ? 800 : 6000);
    await ev('window.scrollTo(0, document.body.scrollHeight/2)'); await sleep(800); await ev('window.scrollTo(0, 0)'); await sleep(400);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.ul === undefined) { console.log(`✗ ${url.slice(0, 80)}  ${JSON.stringify(r).slice(0, 300)}`); continue; }
    console.log(`${url.startsWith('data:') ? '[self-test 預期 UL=3 DIFF=2 ALPHA=1 SAMEHUE=1 RULES=2 HOVRULE=1]' : url}  "${r.title}" dark=${r.dark}\n   UL=${r.ul} DIFF=${r.diff} ALPHA=${r.alpha} SAMEHUE=${r.same} THK=${r.thk} OFF=${r.off} RULES=${r.rules} HOVRULE=${r.hov} blocked=${r.blocked}`);
    for (const e of r.ruleEx) console.log('   rule: ' + e);
    for (const e of r.hovEx) console.log('   hov:  ' + e);
    for (const e of r.ex) console.log('   el:   ' + e);
  } catch (e) { console.log(`✗ ${url.slice(0, 80)}  ${e.message}`); }
}
process.exit(0);
