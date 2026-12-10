---
version: alpha
name: Atlas Thirtysix
description: 以「一張全站共用的具名格線」為骨架的版面語言。整站只有一組格線，欄數由文件寬度切分（手機 26 欄、≥768px 36 欄），每個區塊不自己排版，而是宣告自己「從哪條線到哪條線」或「跨幾格」；巢狀層用 subgrid 繼承母格線，所以子元素跟遠處的另一個區塊也能對齊。實測原站定義 span-1 到 span-36 全套跨欄類別、兩個具名區間類別（start-edge/end-edge 與 start-inner/end-inner，DOM 內使用 18 次）、5 條 subgrid 規則。色彩是溫暖的近黑 #151515 配帶綠的米白 #E9EBDF（不是純白），卡片一律直角、主按鈕一律膠囊，兩種極端圓角並存而中間值幾乎不用。深淺主題靠 .dark / .light 類別切換同一組語意變數。
excludeColors: "#D9D9D9"
excludeColorsWhy: "#D9D9D9 是首頁 hero 那個「產品示範畫布」裡的 UI 底色（實測所屬元素 class 為 PromptBox-module__* / CursorBox-module__*，是模擬 Retool 編輯器畫面的產品截圖式元件），不是網站設計系統的色票。原站 111 個第一方 CSS 變數裡沒有任何一個等於 #D9D9D9，色階系統的中性色是 --raw-neutral-light-white-0..5（#fff/#f7f8f4/#e9ebdf/#cbccc4/#b6b8af/#94958e）與 --raw-neutral-dark-black-0..5。把示範畫布的色收進 token 會重演 G-88（第三方/嵌入元件的樣式冒充設計系統特徵）。"
colors:
  primary: "#E9EBDF"
  secondary: "#242424"
  tertiary: "#518DD2"
  neutral: "#8B867F"
  background: "#151515"
  text: "#E9EBDF"
  ink: "#E9EBDF"
  surface: "#242424"
  border: "#433E38"
  onPrimary: "#151515"
  onSecondary: "#E9EBDF"
  bgPage: "#151515"
  bgRaised: "#242424"
  bgDeep: "#000000"
  bgHover: "#2E2F2D"
  inkSubtle: "#CBCCC4"
  inkMuted: "#B6B8AF"
  inkFaint: "#94958E"
  white0: "#FFFFFF"
  white1: "#F7F8F4"
  black1: "#0E0E0E"
  black5: "#3F403D"
  accentBlue: "#518DD2"
  accentGreen: "#4D9987"
  accentGreenDeep: "#0E352C"
  accentOrange: "#E8765E"
  accentLime: "#E0D643"
  accentPink: "#CC64CE"
  grayLightest: "#DED9D3"
  grayDarkest: "#282522"
  link: "#E9EBDF"
  focus: "#8B867F"
  selectionBg: "#E9EBDF"
  selectionText: "#151515"
typography:
  h1:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 72px
    fontWeight: 300
    lineHeight: 1.05
    letterSpacing: -1.584px
  h2:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 18px
    fontWeight: 300
    lineHeight: 1.5
    letterSpacing: 0.18px
  h3:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 380
    lineHeight: 1.2
    letterSpacing: -0.24px
  h4:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 24px
    fontWeight: 380
    lineHeight: 1.2
    letterSpacing: -0.24px
  p:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1.5
    letterSpacing: 0.16px
  body:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: "ui-sans-serif, system-ui, sans-serif"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "pxGroteskFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0.14px
  ui-label:
    fontFamily: "pxGroteskFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2
    letterSpacing: 0.14px
  small:
    fontFamily: "saansFont, ui-sans-serif, system-ui, sans-serif"
    fontSize: 14px
    fontWeight: 300
    lineHeight: 1.5
rounded:
  none: 0px
  xs: 4px
  sm: 5px
  md: 8px
  lg: 16px
  xl: 20px
  2xl: 36px
  full: 9999px
spacing:
  2xs: 2px
  xs: 4px
  s: 8px
  m: 16px
  l: 24px
  xl: 32px
  2xl: 40px
  3xl: 64px
  4xl: 80px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: 0px 20px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 40px
  panel:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 40px
  input:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px 12px
  tag:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 4px 8px
  figure:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 0px
  dialogue:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 24px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Atlas Thirtysix

## Overview

拆解自 **retool.com**，擷取於 **2026-09-12**（台北時間 03:03，`meta.json` 的
`capturedAt` 為 UTC `2026-09-11T19:03:45Z`，是同一刻）。
風格分類 `grid-composed` —— **本 Library 第 1 份該分類資產（1/2）**。

---

## 選站：先量再選（G-19 / G-25）

`status.mjs --quota` 在動手前顯示 **15 類全部滿額**。
依 G-19，滿額時要問的不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提「缺席維度」必須能回答「你怎麼知道它缺席」，而答案要是**一行可重跑的指令**。

### 量出來的缺口（可重跑）

```bash
cd bundles
grep -rlE "grid-template-columns:[^;]*\[[a-z-]+\]" --include="*.css" . | wc -l   # → 0
grep -rl "subgrid"        --include="*.css" . | wc -l                            # → 0
grep -rl "grid-auto-rows" --include="*.css" . | wc -l                            # → 0
grep -rl "grid-auto-flow" --include="*.css" . | wc -l                            # → 0
grep -rlE "grid-(column|row): *[^;]*span" --include="*.css" .                    # → 3 / 226 個 css 檔
```

那 3 份還要再打折：

| 檔案 | 內容 | 算不算版面語言 |
|---|---|---|
| `oat-punk/tokens/spacing.css` | `grid-column: span var(--span, 4)` | ✗ 在 token 檔，是備用變數 |
| `carbon-enterprise/tokens/spacing.css` | 同上 | ✗ 同上 |
| `section-broadsheet/components/components.css` | `grid-column: span 2` / `span 3` | ✓ 唯一一處真的在排版，共 2 行 |

**35 個 bundle、226 個 CSS 檔，真正用「跨欄」表達版面的只有 2 行。**

### 對照組：這不是「沒人這樣做」，是「庫沒收到」

```bash
cd captures && grep -l "subgrid" */styles.css | wc -l   # → 15 個原站
```

**15 個原站的服務端 CSS 都有 subgrid，而 35 個 bundle 一個都沒有。**
這正是 G-19 講的「整個維度是空的」—— 不是題材冷門，是拆解時系統性地把它丟掉了：
既有 bundle 的版面幾乎清一色是 `flex` 或 `repeat(auto-fit, minmax())`，
那是「每個區塊各自排版」，沒有全站共用的座標系。

### 為什麼是 retool.com

選站前先用**原始 HTML**（未經瀏覽器算繪，避免被 JS 覆寫誤導）掃 16 個候選站的
`col-span-*` / `row-span-*` / `grid-template-areas` 出現數：

| 站 | col-span | row-span | 備註 |
|---|---|---|---|
| **retool.com** | **8 種階數、37 次** | **7 次** | ✓ 選它，且有具名線與 subgrid |
| tailwindcss.com | 4 種、48 次 | 6 次 | 有，但那是框架自家 demo，不是產品站版面語言 |
| liveblocks.io | 6 種、27 次 | 0 | 有跨欄無跨列，二維性弱 |
| clerk.com | 6 種、20 次 | 13 次 | 次選，留作第 2 份候選 |
| mintlify.com | 5 種、18 次 | 0 | 弱 |
| attio.com | 1 種、5 次 | 1 次 | 弱 |
| cal.com / rive.app / arc.net / notion.com / contra.com / raycast.com / resend.com / warp.dev | 0 | 0 | ✗ 全 flex |

⚠ **這一步不是為了挑好看的。** 依 README 的警告，挑「好看的」會讓 Library
一路往深色＋大字＋滾動動畫傾斜。這次的判準是**量出來的手法缺口**。

### 依 G-78 先驗「它現在還是不是那個風格」

`capture.mjs` 抓完先看數字再決定往下做：

```
grid-column: span N 宣告      span-1 ~ span-36 全套（實測 CSS 內 100+ 條）
具名線區間類別                .grid-span-start-edge-to-end-edge
                             .grid-span-start-inner-to-end-inner
DOM 實際使用                  start-inner→end-inner ×14、start-edge→end-edge ×4
subgrid 規則                  5 條（含 SummaryCard 的 grid-template-rows: subgrid）
grid-auto-rows                minmax(2rem, auto)  ← .grid-wrapper 本體
thirdPartyExcluded            []
sampleHealth.warnings         []
```

**風格判準成立，且不是「用了 display:grid」而已 —— 有完整的具名座標系。**

⚠ 依 G-78 第 1 點，動手前查過 `catalog/index.json`：`retool` 是新 slug，
不是被否決過又重抓（gumroad 那次的教訓）。

---

## 識別度來自哪裡（三件量得出來的事）

### 1. 一張全站格線，欄數由「文件寬度」切分

原站 `:root` 的定義（原封不動）：

```css
:root {
  --dvt-site-max-width: 2240px;
  --dvt-grid-inner-max: 1440px;
  --dvt-document-width: min(100dvw, var(--dvt-site-max-width));
  --dvt-grid-items: 26;                                   /* 手機 26 欄 */
  --dvt-grid-col: calc(var(--dvt-document-width) / var(--dvt-grid-items));
  --dvt-grid-outer: var(--dvt-grid-col);
  --dvt-grid-inner: calc(var(--dvt-grid-col) * var(--dvt-grid-items)
                         - var(--dvt-grid-outer) * 2);
}
@media (min-width: 768px) {
  :root { --dvt-grid-items: 36; }                         /* 桌機 36 欄 */
}
@media (min-width: 1440px) {
  :root { --dvt-grid-col: calc(var(--dvt-grid-inner-max) / var(--dvt-grid-items)); }
}
```

🔴 **這是整份 bundle 最關鍵的一段。** 欄寬不是「1fr 平分」，
而是 `文件寬 ÷ 欄數` 算出來的**一個具體長度**，所以：

- 同一個數值可以拿去當 padding、當位移、當任何長度（原站確實這樣用）
- 超過 1440px 之後欄寬**凍結**（改用 `--dvt-grid-inner-max / 36`），
  版面不再長大，只是左右留白變多 —— 而不是等比例放大

三個 `@media` 只改**兩個變數**，沒有任何一條 media query 在搬版面。
版面永遠是「我跨幾欄」，跨幾欄不會因為視窗變寬而改寫。

⚠ **名字的由來**：36 就是桌機的欄數。這不是取個好聽的名字，
是這套系統唯一需要記住的數字。

### 2. 具名格線：位置有名字，不只有編號

```css
.grid-wrapper {
  --grid-space: calc(var(--dvt-document-width, 100vw) / 36);
  grid-template-columns:
    [start-edge] 1fr
    [start-inner]  repeat(10, var(--grid-space))
    [start-third]  repeat(7,  var(--grid-space))
    [center]       repeat(2,  var(--grid-space))
    [off-center]   repeat(9,  var(--grid-space))
    [aside]        repeat(6,  var(--grid-space))
    [end-inner] 1fr [end-edge];
  grid-auto-rows: minmax(2rem, auto);
  grid-auto-flow: row;
}
.grid-span-start-edge-to-end-edge   { grid-column: start-edge / end-edge; }
.grid-span-start-inner-to-end-inner { grid-column: start-inner / end-inner; }
```

`start-third`、`center`、`off-center`、`aside` —— **版面位置被命名了**，
所以「這塊要從內緣排到內緣」寫成 `start-inner / end-inner`，
不是 `grid-column: 2 / 37`。DOM 內實測用了 18 次。

⚠ 這一條是本 bundle 跟既有 35 份最直接的差別：
既有 bundle 沒有任何一份寫過具名格線（實測 0）。

### 3. subgrid：巢狀層繼承母格線，遠處的東西也能對齊

```css
.subgrid-item    { display: grid; grid-template-columns: subgrid; }
.pricingGridItem { grid-row: 1 / -1; grid-template-rows: subgrid; row-gap: 1.5rem; }
```

第二條是原站定價卡的作法：**每張卡的標題、價格、說明、按鈕分別落在母格線的第 1/2/3/4 列**，
所以三張內容長度完全不同的卡，四個部位橫向自動對齊 —— 不用 JS 量高度，不用 `min-height`。

`.subgrid-item` 還有 `md:` / `lg:` / `xxl:` 三個前綴版本，
表示「從哪一個斷點開始繼承母格線」也是可調的。

---

## 色彩：兩個決定

### ① 底色是溫暖的近黑，不是純黑；亮色是帶綠的米白，不是純白

```
--raw-neutral-dark-black-2-primary: #151515   ← 頁面底色
--raw-neutral-light-white-2-primary: #e9ebdf  ← 文字與主按鈕底
```

`#E9EBDF` 的 HSL 是 `70° / 23% / 90%` —— **有色相**。
純白（`#fff`，原站定義為 `--raw-neutral-light-white-0`）在這套系統裡
只用在按鈕 hover，不當內文色。這是整站質感不「刺」的原因。

實測對比（`captures/retool/computed.json` 的權重前幾名）：

| 前景 / 背景 | 對比 | 判定 |
|---|---|---|
| `#E9EBDF` / `#151515` | **15.14** | AAA |
| `#CBCCC4` / `#151515`（次要文字） | 11.28 | AAA |
| `#B6B8AF` / `#151515`（更弱文字） | 9.10 | AAA |
| `#E9EBDF` / `#242424`（卡片上） | 12.87 | AAA |
| `#8B867F` / `#151515`（次要按鈕邊框） | 5.06 | AA（非文字用途） |

### ② 兩種極端圓角並存，中間值幾乎不用

實測 `radii` 分布：

```
0px  1318 次   ← 卡片、區塊、圖片框，壓倒性
pill   13 次   ← 所有 CTA 按鈕
4/5/8/16/20/36px  合計 72 次（多半是小徽章與示範畫布內的 UI）
```

**方的容器 + 圓到底的按鈕。** 這比「全部 8px」更有識別度，
因為它讓「可以點的東西」在畫面上自成一類。

---

## 深淺主題

`probe-theme.mjs` 實測 `dualTheme: true`，機制是 **`.dark` / `.light` 類別**
（不是 `prefers-color-scheme`，也不是 `data-theme` 屬性）。

關鍵是**兩邊指到同一組語意變數，只是換來源**：

| 語意變數 | `.dark` | `.light` |
|---|---|---|
| `--btn-primary-default-background` | `--raw-neutral-light-white-2-primary` (#e9ebdf) | `--raw-neutral-dark-black-2-primary` (#151515) |
| `--btn-primary-default-text` | `#151515` | `#e9ebdf` |
| `--surface-text-primary` | `#e9ebdf` | `#151515` |

⚠ 所以主按鈕在深色區是「米白底黑字」，在淺色區是「黑底米白字」——
**同一顆按鈕、同一組 class，沒有第二套樣式。**

DOM 實測 `.dark` 出現 4 次、`.light` 11 次 —— 這不是全站切換，
是**逐區塊切換**（頁尾強制 `.dark`，產品示範區塊強制 `.light`）。

---

## preflight WARN 的處置（G-3）

### ① 「5 個按鈕文字對比低於 WCAG AA 4.5:1」

**查下去發現是量測方式的問題，不是設計的問題。**

7 個按鈕樣本裡有 4 個的 `color` 量到 `rgba(0,0,0,0)`（完全透明）。
讀 `page.html` 找到原因：原站的按鈕文字用**雙層 span**做滑入動效 ——

```html
<span class="relative z-10 leading-none line-clamp-1 py-1">Book a demo</span>
<span class="absolute invisible text-transparent z-0" aria-hidden="true">Book a demo</span>
```

第二層是**刻意透明的佔位層**（撐出寬度，避免 hover 時按鈕跳動），
`aria-hidden="true"`、`invisible`。擷取器抽到的是它，於是對比算成 1。

真正的文字色由 `.text-btn-primary-default-text` → `--btn-primary-default-text`
→ `.dark` 下是 `#151515`，配底色 `#E9EBDF` = **對比 15.14，AAA**。

→ 本 bundle 的按鈕 token 取**語意變數解析後的值**，不取被佔位層污染的量測值。
⚠ 這是 G-88 的同型（元件內部結構冒充設計特徵），但方向相反：
那次是第三方元件混進來，這次是**同一個元件裡不該被量的那一層**。

### ② 「多頁面版面 / 互動元件：舊格式，無 probedAt」

四支 probe 皆 `status: ok` 且有實質資料（5 個頁面樣式、2 個元件）。
欄位不完整是探針輸出格式的版本差異，不影響本次取用的內容
（本 bundle 用到的是 `responsive.json` 的斷點與 `theme-modes.json` 的雙主題，兩者皆為新格式）。

### ③ 互動元件 2 個且 `looksReal: false`

`probe-interactive.mjs` 自己就標了 `rejectReasons`：
一個是 `fixed inset-0` 的定位殼（無任何可見樣式），
一個是 `position: relative` 且與觸發器無 `aria-controls` 關聯的頁面既有區塊。

→ **這是有效結果不是失敗（G-9）：原站首頁的導覽選單由 JS 驅動，
沒有可擷取的靜態面板樣式。本 bundle 不臆造下拉選單樣式。**

---

## 字型

🔴 **帶 `.no-webfonts` 標記。**

原站用 **Saans VF**（可變字重 100–900）與 **Px Grotesk**，
皆為商業授權字型（`@font-face` 指向 `/media/SaansVF-*.woff2`），
**不得內嵌散布**。已改為等價的系統無襯線堆疊。

⚠ `audit-fonts.mjs` 不得補 web font，也不得改寫字體堆疊。

**代價要講清楚**：Saans 的 300 字重在 72px 大標上是這個站質感的一半，
換成系統字體後**細字重的纖細感會掉一截**（系統堆疊在 macOS 上會落到
SF Pro 的 Light）。這是授權限制下的必然損失，不是做壞了。

⚠ 原站另有 `saansFont Fallback` / `pxGroteskFont Fallback` 兩個
`local("Arial")` + `ascent-override` / `size-adjust` 的度量對齊回退字型 ——
那是**避免字型載入時版面跳動**的手法，與本 bundle 無關（我們根本不載 web font），
故不複製。

---

## 動效

原站 `animationRules` 有 **28 組自訂 keyframes**，但拆下來會壞事，逐一交代：

| 類別 | 例子 | 處置 |
|---|---|---|
| 跑馬燈 | `marquee-forwards` `scroll-left` `category-marquee`（9 組）| ✓ 收 1 個通用版 `.at36-marquee` |
| 視差捲動 | `parallax-foreground/background/midground`（3 組）| ✗ 依賴 JS 供給捲動進度，抓不到 |
| 漸層流動 | `gradient-shift` `shimmer-text` `gradient-border-pulse`（5 組）| ✓ 收 `.at36-shimmer` |
| 進場 | `fade-in-up` `fade-in`（2 組）| ✓ 收，但預設不啟用 |
| 元件內部 | `progress-bar-fill` `bounce-x` `red-light-pulse` 等 | ✗ 綁定特定元件語意，不通用 |

🔴 **緩動曲線是整站最一致的訊號，這個一定要收**：

```css
--dvt-ease-in-out: cubic-bezier(.72, 0, .12, 1);   /* 90 次 transition 都用它 */
```

實測 `motion` 前三名（`opacity 0.6s` ×90、`opacity 0.2s` ×26、`opacity 0.4s` ×19）
全部用這條曲線。它前段快、後段慢得很極端 —— 這是「重物停下來」的感覺，
不是一般的 `ease-out`。

⚠ 依 G-90：`extract.mjs` 把 28 組 keyframes 全部列成「務必寫進特徵 CSS」，
但其中至少 8 組是**第三方套件或 JS 驅動的產物**。照單全收會把不屬於這個設計的東西
寫成必要特徵。本 bundle 只收上表打勾的 3 類。

---

## 一個沒收進來的東西（要寫明，否則下次會重抓）

首頁 hero 有一塊**模擬 Retool 編輯器的產品示範畫布**
（class 前綴 `PromptBox-module__*`、`CursorBox-module__*`、`tokenDom-module__*`），
它有自己的一套 UI 色（`#D9D9D9` 底、`rgba(21,21,21,0.063)` 底的小按鈕、12px 圓角）。

**那是產品截圖的向量化版本，不是網站的設計系統。** 判準不是「我覺得它像產品」，
是原站 111 個第一方 CSS 變數裡**沒有任何一個等於 `#D9D9D9`** ——
它是硬寫在元件裡的一次性值。已用 `excludeColors` 聲明排除（帶理由）。

⚠ 它同時解釋了 `computed.json` 裡那兩個 `radius: 12px` 的按鈕樣本
與 `#D9D9D9` 這個在色票裡排第 5 名的顏色 —— **權重高不代表它屬於設計系統**。

---

## css

```css
/* 本 bundle 的特徵：具名格線 + span 落位 + subgrid 巢狀對齊。
   完整實作見 bundles/atlas-thirtysix/。

   ⚠ 選擇器一律 class / 屬性，不加元素限定（G-44）：
      verify.mjs 的探針頁用 <span> 渲染，加 div 限定永遠比對不到。 */

/* ---- 一、全站格線（整份 bundle 的核心） ---- */
.at36-grid,
[data-layout="grid"] {
  --at36-items: 26;
  --at36-col: calc(var(--at36-doc-width, min(100dvw, 2240px)) / var(--at36-items));
  display: grid;
  grid-template-columns:
    [start-edge] 1fr
    [start-inner]  repeat(8, var(--at36-col))
    [start-third]  repeat(4, var(--at36-col))
    [center]       repeat(2, var(--at36-col))
    [off-center]   repeat(4, var(--at36-col))
    [aside]        repeat(6, var(--at36-col))
    [end-inner] 1fr [end-edge];
  grid-auto-rows: minmax(2rem, auto);
  grid-auto-flow: row;
  justify-content: center;
  margin-inline: auto;
  max-width: 1440px;
  width: 100%;
}
@media (min-width: 768px) {
  .at36-grid, [data-layout="grid"] { --at36-items: 36; }
}

/* ---- 二、落位：具名線區間 ---- */
.at36-span-edge   { grid-column: start-edge / end-edge; }
.at36-span-inner  { grid-column: start-inner / end-inner; }
.at36-span-lead   { grid-column: start-inner / center; }
.at36-span-trail  { grid-column: center / end-inner; }
.at36-span-aside  { grid-column: aside / end-inner; }

/* ---- 三、subgrid：巢狀層繼承母格線 ---- */
.at36-subgrid,
[data-layout="subgrid"] { display: grid; grid-template-columns: subgrid; }
.at36-stack-card {
  display: grid;
  grid-row: 1 / -1;
  grid-template-rows: subgrid;   /* 卡內四個部位跨卡橫向對齊 */
  row-gap: 1.5rem;
}

/* ---- 四、元件：方容器 + 膠囊按鈕（實測 0px ×1318 vs pill ×13） ---- */
.at36-card,
.card, [data-comp="card"], [data-comp="panel"] {
  background-color: var(--at36-bg-raised, #242424);
  border-radius: 0;
  padding: 40px 40px 32px;
}
.at36-button,
.btn, [data-comp="button"], [data-comp="button-primary"] {
  background-color: var(--at36-ink, #E9EBDF);
  color: var(--at36-bg, #151515);
  border: 1px solid transparent;
  border-radius: 9999px;
  padding: 0 20px;
  height: 40px;
  transition: color .3s var(--at36-ease, cubic-bezier(.72,0,.12,1)),
              background-color .3s var(--at36-ease, cubic-bezier(.72,0,.12,1)),
              border-color .3s var(--at36-ease, cubic-bezier(.72,0,.12,1));
}
.at36-button[data-variant="secondary"],
[data-comp="button-secondary"] {
  background-color: transparent;
  color: var(--at36-ink, #E9EBDF);
  border: 1px solid var(--at36-line-strong, #8B867F);
}
.at36-input,
.input, [data-comp="input"] {
  background-color: var(--at36-bg-raised, #242424);
  border: 1px solid var(--at36-line, #433E38);
  border-radius: 8px;
  padding: 8px 12px;
}
.at36-figure,
.figure, [data-comp="figure"] { border-radius: 20px; overflow: hidden; }

/* 🔴 全站唯一的陰影：hero 的 Prompt builder 外框
   實測 0px 68px 116px 0px #00000059（第一方 class，非第三方 chrome）
   ⚠ 不是通用卡片樣式 —— 1318 個直角容器沒有一個有陰影。
   原站那個元素是 role="group" aria-label="Prompt builder" 的
   複合輸入面板，在本系統的元件語彙裡對應 dialogue。 */
.at36-elevated,
.dialogue, [data-comp="dialogue"] {
  position: relative;
  background-color: var(--at36-bg-raised, #242424);
  border-radius: 1.25rem;
  box-shadow: 0 68px 116px 0 rgba(0, 0, 0, .35);
  backdrop-filter: blur(6px);
}
.at36-elevated::before,
[data-comp="dialogue"]::before {
  content: ""; position: absolute; inset: 0; border-radius: inherit;
  border: 1px solid var(--at36-line, rgba(233,235,223,.12)); pointer-events: none;
}

/* 🔴 全站唯一的漸層：連結底線。
   用 background-image 而不是 text-decoration，因為 background-size 可動畫。
   顏色跟著 currentcolor，換主題不必改。 */
.at36-link,
[data-comp="link"] {
  --at36-underline-color: color-mix(in srgb, currentcolor 60%, transparent);
  text-decoration: none;
  background-image: linear-gradient(var(--at36-underline-color), var(--at36-underline-color));
  background-position: 0 100%;
  background-repeat: no-repeat;
  background-size: 100% 1px;
  transition: background-size .4s var(--at36-ease, cubic-bezier(.72,0,.12,1));
}

/* ---- 五、互動狀態（原站 interactionStates 實測 6 條） ---- */
.at36-button:hover,
.btn:hover, [data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  background-color: var(--at36-white-0, #FFFFFF);
  color: var(--at36-bg, #151515);
}
.at36-button[data-variant="secondary"]:hover,
[data-comp="button-secondary"]:hover {
  border-color: var(--at36-ink, #E9EBDF);
}
.at36-link:hover,
[data-comp="link"]:hover { opacity: 1; transform: translateY(8%); }
.at36-button:focus-visible,
.at36-link:focus-visible,
.at36-input:focus-visible,
.btn:focus-visible, [data-comp="button"]:focus-visible,
[data-comp="input"]:focus-visible, [data-comp="link"]:focus-visible {
  outline: 2px solid var(--at36-line-strong, #8B867F);
  outline-offset: 2px;
}

/* ---- 六、動效：單一緩動曲線（原站 90 次 transition 都用它） ---- */
@keyframes at36-marquee {
  from { transform: translateX(0); }
  to   { transform: translateX(-50%); }
}
@keyframes at36-shimmer {
  from { background-position: 200% center; }
  to   { background-position: -200% center; }
}
@keyframes at36-fade-in-up {
  from { opacity: 0; transform: translateY(1rem); }
  to   { opacity: 1; transform: none; }
}
@media (prefers-reduced-motion: reduce) {
  .at36-marquee, .at36-shimmer, .at36-fade-in-up { animation: none; }
}
```

---

## Do / Don't

**Do**

- 版面先問「這塊從哪條線到哪條線」，再寫 CSS。位置有名字才是這套系統的用法
- 需要跨區塊對齊時用 `subgrid`，不要量高度、不要 `min-height`
- 容器一律直角、CTA 一律膠囊。**這個對比本身就是識別度**
- 所有 transition 用同一條 `cubic-bezier(.72,0,.12,1)`
- 深淺切換用 `.dark` / `.light` 包區塊，不要寫第二套元件樣式

**Don't**

- ❌ 不要用 `repeat(auto-fit, minmax())` 取代具名格線 —— 那會退回「各自排版」，
  整份 bundle 的賣點就沒了
- ❌ 不要把欄數當成響應式手段。欄數只有 26 / 36 兩個值，**版面靠跨欄數變，不靠欄數變**
- ❌ 不要在 1440px 以上讓欄寬繼續長大（原站刻意凍結）
- ❌ 不要用純白 `#FFF` 當內文色 —— 它在這套系統裡只屬於 hover 狀態
- ❌ 不要補 web font（商業授權）
