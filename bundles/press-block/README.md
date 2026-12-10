# Press Block

> neo-brutalism 的元件系統：**2px 純黑框、零模糊硬陰影、
> hover 時元件壓進自己的陰影裡**。位移量與陰影偏移量共用同一組變數。

拆解自 [neobrutalism.dev](https://api.example.com)，`capturedAt: 2026-09-01T15:07Z`。
Library `brutalism` 分類的第二份，與 `brutalist-raw` 互補：

| | brutalist-raw | **press-block** |
|---|---|---|
| 站的性質 | 手寫 HTML 宣言頁 | 有設計系統的元件庫 |
| 有無 token | 幾乎沒有（硬寫樣式）| **22 個 CSS 變數** |
| 陰影 | 無 | **4px 4px 0 硬邊** |
| 主題 | 單一 | 雙主題（class 切換）|

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = PressBlock.Button({ label: 'Get started', tone: 'main' });
```

元件：`Button` `Card` `Field` `Checkbox` `Badge` `Nav` `Accordion` `Alert` `Marquee` `Grid` `ThemeToggle`

範例頁：`examples/home.html`、`examples/ui-kit.html`（全元件）

---

## 🔴 核心機制：位移量 ＝ 陰影量

```css
--box-shadow-x: 4px;
--box-shadow-y: 4px;
--shadow: var(--box-shadow-x) var(--box-shadow-y) 0px 0px var(--border);
```

原站把**同一組變數**同時餵給陰影偏移與 hover 位移
（實測 `styles.css` 有 `.hover\:translate-x-boxShadowX` 這種類別名，
直接讀 `var(--box-shadow-x)`）：

```css
.press:hover {
  translate: var(--box-shadow-x) var(--box-shadow-y);  /* 往右下移 4px */
  box-shadow: none;                                    /* 同時收掉陰影 */
}
```

效果：元件剛好**壓進自己原本的陰影位置**，像實體按鍵被按下去。
零模糊、零透明度，跟 Material 的柔性陰影完全相反。

> ⚠️ **4px 要改就四個一起改**（`--box-shadow-x/y` 與 `--reverse-box-shadow-x/y`），
> 否則按下去會對不齊、露出殘影。

反向變體 `.press-lift` 用 `--reverse-*` 那組，hover 時往左上浮起、陰影加倍。

---

## 🔴 深色模式「不換框、不換主色」

`.dark` 區塊只重新定義四個值：

| 變數 | light | dark |
|---|---|---|
| `--background` | `oklch(93.46% .0304 254.32)` | `oklch(29.12% .0633 270.86)` |
| `--secondary-background` | `oklch(100% 0 0)` | `oklch(23.93% 0 0)` |
| `--foreground` | `oklch(0% 0 0)` | `oklch(92.49% 0 0)` |
| `--ring` | `oklch(0% 0 0)` | **`oklch(100% 0 0)`** ← 唯一換白的 |
| `--border` | `oklch(0% 0 0)` | `oklch(0% 0 0)` ← **不變** |
| `--main` | `oklch(67.47% .1725 259.61)` | **`.dark` 裡根本沒出現** |

這是刻意的：neo-brutalism 的識別來自「黑框＋硬陰影」，不是顏色深淺。
框一跟著變淡，風格就消失了。

代價是**深色底上的黑框對比很低**（幾乎看不見）。原站的補償做法是
把陰影拿掉、或改用反白邊框 —— 實測 `styles.css` 確有
`.dark\:border-\[\#fff\]`。本 bundle 收成 `.dark .border-invert`。

⚠️ 對焦環用 `--ring` 而非 `--border`，正是因為黑色對焦環在深色底看不見。

---

## 顏色與對比

高彩度底色**一律配黑字**（`--main-foreground: oklch(0% 0 0)`）。
實測 14 顆按鈕沒有任何一顆在彩色底上用白字：

| 色 | hex | 黑字對比 |
|---|---|---|
| main 藍 | `#5294FF` | 7.04 ✓ AAA |
| orange | `#FF7A05` | 9.42 ✓ AAA |
| green | `#05E17A` | 13.87 ✓ AAA |
| purple | `#A985FF` | 9.82 ✓ AAA |

> 改成白字反而會不及格 —— `#05E17A` 配白字只有 1.74。

---

## 字體

**DM Sans**（實測 261 個元素使用）。SIL OFL 授權，**已內嵌**
（`assets/fonts/dm-sans/`，4 檔 206KB，由 `embed-fonts.mjs` 產生）。

兩段式字重是識別度的一部分：

```css
--heading-font-weight: 700;  /* 標題一律 Bold */
--base-font-weight:    500;  /* 內文 Medium，不是 400 */
```

整站沒有 Regular(400)。內文用 500 才能在高彩度色塊上站得住，
與 2px 黑框的視覺重量相稱。調回 400 會立刻鬆掉。

### ⚠️ 一個反直覺的實測值

h1 是 `48px/72px`（比 1.5，鬆），h2 卻是 `48px/48px`（比 1.0，緊）——
同字級、行高差 24px。**這不是擷取錯誤**：
h1 是頁面唯一大標（實測 count=1）通常單行；
h2 有 5 個，是段落分隔標題，多行時要緊成字塊。

---

## 該做 / 不該做

**該做**
- 邊框一律 `2px`（實測 14/14 無例外）
- 圓角只用 `0` 或 `5px`（實測只有兩階 + 少數 pill）
- 彩色底配黑字
- 可點擊的東西才加 `.press`

**不該做**
- ❌ 邊框降到 `1px` → 立刻變成一般 UI，風格消失
- ❌ 陰影加模糊或透明度 → 這是 Material 不是 brutalism
- ❌ 元件內寫死十六進位色碼 → 切 `.dark` 時不會跟著換
- ❌ 靜態卡片套 `.press` → 實測原站只有可點擊的才會動
- ❌ 拉長轉場時間 → 硬陰影配長轉場會變得軟綿綿
  （實測 `.15s` / `.2s`，`cubic-bezier(.4,0,.2,1)`）

---

## 版面

- 容器最大寬 `1300px`（實測 `containerMaxWidth`）
- 真正換版的斷點只有 **768**（一行 1→2 欄）與 **1024**
  （media query 另有 640/1280/1536，但 `effectiveBreakpoints` 實測無變化）
- nav `position:fixed` 高 70px；footer `static` 高 68px
- 間距基數 4，實測階梯 `4 6 8 10 12 16 20 24 40 50`

---

## 資料來源與已知限制

擷取證據在 `captures/neobrutalism/`：
`computed.json`（1307 元素 / 14 按鈕 / 10 卡片 / 22 CSS 變數）、
四份 probe 全數產出、`styles.css` 原文。

**第三方污染：0**（`thirdPartyExcluded: []`，
且 page.html 內 cookie/consent/intercom 等關鍵字命中數為 0）。

### 未能複製的部分

- 原站用 **three.js** 做首頁的 3D 元素 —— 拆解器抓不到，本 bundle 未重現
- `signature` 記錄的 22 組 keyframes 中，只收 `marquee` / `marquee2` 兩組版面級動畫；
  其餘 20 組（`slideFrom*`、`swipe-out-*`、`sonner-*`）屬於 Radix / Sonner
  元件庫的進出場，**不是原站的設計語言**，刻意不收
- `theme-modes.json` 的 `dualTheme` 記為 `false`，但那是探測器切不到主題
  （原站不跟隨 `prefers-color-scheme`，只認 `.dark` class 且存在 localStorage）。
  **雙主題是真的存在** —— 已直接從 `styles.css` 的 `.dark` 區塊取得完整 token，
  本 bundle 的 `ThemeToggle` 照原站機制實作（class + localStorage key `theme`）
