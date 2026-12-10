#!/usr/bin/env node
/* _tc-contrast.mjs — 驗 tategaki-column 的每個對比主張
 * 🔴 存在理由：verdant-form 那次我在 colors.css 裡「寫了兩個編的對比數字」，
 *    五支通用驗證器全綠都抓不到（G-7）。所以顏色主張一律自己算一遍。
 * 🔴 用 oklch 安全的解析：KNOWN-ISSUES 2026-09-25 OPEN 記過 regex 解色
 *    遇到 oklch() 會靜默算錯。本檔只處理 #hex，遇到非 hex 直接丟錯而不是回 0。
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const CSS = readFileSync(path.join(ROOT, 'bundles/tategaki-column/tokens/colors.css'), 'utf8');

function hex(v) {
  const m = /^#([0-9a-f]{6})$/i.exec(v.trim());
  if (!m) throw new Error(`不是 6 位 hex：${v} —— 拒絕猜，請改用 hex 或擴充本函式`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const L = (rgb) => 0.2126 * lin(rgb[0]) + 0.7152 * lin(rgb[1]) + 0.0722 * lin(rgb[2]);
const ratio = (a, b) => { const la = L(hex(a)), lb = L(hex(b)); return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05); };

/* 從 colors.css 讀出實際寫進去的值，不要在這裡重打一次（重打就變兩份真相） */
const vars = {};
for (const m of CSS.matchAll(/(--tc-[\w-]+)\s*:\s*([^;]+);/g)) vars[m[1]] = m[2].trim();
const V = (k) => {
  let v = vars[k];
  if (!v) throw new Error(`colors.css 裡找不到 ${k}`);
  let guard = 0;
  while (/^var\(/.test(v)) {
    if (++guard > 8) throw new Error(`${k} 的 var() 解析繞圈`);
    v = vars[v.replace(/^var\(\s*|\s*\)$/g, '')];
  }
  return v;
};

let fail = 0, n = 0;
const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗'} ${m}`); if (!c) fail++; };
const pass_ = (m) => console.log(`  ✓ ${m}`);
const check = (label, fg, bg, need) => {
  n++;
  const r = ratio(V(fg), V(bg));
  const pass = r >= need;
  if (!pass) fail++;
  console.log(`  ${pass ? '✓' : '✗'} ${label.padEnd(44)} ${V(fg)} on ${V(bg)} = ${r.toFixed(2)} (need ${need})`);
  return r;
};

console.log('== 墨階疊紙面（正文用，門檻 4.5）==');
check('ink / paper', '--tc-ink', '--tc-paper', 4.5);
check('ink-strong / paper', '--tc-ink-strong', '--tc-paper', 4.5);
check('ink-mid / paper', '--tc-ink-mid', '--tc-paper', 4.5);
check('ink-soft / paper', '--tc-ink-soft', '--tc-paper', 4.5);
console.log('== 墨階疊白面（卡片上，門檻 4.5）==');
for (const k of ['--tc-ink', '--tc-ink-strong', '--tc-ink-mid', '--tc-ink-soft'])
  check(`${k.slice(5)} / surface`, k, '--tc-surface', 4.5);
console.log('== 墨階疊下沉面（門檻 4.5）==');
for (const k of ['--tc-ink', '--tc-ink-mid', '--tc-ink-soft'])
  check(`${k.slice(5)} / surface-sunk`, k, '--tc-surface-sunk', 4.5);

console.log('== ルビ（ruby 字比本文小，仍用 4.5 這把嚴格的尺）==');
check('ruby / paper', '--tc-ruby', '--tc-paper', 4.5);
check('ruby / surface', '--tc-ruby', '--tc-surface', 4.5);

console.log('== accent ==');
const aSmall = ratio(V('--tc-accent'), V('--tc-paper'));
console.log(`  · accent / paper = ${aSmall.toFixed(2)} —— 這一項刻意不當「小字通過」看`);
check('accent-ink / paper（小字用）', '--tc-accent-ink', '--tc-paper', 4.5);
check('accent-ink / surface（小字用）', '--tc-accent-ink', '--tc-surface', 4.5);
const onA = ratio(V('--tc-on-accent'), V('--tc-accent'));
console.log(`  · on-accent / accent = ${onA.toFixed(2)}`);
n++;
if (onA >= 3.0) console.log(`  ✓ 達 large-text 門檻 3.0 → accent 底色只准配 ≥24px/700 大字`);
else { fail++; console.log(`  ✗ 連 3.0 都不到，accent 底色不可用`); }

console.log('== Web目録 深褐（第一方，verify.mjs 原本報「token 沒對應」）==');
check('白字 / catalog（小字底色用，4.5）', '--tc-on-accent', '--tc-catalog', 4.5);
check('catalog / paper（當文字色時）', '--tc-catalog', '--tc-paper', 4.5);

/* 🔴 判準從 large-text 3.0 改成 4.5 —— 因為 .tc-tag 的字級實測是
   var(--tc-text-xs) = **12px**，那是小字，WCAG 的 3.0 門檻只適用於
   ≥18.66px/700 或 ≥24px。
   ⚠ 初稿我用 3.0，於是 bun(3.27) / genbun(3.45) / booklet(4.28) 三個色
     被判定「白字可用」，而 audit-render.mjs 用正確的 4.5 抓到它們。
     🔴 這是「用寬鬆的尺量嚴格的東西」—— 檢查全綠但實際不合格，
        而且我當時還在註解裡寫得很有道理。
   → 現在兩支的門檻一致（4.5），需要墨字的從 9 個變成 12 個。 */
console.log('== 叢書色當「標籤底色 + 白字」是否成立（標籤是 12px 小字 → 4.5）==');
const series = Object.keys(vars).filter(k => k.startsWith('--tc-series-'));
const weak = [];
for (const k of series) {
  const r = ratio('#FFFFFF', V(k));
  if (r < 4.5) weak.push([k, r]);
}
n++;
console.log(`  共 ${series.length} 個叢書色，白字疊上去 < 4.5 的有 ${weak.length} 個：`);
for (const [k, r] of weak) console.log(`      ${k} = ${r.toFixed(2)}`);
/* 那些色改用墨字之後也要達標 —— 不能從一個不合格換到另一個不合格。
   🔴 兩種文字色都不行的色不是「失敗」，是必須走 .tc-tag--outline
      （白底 + 該色邊框 + 墨字）。所以斷言改成「無解的色有對應的出路」。 */
const noSolution = [];
for (const [k] of weak) {
  const ri = ratio(V('--tc-ink'), V(k));
  n++;
  if (ri >= 4.5) { pass_(`      ↳ ${k} 改墨字 = ${ri.toFixed(2)}`); }
  else { noSolution.push([k, ri]); console.log(`  · ${k} 改墨字仍只有 ${ri.toFixed(2)} —— 兩種文字色都不行`); }
}
if (noSolution.length) {
  n++;
  const hasOutline = /\.tc-tag--outline/.test(
    readFileSync(path.join(ROOT, 'bundles/tategaki-column/components/components.css'), 'utf8'));
  ok(hasOutline,
    `${noSolution.length} 個無解的色（${noSolution.map(([k]) => k.slice(12)).join(', ')}）有 .tc-tag--outline 出路`);
  /* 出路本身也要驗：墨字疊白底 */
  const outline = ratio(V('--tc-ink'), V('--tc-surface'));
  n++;
  ok(outline >= 4.5, `      ↳ outline 變體（墨字疊白底）= ${outline.toFixed(2)}`);
}
/* 🔴 這裡不是「失敗」——是要求 bundle 必須對這些色改用墨字。
   所以斷言的是「components.css 有處理這件事」，不是「全部都 ≥3」。 */
const COMP = readFileSync(path.join(ROOT, 'bundles/tategaki-column/components/components.css'), 'utf8');
if (weak.length && !/tc-tag--ink|淺色叢書色/.test(COMP)) {
  fail++; console.log(`  ✗ 有 ${weak.length} 個淺色叢書色，但 components.css 沒有對應的墨字變體`);
} else {
  console.log(`  ✓ components.css 有淺底改墨字的變體`);
}

console.log(`\n${fail === 0 ? '✅' : '🔴'} ${n - fail}/${n} 項通過`);
process.exit(fail === 0 ? 0 : 1);
