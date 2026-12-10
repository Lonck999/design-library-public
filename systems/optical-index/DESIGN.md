---
name: Optical Index
description: opsz + wght 雙軸排版系統——字級與光學尺寸連動，階層靠連續軸值而非離散字重
version: 1.0.0
inkOverride: "#1F6FA8"
inkOverrideWhy: "原站內文色實測 #3397D9（body 繼承值，_axis-probe.json 量到 rgb(51,151,217)），但它在白底只有 3.20 對比，不合格。色相保留、明度壓低到 #1F6FA8（5.39 ✓）。這是刻意的合規調整，不是量測誤差 —— 原站的原始值記在 tokens/colors.css 的 --oi-blue-raw。"
colors:
  background: "#FFFFFF"
  foreground: "#1F6FA8"
  primary: "#C4004E"
  secondary: "#1A5F90"
  muted: "#666666"
  border: "#D9D9D9"
  note: "#FFF457"
typography:
  # 🔴 下列 fontWeight 全部記的是「wght 軸值」，不是字重名稱。
  #    320 / 360 / 650 三個值在離散字重系統裡寫不出來 ——
  #    那正是本系統存在的理由。
  #    全部來自 v-fonts.com 瀏覽器實測（scripts/_oi-axis-probe.mjs）。
  h1:
    fontFamily: Roboto Flex
    fontSize: 32px
    fontWeight: "800"
    lineHeight: "1.25"
  h2:
    fontFamily: Roboto Flex
    fontSize: 24px
    fontWeight: "700"
    lineHeight: "1.25"
  h3:
    # ⚠ 實測 16px —— 與內文同級。階層完全靠 wght 650 拉開，不靠字級。
    fontFamily: Roboto Flex
    fontSize: 16px
    fontWeight: "650"
    lineHeight: "1.25"
  h4:
    fontFamily: Roboto Flex
    fontSize: 14px
    fontWeight: "500"
    lineHeight: "1.25"
  body:
    fontFamily: Roboto Flex
    fontSize: 16px
    fontWeight: "320"
    lineHeight: "1.25"
  link:
    fontFamily: Roboto Flex
    fontSize: 16px
    fontWeight: "320"
    lineHeight: "1.25"
  code:
    # ⚠ 原站沒有 code 樣本（zero <code> in page.html）。
    #   這裡沿用內文軸值 + 系統等寬字，並標明為推導值。
    fontFamily: ui-monospace
    fontSize: 14px
    fontWeight: "400"
    lineHeight: "1.5"
  ui-label:
    # 12px 那一階：footer / meta / tag / controls 共用，站上出現最多次。
    fontFamily: Roboto Flex
    fontSize: 12px
    fontWeight: "360"
    lineHeight: "1.25"
scales:
  fontFamily:
    base: "'Roboto Flex', ui-sans-serif, system-ui, sans-serif"
    mono: "ui-monospace, monospace"
  # 🔴 這不是字重表，是 wght 軸上的取樣刻度。中間值一樣合法。
  fontWeight:
    hairline: "200"
    caption: "250"
    faint: "300"
    body: "320"
    meta: "360"
    strong: "500"
    badge: "600"
    nav: "650"
    emph: "700"
    display: "800"
  # 兩個軸的區間 —— 本系統的真正尺標
  axes:
    opsz: "8 – 144"
    wght: "100 – 1000"
    wdth: "25 – 151"
  # 🔴 opsz 尺標：跟字級綁在一起。判準是 opsz ≈ 該階的 px 字級，
  #    唯一例外是標題（32px 配 opsz 20，刻意壓住）。
  opticalSize:
    micro: "8"
    small: "12"
    caption: "14"
    body: "auto"
    display: "20"
  fontSize:
    micro: "10px"
    sm: "12px"
    caption: "14px"
    base: "16px"
    lead: "20px"
    h2: "24px"
    h1: "32px"
    display: "88px"
  lineHeight:
    tight: "1"
    base: "1.25"
    loose: "1.5"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "6px"
  sm: "8px"
  md: "12px"
  base: "16px"
  xl: "22px"
  2xl: "28px"
  3xl: "44px"
  4xl: "64px"
rounded:
  none: "0"
  btn: "4px"
components:
  button:
    variants:
      default:
        backgroundColor: primary
        textColor: "#FFFFFF"
        rounded: btn
        padding: "12px 8px 16px"
      quiet:
        backgroundColor: note
        textColor: primary
        rounded: btn
        padding: "12px 8px 16px"
  input:
    backgroundColor: background
    textColor: foreground
    rounded: none
    padding: "8px"
  slider:
    trackColor: "#D9D9D9"
    thumbColor: "#C4004E"
    trackHeight: "4px"
    thumbHeight: "16px"
---

# Optical Index

## 設計哲學

**一個字型檔，兩個連續軸，零條 `font-weight`。**

原站 v-fonts.com 是可變字型的索引站。它自己就是用可變字型排版的 ——
第一方 `/assets/style.css` 裡有 **36 處 `font-variation-settings`**，
而整份 CSS 裡**沒有一條 `font-weight`**（唯一的 `font-weight: bold`
被 `@supports` 區塊換成了 `'wght' 500`）。

這份主題抽的是兩個軸，以及它們之間的關係。

### 三條規則

1. **階層 = wght 軸上的一個值，不是九檔裡的一檔。**
   原站實測用到 200 / 250 / 300 / 320 / 360 / 500 / 600 / 650 / 700 / 800。
   其中 **320（內文）、360（meta）、650（導覽與 h3）**
   在離散字重系統裡根本寫不出來 —— 只能在 300/400 或 600/700 之間二選一。

   最直接的證據是 `h3`：它的字級**跟內文一模一樣（16px）**，
   階層完全靠 `wght 650` 拉開。650 讓它明顯比內文（320）重、
   又明顯比 h1（800）輕，卡在一個離散系統到不了的位置。

2. **opsz 跟著字級走 —— 但不是一比一。**

   | 階 | font-size | opsz | 為什麼 |
   |---|---|---|---|
   | 角標 | 10px | 8 | 小字要撐開字腔、加粗筆畫才讀得到 |
   | meta | 12px | 12 | 一比一 |
   | 說明 | 14px | 14 | 一比一 |
   | 內文 | 16px | `auto` | 落在字型預設光學尺寸上，交給瀏覽器 |
   | 標題 | 32px | **20** | 🔴 刻意壓住，一比一會讓大標筆畫細到失去份量 |

   標題那格的不對稱是人工調過的證據。照抄，不要自作聰明改成 32。

3. **狀態 = 軸值過渡。**
   按鈕 hover 時 `wght 320 → 500`、active 時 → `700`。
   按下去時字真的變重，不只是位移。
   載入中的狀態用 `@keyframes` 直接動畫化軸值 ——
   一般字型只能動 `opacity` / `transform`，**軸值動畫是可變字型獨有的**。

### 與 `axis-recursive` 的分工

兩者同屬 `variable-type` 分類，但軸完全不重疊：

| | 軸 | 講的事 |
|---|---|---|
| `axis-recursive` | MONO / CASL / slnt / CRSV | 字型**個性**的連續切換（比例↔等寬、直立↔手寫） |
| `optical-index` | **opsz** / wght / wdth | **字級與光學尺寸的連動** |

`axis-recursive` 沒有 opsz 軸 —— 光學尺寸這個維度在這個 library 裡是空的，
本份補的就是它。

## 特徵 CSS

```css
/* 🔴 樞紐規則：讓軸值像 color 一樣沿 DOM 繼承。
   沒有它，每個元件都得自己重宣告一次完整的軸組合。 */
* {
  font-variation-settings: inherit;
}

html {
  font-family: 'Roboto Flex', ui-sans-serif, system-ui, sans-serif;
  font-variation-settings: 'wght' 320;
  font-optical-sizing: auto;
}

/* 🔴 階層靠軸值，不靠字級：h3 與內文同為 16px */
h3 {
  font-size: 16px;
  font-variation-settings: 'wght' 650;
}

/* 🔴 32px 標題配 opsz 20，不是 32 —— 刻意壓住 */
h1 {
  font-size: 32px;
  font-variation-settings: 'opsz' 20, 'wght' 800;
}

/* 12px 那一階：站上出現次數最多的排版規則 */
footer, .oi-meta, .oi-count, .oi-breadcrumbs, .oi-controls, figcaption {
  font-size: 0.75rem;
  font-variation-settings: 'opsz' 12, 'wght' 360;
}

/* 10px 角標：opsz 8 是整站最小的光學尺寸 */
.oi-badge {
  font-size: 0.625rem;
  font-variation-settings: 'opsz' 8, 'wght' 600;
}

/* 🔴 空狀態：把筆畫變細，而不是把顏色變灰。
   資訊層級由字型自己表達 —— 這是 opsz 系統才有的手法。 */
.oi-empty {
  font-variation-settings: 'opsz' 20, 'wght' 300;
}

/* 🔴 按鈕：三層硬邊位移陰影 + 軸值一起過渡
   原站 a.big-button 實測，陰影是藍色不是黑色，零模糊。
   ⚠ 選擇器雙寫（G-2）：探針頁的元素是 .btn / [data-comp="button"]，
     只寫 .oi-btn 的話 verify 會報「有寫但沒生效」。 */
.oi-btn, .btn, [data-comp="button"] {
  display: block;
  width: 100%;
  padding: 0.75em 0.5em 1em;
  text-align: center;
  border-radius: 0.25em;
  background: #C4004E;
  color: #FFFFFF;
  font-variation-settings: 'wght' 320;
  box-shadow: 3px 3px 0 0 #3397D9, 2px 2px 0 0 #3397D9, 1px 1px 0 0 #3397D9;
  transition: top 80ms ease, left 80ms ease, box-shadow 80ms ease,
              font-variation-settings 160ms ease;
  position: relative;
  top: 0;
  left: 0;
}

.oi-btn:hover, .btn:hover, [data-comp="button"]:hover {
  top: 1px;
  left: 1px;
  box-shadow: 2px 2px 0 0 #3397D9, 1px 1px 0 0 #3397D9;
  font-variation-settings: 'wght' 500;
}

.oi-btn:active, .btn:active, [data-comp="button"]:active {
  top: 2px;
  left: 2px;
  box-shadow: 1px 1px 0 0 #3397D9;
  font-variation-settings: 'wght' 700;
}

/* 主要按鈕槽位共用同一組硬邊陰影 */
.btn-primary, [data-comp="button-primary"], .gds-button {
  background: #C4004E;
  color: #FFFFFF;
  border-radius: 0.25em;
  box-shadow: 3px 3px 0 0 #3397D9, 2px 2px 0 0 #3397D9, 1px 1px 0 0 #3397D9;
  font-variation-settings: 'wght' 320;
}

/* 🔴 軸值動畫：一般字型做不到的事 */
@keyframes oi-pulse-wght {
  0%   { font-variation-settings: 'opsz' 20, 'wght' 200; }
  50%  { font-variation-settings: 'opsz' 20, 'wght' 800; }
  100% { font-variation-settings: 'opsz' 20, 'wght' 200; }
}

.oi-pulse {
  display: inline-block;
  animation: oi-pulse-wght 2.4s ease-in-out infinite;
}

@keyframes oi-opsz-sweep {
  0%   { font-variation-settings: 'opsz' 8,   'wght' 400; }
  50%  { font-variation-settings: 'opsz' 144, 'wght' 400; }
  100% { font-variation-settings: 'opsz' 8,   'wght' 400; }
}

.oi-sweep {
  display: inline-block;
  animation: oi-opsz-sweep 4s ease-in-out infinite;
}

/* 🔴 降級：預設顯示警告，支援時才藏起來。
   反過來寫的話，偵測本身壞掉會變成靜默通過。 */
@supports (font-variation-settings: 'wght' 200) {
  .oi-vf-warning { display: none; }
  strong, b {
    font-weight: normal;
    font-variation-settings: 'wght' 500;
  }
}

/* 標籤：原站 234 個，出現次數最多的元件
   ⚠ 雙寫到 link 槽位（G-2） */
.oi-tag, .link, [data-comp="link"] {
  font-size: 0.75rem;
  line-height: 1.5;
  font-variation-settings: 'opsz' 12, 'wght' 360;
  text-decoration: underline;
}

/* 警示框：粉框黃底，邊框用 em 跟著字級縮放
   ⚠ 雙寫到 panel / dialogue 槽位（G-2） */
.oi-note, .panel, [data-comp="panel"], .dialogue, [data-comp="dialogue"] {
  background: #FFF457;
  border: 0.2em solid #C4004E;
  color: #C4004E;
  padding: 1% 2%;
}

/* 欄位：原站零圓角、細框 */
.oi-field__input, .input, [data-comp="input"] {
  border: 1px solid #D9D9D9;
  border-radius: 0;
  padding: 8px;
  font-variation-settings: 'wght' 320;
}

/* 條目：刻意沒有卡片外觀 —— 只有一條上緣細線 */
.oi-entry, .card, [data-comp="card"] {
  border-top: 1px solid #D9D9D9;
  border-radius: 0;
  box-shadow: none;
  padding-top: 28px;
  background: transparent;
}

/* 字樣展示區 */
.oi-specimen, .figure, [data-comp="figure"] {
  font-variation-settings: 'opsz' 96, 'wght' 800, 'wdth' 65;
  border-radius: 0;
  padding: 22px 0;
}

/* 減少動態偏好：停掉動畫但停在可讀的軸值上，
   不要讓元素卡在 keyframe 的隨機中間值 */
@media (prefers-reduced-motion: reduce) {
  .oi-pulse, .oi-sweep {
    animation: none;
    font-variation-settings: 'opsz' 20, 'wght' 500;
  }
  .oi-btn { transition: none; }
}
```

## Warning 處置（G-3：每一條都要交代）

| draft.json warning | 處置 |
|---|---|
| 沒抓到按鈕樣本（buttons 0） | **不是抓取失敗。** 已查證：`page.html` 零個 `<button>`、零個自訂標籤（非 Web Components）、零個 onetrust/mkto/intercom 遮罩。站上真正的元件是 30 個 `<article class="typeface">` 與 67 個 `input[type=range]`，抽取器的選擇器對不上。按鈕 token 改從第一方 `style.css` 的 `a.big-button` 讀出，再用 `_oi-axis-probe.mjs` 驗證瀏覽器算繪值。 |
| 沒抓到卡片樣本（cards 0） | **原站真的沒有卡片。** 條目只靠留白與一條細線分隔，沒有框、沒有陰影、沒有圓角。`.oi-entry` 忠實反映這件事，**刻意不加卡片外觀**。 |
| 間距基數 6px 信心 0.72 | KNOWN-ISSUES 那條 rem/px GCD 問題的同型。原站間距骨幹是**百分比與 em**（`main{padding:2%}`、`*+*{margin-top:1rem}`、按鈕 `.75em .5em 1em`），不是固定 px。已改用 em/% 保留「間距跟著字級走」的性質，不換算成 px 凍結。 |
| 特徵：2 組自訂動畫（spinnee, target-highlighter） | `spinnee` 已採用（改成 `oi-pulse-wght` / `oi-opsz-sweep`，手法一比一）。`target-highlighter` 是錨點跳轉高亮，與排版系統無關，不採用。 |
| 原站四個色全低於 4.5 對比 | 色相保留、明度壓到合規，每個值的實算對比寫在 `tokens/colors.css`（`scripts/_oi-contrast.py` 產出）。原始值保留為 `--oi-*-raw` 供對照。 |

## 核心主張的驗證（G-23）

repo 裡沒有任何工具會問「軸值真的改變了字的長相嗎」——
`verify.mjs` 比對 token、`check-bundles` 看檔案、`audit-render` 量對比，
全部是內部一致性。所以另寫了 `scripts/_oi-axis-verify.mjs`：

量「墨水量」（深色像素數）而不是 advance width ——
⚠ Roboto Flex 的 opsz 軸**不改變前進寬度**，用寬度量會得到「軸沒生效」的錯誤結論。

```
wght  200 →  5315        opsz   8 → 8571
wght  320 →  6538        opsz  20 → 7267
wght  500 →  8651        opsz  60 → 5206
wght  650 → 10615        opsz 144 → 4486
wght  800 → 12307
wght 1000 → 14756        差異 91.1%，opsz 越大筆畫越細
單調遞增，+178%
```

**而且證明過它會抓失敗**：`--selftest` 把量測元素換成沒有可變軸的系統字，
兩項判定立刻變 ✗、`exit 1`；還原後 `exit 0`。兩個方向都測過。

## Do's and Don'ts

| ✓ Do | ✗ Don't |
|---|---|
| 用 `font-variation-settings: 'wght' N` 表達階層 | 用 `font-weight: bold` —— 會觸發合成粗體或另一個字型檔 |
| opsz 跟著字級走（小字放大 opsz 值以外的階都一比一） | 標題也用一比一的 opsz —— 會讓大標筆畫細到失去份量 |
| 空狀態把筆畫變細（`wght 300`） | 空狀態只把顏色變灰 —— 那是靜態字型的做法 |
| 間距用 `em` / `%`，跟著字級縮放 | 把 `2%` 換算成固定 px 凍結住 |
| 保留 `* { font-variation-settings: inherit }` | 刪掉它 —— 每個元件都得重宣告完整軸組合 |
| 陰影用零模糊的硬邊位移，顏色是藍不是黑 | 換成柔和陰影 —— 那會變成另一個風格桶 |
| 條目只用留白與細線分隔 | 加卡片框線／圓角／陰影 —— 原站沒有卡片 |
| 用 `--oi-*-ink` / `--oi-*-surface` 分開的合規色 | 直接用 `--oi-*-raw` 當文字色 —— 那四個全部低於 4.5 |
