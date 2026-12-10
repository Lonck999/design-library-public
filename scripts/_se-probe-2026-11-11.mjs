#!/usr/bin/env node
/* _se-probe-2026-11-11.mjs — clerk.com：列出 class 帶 spring 的元素（樣式表那批，不是 inline 那批），並對 group-hover 那組實際 hover 後逐 8ms 取樣 scale
 * 用法：node scripts/_se-probe-2026-11-11.mjs
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sep-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT','SIGTERM','SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/' }); await sleep(7000);
for (let i = 1; i <= 8; i++) { await ev(`scrollTo(0, innerHeight*${i})`); await sleep(300); } await ev('scrollTo(0,0)'); await sleep(400);
const list = await ev(`(() => [...document.querySelectorAll('[class*="spring"]')].map((el, i) => { el.dataset.sp = i; const r = el.getBoundingClientRect(); const g = el.closest('.group, [class*="group/"]');
  return { i, tag: el.tagName.toLowerCase(), cls: el.getAttribute('class').match(/\\S*spring\\S*/g).join(' ').slice(0, 160), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), group: g ? (g.tagName.toLowerCase() + ' ' + (g.textContent || '').trim().slice(0, 40)) : null }; }))()`);
console.log('class 帶 spring 的元素：' + list.length);
for (const e of list) console.log(`  #${e.i} ${e.tag} y=${e.y} ${e.w}x${e.h} group=${e.group}\n      ${e.cls}`);
// hover 第一個 group-hover scale 的祖先 group，取樣
const tgt = list.find(e => /group-hover.*scale_spring/.test(e.cls) && e.w > 0);
if (tgt) {
  const pt = await ev(`(() => { const el = document.querySelector('[data-sp="${tgt.i}"]'); const g = el.closest('.group'); g.scrollIntoView({ block: 'center' }); const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, s0: getComputedStyle(el).scale, o0: getComputedStyle(el).opacity, gc: getComputedStyle(el).gridTemplateColumns }; })()`);
  await sleep(400);
  const pt2 = await ev(`(() => { const g = document.querySelector('[data-sp="${tgt.i}"]').closest('.group'); const r = g.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await ev(`window.__s = []; (() => { const el = document.querySelector('[data-sp="${tgt.i}"]'); const t0 = performance.now(); const tick = () => { const cs = getComputedStyle(el); __s.push([Math.round(performance.now() - t0), +cs.scale || 1, +cs.opacity]); if (performance.now() - t0 < 900) setTimeout(tick, 4); }; tick(); })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt2.x, y: pt2.y });
  await sleep(1000);
  const s = await ev('__s');
  const sc = s.map(r => r[1]);
  console.log(`\nhover #${tgt.i}：起點 scale=${pt.s0} opacity=${pt.o0}；取樣 ${s.length} 筆；scale 最大 ${Math.max(...sc).toFixed(4)}、最終 ${sc.at(-1).toFixed(4)}`);
  const seq = []; let l = null; for (const r of s) { const v = r[1].toFixed(3); if (v !== l) { seq.push(r[0] + ':' + v); l = v; } } console.log('  ' + seq.join(' '));
  console.log(`RESULT hover_peak=${Math.max(...sc).toFixed(4)} hover_end=${sc.at(-1).toFixed(4)}`);
}
kill(); process.exit(0);
