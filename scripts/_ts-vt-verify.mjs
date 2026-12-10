/**
 * _ts-vt-verify.mjs — 驗 transit-sequence 的核心主張「元素真的跨頁移動」
 *
 * 🔴 為什麼需要這支（G-7）：
 *   verify.mjs / check-bundles / audit-render 驗的都是
 *   「bundle 自己有沒有自相矛盾」。它們**不會問**
 *   「這份系統宣稱的那件事，打開來真的會發生嗎」。
 *
 *   這份 bundle 的全部主張是一句話：
 *   **換頁時站名不會消失再出現，它會移動過去。**
 *   那句話是可以直接驗的 —— 所以必須驗。
 *
 * 驗六件事（每一項失敗都會讓主張不成立）：
 *   1. @view-transition 規則真的被瀏覽器解析成 CSSViewTransitionRule
 *      （不是只存在於 CSS 文字裡）
 *   2. 兩個範例頁上 ts-site-title 的 computed name 都非 none
 *   3. 🔴 同一頁上沒有任何 view-transition-name 撞名
 *      （撞名會讓整個轉場靜默放棄）
 *   4. 🔴 站名在兩頁之間的**幾何位置真的不同** ——
 *      如果兩頁位置一樣，轉場技術上成立但看不出來，等於沒做
 *   5. 格線卡片的 view-transition-class 真的掛上去了
 *   6. 實跑一次轉場，::view-transition-* 偽元素真的被建立
 *
 * ⚠ 有 exit handler（KNOWN-ISSUES：55 支 .mjs 無 handler 留下永生瀏覽器）。
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'bundles', 'transit-sequence', 'examples');
const HOME = 'file://' + path.join(DIR, 'home.html');
const ARTICLE = 'file://' + path.join(DIR, 'article.html');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));

const port = 9311 + Math.floor(Math.random() * 60);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/tsvt-${port}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900',
  '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', cleanup);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { cleanup(); process.exit(1); });
process.on('uncaughtException', e => { console.error('ERR', e.message); cleanup(); process.exit(1); });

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

const evalJs = async (expr, awaitPromise = false) => {
  const r = await send('Runtime.evaluate',
    { expression: expr, returnByValue: true, awaitPromise });
  if (r.result?.exceptionDetails) {
    throw new Error('JS 例外：' + JSON.stringify(r.result.exceptionDetails.exception?.description
      || r.result.exceptionDetails.text));
  }
  return r.result.result.value;
};

const MEASURE = `
(() => {
  const names = [];
  const classes = [];
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    const n = cs.viewTransitionName;
    const c = cs.viewTransitionClass;
    if (n && n !== 'none') {
      const r = el.getBoundingClientRect();
      names.push({ name: n, tag: el.tagName.toLowerCase(),
                   cls: String(el.className || '').slice(0, 30),
                   x: Math.round(r.x), y: Math.round(r.y),
                   w: Math.round(r.width), h: Math.round(r.height) });
    }
    if (c && c !== 'none' && String(c).trim()) classes.push(String(c).trim());
  }
  // 掃 CSSOM 找 @view-transition 規則（不是搜文字）
  let vtRules = 0, atRuleParsed = false;
  const walk = (rules) => {
    for (const r of rules) {
      if (typeof CSSViewTransitionRule !== 'undefined' && r instanceof CSSViewTransitionRule) {
        vtRules++; atRuleParsed = true;
      }
      // 🔴 CSSImportRule 沒有 .cssRules —— 子規則掛在 .styleSheet.cssRules。
      //    少了這一行，所有 @import 進來的規則都掃不到，
      //    而本 bundle 的 styles.css 正是一份純 @import 的入口檔。
      //    （2026-09-25 實際踩到：驗證器報 0，實際規則是存在的。）
      if (r.styleSheet && r.styleSheet.cssRules) {
        try { walk(r.styleSheet.cssRules); } catch (e) {}
      }
      if (r.cssRules) { try { walk(r.cssRules); } catch (e) {} }
    }
  };

  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch (e) {} }

  return JSON.stringify({
    names, classes,
    classCounts: classes.reduce((a, c) => (a[c] = (a[c] || 0) + 1, a), {}),
    vtRules, atRuleParsed,
    hasCSSViewTransitionRule: typeof CSSViewTransitionRule !== 'undefined',
    supportsStart: typeof document.startViewTransition === 'function',
    rootName: getComputedStyle(document.documentElement).viewTransitionName,
  });
})()`;

const RUN_VT = `
(async () => {
  if (typeof document.startViewTransition !== 'function') return JSON.stringify({ ok: false, reason: 'unsupported' });
  const t = document.startViewTransition(() => {
    document.documentElement.classList.toggle('ts-home');
  });
  try { await t.ready; } catch (e) { return JSON.stringify({ ok: false, reason: String(e) }); }
  const pseudos = document.documentElement.getAnimations({ subtree: true })
    .map(a => a.effect && a.effect.pseudoElement).filter(Boolean);
  try { t.skipTransition(); } catch (e) {}
  return JSON.stringify({ ok: true, pseudos: [...new Set(pseudos)] });
})()`;

async function load(url) {
  await send('Page.navigate', { url });
  await sleep(2600);
  return JSON.parse(await evalJs(MEASURE));
}

const fails = [];
const pass = [];
const check = (cond, label, detail) => {
  (cond ? pass : fails).push(`${label}${detail ? ' — ' + detail : ''}`);
};

console.log('驗證 transit-sequence 的核心主張\n' + '='.repeat(72));

const home = await load(HOME);
const article = await load(ARTICLE);

/* ---- 1. @view-transition 真的被解析 ---- */
console.log(`\n[1] @view-transition 是否被瀏覽器解析成規則物件`);
console.log(`    CSSViewTransitionRule 介面存在：${home.hasCSSViewTransitionRule}`);
console.log(`    解析到的規則數：home=${home.vtRules}  article=${article.vtRules}`);
check(home.hasCSSViewTransitionRule && home.vtRules > 0 && article.vtRules > 0,
  '@view-transition 規則被解析',
  `home=${home.vtRules} article=${article.vtRules}`);

/* ---- 2. 兩頁都有具名元素 ---- */
console.log(`\n[2] 具名轉場元素（computed ≠ none）`);
for (const [tag, d] of [['home', home], ['article', article]]) {
  console.log(`    ${tag.padEnd(8)} ${d.names.length} 個：` +
    d.names.map(n => `${n.name}(${n.w}×${n.h} @${n.x},${n.y})`).join(', '));
}
check(home.names.length >= 2 && article.names.length >= 2,
  '兩頁都有具名元素', `home=${home.names.length} article=${article.names.length}`);

/* ---- 3. 🔴 同頁撞名檢查 ---- */
console.log(`\n[3] 同一頁是否有 view-transition-name 撞名（撞名＝整個轉場靜默放棄）`);
for (const [tag, d] of [['home', home], ['article', article]]) {
  const seen = new Map();
  const dup = [];
  for (const n of d.names) {
    if (seen.has(n.name)) dup.push(n.name);
    seen.set(n.name, true);
  }
  console.log(`    ${tag.padEnd(8)} ${dup.length ? '🔴 撞名：' + dup.join(', ') : '✓ 無撞名'}`);
  check(dup.length === 0, `${tag} 無撞名`, dup.join(','));
}

/* ---- 4. 🔴 幾何位置真的不同 ---- */
console.log(`\n[4] 站名在兩頁之間的幾何差異（一樣的話轉場看不出來）`);
const hTitle = home.names.find(n => n.name === 'ts-site-title');
const aTitle = article.names.find(n => n.name === 'ts-site-title');
if (!hTitle || !aTitle) {
  check(false, 'ts-site-title 在兩頁都存在', `home=${!!hTitle} article=${!!aTitle}`);
} else {
  const dw = Math.abs(hTitle.w - aTitle.w);
  const dh = Math.abs(hTitle.h - aTitle.h);
  const dx = Math.abs(hTitle.x - aTitle.x);
  const dy = Math.abs(hTitle.y - aTitle.y);
  console.log(`    home    ${hTitle.w}×${hTitle.h} @ ${hTitle.x},${hTitle.y}`);
  console.log(`    article ${aTitle.w}×${aTitle.h} @ ${aTitle.x},${aTitle.y}`);
  console.log(`    差異    寬 ${dw}px  高 ${dh}px  x ${dx}px  y ${dy}px`);
  check(dw + dh + dx + dy >= 20,
    '站名兩頁幾何確實不同', `總位移 ${dw + dh + dx + dy}px（需 ≥20）`);
}

/* ---- 5. 格線分類 ---- */
console.log(`\n[5] view-transition-class 群組`);
console.log(`    home 的 class 統計：${JSON.stringify(home.classCounts)}`);
check((home.classCounts['ts-grid-cell'] || 0) >= 4,
  '格線卡片有 ts-grid-cell 分類', `${home.classCounts['ts-grid-cell'] || 0} 個（需 ≥4）`);

/* ---- 6. 實跑一次轉場 ---- */
console.log(`\n[6] 實際跑一次轉場，檢查偽元素是否被建立`);
await send('Page.navigate', { url: HOME });
await sleep(2600);
const vt = JSON.parse(await evalJs(RUN_VT, true));
console.log(`    ok=${vt.ok}  偽元素動畫 ${vt.pseudos ? vt.pseudos.length : 0} 個`);
for (const p of (vt.pseudos || [])) console.log(`      ${p}`);
check(vt.ok && vt.pseudos && vt.pseudos.length > 0,
  '轉場實跑並建立偽元素', `${vt.pseudos ? vt.pseudos.length : 0} 個`);
// 🔴 偽元素名稱要真的對上我們宣告的 name / class，不是隨便有東西就算
const hitNamed = (vt.pseudos || []).some(p => p.includes('ts-site-title'));
check(hitNamed, '偽元素對上 ts-site-title',
  hitNamed ? '' : '建出來的偽元素沒有一個是 ts-site-title');

/* ---- 總結 ---- */
console.log('\n' + '='.repeat(72));
for (const p of pass) console.log(`  ✓ ${p}`);
for (const f of fails) console.log(`  ✗ ${f}`);
console.log('='.repeat(72));
console.log(`通過 ${pass.length} / ${pass.length + fails.length}`);
cleanup();
process.exit(fails.length ? 1 : 0);
