#!/usr/bin/env node
/* 2026-10-27 overflow-truncated 第 2 份候選（CJK 截斷）—— 複製自 _cand-truncate-2026-10-26.mjs，
 * 多量兩欄：html lang（是不是 CJK 站）、CSS 內 :lang(zh|ja|ko) 規則數、line-break/word-break:keep-all 等 CJK 斷行配套。
 *
 * 原說明：「文字放不下時，由 CSS 決定怎麼收」
 *
 * ── 為什麼問這個維度（資料找出來的）──
 *   bash scripts/_gap-2026-10-26.sh（71 bundle / 82 capture）AK 組：
 *     text-overflow  bundle=4   capture=376   ← 量差 94 倍
 *     line-clamp     bundle=11  capture=130   ← bundle 的 9 處全在 relay-passage 一張卡片
 *   沒有任何 bundle 以「截斷」為主題。三格舊缺口 BACKLOG 09-28／10-04／10-06 已實測封鎖。
 *
 * ── 它取代了什麼 ──
 *   JS 量字數截字（clamp.js / shave / dotdotdot / str.slice(0,40)+'…'）——
 *   那種做法在換字型、換寬度、換語言時全錯，而且把全文從 DOM 拿掉（無障礙與搜尋都讀不到）。
 *
 * ── 軸 ──
 *   A 單行省略   text-overflow: ellipsis                      🔴 核心
 *   B 多行省略   (-webkit-)line-clamp: N（N>1 或 var()）       🔴 核心
 *   C 彈性子項   min-width: 0 / min-inline-size: 0（省略在 flex/grid 裡才會生效）配套
 *   D 不截而斷   overflow-wrap: anywhere|break-word / word-break: break-word（網址、雜湊）配套
 *   E 表格固定   table-layout: fixed                          配套
 *
 * ── 排除 ──
 *   - 🔴 utility：`.truncate` / `.text-truncate` / `.line-clamp-N` / 反斜線轉義（G-188 假陽性一）
 *   - 🔴 第三方：DocSearch / algolia / swiper / onetrust / intercom …
 *   - 🔴 宣告去重（G-191）：同一條 selector+body 只算一次
 *   - 🔴 量測器抓不到 CSS 不可報成「沒有」（G-9）
 *
 * 用法：node scripts/_cand-truncate-2026-10-26.mjs <url> [...]   V=1 印樣本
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

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, " ");
const THIRD = /(DocSearch|algolia|swiper|slick|onetrust|ot-|truste|intercom|hljs|prism|cky-|mkto|hs-|fancybox|select2|choices__|flatpickr|tippy|wp-block-|components-)/i;
const UTIL = /\\[:\[\/]|^\.(truncate|text-truncate|text-ellipsis|ellipsis|line-clamp-[\w-]+|clamp-\d|u-truncate|is-truncated|lines?-\d)\b/i;

/* 攤平：去掉 @media/@supports/@layer/@container 外殼，保留內層規則；巢狀 CSS 只取最內層 */
function rules(css) {
  const out = [];
  const rx = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = rx.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    if (sel.startsWith("@")) continue;
    out.push({ sel, body: m[2] });
  }
  return out;
}
function rootOf(sel) {
  return sel.split(",").map((s) => {
    const m = s.match(/\.([a-zA-Z][\w-]*)/);
    if (m) return "." + m[1].split(/__|--/)[0].replace(/[-_][a-z0-9]{5,8}$/i, "");
    const e = s.trim().match(/^[a-z][a-z0-9-]*|^\[[^\]]+\]|^#[\w-]+/i);
    return e ? e[0] : s.trim().slice(0, 20);
  });
}

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;
  const origin = new URL(finalUrl).origin;
  const host = new URL(finalUrl).hostname.split(".").slice(-2).join(".");
  const links = [...html.matchAll(/<link[^>]+rel=["']?(?:stylesheet|preload)["']?[^>]*>/gi)]
    .filter((t) => /stylesheet|as=["']?style/i.test(t[0]))
    .map((t) => {
      const href = /href=["']([^"']+)["']/i.exec(t[0])?.[1];
      try { return new URL(href.replace(/&amp;/g, "&"), finalUrl).href; } catch { return null; }
    }).filter(Boolean);
  const uniq = [...new Set(links)];
  r.cssTotal = uniq.length;
  /* 第一方＝同網域或同主網域的 CDN（static.x.com、x-cdn） */
  const first = uniq.filter((h) => { const u = new URL(h); return u.origin === origin || u.hostname.endsWith(host) || /cdn|static|assets/.test(u.hostname); });
  r.cssFirstParty = first.length;
  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n").replace(/<\/?style[^>]*>/gi, "\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;
  r.instrumentOk = css.length > 2000;
  const seen = new Set();
  const all = rules(css).filter((x) => { const k = x.sel + "{" + x.body.replace(/\s+/g, ""); if (seen.has(k)) return false; seen.add(k); return true; });
  r.util = all.filter((x) => UTIL.test(x.sel) && /text-overflow|line-clamp/.test(x.body)).length;
  const own = all.filter((x) => !UTIL.test(x.sel) && !THIRD.test(x.sel));
  const A = own.filter((x) => /text-overflow\s*:\s*ellipsis/.test(x.body));
  const B = own.filter((x) => /line-clamp\s*:\s*(var\(|[2-9]|\d\d)/.test(x.body));
  const C = own.filter((x) => /min-(width|inline-size)\s*:\s*0(px)?\s*(;|$|!)/.test(x.body));
  const D = own.filter((x) => /overflow-wrap\s*:\s*(anywhere|break-word)|word-break\s*:\s*break-word|word-wrap\s*:\s*break-word/.test(x.body));
  const E = own.filter((x) => /table-layout\s*:\s*fixed/.test(x.body));
  r.ax = [A.length, B.length, C.length, D.length, E.length];
  r.spread = r.ax.filter((v) => v > 0).length;
  r.components = new Set([...A, ...B].flatMap((x) => rootOf(x.sel))).size;
  r.core = A.length + B.length * 2 + Math.min(C.length, 10) + Math.min(D.length, 5) + E.length;
  r.samples = [...B, ...A].slice(0, Number(process.env.N || 10)).map((x) => x.sel.slice(0, 80) + " {" + x.body.trim().replace(/\s+/g, " ").slice(0, 90) + "}");
  r.htmlLang = (/<html[^>]*\blang=["']?([\w-]+)/i.exec(html) || [])[1] || "?";
  r.cjkText = (html.replace(/<[^>]+>/g,"").match(/[\u3040-\u30ff\u4e00-\u9fff]/g) || []).length;
  r.langRules = own.filter((x) => /:lang\((zh|ja|ko)/i.test(x.sel)).length;
  r.cjkBreak = own.filter((x) => /line-break\s*:\s*(strict|loose|anywhere)|word-break\s*:\s*keep-all|text-wrap\s*:\s*pretty|font-feature-settings[^;]*palt|text-spacing-trim/.test(x.body)).length;
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-cjk-truncate-2026-10-27.mjs <url> [...]"); process.exit(2); }
const verbose = process.env.V === "1";
const rows = [];
const queue = [...urls];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) rows.push(await scan(queue.shift()));
}));
rows.sort((a, b) => (b.core || -1) - (a.core || -1));
for (const r of rows) {
  if (!r.ok) { console.log(`✗ ${r.url}  ${r.err}`); continue; }
  console.log(
    `${r.ax[0] >= 3 && r.ax[1] >= 2 && r.components >= 5 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/5 [${r.ax.join(",")}] 元件${r.components} util=${r.util} ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    ` lang=${r.htmlLang} cjk字=${r.cjkText} :lang=${r.langRules} cjk斷行=${r.cjkBreak}` + (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) for (const s of r.samples) console.log("      " + s);
}
