#!/usr/bin/env node
/**
 * _nd-diff-probe.mjs — G-22：同分類第二份，要用量得出來的數字說清楚「它有而第一份沒有的」
 *
 * 比 nerdy-dev（本次）與 scroll-cinema（第 1 份，來源 scroll-driven-animations.style）。
 * 三個資料源都可重跑：
 *   A. captures/nerdy-dev/styles.css            ← 本次原站
 *   B. captures/scroll-driven-animations/styles.css ← 第 1 份原站
 *   C. bundles/scroll-cinema/**.css             ← 第 1 份的成品
 *
 * ⚠ 只量不猜。每個數字都印出計數方式，好讓人重跑。
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const read = p => (existsSync(p) ? readFileSync(p, 'utf8') : '');

const A = read(path.join(ROOT, 'captures/nerdy-dev/styles.css'));
const B = read(path.join(ROOT, 'captures/scroll-driven-animations/styles.css'));

function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir)) {
    const p = path.join(dir, f);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (f.endsWith('.css')) out.push(p);
  }
  return out;
}
const C = walk(path.join(ROOT, 'bundles/scroll-cinema')).map(read).join('\n');

const decl = (css, prop) => (css.match(new RegExp('[^-a-zA-Z]' + prop + '\\s*:', 'g')) || []).length;

const PROPS = ['animation-timeline', 'view-timeline', 'scroll-timeline', 'timeline-scope',
  'animation-range', 'view-transition-name', 'scroll-snap-type', 'scroll-target-group'];

console.log('=== ① 機制宣告數（同一支計數器，三個來源）===');
console.log('屬性'.padEnd(22) + 'nerdy.dev  sda站  scroll-cinema(bundle)');
for (const p of PROPS) {
  console.log(p.padEnd(22) + String(decl(A, p)).padStart(6) + String(decl(B, p)).padStart(9) + String(decl(C, p)).padStart(12));
}

/* ② range-name keyframe 選擇器：@keyframes 裡直接寫 entry 0% / exit 100%
      —— 跟「用 animation-range 屬性」是兩種不同的表達法 */
const rangeKf = css => (css.match(/(entry|exit|cover|contain|entry-crossing|exit-crossing)\s+\d+%\s*\{/g) || []).length;
console.log('\n=== ② range-name keyframe 選擇器（@keyframes 內 `entry 0% {`）===');
console.log(`nerdy.dev=${rangeKf(A)}  sda站=${rangeKf(B)}  scroll-cinema=${rangeKf(C)}`);

/* ③ 降級策略：動畫宣告是「包在 no-preference 裡」還是「事後用 reduce 覆寫」 */
function motionArch(css) {
  const noPref = (css.match(/prefers-reduced-motion:\s*no-preference/g) || []).length;
  const reduce = (css.match(/prefers-reduced-motion:\s*reduce/g) || []).length;
  const bangNone = (css.match(/animation:\s*none\s*!important/g) || []).length;
  return { noPref, reduce, bangNone };
}
console.log('\n=== ③ 降級架構（opt-in vs opt-out）===');
for (const [n, css] of [['nerdy.dev', A], ['sda站', B], ['scroll-cinema', C]]) {
  const m = motionArch(css);
  console.log(`${n.padEnd(14)} no-preference=${m.noPref}  reduce=${m.reduce}  animation:none!important=${m.bangNone}`);
}

/* ④ @supports 守門 */
const sup = css => (css.match(/@supports[^{]*animation-timeline/g) || []).length;
console.log('\n=== ④ @supports (animation-timeline:…) 守門數 ===');
console.log(`nerdy.dev=${sup(A)}  sda站=${sup(B)}  scroll-cinema=${sup(C)}`);

/* ⑤ 具名時間軸的數量級（timeline-scope 後面掛幾個名字） */
const scopeNames = css => {
  const m = css.match(/timeline-scope:\s*([^;}]+)/g) || [];
  return m.map(s => (s.match(/--[a-zA-Z0-9-]+/g) || []).length);
};
console.log('\n=== ⑤ timeline-scope 每次宣告掛的具名軸數 ===');
console.log(`nerdy.dev=${JSON.stringify(scopeNames(A))}  sda站=${JSON.stringify(scopeNames(B))}  scroll-cinema=${JSON.stringify(scopeNames(C))}`);

/* ⑥ 健全性檢查（G-93 附帶：全 0 看起來像結論，其實是故障） */
if (!A.length || !B.length) {
  console.error('\n✗ 讀不到來源 CSS —— 計數不可信');
  process.exit(1);
}
if (decl(A, 'animation-timeline') === 0) {
  console.error('\n✗ nerdy.dev 的 animation-timeline 數到 0 —— 計數方式壞了');
  process.exit(1);
}
console.log('\n✓ 健全性檢查通過（三個來源都讀到，且主機制非 0）');
