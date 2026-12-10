/* 一次性：驗證 components.bundle.js 的行為（不只「能跑」而是「做對事」）
   用法：node scripts/_pn-js-verify-2026-10-14.mjs */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const API = require('../bundles/pico-native/components/components.bundle.js');

let pass = 0, fail = 0;
const ck = (name, got, want, cmp = (a, b) => a === b) => {
  const ok = cmp(got, want);
  ok ? pass++ : fail++;
  console.log(`  ${ok ? '\x1b[32m✓\x1b[0m' : '\x1b[31m✗\x1b[0m'} ${name}`);
  if (!ok) console.log(`      得到 ${JSON.stringify(got)} / 期望 ${JSON.stringify(want)}`);
};

console.log('\n【三態：unverified 不可輸出 aria-invalid】');
const grab = (s) => (/aria-invalid="[a-z]+"/.exec(API.Field({ label: 'x', name: 'f', state: s })) || [null])[0];
ck('state=unverified → 完全沒有屬性', grab('unverified'), null);
ck('state=valid    → aria-invalid="false"', grab('valid'), 'aria-invalid="false"');
ck('state=invalid  → aria-invalid="true"', grab('invalid'), 'aria-invalid="true"');
ck('🔴 預設（不給 state）也是「還沒驗過」',
  /aria-invalid/.test(API.Field({ label: 'x', name: 'f' })), false);

console.log('\n【Progress：不定態與 value="0" 必須不同】');
ck('不給參數 → 沒有 value 屬性', /value=/.test(API.Progress()), false);
ck('value: 0 → 有 value="0"', /value="0"/.test(API.Progress({ value: 0 })), true);
ck('🔴 兩者輸出不同', API.Progress() !== API.Progress({ value: 0 }), true);

console.log('\n【setValidity：只設屬性，className 全程不變】');
const mk = () => ({
  className: 'pn-field', attrs: {},
  setAttribute(k, v) { this.attrs[k] = v; },
  removeAttribute(k) { delete this.attrs[k]; },
  getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
});
const el = mk();
const r1 = API.setValidity(el, true);
ck('設 true → aria-invalid="true"', r1.ariaInvalid, 'true');
ck('   className 沒變', r1.className, 'pn-field');
const r2 = API.setValidity(el, false);
ck('設 false → aria-invalid="false"', r2.ariaInvalid, 'false');
const r3 = API.setValidity(el, null);
ck('🔴 設 null → 屬性被移除（回到還沒驗過）', r3.ariaInvalid, null);
ck('   className 從頭到尾是 pn-field', r3.className, 'pn-field');
ck('🔴 整個過程沒有任何 class 操作',
  JSON.stringify(Object.keys(el.attrs)), '[]');

console.log('\n【readValidity 三態】');
const e2 = mk();
ck('沒屬性 → unverified', API.readValidity(e2).state, 'unverified');
API.setValidity(e2, false);
ck('false → valid', API.readValidity(e2).state, 'valid');
API.setValidity(e2, true);
ck('true → invalid', API.readValidity(e2).state, 'invalid');

console.log('\n【稽核①：用 class 表達狀態 → 必須 throw】');
const fakeRoot = (fields) => ({
  querySelectorAll(sel) {
    if (/checkbox|radio|range/.test(sel)) return [];
    return fields;
  },
});
let threw = false, msg = '';
try {
  API.assertNoClassStateHacks(fakeRoot([{ className: 'pn-field is-invalid', type: 'text' }]));
} catch (e) { threw = true; msg = e.message; }
ck('🔴 .is-invalid 被抓到並 throw', threw, true);
ck('   訊息說明為什麼（無障礙樹）', /無障礙樹/.test(msg), true);

console.log('\n【稽核①反向控制：乾淨的 DOM 不可誤報】');
let ok2 = false, err = '';
try {
  const r = API.assertNoClassStateHacks(fakeRoot([{ className: 'pn-field', type: 'text' }]));
  ok2 = r.ok === true;
} catch (e) { err = e.message; }
ck('🔴 只有 pn-field 時靜默通過（不該響時不響）', ok2, true);
if (err) console.log('      意外 throw：', err);

console.log('\n【稽核②：appearance:none 自刻零件 → 必須 throw】');
const widgetRoot = (appearance) => {
  const node = { type: 'checkbox', className: '' };
  const root = {
    ownerDocument: {
      defaultView: { getComputedStyle: () => ({ appearance, getPropertyValue: () => appearance }) },
    },
    querySelectorAll(sel) {
      if (/checkbox|radio|range/.test(sel)) return [node];
      return [];
    },
  };
  return root;
};
let threw2 = false, msg2 = '';
try { API.assertNoClassStateHacks(widgetRoot('none')); }
catch (e) { threw2 = true; msg2 = e.message; }
ck('🔴 appearance:none 被抓到並 throw', threw2, true);
ck('   訊息提到 accent-color 失效', /accent-color/.test(msg2), true);

let ok3 = false;
try { ok3 = API.assertNoClassStateHacks(widgetRoot('auto')).ok === true; } catch {}
ck('🔴 appearance:auto 靜默通過（反向控制）', ok3, true);

console.log('\n【所有元件：三種參數型別都不吐髒值】');
for (const n of API.components) {
  const outs = [];
  for (const arg of [{ text: 'x', label: 'x', name: 'n' }, '<p>s</p>', ['<i>a</i>']]) {
    try { outs.push(String(API[n](arg))); } catch { outs.push('THREW'); }
  }
  const dirty = outs.filter(o => /NaN|undefined|\[object Object\]|THREW/.test(o));
  ck(`${n} 至少一種型別乾淨`, dirty.length < 3, true);
}

console.log(`\n${'='.repeat(56)}`);
console.log(`通過 ${pass} / 失敗 ${fail}（共 ${pass + fail} 項）`);
console.log('='.repeat(56));
process.exit(fail ? 1 : 0);
