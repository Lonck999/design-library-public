#!/usr/bin/env node
/* _rf-diag-2026-11-30.mjs — ritual-focal 擷取診斷：full.png 只有 900 高 ⇒ 量頁高、捲動容器、開著的 dialog／popup */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-rfd-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1440,900', '--hide-scrollbars'], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/' });
await sleep(8000);
console.log(JSON.stringify(await ev(`(() => {
  const de = document.documentElement, b = document.body;
  const scrollers = [...document.querySelectorAll('*')].filter(e => { const s = getComputedStyle(e); return /(auto|scroll)/.test(s.overflowY) && e.scrollHeight > e.clientHeight + 50 && e.clientHeight > 300; }).map(e => e.tagName + '.' + (e.className || '').toString().slice(0, 40) + ' ' + e.clientHeight + '/' + e.scrollHeight);
  const dialogs = [...document.querySelectorAll('dialog[open], [aria-modal=true], [role=dialog]')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map(e => e.tagName + '.' + (e.className || '').toString().slice(0, 60));
  const fixed = [...document.querySelectorAll('body *')].filter(e => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return (s.position === 'fixed') && r.width * r.height > 1440 * 900 * 0.3 && s.visibility !== 'hidden' && +s.opacity > 0.1; }).map(e => e.tagName + '.' + (e.className || '').toString().slice(0, 60));
  return { deH: de.scrollHeight, bH: b.scrollHeight, deOv: getComputedStyle(de).overflow, bOv: getComputedStyle(b).overflow, bH2: getComputedStyle(b).height, scrollers, dialogs, fixed, sections: [...document.querySelectorAll('main > *, main .shopify-section, body > .shopify-section')].slice(0, 30).map(e => (e.id || e.className).toString().slice(0, 50) + ' h=' + Math.round(e.getBoundingClientRect().height)) };
})()`), null, 1));
kill(); process.exit(0);
