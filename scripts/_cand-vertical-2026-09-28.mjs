#!/usr/bin/env node
/* 2026-09-28 東亞直排／縱書排版維度 —— 候選站實測
 * G-17 識別度在 CSS 裡／G-20 只認「真的寫了」不認 all:unset 展開／
 * G-7  CSS 必須第一方／G-27 線上要真的渲染
 * 用法：node scripts/_cand-vertical-2026-09-28.mjs <url> [...]
 *
 * 🔴 關鍵與前幾批不同之處：過濾 `all: unset` 展開。
 *    captures 側「16 站有 text-orientation」全部是假陽性 ——
 *    值是 `unset` 且與 writing-mode/ruby-position 成固定比例出現。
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
/* 只算「有真正值」的宣告，排除 unset / initial / revert（all: unset 展開的特徵） */
const real = (t, prop) => {
  const re = new RegExp(`${prop}\\s*:\\s*([^;}!]+)`, "gi");
  let n = 0;
  for (const m of t.matchAll(re)) {
    const v = m[1].trim().toLowerCase();
    if (v === "unset" || v === "initial" || v === "revert" || v === "inherit") continue;
    n++;
  }
  return n;
};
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
    const offsite = [];
    let bytes = css.length;
    for (const h of [...new Set(hrefs)]) {
      if (new URL(h).origin !== origin) offsite.push(new URL(h).hostname);
      try { const s = (await get(h)).text; css += "\n" + s; bytes += s.length; } catch {}
    }
    const t = mask(css);
    const h = mask(html);

    const vert = [
      ["writing-mode(真值)", real(t, "writing-mode")],
      ["text-orientation(真值)", real(t, "text-orientation")],
      ["text-combine-upright(真值)", real(t, "text-combine-upright")],
      ["ruby-position(真值)", real(t, "ruby-position")],
      ["ruby-align(真值)", real(t, "ruby-align")],
      ["text-emphasis*(真值)", real(t, "text-emphasis(-style|-color|-position)?")],
      ["hanging-punctuation", real(t, "hanging-punctuation")],
      ["text-autospace", real(t, "text-autospace")],
      ["line-break", real(t, "line-break")],
      ["font-feature-settings", real(t, "font-feature-settings")],
      ["text-underline-position", real(t, "text-underline-position")],
      ["logical屬性(inline/block)", n(t, /(margin|padding|border|inset)-(inline|block)(-(start|end))?\s*:/g)],
      ["tate-chu-yoko類 class", n(t, /tcy|tate|vertical-rl|yoko|kuten/gi)],
    ];
    /* DOM：線上真的渲染出東亞排版的結構了嗎 */
    const dom = [
      ["<ruby>", n(h, /<ruby[\s>]/g)],
      ["<rt>", n(h, /<rt[\s>]/g)],
      ["<rp>", n(h, /<rp[\s>]/g)],
      ["writing-mode inline style", n(h, /writing-mode/g)],
      ["lang=ja/zh", n(h, /lang=["']?(ja|zh)/gi)],
      ["CJK 字元數", (html.match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length],
    ];
    const score = vert.slice(0, 7).reduce((a, [, v]) => a + v, 0);
    console.log(`\n### ${url}`);
    console.log(`最終 URL: ${finalUrl}`);
    console.log(`CSS ${(bytes / 1024).toFixed(1)}KB / ${hrefs.length} 個 link / 外網域: ${offsite.length ? [...new Set(offsite)].join(",") : "無"}`);
    console.log(`直排核心訊號總分(前7項): ${score}`);
    console.log("  " + vert.map(([k, v]) => `${k}=${v}`).join("  "));
    console.log("  " + dom.map(([k, v]) => `${k}=${v}`).join("  "));
  } catch (e) {
    console.log(`\n### ${url}\n  ✗ ${e.message}`);
  }
}
