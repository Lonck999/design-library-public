/**
 * _oi-axis-probe.mjs — 量 v-fonts.com 真實算繪的軸值 / 字級 / 顏色。
 *
 * 為什麼要自己寫：extract.mjs 的 computed.json 不含 fontVariationSettings，
 * 而這一份 bundle 的核心主張就是「階層由 wght+opsz 連續軸表達」。
 * 沒有這支腳本，那個主張只能從 CSS 原始碼讀，無法證明它在瀏覽器裡真的生效（G-23）。
 */
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9700 + Math.floor(Math.random() * 90);
const URL_ = process.argv[2] || 'https://api.example.com/';
const OUT = process.argv[3] || 'captures/optical-index/_axis-probe.json';

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/oiaxis-${port}`,
  '--no-first-run', '--hide-scrollbars', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

let ws, killed = false;
const cleanup = () => { try { ws && ws.close(); } catch {} if (!killed) { chrome.kill(); killed = true; } };
const die = m => { console.error('✗ ' + m); cleanup(); process.exit(1); };

await sleep(2500);
let target;
try {
  const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  target = list.find(t => t.type === 'page');
} catch (e) { die('連不上 CDP: ' + e.message); }
if (!target) die('沒有 page target');

ws = new WebSocket(target.webSocketDebuggerUrl);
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
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: URL_ });
await sleep(9000);

const EXPR = `(() => {
  const sels = ['body','h1','.site-header h1','h2','h3','p','a','li','nav > ul > li > a',
    '.beta','footer','.meta','.count','.breadcrumbs','.controls','figcaption',
    '.sample','.typeface','strong','em','.no_sample','.tag','input[type=range]',
    '.spinner','.link-to-font','.designer','article','.warning','.listing-meta',
    'a.big-button','a.load-more','header','main','nav'];
  const res = {};
  for (const s of sels) {
    let el; try { el = document.querySelector(s); } catch(e) { res[s] = 'BADSEL'; continue; }
    if (!el) { res[s] = null; continue; }
    const c = getComputedStyle(el);
    res[s] = {
      fvs: c.fontVariationSettings, opticalSizing: c.fontOpticalSizing,
      fontSize: c.fontSize, fontWeight: c.fontWeight, lineHeight: c.lineHeight,
      family: c.fontFamily, color: c.color, bg: c.backgroundColor,
      radius: c.borderRadius, shadow: c.boxShadow, padding: c.padding,
      border: c.border, textDecoration: c.textDecorationLine,
      marginTop: c.marginTop, maxWidth: c.maxWidth,
    };
  }
  res.__docFonts = Array.from(document.fonts).map(f => f.family + '|' + f.status).slice(0,10);
  res.__rootFontSize = getComputedStyle(document.documentElement).fontSize;
  res.__title = document.title;
  return JSON.stringify(res);
})()`;

const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true });
if (!r.result || !r.result.result || r.result.result.type === 'undefined') die('evaluate 失敗: ' + JSON.stringify(r).slice(0, 400));
const data = JSON.parse(r.result.result.value);
writeFileSync(OUT, JSON.stringify(data, null, 1));
console.log('✓ 寫入 ' + OUT + '（title=' + data.__title + ', root=' + data.__rootFontSize + '）');
for (const [k, v] of Object.entries(data)) {
  if (!v || typeof v !== 'object') continue;
  console.log(`  ${k.padEnd(22)} fvs=${String(v.fvs).padEnd(26)} size=${String(v.fontSize).padEnd(8)} color=${v.color}`);
}
cleanup();
