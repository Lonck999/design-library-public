#!/usr/bin/env node
/* 2026-10-13 候選站實測：新維度「渲染工作量的邊界由 CSS 宣告，不是用 JS 做虛擬捲動」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   承 G-170：不問「哪個新規格很酷」，改問「capture 側有真實訊號、
 *   而 bundle 側是 0」的軸。bash scripts/_gap-2026-10-13.sh（62 bundle / 73 capture）：
 *
 *     contain: layout|paint|size   bundle=0   capture=33  ← 🔴 真空缺
 *     content-visibility           bundle=0   capture=22  ← 🔴 真空缺
 *     contain-intrinsic-size       bundle=0   capture=21  ← 🔴 真空缺
 *     will-change                  bundle=3   capture=245 ← 不是缺口（對照）
 *   對照組 line-height 554/11098 證明尺沒壞。
 *
 * ── 與既有 bundle 的分界（G-22）──
 *   🔴 全庫 38 份碰 @container，但那是「**元件依容器寬度換版**」（尺寸查詢）。
 *      本維度問的是「**瀏覽器可以不要算哪一塊**」（渲染隔離），
 *      兩者共用 contain 這個字但方向相反：
 *        @container  → 我要讀容器的尺寸（建立 containment 是為了能問）
 *        contain/c-v → 我要瀏覽器跳過這塊（建立 containment 是為了不算）
 *   🔴 scroll-cinema 有 contain:1 處，逐一確認它是不是在講同一件事（見輸出）。
 *
 * ── 要找的是（軸） ──
 *   ①渲染跳過        content-visibility: auto|hidden
 *                    🔴 核心。取代的是 JS 虛擬捲動（只渲染可見列，
 *                       自己算 scrollTop／item height／佔位高度）
 *   ②佔位尺寸        contain-intrinsic-size / -block-size / -inline-size
 *                    🔴 核心。auto 跳過後盒子會塌成 0，捲軸會抽動；
 *                       這是「先告訴瀏覽器大概多大」，取代 JS 量完再寫 style.height
 *   ③隔離範圍        contain: layout|paint|size|content|strict
 *                    🔴 核心。宣告「這塊的版面/繪製不會外溢」，
 *                       取代的是靠 overflow:hidden 與 transform 意外產生的隔離
 *   ④合成提示        will-change（配套，量大但不是缺口）
 *   ⑤內容預算        contain-intrinsic-size 搭 auto 關鍵字（記住上次量到的值）
 *
 * ── 排除（❌不算） ──
 *   - 只有 @container / container-type（那是尺寸查詢，全庫 38 份已滿）
 *   - 只有 contain: none（等於沒宣告）
 *   - 🔴 只有 will-change（它是合成層提示，不是 containment；且 capture 245 處不是缺口）
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *   - 🔴 只有單處 content-visibility 在 body/html 上（＝效能 hack，不是系統）
 *     → 要看它出現在**幾個相異選擇器**上
 *
 * 遵循 G-7 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-contain-2026-10-13.mjs <url> [...]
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
const BAD = ["unset", "initial", "revert", "inherit", "revert-layer", "none", "normal"];
const n = (t, re) => (t.match(re) || []).length;

/* 🔴 G-71 + 10-08 的 bug：pattern 兩層都必須是非捕獲組 (?:...)，
 *    否則呼叫端自己帶的括號會變成第 2 個捕獲組 ⇒ m[1] 錯位 ⇒ undefined.trim()
 *    ⇒ 整站被 catch 判成「✗ 抓不到」，而那偽裝成網路問題。 */
function declValues(t, prop, keepNone = false) {
  const out = [];
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  for (const m of t.matchAll(re)) {
    const v = (m[1] ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!v) continue;
    if (!keepNone && BAD.includes(v)) continue;
    if (keepNone && ["unset", "initial", "revert", "inherit", "revert-layer"].includes(v)) continue;
    out.push(v.slice(0, 44));
  }
  return out;
}

/* 🔴 「用在幾個元件上」才分得出「系統」與「hack」 */
function selectorsFor(t, prop) {
  const out = new Set();
  const re = new RegExp(`([^{}]{0,200})\\{[^{}]{0,400}?(?:${prop})\\s*:`, "gi");
  for (const m of t.matchAll(re)) {
    const sel = (m[1] ?? "").split(/[;}]/).pop().replace(/\s+/g, " ").trim();
    if (sel && sel.length < 120 && !sel.startsWith("@")) out.add(sel);
  }
  return [...out];
}

const AXES = {
  "①渲染跳過": (t) => [
    ["content-visibility", declValues(t, "content-visibility").length],
    ["↳auto", declValues(t, "content-visibility").filter((v) => /auto/.test(v)).length],
    ["↳hidden", declValues(t, "content-visibility").filter((v) => /hidden/.test(v)).length],
  ],
  "②佔位尺寸": (t) => [
    ["contain-intrinsic-*", declValues(t, "contain-intrinsic-(?:size|width|height|block-size|inline-size)").length],
    ["↳帶auto", declValues(t, "contain-intrinsic-(?:size|width|height|block-size|inline-size)")
      .filter((v) => /auto/.test(v)).length],
  ],
  "③隔離範圍": (t) => [
    ["contain", declValues(t, "contain").filter((v) => /layout|paint|size|content|strict/.test(v)).length],
    ["↳content|strict", declValues(t, "contain").filter((v) => /content|strict/.test(v)).length],
  ],
  "④合成提示": (t) => [
    ["will-change", declValues(t, "will-change").length],
  ],
  "⑤容器查詢(已滿額,對照)": (t) => [
    ["@container", n(t, /@container\b/gi)],
    ["container-type", declValues(t, "container-type").length],
  ],
};

/* 核心＝①②③（containment 本身）；④⑤不計入 */
const CORE = ["①", "②", "③"];

const OPP = (t, html) => [
  ["🔴JS虛擬捲動(scrollTop)", n(html, /scrollTop/gi)],
  ["🔴IntersectionObserver", n(html, /IntersectionObserver/gi)],
  ["🔴overflow:hidden(意外隔離)", n(t, /overflow(?:-[xy])?\s*:\s*hidden\b/gi)],
  ["line-height(尺沒壞)", declValues(t, "line-height").length],
  ["border-radius(尺沒壞)", declValues(t, "border-radius").length],
];

const rank = [];
for (const url of process.argv.slice(2)) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1]).filter(Boolean)
      .map((h) => { try { return new URL(h, finalUrl).href; } catch { return null; } })
      .filter(Boolean);

    let css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)].map((x) => x[1]).join("\n");
    let fp = css.length, off = 0;
    const offsite = [];
    for (const hh of [...new Set(hrefs)].slice(0, 25)) {
      const isOff = new URL(hh).origin !== origin;
      try {
        const s = (await get(hh)).text;
        css += "\n" + s;
        if (isOff) { offsite.push(new URL(hh).hostname); off += s.length; } else fp += s.length;
      } catch {}
    }
    const t = mask(css);

    /* G-34：示範碼單獨計數，不計入核心 */
    const demo = [...html.matchAll(/<(?:code|pre)[^>]*>([\s\S]*?)<\/(?:code|pre)>/gi)]
      .map((x) => x[1]).join("\n");
    const demoHits = n(demo, /content-visibility/gi) + n(demo, /contain-intrinsic/gi) +
                     n(demo, /contain\s*:/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let core = 0, axisHit = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sum = rows.filter(([k]) => !k.startsWith("↳"))
                      .reduce((a, [, v]) => a + (Number(v) || 0), 0);
      if (sum) axisHit++;
      if (CORE.some((c) => axis.startsWith(c))) core += sum;
      console.log(`  ${axis.padEnd(22)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }

    const selCV = selectorsFor(t, "content-visibility");
    const selCI = selectorsFor(t, "contain-intrinsic-(?:size|width|height|block-size|inline-size)");
    const selC  = selectorsFor(t, "contain");
    console.log(`  ↳ 相異選擇器：content-visibility=${selCV.length} contain-intrinsic=${selCI.length} contain=${selC.length}`);
    [["content-visibility", selCV], ["contain-intrinsic", selCI], ["contain", selC]]
      .forEach(([lab, arr]) => { if (arr.length) console.log(`      ${lab}: ${arr.slice(0, 6).join(" | ")}`); });

    console.log(`  ${"對照組".padEnd(22)} ${OPP(t, html).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(22)} <code>/<pre> 內命中=${demoHits}`);
    const spread = selCV.length + selCI.length + selC.length;
    console.log(`  → 🔴核心軸①②③合計=${core}  軸命中=${axisHit}/5  元件擴散=${spread}  （示範碼 ${demoHits} 不計入）`);
    rank.push({ url: finalUrl, core, axisHit, spread, demoHits, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, core: -1, axisHit: 0, spread: 0, demoHits: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 只看核心軸①②③；元件擴散用來分辨「系統」與「單處 hack」）`);
rank.sort((a, b) => b.core - a.core || b.spread - a.spread || b.axisHit - a.axisHit).forEach((r, i) =>
  console.log(
    `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} 軸=${r.axisHit}/5 ` +
    `擴散=${String(r.spread).padStart(2)} 示範碼=${String(r.demoHits).padStart(3)} ` +
    `${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
  )
);
