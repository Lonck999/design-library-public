#!/usr/bin/env node
/* 2026-11-23 候選站初篩：書寫方向鏡像（10-19 X 叢集重開）
 *
 * 為什麼重開：11-22 visually-hidden 2/2 後配額全滿；BACKLOG 10-19 X 叢集寫
 *   「維度本身成立且與既有三份不重疊」，卡在「最高分的站用的是要取代的舊做法」
 *   （aljazeera 311 條 [dir=rtl] 物理屬性複製）。
 *
 * 🔴 與 _cand-mirror-2026-10-19 的差別（那支為什麼選錯方向）：
 *   那支 core = :dir×3 + [dir]×2 + bidi×3 —— **[dir] 選擇器越多分越高**，
 *   而「寫兩遍」的站 [dir] 最多。本維度要的是相反：
 *     ① 邏輯屬性佔多數（physical left/right 宣告很少）
 *     ② 方向分支選擇器少，且裡面放的是「邏輯屬性無法表達」的東西
 *        （圖示翻面 scaleX(-1)／rotate、背景圖位置、漸層方向、transform translate）
 *     ③ 有 unicode-bidi 或 dir=ltr 隔離（數字／程式碼不翻）
 *   ⇒ 本支量「邏輯比例」與「分支內容」，不以分支數量計分。
 *
 * 只是 fetch 初篩（看不到 JS 注入的 CSS，G-200）；選站前必須用真瀏覽器驗（G-203）。
 * 用法：node scripts/_cand-rtl-2026-11-23.mjs <url> [...]
 */
const UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36";
async function get(url, ms = 20000) {
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "*/*", "accept-language": "ar,he,en" }, redirect: "follow", signal: ac.signal });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, "");
const n = (t, re) => (t.match(re) || []).length;
const LOGICAL = /(?:^|[;{\s])(?:margin|padding|inset|border)-(?:inline|block)(?:-(?:start|end))?(?:-(?:width|color|style))?\s*:|(?:^|[;{\s])(?:inset-inline|inset-block)\s*:|text-align\s*:\s*(?:start|end)\b|(?:float|clear)\s*:\s*inline-|border-(?:start|end)-(?:start|end)-radius\s*:/g;
const PHYSICAL = /(?:^|[;{\s])(?:margin|padding|border)-(?:left|right)(?:-(?:width|color|style))?\s*:|(?:^|[;{\s])(?:left|right)\s*:\s*(?!auto)[-0-9.]|text-align\s*:\s*(?:left|right)\b|float\s*:\s*(?:left|right)\b|border-(?:top|bottom)-(?:left|right)-radius\s*:/g;
const isUtility = (sel) => /\\:/.test(sel) || /\\\[/.test(sel);

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); } catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;
  r.htmlDir = /<html[^>]*\sdir=["']?(rtl|ltr|auto)/i.exec(html)?.[1] || "—";
  const origin = new URL(finalUrl).origin;
  const hrefs = [...html.matchAll(/<link[^>]+>/gi)].map((t) => t[0]).filter((t) => /stylesheet/i.test(t))
    .map((t) => /href=["']([^"']+)["']/i.exec(t)?.[1]).filter(Boolean)
    .map((h) => { try { return new URL(h.replace(/&amp;/g, "&"), finalUrl).href; } catch { return null; } }).filter(Boolean);
  r.cssTotal = hrefs.length;
  const first = hrefs.filter((h) => new URL(h).hostname.split(".").slice(-2).join(".") === new URL(origin).hostname.split(".").slice(-2).join("."));
  r.cssFirst = first.length;
  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n");
  for (const h of first.slice(0, 20)) { try { css += "\n" + (await get(h, 15000)).text; } catch {} }
  css = mask(css);
  r.kb = Math.round(css.length / 1024);
  r.logical = n(css, LOGICAL);
  r.physical = n(css, PHYSICAL);
  r.ratio = r.logical + r.physical ? r.logical / (r.logical + r.physical) : 0;
  // 方向分支：選擇器含 :dir( 或 [dir=...]，看裡面宣告了什麼
  const rx = /([^{}@]+)\{([^{}]*)\}/g; let m;
  r.branch = 0; r.branchUtil = 0; r.branchFlip = 0; r.branchPhysical = 0; r.sample = [];
  while ((m = rx.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    if (!/:dir\s*\(|\[dir\s*[~^|]?=\s*["']?(rtl|ltr)/.test(sel)) continue;
    if (isUtility(sel)) { r.branchUtil++; continue; }
    r.branch++;
    const body = m[2];
    if (/scaleX\(\s*-1|scale\(\s*-1|rotate|rotateY\(\s*180|translate|background-position|gradient|matrix/.test(body)) r.branchFlip++;
    if (/(?:margin|padding|border)-(?:left|right)|(?:^|;)\s*(?:left|right)\s*:|text-align\s*:\s*(?:left|right)|float\s*:/.test(body)) r.branchPhysical++;
    if (r.sample.length < 3) r.sample.push(`${sel.slice(0, 70)} { ${body.trim().replace(/\s+/g, " ").slice(0, 60)} }`);
  }
  r.dirFn = n(css, /:dir\s*\(/g);
  r.bidi = n(css, /unicode-bidi\s*:\s*(isolate|plaintext|embed|bidi-override|isolate-override)/g);
  r.dirLtrInHtml = n(html, /\sdir=["']?ltr/gi);
  r.bdi = n(html, /<bdi[\s>]/gi);
  r.ok = r.kb > 2;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-rtl-2026-11-23.mjs <url> [...]"); process.exit(2); }
const rows = [];
for (const u of urls) {
  const r = await scan(u); rows.push(r);
  if (r.err) { console.log(`✗ ${u}  ${r.err}`); continue; }
  const host = new URL(r.finalUrl).host;
  console.log(`${host.padEnd(30)} dir=${r.htmlDir.padEnd(3)} 邏輯=${String(r.logical).padStart(4)} 物理=${String(r.physical).padStart(4)} 比例=${r.ratio.toFixed(2)}  分支=${r.branch}(翻面${r.branchFlip}／物理${r.branchPhysical}／util ${r.branchUtil}) :dir=${r.dirFn} bidi=${r.bidi} html[dir=ltr]=${r.dirLtrInHtml} bdi=${r.bdi}  css=${r.cssFirst}/${r.cssTotal} ${r.kb}KB${r.ok ? "" : " 🔴量測器抓不到CSS"}`);
  for (const s of r.sample) console.log(`     ${s}`);
}
