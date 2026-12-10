#!/usr/bin/env node
/* 2026-10-10 候選站實測：新維度「捲動的邊界由 CSS 宣告，不是用 JS 攔事件」
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   承 10-08 的教訓（G-170）：**不問「哪個新規格很酷」，
 *   改問「capture 側有真實訊號、而 bundle 側是 0」的軸**。
 *   bash scripts/_gap2-2026-10-08.sh 今晚重跑（61 bundle / 72 capture）：
 *
 *     overscroll-behavior   bundle=0   capture=56   ← 🔴 真空缺
 *     scrollbar-gutter      bundle=2   capture=12   ← 幾乎真空（僅 radix-input 2 處）
 *   並補量（同一把尺，見下方 _gap 追加列）：
 *     overflow-anchor       bundle=0   capture=61   ← 🔴 真空缺且 capture 側量最大
 *     scroll-padding        bundle=1   capture=60
 *     scroll-margin         bundle=1   capture=70
 *
 *   對照組 line-height 536 / border-radius 582 證明尺沒壞。
 *   ⇒ 兩個條件同時成立（真實網站大量在用 ＋ 庫裡沒人講），才算可做的缺口。
 *
 * ── 與既有 bundle 的分界（G-22，這維度特別容易撞）──
 *   🔴 全庫已有五份碰「捲動」，但問的都不是「邊界」：
 *     snap-compass      scroll-snap     → 捲動**落在哪個點**（對齊）
 *     agent-reel        scroll-driven   → 動畫**進度綁捲動位置**
 *     relay-passage     view-transition → 換頁時的**連續性**
 *     transit-sequence  scroll-timeline → 多段**時間軸編排**
 *     scroll-cinema     scroll-linked   → 捲動當**播放頭**
 *   🔴 本維度問的是**捲動容器的邊界行為**：捲到底之後誰接手、
 *      內容在上方插入時閱讀位置會不會跳、捲軸出現時版面會不會位移。
 *      那是「邊界與守恆」，不是「位置與進度」。
 *   實測確認：五份 bundle 的 CSS 對 overscroll-behavior / overflow-anchor
 *   是 0 處（見 _gap2 的 bundle 側「真空缺」）。
 *
 * ── 要找的是（軸） ──
 *   ①捲動鏈截斷        overscroll-behavior: contain|none
 *                      🔴 核心。取代的是 JS 在 wheel/touchmove 上 preventDefault
 *                         （那會連帶卡住整頁捲動，且在 iOS 上失效）
 *   ②閱讀位置錨定      overflow-anchor
 *                      🔴 核心。取代的是「存 scrollTop → 內容插入 → 還原 scrollTop」
 *                         這套 JS 補償；它是**關掉 UA 的自動錨定**才需要宣告，
 *                         所以出現 `none` 也算在用（是在指定由誰負責）
 *   ③捲軸槽預留        scrollbar-gutter: stable
 *                      🔴 核心。取代的是「量 window.innerWidth - clientWidth
 *                         再補 padding-right」避免 modal 開啟時版面橫跳
 *   ④落點補償          scroll-padding-* / scroll-margin-*
 *                      配套：sticky header 蓋住 anchor 落點的修法
 *   ⑤裁切邊界          overflow: clip ＋ overflow-clip-margin
 *                      配套：clip 不建立捲動容器（hidden 會），所以不會意外變成可捲
 *
 * ── 排除（❌不算） ──
 *   - 只有 scroll-behavior: smooth（那是**捲動的動畫**，不是邊界；而且
 *     capture 側 bundle 側都大量存在，不是缺口）
 *   - 只有 scroll-snap-*（snap-compass 已佔，問的是落點對齊）
 *   - 只有 ::-webkit-scrollbar（非標準、只有 Blink ＝舊做法，列為對照組）
 *   - 🔴 只有 overscroll-behavior: contain 單獨一處在 body/html 上
 *     （＝修 iOS 橡皮筋的 hack，不是系統）—— 要看它出現在**幾個元件**上
 *   - 🔴 只在示範碼 <code>/<pre> 裡出現（G-34，單獨計數不計入核心）
 *
 * 遵循 G-7 / G-14 / G-20 / G-22 / G-34 / G-71 / G-143 / G-170
 *
 * 用法：node scripts/_cand-scrollbound-2026-10-10.mjs <url> [...]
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
const BAD = ["unset", "initial", "revert", "inherit", "revert-layer"];
const n = (t, re) => (t.match(re) || []).length;

/* 🔴 G-71 + 10-08 的 bug：pattern 兩層都必須是非捕獲組 (?:...)，
 *    否則呼叫端自己帶的括號會變成第 2 個捕獲組 ⇒ m[1] 錯位 ⇒ undefined.trim()
 *    ⇒ 整站被 catch 判成「✗ 抓不到」，而那偽裝成網路問題。 */
function declValues(t, prop) {
  const out = [];
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  for (const m of t.matchAll(re)) {
    const v = (m[1] ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (!v || BAD.includes(v)) continue;
    out.push(v.slice(0, 44));
  }
  return out;
}

/* 🔴 「用在幾個元件上」才分得出「系統」與「hack」（排除判準第 4 條）。
 *    抓宣告往前回看的選擇器文字，去重後數有幾個相異選擇器。 */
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
  "①捲動鏈截斷": (t) => [
    ["overscroll-behavior", declValues(t, "overscroll-behavior(?:-[xyib]\\w*)?").length],
    ["↳contain|none", declValues(t, "overscroll-behavior(?:-[xyib]\\w*)?")
      .filter((v) => /contain|none/.test(v)).length],
  ],
  "②閱讀位置錨定": (t) => [
    ["overflow-anchor", declValues(t, "overflow-anchor").length],
  ],
  "③捲軸槽預留": (t) => [
    ["scrollbar-gutter", declValues(t, "scrollbar-gutter").length],
    ["↳stable", declValues(t, "scrollbar-gutter").filter((v) => /stable/.test(v)).length],
  ],
  "④落點補償": (t) => [
    ["scroll-padding", declValues(t, "scroll-padding(?:-[a-z-]+)?").length],
    ["scroll-margin", declValues(t, "scroll-margin(?:-[a-z-]+)?").length],
  ],
  "⑤裁切邊界": (t) => [
    ["overflow:clip", n(t, /overflow(?:-[xy])?\s*:\s*clip\b/gi)],
    ["overflow-clip-margin", declValues(t, "overflow-clip-margin").length],
  ],
};

/* 核心＝①②③（邊界行為本身）；④⑤是配套，單獨有它不構成本維度 */
const CORE = ["①", "②", "③"];

const OPP = (t, html) => [
  ["🔴::-webkit-scrollbar(舊做法)", n(t, /::-webkit-scrollbar/gi)],
  ["🔴scroll-behavior(是動畫不是邊界)", declValues(t, "scroll-behavior").length],
  ["🔴scroll-snap(snap-compass已佔)", declValues(t, "scroll-snap-[a-z]+").length],
  ["🔴JS攔手勢(preventDefault)", n(html, /preventDefault/gi)],
  ["line-height(尺沒壞)", declValues(t, "line-height").length],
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
    const demoHits = n(demo, /overscroll-behavior/gi) + n(demo, /overflow-anchor/gi) +
                     n(demo, /scrollbar-gutter/gi) + n(demo, /overflow-clip-margin/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let core = 0, axisHit = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      /* ↳ 開頭的是細分項，不重複計入總和 */
      const sum = rows.filter(([k]) => !k.startsWith("↳"))
                      .reduce((a, [, v]) => a + (Number(v) || 0), 0);
      if (sum) axisHit++;
      if (CORE.some((c) => axis.startsWith(c))) core += sum;
      console.log(`  ${axis.padEnd(16)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }

    /* 🔴 「用在幾個元件上」—— 分辨系統與 hack */
    const selOB = selectorsFor(t, "overscroll-behavior(?:-[xyib]\\w*)?");
    const selOA = selectorsFor(t, "overflow-anchor");
    const selSG = selectorsFor(t, "scrollbar-gutter");
    console.log(`  ↳ 相異選擇器數：overscroll=${selOB.length} overflow-anchor=${selOA.length} scrollbar-gutter=${selSG.length}`);
    [["overscroll", selOB], ["overflow-anchor", selOA], ["scrollbar-gutter", selSG]]
      .forEach(([lab, arr]) => {
        if (arr.length) console.log(`      ${lab}: ${arr.slice(0, 6).join(" | ")}`);
      });

    console.log(`  ${"對照組".padEnd(16)} ${OPP(t, html).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(16)} <code>/<pre> 內命中=${demoHits}`);
    const spread = selOB.length + selOA.length + selSG.length;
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
