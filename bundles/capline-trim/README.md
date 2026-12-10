# Capline Trim

> **留白不是挑出來的數字，是從字型度量算出來的。**

拆解自 [glyphsapp.com](https://api.example.com/)（Glyphs，字體編輯軟體官方站），擷取 2026-10-04。
風格分類 `metric-derived-spacing` —— **新分類第 1 份（1/2）**。

---

## 問題：half-leading 是看不見的

一行文字在排版引擎裡的高度，不等於字母的高度。

```
line-height: 2 · font-size: 40px
┌──────────────────────────────┐  ← 行盒 80px
│          （空白 26px）        │  ← half-leading
│  H a m b u r g e f o n s t i │  ← 字母約 28px
│          （空白 26px）        │  ← half-leading
└──────────────────────────────┘
```

於是當你寫：

```css
h2 { margin-bottom: 24px; }
```

想讓標題和正文差 24px，**實際的視覺間距是 24px 加上兩個 half-leading**。

🔴 **而那個值會隨 `line-height` 和字型變** ——
所以 `24px` 只在當下那個字級、那個行高、那支字型下是對的。
換字型、改行高、切語系，它就靜默變錯，**而且不會有任何訊號**。

---

## 做法：先砍掉，再問字型要數字

原站把它寫在 `*` 上 —— 不是某個元件的修飾，是**整個站的前提**：

```css
*, ::before, ::after {
  line-height: calc(var(--line-height) * var(--line-height-scale, 1));
  text-box: cap alphabetic;   /* ← computed 解出 trim-both cap alphabetic */
}
```

**實測（主張②）—— 它真的改變幾何，不只是宣告**：

| | 盒高 |
|---|---|
| `text-box-trim: none` | **80px** |
| `text-box-trim: trim-both; text-box-edge: cap alphabetic` | **27.797px** |

差 **52.203px**（font-size 40 / line-height 2）。

🔴 這是本 bundle **唯一能用眼睛確認**的地方 ——
`examples/ui-kit.html` 的第一區把兩個版本貼在一起，底色塗的是文字盒的實際高度。

---

## 六種單位，四種歸字型管

| 單位 | 等於什麼 | 誰決定 |
|---|---|---|
| `cap` | **大寫字母的高度** | 🔴 字型 |
| `ex` | **小寫 x 的高度** | 🔴 字型 |
| `ch` | **「0」的寬度** | 🔴 字型 |
| `lh` | 自己的行高 | 作者 **×** 字型 |
| `em` | 自己的字級 | 作者 |
| `rem` | 根元素字級 | 作者 |

**實測原站 body（font-size 20px）**：

```
1cap = 13.891px    1ex = 9.5px    1ch = 11.969px
1lh  = 25px        1em = 20px     1rem = 20px
```

### 🔴 最能說明差別的一個實測

原站有 `html[lang="zh-hans"] { --line-height-scale: 1.15 }`
（中日韓字型的字身框比拉丁字高，同一個行高會太擠）。

切 locale 到 `zh-Hans` 後：

| | en-US | zh-Hans | |
|---|---|---|---|
| `1cap` | 13.891 | **13.891** | **沒變** —— 它問的是字型 |
| `1lh` | 25 | **28.75** | 變了 —— 它問的是作者設的行高 |

所以 `0.5cap` 寫的是「半個大寫字高」，換字型它自己會對；
`0.5rem` 寫的是「8px」，換字型它還是 8px。

---

## 三層留白，各自跟著不同的東西走

| 層 | 單位 | 用在哪 | 語系係數改了會怎樣 |
|---|---|---|---|
| **文字節奏** | `lh` | 段距、列高、列表間距 | 🔴 **跟著變寬** |
| **語意塊內** | `em` | 標題到正文、基底段距 | 不動 |
| **版面網格** | `rem` | 元件 padding、格線 gap、容器 gutter | 不動 |
| **字型度量** | `cap`/`ex`/`ch` | 補償量、焦點環 offset、行寬 | 不動（但換字型會變） |

**實測（主張④）**：首頁 20 個段落 ——
`lh` 層 13 個（倍數 0.66 與 1.00）、`em` 層 7 個（倍數 0.5）、
**兩者都不是的 0 個**。

```css
/* lh 層：散文節奏 */
.Article-main p      { margin-block-end: 1lh; }     /* 全站 23 次，最常見 */
.Highlight hgroup p  { margin-block-end: 0.66lh; }

/* em 層：基底規則 */
p                    { margin-block: 0 0.5em; }
.PluginCard h3       { margin-block-end: 0.4em; }

/* rem 層：元件外框 */
.card                { padding: 1.5rem; }
```

🔴 **`rem` 那一層不該被「統一」成 `lh`** —— 那會讓按鈕的 padding 隨行高跳動。

### 最值得抄的一行

原站 `.Apps-links a`：

```css
padding-block-start: calc(var(--space-1) - .25lh);
padding-block-end: 0.25lh;
align-items: baseline;      /* ← 不是 center */
```

上方留白是「網格的 1rem **減掉**四分之一行」。
🔴 因為 `trim` 之後文字上緣已經貼齊了，給滿一個 `rem` 會**上鬆下緊**。

而 `align-items: baseline` 配 `trim` 之後，**不同字級的項目基線會對齊** ——
`center` 對齊在字級不同時會錯開。

---

## 最反直覺的一處：負的外距

原站唯一用到 `cap` 單位的地方：

```css
.Footer glyphs-giant-hover-title {
  margin-block-end: calc(0.5cap + 0.0333em - 0.5lh);
}
```

實測 font-size 479.92 / `1cap` 333.531 ⇒ **−57.213px**。

**它把外距往回收，不是往外推。**

`trim-both` 砍掉 descender 的空間後，大字的視覺重心比盒底高一截 ——
那一截正是 `0.5cap` 與 `0.5lh` 的差。

🔴 **這個補償量只能算不能挑。** 換字型就是另一個數字，寫死的 px 一定錯。

---

## 怎麼用

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```
bundles/capline-trim/
├── styles.css                    單一入口（@import 五個檔，順序有意義）
├── tokens/
│   ├── fonts.css                 🔴 識別度在這裡（度量單位與三層留白）
│   ├── colors.css                色彩（忠實還原，但不是識別度）
│   └── scale.css                 圓角 / 動態 / 斷點
├── components/
│   ├── layout.css                全站 trim ＋ 三層節奏
│   ├── components.css            按鈕 / 卡片 / 導覽 / 表單 / 度量尺
│   └── components.bundle.js      度量單位的 px 標籤 ＋ 🔴 紅線檢查
├── examples/
│   ├── home.html                 首頁示範
│   └── ui-kit.html               完整 UI Kit（第一區可目視驗證 trim）
└── .no-webfonts                  🔴 零字型載入，理由有兩層
```

🔴 **`layout.css` 必須在 `components.css` 之前** ——
它在 `*` 上設 `text-box-trim`，而元件的 `calc(rem − 分數 lh)`
是建立在「trim 已經生效」的前提上。

### 紅線：JS 不得設定留白

`components.bundle.js` 的 `assertNoInlineSpacing()` 會掃描 DOM，
發現用**寫死數字**的行內留白就 `throw`（不是 `warn`）。

```js
CaplineTrim.assertNoInlineSpacing(document);   // 違反時 throw
CaplineTrim.measureUnit(element, 'cap');       // 1cap 在這個元素上是幾 px
CaplineTrim.measureTrimDelta(demoElement);     // { none, trimBoth, delta, geometryChanged }
```

為什麼 `throw` 不 `warn`：整份 bundle 在講「把留白交給瀏覽器算」，
而 JS 算就是把它搶回來。
⚠️ 行內 `style` 本身不是紅線 —— 寫死的**數字**才是。
`cap`/`ex`/`ch`/`lh`/`em` 與 `var(--ct-flow-*)` 都在允許清單裡。

### 不支援 `text-box-trim` 時

`@supports` 退路已內建：**版面仍可用，只是垂直留白偏鬆**
（half-leading 又回來了）。
`components.bundle.js` 會在 `<html>` 上設 `data-ct-trim="unsupported"`，
`.ct-trim-demo__fallback` 會顯示說明 ——
🔴 否則兩格一樣高而使用者不知道為什麼（G-9 同型：失敗必須留訊號）。

⚠️ 退路**不是** `line-height: 1`，那會切掉 descender（g / y / p 的尾巴）。
`trim` 只拿掉空白，不動字形。所以退路只套大標，不套正文。

---

## 🔴 字型零載入：兩層理由

**表層（授權）**：ABC Arizona Serif 是 [ABC Dinamo](https://api.example.com/) 的零售字型、
Accia 是商用零售。本 repo 有版控會推上 GitHub，內嵌等於再散布。
（IBM Plex Mono 雖是 OFL-1.1 可內嵌，但整組不載以保持一致。）

**深層（主張本身）**：
如果把原站字型打包進來，`1cap` 與 `1lh` 會固定成 ABC Arizona 的數字 ——
**那就變成「我抄了一組數字」，而那恰好是這份 bundle 在反對的事。**

不載字型時，`1cap` 由你機器上實際命中的系統 serif 決定，
而版面**照樣對齊** —— 那才是這個機制真正要證明的事。

⚠️ 堆疊完整保留 `"ABC Arizona Serif", "Accia", …, serif`。
拿掉會讓有授權的環境也用不到（**改掉原站資料，G-14 同型**）。

---

## 驗證

| 腳本 | 結果 |
|---|---|
| `node scripts/verify.mjs capline-trim` | 色彩 2/2 · 排版 10/10 · 圓角通過 · **特徵 CSS 4/4** |
| `node scripts/_ct-claims-2026-10-04.mjs` | **6/6** 主張成立（真瀏覽器量 computed） |
| `bash scripts/_ct-negctl-2026-10-04.sh` | **7/7** 負向控制（6 個植入**各自只掉在預期那一條**） |
| `node scripts/_ct-hygiene-2026-10-04.mjs` | 遮罩 0 / top layer 0 / iframe 0 |
| `bash scripts/_gap-metric-2026-10-04.sh` | 真空缺：56 bundle 的 `text-box*` / `cap` / `margin-trim` 全為 0 |

---

## ⚠️ 不是原站實測值的四件事

驗證腳本**不對它們做任何主張**：

| # | 項目 | 原站狀況 | 為什麼加 |
|---|---|---|---|
| ① | 整組表單控制項 | 首頁只有搜尋框 | bundle 使用者一定需要（表單**狀態**的維度是 `form-stateful`，不是這裡） |
| ② | `.ct-btn:disabled` | `.Button` 沒有 disabled 規則 | `forced-colors` 下用 `GrayText` 是從 `nhs-forced`／`contrast-yield` 學的 |
| ③ | `font-size-adjust: ex-height from-font` | 原站只用了 fallback 變數 | 讓瀏覽器依兩支字型的 ex 高度比自動調整，而不是我挑一個係數 |
| ④ | `.ct-ruler` / `.ct-trim-demo` | 原站沒有 | 🔴 **G-6 同型**：本份識別度在一般瀏覽下看不見，必須主動做「看得到」的元件 |

---

## ⚠️ 三處刻意偏離原站

| 項目 | 原站 | 本份 | 理由 |
|---|---|---|---|
| `html { font-size }` | `20px` | **不設** | 照抄會讓你搬 token 時所有 `rem` 憑空放大 1.25 倍，並覆蓋瀏覽器字級偏好 |
| 色彩語意層 | `@media (prefers-color-scheme: dark)` 重新指派 | `light-dark()` | 兩個值同時存在，看 CSS 就知道兩個主題各是什麼。🔴 **原站 `light-dark()` 用 0 次** |
| 焦點環 offset | `0.25rem` | `0.25ex` | 讓它跟著字型走 |

---

## ⚠️ extract 的四個誤導

| extract 報什麼 | 查證結果 |
|---|---|
| `primaryStack` = `"Symbol Helper", …` | **Symbol Helper 的 `unicode-range` 只有 U+2318 U+2325 U+21E7**（⌘⌥⇧）—— 不是正文字型，本份從堆疊拿掉 |
| h1 與 h2 同為 80px / 92px | **不是抓錯** —— 這個站靠位置與留白區分層級。忠實保留 |
| 間距基數 4、信心 0.64、「可能不規則」 | **警告對、原因錯**：那組 steps 混了三種來源（lh 算出的 19.8/22.77、em 算出的 10/12、`--space-*` 的 20/40/60/80） |
| 「使用 inset 陰影做立體邊框」 | 那是**捲動容器邊緣的漸層遮罩色**。卡片實測 `boxShadow` 全部 `none` —— 原站唯一的 `box-shadow` 是玻璃黏頭的兩道 `inset`，語意完全不同 |

另外兩個樣本層的注意事項：

- ⚠️ **按鈕 5 顆樣本裡 3 顆是 `.Button--square`**（圖示鈕，3.5px 均等）
  → 文字按鈕**不照抄 3.5px**，以 secondary 實測的 18px 為基準（G-7）
- ⚠️ **卡片 10 個裡 7 個是 `.Testimonials-face`**（頭像圖），真卡片只有 3 個
  → 衛生檢查確認強制 en-US 後 `.Testimonial` 有 24 個 ——
  **樣本偏少是 headless 取到 zh-Hans 本地化版，不是抽取器壞掉**

---

## 🔴 我在這一份踩的坑

### 主張④改寫兩次，全程沒有降門檻

| 版本 | 斷言 | 結果 | 真因 |
|---|---|---|---|
| v1 | `mb == 1lh` | **2/27 ❌** | `1lh` 出現 23 次是**最常見**的，我拿它做全稱推論（G-7 下半段同型） |
| v2 | lh 倍數 **或 `--space-*` rem 階** | **19/20 ❌** | 那 7 個是 **em 層**，我誤判成 `--space-0-5` |
| v3 | lh 倍數 **或 em 倍數**，且**兩層都非空** | **✅** | — |

🔴 **v2 的誤判值得記**：原站 root font-size 正好 20px，
那些元素的字級**也是** 20px ⇒ `0.5em` 與 `0.5rem` 都解成 **10px**。
**數字對上不等於來源對上** —— 要去 CSS 裡 `grep 'margin-block.*0.5em'` 才分得出。

🔴 **全程沒有把門檻從 0.8 降到 0.6 讓它變綠。**
那是改尺遷就資料，會把「這個站刻意分兩層」這個結構事實蓋掉。
最終版的鑑別力反而更高 —— 負向控制的植入④（清空 `EM_MULT`）證明了這點。

### 腳本自己的坑：bash 把全形逗號吃進變數名

`_ct-negctl` 第一版寫 `echo "→ $score，變紅的是 $red"`，
bash 把全形逗號當成變數名的一部分 ⇒ `set -u` 下噴
`score，: unbound variable`，**腳本跑到一半就死，
而前面印出的 ✅ 看起來像一切正常。**
🔴 中文訊息裡的每個變數都要寫成 `${score}`。

---

## ⚠️ 與既有 bundle 的分界

| 既有 | 它的主題 | 差在哪 |
|---|---|---|
| `typeset-flow` / `latex-manuscript` | 分頁媒體與基線網格（`@page` / `counter`） | 那是**把文字放進固定的格子** |
| `fluid-intrinsic`（utopia / piccalilli / set-studio） | 水平流體縮放（`clamp` + `@container`） | **水平**，本份是垂直 |
| `optical-index` / `variable-type` | 字型軸與視覺校正 | 調的是**字形**，不是字形之外的留白 |

本份講的是**垂直留白的來源** —— 既不是格子也不是流體，
是「**問字型要數字**」。
