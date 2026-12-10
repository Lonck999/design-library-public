#!/usr/bin/env node
/* _pg-shoot-2026-12-10.mjs — pixel-glove 額外預覽圖：游標表（1280，#set 那一屏）、表單（1280，#try）、390 整頁、高對比（1280 視窗）
 * ⚠ CDP 截圖不含滑鼠游標 —— 游標的樣子只能看「游標表」（同一份 PNG 放大 3 倍＋熱點框）
 * ⚠ KNOWN-ISSUES 11-16：captureBeyondViewport 不套 forced-colors ⇒ 高對比只截視窗
 * ⚠ KNOWN-ISSUES 12-07 WATCH：第一次 navigate 不套 forced-colors ⇒ 先載一次暖機
 * G-237 動作 1／2：ev 例外就停；存完比 md5，有兩張相同 ⇒ 失敗
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = path.join(ROOT, 'bundles/pixel-glove');
const URL_ = pathToFileURL(path.join(B, 'examples/ui-kit.html')).href;
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9460 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-pgs-'));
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
const ev = async e => { const r = await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true }); if (r.result?.exceptionDetails) throw new Error('eval 失敗：' + e + ' ' + JSON.stringify(r.result.exceptionDetails).slice(0, 200)); return r.result?.result?.value; };
await send('Page.enable'); await send('Runtime.enable');
const made = [];
const shoot = async (name, w, h, forced, full, anchor) => {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: forced ? 'active' : 'none' }] });
  await send('Page.navigate', { url: URL_ }); await sleep(800); await ev('document.fonts.ready.then(() => true)');
  if (anchor) { const ok = await ev(`(() => { const e = document.querySelector(${JSON.stringify(anchor)}); if (!e) return false; e.scrollIntoView(); return true; })()`); if (!ok) throw new Error('錨點不存在：' + anchor); }
  await sleep(200);
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!full });
  const f = path.join(B, 'assets', `preview-${name}.png`); writeFileSync(f, Buffer.from(r.result.data, 'base64')); made.push(f); console.log('✓', f);
};
await shoot('warmup', 1280, 900, false, false, null);
rmSync(path.join(B, 'assets', 'preview-warmup.png')); made.pop();
await shoot('cursor-set', 1280, 900, false, false, '#set');
await shoot('form', 1280, 900, false, false, '#try');
await shoot('phone-390', 390, 844, false, true, null);
await shoot('forced-colors', 1280, 900, true, false, '#try');
const sums = made.map(f => createHash('md5').update(readFileSync(f)).digest('hex'));
const dup = sums.length !== new Set(sums).size;
console.log(dup ? '❌ 有兩張 md5 相同：互動／捲動沒生效' : `✓ ${made.length} 張 md5 都不同`);
kill(); process.exit(dup ? 1 : 0);
