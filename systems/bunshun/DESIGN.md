---
version: alpha
name: Genko Cell
themeReinterpretation: false
description: '字距與行距不是挑好看的，是照格子量出來的：一個字往下走一格（1em ＋ 字距）、一行往左走一格（行距），格子畫在同一個 em 上。拆解自 www.bunshun.co.jp（文藝春秋）首頁 .indexIntroductionArea：橫排企業站裡嵌一塊 writing-mode: vertical-rl 的 inline-block 直排島（依內容寬度置中，實測 island 724／父層 1440、左右各 358），本文 p letter-spacing .5em、line-height 2.07，背景鋪 33×24 的原稿用紙格圖。原站實測（scripts/_bs-grid-2026-11-01.mjs）字步 24px ×153 次 = tile 高、行步 33px ≈ tile 寬，但 line-height 2.07 = 33.12px ≠ 33，字的 x 相位散成六組（慢慢滑出格線中央）；「――」用 letter-spacing: normal 接成長線，代價是兩個 dash 只佔 2em、後面的字偏 1em。bundle 把格子畫在本文自己身上、尺寸全用 em（字級 16→21px 格子跟著）、行步與格寬綁同一個 token，並修掉原站三處出格（行步、dash、引文續行 text-indent 1em 少一個字距 5.44px）。另發現 Chrome 156 在 forced-colors 下遇到直排 ＋ text-combine-upright ≥2 字 ＋ 拉丁字型會讓渲染器卡死（scripts/_gc-fc-hang-2026-11-01.sh 最小重現；既有 tategaki-column 也中），.gc-tcy 以 forced-color-adjust: none 繞過。bundle 實測 node scripts/_gc-claims-2026-11-01.mjs 151/151（3 頁 × 1440／21px 字級／390／forced-colors）、負向控制 bash scripts/_gc-negctl-2026-11-01.sh 14/14。vertical-writing 第 2 份（2/2）。'
colors:
  # 原站純中性（extract：accent 候選 0）
  primary: "#000000"
  secondary: "#333333"
  neutral: "#666666"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  muted: "#666666"
  border: "#D7D7D7"
  borderDark: "#222222"
  night: "#111111"
  onNight: "#FFFFFF"
  onPrimary: "#FFFFFF"
  rule: "#F6F6F6"
typography:
  # 原站本身不載 web font（0 個 @font-face）⇒ 系統字堆疊逐字、.no-webfonts
  h1:
    fontFamily: 'Georgia, "游明朝", "Yu Mincho", YuMincho, "Hiragino Mincho ProN", "HGS明朝E", "メイリオ", Meiryo, serif'
    fontSize: 40px
    fontWeight: 400
  h2:
    fontFamily: 'Georgia, "游明朝", "Yu Mincho", YuMincho, "Hiragino Mincho ProN", "HGS明朝E", "メイリオ", Meiryo, serif'
    fontSize: 27.2px
    fontWeight: 400
    lineHeight: 40.8px
    letterSpacing: 5.44px
  p:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3", Arial, "メイリオ", Meiryo, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 33px
    letterSpacing: 8px
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Helvetica Neue", "Segoe UI", "Hiragino Kaku Gothic ProN", "ヒラギノ角ゴ ProN W3", Arial, "メイリオ", Meiryo, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 25.6px
spacing:
  s4: 4px
  s8: 8px
  s16: 16px
  s20: 20px
  s40: 40px
  s110: 110px
rounded:
  none: 0px
components:
  button-primary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px 80px 16px 64px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
---

> **字距與行距不是挑好看的，是照格子量出來的。**
> 一個字往下走一格、一行往左走一格，格子畫在同一個 em 上。

拆解自 [www.bunshun.co.jp](https://api.example.com/)（株式会社 文藝春秋），擷取 2026-11-01。
風格分類 `vertical-writing` —— **第 2 份（2/2）**。bundle 名 `genko-cell`（原稿用紙＝げんこうようし，一格一字的稿紙）。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/genko-cell/README.md`。

## 機制（原站逐字，captures/bunshun/styles.css）

```css
.indexIntroductionArea       { padding: 40px 0; background: url(bg_introduction.png) repeat center center; text-align: center; }
.indexIntroductionArea div   { display: inline-block; text-align: left; writing-mode: vertical-rl; }
.indexIntroductionArea div h2 { margin: 0; padding: 0 0 0 1.35em; font-size: 170%; line-height: 1.5; letter-spacing: .2em; }
.indexIntroductionArea div h2 span             { display: block; white-space: nowrap; text-indent: 1em; }
.indexIntroductionArea div h2 span:first-child { text-indent: 0; }
.indexIntroductionArea div p { height: 33em; padding: 4em 1em 0; line-height: 2.07; letter-spacing: .5em; }
/* page.html： */ <span style="letter-spacing: normal;">――</span>
```

`bg_introduction.png` 33×24 px：線 `#F6F6F6`、上緣橫線中段 `#F8F8F8`、其餘白（逐像素讀出）。

## 特徵 CSS（bundle 版）

```css
:root { --gc-track: .5em; --gc-cell: calc(1em + var(--gc-track)); --gc-lead: 2.0625em; --gc-box: 1.625em; --gc-rule: #f6f6f6; }
.gc-stage  { text-align: center; }
.gc-island { display: inline-block; writing-mode: vertical-rl; text-align: start; line-break: strict; }
.gc-genko  { line-height: var(--gc-lead); letter-spacing: var(--gc-track); text-spacing-trim: space-all;
             inline-size: calc(var(--gc-rows, 22) * var(--gc-cell));
             background-size: var(--gc-lead) var(--gc-cell); background-origin: content-box; /* 三層漸層畫格 */ }
.gc-genko p { margin: 0; line-height: inherit; letter-spacing: inherit; }
.gc-genko p + p { margin-block-start: var(--gc-lead); }
.gc-genko .gc-indent { text-indent: var(--gc-cell); }
.gc-quote { letter-spacing: .2em; padding-inline-start: calc(1em + .2em); text-indent: calc(-1 * (1em + .2em)); }
.gc-tcy  { text-combine-upright: all; letter-spacing: 0; margin-inline-end: var(--gc-track); }
.gc-dash { display: inline-block; inline-size: calc(2 * var(--gc-cell)); letter-spacing: 0; text-align: center; text-indent: 0; }
@media (forced-colors: active) { .gc-tcy { forced-color-adjust: none; color: CanvasText; background-color: Canvas; } }

/* 探針槽位 */
.gc-btn, [data-comp="button"] { background-color: #fff; color: #000; border: 1px solid #d7d7d7; border-radius: 0; padding: 1em 5em 1em 4em; font-weight: 600; }
.gc-btn:hover, [data-comp="button"]:hover { background-color: #000; color: #fff; border-color: #000; }
.gc-card, .card, [data-comp="card"] { background-color: #fff; color: #000; border-radius: 0; padding: 0; }
```

## 三條紅線

1. **字距、行距、格子用同一個 em** —— 格子寫死 px（原站 33×24 圖）就只對 16px 成立。`_gc-claims` ⑥、負向控制 `pxgrid`
2. **行步 = 格寬，不能「差不多」** —— 原站 2.07（33.12px）對 33px 的格，每行差 0.12px，十一行累積 1.3px，字慢慢滑出格線中央。`_gc-claims` ②、負向控制 `lh207`
3. **任何會改變字寬的東西都要撐回整數格** —— `――`（拿掉字距接線）、`text-combine-upright`（合成一團）、相鄰標點（Chrome 預設擠半格）、全域 `p { line-height }`（漏繼承）。每一個都讓「之後所有的字」偏移，而且不報錯。`_gc-claims` ②③⑫、負向控制 `nodash`／`notcy`／`trim`／`plh`／`dashind`

## Do / Don't

| ✅ | ❌ |
|---|---|
| 直排島 `display: inline-block` 放在 `text-align: center` 的父層 | `display: block` —— 直排區塊撐滿父層，不再依內容置中（負向控制 `block`）|
| 段落間空**一整行**（`--gc-lead`）、段首縮**一整格**（`--gc-cell`）| 原站 `padding: 4em 1em 0` —— 2.67 格、0.48 行（負向控制 `pemb`）|
| 引文懸掛縮排 = 一個字步（`1em ＋ 字距`）| 原站 `text-indent: 1em` —— 續行比「私」高 5.44px（負向控制 `indent1`）|
| 兩位數以內 `.gc-tcy`；三位以上打全形（１００）| 半形數字直接放 —— `mixed` 下側躺，一個「1」佔 0.6em（負向控制 `notcy`）|
| `text-spacing-trim: space-all`（格子裡標點也佔一格）| 瀏覽器預設 `normal` —— 「、」「 相鄰擠半格（負向控制 `trim`）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| capture 第一版 `styles.css` 26KB、`vertical-rl` 0 處 | 原站 CSS 經 `skin.css → skincommon.css → base.css／contents.css` **兩層 `@import`**；`capture.mjs` 只取頂層 `cssText`，被 import 的表整份不見（且照樣印 ✓）| **修 `capture.mjs`**（CSSImportRule 遞迴收子表、跨網域維持舊行為、`seen` 去重），重抓 104KB、`vertical-rl` 2 處（KNOWN-ISSUES 2026-11-01）|
| 09-28 判 bunshun「全 0」 | 同上：fetch 版候選器只讀 `<link>`，`@import` 進來的 contents.css 看不到 | `_vw-live` 實測 21 個直排元素；`_vw-source-2026-11-01.mjs`（CDP 版）列出規則與來源 |
| 按鈕樣本 3 個（<5）| `rawButtonHints` 4，數量吻合；原站首頁按鈕就是 `.linkBtn` 三種（白／黑／切角）| 照原站三種逐字 |
| 間距基數【未測得】（候選 4 整除率 0.49）| 原站 px／em 混用（40px、110px、1.25em、4em）| `spacing.base` 留空，只收實測值 |
| `responsive.json` 無有效斷點、390 寬 `vw: 1040` | 原站 `html, body, #header { min-width: 1040px }`、無 `meta viewport` ⇒ **沒有手機版** | 不照抄：窄寬時直排島自己橫向捲、頁面其他部分回流（`_gc-claims` ⑪）|
| 日期色 `#A5A5A5` | 白底 2.46，不及格 | 改 `#666666`（5.74），README 列為修正 |
| 背景格線圖 | 原站資產（版權）| 不搬圖，用三層 `linear-gradient` 重畫、色值逐像素讀 |
| `@keyframes lightcase-spin` | 第三方 lightbox 的載入轉圈 | 不收 |
| draft「hover/active 有位移或縮放（實體按壓感）」→ verify 特徵 CSS 2/3「缺互動位移 transform」| 原站第一方 hover transform 只有 `.burgerCloseMotion:hover p`／`.megaMenuCloseBtn:hover p { rotate(180deg) }`（漢堡選單關閉鈕）與 `.accordionBtn.active::after`，其餘在 `#lightcase-nav`（第三方）。**沒有任何按鈕的按壓位移** —— draft 那句是從選單關閉鈕推出來的 | 本份沒有選單／手風琴元件 ⇒ **判定不適用、不補**。verify 這一項留紅。⚠ 該檢查是 `/transform|translate|top:/.test(DESIGN.md 全部 css 區塊)`，在本文引一段原站 CSS 就會轉綠 —— **刻意不那樣做**，那是湊 regex 不是實作 |
| `theme-modes.json` | `dualTheme: false`、mechanism 全空、body `#FFFFFF` | 單一淺色主題 |
