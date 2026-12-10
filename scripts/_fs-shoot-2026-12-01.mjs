#!/usr/bin/env node
/* _fs-shoot-2026-12-01.mjs — focus-step 預覽：1280 與 390 寬整頁（lazy 圖改 eager、等全部 decode 完才拍）
 *   → assets/preview-ui-kit.png、assets/preview-phone-390.png；輪播三個狀態 × 1280／390 → assets/preview-carousel-<w>-<n>.png
 *   ⚠ 整頁截圖（captureBeyondViewport）時 vh 會跟著頁高變（KNOWN-ISSUES 10-28 WATCH）⇒ hero 另拍視窗內截圖 preview-hero-<w>.png
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
const DIR = path.resolve('bundles/focus-step');
const TYPES = { '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.html': 'text/html; charset=utf-8' };
const srv = http.createServer((req, res) => { const p = path.join(DIR, decodeURIComponent(req.url.split('?')[0])); try { const b = readFileSync(p); res.writeHead(200, { 'content-type': TYPES[path.extname(p)] || 'application/octet-stream' }); res.end(b); } catch { res.writeHead(404); res.end(); } });
await new Promise(r => srv.listen(0, '127.0.0.1', r));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9200 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-fss-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} try { srv.close(); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let url; for (let i = 0; i < 60 && !url; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); url = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!url) await sleep(300); }
const sock = new WebSocket(url); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
await send('Page.enable');
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] });
async function full(w, dpr, file, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: 900, deviceScaleFactor: dpr, mobile });
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/examples/ui-kit.html` }); await sleep(800);
  await ev(`(async () => { document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); return 1; })()`);
  await sleep(400);
  const h = await ev('document.documentElement.scrollHeight');
  const shot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip: { x: 0, y: 0, width: w, height: h, scale: 1 } });
  writeFileSync(path.join(DIR, 'assets', file), Buffer.from(shot.result.data, 'base64'));
  console.log(file, w, '×', h, '@', dpr);
}
await full(1280, 2, 'preview-ui-kit.png', false);
await full(390, 2, 'preview-phone-390.png', true);
for (const [w, h, mobile] of [[1280, 800, false], [390, 844, true]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile });
  await send('Page.navigate', { url: `http://127.0.0.1:${srv.address().port}/examples/ui-kit.html` }); await sleep(800);
  await ev(`(async () => { document.querySelectorAll('img').forEach(i => i.loading = 'eager'); await document.fonts.ready; await Promise.all([...document.images].map(i => i.decode().catch(() => 0))); return 1; })()`);
  await sleep(300);
  let shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(path.join(DIR, 'assets', `preview-hero-${w}.png`), Buffer.from(shot.result.data, 'base64'));
  console.log(`preview-hero-${w}.png`);
  for (let t = 0; t < 3; t++) {
    const r = await ev(`(async () => { const root = document.querySelector('[data-demo=carousel]'); FocusStep.show(root, ${t}); await new Promise(r => setTimeout(r, 300)); root.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 200)); const b = root.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, w: b.width, h: b.height }; })()`);
    shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: r.x, y: r.y, width: r.w, height: r.h, scale: 1 } });
    writeFileSync(path.join(DIR, 'assets', `preview-carousel-${w}-${t + 1}.png`), Buffer.from(shot.result.data, 'base64'));
    console.log(`preview-carousel-${w}-${t + 1}.png`, r.w, '×', r.h);
  }
}
kill();
