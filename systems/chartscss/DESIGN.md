---
version: alpha
name: Plot Cell
themeReinterpretation: false
description: '圖表不是一張畫，是一張表 —— 數字寫在格子裡，CSS 把它讀成長度、角度、頂點。拆解自 chartscss.org（Charts.css v1.1.0 文件站，MIT，VuePress 預設主題）：每張圖都是 <table class="charts-css bar|column|area|line|pie">，每格 td 行內 style="--size:0.4"，charts.min.css 用 width/height: calc(100% * var(--end, var(--size, 1))) 畫長條、clip-path: polygon(0 calc(100% * (1 - var(--start))), 100% calc(100% * (1 - var(--end))), 100% 100%, 0 100%) 畫面積、background: conic-gradient(... calc(1turn * var(--start)) calc(1turn * var(--end)) ...) 畫圓餅。原站實測 node scripts/_pc-origin-2026-10-29.mjs：bar 與 column 頁各 90 條長條「長度 ＝ 軌道 × --size」偏差 0 條；拿掉行內 --size 後長度種類 17 → 4（負向控制）；圓餅 50 片 computed background-image 全是 conic-gradient。⚠ 原站 bar／column 頁 320 格 td 有 280 格沒有文字（示意圖只給 --size 不給值）—— 螢幕閱讀器與 CSS 關掉時讀不到資料，本份把「每格必有可讀值」升成紅線。本份的推進：HTML 寫原值 --value、table 寫 --max，比例由 CSS 算 calc(var(--value) / var(--max))（原站要作者先正規化成 0～1）；長條是 td::before、值文字跟在尾端落在頁面底色上（對比不受系列色影響）；@property 註冊 --size／--start／--end 為 <number> 讓換資料時長度補間；系列色改不透明且白底皆 ≥3:1（原站 75% 透明疊白底黃 1.25、橙 1.54）。bundle 實測 node scripts/_pc-claims-2026-10-29.mjs 82/82（兩頁 × 1280／768／390），負向控制 bash scripts/_pc-negctl-2026-10-29.sh 13/13。value-drawn 第 1 份（1/2）。'
colors:
  # 原站 computed：白底、#333 正文、#FF5577 只畫線；系列色見 tokens/colors.css
  primary: "#D61F4A"
  secondary: "#3686E2"
  tertiary: "#FF5577"
  neutral: "#666666"
  background: "#FFFFFF"
  text: "#333333"
  ink: "#333333"
  muted: "#666666"
  surface: "#282C34"
  border: "#EAECEF"
  onPrimary: "#FFFFFF"
  focus: "#D61F4A"
typography:
  # 原站 Baloo Tamma 2（Google Fonts，OFL）只用在標題；不內嵌（.no-webfonts），退到系統字
  h1:
    fontFamily: '"Baloo Tamma 2", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 35.2px
    fontWeight: 600
    lineHeight: 44px
  h2:
    fontFamily: '"Baloo Tamma 2", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 26.4px
    fontWeight: 600
    lineHeight: 33px
  h3:
    fontFamily: '"Baloo Tamma 2", -apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 21.6px
    fontWeight: 600
    lineHeight: 27px
  p:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 27.2px
  body:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 27.2px
spacing:
  base: 5px
  s1: 4px
  s2: 10px
  s3: 16px
  s4: 20px
  s5: 32px
  s6: 40px
rounded:
  s: 3px
  m: 6px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.m}"
    padding: 8.8px 17.6px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "#FFFFFF"
    rounded: "{rounded.m}"
    padding: 0px
---

> **圖表不是一張畫，是一張表。**
> 數字寫在格子裡，CSS 把它讀成長度、角度、頂點。

拆解自 [chartscss.org](https://api.example.com/charts/bar/)（Charts.css v1.1.0，MIT），擷取 2026-10-29。
風格分類 `value-drawn` —— **新分類，第 1 份（1/2）**。bundle 名 `plot-cell`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/plot-cell/README.md`。

## 機制（原站逐字，charts.min.css v1.1.0）

```css
.charts-css.bar tbody tr td    { width: calc(100% * var(--end, var(--size, 1))); }
.charts-css.column tbody tr td { height: calc(100% * var(--end, var(--size, 1))); }
.charts-css.area:not(.reverse):not(.reverse-data) tbody tr td::before {
  clip-path: polygon(0 calc(100% * (1 - var(--start, var(--end, var(--size))))),
                     100% calc(100% * (1 - var(--end, var(--size)))), 100% 100%, 0 100%); }
.charts-css.pie tbody tr td {
  background: conic-gradient(transparent 0 calc(1turn * var(--start)),
                             var(--c, transparent) calc(1turn * var(--start, 0)) calc(1turn * var(--end)),
                             transparent calc(1turn * var(--end)) 1turn);
  border-radius: 50%; }
/* HTML：<td style="--size:0.4;"><span class="data"> $ 40K </span></td> */
```

## 特徵 CSS（bundle 版）

```css
@property --size { syntax: "<number>"; inherits: true; initial-value: 0; }
.pc-chart td { --size: calc(var(--value, 0) / var(--max, 1)); font-variant-numeric: tabular-nums; transition: --size 450ms ease-out; }
.pc-chart--bar td { display: flex; align-items: center; gap: 4px; border-inline-start: 2px solid #333333; }
.pc-chart--bar td::before { content: ""; inline-size: calc((100% - 4.5rem) * var(--size)); block-size: 2rem; background: var(--c); }
.pc-chart--column td::after { content: ""; block-size: calc((100% - 1.75rem) * var(--size)); background: var(--c); }
.pc-chart--area td::before { clip-path: polygon(0 calc(100% - (100% - 1.75rem) * var(--start)), 100% calc(100% - (100% - 1.75rem) * var(--end)), 100% 100%, 0 100%); }
.pc-chart--pie td::before { border-radius: 50%; background: conic-gradient(transparent 0 calc(1turn * var(--start)), var(--c) 0 calc(1turn * var(--end)), transparent 0); }
@media (forced-colors: active) { .pc-chart--bar td::before { forced-color-adjust: none; background: CanvasText; } }

/* 探針槽位 */
body { background: #ffffff; color: #333333; }
a { color: #d61f4a; font-weight: 500; }
a:hover { text-decoration: underline; }
.pc-btn, .btn, [data-comp="button"] { background: #d61f4a; color: #fff; border-radius: 6px; padding: 8.8px 17.6px; font-weight: 600; transition: transform .1s ease-out; }
.pc-btn:hover, .btn:hover { background: #b8173d; }
.pc-btn:active, .btn:active { transform: translateY(1px); }
.pc-code, .card, [data-comp="card"] { background: #282c34; color: #fff; border-radius: 6px; padding: 0; box-shadow: 10px 10px 20px 0 #808080; }
:focus-visible { outline: 2px solid #d61f4a; outline-offset: 2px; }
```

## 三條紅線

1. **資料值只出現在 HTML 每一格的行內 style**（`--value`／`--from`／`--start`／`--end`）—— CSS 檔裡沒有任何資料數字。`_pc-claims` ⑤ 靜態掃描全部 .css
2. **圖是 `<table>`，每格 td 有可讀的值文字** —— CSS 關掉、螢幕閱讀器、列印、複製都拿得到資料。`_pc-claims` ④⑨
3. **外觀是 class 修飾子不是資料** —— 方向（`--reverse`）、單色（`--mono`）、格線（`--no-grid`）、標籤（`--no-labels`）改的是同一份表

## Do / Don't

| ✅ | ❌ |
|---|---|
| HTML 寫原值 `--value:318`、table 寫 `--max:420` | 先在 JS 裡算好 `--size:0.757` —— 換最大值時每一格都要重算 |
| 值文字放在長條尾端、落在頁面底色上 | 字壓在系列色塊上 —— 六個色要各自配字色 |
| 換資料只改 `--value`（`PlotCell.update`）| 重建 `<tbody>` —— `@property` 補間失效、焦點與選取全丟 |
| 圓餅的 `--start` 由上游給累計比例 | 期待 CSS 加總兄弟的值 —— 目前沒有這個能力 |
| 強制色彩下長條改 `CanvasText` 實心 | 讓背景色被換成 `Canvas` —— 長條整條消失＝資料遺失 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| `sampleHealth` 按鈕 0（rawButtonHints 0）| 文件站，Claude 讀 viewport.png：無按鈕、無遮罩；唯一 CTA 在首頁 `.home .hero .action-button`（hover `rgb(255,102,133)`）| 按鈕取同色相加深 `#D61F4A`（白字 5.06）；原色 `#FF5577` 白字 3.08 不過 AA，只留給畫線 |
| 「卡片 10」全是 `#282C34` 0 padding | 是 VuePress 程式碼區 `div[class*=language-]`，不是卡片 | 探針 `card` 槽位對到 `.pc-code`；陰影 `10px 10px 20px #808080` 照收 |
| palette 最大桶 `#CCCCCC`（weight 2770）| 程式碼區 Prism 的 `code[class*=language-] { color: #ccc }`，被 VuePress 的 `pre code { color:#fff }` 蓋掉 | 不收 |
| extract「1 組自訂動畫 sbx-reset-in」| Algolia DocSearch 搜尋框的重設鈕（第三方）| 不收（G-90）|
| 「hover/active 有位移或縮放」| 首頁 CTA 與搜尋框 | 按鈕 `:active` 1px 下沉 |
| 原站 Baloo Tamma 2 | Google Fonts，只用在 h1–h3 與導覽 | 不內嵌，`.no-webfonts`，退到系統字 |
| 系列色 `rgba(…, .75)` | 疊白底後（python WCAG）紅 3.05／紫 2.70／藍 1.98／綠 1.65／橙 1.54／黃 1.25 —— 圖形物件需 3:1（1.4.11）| 改不透明、六色白底 3.66～3.71 |
| `prefers-color-scheme` | `theme-modes.json` dualTheme false、原站無深色 | 只做淺色（`color-scheme: light`）|
