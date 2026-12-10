#!/usr/bin/env node
/* 2026-11-03 候選站實測：新維度「元件樣式邊界由 Web Components 宣告」
 *
 * ── 為什麼問這個維度（資料找出來的）──
 *   bash scripts/_gap-2026-11-03.sh（79 bundle / 90 capture）AY 組：
 *     ::part(     bundle=1  capture=437
 *     ::slotted(  bundle=0  capture=703（ibm 701，單站）
 *     :defined    bundle=0  capture=23
 *
 * ── 它取代了什麼 ──
 *   BEM 命名約定＋「請勿覆寫內部 class」的口頭約定；FOUC 靠 JS 加 .is-ready class。
 *   ::part 是元件「公開的樣式 API」，自訂屬性是「公開的 token API」，:not(:defined) 是「升級前的佔位」。
 *
 * ── 軸 ──
 *   A ::part(          消費端改元件內部的公開部位                         核心
 *   B :defined         升級前／後的佔位策略（FOUC）                      核心
 *   C 自訂元素選擇器上設 --*（token 從宿主灌進去）                       核心
 *   D :host / ::slotted 出現在第一方 CSS（宣告式 shadow 或內嵌）            配套
 *   E HTML 自訂元素標籤種類數（排除常見第三方）                           證據
 *   F <template shadowrootmode>（宣告式 shadow DOM，離線可算繪）             配套
 *
 * ── 儀器盲區（G-200）──
 *   fetch 版：讀 <link>＋內嵌 <style>＋**一層 @import**；看不到 JS 注入的樣式、adoptedStyleSheets。
 *   結果 0 的站不代表沒用 —— 只代表「這台儀器看不到」。
 *
 * 用法：node scripts/_cand-wc-2026-11-03.mjs <url> [...]   V=1 印樣本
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
/* 第三方自訂元素（不是站自己的設計系統） */
const THIRD_TAGS = /^(lite-youtube|lite-vimeo|model-viewer|ion-icon|iconify-icon|mux-player|mux-video|media-|youtube-video|ninja-keys|docsearch-|algolia-|cookie-|onetrust-|hubspot-|intercom-|chat-|gtm-|astro-island|astro-slot|next-route-announcer|rocket-|wistia-|vime-|turbo-|relative-time|local-time|clipboard-copy|include-fragment|details-menu|g-emoji|tool-tip|svelte-|vite-|react-|nuxt-)/i;
const UTIL = /\\[:\[\/]/;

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
  r.imports = 0;
  for (const h of first.slice(0, 16)) {
    try {
      const t = (await get(h, 15000)).text;
      css += "\n" + t;
      /* G-200：一層 @import */
      for (const m of t.matchAll(/@import\s+(?:url\()?["']?([^"')\s;]+)/g)) {
        try {
          const u = new URL(m[1], h).href;
          if (!new URL(u).hostname.endsWith(host) && !/jsdelivr|unpkg|cdn/.test(u)) continue;
          css += "\n" + (await get(u, 15000)).text; r.imports++;
        } catch { }
      }
    } catch { }
  }
  css = mask(css);
  r.cssBytes = css.length;
  r.instrumentOk = css.length > 2000;

  const rx = /([^{}]+)\{([^{}]*)\}/g;
  const all = []; const seen = new Set(); let m;
  while ((m = rx.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    if (sel.startsWith("@")) continue;
    const k = sel + "{" + m[2].replace(/\s+/g, "");
    if (seen.has(k)) continue; seen.add(k);
    all.push({ sel, body: m[2] });
  }
  const own = all.filter((x) => !UTIL.test(x.sel));
  const A = own.filter((x) => /::part\(/.test(x.sel));
  const B = own.filter((x) => /:defined\b/.test(x.sel));
  const C = own.filter((x) => /(^|[\s,>+~(])[a-z][a-z0-9]*-[a-z0-9-]+(?=[\s,.:\[>+~)]|$)/.test(x.sel) && /--[\w-]+\s*:/.test(x.body) && !/^(:root|html|body)/.test(x.sel));
  const D = own.filter((x) => /:host\b|::slotted\(/.test(x.sel));
  const tags = new Set([...html.matchAll(/<([a-z][a-z0-9]*-[a-z0-9-]+)[\s>]/g)].map((m) => m[1]).filter((t) => !THIRD_TAGS.test(t)));
  const F = (html.match(/<template[^>]+shadowroot(mode)?=/gi) || []).length;
  r.tags = [...tags].slice(0, 10);
  r.parts = [...new Set(A.flatMap((x) => [...x.sel.matchAll(/::part\(([^)]+)\)/g)].map((m) => m[1])))].slice(0, 10);
  r.partHosts = new Set(A.flatMap((x) => [...x.sel.matchAll(/([a-z][a-z0-9]*-[a-z0-9-]+)[^\s,]*::part/g)].map((m) => m[1]))).size;
  r.ax = [A.length, B.length, C.length, D.length, tags.size, F];
  r.spread = r.ax.filter((v) => v > 0).length;
  r.core = Math.min(A.length, 30) * 2 + Math.min(B.length, 10) * 2 + Math.min(C.length, 20) + Math.min(D.length, 10) + Math.min(tags.size, 15) + Math.min(F, 5);
  r.samples = [...A.slice(0, 6), ...B.slice(0, 3), ...C.slice(0, 3)].map((x) => x.sel.slice(0, 80) + " {" + x.body.trim().replace(/\s+/g, " ").slice(0, 120) + "}");
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-wc-2026-11-03.mjs <url> [...]"); process.exit(2); }
const verbose = process.env.V === "1";
const rows = []; const queue = [...urls];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) rows.push(await scan(queue.shift())); }));
rows.sort((a, b) => (b.core || -1) - (a.core || -1));
console.log(`掃 ${rows.length} 站（顯示全部）　軸=[part,defined,宿主token,host/slotted,自訂標籤種類,宣告式shadow]`);
for (const r of rows) {
  if (!r.ok) { console.log(`✗ ${r.url}  ${r.err}`); continue; }
  console.log(
    `${r.ax[0] >= 4 && r.partHosts >= 2 && r.ax[4] >= 3 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(34)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/6 [${r.ax.join(",")}] part宿主${r.partHosts} ` +
    `css=${r.cssFirstParty}/${r.cssTotal}+imp${r.imports} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) {
    console.log("      tags: " + r.tags.join(" "));
    console.log("      parts: " + r.parts.join(" "));
    for (const s of r.samples) console.log("      " + s);
  }
}
