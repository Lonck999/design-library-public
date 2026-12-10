#!/usr/bin/env node
/* 2026-10-06 候選站實測：新維度「邊界形狀由幾何描述，而非半徑數字」
 *
 * ── 為什麼是這個維度（缺席維度量測：bash scripts/_gap-2026-10-06.sh）──
 *   58 bundle 裡 border-radius 有 559 處、全部只調**半徑**；
 *   corner-shape 只有 4 處且全在 agent-reel，其中 3 處是
 *   `var(--ar-corner, round)` ＋ 1 個 `@supports` ——
 *   🔴 那是我自己附帶補的漸進增強（與 2026-09-29 forced-colors 同形），
 *   不是「把形狀當設計變數」。superellipse() / corner-*-shape 單角 = 0。
 *   capture 側有真實證據（squircle 15 / superellipse 17），證明有人在用。
 *
 * ── 要找的是（軸） ──
 *   ①corner-shape 系   squircle / bevel / scoop / notch / superellipse(n)
 *   ②單角各自不同形狀   corner-top-left-shape 這類
 *   ③任意路徑當邊界     shape() 函式（clip-path / offset-path）
 *   ④遮罩型非矩形邊界   mask-image + 幾何、border-image
 *
 * ── 排除（❌不算） ──
 *   - 只有 border-radius 階（每份 bundle 都有）
 *   - 只有一個 @supports 區塊當漸進增強（＝試用，agent-reel 就是）
 *   - clip-path: polygon() 當裝飾切角（那是 brutalism 既有手法，不是形狀變數）
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-14  選站前提要實測，不能靠印象
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit
 *         🔴 本軸特別會踩：capture 側 corner-shape 76 處裡
 *            unset 30 / inherit 20 / initial 7 / revert 2 ＝ 77% 是 all:unset 展開
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *
 * 用法：node scripts/_cand-corner-2026-10-06.mjs <url> [...]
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

/* 🔴 G-20：只算有真正值的宣告。本軸 77% 的 capture 命中都是 all:unset 展開 */
const BAD = ["unset", "initial", "revert", "inherit", "revert-layer", "none", "auto"];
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

/* 值的分布 —— 判「真的當設計變數」還是「只有一種形狀」 */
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

/* 用在幾個不同選擇器上 —— 判「試用 vs 系統」 */
const selectorSpread = (t, prop) => {
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  const sels = new Set();
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase();
    if (BAD.includes(v)) continue;
    const head = t.slice(0, m.index);
    const open = head.lastIndexOf("{");
    if (open < 0) continue;
    const prev = Math.max(head.lastIndexOf("}", open), head.lastIndexOf("{", open - 1));
    sels.add(head.slice(prev + 1, open).trim().replace(/\s+/g, " ").slice(0, 50));
  }
  return [...sels];
};

const AXES = {
  "①corner-shape系": (t) => [
    ["corner-shape(真)", real(t, "corner-shape")],
    ["superellipse(", n(t, /superellipse\(/g)],
    ["squircle值", n(t, /corner-shape\s*:\s*squircle/gi)],
    ["bevel/scoop/notch", n(t, /corner-shape\s*:\s*(bevel|scoop|notch)/gi)],
  ],
  "②單角各自形狀": (t) => [
    ["corner-*-shape(真)", real(t, "corner-(top|bottom)-(left|right)-shape")],
    ["corner-block/inline", real(t, "corner-(block|inline)-(start|end)-shape")],
  ],
  "③任意路徑邊界": (t) => [
    ["shape(函式", n(t, /[^-\w]shape\(/g)],
    ["clip-path(真)", real(t, "clip-path")],
    ["offset-path(真)", real(t, "offset-path")],
  ],
  "④遮罩型邊界": (t) => [
    ["mask-image(真)", real(t, "mask-image")],
    ["border-image(真)", real(t, "border-image")],
    ["paint((Houdini)", n(t, /paint\(/g)],
  ],
};

/* 權重：①②是本維度的核心（全庫 bundle 為 0），③④是同立場的延伸但很常見 */
const W = { "①corner-shape系": 5, "②單角各自形狀": 6, "③任意路徑邊界": 1, "④遮罩型邊界": 1 };

const OPP = (t) => [
  ["🔴border-radius(對照)", real(t, "border-radius")],
  ["🔴polygon((對照)", n(t, /polygon\(/g)],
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
      console.log(`  ${axis.padEnd(22)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    for (const p of ["corner-shape"]) {
      const vs = valueSpread(t, p);
      if (vs.length) console.log(`  ↳ ${p} 的值（${vs.length} 種）：${vs.map(([v, c]) => `${v}×${c}`).slice(0, 8).join(" | ")}`);
      const ss = selectorSpread(t, p);
      if (ss.length) console.log(`  ↳ ${p} 用在 ${ss.length} 個選擇器：${ss.slice(0, 6).join(" | ")}${ss.length > 6 ? " …" : ""}`);
    }
    console.log(`  ${"對照組".padEnd(22)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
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
