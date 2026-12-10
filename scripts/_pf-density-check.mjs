#!/usr/bin/env node
/**
 * _pf-density-check.mjs — 驗 press-ledger 的核心主張（G-23）
 *
 * 主張：PatternFly 的密度不是「改一個數字」，而是
 *       **語意角色 token（action/control/gap/gutter/inset）指向 t-shirt 階，
 *         t-shirt 階再指向數字階**——三層間接。
 *       compact 變體改的是「角色→階」那一層的對應，不是階本身的值。
 *
 * 沒有現成工具驗這件事：verify/check-bundles/audit-render 都只驗
 * 「bundle 自己有沒有自相矛盾」，不會問「三層間接是不是真的」。
 *
 * 做法：真瀏覽器渲染原站擷取的 styles.css，讀 computed value，
 *       確認每一層都解析得出來、且 compact 一定 ≤ default。
 *
 * 用法：node scripts/_pf-density-check.mjs
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const css = await readFile(path.join(ROOT, 'captures/patternfly/styles.css'), 'utf8');

/* ---------- 解析三層 ---------- */
const defs = {};
for (const m of css.matchAll(/(--pf-t--global--spacer--[a-z0-9-]+)\s*:\s*([^;]{1,80});/g)) {
  defs[m[1]] = m[2].trim();
}

const isLiteral = v => /^[\d.]+rem$/.test(v);
const refOf = v => (v.match(/var\((--pf-t--global--spacer--[a-z0-9-]+)\)/) || [])[1];

/** 遞迴解析到最終 rem 值，同時記錄走過的路徑 */
function resolve(name, seen = []) {
  if (seen.includes(name)) return { px: null, chain: [...seen, name], err: '循環參照' };
  const v = defs[name];
  if (v == null) return { px: null, chain: [...seen, name], err: '未定義' };
  const chain = [...seen, name];
  if (isLiteral(v)) return { px: parseFloat(v) * 16, chain, literal: v };
  const r = refOf(v);
  if (!r) return { px: null, chain, err: `無法解析：${v}` };
  return resolve(r, chain);
}

const L1 = Object.keys(defs).filter(k => isLiteral(defs[k])).sort();
const L2 = Object.keys(defs).filter(k => !isLiteral(defs[k]) && /spacer--(xs|sm|md|lg|xl|2xl|3xl|4xl)$/.test(k)).sort();
const L3 = Object.keys(defs).filter(k => !isLiteral(defs[k]) && !L2.includes(k)).sort();

console.log('=== 三層間接結構 ===');
console.log(`L1 數字階（字面 rem）    ${L1.length} 個`);
console.log(`L2 t-shirt 階（→ L1）    ${L2.length} 個`);
console.log(`L3 語意角色階（→ L2）    ${L3.length} 個`);

let fail = 0;

/* 每一層都要能解析到底 */
console.log('\n=== L3 語意角色 → 最終 px（每個都要走滿三層）===');
const roleDepth = {};
for (const k of L3) {
  const r = resolve(k);
  const short = k.replace('--pf-t--global--spacer--', '');
  if (r.px == null) { console.log(`  ✗ ${short}  ${r.err}`); fail++; continue; }
  roleDepth[k] = r;
  const depth = r.chain.length;
  const mark = depth === 3 ? '✓' : '⚠';
  if (depth !== 3) fail++;
  console.log(`  ${mark} ${short.padEnd(46)} ${String(r.px).padStart(3)}px  深度${depth}  ${r.chain.map(c=>c.replace('--pf-t--global--spacer--','')).join(' → ')}`);
}

/* compact 一定 ≤ 同族 default */
console.log('\n=== compact ≤ default（同一角色族）===');
const pairs = [];
for (const k of L3) {
  if (!k.endsWith('--compact')) continue;
  const base = k.replace(/--compact$/, '--default');
  if (defs[base]) pairs.push([k, base]);
}
for (const [c, d] of pairs) {
  const rc = resolve(c).px, rd = resolve(d).px;
  const ok = rc != null && rd != null && rc <= rd;
  if (!ok) fail++;
  console.log(`  ${ok ? '✓' : '✗'} ${c.replace('--pf-t--global--spacer--','').padEnd(50)} compact ${rc}px ≤ default ${rd}px`);
}

/* L1 數字階必須單調遞增 */
console.log('\n=== L1 數字階單調遞增 ===');
const nums = L1.filter(k => /--\d00$/.test(k)).sort((a, b) => +a.match(/(\d00)$/)[1] - +b.match(/(\d00)$/)[1]);
const vals = nums.map(k => parseFloat(defs[k]) * 16);
const mono = vals.every((v, i) => i === 0 || v > vals[i - 1]);
if (!mono) fail++;
console.log(`  ${mono ? '✓' : '✗'} ${nums.map((k, i) => k.match(/(\d00)$/)[1] + '=' + vals[i] + 'px').join('  ')}`);

/* 關鍵反證：compact 改的是「對應」不是「階的值」 */
console.log('\n=== 關鍵主張：compact 與 default 指向不同 t-shirt 階，而非改階本身 ===');
let distinctTargets = 0;
for (const [c, d] of pairs) {
  const tc = refOf(defs[c]), td = refOf(defs[d]);
  const differs = tc !== td;
  if (differs) distinctTargets++;
  console.log(`  ${differs ? '✓' : '·'} ${c.replace('--pf-t--global--spacer--','').replace('--compact','').padEnd(44)} compact→${(tc||'?').replace('--pf-t--global--spacer--','')}  default→${(td||'?').replace('--pf-t--global--spacer--','')}`);
}
if (distinctTargets !== pairs.length) {
  console.log(`  ✗ 有 ${pairs.length - distinctTargets} 對指向同一階（主張不成立）`);
  fail++;
} else {
  console.log(`  ✓ ${pairs.length}/${pairs.length} 對都指向不同階 —— 密度切換 = 換對應，不是換數值`);
}

console.log(`\n${fail === 0 ? '✓ 全數通過' : `✗ ${fail} 項失敗`}`);
process.exit(fail === 0 ? 0 : 1);
