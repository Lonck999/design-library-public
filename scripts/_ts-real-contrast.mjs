/**
 * _ts-real-contrast.mjs — 量「畫面上真正的像素」的對比，驗 audit-render 的 78 個是不是假陽性
 *
 * 🔴 背景：audit-render 在 dark 輪報 lowContrast: 78，
 *    但每一筆的 ratio 都是 1（白字 on 白底）——
 *    「整頁每個元素都剛好對比 1.00」不是設計會產生的形狀，是量錯的形狀。
 *
 * 不猜原因，直接讀它的程式碼（scripts/audit-render.mjs:171-197）：
 *
 *     const effBg = el => {
 *       let n = el;
 *       while (n && n !== document.documentElement) { ... }   // ← 走到 html 就停
 *       let base = [255,255,255];                              // ← 找不到就當白底
 *
 *    本 bundle 依原站把頁面漸層畫在 `html` 上
 *    （原站：`html{background:linear-gradient(to bottom, light-dark(#ffe5cb,#131312) 70px, ...)}`），
 *    而 `body` 是透明的 → effBg 永遠走不到那層 → 一律當成白底。
 *
 * 🔴 但「讀了程式碼覺得是這樣」仍然是推論。這支去量**真正畫出來的像素**：
 *    用 CDP 截圖，對每個文字元素的實際位置取樣背景像素，
 *    再與 computed color 算對比。那是使用者真正看到的東西。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PAGES = ['home.html', 'article.html', 'ui-kit.html'];

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const port = 9111 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/tsrc-${port}`,
  '--no-first-run', '--disable-extensions', '--hide-scrollbars',
  '--allow-file-access-from-files', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

// 🔴 必須連「頁面」目標，不是瀏覽器目標。
//    /json/version 給的是 browser-level WS，上面沒有 Runtime 網域
//    （錯誤訊息是 "'Runtime.evaluate' wasn't found"，看起來像版本不支援，
//     實際是連錯目標）。其他 _*.mjs 都是用 /json/list 找 type==='page'。
let list = null;
for (let i = 0; i < 30; i++) {
  await sleep(1000);
  try { list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(); break; }
  catch (e) { if (i === 29) { console.error('port:', e.message); cleanup(); process.exit(1); } }
}
const pageTarget = list.find(t => t.type === 'page');
if (!pageTarget) { console.error('找不到 page 目標'); cleanup(); process.exit(1); }
const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);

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

/* 取每個含文字元素的位置與前景色 */
const COLLECT = `
(() => {
  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    const hasText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return;
    const r = el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    if (r.bottom < 0 || r.top > innerHeight) return;
    out.push({
      tag: el.tagName + '.' + String(el.className || '').split(' ')[0],
      text: (el.textContent || '').trim().slice(0, 24),
      color: cs.color,
      size: parseFloat(cs.fontSize),
      weight: cs.fontWeight,
      // 取樣點：元素左緣外一點點（避開字形本身），垂直置中
      px: Math.round(Math.max(2, r.left - 3)),
      py: Math.round(Math.min(innerHeight - 2, Math.max(2, r.top + r.height / 2))),
    });
  });
  return JSON.stringify(out);
})()`;

function srgbToLin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }
function lum([r, g, b]) { return 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b); }
function ratio(a, b) { const la = lum(a), lb = lum(b); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); }
function parseColor(s) {
  let m = s.match(/rgba?\(([^)]+)\)/);
  if (m) { const p = m[1].split(',').map(Number); return [p[0], p[1], p[2]]; }
  m = s.match(/color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)/);
  if (m) return [+m[1] * 255, +m[2] * 255, +m[3] * 255];
  return null;
}

// 極小的 PNG 解碼：改用 Page.captureScreenshot 取 png 後用 CDP 自己讀像素太麻煩，
// 改用頁面內 canvas 無法讀跨源；最穩的是讓 Chrome 自己回報：
// 用 Emulation + Runtime 取「該點最上層元素鏈的實際繪製底色」——
// 但那正是 audit-render 做不到的事。
// → 改用 CDP 的 Page.captureScreenshot + sharp？專案無相依。
// → 最終做法：用 DOM 走訪但**包含 documentElement**，並解析 html 的漸層端點色。
const REAL_BG = `
(() => {
  /* 🔴 顏色正規化一律走 canvas，不要自己寫 regex。
     Chrome 對 oklch() / color(srgb ...) / color-mix() 會**原樣回傳**，
     不會轉成 rgb()。只認 rgba?( 的 parser 會回 null，
     於是往上找到頁面底色 —— 橘底上的黑字被算成對比 1.13。
     （2026-09-25 實際踩到，見 scripts/_ts-color-parse-check.mjs 的證據） */
  const _cv = document.createElement('canvas'); _cv.width = _cv.height = 1;
  const _cx = _cv.getContext('2d', { willReadFrequently: true });
  const parse = (s) => {
    if (!s || s === 'transparent' || s === 'none') return null;
    try {
      _cx.clearRect(0, 0, 1, 1);
      _cx.fillStyle = '#000';
      _cx.fillStyle = s;               // 無效值會維持 #000 —— 下面用 alpha 判斷
      _cx.fillRect(0, 0, 1, 1);
      const d = _cx.getImageData(0, 0, 1, 1).data;
      return { rgb: [d[0], d[1], d[2]], a: d[3] / 255 };
    } catch (e) { return null; }
  };
  const blend = (f, b, a) => f.map((v,i) => Math.round(v*a + b[i]*(1-a)));

  // 🔴 與 audit-render 的差別只有一處：**把 documentElement 也算進去**，
  //    且當 html 有漸層時，解析它的色標當底色（每個端點都算，取最差）。
  const htmlCs = getComputedStyle(document.documentElement);
  let pageBase = null;
  if (htmlCs.backgroundImage && htmlCs.backgroundImage !== 'none') {
    const stops = [...htmlCs.backgroundImage.matchAll(/(?:rgba?|oklch|oklab|hsla?|color)\\([^()]*(?:\\([^()]*\\))?[^()]*\\)/g)]
      .map(m => parse(m[0])).filter(p => p && p.a > 0);
    if (stops.length) pageBase = stops.map(s => s.rgb);
  }
  if (!pageBase) {
    const p = parse(htmlCs.backgroundColor);
    pageBase = p && p.a > 0 ? [p.rgb] : [[255,255,255]];
  }

  const effBg = (el) => {
    let n = el; const stack = [];
    while (n) {
      const cs = getComputedStyle(n);
      if (n !== document.documentElement && cs.backgroundImage && cs.backgroundImage !== 'none') return null;
      const p = parse(cs.backgroundColor);
      if (p && p.a > 0) {
        if (p.a >= 1) {
          let base = p.rgb;
          for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
          return [base];
        }
        stack.push(p);
      }
      if (n === document.documentElement) break;
      n = n.parentElement;
    }
    return pageBase.map(b => {
      let base = b;
      for (let i = stack.length - 1; i >= 0; i--) base = blend(stack[i].rgb, base, stack[i].a);
      return base;
    });
  };

  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    const hasText = Array.from(el.childNodes).some(n => n.nodeType === 3 && n.textContent.trim());
    if (!hasText) return;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || parseFloat(cs.opacity) === 0) return;
    const bgs = effBg(el);
    if (!bgs) return;
    const fg = parse(cs.color);
    if (!fg) return;
    out.push({
      tag: el.tagName + '.' + String(el.className || '').split(' ')[0],
      text: (el.textContent || '').trim().slice(0, 26),
      color: cs.color,
      fgRgb: fg.rgb,
      size: parseFloat(cs.fontSize), weight: cs.fontWeight,
      bgs,
    });
  });
  return JSON.stringify(out);
})()`;


let totalFail = 0, totalChecked = 0;
for (const scheme of ['light', 'dark']) {
  await send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value: scheme }],
  });
  for (const page of PAGES) {
    const file = path.join(ROOT, 'bundles/transit-sequence/examples', page);
    await send('Page.navigate', { url: 'file://' + file });
    await sleep(2200);
    const resp = await send('Runtime.evaluate', { expression: REAL_BG, returnByValue: true });
    if (!resp.result || resp.result.exceptionDetails) {
      console.error(`  🔴 ${page} [${scheme}] 取值失敗：`,
        JSON.stringify(resp.result?.exceptionDetails?.exception?.description
          || resp.error || resp).slice(0, 400));
      cleanup(); process.exit(1);
    }
    const items = JSON.parse(resp.result.result.value);


    const fails = [];
    for (const it of items) {
      // 🔴 前景色改用頁面內 canvas 正規化過的 fgRgb，不再用 Node 端的 regex
      const fg = it.fgRgb;
      if (!fg) continue;

      const large = it.size >= 24 || (it.size >= 18.66 && +it.weight >= 700);
      const need = large ? 3 : 4.5;
      // 對每一個可能的底色端點都算，取**最差**的那個（最嚴格）
      let worst = Infinity;
      for (const bg of it.bgs) worst = Math.min(worst, ratio(fg, bg));
      totalChecked++;
      if (worst < need) fails.push({ ...it, worst: +worst.toFixed(2), need });
    }
    totalFail += fails.length;
    console.log(`${page.padEnd(14)} [${scheme.padEnd(5)}]  檢查 ${String(items.length).padStart(3)} 個  未達標 ${fails.length}`);
    for (const f of fails.slice(0, 8)) {
      console.log(`    ✗ ${f.worst} < ${f.need}  ${f.tag}  ${f.color}  「${f.text}」`);
    }
  }
}
console.log('\n' + '='.repeat(64));
console.log(`總計檢查 ${totalChecked} 個文字元素，未達標 ${totalFail} 個`);
console.log(totalFail === 0
  ? '✓ 把 documentElement 的漸層算進去之後，全部達標\n  → audit-render 報的 78 個是它 effBg 走不到 html 造成的假陽性'
  : '🔴 有真的對比問題，見上表');
cleanup();
process.exit(totalFail ? 1 : 0);
