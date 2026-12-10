/**
 * _vt-live.mjs — G-121 防線：確認檢視轉場「線上真的渲染」而不只是 CSS 裡有
 *
 * 🔴 G-121：CSS 裡有 ≠ 線上算繪得出來。primer 出貨 CSS 有完整錨定階梯，
 *    5 個元件頁 computed anchor-name producers = 0。
 *    本候選主張「跨文件檢視轉場」，所以必須量 computed 值。
 *
 * 量四件事：
 *   1. document.startViewTransition 存在（瀏覽器支援）
 *   2. computed view-transition-name 非 none 的元素（＝真的有具名轉場身分）
 *   3. computed view-transition-class 非 none 的元素（＝群組式轉場）
 *   4. 實際跑一次 transition，抓 ::view-transition-* 偽元素的動畫
 * 並記錄具名元素是否落在「站自己的外殼」（G-125：3D/轉場落在示範內容不算）。
 *
 * ⚠ 有 exit handler（KNOWN-ISSUES：55 支 .mjs 無 handler 留下永生瀏覽器）。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const PAGES = process.argv.slice(2).length ? process.argv.slice(2) : [
  'https://api.example.com/',
  'https://api.example.com/blog/',
  'https://api.example.com/about/',
];

const port = 9711 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/vtlive-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

// 🔴 固定 sleep 會在機器忙時失敗（實測 2500ms 不夠 → fetch failed）。
// 改成重試，並在真的起不來時印出原因而不是含糊的 "fetch failed"。
let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('Chrome debug port 起不來:', e.message); cleanup(); process.exit(1); } }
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
await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');

const MEASURE = `
(() => {
  const r = { named: [], classed: [], total: 0,
              supported: typeof document.startViewTransition === 'function',
              rootName: getComputedStyle(document.documentElement).viewTransitionName,
              scheme: getComputedStyle(document.documentElement).colorScheme };
  const SHELL = 'header,nav,footer,.site-header,.site-title,.site-footer,.copy-split';
  for (const el of document.querySelectorAll('*')) {
    r.total++;
    const cs = getComputedStyle(el);
    const sel = el.tagName.toLowerCase() +
      (el.className && typeof el.className === 'string'
        ? '.' + el.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
    const n = cs.viewTransitionName;
    const c = cs.viewTransitionClass;
    if (n && n !== 'none') r.named.push({ n, sel, shell: !!el.closest(SHELL) });
    if (c && c !== 'none' && c.trim()) r.classed.push({ c, sel, shell: !!el.closest(SHELL) });
  }
  return JSON.stringify(r);
})()`;

// 真的跑一次轉場，抓偽元素動畫名單
const RUN_VT = `
(async () => {
  if (typeof document.startViewTransition !== 'function') return JSON.stringify({ ok: false });
  const t = document.startViewTransition(() => {
    // 製造一次可見的 DOM 變更（不改內容，只切 class）
    document.documentElement.classList.toggle('vt-probe');
  });
  try { await t.ready; } catch (e) { return JSON.stringify({ ok: false, err: String(e) }); }
  const pseudos = document.documentElement.getAnimations({ subtree: true })
    .map(a => a.effect && a.effect.pseudoElement).filter(Boolean);
  const uniq = [...new Set(pseudos)];
  try { t.skipTransition(); } catch {}
  return JSON.stringify({ ok: true, pseudos: uniq });
})()`;

for (const url of PAGES) {
  await send('Page.navigate', { url });
  await sleep(5000);
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, document.body.scrollHeight)' });
  await sleep(1200);
  await send('Runtime.evaluate', { expression: 'window.scrollTo(0, 0)' });
  await sleep(800);

  const m = JSON.parse((await send('Runtime.evaluate',
    { expression: MEASURE, returnByValue: true })).result.result.value);

  console.log('================', url);
  console.log(`  元素總數 ${m.total}　startViewTransition=${m.supported}　color-scheme=${m.scheme}`);
  console.log(`  html view-transition-name: ${m.rootName}`);
  console.log(`  具名元素 (computed≠none): ${m.named.length}`);
  for (const x of m.named.slice(0, 10)) {
    console.log(`     ${String(x.n).padEnd(14)} shell=${x.shell ? 'YES' : 'no '}  ${x.sel}`);
  }
  console.log(`  view-transition-class 元素: ${m.classed.length}`);
  for (const x of m.classed.slice(0, 6)) {
    console.log(`     ${String(x.c).padEnd(16)} shell=${x.shell ? 'YES' : 'no '}  ${x.sel}`);
  }

  const vt = JSON.parse((await send('Runtime.evaluate',
    { expression: RUN_VT, awaitPromise: true, returnByValue: true })).result.result.value);
  console.log(`  實跑一次轉場 → ok=${vt.ok}　偽元素動畫 ${vt.pseudos ? vt.pseudos.length : 0} 個`);
  for (const p of (vt.pseudos || []).slice(0, 12)) console.log(`     ${p}`);
}
cleanup();
process.exit(0);
