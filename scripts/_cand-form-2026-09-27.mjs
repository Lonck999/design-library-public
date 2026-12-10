#!/usr/bin/env node
/* 2026-09-27 表單狀態維度候選驗證
 * G-17 識別度在 CSS 裡／G-20 定義才算／G-7 CSS 必須第一方
 * 用法：node scripts/_cand-form-2026-09-27.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/128.0 Safari/537.36";

async function get(url) {
  const r = await fetch(url, { headers: { "user-agent": UA }, redirect: "follow" });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  return { text: await r.text(), finalUrl: r.url };
}
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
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
    const offsiteList = [];
    for (const h of [...new Set(hrefs)]) {
      if (new URL(h).origin !== origin) offsiteList.push(new URL(h).hostname);
      try { css += "\n" + (await get(h)).text; } catch {}
    }
    const t = mask(css);
    const h = mask(html);

    const state = [
      [":user-invalid", n(t, /:user-invalid/g)],
      [":user-valid", n(t, /:user-valid/g)],
      [":invalid", n(t, /:invalid/g)],
      [":placeholder-shown", n(t, /:placeholder-shown/g)],
      [":read-only", n(t, /:read-only/g)],
      [":checked", n(t, /:checked/g)],
      [":indeterminate", n(t, /:indeterminate/g)],
      [":disabled", n(t, /:disabled/g)],
      [":focus-within", n(t, /:focus-within/g)],
      ["[aria-invalid]", n(t, /aria-invalid/g)],
      ["::file-selector-button", n(t, /::file-selector-button/g)],
      ["accent-color", n(t, /accent-color\s*:/g)],
      ["field-sizing", n(t, /field-sizing\s*:/g)],
      ["progress/meter", n(t, /(^|[\s,{])(progress|meter)\s*[,{:]/g)],
      [":has(", n(t, /:has\(/g)],
    ];
    /* DOM 上真的有幾個表單控制項（G-27：線上要真的渲染，不是只在 CSS 裡） */
    const dom = [
      ["<input>", n(h, /<input[\s>]/g)],
      ["<select>", n(h, /<select[\s>]/g)],
      ["<textarea>", n(h, /<textarea[\s>]/g)],
      ["<fieldset>", n(h, /<fieldset[\s>]/g)],
      ["<label>", n(h, /<label[\s>]/g)],
      ["aria-invalid屬性", n(h, /aria-invalid=/g)],
      ["required屬性", n(h, /\srequired[\s>=]/g)],
    ];
    console.log(`\n${finalUrl}  css=${(css.length / 1024) | 0}KB sheets=${hrefs.length} 外網域=${offsiteList.length ? offsiteList.join(",") : 0}`);
    console.log("   CSS狀態 " + state.map(([k, v]) => `${k}=${v}`).join(" "));
    console.log("   DOM     " + dom.map(([k, v]) => `${k}=${v}`).join(" "));
  } catch (e) {
    console.log(`${url}  ✗ ${e.message}`);
  }
}
