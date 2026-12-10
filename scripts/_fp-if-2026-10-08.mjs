#!/usr/bin/env node
/* 2026-10-08 假陽性驗真：逐一展開候選站的 if() / @function / sibling-index() 原文
 *
 * 🔴 為什麼需要這支（G-20 第六次同型 + note.jp 的 palt 8→2 前例）：
 *    _cand-flow 的計數是 regex，而：
 *      ① `if(` 7 與 `if(style(` 6 在 K 核心裡**重複計數**（後者是前者的子集）
 *      ② `[^-a-z]if\(` 可能命中 @supports 的條件、JS 內聯、或 SCSS 殘留
 *      ③ 命中在「講這個特性的示範碼」裡 ≠ 拿它當設計系統（G-34）
 *    所以要把每一處的**前後文**印出來人工判讀，不能只信數字。
 *
 * 用法：node scripts/_fp-if-2026-10-08.mjs <url> [...]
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

/* 找出包含 pattern 的「整條宣告」，含它所屬的選擇器 */
function context(css, re, label) {
  const hits = [];
  for (const m of css.matchAll(re)) {
    const i = m.index;
    /* 往前找最近的 { 之前的選擇器 */
    const before = css.slice(Math.max(0, i - 600), i);
    const openBrace = before.lastIndexOf("{");
    let sel = "(?)";
    if (openBrace >= 0) {
      const selStart = Math.max(
        before.lastIndexOf("}", openBrace),
        before.lastIndexOf(";", openBrace)
      );
      sel = before.slice(selStart + 1, openBrace).trim().replace(/\s+/g, " ").slice(-90);
    }
    /* 宣告本體：從最近的 ; 或 { 到下一個 ; 或 } */
    const dStart = Math.max(before.lastIndexOf(";"), before.lastIndexOf("{")) + 1;
    const absStart = Math.max(0, i - 600) + dStart;
    const after = css.slice(i, i + 400);
    const endRel = after.search(/[;}]/);
    const decl = css
      .slice(absStart, i + (endRel < 0 ? 300 : endRel))
      .trim().replace(/\s+/g, " ");
    hits.push({ label, sel, decl: decl.slice(0, 220) });
  }
  return hits;
}

for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    /* 🔴 分開保存：inline <style> 與每一支外部 CSS，才看得出特徵集中在哪一支 */
    const sheets = [["(inline <style>)",
      [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n")]];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      try { sheets.push([hh, (await get(hh)).text]); } catch {}
    }

    console.log(`\n${"=".repeat(78)}\n${finalUrl}`);
    let total = 0;
    for (const [name, raw] of sheets) {
      const css = mask(raw);
      const hits = [
        ...context(css, /(?<![-a-z])if\s*\(/gi, "if("),
        ...context(css, /@function\b/gi, "@function"),
        ...context(css, /sibling-(index|count)\s*\(/gi, "sibling-*()"),
        ...context(css, /reading-(flow|order)\s*:/gi, "reading-*"),
      ];
      if (!hits.length) continue;
      const isOff = (() => { try { return new URL(name).origin !== origin; } catch { return false; } })();
      console.log(`\n  ── ${isOff ? "⚠ offsite " : ""}${name.slice(-70)}  (${raw.length} B)`);
      hits.forEach((h, i) => {
        console.log(`   ${String(i + 1).padStart(2)}. [${h.label}] 選擇器: ${h.sel}`);
        console.log(`       宣告: ${h.decl}`);
      });
      total += hits.length;
    }
    console.log(`\n  → 逐一展開後共 ${total} 處（🔴 人工判讀：這是「用」還是「講」？）`);
  } catch (e) {
    console.log(`\n${"=".repeat(78)}\n${url}\n  ✗ ${e.message}`);
  }
}
