/**
 * _fm-cq-verify.mjs — 驗證 fluid-measure 的核心主張（G-23）
 *
 * 為什麼要這支：五支通用驗證器（verify / check-bundles / verify-fonts /
 * audit-render / design.md lint）驗的都是「內部一致」，
 * 沒有一支回答得了本 bundle 的賣點是否成立：
 *
 *   ①「版面切換由容器寬度決定，與視窗寬無關」
 *   ②「流體尺標連續變化、兩端夾住、單調遞增」
 *
 * 若容器查詢其實沒生效、或 clamp 尺標不單調，整份 bundle 的賣點就是假的，
 * 而那五支工具全部會亮綠燈。
 *
 * 用法：node scripts/_fm-cq-verify.mjs
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const sleep = ms => new Promise(r => setTimeout(r, ms));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', '--user-data-dir=/tmp/fm-cq-verify', 'about:blank'
], { stdio: 'ignore' });
await sleep(1800);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (m, p = {}) => new Promise(res => { const i = ++id; pending.set(i, res); sock.send(JSON.stringify({ id: i, method: m, params: p })); });

await send('Page.enable');
const url = `file://${path.join(ROOT, 'bundles/fluid-measure/examples/ui-kit.html')}`;

let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '  ✓ ' : '  ✗ ') + msg); if (!cond) failures++; };

/* ---------- ① 容器查詢：固定視窗寬，只改容器寬 ---------- */
console.log('\n① 容器查詢：視窗固定 1400px，只改容器寬度');
await send('Emulation.setDeviceMetricsOverride', { width: 1400, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url });
await sleep(2500);

const cq = await send('Runtime.evaluate', { returnByValue: true, expression: `
(() => {
  const box = document.querySelector('#cq-probe');
  const inner = box.querySelector('.fm-advert__inner');
  const rows = [];
  for (const w of [280, 360, 480, 560, 700, 900]) {
    box.style.inlineSize = w + 'px';
    void box.offsetWidth;
    const cs = getComputedStyle(inner);
    rows.push({ w, flexDirection: cs.flexDirection, paddingInline: cs.paddingInlineStart });
  }
  box.style.inlineSize = '';
  return rows;
})()` });
const rows = cq.result?.result?.value ?? [];
rows.forEach(r => console.log(`    容器 ${String(r.w).padStart(4)}px → flex-direction:${r.flexDirection}  padding-inline:${r.paddingInline}`));
/* 🔴 門檻不是固定的 480px。
   容器查詢的 em 以「容器自己的 font-size」為基準，而本 bundle 的內文字級
   本身就是流體的（--fm-step-0），所以 30em 的實際像素值會隨視窗一起移動。
   這是刻意的：斷點跟著字放大，不是寫死的裝置寬度。
   所以測試要先問瀏覽器「現在 30em 是幾 px」，再據此判斷。 */
const thr = await send('Runtime.evaluate', { returnByValue: true, expression: `
  (() => {
    const box = document.querySelector('#cq-probe');
    const fs = parseFloat(getComputedStyle(box).fontSize);
    return { fontSize: +fs.toFixed(2), thresholdPx: +(fs * 30).toFixed(1) };
  })()` });
const { fontSize, thresholdPx } = thr.result.result.value;
console.log(`    容器字級 ${fontSize}px → 30em 門檻 = ${thresholdPx}px（流體，非固定值）`);
const narrow = rows.filter(r => r.w < thresholdPx);
const wide = rows.filter(r => r.w > thresholdPx);
ok(narrow.length > 0 && narrow.every(r => r.flexDirection === 'column'), `窄容器（<${thresholdPx}px）全部為 column`);
ok(wide.length > 0 && wide.every(r => r.flexDirection === 'row'), `寬容器（>${thresholdPx}px）全部為 row`);
ok(new Set(rows.map(r => r.flexDirection)).size === 2, '版面確實在容器門檻上翻轉（非恆定）');

/* ---------- ② 同一元件、同一視窗，放在不同寬度的槽位 ---------- */
console.log('\n② 同一元件放進不同槽位（視窗完全沒變）');
const slots = await send('Runtime.evaluate', { returnByValue: true, expression: `
(() => {
  const out = [];
  document.querySelectorAll('[data-slot]').forEach(slot => {
    const inner = slot.querySelector('.fm-advert__inner');
    if (!inner) return;
    out.push({ slot: slot.dataset.slot,
               w: Math.round(slot.getBoundingClientRect().width),
               dir: getComputedStyle(inner).flexDirection });
  });
  return out;
})()` });
const sl = slots.result?.result?.value ?? [];
sl.forEach(s => console.log(`    槽位 ${s.slot.padEnd(10)} 寬 ${String(s.w).padStart(4)}px → ${s.dir}`));
ok(sl.length >= 2 && new Set(sl.map(s => s.dir)).size === 2,
   '同一份標記在窄槽與寬槽呈現不同版面（視窗寬度不變）');

/* ---------- ③ 流體尺標：跨視窗寬度連續、單調、夾住 ---------- */
console.log('\n③ 流體尺標（跨視窗量測）');
const series = [];
for (const vw of [320, 480, 768, 1024, 1440, 1920, 2560]) {
  await send('Emulation.setDeviceMetricsOverride', { width: vw, height: 900, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  const q = await send('Runtime.evaluate', { returnByValue: true, expression: `
    (() => {
      const px = n => {
        const d = document.createElement('div');
        d.style.cssText = 'position:absolute;visibility:hidden;width:' +
          getComputedStyle(document.documentElement).getPropertyValue(n).trim();
        document.body.appendChild(d);
        const w = d.getBoundingClientRect().width; d.remove();
        return +w.toFixed(2);
      };
      return { vw: innerWidth, step0: px('--fm-step-0'), step6: px('--fm-step-6'),
               spaceM: px('--fm-space-m') };
    })()` });
  series.push(q.result?.result?.value);
}
series.forEach(s => console.log(`    視窗 ${String(s.vw).padStart(4)}px → step0 ${String(s.step0).padStart(6)}  step6 ${String(s.step6).padStart(6)}  space-m ${s.spaceM}`));
const mono = a => a.every((v, i) => i === 0 || v >= a[i - 1] - 0.01);
ok(mono(series.map(s => s.step0)), 'step0 單調不遞減');
ok(mono(series.map(s => s.step6)), 'step6 單調不遞減');
ok(series[0].step6 < series[series.length - 1].step6, 'step6 確實隨視窗長大');
const last = series[series.length - 1], secondLast = series[series.length - 2];
ok(Math.abs(last.step6 - secondLast.step6) < 0.5, 'step6 在大視窗已觸頂（上限夾住）');
ok(Math.abs(series[0].step0 - series[1].step0) < 1.2, 'step0 在小視窗接近下限（下限夾住）');

/* ---------- ④ 沒有靠 media query 換版面 ---------- */
console.log('\n④ 版面切換不依賴 media query');
const { readFile } = await import('node:fs/promises');
const layoutCssRaw = await readFile(path.join(ROOT, 'bundles/fluid-measure/components/layout.css'), 'utf8');
/* ⚠ 必須先剝掉註解再數：初版沒剝，結果把說明文字裡的「@media width」
   算成一條真規則，把對的報成錯的（G-16 同型）。 */
const layoutCss = layoutCssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
const widthMQ = (layoutCss.match(/@media[^{]*width/g) || []).length;
const containerQ = (layoutCss.match(/@container/g) || []).length;
console.log(`    layout.css（已剝註解）：@media width ${widthMQ} 條、@container ${containerQ} 條`);
ok(widthMQ === 0, 'layout.css 沒有任何以寬度為條件的 media query');
ok(containerQ >= 4, 'layout.css 有 4 條以上容器查詢');

console.log(failures === 0
  ? '\n✅ 核心主張全部成立'
  : `\n🔴 ${failures} 項未通過`);

sock.close(); chrome.kill();
process.exit(failures === 0 ? 0 : 1);
