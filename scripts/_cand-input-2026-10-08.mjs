#!/usr/bin/env node
/* 2026-10-08 候選站實測：新維度「介面知道使用者用什麼在操作它」（輸入裝置能力）
 *
 * ── 為什麼問這個維度（資料找出來的，不是憑印象）──
 *   bash scripts/_gap2-2026-10-08.sh（59 bundle / 70 capture）量到一整叢：
 *     @media (hover:)      bundle=0   capture=702  ← 🔴 真空缺，而真實網站大量在用
 *     @media (pointer:)    bundle=0   capture=231
 *     any-hover/any-pointer bundle=0  capture=214
 *     touch-action         bundle=0   capture=110
 *     overscroll-behavior  bundle=0   capture=53
 *     scrollbar-gutter     bundle=0   capture=12
 *     ::-webkit-scrollbar  bundle=2   capture=300
 *   對照組 line-height 520 / border-radius 565 證明尺沒壞。
 *
 *   🔴 **本輪的提問方式與前幾輪不同，這是今晚學到的一課**：
 *      _gap-2026-10-08.sh 的四個叢集（H reading-flow / I @counter-style /
 *      J contrast-color / K @function）是**憑印象挑「很新的規格」**，
 *      結果 59 站實測全部落空 —— 與 form-stateful 的 :user-invalid、
 *      @scope 完全同形：**規格存在、瀏覽器支援、但整個生態還沒開始用**。
 *      本輪改成「capture 側非零 ＝ 真實網站確實在用」＋「bundle 側 0 ＝ 庫裡沒人講」
 *      兩個條件同時成立，才算可以做得出來的缺口。
 *
 * ── 與既有 bundle 的分界（G-22）──
 *   preference-adaptive（contrast-yield / nhs-forced）問的是**使用者的偏好設定**
 *   （prefers-contrast / forced-colors / prefers-reduced-motion）。
 *   🔴 本維度問的是**輸入裝置的硬體能力** —— 那不是偏好，是事實：
 *      有沒有 hover 這個動作可用、指標精度是粗還是細、
 *      捲動是手指推的還是滾輪轉的。
 *   實測確認全庫 59 份 bundle 對 hover/pointer 能力查詢是 **0 處**。
 *
 * ── 要找的是（軸） ──
 *   ①hover 能力查詢      @media (hover: hover) / (hover: none)
 *                        🔴 核心。它取代的是「所有裝置都給 :hover 效果」，
 *                           而觸控裝置上 :hover 會黏住（點一下之後樣式留著）
 *   ②指標精度查詢        @media (pointer: coarse|fine|none)
 *                        🔴 核心。粗指標要 44px 命中區，細指標不必 —— 尺寸由能力決定
 *   ③多裝置並存          any-hover / any-pointer（筆電接觸控螢幕、平板接鍵鼠）
 *                        🔴 無替代做法：pointer 只問主要裝置，any-* 問「有沒有任一個」
 *   ④手勢交給瀏覽器      touch-action / overscroll-behavior
 *                        🔴 取代的是 JS preventDefault 攔手勢（會卡住整頁捲動）
 *   ⑤捲軸是版面的一部分   scrollbar-gutter / scrollbar-color / scrollbar-width
 *                        🔴 取代的是 ::-webkit-scrollbar（非標準、只有 Blink）
 *
 * ── 排除（❌不算） ──
 *   - 只有 @media (max-width:)（那是 fluid-intrinsic / grid-composed 那一類，
 *     問的是「視窗多寬」不是「使用者拿什麼在點」）
 *   - 只有 prefers-* 偏好查詢（preference-adaptive 已佔）
 *   - 🔴 只有 ::-webkit-scrollbar 而沒有標準屬性 —— 那是「裝飾捲軸」不是
 *     「把捲軸算進版面」，而且 capture 側 300 處證明它是舊做法（列為對照組）
 *   - 只有 touch-action: manipulation 一處（＝修雙擊縮放的 hack，不是系統）
 *   - 🔴 只在示範碼裡出現（<code>/<pre> 單獨計數，G-34）
 *
 * 遵循 G-7 / G-14 / G-20 / G-34 / G-143
 *
 * 用法：node scripts/_cand-input-2026-10-08.mjs <url> [...]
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

/* 🔴 2026-10-08 當場修的真 bug（第一次猜錯方向，見下）：
 *    pattern 用 `(...)` 包起來當捕獲組 ⇒ 若呼叫端自己的 pattern 也帶括號
 *    （軸④傳的是 `overscroll-behavior(-[xyi]\w*)?`），那個括號會變成
 *    **第 2 個捕獲組**，於是 `m[2]` 拿到的是 `-x` 之類的後綴而不是值，
 *    在沒有後綴時直接是 undefined ⇒ `.trim()` 擲 TypeError。
 *    ⇒ obsidian / tldraw / base-ui 三站整站被 catch 判成 ✗。
 *
 * 🔴 這個 bug 的危險在於它偽裝成「抓取失敗」：
 *    輸出長得像網路問題（而且「CSS 第一方 149KB」那行已經先印出來了），
 *    若照著它的字面意思記進 BACKLOG，就會把三個**可能合格**的站
 *    永久記成「抓不到」。同 G-71「量測沒跑會偽裝成判準不成立」。
 *
 * ⚠️ 附帶記一筆我自己的流程錯誤：第一次我**猜**是 `capQueries` 的
 *    `m[1]` 為 undefined，直接動手改那裡 —— 改完照樣炸。
 *    正確做法（G-11）是先把 stack 印出來觀察，而 catch 只印 e.message
 *    把 stack 吞掉了（G-98 同形）。
 *
 * ✅ 修法：把兩層括號都改成**非捕獲組** `(?:...)`，值固定在 m[1]。
 */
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

/* 逐一列出能力查詢的「條件原文」—— 用來分辨 (hover: hover) 與 (hover: none) 兩個方向
 *
 * 🔴 2026-10-08 當場修的 bug：第一版寫 `m[1].replace(...)`，而 `[^{]{0,160}`
 *    在 `@media{` 這種（壓縮後的空條件）或巨量 CSS 的某些位置上會讓捕獲組
 *    為 undefined ⇒ 擲 "Cannot read properties of undefined (reading 'trim')"
 *    ⇒ 整站被 catch 判成 ✗，而 tldraw / obsidian / base-ui 三站的
 *    「CSS 第一方 …KB」那行**已經印出來了** ——
 *    🔴 看起來像「抓取失敗」，實際上是我的量測器自己壞掉。
 *    這正是 G-71「量測沒跑會偽裝成判準不成立」的同一個形狀：
 *    若不修，那三站會被誤記成「抓不到」而永久排除。
 */
function capQueries(t) {
  const out = [];
  for (const m of t.matchAll(/@media([^{]{0,160})\{/gi)) {
    const cond = (m[1] ?? "").replace(/\s+/g, " ").trim();
    if (!cond) continue;
    if (/\b(any-)?(hover|pointer)\s*:/i.test(cond)) out.push(cond.slice(0, 90));
  }
  return out;
}

const AXES = {
  "①hover能力": (t) => [
    ["(hover:hover)", n(t, /@media[^{]*\(\s*hover\s*:\s*hover\s*\)/gi)],
    ["(hover:none)", n(t, /@media[^{]*\(\s*hover\s*:\s*none\s*\)/gi)],
  ],
  "②指標精度": (t) => [
    ["(pointer:fine)", n(t, /@media[^{]*\(\s*pointer\s*:\s*fine\s*\)/gi)],
    ["(pointer:coarse)", n(t, /@media[^{]*\(\s*pointer\s*:\s*coarse\s*\)/gi)],
    ["(pointer:none)", n(t, /@media[^{]*\(\s*pointer\s*:\s*none\s*\)/gi)],
  ],
  "③多裝置並存": (t) => [
    ["any-hover", n(t, /@media[^{]*\(\s*any-hover\s*:/gi)],
    ["any-pointer", n(t, /@media[^{]*\(\s*any-pointer\s*:/gi)],
  ],
  "④手勢交給瀏覽器": (t) => [
    ["touch-action", declValues(t, "touch-action").length],
    ["overscroll-behavior", declValues(t, "overscroll-behavior(-[xyi]\\w*)?").length],
  ],
  "⑤捲軸算進版面": (t) => [
    ["scrollbar-gutter", declValues(t, "scrollbar-gutter").length],
    ["scrollbar-color", declValues(t, "scrollbar-color").length],
    ["scrollbar-width", declValues(t, "scrollbar-width").length],
  ],
};

/* 核心＝①②③（能力查詢本身）；④⑤是配套，單獨有它不構成本維度 */
const CORE = ["①", "②", "③"];

const OPP = (t) => [
  ["🔴::-webkit-scrollbar(舊做法)", n(t, /::-webkit-scrollbar/gi)],
  ["🔴max-width查詢(是RWD不是本維度)", n(t, /@media[^{]*max-width\s*:/gi)],
  ["🔴prefers-*(preference-adaptive已佔)", n(t, /@media[^{]*prefers-/gi)],
  ["裸:hover(不分裝置)", n(t, /:hover\b/gi)],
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

    const demo = [...html.matchAll(/<(?:code|pre)[^>]*>([\s\S]*?)<\/(?:code|pre)>/gi)]
      .map((x) => x[1]).join("\n");
    const demoHits = n(demo, /hover\s*:\s*(hover|none)/gi) + n(demo, /pointer\s*:\s*(fine|coarse)/gi) +
                     n(demo, /touch-action/gi) + n(demo, /scrollbar-gutter/gi);

    console.log(`\n${"=".repeat(74)}\n${finalUrl}`);
    console.log(
      `CSS 第一方 ${(fp / 1024).toFixed(0)}KB / 外站 ${(off / 1024).toFixed(0)}KB` +
      (offsite.length ? `  ⚠ offsite: ${[...new Set(offsite)].join(", ")}` : "  ✅ 全第一方")
    );

    let core = 0, axisHit = 0;
    for (const [axis, fn] of Object.entries(AXES)) {
      const rows = fn(t);
      const sum = rows.reduce((a, [, v]) => a + (Number(v) || 0), 0);
      if (sum) axisHit++;
      if (CORE.some((c) => axis.startsWith(c))) core += sum;
      console.log(`  ${axis.padEnd(16)} ${rows.map(([k, v]) => `${k}=${v}`).join("  ")}`);
    }
    const q = capQueries(t);
    if (q.length) {
      console.log(`  ↳ 能力查詢條件逐一列出（${q.length} 個，前 10）：`);
      [...new Set(q)].slice(0, 10).forEach((x, i) => console.log(`      ${i + 1}. @media ${x}`));
    }
    console.log(`  ${"對照組".padEnd(16)} ${OPP(t).map(([k, v]) => `${k}=${v}`).join("  ")}`);
    console.log(`  ${"示範碼(不算證據)".padEnd(16)} <code>/<pre> 內命中=${demoHits}`);
    console.log(`  → 🔴核心軸①②③合計=${core}  軸命中=${axisHit}/5  （示範碼 ${demoHits} 不計入）`);
    rank.push({ url: finalUrl, core, axisHit, demoHits, uniqQ: new Set(q).size, offsite: [...new Set(offsite)] });
  } catch (e) {
    console.log(`\n${"=".repeat(74)}\n${url}\n  ✗ ${e.message}`);
    rank.push({ url, core: -1, axisHit: 0, demoHits: 0, uniqQ: 0, err: e.message });
  }
}

console.log(`\n${"#".repeat(74)}\n排名（🔴 只看核心軸①②③；軸命中越多代表越是「一整套」而非試用）`);
rank.sort((a, b) => b.core - a.core || b.axisHit - a.axisHit).forEach((r, i) =>
  console.log(
    `${String(i + 1).padStart(2)}. core=${String(r.core).padStart(3)} 軸=${r.axisHit}/5 ` +
    `相異條件=${String(r.uniqQ).padStart(2)} 示範碼=${String(r.demoHits).padStart(3)} ` +
    `${r.err ? "✗ " + r.err : (r.offsite?.length ? "⚠offsite" : "✅第一方")} ${r.url}`
  )
);
