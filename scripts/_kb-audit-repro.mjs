/**
 * _kb-audit-repro.mjs — 直接拿 audit-render.mjs 裡那段 AUDIT 表達式，
 * 在同一個頁面上跑，看它為什麼回報 lowContrast: none。
 *
 * 只讀不寫。
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const src = fs.readFileSync(path.join(__dirname, 'audit-render.mjs'), 'utf8');
const i = src.indexOf('const AUDIT = `');
const j = src.indexOf('`;', i);
const AUDIT = src.slice(i + 'const AUDIT = `'.length, j);

const file = process.argv[2]
  || path.resolve(__dirname, '..', 'bundles/kelly-block/examples/ui-kit.html');

const port = 9500 + Math.floor(Math.random() * 80);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/kbrepro-${port}`,
  '--no-first-run', '--disable-extensions', '--allow-file-access-from-files',
  '--blink-settings=preferredColorScheme=1',
  '--window-size=1280,2000', 'about:blank',
], { stdio: 'ignore' });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = list.find(t => t.type === 'page');
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r));

let id = 0;
const pending = new Map();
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
await send('Page.navigate', { url: 'file://' + path.resolve(file) });
await sleep(3500);

// 1) 先單獨驗 parseWithAlpha 在瀏覽器裡拿到什麼
const parseTest = await send('Runtime.evaluate', {
  expression: `(() => {
    const _cv = document.createElement('canvas');
    _cv.width = _cv.height = 1;
    const _cx = _cv.getContext('2d', { willReadFrequently: true });
    const parseWithAlpha = ${
      // 從 AUDIT 抓出 parseWithAlpha 的定義原文
      (() => {
        const a = AUDIT.indexOf('const parseWithAlpha = s => {');
        const b = AUDIT.indexOf('\n  };', a);
        return AUDIT.slice(a + 'const parseWithAlpha = '.length, b + 4).replace(/;\\s*$/, '');
      })()
    };
    return JSON.stringify({
      white: parseWithAlpha('rgb(255, 255, 255)'),
      offWhite: parseWithAlpha('rgb(226, 226, 226)'),
      semi: parseWithAlpha('rgba(0, 0, 0, 0.16)')
    });
  })()`,
  returnByValue: true
});
console.log('=== parseWithAlpha 實測：');
console.log(parseTest.result?.result?.value || JSON.stringify(parseTest.result));

// 2) 跑完整 AUDIT
const r = await send('Runtime.evaluate', { expression: AUDIT, returnByValue: true });
const v = r.result?.result?.value;
console.log('\n=== AUDIT 回傳：');
if (typeof v === 'string') {
  const a = JSON.parse(v);
  console.log('lowContrast 筆數:', a.lowContrast.length);
  console.log(JSON.stringify(a.lowContrast.slice(0, 5), null, 1));
  console.log('dirty:', a.dirty, 'radii:', a.radii);
} else {
  console.log(JSON.stringify(r.result, null, 1).slice(0, 2000));
}

ws.close(); chrome.kill(); process.exit(0);
