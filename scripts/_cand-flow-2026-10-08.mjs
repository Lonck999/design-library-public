#!/usr/bin/env node
/* 2026-10-08 候選站實測：新維度「焦點順序由版面決定」（H）＋「條件與函式寫在 CSS 裡」（K）
 *
 * ── 為什麼問這兩個維度（缺席維度量測：bash scripts/_gap-2026-10-08.sh）──
 *   59 bundle / 70 capture 裡：
 *     H: reading-flow        bundle=0  capture=0   ← 完全缺席
 *        reading-order       bundle=0  capture=0   ← 完全缺席
 *        🔴 而對照組 order: 571/3958 —— 「視覺重排」大量在用，
 *           代表這個問題（焦點順序與視覺順序脫鉤）在庫裡 571 處都存在卻沒人處理
 *     K: @function           bundle=0  capture=0
 *        if()                bundle=0  capture=0
 *        sibling-index()     bundle=0  capture=1（capline-trim）
 *        sibling-count()     bundle=0  capture=0
 *   對照組 line-height 520/10405、border-radius 565/4359、content 238/26826 證明尺沒壞。
 *
 *   🔴 四格配額缺口全部已被實測封鎖並寫進 BACKLOG（form-stateful 09-28、
 *      vertical-writing 09-28、metric-derived-spacing 10-04+10-06、
 *      cjk-line-breaking 10-06），10-07 的 D(@scope)/G(shape-outside) 亦已封鎖，
 *      而 10-07 的 E(scroll-state)/F(內容決定端點) 經本次複量 bundle=9~13，
 *      **不是缺席維度**（已被 agent-reel / relay-passage / snap-compass / transit-sequence 涵蓋）。
 *      故依 G-19/G-25 改問這兩個新叢集。
 *
 * ── H 要找的是（軸） ──
 *   ①焦點順序跟著版面     reading-flow: flex-visual | flex-flow | grid-rows |
 *                         grid-columns | grid-order | source-order
 *                         🔴 它取代的是「改了 order 之後焦點順序就錯了，只能回頭改 DOM」
 *   ②單項順序微調         reading-order: <integer>
 *                         🔴 無任何 CSS 以外等價做法（tabindex 正值會污染全頁順序）
 *   ③與重排並用的證據     同一份 CSS 裡 order/row-reverse/dense 與 ①② 並存
 *                         ＝真的在解「我重排了版面所以要修焦點順序」
 *
 * ── K 要找的是（軸） ──
 *   ①CSS 自訂函式         @function --name(--arg) { result: ... }
 *   ②CSS 內聯條件         if(style(--x: y): a; else: b)
 *   ③元素在兄弟中的序號   sibling-index() / sibling-count()
 *                         🔴 取代的是 :nth-child(1){--i:1} :nth-child(2){--i:2} 手寫階梯
 *
 * ── 排除（❌不算） ──
 *   - 只有 order / flex-direction: row-reverse（那正是本維度 H 要修正的做法）
 *   - 只有 tabindex 正值（同上，順序由作者手設且會污染全頁）
 *   - 只有 @supports 偵測（偵測它 ≠ 拿它當設計系統，G-20 的精神）
 *   - 🔴 只在「講這個特性的那一段示範碼」裡出現（教學站最常見的假陽性）
 *     → 本腳本把 <code>/<pre> 區塊的內容單獨計數，與真的 CSS 分開報
 *   - 只有 :nth-child 手寫階梯（那是 K 要取代的做法，列為對照組）
 *
 * 遵循：
 *   G-7   CSS 必須第一方（offsite 標出來）
 *   G-14  選站前提要實測，不能靠印象
 *   G-20  只算有真正值的宣告，排除 unset/initial/revert/inherit；預設值不算「用了它」
 *   G-34  🔴 不可字串比對整份 HTML —— 內文裡的字不是技術證據
 *         → 故 CSS 與 HTML 示範碼分開計數
 *   G-143 網域否決查詢另外用 check_prior_verdict.py 做
 *
 * 用法：node scripts/_cand-flow-2026-10-08.mjs <url> [...]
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
      redirect: "follow",
      signal: ac.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { text: await r.text(), finalUrl: r.url };
  } finally {
    clearTimeout(t);
  }
}

/* 把 CSS 註解換成等長空白（保留行號），避免註解裡的字被當成宣告 */
const mask = (c) => c.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, " "));

const BAD = ["unset", "initial", "revert", "inherit", "revert-layer"];
/* 🔴 G-20：reading-flow 的預設值是 normal，reading-order 的預設是 0 —— 都不算「用了它」 */
const DEFAULTS = { "reading-flow": ["normal"], "reading-order": ["0"] };

const n = (t, re) => (t.match(re) || []).length;

/* 逐一列出宣告的「值」，用來分辨真用與預設值 */
function declValues(t, prop) {
  const out = [];
  const re = new RegExp(`(?:^|[;{\\s])(?:${prop})\\s*:\\s*([^;}!]+)`, "gi");
  for (const m of t.matchAll(re)) {
    const v = (m[1] ?? "").trim().toLowerCase().replace(/\s+/g, " ");
    if (BAD.includes(v)) continue;
    if ((DEFAULTS[prop.replace(/\\/g, "")] || []).includes(v)) continue;
    out.push(v.slice(0, 40));
  }
  return out;
}

const H_AXES = {
  "①焦點跟著版面": (t) => {
    const v = declValues(t, "reading-flow");
    return [["reading-flow(真值)", v.length], ["↳值", v.slice(0, 6).join(" / ") || "—"]];
  },
  "②單項順序微調": (t) => {
    const v = declValues(t, "reading-order");
    return [["reading-order(非0)", v.length], ["↳值", v.slice(0, 6).join(" / ") || "—"]];
  },
  "③與重排並用": (t) => [
    ["order(對照:要修的)", declValues(t, "order").length],
    ["row/column-reverse", n(t, /flex-direction\s*:\s*(row|column)-reverse/gi)],
    ["grid-auto-flow:dense", n(t, /grid-auto-flow\s*:[^;}]*\bdense\b/gi)],
  ],
};

const K_AXES = {
  "①CSS自訂函式": (t) => [["@function", n(t, /@function\b/gi)]],
  "②CSS內聯條件": (t) => [
    ["if(", n(t, /[^-a-z]if\s*\(/gi)],
    ["if(style(", n(t, /[^-a-z]if\s*\([^)]*style\s*\(/gi)],
  ],
  "③兄弟序號": (t) => [
    ["sibling-index(", n(t, /sibling-index\s*\(/gi)],
    ["sibling-count(", n(t, /sibling-count\s*\(/gi)],
  ],
};

/* 🔴 對照組＝本維度要「取代」的做法。這些數字高不扣分，
 *    但若核心軸為 0 而這些很高，就證明該站是用舊做法在解同一個問題（不合格） */
const OPP = (t, html) => [
  ["🔴tabindex正值(對照)", n(html, /tabindex\s*=\s*["']?[1-9]/gi)],
  ["🔴:nth-child階梯(對照)", n(t, /:nth-child\s*\(\s*\d+\s*\)/gi)],
  ["🔴@supports偵測(不算用)", n(t, /@supports[^{]*(reading-flow|reading-order|sibling-index|@function)/gi)],
  ["🔴line-height(尺沒壞)", declValues(t, "line-height").length],
];

const urls = process.argv.slice(2);
const rank = [];

for (const url of urls) {
  try {
    const { text: html, finalUrl } = await get(url);
    const origin = new URL(finalUrl).origin;
    const hrefs = [...html.matchAll(/<link[^>]+rel=["']?stylesheet["']?[^>]*>/gi)]
      .map((x) => (x[0].match(/href=["']([^"']+)["']/) || [])[1])
      .filter(Boolean)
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
        if (isOff) { offsite.push(new URL(hh).hostname); off += s.length; }
        else fp += s.length;
      } catch {}
    }
    const t = mask(css);

    /* 🔴 G-34：示範碼單獨計數。<code>/<pre> 裡的 reading-flow 是「在講它」，
     *    不是「在用它」—— 教學站必然大量命中，這一欄用來把它們辨識出來。 */
    const demo = [...html.matchAll(/<(?:code|pre)[^>]*>([\s\S]*?)<\/(?:code|pre)>/gi)]
      .map((x) => x[1]).join("\n");
    const demoHits =
      n(demo, /reading-flow/gi) + n(demo, /reading-order/gi) +
      n(demo, /@function/gi) + n(demo, /sibling-index/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let hCore = 0, kCore = 0;
    console.log("  ── H：焦點順序由版面決定 ──");
    for (const [axis, fn] of Object.entries(H_AXES)) {
      const rows = fn(t);
      if (axis.startsWith("①") || axis.startsWith("②")) {
        hCore += Number(rows[0][1]) || 0;
      }
      console.log(`  ${axis.padEnd(16)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    console.log("  ── K：條件與函式寫在 CSS 裡 ──");
    for (const [axis, fn] of Object.entries(K_AXES)) {
      const rows = fn(t);
      kCore += rows.reduce((a, [, v]) => a + (Number(v) || 0), 0);
      console.log(`  ${axis.padEnd(16)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    console.log(`  ${"對照組".padEnd(16)} ${OPP(t, html).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(16)} <code>/<pre> 內命中=${demoHits}`);
    console.log(`  → 🔴H核心=${hCore}  🔴K核心=${kCore}  （示範碼 ${demoHits} 不計入）`);
    rank.push({ url: finalUrl, hCore, kCore, demoHits, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, hCore: -1, kCore: -1, demoHits: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 只看核心軸；示範碼命中數高但核心 0 ＝ 在講它不是在用它）`);
rank
  .sort((a, b) => (b.hCore + b.kCore) - (a.hCore + a.kCore))
  .forEach((r, i) =>
    console.log(
      `${String(i + 1).padStart(2)}. H=${String(r.hCore).padStart(3)} K=${String(r.kCore).padStart(3)} ` +
      `示範碼=${String(r.demoHits).padStart(3)} ` +
      `${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
    )
  );
