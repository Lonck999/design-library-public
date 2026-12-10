#!/usr/bin/env node
/* 2026-10-06 候選站實測：新維度「字間與斷行由 UA 依語言規則決定」
 *
 * ── 為什麼問這個維度（缺席維度量測：bash scripts/_gap-2026-10-06.sh）──
 *   58 bundle / 69 capture 裡：
 *     text-spacing-trim   bundle=0  capture=0
 *     text-autospace      bundle=0  capture=0
 *     text-wrap-style     bundle=0  capture=5（retool2/primer1/longreads1/gov-uk1）
 *     hanging-punctuation bundle=3  capture=2
 *   對照組 line-height 513 / border-radius 559 證明尺沒壞。
 *
 *   🔴 capture 側也是 0 不代表「沒人用」—— 那只代表我收的 69 個站剛好沒有。
 *   這一軸的使用者集中在 CJK 排版（全角標點的空隙、漢字與西文之間的四分空），
 *   而既有 capture 只有 iwanami / monocle / kinfolk 三個沾到東亞排版。
 *
 * ── 要找的是（軸） ──
 *   ①字間由語言規則算   text-spacing-trim（全角標點擠壓）
 *                       text-autospace（漢字↔西文自動空隙）
 *                       🔴 這兩個取代的是「作者手動插 &thinsp; 或 margin」
 *   ②斷行品質交給 UA    text-wrap: pretty、text-wrap-style
 *                       line-break: strict（JIS 禁則）
 *                       word-break: auto-phrase（韓/日依詞組斷行）
 *   ③標點懸吊           hanging-punctuation（引號掛出版心）
 *   ④連字規則           hyphenate-limit-chars / hyphenate-character
 *
 * ── 排除（❌不算） ──
 *   - 只有 text-wrap: balance 一處（42 份 bundle 都有，那是標題平衡的常識）
 *   - word-break: break-all 當防溢出（那是補救不是排版決定）
 *   - 用 JS 或建置期插空白字元（那正是本維度要取代的做法）
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-14  選站前提要實測，不能靠印象
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *
 * 用法：node scripts/_cand-textspace-2026-10-06.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "ja,zh-TW,en" },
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
    const v = m[1].trim().toLowerCase();
    if (BAD.includes(v)) continue;
    n++;
  }
  return n;
};
const n = (t, re) => (t.match(re) || []).length;

const valueSpread = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  const vals = new Map();
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase().replace(/\s+/g, " ").slice(0, 40);
    if (BAD.includes(v)) continue;
    vals.set(v, (vals.get(v) || 0) + 1);
  }
  return [...vals.entries()].sort((a, b) => b[1] - a[1]);
};

const AXES = {
  "①字間由語言規則": (t) => [
    ["text-spacing-trim(真)", real(t, "text-spacing-trim")],
    ["text-autospace(真)", real(t, "text-autospace")],
    ["text-spacing簡寫(真)", real(t, "text-spacing")],
    ["font-feature halt/palt", n(t, /["']?(halt|palt|pwid|hwid)["']?/g)],
  ],
  "②斷行品質交給UA": (t) => [
    ["text-wrap:pretty", n(t, /text-wrap(-style)?\s*:\s*[^;}]*pretty/gi)],
    ["text-wrap-style(真)", real(t, "text-wrap-style")],
    ["line-break:strict", n(t, /line-break\s*:\s*(strict|loose|anywhere)/gi)],
    ["word-break:auto-phrase", n(t, /word-break\s*:\s*auto-phrase/gi)],
  ],
  "③標點懸吊": (t) => [["hanging-punctuation(真)", real(t, "hanging-punctuation")]],
  "④連字規則": (t) => [
    ["hyphenate-limit-chars(真)", real(t, "hyphenate-limit-chars")],
    ["hyphenate-character(真)", real(t, "hyphenate-character")],
    ["hyphens:manual", n(t, /hyphens\s*:\s*manual/gi)],
  ],
};

/* 權重：①是最空的（bundle 與 capture 皆 0），③也幾乎空 */
const W = { "①字間由語言規則": 6, "②斷行品質交給UA": 3, "③標點懸吊": 4, "④連字規則": 2 };

const OPP = (t) => [
  ["🔴text-wrap:balance(對照)", n(t, /text-wrap(-style)?\s*:\s*[^;}]*balance/gi)],
  ["🔴word-break:break-all(對照)", n(t, /word-break\s*:\s*break-all/gi)],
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
      if (axis.startsWith("①") || axis.startsWith("③")) core += sum;
      score += sum * W[axis];
      console.log(`  ${axis.padEnd(22)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    for (const p of ["text-spacing-trim", "text-autospace", "hanging-punctuation", "text-wrap-style"]) {
      const vs = valueSpread(t, p);
      if (vs.length) console.log(`  ↳ ${p}：${vs.map(([v, c]) => `${v}×${c}`).slice(0, 6).join(" | ")}`);
    }
    console.log(`  ${"對照組".padEnd(22)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  → score=${score}  軸命中=${axisHit}/4  🔴核心軸①③合計=${core}`);
    rank.push({ url: finalUrl, score, axisHit, core, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, score: -1, axisHit: 0, core: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 先看「核心軸①③合計」，score 只是輔助）`);
rank
  .sort((a, b) => b.core - a.core || b.score - a.score)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} score=${String(r.score).padStart(4)} ` +
      `軸=${r.axisHit}/4 ${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
    )
  );
