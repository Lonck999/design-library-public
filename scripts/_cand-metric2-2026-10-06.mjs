#!/usr/bin/env node
/* 2026-10-06 候選站實測：`metric-derived-spacing` 的**第 2 份**
 *
 * 🔴 與 10-04 那支（_cand-metric-2026-10-04.mjs）的差別在**權重**，不是軸：
 *    第 1 份 capline-trim（glyphsapp.com）的解法是
 *    「text-box-trim 砍掉 half-leading ＋ lh/cap 當單位」。
 *    G-153：第 2 份要補第一份的空洞，不是「同樣好的另一個」。
 *    所以本支把 ③font-size-adjust 與 ④margin-trim 的權重拉到最高，
 *    ①text-box 降為「加分但不足以勝出」。
 *
 * BACKLOG 2026-10-04 指明的兩個方向：
 *    ④margin-trim        全庫 bundle 0 處，capture 側 11 處
 *    ③font-size-adjust   全庫 bundle 0 處，capture 側 59 處（oatly 48）
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-14  選站前提要實測，不能靠印象
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *   🔴 單位類必須「數字緊貼單位＋邊界」，否則 ex 會命中 flex/text/index
 *   🔴 「只在一個選擇器上用」＝試用不是設計系統 → 本支多印 selectorSpread
 *
 * 用法：node scripts/_cand-metric2-2026-10-06.mjs <url> [...]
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

/* 🔴 「用在幾個不同的選擇器上」—— 判「試用 vs 系統」的唯一依據。
   往前找最近的 `{` 之前那段當選擇器文字，去重後計數。 */
const selectorSpread = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  const sels = new Set();
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase();
    if (["unset", "initial", "revert", "inherit", "revert-layer"].includes(v)) continue;
    const head = t.slice(0, m.index);
    const open = head.lastIndexOf("{");
    if (open < 0) continue;
    const prev = Math.max(head.lastIndexOf("}", open), head.lastIndexOf("{", open - 1));
    sels.add(head.slice(prev + 1, open).trim().replace(/\s+/g, " ").slice(0, 60));
  }
  return [...sels];
};

const AXES = {
  "④邊緣外距裁切": (t) => [["margin-trim(真)", real(t, "margin-trim")]],
  "③字型間度量對齊": (t) => [
    ["font-size-adjust(真)", real(t, "font-size-adjust")],
    ["font-palette(真)", real(t, "font-palette")],
    ["font-synthesis(真)", real(t, "font-synthesis")],
  ],
  "②度量單位": (t) => [
    ["Ncap", n(t, /[0-9.]+cap\b/g)],
    ["Nex", n(t, /[0-9.]+ex\b/g)],
    ["Nlh/rlh", n(t, /[0-9.]+r?lh\b/g)],
    ["Nch", n(t, /[0-9.]+ch\b/g)],
    ["Nic", n(t, /[0-9.]+ic\b/g)],
  ],
  "①砍half-leading(已有第1份)": (t) => [
    ["text-box-trim(真)", real(t, "text-box-trim")],
    ["text-box-edge(真)", real(t, "text-box-edge")],
    ["text-box簡寫(真)", real(t, "text-box")],
  ],
};

/* 🔴 權重與 10-04 那支刻意相反：補空洞的軸權重最高 */
const W = {
  "④邊緣外距裁切": 6,
  "③字型間度量對齊": 5,
  "②度量單位": 1,
  "①砍half-leading(已有第1份)": 1,
};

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

    let score = 0, axisHit = 0, gapCore = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sum = rows.reduce((a, [, v]) => a + v, 0);
      if (sum) axisHit++;
      if (axis.startsWith("④") || axis.startsWith("③")) gapCore += sum;
      score += sum * W[axis];
      console.log(`  ${axis.padEnd(26)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    /* 選擇器擴散：只對兩個補空洞的軸算 */
    for (const p of ["margin-trim", "font-size-adjust"]) {
      const s = selectorSpread(t, p);
      if (s.length) console.log(`  ↳ ${p} 用在 ${s.length} 個選擇器：${s.slice(0, 6).join(" | ")}${s.length > 6 ? " …" : ""}`);
    }
    console.log(`  ${"對照組".padEnd(26)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  → score=${score}  軸命中=${axisHit}/4  🔴補空洞軸合計=${gapCore}`);
    rank.push({ url: finalUrl, score, axisHit, gapCore, fp, off, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, score: -1, axisHit: 0, gapCore: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 先看「補空洞軸合計」，score 只是輔助）`);
rank
  .sort((a, b) => b.gapCore - a.gapCore || b.score - a.score)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. gap=${String(r.gapCore).padStart(3)} score=${String(r.score).padStart(4)} ` +
      `軸=${r.axisHit}/4 ${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
    )
  );
