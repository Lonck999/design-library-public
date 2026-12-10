/**
 * _oi-layout-probe.mjs — 用幾何量測代替「用眼睛看截圖」。
 *
 * 🔴 誠實聲明：這支腳本**不能取代目視**。
 *   它抓得到的是「量得出來的壞掉」：溢出視窗、文字被裁切、
 *   元素互相重疊、行長失控、可點目標太小。
 *   它抓不到的是「好不好看」—— 那只有 Lonck 能判斷（見 handoff 的截圖）。
 *
 * 為什麼還是要跑：這個 cron 環境沒有視覺工具，
 *   不跑的話「打開截圖用眼睛看」那一關等於完全跳過，
 *   而 G-7 的清單裡它是必做項。與其宣稱看過，不如量得出來的先量掉。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9300 + Math.floor(Math.random() * 90);

const PAGES = process.argv.slice(2);
if (!PAGES.length) { console.error('用法: node _oi-layout-probe.mjs <html> [...]'); process.exit(1); }

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/oilayout-${port}`,
  '--no-first-run', '--allow-file-access-from-files',
  '--hide-scrollbars', '--window-size=1280,900', 'about:blank',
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
const send = (m, p) => new Promise(res => { const n = ++id; pending.set(n, res); ws.send(JSON.stringify({ id: n, method: m, params: p })); });
const evalJS = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) die('JS 例外: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
  return r.result?.result?.value;
};

await send('Page.enable'); await send('Runtime.enable');

const PROBE = `(async () => {
  await document.fonts.ready;
  const vw = document.documentElement.clientWidth;
  const out = { overflowX: [], clipped: [], tinyTargets: [], longLines: [], zeroSize: [] };

  const all = document.querySelectorAll('body *');
  for (const el of all) {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    const tag = el.tagName + (el.className && typeof el.className === 'string'
      ? '.' + el.className.trim().split(/\\s+/).join('.') : '');

    // 1. 橫向溢出（排除刻意移到畫面外的 skip link）
    if (r.width > 0 && (r.right > vw + 1 || r.left < -1)) {
      if (!/oi-skip/.test(tag)) out.overflowX.push({ tag, left: Math.round(r.left), right: Math.round(r.right), vw });
    }

    // 2. 文字被容器裁切（scrollWidth/Height 明顯大於 client）
    if (el.scrollWidth > el.clientWidth + 2 && cs.overflowX === 'hidden' && el.clientWidth > 0) {
      out.clipped.push({ tag, scrollW: el.scrollWidth, clientW: el.clientWidth });
    }

    // 3. 可點目標太小（< 24px 任一邊）
    if (/^(A|BUTTON)$/.test(el.tagName) && r.width > 0 && r.height > 0) {
      if ((r.height < 24 || r.width < 24) && !/oi-skip|oi-tag/.test(tag)) {
        out.tinyTargets.push({ tag, w: Math.round(r.width), h: Math.round(r.height) });
      }
    }

    // 4. 有內容卻零尺寸
    if (el.textContent.trim().length > 3 && r.width === 0 && r.height === 0
        && cs.position !== 'absolute' && !/oi-skip/.test(tag)) {
      out.zeroSize.push({ tag });
    }
  }

  // 5. 行長失控（內文段落超過 110ch 不易讀）
  for (const p of document.querySelectorAll('p, li')) {
    const r = p.getBoundingClientRect();
    if (r.width === 0) continue;
    const cs = getComputedStyle(p);
    const fsize = parseFloat(cs.fontSize);
    const approxCh = r.width / (fsize * 0.5);
    if (approxCh > 110 && p.textContent.trim().length > 80) {
      out.longLines.push({ tag: p.tagName + '.' + (p.className || ''), ch: Math.round(approxCh) });
    }
  }

  out.docHeight = document.documentElement.scrollHeight;
  out.docWidth = document.documentElement.scrollWidth;
  out.hasHorizScroll = document.documentElement.scrollWidth > vw + 1;
  return JSON.stringify(out);
})()`;

let fail = 0;
for (const page of PAGES) {
  const url = 'file://' + path.resolve(ROOT, page);
  for (const width of [390, 768, 1280]) {
    await send('Emulation.setDeviceMetricsOverride', {
      width, height: 900, deviceScaleFactor: 1, mobile: width < 700,
    });
    await send('Page.navigate', { url });
    await sleep(2200);
    const res = JSON.parse(await evalJS(PROBE));
    const probs = [];
    if (res.hasHorizScroll) probs.push(`橫向捲軸（doc ${res.docWidth} > vw ${width}）`);
    if (res.overflowX.length) probs.push(`溢出視窗 ${res.overflowX.length} 個：` + JSON.stringify(res.overflowX.slice(0, 3)));
    if (res.clipped.length) probs.push(`內容被裁切 ${res.clipped.length} 個：` + JSON.stringify(res.clipped.slice(0, 3)));
    if (res.tinyTargets.length) probs.push(`可點目標 <24px ${res.tinyTargets.length} 個：` + JSON.stringify(res.tinyTargets.slice(0, 3)));
    if (res.zeroSize.length) probs.push(`有內容卻零尺寸 ${res.zeroSize.length} 個：` + JSON.stringify(res.zeroSize.slice(0, 3)));
    if (res.longLines.length) probs.push(`行長 >110ch ${res.longLines.length} 個：` + JSON.stringify(res.longLines.slice(0, 3)));

    const label = `${path.basename(page)} @${width}px`;
    if (probs.length) { console.log(`  ✗ ${label}`); probs.forEach(p => console.log(`      ${p}`)); fail += probs.length; }
    else console.log(`  ✓ ${label}  (doc ${res.docWidth}×${res.docHeight})`);
  }
}

cleanup();
if (fail) { console.log(`\n✗ ${fail} 項幾何問題`); process.exit(1); }
console.log('\n✓ 三個寬度、所有頁面：無溢出／無裁切／無零尺寸／可點目標達標');
console.log('⚠ 這只驗「量得出來的壞掉」，不驗好不好看 —— 那要看截圖。');
