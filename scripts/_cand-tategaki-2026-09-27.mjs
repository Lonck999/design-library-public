#!/usr/bin/env node
/* 2026-09-27 縱書維度候選驗證（G-17：識別度要在 CSS 裡；G-20：定義才算）
 * 用法：node scripts/_cand-tategaki-2026-09-27.mjs <url> [...]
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

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((t) => (t[0].match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
      .map((h) => new URL(h, finalUrl).href);
    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let offsite = 0;
    for (const h of [...new Set(hrefs)]) {
      if (new URL(h).origin !== origin) offsite++;
      try { css += "\n" + (await get(h)).text; } catch {}
    }
    const t = mask(css);
    const cols = [
      ["writing-mode:vertical", n(t, /writing-mode\s*:\s*vertical/g)],
      ["text-orientation", n(t, /text-orientation\s*:/g)],
      ["text-combine-upright", n(t, /text-combine-upright\s*:/g)],
      ["ruby-position", n(t, /ruby-position\s*:/g)],
      ["@page", n(t, /@page/g)],
      ["logical屬性(block/inline)", n(t, /(margin|padding|border|inset)-(block|inline)(-(start|end))?\s*:/g)],
      ["font-feature/palt", n(t, /font-feature-settings|font-palette/g)],
      ["HTML內聯 vertical-rl", n(mask(html), /vertical-rl/g)],
      ["<ruby>標籤", n(html, /<ruby[\s>]/g)],
    ];
    console.log(`\n${finalUrl}  css=${(css.length / 1024) | 0}KB sheets=${hrefs.length} 外網域=${offsite}`);
    console.log("   " + cols.map(([k, v]) => `${k}=${v}`).join("  "));
  } catch (e) {
    console.log(`${url}  ✗ ${e.message}`);
  }
}
