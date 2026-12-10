#!/usr/bin/env node
/* 2026-10-19 候選站實測：新維度「可用的畫面範圍由 UA 回報，不是用 JS 量」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   承 G-170：**不問「哪個新規格很酷」，改問「capture 側有真實訊號、
 *   而 bundle 側是 0」的軸**。
 *   🔴 先確認舊清單已經問完：bash scripts/_gap2-2026-10-08.sh 今晚重跑
 *   （65 bundle / 76 capture）六個旗標**全部已被既有記錄封鎖**：
 *     text-underline-position b=0 c=8   ← 量太小且屬 CJK 底線（cjk-* 兩格已實測封鎖）
 *     background-blend-mode   b=0 c=10  ← G-20 已三度確認多為 all:unset 展開
 *     caret-color             b=1 c=63  ← 最大來源 monkeytype(18) 已被 typing-mono 消化
 *     masonry                 b=0 c=44  ← 規格未定案（Chrome 要旗標）
 *     margin-trim             b=0 c=13  ← BACKLOG 10-04／10-06 兩度實測「全是單一選擇器試用」
 *     anchor-size(            b=0 c=10  ← anchored-overlay 已滿額 ＋ 該網域兩度否決（G-143）
 *   ⇒ 所以新開六組軸（bash scripts/_gap-2026-10-19.sh，R～W），
 *      挑軸原則改成「**它取代了一段本來必須寫 JS 的程式**」。
 *
 *   本輪 T 組的量（同一把尺，對照組 line-height 579 / border-radius 633）：
 *     svh / svw        bundle=0   capture=114  ← 🔴 真空缺且量最大
 *     env(safe-area    bundle=0   capture=68   ← 🔴 真空缺
 *     env( 其他        bundle=0   capture=72   ← 🔴 真空缺
 *     lvh / lvw        bundle=0   capture=3    （量太小，列為配套不當核心）
 *     dvh              bundle=9   capture=218  （**不是**空缺 —— 見下方分界）
 *
 * ── 🔴 dvh 已經有 9 處，為什麼還算缺口 ──
 *   那 9 處全是「把 100vh 換成 100dvh」＝修 iOS 工具列遮擋的**單點修補**。
 *   本維度問的是**三個視口尺寸的分工**：
 *     svh 最小（工具列全展開）／lvh 最大（工具列收起）／dvh 當下值（會變）
 *   🔴 選哪一個是設計決策，而且三者**互相排斥**：
 *     - 用 dvh 做滿版 hero → 捲動時工具列收起，高度跟著變 ⇒ 版面跳動
 *     - 用 lvh → 初次進站時底部被工具列吃掉
 *     - 用 svh → 永不跳動但工具列收起後上方留白
 *   全庫 65 份 bundle **沒有一份講這個取捨**（svh/lvh 皆 0）。
 *
 * ── 與既有 bundle 的分界（G-22，這維度容易撞）──
 *   🔴 全庫已有四份碰「尺寸從哪來」，但問的都不是「畫面範圍」：
 *     fluid-measure / fluid-intrinsic  → 尺標是**流體函式**（clamp/container）
 *     capline-trim  metric-derived     → 留白由**字型度量**算出（lh/cap/ex）
 *     gutter-hold   scroll-boundary    → **捲軸槽**佔掉的寬度
 *     pointer-branch input-capability  → **輸入裝置**能力查詢
 *   🔴 本維度問的是「**可用的矩形有多大、哪幾條邊被系統 UI 壓住**」——
 *      那是版心的外邊界，不是尺標、不是字型、不是輸入裝置。
 *
 * ── 要找的是（軸） ──
 *   ①動態視口三態      svh / lvh / dvh **同時出現**且分工明確
 *                      🔴 核心。取代的是那段到處都在抄的 JS：
 *                         window.addEventListener('resize', () =>
 *                           el.style.setProperty('--vh', innerHeight*0.01+'px'))
 *   ②安全區內距        env(safe-area-inset-top|right|bottom|left)
 *                      🔴 核心。取代的是「iPhone 就多墊 34px」這種寫死值
 *   ③安全區有 fallback  env(safe-area-inset-bottom, 0px) 的第二引數
 *                      🔴 很重要：沒 fallback 的 env() 在不支援的瀏覽器上
 *                         **整條宣告失效**（不是當 0），那是靜默破版
 *   ④其他 env()        titlebar-area-* / keyboard-inset-*
 *                      配套：PWA 視窗控制列與軟鍵盤
 *   ⑤viewport-fit=cover 沒有它，safe-area-inset-* **全是 0**
 *                      🔴 這是前提不是配套：HTML meta 沒設，②就完全沒效果
 *                         ⇒ 必須驗 HTML，不能只驗 CSS
 *
 * ── 排除（❌不算） ──
 *   - 🔴 只有 dvh 單獨出現在一兩個 hero 上（＝ 100vh 的單點修補，不是系統）
 *   - 🔴 CSS 裡用 env() 但 HTML 沒有 viewport-fit=cover（宣告了沒效果，
 *     而畫面在桌機上完全正常 ⇒ 最隱蔽的一種假陽性）
 *   - 🔴 同時存在 JS 的 --vh / --app-height 補償（那代表它**不信任** UA
 *     回報，正是本維度要取代的做法）⇒ 列為負向訊號，會扣分
 *   - 只有 min-height:100vh（舊寫法，列對照組）
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *   - 🔴 CSS 全在 offsite 網域（G-7 第一方要求）
 *
 * 遵循 G-7 / G-14 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-viewport-2026-10-19.mjs <url> [...]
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

/* 把註解塗白（保留行數），避免註解裡的宣告被計入 —— G-34 同精神 */
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));
const n = (t, re) => (t.match(re) || []).length;

/* 🔴 數「相異選擇器」而不是「宣告次數」：
 *   同一條規則裡寫四邊 safe-area 會變成 4 次，看起來像擴散其實是一個元件。 */
function selectorsWith(css, re) {
  const out = new Set();
  // 粗切規則：selector { body }
  const rx = /([^{}@]+)\{([^{}]*)\}/g;
  let m;
  while ((m = rx.exec(css))) {
    if (re.test(m[2])) out.add(m[1].trim().replace(/\s+/g, " ").slice(0, 120));
  }
  return out;
}

async function scan(url) {
  const r = { url, ok: false };
  let html, finalUrl;
  try { ({ text: html, finalUrl } = await get(url)); }
  catch (e) { r.err = String(e.message || e); return r; }
  r.finalUrl = finalUrl;

  /* ⑤ 前提：HTML 的 viewport-fit=cover（沒有它 safe-area 全是 0） */
  const vp = (html.match(/<meta[^>]+name=["']?viewport["']?[^>]*>/gi) || []).join(" ");
  r.viewportFitCover = /viewport-fit\s*=\s*cover/i.test(vp);
  r.interactiveWidget = /interactive-widget\s*=\s*([a-z-]+)/i.exec(vp)?.[1] || null;

  /* 🔴 負向訊號：JS 自己量視窗高度（代表不信任 UA 回報） */
  r.jsVhHack =
    n(html, /--(?:vh|app-height|real-vh|window-height|viewport-height)\b/g) +
    n(html, /\.innerHeight\b/g);

  /* 收第一方 CSS */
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
  for (const h of first.slice(0, 14)) {
    try { css += "\n" + (await get(h, 15000)).text; } catch { /* 單支失敗不致命 */ }
  }
  css = mask(css);
  r.cssBytes = css.length;

  /* ── 示範碼隔離（G-34）：<pre>/<code> 內的宣告單獨計數，不計入核心 ── */
  const demo = (html.match(/<(pre|code)[\s\S]{0,4000}?<\/\1>/gi) || []).join("\n");
  r.demoEnv = n(demo, /env\s*\(\s*safe-area/g);
  r.demoSvh = n(demo, /\b[0-9.]+(svh|lvh|dvh)\b/g);

  /* ① 動態視口三態 */
  const cS = n(css, /\b[0-9.]+s(?:vh|vw|vi|vb|vmin|vmax)\b/g);
  const cL = n(css, /\b[0-9.]+l(?:vh|vw|vi|vb|vmin|vmax)\b/g);
  const cD = n(css, /\b[0-9.]+d(?:vh|vw|vi|vb|vmin|vmax)\b/g);
  r.svh = cS; r.lvh = cL; r.dvh = cD;
  r.vhOld = n(css, /\b[0-9.]+vh\b/g);                 // 對照組：舊寫法
  /* 🔴 三態分工：至少兩種同時在用才算「有在分工」 */
  r.dynStates = [cS, cL, cD].filter((x) => x > 0).length;

  /* ② 安全區，數相異選擇器 */
  const envRe = /env\s*\(\s*safe-area-inset/;
  r.safeSel = selectorsWith(css, envRe).size;
  r.safeDecl = n(css, /env\s*\(\s*safe-area-inset-(top|right|bottom|left)/g);
  const sides = new Set(
    [...css.matchAll(/env\s*\(\s*safe-area-inset-(top|right|bottom|left)/g)].map((m) => m[1])
  );
  r.safeSides = [...sides].sort().join("/") || "—";

  /* ③ fallback 覆蓋率：env(x, y) 有第二引數的比例 */
  const withFb = n(css, /env\s*\(\s*safe-area-inset-(?:top|right|bottom|left)\s*,/g);
  r.safeFallback = withFb;
  r.safeFallbackPct = r.safeDecl ? Math.round((withFb / r.safeDecl) * 100) : 0;

  /* ④ 其他 env() */
  r.envTitlebar = n(css, /env\s*\(\s*titlebar-area/g);
  r.envKeyboard = n(css, /env\s*\(\s*keyboard-inset/g);

  /* 擴散：有 safe-area 的相異選擇器裡，看起來像元件的有幾個 */
  const sels = [...selectorsWith(css, envRe)];
  r.safeComponentish = sels.filter((s) => /[.\[]/.test(s) && !/^(html|body)\b/.test(s)).length;
  r.safeSample = sels.slice(0, 4);

  /* 核心分：①三態分工 ＋ ②安全區相異選擇器 */
  r.core = (r.dynStates >= 2 ? cS + cL : 0) + r.safeSel * 2;
  r.ok = true;
  return r;
}

const urls = process.argv.slice(2);
if (!urls.length) { console.error("用法：node scripts/_cand-viewport-2026-10-19.mjs <url> [...]"); process.exit(2); }

const rows = [];
for (const u of urls) {
  const r = await scan(u);
  rows.push(r);
  if (!r.ok) { console.log(`✗ ${u}  ${r.err}`); continue; }
  console.log(
    `${r.core >= 8 ? "🔴" : "  "} ${new URL(r.finalUrl).host.padEnd(30)} ` +
    `core=${String(r.core).padStart(3)}  ` +
    `svh=${r.svh} lvh=${r.lvh} dvh=${r.dvh}(態${r.dynStates})  ` +
    `safe=${r.safeDecl}/${r.safeSel}選[${r.safeSides}] fb=${r.safeFallbackPct}%  ` +
    `fit=${r.viewportFitCover ? "cover" : "✗"}  ` +
    `元件=${r.safeComponentish}  jsHack=${r.jsVhHack}  ` +
    `css=${r.cssFirstParty}/${r.cssTotal} ${Math.round(r.cssBytes / 1024)}KB` +
    (r.demoEnv + r.demoSvh ? `  (示範碼 env${r.demoEnv}/vp${r.demoSvh})` : "")
  );
}

console.log("\n=== 排名（core 由高到低）===");
for (const r of rows.filter((x) => x.ok).sort((a, b) => b.core - a.core).slice(0, 12)) {
  const host = new URL(r.finalUrl).host;
  const flags = [];
  if (!r.viewportFitCover && r.safeDecl) flags.push("🔴 有 env() 但 HTML 無 viewport-fit=cover ⇒ 宣告無效果");
  if (r.dynStates < 2) flags.push("❌ 動態視口沒有分工（<2 態）");
  if (r.safeSel && r.safeFallbackPct === 0) flags.push("⚠ env() 零 fallback");
  if (r.jsVhHack > 0) flags.push(`⚠ JS 量視窗高度 ${r.jsVhHack} 處（不信任 UA 回報）`);
  if (r.cssOffsite > r.cssFirstParty) flags.push("⚠ CSS 多為 offsite（G-7）");
  console.log(`${String(r.core).padStart(4)}  ${host.padEnd(30)} ${flags.join("； ") || "✓ 無扣分訊號"}`);
}
