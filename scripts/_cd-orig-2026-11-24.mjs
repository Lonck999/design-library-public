#!/usr/bin/env node
/* _cd-orig-2026-11-24.mjs — careem-dir 原站實測（寫 bundle 前先量，G-197／G-220／G-222⑦）
 *
 * 對 ar-AE 與 en-AE 兩頁各量（1280×900，light）：
 *   BIDI   computed unicode-bidi ≠ normal 的可見元素，依 tag＋值分組（live 量到 117，來源未知）
 *   FLIP   computed scale/transform 為 -1 的可見元素：tag／class／aria／所在連結文字
 *   DIRRULE 樣式表裡選擇器含 :dir( 的規則（全文），以及頁上被它選中的可見元素數
 *   FADE   .edge-fade 元素的 computed mask-image（看 RTL 角度是否真的 270deg）
 *   LOGIC  頁上可見元素 class 裡的邏輯／物理 utility 計數
 *   ATTR   live DOM 的 [dir]、[lang] 分布
 *   TYPE   body／h1／按鈕 font-family 與 letter-spacing
 *   PAIR   兩頁同一個 class 串（前 60 字）的元素各取前 12 個，比 x 中心是否 ≈ W−x（鏡像）
 * 用法：node scripts/_cd-orig-2026-11-24.mjs [ar-url] [en-url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-cd-'));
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
  const vis = el => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const all = [...document.body.querySelectorAll('*')];
  const W = document.documentElement.clientWidth;
  const bidi = {}; const flips = []; const fades = [];
  for (const el of all) { if (!vis(el)) continue; const cs = getComputedStyle(el);
    if (cs.unicodeBidi !== 'normal') { const k = el.tagName.toLowerCase() + ' ' + cs.unicodeBidi + (el.hasAttribute('dir') ? ' [dir=' + el.getAttribute('dir') + ']' : ''); bidi[k] = (bidi[k] || 0) + 1; }
    if (/^matrix\(-1,/.test(cs.transform) || /^-1( |$)/.test(cs.scale)) { const a = el.closest('a,button'); flips.push({ tag: el.tagName.toLowerCase(), cls: (el.getAttribute('class') || '').slice(0, 90), scale: cs.scale, transform: cs.transform, host: a ? (a.tagName + ' ' + (a.getAttribute('aria-label') || a.textContent.trim()).slice(0, 40)) : '-', x: Math.round(el.getBoundingClientRect().left) }); }
    if (el.classList.contains('edge-fade')) fades.push({ mask: (cs.maskImage || cs.webkitMaskImage).slice(0, 140), attrs: [...el.attributes].map(a => a.name).filter(n => n.startsWith('data-fade')).join(','), angle: cs.getPropertyValue('--edge-fade-angle') });
  }
  const dirRules = []; let blocked = 0;
  const walk = rs => { for (const r of rs) { if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.selectorText && /:dir\(/.test(r.selectorText)) { let n = 0; try { n = [...document.querySelectorAll(r.selectorText)].filter(vis).length; } catch {} dirRules.push({ sel: r.selectorText.slice(0, 120), body: r.style.cssText.slice(0, 160), onPage: n }); }
      if (r.cssRules) walk(r.cssRules); } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const logic = {};
  const LRE = /^(?:[a-z0-9]+:)*(-?m[sexylr]-|p[sexylr]-|-?(?:start|end|left|right|inset-x)-|text-(?:start|end|left|right)$|border-[selr](?:-|$)|rounded-[selr][selr]?(?:-|$)|-?translate-x-|space-x-|scroll-[mp][selr]-|rtl:|ltr:)/;
  for (const el of all) { if (!vis(el)) continue; for (const c of el.classList) { const m = LRE.exec(c); if (m) { const k = c.replace(/-[\d./\[\]a-z%()_,]+$/,'-*'); logic[k] = (logic[k] || 0) + 1; } } }
  const attr = {}; for (const el of document.querySelectorAll('[dir],[lang]')) { const k = el.tagName.toLowerCase() + (el.hasAttribute('dir') ? ' dir=' + el.getAttribute('dir') : '') + (el.hasAttribute('lang') ? ' lang=' + el.getAttribute('lang') : ''); attr[k] = (attr[k] || 0) + 1; }
  const ty = sel => { const el = document.querySelector(sel); if (!el) return null; const cs = getComputedStyle(el); return { sel, ff: cs.fontFamily.slice(0, 80), ls: cs.letterSpacing, fs: cs.fontSize, fw: cs.fontWeight, lh: cs.lineHeight, ta: cs.textAlign, dir: cs.direction }; };
  const type = ['body', 'h1', 'h2', 'header a', 'button', 'p'].map(ty).filter(Boolean);
  const pairs = all.filter(vis).filter(el => !el.children.length && el.textContent.trim()).slice(0, 400).map(el => { const r = el.getBoundingClientRect(); return { k: (el.getAttribute('class') || el.tagName).slice(0, 60), cx: Math.round(r.left + r.width / 2), y: Math.round(r.top + scrollY), w: Math.round(r.width) }; });
  return { url: location.href, dir: document.documentElement.dir, W, bidi, flips, fades, dirRules, blocked, logic, attr, type, pairs };
})()`;

async function run(url) {
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
  await send('Page.navigate', { url });
  await sleep(9000);
  await ev('window.scrollTo(0, document.body.scrollHeight); new Promise(r=>setTimeout(r,2500))');
  await ev('window.scrollTo(0,0); new Promise(r=>setTimeout(r,1500))');
  return ev(SCAN);
}
const [AR = 'https://api.example.com/ar-AE/', EN = 'https://api.example.com/en-AE/'] = process.argv.slice(2);
const out = {};
for (const u of [AR, EN]) {
  const r = await run(u); out[u] = r;
  console.log(`\n== ${r.url}  dir=${r.dir}  W=${r.W}  blocked=${r.blocked}`);
  console.log('BIDI', JSON.stringify(r.bidi));
  console.log('FLIP', r.flips.length); for (const f of r.flips) console.log('   ', JSON.stringify(f));
  console.log('FADE', JSON.stringify(r.fades));
  console.log('DIRRULE', r.dirRules.length); for (const d of r.dirRules) console.log('   ', d.onPage, d.sel, '{', d.body, '}');
  console.log('LOGIC', JSON.stringify(r.logic));
  console.log('ATTR', JSON.stringify(r.attr));
  for (const t of r.type) console.log('TYPE', JSON.stringify(t));
}
// PAIR：同 class 串的葉節點，ar 的 cx 是否 ≈ W − en 的 cx
const a = out[AR].pairs, e = out[EN].pairs, W = out[AR].W;
const byK = arr => { const m = new Map(); for (const p of arr) { if (!m.has(p.k)) m.set(p.k, []); m.get(p.k).push(p); } return m; };
const ma = byK(a), me = byK(e); let tot = 0, mir = 0, same = 0; const odd = [];
for (const [k, la] of ma) { const le = me.get(k); if (!le) continue; for (let i = 0; i < Math.min(la.length, le.length, 12); i++) { if (la[i].y > 900) continue; tot++; const d = Math.abs(la[i].cx - (W - le[i].cx)); if (d <= 6) mir++; else if (Math.abs(la[i].cx - le[i].cx) <= 6) same++; else if (odd.length < 12) odd.push(`${k} ar=${la[i].cx} en=${le[i].cx} W-en=${W - le[i].cx}`); } }
console.log(`\nPAIR（首屏 y≤900）同 class 葉節點 ${tot}：鏡像 ${mir}／原位 ${same}／其他 ${tot - mir - same}`);
for (const o of odd) console.log('   ', o);
writeFileSync(path.join(process.env.TMPDIR || '/tmp', 'cd-orig.json'), JSON.stringify(out, null, 1));
kill(); process.exit(0);
