#!/usr/bin/env node
/* 2026-10-30 修訂版（承 10-29）：① jsdelivr/unpkg 上的 npm 套件 CSS 算第一方 ② F 軸改看「值」不看名字 ③ 新增 G（原生 progress/meter 偽元素）H（行內 width/inline-size 百分比的兄弟群＝堆疊）
 * 2026-10-29 候選站實測：新維度「一個數值直接畫成圖形」（value-drawn）
 *
 * ── 為什麼問這個維度（資料找出來的）──
 *   bash scripts/_gap-2026-10-29.sh（74 bundle / 85 capture）AT 組：
 *     conic-gradient(  bundle=0  capture=53
 *   capture 側逐條展開（daisy-anchor .radial-progress、beercss progress.circle 用 attr(value type(<number>))、
 *   vercel donut calc(var(--donut-value)*1%)、antd float-btn progress、chain-brake 透明棋盤）——
 *   共同形狀是「一個數字（自訂屬性或 attr）直接決定圖形的幾何」。
 *
 * ── 它取代了什麼 ──
 *   為了畫進度環／甜甜圈／長條／量表去載 SVG 手算 stroke-dasharray、canvas 或圖表 JS 套件。
 *
 * ── 軸 ──
 *   A 角度由值決定  conic-gradient( 停駐點含 var()/attr()                         核心
 *   B 長度由值決定  height/width/inset/translate… = calc(var(--value|size|percent…) * …)   核心
 *   C 值可補間      @property 註冊 <percentage>|<number>|<angle>|<integer>       配套
 *   D 值從 DOM 來   attr(… type(<number>))                                        配套
 *   E 圖樣          repeating-conic/linear-gradient（透明棋盤、斜紋）            對照
 *
 * ── 排除 ── 同 _cand-truncate：utility（反斜線轉義）、第三方、宣告去重（G-191）、抓不到 CSS 不報 0（G-9）
 *
 * 用法：node scripts/_cand-valuedraw-2026-10-30.mjs <url> [...]   V=1 印樣本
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
  const first = uniq.filter((h) => { const u = new URL(h); return u.origin === origin || u.hostname.endsWith(host) || /cdn|static|assets|jsdelivr|unpkg/.test(u.hostname); });
  r.cssFirstParty = first.length;
  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n").replace(/<\/?style[^>]*>/gi, "\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { }
  }
  css = mask(css);
  r.cssBytes = css.length;
  r.instrumentOk = css.length > 2000;
  r.props = [...new Set([...css.matchAll(/@property\s+(--[\w-]+)\s*\{[^}]*syntax\s*:\s*["']<(percentage|number|angle|integer|length-percentage)>/g)].map((m) => m[1]))];
  const seen = new Set();
  const all = rules(css).filter((x) => { const k = x.sel + "{" + x.body.replace(/\s+/g, ""); if (seen.has(k)) return false; seen.add(k); return true; });
  r.util = all.filter((x) => UTIL.test(x.sel) && /conic-gradient|calc\(var/.test(x.body)).length;
  const own = all.filter((x) => !UTIL.test(x.sel) && !THIRD.test(x.sel));
  const A = own.filter((x) => /(?<!repeating-)conic-gradient\([^;]*(var\(|attr\()/.test(x.body));
  const B = own.filter((x) => /(^|[;\s])(height|width|inline-size|block-size|inset(-[a-z-]+)?|left|right|top|bottom|translate|scale|flex-basis)\s*:[^;]*calc\(\s*var\(--[\w-]*(value|percent|pct|progress|val\b|amount|score|level|ratio|data|fill|filled|completion|usage)[\w-]*\)\s*\*/i.test(x.body));
  const C = r.props;
  const D = own.filter((x) => /attr\([^)]*type\(<(number|percentage|integer)>/.test(x.body));
  const E = own.filter((x) => /repeating-(conic|linear)-gradient\(/.test(x.body));
  /* F：HTML 行內 style 給數值自訂屬性（值從資料來的直接證據）；排除 --size/--space/--gap 這類 token */
  const F = [...html.matchAll(/style=["'][^"']*?(--[\w-]+)\s*:\s*(-?[\d.]+)(%|deg|turn)?\s*[;"']/g)].filter((m) => !/space|gap|radius|font|delay|duration|index|^--i$/.test(m[1]) && (m[3] || (Number(m[2]) > 0 && Number(m[2]) <= 1 && m[2].includes(".")) )).map((m) => m[1]);
  const G = own.filter((x) => /::-webkit-(progress|meter)-|::-moz-(progress|meter)-bar|(^|[\s,>])(progress|meter)\b/.test(x.sel));
  const H = [...html.matchAll(/style=["'][^"']*?(?:^|[;\s"'])(?:width|inline-size|flex-basis)\s*:\s*[\d.]+%/g)].length;
  r.G = G.length; r.H = H;
  r.inlineVars = [...new Set(F)].slice(0, 6);
  r.ax = [A.length, B.length, C.length, D.length, E.length, F.length, G.length, H];
  r.spread = r.ax.filter((v) => v > 0).length;
  r.core0 = 0;
  r.components = new Set([...A, ...B].flatMap((x) => rootOf(x.sel))).size;
  r.core = A.length * 2 + B.length * 2 + Math.min(C.length, 6) + D.length * 2 + Math.min(E.length, 3) + Math.min(F.length, 10) + Math.min(G.length, 6) + Math.min(H, 6);
  r.samples = [...A, ...B, ...D].slice(0, Number(process.env.N || 10)).map((x) => x.sel.slice(0, 80) + " {" + x.body.trim().replace(/\s+/g, " ").slice(0, 140) + "}");
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-valuedraw-2026-10-30.mjs <url> [...]"); process.exit(2); }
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
    `${(r.ax[0] + r.ax[1]) >= 4 && r.components >= 3 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/8 [${r.ax.join(",")}] 元件${r.components} util=${r.util} ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) { console.log("      inline: " + (r.inlineVars||[]).join(" ")); for (const s of r.samples) console.log("      " + s); }
}
