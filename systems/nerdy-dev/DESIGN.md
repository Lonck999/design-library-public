---
version: alpha
name: Neon Notebook
description: 捲動驅動動畫用在內容網站的設計語言。動態由「捲到哪裡」決定，不由「過了多久」決定，而且全部可以不存在——所有捲動驅動的宣告都包在 prefers-reduced-motion:no-preference 裡（opt-in），偏好減少動態的人從來沒有拿到過那些 CSS，因此全份零 animation:none!important。實測進度條停留 1.5 秒 transform 完全不變（0.390365），捲到 65% 變 0.612469，捲回 35% 精準回到 0.390365。以 range 尺標（entry/exit/cover 的具名區間）取代 duration 尺標，捲動層 easing 一律 linear 因節奏由捲動速度決定，但 hover/focus 互動層仍用彈性 easing。核心是 timeline-scope 掛 12 個具名軸做出的純 CSS 捲動追蹤目錄（頁內零 scroll 監聽、零 IntersectionObserver、零 requestAnimationFrame），並用 range-name keyframe 選擇器讓 entry 與 exit 有不同的 transform-origin。字重對比極端：內文 200 極細加 1px 字距、標題 900 極粗。零 webfont（只用 system-ui 與 mono 堆疊）、零視窗 media query（換欄靠容器查詢）。
colors:
  primary: "#FF1493"
  secondary: "#91A7FF"
  tertiary: "#00FFFF"
  neutral: "#868E96"
  background: "#030507"
  text: "#F8F9FA"
  ink: "#F8F9FA"
  surface: "#0D0F12"
  border: "#343A40"
  onPrimary: "#030507"
  onSecondary: "#030507"
  bgPage: "#030507"
  bgRaised: "#0D0F12"
  bgMute: "#16191D"
  bgSunken: "#000000"
  inkBody: "#CED4DA"
  inkSubtle: "#868E96"
  link: "#91A7FF"
  linkVisited: "#E599F7"
  borderStrong: "#495057"
  accent: "#FF1493"
  accentInk: "#030507"
  marker: "#FFE066"
  progress: "#00FFFF"
  focus: "#00FFFF"
  codeInk: "#00FFFF"
  neonPink: "#FF1493"
  neonCyan: "#00FFFF"
  neonYellow: "#FFE066"
  neonGreen: "#82C91E"
  neonPurple: "#9461FD"
  neonPinkDeep: "#B3006B"
  lightBgPage: "#F8F9FA"
  lightBgRaised: "#FFFFFF"
  lightBgMute: "#E9ECEF"
  lightInk: "#030507"
  lightInkBody: "#212529"
  lightInkSubtle: "#495057"
  lightLink: "#4263EB"
  lightCodeInk: "#0A5C63"
typography:
  h1:
    fontFamily: system-ui
    fontSize: 3.5rem
    fontWeight: 900
    lineHeight: 1.25
  h2:
    fontFamily: system-ui
    fontSize: 1.5rem
    fontWeight: 900
    lineHeight: 1.25
  h3:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 700
    lineHeight: 1.25
  body:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 200
    lineHeight: 1.5
  p:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 200
    lineHeight: 1.5
  a:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 300
    lineHeight: 1.5
  li:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 200
    lineHeight: 1.5
  blockquote:
    fontFamily: system-ui
    fontSize: 1.5rem
    fontWeight: 200
    lineHeight: 1.5
  code:
    fontFamily: ui-monospace
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 200
    lineHeight: 1.5
  ui-label:
    fontFamily: system-ui
    fontSize: 1.1rem
    fontWeight: 300
    lineHeight: 1
rounded:
  none: 0px
  sm: 2px
  md: 5px
  lg: 1rem
  xl: 4rem
  full: 100000px
spacing:
  3xs: 0.25rem
  2xs: 0.5rem
  xs: 1rem
  s: 1.25rem
  m: 1.5rem
  l: 1.75rem
  xl: 2rem
  2xl: 3rem
  3xl: 4rem
  4xl: 5rem
components:
  button:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accentInk}"
    rounded: "{rounded.full}"
    padding: 4px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.lg}"
    padding: 24px
  panel:
    backgroundColor: "{colors.bgMute}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.lg}"
    padding: 24px
  input:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 8px
  tag:
    backgroundColor: "{colors.bgMute}"
    textColor: "{colors.inkBody}"
    rounded: "{rounded.md}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Neon Notebook

## Overview

拆解自 **nerdy.dev**（Adam Argyle 的個人站），擷取於 2026-09-17 CST
（`meta.json` 的 `capturedAt` 為 UTC `2026-09-16T19:03:17Z`）。
風格分類 `scroll-linked`。

這是 Library 第 **2** 份 `scroll-linked` 資產。

bundle 在 `bundles/neon-notebook/`，完整說明見該目錄的 `README.md`。

---

## 為什麼是它（G-22：第二份的價值在差異）

`status.mjs --quota` 顯示唯一缺口是 `scroll-linked (1/2)`。
依 G-22，同分類的第二份若只是「同一套機制再做一次」，邊際價值是零。
所以選站前先量，確認它跟第 1 份不是同一種東西。

| 量的東西 | nerdy.dev（本份）| sda 站（第 1 份來源）| scroll-cinema（第 1 份成品）|
|---|---|---|---|
| `animation-timeline` | **58** | 3 | 19 |
| `view-timeline` | **30** | 1 | 1 |
| `animation-range` | **16** | 3 | 8 |
| `view-transition-name` | **10** | 0 | 0 |
| `scroll-target-group` | **3** | 0 | 0 |
| range-name keyframe 選擇器 | **7** | 0 | 0 |
| `timeline-scope` 單次掛的軸數 | **30** | — | 1 |
| `no-preference` 包裹 | **42** | 0 | 0 |
| `animation:none!important` | **0** | 0 | 1 |

```bash
node scripts/_nd-diff-probe.mjs    # 可重跑，含健全性檢查
```

### 三個結構性差異

1. **降級方向相反**：第 1 份是 opt-out（動畫先寫再覆寫關掉），
   本份是 **opt-in**（整段包在 `no-preference` 裡）。
   opt-in 在結構上沒有 G-109 那個「覆寫漏一個維度」的漏洞。
2. **range-name keyframe 選擇器**（本份 7 個，另兩邊都 0）：
   區間寫在 `@keyframes` 的選擇器上，讓 entry 與 exit 有**不同的行為**。
   `animation-range` 屬性做不到（它只能給整段一個區間）。
3. **`timeline-scope` 的規模**：第 1 份 1 個軸（輪播標記），
   本份 12 個軸（純 CSS 捲動追蹤目錄）—— 內容網站才有的需求。

---

## 選站前提驗證（G-20 / G-27 / G-78）

curl 服務端 CSS 數宣告數，六個候選站只有一個過關：

| 候選 | 結果 |
|---|---|
| **nerdy.dev** | ✅ 58 / 30 / 16 |
| una.im | animation-timeline 2，太少 |
| open-props.style | 只有 scroll-snap |
| lenis.darkroom.engineering | ❌ JS 驅動（Lenis），不是原生 CSS |
| 12daysofweb.dev / tympanus codrops | ❌ 0 |

第三方污染檢查：`thirdPartyExcluded` 為空、`libs: []`、
mkto / geo- / onetrust / truste_ / intercom **全部 0 次**。

---

## sampleHealth warning 結案（G-7）

**「按鈕 3 個 vs 489 線索」** → 489 是 474 個 like/icon button 散在
383 篇 `.PostItem` 上的重複；原站真的沒有實心 CTA。
**但 3 個樣本裡有 2 個是 Shiki 程式碼高亮 token**（髒資料）——
按鈕 token 一律改取 `styles.css` 的第一方 `.icon-button` / `.like-button` 規則。

**首屏乾淨度**（G-107：沒有視覺工具時不要宣稱「用眼睛看了」）→
寫成 `scripts/_nerdy_overlay_check.mjs`：elementFromPoint 7 點全部打到真內容、
遮罩候選 0、iframe 0、唯一的 `<dialog id="lightbox">` 是 `open=false`。

---

## 🔴 兩個坑，症狀都是「安靜地什麼都不做」

兩個都是驗證器抓出來的，都不報錯：

1. **fixed 元素引用具名軸，要先 `timeline-scope` 提升** ——
   具名軸預設只有宣告者的子孫看得到。
   ⚠ 但**匿名 `scroll()` 在 fixed 上是會動的**（實測 0.35/0.65），
   所以「fixed 一定要具名軸」是錯的說法。
2. **`scroll-timeline-name` 只對真的會捲的容器有意義** ——
   `.nn-progress-host` 實測 `scrollHeight === clientHeight`（4921），
   它不是捲動容器，宣告的軸永遠不動。改用 `view-timeline`。

附帶：`:nth-of-type(n)` 按標籤名數，會讓 H3 與 H2 搶同一個具名軸。
必須用 `:nth-child(n of .nn-anchor)`。

---

## 對比處理（G-3）

draft 報「1 個按鈕文字對比低於 AA」。實算結果：

| | 原站 | 本 bundle |
|---|---|---|
| like 按鈕 | `#CED4DA` on `#FF1493` = **2.43** | `#030507` on `#FF1493` = **5.61** |
| 淺色強調文字 | `#FF1493` on `#F8F9FA` = **3.45** | `#B3006B` = **6.37** |

色相保留（328°），只降明度；原始值以 `--nn-neon-pink` 留存。

另外 `audit-render` 在淺色主題抓到**行內程式碼 1.06:1** ——
原因是 `code` 的字色直接寫了 `--nn-neon-cyan`（G-42：寫死的顏色不跟著主題走）。
改成主題化的 `--nn-code-ink`（深色 14.06:1 / 淺色 6.50:1）。

`scripts/_nn-contrast.mjs` 可重跑，**含一個預期不合格的反例**
（深色的 `gray-6` 搬到淺色只有 3.15:1），證明深淺不能共用同一階。

---

## 支援度（G-93）

`scripts/css-support-check.mjs` 本次補進 9 個之前沒列的屬性。
實測 Chrome 152：`animation-timeline` / `view-timeline-name` /
`scroll-timeline-name` / `timeline-scope` / `animation-range`
**全部僅 Chromium**，`scroll-target-group` 是草案。

CSS 不支援的屬性是靜默忽略，所以每一段都有 `@supports` 守門，
反面分支給**靜態的最終樣態**而非空白。

---

## 驗證（G-7 / G-23）

五支通用驗證器只驗內部一致，驗不到本份的核心主張，所以另寫：

- `scripts/_nn-motion-verify.mjs` —— 15 項（A 綁捲動可倒帶 / B 目錄游標且零 JS /
  C 降級是 opt-in / D motion.css 是選配）
- `scripts/_nn_verify_selftest.mjs` —— 6 個注入案例 × 2 個方向

> 🔴 第一版的 6 個注入案例**有 3 個是錯的**（沒製造出自己宣稱的情境），
> 已全部改掉並在註解裡寫明原因。
> 另外 C6 那一項原本在**未剝註解**的 CSS 文字上計數，
> 數到了我自己寫的「本份沒有一條 `animation: none !important`」那句話。

---

## 特徵 CSS

> 🔴 選擇器只用 class 與屬性，**不加元素限定**（G-44）——
> 探針頁一律用 `<span>` 渲染元件，寫 `button[data-comp="button"]` 永遠不匹配。
>
> ⚠ 每個 ```css 區塊都會被抽出來直接執行（G-15 / G-35）：
> 裡面**不可以有裸宣告**，說明一律寫成 CSS 註解。

### 霓虹輝光：休息態是 0 尺寸的陰影（本站最有識別度的一手）

原站量到 4 組陰影，其中 **3 組是 `0px 0px 0px 0px` 的彩色陰影**
（cyan 45 次、pink 42 次、indigo 5 次）—— 看起來像「沒有陰影」，
實際上是**把輝光的尺寸預設成 0，好讓它可以被 transition 動畫**。

```css
[data-comp="button"] {
  --_glow-size: 0;
  --_glow-color: #00FFFF;
  box-shadow: 0 0 var(--_glow-size) var(--_glow-color);
  border-radius: 100000px;
  background: #0D0F12;
  color: #F8F9FA;
  padding: 8px;
  transition: box-shadow 0.5s cubic-bezier(0, 0, 0.1, 1);
}

[data-comp="button"]:hover:not(:active) { --_glow-size: 5em; }
[data-comp="button"]:active { --_glow-size: 1.5em; }

/* 一排圖示鈕各自發不同顏色的光，不需要逐顆指定 class */
[data-comp="button"]:nth-of-type(2n) { --_glow-color: #FF1493; }
[data-comp="button"]:nth-of-type(3n) { --_glow-color: #82C91E; }
```

⚠️ **不要把 `0px 0px 0px 0px` 當成「沒有陰影」而省略掉。**
省略的話 hover 時輝光會從無到有地跳出來，
而原站是從 0 平滑長到 5em —— 那個差別正是這個站的手感。

### 實心強調鈕：pill + 深色反白字

```css
[data-comp="button-primary"] {
  background: #FF1493;
  color: #030507;          /* 🔴 不是原站的 #CED4DA（2.43:1），改成 5.61:1 */
  border-radius: 100000px;
  padding: 4px 8px;
  border: 0;
  box-shadow: 0 0 0 0 #FF1493;
  transition: transform 0.2s cubic-bezier(0.5, 1.25, 0.75, 1.25);
}

[data-comp="button-primary"]:hover { transform: scale(1.08); }
```

### 卡片與圖：Open Props 的合成式陰影階梯

```css
[data-comp="card"] {
  background: #0D0F12;
  color: #CED4DA;
  border: 1px solid #343A40;
  border-radius: 1rem;
  padding: 24px;
}

/* 🔴 陰影是「HSL 色 + strength 階梯」的合成式，不是寫死的 rgba。
   深色模式把 strength 從 1% 拉到 10%，同一組定義在兩個主題下自動變濃淡。
   ⚠ 展開成固定 rgba 會讓主題切換失效。 */
[data-comp="figure"] {
  --_shadow-color: 220 40% 2%;
  --_shadow-strength: 10%;
  border-radius: 4rem;
  box-shadow:
    0 -1px 2px 0 hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 2%)),
    0 2px 1px -2px hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 3%)),
    0 5px 5px -2px hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 3%)),
    0 10px 10px -2px hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 4%)),
    0 20px 20px -2px hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 5%)),
    0 40px 40px -2px hsl(var(--_shadow-color) / calc(var(--_shadow-strength) + 7%));
}
```

### 面板、輸入框、連結

```css
[data-comp="panel"] {
  background: #16191D;
  color: #CED4DA;
  border-radius: 1rem;
  padding: 24px;
  box-shadow: 0 3px 5px -2px hsl(220 40% 2% / 13%),
              0 7px 14px -5px hsl(220 40% 2% / 15%);
}

[data-comp="input"] {
  background: #030507;
  color: #F8F9FA;
  border: 1px solid #495057;
  border-radius: 5px;
  padding: 8px 16px;
}

/* 焦點環會「往內收」—— outline-offset 也吃 transition，是少見但很好的細節 */
[data-comp="input"]:focus-visible {
  outline: 2px solid #00FFFF;
  outline-offset: 3px;
  transition: outline-offset 145ms cubic-bezier(0.25, 0, 0.4, 1);
}

[data-comp="link"] {
  color: #91A7FF;
  text-decoration-thickness: 1px;
  text-underline-offset: 0.2em;
  transition: color 0.3s cubic-bezier(0.25, 0, 0.4, 1);
}

[data-comp="link"]:hover { color: #F8F9FA; }
```

### 字重的極端對比

```css
/* 內文 200 極細 + 1px 字距、標題 900 極粗且不加字距。
   中間的字重幾乎不用 —— 這是 system-ui 還能有識別度的關鍵。 */
[data-comp="dialogue"] {
  font-family: system-ui, sans-serif;
  font-weight: 200;
  letter-spacing: 1px;
  line-height: 1.5;
  color: #CED4DA;
  background: #16191D;
  border-radius: 1rem;
  padding: 24px;
}
```
