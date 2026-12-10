#!/usr/bin/env node
/* 2026-10-02 多維度候選站實測
 * 一次掃多站 × 多維度，印出矩陣，再決定今晚做哪一格。
 *
 * 遵循：
 *   G-7  CSS 必須第一方（offsite 標出來）
 *   G-17 識別度必須在 CSS 裡（不是 canvas / shadow DOM）
 *   G-20 只算「有真正值」的宣告，排除 unset/initial/revert/inherit
 *        —— 09-28、09-29 兩次假陽性都是 all:unset 展開
 *   G-143 網域層級查既有否決判定（本腳本只量，否決查詢在外面做）
 *
 * 用法：node scripts/_cand-2026-10-02.mjs <url> [...]
 *       node scripts/_cand-2026-10-02.mjs --dim carousel <url> [...]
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

/* 把註解塗白（保留行數），避免「文件裡講到這個屬性」被算成實作 */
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

const DIMS = {
  /* A. CSS 原生輪播：導覽控件由溢出內容生成，不是寫出來的 */
  carousel: (t, h) => [
    ["::scroll-marker", n(t, /::scroll-marker(?!-group)/g)],
    ["::scroll-marker-group", n(t, /::scroll-marker-group/g)],
    ["::scroll-button", n(t, /::scroll-button/g)],
    ["scroll-marker-group(真)", real(t, "scroll-marker-group")],
    ["scroll-snap-type(真)", real(t, "scroll-snap-type")],
    ["scroll-snap-align(真)", real(t, "scroll-snap-align")],
    ["scroll-snap-stop(真)", real(t, "scroll-snap-stop")],
    ["target-current", n(t, /:target-current/g)],
    ["anchor-name(真)", real(t, "anchor-name")],
  ],
  /* B. 原生零 JS 展開：高度動畫由瀏覽器算 */
  disclosure: (t, h) => [
    ["::details-content", n(t, /::details-content/g)],
    ["interpolate-size(真)", real(t, "interpolate-size")],
    ["calc-size(", n(t, /calc-size\(/g)],
    ["transition-behavior(真)", real(t, "transition-behavior")],
    ["allow-discrete", n(t, /allow-discrete/g)],
    ["@starting-style", n(t, /@starting-style/g)],
    ["content-visibility(真)", real(t, "content-visibility")],
    ["details\\[open\\]", n(t, /details\[open\]|\[open\]/g)],
    ["<details>在DOM", n(h, /<details[\s>]/g)],
  ],
  /* C. 作用域：邊界由 DOM 子樹決定而非命名約定 */
  scoped: (t, h) => [
    ["@scope", n(t, /@scope/g)],
    ["@scope..to(甜甜圈)", n(t, /@scope[^{]*\bto\b/g)],
    [":scope", n(t, /:scope/g)],
    ["@layer", n(t, /@layer/g)],
    ["@container", n(t, /@container/g)],
    [":has(", n(t, /:has\(/g)],
    ["BEM式命名(對照)", n(t, /__[a-z]+|--[a-z]+(?=[\s,{:])/g)],
  ],
  /* D. 表單狀態：狀態由瀏覽器偽類決定 */
  form: (t, h) => [
    [":user-invalid", n(t, /:user-invalid/g)],
    [":user-valid", n(t, /:user-valid/g)],
    [":invalid", n(t, /:invalid/g)],
    [":placeholder-shown", n(t, /:placeholder-shown/g)],
    [":read-only", n(t, /:read-only/g)],
    [":indeterminate", n(t, /:indeterminate/g)],
    ["::file-selector-button", n(t, /::file-selector-button/g)],
    ["accent-color(真)", real(t, "accent-color")],
    ["field-sizing(真)", real(t, "field-sizing")],
    ["progress|meter規則", n(t, /(^|[\s,{])(progress|meter)\s*[,{:\[]/g)],
    ["🔴aria-invalid(排除式)", n(t, /aria-invalid/g)],
    ["🔴JS類名is-invalid", n(t, /is-invalid|has-error|\.error\b|invalid-feedback/g)],
    ["<input>在DOM", n(h, /<input[\s>]/g)],
  ],
  /* E. 直排：一套座標系 */
  vertical: (t, h) => [
    ["writing-mode(真)", real(t, "writing-mode")],
    ["vertical-rl/lr值", n(t, /vertical-(rl|lr)/g)],
    ["text-orientation(真)", real(t, "text-orientation")],
    ["text-combine-upright(真)", real(t, "text-combine-upright")],
    ["ruby-position(真)", real(t, "ruby-position")],
    ["text-emphasis*(真)", real(t, "text-emphasis(?:-style|-color|-position)?")],
    ["line-break:strict", n(t, /line-break\s*:\s*strict/g)],
    ["logical屬性(真)", real(t, "(?:margin|padding|border|inset)-(?:block|inline)(?:-(?:start|end))?")],
    ["<ruby>在DOM", n(h, /<ruby[\s>]/g)],
  ],
  /* F. 非矩形文字流 */
  shape: (t, h) => [
    ["shape-outside(真)", real(t, "shape-outside")],
    ["shape-margin(真)", real(t, "shape-margin")],
    ["shape-image-threshold", real(t, "shape-image-threshold")],
    ["float(真)", real(t, "float")],
    ["initial-letter(真)", real(t, "initial-letter")],
    ["::first-letter", n(t, /::first-letter/g)],
    ["clip-path(真)", real(t, "clip-path")],
  ],
  /* G. 分頁媒體：頁碼與交叉引用由分頁引擎算 */
  paged: (t, h) => [
    ["@page", n(t, /@page/g)],
    ["@page:left/right", n(t, /@page\s*:\s*(left|right|first|blank)/g)],
    ["@top-center等邊界框", n(t, /@(top|bottom)-(left|center|right)(-corner)?/g)],
    ["string-set(真)", real(t, "string-set")],
    ["target-counter(", n(t, /target-counter\(/g)],
    ["counter-reset(真)", real(t, "counter-reset")],
    ["content:counter(", n(t, /counter\(/g)],
    ["break-*(真)", real(t, "break-(?:before|after|inside)")],
    ["orphans|widows(真)", real(t, "(?:orphans|widows)")],
    ["bleed|marks", n(t, /\bbleed\s*:|\bmarks\s*:/g)],
  ],
};

const argv = process.argv.slice(2);
let dims = Object.keys(DIMS);
const urls = [];
for (let i = 0; i < argv.length; i++) {
  if (argv[i] === "--dim") { dims = argv[++i].split(","); continue; }
  urls.push(argv[i]);
}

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
    for (const h of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(h).origin !== origin;
      try {
        const s = (await get(h)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(h).hostname); offsiteBytes += s.length; }
        else firstPartyBytes += s.length;
      } catch {}
    }
    const t = mask(css), h = mask(html);

    console.log(`\n${"=".repeat(74)}`);
    console.log(`${finalUrl}`);
    console.log(`CSS 第一方 ${(firstPartyBytes / 1024).toFixed(0)}KB / 外站 ${(offsiteBytes / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方"));
    for (const d of dims) {
      const rows = DIMS[d](t, h);
      const total = rows.filter(([k]) => !k.startsWith("🔴")).reduce((a, [, v]) => a + v, 0);
      console.log(`  [${d}] 合計(不含排除式)=${total}`);
      console.log("    " + rows.map(([k, v]) => `${k}=${v}`).join("  "));
    }
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ❌ ${e.message}`);
  }
}
