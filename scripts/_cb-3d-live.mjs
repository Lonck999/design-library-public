/**
 * _cb-3d-live.mjs — 量 cssbattle.dev 線上「真的算繪出 3D 座標系」的元素
 *
 * 🔴 G-27：CSS 裡有 ≠ 線上真的渲染。primer 出貨 CSS 有完整錨定階梯，
 *    5 個元件頁 computed anchor-name producers = 0。
 *    本 bundle 主張「深度是座標系」，所以必須量 computed 值，不能只數 CSS。
 *
 * 量三件事：
 *   1. perspective 非 none 的元素（＝建立 3D 視域的容器）
 *   2. transform-style: preserve-3d 的元素（＝子層活在父層座標系裡）
 *   3. transform matrix3d(...) 或 matrix 帶 Z 的元素（＝真的被推到 Z 軸上）
 * 另外 hover 前後各量一次 —— 翻牌類效果靜止時看不到。
 * ⚠ 有 exit handler（KNOWN-ISSUES：55 支 .mjs 無 handler 留下永生瀏覽器）。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://api.example.com/',
  'https://api.example.com/battles',
  'https://api.example.com/daily',
];

const port = 9811 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/cb3d-${port}`,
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
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const MEASURE = `
(() => {
  const r = { persp: [], preserve3d: [], matrix3d: [], rotated: [], total: 0 };
  for (const el of document.querySelectorAll('*')) {
    r.total++;
    const cs = getComputedStyle(el);
    const sel = el.tagName.toLowerCase() +
      (el.className && typeof el.className === 'string'
        ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
    if (cs.perspective && cs.perspective !== 'none') r.persp.push(sel + ' → ' + cs.perspective);
    if (cs.transformStyle === 'preserve-3d') r.preserve3d.push(sel);
    const t = cs.transform;
    if (t && t.startsWith('matrix3d')) r.matrix3d.push(sel + ' → ' + t.slice(0, 70));
    // matrix(a,b,c,d,e,f) 帶旋轉：b 或 c 非 0
    if (t && t.startsWith('matrix(')) {
      const n = t.slice(7, -1).split(',').map(Number);
      if (Math.abs(n[1]) > 0.001 || Math.abs(n[2]) > 0.001) r.rotated.push(sel + ' → ' + t.slice(0, 50));
    }
  }
  return JSON.stringify(r);
})()`;

const HOVER_ALL = `
(() => {
  let n = 0;
  for (const el of document.querySelectorAll('a, button, [class*="card"], [class*="Card"], li')) {
    el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
    n++;
  }
  return n;
})()`;

for (const url of PAGES) {
  await send('Page.navigate', { url });
  await sleep(5000);
  // 捲到底觸發進場動畫
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, document.body.scrollHeight)' });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' });
  await sleep(800);

  const before = JSON.parse((await send('Runtime.evaluate',
    { expression: MEASURE, returnByValue: true })).result.result.value);
  const hovered = (await send('Runtime.evaluate',
    { expression: HOVER_ALL, returnByValue: true })).result.result.value;
  await sleep(1200);
  const after = JSON.parse((await send('Runtime.evaluate',
    { expression: MEASURE, returnByValue: true })).result.result.value);

  console.log('================', url);
  console.log(`  元素總數 ${before.total}，hover 觸發 ${hovered} 個`);
  for (const [label, key] of [['perspective 容器', 'persp'], ['preserve-3d', 'preserve3d'],
                              ['matrix3d 元素', 'matrix3d'], ['2D 旋轉元素', 'rotated']]) {
    console.log(`  ${label}: 靜止 ${before[key].length} → hover 後 ${after[key].length}`);
    for (const s of after[key].slice(0, 6)) console.log(`      ${s}`);
  }
}
cleanup();
process.exit(0);
