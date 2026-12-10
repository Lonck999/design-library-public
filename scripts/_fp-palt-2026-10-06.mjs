#!/usr/bin/env node
/* 2026-10-06 假陽性查驗：`font-feature-settings` 的 palt/halt 計數
 *
 * 🔴 起因：_cand-textspace-2026-10-06.mjs 的 ①軸有一項
 *      ["font-feature halt/palt", n(t, /["']?(halt|palt|pwid|hwid)["']?/g)]
 *    **沒有 word boundary** —— 它會命中 `palette`、`asphalt`、`shwid…` 等
 *    任何含這四個字串的字。nintendo.com/jp 報 core=28 全部來自這一項，
 *    在用它下判斷之前必須先知道那 28 個是什麼。
 *
 *    ⚠ 這正是 G-20 的同型假陽性（09-28/09-29/10-02/10-04 四次都是），
 *    而這次是我**自己剛寫的腳本**產生的 —— 腳本的 pattern 是我隨手定的，
 *    輸出的數字看起來跟真的量過一模一樣。
 *
 * 用法：node scripts/_fp-palt-2026-10-06.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "ja,zh-TW,en" },
      redirect: "follow", signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } }).filter(Boolean);
    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      try { css += "\n" + (await get(hh)).text; } catch {}
    }
    const t = mask(css);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);

    /* 寬鬆版（原腳本用的，沒有邊界）*/
    const loose = t.match(/["']?(halt|palt|pwid|hwid)["']?/g) || [];
    /* 嚴格版：必須是被引號包住的 4 字母 OpenType tag */
    const strict = t.match(/["'](halt|palt|pwid|hwid)["']/g) || [];
    /* 真正該算的：出現在 font-feature-settings / font-variant 宣告裡 */
    const inDecl = [...t.matchAll(/font-(?:feature-settings|variant[\w-]*)\s*:\s*([^;}]{0,120})/gi)]
      .filter((m) => /["'](halt|palt|pwid|hwid)["']/.test(m[1]));

    console.log(`  寬鬆(無邊界)=${loose.length}  嚴格(帶引號)=${strict.length}  在宣告裡=${inDecl.length}`);

    /* 寬鬆版多出來的是什麼字 —— 這就是假陽性的本體 */
    const ctx = new Map();
    for (const m of t.matchAll(/[\w-]{0,14}(halt|palt|pwid|hwid)[\w-]{0,14}/g)) {
      const w = m[0];
      if (/^["']?(halt|palt|pwid|hwid)["']?$/.test(w)) continue;
      ctx.set(w, (ctx.get(w) || 0) + 1);
    }
    if (ctx.size) {
      console.log(`  🔴 假陽性來源（${ctx.size} 種）：` +
        [...ctx.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10)
          .map(([w, c]) => `${w}×${c}`).join(" | "));
    } else {
      console.log(`  ✅ 沒有假陽性來源`);
    }
    for (const m of inDecl.slice(0, 6)) {
      console.log(`  ↳ 真宣告：${m[0].replace(/\s+/g, " ").slice(0, 100)}`);
    }
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
  }
}
