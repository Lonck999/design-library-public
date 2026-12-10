#!/usr/bin/env node
/* 2026-10-08 假陽性驗真：逐一展開相對色語法（relative color）的原文
 *
 * 🔴 為什麼需要這支（G-20 第七次同型；note.jp palt 8→2 前例）：
 *    _cand-cssfn 的 J 核心是 regex 相加，而：
 *      ① 🔴 `(rgb|hsl|hwb|lab|lch|color)\(from` 會在 `oklch(from` 裡
 *         命中子字串 `lch(from` —— 於是**同一處被算兩次**，J=20 實際上可能是 10
 *      ② 相對色可能只出現在一個元件（＝試用，不是設計系統）
 *      ③ 可能全部是同一個 token 的衍生（＝一個色階，不是一套方法）
 *    所以要把每一處的選擇器與宣告印出來，看它是不是「當系統在用」。
 *
 * 用法：node scripts/_fp-relcolor-2026-10-08.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "en,zh-TW" },
      redirect: "follow", signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

/* 🔴 用「不是字母也不是連字號」當左界，一次就把 oklch 與 lch 分開 */
const REL = /(?<![-a-z])(oklch|oklab|rgb|rgba|hsl|hsla|hwb|lab|lch|color)\s*\(\s*from\s+([^)]{0,80})/gi;

function hits(css) {
  const out = [];
  for (const m of css.matchAll(REL)) {
    const i = m.index;
    const before = css.slice(Math.max(0, i - 700), i);
    const openBrace = before.lastIndexOf("{");
    let sel = "(?)";
    if (openBrace >= 0) {
      const selStart = Math.max(before.lastIndexOf("}", openBrace), before.lastIndexOf(";", openBrace));
      sel = before.slice(selStart + 1, openBrace).trim().replace(/\s+/g, " ").slice(-80);
    }
    const dStart = Math.max(before.lastIndexOf(";"), before.lastIndexOf("{")) + 1;
    const absStart = Math.max(0, i - 700) + dStart;
    const after = css.slice(i, i + 300);
    const endRel = after.search(/[;}]/);
    const decl = css.slice(absStart, i + (endRel < 0 ? 200 : endRel)).trim().replace(/\s+/g, " ");
    out.push({ fn: m[1].toLowerCase(), base: m[2].trim().slice(0, 50), sel, decl: decl.slice(0, 200) });
  }
  return out;
}

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    const sheets = [["(inline <style>)",
      [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n")]];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      try { sheets.push([hh, (await get(hh)).text]); } catch {}
    }

    console.log(`\n${"=".repeat(78)}\n${finalUrl}`);
    let total = 0;
    const fnTally = {}, selSet = new Set(), propTally = {};
    for (const [name, raw] of sheets) {
      const h = hits(mask(raw));
      if (!h.length) continue;
      const isOff = (() => { try { return new URL(name).origin !== origin; } catch { return false; } })();
      console.log(`\n  ── ${isOff ? "⚠ offsite " : ""}${name.slice(-70)}  (${raw.length} B)`);
      h.forEach((x, i) => {
        console.log(`   ${String(i + 1).padStart(2)}. ${x.fn}(from ${x.base})`);
        console.log(`       選擇器: ${x.sel}`);
        console.log(`       宣告  : ${x.decl}`);
        fnTally[x.fn] = (fnTally[x.fn] || 0) + 1;
        selSet.add(x.sel);
        const p = (x.decl.match(/^([-\w]+)\s*:/) || [])[1] || "(?)";
        propTally[p] = (propTally[p] || 0) + 1;
      });
      total += h.length;
    }
    console.log(`\n  → 去重後共 ${total} 處（🔴 這是真數字，不是 regex 相加）`);
    console.log(`     函式分佈: ${Object.entries(fnTally).map(([k, v]) => `${k}=${v}`).join("  ") || "—"}`);
    console.log(`     不同選擇器: ${selSet.size} 個  ← 🔴 只有 1~2 個 ＝ 試用，不是設計系統`);
    console.log(`     寫在哪些屬性: ${Object.entries(propTally).map(([k, v]) => `${k}=${v}`).join("  ") || "—"}`);
  } catch (e) {
    console.log(`\n${"=".repeat(78)}\n${url}\n  ✗ ${e.message}`);
  }
}
