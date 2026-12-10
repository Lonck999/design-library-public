---
version: alpha
name: GDS Civic
description: 英國政府數位服務的資訊優先設計語言：硬邊、高對比、可及性凌駕美感。
colors:
  primary: "#1D70B8"
  secondary: "#1A65A6"
  tertiary: "#0F7A52"
  neutral: "#FFFFFF"
  ink: "#0B0C0C"
  surface: "#F4F8FB"
  surfaceAlt: "#D2E2F1"
  border: "#CECECE"
  focus: "#FFDD00"
typography:
  h1:
    fontFamily: GDS Transport
    fontSize: 4rem
    fontWeight: 700
    lineHeight: 1.2
  h2:
    fontFamily: GDS Transport
    fontSize: 2.25rem
    fontWeight: 700
    lineHeight: 1.11
  h3:
    fontFamily: GDS Transport
    fontSize: 1.1875rem
    fontWeight: 700
    lineHeight: 1.32
  h1-page:
    fontFamily: GDS Transport
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.2
  h2-section:
    fontFamily: GDS Transport
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.25
  body-md:
    fontFamily: GDS Transport
    fontSize: 1.1875rem
    fontWeight: 400
    lineHeight: 1.32
  body-sm:
    fontFamily: GDS Transport
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.25
rounded:
  none: 0px
spacing:
  xs: 5px
  sm: 10px
  md: 15px
  lg: 20px
  xl: 30px
  xxl: 60px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.none}"
    padding: 8px
  button-primary-hover:
    backgroundColor: "#0B5C3E"
    textColor: "#FFFFFF"
  button-secondary:
    backgroundColor: "#F3F3F3"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 8px
  button-focus:
    backgroundColor: "{colors.focus}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 20px
  link:
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
---

## Overview

GOV.UK 的設計語言不是為了好看，是為了**讓任何人在任何裝置上都能完成一件事**。它的每個決定幾乎都能回推到一條可及性原則：硬邊、高對比、大字級、無裝飾。

拆解自 https://api.example.com（2026-08-28 重抓，2026-08-29 依四支 probe 全面校正）。這是刻意收進 Library 的「企業中性」樣本——設計獎站永遠不會出現這種類型，但真實產品最常需要它。

適用：政府/金融/醫療等公共服務、後台管理介面、任何「使用者是來辦事不是來欣賞」的場合。

## Colors

⚠ **品牌藍與連結藍是兩個不同的顏色**（原站是兩個獨立變數，最容易抄錯的一組）。

- **Primary `#1D70B8`（`--govuk-brand-colour`）**：**面積**用色——頁首色帶、粗色條、Banner 標題列。白底對比 5.17:1。
- **Secondary `#1A65A6`（`--govuk-link-colour`）**：**連結文字**色，白底對比 6.08:1。比品牌藍深一階是為了對比。連結 hover 是 `#0F385C`（對比 12.07）。
- **Tertiary `#0F7A52`（GDS 綠）**：主要行動按鈕專用，白字對比 5.35。綠色在此不是「成功」語意，而是「往前走一步」。
  ⚠ 2026-08-29 改正：舊版寫 `#00703C`，那是 GOV.UK Frontend 舊版的綠。`.govuk-button` 實測底色是 `rgb(15,122,82)`。`#00703C` 在原站仍存在（地圖元件那組 `:root` 的 `--primary-button-color`），**值是真的，但它不是 `.govuk-button` 的底色**。
- **Surface `#F4F8FB`（`--govuk-template-background-colour`）**：頁面外框與展開式導覽面板的底色。舊版寫 `#D2E2F1`，那是搜尋列送出鍵的底色。
- **Border `#CECECE`（`--govuk-border-colour`）**：舊版寫 `#B1B4B6`，原站現行 CSS 裡查無此值。
- **Ink `#0B0C0C`（`--govuk-text-colour`）**：不是純黑。純黑在白底上刺眼，降一點點是刻意的。
- **Focus `#FFDD00`（螢光黃）**：**這是整套系統最重要的顏色。** 鍵盤焦點一律套黃底黑字，配 `#0B0C0C` 實算對比 **14.55**（舊版寫「接近 19:1」是誇大——19.59 是純黑白的值）。
- 其他實測值：visited `#54319F`、error `#CA3535`、次要文字 `#484949`。
  ⚠ 舊版的 `#4C2C92` / `#D4351C` / `#505A5F` 在原站現行 CSS 裡都查無對應（`#505A5F` 有，但它是地圖元件的 `--secondary-text-color`，不是 `--govuk-secondary-text-colour`）。

實測色票裡沒有任何柔和的中間色調——不是疏忽，是拒絕。

## Typography

GDS Transport 是專有字體，替代方案用 `arial, sans-serif`（原站自己的 fallback 就是這個，不是我另外挑的）。

階層很陡：h1 64px → h2 36px → 內文 19px。**內文 19px 比一般網站的 16px 大**，這是為了視力較弱的使用者，不是排版偏好。

⚠ **但 64px / 36px 是首頁的數字。** probe-pages 實測（四個頁面）：

- **內頁 h1 一律 48px**（`/help/*`、`/browse`、`/browse/*` 在 1440px 下全部是 48px），只有首頁是 64px → token `h1-page`
- **內頁 h2 主力是 24px**，四頁共 52 個，一個 36px 都沒有 → token `h2-section`
- capture 實測 **h3 = 19px**（舊版誤寫 24px，把內頁 h2 的字級當成 h3）

而且 h1 會隨視窗寬度分四段變化（40 / 50 / 55 / 64），詳見下方「響應式斷點」。

行高在 1.11–1.32 之間，比一般內容網站緊。因為 GOV.UK 的段落都很短，緊行高讓一屏能塞進更多可掃描的資訊。

連結一律 `font-weight: 700` 且加底線——粗體加底線是雙重訊號，色盲使用者也能辨識。

## Layout

容器最大寬 990px。間距尺標基數為 **5px**，常用階梯 5 / 10 / 15 / 20 / 30 / 60（實測次數：20×62、5×32、10×27、30×17、60×10、15×10）。

比起 8px 基數系統，5px 給了更細的調整餘地，代價是階梯較不「整齊」。

⚠ **真正控制閱讀寬度的是行寬不是容器寬。** probe-pages 四頁實測 `measure` = **630 / 630 / 630 / 640**，跨頁一致；但主容器在 `/help/*` 只佔 67%（960px），其餘三頁是 100%（1440px）。要還原 GOV.UK 的閱讀節奏，該設的是 `max-width: 630px` 的行寬，不是改容器。

⚠ probe-pages 的四個頁面**沒有任何一頁是二欄**（`twoCol` 皆為無）。

## Shapes

**全站圓角為 0。** 這是整套系統辨識度最高的單一特徵，實測 radii 只有一個值 `0px`（417/417，沒有第二個值）。

不要因為「看起來比較現代」就加圓角——那會立刻讓它不像 GOV.UK。

## Components

`button-primary` 是綠色的，不是藍色的。藍色留給連結，兩者職責分離：**藍色帶你去別的地方，綠色讓事情發生**。

按鈕有一個 schema 裝不下的關鍵特徵：底部實心陰影做出「實體按鍵」的厚度，按下時陰影消失並下移。

⚠ **主要按鈕的厚度是 2px 不是 3px。** `.govuk-button { box-shadow: rgb(8,61,41) 0 2px 0 }`、`.govuk-button:active { top: 2px }`。
舊版寫 3px，來源是 `.gem-c-feedback__prompt-link`（頁尾「這個頁面有用嗎」那組**外框式**按鈕，`box-shadow: rgb(11,12,12) 0 3px 0`）——那是 capture 唯一抽到的完整按鈕樣本，於是它的值被當成全站規則。**這是「單一樣本做全稱推論」的同型錯誤。**
兩者現已分開：主要按鈕 2px，外框式按鈕 3px。

次要按鈕實測：底 `#F3F3F3`、厚度色 `#858686`、hover `#CECECE`、文字 `#0B0C0C`。
警示按鈕實測：底 `#CA3535`、厚度色 `#651B1B`、hover `#982828`。

卡片沒有陰影，只有 1px `#CECECE` 邊框。這套系統完全不用陰影做層次，只用邊框和留白。

## Do's and Don'ts

**Do**

- 焦點狀態一律用黃底黑字，不要用細細的藍色 outline
- 內文維持 19px 以上
- 連結同時用顏色 + 粗體 + 底線三重標示
- 用邊框和間距做層次

**Don't**

- 不要加圓角
- 不要用陰影做卡片浮起效果
- 不要把主要按鈕改成藍色（會和連結混淆）
- 不要為了視覺平衡犧牲對比度

---

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

以下是決定這套系統識別度、但 token 白名單裝不下的東西。直接複製使用。

### 焦點狀態 — 整套系統的靈魂

```css
/* 鍵盤焦點：黃底黑字 + 底部黑線，任何背景上都看得見 */
.gds-link:focus,
.gds-button:focus {
  outline: 3px solid transparent;   /* 高對比模式下的保險 */
  color: #0B0C0C;
  background-color: #FFDD00;
  box-shadow: 0 -2px #FFDD00, 0 4px #0B0C0C;
  text-decoration: none;
}
```

`box-shadow` 的兩層是關鍵：上方黃色補滿字距，下方黑線畫底。單純用 `outline` 做不出這個效果。

### 按鈕的實體厚度

```css
.gds-button, [data-comp="button-primary"] {
  background: #0F7A52;
  color: #fff;
  border: 2px solid transparent;
  border-radius: 0;
  padding: 8px 10px 7px;
  font-size: 19px;
  font-weight: 700;
  box-shadow: 0 2px 0 #083D29;    /* 底部實心陰影 = 按鍵厚度，實測 2px */
}
.gds-button:hover, [data-comp="button-primary"]:hover { background: #0B5C3E; }
.gds-button:active, [data-comp="button-primary"]:active {
  top: 2px;                        /* 按下去真的沉下去，與陰影同值 */
  box-shadow: none;
}

/* 外框式按鈕：原站頁尾 feedback 那組的真實樣式。
   ⚠ 這一顆才是 3px —— 不要把它的值套到主要按鈕上。 */
.gds-button--outline {
  background: transparent;
  color: #0B0C0C;
  border: 1px solid #0B0C0C;
  box-shadow: 0 3px 0 #0B0C0C;
  padding: 8px 10px 7px;
  font-size: 16px;
}

/* 次要按鈕 */
.gds-button--secondary {
  background: #F3F3F3;
  color: #0B0C0C;
  box-shadow: 0 2px 0 #858686;
}
.gds-button--secondary:hover { background: #CECECE; }

[data-comp="card"] {
  border: 1px solid #CECECE;       /* 只用邊框做層次，不用陰影 */
  border-radius: 0;
  box-shadow: none;
}
```

注意 `padding` 上下不對稱（8px / 7px），這是為了讓文字視覺置中——GDS 的細節程度大概如此。

### 連結 hover 的底線加粗

```css
.gds-link:hover {
  text-decoration-thickness: max(3px, 0.1875rem, 0.12em);
  text-decoration-skip-ink: none;   /* 底線不因字母下伸部而斷開 */
}
```

`text-decoration-skip-ink: none` 是可及性考量：斷開的底線對閱讀障礙使用者較難辨識。

### 首頁 vs 內頁：兩套標題規則

**這是 probe-pages 揭露的、只看首頁絕對抄不到的規則。**

```css
/* 首頁 h1：隨斷點四段放大，最大 64px */
:root { --text-h1: 2.5rem; }                                    /* 40px */
@media (min-width: 641px)  { :root { --text-h1: 3.125rem; } }   /* 50px */
@media (min-width: 769px)  { :root { --text-h1: 3.4375rem; } }  /* 55px */
@media (min-width: 1281px) { :root { --text-h1: 4rem; } }       /* 64px */

.gds-h1 { font-size: var(--text-h1); font-weight: 700; line-height: 1.2; }

/* 內頁 h1：固定 48px，不隨斷點放大 */
.gds-h1--page { font-size: 3rem; }

/* 內頁小標：24px（內頁 h2 的主力字級，四頁共 52 個） */
.gds-h2--section { font-size: 1.5rem; line-height: 1.25; font-weight: 700; }

/* 行寬：跨頁一致的 630px。控制閱讀寬度靠這個，不是靠容器 */
.gds-prose { max-width: 39.375rem; }
```

⚠ 只用 `.gds-h1` 做內頁的話，每個內頁標題都會大 33%（64 vs 48）。

### 深淺主題

probe-theme 實測 `dualTheme: false` —— **原站只有一套主題**，沒有切換器、
沒有 `data-theme`、沒有 class 切換、沒有 localStorage 鍵，
連 `prefers-color-scheme` 的分支都沒有。單一主題 bg `#FFFFFF` / ink `#000000`。

這跟 GDS 的可及性策略一致：**一種高對比配色，在所有環境都能讀**。

`bundles/gds-civic` 提供了一組深色，但那是**補的**，原站沒有。
補的原則見該 bundle 的 README「深淺主題（probe-theme 實測）」段落，
核心是：只反轉頁面與文字，元件的實體色（焦點黃、按鈕綠、標籤）一律不反轉。

### 不要做的事

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會立刻讓它不像 GOV.UK */
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.1);
transition: all .3s ease;
background: linear-gradient(...);
```
---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **641px**
  - h1 字級 40px → 50px
- **769px**
  - 一行欄數 1 → 2 (ul.homepage-most-viewed-list)
  - h1 字級 50px → 55px
- **1281px**
  - h1 字級 55px → 64px

一行欄數：390px = 1　768px = 1　1440px = 2

---

## 互動元件

**已人工複驗（2026-08-22），2026-08-29 依新 probe 資料修訂。**

新一輪 probe-interactive 抓到 2 筆，但 `looksReal` 只有 **1 筆為 true**：

| 觸發器 | 尺寸 | `looksReal` | 處置 |
|---|---|---|---|
| Show search menu | 960×195 @(240,221) | **true** | 採用 |
| Show navigation menu | 960×562 @(240,221) | **false** | 只當線索，不寫進 token |

導覽選單那筆的保留理由是「`position: static` 且與觸發器無 `aria-controls` 關聯，可能是頁面既有區塊」。
依 KNOWN-ISSUES「interactive.json 一律人工複驗後才寫進 DESIGN.md」的規則，這一筆不當結論用。

兩筆共通的、確定為真的設計決定如下。

### 導覽選單（觸發：Show navigation menu）

GOV.UK 的選單是**文件流內展開**的手風琴，不是浮層 —— 這是刻意的
無障礙設計：內容照常在 DOM 流裡，螢幕閱讀器與鍵盤操作都不會亂序。

```css
/* 觸發器與面板用 aria-controls 綁定，不是靠 z-index 疊上去 */
[aria-controls="super-navigation-menu"][aria-expanded="true"] { /* 展開態 */ }

#super-navigation-menu {
  position: static;          /* ⚠ 不是 absolute，會把下方內容往下推 */
  background: #F4F8FB;       /* = --govuk-template-background-colour，極淡藍灰 */
  padding: 50px 0 0;
  box-shadow: none;          /* 沒有陰影：它不是浮起來的東西 */
  border-radius: 0;
}
```

- 導覽選單實測 960×562 @(240,221)；搜尋選單同一套機制，960×195 @(240,221)
- z-index `auto`、opacity `1`、無 transform / animation

⚠ **不要把它改成 `position: absolute`。** 這套系統的可信賴感有一部分
來自「介面行為可預測」—— 選單推開內容，而不是蓋住內容。

⚠ 數值是 1440×900 視窗量到的，行動版不同。
