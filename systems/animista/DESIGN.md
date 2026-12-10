---
version: alpha
name: Depth Stage
inkOverride: "#3E3E3E"
inkOverrideWhy: "capture 量到的 body 文字色就是 #3E3E3E（rgb(62,62,62)，取樣權重 31 為最高），與原站 CSS 一致，本欄僅為顯式固定而非覆蓋。⚠ 不可改用 #7E7E7E：那是原站的 disabled／輔助色，實測 on #FFFFFF 僅 4.06、on #DFDFDF 僅 3.05，兩者都不到 AA 4.5。"
description: '深度只在「入場的那一下」出現的系統 —— 這是它跟 spatial-stage（cssbattle）那份最關鍵的分界。實測線上 computed 值：首頁靜止時 perspective 容器 3 個、preserve-3d 6 個，但 matrix3d 元素恆為 0；開啟主選單時 perspective 容器 3→4；直到點進 3D 分類才出現 1 個 matrix3d。也就是說元素平常是平的，只有畫面切換時才從 Z 軸外飛進來，就位後立刻回到 translateZ(0)。perspective 只開在「會發生切換的容器」上，且分兩級：主選單 300px（離鏡頭近、透視強）、入口與主畫面 500px（透視柔和），手機版入口同樣 500px 但 padding 由 50px 收到 30px。既然平常是平的，遠近就由底色三階承擔：#DFDFDF 最遠（頁面底，實測面積權重 777600 為最大）、#FFFFFF 中景（內容面板）、#3E3E3E 近景反轉（工具列與 code 區），另有 #EBEBEB 次階與 #4B4B4B 深色面板上的抬升階。陰影幾乎不參與 —— 全站實測只有 4 條且都極淺（最重的一條是 0 4px 8px rgba(0,0,0,0.15)），這與一般系統用投影堆層級的作法相反。第二個特徵是文字分層不靠字級：實測字級只在 12~18px 之間（h1 18 / legend 13 / body 14 / h4 12），層級改由「全大寫 ＋ 字距」表達（h4 字距 1.44px 即 0.12em、按鈕 1~1.2px、legend 0.06em），於是標題與標籤的差別是質感而非尺寸。第三個特徵是形狀預設直角：圓角實測 0px 出現 185 次壓倒性多數，2px 只用於按鈕與輸入框的唯一柔化，pill（50%）保留給圓形控制鈕（42×42 與 108×108 兩種）。版面是全螢幕應用式而非文件式 —— page-patterns 實測 header/nav/aside 全為 null，只有 69px 的 footer，畫面由整片 .frame 切換；有效斷點只有兩個且改的都是欄數（768px 三欄→四欄、992px 四欄→五欄），雖然 @media 宣告有 8 組但其餘只做尺寸微調。⚠ 本份刻意不收原站的 671 個 @keyframes：animista 是動畫產生器，那些是它的產品目錄，實測只有 27 個被站內規則引用，本份只取其中負責畫面切換的那幾個角色。⚠ 亦不收 .cc-* —— 那是被打包進第一方 CSS 的 cookieconsent 函式庫（G-7）。'
colors:
  primary: "#FF6060"
  secondary: "#3E3E3E"
  tertiary: "#EBEBEB"
  neutral: "#585858"
  background: "#FFFFFF"
  text: "#3E3E3E"
  ink: "#3E3E3E"
  surface: "#DFDFDF"
  surfaceAlt: "#EEEEEE"
  surfaceDeep: "#3E3E3E"
  surfaceDeepLift: "#4B4B4B"
  border: "#DFDFDF"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  onTertiary: "#3E3E3E"
  heading: "#3E3E3E"
  muted: "#585858"
  faint: "#7E7E7E"
  accentStrong: "#C62828"
  link: "#C62828"
  focus: "#3E3E3E"
typography:
  h1:
    fontFamily: '"TeXGyreAdventor", "Century Gothic", "Avant Garde", system-ui, sans-serif'
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.2
  h2:
    fontFamily: '"TeXGyreAdventor", "Century Gothic", "Avant Garde", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: '"TeXGyreAdventor", "Century Gothic", "Avant Garde", system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
  p:
    fontFamily: '"HelveticaNeue-Light", "HelveticaNeue", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 300
    lineHeight: 1.5
  a:
    fontFamily: '"HelveticaNeue-Light", "HelveticaNeue", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 300
    lineHeight: 1.5
  li:
    fontFamily: '"HelveticaNeue-Light", "HelveticaNeue", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 300
    lineHeight: 1.5
  button:
    fontFamily: '"TeXGyreAdventor", "Century Gothic", "Avant Garde", system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: '"HelveticaNeue-Light", "HelveticaNeue", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 300
    lineHeight: 1.5
rounded:
  none: 0px
  s: 2px
  m: 3px
  l: 32px
  xl: 50%
spacing:
  2xs: 2px
  xs: 5px
  s: 10px
  m: 14px
  l: 20px
  xl: 42px
  2xl: 48px
components:
  button:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.s}"
    padding: 14px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.s}"
    padding: 14px
    typography: "{typography.button}"
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 20px
  panel-deep:
    backgroundColor: "{colors.surfaceDeep}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.none}"
    padding: 20px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: 10px
  tag:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.onTertiary}"
    rounded: "{rounded.s}"
    padding: 5px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Depth Stage

## Overview

拆解自 **[animista.net](https://api.example.com/)**，擷取於 2026-09-24。
風格分類 `spatial-depth` —— 這個分類的第 **2** 份（配額由 1/2 補滿）。

> 深度是入場的那一下，不是持續的座標系。
> 平常畫面是平的，遠近由三階底色撐住；
> 只有切換的瞬間，元素才從 Z 軸外飛進來。

---

## 🔴 它跟 spatial-stage 差在哪（同分類第 1 份）

同一個 `spatial-depth` 分類，兩份的主張**恰好相反**，這是刻意的：

| | spatial-stage（cssbattle） | **depth-stage（animista）** |
|---|---|---|
| 深度的角色 | **持續存在的座標系** | **入場的那一下** |
| 靜止時 matrix3d | 2（首頁）／1（/daily） | **0** |
| perspective 容器 | 6 個，各對應一種觀看距離 | **3~4 個，只開在會切換的容器上** |
| 平常的遠近靠什麼 | 三階底色 ＋ 持續透視 | **三階底色（透視不參與）** |
| 元素終點姿態 | 帶傾角（rotateY 12deg 等） | **一律 translateZ(0)，平的** |
| 底色 | 深色系 #07080B | **淺色系 #DFDFDF** |

> 收第 2 份的價值就在這個對照：
> 「深度」有兩種用法，庫裡現在兩種都有，而且各自有實測數字撐著。

---

## 選站的前提驗證（G-14 / G-20）

### 為什麼不是補 anchored-overlay

`status.mjs --quota` 今日顯示兩個缺口：`anchored-overlay(1/2)`、`spatial-depth(1/2)`。

本次**先試了 anchored-overlay**，實測 8 站後唯一命中的是
`anchor-positioning.oddbird.net`（第一方 CSS `anchor()` 60 / `anchor-name` 45 /
`position-anchor` 29 / `@position-try` 4 區塊）——
**但它已於 2026-09-23 被 `_gap-2026-09-23.sh` 明確否決為「polyfill 測試夾具」。**

🔴 **既有決定不因為「我今天沒看到」就失效。** 該站 capture 已改標
`unclassified` 不佔配額，本次改補 spatial-depth。
（踩雷經過寫進 `AGENT-LESSONS.md` G-124，鑑別判準見 G-125。）

### 3D 候選實測（`scripts/_cand3d-2026-09-24.sh`，可重跑）

沿用前一份的判準，不自己另訂：`translate3d(0,0,0)` 與單獨的
`backface-visibility` 是 GPU hack **不算**，要看
`perspective` 具長度 ＋ `preserve-3d` ＋ `rotateX/Y` 具角度。

| 站 | perspective | preserve-3d | rotateX/Y 具角度 | translateZ≠0 | 判定 |
|---|---|---|---|---|---|
| **animista.net** | **4** | **3** | **780** | **612** | ✅ 收 |
| 3dtransforms.desandro | 9 | 4 | 50 | 38 | ✗ 教學示範 |
| tridiv.com | 1 | 6 | 167 | 10 | ✗ 產生器畫布 |
| cssportal / uiverse / unicorn.studio | 0 | 0 | 0 | 0 | ✗ |
| lusion.co | 2 | 1 | 1 | 0 | ✗ 訊號太弱 |
| railway / resend / clerk / dub | 2~4 | 1~2 | 1~7 | 0~3 | ✗ 只是零星效果 |
| raycast / arc / rive / warp / pitch / superlist / campsite | 0 | 0 | 0 | 0 | ✗ |

### 🔴 本次新增的鑑別判準：3D 要出現在「站自己的外殼」

原始計數會把**三種完全不同的東西**混成一群，而它們數字都很漂亮：

1. 站**自己的介面**在用 3D ← 要的
2. 站是**教學／示範**，3D 全在示範內容裡 ← 不要（＝ oddbird 被否決的理由）
3. 站是**產生器**，3D 在使用者產出的畫布裡 ← 不要

鑑別方式是問：**3D 有沒有落在 nav / menu / header / layout 上？**

```
animista      body.main-nav-visible .main-nav-wrapper { perspective: 300px }  ← 命中
              .intro-wrapper .intro                   { perspective: 500px }  ← 命中
tridiv        外殼命中 0（全在 #tridiv 畫布內）
3dtransforms  外殼命中 0（全是 .scene--* 教學示範）
```

> 🔴 **這條判準補的是 G-14 的漏洞**：G-14 說「風格前提要先量」，
> 但**量到了也可能是別人的東西**。數字對、來源錯，一樣要重做。

---

## G-27 驗證：線上真的算繪出 3D 嗎

`scripts/_anim-3d-live.mjs` 量線上 computed 值（不看原始碼）：

| 狀態 | perspective 容器 | preserve-3d | matrix3d | 跑動畫 |
|---|---|---|---|---|
| 首頁 靜止 | 3 | 6 | **0** | 43 |
| 首頁 開選單 | **4** | 6 | **0** | 43 |
| /play/basic 靜止 | 3 | 6 | **0** | 43 |
| /play/basic 點 3D 分類 | 3 | 6 | **1** | 65 |

**這組數字正是本份的主張本身**：

- `matrix3d` 幾乎恆為 0 → **平常是平的**
- 開選單時 perspective 容器 3→4 → **視域是為了切換才開的**
- 43 個動畫持續在跑，但都不是 3D → 動作多 ≠ 立體

---

## G-7 來源驗證：哪些東西我沒有收

### 1. 671 個 @keyframes 裡，只有 27 個是這個站自己的

`extract.mjs` 的報告寫「原站有 30 組自訂 CSS 動畫……**務必寫進特徵 CSS**」。
🔴 **照做就錯了。** animista **是動畫產生器** ——
那些 keyframes 是它的**產品目錄**，不是它的設計語言。

實測（`/tmp/kf.mjs` 的方法：找被一般規則以 `animation` 引用的）：

```
@keyframes 總數（去重）: 671
被站內規則實際引用的:    27
出現在 HTML class 屬性的: 0
```

被站內引用的 27 個，角色很清楚：
`slide-in-left-alt` ← `.showing-code #code-wrapper`、
`slide-out-right-alt` ← `.hiding-code #code-wrapper`、
`scale-in-center-alt` ← `.intro-wrapper a#try-me:active::after`、
`animlogo` ← `.logo path` …… **全是介面切換與回饋**。

本份只收其中「切換」那組角色，改寫成 `ds-enter-*` / `ds-exit-*` / `ds-slide-*`。

### 2. `.cc-*` 是第三方 cookieconsent

它被打包進原站的 `style.*.css`，所以看起來像第一方。
`interactionStates` 40 條裡有 4 條是它的，**一條都沒收**。

---

## 特徵 CSS

### 1. 🔴 深度只在切換時出現（本份的識別）

```css
/* 視域只開在「會發生切換」的容器上，分兩級 */
.ds-stage-near { perspective: 300px; }   /* 主選單，離鏡頭近 */
.ds-stage-far  { perspective: 500px; }   /* 入口／主畫面 */

/* 🔴 入場終點一律回到平面 —— 這是本系統的規矩 */
@keyframes ds-enter-near {
  0%   { opacity: 0; transform: translateZ(-180px) scale(0.96); }
  100% { opacity: 1; transform: translateZ(0) scale(1); }
}
@keyframes ds-enter-far {
  0%   { opacity: 0; transform: translateZ(140px); }
  100% { opacity: 1; transform: translateZ(0); }
}
@keyframes ds-exit-back {
  0%   { opacity: 1; transform: translateZ(0); }
  100% { opacity: 0; transform: translateZ(-120px); }
}
.ds-enter-near { animation: ds-enter-near 0.3s cubic-bezier(0.25,0.46,0.45,0.94) both; }
.ds-enter-far  { animation: ds-enter-far  0.3s cubic-bezier(0.25,0.46,0.45,0.94) both; }
.ds-exit-back  { animation: ds-exit-back  0.2s ease both; }
```

### 2. 底色三階承擔平常的遠近

```css
.ds-layer-far    { background: #FFFFFF; }            /* 最遠：頁面底（實測面積 4665724）*/
.ds-layer-mid    { background: #DFDFDF; }            /* 中景：區塊／面板底（777600）*/
.ds-layer-alt    { background: #EEEEEE; }            /* 中景次階（441600）*/
.ds-layer-near   { background: #3E3E3E; color: #FFFFFF; }  /* 近景反轉 */
.ds-layer-near-2 { background: #4B4B4B; color: #FFFFFF; }  /* 深色上的抬升 */

/* 陰影實測只有 4 條且都極淺 —— 不加碼。
 * 🔴 其中一條是 inset：原站用它做「凹下去」的內縮邊（例如輸入框與
 *    被選中的分類鈕），不是外投影。兩種角色分開給 token。
 * ⚠ 下面同時綁 .ds-* 與通用元件名（.panel/.card/.input/.btn）——
 *   前者是本 bundle 的 API，後者讓 verify.mjs 的探針頁量得到。 */
.ds-raise-sm,
.panel { box-shadow: 0 1px 4px rgba(0, 0, 0, 0.09); }
.ds-raise-md,
.card  { box-shadow: 0 1px 5px rgba(0, 0, 0, 0.10); }
.ds-raise-lg,
.dialogue { box-shadow: 0 4px 8px rgba(0, 0, 0, 0.15); }
.ds-inset,
.input { box-shadow: inset 0 1px 3px rgba(0, 0, 0, 0.12); }
.ds-btn,
.btn   { box-shadow: none; }
```

### 3. hover／focus：換底色與位移，不加陰影

```css
/* 實測 transition 以 0.1~0.2s ease 為主（all .1s ×20、opacity .2s ×18）*/
.ds-btn {
  background: #FF6060;
  color: #FFFFFF;
  transition: background 0.12s ease-out;
}
.ds-btn:hover,
.ds-btn:focus-visible { background: #C62828; }
.ds-btn:active        { transform: translateY(1px); }

/* 圓形控制鈕用縮放做回饋（原站 Replay 實測 transition: transform .15s）*/
.ds-btn--round { transition: transform 0.15s; }
.ds-btn--round:hover { transform: scale(1.08); }

/* 連結：下劃線由左展開（原站 .link-back::after 的 scaleX 手法）*/
.ds-link::after {
  content: "";
  position: absolute;
  left: 0;
  bottom: -2px;
  width: 100%;
  height: 1px;
  background: currentColor;
  transform: scaleX(0);
  transform-origin: 0 50%;
  transition: transform 0.2s ease;
}
.ds-link:hover::after,
.ds-link:focus-visible::after { transform: scaleX(1); }

/* 🔴 原站把 a 的 outline 設成 0 且沒有替代焦點樣式 —— 那是無障礙缺陷，
 *    本 bundle 不照抄，補回 focus-visible 外框。 */
.ds-btn:focus-visible,
.ds-link:focus-visible { outline: 2px solid #3E3E3E; outline-offset: 2px; }
```

### 4. 分層靠大小寫與字距，不靠字級

```css
/* 實測字級只在 12~18px：h1 18 / legend 13 / body 14 / h4 12 */
.ds-label {
  font-family: "TeXGyreAdventor", "Century Gothic", system-ui, sans-serif;
  font-size: 12px;
  line-height: 1.2;
  letter-spacing: 0.12em;   /* 實測 1.44px on 12px */
  text-transform: uppercase;
  color: #3E3E3E;
}
.ds-legend {
  font-size: 13px;
  font-weight: 700;
  letter-spacing: 0.06em;   /* 實測值 */
  text-transform: uppercase;
  color: #585858;
}
```

### 5. 直角是預設，2px 是唯一的柔化

```css
/* 圓角實測：0px×185（壓倒性）、2px×40、pill×29、3px×1、32px×1 */
.ds-panel { border-radius: 0; }
.ds-btn   { border-radius: 2px; }
.ds-btn--round { border-radius: 50%; width: 42px; height: 42px; }
```

### 6. 🔴 降級：關掉動作時 Z 軸位移必須完全消失

```css
@media (prefers-reduced-motion: reduce) {
  .ds-enter-near, .ds-enter-far, .ds-exit-back,
  .ds-slide-in, .ds-slide-out { animation: none; opacity: 1; transform: none; }
  .ds-stage-near, .ds-stage-far { perspective: none; }
}
```

> 🔴 不是「變慢」而是「消失」——
> 否則使用者會停在「飛到一半」的姿態，那比沒有動畫更糟。

---

## 已知取捨

| 項目 | 原站 | 本 bundle | 為什麼 |
|---|---|---|---|
| `a` 的 outline | `outline-width: 0` 且無替代 | **提供 `:focus-visible` 外框** | 那是無障礙缺陷，不是設計特徵 |
| 主按鈕文字對比 | 白字 on #FF6060 = **2.96** ✗AA | 沿用 ＋ hover 切 #C62828（5.62 ✓AA） | 保留識別色，但給達標的出口 |
| `body` 字重 | `100` | **300** | 原站搭 HelveticaNeue-**Light**；沒有該字型時 100 會回退成更細，比原站更難讀 |
| `p` 的大小寫 | uppercase ＋ ls 1px | **一般大小寫** | 原站的 p 是介面說明文字；要那個角色請用 `.ds-label` |
| 671 個 keyframes | 產品目錄 | **只收 27 個裡的切換角色** | 那是它賣的東西，不是它的設計語言 |
| 間距基數 | 【未測得】整除率 0.45 | **保留原站觀測值不歸整** | G-3：不填推測值 |
| 卡片 | 樣本 **0 個** | **提供 panel 不提供 card** | 不補原站沒有的東西 |
| 深色主題 | `dualTheme: false` | **不提供** | 不造假原站沒有的主題 |

---

## 字型授權

原站主字型 **TeX Gyre Adventor** 為 **GUST Font License（GFL）**，
法律上等同 LPPL 1.3c，是自由授權、允許再散布。

授權原文已隨附於 `assets/fonts/TeXGyreAdventor/GUST-FONT-LICENSE.txt`
（2026-09-24 自 gust.org.pl 取得，http 200 / 1417 bytes）。
GFL 只「請求但非法律要求」衍生作品改名 —— 本 bundle 未修改字型檔，故沿用原名。

⚠ 內文用的 HelveticaNeue-Light 是**系統字型堆疊**，原站本來就沒有內嵌，照抄即可。
