#!/usr/bin/env node
/* _dh-shoot-2026-12-08.mjs — dash-hang 額外預覽圖：深色 1280（參考線開）、淺色 390 整頁、高對比 1280
 * ⚠ KNOWN-ISSUES 11-16：captureBeyondViewport 不套 forced-colors ⇒ 高對比那張只截視窗
 * ⚠ KNOWN-ISSUES 12-07 WATCH：第一次 navigate 不套 forced-colors ⇒ 先載一次暖機（那張刪掉）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = path.join(ROOT, 'bundles/dash-hang');
const URL_ = pathToFileURL(path.join(B, 'examples/ui-kit.html')).href;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dhs-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--hide-scrollbars', '--allow-file-access-from-files'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let wsu; for (let i = 0; i < 60 && !wsu; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); wsu = l.find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!wsu) await sleep(300); }
const sock = new WebSocket(wsu); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = e => send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true });
await send('Page.enable'); await send('Runtime.enable');
const shoot = async (name, w, h, scheme, forced, full, guide) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }, { name: 'forced-colors', value: forced ? 'active' : 'none' }] });
  await send('Page.navigate', { url: URL_ }); await sleep(800); await ev('document.fonts.ready.then(() => true)');
  if (guide) await ev('document.querySelector("[data-guide-toggle]").click()');
  if (!full) await ev('document.getElementById("lists").scrollIntoView()');
  await sleep(200);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full });
  const f = path.join(B, 'assets', `preview-${name}.png`); writeFileSync(f, Buffer.from(r.result.data, 'base64')); console.log('✓', f);
};
await shoot('warmup', 1280, 900, 'light', false, false, false);
rmSync(path.join(B, 'assets', 'preview-warmup.png'));
await shoot('dark-guide', 1280, 900, 'dark', false, false, true);
await shoot('phone-390', 390, 844, 'light', false, true, false);
await shoot('forced-colors', 1280, 900, 'light', true, false, true);
kill(); process.exit(0);
