/**
 * _ar-ink.mjs — 用「黑色像素數」而不是「寬度」驗證 wght / CASL 軸。
 *
 * 🔴 為什麼換方法：
 *   第一版 probe 假設「字重變了，advance width 就會變」。
 *   但 Recursive 的 wght 軸實測不改變前進寬度（MONO 軸則會）。
 *   寬度不變 ≠ 軸沒生效 —— 那是我的判準錯，不是 bundle 錯。
 *   真正該量的是「墨水量」：字變粗，深色像素就變多。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9900 + Math.floor(Math.random() * 80);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/arink-${port}`,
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
const send = (method, params) => new Promise(res => {
  const n = ++id; pending.set(n, res);
  ws.send(JSON.stringify({ id: n, method, params }));
});
await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'bundles/axis-recursive/examples/ui-kit.html') });
await sleep(4000);

/* 做法：在頁面上鋪一排固定位置的樣本 → 用 CDP 截圖（真實算繪）
   → 把 PNG 以 data: URL 餵回頁面數深色像素。
   ⚠ SVG blob 會汙染 canvas（SecurityError），data: URL 不會。 */
const CASES = [
  ['w300',  '--ar-wght', '300'],
  ['w400',  '--ar-wght', '400'],
  ['w425',  '--ar-wght', '425'],
  ['w700',  '--ar-wght', '700'],
  ['w830',  '--ar-wght', '830'],
  ['w1000', '--ar-wght', '1000'],
  ['casl0', '--ar-casl', '0'],
  ['casl1', '--ar-casl', '1'],
];

const ROW_H = 130, W = 900;
/* 🔴 樣本必須走 bundle 的變數路徑（--ar-wght），不可直接寫
   font-variation-settings —— 那會繞過 tokens/fonts.css，
   等於在驗字型檔而不是在驗這個 bundle。
   （2026-09-14 實測：直接寫 fvs 的版本，在把軸名故意改成 'WGHT'
     之後照樣全綠，完全沒抓到。） */
const build = `(() => {
  const cases = ${JSON.stringify(CASES)};
  document.body.innerHTML = '';
  document.body.style.cssText = 'margin:0;background:#fff;';
  cases.forEach(([k, varName, val]) => {
    const d = document.createElement('div');
    d.style.cssText = 'width:${W}px;height:${ROW_H}px;background:#fff;overflow:hidden;';
    const s = document.createElement('span');
    s.textContent = 'Hamburg';
    s.style.cssText = 'font-family:Recursive;font-size:96px;color:#000;line-height:${ROW_H}px;';
    s.style.setProperty(varName, val);   // ← 只設變數，其餘交給 bundle 的 * 規則
    d.appendChild(s);
    document.body.appendChild(d);
  });
  return document.body.scrollHeight;
})()`;
const bh = await send('Runtime.evaluate', { expression: build, returnByValue: true });
if (bh.result && bh.result.exceptionDetails) die('建樣本失敗: ' + JSON.stringify(bh.result.exceptionDetails).slice(0, 300));
await sleep(1200);

const shot = await send('Page.captureScreenshot', {
  format: 'png', captureBeyondViewport: true,
  clip: { x: 0, y: 0, width: W, height: ROW_H * CASES.length, scale: 1 },
});
if (!shot.result || !shot.result.data) die('截圖失敗');

const countExpr = `(async () => {
  const img = new Image();
  await new Promise((res, rej) => { img.onload = res; img.onerror = rej;
    img.src = 'data:image/png;base64,${shot.result.data}'; });
  const c = document.createElement('canvas');
  c.width = img.width; c.height = img.height;
  const x = c.getContext('2d');
  x.drawImage(img, 0, 0);
  const rows = ${CASES.length};
  const rowH = img.height / rows;
  const out = {};
  const px = {};
  const names = ${JSON.stringify(CASES.map(c => c[0]))};
  for (let r = 0; r < rows; r++) {
    const data = x.getImageData(0, Math.round(r * rowH), img.width, Math.round(rowH)).data;
    let dark = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i] < 128) dark++;
    out[names[r]] = dark;
    px[names[r]] = data;
  }
  /* 🔴 CASL 改的是字形骨架（單層 a → 雙層等），墨水總量幾乎不變。
     用總量判斷會誤判成「沒生效」。改比對逐像素差異。 */
  const diffPx = (a, b) => {
    const A = px[a], B = px[b];
    let n = 0, len = Math.min(A.length, B.length);
    for (let i = 0; i < len; i += 4) if (Math.abs(A[i] - B[i]) > 48) n++;
    return n;
  };
  out._caslDiff = diffPx('casl0', 'casl1');
  out._wghtDiff = diffPx('w400', 'w700');
  out._selfDiff = diffPx('w400', 'casl0');   // 同樣設定 → 必須接近 0（對照組）
  return JSON.stringify(out);
})()`;

const r = await send('Runtime.evaluate', { expression: countExpr, returnByValue: true, awaitPromise: true });
if (r.result && r.result.exceptionDetails) die('頁面腳本錯誤: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400));
const raw = r.result && r.result.result && r.result.result.value;
if (!raw) die('沒有量測結果');
const d = JSON.parse(raw);
if (Object.values(d).every(v => v === 0)) die('所有樣本都量到 0 個深色像素 —— 截圖或字型沒算繪，數字不可信');
console.log('深色像素數（字越粗越多）:');
Object.entries(d).filter(([k]) => !k.startsWith('_')).forEach(([k, v]) => console.log('  ' + k.padEnd(7) + v));
console.log('逐像素差異:');
console.log('  CASL 0↔1     ' + d._caslDiff);
console.log('  wght 400↔700 ' + d._wghtDiff);
console.log('  對照組(同設定) ' + d._selfDiff + '  ← 必須接近 0，否則量測基準本身有問題');

const fails = [];
if (!(d.w1000 > d.w300 * 1.2)) fails.push(`wght 軸沒生效：1000 的墨水量 ${d.w1000} 沒有明顯多於 300 的 ${d.w300}`);
const mono = d.w300 < d.w400 && d.w400 < d.w700 && d.w700 < d.w1000;
if (!mono) fails.push('wght 墨水量不是單調遞增 —— 軸可能只有離散段位');
if (!(d.w425 > d.w400 && d.w425 < d.w700)) fails.push(`wght 425 沒落在 400(${d.w400}) 與 700(${d.w700}) 之間 —— 連續性不成立`);
if (!(d.w830 > d.w700 && d.w830 < d.w1000)) fails.push(`wght 830 沒落在 700 與 1000 之間`);

/* 🔴 對照組先驗基準：同樣設定的兩列若差很多，代表列切分或截圖有問題，
   後面的數字全部不可信。不先擋掉的話，CASL 會拿到一個看似很大的假差異。 */
if (d._selfDiff > 200) fails.push(`對照組（兩列同設定）差 ${d._selfDiff} 個像素 —— 量測基準不可靠，CASL 結果無意義`);
else if (!(d._caslDiff > d._selfDiff * 5 && d._caslDiff > 500))
  fails.push(`CASL 軸沒生效：0↔1 只差 ${d._caslDiff} 個像素（對照組 ${d._selfDiff}）`);

cleanup();
if (fails.length) {
  console.error('\n✗ 失敗 ' + fails.length + ' 項:');
  fails.forEach(f => console.error('  · ' + f));
  process.exit(1);
}
console.log('\n✓ wght 墨水量單調遞增，425 / 830 等中間值落在正確區間 —— 連續軸成立');
console.log('✓ CASL 軸改變了實際字形');
process.exit(0);
