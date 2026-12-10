/**
 * _ll-layer-order-check.mjs — 驗證 layer-ladder 的核心主張
 *
 * 🔴 主張：`.ll-u-quiet-text`（0-1-0，在 ll.theme-overrides）
 *          蓋得掉 `.ll-card .ll-card-title`（0-2-0，在 ll.theme）
 *
 * 這是整份 bundle 的識別特徵。**不能只在 README 裡宣稱，要量出來。**
 * 用真瀏覽器算 computed style，不是讀 CSS 猜結果。
 *
 * 🔴 兩個方向都測：
 *   ① 層序生效時 → 工具類必須贏
 *   ② 把工具類搬到較前面的層 → 必須換成元件贏
 *      （少了②，一個「工具類永遠贏」的錯誤實作也會全綠）
 *
 * 用法：node scripts/_ll-layer-order-check.mjs
 * exit 0 = 全過
 */
import { spawn } from 'node:child_process';
import { readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';

const REPO = path.resolve(import.meta.dirname, '..');
const BUNDLE = path.join(REPO, 'bundles', 'layer-ladder');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9412;

const C = { g: '\x1b[32m', r: '\x1b[31m', d: '\x1b[2m', y: '\x1b[33m', x: '\x1b[0m' };
let pass = 0, fail = 0;
const check = (name, got, want) => {
  const ok = got === want;
  console.log(`  ${ok ? C.g + '✓' : C.r + '✗'} ${name}${C.x}` +
    (ok ? ` ${C.d}${got}${C.x}` : `\n      got  ${got}\n      want ${want}`));
  ok ? pass++ : fail++;
};

const httpJSON = (p) => new Promise((res, rej) => {
  http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
    let d = ''; r.on('data', c => d += c);
    r.on('end', () => { try { res(JSON.parse(d)); } catch (e) { rej(e); } });
  }).on('error', rej);
});

// 最小 CDP client（不依賴 ws 套件 —— 本 repo 沒裝）
async function connect(wsUrl) {
  const { WebSocket } = await import('node:http').then(() => ({ WebSocket: globalThis.WebSocket }));
  if (!WebSocket) throw new Error('此 node 版本沒有內建 WebSocket');
  const ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pend = new Map();
  ws.onmessage = (ev) => {
    const o = JSON.parse(ev.data);
    if (o.id && pend.has(o.id)) { pend.get(o.id)(o); pend.delete(o.id); }
  };
  const send = (method, params = {}) => new Promise(res => {
    const i = ++id; pend.set(i, res);
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  return { ws, send };
}

const tmp = await mkdtemp(path.join(tmpdir(), 'll-layer-'));
const profile = path.join(tmp, 'profile');
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--disable-extensions', '--window-size=1280,900', 'about:blank',
], { stdio: 'ignore' });

// 🔴 確保瀏覽器一定會被關掉（本 repo 有 55 支 .mjs 漏了這件事，
//    留下永生 Chrome 且完全靜默 —— 見 ~/.hermes/scripts/LESSONS.md §十三）
let closed = false;
const cleanup = async () => {
  if (closed) return; closed = true;
  try { chrome.kill('SIGTERM'); } catch {}
  setTimeout(() => { try { chrome.kill('SIGKILL'); } catch {} }, 1500);
  try { await rm(tmp, { recursive: true, force: true }); } catch {}
};
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(130); });
process.on('SIGTERM', () => { cleanup(); process.exit(143); });

try {
  // 等 Chrome 起來
  let ver = null;
  for (let i = 0; i < 40 && !ver; i++) {
    try { ver = await httpJSON('/json/version'); } catch { await new Promise(r => setTimeout(r, 400)); }
  }
  if (!ver) throw new Error('Chrome 沒有在 16 秒內起來');

  const tabs = await httpJSON('/json/list');
  const page = tabs.find(t => t.type === 'page');
  const { send } = await connect(page.webSocketDebuggerUrl);
  await send('Page.enable');
  await send('Runtime.enable');

  const evalIn = async (expr) => {
    const r = await send('Runtime.evaluate',
      { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) {
      throw new Error('頁面執行錯誤：' + JSON.stringify(r.result.exceptionDetails).slice(0, 300));
    }
    return r.result?.result?.value;
  };

  const css = await readFile(path.join(BUNDLE, 'tokens', 'colors.css'), 'utf8');
  const scale = await readFile(path.join(BUNDLE, 'tokens', 'scale.css'), 'utf8');
  const fonts = await readFile(path.join(BUNDLE, 'tokens', 'fonts.css'), 'utf8');
  const comp = await readFile(path.join(BUNDLE, 'components', 'components.css'), 'utf8');

  // 組一個最小測試頁：只要 tokens + components，不要 layout/motion
  const mkPage = (extra = '') => `<!DOCTYPE html><html><head><style>
${css}
${fonts}
${scale}
${comp}
${extra}
</style></head><body>
<article class="ll-card"><h3 class="ll-card-title" id="plain">A</h3></article>
<article class="ll-card"><h3 class="ll-card-title ll-u-quiet-text" id="util">B</h3></article>
</body></html>`;

  const load = async (html) => {
    const f = path.join(tmp, 'p.html');
    await writeFile(f, html, 'utf8');
    await send('Page.navigate', { url: 'file://' + f });
    await new Promise(r => setTimeout(r, 700));
  };

  const colorOf = (id) => evalIn(
    `getComputedStyle(document.getElementById('${id}')).color`);

  console.log(`\n${C.d}① 正常層序：工具類在 ll.theme-overrides（最後一層）${C.x}`);
  await load(mkPage());
  const plain1 = await colorOf('plain');
  const util1 = await colorOf('util');
  const loud = await evalIn(
    `getComputedStyle(document.documentElement).getPropertyValue('--ll-color-text-loud').trim()`);
  const quiet = await evalIn(
    `getComputedStyle(document.documentElement).getPropertyValue('--ll-color-text-quiet').trim()`);

  console.log(`  ${C.d}--ll-color-text-loud  = ${loud}${C.x}`);
  console.log(`  ${C.d}--ll-color-text-quiet = ${quiet}${C.x}`);

  // 🔴 卡片內的 text-quiet 被 .ll-card 重新指向 text-quiet-raised
  // （2026-09-19 修 audit-render 抓到的低對比時加的）。
  // 所以要比的是「卡片上下文裡實際解析出來的值」，不是全域那個。
  // ⚠ 第一版直接拿全域 --ll-color-text-quiet 比，改完 token 就紅燈 ——
  //    那是測試讀錯位置，不是層序壞了。
  const quietInCard = await evalIn(`(() => {
    const el = document.getElementById('util');
    return getComputedStyle(el.closest('.ll-card'))
      .getPropertyValue('--ll-color-text-quiet').trim();
  })()`);
  console.log(`  ${C.d}.ll-card 內解析出的 text-quiet = ${quietInCard}${C.x}`);

  // 0-2-0 的元件規則給 text-loud；0-1-0 的工具類給 text-quiet
  check('元件標題用 text-loud（未加工具類）', plain1 !== util1, true);
  check('🔴 工具類（0-1-0）蓋掉元件（0-2-0）', util1 !== plain1, true);

  // 把 hex 轉 rgb 來比對，確認不是「剛好都變成別的顏色」
  const toRGB = async (hex) => evalIn(
    `(() => { const d=document.createElement('div'); d.style.color='${hex}';
      document.body.appendChild(d); const c=getComputedStyle(d).color;
      d.remove(); return c; })()`);
  const quietRGB = await toRGB(quietInCard);
  const loudRGB = await toRGB(loud);
  check('工具類的結果 = 卡片內 text-quiet 的值', util1, quietRGB);
  check('元件的結果 = text-loud 的值', plain1, loudRGB);

  console.log(`\n${C.d}② negative control：同樣的宣告放在較前面的層${C.x}`);
  console.log(`  ${C.d}（工具類定義在 ll.utilities，元件層在它後面 → 元件必須贏）${C.x}`);
  // 🔴 用「另一個名字」的工具類，只定義在 ll.utilities。
  // ⚠ 不可用 `color: unset` 去停用原本那條 —— unset 會變成繼承，
  //    量到的是 text-normal 而不是元件的 text-loud，等於測錯東西
  //    （2026-09-19 第一版就是這樣寫，紅燈才發現）。
  const pageB = `<!DOCTYPE html><html><head><style>
${css}
${fonts}
${scale}
${comp}
@layer ll.utilities {
  .ll-early-quiet { color: var(--ll-color-text-quiet); }
}
</style></head><body>
<article class="ll-card"><h3 class="ll-card-title" id="plain">A</h3></article>
<article class="ll-card"><h3 class="ll-card-title ll-early-quiet" id="util">B</h3></article>
</body></html>`;
  await load(pageB);
  const plain2 = await colorOf('plain');
  const util2 = await colorOf('util');
  check('🔴 宣告在前面的層 → 元件贏（兩者同色）', util2, plain2);
  check('  且該色確實是 text-loud', util2, loudRGB);

  console.log(`\n${C.d}③ 旋鈕：改一個數字整組縮放${C.x}`);
  await load(mkPage(`
@layer ll.demo { .shrink { --ll-space-scale: 0.5; } }`));
  const h1 = await evalIn(`(() => {
    const a=document.querySelector('.ll-card');
    return getComputedStyle(a).paddingTop; })()`);
  await load(mkPage(`
@layer ll.demo { :root { --ll-space-scale: 0.5; } }`));
  const h2 = await evalIn(`(() => {
    const a=document.querySelector('.ll-card');
    return getComputedStyle(a).paddingTop; })()`);
  console.log(`  ${C.d}scale 1 → padding ${h1}；scale 0.5 → padding ${h2}${C.x}`);
  check('space-scale 0.5 讓 padding 減半',
    Math.abs(parseFloat(h1) / 2 - parseFloat(h2)) < 0.6, true);

  console.log(`\n${C.d}④ 三軸：語意換 token 而不是換規則${C.x}`);
  await load(`<!DOCTYPE html><html><head><style>${css}${fonts}${scale}${comp}</style></head><body>
<button class="ll-btn" id="n">n</button>
<button class="ll-btn ll-danger ll-loud" id="d">d</button>
</body></html>`);
  const nb = await evalIn(`getComputedStyle(document.getElementById('n')).backgroundColor`);
  const db = await evalIn(`getComputedStyle(document.getElementById('d')).backgroundColor`);
  const dangerLoud = await evalIn(
    `getComputedStyle(document.documentElement).getPropertyValue('--ll-color-danger-fill-loud').trim()`);
  check('danger loud 的底色 != 中性底色', nb !== db, true);
  check('danger loud 的底色 = danger-fill-loud', db, await toRGB(dangerLoud));

} catch (e) {
  console.log(`\n${C.r}✗ 執行失敗：${e.message}${C.x}`);
  fail++;
} finally {
  await cleanup();
}

console.log(`\n${pass} 通過 / ${fail} 失敗`);
process.exit(fail ? 1 : 0);
