#!/usr/bin/env node
/* 2026-10-19 候選站實測：新維度「版面跟著書寫方向鏡像，不是寫死左右」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   G-170：改問「capture 側有真實訊號、而 bundle 側是 0」的軸。
 *   bash scripts/_gap2-2026-10-19.sh（65 bundle / 76 capture）X 組：
 *     [dir=rtl] / [dir=ltr]    bundle=0  capture=507  ← 🔴 真空缺且量最大
 *     :dir(                    bundle=0  capture=57   ← 🔴 真空缺
 *     float: inline-start|end  bundle=0  capture=39   ← 🔴 真空缺
 *     unicode-bidi             bundle=0  capture=13   ← 🔴 真空缺
 *   對照組 line-height 579 / border-radius 633 證明尺沒壞。
 *
 * ── 🔴 邏輯屬性已經 165 處，為什麼還算缺口（這條最關鍵）──
 *   `margin-inline` / `padding-inline` bundle=165 ⇒ 本庫**早就在用邏輯屬性**。
 *   但那只是「寫法換了」，不等於「處理了鏡像」。
 *   🔴 真正的維度是「**方向改變時，哪些東西該跟著翻、哪些絕對不能翻**」：
 *     該翻：版面流向、文字對齊、縮排、浮動、圓角、陰影偏移、箭頭圖示
 *     🔴 絕不能翻：數字、電話、程式碼、進度條的時間軸、播放控制、
 *                  Logo、音量滑桿、以及任何「物理世界有固定方向」的東西
 *   那是一組**設計決策**（每個元件都要判一次），不是一個屬性改寫。
 *   全庫 65 份**沒有一份講這個取捨**（[dir=rtl] 與 :dir() 皆為 0）。
 *
 * ── 與既有 bundle 的分界（G-22）──
 *   🔴 全庫已有三份碰「書寫方向」，問的都不是「鏡像」：
 *     tategaki-column  vertical-writing   → **直排**（90 度，不是左右鏡像）
 *     cjk-measure      cjk-line-breaking  → 斷行位置交給 UA 的語言知識
 *     capline-trim     metric-derived     → 留白由字型度量算
 *   🔴 本維度問的是「**同一份版面在 LTR 與 RTL 下是不是互為鏡像**」——
 *      直排是換座標軸，鏡像是沿縱軸翻面，兩件事。
 *   ⚠️ `tategaki-column` 用了 `writing-mode`（bundle=7）⇒ 本份**不以它當核心軸**。
 *
 * ── 要找的是（軸） ──
 *   ①方向選擇器      :dir(rtl) / :dir(ltr)
 *                    🔴 核心。取代的是 `[dir="rtl"]` 屬性選擇器 ——
 *                       差別是 :dir() 會**繼承**（子元素不必重寫 dir 屬性），
 *                       而屬性選擇器只命中有寫 dir 的那一個節點
 *   ②方向分支樣式    [dir=rtl] / [dir=ltr]
 *                    🔴 核心。量最大的一軸；要看它是否用在**多個元件**
 *   ③不可鏡像的宣告  unicode-bidi: isolate / plaintext / embed
 *                    🔴 核心且最能分辨真假：**真的處理過 bidi 的人才會寫它**
 *                       （取代的是把數字與英文硬包 <span dir="ltr">）
 *   ④邏輯浮動        float: inline-start|end ／ clear: inline-start|end
 *                    配套：舊版 float 版面的鏡像化
 *   ⑤邏輯圓角與偏移  border-start-start-radius 類 ／ 邏輯 inset
 *                    配套
 *
 * ── 排除（❌不算） ──
 *   - 🔴 只有 `margin-inline` / `padding-inline`（＝邏輯屬性寫法，不是鏡像決策）
 *     ⇒ 本庫 bundle 側已 165 處，列為對照組不計入核心
 *   - 🔴 `[dir=rtl]` 只出現在一兩個選擇器（＝某個元件的特例修補）
 *     ⇒ 要看相異選擇器數
 *   - 🔴 命中全部來自 **Tailwind / 建置工具產生的 utility**
 *     （`.rtl\:mr-2`、`[dir=rtl]\:space-x-reverse`）＝產生器表面不是設計系統
 *     ⇒ 本輪踩過一次（posthog 的 :placeholder-shown 全是 utility）必須驗
 *   - 🔴 CSS 全在 offsite 網域（G-7 第一方要求）
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *   - 🔴 既有 capture 的網域（會與既有 bundle 撞視覺識別）⇒ 另以
 *     check_prior_verdict.py 驗，本腳本僅標記
 *
 * 遵循 G-7 / G-14 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-mirror-2026-10-19.mjs <url> [...]
 */
const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/140.0 Safari/537.36";

async function get(url, ms = 20000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    const r = await fetch(url, {
      headers: { "user-agent": UA, accept: "*/*", "accept-language": "en,ar,he,zh-TW" },
      redirect: "follow", signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally { clearTimeout(t); }
}

const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const n = (t, re) => (t.match(re) || []).length;

function selectorsMatching(css, re) {
  const out = new Set();
  const rx = /([^{}@]+)\{([^{}]*)\}/g;
  let m;
  while ((m = rx.exec(css))) {
    const sel = m[1].trim().replace(/\s+/g, " ");
    if (re.test(sel)) out.add(sel.slice(0, 160));
  }
  return out;
}

/* 🔴 判斷選擇器是不是「建置工具產生的 utility」——
 *   本輪在 posthog 踩過：`.placeholder-shown\:bottom-4` 看起來像在用，
 *   實際是 Tailwind 把修飾子寫進 class 名字。特徵是**反斜線轉義**。 */
const isUtility = (sel) =>
  /\\:/.test(sel) ||            // .rtl\:mr-2  /  [dir=rtl]\:space-x-reverse
  /\\\[/.test(sel) ||           // .\[dir\=rtl\]
  /\.(framer|svelte)-[a-z0-9]{5,}/i.test(sel); // 建置 hash（G-143）

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;

  /* HTML 的 dir 屬性：有沒有真的在跑 RTL */
  r.htmlDir = /<html[^>]+dir=["']?(rtl|ltr|auto)/i.exec(html)?.[1] || null;
  r.dirAttrInBody = n(html, /\sdir=["']?(rtl|ltr|auto)["']?/gi);

  const origin = new URL(finalUrl).origin;
  const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
    .map((t) => /href=["']([^"']+)["']/i.exec(t[0])?.[1]).filter(Boolean)
    .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
    .filter(Boolean);
  r.cssTotal = hrefs.length;
  const first = hrefs.filter((h) => new URL(h).origin === origin);
  r.cssFirstParty = first.length;
  r.cssOffsite = hrefs.length - first.length;

  let css = (html.match(/<style[^>]*>([\s\S]*?)<\/style>/gi) || []).join("\n");
  for (const h of first.slice(0, 16)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;
  /* 🔴 量測器自檢（G-9）：抓不到 CSS 不可回報「這個站沒有」 */
  r.instrumentOk = r.cssBytes > 2000;

  /* 示範碼隔離（G-34） */
  const demo = (html.match(/<(pre|code)[\s\S]{0,4000}?<\/\1>/gi) || []).join("\n");
  r.demo = n(demo, /:dir\s*\(/g) + n(demo, /\[dir\s*[~^|]?=/g) + n(demo, /unicode-bidi/g);

  /* ① :dir() —— 分出真實與 utility */
  const dirFnSels = [...selectorsMatching(css, /:dir\s*\(/)];
  r.dirFnSel = dirFnSels.filter((s) => !isUtility(s)).length;
  r.dirFnUtil = dirFnSels.filter(isUtility).length;
  r.dirFnDecl = n(css, /:dir\s*\(/g);

  /* ② [dir=rtl] —— 分出真實與 utility（🔴 本軸最容易被 Tailwind 污染） */
  const dirAttrSels = [...selectorsMatching(css, /\[dir\s*[~^|]?=\s*["']?(rtl|ltr)/)];
  r.dirAttrSel = dirAttrSels.filter((s) => !isUtility(s)).length;
  r.dirAttrUtil = dirAttrSels.filter(isUtility).length;
  r.dirAttrDecl = n(css, /\[dir\s*[~^|]?=\s*["']?(rtl|ltr)/g);
  r.dirAttrSample = dirAttrSels.filter((s) => !isUtility(s)).slice(0, 3);

  /* ③ unicode-bidi —— 真的處理過 bidi 的訊號 */
  r.bidiDecl = n(css, /unicode-bidi\s*:\s*(isolate|plaintext|embed|bidi-override|isolate-override)/g);
  r.bidiSel = (() => {
    const out = new Set();
    const rx = /([^{}@]+)\{([^{}]*)\}/g; let m;
    while ((m = rx.exec(css))) if (/unicode-bidi\s*:/.test(m[2])) out.add(m[1].trim().slice(0, 100));
    return out.size;
  })();

  /* ④ 邏輯浮動 */
  r.logicalFloat = n(css, /(float|clear)\s*:\s*inline-(start|end)/g);

  /* ⑤ 邏輯圓角 */
  r.logicalRadius = n(css, /border-(start|end)-(start|end)-radius/g);

  /* 對照組：只是邏輯屬性寫法（本庫已 165 處，不計入核心） */
  r.logicalProps = n(css, /(margin|padding)-(inline|block)(-(start|end))?\s*:/g);

  /* 核心分：①②③ 以相異選擇器數計權（擴散比次數重要），utility 一律不計 */
  r.core = r.dirFnSel * 3 + r.dirAttrSel * 2 + r.bidiSel * 3 + r.logicalFloat;
  r.axes = [r.dirFnSel, r.dirAttrSel, r.bidiSel].filter((x) => x > 0).length;
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) {
  console.error("用法：node scripts/_cand-mirror-2026-10-19.mjs <url> [...]");
  process.exit(2);
}

const rows = [];
for (const u of urls) {
  const r = await scan(u);
  rows.push(r);
  if (!r.ok) { console.log(`✗ ${u}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 12 && r.axes >= 2 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(26)} ` +
    `core=${String(r.core).padStart(3)} 軸${r.axes}/3  ` +
    `:dir=${r.dirFnSel}選(util ${r.dirFnUtil})  ` +
    `[dir]=${r.dirAttrSel}選(util ${r.dirAttrUtil})  ` +
    `bidi=${r.bidiDecl}/${r.bidiSel}選  ` +
    `lfloat=${r.logicalFloat} lradius=${r.logicalRadius}  ` +
    `html dir=${r.htmlDir || "—"}  ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.demo ? `  (示範碼 ${r.demo})` : "") +
    (r.instrumentOk ? "" : "  🔴量測器抓不到CSS")
  );
}

console.log("\n=== 排名（core 由高到低）===");
for (const r of rows.filter((x) => x.ok).sort((a, b) => b.core - a.core).slice(0, 14)) {
  const host = new URL(r.finalUrl).host;
  const f = [];
  if (!r.instrumentOk) f.push("🔴 量測器抓不到 CSS ⇒ 這個 0 不可當成「沒有」");
  if (r.axes < 2) f.push("❌ 核心軸只命中 1 個（＝單點修補不是系統）");
  if (r.dirAttrUtil > r.dirAttrSel * 2 && r.dirAttrUtil > 4)
    f.push(`🔴 [dir] 命中以 utility 為主（${r.dirAttrUtil} util vs ${r.dirAttrSel} 真）⇒ 產生器表面`);
  if (r.bidiSel === 0) f.push("⚠ 零 unicode-bidi（沒處理數字／英文不可翻的問題）");
  if (r.cssOffsite > r.cssFirstParty) f.push("⚠ CSS 多為 offsite（G-7）");
  console.log(`${String(r.core).padStart(4)}  ${host.padEnd(26)} ${f.join("； ") || "✓ 無扣分訊號"}`);
  if (r.dirAttrSample?.length) console.log(`      樣本：${r.dirAttrSample.join(" ｜ ")}`);
}
