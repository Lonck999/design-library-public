---
version: alpha
name: Spatial Stage
inkOverride: "#CBD1E1"
inkOverrideWhy: "capture 取樣權重最高的文字色是 #FFFFFF（weight 98），但那是標題與按鈕文字，不是內文。原站 CSS 明寫 `body, html { color: var(--clr-text) }`，而 `--clr-text: #cbd1e1` —— body 的 computed color 實測正是 rgb(203,209,225)。白色在原站的角色是 h1/h2 與三型按鈕的前景（`--clr-link: #fff`、`--clr-sidebar-link-hover: #fff`、`--clr-text-hire: #fff`），面積大是因為標題字級大、按鈕多，不是因為它是內文色。與 primer 那份同型（量到的黑是繼承值，不是設計值）——「哪一段是內文」是編輯決策，不是可觀測性質（G-87）。"
description: '深度被當成一套座標系而非一層陰影的系統。核心是「父層開視域、子層活在裡面」：容器宣告 perspective（實測原站 6 個值，各自對應一種觀看距離：400px 盒模型示範最近、500px 翻牌計數器、600px 領獎台、650px 目標框、800px 對戰磚與肖像、900px 盒模型外層），子層用 transform-style: preserve-3d 繼承那個座標系，元素於是真的有 X/Y/Z 三軸姿態而不只是被投影。第二個特徵是傾角本身被 token 化成一組尺標（3/5/10/12/20/25/45/90deg），於是「這個東西斜多少」是一個具名選擇而不是隨手填的角度 —— 對戰磚靜止 rotateY(0)、hover 轉 12deg 並放大 1.1；肖像的方向相反，靜止就是 rotateY(25deg) 模糊半透明，hover 才轉正站直並上浮 50px；翻牌計數器實測 computed 為 matrix3d(1,0,0,0,0,0,-1,0,0,1,0,0,0,0,0,1) 即 rotateX(90deg)，是真的翻面不是換圖。第三個特徵是深度靠三階底色拉開（#07080B 最遠 / #181D23 中景 / #252E36 近景）而不是靠投影堆疊 —— 深色底上投影幾乎看不見，撐起層級的是底色差與 1px inset 高光（rgba(255,255,255,0.1) 1px 1px 2px inset），這與一般淺色系統用陰影做層次的邏輯相反。玻璃卡則是 94.5deg 漸層加 backdrop-filter: blur(20px)。按鈕一律 40px 全圓角，三型（黃 #FEE333 配深字 15.50、藍 #0060CA 配白字 5.96、灰 #323F4A 配白字 10.77），hover 用 scale 做按壓感而非變色位移。間距基數 8px（信心 0.72、樣本 11），但尺標保留 3.2/9.6/11.2 這三個 rem×0.2 的小數階不四捨五入。斷點實測只有一個（600px，h1 32→25.6px），原站無容器查詢。⚠ 本份只收原站第一方 CSS module 裡的 3D，不含 .atropos-* —— 那是第三方傾斜函式庫（G-7）。'
colors:
  primary: "#FEE333"
  secondary: "#0060CA"
  tertiary: "#323F4A"
  neutral: "#91A7BE"
  background: "#07080B"
  text: "#CBD1E1"
  ink: "#CBD1E1"
  surface: "#181D23"
  surfaceLift: "#252E36"
  border: "#27313A"
  borderDeep: "#111217"
  onPrimary: "#07080B"
  onSecondary: "#FFFFFF"
  onTertiary: "#FFFFFF"
  heading: "#FFFFFF"
  muted: "#91A7BE"
  link: "#CBD1E1"
  focus: "#FEE333"
typography:
  h1:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 32px
    fontWeight: 600
    lineHeight: 1.4
  h2:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 24px
    fontWeight: 600
    lineHeight: 1.4
  h3:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.4
  p:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.4
  a:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.2
  li:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.4
  button:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 18px
    fontWeight: 500
    lineHeight: 1.4
rounded:
  none: 0px
  s: 4px
  m: 8px
  l: 16px
  xl: 40px
spacing:
  2xs: 4px
  xs: 8px
  s: 12px
  m: 16px
  l: 24px
  xl: 32px
  2xl: 48px
components:
  button:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.onTertiary}"
    rounded: "{rounded.xl}"
    padding: 16px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.xl}"
    padding: 16px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 12px
  tag:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.heading}"
    rounded: "{rounded.xl}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Spatial Stage

## Overview

拆解自 **[cssbattle.dev](https://api.example.com/)**，擷取於 2026-09-23。
風格分類 `spatial-depth` —— Library 第 **22 類**、這個分類的第 **1** 份。

bundle 在 `bundles/spatial-stage/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增第 22 類（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 21 類中僅 `anchored-overlay` 缺 1。
**但本日實測 44 站找不到誠實的第 2 份**（見下節），
依 G-19 改問「這個庫在表達手法上還缺什麼」，依 G-25 答案必須是可重跑的數字。

量出來的缺口（`scripts/_gap-2026-09-23.sh`，46 個 bundle / 55 個 capture）：

```
                      bundles   captures(原站)
perspective                0          90
transform-style            0          54
rotateX                    0          63
rotate3d                   0           3
view-transition-name       0           5
```

`perspective` / `transform-style` / `rotateX` 三個都是**乾淨的 0**，
而 25 個原站在用（arena、excalidraw、linear、supabase、vercel、oatly…）。

bundles 側僅有的相近命中經逐一展開全是假陽性：
`translate3d` 8 處、`rotateY` 10 處分佈在 cli-native / conference-vivid /
doodle-frame / tty-code，**全部是 `translate3d(0,0,0)` 這類 GPU 加速寫法
或 2D 平面旋轉**，沒有一份建立過 3D 座標系。

> 庫裡 46 份全部用「陰影 + z-index 疊圖層」表達層次 ——
> 那是把平面疊起來，不是給元素第三個軸。

---

## 選站的前提驗證（G-20 / G-7 / G-27）

### 第一輪：先確認 anchored-overlay 真的補不了

`scripts/_cand-2026-09-23.sh` 及三批延伸，curl **44 站**服務端 CSS 實測。
命中錨定軸的只有 4 個，全部不可用：

| 候選 | anchor-name | 判定 |
|---|---|---|
| anchor-positioning.oddbird.net | 33 | ❌ **polyfill 測試夾具**（`--my-anchor`、`fake.css`、`invalid-anchor.css`），無設計識別；且 oddbird 已收錄 |
| nerdy.dev | 4 | ❌ 已收錄（scroll-linked）|
| paste.twilio.design | 15 | ❌ **302 到 github.com**，CSS 全是 `github.githubassets.com` Primer ＝ G-7 污染，且 Primer 已是本類第 1 份 |
| anchor-tool.com | 1 | ❌ 僅 6.5KB CSS，拆不出系統（2026-09-22 已判定過）|

> 🔴 **與其湊一份來源污染的第 2 份，不如誠實留缺口。**
> paste.twilio.design 若只看數字（15 / 120 / 5）是本日最漂亮的候選 ——
> 它正是 carbon-enterprise（G-7）那次的形狀：數字全對，來源全錯。

### 第二輪：3D 維度的候選實測

`scripts/_cand3d-2026-09-23.sh` 及延伸，36 站：

| 候選 | perspective | preserve-3d | rotateX/Y 具角度 | 判定 |
|---|---|---|---|---|
| **cssbattle.dev** | **6** | **4** | **26** | ✅ 兩軸都有分量，且有完整設計系統 |
| 3dtransforms.desandro.com | 9 | 4 | 50 | ❌ 教學 demo，0 個 CSS 變數、0 個 box-shadow，拆不出系統 |
| sandwich.co | 2 | 1 | 76 | △ 僅 9 個 CSS 變數 |
| ui.aceternity.com | 11 | 3 | 7 | △ 2576 個變數多為 Tailwind 預設（G-7 風險）|
| minecraft.net | 0 | 2 | 5 | ❌ perspective 為 0 |
| rauno.me / interfaces.rauno.me | 0 | 0 | 0 | ❌ 名氣像，實測全 0 |

> ⚠️ 又一次 G-20：`rauno.me`、`spline.design`、`framer.com`
> 是直覺上最「立體」的站，實測全 0。

### G-7 來源驗證

cssbattle 的 4 支 stylesheet **全部是第一方** `cssbattle.dev/_next/` chunk，
唯一外部是 Google Fonts。3D 規則的選擇器是 CSS module 雜湊：

```
.LeaderboardPodium-module__BX3yja__scene3d      perspective: 600px
.BoxModel-module__fPCMwW__pizzaContainer        perspective: 900px
.BoxModel-module__fPCMwW__box                   perspective: 400px
.versus-module__F6xs4a__roomTile                perspective(800px) rotateY/rotateX
.count                                          perspective: 500px
div:has(> .yw-target-wrap)                       perspective: 650px + preserve-3d
```

變數前綴亦為第一方（`--clr-*` 84、`--pill-*` 12、`--badge-*` 12），
污染掃描（mkto / geo- / onetrust / truste_ / intercom / drift / hubspot）**全 0**。

🔴 **排除項**：`.atropos-*` 是第三方 3D 傾斜 JS 函式庫（Atropos），
線上 hover 後產生 96~126 個 `preserve-3d` 元素，**數量遠超第一方**。
本 bundle 一個都不收 —— 否則就是把別人的函式庫當成這個站的設計。

---

## G-27 驗證：線上真的算繪出 3D 嗎

`scripts/_cb-3d-live.mjs` 開真瀏覽器量 computed 值，hover 前後各一次：

| 頁面 | perspective 容器 | preserve-3d | matrix3d |
|---|---|---|---|
| `/` | 靜止 6 → hover 38 | 0 → 96 | 2 → 34 |
| `/battles` | 0 → 42 | 0 → 126 | 0 → 42 |
| `/daily` | 6 → 6 | 0 → 0 | 1 → 1 |

**第一方的 3D 靜止時就在渲染**（`/` 與 `/daily` 各有 6 個 `.count`
perspective:500px 容器、1~2 個 matrix3d 翻牌面），
這與 primer 的情況相反 —— primer 是 CSS 有、線上 0。

⚠ hover 後暴增的部分（96→126 個 preserve-3d）**幾乎全是 `.atropos-*`**，
已排除；本 bundle 收的是靜止即成立的那部分與第一方 hover 規則
（`versus roomTile`、`aboutus-avatar`）。

---

## 特徵 CSS

這些是 DESIGN.md schema 表達不了、但拿掉就不像這個站的東西。
值全部來自 `captures/cssbattle/computed.json` 實測。

### 1. 🔴 深度座標系（本份的識別）

```css
/* 父層開視域，子層活在裡面 —— 六個視距對應六種觀看距離 */
.ss-stage3d {
  perspective: 600px;
  transform-style: preserve-3d;
}
.ss-stage3d--near { perspective: 400px; }
.ss-stage3d--card { perspective: 500px; }
.ss-stage3d--far  { perspective: 900px; }
.ss-stage3d--above { perspective-origin: 50% 15%; }

/* 對戰磚：靜止正面，hover 繞 Y 軸轉進畫面深處 */
.ss-tile {
  border: 2px solid #27313A;
  border-radius: 16px;
  background: #181D23;
  transform: perspective(800px) rotateY(0) rotateX(0) scale(1);
  transition: transform 0.25s ease;
}
.ss-tile:hover,
.ss-tile:focus-visible {
  transform: perspective(800px) rotateY(12deg) rotateX(5deg) scale(1.1);
}

/* 肖像：方向相反 —— 靜止是斜的，hover 才轉正上浮 */
.ss-portrait {
  filter: blur(0.4px);
  opacity: 0.8;
  transform: perspective(800px) rotateY(25deg) rotateX(10deg) scale(0.9);
  transition: all 0.6s ease;
}
.ss-portrait:hover {
  filter: none;
  opacity: 1;
  transform: perspective(800px) rotateY(-15deg) rotateX(10deg)
             translateY(-50px) scale(1);
}

/* 翻牌：rotateX(90deg) 真的翻面，不是換圖 */
.ss-flip { perspective: 500px; }
.ss-flip__face {
  backface-visibility: hidden;
  transform-style: preserve-3d;
  background: #252E36;
  border-radius: 4px;
}
.ss-flip__face--back { transform: rotateX(90deg); }
```

### 2. inset 高光取代投影

深色底上投影幾乎看不見，撐起層級感的是 1px 內凹高光。

⚠️ 選擇器同時列出 `.ss-card--inset` 與 `.card` / `.panel` / `[data-comp="card"]` ——
後面幾個是 `verify.mjs` 探針頁用的類名。
**這不是為了讓測試變綠而硬湊**：探針頁的 `.card` 就是「這個系統的卡片」，
它本來就該套到同一組樣式；只列 `.ss-*` 的話，
驗證器會正確地報「有寫但沒生效」（G-44 那條的形狀）。

🔴 **不可加元素限定**（寫 `div.ss-card` 會讓探針頁的 `<span class="card">` 落空）。

```css
.ss-card--inset,
.card,
[data-comp="card"] {
  border: 3px solid #111217;
  border-radius: 8px;
  box-shadow: rgba(255, 255, 255, 0.1) 1px 1px 2px 0 inset;
}
.ss-podium__block,
.panel,
[data-comp="panel"] {
  background: #252E36;
  border: 2px solid #27313A;
  box-shadow: rgba(255, 255, 255, 0.1) 1px 1px 2px 0 inset,
              rgba(0, 0, 0, 0.2) 0 10px 5px -5px;
  transform: rotateX(10deg);
  transition: transform 0.2s ease;
}
.ss-podium__block:hover { transform: rotateX(0deg) translateZ(20px); }
```

### 3. 玻璃卡：94.5 度漸層 + 背景模糊

```css
.ss-card--glass,
.figure,
[data-comp="figure"] {
  border: 0;
  border-radius: 16px;
  background: linear-gradient(94.5deg,
                rgba(29, 35, 43, 0.75) 0.19%,
                rgba(24, 29, 35, 0.56) 100%);
  -webkit-backdrop-filter: blur(20px);
  backdrop-filter: blur(20px);
  box-shadow: rgba(0, 0, 0, 0.2) 0 0 5px 0;
}
```

### 4. 按鈕：全圓角 + 按壓感

hover 實測是 `background-color` 換色 ＋ `transform` 縮放，不是位移。

```css
.ss-btn,
.btn,
[data-comp="button"] {
  border: 2px solid #27313A;
  border-radius: 40px;
  padding: 11.2px 16px;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 0.2px;
  background: #323F4A;
  color: #FFFFFF;
  box-shadow: rgba(255, 255, 255, 0.1) 0 1px 2px 0 inset;
  transition: transform 0.2s ease, background-color 0.2s ease;
}
.ss-btn--primary,
[data-comp="button-primary"] { background: #FEE333; color: #07080B; }
.ss-btn--action  { background: #0060CA; color: #FFFFFF; }
.ss-btn--neutral { background: #323F4A; color: #FFFFFF; }
.ss-btn:hover,
.btn:hover  { transform: scale(1.04); }
.ss-btn:active,
.btn:active { transform: scale(0.98); }
```

### 5. 🔴 降級：關掉動作時深度變回平面

深度是識別，但它不能是無法關掉的。這裡把 `transform` 整個拿掉，
不只是關動畫 —— 版面在零 3D 下仍然讀得懂。

```css
@media (prefers-reduced-motion: reduce) {
  .ss-tile, .ss-tile:hover,
  .ss-portrait, .ss-portrait:hover,
  .ss-podium__block, .ss-podium__block:hover,
  .ss-boxmodel__layer,
  .ss-btn, .ss-btn:hover, .ss-btn:active {
    transform: none;
  }
  .ss-portrait { filter: none; opacity: 1; }
  .ss-boxmodel__layer--content { box-shadow: rgba(0, 0, 0, 0.2) 0 0 5px 0; }
}
```

---

## 已知取捨

- **字型不內嵌**：原站主字型 ClashGrotesk 是 Indian Type Foundry 商業字型，
  bundle 帶 `.no-webfonts`，改用系統無襯線堆疊（先例：foundry-grid）。
- **單一主題**：`theme-modes.json` 實測 `dualTheme: false`，
  原站只有深色，**不造假淺色版**。
- **無互動元件**：`interactive.json` 實測 `found: []` ——
  原站的互動是 CSS `:hover` 實作，沒有「點開才出現」的浮層。
- **間距信心 0.72**：樣本 11、加權 371，基數 8px 成立但尺標含
  3.2/9.6/11.2 三個 rem×0.2 小數階，**保留原值不四捨五入**。
