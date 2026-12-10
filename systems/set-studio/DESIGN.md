---
version: alpha
name: Intrinsic Cube
bgOverride: "#F8F3EC"
bgOverrideWhy: "capture 的 effectiveBackground 判成 footer.footer 的紅 #E01616（persistence 7/7），但那個 footer 是 position:sticky; bottom:0 的揭露式頁尾——整趟捲動都釘在視窗底部，所以 7 個取樣點每一點都掃到它。釘住不等於主導底色。原站 body 明寫 background: var(--color-global-bg) → --color-light → #F8F3EC，probe-theme.mjs 也獨立判定 bg #F8F3EC / isDark false。"
inkOverride: "#2B2B2B"
inkOverrideWhy: "原 ink 判定連帶受上述 sticky footer 影響：底色被判成紅色後，verify 依對比規則挑走了紅底上的淺字 #F8F3EC 當內文色。實際上 computed.json 的 texts 面積權重是 rgb(43,43,43) 148 次 vs #F8F3EC 7 次，且原站 --color-global-text: #2b2b2b，h1/h2/h3/p/li 全部量到 rgb(43,43,43)。"
description: 組合基元式的版面語言。版面不問「視窗有多寬」，只問「我這個容器有多寬」與「一行放得下幾個字」——整站僅 2 條 @media 且版面完全不依賴它們，換版工作全交給 flex-wrap、auto-fit 與 @container。實測原站 class 是一份版面基元目錄（flow ×26、wrapper ×14、cluster ×10、region ×9、work-card ×8、sidebar ×3、grid ×3、switcher ×2、breakout、repel），每個基元只做一件版面的事，版面靠組合產生而非靠斷點切換。尺寸全由 clamp 流體尺標驅動（9 階間距 + 4 組跨階區間 + 11 階語意字級），寬度則用 ch 量（內文 65ch、標題 30ch）。分層靠留白與 4px 粗邊框，卡片圓角 0、陰影 0，唯一的圓角是流體膠囊按鈕（半徑本身也是 clamp）。單一淺色主題，米白底 #F8F3EC 配招牌紅 #E01616。
colors:
  primary: "#E01616"
  secondary: "#2B2B2B"
  tertiary: "#BC1A1A"
  neutral: "#6A6968"
  background: "#F8F3EC"
  text: "#2B2B2B"
  ink: "#2B2B2B"
  surface: "#FBFAF8"
  border: "#2B2B2B"
  onPrimary: "#F8F3EC"
  onSecondary: "#F8F3EC"
  bgPage: "#F8F3EC"
  bgRaised: "#FBFAF8"
  bgDeep: "#D4D1CD"
  inkSubtle: "#6A6968"
  primaryGlare: "#E64443"
  primaryShade: "#BC1A1A"
  darkGlare: "#4B4A49"
  midShade: "#A6A5A4"
  lightGlare: "#FBFAF8"
  lightShade: "#D4D1CD"
  disabled: "#6A6968"
  link: "#2B2B2B"
  focus: "#E01616"
  selectionBg: "#2B2B2B"
  selectionText: "#F8F3EC"
typography:
  h1:
    fontFamily: ui-sans-serif
    fontSize: 272.107px
    fontWeight: 700
    lineHeight: 1
  h2:
    fontFamily: ui-sans-serif
    fontSize: 62.88px
    fontWeight: 700
    lineHeight: 1.09
  h3:
    fontFamily: ui-sans-serif
    fontSize: 62.88px
    fontWeight: 700
    lineHeight: 1.09
  body:
    fontFamily: ui-sans-serif
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.45
  p:
    fontFamily: ui-sans-serif
    fontSize: 20.4163px
    fontWeight: 400
    lineHeight: 1.45
  a:
    fontFamily: ui-sans-serif
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.45
  code:
    fontFamily: ui-sans-serif
    fontSize: 15.6114px
    fontWeight: 400
    lineHeight: 1.45
  li:
    fontFamily: ui-sans-serif
    fontSize: 20.4163px
    fontWeight: 400
    lineHeight: 1.45
  blockquote:
    fontFamily: ui-sans-serif
    fontSize: 20.4163px
    fontWeight: 400
    lineHeight: 1.45
  small:
    fontFamily: ui-sans-serif
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.36
  ui-label:
    fontFamily: ui-sans-serif
    fontSize: 20.4163px
    fontWeight: 700
    lineHeight: 1
rounded:
  none: 0px
  sm: 0.25em
  md: 1em
  lg: 2em
  full: 51.269px
spacing:
  3xs: 9px
  2xs: 18px
  xs: 27px
  s: 36px
  m: 54px
  l: 72px
  xl: 108px
  2xl: 144px
  3xl: 216px
components:
  button:
    backgroundColor: "{colors.primaryShade}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 17.0891px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primaryShade}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 17.0891px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    padding: 17.0891px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  panel:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 36px
  input:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 18px
  tag:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: 9px
  figure:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Intrinsic Cube

## Overview

拆解自 **set.studio**（Set Studio — CUBE CSS 作者 Andy Bell 的工作室站），
擷取於 2026-09-11。風格分類 `fluid-intrinsic`。

Library 第 **2** 份 `fluid-intrinsic` 資產，補滿該分類配額（1/2 → 2/2）。

### 跟第 1 份（fluid-measure / piccalil.li）的分工

同屬一個分類但回答不同的問題：

| | fluid-measure | **intrinsic-cube** |
|---|---|---|
| 主張 | 尺寸連續縮放，不跳階 | **版面由容器決定，不由視窗決定** |
| 核心 | clamp 尺標 | **組合基元 + 容器查詢** |
| 底色 | 深色 | **淺米白 #F8F3EC**（互補）|
| 斷點 | 有 media query | **2 條，且版面不依賴它們** |

---

## 選站：先量再選（G-17 / G-20）

`status.mjs --quota` 唯一缺口是 `fluid-intrinsic`。
依 G-20「grep 到字串只證明它被提到，不證明它被定義」，
選站前抓服務端 CSS 數真正的規則。10 個候選站實測：

| 站 | clamp | @container | container-type | ch | @media |
|---|---|---|---|---|---|
| **set.studio** | **33** | **2** | **1** | **27** | 8 |
| buildexcellentwebsit.es | 26 | 0 | 0 | 6 | 0 |
| every-layout.dev | 12 | 0 | 0 | 10 | 4 |
| open-props.style | 6 | 0 | 0 | 32 | 51 |
| smolcss.dev | 5 | 0 | 0 | 16 | 11 |
| moderncss.dev | 4 | 0 | 0 | 21 | 9 |
| cube.fyi | 0 | 0 | 0 | 0 | 25 |
| andy-bell.design | 0 | 0 | 0 | 5 | 1 |
| heydonworks.com | 0 | 0 | 0 | 6 | 1 |
| 24ways.org | 0 | 0 | 0 | 2 | 146 |

可重跑：`python3 scripts/_fi-probe.py <候選清單檔>`

### 🔴 首選被自己的實測否決

原本選 **utopia.fyi** —— 它是 Utopia 流體尺標的官方站，
「當然會用 clamp」是很合理的推測。抓下來實測 `clamp() = 0`、
`@container = 0`：**clamp 是它「產生」給別人的輸出，不是它自己的版面機制。**

⚠ 而 `bundles/fluid-measure/README.md` 在 2026-09-08 選站時
**已經否決過同一個站、理由一模一樣**，我沒讀就又抓了一次
（→ `AGENT-LESSONS.md` G-93）。

該 capture 保留在 `captures/utopia-fyi/`，`style` 已改 `unclassified` 不佔配額。

---

## 識別度來自哪裡

### 1. 組合基元 —— 版面靠組合，不靠斷點

原站 class 出現次數（數出來的，不是歸納的）：

```
flow ×26   wrapper ×14   cluster ×10   region ×9
work-card ×8   team-card ×5   sidebar ×3   grid ×3
switcher ×2   breakout ×1   repel
```

每個基元只做一件版面的事。所以整站只有 2 條 `@media`
（`probe-responsive.mjs` 實測：2 組 @media、**0 個有效斷點**）。

最能代表這套思路的兩行，原封不動來自原站：

```css
.sidebar > :last-child { flex-basis: 0; flex-grow: 999; min-width: 50%; }
.breakout { width: calc(50% + 50cqw); }
```

`flex-grow: 999` ——「主欄非常想要剩下的空間」，側欄只要 20rem 就滿足。
`50cqw` —— 撐出去的量取決於**容器**多寬，不是視窗多寬。

### 2. 容器查詢

```css
.wrapper { container: hero-wrapper / inline-size; }
@container hero-wrapper (width <= 35rem) { … }
@container team ((width < 50cqi) and (width > 48cqi)) { … }
```

`examples/ui-kit.html` 有專門的對照示範：
**兩張 HTML 完全相同的卡片放進 18rem 與 30rem 容器，
窄的自動降階 —— 視窗寬度從頭到尾沒變。**

### 3. ch 行長尺標

```
--measure: 65ch   --measure-l: 75ch   --measure-m: 50ch
--measure-s: 45ch --measure-xs: 20ch  --measure-heading-1: 30ch
```

標題行長比內文短是刻意的。換字體、換字級，行長自動維持。

---

## 四條 preflight WARN 的處置（G-3）

### ① 間距基數信心 0.1

**現象對，推論的原因錯**（同 KNOWN-ISSUES 2026-09-10 記載的 rem-based 失準）。

`extract.mjs` 在 px 空間找 GCD，量到 `17.0891 / 25.6843 / 33.7765 / 50.3597`。
本站尺標**全是 `clamp(rem, rem + vw, rem)`**，換算成 px 必然帶浮點尾數，
GCD 被雜訊拉低。本站其實有 **210 個第一方 CSS 變數**。

→ `tokens/scale.css` 的值一律取自原站 custom property 定義，
不取瀏覽器算出來的 px。上面 `spacing:` 區塊填的是各階在 1440px 視窗下
的**觸頂值**（9/18/27/36/54/72/108/144/216px），供 verify 比對用。

⚠ 這條 warning 讀起來像「這個站沒有設計系統」，會誘導人自己編尺標。

### ② 按鈕樣本只有 1 個（G-7 要求停下來查）

```
<button> 0 ・ role="button" 0 ・ class 含 btn/button 只有 class="button"
第三方污染 (mkto/geo-/onetrust/truste_/intercom) 0
```

原站首頁**真的只有一顆按鈕**（"Get in touch"），其餘是純超連結。
抽到的 `.button` 是第一方 class，資料乾淨。
按鈕 token 取自那唯一一顆的實測值（border 4px、padding 17.09/34.18px、
font-weight 700、statement 字體），變體依原站
`--button-interact-border-color`（紅）與 `--color-disabled` 推導。

### ③ 按鈕文字對比 4.43 < AA 4.5

原站主按鈕 `#e01616` 底 + `#f8f3ec` 字 = 4.43。

→ 改用原站自己的 `--color-primary-shade #bc1a1a`（同色系暗一階）= **5.76**。
不是我另調的顏色，是**改用原站已定義好的那一階**
（G-8：先查它有沒有立足點，不要把真實存在的 token 誤刪）。
`primary #E01616` 仍保留，但**只能用在大字與圖形**。

### ④ 互動元件 0 / 單一主題 / 無有效斷點

三者都是**有效結果，不是失敗**（G-9）：

- 互動元件 0：全頁掃描無觸發器（無 aria 標記、無下拉手風琴類 class）
- 單一主題：`dualTheme=false`，無 `prefers-color-scheme`、無切換機制
  → **不自行發明深色模式**，改提供 `[data-scheme="invert"]` 反白區塊
  （原站的 CTA 與頁尾就是這樣做的）
- 無有效斷點：**這正是本 bundle 的賣點**

---

## ⚠ extract 報「主題 dark #E01616」是錯的

`extract.mjs` 把 hero 的紅當成頁面底色。但 `probe-theme.mjs`
與第一方變數都說淺色：

```
--color-global-bg: #f8f3ec       probe-theme: bg #F8F3EC, isDark false
```

→ 以第一方變數為準，本 bundle 是**淺色主題**。

---

## 字型

🔴 帶 `.no-webfonts` 標記。原站用 **Saans / HafferMedium / HafferXH**
（商業授權，`/fonts/*.woff2`），不得內嵌散布，已改為等價系統字體堆疊。
`audit-fonts.mjs` 不得補 web font，也不得改寫字體堆疊。

## 動效

原站唯一自訂 keyframes：`hero-punctuation-blink`，已複製為 `.ic-blink`，
`prefers-reduced-motion` 下關閉。

⚠ extract 另報「使用 gsap」—— JS 動畫拆解器抓不到，**本 bundle 不臆造**。

---

## css

```css
/* 本 bundle 的特徵：容器查詢 + 組合基元 + 流體尺標。
   完整實作見 bundles/intrinsic-cube/。 */

.ic-wrapper {
  container: ic-wrapper / inline-size;
  margin-inline: auto;
  max-width: 1440px;
  padding-inline: clamp(1.125rem, 0.5472rem + 2.8892vi, 3.375rem);
}

.ic-flow > * + * { margin-block-start: var(--ic-flow-space, 1em); }

.ic-sidebar { display: flex; flex-wrap: wrap; gap: var(--ic-gutter); }
.ic-sidebar > :first-child { flex-basis: 20rem; flex-grow: 1; }
.ic-sidebar > :last-child { flex-basis: 0; flex-grow: 999; min-inline-size: 50%; }

.ic-grid {
  display: grid;
  gap: var(--ic-gutter);
  grid-template-columns:
    repeat(var(--ic-grid-placement, auto-fill), minmax(var(--ic-grid-min, 16rem), 1fr));
}

.ic-breakout { inline-size: calc(50% + 50cqw); margin-inline: auto; }

.ic-prose { max-inline-size: 65ch; }

/* 元件邊框：原站實測 4px solid，是識別度的一部分（卡片無框、按鈕粗框）
   ⚠ 同時列 bundle 的 .ic-* 與探針頁的 .btn/[data-comp]（G-24：不加元素限定） */
.ic-button,
.btn, [data-comp="button"], [data-comp="button-primary"] {
  border: 4px solid var(--ic-primary-shade, #BC1A1A);
  border-radius: clamp(1.6875rem, 1.2541rem + 2.1669vi, 3.375rem);
}
.ic-button[data-variant="secondary"],
[data-comp="button-secondary"] {
  background-color: transparent;
  border: 4px solid var(--ic-ink, #2B2B2B);
}
.ic-badge { border: 2px solid var(--ic-ink, #2B2B2B); }
.ic-quote { border-inline-start: 4px solid var(--ic-primary, #E01616); }
.ic-work-card { border-block-start: 4px solid var(--ic-ink, #2B2B2B); }
.ic-input,
.input, [data-comp="input"] { border: 1px solid var(--ic-ink, #2B2B2B); }

/* hover / focus 狀態：原站 interactionRules 實測 8 條，
   按鈕 hover 換底色、連結 hover 加粗底線、
   focus 環用 --focus-color（#e01616）*/
.ic-button:hover,
.btn:hover, [data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  background-color: var(--ic-dark, #2B2B2B);
  border-color: var(--ic-dark, #2B2B2B);
  color: var(--ic-light, #F8F3EC);
}
.ic-button[data-variant="secondary"]:hover,
[data-comp="button-secondary"]:hover {
  border-color: var(--ic-primary, #E01616);
  color: var(--ic-accent-text, #BC1A1A);
}
.ic-link:hover,
[data-comp="link"]:hover {
  color: var(--ic-accent-text, #BC1A1A);
  text-decoration-thickness: 4px;
}
.ic-button:focus-visible,
.ic-link:focus-visible,
.ic-input:focus-visible,
.btn:focus-visible, [data-comp="button"]:focus-visible,
[data-comp="input"]:focus-visible, [data-comp="link"]:focus-visible {
  outline: 2px solid var(--ic-focus, #E01616);
  outline-offset: 2px;
}

@container ic-card (width < 22rem) {
  .ic-card__title { font-size: var(--ic-text-h5); }
  .ic-card__body  { font-size: var(--ic-text-meta); }
}

@keyframes ic-punctuation-blink {
  0%, 45%  { opacity: 1; }
  50%, 95% { opacity: 0; }
  100%     { opacity: 1; }
}
```
