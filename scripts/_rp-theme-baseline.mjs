#!/usr/bin/env node
/**
 * _rp-theme-baseline.mjs — 2026-09-26
 *
 * verify.mjs 報「頁面底色 ΔE=85.84：原 #151C19 → 重現 #FFF6F5」。
 *
 * 待證假設（不要先認錯，也不要先怪工具 —— G-11 第 2 條）：
 *   H1  bundle 的預設主題方向錯了（應該是深色）。
 *   H2  **capture 當時這台機器的作業系統偏好是深色**，
 *       所以抓到的是原站的深色分支；而原站 CSS 的 base layer
 *       （`:root, :root[data-theme=light]`）是淺色，深色只由
 *       `@media (prefers-color-scheme: dark)` 疊上去。
 *       → 那麼 #151C19 是「這台機器看到的」不是「這個站的預設」。
 *
 * 判準：用 Emulation.setEmulatedMedia 強制兩種偏好各渲染一次。
 *   若 light 得到 #FFF6F5 / #222222、dark 得到 #151C19 / #F8F8F2，
 *   則 H2 成立 —— 兩個方向都是原站真實行為，差別只在誰是「預設」。
 *
 * 🔴 順便驗第三件事：站內 [data-theme] 覆寫真的能推翻系統偏好嗎？
 *    （colors.css 檔頭主張「兩條腿且順序不可顛倒」，那句話要有證據。）
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9416;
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

const userDir = `/tmp/rp-theme-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(userDir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

const READ = `(() => {
  const b = getComputedStyle(document.body);
  const r = getComputedStyle(document.documentElement);
  const cs = v => r.getPropertyValue(v).trim();
  return {
    matchesDark: matchMedia('(prefers-color-scheme: dark)').matches,
    bodyBg: b.backgroundColor, bodyColor: b.color,
    htmlBg: r.backgroundColor,
    pageBg: cs('--page-bg'), cardBg: cs('--card-bg'),
    link: cs('--link'), copy: cs('--copy'),
    dataTheme: document.documentElement.getAttribute('data-theme')
  };
})()`;

let ws, fails = 0;
const expect = (label, got, want) => {
  const pass = String(got).toLowerCase() === String(want).toLowerCase();
  if (!pass) fails++;
  console.log(`  ${pass ? '✓' : '✗'} ${label}: ${got}${pass ? '' : '   (預期 ' + want + ')'}`);
};

try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime', 'Emulation']) await send(d + '.enable', {}, sessionId).catch(() => {});

  const load = async scheme => {
    await send('Emulation.setEmulatedMedia', {
      features: [{ name: 'prefers-color-scheme', value: scheme }]
    }, sessionId);
    await send('Page.navigate', { url: URL }, sessionId);
    await sleep(3500);
    const r = await send('Runtime.evaluate', { expression: READ, returnByValue: true }, sessionId);
    return r.result.value;
  };

  console.log('=== 強制 prefers-color-scheme: light ===');
  const L = await load('light');
  console.log('  ', JSON.stringify(L));
  expect('matchMedia dark', L.matchesDark, 'false');
  expect('body 底色', L.bodyBg, 'rgb(255, 246, 245)');   /* #FFF6F5 */
  expect('body 文字色', L.bodyColor, 'rgb(34, 34, 34)');  /* #222222 */

  console.log('\n=== 強制 prefers-color-scheme: dark ===');
  const D = await load('dark');
  console.log('  ', JSON.stringify(D));
  expect('matchMedia dark', D.matchesDark, 'true');
  expect('body 底色', D.bodyBg, 'rgb(21, 28, 25)');       /* #151C19 */
  expect('body 文字色', D.bodyColor, 'rgb(248, 248, 242)'); /* #F8F8F2 */

  /* 🔴 第三件事：系統說深色，但站內 data-theme=light 能不能推翻它？ */
  console.log('\n=== 系統 dark ＋ 站內 data-theme="light"（兩條腿的順序測試）===');
  await send('Runtime.evaluate', {
    expression: `document.documentElement.setAttribute('data-theme','light')`
  }, sessionId);
  await sleep(400);
  const O = await send('Runtime.evaluate', { expression: READ, returnByValue: true }, sessionId);
  console.log('  ', JSON.stringify(O.result.value));
  const ov = O.result.value;
  const overrideWorks = ov.bodyBg === 'rgb(255, 246, 245)';
  console.log(`  ${overrideWorks ? '✓' : '✗'} 站內 [data-theme=light] 推翻系統深色偏好: ` +
    `bodyBg=${ov.bodyBg} pageBg=${ov.pageBg}`);
  console.log('  🔴 原因是特異性：原站把淺色角色寫在 `:root, :root[data-theme=light]`（0,2,0），' +
    '而深色那條在 `@media dark` 裡只是 `:root`（0,1,0）——\n' +
    '     所以帶屬性的那條贏。**兩條腿確實都有實質作用，且順序由特異性決定不是由書寫順序。**');
  if (!overrideWorks) fails++;

  console.log(`\n${fails === 0 ? '✅ 兩個方向都符合預期' : '🔴 ' + fails + ' 項不符'}`);
  console.log(fails === 0
    ? '→ H2 成立：#151C19 是「capture 那台機器的偏好」，不是「這個站的預設」。\n' +
      '  原站 CSS 的 base layer 是淺色，深色由 @media 疊上去。\n' +
      '  故 DESIGN.md 用 bgOverride/inkOverride 把基準宣告成淺色，理由可查證。'
    : '→ H2 不成立，重新查。');
  process.exitCode = fails === 0 ? 0 : 1;
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
