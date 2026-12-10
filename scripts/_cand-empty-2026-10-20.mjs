#!/usr/bin/env node
/* 2026-10-20 候選站實測：新維度「容器有沒有內容由 UA 判斷，空的就自己收起來」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   bash scripts/_gap-2026-10-19.sh（65 bundle / 76 capture）W 組：
 *     :empty   bundle=0  capture=398   ← 🔴 真空缺，且 10-19 那輪四個叢集（R/T/X/AA）
 *                                         都實測了，唯獨 W 沒有實測
 *   對照組 line-height 579 / border-radius 633 證明尺沒壞。
 *
 * ── 維度定義（它取代了什麼）──
 *   取代的是元件裡到處都是的「空就別渲染」JS／模板條件：
 *     {items.length > 0 && <ul>…</ul>}   / if (!el.textContent) el.hidden = true
 *   CSS 版本：容器 `:empty { display:none }`、內距只在有內容時給 `:not(:empty)`、
 *   父層看子層空不空 `:has(> x:empty)`，空狀態提示用 `:empty::before{content:…}`。
 *   🔴 這是「留白／分隔線跟著內容有無出現」—— 沒有內容就不該留下一塊空 padding
 *      或一條孤零零的分隔線。
 *
 * ── 與既有 bundle 的分界（G-22）──
 *   form-stateful / R 叢集（:placeholder-shown）問的是 **輸入欄位的值**；
 *   本維度問的是 **一般容器的子節點**（input 永遠沒有子節點，兩者不重疊）。
 *   empty-state 插畫頁（「這裡還沒有資料」大圖）是內容設計，不是本維度。
 *
 * ── 軸 ──
 *   ①收合   `:empty` 規則內含 display:none          🔴 核心
 *   ②條件留白 `:not(:empty)` 規則內含 padding/margin/border/gap  🔴 核心
 *   ③父層感知 `:has(` 內含 `:empty`                  核心
 *   ④空狀態提示 `:empty::before|after` 且有 content  配套
 *
 * ── 排除（❌不算） ──
 *   - 🔴 utility：`.empty\:hidden`（反斜線轉義，G-188 假陽性一）
 *   - 🔴 建置 hash（.awsui_xxx_18582 / .css-abc123 / .svelte-xxx）G-143
 *   - 🔴 第三方套件（WordPress `.components-` / `.wp-block-` / woocommerce / swiper
 *        / slick / select2 / tippy 等）—— G-7 來源污染
 *   - 🔴 只在單一元件（相異「元件根類名」< 3）＝試用
 *   - 🔴 CSS 全 offsite（G-7）／抓不到 CSS 不可報成「沒有」（G-9）
 *
 * 用法：node scripts/_cand-empty-2026-10-20.mjs <url> [...]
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

const THIRD = /\.(components-|wp-block-|woocommerce|wc-block|swiper|slick|select2|tippy|tox-|ql-|mce-|fc-|leaflet|mapboxgl|algolia|DocSearch|aa-|pswp|fancybox|glightbox|cky-|ot-|onetrust|truste|intercom|hs-|mkto)/i;
const HASH = /\.(awsui_|css-[a-z0-9]{5,}|svelte-[a-z0-9]{5,}|framer-|sc-[a-zA-Z]{5,}|jsx-\d|_[a-zA-Z0-9]{5,}_\d)/;
const UTIL = /\\[:\[]/;

/* 🔴 走訪「選擇器{宣告}」並把 @media 等外殼剝掉 —— 用最內層的 {…} 配對 */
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
function rootClass(sel) {
  const m = sel.match(/\.([a-zA-Z][\w-]*)/);
  if (!m) return sel.split(/[\s:>+~]/)[0] || sel;
  return m[1].split(/__|--/)[0];
}

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;
  const origin = new URL(finalUrl).origin;
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
    .map((t) => /href=["']([^"']+)["']/i.exec(t[0])?.[1]).filter(Boolean)
    .map((h) => { try { return new URL(h.replace(/&amp;/g, "&"), finalUrl).href; } catch { return null; } })
    .filter(Boolean);
  r.cssTotal = hrefs.length;
  const first = hrefs.filter((h) => new URL(h).origin === origin);
  r.cssFirstParty = first.length;
  r.cssOffsite = hrefs.length - first.length;
  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n")
    .replace(/<\/?style[^>]*>/gi, "\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;
  r.instrumentOk = r.cssBytes > 2000;

  const all = rules(css);
  r.ruleTotal = all.length;
  const hits = all.filter((x) => /:empty\b/.test(x.sel));
  r.raw = hits.length;
  const util = hits.filter((x) => UTIL.test(x.sel));
  const third = hits.filter((x) => !UTIL.test(x.sel) && THIRD.test(x.sel));
  const hash = hits.filter((x) => !UTIL.test(x.sel) && !THIRD.test(x.sel) && HASH.test(x.sel));
  const own = hits.filter((x) => !UTIL.test(x.sel) && !THIRD.test(x.sel) && !HASH.test(x.sel));
  r.util = util.length; r.third = third.length; r.hash = hash.length; r.own = own.length;

  const ax1 = own.filter((x) => /:empty\b/.test(x.sel.replace(/:not\([^)]*:empty[^)]*\)/g, "")) && /display\s*:\s*none/.test(x.body));
  const ax2 = own.filter((x) => /:not\(\s*:empty\s*\)/.test(x.sel) && /(padding|margin|border|gap)/.test(x.body));
  const ax3 = own.filter((x) => /:has\([^{]*:empty/.test(x.sel));
  const ax4 = own.filter((x) => /:empty::?(before|after)/.test(x.sel) && /content\s*:\s*(?!["']{2}|none)/.test(x.body));
  r.ax = [ax1.length, ax2.length, ax3.length, ax4.length];
  r.spread = r.ax.filter((v) => v > 0).length;
  r.components = new Set(own.map((x) => rootClass(x.sel))).size;
  r.core = ax1.length * 2 + ax2.length * 3 + ax3.length * 3 + ax4.length;
  r.samples = own.slice(0, Number(process.env.N || 6)).map((x) => x.sel.slice(0, 100) + " {" + x.body.trim().slice(0, 60) + "}");
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-empty-2026-10-20.mjs <url> [...]"); process.exit(2); }
const verbose = process.env.V === "1";
const rows = [];
/* 🔴 併發上限 4：第一版用 Promise.all 一次 30 站，24 站回 `fetch failed` ——
 *    那是量測器自己塞爆連線，不是站掛了（G-171）。 */
const queue = [...urls];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) rows.push(await scan(queue.shift()));
}));
for (const r of rows) {
  if (!r.ok) { console.log(`✗ ${r.url}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 10 && r.spread >= 2 && r.components >= 3 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/4 [${r.ax.join(",")}] 元件${r.components}  ` +
    `own=${r.own} util=${r.util} 3rd=${r.third} hash=${r.hash}  ` +
    `rules=${r.ruleTotal} css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) for (const s of r.samples) console.log("      " + s);
}
