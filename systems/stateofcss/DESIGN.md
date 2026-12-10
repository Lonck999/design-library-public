---
version: alpha
name: Tally Strip
themeReinterpretation: false
description: '一列是一張選票的分佈 —— 每一段只帶自己的數字，起點、縫、顏色都不必寫進資料。拆解自 2024.stateofcss.com/en-US/features/（Devographics monorepo，程式碼 MIT；Gatsby＋styled-components）：每列是一條堆疊長條，每段 <div class="multiexp-cell" style="--percentageValue:34.83;--width:33;--offset:0.3;--experienceColor1:#129DC0;--sentimentColor1:#5ce593">，CSS 只寫 position:absolute; left:calc(var(--offset)*1%); width:calc(var(--width)*1%)；刻度與格線 left:var(--xOffset)。原站實測 node scripts/_sc-origin-2026-10-30.mjs：96 段長度＝軌道×width/100、起點＝軌道×offset/100 偏差 >1.5px 皆 0/96；72 個刻度位置偏差 0；拿掉行內 --width 後長度種類 67 → 3（負向控制）。⚠ 但每段起點 --offset 與段間縫（段內 0.3、組間約 2，56＋20 處）都是上游 JS 算好寫進 HTML；--percentageValue 在 CSS 裡 0 處被讀；96 段 0 段有文字（值只在 svg role=img aria-label）。本份的推進（補 plot-cell 的「堆疊」空洞）：上游只給每段 --value 與每組加總 --part，起點交給 flex（前一段終點＝下一段起點，0 個 offset）、縫用 inset 陰影畫在段頭不佔幾何、經驗色由組 class 決定不必每段重寫；兩層百分比 calc(var(--value)/var(--part)*100%) × calc(var(--part)/var(--total)*100%) 回到 value/total。bundle 實測 node scripts/_ts-claims-2026-10-30.mjs 69/69（兩頁 × 1280／768／390），負向控制 bash scripts/_ts-negctl-2026-10-30.sh 14/14。value-drawn 第 2 份（2/2）。'
colors:
  # 原站 :root（theme-modes.json vars）；經驗／情緒色來自每段行內 style
  primary: "#129DC0"
  secondary: "#AEEFFF"
  tertiary: "#68F177"
  neutral: "#9A9095"
  background: "#272325"
  text: "#FFF6E6"
  ink: "#FFF6E6"
  muted: "#938C86"
  surface: "#314448"
  border: "#FFF6E6"
  onPrimary: "#272325"
  focus: "#68F177"
  # 情緒細條（段下方 6px）：原站每段行內 --sentimentColor1
  positive: "#5CE593"
  negative: "#E45959"
typography:
  # 原站 document.fonts 實際載入：IBM Plex Mono 300／300 italic／600、Bebas Neue 400（Google Fonts，OFL）——已內嵌
  h1:
    fontFamily: '"Bebas Neue", "IBM Plex Mono", monospace'
    fontSize: 80px
    fontWeight: 400
    lineHeight: 80px
    letterSpacing: 2px
  h2:
    fontFamily: '"Bebas Neue", "IBM Plex Mono", monospace'
    fontSize: 40px
    fontWeight: 400
    lineHeight: 44px
    letterSpacing: 1px
  h3:
    fontFamily: '"IBM Plex Mono", monospace'
    fontSize: 14.4px
    fontWeight: 400
    lineHeight: 24.48px
  p:
    fontFamily: '"IBM Plex Mono", monospace'
    fontSize: 15px
    fontWeight: 300
    lineHeight: 27px
  body:
    fontFamily: '"IBM Plex Mono", monospace'
    fontSize: 15px
    fontWeight: 300
    lineHeight: 27px
spacing:
  base: 5px
  s1: 5px
  s2: 10px
  s3: 20px
  s4: 40px
rounded:
  s: 3px
  m: 5px
  pill: 500px
components:
  button-primary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: 4px 12px
  card:
    backgroundColor: "#07657D"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 20px
---

> **一列是一張選票的分佈。**
> 每一段只帶自己的數字；起點、縫、顏色都不必寫進資料。

拆解自 [2024.stateofcss.com/en-US/features/](https://api.example.com/en-US/features/)（Devographics，程式碼 MIT），擷取 2026-10-30。
風格分類 `value-drawn` —— **第 2 份（2/2）**。bundle 名 `tally-strip`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/tally-strip/README.md`。

## 機制（原站逐字，page.html 內嵌 `<style data-href="/styles.…css">`）

```css
.multiexp-cell { border-radius: 0; display: block; left: calc(var(--offset)*1%); overflow: hidden;
                 position: absolute; transition: .6s; width: calc(var(--width)*1%); }
.multiexp-cell-segment-experience { background: var(--experienceColor1) linear-gradient(to left, var(--experienceColor1), var(--experienceColor2)); height: var(--cellHeight); }
.multiexp-cell-segment-sentiment  { background: var(--sentimentColor1) linear-gradient(to left, var(--sentimentColor1), var(--sentimentColor2)); height: calc(var(--cellHeight)*.2); margin-top: 2px; }
.chart-row-gridlines-item { border-right: 1px dotted var(--borderAltColor); left: var(--xOffset); position: absolute; }
/* HTML：<div class="multiexp-cell" style="--percentageValue:34.83; --experienceColor1:#129DC0; … --width:33; --offset:0.3;"> */
```

## 特徵 CSS（bundle 版）

```css
@property --value { syntax: "<number>"; inherits: false; initial-value: 0; }
@property --part  { syntax: "<number>"; inherits: true;  initial-value: 0; }
.ts-strip { display: flex; }
.ts-group { flex: 0 0 calc(var(--part) / var(--total) * 100%); display: grid; grid-template-columns: minmax(0, 1fr); }
.ts-group__segs { display: flex; }
.ts-seg { flex: 0 0 calc(var(--value) / var(--part) * 100%); overflow: clip; container-type: inline-size; transition: flex-basis .6s; }
.ts-seg::before { content: ""; position: absolute; inset: 0 0 auto 0; block-size: 30px; background: var(--fill); box-shadow: inset var(--seam, 2px) 0 0 0 #272325; }
.ts-seg::after  { content: ""; position: absolute; inset: auto 0 0 0; block-size: 6px; background: var(--sent); }
.ts-group--used { --fill: #129DC0; } .ts-group--heard { --fill: #AEEFFF; } .ts-group--never { --fill: #9A9095; }
.ts-seg__val { clip-path: inset(50%); color: #272325; }
@container (min-width: 3.25rem) { .ts-seg__val { clip-path: none; } }
.ts-figure:has(input[value="sentiment"]:checked) .ts-seg::after { block-size: 38px; inset-block-start: 0; }
@media (forced-colors: active) { .ts-seg::before { forced-color-adjust: none; background: CanvasText; } }

/* 探針槽位 */
body { background: #272325; color: #FFF6E6; font-family: "IBM Plex Mono", monospace; font-weight: 300; }
a { color: #68f177; font-weight: 600; }
a:hover { text-decoration: underline; }
.ts-btn, .btn, [data-comp="button"], [data-comp="button-primary"] { background: #272325; color: #fff6e6; border: 1px dashed #fff6e6; border-radius: 500px; padding: 4px 12px; font-weight: 600; transition: background-color .3s ease-out; }
.ts-btn:hover, .btn:hover { background: #314448; border-style: solid; }
.ts-card, .card, [data-comp="card"] { background: #07657d; color: #fff6e6; border-radius: 5px; padding: 20px; }
:focus-visible { outline: 2px dashed #68f177; outline-offset: 3px; }
```

## 三條紅線

1. **資料只有每段自己的 `--value`**（＋上游加總的 `--part`）—— HTML 裡不准出現 `--offset`、`left`、`width`。`_ts-claims` ③
2. **縫不是資料** —— 縫寬改成 0 時每段寬度不變（陰影畫縫）。`_ts-claims` ④
3. **每段有可讀名稱與值** —— 放得下才畫字，放不下就只給螢幕閱讀器，不截斷數字。`_ts-claims` ⑤⑨

## Do / Don't

| ✅ | ❌ |
|---|---|
| 每段只寫 `--value:34.83`，起點交給 flex | 上游算 `--offset` —— 換一個值，同列後面每段都要重算 |
| 縫用 `inset` 陰影畫在段頭 | 把縫算進 offset（原站 0.3／2）—— 縫寬一改，資料就要重產 |
| 經驗色寫在組的 class | 每段行內重寫 `--experienceColor1/2` —— 96 段 × 4 個色值 |
| `--total` 是軸的刻度（100），不是各段加總 | 用加總當分母 —— 加總 95.4 的列會被拉滿，跟其他列不同尺 |
| 組格用 `minmax(0, 1fr)` | 預設 `auto` 欄 —— 合計文字的 min-content 撐開組，段的 `%` 參照物變大（390 寬 3.6% 段畫成 32.9px）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| `sampleHealth` 卡片 0 | 報告站沒有卡片元件；唯一有底色的框是留言框 `.comment-message-wrapper`（`--backgroundAlt2Color` `#07657D`、radius 5px）| 探針 `card` 對到 `.ts-card`（留言框形狀）|
| 按鈕 7（`cls` 全是 styled-components hash ＋ `button-round` ／ `chart-item`）| 無第三方名稱（mkto／onetrust／intercom 皆 0）| 收 `button.button-round`：radius 500px、1px dashed |
| extract「12 組自訂動畫」| `svgAnts`／`popspin` 等是首頁插畫與 SVG 箭頭圖（`ToolsArrowsChart`）—— 不是本份主題的圖 | 不收；只收段的 `transition: .6s` |
| draft `mode: dark` 底 `#272325` | `meta.colorScheme: forced:light` 下抓的；viewport 像素最大桶 `#272325` 71.1%；`theme-modes.json` dualTheme false —— 原站就是深色，不是 KNOWN-ISSUES 10-27 的假象 | 照收，`color-scheme: dark` |
| 原站「沒聽過」`#8B8085` | 段內放深色數值字時只有 4.08（python WCAG）| 提亮成 `#9A9095`（5.02），情緒細條仍用原色（只畫圖形，4.08 ≥ 3）|
| verify「box-shadow 有寫但沒生效」| 原站 `shadows[]` 唯一一組是 `rgba(0,0,0,0) 0px 0px 0px 0px`（50 處）＝ 全透明零尺寸佔位 —— **KNOWN-ISSUES 10-14 OPEN 第三站**（hard-copy、codex 之後）| 不為了讓它變綠去加假陰影；讓它紅著（特徵 CSS 2/3）|
| 字重 800（按鈕／連結 computed）| `document.fonts` 只載 300／600 ⇒ 畫面上是 600 | token 寫 600 |
