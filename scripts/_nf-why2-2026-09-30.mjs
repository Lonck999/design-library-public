#!/usr/bin/env node
/**
 * _nf-why2-2026-09-30.mjs — 植入2 為什麼沒被抓到？先看到現象再改（G-11 第 1 條）
 *
 * 植入2 拿掉了 forced-colors 區塊裡的 `border-color: ButtonBorder`。
 * 預期：按鈕在高對比下失去可見邊界 → verify-forced-colors 應該報錯。
 * 實際：通過了。
 *
 * 不猜原因。把 hasEdge() 對每顆按鈕的每個通道（self / ::before / ::after）
 * 逐一印出來，看它到底從哪裡拿到「有邊界」這個結論。
 */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const PAGE = process.argv[2] ||
  'file://~/AIAgent/design-library/bundles/nhs-forced/examples/ui-kit.html';
const PORT = 9333 + Math.floor(Math.random() * 300);
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = await mkdtemp(path.join(tmpdir(), 'nfwhy2-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--disable-gpu', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1440,900'], { stdio: 'ignore' });
let cleaned = false;
const cleanup = () => { if (cleaned) return; cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {} rm(profile, { recursive: true, force: true }).catch(() => {}); };
process.on('exit', cleanup);
for (const s of ['SIGINT','SIGTERM','SIGHUP','uncaughtException']) process.on(s, () => { cleanup(); process.exit(1); });

async function wsUrl() {
  for (let i = 0; i < 60; i++) {
    try { const j = await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json();
      if (j.webSocketDebuggerUrl) return j.webSocketDebuggerUrl; } catch {}
    await new Promise(r => setTimeout(r, 300));
  } throw new Error('Chrome 沒起來');
}
const ws = new globalThis.WebSocket(await wsUrl());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let id = 0; const waiting = new Map();
ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && waiting.has(m.id)) { waiting.get(m.id)(m); waiting.delete(m.id); } };
const send = (method, params = {}, sid) => new Promise(res => { const mid = ++id; waiting.set(mid, res);
  ws.send(JSON.stringify({ id: mid, method, params, sessionId: sid })); });
const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
const S = (m, p) => send(m, p, sessionId);
await S('Page.enable'); await S('Runtime.enable'); await S('Log.enable');
await S('Emulation.setEmulatedMedia', { features: [{ name: 'forced-colors', value: 'active' }] });
await S('Page.navigate', { url: PAGE });
await new Promise(r => setTimeout(r, 3000));

const EXPR = `(() => {
  const cx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const norm = s => { if (!s) return {r:0,g:0,b:0,a:0};
    cx.clearRect(0,0,1,1); cx.fillStyle='#000'; cx.fillStyle=s; cx.fillRect(0,0,1,1);
    const d = cx.getImageData(0,0,1,1).data; return {r:d[0],g:d[1],b:d[2],a:d[3]/255}; };
  const px = v => parseFloat(v) || 0;
  const vis = el => { const r = el.getBoundingClientRect(); return r.width>4 && r.height>4; };
  const out = [];
  for (const el of [...document.querySelectorAll('button, .nf-btn, [data-comp="button"]')].filter(vis).slice(0,8)) {
    const row = { cls: String(el.className).slice(0,44), ch: [] };
    for (const pe of [null, '::before', '::after']) {
      const cs = getComputedStyle(el, pe);
      const w = Math.max(px(cs.borderTopWidth), px(cs.borderLeftWidth), px(cs.borderBottomWidth), px(cs.borderRightWidth));
      const c = norm(cs.borderTopColor);
      row.ch.push({ via: pe || 'self', content: pe ? cs.content : '-', w,
                    color: 'rgb(' + c.r + ',' + c.g + ',' + c.b + ') a=' + c.a.toFixed(2),
                    counts: (!pe || (cs.content !== 'none' && cs.content)) && w > 0 && c.a > 0.1 });
    }
    out.push(row);
  }
  return { forced: matchMedia('(forced-colors: active)').matches, out };
})()`;

const r = await S('Runtime.evaluate', { expression: EXPR, returnByValue: true, awaitPromise: true });
const v = r?.result?.result?.value;
cleanup();
if (!v) { console.log('取樣失敗'); process.exit(1); }
console.log('forced-colors active =', v.forced, '\n');
for (const row of v.out) {
  const any = row.ch.some(c => c.counts);
  console.log(`${any ? '有邊界' : '無邊界'}  <button class="${row.cls}">`);
  for (const c of row.ch)
    console.log(`     ${c.counts ? '✔' : ' '} ${c.via.padEnd(9)} content=${String(c.content).slice(0,6).padEnd(7)} w=${c.w}px  ${c.color}`);
}
