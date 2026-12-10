/**
 * _pr-anchor-live.mjs — 實測 primer.style 的錨定浮層「生產端」怎麼綁
 *
 * 動機（2026-09-22）：captures/primer/styles.css 裡
 * `anchor-name` / `position-anchor` **只出現在 `all: unset` 展開值裡**
 * （G-20 的假陽性形狀）。消費端 anchor(left/right/top/bottom) 有 20 處、
 * @position-try 有 6 個具名 fallback —— 消費端很硬，但生產端不在 CSS。
 *
 * 🔴 所以「Primer 用 CSS anchor positioning」這句話**現在還是推論不是事實**。
 * 這支去現場量：打開站、點開一個 ActionMenu/Tooltip，
 * 然後問瀏覽器「這個浮層的 computed position-anchor 是什麼、
 * 它的觸發器 computed anchor-name 是什麼、是誰設的（CSS 還是 inline style）」。
 *
 * ⚠ 有 exit handler（memory：55 支 spawn Chrome 的 .mjs 全無，會留下永生瀏覽器）。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2] || 'https://api.example.com/';

const port = 9611 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=/tmp/pranchor-${port}`,
  '--no-first-run', '--disable-extensions',
  '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });

/* 🔴 exit handler：逾時／被殺都要收掉瀏覽器 */
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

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
  const i = ++id; pending.set(i, res); ws.send(JSON.stringify({ id: i, method, params }));
});

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');            // 🔴 先開 log，不然 debug 全靠猜
await send('Page.navigate', { url: URL_ });
await sleep(6000);

const EXPR = `
(() => {
  const out = { url: location.href, steps: [] };
  const rec = (k, v) => out.steps.push([k, v]);

  // 1. 全站掃一次：有沒有任何元素的 computed anchor-name 不是 none
  const all = document.querySelectorAll('*');
  const producers = [];
  const consumers = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    const an = cs.getPropertyValue('anchor-name');
    const pa = cs.getPropertyValue('position-anchor');
    const ptf = cs.getPropertyValue('position-try-fallbacks');
    if (an && an !== 'none' && an !== '') {
      producers.push({ tag: el.tagName, cls: String(el.className).slice(0,70),
                       anchorName: an, inlineHas: el.getAttribute('style') ? el.getAttribute('style').indexOf('anchor-name') >= 0 : false });
    }
    /* ⚠ 'normal' 是 position-anchor 的**預設值**（全部元素都有），
       第一版沒排掉它 → 每個 HTML/HEAD/META 都被當成 consumer。
       真正的 consumer：position-anchor 指到具名錨，或有 try fallbacks。 */
    const paReal = pa && !['auto', 'implicit', 'normal', ''].includes(pa.trim());
    const ptfReal = ptf && !['none', ''].includes(ptf.trim());
    if (paReal || ptfReal) {
      consumers.push({ tag: el.tagName, cls: String(el.className).slice(0,70),
                       positionAnchor: pa, fallbacks: ptf, position: cs.position,
                       inlineHas: el.getAttribute('style') ? el.getAttribute('style').indexOf('anchor') >= 0 : false });
    }
  }
  rec('靜止狀態 producers(anchor-name)', producers);
  rec('靜止狀態 consumers(position-anchor/try)', consumers);
  rec('元素總數', all.length);

  // 2. 找出頁面上的觸發器（button），點它
  const btns = Array.from(document.querySelectorAll('button'));
  rec('button 數', btns.map(b => ({ cls: String(b.className).slice(0,70), comp: b.dataset.component, aria: b.getAttribute('aria-label') })));

  // 3. 支援度
  rec('supports anchor-name', CSS.supports('anchor-name', '--x'));
  rec('supports position-area', CSS.supports('position-area', 'top'));
  rec('supports position-try-fallbacks', CSS.supports('position-try-fallbacks', 'flip-block'));
  rec('supports popover', HTMLElement.prototype.hasOwnProperty('popover'));

  // 4. popover 元素
  const pops = Array.from(document.querySelectorAll('[popover]')).map(p => ({
    tag: p.tagName, cls: String(p.className).slice(0,70), popover: p.getAttribute('popover'),
    open: p.matches(':popover-open')
  }));
  rec('[popover] 元素', pops);

  return JSON.stringify(out, null, 1);
})()
`;
let r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true, awaitPromise: true });
console.log('########## 靜止狀態');
console.log(r.result?.result?.value || JSON.stringify(r).slice(0, 800));

/* 5. 點開第一個 IconButton（通常是 tooltip/menu 觸發器），再量一次 */
const CLICK = `
(() => {
  const btns = Array.from(document.querySelectorAll('button'));
  const log = [];
  for (const b of btns) {
    b.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    b.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    b.focus();
    b.click();
    log.push(String(b.className).slice(0, 50));
  }
  return JSON.stringify(log);
})()
`;
await send('Runtime.evaluate', { expression: CLICK, returnByValue: true });
await sleep(2500);
r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true, awaitPromise: true });
console.log('########## 互動後');
console.log(r.result?.result?.value || JSON.stringify(r).slice(0, 800));

ws.close();
cleanup();
