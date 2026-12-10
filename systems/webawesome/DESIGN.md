---
version: alpha
name: Layer Ladder
description: '語意 × 角色 × 強度的三軸 token 網格，覆蓋權由八層具名層的先後順序決定。八個具名層（native/base/utilities/color-palette/color-variant/theme/theme-dimension/theme-overrides）在單一 @layer 宣告裡定序，後面的層贏，選擇器特異性完全不參與比較——實測工具類（特異性 0-1-0）確實蓋掉元件層的巢狀選擇器（0-2-0），且把同一條宣告搬到較前面的層之後換成元件贏（negative control 已驗）。⚠ 這裡有個反直覺處：utilities 排在第 3 層（很前面），所以「叫 utilities 就能蓋掉一切」是錯的，最終覆蓋權留給最後的 theme-overrides。第二個特徵是顏色組織成三個互相垂直的軸：語意（brand/neutral/success/warning/danger）× 角色（fill 底／border 框／on 其上文字）× 強度（quiet/normal/loud），任何一格都是三段式命名，所以不必查色票就能拼出要用的顏色。底層是每色系 11 階明度階梯（95 最亮→05 最暗，階名即明度），語意 token 只是指向階梯上的某一階，故換主題＝改指派而非改色值；深色版正是把原本指向 95 的改指向 05。第三個特徵是每條尺度只有一個無單位倍率旋鈕（--ll-space-scale／--ll-font-size-scale／--ll-border-radius-scale／--ll-border-width-scale），改一個數字整組等比縮放，實測 space-scale 0.5 讓卡片 padding 從 24px 變 12px；字級不是列舉而是從 m 往兩邊連乘 1.125²（約 1.266 倍）並用 round(…, 1px) 對齊像素。最值得抄的一招是用 clamp(0, 60 - key, 1) 當布林值：每條色階記著 key（最飽和的是第幾階），據此用 color-mix() 自動決定疊在上面的文字該黑還是白，全程純 CSS 無 JS。RWD 以容器查詢為主（原站 36 處 @container vs 14 處 @media），且查詢條件用 range 語法（width < 30rem）而非 max-width。間距基數 4px（信心 0.91、樣本 12），圓角基數 8px（信心 0.94），並存在 pill 全圓角。動效是 opt-in（包在 prefers-reduced-motion: no-preference 裡）而非事後用 reduce 關掉。'
colors:
  primary: "#F46A45"
  secondary: "#2F323F"
  tertiary: "#F46A45"
  neutral: "#545868"
  background: "#101219"
  text: "#F1F2F3"
  ink: "#F1F2F3"
  surface: "#2F323F"
  border: "#424554"
  onPrimary: "#280600"
  onSecondary: "#F1F2F3"
  textQuiet: "#9194A2"
  textLoud: "#FFFFFF"
  link: "#FF9266"
  focus: "#F46A45"
  brandFillQuiet: "#280600"
  brandFillNormal: "#601B00"
  brandFillLoud: "#F46A45"
  brandBorderNormal: "#802700"
  brandOnQuiet: "#FFF0E6"
  brandOnLoud: "#280600"
  neutralFillQuiet: "#101219"
  neutralFillNormal: "#2F323F"
  neutralFillLoud: "#9194A2"
  neutralOnLoud: "#101219"
  success: "#00AC49"
  successFillQuiet: "#031608"
  successOnLoud: "#031608"
  warning: "#FAC22B"
  warningFillQuiet: "#220C00"
  warningOnLoud: "#331600"
  danger: "#DC3146"
  dangerFillQuiet: "#2A040B"
  dangerOnLoud: "#FFFFFF"
  lightBackground: "#FFFFFF"
  lightSurface: "#F1F2F3"
  lightText: "#1B1D26"
  lightTextQuiet: "#545868"
  lightLink: "#CD491C"
typography:
  h1:
    fontFamily: ui-sans-serif
    fontSize: 2.566rem
    fontWeight: 600
    lineHeight: 1.2
  h2:
    fontFamily: ui-sans-serif
    fontSize: 2rem
    fontWeight: 600
    lineHeight: 1.2
  h3:
    fontFamily: ui-sans-serif
    fontSize: 1.266rem
    fontWeight: 600
    lineHeight: 1.2
  h4:
    fontFamily: ui-sans-serif
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: ui-sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  p:
    fontFamily: ui-sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  a:
    fontFamily: ui-sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: ui-sans-serif
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: ui-monospace
    fontSize: 0.889rem
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: ui-sans-serif
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.2
rounded:
  none: 0px
  s: 3px
  m: 6px
  l: 12px
  full: 9999px
spacing:
  3xs: 2px
  2xs: 4px
  xs: 8px
  s: 12px
  m: 16px
  l: 24px
  xl: 32px
  2xl: 40px
  3xl: 48px
  4xl: 64px
components:
  button:
    backgroundColor: "{colors.neutralFillQuiet}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 36px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.brandFillLoud}"
    textColor: "{colors.brandOnLoud}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 36px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.brandFillQuiet}"
    textColor: "{colors.brandOnQuiet}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 36px
    typography: "{typography.ui-label}"
  button-danger:
    backgroundColor: "{colors.danger}"
    textColor: "{colors.dangerOnLoud}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 36px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 36px
  tag:
    backgroundColor: "{colors.neutralFillQuiet}"
    textColor: "{colors.text}"
    rounded: "{rounded.full}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Layer Ladder

## Overview

拆解自 **[webawesome.com](https://api.example.com/)**（Web Awesome，
Shoelace 團隊的 Web Components 元件庫官方站），擷取於 2026-09-19。
風格分類 `cascade-layered`。

這是 Library 第 **2** 份 `cascade-layered` 資產（配額 2/2 滿）。

bundle 在 `bundles/layer-ladder/`，完整說明見該目錄的 `README.md`。

---

## 與第 1 份 cascade-layered 的分工（不是重複收藏）

兩份都符合分類判準（**覆蓋權由具名層先後順序決定**），但手法完全不同：

| | layer-cascade（daisyui） | **layer-ladder（本份）** |
|---|---|---|
| 層命名 | 巢狀點號 `daisyui.l1..l4` | 扁平八層 `native → overrides` |
| 顏色 | 每角色 2 個值，其餘 `color-mix()` 推導 | **11 階明度階梯 + 語意指派** |
| 尺度旋鈕 | 控「效果強弱」（0/1） | **控「尺寸倍率」（任意正數）** |
| RWD | 視窗斷點 | **容器查詢為主（36 : 14）** |
| 站別 | 框架文件站 | 元件庫官方站 |

前者的識別度在「推導」，後者在「階梯 + 命名 + 指派」。

---

## 選站的前提驗證（G-20）

動手前 curl 了 19 個候選的服務端 CSS，數真正的宣告數。
判準是**有沒有具名層承載規則**，不是「grep 到 @layer」：

| 站 | 具名層 | 承載規則數 | 結論 |
|---|---|---|---|
| **webawesome.com** | **3**（wa-theme/wa-site/wa-app） | **547** | ✅ 選用 |
| www.val.town | 4（+2 純層序宣告） | 2,923 | ⚠ 見下 |
| unocss.dev | 4 | `foo`/`bar`/`my-layer` 各 **1 條** | ❌ 文件範例 |
| tailwindcss.com | 5 | — | 已是次選（第 1 份用過同類） |
| primer.style | 1 | — | ❌ 容器非層序 |
| www.zachleat.com | 1 | — | ❌ 同上 |
| open-props.style / web.dev / ishadeed.com / polaris.shopify.com / spectrum.adobe.com / atlassian.design / base.uber.com / shoelace.style / mantine.dev / bulma.io / cube.fyi / moderncss.dev | 0 | — | ❌ |

🔴 **`unocss.dev` 是 G-20 的教科書案例**：它有 4 個具名層，
看起來完全符合，但 `foo` / `bar` / `my-layer` **各只有 1 條規則**
—— 那是文件裡在解釋 `@layer` 用法的**範例程式碼**，不是它自己的架構。
**grep 到數量不代表它真的用來組織樣式，要數規則數。**

### 為什麼不用 val.town（G-7，這次差點踩到）

val.town 的層序其實更漂亮：它有 `@layer clerk;` 這種**空的層序宣告**，
只為第三方 Clerk 登入元件預留槽位，使第三方 CSS 永遠贏不過本地 utilities
而不必 `!important`。這是層序取代特異性競爭最典型的真實用例。

**但它的 token 幾乎不是自己的。** 實測 283 個 `:root` 變數裡：

| 來源 | 數量 |
|---|---|
| Tailwind v4 預設調色盤與內部變數 | **272** |
| val.town 第一方 | **11** |

做成 bundle 等於**把 Tailwind 的預設值掛上 val.town 的名字** ——
正是 G-7（carbon-enterprise）那種來源污染：內部完全自洽、對比也達標，
**它只是不是這個站的**。

→ val.town 的 capture 保留為資產（CORS 修復在它身上驗證），**不拆解**。
webawesome 的 181 個 `--wa-*` 是手寫的語意 token，才是這一類該收的東西。

---

## 三個識別特徵

### ① 八層層序，一行宣告完

原站 `dist/styles/layers.css` 的原文（已查證，不是推測）：

```css
@layer wa-native, wa-base, wa-utilities, wa-color-palette,
       wa-color-variant, wa-theme, wa-theme-dimension, wa-theme-overrides;
```

本 bundle 一對一對應成 `ll.*`。

🔴 **反直覺處：`utilities` 排在第 3 層（很前面）。**
所以「工具類能蓋掉元件」**不會因為它叫 utilities 就成立** ——
最終覆蓋權留給最後的 `theme-overrides`。
本 bundle 照這個安排：真正要贏的工具類（`.ll-u-*`）放在最後一層。

**實測而非宣稱**（`scripts/_ll-layer-order-check.mjs`，真瀏覽器量 computed style）：

```
① 正常層序
  ✓ 工具類（0-1-0）蓋掉元件（0-2-0）
  ✓ 工具類的結果 = text-quiet  rgb(84, 88, 104)
  ✓ 元件的結果   = text-loud   rgb(16, 18, 25)
② negative control：同一條宣告搬到 ll.utilities
  ✓ 元件贏（兩者同色）        rgb(16, 18, 25)
9 通過 / 0 失敗
```

⚠️ **②是關鍵**：少了它，一個「工具類永遠贏」的錯誤實作也會全綠。

### ② 語意 × 角色 × 強度 的三軸網格

```
語意（brand / neutral / success / warning / danger）
× 角色（fill 底 / border 框 / on 其上文字）
× 強度（quiet 最淡 / normal / loud 最重）
```

任何一格都是三段式命名，所以**不必查色票，用講話的方式就拼得出來**：
「品牌色的底、最重那階」＝ `brand-fill-loud`。

底層是每色系 **11 階明度階梯**（95 最亮 → 05 最暗，**階名即明度**）。
語意 token 只是指向階梯上的某一階 ——
所以**換主題＝改指派，不動色值**。深色版正是把原本指向 95 的改指向 05。

### ③ 每條尺度只有一個旋鈕

`--ll-space-scale` / `--ll-font-size-scale` /
`--ll-border-radius-scale` / `--ll-border-width-scale`

改一個數字整組等比縮放。**實測**：`space-scale: 0.5`
讓卡片 padding 從 24px 變 12px（上述檢查腳本第 ③ 節）。

字級**不是列舉而是連乘**：從 `m` 往兩邊各乘／除 1.125²（約 1.266 倍），
並用 CSS 的 `round(…, 1px)` 對齊像素。

⚠️ DESIGN.md 的 schema 只能記結果（16px / 20px / 25px…），
記不住「它們是 1.125² 連乘出來的」—— 要看 `tokens/scale.css` 才知道。

---

## 最值得抄走的一招：用 `clamp()` 當布林值

每條色階記著 **key**（最飽和的是第幾階），
據此自動決定疊在上面的文字該黑還是白，**全程純 CSS、零 JS**。

原站 `color/palettes/base.css` 原文：

```css
--wa-color-red-gte-60: calc(100% - (clamp(0, 60 - var(--wa-color-red-key), 1) * 100%));
--wa-color-red-on: color-mix(in oklab, var(--wa-color-red-10) var(--wa-color-red-gte-60), white);
```

`clamp(0, X, 1)` 把任意數字壓成 0 或 1 —— **一個沒有 if 的 if**：

| key | gte-60 | 結果 |
|---|---|---|
| < 60（深色系） | 0% | 整份都是 `white` |
| ≥ 60（亮色系） | 100% | 整份都是 `{hue}-10` |

實算驗證（`scripts/_ll-contrast.js`，6 個色系全部 ≥ AA）：

```
gray    key=40  gte-60=  0%  on=#ffffff  對比  7.06  ✓
orange  key=60  gte-60=100%  on=#3c0d00  對比  5.60  ✓
yellow  key=80  gte-60=100%  on=#331600  對比 10.21  ✓
red     key=50  gte-60=  0%  on=#ffffff  對比  4.59  ✓
```

---

## RWD：容器查詢為主

原站實測 **`@container` 36 處 vs `@media` 14 處**，
而且查詢條件用 **range 語法**（`width < 30rem`）而非 `max-width: 30rem`。

🔴 **這兩件事讓本專案的 probe 一度誤判成「這個站完全沒有 RWD」**
（`probe-responsive.mjs` 原本只掃 `@media`、只認 `min/max-width`）。
已修並補 17 項雙向測試 —— 見 **AGENT-LESSONS G-114**。

修好後同一份 capture：**0 → 22 組斷點**（1 組視窗、21 組容器）。

判準寫在 bundle 的 `components/layout.css`：
**這件事取決於「螢幕」還是「容器」？** 頁面外邊距取決於螢幕 → `@media`；
卡片放進側欄要變緊湊 → `@container`。

---

## 動效是 opt-in 不是 opt-out

原站原文：

```css
@media (prefers-reduced-motion: no-preference) { … }
```

注意是 `no-preference`（**使用者沒表態才播**），
而不是先放動畫再用 `reduce` 關掉。
兩者在已設定 `reduce` 的裝置上結果相同，
但在**無法表達偏好**的環境（舊瀏覽器、某些嵌入式 WebView）
前者靜止、後者會動。本 bundle 照抄這個較保守的立場。

原站只有 3 組自訂 keyframes（extract 實測），全部保留：
`purchase-reveal`（進場）、`badge-pulse`（box-shadow 擴散）、
`pro-marquee-scroll`（無限跑馬燈）。

⚠️ 前兩者原站都**只寫一個關鍵影格**，另一端靠元素現值當隱含起點／終點
—— 那是刻意寫法，不是漏寫。

---

## 字型：原站有 web font，本 bundle 刻意不收

⚠️ **這裡的理由要講精確，不能只說「原站沒用 web font」。**

實測：
- `styles.css` 的 `@font-face` **0 筆**、`.woff2` 引用 **0 筆**
- **但 `page.html` 有一行 preload**：`cera-round-pro-400.woff2`
  （實抓確認：HTTP 200、26,036 bytes、WOFF2/TrueType）
- `draft.json` 的 `allStacks` 顯示 `cera-round-pro` 用了 **27 次**

**Cera Round Pro 是 TypeMates 的商用付費字型，不是 OFL**
→ 不得內嵌、不得轉散布（本 repo 慣例只內嵌 OFL 字型）。

那個字型在原站**只用於行銷頁標題**（h2/h3）；
設計系統本身的四條字族全部是系統堆疊：

```
ui-sans-serif, system-ui, sans-serif   body / heading
ui-monospace, monospace                code
ui-serif, serif                        longform
```

→ 不收它**不損失這套系統的識別度**，只少掉官網行銷頁的品牌字。

🔴 已放 `.no-webfonts`，`audit-fonts.mjs` 不得補字型（會消滅識別特徵）。

---

## draft warning 的處置（G-3）

`draft.json` 報 **「3 個按鈕文字對比低於 WCAG AA 4.5:1」**。
逐個查證後的結論是：**那三個都不是這套設計系統的按鈕。**

| 抽到的「按鈕」 | 實際是什麼 | 對比 |
|---|---|---|
| `Preview`（`cls: wa-radio`） | 首頁元件示範區的分頁切換 | 4.08 |
| `Pro`（`cls: pro`） | 行銷頁的方案徽章 | 3.00 |
| `Preview\nCode`（`components-demo`） | 同上，示範區外框 | 2.07 |

🔴 **真正的按鈕一個都沒抽到** —— 原站 61 個 `<wa-button>` 全在
shadow DOM，而首頁還有一個 `open` 狀態的 cookie-consent `<wa-dialog>`
（已被第三方濾除規則正確擋掉，所以樣本只剩示範區的東西）。

這正是 G-7（carbon-enterprise）的形狀，處置也照 G-7：
**bundle 的按鈕 token 不採用這些樣本，改從第一方 CSS 變數推導**
（`--wa-form-control-height-*`、`--wa-border-radius-m`、
`--wa-font-weight-action`、語意色三軸），並逐格實算對比。

結果（`scripts/_ll-contrast.js`）：**本 bundle 12 組自用組合全部 ≥ AA 4.5**。
唯一不合格的是原站那顆 Pro 徽章（3.00），**我們不採用它** ——
機制本身算出的 `warning-on-loud` 是深棕（對比 10.21），是徽章自己繞過了機制。

---

## 兩個探針結果的說明

### RWD：`no-effective-breakpoint`（不是失敗）

修好 probe 後找到 22 組斷點，但**首屏沒有可量測的變化**。
原因是這份系統的換版幾乎都綁容器，而首屏的容器寬度在三個量測尺寸下
都落在同一個區間。這是有效結果。

### 雙主題：探針報 `dualTheme: false`，但原站確實有雙主題

🔴 **這一項是探針的結構性限制，不是原站沒有。**

證據（原站 CSS 與 DOM）：
- `<html class="wa-dark wa-theme-site …">` —— 深色是預設
- `:where(:root), .wa-theme-marketing, .wa-light, .wa-dark, .wa-invert { … }`
  —— 四個主題類別共用同一組 token 宣告
- `.wa-dark` 在 styles.css 出現 **18 次**覆蓋
- `color-scheme: dark`、`localStorage` 鍵 `color-scheme`
- 頁面上有 `.color-scheme-selector` 切換器 UI

**為什麼探針測不到**：`probe-theme.mjs` 在 `file://` 的離線快照上執行，
而 page.html 裡有 **382 個 `wa-*` 自訂元素**，沒有 JS 就不會 upgrade，
底色所在的 `<wa-page>` 從未算繪 → 取樣拿到 `transparent`。

已記進 KNOWN-ISSUES（`probe-theme.mjs` 對純 Web Components 站無效）。
本 bundle 的深淺兩套值改從**第一方 CSS 變數**取得，
不依賴那個探針結果 —— 見 `tokens/colors.css` 的 `ll.theme-overrides` 層。

---

## 特徵 CSS

DESIGN.md 的 schema 裝不下、但決定識別度的東西寫在這裡。
可直接複製；完整版在 `bundles/layer-ladder/`。

🔴 **選擇器用探針頁的固定槽位**（`.btn` / `.card` / `.panel` / `.input` /
`[data-comp=…]`），實際 bundle 用 `.ll-*` 命名 ——
與第 1 份（daisyui）同一個慣例。

### ⓪ 槽位對應（讓下面的特徵在探針頁真的生效）

```css
.panel, .btn, .gds-button, .card, .figure, .input, .dialogue, .link,
[data-comp="panel"], [data-comp="button"], [data-comp="button-primary"],
[data-comp="card"], [data-comp="figure"], [data-comp="input"],
[data-comp="dialogue"], [data-comp="link"] {
  --ll-border-width-s: 1px;
  --ll-color-surface-border: #424554;
  --ll-color-neutral-border-normal: #424554;
  --ll-color-shadow: #000000;
  --ll-shadow-m: 0 0.25rem 0.5rem 0 var(--ll-color-shadow);
  --ll-shadow-l: 0 0.5rem 1rem 0 var(--ll-color-shadow);
}

/* 卡片類槽位：邊框 + 圓角 + 陰影三件套 */
.card, .panel, .figure, .dialogue,
[data-comp="card"], [data-comp="panel"],
[data-comp="figure"], [data-comp="dialogue"] {
  border: var(--ll-border-width-s) solid var(--ll-color-surface-border);
  border-radius: 12px;
  box-shadow: var(--ll-shadow-m);
}

/* 按鈕與輸入框槽位：邊框 + 較小圓角 */
.btn, .gds-button, .input,
[data-comp="button"], [data-comp="button-primary"], [data-comp="input"] {
  border: var(--ll-border-width-s) solid var(--ll-color-neutral-border-normal);
  border-radius: 6px;
}

/* hover／active：從當前色推導，不為每個變體各寫一組 */
.btn:hover, .gds-button:hover,
[data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  border-color: #9194a2;
  background-color: color-mix(in oklab, currentColor 12%, transparent);
}

.btn:active, [data-comp="button"]:active {
  transform: translateY(1px);
}

.card:hover, [data-comp="card"]:hover {
  box-shadow: var(--ll-shadow-l);
}

/* 焦點環：整份系統共用一組 token */
.btn:focus-visible, .input:focus-visible,
[data-comp="button"]:focus-visible, [data-comp="input"]:focus-visible {
  outline: solid 0.1875rem #f46a45;
  outline-offset: 0.0625rem;
}
```

### ① 層序宣告（整個系統的地基）

八層一行定完，**後面的層贏，選擇器特異性完全不參與比較**。
這一行必須最先執行，否則層會按「首次出現順序」自動建立，順序就錯了。

```css
@layer ll.native, ll.base, ll.utilities, ll.color-palette,
       ll.color-variant, ll.theme, ll.theme-dimension, ll.theme-overrides;
```

### ② 用 clamp() 當布林值，自動配對文字色

每條色階記著 `key`（最飽和的是第幾階）。
`clamp(0, 60 - key, 1)` 把任意數字壓成 0 或 1 —— 一個沒有 if 的 if。

```css
@layer ll.color-palette {
  :where(:root) {
    --ll-orange-60: #f46a45;
    --ll-orange-10: #3c0d00;
    --ll-orange-key: 60;
    --ll-orange-gte-60: calc(100% - (clamp(0, 60 - var(--ll-orange-key), 1) * 100%));
    --ll-orange-on: color-mix(in oklab, var(--ll-orange-10) var(--ll-orange-gte-60), white);
  }
}
```

### ③ 尺度旋鈕：改一個數字整組等比縮放

字級不是列舉，是從 `m` 往兩邊連乘 1.125²，並用 `round()` 對齊像素。

```css
@layer ll.theme-dimension {
  :where(:root) {
    --ll-space-scale: 1;
    --ll-font-size-scale: 1;
    --ll-border-radius-scale: 1;
    --ll-space-m: calc(var(--ll-space-scale) * 1rem);
    --ll-space-l: calc(var(--ll-space-scale) * 1.5rem);
    --ll-font-size-m: calc(1rem * var(--ll-font-size-scale));
    --ll-font-size-l: round(calc(var(--ll-font-size-m) * 1.125 * 1.125), 1px);
    --ll-border-radius-l: calc(var(--ll-border-radius-scale) * 0.75rem);
  }
}
@layer ll.theme-overrides {
  .ll-compact { --ll-space-scale: 0.75; }
  .ll-squared { --ll-border-radius-scale: 0; }
}
```

### ④ 陰影由偏移／模糊旋鈕組出來（x 軸倍率刻意為 0）

原站把水平偏移的倍率設成 0，所以陰影只往下不往側邊 —— 那是設計決定。

```css
@layer ll.theme-dimension {
  :where(:root) {
    --ll-shadow-offset-x-scale: 0;
    --ll-shadow-offset-y-scale: 1;
    --ll-shadow-blur-scale: 1;
    --ll-shadow-offset-x-m: calc(var(--ll-shadow-offset-x-scale) * 0.25rem);
    --ll-shadow-offset-y-m: calc(var(--ll-shadow-offset-y-scale) * 0.25rem);
    --ll-shadow-blur-m: calc(var(--ll-shadow-blur-scale) * 0.5rem);
    --ll-shadow-m: var(--ll-shadow-offset-x-m) var(--ll-shadow-offset-y-m)
                   var(--ll-shadow-blur-m) 0 var(--ll-color-shadow);
    --ll-shadow-l: var(--ll-shadow-offset-x-l) var(--ll-shadow-offset-y-l)
                   var(--ll-shadow-blur-l) 0 var(--ll-color-shadow);
  }
}
@layer ll.theme {
  .ll-card {
    border: var(--ll-border-width-s) solid var(--ll-color-surface-border);
    border-radius: var(--ll-border-radius-l);
    background-color: var(--ll-color-surface-raised);
    box-shadow: var(--ll-shadow-m);
  }
}
```

### ⑤ 元件邊框與焦點環共用一組 token

```css
@layer ll.theme {
  .ll-btn {
    border: var(--ll-form-control-border-width) solid var(--ll-color-neutral-border-normal);
    border-radius: var(--ll-form-control-border-radius);
    background-color: var(--ll-color-neutral-fill-quiet);
    color: var(--ll-color-neutral-on-quiet);
    font-weight: var(--ll-font-weight-action);
  }
  .ll-input {
    border: var(--ll-form-control-border-width) solid var(--ll-color-neutral-border-normal);
    border-radius: var(--ll-form-control-border-radius);
  }
}
@layer ll.base {
  :focus-visible {
    outline: var(--ll-focus-ring-style) var(--ll-focus-ring-width) var(--ll-color-focus);
    outline-offset: var(--ll-focus-ring-offset);
  }
}
```

### ⑥ hover／active：從當前色推導，不為每個變體各寫一組

```css
@layer ll.theme {
  .ll-btn:hover {
    border-color: var(--ll-color-neutral-border-loud);
    background-color: color-mix(in oklab,
      var(--ll-color-neutral-fill-quiet) 85%, var(--ll-color-neutral-on-quiet));
  }
  .ll-btn:active { transform: translateY(1px); }
}
@layer ll.theme-overrides {
  .ll-loud {
    border-color: transparent;
    background-color: var(--ll-color-neutral-fill-loud);
    color: var(--ll-color-neutral-on-loud);
  }
  .ll-loud:hover {
    background-color: color-mix(in oklab,
      var(--ll-color-neutral-fill-loud) 85%, var(--ll-color-neutral-on-loud));
  }
}
```

### ⑦ 語意軸只換 token，不換規則

```css
@layer ll.color-variant {
  .ll-danger {
    --ll-color-neutral-fill-quiet: var(--ll-color-danger-fill-quiet);
    --ll-color-neutral-fill-loud: var(--ll-color-danger-fill-loud);
    --ll-color-neutral-border-normal: var(--ll-color-danger-border-normal);
    --ll-color-neutral-on-quiet: var(--ll-color-danger-on-quiet);
    --ll-color-neutral-on-loud: var(--ll-color-danger-on-loud);
  }
}
```

### ⑧ RWD 綁容器而非視窗（range 語法）

```css
@layer ll.base {
  .ll-page, .ll-main, .ll-sidebar { container-type: inline-size; }
}
@layer ll.theme-dimension {
  @container (width < 22rem) {
    .ll-card { padding: var(--ll-space-m); gap: var(--ll-space-xs); }
    .ll-split { flex-direction: column; align-items: stretch; }
  }
  @media (width < 30rem) {
    .ll-shell { --ll-page-gutter: var(--ll-space-m); }
  }
}
```

### ⑨ 動效是 opt-in（no-preference 才播）

```css
@keyframes ll-reveal {
  0% { opacity: 0; transform: translateY(var(--ll-space-s)); }
}
@layer ll.theme-dimension {
  @media (prefers-reduced-motion: no-preference) {
    .ll-is-revealing { animation: ll-reveal var(--ll-transition-slow) ease; }
    .ll-card {
      transition: box-shadow var(--ll-transition-normal) ease,
                  border-color var(--ll-transition-normal) ease;
    }
    .ll-card:hover { box-shadow: var(--ll-shadow-l); }
  }
  @media (prefers-reduced-motion: reduce) {
    .ll-btn, .ll-card, .ll-input { transition: none; }
    .ll-btn:active { transform: none; }
  }
}
```

### ⑩ 淺色版：只重新指派語意軸，階梯不動

```css
@layer ll.theme-overrides {
  .ll-light {
    color-scheme: light;
    --ll-color-surface-default: #ffffff;
    --ll-color-surface-raised: #ffffff;
    --ll-color-surface-border: var(--ll-gray-90);
    --ll-color-text-normal: var(--ll-gray-10);
    --ll-color-text-quiet: var(--ll-gray-40);
    --ll-color-text-link: var(--ll-orange-50);
    --ll-color-brand-fill-loud: var(--ll-orange-50);
    --ll-color-brand-on-loud: #ffffff;
    --ll-color-neutral-fill-quiet: var(--ll-gray-95);
    --ll-color-neutral-on-quiet: var(--ll-gray-10);
  }
}
```
