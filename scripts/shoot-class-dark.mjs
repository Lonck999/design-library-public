/**
 * 產出 tonal-lift 的預覽截圖（淺色 + 深色各一張）。
 * shoot-themes.mjs 用 Emulation.setEmulatedMedia（prefers-color-scheme），
 * 但本 bundle 依原站實測走 body.dark class，所以另外拍。
 */
import { spawn } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'tonal-lift');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9923;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--no-default-browser-check', '--hide-scrollbars',
  '--force-device-scale-factor=2',
  `--user-data-dir=/tmp/tl-shot-${Date.now()}`, 'about:blank'
], { stdio: 'ignore' });

let wsUrl = null;
for (let i = 0; i < 60; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    if (r.ok) { wsUrl = (await r.json()).webSocketDebuggerUrl; break; } } catch {}
  await sleep(200);
}
const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}, sessionId) => new Promise(res => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
});

const { targetId } = (await send('Target.createTarget', { url: 'about:blank' })).result;
const { sessionId } = (await send('Target.attachToTarget', { targetId, flatten: true })).result;
await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);
await send('Emulation.setDeviceMetricsOverride',
  { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false }, sessionId);

for (const [page, dark, out] of [
  ['examples/ui-kit.html', false, 'preview-ui-kit.png'],
  ['examples/ui-kit.html', true,  'preview-ui-kit-dark.png'],
  ['examples/home.html',   false, 'preview-home.png']
]) {
  await send('Page.navigate', { url: 'file://' + path.join(DIR, page) }, sessionId);
  await sleep(1800);
  if (dark) {
    await send('Runtime.evaluate',
      { expression: `document.body.classList.add('dark')` }, sessionId);
    await sleep(600);
  }
  const m = (await send('Page.getLayoutMetrics', {}, sessionId)).result;
  const h = Math.min(Math.ceil(m.cssContentSize.height), 6000);
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: h, deviceScaleFactor: 2, mobile: false }, sessionId);
  await sleep(500);
  const shot = (await send('Page.captureScreenshot', { format: 'png' }, sessionId)).result;
  await writeFile(path.join(DIR, 'assets', out), Buffer.from(shot.data, 'base64'));
  console.log('✓', out, h + 'px');
  await send('Emulation.setDeviceMetricsOverride',
    { width: 1280, height: 1000, deviceScaleFactor: 2, mobile: false }, sessionId);
}

ws.close(); proc.kill();
