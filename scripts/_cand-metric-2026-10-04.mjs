#!/usr/bin/env node
/* 2026-10-04 候選站實測：`metric-derived-spacing`（垂直留白由字型度量算出）
 *
 * 要找的是：垂直方向的留白不是作者挑的數字，而是從字型度量算出來的
 *   ①text-box-trim / text-box-edge 砍掉 half-leading
 *   ②長度單位用 cap / ex / lh / ch 而不是 rem / px
 *   ③font-size-adjust 讓換字型後 x-height 不變
 *   ④margin-trim 砍掉容器邊緣的外距
 *
 * 真空缺已驗（bash scripts/_gap-metric-2026-10-04.sh）：
 *   56 個 bundle 裡 text-box*=0、cap 單位=0、font-size-adjust=0、margin-trim=0
 *   對照組 line-height=504 / rem=1329 證明尺沒壞
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *   🔴 單位類必須「數字緊貼單位＋邊界」，否則 ex 會命中 flex/text/index
 *
 * 用法：node scripts/_cand-metric-2026-10-04.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*" },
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

/* 🔴 G-20：只算有真正值的宣告 */
const real = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  let n = 0;
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase();
    if (["unset", "initial", "revert", "inherit", "revert-layer"].includes(v)) continue;
    n++;
  }
  return n;
};
const n = (t, re) => (t.match(re) || []).length;

const AXES = {
  "①砍half-leading": (t) => [
    ["text-box-trim(真)", real(t, "text-box-trim")],
    ["text-box-edge(真)", real(t, "text-box-edge")],
    ["text-box簡寫(真)", real(t, "text-box")],
  ],
  "②度量單位": (t) => [
    ["Ncap", n(t, /[0-9.]+cap\b/g)],
    ["Nex", n(t, /[0-9.]+ex\b/g)],
    ["Nlh/rlh", n(t, /[0-9.]+r?lh\b/g)],
    ["Nch", n(t, /[0-9.]+ch\b/g)],
    ["Nic", n(t, /[0-9.]+ic\b/g)],
  ],
  "③字型間度量對齊": (t) => [
    ["font-size-adjust(真)", real(t, "font-size-adjust")],
    ["font-optical-sizing(真)", real(t, "font-optical-sizing")],
    ["font-synthesis(真)", real(t, "font-synthesis")],
    ["font-palette(真)", real(t, "font-palette")],
  ],
  "④邊緣外距裁切": (t) => [["margin-trim(真)", real(t, "margin-trim")]],
};

/* 權重：①是核心機制，給高權重；②③④是同一立場的延伸 */
const W = { "①砍half-leading": 4, "②度量單位": 1, "③字型間度量對齊": 2, "④邊緣外距裁切": 3 };

const OPP = (t) => [
  ["🔴Nrem(對照)", n(t, /[0-9.]+rem\b/g)],
  ["🔴Npx(對照)", n(t, /[0-9.]+px\b/g)],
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
    for (const [name, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sub = rows.reduce((a, [, v]) => a + v, 0);
      if (sub > 0) axisHit++;
      if (name === "①砍half-leading") core = sub;
      score += sub * W[name];
      console.log(`  ${name} = ${sub}  (權重 ×${W[name]})`);
      console.log("    " + rows.map(([k, v]) => `${k}=${v}`).join("  "));
    }
    console.log("  " + OPP(t).map(([k, v]) => `${k}=${v}`).join("  "));
    console.log(`  >>> 加權分=${score}  軸命中=${axisHit}/4  核心(①)=${core}  第一方=${offsite.length === 0}`);
    rank.push({ url: finalUrl, score, axisHit, core, fp: offsite.length === 0, kb: (fp / 1024).toFixed(0) });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ❌ ${e.message}`);
    rank.push({ url, score: -1, axisHit: -1, core: -1, fp: false, kb: "0", error: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴核心①優先 → 軸命中 → 加權分）`);
rank
  .sort((a, b) => b.core - a.core || b.axisHit - a.axisHit || b.score - a.score)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. ①=${String(r.core).padStart(3)} 軸${r.axisHit}/4 分${String(r.score).padStart(4)} ` +
      `${r.fp ? "✅第一方" : "⚠有外站"} ${String(r.kb).padStart(4)}KB  ${r.url}${r.error ? "  ❌" + r.error : ""}`
    )
  );
