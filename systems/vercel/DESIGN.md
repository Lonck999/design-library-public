---
version: alpha
name: Geist Precision
description: 黑白極簡的工程美學：純中性色、緊縮字距、細描邊取代陰影。
colors:
  primary: "#171717"
  secondary: "#4D4D4D"
  tertiary: "#0070F7"
  neutral: "#FFFFFF"
  ink: "#171717"
  inkMuted: "#4D4D4D"
  inkSubtle: "#8F8F8F"
  surface: "#FAFAFA"
  surfaceRaised: "#F2F2F2"
  border: "#EBEBEB"
  borderStrong: "#C9C9C9"
  success: "#107D32"
  warning: "#A64F00"
  danger: "#D60020"
typography:
  h1:
    fontFamily: Geist Sans
    fontSize: 4rem
    fontWeight: 400
    lineHeight: 1.0
    letterSpacing: "-0.06em"
  h2:
    fontFamily: Geist Sans
    fontSize: 3.5rem
    fontWeight: 450
    lineHeight: 1.0
    letterSpacing: "-0.06em"
  body-md:
    fontFamily: Geist Sans
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.43
  body-lg:
    fontFamily: Geist Sans
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Geist Sans
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.33
  ui-label:
    fontFamily: Geist Sans
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.5
  code:
    fontFamily: Geist Mono
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.43
rounded:
  none: 0px
  sm: 6px
  pill: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.surface}"
    rounded: "{rounded.pill}"
    padding: 12px
    typography: "{typography.ui-label}"
  button-primary-hover:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.surface}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.pill}"
    padding: 12px
    typography: "{typography.ui-label}"
  button-compact:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.sm}"
    padding: 6px
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 12px
  link:
    textColor: "{colors.inkMuted}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.primary}"
---

## Overview

Vercel 的設計語言是「工程精確度」的視覺化：**純中性色、沒有品牌彩色、用描邊而非陰影建立層次、標題字距緊縮到近乎壓迫**。

拆解自 https://vercel.com，`capturedAt: 2026-08-29T03:47:14Z`（2026-08-20 首抓，08-29 依修好的擷取器重抓）。這份是 Library 裡 `swiss-minimal` 分類的參考實作。

它的自信來自於**什麼都不加**——沒有漸層、沒有插圖、沒有陰影、沒有強調色。剩下的只有排版、間距、和一條 1px 的灰線。

適用：開發者工具、技術產品、API 文件、任何客群是工程師的介面。

**注意**：這個風格對內容品質毫無包容度。少了裝飾遮掩，文案寫得不好會非常明顯。

## Colors

**這是一套純中性色系統。**

拆解器的 warning 值得一提：它找到 `#62C073`（綠）卻判定「僅出現在零星文字，不是 accent」——這個判斷是對的。我核對截圖確認，整個首屏只有黑、白、灰三色。

> ⚠ **2026-08-29 修正：`colors` 區塊改成淺色主題。**
> 上一版把**深色**主題的值放在 `colors` 裡（`neutral: #000000`、`ink: #EDEDED`），
> 但 2026-08-29 重抓的 capture 顯示 **vercel.com 的預設是淺色**
> （`colorScheme: light`、`effectiveBackground: rgb(250,250,250) from body`），
> `theme-modes.json` 的切換機制也是 **`移除 .dark-theme`** ——
> 換言之**淺色才是基態，深色是加上 class 之後的狀態**。
> `verify.mjs` 因此判 `色彩基準 0/2`（頁面底色 ΔE=98、文字色 ΔE=85）。
> 深色那一整套沒有刪，移到下方〈深色模式〉段落。

- **Neutral `#FFFFFF` / Surface `#FAFAFA`**：兩層白（`--ds-background-100` / `-200`）。
  `#FAFAFA` 是 `body` 的實測底色，`#FFFFFF` 是卡片與內容區。**兩者只差 2% 亮度**，
  這種極細微的區分是本系統的簽名（深色主題則是 `#000000` / `#0A0A0A`，差 4%）。
- **Ink `#171717`**：主文（`--ds-gray-1000`，淺色）。**不是純黑。**
- **inkMuted `#4D4D4D` / inkSubtle `#8F8F8F`**：次要文字的兩階
  （`--ds-gray-900` / `--ds-gray-700`，淺色）。
  ⚠ `#4D4D4D` 同時是 capture 文字色統計的第 1 名（weight 81），證據很強。
  ⚠ `#8F8F8F` 白底對比僅 **3.23**，只能用在大字或非必要資訊。
- **Border `#EBEBEB` / borderStrong `#C9C9C9`**：**層次靠這兩個顏色的 1px 描邊
  建立，不靠陰影。** `#EBEBEB` 與按鈕實測描邊 `rgb(235,235,235)` 完全吻合。
- **深色主題對應**：`neutral #000000` / `surface #0A0A0A` / `ink #EDEDED` /
  `inkMuted #A0A0A0` / `border #2E2E2E` / `borderStrong #454545` / `tertiary #0071F6`。

原站定義了完整的 **10 階**灰（`--ds-gray-100`~`--ds-gray-1000`）與 10 階藍，
**而且深淺兩套主題各有一整組值**（2026-08-29 probe-theme 實測，見文末）：

| | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 1000 |
|---|---|---|---|---|---|---|---|---|---|---|
| gray 深色 | `#1A1A1A` | `#1F1F1F` | `#292929` | `#2E2E2E` | `#454545` | `#878787` | `#8F8F8F` | `#7D7D7D` | `#A0A0A0` | `#EDEDED` |
| gray 淺色 | `#F2F2F2` | `#EBEBEB` | `#E6E6E6` | `#EAEAEA` | `#C9C9C9` | `#A8A8A8` | `#8F8F8F` | `#7D7D7D` | `#4D4D4D` | `#171717` |

⚠ **不是一組尺標兩套主題共用。** 只拿深色那一組去用的話，淺色模式下
`var(--ds-gray-300)` 會是 `#292929`（幾乎全黑）。舊版就是這樣寫的。
⚠ `--ds-gray-700`（`#8F8F8F`）是唯一兩套主題同值的一階。

狀態色只在狀態提示出現，不參與版面配色。**同樣是深淺各一組，而且要拆
「底色用 / 文字用」**（2026-08-29 修正，見 KNOWN-ISSUES #16）：

| | 淺色文字用（白底對比） | 淺色底色用 | 深色文字用（黑底對比） | 深色底色用 |
|---|---|---|---|---|
| success | `#107D32` (5.25) | `#279141` | `#00CA52` (9.57) | `#009335` |
| warning | `#A64F00` (5.62) | `#FF9900` | `#FFB200` (11.62) | `#FF9900` |
| danger | `#D60020` (5.41) | `#E70022` | `#FF5E63` (7.03) | `#E2162A` |

⚠ **舊版寫的 `success #50E3C2` / `warning #F5A623` / `danger #671E21`
是原站的「傳統」變數**（`--geist-cyan` / `--geist-warning` / `--geist-error`，
舊版 Geist UI 留下的），不是現行的 `--ds-green/amber/red-*` 尺標。
最嚴重的是 `#F5A623` 在白底上對比只有 **2.14**，淺色模式讀不到。

> **拆解筆記**：色票統計只抓到 7 色，但原站 CSS 變數有 374 個。灰階尺標是從 `--ds-gray-*` 挖出來的，不是從 palette。這類系統化的站務必翻 `originalCssVariables`。

## Typography

Geist Sans 是 Vercel 自研字體（Google Fonts 有），等寬用 Geist Mono。

**最具識別度的是字距**：h1 64px 搭配 `letter-spacing: -3.84px`（-0.06em），h2 56px 搭配 -3.36px。這個緊縮程度遠超一般網站，字母幾乎要黏在一起——這是刻意製造「精密機械」的密度感。

字重克制：標題只用 400/450，**不用 700**。靠尺寸和字距建立層級，不靠粗體。

內文 16px / 行高 1.5，說明文字降到 14px / 1.43。

## Layout

容器最大寬 1394px（比一般的 1200px 寬）。

間距實測基數 6px（信心 0.33），常用階梯 2 / 4 / 8 / 12 / 16 / 20 / 40。實際上是混用 4 的倍數與 6 的倍數——因為它用 Tailwind，尺標跟著 utility class 走。

## Elevation & Depth

**本系統不用陰影。**

實測 `box-shadow` 幾乎全是 `rgba(0,0,0,0) 0px 0px 0px 0px`（Tailwind 的空 shadow 佔位）。真正做出層次的是：

1. `#0A0A0A` vs `#000000` 的 4% 亮度差
2. 1px 的 `#2E2E2E` 描邊
3. 大量留白

## Shapes

兩種圓角並存，用途分明：

- **`6px`**：緊湊元件（小按鈕、輸入框、卡片）
- **`9999px` pill**：主要行動按鈕（Deploy now、Get your ticket、Talk to sales）

**沒有中間值。** 不會出現 8px、12px、16px。

## Components

按鈕只有兩種配色，靠黑白反轉區分主次：

- **主要**：白底黑字 `#EDEDED` / `#0A0A0A`
- **次要**：黑底白字 `#0A0A0A` / `#EDEDED`

兩者都無邊框。`padding: 0 12px` 搭配固定高度——水平內距大、垂直靠 line-height 撐開。

## Do's and Don'ts

**Do**

- 保持純中性色，強調色只用於狀態提示
- 標題字距收到 -0.06em
- 用 1px 描邊和亮度微差做層次
- 圓角只用 6px 或 pill 兩種

**Don't**

- 不要加品牌彩色當主視覺
- 不要用 `font-weight: 700` 做標題
- 不要用陰影做浮起效果
- 不要用 8px/12px 這種中間圓角
- 不要加漸層或插圖

---

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

### 描邊取代陰影——本系統的核心手法

```css
[data-comp="card"], .card {
  background: #000000;
  border-radius: 6px;
  box-shadow: 0 0 0 1px #2E2E2E;   /* 用 spread-only shadow 當描邊 */
}
[data-comp="input"]:hover {
  box-shadow: 0 0 0 1px #454545;   /* hover 時描邊變亮，不變色 */
}
[data-comp="input"]:focus {
  box-shadow: 0 0 0 1px #0071F6;   /* focus 才出現唯一的藍（--ds-blue-700，深色）*/
  outline: none;
}
```

`0 0 0 1px` 是**沒有位移、沒有模糊、只有擴散**的陰影——視覺效果等同 border，但不佔版面空間（不影響 box model），所以 hover 時切換不會造成位移抖動。這是整套系統最常用的技法。

### 標題的極端字距

```css
h1 { font-size: 64px; font-weight: 400; line-height: 1; letter-spacing: -0.06em; }
h2 { font-size: 56px; font-weight: 450; line-height: 1; letter-spacing: -0.06em; }
```

`line-height: 1` 加上負字距，讓大標題成為一個緊密的視覺塊體。**字重維持 400**——這是關鍵，用粗體就變成一般的科技公司網站了。

### 按鈕：黑白反轉

```css
.btn-primary, [data-comp="button-primary"] {
  background: #EDEDED;
  color: #0A0A0A;
  border: none;
  border-radius: 9999px;
  padding: 0 12px;
  font-size: 16px;
  font-weight: 500;
  transition: background-color .15s cubic-bezier(.4,0,.2,1);
}
.btn-primary:hover, [data-comp="button-primary"]:hover {
  background: #A0A0A0;             /* 只降亮度，不換色相（--ds-gray-900，深色）*/
}
.btn-secondary, [data-comp="button-secondary"] {
  background: #0A0A0A;
  color: #EDEDED;
  border-radius: 9999px;
  box-shadow: 0 0 0 1px #2E2E2E;
}
.btn-secondary:hover { box-shadow: 0 0 0 1px #454545; }
```

### 動效：快、線性、無彈跳

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* 原站實測的三種 transition */
transition: color .1s cubic-bezier(.4,0,.2,1);      /* 顏色最快 */
transition: all .15s cubic-bezier(.4,0,.2,1);       /* 通用 */
transition: opacity .3s cubic-bezier(.4,0,.2,1);    /* 淡入較慢 */
```

一律用 `cubic-bezier(.4,0,.2,1)`（Material 標準曲線），**沒有任何 bounce 或 elastic**。時間都在 .1~.3s，快到幾乎察覺不到。

### 六組 keyframes（原站實測，可直接複製）

原站共有 25 組自訂 CSS 動畫，其中有設計價值的是這六組：

```css
/* 1. 進場：位移只有 8px —— 這個系統的動態幅度極小 */
@keyframes slideUpFadeIn {
  0%   { opacity: 0; transform: translateY(8px); }
  100% { opacity: 1; transform: translateY(0); }
}

/* 2. 淡入：從 0.3 而非 0 開始，避免內容「憑空出現」 */
@keyframes soft-fade-in {
  0%   { opacity: .3; }
  100% { opacity: 1; }
}

/* 3. 載入指示：縮放而非跳動，配合延遲做出波浪 */
@keyframes barPulse {
  0%, 100% { transform: scaleY(1); }
  50%      { transform: scaleY(.4); }
}
.bar:nth-child(1) { animation: barPulse .8s ease-in-out infinite; }
.bar:nth-child(2) { animation: barPulse .8s ease-in-out .25s infinite; }
.bar:nth-child(3) { animation: barPulse .8s ease-in-out .5s infinite; }

/* 4. 跑馬燈：用 CSS 變數控制間隔，可無縫循環 */
@keyframes marquee {
  0%   { transform: translate(0); }
  100% { transform: translateX(calc(-100% - var(--marquee-gap))); }
}

/* 5. Logo 輪播：一組 keyframes 靠延遲錯開多個元素 */
@keyframes logo-carousel {
  0%   { opacity: 0; }
  3%   { opacity: 1; }
  22%  { opacity: 1; }
  25%  { opacity: 0; }
  100% { opacity: 0; }
}

/* 6. 光暈脈動 —— 全站唯一用到藍色的動態 */
@keyframes blue-glow {
  0%, 100% { box-shadow: 0 0 10px #52A8FF, 0 0 20px #EAF4FF; }
  50%      { box-shadow: 0 0 30px #0072F5, 0 0 60px #52A8FF; }
}
```

### border-trail —— 沿邊框跑的光點

原站最進階的手法，用 `offset-path` 讓元素沿容器邊框移動：

```css
@keyframes border-trail {
  0%   { offset-distance: 0%; }
  100% { offset-distance: 100%; }
}

.trail-wrap { position: relative; border-radius: 12px; overflow: hidden; }
.trail-wrap::after {
  content: '';
  position: absolute;
  width: 60px; height: 2px;
  background: linear-gradient(90deg, transparent, #0072F5, transparent);
  offset-path: rect(0 auto auto 0 round 12px);   /* 沿容器邊框 */
  animation: border-trail 5s linear infinite;
}
```

⚠ `offset-path: rect()` 是較新的語法，Safari 17.4+ 才支援。
降級方案用旋轉的 conic-gradient 遮罩。

**動態幅度的原則**：這套系統所有位移都在 **8px 以內**，
沒有任何大幅度的飛入或縮放——克制是它的個性。

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

### 連結：灰轉白

```css
a, [data-comp="link"] { color: #A1A1A1; text-decoration: none; }
a:hover, [data-comp="link"]:hover { color: #EDEDED; }
```

連結預設是灰的，hover 才變白。**不用藍色、不加底線**——因為整站是純中性色系統，藍色會破壞一致性。

### 圖片 hover 的輕微縮放

```css
/* 全站唯一的 transform：卡片內的圖片 hover 時放大一點點 */
.card-link:hover .card-hero,
[data-comp="card"]:hover img {
  transform: scale(1.1);
  transition: transform .3s cubic-bezier(.4,0,.2,1);
}
```

注意這是**圖片**在縮放，不是按鈕。這個系統的按鈕 hover **不做位移或縮放**——只換底色或描邊亮度。把按鈕做成會彈跳會立刻失去那份工程感。

### 不要做的事

```text
/* ✗ 這些會立刻讓它不像 Vercel */
color: #7C3AED;                          /* 任何品牌彩色當主視覺 */
font-weight: 700;                        /* 標題用粗體 */
box-shadow: 0 4px 12px rgba(0,0,0,.3);   /* 有 blur 的陰影 */
border-radius: 12px;                     /* 6px 和 pill 以外的圓角 */
background: linear-gradient(...);
letter-spacing: normal;                  /* 標題不收字距 */
```
---

## 深色模式

原站**有雙主題**，切換方式：`移除 .dark-theme`

| | 底色 | 文字 |
|---|---|---|
| 淺色 | `#FAFAFA` | `#171717` |
| 深色 | `#000000` | `#EDEDED` |

```css
:root {
  --color-bg:  #FAFAFA;
  --color-ink: #171717;
}

.dark-theme {
  --color-bg:  #000000;
  --color-ink: #EDEDED;
}
```

⚠ 上面只列了底色與文字色。其餘 token（邊框、次要文字、卡片底）
需要在兩種模式下各自檢查對比，**不要直接反轉色值** ——
深色模式的邊框通常要比淺色模式更亮一階才看得見。

### 切換機制的細節（2026-08-29 probe-theme 補充）

| 探測項 | 值 |
|---|---|
| `method` | **`移除 .dark-theme`** |
| `classes` | `["dark-theme", "light-theme", "dark"]` |
| `attrs` | `["data-theme=\"dark\""]` |
| `prefersColorScheme` | **false** |
| `storageKeys` | `[]` |
| 每套變數數 | 188 |

⚠ **切換的是 `.dark-theme`，不是 `.dark`。**
`captures/vercel/styles.css` 裡定義色票的兩個規則區塊是：

```css
:root, .light-theme, .dark .invert-theme, .dark-theme .invert-theme { … }  /* 淺色 */
.dark, .dark-theme, .invert-theme { … }                                    /* 深色 */
```

`.dark` 只是 Tailwind 的 variant 別名，跟 `.dark-theme` 掛在同一條選擇器上。
只認 `.dark` 會漏掉 **`.invert-theme`** —— Vercel 用它在淺色頁面裡放深色區塊
（反之亦然），是這套系統的第三種主題狀態。

⚠ **原站沒有 `prefers-color-scheme` 分支**（`prefersColorScheme: false`），
它只有手動切換。下游若要跟隨系統偏好，那是**補的**，
且要遵守 KNOWN-ISSUES #11（沒存過偏好時不要寫 `data-theme`）。

---

## 內頁版面（probe-pages 實測，2026-08-29）

`captures/vercel/page-patterns.json`，1440px。探測到 4 個 pattern，
其中 `/manifest.webmanifest` 是 JSON 資源不是頁面（無 header/nav/footer/標題），
**可用樣本只有 3 個**。

| 頁面 | 主容器 | h1 | h2 | h3 | header | nav | footer | 文字量 |
|---|---|---|---|---|---|---|---|---|
| `/` | 1440(100%) | **64px** ×1 | **56px** ×17 | 14px ×6 | 64px | 64px static | 874px | 866 |
| `/home` | 1440(100%) | **48px** ×1 | **32px** ×17 | 14px ×6 | 64px | 64px static | 1958px | 883 |
| `/ai-sdk` | 1440(100%) | **40px** ×1 | **40px** ×17 | 14px ×6 | 64px | 64px static | 1958px | 1338 |

**內頁跟首頁真的不一樣，而且差在標題級距：**

| | h1 | h2 | h1:h2 |
|---|---|---|---|
| `/` | 64px | 56px | 1.14 |
| `/home` | 48px | 32px | 1.50 |
| `/ai-sdk` | 40px | 40px | **1.00 —— h1 與 h2 同級** |

`/ai-sdk` 的 h1 與 h2 尺寸相同，**層級靠位置與字重區分，不靠尺寸**。
⚠ **`typography.h1` 的 4rem(64px) 是首頁值**，做內頁應降到 40–48px。

其他觀察：

- **h3 三頁都是 14px**，比內文（16px）還小 —— 它是**分區標籤不是標題**。
- **`<header>` / `<nav>` 三頁固定 64px 且 `position: static`（不是 sticky）。**
  這與導覽浮層 `top: 64px` 一致：面板貼在導覽列下緣，但導覽列會跟著捲走。
- **footer 首頁 874px、兩個內頁都 1958px（兩倍以上）** —— 內頁用完整網站地圖式
  頁尾，首頁用精簡版。**這是本站最大的頁面差異。**
- ⚠ **`measure`（行寬）在 `/` 與 `/home` 都是 `undefined`** ——
  找不到任何長度 >80 字的 `<p>`。Vercel 的文案短到量不出行寬，
  這本身就印證了它「短句、具體優於形容詞」的語氣規則。
  `/ai-sdk` 量到 1392px，那是滿版容器不是內文欄寬，**不可拿來設 measure**。

---

## 響應式斷點

**CSS 宣告的 8 個**（依規則數）：
`min-961px`(470) `min-601px`(417) `min-401px`(117) `max-600px`(109)
`max-960px`(92) `min-1200px`(76) `min-600px`(42) `max-768px`(27)

**實測有效斷點**（改變視窗寬度前後 1px，量到真的有變化的）：

- **401px** — h1 字級 48px → 64px
- **600px** — 一行欄數 2 → 3 (`div.grid`)
- **960px** — 一行欄數 3 → 4 (`div.grid`)
- **1200px** — 一行欄數 4 → 6 (`div.grid`)

⚠ 原始資料列了 6 個（600/601、960/961 各出現一次），
那是**同一個換版點的兩側**（`max-600` 與 `min-601` 各寫一半），
**實際上是四個。**

一行欄數：390px = 2　768px = 3　1440px = 6

**三個寬度的快照**：主容器一律 100%、橫向溢出一律 **0%**。
h1 在 390px 是 **48px**，768px 與 1440px 都是 **64px** ——
**h1 只在 401px 這一個點縮，而且只縮一次。**
⚠ 下游若把 h1 縮放寫在 `max-768px` 裡，401–768px 整段會比原站小一大截。

`nav` 在 390 與 768 隱藏、1440 顯示 —— 桌機導覽在 768–1440 之間某處出現，
**推測**是 `min-961px`（規則數最多的那個）。probe 只量三個寬度，中間沒取樣。

---

## 互動元件

**已人工複驗（2026-08-22）。** 這站的兩筆都是**真的**，但**分類名稱錯了**。

### 導覽下拉 + 遮罩（觸發：Products / Resources）

原本記成「Modal / 全螢幕覆蓋」的那層，其實是**遮罩（scrim）**，
不是 Modal —— 它 `pointer-events: none`，只負責把下方內容壓暗。

兩層一起看才對：

```css
/* 第 1 層：遮罩。壓暗頁面其餘部分，但不吃點擊 */
.nav-scrim {
  position: fixed;
  inset: 64px 0 0 0;              /* 從 header 下緣開始，不蓋住 header */
  z-index: 74;
  background: oklab(0 0 0 / 0.5);
  pointer-events: none;           /* ⚠ 關鍵：滑鼠穿透，移開就自動關閉 */
}

/* 第 2 層：面板本體。滿版貼在 header 下方 */
.nav-panel {
  position: fixed;
  top: 64px;
  z-index: 75;                    /* 比遮罩高 1 */
  width: 100%;
  background: #000000;            /* 純黑，不是半透明 */
  border-radius: 0;               /* ⚠ 零圓角：它是 header 的延伸 */
  box-shadow: rgba(255, 255, 255, 0.13) 0px 1px 0px 0px;  /* 下緣 1px 亮線 */
  visibility: hidden;
}
.nav-panel[data-open] { visibility: visible; }
```

- Products 面板高 245px、Resources 高 213px（隨內容變）

**2026-08-29 重抓的實測值（`captures/vercel/interactive.json`，兩筆
`looksReal: true`）與 08-22 人工複驗一致，但有一項要注意：**

| | 08-22 複驗（深色主題下量的） | 08-29 重抓（淺色主題下量的） |
|---|---|---|
| 遮罩 box | — | 1440×836 @(0,64) |
| 遮罩 z-index | 74 | **74** ✓ |
| 遮罩背景 | `oklab(0 0 0 / .5)` | `oklab(0.984799 … / .5)` |
| 面板 box | — | 1440×213 @(0,64) |
| 面板 z-index | 75 | **75** ✓ |
| 面板背景 | `#000000` | **`#FAFAFA`** |
| 面板 radius | 0 | **0** ✓ |
| 面板陰影 | `rgba(255,255,255,.13) 0 1px 0 0` | `rgba(0,0,0,.1) 0 1px 0 0` |
| 面板子元素 | — | 72 |

⚠ **背景與陰影兩邊「不一樣」不是矛盾，是兩次量在不同主題下。**
兩者都等於「面板底 = `--ds-background-200`（淺色 `#FAFAFA` / 深色 `#000`）」、
「陰影 = 對比色的 10% 一條下緣線」。
**寫成 CSS 時一律用 token，不要寫死任何一邊的字面值**（KNOWN-ISSUES #12）。

**兩個值得抄的細節：**

1. **陰影是「下緣 1px 白線」而不是投影** —— 純黑面板配純黑頁面，
   唯一的分隔就是這條 `0 1px 0` 的亮線。深色介面的分層招式
2. **遮罩從 `top: 64px` 開始** —— header 不被壓暗，導覽列保持可用。
   一般的 Modal 遮罩是 `inset: 0`，這裡刻意讓出頂欄

⚠ 數值是 1440×900 視窗量到的，行動版不同。
