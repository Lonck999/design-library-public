#!/usr/bin/env node
/* _sl-pill-2026-11-12.mjs — airbnb 首頁搜尋列：點第 1 段 → 第 2 段，追蹤白色選取塊（bg #FFF、r 32px、有陰影）的
 * class、computed transition，以及從第 1 段滑到第 2 段時 left/right 的逐 8ms 軌跡（看前緣、後緣是不是不同曲線、有沒有過衝）。
 * 用法：node scripts/_sl-pill-2026-11-12.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-slp-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
await send('Page.enable');
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/' }); await sleep(7000);
console.log(await ev(`(() => { document.querySelector('[data-testid="structured-search-input-field-query"]').click(); return 'seg1'; })()`));
await sleep(1500);
const info = await ev(`(() => {
  const p = [...document.querySelectorAll('form div')].find(e => { const c = getComputedStyle(e); return c.backgroundColor === 'rgb(255, 255, 255)' && c.borderRadius === '32px' && c.boxShadow !== 'none'; });
  if (!p) return null; window.__pill = p; const c = getComputedStyle(p), b = p.getBoundingClientRect();
  return { cls: p.getAttribute('class'), pos: c.position, left: c.left, right: c.right, w: b.width, x: b.left, tr: c.transition, segs: [...document.querySelectorAll('form [role=button], form button, form input')].map(e => (e.getAttribute('data-testid') || e.textContent.trim()).slice(0, 30)).slice(0, 12) };
})()`);
console.log(JSON.stringify(info, null, 1));
if (info) {
  await ev(`(() => { window.__tr = []; const t0 = performance.now(); const p = window.__pill; const tick = () => { const b = p.getBoundingClientRect(); window.__tr.push([Math.round(performance.now() - t0), +b.left.toFixed(1), +b.right.toFixed(1)]); if (performance.now() - t0 < 1100) setTimeout(tick, 8); }; tick();
    const nx = [...document.querySelectorAll('form [role=button], form div[data-testid]')].find(e => /little-search-date|structured-search-input-field-split-dates-0|日期|時間/.test((e.getAttribute('data-testid') || '') + e.textContent));
    (nx || document.querySelector('form [role=button]')).click(); return 'go'; })()`);
  await sleep(1400);
  const tr = await ev('window.__tr');
  const L0 = tr[0][1], R0 = tr[0][2], L1 = tr.at(-1)[1], R1 = tr.at(-1)[2];
  console.log(`left ${L0} → ${L1}  right ${R0} → ${R1}  樣本 ${tr.length}`);
  const prog = (v, a, b) => b === a ? 0 : (v - a) / (b - a);
  const firstMove = k => tr.find(r => Math.abs(r[k] - tr[0][k]) > 0.5)?.[0];
  console.log('left 起動 ms', firstMove(1), ' right 起動 ms', firstMove(2));
  console.log('left 進度峰值', Math.max(...tr.map(r => prog(r[1], L0, L1))).toFixed(4), ' right 進度峰值', Math.max(...tr.map(r => prog(r[2], R0, R1))).toFixed(4));
  console.log(tr.filter((_, i) => i % 6 === 0).map(r => r.join(':')).join('  '));
  const c2 = await ev(`(() => { const c = getComputedStyle(window.__pill); return { cls: window.__pill.getAttribute('class'), tr: c.transition }; })()`);
  console.log('after', JSON.stringify(c2));
}
kill(); process.exit(0);
