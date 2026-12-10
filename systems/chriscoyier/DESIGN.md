---
version: alpha
name: Transit Sequence
themeReinterpretation: false
description: '換頁不再是兩張畫面互換，而是同一批元素換了位置的系統。核心是三層疊起來的機制：@view-transition { navigation: auto } 開啟跨文件轉場（包在 prefers-reduced-motion: no-preference 裡，要求減少動態時整個關閉而非放慢）；view-transition-name 給單一元素跨頁身分，兩頁同名元素被配成一對、位移由瀏覽器推導；view-transition-class 給一群元素共用設定（首頁 8 個格線項目同屬 ts-grid-cell，翻頁時整片一起重排）。CSS 裡沒有任何一行寫位移的起迄值 —— 寫的全是身分與分類。最反直覺的是對站名的 ::view-transition-old/new 寫 animation: none !important：關掉預設的交叉淡化後，兩張快照維持不透明並各自拉伸到群組當前尺寸，於是看到的是一個東西在變形而不是兩張圖互換（判準：形狀會變的用變形、只有位置變的保留淡化，所以同系統內分裂按鈕刻意不關淡化）。時間尺標對應位移距離而非重要性：按壓 0.1s（動 3%）、標題縮放 0.15s、濾鏡 0.35s、跨頁站名變形 0.45s（實測位移 108px）、整片格線重排 0.65s、捲動進場 0.8s。按鈕的互動是被壓扁不是變色（hover scaleY(0.9) scaleX(0.97)、active scaleY(0.85)、transform-origin 在 bottom、顏色全程不變），配 inset 0 1px 2px -1px 的上緣高光做出厚度。雙主題由 color-scheme: light dark 加 light-dark() 單源推導，原站刻意沒有切換器 —— 主題是讀者的環境不是站的選項。字族三分工：DM Sans 內文與 UI（152 處）、Instrument Serif 只給標題（6 處）、Times New Roman 只給頁尾法務區塊（7 處）。標題行高 1.1 而內文 1.5，字距用 clamp(-0.03em,(1em - 1rem)/-10,0em) 隨字級收緊。格線用 repeat(auto-fill, minmax(300px,1fr)) 因此不需要任何斷點就能 1→3 欄。引文刻意用等寬字並縮到 0.8rem，角色是原文照錄而非放大的金句。⚠ 本份只收第一方 ChrisCoyierTheme10 的 CSS：72 個變數只取 8 個第一方（其餘為 WordPress 核心 --wp--preset--*），斷點只取 500/600/700px（575.98/767.98/991.98/1199.98 是 Jetpack instant-search 帶進來的第三方），7 個 jetpack 按鈕實測 w×h=0 未進樣本（G-7）。'
colors:
  primary: "#FFFFFF"
  secondary: "#00A9E9"
  tertiary: "#333333"
  neutral: "#7E7E7E"
  background: "#000000"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  surface: "#222222"
  surfaceLift: "#2D2D2D"
  border: "#333333"
  borderSoft: "#7E7E7E"
  onPrimary: "#000000"
  onSecondary: "#000000"
  heading: "#FFFFFF"
  muted: "#7E7E7E"
  link: "#00A9E9"
  focus: "#FF7F00"
  accent: "#FF7F00"
  code1: "#FFB100"
  code2: "#A4BB98"
  code3: "#FBC254"
  code4: "#FE7032"
typography:
  h1:
    fontFamily: '"Instrument Serif", serif'
    fontSize: 64px
    fontWeight: 900
    lineHeight: 1.1
  h2:
    fontFamily: '"Instrument Serif", serif'
    fontSize: 40px
    fontWeight: 900
    lineHeight: 1
  h3:
    fontFamily: '"Instrument Serif", serif'
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.1
  p:
    fontFamily: '"DM Sans", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: '"DM Sans", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.1
  li:
    fontFamily: '"DM Sans", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '"DM Sans", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1
  body:
    fontFamily: '"DM Sans", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  xs: 3px
  s: 4px
  m: 6.4px
  xl: 40px
spacing:
  3xs: 4.8px
  2xs: 5.6px
  xs: 6.4px
  s: 7.2px
  m: 8px
  l: 12px
  xl: 16px
  2xl: 19.2px
  3xl: 32px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.xl}"
    padding: 16px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 32px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 32px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 8px
  tag:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.heading}"
    rounded: "{rounded.s}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Transit Sequence

## Overview

拆解自 **[chriscoyier.net](https://api.example.com/)**，擷取於 2026-09-25。
風格分類 `view-transitioned` —— Library 第 **23 類**、這個分類的第 **1** 份。

bundle 在 `bundles/transit-sequence/`，完整說明見該目錄的 `README.md`。

---

## 為什麼新增第 23 類（G-19 / G-25 / G-124）

`status.mjs --quota` 當日唯一缺口是 `anchored-overlay (1/2)`。
**但那個缺口已於 2026-09-23 實測 44 站後判定「找不到誠實的第 2 份」**
（`scripts/_gap-2026-09-23.sh` 檔頭與 G-124）。

> 🔴 G-124 的教訓是「配額有缺口 ≠ 那個缺口填得了」。
> 不推翻昨天的判斷，依 G-19/G-25 改問「下一個整個空掉的表達維度」。

量出來的缺口（`scripts/_gap-2026-09-23.sh`，48 bundle / 58 capture）：

```
                        bundles   captures(原站)
view-transition-name        0           8
@view-transition            0           0
::view-transition-*         0           8
view-transition-class       0           0
```

四項全部是**乾淨的 0**，而 18 個原站在用（arena、excalidraw、linear、
vercel、primer、cloudscape、gov-uk、nerdy-dev、webawesome…）。

> 庫裡 48 份全部用 `transition:` / `@keyframes` 表達變化 ——
> 那是**時間驅動的屬性補間**，沒有「這兩個元素是同一個東西」的概念。

---

## 選站的前提驗證（G-20 / G-7 / G-121 / G-125）

### 第一輪：實測 24 站（`scripts/_cand-2026-09-25.sh`）

抓每站 HTML ＋ 全部第一方樣式表，統計轉場訊號。**21 站掛零**，
包含直覺上最該有的 polaris.shopify、carbondesignsystem、open-props、
shoelace、spectrum.adobe、atlassian.design、css-tricks、smashingmagazine、
astro.build、developer.chrome.com、tympanus/codrops。

命中的只有 3 站：

| 候選 | `@view-transition` | 具名 | `class` | 判定 |
|---|---|---|---|---|
| **chriscoyier.net** | 1 | 2 | 1 | ✅ **三層機制唯一都齊的站** |
| daverupert.com | 1 | 1 | 0 | ❌ 沒有群組層，示範不出 class 那一層 |
| nuxt.com | 0 | 1 | 0 | ❌ 沒有跨文件開關；且 nuxt 已在 conference-vivid 出現過 |

### 第二輪：確認「線上真的渲染」（G-121）

🔴 CSS 裡有 ≠ 算繪得出來。`scripts/_vt-live.mjs` 開真瀏覽器量三個頁面的
computed 值，並實際觸發一次轉場：

```
/            具名 2（site-title shell=YES, copy-split shell=YES）  class 16  偽元素 4
/blog/       具名 2（同上）                                        class 0   偽元素 4
/about/      具名 2（同上）                                        class 0   偽元素 4
```

### 第三輪：轉場落在誰身上（G-125）

🔴 G-125 問的是「這個特徵落在站自己的外殼，還是示範內容裡」。
本站兩個具名元素 `site-title` 與 `copy-split` **都在 `header` 內**
（`shell=YES`），不是文章裡的展示用素材。

### 已被否決過的檢查（G-124）

```bash
grep -ril "chriscoyier\|coyier" scripts/_cand*.sh scripts/_gap*.sh \
  AGENT-LESSONS.md KNOWN-ISSUES.md bundles/*/README.md captures/*/meta.json
```

只命中本日新建的 `_cand-2026-09-25.sh`，**沒有任何先前的否決紀錄**。

---

## 第三方污染排查（G-7）

這是 WordPress 站，兩批東西混在一起。逐項查證：

| 量到的 | 身分 | 處理 |
|---|---|---|
| 72 個 CSS 變數 | 只有 8 個第一方，64 個是 `--wp--preset--*` / `--wp-admin-theme-color*` | 只收 8 個 |
| 8 組斷點 | 第一方只有 500/600/700px；`.98` 結尾的來自 Jetpack instant-search | 只收 3 個 |
| 29 個按鈕候選 | 10 個可見；7 個 `jetpack-instant-search__*` 實測 `w×h=0` | 未進樣本 |
| shadow DOM | 只有 `<fart-button>` | 不收 |

`capture.mjs` 曾警告「按鈕只抽到 1 個但原始碼有 7 個線索」——
依 G-7 停下來查（`scripts/_cc-btn-audit.mjs`），**結論是正確行為不是 bug**。

遮罩檢查（`scripts/_cc-overlay-check.mjs`）：
覆蓋首屏 ≥8% 的浮層 0 個、第三方 widget 0 個、開啟中的 modal 0 個。

> ⚠️ 該支是 G-7 第 3 項「用眼睛看截圖」的**程式化替代方案，不是等價方案**。
> 本次執行環境沒有可用的視覺工具。它抓得到遮罩層，抓不到美感異常。

---

## 主張驗證（`scripts/_ts-vt-verify.mjs`）

🔴 `verify.mjs` / `check-bundles` / `audit-render` 驗的都是**內部一致性**，
不會問「這份系統宣稱的事真的會發生嗎」。所以另寫一支驗主張，**8 項全過**。

### 負向控制：植入三種 bug 確認它真的會紅

| 植入 | 結果 |
|---|---|
| 移除 `@view-transition` | 7/8，第 1 項紅 |
| `chip-b` 改名撞成 `chip-a` | 5/8，**偽元素 16→0**（實證「一個撞名毀掉整頁」） |
| 首頁站名寬度改成與內頁相同 | 7/8，**只有「幾何真的不同」那項紅** |

> 🔴 第三個最值得留意：那個狀態下宣告全對、偽元素也真的建出來，
> **轉場技術上成立但畫面上什麼都看不到**。
> 沒有那一項的話，一份「等於沒做」的 bundle 會帶著滿分交付。

### 過程中抓到的兩個 bug

1. **驗證器自己壞掉**：漏了 `CSSImportRule`（子規則在 `.styleSheet.cssRules`），
   而本 bundle 的 `styles.css` 是純 `@import` 入口檔 → 所有規則掃不到。
   🔴 依 G-11 先觀察（`scripts/_ts-atrule-probe.mjs`）才找到，沒有連續猜。
2. **真的 bundle bug**：CSS 定義了 `.ts-copy-split` 但 HTML 從未掛上 ——
   分裂按鈕沒有跨頁身分。這是 G-12「能力不會自己跨檔案傳遞」，已修。

---

## 與原站的差異（逐項）

| # | 差異 | 理由 |
|---|---|---|
| 1 | 連結色淺色主題 `L 0.68 → 0.493` | 原值實算只有 2.30 對比（需 4.5）。**色相彩度不動**，用 `_ts-solve-l.py` 解出剛好達標的 L。原值存 `--ts-link-literal` |
| 2 | 焦點環淺色主題 `L 0.7528 → 0.636` | 同上，原值 2.19（需 3.0） |
| 3 | 按鈕底色改成隨主題翻轉 | 原站寫死 `#000`，深色主題下實算對比 **1.31**（需 3.0）。原值存 `--ts-btn-bg-literal` |
| 4 | 相對色語法改寫成實測結果值 | `oklch(from ...)` 在較舊 Safari 會讓整條規則**失效而非降級**。原站算式是對的，這是取捨 |
| 5 | 不收 `display: grid-lanes` | Chrome 實驗性值，進 bundle 會變成別人踩的坑 |
| 6 | 不加主題切換器 | 原站刻意沒有 —— 「主題是讀者的環境不是站的選項」是它的主張 |

🔴 **1~3 依 G-8 處理**：值有立足點，只是在某個主題下角色不成立，
所以不刪掉原值，而是保留備查並寫清楚適用場合。

---

## ⚠️ 兩份資料要當心

### `probe-theme` 報 `dualTheme: false` 是假陰性

四項機制偵測全空，因為這個站**刻意沒有切換器**，站上沒有痕跡可偵測。
`scripts/_cc-theme-verify.mjs` 用 CDP 強制兩種 `prefers-color-scheme`
各渲染一次，**10 個取樣欄位有 5 個不同 → 雙主題為真**。
已記進 `KNOWN-ISSUES.md`（2026-09-25 OPEN），與 09-19 那條根因不同。

### 本檔 front matter 的色值是「深色主題」的解析結果

capture 在深色偏好下擷取（`theme.mode: dark`），所以 `colors` 區塊
記的是**深色主題渲染出來的值**，供 `verify.mjs` 與同一份 capture 比對。
🔴 bundle 本身是雙主題的 —— 淺色主題的對應值在
`bundles/transit-sequence/tokens/colors.css` 的 `light-dark()` 第一個參數。
**不要把這裡的單組色值當成「這個系統只有深色」。**

---

## 特徵 CSS

這些是 DESIGN.md schema 表達不了、但拿掉就不像這個站的東西。
值全部來自 `captures/chriscoyier/computed.json` 實測。

### 1. 🔴 檢視轉場（本份的識別，schema 完全表達不了）

```css
/* 三層機制：開關 → 身分 → 群組。缺一層就安靜地壞掉。 */
@media (prefers-reduced-motion: no-preference) {
  @view-transition { navigation: auto; }
}

/* 根元素不當轉場對象：否則全頁快照會蓋在飛過去的元素上面 */
html { view-transition-name: none; }
::view-transition { pointer-events: none; }

/* 站名：跨頁身分。首頁 92px 寬、內頁 200px —— 實測位移 108px */
.link, [data-comp="link"] {
  view-transition-name: ts-site-title;
  transform-origin: left bottom;
  transition: transform 0.15s ease-in-out;
}

@media (prefers-reduced-motion: no-preference) {
  ::view-transition-group(ts-site-title) {
    overflow: clip;
    transform-origin: left bottom;
    animation-duration: 0.45s;
    animation-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  }
  ::view-transition-image-pair(ts-site-title) {
    isolation: isolate;
    overflow: clip;
  }
  /* 🔴 最反直覺的一行：關掉預設的交叉淡化。
     兩張快照都維持不透明、各自拉伸到群組尺寸，
     於是看到的是「一個東西在變形」而不是「兩張圖互換」。 */
  ::view-transition-old(ts-site-title),
  ::view-transition-new(ts-site-title) {
    animation: none !important;
    mix-blend-mode: normal;
    inset: 0;
    block-size: 100%;
    inline-size: 100%;
    object-fit: fill;
    object-position: left bottom;
  }

  /* 群組：數量會變的東西不能逐一命名，用 class 分群 */
  ::view-transition-group(.ts-grid-cell) {
    animation-duration: 0.65s;
    animation-timing-function: ease-in-out;
  }
  ::view-transition-old(.ts-grid-cell),
  ::view-transition-new(.ts-grid-cell) {
    animation: none;
    mix-blend-mode: normal;
  }
}
```

### 2. 卡片：邊框 ＋ 兩層陰影

```css
/* 實測 padding 32px 四邊等距、radius 6.4px、border 1px solid #333，
   兩層陰影在深色主題下加重（0.28/0.48）—— 深底上不加重就看不見 */
.card, [data-comp="card"],
.panel, [data-comp="panel"],
.figure, [data-comp="figure"] {
  background: #222222;
  color: #FFFFFF;
  border: 1px solid #333333;
  border-radius: 6.4px;
  padding: 32px;
  box-shadow: 0 3px 2.7px 0 rgba(0, 0, 0, 0.28),
              0 16px 27.2px 3px rgba(0, 0, 0, 0.48);
}

/* 巢狀卡片用較淺的陰影 */
.card .card, [data-comp="card"] [data-comp="card"] {
  box-shadow: 0 2px 2px 0 rgba(0, 0, 0, 0.2),
              0 8px 12px 1px rgba(0, 0, 0, 0.35);
}
```

### 3. 🔴 按鈕：inset 高光 ＋ 按壓形變（不是變色）

```css
/* 實測 box-shadow: inset 0 1px 2px -1px #fff —— 上緣一條白色細光，
   讓純黑按鈕看起來有厚度。這是 schema 表達不了的 inset 陰影。 */
.btn, [data-comp="button"],
.gds-button, [data-comp="button-primary"] {
  background: #FFFFFF;
  color: #000000;
  border: 0;
  border-radius: 40px;
  box-shadow: inset 0 1px 2px -1px rgba(0, 0, 0, 0.55);
  padding: 5.6px 20px 7.2px;
  transform-origin: center bottom;
  transition: transform 0.1s;
}

/* 🔴 互動不是變色，是被壓扁 —— 縱向壓得比橫向多，原點在底部。
   實測 hover scaleY(0.9) scaleX(0.97)、active scaleY(0.85)。
   顏色從頭到尾沒有變過。 */
.btn:hover, [data-comp="button"]:hover,
.btn:focus, [data-comp="button"]:focus,
.gds-button:hover, [data-comp="button-primary"]:hover,
.gds-button:focus, [data-comp="button-primary"]:focus {
  transform: scaleY(0.9) scaleX(0.97);
}
.btn:active, [data-comp="button"]:active,
.gds-button:active, [data-comp="button-primary"]:active {
  transform: scaleY(0.85) scaleX(0.97);
}
.btn:focus-visible, [data-comp="button"]:focus-visible {
  outline: 3px solid #FF7F00;
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .btn, [data-comp="button"] { transition: none; }
  .btn:hover, .btn:active,
  [data-comp="button"]:hover, [data-comp="button"]:active { transform: none; }
}
```

### 4. 輸入框與對話框

```css
/* 搜尋框：實測邊框在 focus-within 時變亮，不是變色 */
.input, [data-comp="input"] {
  background: #222222;
  color: #FFFFFF;
  border: 1px solid #7E7E7E;
  border-radius: 6.4px;
  padding: 8px;
}
.input:focus-within, [data-comp="input"]:focus-within {
  border-color: #D1D1D1;
}
.input:focus, [data-comp="input"]:focus {
  outline: 3px solid #FF7F00;
  outline-offset: 2px;
}

/* 對話框：allow-discrete ＋ @starting-style，
   沒有它 dialog 會「瞬間出現再淡入」（display 是離散屬性） */
.dialogue, [data-comp="dialogue"] {
  background: #222222;
  color: #FFFFFF;
  border: 1px solid #000000;
  border-radius: 6.4px;
  padding: 32px;
  box-shadow: 0 3px 2.7px 0 rgba(0, 0, 0, 0.28),
              0 16px 27.2px 3px rgba(0, 0, 0, 0.48);
  transition-property: opacity, transform, display, overlay;
  transition-duration: 0.35s;
  transition-behavior: allow-discrete;
}
```

### 5. 連結底線：未 hover 時半透明

```css
/* 實測 color-mix(in srgb, currentColor, transparent 50%) ——
   讓整頁連結不會變成一片藍色條紋。文章內更淡（75%）。 */
.link, [data-comp="link"] {
  color: #00A9E9;
  text-underline-offset: 2px;
}
.link:not(:is(:hover, :focus)),
[data-comp="link"]:not(:is(:hover, :focus)) {
  text-decoration-color: color-mix(in srgb, currentColor, transparent 50%);
}
.link:hover, [data-comp="link"]:hover {
  text-decoration-color: currentColor;
}
```

---

## Do / Don't


**Do**
- 先問「這兩個元素在兩頁之間是同一個東西嗎」，是才給 `view-transition-name`
- 形狀會變的關掉淡化（變形），只有位置變的保留淡化（位移）
- 時間長度依**位移距離**挑，不要依重要性
- 群組用 `view-transition-class`，數量會變的東西不要逐一命名

**Don't**
- 不要用 JS 算位移 —— 那會變回 FLIP 函式庫，這個 API 就白用了
- 不要讓 `view-transition-name` 撞名（整頁轉場會靜默放棄）
- 不要混淆 `::view-transition-group(.class)` 與 `(name)` 的那個點
- 不要為不支援的瀏覽器加 polyfill —— 降級成一般換頁本來就是可用狀態
- 不要在 `startViewTransition` 的 callback 裡做網路請求（畫面會凍住）
