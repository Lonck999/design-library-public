/**
 * _cc-overlay-check.mjs — G-7 第 3 項的程式化替代
 *
 * G-7 要求「打開 viewport.png 用眼睛看有沒有 modal／遮罩／聊天機器人」。
 * 本次執行環境沒有可用的視覺工具，所以改成**程式化量測**，
 * 判準比目視更嚴格：列出所有「覆蓋首屏面積 ≥8% 且 z-index 或 position 脫離文件流」的元素。
 *
 * 🔴 這是替代方案不是等價方案 —— 它抓得到遮罩層，
 *    但抓不到「畫面美感上的異常」。侷限已寫在 bundle README。
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const URL_ = process.argv[2] || 'https://api.example.com/';

const port = 9411 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/ccov-${port}`,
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
await send('Page.enable'); await send('Runtime.enable');

const CHECK = `
(() => {
  const VW = window.innerWidth, VH = window.innerHeight, AREA = VW * VH;
  const suspects = [], thirdParty = [];
  const BAD = /mkto|onetrust|truste_|intercom|cookie|consent|gdpr|drift|hubspot|zendesk|crisp|tawk|livechat/i;
  for (const el of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    // 與首屏的交集面積
    const ix = Math.max(0, Math.min(r.right, VW) - Math.max(r.left, 0));
    const iy = Math.max(0, Math.min(r.bottom, VH) - Math.max(r.top, 0));
    const pct = (ix * iy) / AREA * 100;
    const floating = ['fixed', 'sticky', 'absolute'].includes(cs.position);
    const desc = el.tagName.toLowerCase() + '.' + String(el.className || '').trim().slice(0, 40);
    if (BAD.test(desc) || BAD.test(el.id || '')) thirdParty.push({ desc, id: el.id, pct: +pct.toFixed(1), pos: cs.position });
    if (floating && pct >= 8) {
      suspects.push({ desc, pct: +pct.toFixed(1), pos: cs.position, z: cs.zIndex,
                      bg: cs.backgroundColor, tag: el.tagName.toLowerCase() });
    }
  }
  // 頂層（dialog[open] / popover:open）
  const topLayer = [...document.querySelectorAll('dialog[open], [popover]')]
    .filter(e => e.matches(':modal, :popover-open'))
    .map(e => e.tagName.toLowerCase() + '.' + String(e.className).slice(0, 30));
  return JSON.stringify({ suspects, thirdParty, topLayer,
    bodyOverflow: getComputedStyle(document.body).overflow,
    total: document.querySelectorAll('body *').length });
})()`;

await send('Page.navigate', { url: URL_ });
await sleep(6500);
const r = JSON.parse((await send('Runtime.evaluate', { expression: CHECK, returnByValue: true }))
  .result.result.value);

console.log(`元素總數 ${r.total}　body overflow=${r.bodyOverflow}`);
console.log(`\n【覆蓋首屏 ≥8% 且脫離文件流的元素】共 ${r.suspects.length} 個`);
for (const s of r.suspects) {
  console.log(`  ${String(s.pct).padStart(5)}%  pos=${s.pos.padEnd(8)} z=${String(s.z).padEnd(6)} bg=${s.bg.padEnd(22)} ${s.desc}`);
}
console.log(`\n【第三方 widget 名稱命中】共 ${r.thirdParty.length} 個`);
for (const t of r.thirdParty) console.log(`  ${t.pct}%  ${t.pos}  ${t.desc}  #${t.id}`);
console.log(`\n【top layer 開啟中】${r.topLayer.length ? r.topLayer.join(', ') : '無'}`);
console.log(`\n結論：${r.suspects.length === 0 && r.thirdParty.length === 0 && r.topLayer.length === 0
  ? '✓ 首屏無遮罩、無第三方 widget、無開啟中的 modal'
  : '⚠ 有需人工判讀的項目，見上表'}`);
cleanup();
process.exit(0);
