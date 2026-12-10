/**
 * _oi-axis-verify.mjs — 證明 opsz / wght 軸在瀏覽器裡「真的生效」。
 *
 * 🔴 為什麼非寫不可（G-23）：
 *   repo 裡所有驗證器驗的都是「bundle 內部一致」——
 *   verify.mjs 比對 token 與原站、check-bundles 看檔案齊不齊、
 *   audit-render 量對比。**沒有任何一關會問「軸值真的改變了字的長相嗎」。**
 *
 *   而這正是本 bundle 唯一的核心主張。如果 Google Fonts 送來的 woff2
 *   把 opsz 軸 subset 掉了，或 @font-face 的 font-weight 區間寫錯，
 *   結果會是：CSS 照寫、檔案照載、每一關全綠，
 *   但畫面上五行 opsz 長得一模一樣 —— 一個完全沉默的失敗。
 *
 * 做法（照 _ar-ink.mjs 的教訓）：
 *   ⚠ 不要量 advance width —— Roboto Flex 的 opsz 軸不改變前進寬度。
 *   改量「墨水量」：把樣本畫在固定尺寸的區域，截圖，數深色像素。
 *   字變粗 → 深色像素變多；opsz 變大 → 筆畫變細 → 像素變少。
 *
 * 用法：node scripts/_oi-axis-verify.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9500 + Math.floor(Math.random() * 90);

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/oiverify-${port}`,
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
const evalJS = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) die('JS 例外: ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300));
  return r.result?.result?.value;
};

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: 'file://' + path.join(ROOT, 'bundles/optical-index/examples/ui-kit.html') });
await sleep(4500);

/* 確認字型真的載入 —— 沒載入的話下面量到的全是 fallback，
   數字照樣會有差異（系統字也有字重），那會是假通過。 */
const fontsOk = await evalJS(`(async () => {
  await document.fonts.ready;
  const loaded = Array.from(document.fonts).filter(f => f.status === 'loaded').map(f => f.family);
  return JSON.stringify({ loaded, hasFlex: loaded.some(f => /Roboto Flex/.test(f)) });
})()`);
const fs_ = JSON.parse(fontsOk);
if (!fs_.hasFlex) die('Roboto Flex 沒有載入（實載: ' + fs_.loaded.join(', ') + '）—— 下面的數字會是 fallback 字型的，不可信');
console.log('✓ 字型已載入: ' + [...new Set(fs_.loaded)].join(', '));

/* 🔴 --selftest：植入假失敗，證明這支腳本真的會抓
   （修完偵測器不可只看它變綠 —— 那正是它壞掉時在做的事）
   做法：把量測元素的 font-family 換成系統字（沒有可變軸），
   opsz 軸應該立刻失去差異 → 必須報 ✗。 */
const SELFTEST = process.argv.includes('--selftest');
if (SELFTEST) {
  console.log('\x1b[33m【自我測試模式】強制用不含可變軸的系統字型 —— 預期 opsz 判定失敗\x1b[0m');
}

/* 鋪一塊固定尺寸的量測畫布 */
await evalJS(`(() => {
  const d = document.createElement('div');
  d.id = 'oi-probe';
  const fam = ${SELFTEST} ? 'Georgia, serif' : "'Roboto Flex',sans-serif";
  d.style.cssText = 'position:fixed;top:0;left:0;width:900px;height:160px;' +
    'background:#fff;color:#000;z-index:99999;display:grid;place-items:center;' +
    'font-family:' + fam + ';font-size:64px;line-height:1;overflow:hidden;';
  d.textContent = 'Hamburgefonstiv';
  document.body.appendChild(d);
  return true;
})()`);

async function inkFor(fvsValue) {
  await evalJS(`(() => {
    const d = document.getElementById('oi-probe');
    d.style.fontVariationSettings = ${JSON.stringify(fvsValue)};
    d.style.fontOpticalSizing = 'none';
    return d.style.fontVariationSettings;
  })()`);
  await sleep(320);
  const shot = await send('Page.captureScreenshot', {
    format: 'png',
    clip: { x: 0, y: 0, width: 900, height: 160, scale: 1 },
  });
  const b64 = shot.result?.data;
  if (!b64) die('截圖失敗');
  /* 把 PNG 以 data: URL 餵回頁面數深色像素（data: 不會汙染 canvas）*/
  const dark = await evalJS(`(async () => {
    const img = new Image();
    img.src = 'data:image/png;base64,${b64}';
    await img.decode();
    const c = document.createElement('canvas');
    c.width = img.width; c.height = img.height;
    const g = c.getContext('2d');
    g.drawImage(img, 0, 0);
    const px = g.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < px.length; i += 4) {
      if (px[i] < 128 && px[i+1] < 128 && px[i+2] < 128) n++;
    }
    return n;
  })()`);
  return dark;
}

console.log('\n=== wght 軸：墨水量必須單調遞增 ===');
const wghtCases = [200, 320, 500, 650, 800, 1000];
const wghtInk = [];
for (const w of wghtCases) {
  const ink = await inkFor(`'opsz' 20, 'wght' ${w}`);
  wghtInk.push(ink);
  console.log(`  wght ${String(w).padStart(4)} → 深色像素 ${String(ink).padStart(7)}`);
}

console.log('\n=== opsz 軸：同 wght 下，墨水量必須改變 ===');
const opszCases = [8, 20, 60, 144];
const opszInk = [];
for (const o of opszCases) {
  const ink = await inkFor(`'opsz' ${o}, 'wght' 400`);
  opszInk.push(ink);
  console.log(`  opsz ${String(o).padStart(4)} → 深色像素 ${String(ink).padStart(7)}`);
}

cleanup();

/* ---- 判定 ---- */
let fail = 0;
console.log('\n=== 判定 ===');

const wghtMono = wghtInk.every((v, i) => i === 0 || v > wghtInk[i - 1]);
if (wghtMono) {
  console.log(`  ✓ wght 軸生效：${wghtInk[0]} → ${wghtInk[wghtInk.length - 1]}（單調遞增，+${((wghtInk[wghtInk.length-1]/wghtInk[0]-1)*100).toFixed(0)}%）`);
} else {
  console.log(`  ✗ wght 軸沒有單調遞增：${wghtInk.join(' → ')}`);
  fail++;
}

/* opsz 的方向：大 opsz = 為大字設計 = 筆畫相對細。
   但不同字型的 opsz 實作方向不保證一致，所以判準是
   「必須有顯著差異」而不是「必須變小」—— 方向另外印出來給人看。 */
const opszMin = Math.min(...opszInk);
const opszMax = Math.max(...opszInk);
const opszSpread = (opszMax - opszMin) / opszMin;
if (opszSpread > 0.02) {
  const dir = opszInk[0] > opszInk[opszInk.length - 1] ? 'opsz 越大筆畫越細' : 'opsz 越大筆畫越粗';
  console.log(`  ✓ opsz 軸生效：${opszInk.join(' → ')}（差異 ${(opszSpread * 100).toFixed(1)}%，${dir}）`);
} else {
  console.log(`  ✗ opsz 軸沒有造成可量測的差異：${opszInk.join(' → ')}（差異僅 ${(opszSpread * 100).toFixed(2)}%）`);
  console.log('    → 可能原因：woff2 被 subset 掉 opsz 軸，或 font-optical-sizing 覆蓋了手動值');
  fail++;
}

if (fail) { console.log(`\n✗ ${fail} 項未通過`); process.exit(1); }
console.log('\n✓ 核心主張成立：兩個軸都在瀏覽器裡真的改變了字的算繪結果');
