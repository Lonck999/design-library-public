/**
 * css-support-check.mjs — 用真的瀏覽器測 CSS 特性支援度。
 *
 * 🔴 為什麼需要這支（2026-09-10，起因是評估 modern-css.com）：
 *
 *   那個站收了 111 篇「舊 hack → 現代原生 CSS」，但它**按主題分類，
 *   不按能不能用分**。111 篇裡混著三種東西：
 *     ① 已 Baseline、現在就能用
 *     ② 只有 Chrome 有，Safari/Firefox 還沒
 *     ③ 還在規格草案（random()、if()）
 *
 *   🔴 CSS 不支援的屬性是**靜默忽略**，不會報錯、不會 fallback。
 *   把 ③ 當成 ① 抄進 bundle，症狀是「你本機正常、別人打開就壞」——
 *   典型的沉默失敗，而且沒有任何訊號。
 *
 * ⚠️ 這支只測「本機這一版 Chrome」。Safari / Firefox 測不到。
 *    所以每一項都標了 baseline 狀態（人工查證，見下方 BASELINE 註記），
 *    **本機支援 ≠ 可以用在正式產品**。
 *
 * 用法：
 *   node css-support-check.mjs            # 測預設清單
 *   node css-support-check.mjs --json     # 輸出 JSON 供其他腳本用
 */
import { spawn } from 'node:child_process';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const JSON_OUT = process.argv.includes('--json');

/* baseline 欄位說明（2026-09-10 人工查證，會過期，用前重新確認）：
     'wide'   — Baseline 廣泛可用，安心用
     'newly'  — Baseline 新近可用，主流瀏覽器都有但版本較新
     'chrome' — 目前僅 Chromium
     'draft'  — 規格草案，不要用在正式產品           */

const PROPS = [
  ['container-type', 'inline-size', '容器查詢', 'newly'],
  ['aspect-ratio', '16 / 9', '長寬比', 'wide'],
  ['gap', '1rem', 'flex/grid 間距', 'wide'],
  ['inset', '0', 'inset 簡寫', 'wide'],
  ['text-wrap', 'balance', '標題平衡斷行', 'newly'],
  ['text-wrap', 'pretty', '段落避免孤字', 'chrome'],
  ['color-scheme', 'light dark', '瀏覽器原生明暗', 'wide'],
  ['scrollbar-gutter', 'stable', '捲軸不推版', 'newly'],
  ['overscroll-behavior', 'contain', '防捲動穿透', 'wide'],
  ['field-sizing', 'content', 'textarea 自動長高', 'chrome'],
  ['interpolate-size', 'allow-keywords', 'height:auto 可動畫', 'chrome'],
  ['transition-behavior', 'allow-discrete', 'display 可動畫', 'newly'],
  ['content-visibility', 'auto', '離屏不算繪', 'newly'],
  ['view-transition-name', 'x', 'View Transitions', 'newly'],
  ['anchor-name', '--x', '錨定定位（錨點命名）', 'chrome'],
  ['position-anchor', '--x', '錨定定位（定位參照）', 'chrome'],
  ['corner-shape', 'squircle', '非圓角的圓角', 'draft'],
  ['text-box-trim', 'trim-both', '字身裁切置中', 'chrome'],
  ['initial-letter', '2', '首字放大', 'newly'],
  ['line-clamp', '3', '多行截斷（標準版）', 'draft'],
  ['-webkit-line-clamp', '3', '多行截斷（舊版，實際要用這個）', 'wide'],
  ['scrollbar-color', 'red blue', '捲軸上色', 'newly'],
  ['zoom', '1.5', 'zoom（含版面）', 'newly'],
  ['appearance', 'base-select', '可自訂 select', 'draft'],
];

const FUNCS = [
  ['color', 'oklch(70% 0.15 150)', 'OKLCH 色彩', 'wide'],
  ['color', 'color-mix(in oklch, red, blue)', 'color-mix()', 'newly'],
  ['color', 'light-dark(#fff, #000)', 'light-dark()', 'newly'],
  ['color', 'rgb(from red r g b)', '相對色彩語法', 'newly'],
  ['color', 'contrast-color(#24CB71)', 'contrast-color() 自動選字色', 'draft'],
  ['width', 'stretch', 'stretch 填滿', 'chrome'],
  ['width', 'calc(pow(1.25, 3) * 1rem)', 'pow() 數學函式', 'newly'],
  ['width', 'calc(sibling-index() * 1rem)', 'sibling-index()', 'chrome'],
  ['width', 'random(1px, 10px)', 'random()', 'draft'],
  ['animation-timing-function', 'linear(0, 0.5, 1)', 'linear() 自訂緩動', 'newly'],
  ['animation-timeline', 'scroll()', '捲動驅動動畫（匿名 scroll 軸）', 'chrome'],
  /* 2026-09-17 補：拆 nerdy.dev 時發現這一整組都沒列，
     而 scroll-linked 分類的 bundle 每一份都會用到它們。
     只列 animation-timeline 一項，會讓人以為「這一類就這一個屬性要注意」。 */
  ['animation-timeline', 'view()', '捲動驅動動畫（匿名 view 軸）', 'chrome'],
  ['animation-timeline', '--named', '具名時間軸引用', 'chrome'],
  ['view-timeline-name', '--x', '具名 view 時間軸', 'chrome'],
  ['scroll-timeline-name', '--x', '具名 scroll 時間軸', 'chrome'],
  ['timeline-scope', '--x', '時間軸提升到共同祖先', 'chrome'],
  ['animation-range', 'entry 0% cover 50%', 'range 尺標', 'chrome'],
  ['scroll-target-group', 'auto', '原生目錄捲動追蹤', 'draft'],
  ['scroll-snap-type', 'x mandatory', '捲動吸附', 'wide'],
  ['scroll-behavior', 'smooth', '平滑捲動', 'wide'],
];

const AT_RULES = [
  ['@layer', '@layer base, components;', '層疊層', 'wide'],
  ['@scope', '@scope (.card) { a { color: red } }', '樣式作用域', 'chrome'],
  ['@property', '@property --x { syntax: "<length>"; inherits: false; initial-value: 0px; }', '型別化自訂屬性', 'newly'],
  ['@starting-style', '@starting-style { .a { opacity: 0 } }', '進場動畫起始值', 'newly'],
  ['@container', '@container (width > 400px) { .a { color: red } }', '容器查詢', 'newly'],
  ['@function', '@function --double(--v) { result: calc(var(--v) * 2); }', '原生 CSS 函式', 'draft'],
];

const SELECTORS = [
  [':has(a)', ':has() 父選擇器', 'newly'],
  [':is(a, b)', ':is() 群組', 'wide'],
  [':where(a, b)', ':where() 零權重', 'wide'],
  [':focus-visible', ':focus-visible', 'wide'],
  [':user-invalid', ':user-invalid 表單驗證', 'newly'],
  [':target-current', ':target-current 捲動追蹤', 'draft'],
  [':playing', ':playing 媒體狀態', 'draft'],
  ['::details-content', '::details-content', 'chrome'],
];

const EXPR = `
(() => {
  const out = { props: [], funcs: [], atRules: [], selectors: [] };
  out.chrome = (navigator.userAgent.match(/Chrome\\/([0-9]+)/) || [])[1] || '?';

  for (const [p, v, label, base] of ${JSON.stringify(PROPS)})
    out.props.push({ prop: p, value: v, label, base, ok: CSS.supports(p, v) });

  for (const [p, v, label, base] of ${JSON.stringify(FUNCS)})
    out.funcs.push({ prop: p, value: v, label, base, ok: CSS.supports(p, v) });

  const st = document.createElement('style');
  document.head.appendChild(st);
  for (const [name, css, label, base] of ${JSON.stringify(AT_RULES)}) {
    let ok = false;
    try {
      const before = st.sheet.cssRules.length;
      st.sheet.insertRule(css, before);
      ok = st.sheet.cssRules.length > before;
      if (ok) st.sheet.deleteRule(before);
    } catch (e) { ok = false; }
    out.atRules.push({ name, label, base, ok });
  }
  st.remove();

  for (const [sel, label, base] of ${JSON.stringify(SELECTORS)}) {
    let ok = true;
    try { document.querySelector(sel); } catch (e) { ok = false; }
    out.selectors.push({ sel, label, base, ok });
  }

  return JSON.stringify(out);
})()
`;

const port = 9700 + Math.floor(Math.random() * 90);
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox',
  `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/csssup-${port}`,
  '--no-first-run', '--disable-extensions', 'about:blank',
], { stdio: 'ignore' });

await sleep(2500);
const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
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

await send('Runtime.enable');
const r = await send('Runtime.evaluate', { expression: EXPR, returnByValue: true });
const val = r.result?.result?.value;
if (!val) {
  console.error('✗ 探測失敗：', JSON.stringify(r.result).slice(0, 400));
  chrome.kill(); process.exit(1);
}

const d = JSON.parse(val);
const all = [...d.props, ...d.funcs, ...d.atRules, ...d.selectors];

/* 🔴 這支自己也可能是啞的：若探測方式壞掉，CSS.supports 全回 false，
      而「0 個支援」看起來像個結論而不像故障。加一道明顯的健全性檢查。 */
const okN = all.filter(x => x.ok).length;
if (okN === 0) {
  console.error('✗ 全部回 false —— 探測方式壞了，這個結果不可信');
  chrome.kill(); process.exit(1);
}

if (JSON_OUT) {
  console.log(JSON.stringify(d, null, 1));
} else {
  const BADGE = { wide: '安心', newly: '新近', chrome: '僅Chromium', draft: '草案' };
  console.log(`本機 Chrome ${d.chrome}\n`);

  const show = (title, items, keyFn) => {
    console.log(`【${title}】本機支援 ${items.filter(x => x.ok).length}/${items.length}`);
    for (const x of items) {
      const mark = x.ok ? '✓' : '✗';
      const warn = (x.ok && (x.base === 'draft' || x.base === 'chrome')) ? '  ⚠ 別人的瀏覽器可能沒有' : '';
      console.log(`  ${mark} [${BADGE[x.base]}] ${x.label}${warn}`);
      if (!x.ok) console.log(`        ${keyFn(x)}`);
    }
    console.log();
  };

  show('屬性', d.props, x => `${x.prop}: ${x.value}`);
  show('函式／值', d.funcs, x => `${x.prop}: ${x.value}`);
  show('at-rule', d.atRules, x => x.name);
  show('選擇器', d.selectors, x => x.sel);

  const safe = all.filter(x => x.ok && (x.base === 'wide' || x.base === 'newly'));
  const risky = all.filter(x => x.ok && (x.base === 'chrome' || x.base === 'draft'));
  console.log(`合計 ${okN}/${all.length} 在本機可用`);
  console.log(`  ✅ 可放進 bundle（wide/newly）：${safe.length} 項`);
  console.log(`  ⚠️  本機能跑但別人可能沒有：${risky.length} 項 —— 用了要加 @supports 降級`);
}

ws.close(); chrome.kill(); process.exit(0);
