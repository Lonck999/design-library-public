#!/usr/bin/env node
/* 2026-10-30 tally-strip 例頁產生器：用 bundle 自己的 components.bundle.js 產 HTML（例頁＝元件的真實輸出）
 *   examples/features.html  原站資料（State of CSS 2024 Features 前 10 列，_soc_rows.json 由 captures/stateofcss/page.html 解析）
 *   examples/survey.html    繁中：團隊工具調查（含「換資料」按鈕，只改 --value）
 * 用法：node scripts/_ts-build-2026-10-30.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const B = process.env.BUNDLE_DIR || join(ROOT, "bundles/tally-strip");
const require = createRequire(import.meta.url);
const TS = require(join(B, "components/components.bundle.js"));

/* 原站列：直接從 capture 的 page.html 解析（不手打數字） */
const html = readFileSync(join(ROOT, "captures/stateofcss/page.html"), "utf8");
const E = { "#129DC0": "used", "#AEEFFF": "heard", "#8B8085": "never" };
const S = { "#5ce593": "pos", "#8B8085": "neu", "#e45959": "neg" };
const rows = [];
for (const chunk of html.split('<div class="chart-row chart-subgrid').slice(1)) {
  const head = chunk.match(/chart-row-heading[^>]*>([\s\S]*?)<\/h3>/);
  const name = head ? head[1].replace(/<[^>]+>/g, "") : "";
  const cnt = chunk.match(/chart-respondent-count[^>]*>[\s\S]*?([\d,]+)</);
  const segs = [...chunk.matchAll(/--percentageValue:\s*([\d.]+);\s*--experienceColor1:\s*(#\w+);[^"]*?--sentimentColor1:\s*(#\w+)/g)];
  if (!segs.length) continue;
  const groups = [];
  for (const [, p, e, s] of segs) {
    const k = E[e]; if (!k) throw new Error("未知經驗色 " + e);
    if (!groups.length || groups.at(-1).kind !== k) groups.push({ kind: k, segs: [] });
    groups.at(-1).segs.push({ value: Number(p), sentiment: S[s] || "neu" });
  }
  rows.push({ label: name.replace(/Baseline: [A-Za-z ]+/, "").trim(), meta: cnt ? cnt[1] : "", groups });
}
if (rows.length < 5) throw new Error(`只解析到 ${rows.length} 列`);

const shell = (lang, title, side, main) => `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} — Tally Strip</title>
<link rel="stylesheet" href="../styles.css">
</head>
<body>
<a class="ts-skip" href="#main">${lang === "en" ? "Skip to content" : "跳到內容"}</a>
<div class="ts-page">
<nav class="ts-side" aria-label="${lang === "en" ? "Sections" : "章節"}">
  <a class="ts-brand" href="#">${lang === "en" ? "State of CSS" : "團隊工具調查"}</a>
  <ol>${side.map((s, i) => `<li><a href="#"${i === 1 ? ' aria-current="page"' : ""}>${s}</a></li>`).join("")}</ol>
</nav>
<main class="ts-main" id="main">
${main}
<footer class="ts-foot">${lang === "en" ? "Data: State of CSS 2024 (Devographics). Reconstructed with Tally Strip — every segment carries only its own number." : "資料為示意。每一段只帶自己的數字，起點與縫由 CSS 決定。"}</footer>
</main>
</div>
</body>
</html>
`;

const controls = (lang) => `<fieldset class="ts-seg-control">
  <legend>${lang === "en" ? "Group by" : "分組方式"}</legend>
  <label><input type="radio" name="by" value="experience" checked>${lang === "en" ? "Experience" : "經驗"}</label>
  <label><input type="radio" name="by" value="sentiment">${lang === "en" ? "Sentiment" : "評價"}</label>
</fieldset>`;
const legend = (lang) => TS.Legend({ items: [
  { color: "var(--ts-exp-used)", text: lang === "en" ? "Used it" : "用過" },
  { color: "var(--ts-exp-heard)", text: lang === "en" ? "Heard of it" : "聽過" },
  { color: "var(--ts-exp-never)", text: lang === "en" ? "Never heard" : "沒聽過" },
] }) + TS.Legend({ line: true, items: [
  { color: "var(--ts-sent-pos)", text: lang === "en" ? "Positive" : "正面" },
  { color: "var(--ts-sent-neu)", text: lang === "en" ? "Neutral" : "中性" },
  { color: "var(--ts-sent-neg)", text: lang === "en" ? "Negative" : "負面" },
] });

/* 分組切換要包在同一個 figure 內，:has() 才看得到 radio */
const figure = (lang, title, data) => {
  const strip = TS.Strip({ title, rows: data });
  return strip.replace('<figure class="ts-figure">', `<figure class="ts-figure"><div class="ts-block__head">${controls(lang)}${legend(lang)}</div>`);
};

/* ── features.html（原站資料）── */
const en = rows.map((r) => ({ ...r, groups: r.groups.map((g) => ({ ...g, name: { used: "Used it", heard: "Heard of it", never: "Never heard" }[g.kind] })) }));
writeFileSync(join(B, "examples/features.html"), shell("en", "Features",
  ["Introduction", "Features", "Layout", "Shapes & Graphics", "Colors", "Interactions", "Typography", "Other Tools"],
  `<h1 class="ts-title">Features</h1>
<p class="ts-lede">Each row is one feature. Each segment carries a single inline <code>--value</code>; the stylesheet turns it into a width. There is no <code>--offset</code> in the data — the next segment simply starts where the previous one ends.</p>
<div class="ts-kpis">${TS.Kpi({ label: "Respondents", value: "9,704" })}${TS.Kpi({ label: "Features", value: rows.length })}${TS.Kpi({ label: "Segments", value: rows.reduce((a, r) => a + r.groups.reduce((b, g) => b + g.segs.length, 0), 0) })}</div>
<section class="ts-block" aria-labelledby="h-all">
<h2 class="ts-section-title" id="h-all">All Features</h2>
${figure("en", "Experience and sentiment by feature", en)}
</section>
<section class="ts-block" aria-labelledby="h-how">
<h2 class="ts-section-title" id="h-how">How a row is written</h2>
<div class="ts-code"><pre>&lt;ol class="ts-strip" style="<span class="k">--total</span>:<span class="v">99.33</span>"&gt;
  &lt;li class="ts-group ts-group--used" style="<span class="k">--part</span>:<span class="v">75.29</span>"&gt;
    &lt;ol class="ts-group__segs"&gt;
      &lt;li class="ts-seg ts-seg--pos" style="<span class="k">--value</span>:<span class="v">34.83</span>"&gt;…&lt;/li&gt;
      &lt;li class="ts-seg ts-seg--neu" style="<span class="k">--value</span>:<span class="v">39.41</span>"&gt;…&lt;/li&gt;</pre></div>
<p class="ts-prose">${TS.Button({ text: "Share" })} ${TS.Button({ text: "Download data", solid: true })}</p>
</section>`));

/* ── survey.html（繁中，可換資料）── */
const zhName = { used: "用過", heard: "聽過", never: "沒聽過" };
const mk = (label, meta, a) => ({ label, meta, groups: [
  { kind: "used", name: zhName.used, segs: [{ value: a[0], sentiment: "pos" }, { value: a[1], sentiment: "neu" }, { value: a[2], sentiment: "neg" }] },
  { kind: "heard", name: zhName.heard, segs: [{ value: a[3], sentiment: "pos" }, { value: a[4], sentiment: "neu" }, { value: a[5], sentiment: "neg" }] },
  { kind: "never", name: zhName.never, segs: [{ value: a[6], sentiment: "neu" }] },
] });
const zh = [
  mk("容器查詢", "124 人", [38, 14, 2, 18, 9, 3, 16]),
  mk("層疊圖層 @layer", "118 人", [21, 12, 5, 22, 15, 4, 21]),
  mk("錨點定位", "97 人", [6, 3, 1, 25, 18, 7, 40]),
  mk("檢視轉場", "109 人", [12, 6, 2, 30, 20, 5, 25]),
  /* 🔴 負評大到畫得出字的一列：第一版四列負評都 ≤7%，段內數值字全被隱藏 ⇒ 「負面色對深色字對比」這條斷言走不到（負向控制抓到） */
  mk("CSS-in-JS", "131 人", [18, 9, 16, 11, 7, 9, 30]),
];
writeFileSync(join(B, "examples/survey.html"), shell("zh-Hant", "團隊工具調查",
  ["說明", "CSS 新功能", "框架", "建置工具", "測試"],
  `<h1 class="ts-title">CSS 新功能</h1>
<p class="ts-lede">每一列是一個功能，每一段只帶自己的 <code>--value</code>。按「換一季的資料」只會改每段的數字，長條的起點、縫、顏色都不必重算。</p>
<p>${TS.Button({ text: "換一季的資料", solid: true }).replace("<button", '<button id="swap"')} ${TS.Button({ text: "匯出 CSV" })}</p>
<section class="ts-block" aria-labelledby="h-zh">
<h2 class="ts-section-title" id="h-zh">2026 第三季</h2>
${figure("zh", "各功能的使用經驗與評價", zh)}
</section>
<section class="ts-block">
${TS.Card({ title: "為什麼不用 offset", text: "原站每段都要上游算好起點（--offset）並把段間的縫算進去；換資料時整列重算。這裡起點交給 flex，縫用陰影畫在段頭，資料只剩每段自己的數字。" })}
</section>
<script src="../components/components.bundle.js"></script>
<script>
  (function () {
    var q4 = [[44,12,2,15,8,2,17],[26,13,4,20,14,3,20],[11,5,2,27,16,6,33],[18,8,3,28,17,4,22],[14,8,19,9,6,12,32]];
    var q3 = ${JSON.stringify(zh.map((r) => r.groups.flatMap((g) => g.segs.map((s) => s.value))))};
    var on = false;
    document.getElementById("swap").addEventListener("click", function () {
      on = !on;
      var data = on ? q4 : q3;
      document.querySelectorAll(".ts-strip").forEach(function (el, i) { TallyStrip.update(el, data[i]); });
      document.getElementById("h-zh").textContent = on ? "2026 第四季" : "2026 第三季";
    });
  })();
</script>`));
console.log(`✔ features.html（${rows.length} 列）、survey.html（${zh.length} 列）`);
