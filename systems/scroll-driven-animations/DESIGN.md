---
version: alpha
name: Scroll Cinema
description: 捲動驅動動畫的設計語言。動態由「捲到哪裡」決定，不由「過了多久」決定——全份系統沒有任何一段以時間為長度的進場動畫，動畫進度綁定捲動位置，往回捲會倒著播、停住會停在那一格。實測進度條在停留 1.5 秒後 transform 完全不變（matrix(0.382713)），捲到 65% 變 0.710783，捲回 35% 精準回到 0.382713。以 range 尺標（entry/exit/cover/contain 的具名區間）取代 duration 尺標，easing 一律 linear 因節奏由使用者的捲動速度決定。四種時間軸機制各司其職：匿名 scroll() 問祖先、具名 scroll-timeline 問特定容器、匿名 view() 問自身位置、timeline-scope 讓兄弟元素共用。全站零 media query、零 webfont，卡片預設無底色無邊框無陰影（原站 18/18 實測），容器只在 hover/focus-within/target 時以點狀外框浮現。
colors:
  primary: "#1B6B9E"
  secondary: "#7A5B00"
  tertiary: "#1F7D40"
  neutral: "#CCCCCC"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  surface: "#F0F8FF"
  border: "#1B6B9E"
  onPrimary: "#F0F8FF"
  onSecondary: "#FFFFE0"
  bgPage: "#FFFFFF"
  bgRaised: "#F0F8FF"
  bgWarm: "#FFFFE0"
  bgMute: "#CCCCCC"
  inkBody: "#333333"
  inkStrong: "#101010"
  inkSubtle: "#5A5A5A"
  primaryDeep: "#14506F"
  secondaryDeep: "#5C4400"
  primaryRaw: "#3398DA"
  secondaryRaw: "#DAA520"
  tertiaryRaw: "#33DA6E"
  borderMute: "#333333"
  link: "#1B6B9E"
  focus: "#7A5B00"
  progress: "#E5004C"
  markerActive: "#FF00FA"
  markerIdle: "#CCCCCC"
typography:
  h1:
    fontFamily: Iowan Old Style
    fontSize: 3.4375rem
    fontWeight: 700
    lineHeight: 1
  h2:
    fontFamily: Iowan Old Style
    fontSize: 2.0625rem
    fontWeight: 700
    lineHeight: 1.42
  h3:
    fontFamily: Iowan Old Style
    fontSize: 1.5125rem
    fontWeight: 700
    lineHeight: 1.42
  body:
    fontFamily: ui-sans-serif
    fontSize: 1.375rem
    fontWeight: 300
    lineHeight: 1.42
  p:
    fontFamily: ui-sans-serif
    fontSize: 1.375rem
    fontWeight: 300
    lineHeight: 1.42
  a:
    fontFamily: ui-sans-serif
    fontSize: 1.375rem
    fontWeight: 300
    lineHeight: 1.42
  li:
    fontFamily: ui-sans-serif
    fontSize: 1.375rem
    fontWeight: 300
    lineHeight: 1.42
  code:
    fontFamily: ui-monospace
    fontSize: 1.375rem
    fontWeight: 300
    lineHeight: 1.42
  ui-label:
    fontFamily: ui-sans-serif
    fontSize: 1.1rem
    fontWeight: 300
    lineHeight: 1.42
rounded:
  none: 0px
  sm: 4px
  md: 8.8px
  full: 9999px
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 24px
  l: 32px
  xl: 44px
  2xl: 64px
  3xl: 112px
components:
  button:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.bgWarm}"
    textColor: "{colors.secondary}"
    rounded: "{rounded.md}"
    padding: 12px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.md}"
    padding: 12px
  panel:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.md}"
    padding: 16px
  input:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.md}"
    padding: 12px
  tag:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.sm}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Scroll Cinema

## Overview

拆解自 **scroll-driven-animations.style**（Bramus Van Damme 的 CSS
捲動驅動動畫示範站），擷取於 2026-09-16。風格分類 `scroll-linked`。

這是 Library 第 **1** 份 `scroll-linked` 資產，也是新增這個分類的原因。

bundle 在 `bundles/scroll-cinema/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增一個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **17 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（39 個既有 bundle vs 47 份既有 capture）：

| 機制 | bundle 覆蓋 | 原站在用 |
|---|---|---|
| `animation-timeline` | **0** | 7 份 |
| `animation-range` | **0** | 6 份 |
| `timeline-scope` | **0** | 14 份 |
| `view-transition-name` | **0** | 14 份 |
| `scroll-snap` | **0** | 25 份 |
| 對照：`transition:` | 86 份 | — |
| 對照：`@keyframes` | 34 份 | — |

```bash
grep -rl "animation-timeline" bundles --include=*.css | wc -l   # → 0
grep -rl "animation-timeline" captures/*/styles.css | wc -l     # → 7
```

**全庫的動態清一色由時間驅動**（duration + easing），
沒有任何一份由捲動位置驅動。這不是缺一格，是整個維度是空的 ——
而且**原站早就在用了，庫沒收到**，正是 G-19 說的那種洞。

⚠️ 分類 `desc` 寫的是判準不是外觀（G-25 附帶）：
**動畫進度是否綁定捲動位置（往回捲會倒著播）** ——
不是「有捲動時會動的東西」。用 IntersectionObserver 觸發 CSS transition 的，
不算這一類（那是時間驅動，只是被捲動觸發）。

---

## 選站的前提驗證（G-20 / G-27 / G-78）

G-78：「這個站是 X 風格的代表」有保存期限。動手前 curl 了服務端 CSS
與 14 個示範頁，數真正的宣告數：

| 示範頁 | `animation-timeline` | `animation-range` | `view-timeline` | `scroll-timeline` | `timeline-scope` |
|---|---|---|---|---|---|
| progress-bar | 3 | 0 | 0 | 6 | 0 |
| horizontal-carousel | 3 | 0 | 0 | 4 | 1 |
| stacking-cards | 3 | 2 | 2 | 1 | 0 |
| cover-flow | 3 | 1 | 4 | 2 | 0 |
| image-reveal | 2 | 3 | 6 | 0 | 0 |
| scroll-shadows | 5 | 5 | 0 | 7 | 0 |
| cover-to-fixed-header | 2 | 4 | 0 | 1 | 0 |
| horizontal-section | 3 | 2 | 8 | 1 | 0 |
| shrinking-header-shadow | 4 | 3 | 1 | 1 | 0 |
| 3d-shoe-explorer | 6 | 4 | 2 | 0 | 0 |
| carousel-with-markers | 4 | 3 | 1 | 3 | 3 |

全部第一方、純 CSS、寫在頁內 style 區塊。`thirdPartyExcluded` 為空、
`libs: []` —— 不是動畫函式庫的產物（對照 G-88／G-90：
第三方套件的樣式與動畫會冒充成設計特徵）。

---

## 兩個 sampleHealth warning 的實測結案（G-7 / G-3）

capture 後 `meta.json` 報了兩個 warning，兩個都用探針實測結案。
**其中一個假設被證偽了 —— 而它聽起來非常合理。**

### ① 「按鈕只抽到 4 個，但原始碼有 39 個線索」→ 假警報

`scripts/_sda-btn-dedupe-probe.mjs` 用 capture.mjs 的**同一組樣式簽章**
在線上頁面重算：

```
a/button/.button 元素總數 : 78
其中可見                  : 73
有底色或邊框（像按鈕）    : 36
去重後的樣式簽章數        : 4   ← 四種變體全數收齊
```

| 簽章 | 數量 | 代表 |
|---|---|---|
| 淺藍底 / 4px 藍框 / 700 | 3 | 👾 Demos、🔧 Tools |
| 淺黃底 / 4px 金框 / 700 | 1 | 🍿 Free video course |
| 淺藍底 / 2px 藍框 / 300 | 27 | CSS version |
| 灰底 / 2px 深灰框 / 300 | 5 | JS version |

**warning 量的是元素數量，capture 收的是樣式變體** —— 兩者本來就不該相等。

### ② 「卡片樣本 0 個」→ 原站真實性質，不是抓取失敗

`scripts/_sda-sample-probe.mjs` 對兩個假設**兩個方向都測**：

| 假設 | 結果 |
|---|---|
| H1 `.card` 的 `animation: appear` 起始 `opacity:0`，捲動前被 `vis()` 濾掉 | **❌ 證偽** |
| H2 `.card` 預設態無底色無邊框無陰影，過不了上色濾網 | **✅ 成立** |

```
【捲動前】  .card 18 / 可見 18 / 通過上色濾網 0
【捲到底】  .card 18 / 可見 18 / 通過上色濾網 0
【強制可見】.card 18 / 可見 18 / 通過上色濾網 0
   card[0] opacity=1 bg=rgba(0, 0, 0, 0) border=0px none shadow=none
```

> 🔴 **H1 聽起來完全合理**（捲動動畫站 ＋ 卡片抓不到 ＝ 動畫擋住取樣），
> 但實測 18/18 在捲動前就已經可見。
> 如果照著「合理的推測」寫進 DESIGN.md，會產出一段
> 讀起來很專業、但完全錯誤的說明 —— 而且沒有人會發現。

所以本 bundle 的 `.sc-card` **刻意保持預設無容器**：
邊界只在 `:hover` / `:focus-within` / `:target` 時以點狀外框浮現。

### ③ 「3 個按鈕文字對比低於 WCAG AA」→ 修掉，不照抄

見下方「刻意不照抄原站的三件事」。

---

## 核心：range 尺標取代 duration 尺標

一般設計系統用時間描述動態；這套系統用**捲動範圍**描述動態。
`easing` 幾乎一律 `linear` —— 節奏由使用者的捲動速度決定，
再疊一層曲線只會讓動作跟手指對不上。

```css
--sc-range-enter:       entry 0% entry 100%;
--sc-range-enter-early: entry 0% entry 60%;
--sc-range-enter-late:  entry 25% cover 50%;
--sc-range-exit-cross:  exit-crossing 0% exit-crossing 100%;
--sc-range-contain:     contain 0% contain 100%;
--sc-range-head:        0 150px;
--sc-range-edge-in:     1em 2em;
--sc-range-edge-out:    calc(100% - 2em) calc(100% - 1em);
```

⚠️ `--sc-range-head` 是唯一用絕對長度的區間：頁首收合要在「捲了一小段」
就完成，跟頁面總長無關。用百分比的話，長頁面要捲很久才收完。

### 四種時間軸機制

| 機制 | 語法 | 回答的問題 | 用在 |
|---|---|---|---|
| 匿名 scroll timeline | `scroll()` | 最近的可捲祖先捲到哪了？ | 頁首收合 |
| 具名 scroll timeline | `scroll-timeline: --x` | 某個特定容器捲到哪了？ | 進度條、捲動陰影 |
| 匿名 view timeline | `view()` | 我自己在視窗的哪個位置？ | 進場揭露 |
| 具名 view timeline | `view-timeline: --x` | 某個特定元素在視窗的哪？ | 堆疊卡片、橫向區段 |
| `timeline-scope` | `timeline-scope: --x` | 讓兄弟元素也能引用 | 輪播標記點 |

⚠️ **進度條一定要用具名軸**：它是 `position: fixed`，沒有可捲的祖先，
`scroll()` 會找不到東西（匿名軸找的是祖先鏈）。這是最常見的第一個坑。

---

## 🔴 刻意不照抄原站的三件事

### ① `prefers-reduced-motion` —— 原站 14 個示範頁全部沒有

```bash
for f in d-*.html; do grep -c "prefers-reduced-motion" $f; done   # → 全部 0
```

一套完全靠位移、縮放、旋轉表達的系統，對前庭敏感的人正是最容易誘發不適的。
本 bundle 每一段都有 reduce 分支，且關掉動畫時把元素放回「動畫跑完」的樣子。

⚠️ **我原本在 README 寫「沒有 `opacity: 1` 那行內容會永遠看不見」——
那句話是錯的，被自檢腳本抓出來。** `animation: none` 一旦生效，
元素就回到基礎樣式，opacity 本來就是 1。真正的承重牆是 `animation: none`。

三個例外**刻意保留動態**（傳達位置資訊而非裝飾）：進度條、輪播標記點、捲動陰影。

### ② 按鈕對比 —— 原站三個變體有兩個不合格

| 按鈕 | 原站 | 對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| primary | `#3398DA` on `#F0F8FF` | **2.95** | `#1B6B9E` | **5.37** |
| special | `#DAA520` on `#FFFFE0` | **2.20** | `#7A5B00` | **6.21** |
| neutral | `#333333` on `#CCCCCC` | 7.87 | 原樣保留 | 7.87 |

色相完全保留（204° 藍 / 43° 金），只降明度。原始值以
`primaryRaw` / `secondaryRaw` / `tertiaryRaw` 留存。
數字由 `scripts/_sc-contrast.py` 實算，15 組全部達標，可重跑。

### ③ `@supports` 的反面分支

原站多數示範頁有寫，但少數沒有。本 bundle 每一段都有，
且反面分支給**靜態的最終樣態**，不是空白。

---

## 沒有 media query，也沒有 webfont

- **`@media (width)`：0 條。** `probe-responsive.mjs` 回報 `no-media-query`，
  實測 390px 2 欄 / 768px 2 欄 / 1440px 3 欄、`overflowPct: 0` ——
  版面全靠 `auto-fill` + `minmax()` 換行。加斷點反而會破壞它。
- **webfont：0 個。** 原站 `allStacks` 四組全是系統字堆疊，無任何 `@font-face`。
  捲動驅動動畫每一幀都在重算版面，字型還在下載途中的話，
  前幾百毫秒的量測全是錯的，動畫會從錯的起點開始跑。

---

## 特徵 CSS

### 頁面捲動進度條（具名 scroll timeline）

```css
html { scroll-timeline: --sc-page block; }

@keyframes sc-grow-progress { from { transform: scaleX(0); } to { transform: scaleX(1); } }

.sc-progress {
  position: fixed;
  inset-block-start: 0;
  inset-inline: 0;
  block-size: 0.5rem;
  background: #E5004C;
  transform-origin: 0 50%;
  animation: sc-grow-progress auto linear;
  animation-timeline: --sc-page;
}
```

### 進場揭露（匿名 view timeline）

```css
@keyframes sc-reveal {
  from { opacity: 0; translate: 0 2rem; clip-path: inset(45% 20% 45% 20%); }
  to   { opacity: 1; translate: 0 0;   clip-path: inset(0% 0% 0% 0%); }
}

.sc-reveal {
  animation: sc-reveal linear both;
  animation-timeline: view();
  animation-range: entry 0% entry 60%;
}
```

### 堆疊卡片（一條軸切成 N 段）

四張卡共用容器的一條 view timeline，各自用 `--sc-index` 切走自己那段 ——
**不需要為每張卡寫一組 keyframes**：

```css
.sc-stack { --sc-count: 4; view-timeline-name: --sc-stack-tl; timeline-scope: --sc-stack-tl; }

.sc-stack__item {
  --sc-index0: calc(var(--sc-index) - 1);
  --sc-reverse: calc(var(--sc-count) - var(--sc-index0));
  position: sticky;
  inset-block-start: 2rem;
  animation: sc-stack-scale linear forwards;
  animation-timeline: --sc-stack-tl;
  animation-range:
    exit-crossing calc(var(--sc-index0) / var(--sc-count) * 100%)
    exit-crossing calc(var(--sc-index) / var(--sc-count) * 100%);
}

@keyframes sc-stack-scale { to { transform: scale(calc(1.1 - 0.1 * var(--sc-reverse))); } }
```

實測四張卡的 `animation-range` 各自獨立：
`exit-crossing 0→25%` / `25→50%` / `50→75%` / `75→100%`。

### 捲動陰影（用空值自訂屬性做布林偵測）

整段「這個容器捲得動嗎」的偵測沒有一行 JS：

```css
@keyframes sc-detect-scroll { from, to { --sc-can-scroll: ; } }

.sc-scroller {
  overflow-y: auto;
  scroll-timeline: --sc-scroller y;
  animation: sc-detect-scroll;
  animation-timeline: --sc-scroller;
  animation-fill-mode: none;
}

.sc-scroller::before, .sc-scroller::after {
  content: '';
  position: sticky;
  inset-inline: 0;
  block-size: 1.5em;
  animation-name: sc-edge-reveal;
  animation-timeline: --sc-scroller;
  animation-fill-mode: both;
  --sc-vis-yes: var(--sc-can-scroll) visible;
  --sc-vis-no: hidden;
  visibility: var(--sc-vis-yes, var(--sc-vis-no));
}

.sc-scroller::before { inset-block-start: 0; animation-range: 1em 2em; }
.sc-scroller::after  { inset-block-end: 0; animation-direction: reverse;
                       animation-range: calc(100% - 2em) calc(100% - 1em); }
```

原理：keyframe 把自訂屬性設成**空值**，於是
`var(--sc-can-scroll) visible` 在有捲動軸時展開成 ` visible`（合法），
沒捲動軸時整個 `var()` 無效 → 退回 fallback `hidden`。

### 輪播標記點（timeline-scope 讓兄弟元素共用軸）

```css
.sc-carousel { --sc-count: 5; timeline-scope: --sc-carousel-tl; }
.sc-carousel__track { scroll-timeline: --sc-carousel-tl x; overflow-x: auto;
                      display: flex; scroll-snap-type: x mandatory; }

@keyframes sc-marker-on { 0%, 100% { background: #FF00FA; } }

.sc-carousel__markers a {
  background: #CCCCCC;
  animation: sc-marker-on linear;
  animation-timeline: --sc-carousel-tl;
  animation-range: calc((var(--sc-i) - 1) * (100% / var(--sc-count)))
                   calc(var(--sc-i) * (100% / var(--sc-count)) + 1px);
}
```

### 卡片：預設無容器，作用時才浮現

⚠️ 以下同時列出 bundle 的 `.sc-*` 類名與**探針頁的固定選擇器**
（`.card` / `.btn` / `.panel` / `[data-comp=...]`）——
依 G-83，只寫自訂類名的話 `verify.mjs` 永遠選不中，
會報「有寫但在探針頁沒生效」。

```css
.sc-card, .card, [data-comp="card"] {
  background: transparent;
  border: 0px solid transparent;
  box-shadow: none;
  border-radius: 8.8px;
}
.sc-card:hover, .sc-card:focus-within,
.card:hover, [data-comp="card"]:hover {
  background: color-mix(in srgb, #F0F8FF 64%, transparent);
  outline: 0.2em dotted #1B6B9E;
}
.sc-card:target, .card:target {
  background: color-mix(in srgb, #1F7D40 16%, transparent);
  outline: 0.2em dotted #1F7D40;
}
```

### 按鈕與面板：邊框寬度就是層級

原站三種變體都是「淺底 ＋ 同色系深字 ＋ 同色系粗邊框」，
沒有任何實心填色按鈕。**4px = 主要、2px = 次要。**

```css
.sc-btn, .btn, [data-comp="button"] {
  border: 2px solid #1B6B9E;
  border-radius: 8.8px;
  background-color: #F0F8FF;
  color: #1B6B9E;
  padding: 0.77em;
  font-size: 1.1rem;
  font-weight: 300;
  text-transform: uppercase;
  transition: color 0.25s ease-in-out, background-color 0.25s ease-in-out;
}

.sc-btn--primary, .gds-button, [data-comp="button-primary"] {
  border: 4px solid #1B6B9E;
  border-radius: 8.8px;
  background-color: #F0F8FF;
  color: #1B6B9E;
  font-weight: 700;
}

.sc-btn--special, [data-comp="button-secondary"] {
  border: 4px solid #7A5B00;
  border-radius: 8.8px;
  background-color: #FFFFE0;
  color: #7A5B00;
  font-weight: 700;
}

.sc-scroller, .panel, [data-comp="panel"] {
  border: 2px solid #CCCCCC;
  border-radius: 8.8px;
  background-color: #F0F8FF;
}

.sc-tag, .input, [data-comp="input"], [data-comp="tag"] {
  border: 1px solid #333333;
  border-radius: 4px;
  background-color: #FFFFFF;
  color: #333333;
}
```

### hover / focus：dotted outline 是統一語彙

這套系統用 **dotted outline** 表達「這個東西現在是作用中的」，
不管作用來自滑鼠、鍵盤還是網址 hash。

```css
.sc-btn:hover, .btn:hover, [data-comp="button"]:hover,
.sc-btn:focus-visible, .btn:focus-visible { color: #14506F; }

.sc-btn--special:hover, [data-comp="button-secondary"]:hover { color: #5C4400; }

.sc-link:hover, .link:hover, [data-comp="link"]:hover { color: #14506F; }

:where(.sc-btn, .sc-link, .sc-card, .sc-marker, .btn, .card, .link):focus-visible {
  outline: 0.2em dotted #7A5B00;
  outline-offset: 0.25rem;
}
```

### 降低動態偏好

```css
@media (prefers-reduced-motion: reduce) {
  :where(.sc-reveal, .sc-stack__item, .sc-header--shrink, .sc-header--shrink *) {
    animation: none !important;   /* 🔴 這行才是關鍵 */
    opacity: 1 !important;
    transform: none !important;
    translate: none !important;
    scale: none !important;
    rotate: none !important;
    clip-path: none !important;
  }
}
```

---

## 已知限制

1. **`interactive.json` 是空的**（`found: []`）。原站首頁確實沒有互動後才
   出現的元件（下拉／modal／tooltip 都不是首頁的），已依 G-9 寫檔並註明 ——
   是「真的沒有」，不是「沒跑過」。
2. **單一主題**（`theme-modes.json` 的 `dualTheme: false`，
   `prefersColorScheme: false`、無 `[data-theme]`、無 `.dark`）。
   原站沒有深色模式，本 bundle 不憑空發明一套。
   `audit-render.mjs` 的 dark 輪與 light 輪底色相同屬預期。
3. **`cards` 在 `draft.json` 是空的**，卡片 token 由原站 `.card` 的 CSS 規則
   人工判讀補上（理由見上方 ②）。
4. **卡片對比無法用一般方式驗**：預設態透明，`audit-render.mjs`
   量到的是頁面底色。hover 態對比由 `_sc-contrast.py` 單獨驗
   （`#333333` on `#F0F8FF` = 11.78）。
5. **`--sc-text-lg`（按鈕 17.6px）比 `--sc-text-base`（內文 22px）小**。
   這不是筆誤，是原站實測值 —— 按鈕是 UI 不是內文。
6. **預覽圖不是整頁截圖。** 捲動驅動的頁面用整頁快照會拍出
   4340px 的空白帶（sticky 跑道的長度被照實拍出來），
   內容佔比只有 9.4%。改成三格視窗快照拼接，停點由
   `scripts/_sc-positions.mjs` 量出來的區塊位置決定。

---

## 驗證腳本

| 腳本 | 驗什麼 |
|---|---|
| `scripts/_sc-timeline-verify.mjs` | 🔴 四項核心主張：捲動驅動、可倒帶、reduce 不消失、無支援仍可讀 |
| `scripts/_sc_verify_selftest.py` | 🔴 **證明上面那支真的會抓錯**（4 個注入案例，兩個方向都測）|
| `scripts/_sc-contrast.py` | 15 組前景/背景對比實算 |
| `scripts/_sc-shot-check.mjs` | 預覽圖像素級健檢（門檻取自全庫 24 張基準線）|
| `scripts/_sc-positions.mjs` | 量各區塊的捲動位置，決定預覽圖停點 |
| `scripts/_sc-shoot.mjs` | 拍預覽圖（首頁三格拼接）|
| `scripts/_sda-sample-probe.mjs` | 查證卡片樣本為 0 的原因（G-7，一次性）|
| `scripts/_sda-btn-dedupe-probe.mjs` | 查證按鈕樣本為 4 的原因（G-7，一次性）|

### 自檢結果（兩個方向都測）

```
基準線：未動任何東西 → exit=0 ✓

【整個 reduced-motion 區塊拿掉（＝原站的實際狀態）】
  植入後 exit=1 → ✓ 有抓到      還原後 exit=0 → ✓ 回到靜默
【reduce 分支只留 opacity 保底】
  植入後 exit=1 → ✓ 有抓到      還原後 exit=0 → ✓ 回到靜默
【把進場揭露改成由時間驅動】
  植入後 exit=1 → ✓ 有抓到      還原後 exit=0 → ✓ 回到靜默
【把堆疊卡片的 range 切片寫死成同一段】
  植入後 exit=1 → ✓ 有抓到      還原後 exit=0 → ✓ 回到靜默
```

⚠️ 第一版的 Check C 只驗 `opacity`，**第二個案例抓不到** ——
因為拿掉 `animation: none` 只留 `opacity: 1` 時，位移與縮放照樣跑。
已擴充成同時驗 `transform` / `translate` / `scale` / `clip-path` 四個維度。

> 🔴 這正是「偵測腳本自己也會瞎掉」的實例：
> 它回報「失敗 0」，而 0 正是我期待的數字，所以從不可疑。
