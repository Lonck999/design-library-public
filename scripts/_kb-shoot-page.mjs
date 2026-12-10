/**
 * _kb-shoot-page.mjs — 用「正常視窗高 + 捲動截全頁」拍範例頁。
 *
 * ⚠ 為什麼不能直接開 --window-size=1280,4400：
 *   kelly-block 的區塊是 min-height: 100dvh —— 視窗開多高，
 *   每個區塊就多高。用 4400 的視窗截，hero 會獨佔一整屏 4400px，
 *   看起來像「版面壞掉」，其實是量測條件不對。
 *
 *   正解：視窗維持 1280×900（真實瀏覽比例），
 *   用 CDP 的 captureBeyondViewport 拍完整頁面。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const file = process.argv[2];
const out = process.argv[3] || '/tmp/kb-page.png';
const scheme = process.argv[4] || 'light';
if (!file) { console.error('用法: node _kb-shoot-page.mjs <html> <out.png> [light|dark]'); process.exit(1); }

const port = 9600 + Math.floor(Math.random() * 90);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/kbshoot-${port}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--hide-scrollbars', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0; const pending = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params) => new Promise(res => {
  const n = ++id; pending.set(n, res);
  ws.send(JSON.stringify({ id: n, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
/* ⚠ setEmulatedMedia 必須在 navigate 之前（pitfall #19） */
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-color-scheme', value: scheme }]
});
await send('Page.navigate', { url: 'file://' + path.resolve(file) });
await sleep(4000);

const shot = await send('Page.captureScreenshot', {
  format: 'png', captureBeyondViewport: true,
});
fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));

const info = await send('Runtime.evaluate', {
  expression: `JSON.stringify({
    h: document.documentElement.scrollHeight,
    vh: window.innerHeight,
    bodyBg: getComputedStyle(document.body).backgroundColor
  })`, returnByValue: true
});
console.log(out, info.result.result.value);

ws.close(); chrome.kill(); process.exit(0);
