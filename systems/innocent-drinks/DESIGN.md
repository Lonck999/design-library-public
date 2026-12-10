---
version: alpha
name: Wobble Orchard
description: 手繪 SVG 外框配水果色票：按鈕的形狀是畫出來的，不是 border-radius。
colors:
  primary: "#527525"
  secondary: "#C32439"
  tertiary: "#CBF4A6"
  neutral: "#9AA394"
  background: "#FFFDF1"
  surface: "#FFFFFF"
  text: "#212721"
# 🔴 內文色自動判定在這站無解，四個判準全部否決（見 KNOWN-ISSUES）：
#    ① body 繼承值 ② 面積權重 ③ CSS 出現次數 ④ 實際渲染取樣
#    每個都能修好幾站、弄壞另幾站，弄壞的組合每次都不同 ——
#    因為「哪一段是內文」是編輯決策，不是可觀測的視覺屬性（G-87）。
inkOverride: "#212721"
inkOverrideWhy: "原站 CSS 出現 286 次（.txt-color-sharpieBlack .cmp-text{color:#212721}）。capture 量到的 #000000 是 body/li 的繼承預設值，且它進不了面積統計前三（白42/棕10/綠4）"
  textMuted: "#55604F"
  border: "#212721"
  onPrimary: "#FFFFFF"
typography:
  fontFamilies:
    display: "'Fredoka', 'Noto Sans TC', 'PingFang TC', sans-serif"
    body: "'Nunito', 'Noto Sans TC', 'PingFang TC', sans-serif"
    ui: "'Fredoka', 'Noto Sans TC', 'PingFang TC', sans-serif"
  scale:
    display: { size: "64px", lineHeight: "1", weight: 600 }
    h1: { size: "48px", lineHeight: "1", weight: 600 }
    h2: { size: "40px", lineHeight: "1.2", weight: 600 }
    h3: { size: "25px", lineHeight: "1.2", weight: 500 }
    body: { size: "16px", lineHeight: "1.5", weight: 300 }
    small: { size: "14px", lineHeight: "1.5", weight: 300 }
    body-xs: { size: "12px", lineHeight: "1.4", weight: 300 }
spacing:
  base: 4
  scale: [4, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96]
rounded:
  none: "0px"
  sm: "10px"
  md: "16px"
  lg: "24px"
  full: "999px"
---

# Wobble Orchard

拆解自 [innocentdrinks.co.uk](https://api.example.com/)（2026-08-30）。

## 這套系統在做什麼

**它把「手畫的線」當成介面的基本元素，而不是裝飾。**

一般「有機風／手繪風」網站的做法是：圓角加大、配色調暖、放幾張插圖。
骨架仍然是規則的矩形，只是柔化。

innocent 不是。它的按鈕、區塊邊界**全部是真的畫出來的曲線** ——
左右兩端弧度不一樣、上下邊線微微起伏、四個角不對稱。

| 一般有機風網站 | Wobble Orchard |
|---|---|
| `border-radius: 24px` | **SVG path 畫的歪斜膠囊** |
| 主色 / 次色 / 危險色 | **35 個水果命名的色 token** |
| `transition: ease` | **`cubic-bezier(.63,-.01,.26,1.49)`（會過衝）** |
| 內文 400、標題 700 | **內文 300、標題 600** |
| 按鈕 14px、內文 16px | **按鈕 19px，比內文大** |

---

## 🔴 形狀不在 CSS 裡

原站的按鈕：

```text
<a class="cmp-button">
  <span class="cmp-button__text">the full story</span>
  <svg class="button-background" preserveAspectRatio="none">
    <path d="M132.92 1.5q5.36 0 11.41.11a19.5 19.5 0 0119.17 19.5…"/>
  </svg>
</a>
```

`<a>` 本身 `background` 透明、`border: 0`、`border-radius: 0`。
**視覺全部在 path 的 `fill` / `stroke` 上。**

`border-radius` 在數學上只能畫規則橢圓角 ——
就算用八值語法也只是「平滑的變形橢圓」，不是「筆畫的抖動」。

⚠ 這件事讓擷取器漏掉 33 個按鈕（`buttons: 1`），
因為 `backgroundColor` / `borderTopWidth` / `boxShadow` 三個都是空的。
已修並寫進 AGENT-LESSONS。

---

## 色彩：顏色是「水果」，不是「語意」

原站沒有 `--color-primary` 這種東西，它有 35 個水果 token
（grass / berry / banana / bud / sky / mango / spinach…），
用 `.btn-grass`、`.txt-color-berry` 這種**組合式**類別。

### 🔴 深色水果 / 淺色水果不可互換

| 水果 | 值 | 配白字 | 配墨字 | 當文字（奶油底） |
|---|---|---|---|---|
| grass | `#527525` | **5.34 ✓** | 2.85 ✗ | **5.23 ✓** |
| berry | `#E03E52` | 4.22 ✗ | 3.62 ✗ | 4.13 ✗ |
| banana | `#FFC845` | 1.54 ✗ | **9.88 ✓** | 1.51 ✗ |
| bud | `#CBF4A6` | 1.23 ✗ | **12.37 ✓** | 1.21 ✗ |

- **深色水果** → 當底配**白字**
- **淺色水果** → 當底只能配**墨字**，當文字完全不能用

⚠ berry `#E03E52` 兩邊都不過。原站拿它配白字是**原站的無障礙缺陷**，
本 bundle 用壓暗版 `#C32439`（白字 5.93 ✓）。

⚠ 底色是 `#FFFDF1` 奶油白，**不是 `#FFFFFF`**。
`#FFFFFF` 是卡片/浮層用的。搞反的話卡片會消失在背景裡。

---

## 特徵 CSS

### 按鈕：SVG 畫的歪斜膠囊

⚠ 依 G-2 全部雙寫選擇器（`.class` 與 `[data-comp]`）。

```css
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 12px 24px;
  min-height: 44px;
  font-family: 'Fredoka', 'Noto Sans TC', sans-serif;
  font-size: 19px;
  font-weight: 600;
  line-height: 1.15;
  text-decoration: none;
  white-space: nowrap;
  color: #FFFFFF;
  cursor: pointer;
  background-color: transparent;
  border: none;
  border-radius: 0;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 165 43.57' preserveAspectRatio='none'%3E%3Cpath fill='%23527525' d='M132.92 1.5q5.36 0 11.41.11a19.5 19.5 0 0119.17 19.5h0v1.18a19.5 19.5 0 01-19 19.5q-10.47.27-16.08.28h-.63c-2.09 0-3.62 0-4.57-.1-3.81-.26-11.8-.35-21.26-.36h-2.68c-12.09 0-26.08.14-36.65.24-6.32.06-11.43.11-14.17.12h-.85q-7.35 0-27-.39A19.5 19.5 0 011.5 22.08 19.84 19.84 0 017.1 8.13a19.06 19.06 0 0113.64-5.72c12.69.08 22.1 0 28.37-.25 5.81-.23 14 0 23 .16 12.66.29 26.71.61 37.28-.16q8.66-.65 21.91-.66h1.63z'/%3E%3C/svg%3E");
  background-size: 100% 100%;
  background-repeat: no-repeat;
  background-position: center;
  transition: all .75s cubic-bezier(.63, -.01, .26, 1.49);
}

/* 🔴 招牌：hover 時整顆按鈕長大、抬起、微微轉一點角度 */
.btn:hover, [data-comp="button"]:hover {
  transform: translateY(-2px) scale(1.03) rotate(-.6deg);
}
.btn:active, [data-comp="button"]:active {
  transform: translateY(1px) scale(.98) rotate(.3deg);
  transition: transform .3s cubic-bezier(.63, -.01, .26, 1.49);
}
```

### 卡片與面板：手繪矩形（四角弧度不對稱）

⚠ 這裡**可以**用 `border-radius`，因為卡片是直邊矩形只有角是圓的 ——
用八值語法讓四個角各不相同，就得到「手畫的方框」。
按鈕不行是因為它整條邊都在起伏。

```css
.card, [data-comp="card"] {
  display: block;
  padding: 24px;
  background: #FFFFFF;
  color: #212721;
  border: 3px solid #212721;
  border-radius: 26px 18px 24px 16px / 18px 26px 16px 24px;
  transition: all .75s cubic-bezier(.63, -.01, .26, 1.49);
}
.card:hover, [data-comp="card"]:hover {
  transform: translateY(-4px) rotate(-.5deg);
}

.panel, [data-comp="panel"] {
  padding: 32px;
  background: #CBF4A6;
  color: #212721;
  border-radius: 34px 22px 30px 20px / 22px 34px 20px 30px;
}

.figure, [data-comp="figure"] {
  margin: 0;
  padding: 12px;
  background: #FFFFFF;
  border: 2px solid #212721;
  border-radius: 22px 16px 20px 14px / 16px 22px 14px 20px;
}

.dialogue, [data-comp="dialogue"] {
  display: inline-block;
  padding: 16px 20px;
  background: #FFEBC0;
  color: #212721;
  border: 2px solid #212721;
  border-radius: 26px 20px 24px 18px / 20px 26px 18px 24px;
}
```

### 輸入框

```css
.input, [data-comp="input"] {
  display: block;
  width: 100%;
  padding: 12px 16px;
  font-family: 'Nunito', 'Noto Sans TC', sans-serif;
  font-size: 16px;
  font-weight: 300;
  color: #212721;
  background: #FFFFFF;
  border: 2px solid #212721;
  border-radius: 18px 12px 16px 10px / 12px 18px 10px 16px;
  transition: border-color .5s ease;
}
.input:focus, [data-comp="input"]:focus {
  outline: 3px solid #527525;
  outline-offset: 2px;
  border-color: #527525;
}
```

### 連結：手繪波浪底線

```css
a:not(.btn):not(.card):not(.gds-button) {
  color: #527525;
  text-decoration-line: underline;
  text-decoration-style: wavy;
  text-decoration-thickness: 1.5px;
  text-underline-offset: 4px;
  transition: color .5s ease;
}
```

---

## 動態：那條會過衝的曲線

```text
--ease-wobble: cubic-bezier(.63, -.01, .26, 1.49);
```

**-0.01 和 1.49 都超出 `[0,1]`** ——
曲線會先往回縮一點，再衝過頭，然後彈回來。就是果凍感。

原站實測出現 5 次（`all .75s`），是這套系統的動態簽名。
換成 `ease` 之後所有互動會變成「正確但無聊」。

⚠ 時長偏長（`.5s ~ .8s`）。壓到 `.2s` 會讓過衝變成「閃一下」，反而像 bug。
⚠ 必須加 `prefers-reduced-motion` 保護 —— 彈跳幅度大，是實際的不適來源。

---

## 排版

| 元素 | 原站實測 | 說明 |
|---|---|---|
| h1 | 64px / **行高 1.0** | 大標題完全不留行距 |
| p | 16px / 1.5，**Light** | 內文比一般網站細 |
| 按鈕 | **19px**，Bold | 比內文大，是頁面主角 |

⚠ **原站用「換字型檔」切換粗細，不是 `font-weight`** ——
全站 `font-weight: 400`，粗細差異來自載入 InnocentSans Bold 還是 Light。
本 bundle 改成標準 font-weight，但保留落差：內文 **300**、標題 **600**。

⚠ 全站標題**小寫**（"a bit about us"）——這是語氣不是疏漏。
但不要用 `text-transform: lowercase` 強制，那會把 B Corp 也弄小寫。

---

## ⚠ 誠實標示

| 項目 | 來源 |
|---|---|
| 按鈕 SVG path、三變體、19px、padding | **原站實測** |
| 35 個水果色票、字級行高、cubic-bezier | **原站實測** |
| 奶油白 `#FFFDF1` 頁面底 | **整頁截圖像素統計實測** |
| Card / Panel / Input / Figure / Dialogue | 🔴 **本 bundle 設計**（原站 `cards: 0`） |
| 深色主題整套 | 🔴 **本 bundle 設計**（原站無雙主題） |
| 壓暗版 berry `#C32439` | 🔴 **本 bundle 修正**（原站不達 AA） |

### 🔴 底色差點被判成純黑

原站 `body`/`html` 都沒有 `background-color`（AEM 把底色畫在 `.cmp-container` 的手繪 SVG 上）。
`extract.mjs` fallback 成 `#000000`，宣告「主題 dark、對比 21」——**完全錯誤**。

整頁截圖像素統計：`#FFFDF1` 19.8%、近黑合計 **0.11%**。

`pageBg` 是所有對比計算的基準，一旦是假的，
accent 挑選與深淺決策全錯，**而且每個數字看起來都很正常**。
已修 extract.mjs（fallback 改用實測 `backgrounds[0]`）。

### sampleHealth

`buttons: 5 / cards: 0`。按鈕逐一查證全部是第一方 AEM 元件
（`cmp-button` / `cmp-teaser__action-link`），無 mkto / geo- / onetrust / intercom。
卡片 0 是真實結果 —— 原站首頁版面單位不是卡片。
