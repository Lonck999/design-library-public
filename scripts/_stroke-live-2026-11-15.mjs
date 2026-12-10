#!/usr/bin/env node
/* _stroke-live-2026-11-15.mjs — 新分類候選實測：-webkit-text-stroke（描邊字）在頁面上是不是「有規則的設計手法」。
 *
 * 承 KNOWN-ISSUES 11-13 OPEN：`-webkit-text-stroke` bundle=0／capture=106，10-29 被 grep 選項 bug 錯判「不是缺口」。
 * capture 那 106 筆大多是 UA reset 的 `-webkit-text-stroke: unset`（all: unset 展開），不是設計 ⇒ 要量頁面上真的有寬度的元素。
 * 量：
 *   HIT    computed -webkit-text-stroke-width > 0 且有可見文字的元素數
 *   FILL   其中 -webkit-text-fill-color 為透明（空心字）的數量
 *   PO     paint-order 不是 normal（描邊畫在填色底下，粗描邊不吃字形）的數量
 *   REL    寬度與 font-size 的比值（em 相對 → 字放大描邊跟著放大）
 *   VAR    樣式表裡 -webkit-text-stroke* 值含 var( 的規則數（token 化）
 * ⚠ 盲區：shadow DOM／iframe 不數；只量 1280 寬當下 DOM；hover 才出現的描邊量不到。
 * 用法：node scripts/_stroke-live-2026-11-15.mjs <url> [url...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ts-'));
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
  let ruleN = 0, varN = 0, blocked = 0; const ruleEx = [];
  const walk = rules => { for (const r of rules) {
      if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch { blocked++; } }
      if (r.style) { const t = r.style.cssText; const m = t.match(/-webkit-text-stroke[\\w-]*:\\s*([^;]+)/g);
        if (m) for (const d of m) { if (/:\\s*(unset|initial|inherit|revert|0px|0)\\s*(!important)?$/.test(d)) continue; ruleN++; if (/var\\(/.test(d)) varN++; if (ruleEx.length < 6) ruleEx.push((r.selectorText||'').slice(0,40) + ' { ' + d.slice(0,60)); } }
      if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch { blocked++; } }
  const hits = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); const w = parseFloat(cs.webkitTextStrokeWidth);
    if (!(w > 0)) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) || el.matches('[data-text],[data-puff]');
    if (!own) continue;
    const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue;
    hits.push({ tag: el.tagName.toLowerCase() + (el.className && typeof el.className === 'string' ? '.' + el.className.split(/\\s+/)[0].slice(0,24) : ''),
      w, fs: parseFloat(cs.fontSize), fill: cs.webkitTextFillColor, color: cs.color, sc: cs.webkitTextStrokeColor, po: cs.paintOrder,
      txt: (el.textContent || '').trim().slice(0, 18) });
  }
  const hollow = hits.filter(h => /rgba\\(.*, 0\\)$|transparent/.test(h.fill)).length;
  const po = hits.filter(h => h.po !== 'normal').length;
  return { title: document.title.slice(0, 50), hit: hits.length, hollow, po, ruleN, varN, blocked, ruleEx, ex: hits.slice(0, 6) };
})()`;

await send('Page.enable'); await send('Runtime.enable');
for (const url of process.argv.slice(2)) {
  try {
    await send('Page.navigate', { url });
    await sleep(6000);
    await ev('window.scrollTo(0, document.body.scrollHeight/2)'); await sleep(800); await ev('window.scrollTo(0, 0)'); await sleep(400);
    const r = await ev(SCAN);
    if (!r || r.exceptionDetails || r.hit === undefined) { console.log(`✗ ${url}  ${JSON.stringify(r).slice(0, 200)}`); continue; }
    console.log(`${url}  "${r.title}"\n   HIT=${r.hit} HOLLOW=${r.hollow} PO=${r.po} RULES=${r.ruleN} VAR=${r.varN} blocked=${r.blocked}`);
    for (const e of r.ruleEx) console.log('   rule: ' + e);
    for (const h of r.ex) console.log(`   el: ${h.tag} w=${h.w} fs=${h.fs} rel=${(h.w/h.fs).toFixed(3)} fill=${h.fill} sc=${h.sc} po=${h.po} "${h.txt}"`);
  } catch (e) { console.log(`✗ ${url}  ${e.message}`); }
}
process.exit(0);
