#!/usr/bin/env node
/* _sw-shoot-2026-12-05.mjs — sweep-rim 預覽圖：ui-kit 1280 整頁、390 整頁、1280 角色表 hover 次按鈕（深／淺各一張，視窗內）（由 _rc-shoot 改）
 * 用法：node scripts/_rc-shoot-2026-12-04.mjs [outDir]   （預設 bundles/sweep-rim/assets）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/sweep-rim/assets'));
const URL0 = 'file://' + path.join(ROOT, 'bundles/sweep-rim/examples/ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sws-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async e => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result?.result?.value;
async function load(w, h, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
  await send('Page.navigate', { url: URL0 }); await sleep(1200); await ev('document.fonts.ready.then(() => 1)');
}
async function shot(file, full) {
  let p = {};
  if (full) { const H = await ev('document.documentElement.scrollHeight'); const W = await ev('document.documentElement.clientWidth'); p = { captureBeyondViewport: true, clip: { x: 0, y: 0, width: W, height: H, scale: 1 } }; }
  const r = await send('Page.captureScreenshot', { format: 'png', ...p });
  writeFileSync(path.join(OUT, file), Buffer.from(r.result.data, 'base64')); console.log('✔', file);
}
await send('Page.enable'); await send('Runtime.enable');
await load(1280, 900, false); await shot('preview-ui-kit.png', true);
// hover 角色表的次按鈕：深色表面一張、淺色表面一張（等掃入 .2s）
for (const [host, file] of [['role-dark', 'preview-hover-dark.png'], ['role-light', 'preview-hover-light.png']]) {
  await ev(`document.querySelector('[data-host="${host}"]').scrollIntoView({block:'center'})`); await sleep(300);
  const b = await ev(`(() => { const r = document.querySelector('[data-host="${host}"]').getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: b.x, y: b.y }); await sleep(600);
  const st = await ev(`[...document.querySelectorAll('[data-host^="role-"]')].map(e => e.dataset.host + ':' + getComputedStyle(e, '::after').clipPath + ':' + e.matches(':hover')).join(' ')`);
  console.log('  ', file, 'at', Math.round(b.x), Math.round(b.y), st);
  await shot(file, false);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 2, y: 2 }); await sleep(400);
}
await load(390, 844, true); await shot('preview-phone-390.png', true);
kill(); process.exit(0);
