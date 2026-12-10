---
version: alpha
name: Tether Stack
description: '浮層的「位置」與「尺寸」都由錨定關係算出的系統，而不是由座標與寬高數字算出。第一個特徵是尺寸也能宣告成關係：width: anchor-size(width) 讓浮層跟錨點同寬、width: anchor-size(--named width) 跟具名錨同寬、margin: anchor-size(height) 用錨點的高當外距——實測把錨點寬度改成 333px，浮層寬度由 196px 變成 333px（scripts/_ts-sizelink2-2026-10-01.mjs）。這是全庫 55 個 bundle 原本 0 個有的能力，且與既有 anchored-overlay 的具名尺標（xsmall/small/medium/large/xlarge）是互斥的設計選擇：具名尺標讓「浮層多大」由它是哪一類浮層決定，anchor-size 讓它由貼著誰決定，同一個元件同時吃兩者會出現「宣告了 medium 卻被錨點拉寬」這種沒有訊號的行為。第二個特徵是退路是有序階梯而且真的會換：原站有 4 個 @position-try 具名方案（--bottom-left / --top-right / --bottom-right / --bottom-left-combined）與 5 個使用 position-try-fallbacks 的元素，實測 1440px 縮到 420px 後 3/5 個浮層真的換了方案（align-left → align-right），另 2 個因為仍有空間所以不動，那是正確行為不是失效。flip-block/flip-inline/flip-start 這類戰術翻面與具名方案是兩種不同性質的補救，前者把定位鏡射到對面、後者換一整組宣告（可以連 width/height 一起換），不要用在同一個元件上。第三個特徵是 z-index 退場：原站全站 z-index 只出現 1 次，浮層疊序靠 top layer 的開啟順序決定（後開的在上面），對照既有 bundle 用了 z-index 64 處。主題機制與既有那份相反：原站的 @media (prefers-color-scheme: dark) 規則只有 1 條、只覆寫 5 個語意 token（--action/--bg/--border/--callout/--button-text/--text），品牌色與五階灰完全共用，代價是無法只改深色但換來「一套色在兩種底色下都成立」。色彩只有 3 個寫死的真值（brand-blue/pink/orange 的 lch()），五階灰的色相鎖在 229.55deg 完全不動、只有 L 與 C 在變，所以它們是帶著品牌藍的冷灰而不是中性灰——這是為什麼深色底 #0F242C 看起來是墨藍不是純黑。間距基數刻意留空：extract 實測最佳候選 5 的整除率僅 0.13，那批數值（8.82/17.64/22.932/30.378）是 em 換算的餘數而不是等差尺標。按鈕邊框是 3px solid rgba(0,0,0,0)——幾何先佔位、focus 只換顏色不換寬度，所以按鈕不會在互動時跳動；圓角是非對稱橢圓角 4.9px 9.8px（= 0.25em/0.5em @ 19.6px），會隨字級縮放。⚠ 兩個會靜默咬人的坑：anchor-name 可以重複且撞名不報錯（原站有兩個元素都叫 --my-anchor，anchor-size() 解析到的是較近的那一個，正解是用 anchor-scope 把可及範圍關進子樹）；position-anchor 的 computed 初始值是 normal 而不是 none（判斷「有沒有錨定」時寫錯這個值會把整個 DOM 都算成有）。'
colors:
  primary: "#A70043"
  secondary: "#266478"
  tertiary: "#D2E3E9"
  neutral: "#536972"
  background: "#FFFFFF"
  text: "#0F242C"
  ink: "#0F242C"
  surface: "#FFFFFF"
  border: "#536972"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  brandBlue: "#266478"
  brandPink: "#E50073"
  brandPinkLight: "#FF3487"
  gray1: "#E0EAEE"
  gray2: "#778084"
  gray3: "#536972"
  gray4: "#2C4149"
  gray5: "#0F242C"
  callout: "#D2E3E9"
  overlayBg: "#266478"
  overlayBorder: "#778084"
  anchorBg: "#E50073"
  darkBackground: "#0F242C"
  darkText: "#FFFFFF"
  darkAction: "#FF3487"
  darkBorder: "#778084"
  darkCallout: "#2C4149"
typography:
  h1:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 48.7px
    fontWeight: 700
  h2:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 36.6px
    fontWeight: 700
  h3:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 22.9px
    fontWeight: 700
  p:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 19.6px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 19.6px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 19.6px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 19.6px
    fontWeight: 700
    lineHeight: 1.4
  code:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Consolas, Monaco, "Andale Mono", "Ubuntu Mono", monospace'
    fontSize: 19.6px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, "Helvetica Neue", helvetica, arial, sans-serif'
    fontSize: 19.6px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  s: 4.9px
  m: 9.8px
spacing:
  2xs: 2px
  xs: 4px
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
components:
  button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.s}"
    padding: 16px
    typography: "{typography.button}"
  button-accent:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.s}"
    padding: 16px
    typography: "{typography.button}"
  anchor:
    backgroundColor: "{colors.anchorBg}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.none}"
    padding: 12px
  overlay:
    backgroundColor: "{colors.overlayBg}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.s}"
    padding: 12px
  card:
    backgroundColor: "{colors.callout}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: 24px
  code:
    backgroundColor: "{colors.callout}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 12px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: 12px
  link:
    textColor: "{colors.primary}"
    typography: "{typography.a}"
---

# Tether Stack

## Overview

拆解自 **[anchor-positioning.oddbird.net](https://api.example.com/)**
（OddBird 的 CSS Anchor Positioning Polyfill 示範站，**BSD-3-Clause**），
擷取於 2026-10-01。風格分類 `anchored-overlay` —— 這個分類的第 **2** 份，補滿 2/2。

一句話：**位置是關係，尺寸也是。**

---

## 為什麼收這一份（而不是「又一個錨定範例」）

`anchored-overlay` 的第 1 份拆 `primer.style`，而那份的實測結論是
**Primer 線上根本不跑錨定** —— `anchor-name` 生產端 0、
`position-anchor` 消費端 0（5 個元件頁全部），錨定路徑被
`[data-anchor-position]` 屬性開關擋著，實際走 JS 算座標塞 `--left/--top`。

它拆的是「規範怎麼寫」。這一份補的是**「瀏覽器實際怎麼算」**。

實測對照（`scripts/_ts-anchor-live2-2026-10-01.mjs`，可重跑）：

| | primer（第 1 份） | **oddbird（本份）** |
|---|---|---|
| `anchor-name` producers | 0 | **37** |
| `position-anchor` consumers | 0 | **22** |
| `position-try-fallbacks` 使用者 | 0 | **5** |
| `@position-try` at-rules | 0（線上） | **4** |
| 規則層 `anchor()` | 0（線上） | **32 條** |
| 規則層 `anchor-size()` | 0 | **3 條** |
| 全站 `z-index` | — | **1 次** |

### 真正的新增價值：`anchor-size()`

全庫 55 個 bundle 的 grep 實測：

| 能力 | 哪些 bundle 有 |
|---|---|
| `anchor-scope` | 只有 `anchored-overlay` |
| `position-area` | `anchored-overlay`、`transit-sequence` |
| **`anchor-size(`** | 🔴 **全庫 0** |
| **`position-visibility`** | 🔴 **全庫 0** |

所以這份不是「同一個題目再做一次」，是**把「尺寸」也納入關係宣告**。

---

## 選站的前提驗證（G-14 / G-20）

先 `curl` 候選站的服務端 CSS＋HTML 數關鍵字，命中不足就換站：

| 候選 | `anchor-name` | `@position-try` | `anchor-size(` | 判定 |
|---|---|---|---|---|
| open-props.style | 0 | 0 | 0 | ❌ 講設計 token 但沒錨定 |
| una.im/anchor-tool | — | — | — | ❌ 404 |
| open-ui.org（popover 頁） | 0 | 0 | 0 | ❌ popover 379 次但錨定全 0 |
| anchor-tool.com | 2 | 0 | 0 | △ 只 6.5KB，拆不出系統 |
| **anchor-positioning.oddbird.net** | **70** | **11** | **7** | ✅ 三軸都有分量 |

> ⚠️ **「講這個題目的站」跟「真的用了的站」是兩回事**（G-20 同型）。
> `open-ui.org` 是 popover／anchor 規格的官方推廣站，
> popover 出現 379 次，但 `anchor-name` / `position-anchor` **全 0**。

另外驗過的兩條否決：

- **Pico CSS v2**（原本要補 `form-stateful`）—— 實測 `aria-invalid` 52 次、
  `:user-invalid` **0 次**。它是**屬性驅動**的，而既有的 `verdant-form`
  整份的主張正是「用 `:user-invalid` 取代手寫 class／屬性」——
  🔴 **收它會變成把既有那份對照表裡的「❌ 一般做法」單獨做成一份 bundle。**
- **`vertical-writing` 候選**（aozora / 新潮社 / kotenseki / vivliostyle / kakuyomu）
  —— `writing-mode: vertical-rl` 命中最高的 kakuyomu 只有 3 次，
  且 `text-combine-upright` / `ruby-position` / `text-emphasis` 全 0，
  拆不出既有 `tategaki-column` 之外的東西。

---

## 🔴 這份拆的是什麼、不是什麼（G-27）

**拆的是**：這個站**線上真的在算**的錨定關係 —— 位置、退路、尺寸連動。

**不是**：「這是一套產品級的設計系統」。它是技術示範站，
實測 390px 寬度下 `overflowPct: 52`（超過一半元素溢出），
本 bundle 的 `.ts-page` 補了 `min-width: 0` 與 `overflow-x: clip`，
**刻意不照抄這個缺陷**。

---

## 三個識別特徵

### 1. 尺寸也是關係（全庫首次）

```css
/* 隱式：跟著自己的 position-anchor */
#panel { position-anchor: --btn; width: anchor-size(width); }

/* 具名：直接指定跟哪一個錨 */
#panel { width: anchor-size(--btn width); }

/* 不只服務定位：用錨點的高當外距 */
#panel { margin: anchor-size(height); }
```

原站三處實測用法：

| 選擇器 | 宣告 |
|---|---|
| `#my-target-fallback, #my-target-fallback-2` | `width: anchor-size(width)` |
| `#my-target-size` | `width: anchor-size(--my-anchor width)` |
| `#my-target-anchor-size-extended` | `right: anchor-size(width)` ＋ `margin-*: anchor-size(height)` ×4 |

**實測連動**（`scripts/_ts-sizelink2-2026-10-01.mjs`）：
把錨點 width 改成 333px → 浮層 width 由 196px 變 **333px** ✅

### 2. 退路是有序階梯，而且真的會換

兩種性質不同的補救，原站分開用：

| | 戰術翻面 | 具名方案 |
|---|---|---|
| 寫法 | `position-try-fallbacks: flip-block, flip-inline, flip-start` | `position-try-fallbacks: --bottom-left, --top-right` |
| 做什麼 | 把定位**鏡射**到對面 | 換**一整組宣告**（可含 width/height） |
| 適合 | 方向可換的選單 | 需要連尺寸一起改的面板 |

**實測鑑別力**（1440px → 420px，量每個浮層落在哪一側）：

```
#my-target-fallback              align-left → align-right   ✅ 換了
#my-target-fallback-2            align-left → align-right   ✅ 換了
#my-target-try-tactics-combined  left-of    → align-right   ✅ 換了
#my-target-try-tactics           （空間仍足，不動）
#my-target-try-tactics-2         （空間仍足，不動）
```

🔴 **3/5 真的換了方案**。沒換的兩個是因為還有空間 —— 那是正確行為。

> ⚠️ `flip-start` 鏡射的是**軸**（block/inline 對調），不是「翻到上面」。
> 在直排或 RTL 下結果會跟直覺不同。

### 3. z-index 退場

原站全站 `z-index` **只出現 1 次**。對照全庫既有 bundle 用了 **64 處**。

疊序改由 top layer 決定：進了 top layer 的永遠在一般內容之上，
同在 top layer 時**後開的在上面**。

> 這個特徵的「程式碼」是**沒有程式碼** ——
> 要讓 B 蓋在 A 上，就晚一點呼叫 `B.showPopover()`。

---

## 主題機制

原站的 `@media (prefers-color-scheme: dark)` 規則**只有 1 條**，
只覆寫 5 個語意 token（實測原文）：

```css
@media (prefers-color-scheme: dark) {
  html {
    --action:      var(--brand-pink-light);
    --bg:          var(--gray-5);
    --border:      var(--gray-2);
    --callout:     var(--gray-4);
    --button-text: var(--text);
    --text:        white;
  }
}
```

🔴 **這與第 1 份（Primer）是相反的選擇**：
Primer 寫兩組完整的值（52 個 dark 選擇器 / 41 個 light），
這一份只換語意層，品牌色與五階灰完全共用。

| | Primer | **本份** |
|---|---|---|
| 深色 token 數 | 翻倍 | **+5** |
| 能不能只改深色 | ✅ | ❌ |
| 改一個灰階的影響 | 只影響該主題 | **兩個主題同時變** |

實測色值：

| token | light | dark |
|---|---|---|
| `--bg` | `#FFFFFF` | `#0F242C` |
| `--text` | `#0F242C` | `#FFFFFF` |
| `--action` | `#A70043` | `#FF3487` |
| `--border` | `#536972` | `#778084` |
| `--callout` | `#D2E3E9` | `#2C4149` |

頁面對比 **16.04:1 在兩個主題下完全相同** —— 它就是同一組色互換前後景。

### 色彩只有 3 個真值

```
--brand-blue   lch(38.953% 23.391 229.55deg)   #266478
--brand-pink   lch(50.161% 77.603 3.8969deg)   #E50073
--brand-orange lch(70.149% 72.526 55.336deg)
```

五階灰全部是同一個色相拉亮度拉出來的，**色相 229.55deg 完全不動**：

```
--gray-1  lch(91%     4.391 229.55deg)   #E0EAEE
--gray-2  lch(52.953% 4.391 229.55deg)   #778084
--gray-3  lch(42.953% 10.391 229.55deg)  #536972
--gray-4  lch(25.953% 10.391 229.55deg)  #2C4149
--gray-5  lch(12.953% 10.391 229.55deg)  #0F242C
```

🔴 所以它們**不是中性灰，是帶著品牌藍的冷灰** ——
這是為什麼深色底看起來是墨藍而不是純黑。
⚠️ 換成 `#888` 系列的真中性灰會讓 `--callout` 與頁面底色失去同族關係，冷調會散掉。

---

## 量測到的尺標

### 間距基數：**未測得**（刻意留空）

```
base: null   measured: false
reason: 最佳候選 5 的整除率僅 0.13（< 0.5），這批數值不構成等差尺標
steps: [6.66667, 8.82, 9.8, 14.64, 17.64, 19.6, 22.932, 30, 30.378, 58.8]
sampleCount: 11   sampleWeight: 648
```

那些小數是 **em 疊乘後的餘數**（內文 19.6px = 1.225 × 16）。
硬填一個 base 會是推測值。

⚠️ 但 **30px 是真的**：它是原站浮層與錨點之間的標準偏移
（`#my-target-inset-shorthand` 的 top/left 實測都是 30px），
所以 `--ts-gap-anchor` 保留原值，不併進尺標。

### 圓角：非對稱橢圓角

按鈕實測 `border-radius: 4.9px 9.8px` —— 兩個值，水平與垂直半徑不同。
它們是 `0.25em / 0.5em @ 19.6px` 換算來的，**會隨字級縮放**。

⚠️ 照抄時不要「簡化」成 5px：那會同時失去非對稱與相對性。

### 字型：`.no-webfonts`，但原因不是「原站沒用」

原站實測 **24 個 `@font-face`**，全部來自 `use.typekit.net`
（`freight-sans-pro` / `freight-text-pro` / `source-code-pro`）。
`freight-*` 是 Adobe Fonts 商業字型，授權綁註冊網域 ——
抓下來放進 bundle 再推上 GitHub 等於再散布。

⚠️ 也不只補 `source-code-pro`（它是 OFL、可散布）：
那會變成「等寬原生、其餘系統代用」的混搭，比整組用系統字體更不忠實。

🔴 而且**這份的識別度在幾何，不在字型** ——
三個特徵全是位置與尺寸的計算，換字型不影響任何一項。
（對照 `marginalia`：中文字型 211 個 subset 是它的核心，情況相反。）

---

## 版面：要為浮層留一條溢出走廊

實測 `page-patterns.json`，三個內頁的 grid 幾乎一致：

```
91.89px   1011~1023px   203~215px   91.89px
留白       內容           ← 浮層走廊   留白
```

🔴 **錨定版面的實務結論：浮層會超出內容欄。**
版面要預留一條走廊，否則浮層一翻面就被裁掉或撐出水平捲軸 ——
**退路（`position-try`）只有在真的有空間時才有東西可退。**

⚠️ 既有 bundle 的做法是給父層 `overflow: visible` ＋ z-index，
那解決了「看不看得到」，沒解決「放不放得下」。

RWD 實測：`@media` 只有 1 組（min-width 480），
`effectiveBreakpoints: []` —— 全部是流體縮放，不是斷點跳變。

---

## 🔴 兩個會靜默咬人的坑（本次實際踩到）

### 坑一：`anchor-name` 可以重複，撞名不報錯

原站有兩個元素都叫 `--my-anchor`（`#my-anchor` 410.4px、
`#my-anchor-size` 196px），而 `anchor-size(--my-anchor width)`
解析到的是**後者**。

我第一次測時改了前者的寬度 → 浮層完全不動，連測 5 個寬度都是 196px，
**看起來像「`anchor-size` 沒生效」**。逐一改每個同名候選才找到真因：

```
改 #my-anchor      → target 196 → 196   （不動）
改 #my-anchor-size → target 196 → 333   ✅
```

✅ **正解是 `anchor-scope`**：不必保證全域唯一，只要在子樹內唯一。
原站的列表項就是這樣寫的（`anchor-scope: --anchor-scope` 在 `li` 上）。

### 坑二：`position-anchor` 的 computed 初始值是 `normal`，不是 `none`

我第一版的量測腳本只排除 `'none'`，於是「有錨定的元素」報成
**1964 個（整個 DOM）**。判準必須是 `!== 'normal'`。

> 兩個坑的**共同形狀**：只寫一半、或判斷錯一個值，
> **都不會報錯，只是位置或大小「怪怪的」。**

---

## 交付前的驗證（G-7：內部一致 ≠ 來源正確）

既有三關（`verify` / `check-bundles` / `audit-render`）驗的是
「bundle 自己有沒有自相矛盾」。而**本份的識別度是「位置與尺寸的計算結果」**，
它們三個一律看不到 —— 跟 `nhs-forced` 那份「一般模式下看不見的設計」同型。

所以另外寫了 `scripts/_ts-claims-2026-10-01.mjs`：
開真瀏覽器載入 `examples/ui-kit.html`，量 computed 與實際 rect，**10/10 通過**。

| 驗什麼 | 怎麼判 |
|---|---|
| 前置：CSS 真的載到（含 `@import` 內層） | `@import`=7、rules=68、anchorRules=20 |
| ① 貼邊 | 浮層上緣距錨點下緣 4px、左緣對齊 0px |
| ② 尺寸連動（靜態） | **掃出所有** `width: anchor-size()` 的選擇器逐一驗 |
| ②b 尺寸連動（動態） | 改錨點寬度 4 次，浮層 4/4 跟上 |
| ③ 退路生效 | 錨點釘視窗底部 → 浮層 below → **above** |
| ③b 退路達成目的 | 兩種擠壓下**都沒有**溢出視窗 |
| ⑤ `anchor-scope` | 改第一個欄位寬度，第二個的提示**不被波及** |
| ⑥ popover | 開啟後仍吃具名錨、`z-index: auto` |
| ⑦ 兩主題對比 | light / dark 各 12 個取樣全過 WCAG AA |

### 🔴 負向控制找到一個真的假綠

`scripts/_ts-negative-2026-10-01.sh` 逐一植入 4 個「不改顏色、不 crash」的 bug。
第一個植入（把 `anchor-size(width)` 換成寫死的 `12rem`）
**植入後仍然全綠** —— 因為當時的 ② 只量了 `ov-a` 一個元素，
而植入落在 `.ts-overlay--named`（`ov-c`）上。

> 🔴 **「驗了這個特徵」與「驗了每一個用到這個特徵的地方」是兩件事。**
> 已改成從 CSSOM 掃出所有宣告者再逐一驗，元素增減會自動跟上。

### 刻意偏離原站的一處

深色主題的強調按鈕**改用深色字**，不沿用原站的白字：

```
底 #FF3487（深色版 --ts-action）
  白字   #FFFFFF → 3.45   ⚠ 只過 AA-large
  深墨字 #0F242C → 4.65   ✅ 過一般 AA
```

原站深色版寫 `--button-text: var(--text)`（= white），量出來就是 3.45。
那在 19.6px 粗體下剛好合規，換成小字就不合格 ——
**bundle 是給人照抄的，不能把「剛好過」當預設。**

---

## Dos & Don'ts

### ✅ Do

- **具名錨用夠獨特的名字並配 `anchor-scope`** —— 撞名不會報錯
- **`anchor-name` 與 `position-anchor` 成對出現**，照抄時不要只抄一半
- **為浮層在版面上留一條溢出走廊** —— 沒空間的話退路無處可退
- **浮層要有自己的實底與邊框**，不要靠陰影表達「浮在上面」
- 需要「跟錨點同寬」時用 `anchor-size(width)`，**不要用 JS 量再寫回去**
- 想疊層時先問**是不是該用 top layer**，而不是加大 z-index

### ❌ Don't

- **不要把 `flip-*` 與具名 `@position-try` 用在同一個元件上** ——
  一個要換方向、一個要換整組值，同時存在時很難推論最後套用了哪個
- **不要混用具名尺標與 `anchor-size()`** ——
  會出現「宣告了 medium 卻被錨點拉寬」這種沒有訊號的行為
- **不要用 `<dialog>` 做選單** —— 它會搶焦點並鎖住背景，
  使用者只想看個下拉卻整頁不能動
- **不要用 `[open]` 選 popover** —— popover 沒有 `open` 屬性，
  樣式永遠不會套上且**沒有任何錯誤訊息**。用 `:popover-open`
- **不要判斷 `position-anchor !== 'none'`** —— 初始值是 `normal`
- **不要把五階冷灰換成中性灰** —— 會失去與 `--callout` 的同族關係
- **不要把圓角「簡化」成單一 px 值** —— 會失去非對稱與 em 相對性
- 不要照抄原站 390px 下的 52% 溢出
