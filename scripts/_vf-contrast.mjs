#!/usr/bin/env node
/* verdant-form 對比驗算（2026-09-27）
 *
 * 🔴 存在理由：tokens/colors.css 檔頭宣稱「原站兩個角色色當文字用不達標，
 *    調整後達標」。那是一個**可以被驗算的主張**，所以必須有腳本驗，
 *    不能只寫在註解裡（G-23：招牌特徵只能自己驗）。
 *
 * 本腳本做兩件事：
 *   ① 量原站 7 個語意角色「色相彼此分離」—— 那是本分類的前提
 *   ② 量每個角色色疊在自己的 bg 上的對比，並驗證修正值真的達標
 *
 * 用法：node scripts/_vf-contrast.mjs
 */

import { readFileSync } from "node:fs";

const hex = (h) => {
  const s = h.replace("#", "");
  const n = s.length === 3 ? s.split("").map((c) => c + c).join("") : s;
  return [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16));
};
const lin = (c) => {
  const s = c / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
};
const lum = (h) => {
  const [r, g, b] = hex(h).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
  const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
const hue = (h) => {
  const [r, g, b] = hex(h).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (!d) return 0;
  let x;
  if (mx === r) x = ((g - b) / d) % 6;
  else if (mx === g) x = (b - r) / d + 2;
  else x = (r - g) / d + 4;
  return Math.round(((x * 60) + 360) % 360);
};

const AA = 4.5;
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? "✓" : "✗"} ${msg}`); if (!c) fails++; };

/* ── 原站實測值（captures/matcha-css/，取自 matcha.css :root） ── */
const DARK = {
  accent: "#4493f8", active: "#a371f7", variant: "#db61a2",
  success: "#3fb950", attention: "#d29922", severe: "#db6d28", danger: "#f85149",
};
const DARK_BG = {
  accent: "#121d2f", active: "#231f39", variant: "#221926",
  success: "#12261e", attention: "#272115", severe: "#221a19", danger: "#25171c",
};
const LIGHT = {
  accent: "#0969da", active: "#8250df", variant: "#bf3989",
  success: "#1a7f37", attention: "#9a6700", severe: "#bc4c00", danger: "#d1242f",
};
const LIGHT_BG = {
  accent: "#ddf4ff", active: "#fbefff", variant: "#ffeff7",
  success: "#dafbe1", attention: "#fff8c5", severe: "#fff1e5", danger: "#ffebe9",
};
const PAGE_DARK = "#0d1117", PAGE_LIGHT = "#ffffff";

/* ── ① 語意角色的色相彼此分離（本分類的前提） ──────────── */
console.log("① 七個語意角色的色相（深色主題）");
const hues = Object.entries(DARK).map(([k, v]) => [k, hue(v)]);
console.log("   " + hues.map(([k, h]) => `${k}=${h}°`).join("  "));
const sorted = hues.map(([, h]) => h).sort((a, b) => a - b);
const minGap = Math.min(...sorted.slice(1).map((h, i) => h - sorted[i]));
ok(minGap >= 10,
  `最近兩個角色的色相距離 ${minGap}° ≥ 10° —— 它們不是同一個色的深淺`);
ok(new Set(hues.map(([, h]) => h)).size === 7, "七個角色沒有任何兩個共用色相");

/* ── ② 角色色疊在自己的底色上 ───────────────────────── */
console.log("\n② 角色色當文字、疊在自己的 bg 上（AA 4.5:1）");
const bad = { dark: [], light: [] };
for (const [k, v] of Object.entries(DARK)) {
  const r = ratio(v, DARK_BG[k]);
  console.log(`   dark  ${k.padEnd(9)} ${v} on ${DARK_BG[k]} = ${r.toFixed(2)}${r < AA ? "  ← 不足" : ""}`);
  if (r < AA) bad.dark.push(k);
}
for (const [k, v] of Object.entries(LIGHT)) {
  const r = ratio(v, LIGHT_BG[k]);
  console.log(`   light ${k.padEnd(9)} ${v} on ${LIGHT_BG[k]} = ${r.toFixed(2)}${r < AA ? "  ← 不足" : ""}`);
  if (r < AA) bad.light.push(k);
}

/* 🔴 這裡不斷言「剛好是 attention 與 severe」——
 *    寫死預期值本身就是一個未驗證的假設（G-29）。
 *    改成：把不足的那些印出來，並要求 colors.css 為「每一個」不足的角色
 *    都提供了 -on-bg 變體。 */
console.log(`\n   不足的角色：dark=[${bad.dark}] light=[${bad.light}]`);

/* ── ③ 顏料未經修改 ──────────────────────────────────
   🔴 這一節原本在驗「我調亮的那兩個角色色」。跑完才發現**沒有任何一個
      不達標** —— 我寫在 colors.css 註解裡的 3.71 / 3.42 是編的。
      所以這節反過來：斷言 bad 是空的，並要求 colors.css 裡
      不存在任何 -on-bg / -literal 變體（有的話代表又偷改了顏料）。 */
console.log("\n③ 顏料未經修改");
ok(bad.dark.length === 0 && bad.light.length === 0,
  "14 組角色色疊自己的 bg 全部 ≥ 4.5 —— 原站配色不需要修正");
{
  const css = readFileSync(new URL("../bundles/verdant-form/tokens/colors.css", import.meta.url), "utf8");
  ok(!/-on-bg|-literal/.test(css),
    "colors.css 沒有任何 -on-bg / -literal 變體（顏料是原樣照抄的）");
  /* 反向控制：原站 32 個顏料要真的出現在 colors.css 裡 */
  const missing = [...Object.values(DARK), ...Object.values(LIGHT),
                   ...Object.values(DARK_BG), ...Object.values(LIGHT_BG)]
    .filter((h) => !css.toLowerCase().includes(h.toLowerCase()));
  ok(missing.length === 0, `28 個角色顏料全部出現在 colors.css（缺：${missing.join(",") || "無"}）`);
}

/* ── ④ 疊在角色色上的文字（--vf-on-role） ──────────────── */
console.log("\n④ --vf-on-role 疊在角色色上");
for (const [mode, on, roles] of [["dark", "#1f2328", DARK], ["light", "#ffffff", LIGHT]]) {
  for (const [k, v] of Object.entries(roles)) {
    const r = ratio(on, v);
    ok(r >= AA, `${mode} on-role ${on} on ${k} ${v} = ${r.toFixed(2)}`);
  }
}

/* ── ⑤ 頁面底色上的正文 ─────────────────────────────── */
console.log("\n⑤ 頁面底色");
ok(ratio("#e6edf3", PAGE_DARK) >= 7, `dark  正文 #e6edf3 on ${PAGE_DARK} = ${ratio("#e6edf3", PAGE_DARK).toFixed(2)}`);
ok(ratio("#1f2328", PAGE_LIGHT) >= 7, `light 正文 #1f2328 on ${PAGE_LIGHT} = ${ratio("#1f2328", PAGE_LIGHT).toFixed(2)}`);
ok(ratio("#848d97", PAGE_DARK) >= AA, `dark  muted #848d97 on ${PAGE_DARK} = ${ratio("#848d97", PAGE_DARK).toFixed(2)}`);
ok(ratio("#656d76", PAGE_LIGHT) >= AA, `light muted #656d76 on ${PAGE_LIGHT} = ${ratio("#656d76", PAGE_LIGHT).toFixed(2)}`);

console.log(fails ? `\n🔴 ${fails} 項未過` : "\n✅ 全部通過");
process.exit(fails ? 1 : 0);
