---
version: alpha
name: Fluid Measure
description: 內在式版面的設計語言。版面由「元件自己有多寬」決定，不由「視窗有多寬」決定——全份系統沒有任何一條以裝置寬度為條件的斷點，版型切換全交給 @container，尺寸變化全交給 clamp() 流體尺標（14 階字級 + 11 階間距 + 5 組成對區間）。實測 h1 在 320→2560px 視窗間為 33→96px 連續變化且兩端夾住；容器查詢在固定視窗下依容器寬度精準翻轉。斷點本身也是流體的：門檻用 em 而字級是 clamp，故 30em 實測為 618.7px 而非 480px，字放大時斷點跟著放大。分層靠留白與線條，全站陰影 0 個、圓角 436/442 為 0px，卡片無底色無邊框。
colors:
  primary: "#FDD000"
  secondary: "#FF0000"
  tertiary: "#FF4945"
  neutral: "#918F8B"
  background: "#181617"
  text: "#EDECE4"
  ink: "#EDECE4"
  surface: "#272426"
  border: "#EDECE4"
  onPrimary: "#181617"
  onSecondary: "#EDECE4"
  bgPage: "#181617"
  bgRaised: "#272426"
  bgDeep: "#010101"
  inkSubtle: "#918F8B"
  primaryGlare: "#FEE032"
  primaryShade: "#BF9C00"
  primaryPale: "#EEEAC8"
  secondaryGlare: "#FF4945"
  secondaryShade: "#C00000"
  lightGlare: "#F4F3EF"
  lightShade: "#B0AFA8"
  link: "#FDD000"
  focus: "#FDD000"
  codeInk: "#FF4945"
  lightBackground: "#EDECE4"
  lightText: "#181617"
  lightSurface: "#F4F3EF"
  lightInkSubtle: "#5F5E5B"
  lightLink: "#C00000"
typography:
  h1:
    fontFamily: ui-sans-serif
    fontSize: 5.762rem
    fontWeight: 700
    lineHeight: 1
  h2:
    fontFamily: ui-sans-serif
    fontSize: 4.396rem
    fontWeight: 700
    lineHeight: 1.1
  h3:
    fontFamily: ui-sans-serif
    fontSize: 2.561rem
    fontWeight: 700
    lineHeight: 1.1
  body:
    fontFamily: Georgia
    fontSize: 1.297rem
    fontWeight: 400
    lineHeight: 1.4
  p:
    fontFamily: Georgia
    fontSize: 1.297rem
    fontWeight: 400
    lineHeight: 1.4
  a:
    fontFamily: Georgia
    fontSize: 1.117rem
    fontWeight: 400
    lineHeight: 1.4
  code:
    fontFamily: ui-monospace
    fontSize: 1.637rem
    fontWeight: 400
    lineHeight: 1.4
  li:
    fontFamily: Georgia
    fontSize: 1.297rem
    fontWeight: 400
    lineHeight: 1.4
  blockquote:
    fontFamily: Georgia
    fontSize: 1.297rem
    fontWeight: 400
    lineHeight: 1.4
  ui-label:
    fontFamily: ui-sans-serif
    fontSize: 0.871rem
    fontWeight: 700
    lineHeight: 1.1
rounded:
  none: 0px
  full: 100vmax
spacing:
  3xs: 5px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 24px
  l: 32px
  xl: 40px
  2xl: 64px
  3xl: 80px
components:
  button:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.bgPage}"
    rounded: "{rounded.none}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
    typography: "{typography.ui-label}"
  card:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  input:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  tag:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 8px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  figure:
    backgroundColor: "{colors.bgPage}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Fluid Measure

## Overview

拆解自 **piccalil.li**（Andy Bell 的前端出版站），擷取於 2026-09-08。
風格分類 `fluid-intrinsic`。

這是 Library 第 **1** 份 `fluid-intrinsic` 資產，也是新增這個分類的原因。

### 為什麼新增一個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **14 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（30 個既有 bundle）：

| 量到的東西 | 結果 |
|---|---|
| `@container` | **0 個 bundle** |
| `container-type` | **0 個 bundle** |
| `grid-template-areas` | **0 個 bundle** |
| `clamp()` | 只有 4 個 bundle、共 9 處 |
| 響應式機制 | **清一色 `@media width`**，每份 1–7 條 |

```bash
for d in bundles/*/; do
  echo "$(basename $d) container=$(grep -rho '@container' $d --include=*.css | wc -l)"
done
```

「深度」維度在 2026-09-05 補過（tonal-lift / umbra-ladder），
但**「版面如何回應可用空間」這個維度一直是空的**。

⚠️ 分類 `desc` 寫的是判準不是外觀（G-25 附帶）：
「版型切換由容器寬度而非視窗寬度決定，且尺寸為連續流體值」——
不是「看起來很現代」。只是用了幾個 `clamp()` 但版面仍靠 `@media` 切的，不算這一類。

---

## 選站的前提驗證（G-20）

G-20：**grep 到字串只證明它被提到，不證明它被定義。**
所以選站前先 `curl` 服務端 CSS 數真正的規則：

| 站 | `@container` | `container-type` | `clamp()` | 結論 |
|---|---|---|---|---|
| utopia.fyi | 0 | 0 | **0** | ✗ |
| every-layout.dev | 0 | 0 | 12 | ✗ 無容器查詢 |
| oddbird.net | 0 | 0 | 0 | ✗ 靠 38 條 media query |
| **piccalil.li** | **6** | **4** | **43** | ✓ |

⚠️ **utopia.fyi 差點選下去** —— 它是 Utopia 流體尺標的官方站，
「當然會用 clamp」看起來毫無疑問。實測它自己的頁面 `clamp()` 是 **0**
（那些 clamp 是它**產生給別人用**的輸出）。

> 這是 G-20 的再一次印證：**官方站不一定是最適合拆解的版本。**
> 30 秒的 curl 檢查擋掉了一整晚的白工。

---

## 兩根支柱

### ① 流體尺標：14 階字級 + 11 階間距

每一階都是 `clamp(最小值, 基準 + 斜率×vi, 最大值)`：

```css
--fm-step-0: clamp(1.0625rem, 0.9954rem + 0.3356vi, 1.3125rem);
--fm-step-7: clamp(2.0625rem, 1.0055rem + 5.2852vi, 6rem);
```

實測（`scripts/_fm-cq-verify.mjs`，真瀏覽器量 computed 值）：

| 視窗 | step0 | step6 | space-m |
|---|---|---|---|
| 320px | 17.00 | 29.00 | 18.00 |
| 768px | 18.50 | 45.53 | 20.25 |
| 1440px | 20.75 | 70.33 | 23.63 |
| 1920px | 21.00 | 73.00 | 24.00 |
| 2560px | 21.00 | 73.00 | 24.00 ← 觸頂 |

**單調遞增、兩端夾住、中間連續**——沒有任何一格是跳過去的。

⚠️ 用 `vi` 而非 `vw`：`vi` 跟著書寫方向走，直排時仍正確。
原站 `--size-step-7` 是唯一用 `vw` 的（疑似遺漏），**本 bundle 統一為 `vi`**。

階數對應是**反推驗證**過的，不是猜的（1440px 視窗，誤差 0.00px）：

| 標籤 | 原站實測 | 對應階 |
|---|---|---|
| h1 | 92.19px | `--fm-step-7` |
| h2 | 70.34px | `--fm-step-6` |
| h3 | 40.97px | `--fm-step-4` |
| p | 20.76px | `--fm-step-0` |
| a | 17.88px | `--fm-step--1` |

### ② 容器查詢：版型依容器寬度切換

視窗**固定 1400px**，只改容器寬度：

```
容器 280px → column    容器 700px → row
容器 360px → column    容器 900px → row
容器 480px → column
容器 560px → column
```

同一份標記放進兩個槽位（視窗完全沒動）：

```
槽位 narrow 寬 288px → column
槽位 wide   寬 858px → row
```

原站也驗過（`.hero__image`，規則 `(width >= 75vi)`）：
容器 1000px → `block`，1100px → `none`，門檻 1080px **精準翻轉**。

---

## 🔴 最有意思的發現：斷點本身也是流體的

容器查詢的 `em` 以**容器自己的字級**為基準，
而本系統的內文字級本身就是 `clamp()` 流體值，所以：

```
容器字級 20.62px → 30em 門檻 = 618.7px（不是 480px）
```

**使用者把字放大，版面斷點跟著放大。**
寫死 `@media (min-width: 480px)` 做不到 —— 字變大時版面斷點不動，
於是大字被擠在窄欄裡。

> 我第一版測試假設門檻是固定 480px，測試因此報錯。
> 依 G-21「驗證器報錯時先問原站到底長怎樣」查下去，
> 發現**錯的是我的假設，不是 bundle**。

---

## 分隔語彙：幾乎不用盒子

`capture` 的 `sampleHealth` 報「卡片樣本只有 1 個（<3）」。
依 G-7 **停下來查**（`scripts/_pic-observe.mjs`），結論是**資料乾淨，這是設計特徵**：

| 元素 | 數量 | 背景 | 邊框 | 陰影 |
|---|---|---|---|---|
| `.promotion-card` | 3 | 透明 | 0 | none |
| `.post` | 5 | 透明 | 僅 1px 下框線 | none |

全站 `shadows` **0 個**、`radii` 436/442 為 `0px`、`thirdPartyExcluded` **0 個**。

所以 `.fm-card` 預設「無盒子」**不是漏寫**。需要邊界時才用
`.fm-card--ruled`（下框線）或 `.fm-card--filled`（填色面）。

---

## 色彩：display-p3 的陷阱

⚠️ 原站全站使用 `color(display-p3 …)`。

`extract.mjs` 對本站回報「主題 unknown／底色 null／色票 2 個／**純中性色設計**」——
**全部是錯的**。根因是 KNOWN-ISSUES 仍 OPEN 的那條：
色彩解析用正則抓數字，遇到 `color(display-p3 0.96 0.82 0)` 會壞掉。

依 G-21，**不照著報錯改產出，先去查原站到底是什麼顏色**。
用瀏覽器 canvas（`fillStyle` + `getImageData`）取實際 sRGB 像素：

| token | sRGB | 原始值 |
|---|---|---|
| `--fm-bg` | `#181617` | `color(display-p3 0.094 0.086 0.090)` |
| `--fm-ink` | `#edece4` | `color(display-p3 0.929 0.925 0.898)` |
| `--fm-primary` | `#fdd000` | `color(display-p3 0.965 0.824 0)` |
| `--fm-secondary` | `#ff0000` | `color(display-p3 0.965 0.192 0.137)` |

**這個站根本不是中性色設計，它有一個很亮的黃跟一個很純的紅。**

實測對比（canvas 取樣，非正則）：

```
深色：內文 on 底 ......... 15.20 ✓ AAA
深色：次要字 on 底 ......... 5.58 ✓ AA
深色：次要字 on 抬升面 ..... 4.76 ✓ AA
深色：連結黃 on 底 ........ 12.18 ✓ AAA
主色鈕：深字 on 黃 ........ 12.18 ✓ AAA
淺色：內文 on 底 ......... 15.20 ✓ AAA
淺色：次要字 on 底 ......... 5.47 ✓ AA
```

🔴 **刻意排除**：淺字疊在次色紅 `#ff0000` 上只有 **3.37**，未達 AA。
所以次色只用於 `code` 文字與細邊框，**不作按鈕底色**——原站也遵守同一條。

⚠️ 淺色模式的次要字**沒有**沿用原站的 `#858480`（在淺底上僅 3.16），
改用 `#5F5E5B`（5.47）。深色模式的次要字同樣改掉：`#858480` 在頁面底上
是 4.81 ✓，但疊在抬升面 `#272426` 上只剩 **4.10 ✗** → 改用 `#918F8B`
（底 5.58 / 抬升面 4.76）。這兩處是與原站刻意的偏離，理由是無障礙。

🔴 抬升面那一項是 `audit-render.mjs` 抓到的，**我自己的對比腳本初版沒抓到** ——
因為它只驗「次要色 on 頁面底」。次要色會出現在兩種底上，
只驗最寬鬆的那一種等於沒驗（與 G-24 的「工具抓到一個不代表只有一個」同型，
但方向相反：這次是**我的**腳本漏了，通用工具反而補上）。

---

## 主題機制（G-24）

```
curl    → <html lang="en">
capture → <html lang="en" data-user-theme="dark">
```

深色是 **JS 在 runtime 加上去的**，`curl` 看不到。
**以 capture 為準**——那才是新訪客實際看到的狀態。

機制：`data-user-theme` 屬性 ＋ `localStorage['user-color-scheme']`，
`prefersColorScheme: false`（**不跟隨系統**），故 bundle 用屬性選擇器而非 media query。

🔴 依 G-24 附帶條款，所有「疊在強調色上的文字」都是 token
（`--fm-on-primary` / `--fm-on-secondary`），沒有寫死的 `#fff`——
翻主題時它們會一起換。

---

## 特徵 CSS

⚠️ 以下每個區塊都能單獨拿出來直接跑（G-15），
選擇器只用 class 與屬性、**不加元素限定**（G-44）。

容器查詢驅動版型：

```css
.fm-container--advert { container: fm-advert / inline-size; }

@container fm-advert (width < 30em) {
  .fm-advert__inner { flex-direction: column; align-items: flex-end; }
}

@container fm-advert (width > 30em) {
  .fm-advert__inner { flex-direction: row; align-items: center; padding-inline: 2rem; }
}
```

內在式格線，欄數由容器決定：

```css
.fm-grid {
  display: grid;
  gap: 1.5rem;
  grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
}
```

側欄，不夠寬自動換行且無 media query：

```css
.fm-sidebar { display: flex; flex-wrap: wrap; gap: 1.5rem; }
.fm-sidebar > :first-child { flex-basis: 20rem; flex-grow: 1; }
.fm-sidebar > :last-child { flex-basis: 0; flex-grow: 999; min-inline-size: 50%; }
```

直角、1px 邊框的按鈕（原站實測 padding 11.82/23.64px、圓角 0、無陰影）：

```css
.fm-button, [data-comp="button"] {
  padding-block: 0.75rem;
  padding-inline: 1.5rem;
  border: 1px solid #edece4;
  border-radius: 0px;
  background-color: #edece4;
  color: #181617;
  font-weight: 700;
}
```

行長用 `ch` 而非 px，字級變大時行長自動跟著調整：

```css
.fm-prose { max-inline-size: 66ch; text-wrap: pretty; }
```

垂直節奏用相鄰選擇器，不用 margin 疊加：

```css
.fm-flow > * + * { margin-block-start: 1rem; }
```

hover / focus 狀態：原站的互動語彙是**底線的出現與加粗**，不是換底色。
實測 22 條 `:hover` 規則裡，絕大多數改的是 `text-decoration-*`
（`.post__heading a:hover`、`.footer a:not(:hover)`、`:is(h1,h2,h3,h4) a:not(:hover)`），
只有 `.promotion-card__media-link:hover img` 改 `opacity`：

```css
.fm-link:hover, [data-comp="link"]:hover {
  text-decoration-line: underline;
  text-decoration-thickness: 2px;
}

.fm-button:hover, [data-comp="button"]:hover {
  background-color: #fdd000;
  border-color: #fdd000;
  color: #181617;
}

.fm-media-link:hover img { opacity: 0.8; }

.fm-button:focus-visible, [data-comp="button"]:focus-visible {
  outline: 2px solid #fdd000;
  outline-offset: 3px;
}
```

⚠️ 標題裡的連結**預設無底線、hover 才出現**（`:not(:hover)` 寫法），
內文連結則是預設有底線、hover 加粗 —— 兩者方向相反，不可統一。

---

## 已知限制

1. **`interactive.json` 是空的**（`found: []`）。原站首頁確實沒有任何
   下拉／手風琴／tooltip 觸發器，已依 G-9 寫檔並註明原因——
   是「真的沒有」，不是「沒跑過」。
2. **`audit-render.mjs` 的對比數字對本 bundle 不可信**，
   原因同 KNOWN-ISSUES 那條 OPEN（正則讀不懂 `color()`）。
   本檔所有對比數字來自 `scripts/_fm-contrast.mjs` 的 canvas 取樣。
3. `extract.mjs` 產出的 `draft.json` 中 `theme.mode`、`pageBackground`、
   `palette` 同樣受該缺陷影響，**未採用**，已以 canvas 實測值取代。
4. 字型 **Moderat / Rosart 為商業授權**，不得內嵌散布，
   已改為等價系統字體堆疊並帶 `.no-webfonts` 標記。

---

## 驗證腳本

| 腳本 | 驗什麼 |
|---|---|
| `scripts/_fm-cq-verify.mjs` | 核心主張：容器查詢＋流體尺標，4 組 12 項全過 |
| `scripts/_fm-contrast.mjs` | 每一組色彩對比（canvas 取樣）|
| `scripts/_pic-srgb.mjs` | display-p3 → sRGB |
| `scripts/_pic-observe.mjs` | 查證 sampleHealth 卡片數（G-7）|
| `scripts/_pic-overlay.mjs` | 代替肉眼看截圖：掃遮罩／modal／chat |
