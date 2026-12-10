---
version: alpha
name: Foundry Grid
description: 字體鑄造廠的排版系統：14 欄網格、語意標題與內文同為 16px、展示字用 vw、純中性零彩色。
colors:
  primary: "#000000"
  secondary: "#323232"
  tertiary: "#8C8C8C"
  neutral: "#FFFFFF"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  inkMuted: "#8C8C8C"
  inkMutedAA: "#767676"
  surface: "#F9F9F9"
  border: "#A0A0A0"
  borderStrong: "#323232"
  focus: "#000000"
typography:
  h1:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.75
  h2:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.38
  h3:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.38
  h4:
    fontFamily: Helvetica Neue
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.4
  body-md:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.38
  body-sm:
    fontFamily: Helvetica Neue
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
  ui-label:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.2
rounded:
  none: 0px
  btn: 5px
spacing:
  xs: 9px
  sm: 12px
  md: 15px
  lg: 18px
  xl: 20px
  xxl: 25px
  xxxl: 30px
  xxxxl: 50px
components:
  button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.inkMutedAA}"
    rounded: "{rounded.btn}"
    padding: 20px
    height: 40px
    typography: "{typography.ui-label}"
  button-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.secondary}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.btn}"
    padding: 20px
    height: 40px
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  input:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 15px
    height: 40px
  tag:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.inkMutedAA}"
    rounded: "{rounded.none}"
    padding: 12px
  link:
    textColor: "{colors.inkMuted}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.primary}"
---

## Overview

Grilli Type 是瑞士的獨立字體鑄造廠。它的網站要解決一個很特殊的問題：
**頁面本身不能有風格，否則會干擾使用者對字體的判斷。**

於是它做了三件多數網站不會做的事：

1. **語意標題全部是 16px**，跟內文一樣大。階層靠 14 欄網格裡的位置表達，不靠字級。
2. **展示字用 `vw`**，隨視窗連續縮放 —— 字體樣張要能在任何寬度下維持相同的視覺比例。
3. **零彩色、零陰影**。頁面上唯一該有顏色的是字體樣張本身。

拆解自 https://api.example.com，`capturedAt: 2026-08-29T15:01Z`。
這份是 Library 裡 `swiss-minimal` 分類的第二份，與 `geist-precision`（Vercel）互補：
Geist 是**開發者產品**的瑞士極簡（緊字距、深色優先、描邊層次），
Foundry Grid 是**印刷／字體專業**的瑞士極簡（14 欄、扁平字級、留白層次）。

適用：作品集、字體／攝影／建築事務所、藝廊、任何「內容才是主角」的展示型網站。

**注意**：這個風格對內容品質毫無包容度，比 Geist 更甚 ——
它連字級對比都放棄了，如果內容編排沒有節奏，頁面會變成一片沒有重點的灰。

## Colors

純中性六色，全部來自 `captures/grillitype/computed.json` 的 palette：

| token | 值 | 原站角色 | weight |
|---|---|---|---|
| `background` | `#FFFFFF` | bodyBackground | — |
| `surface` | `#F9F9F9` | backgrounds 第 1 名 | 49280 |
| `ink` | `#000000` | texts 第 2 名 | 400 |
| `inkMuted` | `#8C8C8C` | texts 第 1 名（連結、按鈕靜止色） | 710 |
| `border` | `#A0A0A0` | borders | 5 |
| `borderStrong` | `#323232` | borders | 5 |

🔴 **`#8C8C8C` 在白底上對比只有 3.36，未達 WCAG AA 4.5:1。**
這是原站的真實數字。本系統另外提供 `inkMutedAA: #767676`（對比 4.54）給需要達標的情境，
**元件預設用達標的那個**。原值保留是為了忠實記錄，不是建議照用。

## Typography

**這套系統的字級表只有兩個數字：16px 和 20px。**

probe-pages 在五個頁面實測：h1/h2 全部 16px（`/commissions` 的 h4 是 20px，
全站唯一的例外）。capture 的 computed style 也一致：h1/h2/p/a/li/body 全是 16px/400。

展示字則完全不同，用 `vw` 且三個斷點各一組值。
**八個展示字級全部是 `83 ÷ 整數`**：

```
10.375  = 83/8      13.8333 = 83/6       5.1875  = 83/16
2.59375 = 83/32     3.32    = 83/25      4.15    = 83/20
6.91667 = 83/12     14.4348 = 83/5.75
```

而 83 正是主容器佔視窗的百分比（probe-pages 五頁實測 `mainRatio` 全部 = 83）。

⚠ 「字級由容器寬推導」是**推論**，原站沒有 CSS 變數可以證明意圖
（`varCount: 0`）。但除數的規律性夠強，值得當成擴充規則：
**要新增一級展示字時用 `83/n` 產生，不要自己挑一個好看的 vw 值。**

## 14 欄網格

實測 `repeat(14, 1fr)` 出現 **65 次**，`repeat(12, 1fr)` 只有 10 次。

原站實際用到的跨度：

| 跨度 | 用途 |
|---|---|
| `1/8` + `8/15` | 對半分（7＋7） |
| `1/3` + `3/15` | 2 欄側標 + 12 欄主欄（最常見） |
| `1/3` + `3/12` + `12/15` | 側標 + 內容 + 狀態 |
| `1/3` + `3/6` + `6/15` | 三段式 |

14 能同時被 2 和 7 整除，所以「對半分」是乾淨的 7+7，
而 2 欄側標只佔 1/7（12 欄制是 1/6，較粗）。
⚠ 這段是**推論**；實測部分只有「14 欄、65 次、以及上表的跨度」。

## Do's and Don'ts

**Do**

- 用位置與留白建立階層 —— 側標欄放中繼資料，主欄放內容
- 展示字用 `vw`，讓它隨視窗呼吸
- 分隔用 1px 細線
- 過場用 0.1s（實測 ×76），快到幾乎察覺不到

**Don't**

- ✗ **不要把 h1 調大**。一旦標題變大，它就變成一般網站，不再是字體樣本頁
- ✗ **不要加陰影**。原站 `shadows` 實測是空陣列，層次靠 2.4% 的亮度差
- ✗ **不要加圓角**。233/234 的元素是直角，唯一的 5px 專屬於按鈕
- ✗ **不要引入品牌色**。彩色會干擾使用者對字形的判斷
- ✗ **不要照抄 `outline: none`**。原站移除焦點框且沒補替代，那是可及性缺陷

## 特徵 CSS

決定識別度但 YAML schema 裝不下的部分：

```css
/* 14 欄網格 —— 本系統的骨架 */
.fg-grid {
  display: grid;
  grid-template-columns: repeat(14, 1fr);
  gap: 20px;
}
.fg-col-side { grid-column: 1 / 3; }   /* 2 欄側標 */
.fg-col-main { grid-column: 3 / 15; }  /* 12 欄主欄 */

/* 主容器是視窗的 83%，不是固定 px */
.fg-container { width: 83%; max-width: 1195px; margin: 0 auto; }

/* 展示字：vw + 三斷點。83/n 產生 */
.fg-display-xxl { font-size: 10.375vw; line-height: 1; letter-spacing: -0.015em; }
@media (min-width: 600px)  { .fg-display-xxl { font-size: 5.1875vw; } }
@media (min-width: 1100px) { .fg-display-xxl { font-size: 3.32vw; } }

/* 按鈕：全站唯一的圓角
   ⚠ 同時列 [data-comp="button"]，讓 verify.mjs 的探針頁也套得到 ——
     否則「邊框有寫但沒生效」。這是本專案 DESIGN.md 的既有慣例
     （見 systems/gov-uk/DESIGN.md 的 .gds-button）。 */
.fg-btn, [data-comp="button"] {
  display: inline-flex; align-items: center; justify-content: center;
  min-height: 40px; padding: 0 20px;
  background: #FFFFFF; color: #767676;
  border: 1px solid #A0A0A0; border-radius: 5px;
  transition: all 0.1s ease-out;
}
.fg-btn:hover, [data-comp="button"]:hover { border-color: #000000; color: #323232; }

/* 輸入框與標籤：直角 + 1px 細邊 */
.fg-input, [data-comp="input"] {
  border: 1px solid #A0A0A0;
  border-radius: 0;
  min-height: 40px;
  padding: 0 15px;
}
.fg-tag, [data-comp="tag"] {
  border: 1px solid #A0A0A0;
  border-radius: 0;
}

/* 分隔用線，不用陰影也不用色塊 */
.fg-rule { border: 0; border-top: 1px solid #A0A0A0; margin: 50px 0; }
```

不要做的事：

```css
/* ✗ 把標題放大 —— 會立刻讓它不像字體鑄造廠的站 */
.fg-h1 { font-size: 48px; font-weight: 700; }

/* ✗ 加陰影做層次 —— 原站 shadows 是空陣列 */
.fg-card { box-shadow: 0 2px 8px rgba(0,0,0,.12); border-radius: 8px; }
```
