#!/usr/bin/env node
/* 2026-10-07 候選站實測：新維度「樣式的作用範圍由 CSS 自己界定」
 *
 * ── 為什麼問這個維度（缺席維度量測：bash scripts/_gap-2026-10-07.sh）──
 *   59 bundle / 70 capture 裡：
 *     @scope              bundle=0  capture=2（daisyui 1 / daisy-anchor 1，同一個網域）
 *     @scope ... to       bundle=0  capture=0   ← donut scope，完全沒有
 *     :scope 偽類         bundle=0  capture=20（全在 daisyui / daisy-anchor）
 *     @container style()  bundle=0  capture=0
 *   對照組 line-height 520 / border-radius 565 / @container(尺寸) 38 證明尺沒壞。
 *
 *   🔴 四格配額缺口全部已被實測封鎖並寫進 BACKLOG（form-stateful 09-28、
 *      vertical-writing 09-28、metric-derived-spacing 10-04+10-06、
 *      cjk-line-breaking 10-06），所以依 G-19/G-25 改問缺席維度。
 *
 * ── 要找的是（軸） ──
 *   ①邊界由 CSS 宣告      @scope (root) —— 樣式只在這棵子樹生效
 *                         🔴 它取代的是 BEM 前綴、CSS Modules hash、
 *                            `.card .card__title` 這種靠選擇器長度模擬隔離
 *   ②下邊界（donut）      @scope (root) to (limit) —— 內層插槽不被外層樣式吃到
 *                         🔴 這個能力沒有任何 CSS 以外的等價做法
 *                            （JS 框架是靠編譯期改 class 名字繞過去的）
 *   ③範圍內的相對選擇     :scope / & 在 @scope 內指根、
 *                         @scope 的 proximity 取代特異性競爭
 *   ④父層讀子層／自訂屬性查詢
 *                         @container style(--x: y) —— 容器的狀態是一個變數
 *                         :has() 當作用範圍的條件
 *
 * ── 排除（❌不算） ──
 *   - 只有 @layer（那是 cascade-layered 那一類，問的是「覆蓋權」不是「邊界」）
 *   - 只有 `.block__elem` BEM 命名（那正是本維度要取代的做法）
 *   - 只有 data-* 屬性選擇器當命名空間（同上，邊界還是作者用字串維護的）
 *   - 編譯器產生的 hash class（.framer-np6Tf / .svelte-1a2b3c）
 *     🔴 那是建置工具的隔離，不是 CSS 的隔離，而且 G-143 已判過 framer
 *   - @container 的尺寸查詢（38 份 bundle 已有，那是版面不是範圍）
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-14  選站前提要實測，不能靠印象
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *
 * 用法：node scripts/_cand-scope-2026-10-07.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "en,zh-TW" },
      redirect: "follow",
      signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally {
    clearTimeout(t);
  }
}

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

const BAD = ["unset", "initial", "revert", "inherit", "revert-layer", "normal", "auto", "none"];
const real = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  let n = 0;
  for (const m of t.matchAll(re)) {
    if (BAD.includes(m[1].trim().toLowerCase())) continue;
    n++;
  }
  return n;
};
const n = (t, re) => (t.match(re) || []).length;

/* @scope 的前奏（prelude）逐一列出來，用來分辨 donut 與單邊界 */
const scopePreludes = (t) => {
  const out = [];
  for (const m of t.matchAll(/@scope\b([^{]*)\{/gi)) {
    out.push(m[1].trim().replace(/\s+/g, " ").slice(0, 70) || "(無前奏＝隱式範圍)");
  }
  return out;
};

const AXES = {
  "①邊界由CSS宣告": (t) => [
    ["@scope", n(t, /@scope\b/gi)],
    ["@scope(root)有括號", n(t, /@scope\s*\(/gi)],
  ],
  "②下邊界donut": (t) => [["@scope..to(limit)", n(t, /@scope\b[^{]*\bto\b[^{]*\{/gi)]],
  "③範圍內相對選擇": (t) => [
    [":scope", n(t, /:scope\b/gi)],
    ["@scope內的&", n(t, /@scope\b[^{]*\{[^]{0,400}?[^&]&\s*[.:#\[\s>]/gi)],
  ],
  "④父層讀子層狀態": (t) => [
    ["@container style(", n(t, /container[^;{]*\bstyle\s*\(/gi)],
    [":has(", n(t, /:has\s*\(/gi)],
  ],
};

/* 權重：①②是最空的（bundle 與 capture 的 donut 皆 0），②無任何替代做法故最高 */
const W = { "①邊界由CSS宣告": 6, "②下邊界donut": 8, "③範圍內相對選擇": 3, "④父層讀子層狀態": 1 };

/* 🔴 對照組＝本維度要「取代」的做法。這些數字高不扣分，
 *    但若 ①② 為 0 而這些很高，就證明該站是用舊做法在解同一個問題（不合格） */
const OPP = (t) => [
  ["🔴BEM雙底線(對照)", n(t, /\.[a-z][\w-]*__[\w-]+/gi)],
  ["🔴編譯hash class(對照)", n(t, /\.[a-z][\w-]*[-_](svelte|vue|jsx|module)?[-_]?[0-9a-f]{6,8}\b/gi)],
  ["🔴@layer(對照:覆蓋權)", n(t, /@layer\b/gi)],
  ["🔴line-height(對照)", real(t, "line-height")],
];

const urls = process.argv.slice(2);
const rank = [];

for (const url of urls) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let fp = css.length, off = 0;
    const offsite = [];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(hh).origin !== origin;
      try {
        const s = (await get(hh)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(hh).hostname); off += s.length; }
        else fp += s.length;
      } catch {}
    }
    const t = mask(css);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let score = 0, axisHit = 0, core = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sum = rows.reduce((a, [, v]) => a + v, 0);
      if (sum) axisHit++;
      if (axis.startsWith("①") || axis.startsWith("②")) core += sum;
      score += sum * W[axis];
      console.log(`  ${axis.padEnd(20)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    const pre = scopePreludes(t);
    if (pre.length) {
      console.log(`  ↳ @scope 前奏逐一列出（${pre.length} 個）：`);
      pre.slice(0, 12).forEach((p, i) => console.log(`      ${i + 1}. @scope ${p}`));
    }
    console.log(`  ${"對照組".padEnd(20)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  → score=${score}  軸命中=${axisHit}/4  🔴核心軸①②合計=${core}`);
    rank.push({ url: finalUrl, score, axisHit, core, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, score: -1, axisHit: 0, core: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 先看「核心軸①②合計」，score 只是輔助）`);
rank
  .sort((a, b) => b.core - a.core || b.score - a.score)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} score=${String(r.score).padStart(4)} ` +
      `軸=${r.axisHit}/4 ${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
    )
  );
