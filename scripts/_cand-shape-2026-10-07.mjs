#!/usr/bin/env node
/* 2026-10-07 候選站實測（第二批）：新維度「正文的流動邊界是一個形狀而非矩形」
 *
 * ── 為什麼換到這個叢集 ──
 *   同日第一批（_cand-scope-2026-10-07.mjs，34 站）量 @scope：
 *   核心軸①② 全部為 0，與 form-stateful 的 :user-invalid 同形（生態罕用）。
 *   → 記入 BACKLOG，改量 _gap-2026-10-07.sh 的 G 叢集：
 *     shape-outside   bundle=0  capture=5（yale-art 2 / chriscoyier 2 / oatly 1）
 *     shape-margin    bundle=0  capture=1（oatly）
 *     initial-letter  bundle=3（全在 typeset-flow）/ capture=2（nerdy-dev）
 *
 * ── 要找的是（軸） ──
 *   ①流動邊界是形狀      shape-outside: circle()/ellipse()/polygon()/url()
 *                        🔴 它取代的是「float 一個矩形，再用 margin 假裝避開」
 *   ②形狀的留白          shape-margin（繞流間距沿著曲線等距，不是四邊 margin）
 *                        shape-image-threshold（用圖的 alpha 通道當邊界）
 *   ③起首字由字型度量沉下 initial-letter（下沉幾行由 UA 依字型算）
 *                        initial-letter-align
 *   ④偽元素取首字        ::first-letter / ::first-line（傳統做法，算輔助不算核心）
 *
 * ── 排除（❌不算） ──
 *   - 只有 float + 矩形（59 份 bundle 幾乎都有，typeset-flow 的側註就是）
 *   - 用 JS 量文字寬度再切行（那正是本維度要取代的）
 *   - 用 ::first-letter 手設 float + font-size 模擬下沉字
 *     🔴 那是「作者自己算幾行」，initial-letter 的價值在於 UA 依字型度量算
 *   - 用背景圖假裝繞流（文字其實還是矩形框）
 *
 * 遵循 G-7 / G-14 / G-20 / G-143（同第一批）
 *
 * 用法：node scripts/_cand-shape-2026-10-07.mjs <url> [...]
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

/* 逐一列出 shape-outside 的值，用來分辨「真形狀」與 margin-box 之類的敷衍值 */
const shapeValues = (t) => {
  const out = new Map();
  for (const m of t.matchAll(/shape-outside\s*:\s*([^;}!]+)/gi)) {
    const v = m[1].trim().toLowerCase().replace(/\s+/g, " ").slice(0, 50);
    if (BAD.includes(v)) continue;
    out.set(v, (out.get(v) || 0) + 1);
  }
  return [...out.entries()].sort((a, b) => b[1] - a[1]);
};

const AXES = {
  "①流動邊界是形狀": (t) => [
    ["shape-outside(真)", real(t, "shape-outside")],
    ["circle/ellipse/polygon(", n(t, /shape-outside\s*:\s*[^;}]*(circle|ellipse|polygon|inset|path)\s*\(/gi)],
    ["shape-outside:url(", n(t, /shape-outside\s*:\s*[^;}]*url\s*\(/gi)],
  ],
  "②形狀的留白": (t) => [
    ["shape-margin(真)", real(t, "shape-margin")],
    ["shape-image-threshold", real(t, "shape-image-threshold")],
  ],
  "③起首字由UA沉下": (t) => [
    ["initial-letter(真)", real(t, "initial-letter")],
    ["initial-letter-align", real(t, "initial-letter-align")],
  ],
  "④偽元素取首字(輔助)": (t) => [
    ["::first-letter", n(t, /::?first-letter\b/gi)],
    ["::first-line", n(t, /::?first-line\b/gi)],
  ],
};

/* 權重：①②是真空缺（bundle 皆 0）；③的 3 處全在 typeset-flow 一份 */
const W = { "①流動邊界是形狀": 6, "②形狀的留白": 5, "③起首字由UA沉下": 4, "④偽元素取首字(輔助)": 1 };

/* 🔴 對照組＝本維度要取代的舊做法。①②為 0 而這些很高 ⇒ 用舊做法解同一題（不合格） */
const OPP = (t) => [
  ["🔴float(對照)", real(t, "float")],
  ["🔴::first-letter+float(對照)", n(t, /::?first-letter[^{]*\{[^}]*float/gi)],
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
      if (/^[①②③]/.test(axis)) core += sum;
      score += sum * W[axis];
      console.log(`  ${axis.padEnd(22)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    const sv = shapeValues(t);
    if (sv.length) console.log(`  ↳ shape-outside 值：${sv.map(([v, c]) => `${v}×${c}`).slice(0, 8).join(" | ")}`);
    console.log(`  ${"對照組".padEnd(22)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  → score=${score}  軸命中=${axisHit}/4  🔴核心軸①②③合計=${core}`);
    rank.push({ url: finalUrl, score, axisHit, core, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, score: -1, axisHit: 0, core: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 先看「核心軸①②③合計」，score 只是輔助）`);
rank
  .sort((a, b) => b.core - a.core || b.score - a.score)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} score=${String(r.score).padStart(4)} ` +
      `軸=${r.axisHit}/4 ${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
    )
  );
