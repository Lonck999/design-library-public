#!/usr/bin/env node
/* _hd-kit-2026-11-26.mjs — headroom-rung 給人看的對照截圖（視窗內截圖，不用 captureBeyondViewport：那會讓 svh 跟著整頁變高）
 *   assets/preview-tall-0.png     1440×900 捲 0：breadcrumb 在頂、action bar 釘在容器底、篩選展開（≥48rem）
 *   assets/preview-tall-400.png   1440×900 主容器捲 400：breadcrumb 釘住（有陰影）、action bar 仍在底
 *   assets/preview-mid-400.png    1440×700 捲 400：breadcrumb 釘住（≥40rem）、action bar 不釘、篩選收成一顆（<48rem）
 *   assets/preview-mid-0.png      1440×700 捲 0：篩選收成一顆 Filters (3)、Save 列排在最後（不在視窗內）
 *   assets/preview-phone-nav.png  390×844 按漢堡：側欄疊在主容器上
 *   assets/preview-short-400.png  1440×600 捲 400：breadcrumb 跟著捲走（<40rem）
 *   assets/preview-phone-400.png  390×844 捲 400：手機也釘（高度層跟寬度無關）
 *   ⚠ 捲的是 .hd-main（捲動容器），不是 window
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const B = path.join(ROOT, 'bundles/headroom-rung');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9300 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hdk-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--allow-file-access-from-files', '--headless=new', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let u; for (let i = 0; i < 60 && !u; i++) { try { u = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === 'page')?.webSocketDebuggerUrl; } catch {} if (!u) await sleep(300); }
const sock = new WebSocket(u); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map(); sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
await send('Page.enable'); await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] });
for (const [name, w, h, y] of [['tall-0', 1440, 900, 0], ['tall-400', 1440, 900, 400], ['mid-400', 1440, 700, 400], ['mid-0', 1440, 700, 0], ['short-400', 1440, 600, 400], ['phone-400', 390, 844, 400], ['phone-nav', 390, 844, -1]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
  await send('Page.navigate', { url: pathToFileURL(path.join(B, 'examples/ui-kit.html')).href }); await sleep(900);
  await send('Runtime.evaluate', { expression: y < 0 ? `document.querySelector('.hd-hamburger').click()` : `document.querySelector('.hd-main').scrollTop = ${y}` }); await sleep(300);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(path.join(B, `assets/preview-${name}.png`), Buffer.from(r.result.data, 'base64'));
  console.log(`✓ assets/preview-${name}.png ${w}×${h} scrollY=${y}`);
}
kill();
