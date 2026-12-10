---
version: alpha
name: Tail Cast
themeReinterpretation: false
excludeColors: "#079355"
excludeColorsWhy: "Storybook 外框的狀態點（emotion class .css-1vdy8e，0.6rem 圓點 background-color rgb(7,147,85)），不屬於 Spectrum Popover"
description: '影子包住的是「盒子＋尖角」這個形狀，不是盒子。拆解自 Spectrum CSS（Adobe，Apache-2.0）Popover 的 Storybook docs 頁（opensource.adobe.com/spectrum-css/iframe.html?id=components-popover--docs），擷取 2026-11-09，風格分類 silhouette-shadow 第 1 份（新分類）。選站：_gap-2026-11-09.sh 量到 drop-shadow( bundle=0／capture=235；_ds-live-2026-11-09.mjs 真瀏覽器 31 站，Tailwind 的 .drop-shadow-* 在頁面上幾乎都套在矩形盒（等同 box-shadow），影子真的包住非矩形輪廓的只有 Spectrum Popover（25 個 withTip，尖角是 SVG path）、ant.design tooltip（clip-path 箭頭，但 ant.design 已收為 gutter-hold 的來源）與 linear 的裝飾 SVG。原站線上規則：.spectrum-Popover { filter: var(--mod-popover-filter, drop-shadow(0 1px 4px rgb(0,0,0,.12))); border: 1px solid gray-400; border-radius: 8px }、.spectrum-Popover * { --mod-popover-filter: none }、尖角 svg viewBox 0 -0.5 16 9、path d=M-1,-1 8,8 17,-1、fill=popover 底色變數、stroke=邊框變數、stroke-linecap square。換成同參數 box-shadow 時尖角外圍截圖差 10,132 px（_ds-ant SHOT）。主張 11 條（_tc-claims），負向控制 12/12（_tc-negctl）。'
colors:
  primary: "#3B63FB"
  secondary: "#E9E9E9"
  neutral: "#505050"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F8F8F8"
  text: "#292929"
  ink: "#292929"
  heading: "#131313"
  muted: "#505050"
  border: "#C6C6C6"
  focus: "#4B75FF"
  action: "#292929"
  onAction: "#F8F8F8"
typography:
  h1:
    fontFamily: '"Source Sans 3", "Source Sans Pro", -apple-system, system-ui, sans-serif'
    fontSize: 18px
    fontWeight: 700
    lineHeight: 23.4px
  body:
    fontFamily: '"Source Sans 3", "Source Sans Pro", -apple-system, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 18.2px
  button:
    fontFamily: '"Source Sans 3", "Source Sans Pro", -apple-system, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 400
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
rounded:
  none: 0px
  control: 8px
components:
  button:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: 0px 11px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: 4px 0px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: 4px 0px
---

# Tail Cast

> **影子包住的是「盒子＋尖角」這個形狀，不是盒子。**

拆解自 Spectrum CSS（Adobe 設計系統的 CSS 實作，Apache-2.0）Popover 文件頁，擷取 2026-11-09。
風格分類 `silhouette-shadow` —— **第 1 份（新分類）**。bundle 名 `tail-cast`。

完整選站紀錄、原站實測、偏離：`bundles/tail-cast/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `.spectrum-Popover { filter: var(--spectrum-popover-filter) }`，`drop-shadow(0 1px 4px rgb(0 0 0/.12))` | `.tc-pop { filter: var(--tc-pop-filter) }` 同值 | ① 10/10 |
| box-shadow 無 | 同 | ① |
| 尖角 `<svg viewBox="0 -0.5 16 9"><path d="M-1,-1 8,8 17,-1">`（左右方位另一組 `0 -0.5 9 16`／`M-1,-1 8,8 -1,17`）| 逐字 | ④ |
| path `fill: popover-background`、`stroke: popover-border`、`stroke-width: border-width`、`linecap: square` | 同，吃 `--tc-pop-bg`／`--tc-pop-border` | ③ ⑥ |
| 尖角 `inset-block-start: 100%` ＋ 浮層 `margin = tip-h − border-w` | 同算式 | ④ 重疊 1px |
| bottom 方位 `transform: scaleY(-1)`；right/end `scaleX(-1)`；RTL 反過來 | 同 | ④ |
| 對齊時尖角距角 `pointer-edge-spacing = corner-radius` | `--tc-tip-edge: var(--tc-radius)` | ④ |
| `.spectrum-Popover * { --mod-popover-filter: none }` | `.tc-pop * { --tc-pop-filter: none }` | ⑦ |
| forced-colors：只換 `--highcontrast-popover-border-color: CanvasText` | 換邊框＋底（`Canvas`）| ⑩ |
| `.is-open`：opacity＋往外推 8px（.13s）| `data-anim` 同；reduced-motion 關掉 | ⑪ |

⚠️ **為什麼一定要 drop-shadow 寫在父層**：box-shadow 只沿元素的 border box 畫。尖角是子元素（而且是 SVG），它自己沒有影子；若給尖角另寫影子，它的影子會蓋到盒子上、留下一條接縫。`filter` 作用在父層「畫完所有子孫之後的 alpha」，所以盒子＋尖角是同一個輪廓、同一道影子（②：頂點外側 drop-shadow 暗度 826、同參數 box-shadow 0）。

## 特徵 CSS（探針槽位）

```css
:root { --tc-shadow-x: 0px; --tc-shadow-y: 1px; --tc-shadow-blur: 4px; --tc-shadow-color: rgb(0 0 0 / .12); --tc-tip-w: 16px; --tc-tip-h: 8px; --tc-pop-border-w: 1px; }
/* 🔴 識別度：影子在父層 filter；尖角吃浮層的 token */
.tc-pop { --tc-pop-filter: drop-shadow(var(--tc-shadow-x) var(--tc-shadow-y) var(--tc-shadow-blur) var(--tc-shadow-color)); filter: var(--tc-pop-filter); background-color: var(--tc-pop-bg, #FFFFFF); border: 1px solid var(--tc-pop-border, #C6C6C6); border-radius: 8px; padding: 4px 0; }
.tc-pop * { --tc-pop-filter: none; }
.tc-pop__tip-shape { fill: var(--tc-pop-bg, #FFFFFF); stroke: var(--tc-pop-border, #C6C6C6); stroke-width: var(--tc-pop-border-w); stroke-linecap: square; stroke-linejoin: miter; }
/* 槽位對應：card／dialogue 都是浮層 */
.card, [data-comp="card"], .dialogue, [data-comp="dialogue"] { background-color: #FFFFFF; color: #292929; border: 1px solid #C6C6C6; border-radius: 8px; padding: 4px 0; filter: drop-shadow(0px 1px 4px rgb(0 0 0 / .12)); box-shadow: none; }
/* 按鈕：原站 ActionButton —— gray-100 底、gray-800 字、8px、32 高 */
.btn, [data-comp="button"] { background-color: #E9E9E9; color: #292929; border: 1px solid transparent; border-radius: 8px; padding: 0 11px; min-height: 32px; font: 400 14px/1 "Source Sans 3", "Source Sans Pro", system-ui, sans-serif; transition: border-color .13s ease-in-out, background-color .13s ease-in-out; }
.btn:hover, [data-comp="button"]:hover { background-color: #E1E1E1; color: #131313; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid #4B75FF; outline-offset: 2px; }
.link, [data-comp="link"] { color: #3B63FB; text-decoration: underline; text-underline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .btn, [data-comp] { transition: none; } }
```

## 四條紅線

1. **影子只能是浮層的 `filter`，不准 `box-shadow`** —— box-shadow 沿盒子走，尖角沒影子（①②，植入 `boxshadow` 紅 1/2/7/8）
2. **尖角不准有自己的顏色**（屬性、inline style、或在 `.tc-pop__tip` 上寫 fill）—— 只吃浮層 token，換 token 才會一起換（③⑧，`tipfill`／`tipattr`）
3. **`--tc-pop-bg`／`--tc-pop-border` 不准在 `.tc-pop` 上宣告預設值** —— 宣告了就蓋掉祖先設的旋鈕（⑥，`popdefault`；本份第一版就犯了）
4. **尖角 path 從 −1 起、linecap square** —— 改成剛好 0～16 的三角形，尖角底下會留一截盒子邊框（⑤，`seam`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `.callout { --tc-pop-bg: #FFF6E5; --tc-pop-border: #B26B00 }` | `.callout .tc-pop__tip-shape { fill: #FFF6E5 }` |
| 加深影子：祖先改 `--tc-shadow-y`／`--tc-shadow-blur` | `.tc-pop { box-shadow: 0 6px 14px … }` |
| 浮層裡再開浮層（自動歸零）| 內層再寫一次 `filter: drop-shadow` |
| 尖角是 `.tc-pop` 的直接子元素 | 把尖角包進內容區（方位規則用 `>`，會失效）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 按鈕樣本 4（原始碼線索 18）| 18 個 `<button>` 多為 Storybook 外框（`docblock-code-toggle`、`css-d474as`）；Spectrum 自己的是 5 個 `spectrum-ActionButton`（4 個選中）| 屬實：抓的是元件文件頁，按鈕只是 Popover 的觸發點。按鈕槽位給 ActionButton |
| CSS 變數 0 | capture 的 `cssVariables` 在 `:root` 量，Spectrum 的變數掛在 `.spectrum` class 上 | 改用線上實測（`_tc-live-2026-11-09.mjs` 查詢 `.spectrum` computed），值逐一寫進 `tokens/colors.css` 註解 |
| 間距基數信心 0.57 | 雜訊來自 Storybook docs 外框（argstable 等）| Popover 本身全是 4／8／12／16 的量，照收 |
| 11 組動畫（sb-*、spectrum-fill-mask…）| `sb-*` 是 Storybook；`spectrum-fill-mask` 是 ProgressCircle | **不收**：與浮層無關。只收 Popover 的 `.is-open` 開合 transition |
| palette 的 `#0000EE`、`#FF4400`、`#079355` | `#0000EE`＝瀏覽器預設連結（Storybook 文字）；`#FF4400`／`#079355` 是 Storybook 外框 | 不收 |
| interactive.json `found: []` | Popover 在 docs 頁本來就以 `is-open` 靜態展示 | 屬實，不需要互動觸發 |
| 雙主題 | theme-modes `dualTheme: false`（capture 只抓到 `spectrum--light`）| 不捏造暗色 |
| 字型 adobe-clean | Typekit 授權，不可再散布 | 改原站堆疊自己的退路 Source Sans（3，OFL）|
| 第三方／遮罩 | Storybook docs 外框（argstable、Show code）| 不收 |
| verify 特徵 CSS「box-shadow」紅 | capture 的唯一一組 box-shadow `rgba(0,0,0,.1) 0 1px 3px` ×6 屬於 Storybook 的 `.sb-previewBlock` 與 emotion `.css-s230ta`（預覽框），**不是 Popover**；Popover 的 box-shadow 實測 `none` | **刻意留紅**：本份的識別度正是「浮層不用 box-shadow」，為了 regex 塞一條等於違反紅線 1。`builderChrome` 只認 framer/webflow/wix/squarespace，Storybook 不在清單，不硬套 |
| 原站主色 `#079355` | Storybook 狀態點（`.css-1vdy8e`）| front matter `excludeColors` 聲明 |
