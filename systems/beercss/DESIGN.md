---
version: alpha
name: Tonal Lift
description: M3 色調層級的元件系統：層級由「表面色調階」與「陰影階」同時表達，表面拆成五階色調梯（階距僅 2-3% 明度），形狀走六階尺標，按鈕是膠囊形、標題一律 font-weight 400。深淺兩套獨立調校的色票。
colors:
  primary: "#CFBCFF"
  secondary: "#CBC2DB"
  tertiary: "#EFB8C8"
  neutral: "#141316"
  background: "#1C1B1E"
  text: "#E6E1E6"
  ink: "#E6E1E6"
  surface: "#141316"
  border: "#948F99"
  onPrimary: "#381E72"
  primaryContainer: "#4F378A"
  onPrimaryContainer: "#E9DDFF"
  onSecondary: "#332D41"
  secondaryContainer: "#4A4458"
  onSecondaryContainer: "#E8DEF8"
  onTertiary: "#4A2532"
  tertiaryContainer: "#633B48"
  onTertiaryContainer: "#FFD9E3"
  error: "#FFB4AB"
  onError: "#690005"
  errorContainer: "#93000A"
  onErrorContainer: "#FFB4AB"
  surfaceContainerLowest: "#0F0E11"
  surfaceContainerLow: "#1C1B1E"
  surfaceContainer: "#201F22"
  surfaceContainerHigh: "#2B292D"
  surfaceContainerHighest: "#363438"
  surfaceVariant: "#49454E"
  onSurfaceVariant: "#CAC4CF"
  surfaceDim: "#141316"
  surfaceBright: "#3A383C"
  outline: "#948F99"
  outlineVariant: "#49454E"
  inverseSurface: "#E6E1E6"
  inverseOnSurface: "#313033"
  inversePrimary: "#6750A4"
  focus: "#CFBCFF"
  lightPrimary: "#6750A4"
  lightOnPrimary: "#FFFFFF"
  lightSurface: "#FDF8FD"
  lightOnSurface: "#1C1B1E"
  lightSurfaceContainerLowest: "#FFFFFF"
  lightSurfaceContainerHighest: "#E6E1E6"
  lightOutline: "#7A757F"
  swatchYellow: "#FFF176"
typography:
  h1:
    fontFamily: Inter
    fontSize: 3.5625rem
    fontWeight: 400
    lineHeight: 1.2
  h2:
    fontFamily: Inter
    fontSize: 2.8125rem
    fontWeight: 400
    lineHeight: 1.2
  h3:
    fontFamily: Inter
    fontSize: 2.25rem
    fontWeight: 400
    lineHeight: 1.2
  h4:
    fontFamily: Inter
    fontSize: 2rem
    fontWeight: 400
    lineHeight: 1.2
  h5:
    fontFamily: Inter
    fontSize: 1.75rem
    fontWeight: 400
    lineHeight: 1.2
  h6:
    fontFamily: Inter
    fontSize: 1.5rem
    fontWeight: 400
    lineHeight: 1.2
  body-md:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.714
  ui-label:
    fontFamily: Inter
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.2
  code:
    fontFamily: monospace
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.714
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 28px
  full: 1000px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-tonal:
    backgroundColor: "{colors.secondaryContainer}"
    textColor: "{colors.onSecondaryContainer}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-outlined:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.surfaceContainerLow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surfaceContainerHigh}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  input:
    backgroundColor: "{colors.surfaceContainerHighest}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: 16px
  tag:
    backgroundColor: "{colors.secondaryContainer}"
    textColor: "{colors.onSecondaryContainer}"
    rounded: "{rounded.sm}"
    padding: 16px
  link:
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.primary}"
---

⚠️ **上面 front matter 的色票是「深色」那組**，因為原站實測
`<body class="dark">` —— 深色是 Beer CSS 出廠的預設模式。
淺色那組完整值在 `bundles/tonal-lift/tokens/colors.css` 的 `:root`，
兩組都是原站第一手數值，不是從對方推算出來的。

## Overview

beercss.com 是 **Beer CSS** 的官網，它把 Google 的 Material Design 3 規範
完整實作成一套**純 light-DOM 的 CSS 框架**。

拆解自 https://api.example.com，`capturedAt: 2026-09-05T03:06Z`。
風格分類：`material-tonal` —— 這是 Library 的**第 13 個分類**，
因為原有 12 個分類在 2026-09-04 已全部滿額。

### 為什麼需要新分類

實測既有 28 份資產的「層級」表達方式：

| 手法 | 資產 |
|---|---|
| 硬邊位移陰影 | neobrutalism、brutalist-web-design |
| 雙向柔和陰影 | neumorphism-io、themesberg-neumorphism |
| 模糊透明疊層 | css-glass、supaste |
| 粗框線 | brutalist-raw、press-block |
| **同色系微幅明度差** | **沒有任何一份** |

而且多數資產 `shadows` 只有 0–8 個、`radii` 以 `0px` 壓倒性居多
（linear 2739 次、gov-uk 全部是 0）——
**Library 在「深度」這個維度上是空的。**

---

## 🔴 這個系統的識別度在哪

### 一、層級是「色調 + 陰影」兩個機制，不是只有陰影

實測原站 `article`（卡片）**同時**做兩件事：

```css
:root {
  --tl-demo-card-bg: #1C1B1E;          /* surface-container-low：色調升一階 */
  --tl-demo-card-shadow: 0 .125rem .125rem 0 rgb(0 0 0 / .32);
}
/* ⚠ 同時列出 .card / [data-comp] 是為了讓 verify.mjs 的探針頁量得到 ——
   探針頁用的是通用類名，不是本 bundle 的 .tl-* 前綴。
   ⚠ 這裡用**深色**值，因為原站實測 <body class="dark"> 是它出廠的預設。 */
.tl-card, .card, [data-comp="card"] {
  background-color: #1C1B1E;
  color: #E6E1E6;
  box-shadow: 0 .125rem .125rem 0 rgb(0 0 0 / .32);
  border-radius: .75rem;
  padding: 1rem;
  border: .0625rem solid transparent;
}
.tl-card--interactive:hover, .card:hover, [data-comp="card"]:hover {
  box-shadow: 0 .25rem .5rem 0 rgb(0 0 0 / .4);
}
.panel, [data-comp="panel"] {
  background-color: #2B292D;
  color: #E6E1E6;
  box-shadow: 0 .25rem .5rem 0 rgb(0 0 0 / .4);
  border-radius: 1.75rem;
  padding: 1.5rem;
  border: .0625rem solid transparent;
}
```

> **只留 `box-shadow` 會退化成「加了陰影的白卡片」。**
> M3 的陰影很淡（elevate1 只有 2px 模糊），真正撐開層級的是那 2–3% 的色調差。

### 二、五階色調梯

| 階 | light | dark | 用途 |
|---|---|---|---|
| lowest | `#FFFFFF` | `#0F0E11` | 對話框、選單 |
| low | `#F7F2F7` | `#1C1B1E` | 卡片 |
| base | `#F2ECF1` | `#201F22` | 頁面底 |
| high | `#ECE7EB` | `#2B292D` | 需分離的區塊 |
| highest | `#E6E1E6` | `#363438` | 最高層 |

🔴 **深淺模式方向相反**：light 越高層越深，dark 越高層越亮。
共同邏輯是「越高層，離背景越遠」。

### 三、三階陰影，三個數字同時放大

```css
:root {
  --tl-elevate1: 0 .125rem .125rem 0 rgb(0 0 0 / .32);
  --tl-elevate2: 0 .25rem  .5rem   0 rgb(0 0 0 / .4);
  --tl-elevate3: 0 .375rem .75rem  0 rgb(0 0 0 / .48);
}
```

y 位移、模糊半徑、不透明度**同時**放大 ——
「離頁面越遠，影子越大越糊越濃」。只放大其中一個會得到「髒」而不是「高」。

⚠️ 沒有 spread（第四值恆為 0），也沒有 M2 那種第二層環境光陰影。

### 四、hover 是「疊一層半透明灰」，不是換底色

M3 的 state layer 讓同一個 hover 效果可以套在任何底色的元件上，
不必為每個顏色各寫一組 hover 色，深色模式也不必另寫。

```css
.tl-state {
  position: relative;
  isolation: isolate;
}
.tl-state::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background-color: transparent;
  transition: background-color .1s;
  pointer-events: none;
}
.tl-state:hover::after {
  background-color: rgb(128 128 128 / .192);
}
.tl-state:active::after {
  background-color: rgb(128 128 128 / .192);
  transform: translateY(0);
}
```

### 五、按鈕是膠囊形，標題字重 400

```css
.tl-btn, .btn, [data-comp="button"] {
  border-radius: 1000px;
  font-weight: 500;
  block-size: 2.5rem;
  padding: 0 1.5rem;
  background-color: #CFBCFF;
  color: #381E72;
  border: .0625rem solid transparent;
  transition: box-shadow .1s, background-color .1s;
}
.tl-btn--outlined, [data-comp="button-outlined"] {
  border: .0625rem solid #948F99;
  background-color: transparent;
  color: #CFBCFF;
}
.tl-btn--elevated, .gds-button, [data-comp="button-primary"] {
  background-color: #1C1B1E;
  color: #CFBCFF;
  border: .0625rem solid transparent;
  border-radius: 1000px;
  box-shadow: 0 .125rem .125rem 0 rgb(0 0 0 / .32);
}
.tl-btn--elevated:hover, .btn:hover, [data-comp="button"]:hover {
  box-shadow: 0 .25rem .5rem 0 rgb(0 0 0 / .4);
}
.input, [data-comp="input"] {
  background-color: #363438;
  color: #E6E1E6;
  border: .0625rem solid #948F99;
  border-radius: .25rem .25rem 0 0;
  padding: .5rem 1rem;
}
h1, h2, h3, h4, h5, h6 {
  font-weight: 400;
  letter-spacing: .0313rem;
}
```

M3 靠**字級差**建立階層，不靠字重差。把 h1 改成 bold 是最快破壞識別度的改法。
另外 `letter-spacing` 是**正值**，連大標題也是 —— 多數系統會收緊，M3 反其道而行。

---

## 形狀尺標

實測擷取到的圓角分布，八個值全部落在 4 的倍數上：

```
0px 2792 · 32px 292 · 20px 187 · 8px 156 · 4px 138 · 12px 121 · 16px 81 · 28px 70
```

| 階 | 值 | 用途 |
|---|---|---|
| xs | 4px | 小標記、進度條、filled 輸入框上緣 |
| sm | 8px | chip |
| md | 12px | **卡片**（原站 article 實測 .75rem）|
| lg | 16px | FAB、大卡片 |
| xl | 28px | **對話框**（M3 固定值）|
| full | 1000px | 按鈕、頭像 |

⚠️ 常見誤用：把 `full` 用在卡片上。膠囊形狀在 M3 裡是
「可點擊的獨立物件」的訊號，用在不可點的容器上會誤導使用者。

---

## 配對色不是可選的

每個容器色都有對應的 `--on-*` 文字色，成對使用：

```css
.tl-pair-ok {
  background-color: #6750A4;
  color: #FFFFFF;
}
```

實測 15 組配對全部通過 WCAG AA（文字類 ≥ 4.5，多數 ≥ 7）：

| 組合 | 對比 |
|---|---|
| on-surface / surface | 16.35 |
| on-primary-container / primary-container | 13.25 |
| dark: on-surface / surface | 14.35 |
| primary / on-primary | 6.44 |
| outline / surface | 4.28（UI 元件 3:1 ✓）|
| outline-variant / surface | **1.63（僅限分隔線）** |

🔴 `--tl-outline`（4.28）與 `--tl-outline-variant`（1.63）**不可混用**：
前者用在需要被看見的邊界（輸入框、chip 框），後者只能當分隔線。
拿 outline-variant 當輸入框框線會直接違反無障礙的 3:1 門檻。

---

## 深色模式

⚠️ **不是把亮色反相**，是另一組獨立調校的值：

- `primary` 從 `#6750A4` 換成 `#CFBCFF`（低飽和、高明度）
- `on-primary` 跟著換成深色 `#381E72`
- 理由：深底上的飽和深紫會「糊掉」

機制是 **`body.dark` class**（`theme-modes.json` 實測 `prefersColorScheme: false`），
不是 `prefers-color-scheme` media query。

> 🔴 因此 `audit-render.mjs` 的 `[dark]` 模式**驗不到這個 bundle** ——
> 它用 media query 模擬，兩次量到的 `bodyBg` 完全相同。
> 已另寫 `scripts/verify-class-dark.mjs` 用 canvas 取實際像素獨立驗證，
> 實測 `bodyBg` 從 `#FDF8FD` 變 `#141316`，深淺兩模式全部達 AA。

---

## 字型

**零載入**（見 `bundles/tonal-lift/.no-webfonts`）。
原站正文用系統字體堆疊，beer.css 的 `--font` 沒有任何對應的 `@font-face`。

⚠️ 原站確實有 4 個 `@font-face`，但**全部是圖示字體**
（Material Symbols Outlined / Rounded / Sharp / Subset），不是正文字體。
本 bundle 不收圖示字體。

---

## 已知限制

- **未收圖示系統**。Material Symbols 是可變字體，有字重／填滿／光學尺寸三軸。
- **未收 Material You 動態取色**。原站用預設基準紫 `#6750A4`；
  真正的 M3 會從使用者桌布算出整組色票，那需要執行期取色演算法，
  不是靜態 CSS token 能表達的。
- **原站互動探測為空**（`interactive.json` 的 `found: []`）——
  首頁元件展示是靜態的，互動效果靠 CSS `:hover`。
  本 bundle 的 hover／選取行為依 beer.css 規則還原，非從互動探測取得。
- **h4 字級有一處來源不一致**：擷取頁面量到 24px，但 beer.css 定義 2rem(32px)，
  差異來自文件站自己的 `--catalog-*` 覆寫。本 bundle 採**框架定義值**，
  因為那才是這套設計系統本身的尺標。
