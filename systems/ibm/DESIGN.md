---
version: alpha
name: Carbon Enterprise
description: IBM Carbon 的市場端表現：純白畫布、骨架直角（內容元件 4px）、單一電光藍，用 1px 髮絲線與底色分層取代陰影。
colors:
  primary: "#0F62FE"
  secondary: "#393939"
  tertiary: "#0043CE"
  neutral: "#FFFFFF"
  ink: "#161616"
  text: "#161616"
  textMuted: "#525252"
  surface: "#F4F4F4"
  surfaceHover: "#E8E8E8"
  border: "#E0E0E0"
  borderStrong: "#8D8D8D"
  focus: "#0F62FE"
  disabled: "#C6C6C6"
typography:
  h1:
    fontFamily: IBM Plex Sans
    fontSize: 53.65px
    fontWeight: 300
    lineHeight: 1.17
  h2:
    fontFamily: IBM Plex Sans
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.25
  h3:
    fontFamily: IBM Plex Sans
    fontSize: 21.88px
    fontWeight: 400
    lineHeight: 1.4
  body-md:
    fontFamily: IBM Plex Sans
    fontSize: 21.88px
    fontWeight: 400
    lineHeight: 1.4
  body-sm:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: IBM Plex Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2857
    letterSpacing: 0.16px
  link:
    fontFamily: IBM Plex Sans
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.125
rounded:
  none: 0px
  xs: 2px
  sm: 4px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  xxxl: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.none}"
    padding: 12px 63px 12px 15px
    height: 48px
    typography: "{typography.ui-label}"
  button-primary-hover:
    backgroundColor: "#0050E6"
    textColor: "#FFFFFF"
  button-primary-active:
    backgroundColor: "{colors.tertiary}"
    textColor: "#FFFFFF"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "#FFFFFF"
    rounded: "{rounded.none}"
    padding: 12px 63px 12px 15px
    height: 48px
    typography: "{typography.ui-label}"
  button-tertiary:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: 12px 63px 12px 15px
    height: 48px
  button-disabled:
    backgroundColor: "{colors.disabled}"
    textColor: "#8D8D8D"
    rounded: "{rounded.none}"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 11px 16px
    height: 40px
  link:
    textColor: "{colors.primary}"
    typography: "{typography.link}"
---

## Overview

IBM 官網是 **Carbon Design System** 的市場端表現。它跟 GDS Civic 同屬「企業中性」，
但兩者的可信賴感來源完全不同：

| | GDS Civic | Carbon Enterprise |
|---|---|---|
| 可信賴感來自 | 高對比、大字、拒絕裝飾 | 網格紀律、單一強調色、克制的輕量字 |
| 標題字重 | 700 粗體 | **300 細體** |
| 層次手法 | 邊框 + 留白 | 底色分層（白 → `#F4F4F4`）+ 1px 髮絲線 |
| 強調色 | 藍（連結）＋綠（按鈕）分工 | **只有一個藍**，連結與按鈕共用 |

拆解自 https://api.example.com/（2026-08-27 擷取）。**刻意挑的是實際企業產品站，不是設計獎站** ——
配額缺口是 `corporate-neutral`，而設計獎站不會出現這種類型。

適用：B2B SaaS、企業內部系統、雲端主控台、任何需要「大而穩」而非「新而炫」的場合。

## Colors

實測色票 10 色裡有 **8 色是中性灰階**，只有 `#0F62FE` 一個彩色。這個比例本身就是設計主張。

- **Primary `#0F62FE`（IBM Blue 60）**：整套系統**唯一**的品牌強調色。連結、主要 CTA、
  焦點環、h3 標題全用它。白底對比 5.0:1，通過 AA。
- **Secondary `#393939`（Gray 80）**：深灰底白字的次級按鈕，用在 masthead
  與密集的產品 UI（原站 `.cds--masthead`、`.cds--content-section--g10`
  的 `--cds-button-secondary` 實測值）。
  ⚠ **但 ibm.com 首頁上那顆次級按鈕不是它** —— 首頁實際量到的是
  tertiary：**透明底 + 1px `#0F62FE` 框 + `#0F62FE` 字**
  （`<c4d-button-group-item>`）。初版把兩者混為一談，還把地區切換 modal
  的 Cancel 鍵當成證據。共通原則是 **Carbon 拒絕用「第二個藍」做次級**：
  要嘛抽掉底色只留框，要嘛換成中性灰。
- **Tertiary `#0043CE`（Blue 70）**：只當 `:active` 用，不是獨立的品牌色。
- **Surface `#F4F4F4`（Gray 10）**：**這是整套系統做層次的主力**。
  卡片、輸入框、面板都靠「白底上疊一階淺灰」分層，而不是陰影。
- **Border `#E0E0E0` / BorderStrong `#8D8D8D`**：兩級髮絲線。前者分隔區塊，後者是輸入框底線。
- **Ink `#161616`（Gray 100）**：不是純黑，對比 18.1:1。

⚠ `#8D8D8D` 在白底上對比只有 3.32:1，**只能當邊框或 disabled 文字**，不可拿來寫內文。
內文的次要色要用 `#525252`（7.81:1）。

## Typography

**IBM Plex Sans**（OFL 授權，Google Fonts 有），不需要替代方案 —— 這在 Library 裡很少見。

字級階層很陡：h1 53.65px → h2 32px → 導言 21.88px → 介面字 14px。

**最容易做錯的一點：h1 是 `font-weight: 300`。**
53px 的巨大標題配細體，是 Carbon 的排版簽名。改成 600 會立刻變成另一家公司。

介面字（按鈕、標籤）14px 帶 **`letter-spacing: 0.16px`** ——
正向字距，不是負的。這是 Carbon 為小字可讀性做的精密調整，不是排版漂移。

## Layout

容器最大寬 1408px，**16 欄網格**（`--cds-grid-columns: 16`），欄間距 32px。
16 欄不是 12 欄，這讓資訊密集的儀表板能切出更細的比例。

間距基數 **4px**（實測信心 0.94），階梯 4 / 8 / 16 / 24 / 32 / 48 / 64。

區塊縱向節奏用流體間距：

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
--vertical-spacing: clamp(2rem, 0.9908rem + 3.6697cqi, 4rem);   /* 32px → 64px */
```

⚠ 原站 CSS 變數裡有 `--cds-layout-size-height-max: 999999999px` 這種哨兵值，
**不是間距尺標，不要拿來用**。

## Shapes

2026-08-28 重抓實測：`0px` × 403（93%）、`4px` × 13、`2px` × 4。

**0px 是版面骨架的預設值** —— 區塊、導覽、表格、輸入框，`.cds--btn` 本身也是 0px。

**但那 13 個 `4px` 全是 IBM 自己的元件**，逐一查證過：
`c4d-button` / `c4d-button-group-item`（元素實測 `borderRadius: 4px`）、
`ibmcom-tile__wrapper` × 4、`cmp-case-study-card-section__card` × 3。
對應的 CSS 規則是 `border-radius: 0.25rem`，選擇器全是
`c4d-*::part(container)` 與 `cmp-*`，**沒有一條是第三方的**。

⚠ 初版寫「4px 全部來自第三方嵌入」是錯的：當時只有 1 個 4px 樣本
（Marketo 按鈕），卻據此做了全稱推論，還用「實測」兩個字包裝它。
見 AGENT-LESSONS G-7。

所以 `rounded` 有兩個實際在用的值：骨架 `none: 0px`、內容元件 `sm: 4px`。

## Components

按鈕有一個 schema 裝得下、但很容易被當成 bug 的特徵：
**`padding: 12px 63px 12px 15px` —— 左右完全不對稱。**

Carbon 的按鈕文字**靠左對齊**，右側留 63px 空間給尾隨圖示。
沒有圖示時那塊空間也留著。這讓一排按鈕的文字起點對齊，而不是各自置中。
把它改成置中，整個 Carbon 味道就消失了。

卡片沒有陰影，只有 1px `#E0E0E0` 邊框或改用 `#F4F4F4` 底色。

## Do's and Don'ts

**Do**

- 大標題一律 `font-weight: 300`
- 用底色分層（`#FFFFFF` → `#F4F4F4`）與 1px 髮絲線做層次
- 按鈕文字靠左，右側留圖示空間
- 介面小字加 `letter-spacing: 0.16px`
- 轉場用 Carbon 的 productive easing `cubic-bezier(0.2, 0, 0.38, 0.9)`，時長 70ms

**Don't**

- 不要在骨架層（區塊、導覽、表格、輸入框）加圓角
- 不要用 `box-shadow` 做卡片浮起
- 不要加第二個藍色
- 不要用暖色（橘/黃/紅只能是語意狀態色）
- 不要把標題加粗到 600 以上

---

## 特徵 CSS（DESIGN.md schema 表達不了的部分）

以下是決定這套系統識別度、但 token 白名單裝不下的東西。直接複製使用。

### 焦點狀態 — 雙層 inset 環

```css
/* Carbon 的焦點不是 outline，是兩層 inset box-shadow：
   內層藍 1px + 外層白 2px，讓焦點環在任何底色上都描得出來 */
.btn:focus, [data-comp="button"]:focus,
.btn-primary:focus, [data-comp="button-primary"]:focus {
  outline: none;
  box-shadow: inset 0 0 0 1px #0F62FE, inset 0 0 0 2px #FFFFFF;
}
.input:focus, [data-comp="input"]:focus {
  outline: 2px solid #0F62FE;
  outline-offset: -2px;   /* 往內縮，不撐開版面 */
}
```

`outline-offset: -2px` 是關鍵：焦點環畫在元素**內部**，不會讓相鄰元素位移。

### 按鈕 — 不對稱內距與髮絲分隔線

```css
.btn, [data-comp="button"] {
  background: #0F62FE;
  color: #FFFFFF;
  border: 0;
  border-radius: 0;
  min-height: 48px;
  padding: 12px 63px 12px 15px;   /* ⚠ 左右不對稱：文字靠左，右側留圖示位 */
  font-size: 14px;
  font-weight: 400;
  letter-spacing: 0.16px;
  text-align: left;
  box-shadow: -1px 0 0 0 #E0E0E0; /* 相鄰按鈕之間的髮絲分隔線 */
  transition: background 70ms cubic-bezier(0, 0, 0.38, 0.9),
              box-shadow 70ms cubic-bezier(0, 0, 0.38, 0.9);
}
.btn:hover, [data-comp="button"]:hover { background: #0050E6; }
.btn:active, [data-comp="button"]:active { background: #002D9C; }

.btn-secondary, [data-comp="button-secondary"] { background: #393939; }
.btn-secondary:hover, [data-comp="button-secondary"]:hover { background: #474747; }
.btn-secondary:active, [data-comp="button-secondary"]:active { background: #6F6F6F; }
```

分隔線用 `box-shadow` 而不是 `border-left`，因為 border 會改變元素寬度、破壞 16 欄網格對齊。

### 層次靠邊框與底色，不靠陰影

```css
.card, [data-comp="card"] {
  background: #FFFFFF;
  border: 1px solid #E0E0E0;   /* 唯一的層次工具 */
  border-radius: 0;
  box-shadow: none;
  padding: 16px;
}
.panel, [data-comp="panel"] {
  background: #F4F4F4;         /* 疊一階淺灰 = 往上浮一層 */
  border: 1px solid #E0E0E0;
  border-radius: 0;
  box-shadow: none;
  padding: 16px;
}
.panel:hover, [data-comp="panel"]:hover { background: #E8E8E8; }
```

### 輸入框 — 只有底線

```css
.input, [data-comp="input"] {
  background: #F4F4F4;
  border: 0;
  border-bottom: 1px solid #8D8D8D;   /* 只有一條底線，不是四邊框 */
  border-radius: 0;
  height: 40px;
  padding: 11px 16px;
  font-size: 14px;
  letter-spacing: 0.16px;
}
.input:hover, [data-comp="input"]:hover { background: #E8E8E8; }
```

### Carbon 動效曲線

```css
:root {
  --cds-ease-productive: cubic-bezier(0.2, 0, 0.38, 0.9);  /* 介面操作，快 */
  --cds-ease-expressive: cubic-bezier(0.4, 0.14, 0.3, 1);  /* 進出場，慢 */
  --cds-duration-fast:   70ms;
  --cds-duration-mid:    150ms;
  --cds-duration-slow:   240ms;
}
```

原站實測最常見的是 `0.07s`（70ms）與 `0.24s`。**70ms 快到幾乎沒有感覺** ——
這是刻意的，企業工具的動效不該讓人等。

### 骨架載入動畫（原站真的在用）

```css
@keyframes cds--skeleton {
  0%   { opacity: .3; transform: scaleX(0); transform-origin: left center; }
  20%  { opacity: 1;  transform: scaleX(1); transform-origin: left center; }
  28%  { transform: scaleX(1); transform-origin: right center; }
  51%  { transform: scaleX(0); transform-origin: right center; }
  58%  { transform: scaleX(0); transform-origin: right center; }
  82%  { transform: scaleX(1); transform-origin: right center; }
  83%  { transform: scaleX(1); transform-origin: left center; }
  96%  { transform: scaleX(0); transform-origin: left center; }
  100% { opacity: .3; transform: scaleX(0); transform-origin: left center; }
}
.skeleton::before { animation: 3s ease-in-out infinite cds--skeleton; }
```

不是常見的左右掃光，是**左右來回抹過去**（`transform-origin` 在 28% 與 83% 換邊）。

### 不要做的事

```text
/* ✗ 這些會立刻讓它不像 Carbon */
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.1);
font-weight: 700;                    /* 大標題加粗 */
background: linear-gradient(...);
text-align: center;                  /* 按鈕文字置中 */
letter-spacing: -0.02em;             /* 負字距 */
```

---

## 未拆解 / 待人工複驗

- **互動元件（下拉、Modal、手風琴）未寫入 —— 已探測，可用結果為空。**
  `captures/ibm/interactive.json`（2026-08-29）：19 個候選觸發器全部點過，
  回傳 2 筆，**兩筆都是 `looksReal: false`**：
  `div.tc-content`（`position: relative`、與觸發器無 `aria-controls` 關聯 →
  是文件流裡的既有區塊，不是浮層）、
  `<c4d-card-heading>`（`background: transparent`、無邊框無陰影 →
  KNOWN-ISSUES #14 的招牌症狀）。兩筆都不採用。
  ⚠ **這不代表 ibm.com 沒有互動元件。** `KNOWN-ISSUES.md` 🔴 OPEN 有專門條目：
  舊版能抓到的那顆手風琴，新版排序第 1 位、沒被截斷，但點下去沒有面板出現，
  **四輪排查（排序／`--max`／可見性邊界／sticky 捲動）全部無效，未解**。
  站上實際有 masthead 下拉（`cds--header__menu-item` 就是觸發器），
  只是本次探測拿不到它的浮層樣式。**要補請人工複驗後再寫。**
- **`three` 驅動的 3D 動畫抓不到。** 拆解器只拿得到終點樣式。
  首屏那組動態視覺屬於此類，本份系統不含。
- **原站沒有深淺主題切換功能。** `theme-modes.json`（2026-08-29）：
  `dualTheme: false`、`prefersColorScheme: false`、無 class、無 storageKey。
  唯一的深色面是 `#161616` 頁尾。
  **但深色色票的「值」有實測出處** —— probe-theme 從原站 stylesheet 讀到
  **228 個 `--cds-*` 變數**，就是 Carbon 完整的 Gray 100 主題：

  | 角色 | 原站變數 | 值 | `#161616` 上對比 |
  |---|---|---|---|
  | 文字主 | `--cds-text-primary` | `#F4F4F4` | 16.45 |
  | 文字次 | `--cds-text-secondary` | `#C6C6C6` | 10.59 |
  | 文字輔助 | `--cds-text-helper` | `#A8A8A8` | — |
  | 連結 | `--cds-link-primary` | `#78A9FF` | 7.68 |
  | 連結 hover | `--cds-link-primary-hover` | `#A6C8FF` | 10.62 |
  | 底 | `--cds-background` | `#161616` | — |
  | layer | `--cds-layer-01` / `-02` / `-03` | `#262626` / `#393939` / `#525252` | — |
  | 邊框 | `--cds-border-subtle-00` / `--cds-border-tile-01` | `#393939` / `#525252` | — |
  | 主按鈕 | `--cds-button-primary` | **`#0F62FE`（不調亮）** | 白字 5.0 |
  | 次按鈕 | `--cds-button-secondary` / `-hover` / `-active` | `#6F6F6F` / `#5E5E5E` / `#393939` | — |
  | 狀態 | `--cds-support-error` / `-success` / `-warning` / `-info` | `#FA4D56` / `#42BE65` / `#F1C21B` / `#4589FF` | — |
  | 焦點 | `--cds-focus` | `#FFFFFF` | — |

  ⚠ **`--cds-button-primary` 在深色主題仍是 `#0F62FE`，沒有跟著連結色調亮。**
  這正好印證 KNOWN-ISSUES #16：彩色 token 的「底色用」與「文字用」必須拆兩組。
  把連結色 `#78A9FF` 拿去當按鈕底配白字，對比只有 **2.35**。

  本份 DESIGN.md 的 `colors` 區塊仍只描述**原站實際呈現的淺色主題**；
  上表是給下游 bundle 補深色時的權威來源，不要自己調色。

## 內頁版面（probe-pages 實測，2026-08-29）

`captures/ibm/page-patterns.json`，1440px，取樣 5 頁：
`/`、`/us-en`、`/sa-ar`、`/de-de`、`/ca-en`。

**結論是「內頁跟首頁幾乎沒有版面差異」，這本身就是這套系統的特徵。**

- **標題級距五頁完全一致**：h1 一律 **54px 且每頁只有一顆**、h2 一律 **54px**。
  不存在「首頁一套、內頁一套」的雙規則。Carbon 市場頁是同一組區塊模板換內容。
- **主容器五頁都是 1440px = 視窗 100%**，沒有置中 max-width 收束。
  ⚠ 這與 `--cds-grid` 的 1408px 不衝突：1408px 是**區塊內部**的網格寬。
- **唯一的頁面差異是 `<aside>`**：`/` 沒有，四個地區首頁都有 **325×28px** 的窄欄。
- **footer 高度 633 → 757px 隨語言變動**（`/de-de` 最高，內文字數也最多 6249）。
  這是多語系長度膨脹，**頁尾必須是流動高度，不能寫死**。
- ⚠ `measure`（行寬中位數）268–276px 是「長度 >80 字的 `<p>` 元素寬度中位數」，
  ibm.com 首頁沒有長文，**這個數字不代表 Carbon 的建議行寬**，不要拿來設 token。
- ⚠ probe-pages 量到首頁第一顆 h2 = 54px，但 capture 的代表性樣本 h2 = 32px。
  **兩者都是實測值，量的不是同一個元素**（54px 那顆是 hero 展示字級）。
  `typography.h2` 維持 32px。

## 響應式（probe-responsive 實測，2026-08-29）

`captures/ibm/responsive.json`。

**CSS 宣告的 8 個斷點**（依規則數）：
`min-672px`(489) `min-1056px`(465) `max-672px`(254) `min-1584px`(225)
`min-1312px`(214) `max-1056px`(120) `min-800px`(14) `min-320px`(11)。

其中 **320 / 672 / 1056 / 1312 / 1584** 就是 Carbon 官方的 sm/md/lg/xlg/max
網格斷點（規則數最多的兩個 672 與 1056 正是 16→8→4 欄的換點）。

**但實測「前後 1px 真的換版」的只有兩個**：

| 斷點 | 改變 |
|---|---|
| 800px | `ul.new-basic-links__list` 一行 1 → 2 欄 |
| 1312px | 同一清單 2 → 3 欄 |

⚠ **兩個都在同一個元素上，而且 800px 只有 14 條規則 —— 那是首頁某個清單的
區塊自訂值，不是設計系統的斷點。** 下游要換欄請用 672 / 1056。

三個寬度的快照（390 / 768 / 1440）：主容器一律 100%、**h1 一律 42px 不縮**、
**橫向溢出一律 0%**。
⚠ `nav` 三個寬度都回報 `visible: false`：ibm.com 導覽是 `<c4d-masthead>`，
`<nav>` 標籤本身 0×0，**這是量測的偽陰性，不是手機版沒有導覽列**。
⚠ 這裡的 h1 = 42px 與 capture 的 53.65px 不是同一顆元素，兩者都是實測值。

