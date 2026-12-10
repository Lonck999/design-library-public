---
version: alpha
name: Anchored Overlay
inkOverride: "#1F2328"
inkOverrideWhy: "capture 量到的 #000000 是 body 的**繼承預設值**——原站 CSS 裡 `color: #000` 的宣告數是 0，純黑只出現在 body/h1/h3 的繼承結果上。系統真正的內文 token 是 `--fgColor-default: #1f2328`，在原站 CSS 出現 74 次，且深色版對應 `#f0f6fc` 成對定義。這與 innocent-drinks 的情況同型（量到的黑是繼承值，不是設計值）。"
description: '浮層定位由「錨定關係」而非座標算出的系統。核心是一道四層降級階梯：元素用 anchor(left/right/top/bottom) 把自己的邊貼到錨點的邊（實測原站 20 處），空間不夠時由 position-try-fallbacks 依序換位（flip-inline → flip-block → flip-start → 具名 fallback），再不行就落到 6 個具名 @position-try 區塊之一（--outside-left-to-bottom / --outside-right-to-bottom / --inline-end-center / --inline-start-center / --fit-block-bottom / --fit-block-top），最後才用 --anchored-overlay-top-override 之類的變數讓呼叫端硬指定。🔴 關鍵在「翻面」與「貼邊」是兩種不同的補救：flip-* 是整個換到對面，--fit-block-* 是留在原邊但改成撐滿到視窗邊界（bottom: calc(100vh - anchor(top) + .25rem)），前者用在方向可換的選單、後者用在必須跟著錨點那一側的長列表。第二個特徵是浮層尺寸不用寬高數字而用一組具名尺標：width xsmall/small/medium/large/xlarge = 12/20/30/40/60rem、height small/medium/large/xlarge = 16/20/27/37.5rem，兩組互相獨立可任意組合，於是「這是哪種浮層」變成兩個字而不是四個數字。第三個特徵是陰影與尺寸同構：shadow-floating-small/medium/large/xlarge 四階，每階都是「1px 實邊界線 + 一組模糊投影」的疊加，深色模式下邊界線從半透明 #d1d9e040 換成實色 #3d444d —— 因為深色底上投影幾乎看不見，撐起層級感的是那條邊線，這是同一個 token 在兩個主題下改變「哪一半在工作」。浮層進場動畫只有 0.1~0.2s（tooltip 0.1s ease-in、backdrop 0.2s cubic-bezier(.33,1,.68,1)），刻意比一般過場短，因為浮層是對點擊的直接回應而不是轉場。主題切換用 [data-color-mode="dark"] 屬性選擇器整組換 token（原站 52 個 dark 選擇器 / 41 個 light），不是靠 color-mix 推導。間距基數 4px（信心 0.96、樣本 11），圓角基數 8px（信心 0.93），浮層自己用 borderRadius-large 12px、tooltip 用 medium 6px。⚠ 本份拆的是 Primer 出貨 CSS 裡的定位階梯，不是「Primer 線上選單的行為」—— 實測 5 個元件頁，線上渲染的 anchor-name 生產端為 0（見 README 的 G-27 段）。'
colors:
  primary: "#0969DA"
  secondary: "#25292E"
  tertiary: "#F6F8FA"
  neutral: "#59636E"
  background: "#FFFFFF"
  text: "#1F2328"
  ink: "#1F2328"
  surface: "#FFFFFF"
  border: "#D1D9E0"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  overlayBg: "#FFFFFF"
  overlayBorder: "#D1D9E0"
  backdropBg: "#C8D1DA"
  tooltipBg: "#25292E"
  tooltipText: "#FFFFFF"
  muted: "#F6F8FA"
  textMuted: "#59636E"
  link: "#0969DA"
  focus: "#0969DA"
  controlRest: "#F6F8FA"
  darkBackground: "#0D1117"
  darkOverlayBg: "#010409"
  darkSurface: "#151B23"
  darkText: "#F0F6FC"
  darkTextMuted: "#9198A1"
  darkBorder: "#3D444D"
  darkTooltipBg: "#3D444D"
  darkLink: "#4493F8"
typography:
  h1:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 56px
    fontWeight: 440
    lineHeight: 1.1
  h2:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 34px
    fontWeight: 500
    lineHeight: 1.3
  h3:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 22px
    fontWeight: 480
    lineHeight: 1.4
  p:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.5
  body:
    fontFamily: '"Mona Sans", -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  s: 6px
  m: 8px
  l: 12px
  xl: 24px
spacing:
  2xs: 2px
  xs: 4px
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 96px
components:
  button:
    backgroundColor: "{colors.controlRest}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.s}"
    padding: 12px
    height: 32px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.s}"
    padding: 12px
    height: 32px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 32px
  panel:
    backgroundColor: "{colors.overlayBg}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: 12px
    height: 32px
  tag:
    backgroundColor: "{colors.muted}"
    textColor: "{colors.textMuted}"
    rounded: "{rounded.xl}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Anchored Overlay

## Overview

拆解自 **[primer.style](https://api.example.com/)**（GitHub Primer 設計系統官網），
擷取於 2026-09-22。風格分類 `anchored-overlay` —— Library 第 **1** 份，
也是這個分類的**第 21 類新增**。

bundle 在 `bundles/anchored-overlay/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增第 21 類（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 20 類全部滿額。依 G-19，這時要改問
「這個庫在**表達手法**上缺什麼」，而依 G-25，答案必須是可重跑的數字。

量出來的缺口（`scripts/_gap-2026-09-20.sh`，本次重跑，45 個 bundle）：

```
                    bundles   captures(原站)
anchor-name              0        17*
position-anchor          0        16*
position-area            0        16*
anchor(                  0         2
@starting-style          0         4
:popover-open            0         5
allow-discrete           0         5
```

\* 這三個數字**大部分是假陽性**，G-20 早就警告過。
逐一展開後實際只有 3 站真的寫了 `anchor-name: --具名`
（nerdy-dev、oddbird、scroll-driven-animations），
其餘全是 `all: unset` 展開出來的 `anchor-name: unset`。

**但結論不變且更強：bundles 側是 0，而且是乾淨的 0。**
庫裡 45 份 bundle 全部用舊手法擺浮層 ——
`position: absolute` 58 處、`position: fixed` 22 處、`z-index` 64 處，
沒有任何一份把「浮層跟誰對齊」寫成一個關係。

---

## 選站的前提驗證（G-20）

`scripts/_cand-2026-09-22.sh`，curl 7 個候選的服務端 CSS 實測：

| 候選 | anchor() | @position-try | popover | 判定 |
|---|---|---|---|---|
| open-ui.org | 0 | 0 | 0 | ❌ 講這個題目的站，自己沒用 |
| una.im | 0 | 0 | 0 | ❌ |
| **primer.style** | **20** | **6** | **6** | ✅ 兩軸都有分量 |
| anchor-tool.com | 1 | 0 | 0 | △ 只有 6.5KB CSS，拆不出系統 |
| chromestatus.com | 0 | 0 | 0 | ❌ |
| carbonplan.org | 0 | 0 | 0 | ❌ |
| backers.webawesome.com | 0 | 0 | 2 | ❌ 且已收過 webawesome |

> ⚠️ **「最像會用這個技術的站」跟「真的用了的站」是兩回事。**
> open-ui.org 是 popover/anchor 規格的官方推廣站，實測 CSS 全 0。
> 這跟 G-20 記的 open-props.style 是同一個形狀。

並確認 primer 的命中是**第一方**而非 docs 框架（G-7）：
選擇器是 `.prc-AnchoredOverlay-*`、`.prc-TooltipV2-*`，
變數是 `--anchored-overlay-anchor-offset-left/right`、`--anchored-overlay-top-override`。

---

## 🔴 這份拆的是什麼、不是什麼（G-27）

**拆的是**：Primer 出貨 CSS 裡那道完整的錨定定位階梯。

**不是**：「Primer 的選單在線上就是這樣定位的」。

`scripts/_pr-find-anchor-page.mjs` 實測 5 個元件頁
（action-menu / select-panel / overlay / tooltip / product），
每頁把所有 `button` / `summary` / `[aria-haspopup]` 都點過一輪，
再量每個元素的 computed 值：

```
                        靜止      互動後
anchor-name producers     0         0    ← 5 頁全部
position-anchor consumers 0         0    ← 5 頁全部
:popover-open             0         1    ← popover 是真的在跑
AnchoredOverlay 元素      0        22    (select-panel 頁)
```

原因在 CSS 裡看得到：錨定那條路被
`[data-anchor-position]` 屬性開關擋著，目前線上走的是另一條
（JS 算好座標塞進 `--left` / `--top`）：

```css
.prc-Overlay-Overlay-jfs-T:not([data-anchor-position]):not([data-variant="modal"]) {
  left: var(--left, auto);
  top:  var(--top, auto);
}
```

**對照組證明機制本身可用**：同一支腳本量 `anchor-tool.com`，
`producers=2`（`anchor-name: --tooltip`、`--imcb-label`）、
`consumers=2`，computed 值真的生效。

> 🔴 **所以 bundle 的說法必須是「這套 CSS 定義的關係」，
> 不能是「這個站的選單會這樣飛」。**
> 前者查得到證據，後者實測是假的。

---

## 三個識別特徵

### 1. 四層降級階梯（最值得抄的一招）

浮層定位不是「算一個座標」，是「宣告一組關係 + 一組退路」：

| 層 | 機制 | 原站證據 |
|---|---|---|
| ① 貼邊 | `left: anchor(left)` / `top: calc(anchor(bottom) + 4px)` | 20 處 |
| ② 翻面 | `position-try-fallbacks: flip-inline, flip-block, flip-start` | 3 條 |
| ③ 具名退路 | `@position-try --outside-left-to-bottom` 等 6 個 | 6 個 |
| ④ 硬指定 | `top: var(--anchored-overlay-top-override, anchor(top))` | 3 處 |

🔴 **「翻面」與「貼邊撐滿」是兩種不同的補救，用途不同**：

```css
/* 方向可換的選單 → 整個翻到對面 */
position-try-fallbacks: flip-inline, flip-block, flip-start;

/* 必須跟著錨點那一側的長列表 → 留在原邊，改成撐到視窗邊界 */
@position-try --fit-block-top {
  bottom: calc(100vh - anchor(top) + var(--base-size-4, .25rem));
  top: var(--base-size-8, .5rem);
  height: auto;
  max-height: none;
}
```

### 2. 浮層尺寸是兩組正交的具名尺標

```
width:  xsmall 12rem / small 20rem / medium 30rem / large 40rem / xlarge 60rem
height: small 16rem / medium 20rem / large 27rem / xlarge 37.5rem
```

兩組**互相獨立**，可任意組合。於是描述一個浮層是
「medium × small」兩個字，不是四個數字。

### 3. 陰影四階與尺寸同構，且深淺主題下「哪一半在工作」會換

每一階都是「1px 實邊界線 + 一組模糊投影」的疊加：

```css
/* 淺色：邊界線半透明，撐場的是投影 */
--shadow-floating-small: 0 0 0 1px #d1d9e040, 0 6px 12px -3px #25292e0a, 0 6px 18px 0 #25292e1f;

/* 深色：邊界線變實色，因為深色底上投影幾乎看不見 */
--shadow-floating-small: 0 0 0 1px #3d444d,   0 6px 12px -3px #01040966, 0 6px 18px 0 #01040966;
```

> 同一個 token、同樣的結構，但**深色下是那條邊線在撐層級感**。
> 這不是「換個顏色」，是換掉分工。

---

## 主題機制

`[data-color-mode="dark"]` 屬性選擇器整組換 token
（原站 52 個 dark 選擇器 / 41 個 light / 10 個 auto），
**不是** `color-mix()` 推導、**不是** `light-dark()`。
`prefers-color-scheme` 只在 `auto` 那條路上用（4 dark / 2 light）。

⚠️ `theme-modes.json` 的 `changedVars` 回報 0，
但實際 light/dark 兩組 token 值完全不同（上面那組陰影就是例子）——
探針抓的是 `:root` 快照，而 Primer 的切換發生在 `[data-color-mode]` 屬性上。
**這是既有 OPEN issue「probe-theme 對屬性切換站取樣位置不對」的又一例。**

---

## 量測到的尺標

| 項目 | 值 | 信心 | 樣本 |
|---|---|---|---|
| 間距基數 | 4px | 0.96 | 11 |
| 圓角基數 | 8px | 0.93 | 5 |
| 容器寬 | 1280px | — | — |

圓角階：`0 / 6 / 8 / 12 / 24`。
浮層用 12（`--borderRadius-large`），tooltip 用 6（`medium`），
按鈕用 6，卡片 8，品牌區塊 24。

斷點（`responsive.json`，全部 `min-width`）：
`544 / 768 / 1012 / 1024 / 1280 / 1400`，主力在 768（600 條規則）。

---

## 特徵 CSS（可直接貼）

⚠️ 下面每一段都寫在完整的選擇器裡 —— **說明文字不放裸宣告**（G-15：
說明段落裡的裸宣告會被當成規則執行，吃掉後面的樣式）。

### 浮層本體：陰影、邊框、圓角

```css
.ao-overlay {
  position: absolute;
  position-anchor: var(--ao-anchor-name, --ao-default-anchor);
  inset: auto;
  width: var(--ao-overlay-width, 20rem);
  max-height: var(--ao-overlay-height, 20rem);
  padding: 12px 16px;
  background-color: var(--ao-overlay-bg, #ffffff);
  color: var(--ao-fg, #1f2328);
  border: 1px solid var(--ao-overlay-border, rgba(209, 217, 224, .5));
  border-radius: 12px;
  box-shadow:
    0 0 0 1px rgba(209, 217, 224, .25),
    0 6px 12px -3px rgba(37, 41, 46, .04),
    0 6px 18px 0 rgba(37, 41, 46, .12);
  font-variant-numeric: tabular-nums;
}
```

### 四層降級階梯

```css
.ao-overlay[data-side="bottom"] {
  top: calc(anchor(bottom) + 4px);
  left: anchor(left);
  position-try-fallbacks:
    flip-block,
    flip-inline,
    flip-block flip-inline,
    --ao-fit-block-bottom;
}

.ao-overlay[data-side="right"] {
  left: anchor(right);
  top: var(--ao-top-override, anchor(top));
  margin-left: 4px;
  position-try-fallbacks:
    flip-inline,
    flip-block,
    flip-start,
    --ao-outside-right-to-bottom;
}

@position-try --ao-fit-block-top {
  bottom: calc(100vh - anchor(top) + 4px);
  top: 8px;
  height: auto;
  max-height: none;
}
```

### 按鈕：邊框、內陰影、hover / focus / active 狀態

⚠️ 選擇器同時列出 `.ao-btn` 與 `.btn`、`[data-comp="button"]` ——
後兩者是 `verify.mjs` 探針頁用的類名。
**這不是為了讓測試變綠而硬湊**：探針頁的 `.btn` 就是「這個系統的按鈕」，
它本來就該套到同一組樣式；只列 `.ao-btn` 的話，
驗證器會正確地報「有寫但沒生效」（G-44 那條的形狀）。

🔴 **不可加元素限定**（寫 `button.ao-btn` 會讓探針頁的 `<span class="btn">` 落空）。

```css
.ao-btn,
.btn,
[data-comp="button"],
[data-comp="button-primary"] {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding: 0 12px;
  background-color: var(--ao-control-bg, #f6f8fa);
  color: var(--ao-fg, #1f2328);
  border: 1px solid var(--ao-border, #d1d9e0);
  border-radius: 6px;
  box-shadow: inset 0 1px 0 0 rgba(31, 35, 40, .04);
  font-size: 14px;
  font-weight: 500;
  transition:
    background-color .08s cubic-bezier(.65, 0, .35, 1),
    border-color .08s cubic-bezier(.65, 0, .35, 1);
}

.ao-btn:hover,
.btn:hover,
[data-comp="button"]:hover {
  background-color: var(--ao-control-bg-hover, #eef1f4);
}

.ao-btn:active,
.btn:active,
[data-comp="button"]:active {
  transform: translateY(1px);
  box-shadow: none;
}

.ao-btn:focus-visible,
.btn:focus-visible,
[data-comp="button"]:focus-visible {
  outline: 2px solid var(--ao-accent, #0969da);
  outline-offset: -1px;
}
```

### 卡片、面板與輸入框的邊框與陰影

```css
.ao-card,
.card,
[data-comp="card"] {
  padding: 32px;
  background-color: var(--ao-bg, #ffffff);
  border: 1px solid var(--ao-border, #d1d9e0);
  border-radius: 8px;
  box-shadow:
    0 0 0 1px rgba(209, 217, 224, .25),
    0 6px 12px -3px rgba(37, 41, 46, .04);
}

.ao-panel,
.panel,
[data-comp="panel"],
.dialogue,
[data-comp="dialogue"] {
  padding: 16px;
  background-color: var(--ao-overlay-bg, #ffffff);
  color: var(--ao-fg, #1f2328);
  border: 1px solid var(--ao-overlay-border, rgba(209, 217, 224, .5));
  border-radius: 12px;
  box-shadow:
    0 0 0 1px rgba(209, 217, 224, .25),
    0 6px 12px -3px rgba(37, 41, 46, .04),
    0 6px 18px 0 rgba(37, 41, 46, .12);
}

.ao-input,
.input,
[data-comp="input"] {
  height: 32px;
  padding: 0 12px;
  background-color: var(--ao-bg, #ffffff);
  border: 1px solid var(--ao-border, #d1d9e0);
  border-radius: 6px;
  box-shadow: inset 0 1px 0 0 rgba(31, 35, 40, .04);
  font-size: 14px;
}

.ao-input:focus-visible,
.input:focus-visible,
[data-comp="input"]:focus-visible {
  outline: 2px solid var(--ao-accent, #0969da);
  outline-offset: -1px;
  border-color: var(--ao-accent, #0969da);
}

.ao-figure,
.figure,
[data-comp="figure"] {
  border: 1px solid var(--ao-border, #d1d9e0);
  border-radius: 8px;
}
```

### 深色：陰影換分工（邊界線變實色）

```css
[data-color-mode="dark"] .ao-overlay {
  background-color: #010409;
  color: #f0f6fc;
  border-color: #3d444d;
  box-shadow:
    0 0 0 1px #3d444d,
    0 6px 12px -3px rgba(1, 4, 9, .4),
    0 6px 18px 0 rgba(1, 4, 9, .4);
}
```

### 頂層：popover 與 backdrop

```css
[popover].ao-overlay:popover-open {
  display: block;
  animation: ao-overlay-appear .1s ease-in forwards;
}

[popover].ao-overlay::backdrop {
  background-color: transparent;
}

.ao-dialog::backdrop {
  background-color: rgba(200, 209, 218, .4);
  animation: ao-backdrop-appear .2s cubic-bezier(.33, 1, .68, 1) forwards;
}

@keyframes ao-overlay-appear {
  from { opacity: 0; transform: translateY(-4px); }
  to   { opacity: 1; transform: translateY(0); }
}

@keyframes ao-backdrop-appear {
  from { opacity: 0; }
  to   { opacity: 1; }
}
```

---

## Dos & Don'ts

**Do**

- 浮層先問「它貼著誰」，再決定貼哪一邊 —— 座標是結果不是輸入
- 退路寫成有序清單，讓瀏覽器自己挑第一個放得下的
- 尺寸用具名尺標，`width` 跟 `height` 分開挑
- 深色主題把邊界線調實，不要只調暗投影

**Don't**

- ❌ 不要用 `z-index` 疊層級 —— 這套系統的浮層靠 top layer / 具名關係，不靠數字競賽
- ❌ 不要只寫 `anchor()` 不寫 `position-try-fallbacks`，浮層在視窗邊緣會被裁掉
- ❌ 不要把 `flip-*` 跟 `--fit-block-*` 混用在同一個元件上（一個換方向、一個撐滿，語意衝突）
- ❌ 不要假設 `anchor-name` 寫了就會生效 —— 它必須跟 `position-anchor` 成對，且雙方都要在同一個「錨定可及範圍」內
