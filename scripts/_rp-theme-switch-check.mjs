#!/usr/bin/env node
/**
 * _rp-theme-switch-check.mjs — 2026-09-26
 *
 * 驗 bundle 自己（不是原站）的雙主題兩條腿真的都有作用。
 *
 * 🔴 為什麼需要這支：colors.css 原本把淺色角色只掛在 `:root`，
 *    而深色那條在 `@media dark { :root }` —— 兩者特異性相同(0,1,0)，
 *    但 @media 那條寫在後面所以贏。於是在深色系統下
 *    設 `data-theme="light"` **完全沒有作用，而且不報錯**。
 *    （是 _rp-theme-baseline.mjs 的第三項在原站上量出正確行為後才發現的。）
 *
 * 四種組合都要對：
 *   系統 light + 無 data-theme    → 淺
 *   系統 dark  + 無 data-theme    → 深
 *   系統 dark  + data-theme=light → 🔴 淺（這格是修掉的那個 bug）
 *   系統 light + data-theme=dark  → 深
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PAGE = 'file://' + path.resolve(__dirname, '..', 'bundles/relay-passage/examples/home.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9417;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return (await r.json()).webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}
function makeClient(ws) {
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); } }, 30000);
    });
  };
}

const userDir = `/tmp/rp-switch-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(userDir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

const READ = `(() => {
  const b = getComputedStyle(document.body);
  const r = getComputedStyle(document.documentElement);
  return { bodyBg: b.backgroundColor, bodyColor: b.color,
           pageBg: r.getPropertyValue('--rp-page-bg').trim(),
           cardBg: r.getPropertyValue('--rp-card-bg').trim(),
           link:   r.getPropertyValue('--rp-link').trim() };
})()`;

const LIGHT_BG = 'rgb(255, 246, 245)';
const DARK_BG = 'rgb(21, 28, 25)';

let ws, fails = 0, n = 0;
try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime']) await send(d + '.enable', {}, sessionId);

  const run = async (scheme, attr, wantBg, label) => {
    n++;
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: scheme }]
    }, sessionId);
    await send('Page.navigate', { url: PAGE }, sessionId);
    await sleep(1400);
    if (attr) {
      await send('Runtime.evaluate', {
        expression: `document.documentElement.setAttribute('data-theme','${attr}')`
      }, sessionId);
      await sleep(300);
    }
    const r = await send('Runtime.evaluate', { expression: READ, returnByValue: true }, sessionId);
    const v = r.result.value;
    const pass = v.bodyBg === wantBg;
    if (!pass) fails++;
    console.log(`${pass ? '✓' : '✗'} ${label}`);
    console.log(`    bodyBg=${v.bodyBg}  pageBg=${v.pageBg}  cardBg=${v.cardBg}  link=${v.link}`);
    if (!pass) console.log(`    🔴 預期 bodyBg=${wantBg}`);
  };

  await run('light', null, LIGHT_BG, '系統 light ＋ 無 data-theme → 淺');
  await run('dark', null, DARK_BG, '系統 dark ＋ 無 data-theme → 深');
  await run('dark', 'light', LIGHT_BG, '🔴 系統 dark ＋ data-theme=light → 淺（修掉的那個 bug）');
  await run('light', 'dark', DARK_BG, '系統 light ＋ data-theme=dark → 深');

  console.log(`\n${fails === 0 ? '✅ 四種組合全部正確' : '🔴 ' + fails + '/' + n + ' 不正確'}`);
  process.exitCode = fails === 0 ? 0 : 1;
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
