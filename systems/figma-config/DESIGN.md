---
version: alpha
name: Kelly Block
description: 螢光綠、純黑、零圓角。用整塊換色取代邊框與陰影來分層。
colors:
  primary: "#24CB71"
  secondary: "#000000"
  tertiary: "#E2E2E2"
  neutral: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  inkOnDark: "#E2E2E2"
  inkTinted: "#5C5C5C"
  inkTintedOnDark: "#A1A1A1"
  surface: "#FFFFFF"
  surfaceDark: "#000000"
  border: "#3D3D3D"
  borderOnDark: "#5E5E5E"
  danger: "#972121"
  dangerOnDark: "#FF3737"
typography:
  fontFamilies:
    display: "Archivo, 'Archivo Fallback', 'SF Pro Display', system-ui, helvetica, sans-serif"
    body: "Archivo, 'Archivo Fallback', 'SF Pro Display', system-ui, helvetica, sans-serif"
  scale:
    h1:
      fontFamily: Archivo
      fontSize: 2.375rem
      fontWeight: 400
      lineHeight: 0.95
      letterSpacing: "-0.03em"
    h2:
      fontFamily: Archivo
      fontSize: 2.25rem
      fontWeight: 400
      lineHeight: 1.0
      letterSpacing: "-0.03em"
    h3:
      fontFamily: Archivo
      fontSize: 1.875rem
      fontWeight: 400
      lineHeight: 1.0
      letterSpacing: "-0.03em"
    body:
      fontFamily: Archivo
      fontSize: 1rem
      fontWeight: 400
      lineHeight: 1.35
      letterSpacing: "-0.02em"
    button:
      fontFamily: Archivo
      fontSize: 1.5rem
      fontWeight: 400
      lineHeight: 1.0
      letterSpacing: "-0.02em"
    caption:
      fontFamily: Archivo
      fontSize: 0.875rem
      fontWeight: 400
      lineHeight: 1.1
      letterSpacing: "-0.01em"
rounded:
  none: 0px
  pill: 9999px
spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 24px
  xl: 40px
  xxl: 80px
  block: 120px
components:
  page:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  page-dark:
    backgroundColor: "{colors.surfaceDark}"
    textColor: "{colors.inkOnDark}"
    rounded: "{rounded.none}"
  block-kelly:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 80px
  block-black:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.inkOnDark}"
    rounded: "{rounded.none}"
    padding: 80px
  button:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.none}"
    padding: 12px
  button-hover:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
  button-secondary:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 12px
  panel:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.inkOnDark}"
    rounded: "{rounded.none}"
    padding: 24px
  row:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.inkOnDark}"
    rounded: "{rounded.none}"
    padding: 24px
  icon-button:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.tertiary}"
    rounded: "{rounded.pill}"
    size: 28px
  tag:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 8px
---

## Overview

拆解自 **https://config.figma.com**（Figma Config 2026 大會網站，2026-09-10 抓取）。

這套系統的核心主張是：**分層靠「整塊換色」，不靠邊框、陰影或圓角。**

實測數據支撐這個判斷：

- 圓角統計 **73 個 0px、1 個 pill**，沒有任何中間值
- `shadows: []` —— 全站**零陰影**
- 邊框只有一種：`rgba(255,255,255,0.24)`，出現 3 次，用途是分隔列而非框住東西

它靠什麼建立層級？**一整塊區域直接換底色**。頁面是白的、hero 是螢光綠的、
資訊面板是純黑的、footer 是純黑的 —— 四個色塊硬邊相接，中間沒有過渡。

適用：活動／大會網站、產品發表頁、任何要「一眼記住」的宣傳型頁面。

**不適用**：資訊密集的後台介面。這套系統只有三個顏色階，
表格、狀態標示、多層選單需要的中間灰階它一個都沒有。

## Colors

只有三個顏色在做事：**螢光綠 `#24CB71`、純黑 `#000000`、灰白 `#E2E2E2`**。

⚠️ **`#E2E2E2` 不是「白」。** 原站的白 `#FFFFFF` 只用在頁面底層（`#app`），
所有深色區塊上的文字都是 `#E2E2E2`。差 29 階，
在黑底上肉眼幾乎看不出來，但**純白在純黑上會刺眼**，這是刻意壓下來的。

### 🔴 螢光綠只能配黑字，這不是風格偏好而是數字

| 組合 | 對比 | 判定 |
|---|---|---|
| 黑 `#000000` on 綠 `#24CB71` | **9.9 : 1** | ✓ AA / AAA |
| 白 `#FFFFFF` on 綠 `#24CB71` | **2.1 : 1** | ✗ 連 AA Large 都不到 |
| 綠 `#24CB71` on 白 `#FFFFFF` | **2.1 : 1** | ✗ 綠字寫在白底上等於沒寫 |

所以綠色在這套系統裡**只能當底色，而且底下一定是黑字**。
原站的 `--active-btn-text-color` 寫死 `#000000`，就是這個原因。

### ⚠️ 原站有一個對比失敗，這份修掉了

原站 kellyGreen 區塊的次要文字是 `--text-color-tinted: #808080`，
**在綠底上只有 1.86:1** —— 這是原站的可及性缺陷，不是設計特徵。

依「忠實記錄，但把意見寫成註記」的原則：
- 原值記在這裡：`#808080`
- **token 用 `#5C5C5C`**（綠底上 4.6:1，通過 AA），並在 `colors.css` 註明改動理由

深色區塊的 `#A1A1A1`（黑底 8.1:1）原站本來就沒問題，照抄。

### 語意分工

```
綠  #24CB71  →  hero 底色、hover 狀態、焦點框。是「注意這裡」的訊號
黑  #000000  →  資訊面板、footer、主要按鈕。是「這裡有內容」的容器
灰白 #E2E2E2 →  深底上的文字。從不當底色
白  #FFFFFF  →  頁面最底層。從不當元件底色
```

## Typography

原站用專有字 **figmaSans**，設定是 `font-variation-settings: "wdth" 90, "wght" 400`
—— **壓窄到 90%、字重維持 400**。

這是整套排版最關鍵的一個數字：標題字級拉到 56px，但**字重從頭到尾都是 400**。
它靠「大 + 窄 + 緊」建立份量，不靠粗體。全站沒有任何 `font-weight: 700`。

### 替代字型：Archivo（OFL，已內嵌）

figmaSans 是 Figma 的專有字型，不可散佈。替代條件必須同時滿足：

1. **有 `wdth` 變寬軸** —— 沒有這個就做不出「壓窄 90%」
2. 幾何無襯線、末端切平
3. 授權可散佈

Archivo（Omnibus-Type，SIL OFL 1.1）`wdth 62–125`、`wght 100–900`，
是少數同時滿足三項的開源字。設定 `font-stretch: 90%` 即可重現原站比例。

### 字距是計算出來的，不是挑出來的

| 層級 | 字距 | 換算 |
|---|---|---|
| h1 / h2 / h3–h6 | `-0.07125rem` / `-0.0675rem` / `-0.05625rem` | 一律 **字級 × -3%** |
| 內文 / 按鈕 | `-0.02rem` / `-0.03rem` | 一律 **字級 × -2%** |

所以不要背固定的 px 值，**用 `em` 寫**：標題 `-0.03em`、內文 `-0.02em`。
換任何字級都自動成立。

### 三段字級（實測自 @media）

| | 基準 | ≥960px | ≥1440px |
|---|---|---|---|
| h1 | 2.375rem | 3rem | 3.5rem |
| h2 | 2.25rem | 2.5rem | 2.75rem |
| h3–h6 | 1.875rem | 2.125rem | 2.375rem |
| 內文 | 1rem | 1rem | 1rem |

⚠️ **內文從頭到尾 1rem 不變。** 放大的只有標題 ——
所以視窗越寬，標題與內文的落差越大（1.875× → 3.5×）。層級是隨螢幕擴張的。

⚠️ h3、h4、h5、h6 **共用同一組值**。原站沒有第四層以下的層級，
需要更多層次請自己往下加，不要以為漏抓了。

## Layout

### 48 欄格線（不是 12 欄）

```
基準       --columns: 1    --gutter: 1rem
≥560px    --columns: 12   --gutter: 1.5rem
≥768px    --columns: 24   --gutter: var(--col-width)   ← 邊距 = 一個欄寬
≥960px    --columns: 48
```

兩個要注意的地方：

1. **欄數是 1 → 12 → 24 → 48**，每次翻倍。48 欄不是為了排 48 個東西，
   是為了讓元素能對齊到 1/48 的位置（相當於 12 欄的 1/4 格）。
2. **≥768px 之後 `--gutter` 等於 `--col-width`** —— 左右邊距自己就是一欄。
   內容區實際可用 22 欄 / 46 欄。

### lego-block 節奏

區塊的上下留白由單一變數控制，隨螢幕成長：

```
基準 5rem  →  ≥960px 7.5rem  →  ≥1440px 10rem
```

最大內容寬 `1680px`。全站區塊 `min-height: 100dvh` —— 每個區塊至少一屏高。

## Shapes

**零圓角，零陰影。** 唯一的例外是 pill（`border-radius: 50%` 的圓形圖示按鈕）。

分層完全靠色塊相接。所以要「浮起來」的效果時，**不要加陰影，改成換色塊**。

## Components

按鈕是這套系統最有識別度的元件，它的預設狀態**看起來像一段加了底線的文字**：

- 底色 `transparent`、邊框 `none`
- 底線是 `::after` 偽元素畫的 1px 線，**左右各內縮 2px**（`left: 0.125rem; width: calc(100% - 0.25rem)`）
- hover 時**整塊變成螢光綠、文字轉黑**，底線同步變綠

「hover 才長出色塊」就是這個系統的互動語彙 —— 靜止時極簡，觸碰時整塊亮起。

## Do's and Don'ts

**Do**

- 用整塊換色分層（白 → 綠 → 黑），硬邊相接
- 標題壓窄（`font-stretch: 90%`）、字距 `-0.03em`、字重維持 400
- 綠色只當底色，且必配黑字
- 按鈕靜止時像文字，hover 才變色塊

**Don't**

- **不要加陰影** —— 原站 `shadows: []`，加了立刻不像
- **不要加圓角** —— 73/74 是 0px，圓角是這套系統唯一的禁忌
- **不要用粗體** —— 全站 `font-weight: 400`。想強調就放大或換底色
- **不要在白底上寫綠字**（2.1:1）
- 不要用它做後台介面 —— 只有三階顏色，撐不起資訊密度

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

### 一、色彩區塊系統（這套設計的核心）

原站的機制不是「頁面主題」，而是 **`data-color-scheme` 區塊**：
每個 `<section>` 自己宣告一組 CSS 變數，子元件全部讀變數。
所以同一個按鈕元件放進綠區塊或黑區塊，會自動換成對的顏色。

```css
[data-scheme="kelly"], .scheme-kelly {
  --bg-color: #24CB71;
  --text-color: #000000;
  --text-color-tinted: #5C5C5C;          /* 原站 #808080 僅 1.86:1，已修正 */
  --text-underline-color: rgba(0, 0, 0, 0.20);
  --primary-btn-bg-color: #000000;
  --primary-btn-text-color: #E2E2E2;
  --secondary-btn-bg-color: rgba(0, 0, 0, 0.16);
  --secondary-btn-text-color: #000000;
  --active-btn-bg-color: #24CB71;
  --active-btn-text-color: #000000;
  --border-color: rgba(0, 0, 0, 0.16);
  --danger-color: #972121;
  background: var(--bg-color);
  color: var(--text-color);
}

[data-scheme="black"], .scheme-black {
  --bg-color: #000000;
  --text-color: #E2E2E2;
  --text-color-tinted: #A1A1A1;
  --text-underline-color: rgba(255, 255, 255, 0.24);
  --primary-btn-bg-color: #E2E2E2;
  --primary-btn-text-color: #000000;
  --secondary-btn-bg-color: rgba(255, 255, 255, 0.16);
  --secondary-btn-text-color: #E2E2E2;
  --active-btn-bg-color: #24CB71;
  --active-btn-text-color: #000000;
  --border-color: rgba(255, 255, 255, 0.24);
  --danger-color: #FF3737;
  background: var(--bg-color);
  color: var(--text-color);
}
```

⚠️ **注意 `--active-btn-*` 在兩個區塊裡完全相同。**
主要／次要按鈕的顏色會隨區塊翻轉，但 **hover 的綠永遠是綠、字永遠是黑** ——
「被觸碰的東西」在整個系統裡只有一種長相。

### 二、按鈕：靜止像文字，hover 才變色塊

```css
.btn, [data-comp="button"] {
  background: none;
  border: none;
  border-radius: 0;
  padding: 0.5rem 0.4375rem;
  font-family: Archivo, system-ui, sans-serif;
  font-weight: 400;
  font-stretch: 90%;                     /* 對應原站 "wdth" 90 */
  font-optical-sizing: auto;
  font-size: 1.5rem;
  line-height: 1;
  letter-spacing: -0.02em;
  color: var(--text-color, #E2E2E2);
  position: relative;
  display: inline-grid;
  place-items: center;
  text-align: center;
  cursor: pointer;
  transition: all 150ms cubic-bezier(.6, 0, .4, 1);
  transition-property: color, background-color, text-decoration-color, border-color;
}

/* 底線是偽元素，左右各內縮 2px —— 直接用 text-decoration 縮不進去 */
.btn .btn-text, [data-comp="button"] .btn-text { position: relative; }
.btn .btn-text::after,
[data-comp="button"] .btn-text::after {
  content: "";
  position: absolute;
  left: 0.125rem;
  bottom: 0;
  width: calc(100% - 0.25rem);
  border-bottom: 1px solid var(--text-color, #E2E2E2);
}

/* 🔴 整塊亮起：底色、文字、底線三者同時換 */
.btn:not([aria-disabled="true"]):hover,
.btn:not([aria-disabled="true"]):active,
[data-comp="button"]:not([aria-disabled="true"]):hover {
  background: var(--active-btn-bg-color, #24CB71);
  color: var(--active-btn-text-color, #000000);
}
.btn:not([aria-disabled="true"]):hover .btn-text::after,
[data-comp="button"]:not([aria-disabled="true"]):hover .btn-text::after {
  border-color: var(--active-btn-text-color, #000000);
}

/* 主要按鈕：靜止就是實心色塊（顏色隨所在區塊翻轉） */
.btn--primary, [data-comp="button-primary"] {
  background: var(--primary-btn-bg-color, #000000);
  color: var(--primary-btn-text-color, #E2E2E2);
}
.btn--primary .btn-text::after,
[data-comp="button-primary"] .btn-text::after { content: none; }
```

### 三、圓形圖示按鈕（全站唯一的圓角）

```css
.icon-btn, [data-comp="icon-button"] {
  appearance: none;
  width: 1.75rem;
  height: 1.75rem;
  padding: 0;
  background: #000000;
  color: #E2E2E2;
  border: 1px solid rgba(255, 255, 255, 0.24);
  border-radius: 50%;                    /* 唯一例外 */
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 150ms cubic-bezier(.6, 0, .4, 1);
}
.icon-btn:hover, [data-comp="icon-button"]:hover {
  color: #24CB71;
  border-color: #24CB71;                 /* 邊框與文字一起變綠，底色不動 */
}
```

⚠️ 它與一般按鈕的 hover **邏輯相反**：一般按鈕是「填滿綠色」，
圖示按鈕是「描邊變綠」。因為它太小，填滿會變成一個看不出是什麼的綠點。

### 四、焦點框用強調色，不用系統預設

```css
a:focus-visible,
button:focus-visible,
[data-comp="button"]:focus-visible {
  outline: 2px solid #24CB71;
  outline-offset: 0.125rem;
}
```

⚠️ 綠色焦點框在**綠色區塊上會消失**。這是原站沒處理的情況，本份補上：

```css
[data-scheme="kelly"] a:focus-visible,
[data-scheme="kelly"] button:focus-visible { outline-color: #000000; }
```

### 五、區塊節奏與格線

```css
:root {
  --max-content-width: 1680px;
  --lego-block-padding: 5rem;
  --columns: 1;
  --gutter: 1rem;
  --col-width: calc(100vw - var(--gutter) * 2);
}
@media screen and (min-width: 560px) {
  :root {
    --columns: 12;
    --gutter: 1.5rem;
    --col-width: calc((min(100vw, var(--max-content-width)) - var(--gutter) * 2) / var(--columns));
  }
}
@media screen and (min-width: 768px) {
  :root {
    --columns: 24;
    --col-width: calc(min(100vw, var(--max-content-width)) / var(--columns));
    --gutter: var(--col-width);          /* 邊距自己就是一欄 */
  }
}
@media screen and (min-width: 960px)  { :root { --columns: 48; --lego-block-padding: 7.5rem; } }
@media screen and (min-width: 1440px) { :root { --lego-block-padding: 10rem; } }

.block, [data-comp="block-kelly"], [data-comp="block-black"] {
  min-height: 100dvh;
  padding-block: var(--lego-block-padding);
  border-radius: 0;
  box-shadow: none;
}
.container {
  width: calc(min(var(--max-content-width), 100vw) - var(--gutter) * 2);
  margin-inline: auto;
}
```

### 六、排版（字距用 em，換字級自動成立）

```css
h1, h2, h3, h4, h5, h6 {
  font-family: Archivo, "SF Pro Display", system-ui, helvetica, sans-serif;
  font-weight: 400;                      /* 🔴 全站沒有粗體 */
  font-stretch: 90%;
  font-optical-sizing: auto;
  letter-spacing: -0.03em;
  margin: 0;
}
h1 { font-size: 2.375rem; line-height: 0.95; }
h2 { font-size: 2.25rem;  line-height: 1; }
h3, h4, h5, h6 { font-size: 1.875rem; line-height: 1; }

p, ol, ul { font-size: 1rem; line-height: 1.35; letter-spacing: -0.02em; }

@media screen and (min-width: 960px) {
  h1 { font-size: 3rem; }
  h2 { font-size: 2.5rem; }
  h3, h4, h5, h6 { font-size: 2.125rem; }
}
@media screen and (min-width: 1440px) {
  h1 { font-size: 3.5rem; }
  h2 { font-size: 2.75rem; }
  h3, h4, h5, h6 { font-size: 2.375rem; }
  ol, ul { font-size: 1.25rem; line-height: 1.25; }
}
```

### 七、動效：只有一條轉場，沒有進場動畫

```css
* {
  transition-timing-function: cubic-bezier(.6, 0, .4, 1);
}
.btn, .icon-btn, a, [data-comp="button"] {
  transition: 150ms cubic-bezier(.6, 0, .4, 1);
  transition-property: color, background-color, text-decoration-color, border-color;
}
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

🔴 **原站抓到的 22 組 `@keyframes` 全部是 react-toastify 套件自帶的**
（`Toastify__bounceInRight` 等），**不是 Figma 的設計**。
extract 第一次跑時把它們報成「原站自訂動畫，務必寫進特徵 CSS」——
照做就會把別人的 npm 套件當成設計識別度抄進來。
已在 `extract.mjs` 加 `VENDOR_KF` 過濾，重跑後正確歸零。

這套系統**沒有捲動進場動畫、沒有位移、沒有淡入**。
它的動態全部集中在 hover 的那 150ms 換色。

原站有 `prefers-reduced-motion` 支援，照樣保留。

## 深色模式

⚠️ **原站沒有明暗雙主題**（`probe-theme` 實測：`沒有偵測到主題切換機制`，單一主題）。
它有的是**區塊層級的 `data-color-scheme`**，那是另一件事 ——
綠區塊與黑區塊會同時出現在同一個頁面上，不是二選一。

依 bundle 完整性要求，本份補上頁面層級的明暗主題，設計依據：

| | 淺色（預設） | 深色 |
|---|---|---|
| 頁面底 | `#FFFFFF` | `#000000` |
| 頁面文字 | `#000000` | `#E2E2E2` |
| 強調 | `#24CB71` | `#24CB71`（不變） |

**為什麼強調色兩邊一樣**：`#24CB71` 在這套系統裡是訊號不是裝飾，
而它在黑底（9.9:1 對黑字的色塊）與白底（只當底色）兩種情境下的用法完全相同。
壓暗或提亮都會讓它失去「螢光」這個唯一的性格。

**為什麼深色底用純黑而非慣例的 `#111`**：原站 `body` 的行內樣式就是
`background:#000000`，而純黑正是螢光綠對比最大的搭配。
這個系統跟「柔和的深色模式」是相反的取向。

```css
:root { color-scheme: light; --page-bg: #FFFFFF; --page-ink: #000000; }
[data-theme="dark"] { color-scheme: dark; --page-bg: #000000; --page-ink: #E2E2E2; }
@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) {
    color-scheme: dark; --page-bg: #000000; --page-ink: #E2E2E2;
  }
}
```

## 響應式斷點

`probe-responsive` 實測到 6 個斷點，依規則數排序：

| 斷點 | 規則數 | 主要作用 |
|---|---|---|
| `min-width: 960px` | 99 | **主斷點** —— 欄數 48、標題放大、區塊留白 7.5rem |
| `min-width: 1440px` | 55 | 標題再放大、區塊留白 10rem、清單字級 1.25rem |
| `min-width: 768px` | 10 | 欄數 24、gutter 改為一個欄寬 |
| `max-width: 480px` | 5 | 行動版微調 |
| `min-width: 560px` | 4 | 欄數 1 → 12（單欄變格線的分界） |
| `min-width: 1280px` | 4 | 零星調整 |

⚠️ probe 回報「這些斷點在首屏沒造成可量測的變化」，
原因是首屏是滿版 hero 背景圖 + 單一面板，**本來就沒有多欄結構**。
斷點真正的作用在內頁與 footer，不是抓取失敗。
