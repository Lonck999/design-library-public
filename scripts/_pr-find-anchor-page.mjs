/**
 * _pr-find-anchor-page.mjs — 找出 primer.style 哪一頁**真的渲染**錨定浮層
 *
 * 背景（2026-09-22）：首頁量到 anchor-name producer = 0、consumer = 0。
 * Primer 出貨的 CSS 裡有 .prc-AnchoredOverlay-*（anchor() 20 處、
 * @position-try 6 個），但首頁沒有實例化那些元件。
 * 🔴 這正是 G-27「官方站不等於拆得到那個特徵的站」。
 *
 * 這支逐頁開、點開 ActionMenu/SelectPanel，量 computed 值，
 * 回報「哪一頁的哪個元素真的有 anchor-name / position-anchor」。
 * ⚠ 有 exit handler。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://api.example.com/components/action-menu',
  'https://api.example.com/components/select-panel',
  'https://api.example.com/components/overlay',
  'https://api.example.com/components/tooltip',
  'https://api.example.com/product/components/action-menu',
];

const port = 9711 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/prfind-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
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

const MEASURE = `
(() => {
  const res = { title: document.title, producers: [], consumers: [],
                anchoredEls: [], popoverOpen: 0, buttons: 0 };
  const all = document.querySelectorAll('*');
  res.total = all.length;
  for (const el of all) {
    const cs = getComputedStyle(el);
    const an = cs.getPropertyValue('anchor-name').trim();
    const pa = cs.getPropertyValue('position-anchor').trim();
    const ptf = cs.getPropertyValue('position-try-fallbacks').trim();
    if (an && an !== 'none') {
      const r = el.getBoundingClientRect();
      res.producers.push({ tag: el.tagName, cls: String(el.className).slice(0,60), anchorName: an,
                           box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] });
    }
    if ((pa && !['normal','auto','implicit'].includes(pa)) || (ptf && ptf !== 'none')) {
      const r = el.getBoundingClientRect();
      res.consumers.push({ tag: el.tagName, cls: String(el.className).slice(0,60),
                           positionAnchor: pa, fallbacks: ptf.slice(0,90), position: cs.position,
                           box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] });
    }
    if (String(el.className).indexOf('AnchoredOverlay') >= 0) {
      const r = el.getBoundingClientRect();
      res.anchoredEls.push({ cls: String(el.className).slice(0,70), side: el.dataset.side, align: el.dataset.align,
                             display: cs.display, position: cs.position,
                             box: [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)] });
    }
    if (el.matches && el.matches(':popover-open')) res.popoverOpen++;
  }
  res.buttons = document.querySelectorAll('button').length;
  return JSON.stringify(res);
})()
`;

const CLICKALL = `
(() => {
  let n = 0;
  for (const b of document.querySelectorAll('button, summary, [aria-haspopup]')) {
    try { b.dispatchEvent(new MouseEvent('mouseover', {bubbles:true})); b.click(); n++; } catch {}
  }
  return n;
})()
`;

for (const url of PAGES) {
  await send('Page.navigate', { url });
  await sleep(5500);
  let r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true });
  const before = r.result?.result?.value;
  const c = await send('Runtime.evaluate', { expression: CLICKALL, returnByValue: true });
  await sleep(2500);
  r = await send('Runtime.evaluate', { expression: MEASURE, returnByValue: true });
  const after = r.result?.result?.value;
  const pb = JSON.parse(before || '{}'), pa2 = JSON.parse(after || '{}');
  console.log('==========', url);
  console.log('  title:', pa2.title, ' 元素', pb.total, '→', pa2.total, ' 點了', c.result?.result?.value, '個');
  console.log('  靜止   producers', (pb.producers||[]).length, 'consumers', (pb.consumers||[]).length, 'AnchoredOverlay元素', (pb.anchoredEls||[]).length, 'popoverOpen', pb.popoverOpen);
  console.log('  互動後 producers', (pa2.producers||[]).length, 'consumers', (pa2.consumers||[]).length, 'AnchoredOverlay元素', (pa2.anchoredEls||[]).length, 'popoverOpen', pa2.popoverOpen);
  for (const p of (pa2.producers||[]).slice(0,5)) console.log('    P', JSON.stringify(p));
  for (const p of (pa2.consumers||[]).slice(0,5)) console.log('    C', JSON.stringify(p));
  for (const p of (pa2.anchoredEls||[]).slice(0,5)) console.log('    A', JSON.stringify(p));
}

ws.close(); cleanup();
