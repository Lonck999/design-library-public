---
version: alpha
name: Press Block
description: neo-brutalism 的元件系統：2px 純黑框、零模糊硬陰影、hover 時元件壓進自己的陰影裡；位移量與陰影偏移量共用同一組變數。
colors:
  primary: "#5294FF"
  secondary: "#FF7A05"
  tertiary: "#A985FF"
  neutral: "#FFFFFF"
  background: "#DCEBFE"
  text: "#000000"
  ink: "#000000"
  inkOnMain: "#000000"
  surface: "#FFFFFF"
  border: "#000000"
  borderStrong: "#000000"
  focus: "#000000"
  accentGreen: "#05E17A"
  accentOrange: "#FF7A05"
  accentPurple: "#A985FF"
  darkBackground: "#20294B"
  darkSurface: "#1F1F1F"
  darkText: "#E6E6E6"
typography:
  h1:
    fontFamily: DM Sans
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1.5
  h2:
    fontFamily: DM Sans
    fontSize: 3rem
    fontWeight: 700
    lineHeight: 1
  h3:
    fontFamily: DM Sans
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.56
  h4:
    fontFamily: DM Sans
    fontSize: 0.875rem
    fontWeight: 700
    lineHeight: 1.43
  body-md:
    fontFamily: DM Sans
    fontSize: 1.25rem
    fontWeight: 500
    lineHeight: 1.4
  body-sm:
    fontFamily: DM Sans
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.43
  ui-label:
    fontFamily: DM Sans
    fontSize: 1rem
    fontWeight: 700
    lineHeight: 1.5
rounded:
  none: 0px
  base: 5px
spacing:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 10px
  xl: 12px
  xxl: 16px
  xxxl: 20px
  xxxxl: 24px
components:
  button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: 16px
    height: 40px
    typography: "{typography.ui-label}"
  button-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
  button-secondary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.inkOnMain}"
    rounded: "{rounded.base}"
    padding: 16px
    height: 40px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: 24px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: 12px
    height: 40px
  tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.base}"
    padding: 6px
  link:
    textColor: "{colors.ink}"
    typography: "{typography.body-sm}"
  link-hover:
    textColor: "{colors.primary}"
---

## Overview

neobrutalism.dev 是 neo-brutalism 風格的元件庫官網，本身就是這套風格的參考實作。
它要解決的問題跟一般元件庫不同：**風格本身很極端，但仍要能拿來做真的產品**，
所以每個決定都必須「夠兇但不失控」。

拆解自 https://api.example.com，`capturedAt: 2026-09-01T15:07Z`。
這份是 Library 裡 `brutalism` 分類的第二份，與 `brutalist-raw`（brutalist-web.design）互補：
brutalist-web.design 是**手寫 HTML 的宣言頁**（幾乎沒有 token、沒有陰影、單一主題），
neobrutalism.dev 是**有完整設計系統的元件庫**（22 個 CSS 變數、硬陰影、雙主題）。

---

## 🔴 這個系統的識別度在哪

### 1. 位移量 ＝ 陰影量 —— 同一組變數餵兩個地方

原站 `:root` 實測（`captures/neobrutalism/styles.css`）：

```css
:root {
  --box-shadow-x:  4px;
  --box-shadow-y:  4px;
  --reverse-box-shadow-x: -4px;
  --reverse-box-shadow-y: -4px;
  --shadow: var(--box-shadow-x) var(--box-shadow-y) 0px 0px var(--border);
}
```

關鍵在於**同一組變數也被拿來當位移量**。實測 styles.css 有這種類別名：

```css
.hover\:translate-x-boxShadowX:hover { --tw-translate-x: var(--box-shadow-x); }
.hover\:translate-y-boxShadowY:hover { --tw-translate-y: var(--box-shadow-y); }
.hover\:shadow-none:hover { box-shadow: none; }
```

於是 hover 時元件往右下移動 4px、同時陰影收掉 ——
**剛好壓進自己原本的陰影位置**，像實體按鍵被按下去。

> ⚠️ 這是零模糊、零透明度的「物理感」，與 Material 的柔性陰影完全相反。
> 4px 要改就四個變數一起改，否則按下去會對不齊、露出殘影。

實測 `computed.json` 的 shadows 只有兩種值：全透明（89 個）與
`rgb(0,0,0) 4px 4px 0px 0px`（3 個）——**沒有任何一個帶模糊半徑**。

### 2. 深色模式不換框、不換主色

`.dark` 區塊實測原文：

```css
.dark {
  --background: oklch(29.12% .0633 270.86);
  --secondary-background: oklch(23.93% 0 0);
  --foreground: oklch(92.49% 0 0);
  --main-foreground: oklch(0% 0 0);
  --border: oklch(0% 0 0);     /* 🔴 仍是純黑 */
  --ring: oklch(100% 0 0);     /* 唯一換白的 */
}
```

**`--main` 根本沒有出現在 `.dark` 區塊裡**，所以主色藍在深淺兩套主題完全相同。

這是刻意的：neo-brutalism 的識別來自「黑框＋硬陰影」，不是顏色深淺。
框一旦跟著變淡，風格就消失了。

代價是深色底上的黑框對比極低。原站的補償做法實測有
`.dark\:border-\[\#fff\] { border-color: rgb(255,255,255); }`，
在需要強調輪廓時把框反白。對焦環用 `--ring` 而非 `--border`，也是同一個理由。

### 3. 邊框寬度沒有第二個值

實測 `computed.json` 的 14 顆按鈕，**邊框全部是 `2px`**，
沒有 1px、沒有 3px，只有少數無框變體（border 0）出現在已經有外框的容器內。

圓角同理：實測 `radius.base = 5px`、`baseConfidence = 1.00`，
階梯只有 `0` 與 `5` 兩階（外加少數 pill）。

> **2px 是這套系統的下限。** 降到 1px 會立刻變成一般 UI，
> 因為 1px 框撐不住旁邊 4px 的硬陰影。

### 4. 整站沒有 Regular(400)

原站原文變數：

```css
:root {
  --heading-font-weight: 700;   /* 標題一律 Bold */
  --base-font-weight:    500;   /* 內文 Medium，不是 400 */
}
```

內文用 500 才能在高彩度色塊上站得住，與 2px 黑框的視覺重量相稱。
字體是 **DM Sans**（實測 261 個元素使用，等寬只有 4 個且是系統堆疊）。

---

## 特徵 CSS（可直接貼）

token 只給顏色與尺寸，**識別度全在這一段**。
選擇器對應探針頁：`.panel` `.btn` `.card` `.input`。

```css
:root {
  --box-shadow-x: 4px;
  --box-shadow-y: 4px;
  --reverse-box-shadow-x: -4px;
  --reverse-box-shadow-y: -4px;
  --border-width: 2px;
  --border-color: #000000;
  --shadow: var(--box-shadow-x) var(--box-shadow-y) 0px 0px var(--border-color);
  --ease: cubic-bezier(.4, 0, .2, 1);
}

/* 🔴 三件事同時成立才是 neo-brutalism：
   2px 純黑框、零模糊硬陰影、hover 位移剛好一個陰影的量。 */
.btn, .card, .panel, .input {
  border: var(--border-width) solid var(--border-color);
  border-radius: 5px;
  box-shadow: var(--shadow);
  transition: translate .2s var(--ease), box-shadow .2s var(--ease);
}

/* 按下去：往右下移動，剛好壓進自己的陰影裡 */
.btn:hover, .card:hover, .panel:hover {
  translate: var(--box-shadow-x) var(--box-shadow-y);
  box-shadow: none;
}

/* 反向：往左上浮起、陰影加倍 */
.panel.lift:hover {
  translate: var(--reverse-box-shadow-x) var(--reverse-box-shadow-y);
  box-shadow: calc(var(--box-shadow-x) * 2) calc(var(--box-shadow-y) * 2)
              0px 0px var(--border-color);
}

/* 方格紙底紋（原站原文，實測唯一一組漸層）：
   1px 灰線 + 透明，20px 一格，強化印刷／工程紙的質感。 */
.panel {
  background-image:
    linear-gradient(90deg, rgba(128, 128, 128, .2) 1px, rgba(0, 0, 0, 0) 0px),
    linear-gradient(rgba(128, 128, 128, .2) 1px, rgba(0, 0, 0, 0) 0px);
  background-size: 20px 20px;
}

/* 對焦環讀 --ring 而非 --border —— 深色模式下黑框看不見 */
:focus-visible {
  outline: var(--border-width) solid var(--ring, #000);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .btn, .card, .panel { transition: none; }
  .btn:hover, .card:hover, .panel:hover {
    translate: none;
    box-shadow: var(--shadow);
  }
}
```

**會立刻讓它不像的寫法**（示範用，不要照抄）：

```css
/* ✗ 邊框降到 1px —— 撐不住旁邊 4px 的硬陰影，變成一般 UI */
.btn { border: 1px solid #000; }
/* ✗ 陰影加模糊或透明度 —— 那是 Material 不是 brutalism */
.card { box-shadow: 0 4px 12px rgba(0,0,0,.15); }
/* ✗ 彩色底配白字 —— 實測 #05E17A 配白字對比只有 1.74 */
.btn { background: #05E17A; color: #fff; }
```

---

## ⚠️ 一個反直覺的實測值

`h1` 是 `48px / 72px`（比 1.5，很鬆），
`h2` 卻是 `48px / 48px`（比 1.0，很緊）——同字級、行高差 24px。

**這不是擷取錯誤。** 兩者角色不同：
`h1` 是頁面唯一大標（`page-patterns.json` 實測 count=1），通常單行，行高鬆不影響；
`h2` 有 5 個，是段落分隔標題，多行時要緊成字塊。

---

## 顏色與對比（實算）

高彩度底色**一律配黑字**（`--main-foreground: oklch(0% 0 0)`）。
實測 14 顆按鈕沒有任何一顆在彩色底上用白字：

| 色 | hex | 黑字對比 |
|---|---|---|
| main 藍 | `#5294FF` | 7.04 ✓ AAA |
| orange | `#FF7A05` | 9.42 ✓ AAA |
| green | `#05E17A` | 13.87 ✓ AAA |
| purple | `#A985FF` | 9.82 ✓ AAA |

改成白字反而不及格 —— `#05E17A` 配白字只有 1.74。
頁面底 `#DCEBFE` 配黑字 17.36、卡片底 `#FFFFFF` 配黑字 21。

---

## 版面

- 容器最大寬 `1300px`（實測 `containerMaxWidth`）
- media query 實測 640 / 768 / 1024 / 1280 / 1536（Tailwind 預設組），
  但 `effectiveBreakpoints` 顯示**真正換版的只有兩個**：
  768px（一行 1→2 欄）、1024px
- nav `position:fixed` 高 70px；footer `static` 高 68px
- 間距基數 4，實測階梯 `4 6 8 10 12 16 20 24 40 50`

---

## 該做 / 不該做

**該做**
- 邊框一律 `2px`
- 圓角只用 `0` 或 `5px`
- 彩色底配黑字
- 可點擊的元件才加 hover 位移

**不該做**
- ❌ 邊框降到 `1px` → 撐不住硬陰影，風格消失
- ❌ 陰影加模糊或透明度 → 那是 Material 不是 brutalism
- ❌ 元件內寫死十六進位色碼 → 切 `.dark` 時不會跟著換
- ❌ 靜態卡片套位移效果 → 實測原站只有可點擊的才會動
- ❌ 拉長轉場 → 實測 `.15s` / `.2s` `cubic-bezier(.4,0,.2,1)`，
  硬陰影配長轉場會軟綿綿

---

## 資料來源與已知限制

擷取證據在 `captures/neobrutalism/`：`computed.json`
（1307 元素 / 14 按鈕 / 10 卡片 / 22 CSS 變數）、四份 probe 全數產出、`styles.css` 原文。

**第三方污染：0**（`thirdPartyExcluded: []`，
且 `page.html` 內 cookie / consent / intercom / onetrust 等關鍵字命中數為 0）。

### 未能複製的部分

- 原站用 **three.js** 做首頁 3D 元素 —— 拆解器抓不到，未重現
- `signature` 記錄 22 組 keyframes，只採用 `marquee` / `marquee2` 兩組版面級動畫；
  其餘 20 組（`slideFrom*`、`swipe-out-*`、`sonner-*`）屬於 Radix / Sonner
  元件庫的進出場，**不是原站的設計語言**，刻意不收
- `theme-modes.json` 記 `dualTheme: false`，那是探測器切不到主題所致
  （原站 `prefersColorScheme: false`，只認 `.dark` class + localStorage key `theme`）。
  **雙主題確實存在** —— 已直接從 `styles.css` 的 `.dark` 區塊取得完整 token
