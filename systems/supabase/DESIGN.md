---
version: alpha
name: Emerald Terminal
description: 帶綠味的近黑介面：雙色分行標題、1px 漸層外框卡片、翡翠綠 CTA、幾何無襯線標題配中性內文。
themeReinterpretation: true
# 🔴 本 bundle 刻意採用與原站相反的主題方向。
#    supabase.com 是**淺色站**（probe-theme 實測 data-theme="light"、
#    bg=oklch(0.995 0 34)≈白、isDark=false、dualTheme=false），
#    而 emerald-terminal 是**深色系統**——這是設計意圖，不是重現失誤。
#
#    ⚠ 這件事本來只寫在下方正文（「原站是淺色站，深色模式是補的」），
#      但 verify.mjs 讀不到散文，於是把「頁面底色 ΔE=91」報成 FAIL。
#      2026-09-09 補上這個聲明欄位，讓機器也知道。
#      色票／排版／元件等其他檢查照常，只有「頁面底色/文字色」不適用。
colors:
  primary: "#3ECF8E"
  secondary: "#006239"
  tertiary: "#BDA4FF"
  neutral: "#181A19"
  background: "#131413"
  surface: "#181A19"
  surfaceHi: "#1C1E1D"
  ink: "#EDEFEE"
  inkMuted: "#BCBDBC"
  inkDim: "#989A99"
  border: "#2A2D2B"
  borderStrong: "#3D413F"
  onPrimary: "#131413"
  onSecondary: "#EDEFEE"
  accentViolet: "#BDA4FF"
  accentPeach: "#FFCDA1"
  greenDeep: "#002918"
  # 🔴 原站實測的主 CTA 底色（rgb(114,227,173)）。supabase.com 只有淺色，
  #    這顆才是「原站的主按鈕」；上面的 secondary #006239 是深色模式補的。
  brandLight: "#72E3AD"
  onBrandLight: "#030303"
typography:
  h1:
    fontFamily: Manrope
    fontSize: 46px
    fontWeight: 500
    lineHeight: 1
  h2:
    fontFamily: Manrope
    fontSize: 34px
    fontWeight: 600
    lineHeight: 1.2
  h3:
    fontFamily: Manrope
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.25
  h4:
    fontFamily: Manrope
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.55
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 450
    lineHeight: 1.5
  body-copy:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 450
    lineHeight: 1.5
  body-sm:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: 450
    lineHeight: 1.33
  ui-label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 450
    lineHeight: 1.5
  code:
    fontFamily: Source Code Pro
    fontSize: 13px
    fontWeight: 500
    lineHeight: 1.7
rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 8px
  xl: 12px
  xxl: 16px
spacing:
  xxs: 4px
  xs: 6px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 40px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: xl
    padding: xl
  button-primary:
    backgroundColor: secondary
    textColor: ink
    rounded: md
    padding: sm
    typography: ui-label
  # 原站實測的主按鈕（淺色模式）：淺綠底 + 深字
  button-primary-light:
    backgroundColor: brandLight
    textColor: onBrandLight
    rounded: md
    padding: sm
    typography: ui-label
  button:
    backgroundColor: surface
    textColor: ink
    rounded: md
    padding: sm
    typography: ui-label
---

# Emerald Terminal

拆解自 [supabase.com](https://api.example.com)（**2026-08-29 重抓並依四份 probe 更正**；
初版擷取日 2026-08-22）。更正清單見文末〈2026-08-29 重建的更正紀錄〉。

> 🔴 **原站是淺色站。** `probe-theme` 實測 `dualTheme: false`。
> 本規格的「綠味近黑」深色模式是**補的**，不是 supabase.com 的實測值。

## 這套系統在做什麼

**它把「黑」調成綠的，然後幾乎不用顏色。**

介面色全部落在 `hsl(150, 1~6%, x%)` ——飽和度只有 1% 到 6%，
肉眼看是黑白灰，但跟真正的中性灰並排就會發現它偏綠。
這一點點綠味讓翡翠綠 CTA 出現時**像是從底色長出來的**，而不是貼上去的。

| 一般深色 SaaS | Emerald Terminal |
|---|---|
| 純中性灰 `#111 / #222` | **帶綠味近黑** `#131413 / #181A19`（S=2~4%） |
| 標題一整行同一個顏色 | **雙色分行**：第一行 muted、第二行白 |
| 標題內文同一套字體 | **Manrope 標題 + Inter 內文**，兩套幾何差異 |
| `border: 1px solid` | **1px padding 的漸層外框**包實色內卡 |
| 品牌色滿版當背景 | 品牌綠只出現在 CTA、圖示、程式碼高亮 |

### 跟 Midnight Precision（Linear）的分工

兩套都是深色科技風，但**不能互換**：

| | Midnight Precision | Emerald Terminal |
|---|---|---|
| 底色 | 純無彩 `#08090A` | 帶綠 `#131413` |
| 分層 | `inset 1px` 極低對比描邊 | **漸層外框**（頂亮底暗） |
| 標題 | 單一 Inter Variable 510/590 | **雙字體** Manrope + Inter |
| 品牌色 | 幾乎不進介面 | 綠色 CTA 是主角 |
| 氣質 | 冷、精密、克制 | 溫、開放、開發者友善 |

要「昂貴的產品工具」選前者，要「開源開發者平台」選後者。

## 語氣與文案原則

**對工程師講話，但不裝高冷。**

- **標題是可執行的承諾**：「Build in a weekend, scale to millions」——
  兩個具體的量級，不是「加速你的開發流程」。
- **雙色分行本身就是文案結構**：第一行給前提（灰），第二行給結果（白）。
  寫標題時就要想好在哪裡斷。
- **列產品名詞，不列形容詞**：Storage、Realtime、Vector、Data APIs。
- **程式碼即說明**：能用 8 行 code 講完的，不要寫成三段散文。
- **開源立場要講白**：「You're never locked in」比「彈性架構」有力。

分寸：**像同事在跟你介紹他自己也在用的工具。**

## 視覺基礎

### 色彩

**綠味近黑四階：**

```
#131413  頁面底      S=2.6%
#181A19  卡片／次要按鈕  S=4%
#1C1E1D  懸停態
#2A2D2B  分隔線
```

⚠ **不要換成 `#121212` 這種純中性灰。** 差別很小，但綠色 CTA 放上去
會立刻變得像外來的貼紙。這套系統的和諧感就靠那 2~4% 的綠味。

**文字三階：**

| Token | 色值 | 對比 | 用途 |
|---|---|---|---|
| `ink` | `#EDEFEE` | 15.99 | 標題、主要內文 |
| `inkMuted` | `#BCBDBC` | 9.80 | 雙色標題的第一行、次要說明 |
| `inkDim` | `#989A99` | 6.52 | 標籤、metadata |

**綠色有兩個，不要搞混：**

```
#3ECF8E  亮翡翠  →  圖示、連結、程式碼高亮、focus 環
#006239  深翡翠  →  主要按鈕底色（配 #EDEFEE 文字，對比 6.48）
```

亮綠當按鈕底會太刺眼，深綠當文字色對比不足（2.47）。**各司其職。**

紫 `#BDA4FF` 與桃 `#FFCDA1` 只出現在程式碼語法高亮，不進介面。

### 字體

```
Manrope        標題（幾何無襯線，字腔開闊）
Inter          內文與 UI
Source Code Pro  程式碼
```

**Manrope 是這套系統的辨識度來源。** 它比 Inter 更幾何、字腔更開，
拿來當標題會有「產品文件封面」的感覺。內文換回 Inter 是因為
Manrope 在小字級的可讀性不如 Inter。

⚠ 標題字重 **500 / 600**，不要用 700。這套系統的標題靠字級大小分階，
不靠字重。

## 特徵 CSS

以下是 DESIGN.md token 表達不了、但**構成這個風格身分**的部分。
直接複製。

### 1. 雙色分行標題 —— 這是最重要的一個

```css
.et-headline {
  font-family: Manrope, system-ui, sans-serif;
  font-size: 34px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: -0.01em;
  color: #EDEFEE;              /* 第二行：亮 */
}
.et-headline > .lead {
  display: block;
  color: #BCBDBC;              /* 第一行：暗 */
  font-weight: 500;            /* 順便輕一階 */
}
```

用法：

```html
<h2 class="et-headline">
  <span class="lead">Stay productive and manage your app</span>
  without leaving the dashboard
</h2>
```

**兩行不是視覺裝飾，是語意分層**：前提在暗、結論在亮。
單行標題不要硬拆。

### 2. 1px 漸層外框卡片 —— 招牌手法

原站的卡片不是 `border`，是**外層只有 1px padding 的漸層盒子包一個實色內卡**。
漸層從頂端微亮到底色，做出「光從上方打下來」的立體感。

**推薦寫法（單元素，不需多包 DOM）**：用雙背景 + `background-clip`，
底色畫在 `padding-box`、漸層畫在 `border-box`，透明邊框讓漸層只露出 1px。

```css
.et-card,
[data-comp="card"] {
  border: 1px solid transparent;
  border-radius: 12px;
  padding: 24px 16px;
  color: #EDEFEE;
  background:
    linear-gradient(#181A19, #181A19) padding-box,
    linear-gradient(rgba(237,239,238,.075) 0%, #181A19 100%) border-box;
  transition: background .2s cubic-bezier(0, 0, .2, 1);
}
.et-card:hover,
[data-comp="card"]:hover {
  background:
    linear-gradient(#181A19, #181A19) padding-box,
    linear-gradient(rgba(237,239,238,.16) 0%, #181A19 100%) border-box;
}
```

**原站的兩層 DOM 寫法**（需要內卡有自己的捲動或 overflow 時才用）：

```css
.et-card--nested { padding: 1px; border-radius: 12px;
  background: linear-gradient(rgba(237,239,238,.075) 0%, #181A19 100%); }
.et-card--nested > .inner { background: #181A19; border-radius: 11px; padding: 24px 16px; }
```

⚠ **兩層寫法的內圓角一定要比外圓角小 1px。** 兩個都寫 12px 的話，
外框在四個角會露出比直邊粗的一圈，很明顯。單元素寫法沒有這個問題。

### 3. inset 描邊（次要分層用）

```css
.et-surface,
[data-comp="panel"],
[data-comp="figure"] {
  background: #181A19;
  border-radius: 8px;
  box-shadow: inset 0 0 0 1px rgba(255, 255, 255, 0.12);
}
```

漸層外框給主角卡片用；`inset` 描邊給列表項、輸入框這種量大的元件用
（便宜很多，不需要多包一層 DOM）。

### 4. 按鈕

```css
.et-btn,
[data-comp="button"] {
  font-family: Inter, system-ui, sans-serif;
  font-size: 14px;
  font-weight: 450;
  line-height: 1.5;
  padding: 8px 16px;
  border-radius: 6px;
  background: #181A19;
  color: #EDEFEE;
  border: 1px solid rgba(237, 239, 238, 0.13);
  transition:
    color .2s cubic-bezier(0, 0, .2, 1),
    background-color .2s cubic-bezier(0, 0, .2, 1),
    border-color .2s cubic-bezier(0, 0, .2, 1);
}
.et-btn:hover,
[data-comp="button"]:hover { background: #1C1E1D; border-color: rgba(237,239,238,.24); }

.et-btn--primary,
[data-comp="button-primary"] {
  background: #006239;
  color: #EDEFEE;
  border-color: rgba(62, 207, 142, .3);   /* 邊框用亮綠帶透明 */
}
.et-btn--primary:hover,
[data-comp="button-primary"]:hover { background: #007946; border-color: rgba(62,207,142,.5); }

.et-btn:focus-visible,
[data-comp="button"]:focus-visible,
[data-comp="button-primary"]:focus-visible {
  outline: none;
  box-shadow: 0 0 0 2px #131413, 0 0 0 4px #3ECF8E;   /* 雙環：先切開再發光 */
}
```

**主要按鈕的邊框用亮綠 30% 透明**，不是實色。這讓深綠按鈕在深底上
有一圈幾乎看不見的輪廓，不會糊掉——這是全站最容易被漏掉的細節。

### 5. Pill 分頁切換

```css
.et-tab {
  padding: 8px 32px;
  border-radius: 9999px;
  background: transparent;
  color: #989A99;
  border: 1px solid transparent;
  font-size: 14px;
  transition: all .15s cubic-bezier(.4, 0, .2, 1);
}
.et-tab[aria-selected="true"] {
  background: #131413;
  color: #EDEFEE;
  border-color: #EDEFEE;       /* 選中時邊框是最亮的白 */
}
```

⚠ 注意選中態的邊框是**純亮白**，跟其他地方的低對比描邊完全相反。
分頁需要一眼看出「我在這」，這裡刻意破例。

### 6. 程式碼區塊

```css
.et-code,
[data-comp="dialogue"] {
  font-family: "Source Code Pro", ui-monospace, Menlo, monospace;
  font-size: 13px;
  font-weight: 500;
  line-height: 1.7;
  background: #131413;
  border-radius: 12px;
  padding: 20px;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.08);
}
.et-code .tok-keyword { color: #BDA4FF; }   /* 紫：import / const / export */
.et-code .tok-string  { color: #3ECF8E; }   /* 綠：字串 */
.et-code .tok-fn      { color: #FFCDA1; }   /* 桃：函式名 */
.et-code .tok-comment { color: #989A99; }
```

程式碼區塊的底色**比卡片更暗**（用頁面底色），跟一般做法相反。
這樣程式碼看起來像「嵌進去的凹槽」，不是浮起來的卡片。

### 7. 輸入框

```css
.et-input,
[data-comp="input"] {
  background: #131413;
  color: #EDEFEE;
  border: 1px solid #2A2D2B;
  border-radius: 6px;
  padding: 8px 12px;
  font-family: Inter, system-ui, sans-serif;
  font-size: 14px;
}
.et-input::placeholder { color: #989A99; }
.et-input:focus,
[data-comp="input"]:focus {
  outline: none;
  border-color: #3ECF8E;
  box-shadow: 0 0 0 2px rgba(62, 207, 142, .2);
}
```

輸入框底色用**頁面底色**（比卡片暗），跟程式碼區塊同一個邏輯：
可輸入的區域是「凹進去的」。

### 8. 動效

原站 14 組 keyframes **全部 14 組**來自第三方元件庫
（sonner toast 4 組：`swipe-out`／`sonner-fade-in`／`sonner-fade-out`／`sonner-spin`；
vaul drawer 10 組：`fadeIn`／`fadeOut`／`slideFrom|To × Bottom|Top|Left|Right`），
**沒有一組是設計系統的一部分**（初版寫「12 組」是低估）。
真正屬於這套風格的只有轉場曲線：

```css
:root {
  --et-ease: cubic-bezier(0, 0, .2, 1);      /* 減速，用於顏色變化 */
  --et-ease-io: cubic-bezier(.4, 0, .2, 1);  /* 標準，用於位移與尺寸 */
  --et-fast: .15s;
  --et-base: .2s;
}

@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

**動效只做顏色與邊框，不做位移。** 這套系統沒有滑入、彈跳、視差。

### ⚠ 這站有 three.js

首屏背景是 **three.js 畫的 WebGL 粒子場**，拆解器抓不到，
本規格也不含它。要類似效果請自己實作，或直接**省略**——
這套系統的識別度在漸層外框與雙色標題，不在背景動畫。

---

## Do's and Don'ts

**Do**

- 底色帶 2~4% 綠味飽和度
- 標題 Manrope、內文 Inter，兩套分開
- 主角卡片用 1px padding 漸層外框，內圓角 −1px
- 深綠 `#006239` 當按鈕底，亮綠 `#3ECF8E` 當前景
- 轉場只變顏色，時長 .15s ~ .2s

**Don't**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會讓它變成一般的深色 SaaS 站 */
background: #121212;                       /* 純中性灰，綠 CTA 會變外來物 */
background: #3ECF8E; color: #fff;          /* 亮綠當底配白字，對比 2.2 讀不到 */
border: 1px solid #006239;                 /* 主按鈕邊框要用亮綠透明，不是深綠實色 */
font-family: Manrope;                      /* 內文也用 Manrope，小字會變難讀 */
box-shadow: 0 0 24px #3ECF8E;              /* 霓虹光暈，那是 cyberpunk 不是這個 */
font-weight: 700;                          /* 標題最重 600 */
transform: translateY(-4px);               /* 卡片懸停浮起，這套只變顏色 */
```

- 不要讓紫色與桃色離開程式碼區塊
- 不要在同一個畫面用超過一顆綠色主按鈕
- 不要把雙色標題拆成兩個獨立的 `<h2>`（無障礙與 SEO 都會壞）

---

## 淺色模式與深色模式

### 🔴 先講最重要的一件事：原站只有淺色

`probe-theme` 2026-08-29 實測 **`dualTheme: false`**。

原站的 DOM 上**確實掛著** `.dark` / `.light` class 與 `data-theme="dark"` 屬性
（`theme-modes.json` 的 `mechanism` 欄位有記），253 個 CSS 變數裡也有
`--colors-gray-dark-alpha-*` 這種為深色準備的 token。
**但那些線只是被拉好了，抓取當下切不動：**

```
prefersColorScheme: false      沒有 @media (prefers-color-scheme) 生效
storageKeys: []                沒有主題偏好被寫進 storage
單一主題實測: bg oklch(0.995 0 34) / ink oklch(0.1 0 34) / isDark false
```

> ⚠️ **不要因為在 class 清單裡看到 `dark` 就寫「原站有雙主題」。**
> 這是 G-7「拿推論冒充實測」的同型陷阱 ——
> 看到 `dark` class 是**觀察**，「原站可切深色」是**推論**，實測否定了推論。
>
> 初版這份 DESIGN.md 就是這樣寫錯的（舊 465 行：「原站**有雙主題**」），
> 2026-08-29 更正。

### 原站唯一實測到的那一套（淺色）

| 角色 | 原站實測 | sRGB |
|---|---|---|
| 頁面底 | `oklch(0.995 0 34)` | `#FDFDFD` |
| 卡片底 | `oklch(1 0 34)` | `#FFFFFF` |
| 主要文字 | `oklch(0.1 0 34)` | `#030303` |
| 次要文字 | `oklch(0.52065 0 34)` | `#696969` |
| 主 CTA 底 | `rgb(114, 227, 173)` | `#72E3AD` |
| 主 CTA 文字 | `oklch(0.1 0 34)` | `#030303` |
| 主 CTA 邊框 | `oklab(0.685565 -0.144466 0.057858 / .75)` | `rgba(22, 182, 116, .75)` |
| 品牌綠 | `#3ECF8E`（`page.html` 87 次，logo SVG）；設計 token `--color-brand-900: #3fcf8e` | — |

### 深色模式是**補的**，不是原站的

`bundles/emerald-terminal` 的深色是依「綠味邏輯」外推的，**原站沒有這些值**：

| 補的 token | 值 | 在原站 grep 命中數 |
|---|---|---|
| `--color-bg` | `#131413` | **0** |
| `--color-surface` | `#181A19` | **0** |
| `--color-brand-deep`（主按鈕底） | `#006239` | **0** |
| `--color-ink` | `#EDEFEE` | **0** |

原站最接近的深綠是設計 token `--color-brand-1100: #2b825b` 與
`--color-green-1100: #18794e`。`#006239` 是為了配 `#EDEFEE` 文字達到
對比 6.48 而挑的，**是推測不是實測**。

```css
/* 這一套是原站實測 */
:root,
[data-theme="light"] {
  color-scheme: light;
  --et-bg:        #FDFDFD;
  --et-surface:   #FFFFFF;
  --et-ink:       #030303;
  --et-border:    rgba(0, 0, 0, .15);
  --et-btn-bg:    #72E3AD;                    /* 淺綠，原站實測 */
  --et-btn-ink:   #030303;
  --et-btn-edge:  rgba(22, 182, 116, .75);    /* 原站 oklab 換算 */
  --et-card-edge-top: rgba(0, 0, 0, .08);
  --et-card-edge-bot: rgba(0, 0, 0, .04);
}

/* ⚠ 這一套全部是補的，沒有原站佐證 */
[data-theme="dark"] {
  color-scheme: dark;
  --et-bg:        #131413;
  --et-surface:   #181A19;
  --et-ink:       #EDEFEE;
  --et-border:    rgba(237, 239, 238, .13);
  --et-btn-bg:    #006239;
  --et-btn-ink:   #EDEFEE;
  --et-btn-edge:  rgba(62, 207, 142, .3);
  --et-card-edge-top: rgba(237, 239, 238, .075);
  --et-card-edge-bot: #181A19;
}
```

**綠色的層級在兩個模式下是反過來的：**

```
淺色（實測）底 #72E3AD（淺）  ←  前景 #097C4F（深）
深色（補的）底 #006239（深）  ←  前景 #3ECF8E（亮）
```

⚠ 直接把補出來的 `#006239` 搬到白底會過重（對比 8.9，看起來像個黑洞）；
把實測的 `#72E3AD` 搬到深底則會刺眼。**這顆按鈕必須兩套色值。**

亮綠 `#3ECF8E` 是唯一兩邊共用的色——它在深底對比 9.25、在白底對比 2.0，
所以**淺色模式只能拿它當大標題**（大字放寬到 3:1），不能當內文或小字。

---

## 響應式斷點

**CSS 宣告了 8 個斷點**（依規則數）：
`min-1024px(363) / min-768px(342) / min-640px(194) / min-1280px(188) /
min-1536px(34) / min-480px(15) / max-600px(6) / max-769px(3)`

**實測會換版的只有 3 個**（`probe-responsive` 2026-08-29，前後 1px 真的改了東西）：

- **640px** — h1 字級 **34px → 46px** ⬅ 初版漏了這一個
- **768px** — 一行欄數 4 → 5（`ul.grid`）
- **1024px** — 一行欄數 5 → 6

一行欄數：390px = 4　768px = 5　1440px = 6
三個尺寸都無橫向溢出（溢出率 0%），nav 在 390px 仍顯示（不收成漢堡選單）。

> ⚠️ **宣告 8 個、有效 3 個。** 其餘 5 個（1280 / 1536 / 480 / 600 / 769）
> 量不到版面變化。不要照抄 CSS 的斷點清單當設計規則。

---

## 內頁版面（probe-pages 實測）

走訪 5 個路徑：`/`、`/homepage.md`、`/pricing`、`/docs`、`/blog`。
**主容器寬五頁一致（1440px，佔視窗 100%）**，差異在別的地方：

| 項目 | 首頁 `/` | 內頁 |
|---|---|---|
| h1 | **46px**（全站唯一） | `/pricing` 34px、`/docs` 34px、`/blog` 16px |
| 行寬 measure | 238 | `/pricing` 495、`/blog` 472、`/docs` 368 |
| twoCol | 無 | **只有 `/pricing` 是 `grid` 二欄** |
| `<header>` | 386px | **其餘四頁都沒有** |
| nav | 65px `relative` | `/docs` **51px `static`**；其餘同首頁 |
| footer | 1097px | `/pricing`、`/blog` 1097px；`/docs` **129px** |
| 文字量 | 7906 | `/pricing` **12972**、`/blog` 5098、`/docs` 3289 |

**三條可套用的規則：**

1. **h1 只有首頁 46px**，內容頁 34px，列表頁（`/blog`）降到 16px
   ——那頁的視覺重心在卡片標題（h3 14px × 49），不在頁面大標
2. **`<header>` 是首頁專屬**，內頁靠 nav 撐版面
3. **文件頁的 nav 與 footer 都縮小**（51px / 129px），
   跟行銷頁 1097px 的巨型 footer 是兩種節奏

⚠ `/homepage.md` 是純 markdown 檔（無 header/nav/footer、無標題結構），
**不是版面樣本**。上述結論的內頁樣本數是 **3**，不是 4。

---

## 互動元件（probe-interactive 實測）

> ⚠️ **KNOWN-ISSUES 的規則：`interactive.json` 一律人工複驗後才寫進 DESIGN.md。
> 本次沒有做人工瀏覽器複驗，因此以下全部標為「未複驗」，
> 只當線索使用。**

`probe-interactive` 2026-08-29 在首頁抓到 **15 個**候選（初版的舊 probe 只抓到 2 個
誤判，所以初版寫「沒抓到可用資料」—— 那個結論已過期）。

**15 個裡 14 個 `looksReal: false`。唯一帶完整可見樣式的一筆**
（觸發器「Toggle theme」，`aria-haspopup`）：

```
tag div / role="menu" / cls "z-50 min-w-32 overflow-hidden"
box       240×94 @(1024, 678)
background oklch(1 0 34) = #FFFFFF        ← 這是淺色站的值
border     1px solid oklch(0.1 0 34 / 0.144163)
radius     6px
padding    4px
z-index    50
shadow     0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1)
animation  enter .15s ease

looksReal  false ／ 駁回：position: static、與觸發器無 aria-controls 關聯
```

**建議的採用方式：只取幾何值，顏色吃自己的 token。**
`bundles/emerald-terminal` 的 `.et-menu` 就是這樣做的：

```css
.et-menu,
[data-comp="menu"] {
  min-width: 128px;              /* 原站 min-w-32 */
  padding: 4px;                  /* 原站實測 */
  border-radius: 6px;            /* 原站實測 */
  z-index: 50;                   /* 原站實測 */
  box-shadow: 0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1);
  background: var(--color-surface-top);   /* ⚠ 不用原站的 #FFFFFF */
  border: 1px solid var(--color-border);
  overflow: hidden;
}
@keyframes et-menu-enter { from { opacity: 0; } to { opacity: 1; } }
.et-menu[data-state="open"] { animation: et-menu-enter .15s ease both; }
```

**其餘 14 筆的駁回理由**（`rejectReasons` 摘要）：

| 觸發器 | 抓到的 | 駁回理由 |
|---|---|---|
| Privacy Settings | `div.w-full py-0!` 1440×101 | 無可見樣式；`static`、無 `aria-controls` |
| Solutions | `span` 135×40，子元素 0 | 無可見樣式 |
| Product ×3 | `div.border-y border-border` 1440×202、`img` 1070×603 | `static`/`relative`、無 `aria-controls` |
| Developers ×2 | `section` 1440×862 / 1440×898 | **尺寸剛好等於視窗**，像定位殼不是面板 |
| L2 tab ×4 | `li`、`section`、`div.block dark:hidden` | 無可見樣式 |
| Product（`a` 538×375，底 `#FFFFFF`、radius 8px） | 有樣式 | `static`、無 `aria-controls` —— **這是頁面上的卡片，不是浮層** |

> ⚠️ 「尺寸剛好等於視窗」「沒有任何可見樣式」是誤判的招牌症狀（KNOWN-ISSUES #14）。

---

## 已知限制

- **三套字體**（Manrope / Inter / Source Code Pro）都要載入，比單字體系統重
- 帶綠味的近黑在色偏藍的螢幕上會被抵銷，看起來就是普通灰
- 深綠按鈕 `#006239` 對比 6.48，過 AA 但**沒過 AAA**（需 7.0）
- 首屏 three.js 背景不在本規格內
- 🔴 **深色模式整套沒有原站佐證**（`dualTheme: false`，原站只有淺色）。
  見上方〈淺色模式與深色模式〉。
- 🟡 **互動元件資料未經人工複驗**，只採用幾何值。
- 🟡 內頁版面結論的樣本數是 **3**（`/pricing`、`/docs`、`/blog`），
  `/homepage.md` 不算。
- 🟡 `sampleHealth` 抽到 8 個按鈕，但其中 1 個是 `Skip to content` 跳過連結、
  1 個是推文卡片（`block group/tweet-card`）。**真正的 CTA 樣本是 6 個。**

---

## 2026-08-29 重建的更正紀錄

| # | 初版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「原站**有雙主題**」（舊 465-468 行） | `dualTheme: false`。class 有但切不動 | 看到 `dark` class 就下結論，把觀察當推論的結果（G-7 同型） |
| 2 | 「14 組 keyframes 其中 **12 組**來自第三方」 | **14 組全部**（sonner 4 + vaul 10） | 沒有逐條核對就給約略數字 |
| 3 | 「這站**沒抓到可用的互動元件資料**」（舊 544 行） | 新版 probe 抓到 **15 個**，其中 1 個帶完整幾何 | 沿用了 probe 強化前的結論。**能力升級後結論要重跑** |
| 4 | 「漸層外框**需要多一層 DOM**，純 CSS 無法在單一元素上同時做漸層邊框與實色底」（舊「已知限制」） | 同一份文件的〈特徵 CSS 2〉早就給了單元素寫法（雙 background + `background-clip`），bundle 也是這樣實作的 | **自己跟自己矛盾**：特徵 CSS 更新了，已知限制沒跟著更新 |
| 5 | 主按鈕邊框（淺色）`rgba(21, 182, 116, .75)` | `oklab(0.685565 -0.144466 0.057858 / .75)` = **`rgba(22, 182, 116, .75)`** | 換算誤差 1（R 通道） |
| 6 | 響應式只列 768 / 1024 兩個斷點 | 實測有 **3 個**，漏了 **640px（h1 34→46px）** | 沒有把 h1 換級當成「換版」 |

**已核對後確認無矛盾**（查過沒問題，不是沒查）：
品牌綠 `#3ECF8E`（`page.html` 87 次）、按鈕圓角 6px（8 樣本中 5 個）、
按鈕 padding `8px 16px`、卡片外 12px 內 11px（−1px 規則）、
容器 1280px、間距基數 4px、字體堆疊三套的出現次數
（Inter 154 / Source Code Pro 44 / Manrope 34）、h1 46px/500/lh1.0、
`thirdPartyExcluded` 為空陣列且 `cls` 無任何第三方名稱、
`viewport.png` 目視無 modal / 遮罩 / 聊天機器人 —— **來源乾淨**。
