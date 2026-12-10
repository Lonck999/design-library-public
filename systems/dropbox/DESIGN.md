---
version: alpha
name: Cutout Lift
themeReinterpretation: false
description: '影子畫在圖的剪影上，不是畫在圖的框上。拆解自 dropbox.com 首頁（zh_TW），擷取 2026-11-10，風格分類 silhouette-shadow 第 2 份（補 tail-cast README「第 2 份」表裡的「透明 PNG／去背圖的影子」空洞）。選站：_ds-live-2026-11-09.mjs 再掃 43 站，非矩形輪廓的 drop-shadow 只出現在 dropbox（CLIP 3＋IMG 1）、svelte.dev（截圖類 IMG 2、影片 CLIP 1、h2 TEXT 1）、bun.sh／react.dev（SVG logo 各 4）；其餘 39 站 0。_ds-svelte-2026-11-10.mjs 對 svelte 實測：兩張截圖是不透明矩形（drop vs box 差 0／3,167 px），影片框差 66,190 px 但那是 16:9 不透明影片 ⇒ 不是剪影。dropbox 四個都包著去背媒體：*-ui-transparent-*.webm ×3 與 productvisual-security-pv-2496x2120.png（RGBA，alpha=0 佔 24.9%），分享 UI 合成圖 drop vs 同參數 box-shadow 差 42,615 px。原站線上規則：@media (min-width:768px) ._mediaDropShadow { filter: drop-shadow(rgba(0,0,0,.1) 0 16px 32px) }、@media (min-width:1024px) ._shareUiMedia { filter: drop-shadow(rgba(0,0,0,.3) 0 16px 32px) }，兩者都掛在包住媒體、本身透明無 box-shadow 的 div。主張 12 條（_cl-claims），負向控制 13/13（_cl-negctl，code_freeze_guard 包著跑）。'
colors:
  primary: "#0061FE"
  secondary: "#F7F5F2"
  neutral: "#524A3E"
  background: "#F7F5F2"
  surface: "#FFFFFF"
  surfaceAlt: "#FBFAF9"
  surfaceInverse: "#1E1919"
  text: "#1E1919"
  ink: "#1E1919"
  heading: "#1E1919"
  muted: "#524A3E"
  border: "#A69E92"
  focus: "#428BFF"
  action: "#0061FE"
  onAction: "#F7F5F2"
  success: "#2D7A02"
  warning: "#9B6400"
  alert: "#9B0032"
typography:
  h1:
    fontFamily: '-apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, "PingFang TC", sans-serif'
    fontSize: 40px
    fontWeight: 500
    lineHeight: 48px
  h2:
    fontFamily: '-apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, "PingFang TC", sans-serif'
    fontSize: 20px
    fontWeight: 500
    lineHeight: 24px
  h3:
    fontFamily: '-apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, "PingFang TC", sans-serif'
    fontSize: 18px
    fontWeight: 500
    lineHeight: 21.6px
  body:
    fontFamily: '-apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, "PingFang TC", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: '-apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, "PingFang TC", sans-serif'
    fontSize: 16px
    fontWeight: 400
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 72px
  5xl: 120px
rounded:
  none: 0px
  sm: 8px
  control: 12px
  cta: 16px
  lg: 20px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.cta}"
    padding: 24px 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 120px 0px 0px 0px
---

# Cutout Lift

> **影子畫在圖的剪影上，不是畫在圖的框上。**

拆解自 dropbox.com 首頁（zh_TW），擷取 2026-11-10。
風格分類 `silhouette-shadow` —— **第 2 份**。bundle 名 `cutout-lift`。

完整選站紀錄、原站實測、偏離：`bundles/cutout-lift/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `@media (min-width:768px) { ._mediaDropShadow_aez5p_127 { filter: drop-shadow(rgba(0,0,0,.1) 0 16px 32px) } }` | `.cl-cutout`（>=768）同值 | ① ⑤ |
| `@media (min-width:1024px) { ._shareUiMedia_thadj_42 { filter: drop-shadow(rgba(0,0,0,.3) 0 16px 32px) } }` | `.cl-cutout--firm`（>=1024 才 .3，768–1023 .1）| ⑤ ⑥ |
| <768 兩條規則都不在 ⇒ 不投影 | `.cl-cutout { filter: none }` 為預設 | ⑥ |
| 影子層本身 `background: transparent`、`box-shadow: none`；裡面是 `<img>`（RGBA PNG）或 `<video>`（`*-ui-transparent-*.webm`）| 同；`.cl-cutout > img/video` | ① ④ |
| 分享 UI：`transform: translateY(300px)` → `none`，`.75s cubic-bezier(.4,-.01,.4,1.01)` | `.cl-rise`＋`.is-visible`；reduced-motion 直接到位 | ⑩ |
| 按鈕 `.dwg-button`：2px 同色邊框、底色 `.1s cubic-bezier(.4,0,.6,1)`、focus 用 `box-shadow: 0 0 0 3px #428BFF`（不是 outline）| `.cl-btn` 同 | — |
| `.dwg-button2:hover .dwg-button2__icon { transform: var(--dwg-button-icon-transform) }`，`--icon--end` ＝ `translateX(calc(8px/2 × direction))`，`.3s`；reduced-motion `transform: none` | `.cl-btn:hover svg { translateX(4px) }`，RTL 反向 | — |

⚠️ **為什麼一定要 drop-shadow**：`box-shadow` 沿元素的 border box 畫（只畫在框外）—— 圖檔透明的那一側，框外照樣一條方影（② 圖框右緣外：drop 255.0 / box 232.5）。`filter: drop-shadow()` 作用在「畫完所有子孫後的 alpha」，影子只出現在剪影外（③ 選單層正下方 255.0 → 218.8）。
⚠️ **為什麼只能寫一層**：三層 UI 若各寫一道 drop-shadow，上層會往下層投影 —— 原站把三層合成一張 PNG 再包一層 filter，正好避開這件事（⑧ 對話框左緣外、壓在照片上：一層 121.8 vs 每層 109.6）。

## 特徵 CSS（探針槽位）

```css
:root { --cl-cast-x: 0px; --cl-cast-y: 16px; --cl-cast-blur: 32px; --cl-cast-color: rgb(0 0 0 / .1); }
/* 🔴 識別度：影子在包住去背媒體那層的 filter；那層沒有底色、沒有 box-shadow */
.cl-cutout { display: block; position: relative; background: none; box-shadow: none; filter: none; }
@media (min-width: 768px) { .cl-cutout { filter: drop-shadow(var(--cl-cast-x) var(--cl-cast-y) var(--cl-cast-blur) var(--cl-cast-color)); } }
@media (min-width: 1024px) { .cl-cutout--firm { --cl-cast-color: rgb(0 0 0 / .3); } }
.cl-cutout .cl-cutout { filter: none; }
/* 槽位對應：card ＝ plank（白底、無圓角、無影子 —— 影子屬於 plank 裡的媒體，不屬於 plank）*/
.card, [data-comp="card"] { background-color: #FFFFFF; color: #1E1919; border-radius: 0; padding: 120px 0 0; box-shadow: none; }
/* 按鈕：原站 .dwg-button primary */
.btn, [data-comp="button"] { background-color: #0061FE; color: #F7F5F2; border: 2px solid #0061FE; border-radius: 16px; padding: 24px; font: 400 16px/1 -apple-system, system-ui, "Segoe UI", "Helvetica Neue", Helvetica, Arial, sans-serif; transition: background-color .1s cubic-bezier(0.4, 0, 0.6, 1), border-color .1s cubic-bezier(0.4, 0, 0.6, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #0057E5; border-color: #0057E5; }
.btn:active, [data-comp="button"]:active { background-color: #0050D0; border-color: #0050D0; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: none; box-shadow: 0 0 0 3px #428BFF; }
/* 原站 .dwg-button2__icon--end：hover／focus-visible 時尾端箭頭往前推 4px（.3s），reduced-motion 歸零 */
.btn svg, [data-comp="button"] svg { transition: transform .3s cubic-bezier(0.4, 0, 0.6, 1); }
.btn:hover svg, [data-comp="button"]:hover svg, .btn:focus-visible svg { transform: translateX(4px); }
.link, [data-comp="link"] { color: #1E1919; text-decoration: underline; text-underline-offset: 3px; }
@media (prefers-reduced-motion: reduce) { .btn, [data-comp], .btn svg { transition: none; } .btn:hover svg, [data-comp="button"]:hover svg { transform: none; } }
@media (forced-colors: active) { .cl-cutout { filter: none; } }
```

## 四條紅線

1. **影子只能是包住媒體那層的 `filter`，不准 `box-shadow`** —— box-shadow 沿框畫，透明側也有方影（①②，植入 `boxshadow`／`boxshadow2` 紅 1/2）
2. **`.cl-cutout` 不准有底色** —— 有底色剪影就變回矩形，drop-shadow 退化成 box-shadow（植入 `cutoutbg` 紅 1/2/3）
3. **不准把影子寫在裡面的每一層** —— 上層往下層投影、重疊處髒邊（④⑧，植入 `perlayer` 紅 4）
4. **<768 不投影、.3 只在 >=1024** —— 原站斷點；小螢幕 32px 模糊會吃掉留白（⑥，植入 `mobile`／`nofirm`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 去背 PNG／帶 alpha 的 webm 放進 `.cl-cutout` | 不透明的照片放進 `.cl-cutout`（等於 box-shadow，白做）|
| 多層 UI：合成成一張圖，或 DOM 疊在同一個 `.cl-cutout` 裡 | 每層各寫 `filter: drop-shadow` |
| 加深影子：祖先改 `--cl-cast-color`／`--cl-cast-y` | `.cl-cutout { box-shadow: … }` |
| 反白 plank 裡關掉投影 | 深底上照樣投黑影（看不見，只會讓剪影邊緣發髒）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 1 個按鈕文字對比 < 4.5（contrast 1）| 那顆是 `#F7F5F2` 字＋`#F7F5F2` 2px 邊框的 outline 按鈕；draft 用 `contrastBasis: page-background`（頁面底 #F7F5F2）算 —— 但它實際放在反白 plank（#1E1919）上 | **基準錯，不是按鈕錯**：在 #1E1919 上 #F7F5F2 是 15.97。本份 `.cl-plank--inverse .cl-btn--outline` 收這個用法 |
| `shadows: []`（capture 沒有任何 box-shadow）| 原站的影子全是 `filter`，capture 的 `shadows` 只收 box-shadow | 屬實；本份識別度正在 filter，DESIGN.md 機制表逐條寫原站規則 |
| verify「互動位移 transform」第一輪紅 | 原站**有**：按鈕尾端箭頭 hover 推 4px（見機制表）；我第一版漏收 | 補進 `.cl-btn svg`＋特徵 CSS（不是湊 regex：原站規則逐字對應）|
| 24 組自訂動畫 | `carousel-dot-*` 是輪播點、`_dwg-nav-v2-*` 是導覽列、`one-tap-prompt-expand` 是 Google 登入提示 | **只收**與去背媒體有關的分享 UI 入場（`.cl-rise`）；其餘與本分類無關 |
| canvas/video 0/3 | 3 支是 `*-ui-transparent-*.webm`：**帶 alpha 的產品 UI 影片，正是本份主角** | 不當雜訊；本份用自繪 PNG 代替（影片是 Dropbox 素材，不收）|
| interactive.json `found: []` | 首頁沒有點了才出現的元件；導覽 mega menu 是 hover | 屬實 |
| 雙主題 | `dualTheme: false`、無 `prefers-color-scheme` | 不捏造暗色；反白 plank 是區塊，不是主題 |
| 字型 Sharp Grotesk／Atlas Grotesk | 商用授權，不可再散布 | `.no-webfonts`；用原站堆疊自己的系統字退路 |
| 第三方／遮罩 | viewport／mobile 截圖有 cookie banner（桌面左下、手機下緣）；computed 已排除 | 不收 |
| palette `#1C1D21`、`#CD2F7B` | `#1C1D21` 是一張深色卡片（radius 16）的底；`#CD2F7B` 是一段強調字 | 不進主色；`#1C1D21` 與 `#1E1919` 差 ΔE 很小，反白一律用 `--color__core__primary` 的 `#1E1919` |
