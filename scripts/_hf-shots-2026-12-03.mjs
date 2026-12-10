#!/usr/bin/env node
/* _hf-shots-2026-12-03.mjs — hex-floor（複製自 _gg-shots） 預覽圖：1280 深色整頁、390 深色整頁、1280 淺色整頁
 * node:http 伺服（與主張同）；等 document.fonts.ready 再拍。截圖是 sRGB —— 看不到 P3 升級，那要在 P3 螢幕上開 ui-kit.html。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import http from 'node:http'; import os from 'node:os'; import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIR = path.join(ROOT, 'bundles/hex-floor');
const MIME = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.woff2': 'font/woff2' };
const srv = http.createServer((q, s) => { const p = path.join(DIR, decodeURIComponent(q.url.split('?')[0])); if (!existsSync(p)) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); s.end(readFileSync(p)); });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hfs-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let ws; for (let i = 0; i < 60 && !ws; i++) { try { ws = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!ws) await sleep(300); }
const sock = new WebSocket(ws); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable');
for (const [name, w, h, mob, dark] of [['preview-ui-kit', 1280, 900, false, true], ['preview-phone-390', 390, 844, true, true], ['preview-light-1280', 1280, 900, false, false]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: mob });
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/examples/ui-kit.html` });
  await sleep(1200);
  await ev(`document.documentElement.classList.toggle('dark', ${dark}); document.documentElement.classList.toggle('light', !${dark}); document.fonts.ready.then(() => 1)`);
  await sleep(400);
  const H = await ev('document.documentElement.scrollHeight');
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: H, scale: 1 } });
  const out = path.join(DIR, 'assets', name + '.png'); writeFileSync(out, Buffer.from(r.result.data, 'base64'));
  console.log(`${out}  ${w}×${H}`);
}
kill();
