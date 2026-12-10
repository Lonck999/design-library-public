---
version: alpha
name: Section Broadsheet
description: 長文散文雜誌的排版系統：整頁色彩由文章分類驅動、襯線大標行高 1.0、零圓角零陰影、等寬字專用於後設資訊。
colors:
  primary: "#9D1D20"
  secondary: "#9C110D"
  tertiary: "#666666"
  neutral: "#FFFFFF"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  inkMuted: "#666666"
  surface: "#ECECEC"
  border: "#CCCCCC"
  borderStrong: "#000000"
  focus: "#000000"
  sectionSociety: "#9C110D"
  sectionPsychology: "#930B51"
  sectionPhilosophy: "#0C796E"
  sectionScience: "#035A6D"
  sectionCulture: "#C16E15"
typography:
  h1:
    fontFamily: Georgia
    fontSize: 4.5rem
    fontWeight: 600
    lineHeight: 1
  h2:
    fontFamily: Helvetica Neue
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.4
  h3:
    fontFamily: Georgia
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.2
  h4:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.4
  body-md:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Helvetica Neue
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
  ui-label:
    fontFamily: Courier New
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.4
rounded:
  none: 0px
  sm: 4px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 14px
  xl: 16px
  xxl: 24px
  xxxl: 36px
  xxxxl: 52px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.none}"
    padding: 20px
    height: 48px
    typography: "{typography.body-md}"
  button-hover:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.neutral}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.inkMuted}"
    rounded: "{rounded.none}"
    padding: 24px
    height: 36px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  input:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 12px
    height: 48px
  tag:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 8px
  link:
    textColor: "{colors.ink}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.primary}"
---

## Overview

Aeon 是獨立的長文散文雜誌。它要解決的問題跟一般新聞站不同：
**同一個版型要裝五種性質差很遠的內容**（社會、心理、哲學、科學、文化），
而讀者需要在點進去之前就知道自己要讀的是哪一類。

它的解法是本系統最值得學的一件事 —— **整頁的色彩由文章分類驅動**。

拆解自 https://api.example.com，`capturedAt: 2026-08-31T15:01Z`。
這份是 Library 裡 `editorial` 分類的第二份，與 `longform-editorial`（Longreads）互補：
Longreads 是**聚合型**編輯站（多來源、清單優先），
Aeon 是**自製長文**雜誌（單篇優先、封面式大圖、分類即色彩）。

---

## 🔴 這個系統的識別度在哪

### 1. Section colour —— 一個變數換掉整頁的色

原站 CSS 實測（`captures/aeon/styles.css`）：

```css
.section-society    { --color-section: var(--color-aeon-society); }    /* #9C110D 磚紅 */
.section-psychology { --color-section: var(--color-aeon-psychology); } /* #930B51 洋紅 */
.section-philosophy { --color-section: var(--color-aeon-philosophy); } /* #0C796E 松綠 */
.section-science    { --color-section: var(--color-aeon-science); }    /* #035A6D 藍青 */
.section-culture    { --color-section: var(--color-aeon-culture); }    /* #C16E15 赭橙 */
```

`--color-section` 有 fallback：`var(--color-section, var(--color-brand-red))`，
沒有分類時退回品牌紅 `#9D1D20`。

**真正的巧思在這一行**（原站實測，本 bundle 完整保留）：

```css
.\[\&\:has\(\~main\.section-society\)\]\:section-society:has(~ main.section-society) { ... }
```

`<header>` 用 `:has(~ main.section-society)` **反向讀取後面 `<main>` 的分類**，
於是 header 的色彩不必由 JS 設定，也不必把分類寫兩次 ——
**分類只寫在 `<main>` 一個地方，整頁自動跟著換色。**

> ⚠ 這是 `bg-section` / `text-section` / `border-section` 三個工具類共用同一個變數的結果，
> 全站 `bg-section` 出現 58 次。**把 `--color-section` 拿掉，這個站就散了。**

### 2. 襯線大標，行高剛好 1.0

`h1` 實測 `72px / 72px` —— **lineHeightRatio 恰好是 1**。
散文標題常常兩三行，行高 1.0 讓多行標題緊密成一個「字塊」，
與旁邊 16px/1.5 的鬆散內文形成強對比。這是雜誌封面的手法，不是網頁的預設。

斷點實測（`responsive.json`）：**960px 是唯一真正改變版面的斷點**，
`h1` 42px → 72px。其餘 8 個 media query（640/768/1024/1280/1440/1600…）
都只動細節，沒有改變 h1。

### 3. 三種字體各有嚴格分工

實測三組 stack，**用途完全不重疊**：

| stack | 出現次數 | 用途 |
|---|---|---|
| serif（Academica）| 29 | **只給標題**，h1/h3 |
| sans（Atlas Grotesk）| 66 | 內文、導覽、主要按鈕 |
| mono（Atlas Typewriter）| 62 | **只給後設資訊**：分類標籤、字數、日期、「MORE」鈕 |

等寬字帶 `letter-spacing: 1.2px`（實測），是「這是資料不是內文」的訊號。

### 4. 零圓角、零陰影

`radii` 實測 **625 個 0px**、4px 只有 2 個、pill 10 個（頭像與標籤）。
`shadows` 實測是**空陣列** —— 全站沒有任何 box-shadow。
層次靠 1px `#CCCCCC` 細線與大量留白。

### 5. 沒有「卡片」

capture 的卡片樣本是 **0**，而且**查證過那是真的**：
`page.html` 裡 `<article>` 標籤 0 個、`shadow-*` 工具類 0 個，
30 個文章連結全部是「滿版圖 + 絕對定位的透明 `<a>` 覆蓋層」：

```html
<div class="relative ...">
  <a class="absolute top-0 left-0 z-2 h-full w-full" href="/essays/…"></a>
  <div class="relative overflow-hidden [grid-area:1/1/4/4]"> <img …> </div>
</div>
```

**所以本 bundle 的 Card 元件是無框無底色的**，忠於原站。
這不是漏做，是原站的設計決定。

---

## 版面

`page-patterns.json` 實測首頁：

- 容器 `max-width: 1400px`
- 主網格 `grid-template-columns: 360px 720px 360px`（0.5fr 1fr 0.5fr）
- **內文量測寬（measure）432px**，內頁 `/donate` 是 640px
- header 126px、footer 448px，**兩者都是 `static`/`relative` —— 沒有 sticky 導覽**

> ⚠ 沒有 sticky header 在長文站是刻意的：捲動閱讀時不佔垂直空間。

---

## 動效

實測 `transition: all | 0.3s | cubic-bezier(0.4, 0, 0.2, 1)`（85 次，主力）。
自訂 keyframes 三組可完整複製：`slideUp`、`reveal`、`progress-bar-stripes`。

⚠ 原站另外載入 `three` 與 `aos` 兩個 JS 動畫庫 —— **那部分拆解器抓不到，本 bundle 不重現**。
⚠ 原站 `prefers-reduced-motion` 實測為 **false（沒有處理）**。
本 bundle **不照抄這個行為**，補上了 reduced-motion 區塊，理由見 bundle README。

---

## 已知偏離原站之處

| 項目 | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| culture 分類上的白字 | `#FFFFFF` on `#C16E15`，對比 **3.81** | 該分類改用黑字（對比 5.51）| 未達 WCAG AA 4.5:1 |
| reduced-motion | 無 | 補上 | 可及性 |
| 焦點框 | 未實測到 | 2px section 色外框 | 可及性 |
| 深色模式 | `dualTheme: false`，原站沒有 | 補一套 | Library 慣例 |
| web font | Academica / Atlas Grotesk（商業授權）| 系統字體，零下載 | 不可散布 |

---

## ⚠ 擷取器對本站判斷錯誤之處（已人工更正）

`extract.mjs` 產出的 `draft.json` 寫著：

```
theme.mode: "dark"
theme.pageBackground: "#930B51"
```

**這是錯的。** 根因：Aeon 的 `<body>` 背景是 `rgba(0,0,0,0)`（transparent），
擷取器的 `effectiveBackground` 退回 `body(fallback)` 後拿不到有效色，
於是改用 `colors.backgrounds[0]` —— 那是**分類色區塊**，不是頁面底色。

人工驗證方式與結果：
1. `computed.json` 的 `colors.colorScheme` 實測是 **`light`**、`bodyColor` 是 `#000000`
2. 直接對 `viewport.png` 取樣：**#FFFFFF 佔 22.3%**，其餘前八名皆為近白或近黑

→ 本系統的 `theme.mode` 是 **light**、`pageBackground` 是 **#FFFFFF**。

> 這正是 G-7 那條「內部一致不等於來源正確」的另一種形狀：
> `#930B51` 是原站真實存在的色（psychology 分類色），
> 值沒錯，**錯的是它被指派的角色**。
