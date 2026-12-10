---
version: alpha
name: Layer Cascade
description: 具名層決定覆蓋權的設計語言。誰蓋掉誰由「在第幾層」決定，不由選擇器寫得多精確決定——八個具名層（reset/tokens/base/layout/components/variants/states/utilities）在單一 @layer 宣告裡定序，後面的層贏，選擇器特異性完全不參與比較。實測工具類（特異性 0-1-0）確實蓋掉元件層的巢狀選擇器（0-2-0），且狀態層永遠贏過變體層而非靠特異性勉強勝出。第二個特徵是顏色只定義「基色＋其上文字色」兩個值，邊框/陰影/hover/active/disabled 全部由 color-mix(in oklab) 從基色推導，故新增一個語意角色只需兩行。第三個特徵是 --depth 與 --noise 是無單位數字旋鈕而非顏色：depth 被乘進陰影 alpha 與邊框加深百分比（實測 depth:0 時所有陰影色全透明），noise 被乘進 SVG feTurbulence 紋理層的 background-size（原站 38 個主題中 37 個為 0）。雙主題用兩組完整 token 值加選擇器切換（原站零 light-dark()），且支援 :has() 的 JS-free radio 路徑。間距基數 4px（信心 0.85、樣本 12、加權 3306），圓角按語意角色命名（selector/field/box）而非尺寸名。
colors:
  primary: "#422AD5"
  secondary: "#F43098"
  tertiary: "#00D3BB"
  neutral: "#09090B"
  background: "#FFFFFF"
  text: "#18181B"
  ink: "#18181B"
  surface: "#F8F8F8"
  border: "#E4E4E7"
  onPrimary: "#E0E7FF"
  onSecondary: "#2A1A20"
  base100: "#FFFFFF"
  base200: "#F8F8F8"
  base300: "#EEEEEE"
  baseContent: "#18181B"
  accent: "#00D3BB"
  accentContent: "#084D49"
  neutralContent: "#E4E4E7"
  info: "#00BAFE"
  infoContent: "#042E49"
  success: "#00D390"
  successContent: "#004C39"
  warning: "#FCB700"
  warningContent: "#793205"
  error: "#FF637D"
  errorContent: "#4D0218"
  secondaryContentRaw: "#F9E4F0"
  primaryDark: "#5953F5"
  primaryDarkRaw: "#605DFF"
  link: "#422AD5"
  focus: "#422AD5"
typography:
  h1:
    fontFamily: Outfit
    fontSize: 3.15rem
    fontWeight: 400
    lineHeight: 1.1
  h2:
    fontFamily: Outfit
    fontSize: 2rem
    fontWeight: 900
    lineHeight: 1
  h3:
    fontFamily: ui-sans-serif
    fontSize: 1.25rem
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: ui-sans-serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
  p:
    fontFamily: ui-sans-serif
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.75
  a:
    fontFamily: Outfit
    fontSize: 1.5rem
    fontWeight: 300
    lineHeight: 1.33
  li:
    fontFamily: ui-sans-serif
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: ui-monospace
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.33
  ui-label:
    fontFamily: ui-monospace
    fontSize: 0.75rem
    fontWeight: 300
    lineHeight: 1.5
rounded:
  none: 0px
  selector: 8px
  field: 4px
  box: 8px
  full: 9999px
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 20px
  l: 24px
  xl: 32px
  2xl: 40px
  3xl: 80px
components:
  button:
    backgroundColor: "{colors.base200}"
    textColor: "{colors.baseContent}"
    rounded: "{rounded.field}"
    padding: 16px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.field}"
    padding: 16px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.field}"
    padding: 16px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.base100}"
    textColor: "{colors.baseContent}"
    rounded: "{rounded.box}"
    padding: 24px
  panel:
    backgroundColor: "{colors.base200}"
    textColor: "{colors.baseContent}"
    rounded: "{rounded.box}"
    padding: 16px
  input:
    backgroundColor: "{colors.base100}"
    textColor: "{colors.baseContent}"
    rounded: "{rounded.field}"
    padding: 12px
  tag:
    backgroundColor: "{colors.base100}"
    textColor: "{colors.baseContent}"
    rounded: "{rounded.full}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Layer Cascade

## Overview

拆解自 **[daisyui.com](https://api.example.com/)**（daisyUI，Tailwind CSS 元件庫的
官方站），擷取於 2026-09-18。風格分類 `cascade-layered`。

這是 Library 第 **1** 份 `cascade-layered` 資產，也是新增這個分類的原因。

bundle 在 `bundles/layer-cascade/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增一個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **18 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（41 個既有 bundle vs 47 份既有 capture）：

| 機制 | bundle 覆蓋 | 原站在用 |
|---|---|---|
| `@layer` | **0** | 13 站 |
| `light-dark()` | **0** | 2 站 |
| `@property` | 1 | 11 站 |
| `:has()` | 1 | 30 站 |
| `oklch()` | 3 | 7 站 |
| 對照：class 排列組合變體（`.btn--primary` 型） | 174 處 | — |

```bash
bash scripts/_gap-2026-09-18.sh      # 一行重跑上表
```

**全庫的覆蓋關係清一色靠選擇器特異性競爭**，沒有任何一份把覆蓋權
交給層序。這不是缺一格，是整個維度是空的 ——
而且**原站早就在用了，庫沒收到**，正是 G-19 說的那種洞。

⚠️ 分類 `desc` 寫的是判準不是外觀（G-25 附帶）：
**覆蓋權是否由具名層的先後順序決定** ——
只是把整份 CSS 包進一個 `@layer` 的不算這一類。

---

## 選站的前提驗證（G-20）

動手前 curl 了五個候選的服務端 CSS，數真正的宣告數：

| 站 | `@layer` | `oklch` | `color-mix` | `@property` | 結論 |
|---|---|---|---|---|---|
| **daisyui.com** | **17**（含巢狀 `daisyui.l1.l2.l3.l4`） | 843 | 176 | 73 | ✅ 選用 |
| tailwindcss.com | 5 | 0 | 1113 | 123 | 次選 |
| open-props.style | **0** | 17 | 0 | 0 | ❌ |
| picocss.com | 0 | 0 | 0 | 0 | ❌ |
| smolcss.dev | 0 | 0 | 0 | 0 | ❌ |

🔴 **`open-props.style` 看起來最像這一類，實測 `@layer` 是 0。**
它用 `light-dark()` 但完全沒有分層。若憑「它是 CSS 變數的代表站」
就選它，會做出一份沒有層序的 bundle ——
**G-20「grep 到概念不代表它被實作」在這裡又救了一次。**

---

## 擷取健康度（G-7）

| 項目 | 值 | 判定 |
|---|---|---|
| 元素數 | 4403 | 充足 |
| 按鈕樣本 | 14（`rawButtonHints` 117） | ✅ > 5 |
| 卡片樣本 | 10 | ✅ > 3 |
| `sampleHealth.warnings` | **[]** | 乾淨 |
| `thirdPartyExcluded` | [] | 無需排除 |
| 第三方 widget（OneTrust / Marketo / Intercom…） | **0** | 乾淨 |
| 開啟中的 modal / dialog | 0 | 乾淨 |

按鈕樣本的 class 全部是第一方 daisyUI 元件名
（`btn btn-primary`、`btn btn-neutral md:btn-lg`…），
沒有任何第三方前綴。

⚠️ `page.html` 裡 `drift` 出現 1 次，**查證後是使用者名稱
`bvanderdrift`，不是 Drift 聊天機器人**（G-7 要求逐一查證，
不可看到關鍵字就判定污染）。

🔴 **`cssVariables` 是 0，但這不是 G-20 那種失敗。**
原站的 token 定義在 `[data-theme="light"]` 等選擇器區塊裡，
不在 `:root` 的 computed style 上（`getComputedStyle` 只看得到
當前套用的那一組）。第一方 token 是從 `captures/daisyui/styles.css`
直接 grep 出來的，共 20 個語意色 + 5 個尺標 + 2 個旋鈕。

---

## 三個識別特徵

### ① 層序取代特異性競爭

```text
@layer lc.reset, lc.tokens, lc.base, lc.layout,
       lc.components, lc.variants, lc.states, lc.utilities;
```

| 層 | 內容 | 能蓋掉誰 |
|---|---|---|
| `lc.reset` | 瀏覽器預設歸零 | 無 |
| `lc.tokens` | 變數與主題 | reset |
| `lc.base` | 元素預設樣式 | 以上全部 |
| `lc.layout` | 版面工具 | 以上全部 |
| `lc.components` | 元件本體 | 以上全部 |
| `lc.variants` | 角色與尺寸 | 以上全部 |
| `lc.states` | hover / focus / disabled | 以上全部 |
| `lc.utilities` | 單一用途工具類 | **全部** |

**實測**（`scripts/_lc-render-check.mjs`，13 個 `CSSLayerBlockRule`）：
`.lc-u-mono`（0-1-0）確實蓋掉 `lc.components` 層的 `.lc-card-title`
`font-family`；`.lc-btn:hover` 在 `lc.states`、`.lc-btn-primary`
在 `lc.variants`，層序關係正確。

### ② 顏色只定義兩個值，其餘全部推導

每個語意角色只有「基色 + 其上文字色」，其餘用
`color-mix(in oklab, …)` 推導：

```text
--lc-btn-border: color-mix(in oklab, var(--lc-btn-bg),
  #000 calc(var(--lc-depth) * 5%));
```

所以 `.lc-btn-primary` 整條規則只有兩行。

⚠️ **本 bundle 刻意不列舉 hover / border 色** ——
列舉就違背了這套系統的識別度。

### ③ `--depth` / `--noise` 是數字旋鈕不是顏色

| 旋鈕 | 原站值 | 驅動什麼 |
|---|---|---|
| `--depth` | 0 或 1 | 陰影 alpha、內光、邊框加深百分比 |
| `--noise` | 0（38 主題中 37 個）或 1 | SVG `feTurbulence` 紋理層的 `background-size` |

```text
box-shadow: inset 0 0.5px 0 0.5px
  oklch(100% 0 0 / calc(var(--lc-depth) * 0.06));
background-size: auto, calc(var(--lc-noise) * 33%);
```

**實測 `depth: 0` 時所有陰影色都是全透明**，`noise: 0` 時紋理層
尺寸歸零 —— 改一個數字就整批開關，不必碰任何顏色值。

🔴 **這是本 schema 表達不了的東西**：schema 只能記「陰影是什麼值」，
記不了「陰影由一個旋鈕算出來」。看上面的 `components.button`
會覺得這份系統的陰影很單薄，要看 bundle 的 CSS 才知道它怎麼生出來。

---

## 對比校正（G-3）

下表由 `scripts/_lc-render-check.mjs` **從真實渲染畫素**實算，
且每個取樣都自檢「畫素 == 該元素 computed 的 background-color」：

| 角色 | 主題 | 原站 | 本 bundle | 對比 |
|---|---|---|---|---|
| primary | light | 6.75 | 原樣保留 | 6.75 |
| **primary** | **dark** | **4.13 ✗** | 明度 58% → 55% | **4.68** |
| **secondary** | 兩者 | **3.05 ✗** | content 94% → 24% | **4.52** |
| accent / neutral / info / success / warning / error | 兩者 | 5.09–15.68 | 原樣保留 | 同左 |

兩處修正都**只動明度，色相與彩度完全不動**。
原始值以 `--lc-secondary-content-raw` / `--lc-primary-raw` 留存。

⚠️ **draft.json 只報 1 個不合格**（secondary）。
dark 主題那個是**渲染驗證才抓到的** ——
extract 只看 capture 當時的 light 主題，
**「extract 沒報」不等於「沒有問題」。**

---

## 間距與圓角

間距基數 **4px**，信心 0.85，樣本 12（加權 3306），`measured: true` ——
是實際量到的等差尺標，不是推估。原站尺標
`[3, 4, 6, 8, 12, 16, 24, 32, 40, 80]`。

⚠️ **3px 那一階不納入**：它只出現在少數 border/outline 偏移，
不是版面間距，納入會讓 4 的倍數規則失效。

圓角**按語意角色命名不按尺寸命名**（原站
`--radius-selector` / `--radius-field` / `--radius-box`）：
選擇器類 8px、輸入類 4px、盒子類 8px。
⚠️ 與 sm/md/lg 的差別是**換主題時三者可以各自變**，
而 sm/md/lg 是綁在一起的。原站實測 `--radius-box` 在不同主題有
0 / 4 / 8 / 16px 四種值。

---

## 字型

混合策略：**只有展示層用 webfont**（h1 / h2 / a 用 Outfit），
正文與 UI 一律系統字（`ui-sans-serif` / `ui-monospace`）。

單一可變字型檔涵蓋 100–900，兩個 subset（latin 32KB + latin-ext 15KB），
SIL Open Font License 1.1。

⚠️ 因此本 bundle **沒有** `.no-webfonts` 標記（它真的內嵌字型），
`verify-fonts.mjs` 應看到 Outfit 從本地載入、
且沒有任何請求打到 `fonts.gstatic`。

⚠️ **原站 h1（50.4px）比 h2（72px）小**，那不是錯 ——
首頁 h1 被當副標、h2 才是主視覺標語。
本 DESIGN.md 照語意重排成正常遞減階層（h1 3.15rem > h2 2rem），
bundle 的範例頁則保留原站的視覺比例。

---

## 動態

原站定義 18 組 keyframes，實測只有 16 條規則真的掛上 `animation`。
bundle 只複製真的被使用的 6 組（dropdown / toast / radio /
skeleton / progress / reveal）。

⚠️ **G-9 式誠實標註：** `aura` / `aura-glow` / `aura-glow-after` /
`rating` / `menu` / `set-page-has-scroll` 這 6 組**掛載數為 0** ——
不是漏抄，是原站沒在用（依賴首頁特有的 DOM）。

🔴 動態全部是**時間驅動**，識別度在層序不在動態 ——
與 `scroll-cinema`（捲動驅動）刻意區分。

---

## 特徵 CSS

🔴 **這一段是這份系統的識別度所在，token 表達不了它。**
選擇器用探針頁的固定槽位（`.btn` / `.card` / `.panel` / `.input` /
`[data-comp=...]`），實際 bundle 用 `.lc-*` 命名。

### ① 兩個數字旋鈕 —— depth 與 noise

`--depth` 與 `--noise` **不是顏色，是無單位數字**。
它們被乘進陰影的 alpha、邊框加深的百分比、紋理層的尺寸，
所以改一個數字就整批調整「立體感」與「顆粒感」。

```css
.panel, .btn, .gds-button, .card, .figure, .input, .dialogue,
[data-comp="panel"], [data-comp="button"], [data-comp="button-primary"],
[data-comp="card"], [data-comp="figure"], [data-comp="input"],
[data-comp="dialogue"] {
  --depth: 1;
  --noise: 0;
  --btn-bg: #F8F8F8;
}

/* 邊框由底色推導：底色壓深 depth×5% —— 不是寫死的邊框色 */
.btn, .gds-button, [data-comp="button"], [data-comp="button-primary"] {
  --btn-border: color-mix(in oklab, var(--btn-bg), #000 calc(var(--depth) * 5%));
  border: 1px solid var(--btn-border);
  background-color: var(--btn-bg);
  /* inset 內光 + 兩段外陰影，三者的 alpha 全部乘 --depth */
  box-shadow:
    inset 0 0.5px 0 0.5px oklch(100% 0 0 / calc(var(--depth) * 0.06)),
    0 3px 2px -2px color-mix(in oklab, var(--btn-bg) calc(var(--depth) * 30%), transparent),
    0 4px 3px -2px color-mix(in oklab, var(--btn-bg) calc(var(--depth) * 30%), transparent);
  /* noise 紋理層：background-size 乘 --noise，0 時整層歸零消失 */
  background-image: none,
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 200'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.34' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23n)' opacity='0.28'/%3E%3C/svg%3E");
  background-size: auto, calc(var(--noise) * 33%);
  background-repeat: repeat;
}

.gds-button, [data-comp="button-primary"] {
  --btn-bg: #422AD5;
  color: #E0E7FF;
}

/* 卡片與面板：邊框一律由文字色混出百分比，不寫死灰階 */
.card, .panel, .figure, .dialogue,
[data-comp="card"], [data-comp="panel"],
[data-comp="figure"], [data-comp="dialogue"] {
  border: 1px solid color-mix(in oklab, #18181B 10%, transparent);
  box-shadow: 0 1px 2px -1px oklch(0% 0 0 / calc(var(--depth) * 0.1));
}

/* 輸入類：inset 陰影做內凹（原站 20 個樣本都有這組 inset） */
.input, [data-comp="input"] {
  border: 1px solid color-mix(in oklab, #18181B 20%, transparent);
  box-shadow: inset 0 1px 0 0 oklch(0% 0 0 / calc(var(--depth) * 0.04));
}
```

⚠️ **`depth: 0` 時**上面所有 `box-shadow` 的顏色都變成全透明、
noise 層尺寸歸零 —— 整組立體效果一起消失，**沒有碰任何顏色值**。
實測見 `scripts/_lc-render-check.mjs` 第【4】項。

### ② 狀態一律從底色推導

```css
.btn:hover, .gds-button:hover,
[data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  --btn-bg: color-mix(in oklab, var(--btn-bg), #000 8%);
}
.btn:active, .gds-button:active {
  --btn-bg: color-mix(in oklab, var(--btn-bg), #000 16%);
  box-shadow: inset 0 2px 4px oklch(0% 0 0 / calc(var(--depth) * 0.16));
  translate: 0 1px;
}
/* 停用：抽掉彩度而非換成灰色，所以任何角色的停用態
   都是「它自己的低彩度版」 */
.btn:disabled, [data-comp="button"]:disabled {
  background-color: color-mix(in oklab, #18181B 12%, #F8F8F8);
  color: color-mix(in oklab, #18181B 40%, #F8F8F8);
  border-color: transparent;
  box-shadow: none;
}
/* 焦點環用 currentColor 推導 → 在任何底色上都是該處語意色的外擴 */
.btn:focus-visible, [data-comp="button"]:focus-visible {
  outline: 2px solid color-mix(in oklab, currentColor 70%, transparent);
  outline-offset: 2px;
}
/* 連結底線：用 color-mix 讓它比文字淡一階 */
.link, [data-comp="link"] {
  color: #422AD5;
  text-decoration: underline;
  text-decoration-color: color-mix(in oklab, #422AD5 45%, transparent);
  text-underline-offset: 0.2em;
}
```

### ③ 層序宣告（bundle 的真正骨幹）

```text
@layer lc.reset, lc.tokens, lc.base, lc.layout,
       lc.components, lc.variants, lc.states, lc.utilities;
```

🔴 **探針頁驗不出這一條** —— 它只有單層樣式，沒有層之間的競爭。
層序是否生效由 `scripts/_lc-render-check.mjs` 的
【1】【2】【3】項驗證（13 個 `CSSLayerBlockRule`、
工具類 0-1-0 蓋掉元件層 0-2-0、states 層序在 variants 之後）。
**這是 G-7 說的「內部一致不等於來源正確」的另一面：
verify.mjs 驗得了值，驗不了行為。**

---

## 已知落差

| 項目 | 狀況 |
|---|---|
| 35 個具名主題 | 原站有 35 個（cupcake / dracula / cyberpunk…），bundle 只實作 light / dark 兩個。其餘是同一個機制的重複套用，不是新機制。 |
| `@property` | 原站 73 個中 **71 個是 `--tw-*`**（Tailwind 內部），第一方只有 `--aura-angle` 與 `--radialprogress` 兩個。bundle 不複製 Tailwind 內部屬性。 |
| 巢狀層 `daisyui.l1.l2.l3.l4` | 原站用 4 層巢狀處理 Tailwind 的 utility 優先序，bundle 用 8 個扁平層表達同一件事（更易讀，且對非 Tailwind 專案適用）。 |
| `light-dark()` | 原站零使用，bundle 照原站做法不用。 |
