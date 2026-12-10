/**
 * _cc-theme-verify.mjs — 查證 probe-theme 報的 dualTheme:false 是不是假陰性
 *
 * 🔴 KNOWN-ISSUES 已有一條「probe-theme.mjs 對純 Web Components 站結構性無效」。
 * chriscoyier 是另一種形狀：它**沒有切換器 UI、沒有 class、沒有 localStorage**，
 * 雙主題完全由 `color-scheme: light dark` + `light-dark()` 交給作業系統決定。
 * probe-theme 找不到「機制」就報 false —— 但主題確實是雙套的。
 *
 * 做法：用 CDP 的 Emulation.setEmulatedMedia 強制 prefers-color-scheme，
 * 兩種偏好各渲染一次，比對實際 computed 底色／文字色。
 * 若兩者不同 → dualTheme 為真，probe 是假陰性。
 *
 * 順便在兩個主題下都量檢視轉場的具名元素，確認轉場不因主題而異。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2] || 'https://api.example.com/';

const port = 9511 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/cctheme-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('port 起不來:', e.message); cleanup(); process.exit(1); } }
}
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params) => new Promise(res => {
  const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
});
await send('Page.enable'); await send('Runtime.enable'); await send('Emulation.enable').catch(() => {});

const SAMPLE = `
(() => {
  const g = (sel, prop) => {
    const el = document.querySelector(sel);
    return el ? getComputedStyle(el)[prop] : null;
  };
  // 用 elementFromPoint 取真正畫在畫面上的底色（KNOWN-ISSUES 的點取樣後援）
  const pt = document.elementFromPoint(window.innerWidth / 2, window.innerHeight * 0.75);
  return JSON.stringify({
    htmlScheme:  getComputedStyle(document.documentElement).colorScheme,
    htmlBgImage: getComputedStyle(document.documentElement).backgroundImage.slice(0, 120),
    bodyBg:      getComputedStyle(document.body).backgroundColor,
    bodyColor:   getComputedStyle(document.body).color,
    cellBg:      g('.cell', 'backgroundColor'),
    cellBorder:  g('.cell', 'borderTopColor'),
    linkColor:   g('a', 'color'),
    ptTag:       pt ? pt.tagName.toLowerCase() + '.' + String(pt.className).slice(0, 24) : null,
    ptBg:        pt ? getComputedStyle(pt).backgroundColor : null,
    vtNamed:     [...document.querySelectorAll('*')]
                   .map(e => getComputedStyle(e).viewTransitionName)
                   .filter(n => n && n !== 'none'),
  });
})()`;

const results = {};
for (const scheme of ['light', 'dark']) {
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: scheme }],
  });
  await send('Page.navigate', { url: URL_ });
  await sleep(5500);
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 600)' });
  await sleep(900);
  results[scheme] = JSON.parse((await send('Runtime.evaluate',
    { expression: SAMPLE, returnByValue: true })).result.result.value);
}

const keys = Object.keys(results.light);
console.log('欄位'.padEnd(13), '| light'.padEnd(34), '| dark');
console.log('-'.repeat(96));
let diffs = 0;
for (const k of keys) {
  const l = JSON.stringify(results.light[k]);
  const d = JSON.stringify(results.dark[k]);
  const same = l === d;
  if (!same) diffs++;
  console.log(
    k.padEnd(13), '|', String(l).slice(0, 32).padEnd(32), '|', String(d).slice(0, 32),
    same ? '' : '  ← 不同');
}
console.log('-'.repeat(96));
console.log(`兩主題有差異的欄位：${diffs} / ${keys.length}`);
console.log(diffs > 0
  ? '🔴 dualTheme 為真 —— probe-theme 報的 false 是假陰性（機制是 color-scheme + light-dark()，無切換器 UI 可偵測）'
  : '✓ dualTheme 確實為 false');
cleanup();
process.exit(0);
