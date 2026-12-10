#!/usr/bin/env node
/**
 * 一次性：量 home.html 各區塊的實際捲動位置，
 * 用來挑預覽圖該停在哪裡（而不是憑感覺填 0.13 / 0.34 / 0.52）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGE = path.join(ROOT, 'bundles', 'scroll-cinema', 'examples', 'home.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9820 + Math.floor(Math.random() * 100);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('no cdp');
}
function mk(ws) {
  let id = 0; const p = new Map();
  ws.addEventListener('message', e => {
    const m = JSON.parse(e.data);
    if (m.id && p.has(m.id)) { const { resolve, reject } = p.get(m.id); p.delete(m.id); m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
  });
  return (method, params = {}, sessionId) => new Promise((res, rej) => {
    const i = ++id; p.set(i, { resolve: res, reject: rej });
    ws.send(JSON.stringify({ id: i, method, params, sessionId }));
    setTimeout(() => { if (p.has(i)) { p.delete(i); rej(new Error(method + ' timeout')); } }, 30000);
  });
}

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=/tmp/sc-pos-${Date.now()}`,
  '--no-first-run', '--allow-file-access-from-files', '--window-size=1280,900', 'about:blank'], { stdio: 'ignore' });

try {
  const ws = new WebSocket(await waitCDP(PORT));
  await new Promise((r, j) => { ws.addEventListener('open', r, { once: true }); ws.addEventListener('error', j, { once: true }); });
  const send = mk(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);
  await send('Page.navigate', { url: `file://${PAGE}` }, sessionId);
  await sleep(2500);

  const { result } = await send('Runtime.evaluate', {
    expression: `(() => {
      const H = document.body.scrollHeight;
      const rows = [];
      document.querySelectorAll('h2.sc-h2, #reveal-grid, #stack-host, #scroller-host, #carousel-host, #hscroll-host').forEach(el => {
        const top = el.getBoundingClientRect().top + window.scrollY;
        rows.push({
          what: el.id || el.textContent.trim().slice(0, 14),
          top: Math.round(top),
          h: Math.round(el.getBoundingClientRect().height),
          pct: +(top / H * 100).toFixed(1),
          centerPct: +((top + el.getBoundingClientRect().height / 2 - 450) / H * 100).toFixed(1)
        });
      });
      return JSON.stringify({ scrollHeight: H, viewport: 900, rows });
    })()`, returnByValue: true,
  }, sessionId);

  const d = JSON.parse(result.value);
  console.log(`頁面總高 ${d.scrollHeight}px，視窗 ${d.viewport}px`);
  console.log('區塊位置（centerPct = 讓該區塊置中的捲動百分比）：');
  for (const r of d.rows) {
    console.log(`  ${String(r.what).padEnd(16)} top=${String(r.top).padStart(6)} h=${String(r.h).padStart(5)}  起點${String(r.pct).padStart(5)}%  置中${String(r.centerPct).padStart(5)}%`);
  }
  ws.close();
} finally { chrome.kill(); }
