---
version: alpha
name: Brutalist Raw
description: 內容忠於自身構造：無裝飾、預設樣式優先、連結就該長得像連結。
colors:
  primary: "#00449E"
  secondary: "#001B44"
  tertiary: "#CDECFF"
  neutral: "#F4F4F4"
  ink: "#111111"
  inkStrong: "#000000"
  surface: "#FFFFFF"
  border: "#333333"
  borderSubtle: "#CCCCCC"
  navy: "#001B44"
  inkDark: "#DDDDDD"
  bgDark: "#111111"
typography:
  h1:
    fontFamily: Helvetica
    fontSize: 6.5625rem
    fontWeight: 700
    lineHeight: 1.0
  h2:
    fontFamily: Helvetica
    fontSize: 2.953rem
    fontWeight: 700
    lineHeight: 1.0
  h2-sub:
    fontFamily: Helvetica
    fontSize: 2rem
    fontWeight: 700
    lineHeight: 1.0
  h3:
    fontFamily: Helvetica
    fontSize: 1.64rem
    fontWeight: 700
    lineHeight: 1.5
  h4:
    fontFamily: Helvetica
    fontSize: 1.3125rem
    fontWeight: 700
    lineHeight: 1.5
    letterSpacing: "-0.05em"
  body-md:
    fontFamily: Helvetica
    fontSize: 1.3125rem
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: monospace
    fontSize: 1.3125rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
spacing:
  xs: 5.25px
  sm: 10.5px
  md: 15.75px
  lg: 21px
  xl: 26.25px
  xxl: 52.5px
components:
  link:
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.secondary}"
  page:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 21px
  figure:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 10px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.inkStrong}"
    rounded: "{rounded.none}"
    padding: 5px
  heading-rule:
    backgroundColor: "{colors.borderSubtle}"
    textColor: "{colors.ink}"
  page-dark:
    backgroundColor: "{colors.bgDark}"
    textColor: "{colors.inkDark}"
    rounded: "{rounded.none}"
    padding: 21px
  link-dark:
    textColor: "{colors.tertiary}"
    typography: "{typography.body-md}"
---

## Overview

Brutalist Web Design 的主張是「內容忠於自身構造」（raw content true to its construction）——網頁的原始材料是 HTML、CSS、JavaScript，設計不該掩蓋這件事。

拆解自 https://api.example.com（2026-08-28 重抓，2026-08-29 依四支 probe 校正）。這份是 Library 裡 `brutalism` 分類的參考實作。

**它不是「醜設計」**。這個站的排版其實非常講究：105px 的巨大標題、21px 的舒適內文、672px 的窄行寬。它拒絕的是**裝飾**，不是**秩序**。

適用：技術文件、宣言型長文、個人網站、任何「內容是唯一主角」的場合。

**不適用**：需要引導使用者完成流程的產品介面——這個風格沒有視覺層級可以指路。

## Colors

配色極簡：一組深淺 + 一個有彩度的連結色。

⚠ **2026-08-29 改正：原站的預設是淺色，不是深色。**
probe-theme 實測 `dualTheme: true`，機制是 `prefers-color-scheme`，
而 **light 才是 `:root` 的值**：`bg #F4F4F4 / ink #111111`。
capture 的 `effectiveBackground` 也是 `rgb(244,244,244) from body`，
body 的 class 是 `bg-near-white near-black`（淺底深字）。
舊版把深色當成預設，方向整個反了。

**淺色（預設）**

- **Neutral `#F4F4F4`**：頁面底色（`.bg-near-white`）。不是純白。
- **Ink `#111111`**：內文（`.near-black`），對比 17.17。不是純黑。
- **Primary `#00449E`（深藍）**：**連結色**（`.dark-blue`），對比 8.23。
- **Secondary `#001B44`**：連結 hover（`.darkest-blue`），對比 15.39。
- 已造訪連結 `#5E2CA5`（`a:visited.light-blue`），對比 8.02。

**深色（`@media (prefers-color-scheme: dark)`）**

- 底 `#111111` / 內文 `#DDDDDD`（對比 13.90）
- **Tertiary `#CDECFF`（淺藍）**：深色模式的連結色（`a:link`），對比 15.32。
- hover `#96CCFF`（對比 11.13）、已造訪 `#A463F2`（對比 5.08）

⚠ **連結色在兩套主題是不同的顏色，不是同一個值調亮調暗。**
淺色用深藍、深色用淺藍——兩組都是原站 CSS 裡明確寫出來的實測值。

**這裡的藍色不是品牌色，是「連結」的語意色。** 瀏覽器預設連結就是藍的，這個風格刻意保留那個約定。

## Typography

Helvetica 打天下，內文另用 Calisto MT / Baskerville 襯線體做引文。

字級階層極陡：h1 **105px** → h2 47px → h3 26px → 內文 21px。h1 和內文差 5 倍，靠純粹的尺寸落差建立層級，不靠顏色或框線。

⚠ 兩件 probe 才量得到的事：

- **h1 在 480px 換版**：`<480px` 是 **63px**，`≥480px` 才是 105px（probe-responsive）
- **h2 有兩級**：capture 在首頁抽到的代表樣本是 47.25px（Tachyons `.f1`），
  但 probe-pages 在兩個頁面量到的實際 h2 都是 **32px**（`.f2`）。
  兩個都是真的，原站兩級都在用 → 新增 token `h2-sub`。

**內文 21px 遠大於一般網站的 16px。** 這是刻意的——這個風格認為易讀性高於「塞更多內容」。

行高 1.5，行寬 672px。這兩個數字組合出約 65 字元/行，正好落在最佳閱讀區間。

## Layout

單欄置中。沒有側欄、沒有格線系統、沒有卡片牆。

⚠ **714px 與 672px 是兩個不同的東西**（舊版只寫了 714px）：

- **672px** = probe-pages 兩個頁面實測的主容器與行寬（Tachyons `.mw6` = 32rem × 21px）
- **714px** = capture 的 `containerMaxWidth`，含左右內距的外框

真正限制文字寬度的是 **672px**。

probe-pages 也確認兩個頁面都**不是二欄**（`twoCol: null`），
header / nav / footer 全部 `position: static` —— 沒有任何 sticky。

間距實測基數 5.25px（信心僅 0.25），因為這個站用的是 `em` 相對單位而非固定 px 尺標——間距跟著字級走，不跟著設計系統走。這本身就是「忠於構造」的體現。

## Shapes

圓角幾乎為 0。實測分佈：**0px×185**、5.25px×3、2.625px×2、10.5px×1 —— 非 0 的那 6 個出現在圖片與表單元素，是瀏覽器預設值殘留，不是設計選擇。

陰影全站也只有一筆，而且是同一個 class 在兩套主題下的兩個值：
淺色 `rgba(0,0,0,.2) 4px 4px 8px 0`、深色 `rgba(255,255,255,.4) 0 0 4px 2px`（`.shadow-5`）。
它是圖片的焦點指示，不是裝飾。

## Components

**這個站沒有按鈕，也沒有卡片。**

`sampleHealth` 報「按鈕 0 / 卡片 0 / 原始碼線索 **0**」——
⚠ **注意第三個數字是 0**：這代表原始碼裡連按鈕的標記都找不到，
所以這是「**真的沒有**」，不是「抓不到」。
這跟 gov-uk 那種「線索 10 個但只抽到 3 個」是完全不同的狀況。

這不是資料缺漏，是這個風格的核心主張之一：

> Only hyperlinks and buttons respond to clicks.
> Hyperlinks are underlined and buttons look like buttons.

按鈕就用瀏覽器原生的 `<button>`，長什麼樣就什麼樣。連結一律加底線。

probe-interactive 同樣抓到 **0 個**，note 寫「已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）」——**已跑過，結果為空**，不是沒跑。

## Do's and Don'ts

**Do**

- 連結一律加底線，用藍色系
- 用字級落差建立層級（h1 可以大到 105px）
- 內文放大到 20px 以上
- 欄寬控制在 700px 左右
- 用瀏覽器原生表單元素

**Don't**

- 不要把連結的底線拿掉
- 不要把 `<div>` 做成假按鈕
- 不要加圓角、陰影、漸層
- 不要用卡片包裝內容
- 不要為了視覺平衡犧牲可讀性

---

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

這個風格的特徵**不在於加了什麼，而在於拿掉了什麼**。下面多數規則是「還原瀏覽器預設」。

### 連結：底線是不可協商的

```css
/* 淺色（預設）：深藍連結 */
a, .link, [data-comp="link"] {
  color: #00449E;
  text-decoration: underline;      /* 絕對不要拿掉 */
}
a:hover, [data-comp="link"]:hover { color: #001B44; }
a:visited { color: #5E2CA5; }

/* 深色：淺藍連結。⚠ 不是把深藍調亮，是另一組實測值 */
@media (prefers-color-scheme: dark) {
  a, .link, [data-comp="link"] { color: #CDECFF; }
  .nested-links a:hover,
  [data-comp="link"]:hover { color: #96CCFF; }
  a:visited { color: #A463F2; }
}

/* 焦點用虛線框——瀏覽器的原始語彙 */
.link:focus, [data-comp="link"]:focus {
  outline: 1px dotted currentColor;
}

/* 與頁面明暗相反的區塊上的連結 */
.hover-navy:hover, .hover-navy:focus { color: #001B44; }
.hover-bg-navy:hover { background-color: #001B44; }
```

### 排版：靠尺寸落差，不靠裝飾

```css
[data-comp="page"] {
  max-width: 672px;         /* 實測行寬。714px 是含內距的外框 */
  margin: 0 auto;
  background: #F4F4F4;      /* ⚠ 淺色是原站預設 */
  color: #111111;
  font-family: Helvetica, sans-serif;
  font-size: 21px;
  line-height: 1.5;
  border-radius: 0;
}
@media (prefers-color-scheme: dark) {
  [data-comp="page"] { background: #111111; color: #DDDDDD; }
}

/* h1 在 480px 換版（probe-responsive 唯一的有效斷點） */
h1 { font-size: 63px; font-weight: 700; line-height: 1; }
@media (min-width: 480px) { h1 { font-size: 105px; } }

h2 { font-size: 47.25px; font-weight: 700; line-height: 1; }  /* 大標 */
h2.sub { font-size: 32px; font-weight: 700; line-height: 1; } /* 章節標題，內頁主力 */
h4 { font-size: 21px; font-weight: 700; letter-spacing: -1.05px; }
```

h1 到內文差 5 倍。**這個比例本身就是設計**——不需要再加任何框線或色塊來強化層級。

### 圖片焦點光暈（全站唯一的「效果」）

```css
img:focus, figure:focus-within,
[data-comp="figure"] {
  box-shadow: rgba(0,0,0,.2) 4px 4px 8px 0;        /* 淺色模式 */
}
@media (prefers-color-scheme: dark) {
  img:focus, figure:focus-within,
  [data-comp="figure"] { box-shadow: rgba(255,255,255,.4) 0 0 4px 2px; }
}
```

整站只有這一個 `box-shadow`（同一個 `.shadow-5` 在兩套主題下的兩個值），而且是為了可及性（焦點指示），不是為了美觀。

⚠ 不要只寫深色那一個值：白色光暈配 `#F4F4F4` 的淺底完全看不見。

### 動效：只有必要的最小量

```css
/* 只有兩種 transition，都很克制 */
a { transition: background-color .15s ease-in-out; }
figure img { transition: transform .25s ease-out; }
```

沒有捲動動畫、沒有淡入、沒有視差。

### 表單用原生元素

```css
[data-comp="input"] {
  background: #FFFFFF;
  color: #000000;
  border-radius: 0;
  padding: 5px;
}
/* 不要重繪 checkbox / radio / select — 用系統原生的 */
```

### 不要做的事

```css
/* ✗ 這些會直接違背 brutalist 的主張 */
a { text-decoration: none; }              /* 連結沒底線 = 欺騙使用者 */
div[onclick] { /* 假按鈕 */ }
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.1);
background: linear-gradient(...);
.card { /* 用卡片包裝一切 */ }
```
---

## 深色模式

原站**有雙主題**，切換方式：跟隨系統設定（`@media (prefers-color-scheme: dark)`）

| | 底色 | 文字 |
|---|---|---|
| 淺色 | `#F4F4F4` | `#111111` |
| 深色 | `#111111` | `#DDDDDD` |

```css
:root {
  --color-bg:  #F4F4F4;
  --color-ink: #111111;
}

@media (prefers-color-scheme: dark) {
  :root {
    --color-bg:  #111111;
    --color-ink: #DDDDDD;
  }
}
```

⚠ 上面只列了底色與文字色。其餘 token（邊框、次要文字、卡片底）
需要在兩種模式下各自檢查對比，**不要直接反轉色值** ——
深色模式的邊框通常要比淺色模式更亮一階才看得見。

---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **480px**
  - h1 字級 63px → 105px

一行欄數：390px = 0　768px = 0　1440px = 0
