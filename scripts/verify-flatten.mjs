#!/usr/bin/env node
/**
 * verify-flatten.mjs — 驗證 flatten.mjs 產出的單檔版跟原始多檔版渲染一致
 *
 * 🔴 為什麼「檔案併好了」不算驗證
 *    合併 CSS 有兩種壞法，兩種都**不會報錯**：
 *      1. 順序錯 —— 後面的規則覆蓋前面的，順序一變樣式就不同
 *      2. 有段沒併進去 —— 少掉的那段樣式直接消失
 *    檔案看起來都正常，只有**真的渲染出來量 computed style** 才知道。
 *
 * 做法：
 *   1. 解壓原始 bundle → 存一份
 *   2. 跑 flatten 產生單檔，覆蓋 styles.css，**並刪掉所有被 import 的 CSS**
 *      🔴 一定要刪 —— 不刪的話就算 flatten 完全沒作用（單檔是空的），
 *         原本的 @import 仍會把樣式載進來，測試照樣全綠。
 *   3. 兩邊各開一次頁面，逐元素比對 computed style
 *
 * ⚠️ exit handler 是必要的：這個 repo 有 55 支 spawn Chrome 的腳本
 *    曾因為只在 finally 關閉而留下永生瀏覽器（RSS 10.7 GB）。
 *
 * 用法：node scripts/verify-flatten.mjs [bundle.zip]   （預設用最新的）
 */
import { execSync } from 'node:child_process';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9700 + Math.floor(Math.random() * 200);
const PROFILE = `/tmp/verify-flatten-${process.pid}`;
const BUNDLE_DIR = path.join(os.homedir(), '.hermes/cron/output/design-bundles');
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const C = { g: '\x1b[32m', r: '\x1b[31m', d: '\x1b[2m', x: '\x1b[0m' };

// 量這些屬性：色彩、字型、間距、圓角、陰影、定位都涵蓋到
//
// 🔴 `margin` 刻意排除（2026-09-22 實測）：
//    `margin-left: auto` 的 computed 值是**瀏覽器算出來的像素**，
//    取決於旁邊文字的實際寬度，而那受字型載入時機影響 ——
//    同一份 CSS 連續跑兩次也會差 1~4 px。
//    實測 5 處差異全是這種，CSS 規則本身完全相同。
//    ⚠️ 留著它會讓這支測試**偶爾紅、偶爾綠**，而紅的原因跟
//       flatten 對不對無關 —— 那種測試會讓人學會忽略它。
const PROPS = ['color', 'background-color', 'font-family', 'font-size',
  'font-weight', 'line-height', 'padding', 'border-radius',
  'border', 'box-shadow', 'display', 'position', 'gap', 'z-index'];

let pass = 0, fail = 0;
function check(name, ok, note = '') {
  ok ? pass++ : fail++;
  console.log(`  ${ok ? C.g + '✓' : C.r + '✗'}${C.x} ${name}`);
  if (note) console.log(`      ${C.d}${note}${C.x}`);
}

// ── 準備兩份素材 ───────────────────────────────────────────
const zip = process.argv[2] || (() => {
  const zips = fs.readdirSync(BUNDLE_DIR).filter((f) => f.endsWith('.zip'))
    .map((f) => ({ f, t: fs.statSync(path.join(BUNDLE_DIR, f)).mtimeMs }))
    .sort((a, b) => b.t - a.t);
  if (!zips.length) { console.error('🔴 沒有任何 bundle'); process.exit(1); }
  return path.join(BUNDLE_DIR, zips[0].f);
})();

const work = fs.mkdtempSync(path.join(os.tmpdir(), 'vflat-'));
execSync(`unzip -q ${JSON.stringify(zip)} -d ${JSON.stringify(work)}`);
const dirs = fs.readdirSync(work).filter((e) => fs.statSync(path.join(work, e)).isDirectory());
const origRoot = dirs.length === 1 ? path.join(work, dirs[0]) : work;
const slug = path.basename(origRoot);

const flatRoot = path.join(work, slug + '-flat');
fs.cpSync(origRoot, flatRoot, { recursive: true });
execSync(`node ${JSON.stringify(path.join(ROOT, 'scripts/flatten.mjs'))} `
  + `${JSON.stringify(origRoot)} -o ${JSON.stringify(path.join(flatRoot, 'styles.css'))}`,
  { stdio: 'pipe' });

// 🔴 刪掉被 import 的 CSS —— 不刪的話 flatten 就算完全沒作用也會全綠
let removed = 0;
for (const d of ['tokens', 'components']) {
  const dir = path.join(flatRoot, d);
  if (!fs.existsSync(dir)) continue;
  for (const f of fs.readdirSync(dir)) {
    if (f.endsWith('.css')) { fs.rmSync(path.join(dir, f)); removed++; }
  }
}
console.log(`\n${C.d}bundle：${path.basename(zip)}`);
console.log(`原始：${origRoot}`);
console.log(`單檔：${flatRoot}（已刪掉 ${removed} 個被 import 的 CSS）${C.x}\n`);
check('有刪掉被 import 的 CSS（否則測試無意義）', removed > 0, `${removed} 個`);

// ── 啟動 Chrome ────────────────────────────────────────────
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--no-first-run', `--user-data-dir=${PROFILE}`, '--window-size=1440,900',
  '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });

// ⚠️ 不能只靠 finally —— 被 SIGINT/SIGTERM 砍掉時 finally 不會跑，
//    瀏覽器就永生了（這個 repo 實際發生過 75 個殘留行程）。
let cleaned = false;
function cleanup() {
  if (cleaned) return;
  cleaned = true;
  try { chrome.kill('SIGKILL'); } catch {}
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch {}
  try { fs.rmSync(work, { recursive: true, force: true }); } catch {}
}
process.on('exit', cleanup);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { cleanup(); process.exit(130); });

async function cdpUrl() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      if (r.ok) {
        const t = (await r.json()).find((x) => x.type === 'page' && x.webSocketDebuggerUrl);
        if (t) return t.webSocketDebuggerUrl;
      }
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 未開啟');
}

const ws = new WebSocket(await cdpUrl());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const pending = new Map();
ws.addEventListener('message', (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) {
    const { res, rej } = pending.get(m.id);
    pending.delete(m.id);
    m.error ? rej(new Error(m.error.message)) : res(m.result);
  }
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id;
  pending.set(mid, { res, rej });
  ws.send(JSON.stringify({ id: mid, method, params }));
  setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); rej(new Error(method + ' 逾時')); } }, 30000);
});
const evaluate = async (expr) => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text);
  return r.result.value;
};

async function snapshot(root, page) {
  await send('Page.navigate', { url: `file://${root}/${page}` });
  await sleep(1500);
  await evaluate('document.fonts.ready.then(()=>1)').catch(() => {});
  return evaluate(`(() => {
    const props = ${JSON.stringify(PROPS)};
    const res = {};
    [...document.querySelectorAll('*')].forEach((el, i) => {
      const cs = getComputedStyle(el);
      res[i + ':' + el.tagName + '.' + (el.className || '')] =
        props.map(k => cs.getPropertyValue(k)).join('|');
    });
    return res;
  })()`);
}

try {
  await send('Page.enable');
  await send('Runtime.enable');

  // 🔴 先驗「合併順序」本身，不要只靠渲染比對。
  //
  //    2026-09-22 植入測試發現的漏洞：把 flatten 的合併順序整個反轉，
  //    渲染比對**照樣全綠**。原因是這份 bundle 的 7 個檔案幾乎沒有
  //    選擇器重疊（79 個選擇器只有 :root 跨檔出現，而且是不同變數），
  //    所以順序反轉剛好無害。
  //
  //    ⚠️ 那是**這份 bundle 的特性，不是保證**。下一份只要有選擇器
  //       重疊，順序錯就會改變覆蓋權 —— 而那時渲染比對才會抓到，
  //       前提是剛好有元素用到那個選擇器。太脆弱。
  //
  //    所以直接比對「單檔裡各區塊的出現順序」是否等於 styles.css
  //    宣告的 @import 順序 —— 這條對任何 bundle 都成立。
  const declared = [...fs.readFileSync(path.join(origRoot, 'styles.css'), 'utf8')
    .matchAll(/@import\s+url\(["']([^"']+)["']\)/g)].map((m) => m[1]);
  const flatCss = fs.readFileSync(path.join(flatRoot, 'styles.css'), 'utf8');
  const actual = [...flatCss.matchAll(/\/\* -- ([^\s]+\.css) -- \*\//g)]
    .map((m) => m[1]).filter((f) => f !== 'styles.css');
  check('合併順序等於 styles.css 宣告的 @import 順序',
    JSON.stringify(actual) === JSON.stringify(declared),
    actual.join(' → '));
  check('每個宣告的檔案都出現在單檔裡',
    declared.every((d) => actual.includes(d)),
    `宣告 ${declared.length} 個，實際 ${actual.length} 個`);

  const pages = fs.readdirSync(path.join(origRoot, 'examples'))
    .filter((f) => f.endsWith('.html')).map((f) => 'examples/' + f);
  check('找到範例頁', pages.length > 0, pages.join('、'));

  let totalEl = 0;
  const diffs = [];
  for (const page of pages) {
    const a = await snapshot(origRoot, page);
    const b = await snapshot(flatRoot, page);
    const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    totalEl += keys.size;
    for (const k of keys) if (a[k] !== b[k]) diffs.push({ page, k, a: a[k], b: b[k] });
    check(`${page} 渲染一致`, !diffs.some((d) => d.page === page),
      `${keys.size} 個元素`);
  }

  // 🔴 元素數為 0 代表頁面根本沒載入 —— 那時「零差異」毫無意義
  check('確實量到元素（不是空頁面）', totalEl > 10, `共 ${totalEl} 個`);

  if (diffs.length) {
    console.log(`\n${C.r}前 5 處差異：${C.x}`);
    diffs.slice(0, 5).forEach((d) => {
      console.log(`  [${d.page}] ${d.k.slice(0, 70)}`);
      console.log(`     原始 ${d.a.slice(0, 100)}`);
      console.log(`     單檔 ${d.b.slice(0, 100)}`);
    });
  }
} finally {
  try { ws.close(); } catch {}
  cleanup();
}

console.log(`\n${pass}/${pass + fail} 通過`);
process.exit(fail ? 1 : 0);
