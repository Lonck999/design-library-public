#!/usr/bin/env node
/**
 * _pa-nhs-why-2026-09-30.mjs — NHS：CSS 有 198 個 forced-colors 區塊，
 * 但三個元件頁實測「作者效果 0」。先問這 198 是什麼，再決定要不要否決（G-121）。
 *
 * 三種可能，逐一排除：
 *   A. 我的 regex 重複計數（同一條被算很多次）
 *   B. 那些規則的選擇器根本不在這幾頁上（→ 換頁就能救）
 *   C. 那些規則只改 color/background（→ 瀏覽器本來就會做，作者寫了等於沒寫）
 */
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126 Safari/537.36';
const PAGE = process.argv[2] || 'https://api.example.com/design-system';

const get = async u => (await fetch(u, { headers: { 'user-agent': UA }, redirect: 'follow' })).text();

const html = await get(PAGE);
const hrefs = [...html.matchAll(/<link\b[^>]*rel\s*=\s*["']?[^"'>]*stylesheet[^>]*>/gi)]
  .map(m => m[0].match(/href\s*=\s*["']([^"']+)["']/i)?.[1]).filter(Boolean)
  .map(h => new URL(h, PAGE).href);
console.log('CSS 檔：', hrefs);

let css = '';
for (const h of hrefs) css += '\n' + await get(h);
console.log('總長度', Math.round(css.length / 1024), 'KB');

/** 抽出每個 @media forced-colors 區塊的完整內容（括號配對，不用 regex 撈 body） */
function blocks(src, header) {
  const out = [];
  const re = new RegExp(header, 'gi');
  for (const m of src.matchAll(re)) {
    let i = src.indexOf('{', m.index); if (i < 0) continue;
    let depth = 0, j = i;
    for (; j < src.length; j++) {
      if (src[j] === '{') depth++;
      else if (src[j] === '}') { depth--; if (depth === 0) break; }
    }
    out.push({ at: m.index, head: m[0], body: src.slice(i + 1, j) });
  }
  return out;
}

const fc = blocks(css, '@media[^{]*forced-colors\\s*:\\s*active');
console.log(`\n@media forced-colors: active 區塊數（括號配對）= ${fc.length}`);
console.log('（對照：regex 計數版本說 198 —— 不同就代表 A 成立：重複計數）');

const props = {};
const sels = new Set();
for (const b of fc) {
  for (const m of b.body.matchAll(/([a-z-]+)\s*:\s*[^;}]+/gi)) {
    const p = m[1].toLowerCase();
    if (p.startsWith('--')) continue;
    props[p] = (props[p] || 0) + 1;
  }
  for (const m of b.body.matchAll(/(^|[}])\s*([^{}@][^{}]*?)\s*\{/g)) sels.add(m[2].trim().slice(0, 90));
}
console.log('\n區塊內修改的屬性（次數排序）：');
for (const [p, n] of Object.entries(props).sort((a, b) => b[1] - a[1]).slice(0, 20))
  console.log(`  ${String(n).padStart(4)}  ${p}`);

console.log(`\n區塊內的選擇器（前 25 個 / 共 ${sels.size}）：`);
for (const s of [...sels].slice(0, 25)) console.log('  ', s);

const colorOnly = fc.filter(b => {
  const ps = [...b.body.matchAll(/([a-z-]+)\s*:/gi)].map(m => m[1].toLowerCase());
  return ps.length && ps.every(p => /^(color|background|background-color|background-image)$/.test(p));
}).length;
console.log(`\n只改 color/background 的區塊：${colorOnly}/${fc.length}`);
console.log('（這類等於「作者寫了但瀏覽器本來就會做」，不構成 preference-adaptive 的證據）');

const structural = fc.filter(b => /(?:^|[;{\s])(border[a-z-]*|outline[a-z-]*|display|content|mask[a-z-]*|forced-color-adjust)\s*:/i.test(b.body));
console.log(`\n有結構性改變的區塊：${structural.length}/${fc.length}`);
for (const b of structural.slice(0, 8)) console.log('  ---\n  ' + b.body.trim().replace(/\s+/g, ' ').slice(0, 220));
