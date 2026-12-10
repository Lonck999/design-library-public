---
version: alpha
name: SFC Console
description: 超任 16-bit 主機介面語言：多階色堆疊的立體邊框、硬邊、像素字介面配一般字體內文。
colors:
  primary: "#F5C542"
  secondary: "#59C9E8"
  tertiary: "#B98AF0"
  neutral: "#2B2150"
  background: "#16102B"
  surface: "#3B2F63"
  surfaceLow: "#211A41"
  edge: "#0A0716"
  edgeLight: "#6D5AA8"
  edgeDark: "#14102A"
  ink: "#F2ECDD"
  inkSoft: "#BFB3D6"
  inkDim: "#8A7FA8"
  goldHigh: "#FFE27A"
  goldLow: "#A3761A"
  success: "#7FD06A"
  danger: "#E8637A"
typography:
  h1:
    fontFamily: Cubic 11
    fontSize: 33px
    fontWeight: 400
    lineHeight: 1.35
  h2:
    fontFamily: Cubic 11
    fontSize: 26px
    fontWeight: 400
    lineHeight: 1.35
  h3:
    fontFamily: Cubic 11
    fontSize: 22px
    fontWeight: 400
    lineHeight: 1.35
  ui-label:
    fontFamily: Cubic 11
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.0
    letterSpacing: "0.02em"
  ui-small:
    fontFamily: Cubic 11
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.2
  body-md:
    fontFamily: system-ui
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.75
  body-lg:
    fontFamily: system-ui
    fontSize: 17px
    fontWeight: 400
    lineHeight: 1.8
  body-sm:
    fontFamily: system-ui
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.75
  code:
    fontFamily: ui-monospace
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.7
rounded:
  none: 0px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 26px
components:
  panel:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 12px
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#2A1C04"
    rounded: "{rounded.none}"
    padding: 12px
  button-active:
    backgroundColor: "{colors.surfaceLow}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 20px
  code-block:
    backgroundColor: "#140F28"
    textColor: "#D8D2E8"
    rounded: "{rounded.none}"
    padding: 16px
  link:
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
---

## Overview

超級任天堂（SFC/SNES）介面的核心不是「像素風」，而是**用多階色堆疊模擬實體塑膠按鍵的光影**。8-bit 是平的、原色的；16-bit 有漸層、有厚度、有明暗兩側的邊。

拆解自自製樣本 `variant-B-snes.html`（原始版本 2026-08-20）。這是 Library 裡 `retro-game` 分類的參考實作。

⚠ 原始檔 `~/AIAgent/blog-mockup/variant-B-snes.html` 已被刪除。**現行來源是 `sources/variant-B-snes.html`**，2026-08-29 從 `captures/snes-devlog/page.html`（8/20 的完整 DOM 快照）還原並重抓成功：335 元素 / 5 按鈕 / 10 卡片，CSS 變數多抓到 28 個。詳見 `bundles/sfc-console/README.md` 的「來源」段與 AGENT-LESSONS G-13。

適用：遊戲相關的部落格/工具站、開發者個人站、任何想要「有實體感的介面」而非扁平設計的場合。

**不適用**：需要大量閱讀的長文網站——除非照本系統的字體分工做（見下）。

## Colors

配色是「夜晚城堡」的紫金調：

- **Background `#16102B`**：深紫底，不是純黑。純黑會讓紫色面板浮不起來。
- **Surface 三階 `#3B2F63` / `#2B2150` / `#211A41`**：面板的亮面、主色、暗面。**這三個必須一起用**，單獨拿一個當純色背景就失去立體感。
- **Edge 三色 `#0A0716` / `#6D5AA8` / `#14102A`**：外框黑、內亮邊、內暗邊。這組是 SNES 質感的骨架。
- **Primary `#F5C542`（金）**：標題、選中狀態、主要按鈕。SNES 選單的「當前選項」幾乎都是金色。
- **Secondary `#59C9E8`（青）**：連結。
- **Ink 三階 `#F2ECDD` / `#BFB3D6` / `#8A7FA8`**：主文、次要、更次要。主文是暖白不是純白。

彩度高但不刺眼，因為都壓在深底上。

## Typography

**這套系統最關鍵的決定：字體分兩層。**

- **介面層用像素字 Cubic 11**：導覽、標題、按鈕、標籤、目錄、頁尾
- **內文層用一般易讀字體**：文章段落 17px / 行高 1.8、程式碼用等寬

全站像素字會讓長文完全不能讀。SNES 氣氛放在「框架」上，可讀性放在「內容」上——這個分工是本系統能同時成立的原因。

像素字必須關閉抗鋸齒（見特徵 CSS），否則邊緣模糊就不是像素字了。

## Layout

容器最大寬 1180px，內文欄寬 40em（約 65-75 字元）。

間距實測基數 8px 但信心值只有 0.29——因為像素風大量使用 2px/3px 的微調來對齊像素格線。**不要強行套用嚴格的 8pt 尺標**，這套系統的間距是「以 8 為主，但允許 2px 級距微調」。

## Elevation & Depth

本系統**不用模糊陰影做層次**，只用：

1. 三層 inset 邊框（亮邊 + 暗邊）
2. 硬邊落影 `0 4px 0`（沒有 blur radius）
3. 漸層填色

這是和現代扁平設計最大的差異——深度是「畫出來的」，不是「模糊出來的」。

## Shapes

**全站圓角 0px。** 實測 radii 只有一個值。

像素風加圓角會立刻穿幫，因為圓角在低解析度下必然產生反鋸齒的灰邊。

## Components

`panel` 是一切的基礎——卡片、對話框、側欄、按鈕全都是 panel 的變體，差別只在漸層方向和邊框層數。

`button` 有真實的按壓行為：預設有 `0 4px 0` 的底部厚度，按下時位移 4px 且陰影歸零。用 `steps(2)` 而非平滑曲線，讓動作有「卡進去」的顆粒感。

`dialogue` 是 RPG 文字視窗：雙層邊框（外黑框 + 金色內框），右下角有閃爍的三角形提示。

## Do's and Don'ts

**Do**

- 面板一律用三階色漸層 + 亮暗雙 inset 邊框
- 像素字關閉抗鋸齒
- 動畫用 `steps()` 而非 `ease`
- 內文改用一般字體

**Don't**

- 不要加圓角
- 不要用 `box-shadow` 的 blur 做浮起效果
- 不要全站套像素字
- 不要用平滑的 transition 曲線
- 不要把三階面板色單獨拿一個當純色背景

---

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

**這一段才是本系統的靈魂。** 上面的 token 只給了顏色和尺寸，但 SNES 的識別度幾乎全在下面這些堆疊方式裡。

### 面板：三階漸層 + 亮暗雙 inset 邊框

```css
.panel, [data-comp="panel"], [data-comp="card"] {
  background: linear-gradient(180deg,
    #3B2F63  0%,    /* 亮面 */
    #2B2150 42%,    /* 主色 */
    #211A41 100%    /* 暗面 */
  );
  border: 2px solid #0A0716;               /* 外框 */
  box-shadow:
    inset  2px  2px 0 0 #6D5AA8,           /* 左上亮邊 */
    inset -2px -2px 0 0 #14102A,           /* 右下暗邊 */
    0 4px 0 0 rgba(0,0,0,.55);             /* 硬邊落影，無 blur */
  border-radius: 0;
}
```

**注意 `0 4px 0` 第三個值是 0**——沒有模糊半徑。這是硬邊落影，不是柔和陰影。差這一個值，質感就從 16-bit 掉到現代扁平。

### 按鈕：真的會被按下去

```css
.btn, [data-comp="button"] {
  background: linear-gradient(180deg, #3B2F63, #2B2150 55%, #211A41);
  border: 2px solid #0A0716;
  color: #F2ECDD;
  box-shadow:
    inset 2px 2px 0 #6D5AA8,
    inset -2px -2px 0 #14102A,
    0 4px 0 #0A0716;                       /* 底部厚度 */
  transition: transform .06s steps(2), box-shadow .06s steps(2), filter .1s;
}
.btn:hover, [data-comp="button"]:hover { filter: brightness(1.12); }
.btn:focus-visible { outline: 3px solid #59C9E8; outline-offset: 2px; }
.btn:active, [data-comp="button"]:active {
  transform: translateY(4px);              /* 沉下去 */
  box-shadow:
    inset  2px  2px 0 #14102A,             /* 亮暗邊對調 = 內凹 */
    inset -2px -2px 0 #6D5AA8,
    0 0 0 #0A0716;                         /* 厚度消失 */
}
```

按下時**亮邊與暗邊對調**，這是模擬光線從凸起變成凹陷。只做位移而不換邊，看起來會像整顆按鈕在滑動而不是被按下。

hover 只用 `filter: brightness()`，不改變顏色——因為顏色是三階漸層，個別改會破壞立體感。

### 像素字：必須關閉抗鋸齒

```css
@font-face {
  font-family: 'Cubic 11';
  src: url('assets/Cubic_11.ttf') format('truetype');
  font-display: swap;
}
.px, .px * {
  font-family: 'Cubic 11', monospace;
  -webkit-font-smoothing: none;
  -moz-osx-font-smoothing: none;
  font-smooth: never;
  image-rendering: pixelated;
}
```

少了 `font-smoothing: none`，像素字會被系統平滑化，邊緣糊掉就完全失去意義。

### 背景像素格線

```css
body {
  background-color: #16102B;
  background-image:
    linear-gradient(rgba(255,255,255,.028) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255,255,255,.028) 1px, transparent 1px),
    linear-gradient(180deg, #1E1738, #16102B 55%);
  background-size: 16px 16px, 16px 16px, 100% 100%;
}
```

極淡的 16px 格線，模擬 SNES 的背景圖層。透明度必須很低（.028），高了會變成方格紙。

### RPG 對話框

```css
.dialogue, [data-comp="dialogue"] {
  position: relative;
  background: linear-gradient(180deg, #3B2F63, #211A41);
  border: 2px solid #0A0716;
  box-shadow:
    inset 0 0 0 2px #A3761A,        /* 金色內框 */
    inset  2px  2px 0 4px #6D5AA8,
    inset -2px -2px 0 4px #14102A,
    0 5px 0 rgba(0,0,0,.55);
}
.dialogue::after {                   /* 右下閃爍三角 */
  content: "";
  position: absolute; right: 12px; bottom: 8px;
  border: 6px solid transparent;
  border-top: 8px solid #F5C542;
  animation: blink 1.1s steps(2, jump-none) infinite;
}
@keyframes blink { 50% { opacity: 0; transform: translateY(3px); } }
```

### 動效一律用 steps()

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✓ 對：有顆粒感，像主機在跑 */
transition: transform .06s steps(2), filter .1s;
animation: twinkle 1.6s steps(3) infinite;

/* ✗ 錯：太滑順，變成現代網頁 */
transition: all .3s cubic-bezier(.4,0,.2,1);
```

### 三組 keyframes（原站實測，可直接複製）

```css
/* 1. 對話框游標閃爍 —— jump-none 讓明暗各佔一半，不會有中間態 */
@keyframes blink {
  50% { opacity: 0; transform: translateY(3px); }
}
.dialogue::after {
  animation: blink 1.1s steps(2, jump-none) infinite;
}

/* 2. 畫面切換 —— 4 格淡入，模擬主機的分段刷新 */
@keyframes fadein {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
.screen.active, [data-comp="panel"].is-active {
  animation: fadein .18s steps(4) 1 forwards;
}

/* 3. 星光閃爍 —— 縮放 + 透明度同步，3 格切換 */
@keyframes twinkle {
  0%, 100% { opacity: .25; transform: scale(.7); }
  50%      { opacity: 1;   transform: scale(1.15); }
}
.sparkle { animation: twinkle 1.6s steps(3) infinite; }
```

**`steps()` 的格數決定顆粒粗細：**

| 用途 | 格數 | 理由 |
|---|---|---|
| 按鈕按壓 | `steps(2)` | 只有「上」和「下」兩態 |
| 游標閃爍 | `steps(2, jump-none)` | 明暗各半，無中間態 |
| 星光 | `steps(3)` | 三階亮度，像 16-bit 的調色盤動畫 |
| 畫面切換 | `steps(4)` | 四格刷新，模擬主機掃描 |

⚠ 格數超過 6 就看不出顆粒感了，跟 `ease` 沒兩樣。

```css
@media (prefers-reduced-motion: reduce) {
  .dialogue::after, .sparkle { animation: none; }
  .screen.active { animation: none; opacity: 1; }
}
```

### 不要做的事

```text
/* ✗ 這些會立刻讓它不像 SNES */
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.15);   /* 有 blur 的陰影 */
backdrop-filter: blur(10px);
transition: all .3s ease;
font-smoothing: antialiased;               /* 像素字被糊掉 */
```
---

## 深色模式

原站**有雙主題**，切換方式：`[data-theme="light"]`

| | 底色 | 文字 |
|---|---|---|
| 淺色 | `#EFE1C1` | `#3C2C14` |
| 深色 | `#16102B` | `#F2ECDD` |

```css
:root,
[data-theme="light"] {
  --color-bg:  #EFE1C1;
  --color-ink: #3C2C14;
}

[data-theme="dark"] {
  --color-bg:  #16102B;
  --color-ink: #F2ECDD;
}
```

⚠ 上面只列了底色與文字色。其餘 token（邊框、次要文字、卡片底）
需要在兩種模式下各自檢查對比，**不要直接反轉色值** ——
深色模式的邊框通常要比淺色模式更亮一階才看得見。

---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **560px**
  - 一行欄數 1 → 3 (div.statusbar)
- **900px**
  - h1 字級 24px → 33px

一行欄數：390px = 3　768px = 1　1440px = 1

---

## 互動元件

⚠ **這份 mockup 沒有任何互動浮層，本規格不含下拉／Modal 樣式。**

探測器回報「展開內容（手風琴）680×846」，人工複驗後確認是**誤判**。

證據很硬 —— 這是本地檔案，可以直接數：

| 檢查 | 結果 |
|---|---|
| `[aria-expanded]` 數量 | **0** |
| `<details>` 數量 | **0** |
| `[role="dialog"]` / `.modal` | **0** |

「文章」按鈕做的是**切換畫面**（`.screen` 加減 `.active` class），
不是展開面板。探測器看到「一整區內容從無到有」，就當成手風琴了。

**要做這套系統的浮層，用既有的視窗語彙自己組**：
`.panel`（外黑框 + 內亮邊 + 硬陰影）或 `.dialogue`（雙層框 + 金色內線 +
右下閃爍三角）。後者本來就是 RPG 對話框，天生適合當 Modal。

⚠ 數值是 1440×900 視窗量到的，行動版不同。
