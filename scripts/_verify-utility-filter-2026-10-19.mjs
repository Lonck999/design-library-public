#!/usr/bin/env node
/* 負向控制：驗 isUtility() 真的有鑑別力，不是「剛好算對」
 *
 * 🔴 為什麼需要這支（SOUL.md 的「植入全綠有三種解釋」）：
 *   `_cand-fieldself` 對 posthog 報 util=0／真=0，我據此判定假陽性。
 *   但 util 欄位是 0 也可能代表 **isUtility() 根本沒被呼叫到**
 *   —— 那樣的話我那個判定是「剛好講對」而不是「量出來的」。
 *   ⇒ 這支直接餵已知答案的選擇器，兩個方向都要對。
 *
 * 用法：node scripts/_verify-utility-filter-2026-10-19.mjs
 */

/* 🔴 必須與三支候選腳本裡的定義逐字相同 —— 不同就代表我驗的不是正式路徑 */
const isUtility = (sel) =>
  /\\:/.test(sel) ||
  /\\\[/.test(sel) ||
  /\.(framer|svelte)-[a-z0-9]{5,}/i.test(sel);

/* 真實樣本：全部取自今晚實際抓下來的 CSS，不是我編的 */
const CASES = [
  // ── 應判為 utility（true）──
  [".placeholder-shown\\:bottom-4:placeholder-shown", true, "posthog 實際樣本（Tailwind）"],
  [".peer:placeholder-shown~.peer-placeholder-shown\\:top-0", true, "posthog 實際樣本"],
  [".\\[field-sizing\\:content\\]", true, "posthog 實際樣本（任意值語法）"],
  [".rtl\\:mr-2", true, "Tailwind RTL 修飾子"],
  ["[dir=rtl]\\:space-x-reverse", true, "Tailwind 方向修飾子"],
  [".framer-np6Tf .framer-1m8d8uo", true, "Framer 編譯 hash（G-143）"],
  [".svelte-1a2b3c", true, "Svelte scoped hash"],

  // ── 應判為真實設計系統（false）──
  [".rt-TextFieldInput:where(:autofill,[data-com-onepassword-filled])", false, "radix-ui 實際樣本（真第一方）"],
  ["html[dir=rtl] .explainer-widget .explainer-widget__inner ul", false, "aljazeera 實際樣本（真第一方）"],
  [":where(.pf-v6-m-dir-rtl, [dir=rtl]) .pf-v6-c-about-modal-box", false, "patternfly 實際樣本"],
  [".form-floating>label:has(~textarea:not(:placeholder-shown)):after", false, "bootstrap 實際樣本"],
  [".tabulator .tabulator-header .tabulator-col", false, "tabulator 實際樣本（非 utility，但維度不存在）"],
  ["html[dir=rtl] .follow-button", false, "aljazeera 實際樣本"],
  [".slick-prev:before", false, "第三方輪播（是真選擇器，G-7 要另外擋）"],
  [".statistics>colgroup+thead>tr:first-child>th", false, "federalreserve 實際樣本"],
  [".col-lg-10", false, "🔴 Bootstrap 格線類 —— 不是 utility 轉義，要靠別的機制擋"],
];

let pass = 0, fail = 0;
console.log("=== isUtility() 鑑別力驗證 ===\n");
for (const [sel, want, note] of CASES) {
  const got = isUtility(sel);
  const ok = got === want;
  ok ? pass++ : fail++;
  console.log(
    `${ok ? "✓" : "✗"} 期望 ${String(want).padEnd(5)} 實得 ${String(got).padEnd(5)} ` +
    `${note}\n     ${sel.slice(0, 96)}`
  );
}

/* 🔴 負向控制：把過濾器弄壞，上面必須轉紅 —— 否則這些斷言沒有鑑別力 */
const broken = () => false;
const brokenFails = CASES.filter(([s, w]) => broken(s) !== w).length;

console.log(`\n結果：${pass}/${CASES.length} 通過，${fail} 失敗`);
console.log(
  `負向控制（過濾器永遠回 false）：${brokenFails} 項轉紅 ` +
  `${brokenFails >= 7 ? "✓ 斷言有鑑別力" : "🔴 斷言無鑑別力，這批測試等於沒測"}`
);
process.exit(fail === 0 && brokenFails >= 7 ? 0 : 1);
