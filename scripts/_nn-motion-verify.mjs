#!/usr/bin/env node
/**
 * _nn-motion-verify.mjs — 驗 neon-notebook 的核心主張
 *
 * 五支通用驗證器（verify / check-bundles / verify-fonts / audit-render /
 * design.md lint）驗的都是「bundle 有沒有自相矛盾」，
 * 沒有任何一支回答得了本份的核心主張是否成立（G-7 / G-23）：
 *
 *   A. 動畫進度真的綁捲動位置 —— 停住不動它就不動、捲回去它會倒著播
 *   B. timeline-scope 的目錄游標真的會跟著標題亮（純 CSS，零 JS）
 *   C. 降級是 opt-in —— reduce 時那些規則**根本沒有被套用**，
 *      而不是「套用了再覆寫掉」
 *   D. motion.css 是選配 —— 整份拿掉，版面與元件不變
 *
 * 🔴 每一項都要能在「植入假失敗」時報錯（見 _nn_verify_selftest.py）。
 *
 * 用法：node _nn-motion-verify.mjs [--json]
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { existsSync } from 'node:fs';

const ROOT = path.resolve(import.meta.dirname, '..');
const BUNDLE = path.join(ROOT, 'bundles/neon-notebook');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const JSON_OUT = process.argv.includes('--json');
const sleep = ms => new Promise(r => setTimeout(r, ms));

if (!existsSync(path.join(BUNDLE, 'examples/article.html'))) {
  console.error('✗ 找不到 examples/article.html —— 路徑錯了，不是驗證失敗');
  process.exit(2);
}

const PORT = 9600 + Math.floor(Math.random() * 200);
const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, '--headless=new', '--disable-gpu',
  '--hide-scrollbars', '--window-size=1440,900', '--no-first-run',
  '--allow-file-access-from-files',
  `--user-data-dir=/tmp/nn-verify-${PORT}`, 'about:blank',
], { stdio: 'ignore' });
await sleep(2500);

const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
const sock = new WebSocket(list.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pending = new Map();
sock.addEventListener('message', e => {
  const m = JSON.parse(e.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
});
const send = (method, params = {}) => new Promise(res => {
  const i = ++id; pending.set(i, res);
  sock.send(JSON.stringify({ id: i, method, params }));
});
const evaluate = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
  return r.result.result.value;
};

async function open(file, emulateReduce = false) {
  await send('Emulation.setEmulatedMedia', emulateReduce
    ? { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] }
    : { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await send('Page.navigate', { url: 'file://' + path.join(BUNDLE, 'examples', file) });
  await sleep(1800);
}

const results = [];
const add = (id_, label, ok, detail) => {
  results.push({ id: id_, label, ok, detail });
  if (!JSON_OUT) console.log(`  ${ok ? '✓' : '✗'} [${id_}] ${label}\n      ${detail}`);
};

await send('Page.enable'); await send('Runtime.enable');

/* ========================================================================
   Check A — 動畫進度綁捲動位置（不是綁時間）
   做法：捲到某位置量進度條 transform → 停 1.5 秒再量（必須完全不變）
        → 捲更深（必須變）→ 捲回原位（必須精準回到同一個值）
   ======================================================================== */
if (!JSON_OUT) console.log('\n【Check A】動畫進度綁捲動位置');
await open('article.html');

const readProgress = () => evaluate(`(() => {
  const el = document.querySelector('.nn-progress');
  return getComputedStyle(el).transform;
})()`);
const scrollTo = pct => evaluate(`(() => {
  const max = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo(0, max * ${pct});
  return Math.round(window.scrollY);
})()`);

const supportsSDA = await evaluate(`CSS.supports('animation-timeline', 'scroll()')`);
if (!supportsSDA) {
  add('A', '本機不支援 animation-timeline', false, '這台 Chrome 沒有捲動驅動動畫 —— 無法驗證，不是通過');
} else {
  await scrollTo(0.35); await sleep(700);
  const t1 = await readProgress();
  await sleep(1500);
  const t1b = await readProgress();
  await scrollTo(0.65); await sleep(700);
  const t2 = await readProgress();
  await scrollTo(0.35); await sleep(700);
  const t3 = await readProgress();

  add('A1', '停住不動時進度也不動（時間不推進它）',
    t1 === t1b, `35% 停留 1.5 秒：${t1} → ${t1b}`);
  add('A2', '捲到更深處時進度改變',
    t1 !== t2, `35% = ${t1}｜65% = ${t2}`);
  add('A3', '捲回原位時精準回到同一格（可倒帶）',
    t1 === t3, `35% = ${t1}｜回到 35% = ${t3}`);
}

/* ========================================================================
   Check B — timeline-scope 目錄游標（純 CSS 捲動追蹤）
   做法：捲到不同章節，量目錄各項 ::before 的 transform scaleY。
        必須「有的展開有的收起」，而且展開的那一項要隨捲動位置改變。
   ======================================================================== */
if (!JSON_OUT) console.log('\n【Check B】timeline-scope 目錄游標');

const tocState = () => evaluate(`(() => {
  return [...document.querySelectorAll('.nn-toc__item')].map(a => {
    const t = getComputedStyle(a, '::before').transform;
    if (t === 'none') return 1;
    const m = t.match(/matrix\\(([^)]+)\\)/);
    return m ? Math.round(parseFloat(m[1].split(',')[3]) * 100) / 100 : null;
  });
})()`);

if (!supportsSDA) {
  add('B', '本機不支援 —— 跳過', false, '同 A');
} else {
  await scrollTo(0.2); await sleep(700);
  const s1 = await tocState();
  await scrollTo(0.7); await sleep(700);
  const s2 = await tocState();

  const varied = s1.some(v => v > 0.05) && s1.some(v => v < 0.95);
  add('B1', '同一時刻目錄游標有展有收（不是全亮或全滅）',
    varied, `20% 位置的 scaleY：[${s1.join(', ')}]`);
  add('B2', '游標狀態隨捲動位置改變（真的在追蹤）',
    JSON.stringify(s1) !== JSON.stringify(s2),
    `20% → [${s1.join(', ')}]\n      70% → [${s2.join(', ')}]`);

  /* 🔴 純 CSS 的證明：頁面上沒有任何 scroll/IntersectionObserver 監聽 */
  const noJs = await evaluate(`(() => {
    const scripts = [...document.querySelectorAll('script')].map(s => s.textContent || '').join('\\n');
    return {
      scrollListener: /addEventListener\\s*\\(\\s*['"]scroll/.test(scripts),
      io: /IntersectionObserver/.test(scripts),
      raf: /requestAnimationFrame/.test(scripts),
    };
  })()`);
  add('B3', '目錄追蹤是純 CSS（頁內無 scroll/IO/rAF）',
    !noJs.scrollListener && !noJs.io && !noJs.raf,
    `scroll監聽=${noJs.scrollListener} IntersectionObserver=${noJs.io} rAF=${noJs.raf}`);
}

/* ========================================================================
   Check C — 降級是 opt-in（規則根本沒被套用，而非套用後覆寫）
   🔴 G-109 的教訓：只驗 opacity 會漏掉位移與縮放。
      這裡改成直接問「animation-name 是不是 none」——
      opt-in 架構下，reduce 時那條規則從未進入 cascade。
   ======================================================================== */
if (!JSON_OUT) console.log('\n【Check C】降級是 opt-in 不是事後覆寫');
await open('article.html', true);   // 模擬 prefers-reduced-motion: reduce

const reduceState = await evaluate(`(() => {
  const pick = sel => {
    const el = document.querySelector(sel);
    if (!el) return null;
    const s = getComputedStyle(el);
    return { name: s.animationName, tl: s.animationTimeline || '(n/a)',
             opacity: s.opacity, transform: s.transform };
  };
  const before = (() => {
    const el = document.querySelector('.nn-toc__item');
    if (!el) return null;
    const s = getComputedStyle(el, '::before');
    return { name: s.animationName, transform: s.transform, opacity: s.opacity };
  })();
  return { reveal: pick('.nn-reveal'), progress: pick('.nn-progress'),
           head: pick('.nn-head'), tocBefore: before,
           matches: matchMedia('(prefers-reduced-motion: reduce)').matches };
})()`);

add('C0', '模擬 reduce 真的生效了（否則後面全是假通過）',
  reduceState.matches === true, `matchMedia reduce = ${reduceState.matches}`);

const noneName = o => o && o.name === 'none';
add('C1', 'reduce 時 .nn-reveal 沒有動畫（規則未套用）',
  noneName(reduceState.reveal), `animation-name = ${reduceState.reveal?.name}`);
add('C2', 'reduce 時目錄游標沒有動畫',
  noneName(reduceState.tocBefore), `animation-name = ${reduceState.tocBefore?.name}`);
add('C3', 'reduce 時頁首收合沒有動畫',
  noneName(reduceState.head), `animation-name = ${reduceState.head?.name}`);

/* 🔴 四個維度都要驗，不能只看 opacity（G-109 明文教訓）*/
add('C4', 'reduce 時內容仍完整可見（opacity 與 transform 都是最終態）',
  reduceState.reveal?.opacity === '1' &&
  ['none', 'matrix(1, 0, 0, 1, 0, 0)'].includes(reduceState.reveal?.transform),
  `opacity=${reduceState.reveal?.opacity} transform=${reduceState.reveal?.transform}`);
add('C5', 'reduce 時目錄游標展開（不是看不見的殘留）',
  reduceState.tocBefore?.transform === 'none' ||
  /matrix\(1, 0, 0, 1/.test(reduceState.tocBefore?.transform || ''),
  `transform = ${reduceState.tocBefore?.transform}`);

/* 🔴 opt-in 的結構證明：整份 CSS 不該有任何 animation: none !important。
   有的話代表它其實是 opt-out（套用了再中和），論述就不成立。

   ⚠ 這個檢查第一版是錯的：它直接在原始 CSS 文字上數，結果數到了**我自己
   寫在註解裡的那兩句「本份沒有一條 animation: none !important」** ——
   於是「宣稱沒有」這件事本身被當成了「有」。
   🔴 判準：任何在 CSS 文字上做的計數，都必須先剝掉註解。 */
const cssRaw = await evaluate(`(async () => {
  try { return await (await fetch('../components/motion.css')).text(); }
  catch (e) { return ''; }
})()`);
const cssText = cssRaw.replace(/\/\*[\s\S]*?\*\//g, '');
if (!cssRaw.length) {
  add('C6', '讀得到 motion.css', false, '抓不到檔案 —— 計數不可信（不是通過）');
} else {
  const bangCount = (cssText.match(/animation:\s*none\s*!important/g) || []).length;
  const noPrefCount = (cssText.match(/prefers-reduced-motion:\s*no-preference/g) || []).length;
  add('C6', 'motion.css 是 opt-in 架構（無 animation:none!important、有 no-preference 包裹）',
    bangCount === 0 && noPrefCount >= 5,
    `剝註解後 animation:none!important = ${bangCount} 個（應 0）｜` +
    `no-preference 包裹 = ${noPrefCount} 個（應 ≥5）｜` +
    `註解剝除 ${cssRaw.length - cssText.length} 字元`);
}

/* ========================================================================
   Check D — motion.css 是選配（拿掉它版面不變）
   做法：量關鍵元素的幾何，然後停用 motion.css 再量一次。
   ======================================================================== */
if (!JSON_OUT) console.log('\n【Check D】motion.css 是選配');
await open('article.html');
await scrollTo(0); await sleep(500);

const geom = () => evaluate(`(() => {
  const sel = ['.nn-article', '.nn-toc', '.nn-prose', '.nn-nav', '.nn-card, .nn-h1'];
  return sel.map(s => {
    const el = document.querySelector(s);
    if (!el) return s + ':missing';
    const r = el.getBoundingClientRect();
    return s + ':' + [r.width, r.height, r.x].map(v => Math.round(v)).join(',');
  }).join('|');
})()`);

const before = await geom();
const removed = await evaluate(`(() => {
  let n = 0;
  for (const ss of document.styleSheets) {
    try {
      for (let i = ss.cssRules.length - 1; i >= 0; i--) {
        const r = ss.cssRules[i];
        if (r.href && r.href.includes('motion.css')) { ss.deleteRule(i); n++; }
      }
    } catch (e) {}
  }
  return n;
})()`);
await sleep(600);
const after = await geom();

add('D1', '確實移除了 motion.css（否則 D2 是假通過）',
  removed > 0, `移除 ${removed} 條 @import`);
add('D2', '移除 motion.css 後版面幾何不變',
  before === after, `前：${before}\n      後：${after}`);

/* ---------- 收尾 ---------- */
sock.close(); chrome.kill();

const failed = results.filter(r => !r.ok);
if (JSON_OUT) {
  console.log(JSON.stringify({ total: results.length, failed: failed.length, results }, null, 2));
} else {
  console.log(`\n${'='.repeat(60)}`);
  if (failed.length) {
    console.log(`✗ ${failed.length}/${results.length} 項未通過：`);
    failed.forEach(f => console.log(`   [${f.id}] ${f.label}`));
  } else {
    console.log(`✓ 全部 ${results.length} 項通過`);
  }
}
process.exit(failed.length ? 1 : 0);
