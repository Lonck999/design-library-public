#!/usr/bin/env node
/* _hg-shoot-2026-11-04.mjs — hydrate-gate 預覽圖（含閘門關著的對照）（真瀏覽器、量 computed／幾何）
 *
 * 用法：node scripts/_hg-claims-2026-11-04.mjs            # 驗 bundles/part-seam
 *       BUNDLE_DIR=/tmp/x node scripts/_hg-claims-2026-11-04.mjs   # 驗副本（負向控制用）
 * exit 0 = 全過；1 = 有紅
 *
 * 每條主張的預期值都寫死（原站實測值來自 _hg-live-2026-11-04.mjs 線上量測）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, existsSync, statSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DIR = process.env.BUNDLE_DIR || path.join(ROOT, 'bundles', 'hydrate-gate');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'hgshoot-'));

const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const p = path.join(DIR, decodeURIComponent(new URL(req.url, 'http://api.example.com').pathname));
  if (!p.startsWith(DIR) || !existsSync(p) || statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}`;

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--window-size=1440,900',
], { stdio: 'ignore' });
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} try { server.close(); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { return (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; }
    catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}
const sock = await new Promise(async (res, rej) => { const s = new WebSocket(await wsUrl()); s.onopen = () => res(s); s.onerror = () => rej(new Error('ws')); });
let id = 0; const pending = new Map();
sock.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

async function open(url, w = 1440, h = 900) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }, sessionId);
  /* G-？(bulkhead ⑤)：headless 會跟 macOS 外觀切深色 —— 鎖淺色，本份不跟系統 */
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 1500));
  await ev(sessionId, 'document.fonts.ready.then(()=>1)');
  return { targetId, sessionId };
}
async function ev(sessionId, expr) {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }, sessionId);
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
}

import { writeFileSync } from 'node:fs';
for (const [q, out, w] of [['', 'assets/preview-ui-kit.png', 1280]]) {
  const s = await open(`${BASE}/examples/ui-kit.html${q}`, w, 900);
  const hgt = await ev(s.sessionId, 'document.documentElement.scrollHeight');
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: hgt, deviceScaleFactor: 1, mobile: false }, s.sessionId);
  await new Promise(r => setTimeout(r, 800));
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true }, s.sessionId);
  writeFileSync(path.join(DIR, out), Buffer.from(r.result.data, 'base64'));
  console.log('✓', out, w + '×' + hgt);
}
sock.close(); kill(); process.exit(0);
