#!/usr/bin/env node
/* 2026-10-08 候選站實測：新維度 J「顏色由 CSS 算出來」＋ K「條件與函式寫在 CSS 裡」
 *
 * ── 為什麼問這兩個維度（缺席維度量測：bash scripts/_gap-2026-10-08.sh）──
 *   59 bundle / 70 capture 裡：
 *     J: contrast-color(   bundle=0   capture=0    ← 🔴 真空缺
 *        relative color    bundle=5   capture=105
 *        color-gamut 查詢  bundle=1   capture=8
 *        dynamic-range     bundle=1   capture=9
 *        ⚠ 但 color-mix bundle=75 / light-dark bundle=158 —— 那兩條**不是**缺席軸
 *          （已被 layer-cascade / agent-reel / capline-trim / cjk-measure 涵蓋）
 *          所以本維度的核心只能是 contrast-color() ＋ relative color ＋ 色域查詢
 *     K: @function         bundle=0   capture=0    ← 🔴 真空缺
 *        if()             bundle=0   capture=0    ← 🔴 真空缺
 *        sibling-index()  bundle=0   capture=1（capline-trim）
 *        sibling-count()  bundle=0   capture=0
 *   對照組 line-height 520/10405、border-radius 565/4359 證明尺沒壞。
 *
 *   🔴 已排除的候選（本次同日實測，不要重掃）：
 *      H reading-flow/reading-order —— 22 站核心軸全 0（_cand-flow-2026-10-08.mjs）
 *      I @counter-style/target-counter —— 16 站最高只到 core=2 且 CSS 全 offsite
 *
 * ── J 要找的是（軸） ──
 *   ①對比色由 CSS 決定    contrast-color(<color>) —— 前景色交給瀏覽器依背景算
 *                         🔴 它取代的是「作者自己挑一個黑或白」與「JS 算 WCAG 對比」
 *   ②相對色語法           oklch(from var(--c) l c h / .5) —— 新顏色由舊顏色推導
 *                         🔴 取代的是為每個色階各寫一個 hex
 *   ③色域與動態範圍查詢    @media (color-gamut: p3) / (dynamic-range: high)
 *                         🔴 取代的是「所有螢幕都給同一組 sRGB」
 *
 * ── K 要找的是（軸） ──
 *   ①CSS 自訂函式         @function --name(--arg) { result: ... }
 *   ②CSS 內聯條件         if(style(--x: y): a; else: b)
 *                         🔴 取代的是「space toggle」那類 var() 黑魔術
 *   ③元素在兄弟中的序號   sibling-index() / sibling-count()
 *                         🔴 取代的是 :nth-child(n){--i:n} 手寫階梯
 *
 * ── 排除（❌不算） ──
 *   - 只有 color-mix() / light-dark()（bundle 側已 75/158 處，不是缺席軸）
 *   - 只有 @supports 偵測（偵測它 ≠ 拿它當設計系統，G-20 的精神）
 *   - 🔴 只在示範碼裡出現（<code>/<pre> 單獨計數，G-34）
 *   - 只有 :nth-child 階梯（K 要取代的做法，列為對照組）
 *   - 只有 var() fallback 的 space toggle（同上，列為對照組）
 *
 * 遵循 G-7 / G-14 / G-20 / G-34 / G-143
 *
 * 用法：node scripts/_cand-cssfn-2026-10-08.mjs <url> [...]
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
      redirect: "follow", signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const n = (t, re) => (t.match(re) || []).length;

const J_AXES = {
  "①對比色由CSS算": (t) => [["contrast-color(", n(t, /contrast-color\s*\(/gi)]],
  "②相對色語法": (t) => [
    ["oklch/oklab(from", n(t, /okl(ch|ab)\s*\(\s*from\b/gi)],
    ["rgb/hsl/color(from", n(t, /(rgb|hsl|hwb|lab|lch|color)\s*\(\s*from\b/gi)],
  ],
  "③色域/動態範圍查詢": (t) => [
    ["color-gamut:", n(t, /color-gamut\s*:/gi)],
    ["dynamic-range:", n(t, /dynamic-range\s*:/gi)],
  ],
};

const K_AXES = {
  "①CSS自訂函式": (t) => [
    ["@function", n(t, /@function\b/gi)],
    ["result:(函式本體)", n(t, /(?:^|[;{\s])result\s*:/gi)],
  ],
  "②CSS內聯條件": (t) => [
    ["if(", n(t, /(?<![-a-z])if\s*\(/gi)],
    ["if(style(", n(t, /(?<![-a-z])if\s*\([^)]*style\s*\(/gi)],
    ["if(media(", n(t, /(?<![-a-z])if\s*\([^)]*media\s*\(/gi)],
    ["if(supports(", n(t, /(?<![-a-z])if\s*\([^)]*supports\s*\(/gi)],
  ],
  "③兄弟序號": (t) => [
    ["sibling-index(", n(t, /sibling-index\s*\(/gi)],
    ["sibling-count(", n(t, /sibling-count\s*\(/gi)],
  ],
};

/* 🔴 對照組＝本維度要取代的做法，或已被既有 bundle 佔掉的軸 */
const OPP = (t) => [
  ["color-mix(已佔75)", n(t, /color-mix\s*\(/gi)],
  ["light-dark(已佔158)", n(t, /light-dark\s*\(/gi)],
  ["🔴:nth-child階梯(K要取代)", n(t, /:nth-child\s*\(\s*\d+\s*\)/gi)],
  ["🔴@supports偵測(不算用)", n(t, /@supports[^{]*(contrast-color|sibling-index|@function|\bif\s*\()/gi)],
  ["line-height(尺沒壞)", n(t, /line-height\s*:/gi)],
];

const rank = [];
for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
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
        if (isOff) { offsite.push(new URL(hh).hostname); off += s.length; } else fp += s.length;
      } catch {}
    }
    const t = mask(css);

    const demo = [...html.matchAll(/<(?:code|pre)[^>]*>([\s\S]*?)<\/(?:code|pre)>/gi)]
      .map((x) => x[1]).join("\n");
    const demoHits = n(demo, /contrast-color/gi) + n(demo, /@function/gi) +
                     n(demo, /sibling-index/gi) + n(demo, /if\s*\(\s*style/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let jCore = 0, kCore = 0;
    console.log("  ── J：顏色由 CSS 算出來 ──");
    for (const [axis, fn] of Object.entries(J_AXES)) {
      const rows = fn(t);
      jCore += rows.reduce((a, [, v]) => a + (Number(v) || 0), 0);
      console.log(`  ${axis.padEnd(17)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    console.log("  ── K：條件與函式寫在 CSS 裡 ──");
    for (const [axis, fn] of Object.entries(K_AXES)) {
      const rows = fn(t);
      /* 🔴 if( 與 if(style( 等是子集關係，只取第一列避免重複計數 */
      kCore += Number(rows[0][1]) || 0;
      console.log(`  ${axis.padEnd(17)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    console.log(`  ${"對照組".padEnd(17)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(17)} <code>/<pre> 內命中=${demoHits}`);
    console.log(`  → 🔴J核心=${jCore}  🔴K核心=${kCore}  （示範碼 ${demoHits} 不計入）`);
    rank.push({ url: finalUrl, jCore, kCore, demoHits, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, jCore: -1, kCore: -1, demoHits: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 只看核心軸；示範碼高而核心 0 ＝ 在講它不是在用它）`);
rank.sort((a, b) => (b.jCore + b.kCore) - (a.jCore + a.kCore)).forEach((r, i) =>
  console.log(
    `${String(i + 1).padStart(2)}. J=${String(r.jCore).padStart(3)} K=${String(r.kCore).padStart(3)} ` +
    `示範碼=${String(r.demoHits).padStart(3)} ` +
    `${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
  )
);
