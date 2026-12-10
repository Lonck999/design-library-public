#!/usr/bin/env node
/* 2026-10-16 兩個量測器為什麼給出不同的數字（可重跑）
 *
 * 🔴 為什麼要這支：`_cand-scrollbound` 報 ant.design 的
 *    `scrollbar-gutter` 是 **4**，而 `_gh-rules`（讀 capture）是 **7 條 /
 *    5 個相異選擇器**。兩個都對 —— 差的是量測範圍。
 *
 * ⚠️ 我第一版在 README 裡把差異寫成「3 條是執行時注入的」——
 *    **那是用 7 − 4 推算出來的**（宣告數減選擇器數，兩種單位相減），
 *    實查之後只有 **1 個**選擇器是 capture 獨有。
 *    🔴 兩個數字相減得到的差，不等於「有幾個東西不同」 ——
 *      要把兩邊的清單列出來比對。這支就是那個比對。
 *
 * 用法：node scripts/_gh-measure-gap-2026-10-16.mjs [prop] [slug]
 *      prop 預設 scrollbar-gutter，slug 預設 gutter-hold
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));
const PROP = process.argv[2] || "scrollbar-gutter";
const SLUG = process.argv[3] || "gutter-hold";
const URL_ = "https://ant.design/";
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

const strip = (s) => s.replace(/\/\*[\s\S]*?\*\//g, " ");

/* 抓「宣告往前回看的選擇器」—— 與 _cand-scrollbound 同一把尺 */
function selectorsOf(css, prop) {
  const out = new Map();
  const re = new RegExp(`([^{}]{0,220})\\{[^{}]{0,2200}?(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  for (const m of css.matchAll(re)) {
    const sel = (m[1] || "").split(";").pop().split("}").pop().replace(/\s+/g, " ").trim();
    const val = (m[2] || "").trim().toLowerCase();
    if (!sel || sel.startsWith("@")) continue;
    /* 正規化：去掉 `>` 前後空白差異，讓兩邊的清單可以比對 */
    out.set(sel.replace(/\s*>\s*/g, " > ").slice(0, 110), val);
  }
  return out;
}

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA } });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${url}`);
  return r.text();
}

const html = await get(URL_);

/* ── 來源 A：外部 <link rel=stylesheet> ─────────────────────── */
const hrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => m[1]);
let extCss = "";
for (const h of hrefs) {
  const u = h.startsWith("http") ? h : new URL(h, URL_).href;
  try { extCss += await get(u); } catch { /* 單一檔抓不到不致命，但要留訊號 */ }
}

/* ── 來源 B：HTML 裡的 <style> ─────────────────────────────── */
const inlineCss = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join("\n");

/* ── 來源 C：capture（瀏覽器算繪後彙整）────────────────────── */
const capCss = readFileSync(resolve(ROOT, "captures", SLUG, "styles.css"), "utf8");

const A = selectorsOf(strip(extCss), PROP);
const B = selectorsOf(strip(inlineCss), PROP);
const C = selectorsOf(strip(capCss), PROP);

const pad = (n) => String(n).padStart(2);
console.log(`屬性：${PROP}\n`);
console.log(`A 外部 <link> CSS   ${(extCss.length / 1024).toFixed(0).padStart(5)}KB（${hrefs.length} 檔）  → ${pad(A.size)} 個相異選擇器`);
console.log(`B HTML 內 <style>   ${(inlineCss.length / 1024).toFixed(0).padStart(5)}KB            → ${pad(B.size)} 個`);
console.log(`C capture styles.css${(capCss.length / 1024).toFixed(0).padStart(5)}KB            → ${pad(C.size)} 個\n`);

const AB = new Set([...A.keys(), ...B.keys()]);
console.log(`A ∪ B = ${AB.size} 個（＝候選器看得到的範圍）`);
console.log(`C     = ${C.size} 個（＝ capture 的範圍）\n`);

const onlyC = [...C.keys()].filter((s) => !AB.has(s));
const onlyAB = [...AB].filter((s) => !C.has(s));

console.log("── A（外部 CSS）────────────────────────────────────────");
for (const [s, v] of A) console.log(`   ${v.padEnd(10)} ${s}`);
console.log("── B（HTML 內 <style>）─────────────────────────────────");
for (const [s, v] of B) console.log(`   ${v.padEnd(10)} ${s}`);
console.log(`── 🔴 只在 C（capture）裡的 ${onlyC.length} 個 ──────────────────────`);
for (const s of onlyC) console.log(`   ${(C.get(s) || "").padEnd(10)} ${s}`);
if (onlyAB.length) {
  console.log(`── ⚠️ 只在 A∪B 裡、capture 沒有的 ${onlyAB.length} 個 ────────────`);
  for (const s of onlyAB) console.log(`   ${s}`);
}

console.log(`
結論：
  候選器（只看 A∪B）＝ ${AB.size}
  capture          ＝ ${C.size}
  🔴 差 ${C.size - AB.size} 個選擇器，不是「宣告數相減」的那個數字。
  ⇒ 候選器的數字只能用來排名選站，不能用來描述做法。`);
