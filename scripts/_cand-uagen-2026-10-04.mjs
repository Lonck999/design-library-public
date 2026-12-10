#!/usr/bin/env node
/* 2026-10-04 `ua-generated-ui` 第 2 份候選站實測
 *
 * 為什麼只掃這一格（status.mjs --quota 三格缺 1，另兩格不是「還沒找」）：
 *   form-stateful     → BACKLOG.md 2026-09-28 已實測 8 個 classless 框架，
 *                       picocss 用作者手設 aria-invalid ＝ 定義明文排除，誠實留缺
 *   vertical-writing  → 2026-09-28 實測 30 個日文站，只有 iwanami 真的渲染（已收）
 *   ua-generated-ui   → 10-02 只掃 26 站取了第 1 名 utilitybend，這格是真的還沒找完
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-17  識別度必須在 CSS 裡
 *   G-20  只算「有真正值」的宣告，排除 unset/initial/revert/inherit
 *         —— 09-28／09-29／10-02 三次假陽性都是 all:unset 展開
 *   G-143 網域層級否決查詢（本腳本只量，否決查詢用 check_prior_verdict.py）
 *
 * 用法：node scripts/_cand-uagen-2026-10-04.mjs <url> [...]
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

/* 把 CSS 註解塗白（保留行數），避免「文件裡講到這個屬性」被算成實作 */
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

/* 六個機制 ＝ utilitybend 那份的六條主張，逐條量同一把尺 */
const MECH = {
  "①控件由溢出生成": (t, h) => [
    ["::scroll-button", n(t, /::scroll-button/g)],
    ["::scroll-marker", n(t, /::scroll-marker(?!-group)/g)],
    ["::scroll-marker-group", n(t, /::scroll-marker-group/g)],
    ["scroll-marker-group(真)", real(t, "scroll-marker-group")],
  ],
  "②浮層位置由錨定算": (t, h) => [
    ["anchor-name(真)", real(t, "anchor-name")],
    ["position-anchor(真)", real(t, "position-anchor")],
    ["anchor(", n(t, /\banchor\(/g)],
    ["position-area(真)", real(t, "position-area")],
    ["position-try", n(t, /position-try/g)],
  ],
  "③章節由:target-current": (t, h) => [
    [":target-current", n(t, /:target-current/g)],
    ["scroll-target-group(真)", real(t, "scroll-target-group")],
  ],
  "④高度由interpolate-size": (t, h) => [
    ["::details-content", n(t, /::details-content/g)],
    ["interpolate-size(真)", real(t, "interpolate-size")],
    ["calc-size(", n(t, /calc-size\(/g)],
    ["@starting-style", n(t, /@starting-style/g)],
    ["allow-discrete", n(t, /allow-discrete/g)],
  ],
  "⑤捲動狀態由scroll-state": (t, h) => [
    ["scroll-state(", n(t, /scroll-state\(/g)],
    ["container-type:scroll-state", n(t, /container-type\s*:\s*scroll-state/g)],
    ["stuck:|snapped:|scrollable:", n(t, /\b(stuck|snapped|scrollable)\s*:/g)],
  ],
  "⑥淺深由color-scheme": (t, h) => [
    ["color-scheme(真)", real(t, "color-scheme")],
    ["light-dark(", n(t, /light-dark\(/g)],
    ["🔴prefers-color-scheme(對照)", n(t, /prefers-color-scheme/g)],
  ],
};

/* 排除式訊號：命中代表「狀態被搬到 JS / class 上」，與本分類立場相反 */
const AGAINST = (t, h) => [
  ["🔴JS類名is-active等", n(t, /\.is-(?:active|open|stuck|selected)\b|\.active\b|\.open\b/g)],
  ["🔴IntersectionObserver", n(h + t, /IntersectionObserver/g)],
  ["🔴addEventListener'scroll'", n(h + t, /addEventListener\(\s*["']scroll["']/g)],
];

const urls = process.argv.slice(2);
const rank = [];

for (const url of urls) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((t) => (t[0].match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let firstPartyBytes = css.length, offsiteBytes = 0;
    const offsite = [];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(hh).origin !== origin;
      try {
        const s = (await get(hh)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(hh).hostname); offsiteBytes += s.length; }
        else firstPartyBytes += s.length;
      } catch {}
    }
    const t = mask(css), h = mask(html);

    console.log(`\n${"=".repeat(74)}`);
    console.log(finalUrl);
    console.log(
      `CSS 第一方 ${(firstPartyBytes / 1024).toFixed(0)}KB / 外站 ${(offsiteBytes / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let total = 0, mechHit = 0;
    for (const [name, fn] of Object.entries(MECH)) {
      const rows = fn(t, h);
      const sub = rows.filter(([k]) => !k.startsWith("🔴")).reduce((a, [, v]) => a + v, 0);
      total += sub;
      if (sub > 0) mechHit++;
      console.log(`  ${name} = ${sub}`);
      console.log("    " + rows.map(([k, v]) => `${k}=${v}`).join("  "));
    }
    console.log("  " + AGAINST(t, h).map(([k, v]) => `${k}=${v}`).join("  "));
    console.log(`  >>> 合計=${total}  命中機制數=${mechHit}/6  第一方=${offsite.length === 0}`);
    rank.push({ url: finalUrl, total, mechHit, firstParty: offsite.length === 0, kb: (firstPartyBytes / 1024).toFixed(0) });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ❌ ${e.message}`);
    rank.push({ url, total: -1, mechHit: -1, firstParty: false, kb: "0", error: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（命中機制數優先，再看合計）`);
rank
  .sort((a, b) => b.mechHit - a.mechHit || b.total - a.total)
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. 機制${r.mechHit}/6 合計${String(r.total).padStart(4)} ` +
      `${r.firstParty ? "✅第一方" : "⚠有外站"} ${r.kb}KB  ${r.url}${r.error ? "  ❌" + r.error : ""}`
    )
  );
