#!/usr/bin/env node
/* 2026-10-24 候選站實測：新維度「同一份 HTML 換成紙張時重新排版」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   bash scripts/_gap-2026-10-22.sh（69 bundle / 80 capture）AH 組：
 *     @media print   bundle=3  capture=779   ← 量差 260 倍
 *   _gap 把它標成「不是缺口」只因為門檻是 bundle<=2；實際 3 處全在
 *   typeset-flow(1) / latex-manuscript(2)，而且兩份都是「排版 bundle 附帶一段列印」，
 *   沒有任何一份把「列印」當主題。KNOWN-ISSUES 09-30 也點名過「print 沒有任何關卡在看」。
 *   三格舊缺口（vertical-writing / metric-derived-spacing / cjk-line-breaking）
 *   BACKLOG 09-28／10-04／10-06 已實測封鎖。
 *
 * ── 維度定義（它取代了什麼）──
 *   取代的是「另做一個列印版頁面」（?print=1、/print/ 路由、PDF 匯出按鈕）
 *   與 window.print() 前用 JS 把側欄藏起來。
 *   CSS 版本：同一份 DOM 在 @media print 下重新決定 ——
 *     ① 哪些是螢幕專屬（nav／按鈕／表單／影片 → display:none）
 *     ② 超連結在紙上失效 → a[href]::after { content: attr(href) } 把 URL 印出來
 *     ③ 分頁點由誰決定 → break-inside:avoid / break-after / orphans / widows
 *     ④ 紙張本身 → @page { size; margin }
 *     ⑤ 墨水 → 底色拿掉、文字轉黑、print-color-adjust 指定哪些色塊一定要印
 *
 * ── 軸（只計 @media print 區塊內 ＋ media=print 的整支 CSS）──
 *   A 藏螢幕專屬      display:none                         🔴 核心
 *   B 連結印網址      ::after|::before 含 attr(href|title)  🔴 核心
 *   C 分頁控制        break-* / page-break-* / orphans / widows  🔴 核心
 *   D 紙張            @page（全檔，不限區塊）               配套
 *   E 墨水            print-color-adjust / color:#000 / background:none|transparent|#fff  配套
 *
 * ── 排除（❌不算）──
 *   - 🔴 utility：`.print\:hidden`（反斜線轉義，G-188 假陽性一）
 *   - 🔴 第三方：Bootstrap `.d-print-*`、highlight/prism、cookie 套件
 *   - 🔴 「通殺」規則：`* { … }` 一條就算元件 1 個 —— 元件數 < 3 ＝ 只有 reset（H5BP 樣板）
 *   - 🔴 CSS 全 offsite（G-7）／抓不到 CSS 不可報成「沒有」（G-9）
 *
 * 用法：node scripts/_cand-print-2026-10-24.mjs <url> [...]   V=1 印樣本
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
const THIRD = /\.(d-print-|hljs|token\.|prism|cky-|ot-|onetrust|truste|intercom|hs-|mkto|swiper|slick|fancybox|wp-block-|components-|DocSearch|algolia)/i;
const UTIL = /\\[:\[]/;

/* 抽出所有 @media … print … { } 區塊的內容（括號配對，可跨巢狀） */
function printBlocks(css) {
  const out = [];
  const rx = /@media[^{]*\bprint\b[^{]*\{/gi;
  let m;
  while ((m = rx.exec(css))) {
    const head = m[0];
    if (/not\s+print/i.test(head)) continue;
    let i = rx.lastIndex, depth = 1;
    while (i < css.length && depth) { if (css[i] === "{") depth++; else if (css[i] === "}") depth--; i++; }
    out.push(css.slice(rx.lastIndex, i - 1));
    rx.lastIndex = i;
  }
  return out;
}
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
    if (m) return "." + m[1].split(/__|--/)[0];
    const e = s.trim().match(/^[a-z][a-z0-9-]*|^\*|^\[[^\]]+\]|^#[\w-]+/i);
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
  const links = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)].map((t) => {
    const href = /href=["']([^"']+)["']/i.exec(t[0])?.[1];
    const media = /media=["']([^"']+)["']/i.exec(t[0])?.[1] || "";
    /* 🔴 非同步載 CSS 的技巧：media="print" onload="this.media='all'" ——
     *    那是一般樣式表偽裝成列印（2026-10-24 nature.com 因此報 own=2136），不算列印 */
    const swap = /onload=["'][^"']*this\.media/i.test(t[0]);
    try { return { href: new URL(href.replace(/&amp;/g, "&"), finalUrl).href, media: swap ? "all" : media }; } catch { return null; }
  }).filter(Boolean);
  r.cssTotal = links.length;
  const first = links.filter((l) => new URL(l.href).origin === origin);
  r.cssFirstParty = first.length;
  let screenCss = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n").replace(/<\/?style[^>]*>/gi, "\n");
  let printCss = "";
  r.printLinks = 0;
  for (const l of first.slice(0, 16)) {
    try {
      const t = (await get(l.href, 15000)).text;
      if (/^\s*print\s*$/i.test(l.media)) { printCss += "\n" + t; r.printLinks++; }
      else screenCss += "\n" + t;
    } catch { /* 單支失敗不致命 */ }
  }
  screenCss = mask(screenCss); printCss = mask(printCss);
  r.cssBytes = screenCss.length + printCss.length;
  r.instrumentOk = r.cssBytes > 2000;
  const blocks = printBlocks(screenCss);
  r.mediaPrint = blocks.length;
  const body = blocks.join("\n") + "\n" + printCss;
  const all = rules(body);
  const nonUtil = all.filter((x) => !UTIL.test(x.sel) && !THIRD.test(x.sel));
  /* 🔴 H5BP／Bootstrap 3 列印樣板（2026-10-24 實測：canada.ca / nice / plato 三站逐字相同）——
   *    a[href]:after attr(href)、orphans:3;widows:3、thead table-header-group 全是樣板，
   *    不扣掉的話 B、C 兩軸幾乎每站都會「命中」（G-20：預設值／樣板不算用了它）。 */
  const norm = (s) => s.replace(/\s+/g, "").split(",").sort().join(",");
  const BOILER = new Set([
    "a,a:visited", "a[href]:after", "abbr[title]:after",
    ".ira:after,a[href^=\"#\"]:after,a[href^=\"javascript:\"]:after",
    "a[href^=\"#\"]:after,a[href^=\"javascript:\"]:after",
    "blockquote,pre", "thead", "img,tr", "img", "h2,h3,p", "h2,h3",
    "*", "*,:after,:before", "*,::after,::before", ":after,:before,*",
    ".visible-print", ".hidden-print", "table.visible-print", "tr.visible-print",
    "td.visible-print,th.visible-print", ".visible-print-block", ".visible-print-inline",
    ".visible-print-inline-block", ".navbar", ".btn>.caret,.dropup>.btn>.caret", ".label",
    ".table", ".tabletd,.tableth", ".table-borderedtd,.table-borderedth", "select", "p",
  ].map(norm));
  const own = nonUtil.filter((x) => !BOILER.has(norm(x.sel)));
  r.boiler = nonUtil.length - own.length;
  r.util = all.filter((x) => UTIL.test(x.sel)).length;
  r.third = all.filter((x) => !UTIL.test(x.sel) && THIRD.test(x.sel)).length;
  r.own = own.length;

  const A = own.filter((x) => /display\s*:\s*none/.test(x.body));
  const B = own.filter((x) => /::?(after|before)/.test(x.sel) && /attr\(\s*(href|title|data-)/.test(x.body));
  const C = own.filter((x) => /(break-(inside|before|after)|page-break-|orphans|widows)\s*:/.test(x.body));
  const D = (screenCss + printCss).match(/@page\b/g)?.length || 0;
  const E = own.filter((x) => /(print-color-adjust|color-adjust)\s*:|(^|;|\s)color\s*:\s*(#000\b|#000000|black)|background(-color)?\s*:\s*(none|transparent|#fff\b|#ffffff|white)/i.test(x.body));
  r.ax = [A.length, B.length, C.length, D, E.length];
  r.spread = r.ax.filter((v) => v > 0).length;
  const roots = new Set(own.flatMap((x) => rootOf(x.sel)));
  r.components = roots.size;
  r.core = A.length + B.length * 3 + C.length * 2 + D + E.length;
  r.samples = own.slice(0, Number(process.env.N || 8)).map((x) => x.sel.slice(0, 90) + " {" + x.body.trim().replace(/\s+/g, " ").slice(0, 70) + "}");
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-print-2026-10-24.mjs <url> [...]"); process.exit(2); }
const verbose = process.env.V === "1";
const rows = [];
/* 併發上限 4（G-171：一次全開會自己塞爆連線） */
const queue = [...urls];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) rows.push(await scan(queue.shift()));
}));
for (const r of rows) {
  if (!r.ok) { console.log(`✗ ${r.url}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 15 && r.spread >= 3 && r.components >= 5 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/5 [${r.ax.join(",")}] 元件${r.components}  ` +
    `own=${r.own} boiler=${r.boiler} util=${r.util} 3rd=${r.third} @mp=${r.mediaPrint} printLink=${r.printLinks} ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) for (const s of r.samples) console.log("      " + s);
}
