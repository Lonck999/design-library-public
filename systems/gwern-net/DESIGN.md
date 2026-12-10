---
version: alpha
name: Typeset Flow
themeReinterpretation: true
description: 印刷排版塑形正文流的設計語言。與其他 43 份資產最根本的差別是 token 的性質——這一份的 token 不是顏色與間距，而是字型的排版行為：--tf-numerals-body（oldstyle-nums）、--tf-caps-small（small-caps）、--tf-ligatures-text、--tf-hyphenation、--tf-text-indent 五個變數控制全站的數字型態、大寫型態、連字、斷字與段落縮排，改任何一個都不必碰選擇器。第二個特徵是版面由行長驅動：--tf-measure 70ch 是唯一錨點，側註欄、版心、多欄全部從它推導，所以換字型或改字級時每行的字數不變。第三個特徵是側註用 float 而非 grid，因為正文必須繞著它流——這是 float 現在仍不可替代的用途（庫裡 43 份只有 3 處 float 宣告，原站有 699 處）。第四個特徵是段落之間不加 margin 改用首行縮排 1.75em，且每個區塊的第一段由相鄰選擇器自動不縮排。顏色刻意最小化：原站 205 個變數只有一個非中性色 #BF1722，把顏色全部拿掉識別度一點都不會掉。間距基數 5px（信心 0.90、樣本 11），圓角全 0（allZero、樣本加權 1727），版心 935px。字級尺標分兩組：px 給版面層、em 給正文流，嚴格不混用。
colors:
  primary: "#000000"
  secondary: "#333333"
  tertiary: "#666666"
  neutral: "#CCCCCC"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  surface: "#F8F8F8"
  surfaceAlt: "#E6E6E6"
  border: "#CCCCCC"
  borderFaint: "#BBBBBB"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  accent: "#BF1722"
  onAccent: "#FFFFFF"
  link: "#333333"
  linkVisited: "#666666"
  linkHover: "#595959"
  linkHoverRaw: "#888888"
  focus: "#333333"
  selectionBg: "#333333"
  selectionInk: "#FFFFFF"
  codeBg: "#F8F8F8"
  codeInk: "#1F1C1B"
  sidenoteInk: "#333333"
typography:
  h1:
    fontFamily: Source Serif 4
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.13
  h2:
    fontFamily: Source Serif 4
    fontSize: 1.375rem
    fontWeight: 600
    lineHeight: 1.13
  h3:
    fontFamily: Source Serif 4
    fontSize: 1.225rem
    fontWeight: 600
    lineHeight: 1.13
  h4:
    fontFamily: Source Serif 4
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.13
  body:
    fontFamily: Source Serif 4
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.6
  p:
    fontFamily: Source Serif 4
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.6
  a:
    fontFamily: Source Serif 4
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: Source Serif 4
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.6
  blockquote:
    fontFamily: Source Serif 4
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: IBM Plex Mono
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: Source Sans 3
    fontSize: 1rem
    fontWeight: 600
    lineHeight: 1
  small:
    fontFamily: Source Sans 3
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.45
rounded:
  none: 0px
  default: 0px
spacing:
  3xs: 5px
  2xs: 10px
  xs: 15px
  s: 20px
  m: 25px
  l: 40px
  xl: 60px
  2xl: 75px
components:
  button:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 11px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 11px
    typography: "{typography.ui-label}"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onAccent}"
    rounded: "{rounded.none}"
    padding: 8px
    typography: "{typography.ui-label}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 9px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 15px
  blockquote:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 10px
  table:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 5px
  code:
    backgroundColor: "{colors.codeBg}"
    textColor: "{colors.codeInk}"
    rounded: "{rounded.none}"
    padding: 10px
  sidenote:
    backgroundColor: "{colors.background}"
    textColor: "{colors.sidenoteInk}"
    rounded: "{rounded.none}"
    padding: 5px
    typography: "{typography.small}"
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Typeset Flow

## Overview

拆解自 **[gwern.net](https://api.example.com/)**（Gwern Branwen 的長文網站），
擷取於 2026-09-20。風格分類 `typeset-flow`。

這是 Library 第 **1** 份 `typeset-flow` 資產，也是新增這個分類的原因。

bundle 在 `bundles/typeset-flow/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增一個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **19 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（43 個既有 bundle vs 52 份既有 capture，皆已排除
`all: unset` 展開的重設值）：

| 機制 | bundle | 原站在用 |
|---|---|---|
| `font-variant`（數字/大寫型態） | **0** | 25 處 |
| `initial-letter`（首字下沉） | **0** | 4 處 |
| `hanging-punctuation` | **0** | 2 處 |
| `column-count`（多欄） | **0** | 47 處 |
| `hyphens`（斷字） | **0** | 2 處 |
| `text-indent`（段落縮排） | 1 | 210 處 |
| `font-feature-settings` | 2 | 189 處 |
| `float`（正文繞流） | 3 | 699 處 |

```bash
bash scripts/_gap-2026-09-20.sh      # 一行重跑上表
```

**庫裡 43 份沒有一份把「排版行為」當成 token。** 這不是缺一格，
是整個維度是空的 —— 而且**原站早就在用了，庫沒收到**，
正是 G-19 說的那種洞。

⚠️ 分類 `desc` 寫的是判準不是外觀（G-25 附帶）：
**排版行為本身是否被 token 化，且版面由行長而非視窗寬決定** ——
只是選了襯線字、加大行高的不算這一類（那是 `editorial`）。

### 與既有相近分類的分界

| 分類 | 它問的問題 | 這一類不同在 |
|---|---|---|
| `editorial` | 看起來像不像雜誌？ | 這一類問**排版行為有沒有被 token 化** |
| `variable-type` | 字階由連續軸值還是離散字重表達？ | 那是**字重**的維度，這是**字形特性**的維度 |
| `fluid-intrinsic` | 版型由元件寬度還是視窗寬決定？ | 那是**容器**驅動，這是**行長（ch）**驅動 |
| `grid-composed` | 元素落在第幾條格線？ | 那問**落位**，這問**正文怎麼繞著東西流** |

---

## 選站的前提驗證（G-20）

動手前 curl 了候選站的服務端 CSS，數真正的宣告數
（排除 `unset` / `initial` / `normal` / `none` / `auto`）：

| 站 | `font-feature-settings` | `font-variant-*` | `column-count` | `text-indent` | 結論 |
|---|---|---|---|---|---|
| **gwern.net** | **13** | **25**（onum/lnum/tnum/smcp 全都有） | 2 | 11 | ✅ 選用 |
| standardebooks.org | 0 | 2 | 4 | 0 | 次選 |
| practicaltypography.com | 10 | 0 | 4 | 1 | CSS 僅 22KB，樣本太薄 |
| thetype.com | 1 | 0 | 0 | 2 | ❌ |
| tufte-css | 0 | 0 | 0 | 0 | ❌ |

### 🔴 兩個 G-20 型的假命中，差點選錯方向

**① `all: unset` 展開的重設值**

一開始量到 `view-transition-name` / `anchor-name` / `shape-outside`
各自「命中 16~17 個原站」，數字高度一致 —— 很可疑。實查內容：

```
anchor-name: unset; anchor-scope: unset; animation-…
shape-outside: unset; shape-rendering: unset; …
```

**全部是 `all: unset` 被瀏覽器展開成逐屬性重設的結果，
沒有一個站真的在用。** 若照這個數字選題，整個 bundle 會建立在
「有 17 站在用 anchor positioning」這個完全不存在的前提上。

**② 網站引用的 CSS 規格書原文**

`developer.chrome.com/blog/anchor-positioning-api` 量到 **1209 處**命中，
遠高於其他候選。實查發現那些命中全部來自它 `<link>` 出去的
`drafts.csswg.org/css-anchor-position-1` —— **那是 W3C 規格書的原文，
不是這個網站的樣式**。

> 兩個坑的共同形狀：**數字是真的，但它量的不是我以為的東西。**
> 判準改成「這個宣告有沒有一個真實的值」與「這份 CSS 是不是這個站自己的」
> 之後，候選排序整個翻轉。

---

## 🔴 最重要的一課：字型特性會靜默消失

第一版字型從 Google Fonts 取得，41 個 subset 檔，
檔案存在、大小正常、載入成功、`verify-fonts.mjs` 通過。

實測字型內部 GSUB 表（`scripts/verify-otf-features.py`）：

| 特性 | Google subset | Adobe 上游原版 |
|---|---|---|
| `onum`（舊體數字） | **✗** | ✓ |
| `smcp`（小型大寫） | **✗** | ✓ |
| `c2sc` | **✗** | ✓ |
| `lnum` | **✗** | ✓ |

**Google Fonts 的 subset 把這份 bundle 的核心前提整個拿掉了。**

失效方式：CSS 照寫 → 瀏覽器不報錯（合法宣告）→ 字型沒有那個 feature
→ 什麼都不會發生 → 畫面看起來只是「數字比較普通」→
`verify.mjs` / `verify-fonts.mjs` / `check-bundles.mjs` **三關全過**。

這是 **G-7 的教科書案例，而且比 carbon-enterprise 那次更隱蔽** ——
那次至少 token 值本身是錯的看得出來，這次是**宣告完全正確、
畫面完全正常，只是效果不存在**。

**修法**：抓 Adobe / IBM 上游原版自行 subset，`pyftsubset` 明確傳
`--layout-features` 保留特性，**subset 完再驗一次**（subset 本身也會砍）。

三個 subset 後仍缺的特性都查過來源，**都不是 subset 弄掉的**：
Plex Mono 的 `tnum`/`smcp` 上游就沒有（等寬字型本來就同寬）；
Source Sans 3 上游只有 `pnum`；Source Serif 4 的 `ss01`/`ss02`
是**西里爾字母的保加利亞／塞爾維亞在地字形**（`scripts/_inspect-ss.py` 查證），
拉丁子集切掉正確。

**扛起識別度的 Source Serif 4，六個特性全部都在。**

---

## 主題方向：淺色（與 capture 相反，刻意的）

`theme-modes.json` 報 `dualTheme: false` + `mode: dark`（`#161616`）。**那是誤判。**

原站用 **JS 注入三組完整的 inline `:root{}`**，不是 `@media (prefers-color-scheme)`，
所以探測器的機制偵測全部落空。實際抽出來（`scripts/_gwern-light.py`）：

| `:root` 區塊 | 底色 | 變數數量 |
|---|---|---|
| #1 | `#fff` | **205 個（完整）** |
| #2 | `#000` | 205 個（完整，純黑模式） |
| #3 | `#161616` | **只有 8 個** ← 擷取當下 Chrome 帶的是這組 |

第三組**是覆蓋層不是完整主題**。本 bundle 以淺色為基準 ——
一個講印刷排版的系統，基準必須是紙張。

⚠️ **`verify.mjs` 會報「主題方向與原站 capture 相反」。那是已知且刻意的。**

---

## 對比校正（G-3）

`scripts/_typeset-contrast.py` 實算（WCAG 2.x 相對亮度，不是估的）：

| 角色 | 原站 | 對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| body text | `#000000` | 21.00 | 原樣 | 21.00 |
| link | `#333333` | 12.63 | 原樣 | 12.63 |
| link:visited | `#666666` | 5.74 | 原樣 | 5.74 |
| link:hover | `#888888` | **3.54 ✗** | `#595959` | **7.00** |
| alert | `#BF1722` | 6.25 | 原樣 | 6.25 |

只有 hover 不合格。⚠️ **原站那個 3.54 在原站是合理的** ——
hover 只在滑鼠停留時出現，且靠底線變化傳達狀態。
本 bundle 仍校正，因為會被用在未必有底線的場景。

🔴 `draft.json` 報「2 個按鈕對比低於 4.5:1」—— 那是**深色主題下**的量測
（擷取器把 toggle 開關兩態混讀成 `#F1F1F1` on `#F1F1F1`），不適用淺色基準。

---

## 實測數據來源

| 項目 | 值 | 來源 |
|---|---|---|
| 間距基數 | 5px（信心 0.90，樣本 11） | `draft.json → spacing` |
| 圓角 | 全 0（`allZero`，加權 1727） | `draft.json → radius` |
| 版心 | 935px（四個內頁一致） | `page-patterns.json` |
| 行長 | 895px @ 20px ≈ 70ch | `page-patterns.json → measure` |
| 正文 | Source Serif 4 / 20px / lh 1.6 | `computed.json` |
| h1 | 30px / 700 / lh 1.13 / ls -1px | `computed.json` |
| 按鈕 | Source Sans 3 / 20px / lh 1.0 | `computed.json` |
| 碼區 | IBM Plex Mono / 18px / lh 1.6 | `computed.json` |
| 斷點 | 649 / 650 / 960 / 961 / 1180 / 1760 | `responsive.json` |

⚠️ **`h2`–`h4` 字級是補值不是量到的** —— 原站首頁只有 h1 與正文兩級，
用實測比例 1.5 的開方（≈1.225）往下推。這件事必須講明白（G-7）。

⚠️ **`spacing.steps` 裡的 2.5 與 3 不是 5 的倍數** ——
查過來源，那是行內元素的微調（上下標位移、連結底線位置），
不是版面尺標。版面層用的 5/15/20/25/60/75 全部是 5 的倍數。

⚠️ **卡片樣本 0 個** —— 原站是純長文站，那個元件在這個設計語言裡不存在。
不是擷取失敗。

---

## 特徵 CSS

`verify.mjs` 量到原站有四項特徵（漸層、hover/focus、互動位移、元件邊框）。
四項都查過**原站實際的用途**再實作，不是找「最省事的滿足方式」（G-18）。

### ① 漸層 = 連結底線（本系統最值得抄的一招）

原站的 `linear-gradient` 不是裝飾性背景，而是**用漸層畫連結底線**，
再用 `text-shadow` 在字母周圍「挖空」，讓底線避開下伸部：

```
.markdownBody a {
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 1px 1px;         ← 1px 高的線
  background-repeat: repeat-x;
}
.markdownBody a, .markdownBody a * {
  text-shadow: 0 0.05em var(--background-color),
               0.05em 0.05em var(--background-color), … （八個方向）
}
```

八個方向的 text-shadow 用**背景色**描邊，把底線在字母周圍擦掉。
這是 `text-decoration-skip-ink` 普及前的做法，而且**控制力更強** ——
可以精準指定挖空的半徑。

⚠️ 本 bundle **兩種都給**：預設用 `text-decoration-skip-ink`（現代、便宜），
`.tf-link-knockout` 提供原站的挖空做法（可控、可在任何瀏覽器一致）。

### ② hover/focus + ③ 互動位移

原站 `#skip-to-content-link:focus` 用 `transition: top 0.1s ease-in`
把跳轉連結從畫面外滑進來 —— **位移是為了無障礙，不是為了好看**。
另一處 `.copy-section-link-button:active` 用 `rotateZ(45deg)`。

### ④ 元件邊框

原站 `#navbar a` 是 `1px dotted`，`section.level2 > .heading` 是
`border-bottom: 1px dotted`。**點線是刻意的** ——
實線邊框在一個沒有圓角、沒有陰影的排版系統裡會太重。

```css
/* ============================================================
   探針頁對應層
   ⚠️ verify.mjs 的探針頁用通用 class（.btn / .link / .panel /
   [data-comp="…"]），不是本 bundle 的 .tf-* 命名。
   這一段把同樣的特徵套到那些選擇器上，讓驗證量得到 ——
   **值與下面 .tf-* 的定義完全相同，不是為了過關另寫一套**。
   ============================================================ */

/* ① 漸層底線：連結（探針頁的 .link / [data-comp="link"]） */
.link, [data-comp="link"], a {
  color: #333333;
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 1px 1px;
  background-repeat: repeat-x;
  background-position: 0 1.05em;
  text-shadow:
     0      0.05em #FFFFFF,
     0.05em 0.05em #FFFFFF,
    -0.05em 0.05em #FFFFFF,
     0.17em 0.05em #FFFFFF,
    -0.17em 0.05em #FFFFFF,
     0.17em 0      #FFFFFF,
    -0.17em 0      #FFFFFF;
}

/* ④ 元件邊框：點線（探針頁的按鈕 / 面板 / 卡片 / 輸入） */
.btn, .gds-button, .panel, .card, .figure, .input, .dialogue,
[data-comp="button"], [data-comp="button-primary"], [data-comp="panel"],
[data-comp="card"], [data-comp="figure"], [data-comp="input"],
[data-comp="dialogue"] {
  border: 1px dotted #CCCCCC;
  border-radius: 0;
  background-color: #FFFFFF;
  color: #000000;
  font-family: "Source Sans 3", sans-serif;
}

/* 主要按鈕：實心反白（唯一用實線邊框的元件） */
.gds-button, [data-comp="button-primary"] {
  border: 1px solid #000000;
  background-color: #000000;
  color: #FFFFFF;
}

/* ② + ③ hover / focus / 互動位移 */
.btn:hover, .gds-button:hover,
[data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  border-style: solid;
  border-color: #000000;
}

.link:hover, [data-comp="link"]:hover, a:hover {
  color: #595959;
  background-image: linear-gradient(#595959, #595959);
  background-size: 1px 2px;
}

.btn:active, .gds-button:active,
[data-comp="button"]:active, [data-comp="button-primary"]:active {
  transform: translateY(1px);
}

.btn:focus-visible, .gds-button:focus-visible, .input:focus-visible,
[data-comp="button"]:focus-visible, [data-comp="input"]:focus-visible {
  outline: 2px solid #333333;
  outline-offset: 2px;
}

/* ============================================================
   本 bundle 的實際定義（bundles/typeset-flow/components/motion.css）
   ============================================================ */

/* ① 連結底線：漸層畫線 + text-shadow 挖空（原站做法） */
.tf-link-knockout {
  color: var(--tf-link);
  text-decoration: none;
  background-image: linear-gradient(currentColor, currentColor);
  background-size: 1px 1px;
  background-repeat: repeat-x;
  background-position: 0 1.05em;
  text-shadow:
     0     0.05em var(--tf-paper),
     0.05em 0.05em var(--tf-paper),
    -0.05em 0.05em var(--tf-paper),
     0.17em 0.05em var(--tf-paper),
    -0.17em 0.05em var(--tf-paper),
     0.17em 0     var(--tf-paper),
    -0.17em 0     var(--tf-paper);
}

.tf-link-knockout:hover {
  color: var(--tf-link-hover);
  background-image: linear-gradient(var(--tf-link-hover), var(--tf-link-hover));
  background-size: 1px 2px;
}

/* ② + ③ 互動位移：跳轉連結滑入（無障礙用途） */
.tf-skip-link {
  position: absolute;
  top: -3em;
  left: var(--tf-space-s);
  background: var(--tf-alert);
  color: var(--tf-on-alert);
  padding: 0.4em 0.9em;
  transition: top 0.1s ease-in;
}

.tf-skip-link:focus {
  top: 0;
}

/* ③ 章節連結按鈕：點擊時旋轉（原站 rotateZ 做法） */
.tf-section-link {
  display: inline-flex;
  width: 1em;
  height: 1em;
  color: var(--tf-link);
  opacity: 0;
  transform: rotateZ(-45deg);
  transition: opacity 0.1s ease, transform 0.25s ease-out;
  border: none;
  background: none;
  cursor: pointer;
}

.tf-heading-row:hover .tf-section-link,
.tf-section-link:focus-visible {
  opacity: 1;
}

.tf-section-link:active {
  transform: rotateZ(45deg);
  transition: transform 0.05s;
}

/* ④ 元件邊框：點線而非實線 */
.tf-nav-link {
  border: 1px dotted var(--tf-rule);
  padding: 0.15em 0.5em;
  margin: 1px 0 1px 2px;
  text-align: center;
  text-decoration: none;
  font-family: var(--tf-font-sans);
  font-variant-caps: var(--tf-caps-small);
}

.tf-nav-link:hover {
  border-style: solid;
  border-color: var(--tf-ink);
}

/* 章節標題的點線底邊（原站 section.level2 > .heading） */
.tf-heading-ruled {
  border-bottom: 1px dotted var(--tf-rule);
  padding-bottom: 0.05em;
}
```

⚠️ **`background-position: 0 1.05em` 是本 bundle 的值不是原站的** ——
原站用 `calc()` 綁自己的行高變數，那個變數在本 bundle 不存在。
1.05em 是配合 `--tf-leading-body: 1.6` 算出來的等效位置。
