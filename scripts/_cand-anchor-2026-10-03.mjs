#!/usr/bin/env node
/* 2026-10-03 候選站實測：anchored-overlay 與 ua-generated-ui 兩個配額缺口
 *
 * 沿用 _cand-2026-10-02.mjs 的判準（G-7 第一方 / G-17 識別度在 CSS / G-20 排除 unset）
 * 新增兩個維度：
 *   anchor —— 錨定定位是否真的在用（不只宣告 anchor-name，要有消費端）
 *   uagen  —— 控件由 UA 生成（scroll-button/marker、details-content、interpolate-size）
 *
 * 🔴 排除式訊號（開頭 🔴）不計入合計：它們在的話代表「用 JS 定位」，是反訊號。
 *
 * 用法：node scripts/_cand-anchor-2026-10-03.mjs <url> [...]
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
  anchor: (t, h) => [
    ["anchor-name(真)", real(t, "anchor-name")],
    ["position-anchor(真)", real(t, "position-anchor")],
    ["position-area(真)", real(t, "position-area")],
    ["@position-try", n(t, /@position-try/g)],
    ["position-try(真)", real(t, "position-try(?:-fallbacks|-order)?")],
    ["anchor()用法", n(t, /\banchor\(/g)],
    ["anchor-size()", n(t, /anchor-size\(/g)],
    ["top-layer:popover屬性", n(h, /\spopover(?:=|\s|>)/g)],
    ["::backdrop", n(t, /::backdrop/g)],
    ["dialog規則", n(t, /(^|[\s,{])dialog\s*[,{:\[]/g)],
    ["overlay(真)", real(t, "overlay")],
    ["🔴z-index(真)", real(t, "z-index")],
    ["🔴JS定位庫", n(h, /floating-ui|popper|tippy|@popperjs/gi)],
  ],
  uagen: (t, h) => [
    ["::scroll-button", n(t, /::scroll-button/g)],
    ["::scroll-marker", n(t, /::scroll-marker(?!-group)/g)],
    ["::scroll-marker-group(真)", real(t, "scroll-marker-group")],
    ["::details-content", n(t, /::details-content/g)],
    ["interpolate-size(真)", real(t, "interpolate-size")],
    ["calc-size(", n(t, /calc-size\(/g)],
    [":target-current", n(t, /:target-current/g)],
    ["scroll-target-group(真)", real(t, "scroll-target-group")],
    ["@container scroll-state", n(t, /scroll-state\s*\(/g)],
    ["field-sizing(真)", real(t, "field-sizing")],
    ["color-scheme(真)", real(t, "color-scheme")],
    ["light-dark(", n(t, /light-dark\(/g)],
    ["@supports", n(t, /@supports/g)],
    ["<details>在DOM", n(h, /<details[\s>]/g)],
  ],
};

const urls = process.argv.slice(2);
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
    let fp = css.length, off = 0;
    const offsite = [];
    for (const h of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(h).origin !== origin;
      try {
        const s = (await get(h)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(h).hostname); off += s.length; }
        else fp += s.length;
      } catch {}
    }
    const t = mask(css), h = mask(html);
    console.log(`\n${"=".repeat(74)}`);
    console.log(finalUrl);
    console.log(`CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方"));
    for (const d of Object.keys(DIMS)) {
      const rows = DIMS[d](t, h);
      const total = rows.filter(([k]) => !k.startsWith("🔴")).reduce((a, [, v]) => a + v, 0);
      console.log(`  [${d}] 合計(不含排除式)=${total}`);
      console.log("    " + rows.map(([k, v]) => `${k}=${v}`).join("  "));
    }
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ❌ ${e.message}`);
  }
}
