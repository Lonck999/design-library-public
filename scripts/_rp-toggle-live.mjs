#!/usr/bin/env node
/**
 * _rp-toggle-live.mjs — 2026-09-26
 *
 * 🔴 「API 存在」與「按鈕真的能切」是兩件事（G-128 的同型）。
 *    ui-kit.html 上那兩顆按鈕綁了 RelayPassage.theme.toggle() / reset()，
 *    這支真的去點它們，看 body 底色有沒有變。
 *
 * 五步，每步都要對：
 *   ① 系統 dark、未點擊       → 深（跟隨系統）
 *   ② 點一次 toggle           → 淺（使用者覆寫贏過系統）
 *   ③ 再點一次 toggle         → 深
 *   ④ 點 reset                → 深（清掉記憶後回到系統偏好，剛好也是深）
 *   ⑤ 系統 light ＋ reset 後  → 淺（證明 ④ 不是因為「寫死深色」才對）
 *
 * ⚠ ⑤ 是關鍵：只測 ④ 的話，一個「reset 什麼都不做」的實作也會通過。
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PAGE = 'file://' + path.resolve(__dirname, '..', 'bundles/relay-passage/examples/ui-kit.html');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9419;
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

const userDir = `/tmp/rp-toggle-${Date.now()}`;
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

const LIGHT = 'rgb(255, 246, 245)';
const DARK = 'rgb(21, 28, 25)';
const READ = `(() => {
  const b = getComputedStyle(document.body);
  return { bg: b.backgroundColor,
           attr: document.documentElement.getAttribute('data-theme'),
           stored: (function(){ try { return localStorage.getItem('rp-theme'); } catch(e){ return 'n/a'; } })() };
})()`;

/* 用真的 click() 而不是直接呼叫 API —— 要驗的是「按鈕能不能用」 */
const CLICK_TOGGLE = `(() => {
  const b = [...document.querySelectorAll('button')].find(x => /切換深／淺色/.test(x.textContent));
  if (!b) return 'NO_BUTTON';
  b.click(); return 'clicked';
})()`;
const CLICK_RESET = `(() => {
  const b = [...document.querySelectorAll('button')].find(x => /清除記憶/.test(x.textContent));
  if (!b) return 'NO_BUTTON';
  b.click(); return 'clicked';
})()`;

let ws, fails = 0, n = 0;
try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime']) await send(d + '.enable', {}, sessionId);

  const ev = async expr => (await send('Runtime.evaluate', { expression: expr, returnByValue: true }, sessionId)).result.value;
  const step = async (label, want) => {
    n++;
    const v = await ev(READ);
    const pass = v.bg === want;
    if (!pass) fails++;
    console.log(`${pass ? '✓' : '✗'} ${label}`);
    console.log(`    bg=${v.bg} data-theme=${v.attr} localStorage=${v.stored}` +
      (pass ? '' : `\n    🔴 預期 ${want}`));
  };

  const emulate = async scheme => send('Emulation.setEmulatedMedia',
    { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);

  await emulate('dark');
  await send('Page.navigate', { url: PAGE }, sessionId);
  await sleep(1500);
  await step('① 系統 dark、未點擊 → 深（跟隨系統）', DARK);

  console.log('   click toggle →', await ev(CLICK_TOGGLE)); await sleep(350);
  await step('② 點一次 toggle → 淺（使用者覆寫贏過系統）', LIGHT);

  console.log('   click toggle →', await ev(CLICK_TOGGLE)); await sleep(350);
  await step('③ 再點一次 → 深', DARK);

  console.log('   click reset  →', await ev(CLICK_RESET)); await sleep(350);
  await step('④ reset 後 → 深（清掉記憶，回到系統偏好）', DARK);

  /* 🔴 ⑤ 換系統偏好再 reset —— 證明 ④ 不是因為寫死深色才通過 */
  await emulate('light');
  await send('Page.navigate', { url: PAGE }, sessionId);
  await sleep(1500);
  console.log('   click reset  →', await ev(CLICK_RESET)); await sleep(350);
  await step('⑤ 系統 light ＋ reset → 淺（④ 不是寫死的）', LIGHT);

  console.log(`\n${fails === 0 ? '✅ 全部通過' : '🔴 ' + fails + '/' + n + ' 未通過'} (${n - fails}/${n})`);
  process.exitCode = fails === 0 ? 0 : 1;
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
