#!/usr/bin/env node
/* 2026-10-05 負向控制：assertNoShadowState() 真的會擋嗎？
 *
 * 🔴 「修完偵測腳本不可只看它變綠 —— 那正是它壞掉時在做的事。」
 *    要植入違規 → 必須 throw；還原 → 必須靜默。兩個方向都測。
 *
 * ⚠️ 先確認植入真的生效（assert old in src 且只有一處），
 *    否則「植入後沒 throw」可能只是因為根本沒植入進去。
 */
import { readFileSync } from 'node:fs';

const P = 'bundles/snap-compass/components/components.bundle.js';
const orig = readFileSync(P, 'utf8');

function load(src) {
  const w = {};
  const fn = new Function('window', 'module', 'exports', src + '\n;return window;');
  fn(w, { exports: {} }, {});
  return w.SnapCompass;
}

let pass = 0, fail = 0;
const ok = (cond, msg) => { if (cond) { console.log('  ✓ ' + msg); pass++; } else { console.log('  ✗ ' + msg); fail++; } };

/* ---- 方向一：原版必須靜默通過 ---- */
console.log('\n① 原版（不該 throw）');
try {
  const API = load(orig);
  ok(API.assertNoShadowState() === true, '載入成功且 assert 回傳 true');
  ok(API.components.length === 10, `components 10 個（實際 ${API.components.length}）`);
} catch (e) {
  ok(false, '原版竟然 throw：' + e.message);
}

/* ---- 方向二：逐一植入七種違規，每一種都必須 throw ----
   🔴 每條禁用規則各給一個「只觸發它自己」的案例，
      否則一個案例同時命中兩條時，關掉其中一條仍會過。 */
const INJECTIONS = [
  ['監聽 scroll', "function Toc(o) {\n    o = o || {};",
   "function Toc(o) {\n    o = o || {};\n    document.addEventListener('scroll', function(){});"],
  ['讀 scrollLeft', "var dots = o.dots !== false;",
   "var dots = o.dots !== false;\n    var x = document.body.scrollLeft;"],
  ['讀 scrollWidth', "var html = '';\n\n    for (var i = 0",
   "var html = '';\n    var sw = document.body.scrollWidth;\n\n    for (var i = 0"],
  ['讀 clientWidth', "var fig = '';",
   "var fig = '';\n      var cw = document.body.clientWidth;"],
  ['IntersectionObserver', "function Toc(o) {",
   "function Toc(o) {\n    new IntersectionObserver(function(){});"],
  ['維護 currentIndex', "function Card(o) {",
   "function Card(o) {\n    var currentIndex = 0;"],
  ['加 is-active', "function Badge(o) {",
   "function Badge(o) {\n    var k = 'is-active';"],
];

console.log('\n② 植入違規（每一種都必須 throw）');
for (const [label, needle, replacement] of INJECTIONS) {
  const n = orig.split(needle).length - 1;
  if (n !== 1) { ok(false, `${label}：植入點不唯一（找到 ${n} 處）—— 這個案例本身無效`); continue; }
  const broken = orig.replace(needle, replacement);
  if (broken === orig) { ok(false, `${label}：植入沒生效`); continue; }

  let threw = false, msg = '';
  try { load(broken); } catch (e) { threw = true; msg = e.message; }
  ok(threw && /違反自己的主張/.test(msg), `${label} → ${threw ? 'throw ✓' : '🔴 沒有 throw'}`);
}

/* ---- 方向三：還原後必須又靜默 ---- */
console.log('\n③ 還原（不該 throw）');
try {
  const API = load(readFileSync(P, 'utf8'));
  ok(API.assertNoShadowState() === true, '還原後 assert 仍回傳 true');
} catch (e) {
  ok(false, '還原後 throw：' + e.message);
}

/* ---- 方向四：確認 FORBIDDEN 不是空的（防「規則清單被清空也全綠」） ---- */
console.log('\n④ 規則清單本身');
const API = load(orig);
const srcOfAssert = API.assertNoShadowState.toString();
ok(/FORBIDDEN/.test(srcOfAssert), 'assert 真的有在讀 FORBIDDEN 清單');
ok((orig.match(/^\s*\[\/.+\/,/gm) || []).length === 7, '七條禁用規則都在');

console.log(`\n${fail === 0 ? '✅' : '🔴'} ${pass} 通過 / ${fail} 失敗`);
process.exit(fail === 0 ? 0 : 1);
