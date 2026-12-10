#!/usr/bin/env node
/* _vm-shoot-2026-12-06.mjs — void-mark 預覽圖（由 _sw-shoot 改）：ui-kit 1280 整頁、商品區 1280 視窗內、三個方案的 pill 特寫、forced-colors 商品區（視窗內 —— KNOWN-ISSUES 11-16：captureBeyondViewport 不套 forced-colors）、390 整頁
 * 用法：node scripts/_vm-shoot-2026-12-06.mjs [outDir]   （預設 bundles/void-mark/assets）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, 'bundles/void-mark/assets'));
const URL0 = 'file://' + path.join(ROOT, 'bundles/void-mark/examples/ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-vms-'));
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
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await load(1280, 900, false); await shot('preview-ui-kit.png', true);
await ev(`window.scrollTo(0, document.getElementById('product').getBoundingClientRect().top + scrollY - 20)`); await sleep(200);
await shot('preview-product.png', false);
// 三個方案各一個 pill 列特寫（同一段 markup：淺／inverse／accent-2）
await ev(`(() => { const f = document.querySelector('[data-fixture="scheme-inverse"]'); window.scrollTo(0, f.getBoundingClientRect().top + scrollY - 20); })()`); await sleep(200);
await shot('preview-schemes.png', false);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }, { name: 'prefers-color-scheme', value: 'light' }] });
await load(1280, 900, false);
await ev(`window.scrollTo(0, document.getElementById('product').getBoundingClientRect().top + scrollY - 20)`); await sleep(300);
await shot('preview-forced-colors.png', false);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
await load(390, 844, true); await shot('preview-phone-390.png', true);
kill(); process.exit(0);
