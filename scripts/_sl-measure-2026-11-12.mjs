#!/usr/bin/env node
/* _sl-measure-2026-11-12.mjs — 量 airbnb 首頁與搜尋結果頁幾個要重現的元件的 computed 外觀（不量動作）。
 * 目標：搜尋膠囊（外框、分段、搜尋鈕）、分段選取時的白色指示塊、地圖價格標記膠囊、切換開關（若頁面上有）。
 * 輸出每個命中元素的 w×h、背景、圓角、陰影、邊框、字級/字重、transition（原樣）。
 * 用法：node scripts/_sl-measure-2026-11-12.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-slm-'));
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
const DESC = `(sel, label, n = 4) => [...document.querySelectorAll(sel)].filter(e => e.getBoundingClientRect().width > 1).slice(0, n).map(e => {
  const c = getComputedStyle(e), b = e.getBoundingClientRect();
  return label + ' ' + e.tagName.toLowerCase() + ' ' + Math.round(b.width) + 'x' + Math.round(b.height) + ' @' + Math.round(b.left) + ',' + Math.round(b.top)
    + ' | bg ' + c.backgroundColor + (c.backgroundImage !== 'none' ? ' img ' + c.backgroundImage.slice(0, 60) : '')
    + ' | r ' + c.borderRadius + ' | sh ' + c.boxShadow.slice(0, 90) + ' | bd ' + c.border.slice(0, 30)
    + ' | font ' + c.fontSize + '/' + c.lineHeight + ' ' + c.fontWeight + ' ' + c.color
    + ' | pad ' + c.padding + ' | tr ' + c.transition.slice(0, 140) + ' | 「' + (e.textContent || '').trim().slice(0, 20) + '」';
})`;
await send('Page.enable');
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/' }); await sleep(7000);
const out = await ev(`(() => { const d = ${DESC}; return [
  ...d('[data-testid="structured-search-input-field-query"]', 'seg1', 1),
  ...d('[data-testid="structured-search-input-field-query"]', 'seg1-parent', 0),
  ...d('[role=search]', 'search', 2),
  ...d('[data-testid="structured-search-input-search-button"]', 'btn', 1),
  ...d('[data-testid="structured-search-input-search-button"] *', 'btn-inner', 3),
  ...d('[data-testid*="ProminentMarkerPill"]', 'marker', 2),
  ...d('[data-testid*="ProminentMarkerPill"] *', 'marker-in', 6),
  ...d('[role=switch]', 'switch', 2),
  ...d('[role=switch] *', 'switch-in', 4),
  ...d('[role=search] *', 'search-in', 14),
]; })()`);
for (const l of out || []) console.log(l);
const clk = await ev(`(() => { const e = document.querySelector('[data-testid="structured-search-input-field-query"]'); if (!e) return 'no seg'; e.click(); return 'clicked'; })()`);
console.log('\n--- ' + clk); await sleep(1500);
const out2 = await ev(`(() => { const d = ${DESC}; return [...d('form *', 'after', 400)].filter(s => !/sh none/.test(s) || /bg rgb\\(2/.test(s)).slice(0, 14); })()`);
for (const l of out2 || []) console.log(l);
kill(); process.exit(0);
