# Fluid Measure

拆解自 **piccalil.li**，擷取於 2026-09-08。風格分類 `fluid-intrinsic`。

Library 第 **1** 份 `fluid-intrinsic` 資產，也是新增這個分類的原因。

---

## 一句話

**版面由「元件自己有多寬」決定，不是由「視窗有多寬」決定。**

其他 30 個 bundle 都在問「螢幕多大」；這一份問的是「我這個盒子多大」。

---

## 為什麼要有這一份（G-19 / G-25）

`status.mjs --quota` 顯示 **14 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」。
依 G-25，提缺席維度必須拿**量得出來的數字**當證據，不能是「我覺得還缺」。

量的結果（30 個既有 bundle）：

| 量到的東西 | 結果 |
|---|---|
| `@container` | **0 個 bundle** |
| `container-type` | **0 個 bundle** |
| `grid-template-areas` | **0 個 bundle** |
| `clamp()` | 只有 4 個 bundle，共 9 處 |
| `minmax()` / `min()` / `max()` | 12 個 bundle 有，但幾乎都用在單一寬度上限 |
| 響應式機制 | **清一色 `@media width`**，每份 1–7 條 |

可重跑的指令：

```bash
for d in bundles/*/; do
  echo "$(basename $d) container=$(grep -rho '@container' $d --include=*.css | wc -l)"
done
```

> **「深度」那個維度在 2026-09-05 補過（tonal-lift / umbra-ladder），
> 但「版面如何回應空間」這個維度一直是空的。**

---

## 選站前的前提驗證（G-17 / G-20）

G-20 的教訓是「grep 到字串只證明它被提到，不證明它被定義」。
所以選站前先 `curl` 服務端 CSS 數**真正的規則**，四個候選站的結果：

| 站 | `@container` | `container-type` | `clamp()` | 結論 |
|---|---|---|---|---|
| utopia.fyi | 0 | 0 | **0** | ✗ clamp 是它「產生」的輸出，自己的 CSS 沒用 |
| every-layout.dev | 0 | 0 | 12 | ✗ 沒有容器查詢 |
| oddbird.net | 0 | 0 | 0 | ✗ 全靠 38 條 media query |
| **piccalil.li** | **6** | **4** | **43** | ✓ 選它 |

⚠️ **utopia.fyi 差點就選下去了** —— 它是 Utopia 流體尺標的官方站，
「當然會用 clamp」是很合理的推測。實測它自己的頁面 `clamp()` 是 **0**。
這正是 G-20 的形狀：**官方站不一定是最適合拆解的版本。**

---

## 兩根支柱（都經獨立驗證）

五支通用驗證器驗的是「內部一致」，沒有一支回答得了本 bundle 的賣點是否成立（G-7 / G-23）。
所以另寫了 `scripts/_fm-cq-verify.mjs`，在真瀏覽器裡量。

### ① 容器查詢真的在驅動版面

視窗**固定 1400px**，只改容器寬度：

```
容器  280px → flex-direction:column   padding-inline:0px
容器  360px → flex-direction:column   padding-inline:0px
容器  480px → flex-direction:column   padding-inline:0px
容器  560px → flex-direction:column   padding-inline:0px
容器  700px → flex-direction:row      padding-inline:31.25px
容器  900px → flex-direction:row      padding-inline:31.25px
```

同一份標記放進兩個槽位（視窗完全沒動）：

```
槽位 narrow  寬 288px → column
槽位 wide    寬 858px → row
```

原站上也驗過同一件事（`.hero__image`，規則 `(width >= 75vi)`）：
容器 1000px → `display:block`；1100px → `display:none`。門檻 1080px，**精準翻轉**。

### ② 流體尺標連續、單調、兩端夾住

```
視窗  320px → step0 17.00   step6 29.00   space-m 18.00
視窗  480px → step0 17.53   step6 34.89   space-m 18.80
視窗  768px → step0 18.50   step6 45.53   space-m 20.25
視窗 1024px → step0 19.36   step6 54.98   space-m 21.53
視窗 1440px → step0 20.75   step6 70.33   space-m 23.63
視窗 1920px → step0 21.00   step6 73.00   space-m 24.00
視窗 2560px → step0 21.00   step6 73.00   space-m 24.00   ← 已觸頂
```

沒有任何一格是「跳」過去的，而且大螢幕會停下來不再長大。

---

## 🔴 最有意思的發現：斷點本身也是流體的

容器查詢的 `em` 以**容器自己的字級**為基準，
而本 bundle 的內文字級本身就是 `clamp()` 流體值 ——
所以 `30em` 這個門檻的實際像素值會**跟著視窗一起移動**：

```
容器字級 20.62px → 30em 門檻 = 618.7px（不是 480px）
```

**字放大時，斷點跟著放大。** 寫死 `@media (min-width: 480px)` 做不到這件事：
使用者把瀏覽器字級調大，版面斷點不會跟著調整，於是大字擠在窄欄裡。

> 這一點我原本寫測試時假設門檻是固定的 480px，測試因此報錯。
> 依 G-21「驗證器報錯時先問原站到底長怎樣」查下去，
> 才發現**報錯的是我的假設，不是 bundle**。

---

## 這個站的分隔語彙：幾乎不用盒子

`capture` 的 `sampleHealth` 報「卡片樣本只有 1 個」。
依 G-7 停下來查（`scripts/_pic-observe.mjs`），結果是**資料沒問題，這是設計特徵**：

| 元素 | 數量 | 背景 | 邊框 | 陰影 |
|---|---|---|---|---|
| `.promotion-card` | 3 | 透明 | 0 | none |
| `.post` | 5 | 透明 | 僅 1px 下框線 | none |

全站 `shadows` 為 **0 個**、`radii` 有 436/442 是 `0px`。
**分層靠留白與線條，不靠層層堆疊的容器。**

所以 `.fm-card` 預設是「無盒子」的 —— 那不是漏寫。
需要邊界時才用 `.fm-card--ruled`（下框線）或 `.fm-card--filled`（填色面）。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = FluidMeasure.Grid([
  FluidMeasure.Card({ title: '標題', body: '內文', href: '#' }),
  FluidMeasure.Card({ title: '標題', body: '內文', href: '#' })
]);
```

把任何區塊變成可被查詢的容器：

```html
<div class="fm-container--advert">
  <div class="fm-advert__inner">…</div>
</div>
```

### 主要 class

| class | 用途 |
|---|---|
| `.fm-grid` | 內在式格線，欄數由容器決定 |
| `.fm-sidebar` | 側欄，不夠寬自動換行（無 media query）|
| `.fm-cluster` | 標籤列，自動換行 |
| `.fm-container--*` | 宣告容器（`advert` / `summary` / `media`）|
| `.fm-prose` | 限制行長（`ch` 單位，跟著字級走）|
| `.fm-flow > * + *` | 垂直節奏，不用 margin 疊加 |

---

## 色彩

⚠️ 原站全站使用 `color(display-p3 …)`。

`extract.mjs` 對本站回報「主題 unknown／底色 null／色票 2 個／**純中性色設計**」——
**那是錯的**。它的色彩解析用正則抓數字（KNOWN-ISSUES 仍 OPEN 的那條），
遇到 `color(display-p3 0.96 0.82 0)` 會壞掉。

本 bundle 的 hex 是用瀏覽器 canvas（`fillStyle` + `getImageData`）
取實際 sRGB 像素轉出來的（`scripts/_pic-srgb.mjs`）：

| token | sRGB | 原始值 |
|---|---|---|
| `--fm-bg` | `#181617` | `color(display-p3 0.094 0.086 0.090)` |
| `--fm-ink` | `#edece4` | `color(display-p3 0.929 0.925 0.898)` |
| `--fm-primary` | `#fdd000` | `color(display-p3 0.965 0.824 0)` |
| `--fm-secondary` | `#ff0000` | `color(display-p3 0.965 0.192 0.137)` |

實測對比（同樣用 canvas，非正則）：

```
深色：內文 on 底 .............. 15.20  ✓ AAA
深色：內文 on 抬升面 .......... 12.97  ✓ AAA
深色：次要字 on 底 .............. 5.58  ✓ AA
深色：次要字 on 抬升面 .......... 4.76  ✓ AA
深色：連結黃 on 底 ............. 12.18  ✓ AAA
主色鈕：深字 on 黃 ............. 12.18  ✓ AAA
淺色：內文 on 底 .............. 15.20  ✓ AAA
淺色：次要字 on 底 .............. 5.47  ✓ AA
```

🔴 **刻意排除的組合：淺字疊在次色紅 `#ff0000` 上，對比只有 3.37。**
所以次色只用於 `code` 文字與細邊框，**不作按鈕底色** —— 原站也遵守同一條。

⚠️ 淺色模式的次要字沒有沿用原站的 `#858480`（在淺底上只有 3.16），
改用 `#5f5e5b`（5.47）。深色模式的次要字同樣沒有沿用 `#858480`：
它在頁面底上是 4.81 ✓，但疊在抬升面 `#272426` 上只剩 **4.10 ✗**，
改用 `#918f8b`（底 5.58 / 抬升面 4.76，兩種底都達 AA）。

🔴 這是 `audit-render.mjs` 抓到的，我自己的對比腳本初版**沒抓到** ——
因為它只驗了「次要色 on 頁面底」。**次要色會出現在兩種底上，
只驗最寬鬆的那一種等於沒驗。** 腳本已補上抬升面那一組。

---

## 主題（G-24）

原站的深色是 **JS 在 runtime 加上去的**：

```
curl    → <html lang="en">
capture → <html lang="en" data-user-theme="dark">
```

**以 capture 的為準**（那才是新訪客實際看到的）。
機制：`data-user-theme` 屬性 ＋ `localStorage['user-color-scheme']`，
`prefers-color-scheme` 為 **false**（不跟隨系統）。

---

## 字型

🔴 原站用 **Moderat** 與 **Rosart**，都是商業授權字型，**不得內嵌散布**。
已改為等價的系統字體堆疊，本 bundle 帶 `.no-webfonts` 標記。

識別度來自流體尺標與容器查詢，不來自字體，所以換字體不影響它要示範的東西。

---

## 已知限制

1. **`interactive.json` 是空的**（`found: []`）。原站首頁沒有任何下拉／手風琴／
   tooltip 類互動觸發器，已依 G-9 寫檔並註明原因 —— 是「真的沒有」，不是「沒跑過」。
2. **`audit-render.mjs` 的對比數字對本 bundle 不可信**，
   原因同 KNOWN-ISSUES 那條 OPEN（正則解析讀不懂 `color()`）。
   本 README 的對比數字全部來自 `scripts/_fm-contrast.mjs` 的 canvas 取樣。
3. 原站 `--size-step-7` 用 `vw` 而非 `vi`（其餘 13 階都是 `vi`），
   疑似遺漏。本 bundle **統一為 `vi`**，這是刻意的偏離。

---

## 相關腳本

| 腳本 | 用途 |
|---|---|
| `scripts/_fm-cq-verify.mjs` | 驗核心主張（容器查詢＋流體尺標），4 組 12 項 |
| `scripts/_fm-contrast.mjs` | canvas 取樣驗每一組對比 |
| `scripts/_pic-srgb.mjs` | display-p3 → sRGB 轉換 |
| `scripts/_pic-observe.mjs` | 查證 sampleHealth 卡片數（G-7）|
| `scripts/_pic-overlay.mjs` | 代替肉眼看截圖：掃遮罩／modal／chat |
