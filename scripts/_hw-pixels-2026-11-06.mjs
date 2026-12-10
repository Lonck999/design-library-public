#!/usr/bin/env node
/* _hw-pixels-2026-11-06.mjs — 同一元素 clone vs slice 截圖比位元組（原站，390 寬，light）
 *   ① 正文連結 .a1tdgj4y（box-shadow 0 1.5px 0）  ← 問：clone 有沒有改變畫面？
 *   ② inline code .i165vvr1（bg＋padding＋radius）← 對照：應該要不一樣
 *   ③ 同一顆連結，把陰影換成 0 1.5px 3px（有模糊）← 問：模糊時 clone 才有差嗎？
 * 判法：Page.captureScreenshot clip = 元素 getBoundingClientRect 外擴 6px（視窗座標＋scrollY → 文件座標）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const URL = process.argv[2] || 'https://api.example.com/css/center-a-div/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'hwpx-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=390,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false; const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT','SIGTERM','SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
let u; for (let i = 0; i < 100 && !u; i++) { try { u = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch { await new Promise(r => setTimeout(r, 250)); } }
const sock = new WebSocket(u); await new Promise(r => sock.onopen = r);
let id = 0; const P = new Map(); sock.onmessage = e => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; P.set(i, r); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId: S } } = await send('Target.attachToTarget', { targetId, flatten: true });
await send('Page.enable', {}, S);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 900, deviceScaleFactor: 2, mobile: true }, S);
await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }] }, S);
await send('Page.navigate', { url: URL }, S); await new Promise(r => setTimeout(r, 8000));
const ev = async (x) => (await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }, S)).result?.result?.value;
await ev(`(() => { const st = document.createElement('style'); st.textContent = '*{transition:none!important;animation:none!important}'; document.head.append(st); })()`);
const shot = async (sel, mode, extra = '') => {
  const clip = await ev(`(() => { const el = [...document.querySelectorAll('${sel}')].find(e => e.getClientRects().length > 1); if (!el) return null;
    el.scrollIntoView({ block: 'center' }); el.style.setProperty('box-decoration-break','${mode}'); el.style.setProperty('-webkit-box-decoration-break','${mode}'); ${extra}
    const r = el.getBoundingClientRect(); return { x: r.x - 6, y: r.y + scrollY - 6, width: Math.ceil(r.width + 12), height: Math.ceil(r.height + 12), scale: 1 }; })()`);
  if (!clip) return null;
  await new Promise(r => setTimeout(r, 300));
  const r = await send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: true }, S);
  return r.result.data;
};
let ok = true;
for (const [label, sel, extra] of [
  ['① link 0 1.5px 0', '.a1tdgj4y', ''],
  ['② code chip', 'p .i165vvr1', ''],
  ['③ link 0 1.5px 3px（植入模糊）', '.a1tdgj4y', `el.style.boxShadow='0 1.5px 3px rgb(66,66,250)';`],
  ['④ link 0 1.5px 0 ＋ padding-inline 4px（植入 padding）', '.a1tdgj4y', `el.style.paddingInline='4px';`],
]) {
  const a = await shot(sel, 'clone', extra); const b = await shot(sel, 'slice', extra);
  if (!a || !b) { console.log(`${label}: ✗ 找不到斷行元素`); ok = false; continue; }
  console.log(`${label}: clone ${a.length}B / slice ${b.length}B → ${a === b ? '相同（像素一致）' : '不同'}`);
  await ev(`(() => { const el = [...document.querySelectorAll('${sel}')].find(e => e.getClientRects().length > 1); el?.removeAttribute('style'); })()`);
}
sock.close(); kill(); process.exit(ok ? 0 : 2);
