#!/usr/bin/env node
/* 2026-10-05 🔴 G-7 來源污染判定：ua-carousel 的 token 有多少是 Open Props 預設值？
 *
 * 為什麼一定要做：draft.json 抽到的 signature 有 21 組 keyframes
 * （fade-in / scale-up / shake-x / slide-in-* …）與 accent #663399，
 * 那些是 **Open Props 的預設動畫名與 rebeccapurple**，不是這個站的設計決策。
 * `valtown` 就是因為「283 個 :root 變數只有 11 個第一方，其餘 272 是 Tailwind v4 預設」
 * 被否決（status.mjs 的 note 寫著 G-7 來源污染）。
 *
 * 做法：把站上第一方 CSS 的 :root 變數與 @keyframes 名，
 *      跟 unpkg 上的 open-props 正本逐一比對，算出第一方比例。
 */
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0 Safari/537.36";
const get = async (u) => {
  const r = await fetch(u, { headers: { "user-agent": UA }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${u}`);
  return r.text();
};
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");

const site = mask(await get("https://api.example.com/carousel/_astro/grid.BB6H755H.css"));

/* Open Props 正本（含動畫模組） */
const opSources = [
  "https://unpkg.com/open-props/open-props.min.css",
  "https://unpkg.com/open-props/animations.min.css",
];
let op = "";
for (const u of opSources) {
  try { op += "\n" + mask(await get(u)); console.log(`  載入 ${u} ok`); }
  catch (e) { console.log(`  ⚠ 載入失敗 ${u}: ${e.message}`); }
}

const varsOf = (c) => new Set([...c.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]));
const kfOf = (c) => new Set([...c.matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]));

const sv = varsOf(site), ov = varsOf(op);
const sk = kfOf(site), ok = kfOf(op);

const own = [...sv].filter((v) => !ov.has(v));
const borrowed = [...sv].filter((v) => ov.has(v));
const ownKf = [...sk].filter((v) => !ok.has(v));
const borrowedKf = [...sk].filter((v) => ok.has(v));

console.log("\n" + "=".repeat(74));
console.log("自訂屬性宣告（去重後的變數名）");
console.log(`  站上總數        ${sv.size}`);
console.log(`  🔴 Open Props 預設 ${borrowed.length}  (${((borrowed.length / sv.size) * 100).toFixed(0)}%)`);
console.log(`  ✅ 第一方        ${own.length}  (${((own.length / sv.size) * 100).toFixed(0)}%)`);
console.log("\n  第一方變數（全列，這些才是這個站自己的設計決策）:");
own.sort().forEach((v) => console.log("    " + v));

console.log("\n@keyframes");
console.log(`  站上 ${sk.size}  /  🔴 Open Props 預設 ${borrowedKf.length}  /  ✅ 第一方 ${ownKf.length}`);
console.log("  🔴 借來的:", borrowedKf.sort().join(", ") || "(無)");
console.log("  ✅ 第一方:", ownKf.sort().join(", ") || "(無)");

console.log("\n--- 本分類六機制的宣告是第一方還是借來的？");
for (const prop of ["scroll-button", "scroll-marker", "scroll-marker-group", "anchor-name",
                    "position-anchor", "target-current", "scroll-state", "color-scheme"]) {
  const inSite = (site.match(new RegExp(prop, "g")) || []).length;
  const inOp = (op.match(new RegExp(prop, "g")) || []).length;
  const verdict = inSite > 0 && inOp === 0 ? "✅ 只在站上（第一方）" : inOp > 0 ? "🔴 Open Props 也有" : "— 站上沒有";
  console.log(`  ${prop.padEnd(22)} 站上=${String(inSite).padStart(3)}  OpenProps=${String(inOp).padStart(3)}  ${verdict}`);
}

console.log("\n--- 判讀");
const pct = (own.length / sv.size) * 100;
if (pct < 20) {
  console.log(`  🔴 第一方變數僅 ${pct.toFixed(0)}% ⇒ 與 valtown 同型的 G-7 來源污染。`);
  console.log("     若仍要做，色票／動畫一律不可當成這個站的設計決策，");
  console.log("     bundle 只能聚焦在「六機制的用法」這層第一方內容。");
} else {
  console.log(`  第一方變數 ${pct.toFixed(0)}% —— 仍須逐項標明哪些是 Open Props 繼承來的。`);
}
