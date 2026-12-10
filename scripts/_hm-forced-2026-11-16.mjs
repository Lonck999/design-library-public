#!/usr/bin/env node
/* _hm-forced-2026-11-16.mjs — 原站 textualist.org 在 forced-colors 下 hero 真的畫成什麼（截圖像素，不信 computed）
 * 承 KNOWN-ISSUES 11-07：forced-colors 下 computed 值回作者色、畫面是系統色 ⇒ 只能量像素。
 * 第一版 _hm-orig 的 forced 裁圖與 light 逐像素相同 ⇒ 疑 setEmulatedMedia 後沒重繪就截了。
 * 本支：先 navigate 再 setEmulatedMedia，等 1.5s，並先截一張「有沒有生效」的對照（body 底色像素）。
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'captures/textualist-hollow');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9900 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-hmf-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 80; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.result?.value;
await send('Page.enable'); await send('Runtime.enable');
const url = process.argv[2] || 'https://api.example.com/';
const tag = process.argv[3] || 'orig';
const sel = process.argv[4] || 'h1';
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url }); await sleep(3500);
for (const mode of ['none', 'active']) {
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: mode }, { name: 'prefers-color-scheme', value: 'light' }] });
  await sleep(1500);
  const m = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); const r = el.getBoundingClientRect(); return { fc: matchMedia('(forced-colors: active)').matches, rect: [r.x, r.y + scrollY, r.width, r.height] }; })()`);
  const [x, y, w, h] = m.rect;
  const shot = await send('Page.captureScreenshot', { format: 'png', clip: { x: Math.max(0, x - 6), y: Math.max(0, y - 6), width: w + 12, height: h + 12, scale: 1 }, captureBeyondViewport: false });  // 🔴 true 時截圖不套 forced-colors 模擬（2026-11-16 實測，KNOWN-ISSUES）
  const f = path.join(OUT, `_hm-${tag}-fc-${mode}.png`);
  writeFileSync(f, Buffer.from(shot.result.data, 'base64'));
  console.log(`forced=${mode} matchMedia=${m.fc} → ${f}`);
}
process.exit(0);
