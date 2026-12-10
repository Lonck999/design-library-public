---
version: alpha
name: Omnira Tactical HUD
description: 軍武抬頭顯示器語彙的作品集系統：純黑底單一橘、全站零圓角、按鈕外框是斜切八邊形而非矩形、四角括號取代邊框。
# 🔴 原站量到的 2 組陰影全部屬於 Framer 推廣徽章，不是這個設計的一部分。
#    實測（2026-09-10）：兩個帶陰影的元素，文字都是
#    「Create a free website with Framer, the website bui…」，
#    尺寸 138x36 / 140x38、圓角 10px 與 11px —— 而本系統全站零圓角。
#    真正屬於這個設計的陰影是 2x6 的橘色輝光（狀態指示點 .status-dot），
#    capture 的 shadows[] 沒有收錄它。
builderChrome: framer
colors:
  primary: "#FF9800"
  secondary: "#80B82C"
  tertiary: "#B3B3B3"
  neutral: "#FFFFFF"
  background: "#000000"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  inkMuted: "#B3B3B3"
  inkFaint: "#4D4D4D"
  surface: "#0D0D0D"
  surfaceRaised: "#1A1A1A"
  border: "#1A1A1A"
  borderStrong: "#333333"
  onPrimary: "#000000"
  status: "#80B82C"
  # 🔴 狀態點的輝光底：rgba(128,184,44,.14) 疊在純黑背景上的實際呈現。
  #    原本只寫在 .status-dot 的 box-shadow 裡，沒有 token ——
  #    但它在原站 backgrounds 統計裡 weight=144（比純綠的 36 還高），
  #    是真的會被看到的表面色。
  #    ⚠ 寫 hex 是為了讓 verify 能比對；實作時請用 rgba 版本，
  #      因為它要疊在會變的底色上（見特徵 CSS 的 .status-dot）。
  statusGlow: "#0F1605"
  focus: "#FF9800"
typography:
  display:
    fontFamily: Orbitron
    fontSize: 4rem
    fontWeight: 700
    lineHeight: 1.05
  h1:
    fontFamily: Orbitron
    fontSize: 4rem
    fontWeight: 700
    lineHeight: 1.05
  h2:
    fontFamily: Orbitron
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.22
  h3:
    fontFamily: Orbitron
    fontSize: 1.5rem
    fontWeight: 600
    lineHeight: 1.33
  h4:
    fontFamily: Orbitron
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.4
  body-lg:
    fontFamily: Chakra Petch
    fontSize: 1.125rem
    fontWeight: 400
    lineHeight: 1.6
  body-md:
    fontFamily: Chakra Petch
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Chakra Petch
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: Chakra Petch
    fontSize: 0.75rem
    fontWeight: 500
    lineHeight: 1.33
rounded:
  none: 0px
  xs: 2px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px
  xxxl: 32px
  xxxxl: 64px
  xxxxxl: 96px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 20px
    height: 44px
    typography: "{typography.ui-label}"
  button-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.onPrimary}"
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    rounded: "{rounded.none}"
    padding: 20px
    height: 44px
    typography: "{typography.ui-label}"
  button-ghost:
    backgroundColor: "{colors.background}"
    textColor: "{colors.inkMuted}"
    rounded: "{rounded.none}"
    padding: 20px
    height: 44px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 12px
    height: 48px
  tag:
    backgroundColor: "{colors.background}"
    textColor: "{colors.inkMuted}"
    rounded: "{rounded.none}"
    padding: 8px
  tag-active:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 8px
  link:
    textColor: "{colors.inkMuted}"
    typography: "{typography.ui-label}"
  link-hover:
    textColor: "{colors.primary}"
---

## Overview

拆解自 https://api.example.com/（Framer 模板），
`capturedAt: 2026-09-09T03:10Z`，**四頁全抓**：`/`、`/about`、`/works`、`/contact`
（capture slug 分別為 `omnira-home` / `omnira-about` / `omnira-works` / `omnira-contact`）。

它是**軍武抬頭顯示器（HUD）語彙套在作品集上**。整套系統的說服力不來自配色或字級 ——
黑底加橘色到處都是 —— 而來自一件事：**這個站沒有任何一個矩形是真的矩形**。
按鈕、面板、標籤的外框都是斜切八邊形，四角被削掉。
把切角換回直角或圓角，它立刻變成一個普通的深色作品集。

適合：技術產品、遊戲、資安、航太、硬體、開發工具的行銷頁。
不適合：長文閱讀、後台表格、需要親和感的消費性產品 ——
Orbitron 全大寫在超過三行時的可讀性會急速下降。

---

## 🔴 這個系統的識別度在哪

### 1. 切角八邊形 —— 而且原站不是用 CSS 做的

`computed.json` 裡九顆按鈕的 `borderRadius` 全部是 **`svg-shape`**，
不是任何 px 值。外框是一條 SVG `<path>` 疊在按鈕上。

「VIEW WORKS」（138×44）的完整 path 實測：

```
M 6.25 0.25 L 11.26 0.25 L 15.26 0.25 L 122.505 0.25 L 126.505 0.25
L 131.515 0.25 L 137.515 6.25 L 137.515 37.75 L 131.515 43.75
L 126.505 43.75 L 122.505 43.75 L 15.26 43.75 L 11.26 43.75
L 6.25 43.75 L 0.25 37.75 L 0.25 6.25 L 6.25 0.25
```

讀出來的幾何是 **四角各斜切 6px**。小尺寸按鈕（「LET'S TALK」103×36）切 4px。
**切角尺寸隨高度縮放，約 `height / 7.3`** —— 44px→6px、36px→4px。

> ⚠ 那些 `11.26` / `122.505` 的中間點沒有改變形狀（同一條直線上），
> 是 Framer 把 path 切成可動畫線段留下的。仿製時忽略。

**「GET STARTED」（339×48）多一道細節**：頂邊在 x=53→285 之間下凹 4px
（`L 49.33 0.25 L 53.33 4.25 L 285.33 4.25 L 289.33 0.25`）——
一道嵌在上緣的凹槽。這是 HUD 面板接縫的視覺語言，只出現在最大級的 CTA 上。

本 bundle 用 `clip-path: polygon()` 重現（見下方特徵 CSS）。
描邊版本不能只加 `border`，因為 `clip-path` 會把邊框一起削掉 ——
要用雙層 `::before`（切角色塊）＋ `::after`（內縮 1px 的底色塊）做出「假描邊」。

### 2. 全站零圓角，而且是真的零

實測 `border-radius` 分布：

| 值 | 次數 |
|---|---|
| **0px** | **3792** |
| 99px / pill | 15（僅頭像、狀態圓點）|
| 2px | 2 |
| 10 / 11 / 40px | 各 1 |

四頁一致（about 2835 個 0px、works 1222 個、contact 717 個）。
**圓角在這套系統裡等於破壞識別**，那 10/11/40px 的三個是 Framer 內建元件的殘留，不是設計意圖。

### 3. 一個彩色，四階透明白

`palette` 實測只有三個有意義的色：`#000000`、`#FFFFFF`、`#FF9800`。
層次**完全靠白色的透明度**堆出來，沒有第二個灰：

| token | 實測值 | 用途 |
|---|---|---|
| ink | `#FFFFFF` | 標題 |
| inkMuted | `rgba(255,255,255,.7)` | 內文 |
| inkFaint | `rgba(255,255,255,.3)` | 次要標籤、停用態 |
| border | `rgba(255,255,255,.1)` | 分隔線、面板描邊 |
| surface | `rgba(255,255,255,.05)` | 面板底、輸入框底 |

**橘 `#FF9800` 對黑底對比 9.74，橘底黑字對比 9.74** —— 兩個方向都過 AAA。
這是它敢把橘色同時當底色和文字色的原因，不需要拆成兩組 token
（skill 裡那條「強調色當底色和當文字色要分兩組」在這裡剛好不適用，因為底色是純黑不是淺色）。

`#80B82C` 綠只出現在「STATUS: AVAILABLE FOR HIRE」的狀態點與 `rgba(109,157,39,.14)` 的光暈上，
**是狀態語意色，不是第二強調色**。整站只此一處。

### 4. 兩支字體，分工零重疊

| stack | home | about | works | contact | 用途 |
|---|---|---|---|---|---|
| **Chakra Petch** | 178 | 179 | 81 | 52 | 全部內文、按鈕、標籤 |
| **Orbitron** | 46 | 37 | 31 | 13 | **只給標題**，一律 `text-transform: uppercase` |

實測 `h2` 36/44（比 1.22）、`h3` 24/32（比 1.33）、`p` 16/24（比 1.5）。
`page.html` 另有 64px 一處（hero 大標）與 18/14px。

**`letter-spacing` 實測全部是 `0em`** —— 沒有加字距。
這點反直覺：科技風常見的做法是給大寫標題加寬字距，但 Orbitron 字身本來就寬，
再加就散掉了。**不要自作主張加 `letter-spacing`。**

兩支都是 Google Fonts、OFL 授權，可嵌入散布。

### 5. 沒有卡片

四頁的卡片樣本都是 **0**，而且**已依 G-7 查證屬實**（不是看截圖判斷的）：

```bash
grep -o '<article' captures/omnira-home/page.html  | wc -l   # → 0
grep -o 'class="[^"]*shadow' captures/omnira-home/page.html | wc -l   # → 0
```

works 頁同樣是 `<article>` 0 個、`shadow-*` 工具類 0 個，
且 `colors.borders` 實測是**空陣列** —— 連邊框都沒有。

作品項目是「滿版圖 ＋ 圖下方一行文字」，DOM 上就是一個 `<a>` 直接包圖，
沒有卡片容器。面板則是 `rgba(255,255,255,.05)` 底加 1px `rgba(255,255,255,.1)` 邊的切角矩形。

**本 bundle 的 card 與 panel 是同一個東西**，忠於原站；不要補圓角陰影卡片。

---

## 版面

- 容器 `max-width: 1400px`（四頁一致）
- 作品網格實測 `repeat(3, minmax(50px, 1fr))`，斷點降為 2 欄再降 1 欄
- 間距基數 **4**（四頁信心 0.71–0.77），實際尺標 `4 / 6 / 8 / 10 / 12 / 16 / 20 / 24 / 32 / 64 / 96`
- 頁面長度差距極大：home 15,683px、about 7,265px、works 4,704px、contact 2,347px

跨四頁完全一致的三個元件（每頁尺寸都一模一樣，可視為系統常數）：

| 元件 | 尺寸 | 樣式 |
|---|---|---|
| 導覽 CTA「LET'S TALK」 | 103×36 | 透明底、`0.5px solid #FF9800`、橘字、`6px 16px` |
| 頁尾 CTA「START A PROJECT」 | 492×48 | 橘底黑字、`10px 20px` |
| 主要動作鈕 | 高 44 | 橘底黑字、`10px 20px` |

> ⚠ **描邊寬度是 `0.5px` 不是 1px。** 在 2x 螢幕上等於一個實體像素，
> 這是它看起來「銳利」而不是「粗壯」的原因之一。1x 螢幕上瀏覽器會補償成淡橘色細線，可接受。

### 版面骨架（`page-patterns.json` 四頁實測）

四頁的骨架**完全相同**，這在多頁站裡並不常見：

| 項目 | 值 |
|---|---|
| 主容器佔比 | 1440px / **100%**（四頁皆同）|
| 導覽列 | 高 **82px**、`position: relative` —— **沒有 sticky** |
| 頁尾 | 高 **749px**（四頁皆同，是個很重的頁尾）|
| `<aside>` / `<header>` | 四頁皆 **無** |
| 內文量測寬 | home / about **344px**、works / contact **420px** |

> ⚠ **沒有 sticky 導覽是刻意的**：這種滿版視覺作品集，捲動時佔掉 82px
> 垂直空間會傷害作品的呈現。HUD 外框已經提供了「介面感」，導覽不必常駐。

---

## RWD（`responsive.json` 四頁實測）

原站 CSS 有三組 `@media`，但**真正改變版面的只有一個斷點**：

| 站 | status | 有效斷點 | 欄數 390 / 768 / 1440 |
|---|---|---|---|
| home | `ok` | **1199.98px**：一行欄數 2 → 3 | 2 / 2 / **3** |
| works | `ok` | **1199.98px**：一行欄數 2 → 3 | **3** / 2 / 3 |
| about | `no-effective-breakpoint` | 無 | 2 / 2 / 2 |
| contact | `no-effective-breakpoint` | 無 | 2 / 2 / 2 |

**三個尺寸全部零橫向溢出。**

⚠ `max-width: 809.98px` 那組有 34–37 條規則，**但首屏沒有可量測的變化** ——
它改的是首屏以外的區塊。這是「有效結果」，不是量測失敗
（`status` 欄位就是為了區分這兩者而加的）。

> 🔴 **`809.98` / `1199.98` 這種小數斷點是 Framer 產生的**，
> 而 CDP 的 `Emulation.setDeviceMetricsOverride` 只吃整數 ——
> 這讓 `probe-responsive.mjs` 對本站四頁全部靜默失敗（exit 0 卻沒資料）。
> 已於 2026-09-09 修正，見 `AGENT-LESSONS` G-31。

---

## 互動元件（`interactive.json` 四頁實測）

**四頁的 `found` 都是 0。** note 寫「全頁掃描找不到任何互動觸發器
（無 aria 標記／無下拉手風琴類 class）」。

這與先前查到的「Framer 的 hover 由 JS 驅動、CSS 抓不到」**互相印證** ——
兩個獨立來源指向同一結論，可信度比單一來源高。

⚠ 所以本 bundle 的 hover 是**依風格自行設計**的，不宣稱忠於原站。

---

## 主題模式（`theme-modes.json` 四頁實測）

```
dualTheme: false
mechanism: { prefersColorScheme: false, attrs: [], classes: [], storageKeys: [] }
```

四頁一致 —— **原站沒有任何主題切換機制**。

這證實「本系統不提供淺色模式」是忠於原站的決定，不是偷懶。
更關鍵的是：這套系統的識別建立在純黑底上，
翻成白底後四階透明白層次全部失效（透明白疊在白底等於不存在）。

---

## 動效

實測三組 transition，各有明確分工：

```
width, height, background, border-color, box-shadow  |  0.18s  |  ease
opacity, transform, filter                            |  0.14s  |  ease-out
transform                                             |  0.65s  |  cubic-bezier(0.76, 0, 0.24, 1)
```

- **0.18s ease** — 按鈕與面板的互動回饋
- **0.14s ease-out** — 元素進場
- **0.65s cubic-bezier(.76,0,.24,1)** — 大位移轉場，強 ease-in-out（前後慢中間快）

另實測 321 個 SVG、`stroke-dasharray: true`（線條描繪動畫）、5 個 canvas。
✅ **原站有 `prefers-reduced-motion` 支援**，本 bundle 保留。

---

## ⚠ 擷取器對本站的四處誤判（已人工更正）

這四筆若照抄進系統會直接污染，記在這裡是因為**它們都「看起來很合理」**。

### (a) 「1 組自訂 CSS 動畫 `__framer-loading-spin`，務必寫進特徵 CSS」

**是 Framer 編輯器工具列的載入轉圈。** 查 `animationRules` 實測：

```
{"selector": "#__framer-editorbar-loading-spinner", "animation": "__framer-loading-spin"}
{"selector": "#__framer-editorbar-button", "animation": "unset"}
```

兩條規則的選擇器都是 `#__framer-editorbar-*` —— 那是編輯器 UI，不是網站。
**這個站實際上沒有任何自訂 keyframes。**

### (b) accent 候選 `#0000EE`

**是瀏覽器預設連結藍。** 它來自 `a` 元素的 `computed.color`，
而該 `a` 是 Framer 的「Create a free website with Framer」浮水印徽章。
`typography.elements.a` 整組（`sans-serif` / 12px / `rgb(0,0,238)`）都是這顆徽章的，
**不是本站的連結樣式**，一併作廢。同理 `li` 與 `body` 那兩組 12px `sans-serif` 也是預設值殘留。

### (c) 「hover/active 有位移或縮放（實體按壓感）」

`interactionStates` 抓到的十幾條 `:hover` 規則**全部是 Framer 的 `--framer-link-hover-*`
變數樣板**，層層 fallback 最後解析回原值 —— 等於沒有樣式。
**原站真實的 hover 沒有被 CSS 靜態規則表達**（Framer 用 JS 驅動）。
本 bundle 的 hover 是**依風格自行設計**的，不宣稱忠於原站，理由寫在下方。

### (d) 「⚠ 使用 JS 動畫函式庫（gsap, three）—— 這部分拆解器抓不到」

**這個站沒有載入任何一支。** 那兩個字來自 about 頁的**技能清單文字**：

```
Figma, Framer, GSAP, SPLINE, THREE.JS, WEBFLOW
```

設計師在自我介紹「我會用什麼工具」，被 `capture.mjs` 當成「這個站用了什麼工具」——
根因是它拿 `outerHTML` 做子字串比對，而內文與 `alt` 文字都在裡面。

⚠ **這一筆的方向最貴**：它不是報錯一個數字，而是**替一個不存在的問題
發出永久免責聲明**。「這部分拆解器抓不到，需人工觀察錄影」會被原封不動
抄進 DESIGN.md，於是這份系統從此帶著一句不實的但書，而且沒有人會回頭查證。

已於 2026-09-09 修正為「只認 `<script src>` 與全域變數」。
全庫實測 16 份中招（aeon 的 `alt="three people skiing"`、
ibm 的 `alt="Three students"`、supabase 的 `in three months`），**全部是誤報**。
見 `AGENT-LESSONS` G-34。

> 這是 skill 裡「互動探測的輸出是線索不是結論」的又一次驗證：
> 四筆自動判定，四筆都要人工推翻。

---

## 已知偏離原站之處

| 項目 | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| 切角實作 | SVG `<path>` 疊層 | `clip-path` ＋ 雙層假描邊 | 零 JS、零額外 DOM |
| hover 樣式 | JS 驅動，CSS 抓不到 | 自行設計（見特徵 CSS）| 無來源可忠實複製，已標示 |
| Framer 徽章 | 有 | 移除 | 第三方，非設計系統 |
| `inkFaint` 用於內文 | `rgba(255,255,255,.3)` 對黑底 **2.46** | 僅限裝飾與停用態，不放正文 | 未達 WCAG AA 4.5:1 |
| 焦點框 | 未實測到 | 2px 橘色外框 ＋ 2px offset | 可及性 |
| 淺色模式 | 無 | **不做** | 這套系統的識別建立在純黑底上，反轉即失效 |

---

## Do's and Don'ts

**Do**
- 標題全大寫、Orbitron、不加字距
- 所有互動元件套切角，切角尺寸 = `height / 7.3`（44→6、36→4）
- 層次一律用透明白疊在純黑上，不要調出新的灰色 hex
- 大寫標籤搭 `ui-label` 12px，這是「這是資料」的訊號
- 橘色克制使用：一頁最多兩處實心橘

**Don't**
- ❌ 加圓角（哪怕 2px）
- ❌ 用陰影做層次（原站 shadows 實測只有兩筆，且都是 Framer 內部元件）
- ❌ 給大寫標題加 `letter-spacing`
- ❌ 把 `rgba(255,255,255,.3)` 拿來排正文
- ❌ 把綠色 `#80B82C` 當第二強調色 —— 它只代表「在線／可接案」

---

## 驗證結果（2026-09-09，`verify.mjs` ＋ 人工複驗）

```
色彩基準      2/2      ΔE = 0（黑底、白字皆完全一致）
原站主色覆蓋  4/5      #6D9D27 ΔE=8.08 → 見下方，誤判
排版          4/4      5 項原站無對應樣本（unverifiable，非失敗）
圓角          通過
特徵 CSS      3/5      2 項誤判 → 見下方
design.md lint  errors 0 / warnings 7（全為 orphaned-tokens，本慣例的預期行為）
```

**切角在探針頁實測生效**（CDP 直接量 computed style，不是看截圖猜）：

| 元件 | `clip-path` | `--chamfer` | `border-radius` |
|---|---|---|---|
| button | polygon 八點 ✅ | 6px | 0px |
| card / panel / input | polygon 八點 ✅ | 6px | 0px |
| tag | polygon 八點 ✅ | **4px** ✅ | 0px |
| button-secondary | `none`（**刻意**）| — | 0px |

`button-secondary` 外層不裁是設計如此，實測兩個偽元素都正確生成假描邊：
`::before` = `#FF9800` ＋ 切角、`::after` = `#000000` ＋ `inset: 1px` ＋ 同切角。

### 三筆扣分全部是誤判（已逐一查證）

**(1) `#6D9D27` ΔE=8.08** — 這個色不存在於設計中。它是狀態點光暈
`rgba(109,157,39,.14)` 被擷取器記成獨立背景色的結果，`weight: 0`（面積為零）。
真正的狀態綠是 `#80B82C`，已收為 `colors.status`，ΔE=0。**不補 token。**

**(2)「inset 陰影有寫但沒生效」** — 我從來沒寫 inset 陰影。
這條源自 draft 的 `signature.notes`，而原站那筆 `rgb(0,0,0) 0 0 0 1px inset`
是 **Framer 編輯器工具列**的樣式（與 (a) 的 `__framer-loading-spin` 同源）。
這個站真的沒有 inset 陰影。

**(3)「box-shadow 有寫但沒生效」** — 有寫，在 `.status-dot` 的光暈上。
沒生效是因為**探針頁沒有 `.status-dot` 這個元件**（不在標準元件清單裡），
不是選擇器對不上。已用 CDP 確認該規則語法正確。

> ⚠ 三筆都符合 skill 裡那條：`unverifiable` 不等於 `failed`。
> 但更值得記的是 **(2)：驗證器抓到的「原站特徵」本身就是污染源** ——
> Framer 編輯器的 UI 樣式混進了 capture，於是驗證器要求我重現一個
> 原站根本不存在的效果。**分數低不一定是規格錯，也可能是題目錯。**

---

## 特徵 CSS（schema 裝不下的部分）

```css
/* ── 1. 切角八邊形：這個系統的全部識別 ────────────────────
   原站是 SVG path，這裡用 clip-path 重現。
   --chamfer 必須隨高度縮放，實測 height/7.3。 */
.hud, [data-comp="panel"], [data-comp="card"],
.btn, [data-comp="button"], [data-comp="input"], [data-comp="tag"] {
  --chamfer: 6px;
  clip-path: polygon(
    var(--chamfer) 0,
    calc(100% - var(--chamfer)) 0,
    100% var(--chamfer),
    100% calc(100% - var(--chamfer)),
    calc(100% - var(--chamfer)) 100%,
    var(--chamfer) 100%,
    0 calc(100% - var(--chamfer)),
    0 var(--chamfer)
  );
  border-radius: 0;
}

/* 小尺寸元件（高 36 以下）切 4px */
.hud--sm, [data-comp="tag"] { --chamfer: 4px; }

/* ── 2. 切角描邊：clip-path 會削掉 border，所以用雙層 ──────
   ::before 是切角的橘色塊，::after 是內縮 1px 的黑色塊，
   兩者相減就是一圈 0.5–1px 的切角描邊。 */
.btn--outline, [data-comp="button-secondary"] {
  position: relative;
  background: transparent;
  color: #FF9800;
  border: 0;
  clip-path: none;               /* 外層不裁，交給 ::before */
  padding: 10px 20px;
  font: 500 0.75rem/1.33 "Chakra Petch", sans-serif;
  text-transform: uppercase;
}
.btn--outline::before,
.btn--outline::after,
[data-comp="button-secondary"]::before,
[data-comp="button-secondary"]::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  clip-path: polygon(6px 0, calc(100% - 6px) 0, 100% 6px,
                     100% calc(100% - 6px), calc(100% - 6px) 100%,
                     6px 100%, 0 calc(100% - 6px), 0 6px);
}
.btn--outline::before, [data-comp="button-secondary"]::before {
  background: #FF9800;
}
.btn--outline::after, [data-comp="button-secondary"]::after {
  inset: 1px;
  background: #000000;
}

/* ── 3. HUD 面板：頂邊凹槽 ────────────────────────────────
   原站只用在最大級 CTA（339×48）與區塊外框上。
   凹槽從 16% 到 84%，深度 4px。 */
.hud--notched, [data-comp="panel"].notched {
  clip-path: polygon(
    6px 0, 14% 0, calc(14% + 4px) 4px,
    calc(86% - 4px) 4px, 86% 0, calc(100% - 6px) 0,
    100% 6px, 100% calc(100% - 6px), calc(100% - 6px) 100%,
    6px 100%, 0 calc(100% - 6px), 0 6px
  );
}

/* ── 4. 四角括號（瞄準器框）──────────────────────────────
   標籤與區塊標題用這個代替完整邊框。
   只畫四個角的短線，中段留空。 */
.brackets, [data-comp="tag"].brackets {
  position: relative;
  padding: 8px 16px;
  color: rgba(255,255,255,.7);
  font: 500 0.75rem/1.33 "Chakra Petch", sans-serif;
  text-transform: uppercase;
}
.brackets::before, .brackets::after {
  content: "";
  position: absolute;
  width: 10px; height: 10px;
  border: 1px solid #FF9800;
  pointer-events: none;
}
.brackets::before { top: 0; left: 0;  border-right: 0; border-bottom: 0; }
.brackets::after  { bottom: 0; right: 0; border-left: 0;  border-top: 0; }

/* ── 5. 透明白層次系統（沒有第二個灰）────────────────────── */
:root {
  --hud-ink:        rgba(255,255,255,1);
  --hud-ink-muted:  rgba(255,255,255,.7);
  --hud-ink-faint:  rgba(255,255,255,.3);
  --hud-border:     rgba(255,255,255,.1);
  --hud-surface:    rgba(255,255,255,.05);
  --hud-accent:     #FF9800;
  --hud-status:     #80B82C;
}
.panel, [data-comp="panel"], .card, [data-comp="card"] {
  background: var(--hud-surface);
  border: 1px solid var(--hud-border);
  color: var(--hud-ink);
}

/* ── 6. 狀態指示點（唯一用到綠色的地方）──────────────────── */
.status-dot {
  display: inline-block;
  width: 8px; height: 8px;
  border-radius: 9999px;              /* 唯一允許圓角的元件 */
  background: #80B82C;
  box-shadow: 0 0 0 4px rgba(109,157,39,.14);
}

/* ── 7. 動效三組（實測值，原封照抄）────────────────────── */
.btn, [data-comp="button"], .panel, [data-comp="panel"] {
  transition: width .18s ease, height .18s ease, background .18s ease,
              border-color .18s ease, box-shadow .18s ease;
}
.enter { transition: opacity .14s ease-out, transform .14s ease-out,
                     filter .14s ease-out; }
.slide { transition: transform .65s cubic-bezier(.76, 0, .24, 1); }

/* ── 8. hover：⚠ 原站 JS 驅動抓不到，以下為本 bundle 自訂 ──
   規則：實心鈕往「更亮」走（黑字配亮底才不掉對比），
   外框鈕則整顆反相成實心。 */
.btn--primary:hover, [data-comp="button"]:hover {
  background: #FFFFFF;
  color: #000000;
}
.btn--outline:hover::after, [data-comp="button-secondary"]:hover::after {
  background: #FF9800;
}
.btn--outline:hover, [data-comp="button-secondary"]:hover {
  color: #000000;
}

/* ── 9. 焦點框（原站未實測到，本 bundle 補）────────────── */
.btn:focus-visible, [data-comp="button"]:focus-visible,
a:focus-visible, [data-comp="input"]:focus-visible {
  outline: 2px solid #FF9800;
  outline-offset: 2px;
}

/* ── 10. reduced motion（原站有做，保留）────────────────── */
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: .01ms !important;
  }
}
```

```css
/* ✗ 這幾行一寫下去，它就不再是 Omnira 了 */
border-radius: 8px;                      /* ✗ 全站 3792 個 0px，圓角即破功 */
box-shadow: 0 4px 12px rgba(0,0,0,.15);  /* ✗ 純黑底上看不見，層次要用透明白 */
letter-spacing: .1em;                    /* ✗ 實測 0em，Orbitron 字身已經夠寬 */
color: rgba(255,255,255,.3);             /* ✗ 對黑底 2.46，不可用於正文 */
background: #1a1a1a;                     /* ✗ 不要調新灰色，用 rgba 白疊 */
font-family: Orbitron;                   /* ✗ 不可用於內文，只給標題 */
```
