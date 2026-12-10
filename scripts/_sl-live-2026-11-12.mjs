#!/usr/bin/env node
/* _sl-live-2026-11-12.mjs — airbnb 首頁互動後，哪些可見元素的 computed transition 用到「有回彈」的 linear()（峰值 > 1.005）。
 * 為什麼要這支：capture 的 page.html 裡，回彈 token 那幾條規則的 class 0 處 —— 只有 springs-fast（無回彈）在首頁靜態 DOM 上。
 * 回彈多半掛在互動後才 render 的元件（搜尋列的選取膠囊、展開面板）。這支依序：靜態 → 點搜尋列第 1 段 → 點第 2 段 → 捲動 400px，
 * 每一步列出 USE（含 linear( 的可見元素）與其中有回彈的元素：tag.class、transition-property、duration、峰值。
 * 用法：node scripts/_sl-live-2026-11-12.mjs [url]
 * ⚠ 盲區：shadow DOM、iframe、WAAPI（不出現在 computed style）。只量 1280 寬。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sll-'));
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
const SCAN = `(() => {
  const RX = /linear\\(([^()]*)\\)/g;
  const peak = s => { let p = 0; for (const m of s.matchAll(RX)) { const v = m[1].split(',').map(x => parseFloat(x)); if (v.length >= 3) p = Math.max(p, ...v); } return p; };
  let use = 0; const bouncy = [];
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el); const t = cs.transitionTimingFunction;
    if (!t.includes('linear(')) continue;
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2 || cs.visibility === 'hidden') continue;
    use++; const p = peak(t);
    if (p > 1.005) bouncy.push("[" + (el.closest("[data-testid]")?.getAttribute("data-testid") || "-") + " 「" + (el.textContent || "").trim().slice(0, 16) + "」] " + el.tagName.toLowerCase() + '.' + (el.getAttribute('class') || '').split(' ').slice(0, 3).join('.') + ' prop=' + cs.transitionProperty.slice(0, 50) + ' dur=' + cs.transitionDuration.slice(0, 40) + ' peak=' + p.toFixed(4) + ' ' + Math.round(b.width) + 'x' + Math.round(b.height));
  }
  return { use, bouncy };
})()`;
const CLICK = n => `(() => { const c = [...document.querySelectorAll('[data-testid*="structured-search-input-field"], [role=search] [role=button], header button, header [role=button]')].filter(e => e.getBoundingClientRect().width > 40);
  const e = c[${n}]; if (!e) return 'none(' + c.length + ')'; e.click(); return (e.getAttribute('data-testid') || e.textContent.trim()).slice(0, 40) + ' /' + c.length; })()`;
await send('Page.enable');
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/' }); await sleep(7000);
const report = async label => { const r = await ev(SCAN); console.log(`\n== ${label}  USE=${r.use}  回彈=${r.bouncy.length}`); for (const b of r.bouncy.slice(0, 12)) console.log('   ' + b); };
await report('靜態');
for (const n of [0, 1, 2]) { console.log('click', await ev(CLICK(n))); await sleep(1500); await report(`點第 ${n + 1} 個候選後`); }
await ev('scrollTo(0, 400)'); await sleep(1200); await report('捲 400px');
kill(); process.exit(0);
