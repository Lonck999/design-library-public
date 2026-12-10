#!/usr/bin/env node
/* _qg-shoot-2026-11-27.mjs — quorum-grid 窄層預覽：390 寬整頁截圖 → assets/preview-phone-390.png
 * shoot-bundle 只拍 1280 寬（寬層 4 欄）；本份的窄層模板（2 欄、領頭正方形、5 張錯開半格）要另拍才看得到。 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
const DIR = path.resolve('bundles/quorum-grid');
const srv = http.createServer((req, res) => { const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0])); try { const b = readFileSync(p); res.writeHead(200, { 'content-type': p.endsWith('.css') ? 'text/css' : p.endsWith('.js') ? 'text/javascript' : 'text/html; charset=utf-8' }); res.end(b); } catch { res.writeHead(404); res.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-qgs-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let url; for (let i = 0; i < 60 && !url; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); url = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!url) await sleep(300); }
const sock = new WebSocket(url); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: false });
await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/examples/ui-kit.html` }); await sleep(1200);
const m = await send('Runtime.evaluate', { expression: 'document.documentElement.scrollHeight', returnByValue: true });
const h = m.result.result.value;
const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: 390, height: h, scale: 1 } });
writeFileSync(path.join(DIR, 'assets/preview-phone-390.png'), Buffer.from(shot.result.data, 'base64'));
console.log('preview-phone-390.png', 390, '×', h);
kill();
