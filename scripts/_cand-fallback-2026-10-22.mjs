#!/usr/bin/env node
/* 2026-10-22 候選站實測：新維度「替身字型的度量被對齊到正式字型」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   bash scripts/_gap-2026-10-22.sh（67 bundle / 78 capture）AD 組：
 *     ascent-override    bundle=0  capture=55   ← 🔴 真空缺
 *     descent-override   bundle=0  capture=61
 *     line-gap-override  bundle=0  capture=41
 *     size-adjust        bundle=28 ← 🔴 但 26 筆是 `size-adjust: 100%`（＝預設值，G-20 不算）
 *   對照組 line-height 587 / border-radius 646 證明尺沒壞。
 *
 * ── 維度定義（它取代了什麼）──
 *   取代的是「網頁字型載入前後版面跳一次」的兩種舊做法：
 *     ① JS 監聽字型載完再加 class（fontfaceobserver / document.fonts.ready → .fonts-loaded）
 *     ② `font-display: optional`（乾脆不換字，放棄品牌字型）
 *   CSS 版本：另宣告一個 `@font-face`，src 指向 local() 系統字，用
 *   size-adjust / ascent-override / descent-override / line-gap-override
 *   把它的字寬與行盒調成跟正式字型一樣 —— **替身與正身佔同樣的空間**。
 *
 * ── 軸 ──
 *   ①行盒對齊  ascent / descent / line-gap-override 任一非 normal      🔴 核心
 *   ②字寬對齊  size-adjust 不是 100%                                   🔴 核心
 *   ③真的被用  替身 family 名出現在 `font-family:` 堆疊裡（非 @font-face 內）  🔴 G-20
 *   ④成套      替身 @font-face 有 ≥2 個相異 family 或多個 weight/style        配套
 *
 * ── 排除（❌不算） ──
 *   - 🔴 產生器輸出（G-188 假陽性一）：next/font `__Inter_Fallback_a1b2c3`、
 *        Framer `"Inter Placeholder"`、Nuxt fontaine `"X Fallback: Arial"`
 *        —— 那是工具預設行為，作者沒有做決定。印 `gen` 欄單獨看。
 *   - 🔴 CSS 全 offsite（G-7）／抓不到 CSS 不可報成「沒有」（G-9）
 *
 * 用法：node scripts/_cand-fallback-2026-10-22.mjs <url> [...]   V=1 印出 @font-face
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
const GEN = /^(__.+_Fallback_[0-9a-f]{4,}|.+ Placeholder|.+ Fallback: .+)$/i;
const unq = (s) => s.trim().replace(/^["']|["']$/g, "");

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;
  const origin = new URL(finalUrl).origin;
  const host = new URL(finalUrl).host.replace(/^www\./, "");
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
    .map((t) => /href=["']([^"']+)["']/i.exec(t[0])?.[1]).filter(Boolean)
    .map((h) => { try { return new URL(h.replace(/&amp;/g, "&"), finalUrl).href; } catch { return null; } })
    .filter(Boolean);
  r.cssTotal = hrefs.length;
  /* 子網域 CDN（assets.example.com）算第一方；第三方網域不算 */
  const first = hrefs.filter((h) => new URL(h).host.endsWith(host));
  r.cssFirstParty = first.length;
  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n")
    .replace(/<\/?style[^>]*>/gi, "\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;
  r.instrumentOk = r.cssBytes > 2000;

  /* 🔴 去重：同一批 @font-face 常被兩三支 stylesheet 各載一次（lemonde 第一版報 42，實為 14 條）。
     不去重的話 ax1/ax2 是「載入次數」不是「設計決定數」（G-165：自己剛寫的腳本會產生像實測的假數字）。 */
  const faces = [...new Set([...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map((m) => m[1].replace(/\s+/g, " ").trim()))];
  const fb = faces.filter((b) => /(ascent|descent|line-gap)-override\s*:\s*(?!normal)/.test(b)
    || /size-adjust\s*:\s*(?!100%\s*[;}]?$)(?!100%)[^;]+/.test(b));
  const fam = (b) => unq((/font-family\s*:\s*([^;]+)/.exec(b) || [, "?"])[1]);
  const fams = [...new Set(fb.map(fam))];
  r.gen = fams.filter((f) => GEN.test(f)).length;
  const ownFams = fams.filter((f) => !GEN.test(f));
  r.ownFams = ownFams;
  const ax1 = fb.filter((b) => !GEN.test(fam(b)) && /(ascent|descent|line-gap)-override\s*:\s*(?!normal)/.test(b));
  const ax2 = fb.filter((b) => !GEN.test(fam(b)) && /size-adjust\s*:\s*(?!100%)[\d.]+%/.test(b));
  /* ③ 用 font-family 堆疊引用（扣掉 @font-face 內部） */
  const noFaces = css.replace(/@font-face\s*\{[^}]*\}/g, "");
  const stacks = [...noFaces.matchAll(/font(?:-family)?\s*:\s*([^;}]+)/g)].map((m) => m[1]);
  const varDefs = [...noFaces.matchAll(/(--[\w-]+)\s*:\s*([^;}]+)/g)];
  let ref = 0;
  for (const f of ownFams) {
    const esc = f.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(`["']?${esc}["']?`);
    ref += stacks.filter((s) => rx.test(s)).length + varDefs.filter((m) => rx.test(m[2])).length;
  }
  r.ax = [ax1.length, ax2.length, ref, ownFams.length >= 2 || ax1.length + ax2.length >= 3 ? 1 : 0];
  r.spread = r.ax.filter((v) => v > 0).length;
  r.core = ax1.length * 3 + ax2.length * 2 + Math.min(ref, 10);
  r.samples = fb.slice(0, Number(process.env.N || 6)).map((b) => b.replace(/\s+/g, " ").trim().slice(0, 220));
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-fallback-2026-10-22.mjs <url> [...]"); process.exit(2); }
const verbose = process.env.V === "1";
const rows = [];
/* 🔴 併發上限 4（G-171：一次 30 站會自己塞爆連線） */
const queue = [...urls];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) rows.push(await scan(queue.shift()));
}));
let failed = 0;
for (const r of rows) {
  if (!r.ok) { failed++; console.log(`✗ ${r.url}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 10 && r.spread >= 3 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.spread}/4 [${r.ax.join(",")}] own=${JSON.stringify(r.ownFams).slice(0, 80)} gen=${r.gen}  ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
  if (verbose) for (const s of r.samples) console.log("      " + s);
}
if (failed > rows.length / 2) console.log(`⚠️ 失敗 ${failed}/${rows.length} 超過一半 —— 先懷疑量測器（G-189 附帶）`);
