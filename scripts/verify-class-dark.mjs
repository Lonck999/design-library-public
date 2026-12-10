/**
 * 獨立驗證深色模式 —— audit-render.mjs 驗不到這個 bundle 的深色。
 *
 * 原因（KNOWN-ISSUES 已記同型）：audit-render 用 prefers-color-scheme
 * 模擬深色，但本 bundle（與原站）實測 prefersColorScheme: false，
 * 只認 body.dark class。所以它 light/dark 兩次量到的 bodyBg 完全相同。
 *
 * 這支直接切 body.dark，再用 canvas 取實際 sRGB 像素算對比，
 * 繞開正則解析顏色的老問題（G-16 / oklch 誤報）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9911;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const proc = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new',
  '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=/tmp/tl-dark-${Date.now()}`, 'about:blank'
], { stdio: 'ignore' });

let wsUrl = null;
for (let i = 0; i < 60; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
    if (r.ok) { wsUrl = (await r.json()).webSocketDebuggerUrl; break; }
  } catch {}
  await sleep(200);
}
if (!wsUrl) { proc.kill(); throw new Error('Chrome 沒起來'); }

const ws = new WebSocket(wsUrl);
await new Promise(r => ws.addEventListener('open', r));
let id = 0; const pending = new Map();
ws.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}, sessionId) => new Promise(res => {
  const i = ++id; pending.set(i, res);
  ws.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) }));
});

/* 🔴 必須開一個真正的 page target 再 attach。
   直接對 browser 級端點呼叫 Runtime.evaluate 會得到
   「'Runtime.evaluate' wasn't found」——那不是 API 不存在，
   是這個 session 沒有 JS 執行環境。（照 audit-render.mjs 的做法） */
const { targetId } = (await send('Target.createTarget', { url: 'about:blank' })).result;
const { sessionId } = (await send('Target.attachToTarget', { targetId, flatten: true })).result;

await send('Page.enable', {}, sessionId);
await send('Runtime.enable', {}, sessionId);

const EXPR = `(() => {
  // canvas 取像素：讓瀏覽器負責所有色彩空間轉換
  const cv = document.createElement('canvas'); cv.width = cv.height = 1;
  const cx = cv.getContext('2d', { willReadFrequently: true });
  const px = (c) => { cx.clearRect(0,0,1,1); cx.fillStyle = '#000';
    cx.fillRect(0,0,1,1); cx.fillStyle = c; cx.fillRect(0,0,1,1);
    return Array.from(cx.getImageData(0,0,1,1).data).slice(0,3); };
  const lum = (rgb) => { const s = rgb.map(v => { v/=255;
    return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); });
    return 0.2126*s[0] + 0.7152*s[1] + 0.0722*s[2]; };
  const cr = (a,b) => { const l1 = lum(px(a)), l2 = lum(px(b));
    return +(((Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05)).toFixed(2)); };

  // 找出實際渲染出來的元件，量它自己的前景/背景
  const out = [];
  const seen = new Set();
  document.querySelectorAll('.tl-btn,.tl-card,.tl-chip,.tl-field__input,.tl-dialog,.tl-snackbar,.tl-badge,.tl-list__item,.tl-tab,body').forEach(el => {
    const cs = getComputedStyle(el);
    let bg = cs.backgroundColor, node = el;
    // 往上找不透明底
    while (bg === 'rgba(0, 0, 0, 0)' && node.parentElement) {
      node = node.parentElement; bg = getComputedStyle(node).backgroundColor;
    }
    const key = el.className + '|' + cs.color + '|' + bg;
    if (seen.has(key)) return; seen.add(key);
    const r = cs.fontSize;
    out.push({ el: (el.tagName + '.' + String(el.className)).slice(0, 46),
               fg: cs.color, bg, size: r, ratio: cr(cs.color, bg) });
  });
  return JSON.stringify({
    bodyBg: getComputedStyle(document.body).backgroundColor,
    isDark: document.body.classList.contains('dark'),
    items: out
  });
})()`;

const pages = ['examples/ui-kit.html', 'examples/home.html'];
let fail = 0;

for (const page of pages) {
  for (const dark of [false, true]) {
    const url = 'file://' + path.join(ROOT, 'bundles/tonal-lift', page);
    await send('Page.navigate', { url }, sessionId);
    await sleep(1400);
    if (dark) {
      await send('Runtime.evaluate', {
        expression: `document.body.classList.add('dark')` }, sessionId);
      await sleep(500);
    }
    const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true }, sessionId);
    if (!r?.result?.result) {
      console.log('DEBUG raw response:', JSON.stringify(r).slice(0, 1200));
      throw new Error('Runtime.evaluate 沒有回傳 result');
    }
    if (r.result.exceptionDetails) {
      console.log('DEBUG exception:', JSON.stringify(r.result.exceptionDetails).slice(0, 900));
      throw new Error('頁面內腳本拋例外');
    }
    const data = JSON.parse(r.result.result.value);
    console.log(`\n=== ${page} [${dark ? 'dark' : 'light'}] ===`);
    console.log(`  bodyBg=${data.bodyBg}  bodyHasDarkClass=${data.isDark}`);
    const bad = data.items.filter(i => {
      const px = parseFloat(i.size);
      const big = px >= 24;              // 大字門檻 3:1
      return i.ratio < (big ? 3 : 4.5);
    });
    if (!bad.length) console.log('  ✓ 全部達 WCAG AA');
    else { fail += bad.length;
      bad.forEach(b => console.log(`  ✗ ${b.ratio}  ${b.el}  fg=${b.fg} bg=${b.bg} size=${b.size}`)); }
  }
}

console.log(fail ? `\n✗ ${fail} 個未達標` : '\n✓ 深淺兩模式全部通過');
ws.close(); proc.kill();
process.exit(fail ? 1 : 0);
