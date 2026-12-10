#!/usr/bin/env node
/* 2026-09-27 列印／分頁媒體維度候選驗證
 * G-17：識別度必須在 CSS 裡；G-20：定義才算；G-7：CSS 必須第一方
 * 用法：node scripts/_cand-print-2026-09-27.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/128.0 Safari/537.36";

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return { text: await r.text(), finalUrl: r.url };
}
const mask = (css) => css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const n = (t, re) => (t.match(re) || []).length;

/* 抓出 @media print { ... } 的整個區塊內容（含巢狀大括號配對） */
function printBlocks(t) {
  const out = [];
  const re = /@media[^{]*\bprint\b[^{]*\{/g;
  let m;
  while ((m = re.exec(t))) {
    let i = re.lastIndex, depth = 1;
    while (i < t.length && depth > 0) {
      if (t[i] === "{") depth++;
      else if (t[i] === "}") depth--;
      i++;
    }
    out.push(t.slice(re.lastIndex, i - 1));
  }
  return out;
}

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const links = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)].map((x) => x[0]);
    const hrefs = links
      .map((t) => (t.match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
      .map((h) => new URL(h, finalUrl).href);
    /* media="print" 的獨立樣式表也要算（很多站把列印樣式拆檔） */
    const printSheets = links.filter((t) => /media=["'][^"']*print/i.test(t)).length;

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let offsite = 0;
    for (const h of [...new Set(hrefs)]) {
      if (new URL(h).origin !== origin) offsite++;
      try { css += "\n" + (await get(h)).text; } catch {}
    }
    const t = mask(css);
    const blocks = printBlocks(t);
    const pb = blocks.join("\n");

    const row = [
      ["@media print 區塊", blocks.length],
      ["區塊內規則行", n(pb, /[^{}]+\{[^{}]*\}/g)],
      ["media=print 檔", printSheets],
      ["@page", n(t, /@page/g)],
      ["@page 具名/偽類", n(t, /@page\s*(:[a-z]+|[A-Za-z])/g)],
      ["size:", n(t, /(^|[;{\s])size\s*:\s*(A4|letter|[\d.]+(cm|mm|in))/gi)],
      ["break-*", n(t, /(break-(before|after|inside)|page-break-(before|after|inside))\s*:/g)],
      ["orphans/widows", n(t, /\b(orphans|widows)\s*:/g)],
      ["content:attr(href)", n(t, /content\s*:[^;}]*attr\(\s*href/g)],
      ["print-color-adjust", n(t, /(-webkit-)?print-color-adjust/g)],
      ["counter(page)", n(t, /counter\(\s*pages?\s*\)/g)],
    ];
    console.log(`\n${finalUrl}  css=${(css.length / 1024) | 0}KB sheets=${hrefs.length} 外網域=${offsite}`);
    console.log("   " + row.map(([k, v]) => `${k}=${v}`).join("  "));
  } catch (e) {
    console.log(`${url}  ✗ ${e.message}`);
  }
}
