/**
 * _ts-color-parse-check.mjs — 確認 _ts-real-contrast 報的 4 筆是真缺陷還是解析失敗
 *
 * 症狀：ui-kit 的橘色色票上，黑字被算成對比 1.13。
 * 黑字在 #FF7F00 上應該約 8.9 —— 1.13 代表「底色被當成近黑」。
 *
 * 🔴 不猜。印出那兩個元素的 computed backgroundColor 原始字串，
 *    看 Chrome 回的是 rgb() 還是 oklch()。
 *    我的 parse() 只認 rgba?( —— 若 Chrome 直接回 oklch()，
 *    parse 回 null → 往上找 → 找到頁面底色 → 算成 1.13。
 *    那就是驗證器的 bug，不是 bundle 的。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const FILE = path.join(ROOT, 'bundles/transit-sequence/examples/ui-kit.html');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9021 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/tscp-${port}`,
  '--no-first-run', '--disable-extensions',
  '--allow-file-access-from-files', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('port:', e.message); cleanup(); process.exit(1); } }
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
await send('Page.enable'); await send('Runtime.enable');

const PROBE = `
(() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const toRGB = (s) => {
    try {
      cx.clearRect(0,0,1,1); cx.fillStyle = '#000'; cx.fillStyle = s;
      cx.fillRect(0,0,1,1);
      const d = cx.getImageData(0,0,1,1).data;
      return [d[0], d[1], d[2], d[3]/255];
    } catch (e) { return null; }
  };
  const out = [];
  document.querySelectorAll('.kit-swatch').forEach(el => {
    const cs = getComputedStyle(el);
    out.push({
      text: el.textContent.trim().slice(0, 22),
      rawBg: cs.backgroundColor,
      canvasBg: toRGB(cs.backgroundColor),
      rawColor: cs.color,
      canvasColor: toRGB(cs.color),
    });
  });
  return JSON.stringify(out);
})()`;

for (const scheme of ['light', 'dark']) {
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: scheme }],
  });
  await send('Page.navigate', { url: 'file://' + FILE });
  await sleep(2200);
  const r = JSON.parse((await send('Runtime.evaluate', { expression: PROBE, returnByValue: true }))
    .result.result.value);
  console.log(`\n=== ${scheme} ===`);
  for (const x of r) {
    const parsable = /^rgba?\(/.test(x.rawBg);
    console.log(`  「${x.text}」`);
    console.log(`     computed backgroundColor : ${x.rawBg}`);
    console.log(`     我的 parse() 認得嗎        : ${parsable ? '認得' : '🔴 認不得（只認 rgb/rgba）'}`);
    console.log(`     canvas 正規化後            : ${JSON.stringify(x.canvasBg)}`);
    console.log(`     文字色                     : ${x.rawColor} → ${JSON.stringify(x.canvasColor)}`);
  }
}
cleanup();
process.exit(0);
