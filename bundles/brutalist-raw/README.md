# Brutalist Raw

> 內容忠於自身構造：無裝飾、預設樣式優先、連結就該長得像連結。
> 用於技術文件、宣言型長文、個人網站，或任何「內容是唯一主角」的場合。

---

## 這套系統在做什麼

**Brutalist Web Design 的主張是「raw content true to its construction」**——網頁的原始材料是 HTML、CSS、JavaScript，設計不該掩蓋這件事。

**⚠ 它不是「醜設計」。** 這個系統的排版其實非常講究：105px 的巨大標題、21px 的舒適內文、672px 的窄行寬。**它拒絕的是裝飾，不是秩序。**

| 一般現代網站 | Brutalist Raw |
|---|---|
| 卡片 + 陰影 + 圓角 | 留白與尺寸落差 |
| 連結拿掉底線比較「乾淨」 | 底線不可協商 |
| 下載 web font | 系統字體，零載入 |
| 用 div 做假按鈕 | 原生 `<button>` |
| 捲動動畫、淡入、視差 | 幾乎沒有動效 |

**這個風格的特徵不在於加了什麼，而在於拿掉了什麼。**

---

## 語氣與文案原則

**這個風格通常用在「有話要說」的網站，所以文案要有主張。**

- **直接講重點，不鋪陳**。第一段就要說清楚這篇在講什麼。
- **可以有立場**。這個風格本身就是一種主張，文案軟弱會很突兀。
- **用「你」不用「使用者」**。這是在對讀者說話，不是在寫報告。
- **具體舉例勝過抽象描述**。「把 `text-decoration: none` 加上去」比「移除視覺裝飾」清楚。
- **不要行銷腔**。沒有「賦能」「無縫」「顛覆」。
- **長段落沒關係**。這個風格是為了長文閱讀設計的，不需要硬切成短句。

⚠ **內容品質會非常明顯。** 少了裝飾遮掩，寫得不好的文案無所遁形。這對真的有東西要說的網站是好消息。

---

## 視覺基礎

### 色彩

配色極簡：一組深淺 + 一個有彩度的連結色。

**⚠ 原站的預設是淺色，不是深色。** 舊版的 bundle 方向反了，詳見下方對照表第 1 列。

| | 淺色（預設） | 深色（`prefers-color-scheme: dark`） |
|---|---|---|
| 頁面底 | `#F4F4F4` | `#111111` |
| 內文 | `#111111`（對比 17.17） | `#DDDDDD`（對比 13.90） |
| **連結** | **`#00449E` 深藍**（對比 8.23） | **`#CDECFF` 淺藍**（對比 15.32） |
| 連結 hover | `#001B44`（15.39） | `#96CCFF`（11.13） |
| 已造訪 | `#5E2CA5`（8.02） | `#A463F2`（5.08） |

⚠ **連結色在兩套主題是兩個不同的顏色，不是同一個值調亮調暗。** 兩組都是原站 CSS 裡明確寫出來的實測值。

**這裡的藍不是品牌色，是「連結」的語意色。** 瀏覽器預設連結就是藍的，這個風格刻意保留那個約定。

### 字體

**Helvetica 打天下，引文用襯線體**（Calisto MT / Baskerville）。

**不下載 web font——這份 bundle 的 `assets/` 是空的，字型載入 0 bytes。** 這是「忠於構造」的一部分：

- 零載入延遲（沒有 FOIT / FOUT）
- 不消耗頻寬
- 低速網路或舊裝置也能立刻算繪

### 排版階層

**極陡，h1 到內文差 5 倍：**

```
h1  105px
h2   47px
h3   26px
內文 21px
```

**這個比例本身就是設計**——不需要再加任何框線或色塊來強化層級。

⚠ 兩件只有跑 probe 才知道的事：

- **h1 在 480px 以下是 63px**，不是 105px（見下方「響應式斷點」）
- **h2 有兩級**：47px 是首頁大標，內頁章節標題其實是 **32px**（見下方「內頁版面規則」）

內文 21px 遠大於一般網站的 16px。這個風格認為易讀性高於「塞更多內容」。行高 1.5、行寬 672px，組合出約 65 字元一行。

### 間距

**用 `em` 相對單位，不用固定 px 尺標。**

間距跟著字級走，不跟著設計系統走——這本身就是「忠於構造」的體現。（tokens 也提供了 px 版本，需要精確控制時用。）

### 圓角

**0。** 少數 2.6px / 5.25px 出現在圖片與表單元素，那是瀏覽器預設值殘留，不是設計選擇。

### 陰影

**整站只有一個 class 用到陰影，而且是為了可及性。** 它在兩套主題下有兩個值：

```css
/* 淺色模式 */
img:focus, figure:focus-within { box-shadow: rgba(0,0,0,.2) 4px 4px 8px 0; }
/* 深色模式 */
@media (prefers-color-scheme: dark) {
  img:focus, figure:focus-within { box-shadow: rgba(255,255,255,.4) 0 0 4px 2px; }
}
```

這是焦點指示，不是美觀。

⚠ **不要只寫深色那一個值**：白色光暈配 `#F4F4F4` 的淺底完全看不見。舊版就是這樣（對照表第 4 列）。

### 動態規則

**只有必要的最小量：**

```css
a      { transition: background-color .15s ease-in-out; }
figure img { transition: transform .25s ease-out; }
```

沒有捲動動畫、沒有淡入、沒有視差。

---

## 圖示系統

**這個風格基本上不用圖示。**

原因：圖示是一種裝飾性的抽象，而 brutalist 的主張是直接呈現。**文字標籤永遠比圖示明確。**

需要視覺符號時用文字字元：`/`（麵包屑分隔）、`←` `→`（上下篇）、`·`（分隔點）。

如果真的需要圖示，用最簡單的幾何形狀，不要用細線風格的 icon set（Lucide、Feather 那類）——那種精緻感和這個風格衝突。

---

## 字型來源與替代說明

**全部使用系統字體，不需要下載任何檔案。**

```css
--font-sans:  Helvetica, "Helvetica Neue", Arial, "PingFang TC", sans-serif;
--font-serif: "Calisto MT", Baskerville, Georgia, "Times New Roman", serif;
--font-mono:  ui-monospace, "Courier New", Courier, monospace;
```

⚠ **如果一定要用 web font**，選變化不大的無襯線體，並務必設 `font-display: swap`——但這已經違背了這個風格的效能主張。

---

## 目錄索引

```
brutalist-raw/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口（含瀏覽器預設還原）
├── tokens/
│   ├── colors.css                   極簡配色（淺色為預設，深色在 @media dark）
│   ├── fonts.css                    系統字體堆疊與理由（零下載）
│   ├── typography.css               陡峭階層 + h1 斷點 + 連結底線規則
│   └── spacing.css                  em 相對間距、無圓角、雙主題陰影
├── components/
│   ├── components.css               元件樣式（刻意很少）
│   └── components.bundle.js         元件 JS（全域 window.BrutalistRaw）
├── examples/
│   ├── ui-kit.html                  所有元件的展示板
│   └── article.html                 範例頁：長文文章頁
└── assets/                          （**空的**——本系統不打包任何字型或資產）
```

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = BrutalistRaw.Button({ label: 'Submit' });
el.innerHTML = BrutalistRaw.Link({ label: '閱讀更多', href: '/post' });
```

### 元件清單

**⚠ 元件刻意很少，這不是偷懶。**

原站實測：**沒有按鈕、沒有卡片**，全站互動元素只有「加底線的文字連結」和「原生表單元素」。不要為了湊數而發明元件。

| 元件 | 說明 |
|---|---|
| `Link` | **不提供「拿掉底線」的選項**，這是刻意的 |
| `Button` | 原生 `<button>`，`outline` 變體只有外框。**原站沒有按鈕，這是補的** |
| `Tag` | 純文字加方框，不用背景色。**補的** |
| `Avatar` | 方形無圓角。**補的** |
| `Card` | 只是「有邊框的區塊」，不做陰影浮起。**補的** |
| `Breadcrumb` | 語意化 `<ol>`，用 `/` 分隔 |
| `Figure` | 圖片 + 襯線體圖說，`tabindex="0"` 可取得焦點 |
| `Field` | label + input，支援 `multiline` |
| `Nav` | 水平連結列，**不做成按鈕** |

`styles.css` 也還原了 `table`、`hr`、`img` 的合理預設。

⚠ 標「補的」那四個在原站**沒有對應樣本**（按鈕 0 / 卡片 0 / 原始碼線索 0）。補它們是為了元件表完整，補的原則是不破壞這份 bundle 的特性——詳見下方「已知限制」。

---

## Do's and Don'ts

**Do**

- 連結一律加底線，用藍色系
- 用字級落差建立層級（h1 可以大到 105px）
- 內文放大到 20px 以上
- 行寬控制在 672px 左右
- 用瀏覽器原生表單元素
- 焦點用虛線框（`outline: 1px dotted currentColor`）

**Don't**

```css
/* ✗ 這些會直接違背 brutalist 的主張 */
a { text-decoration: none; }              /* 連結沒底線 = 欺騙使用者 */
div[onclick] { /* 假按鈕 */ }
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.1);
background: linear-gradient(...);
.card { /* 用卡片包裝一切 */ }
```

- 不要重繪 checkbox / radio / select
- 不要下載 web font
- 不要加捲動動畫

---

## 什麼時候不該用這個風格

**不適合需要引導使用者完成流程的產品介面。**

沒有視覺層級可以指路，使用者會不知道下一步該點哪裡。結帳流程、設定精靈、儀表板都不適合。

它適合的是**內容是唯一主角**的場合。

---

## 內頁版面規則（probe-pages 實測）

> 資料來源：`captures/brutalist-web-design/page-patterns.json`，兩個頁面（該站總共也只有這些）。

| 頁面 | 主容器 | 佔視窗 | 行寬 | h1 | h2 | h3 | 二欄 | 文字量 |
|---|---|---|---|---|---|---|---|---|
| `/`（首頁） | 672px | 47% | 672 | 105px ×1 | **32px ×7** | 21px ×9 | 無 | 12636 |
| `/changelog.html` | 672px | 47% | — | 105px ×1 | 無 | 無 | 無 | 1761 |

各區塊高度：首頁 header 791px / nav 354px / aside 69px / footer 1029px；changelog header 333px / nav 33px / aside 無 / footer 116px。**全部 `position: static`——整站沒有任何 sticky。**

### 三條規則

**1. 672px 才是行寬，714px 是外框。**

舊版把 capture 的 `containerMaxWidth`（714px）當成欄寬。probe-pages 在兩個頁面實測主容器與行寬都是 **672px**（= Tachyons `.mw6` 32rem × 21px 基準），714px 是含左右內距的外框。`--measure` 已改成 672px。

**2. 內頁的 h2 是 32px，不是 47px。**

capture 在首頁抽到的 h2 代表樣本是 47.25px（Tachyons `.f1`），但 probe-pages 量到首頁**七個** h2 全部是 **32px**（`.f2`）。兩級都是真的——`.f1` 用在極少數大標，`.f2` 才是章節標題的主力。

→ bundle 新增 `.ds-h2--sub`（32px）。`--text-h2`（47px）留給大標。

**3. 兩個頁面的版面規則完全一致。**

主容器寬、佔比、單欄、static 定位——首頁和 changelog 沒有任何差異，只有內容量不同（12636 vs 1761 字元）。**這跟 GOV.UK 恰好相反**（那邊首頁 h1 64px、內頁 48px）。

對這個風格來說這是合理的：brutalist 的主張就是「不為不同頁面發明不同的版面」。**「跨頁一致」本身就是有效的 probe 結果**，不是「沒查到東西」。

⚠ `/changelog.html` 的 `measure` 是 `null`——那頁的內容是一個 `<ul>` 清單，沒有段落級的文字區塊可以量。

---

## 互動元件（probe-interactive 實測）

> 資料來源：`captures/brutalist-web-design/interactive.json`。

```
抓到 0 個互動元件（url: https://api.example.com/）
note: 已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）
```

**已探測，結果為空。** 這是「跑過但沒東西」，不是「沒跑」——`interactive.json` 這個檔案存在，而且 `note` 說明了為什麼是空的。

### 為什麼空的是對的

全頁掃描（含捲動、多層互動、hover 觸發）找不到任何：

- `aria-expanded` / `aria-controls` / `aria-haspopup` 標記
- dropdown / accordion / modal 類的 class 名
- 任何點下去會產生新浮層的元素

這跟該站的主張完全一致：**能點的東西只有超連結和原生表單元素，而它們不會展開浮層。**

⚠ 所以 bundle 的 `components.css` 裡**沒有**任何浮層、下拉、手風琴的樣式。這不是漏做，是刻意不做。

---

## 響應式斷點（probe-responsive 實測）

> 資料來源：`captures/brutalist-web-design/responsive.json`。

CSS 宣告的斷點有 3 個：`min-480px`(850 條)、`max-960px`(424)、`min-960px`(424)——數量很多是因為 Tachyons 為每個工具 class 都生了 `-ns` / `-m` / `-l` 變體。

**但實測會換版的只有 1 個，而且只改一件事：**

| 斷點 | 實際改變 |
|---|---|
| **480px** | h1 字級 63px → 105px |

三個視窗寬度的實測快照：

| | 主容器 | 佔視窗 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|---|
| @390px | 348px | 89% | 0（無多欄容器） | **63px** | 顯示 | 0% |
| @768px | 672px | 88% | 0 | 105px | 顯示 | 0% |
| @1440px | 672px | 47% | 0 | 105px | 顯示 | 0% |

### 兩件值得記的事

**1. 「只有一個有效斷點」本身就是這個風格的特徵。**

版面永遠是單欄（`cols` 三個寬度都是 0），所以沒什麼好重排的。容器到 672px 就封頂，視窗再寬也只是左右留白變多（1440px 時只佔 47%）。**整個 RWD 策略就是「讓文字寬度固定，其餘交給留白」。**

**2. h1 已寫成真的 media query**（`tokens/typography.css`）：

```css
:root { --text-h1: 3rem; }                       /* 63px，行動版預設 */
@media (min-width: 480px) { :root { --text-h1: 5rem; } }   /* 105px */
```

預設值是小的那個——沒有 media query 支援的環境會拿到可讀的 63px，而不是溢出畫面的 105px。

---

## 深淺主題（probe-theme 實測）

> 資料來源：`captures/brutalist-web-design/theme-modes.json`。

```
dualTheme: true
method: prefers-color-scheme
mechanism: { prefersColorScheme: true, attrs: [], classes: [], storageKeys: [] }
light: bg #F4F4F4 / ink #111111 / isDark false   ← 預設
dark:  bg #111111 / ink #DDDDDD / isDark true
changedVars: []
```

**原站是真的雙主題**，兩套色票都已用原站實測值校對過（見上方色彩表）。

### 🔴 舊版把預設方向搞反了

舊版 `:root` 是深色，用 `@media (prefers-color-scheme: light)` 覆蓋成淺色。**原站是相反的。**

三個獨立證據：

1. `theme-modes.json` 的 `light` 是 `:root` 量到的值
2. capture 的 `effectiveBackground` 是 `rgb(244,244,244) from body`
3. `page.html` 的 `<body class="bg-near-white near-black">`——淺底深字

而原站 CSS 裡只有 `@media (prefers-color-scheme: dark)` 一個區塊，沒有 `light` 的分支。

**這不只是「哪個好看」的問題**：方向反了會讓 `verify.mjs` 的頁面底色與文字色兩項直接對不上原站。舊版實測就是 **色彩基準 0/2**（ΔE 91.01 與 80.55，「完全不同」）。改正後是 2/2。

### `changedVars: []` 的意思

原站切換主題時**沒有任何 CSS 變數改變**——因為它根本不用 CSS 變數（`cssVariables` 實測 0 個）。它是 Tachyons 那種「每個 class 在 media query 裡各自重寫一遍」的做法。

bundle 用 CSS 變數重寫成兩套色票，這是**實作方式的差異**，不是數值的差異——所有色值都是原站的。

### bundle 補的部分

`[data-theme]` 手動覆蓋是**補的**，原站只有 `prefers-color-scheme`（`attrs` / `classes` / `storageKeys` 三個欄位都是空的，沒有切換鈕）。補它的唯一目的是讓範例頁能有切換鈕展示兩套配色。要完全忠於原站就只留 `@media` 那段。

---

## 已知限制

### ✅ 按鈕 0 個、卡片 0 個 —— 這是「真的沒有」，不是「抓不到」

`sampleHealth` 報：

```
按鈕 0 / 卡片 0 / 原始碼線索 0
⚠ 按鈕 0 個，但原始碼裡也找不到按鈕標記 —— 這站可能真的只用超連結，屬預期
⚠ 卡片樣本只有 0 個（<3）
```

**關鍵是第三個數字：原始碼線索 = 0。**

| | gov-uk | brutalist-web-design |
|---|---|---|
| 抽到的按鈕 | 3 | 0 |
| **原始碼線索** | **10** | **0** |
| 判定 | 有東西沒抓到 → 要查 | **原始碼裡就沒有** → 預期 |

線索數是擷取器直接掃 HTML 原始碼算出來的（`<button>`、`role="button"`、`class*="btn"` 等標記）。gov-uk 的 10 vs 3 代表「畫面上有東西沒被抽到」，必須停下來查；brutalist 的 0 vs 0 代表**原始碼裡從頭到尾就沒有按鈕標記**——兩邊的數字對得上，沒有東西遺失。

這與該站自己的主張一致：

> Only hyperlinks and buttons respond to clicks.
> Hyperlinks are underlined and buttons look like buttons.

全站的互動元素只有**加底線的文字連結**和**原生表單元素**。

### 所以 bundle 的 Button / Card 元件是補的

`Button`、`Card`、`Tag`、`Avatar` 這幾個元件在原站**沒有對應樣本**，是為了「元件表完整、拿去做專案時不缺零件」而補的。

補的原則是**不破壞這份 bundle 的特性**：

- `Button` 用原生 `<button>`，樣式只有實色底 + 1px 邊框 + 圓角 0，沒有陰影、沒有漸層、沒有 hover 位移
- `Card` 只是「有邊框的區塊」，**不做陰影浮起**——那正是這個風格拒絕的東西
- `Tag` 純文字加方框，不用背景色
- 全部沿用既有 token，沒有為它們發明新的顏色或尺寸

⚠ **不要為了湊數再加元件。** README 的元件表刻意很短，那是特性不是缺陷。

### 其他

- **字型完全不打包**：`assets/` 是空的。若匯入工具警示「缺少品牌字型」，那是誤報——堆疊裡每個具名字型都是系統內建的。
- **`/changelog.html` 的 `measure` 是 `null`**：該頁沒有段落級文字區塊可量。
- probe 資料都是 **1440×900 桌面視窗**量的。
- 該站只有兩個頁面，所以 probe-pages 的樣本數就是 2——**不要拿它做「所有 brutalist 網站都如何」的推論**。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | `:root` 是深色（`#111111`/`#DDDDDD`），淺色靠 `@media light` 覆蓋 | **原站預設是淺色** `#F4F4F4`/`#111111`，深色才在 `@media dark` 裡 | 三個證據都指向淺色：`theme-modes.json` 的 light 是 `:root` 值、capture 的 `effectiveBackground` 是 `rgb(244,244,244) from body`、`<body class="bg-near-white near-black">`。舊版憑「brutalist 應該是深色的」印象決定方向。**驗證上的後果：色彩基準 0/2（ΔE 91 與 80），改正後 2/2** |
| 2 | 連結色 `#CDECFF`（淺藍）是主色，`#00449E` 只用於「淺底區塊」 | **兩個都是連結色，各屬一套主題**：淺色模式用 `#00449E`，深色模式用 `#CDECFF` | 承第 1 列。舊版預設深色，所以把深色的連結色當成主色，把淺色的連結色降級成「特殊情況」 |
| 3 | `--font-sans: 'Noto Sans TC', system-ui, sans-serif`，並內嵌 105 個 woff2（**4.2MB**） | 原站字體堆疊實測 `Helvetica, sans-serif`（29 次），**不下載任何 web font** | **這直接違背 bundle 自己的核心特性**（README 寫著「零載入」，bundle 卻在下載 4.2MB）。成因是 `audit-fonts.mjs` 看到變數列了具名字型卻沒檔案，就自動下載補齊（KNOWN-ISSUES #1 的修復邏輯）——**修法選錯方向**：對這份 bundle 正確的做法是把具名字型從變數拿掉，不是把檔案補進來。**已刪除，bundle 從 4.2MB 縮到 68KB** |
| 4 | 焦點光暈只有 `rgba(255,255,255,.4)` 一個值，寫死在共用 CSS | 原站 `.shadow-5` 有兩個值：淺色 `rgba(0,0,0,.2) 4px 4px 8px 0`、深色 `rgba(255,255,255,.4) 0 0 4px 2px` | 只抄了深色那一個。**淺色模式下白色光暈配 `#F4F4F4` 完全看不見**——這是 KNOWN-ISSUES #12「深色寫死的值在淺色模式失效」的同型錯誤 |
| 5 | 欄寬 714px | **行寬 672px**（兩頁一致）；714px 是含內距的外框 | 直接用了 capture 的 `containerMaxWidth`，沒有跑 probe-pages 量真正的行寬 |
| 6 | h1 = 105px（單一值） | **480px 以下是 63px**，以上才 105px | 只看 1440px 截圖。105px 在 390px 的手機上會嚴重溢出 |
| 7 | h2 = 47.25px（單一值） | 首頁七個 h2 **全部是 32px**；47.25px 是另一級（Tachyons `.f1`） | capture 每個標籤只留一個代表樣本，剛好抽到少數用 `.f1` 的那個。**這是「單一樣本代表全體」的同型問題**（G-7） |
| 8 | 邊框 `#767676` | 淺色 `#333333`（對比 11.49）、深色 `#CCCCCC`（11.76） | `#767676` 在兩套主題下對比都只有 4.1x，勉強及格；原站實際用的是 `.b--dark-gray`，兩套主題各一個值 |
| 9 | 沒有已造訪連結色 | 原站有實測值：淺色 `#5E2CA5`、深色 `#A463F2` | 舊版沒查 `a:visited`。已補上 |
| 10 | 元件表沒說明 Button / Card 是補的 | 原站按鈕 0、卡片 0，**且原始碼線索也是 0** | 舊版寫了「原站沒有按鈕沒有卡片」，但沒有明確區分「真的沒有」與「抓不到」，也沒說 bundle 的這些元件是為了完整性補的 |

**已核對且無矛盾的項目：** 內文 21px / 行高 1.5、h3 26.25px、h4 21px 且 `letter-spacing: -1.05px`、圓角 0（185/191，非 0 的 6 個是瀏覽器預設殘留）、`cssVariables` 0 個、`keyframes` 0 個、兩筆 transition（`background-color .15s ease-in-out`、`transform .25s ease-out`）、`animationTech` 全數為 0/false（無 svg/canvas/video/scroll-driven）、間距基數 5.25px、襯線字 `"Calisto MT", serif` 與 `baskerville, serif`、等寬字 `Consolas, monaco, monospace`、單欄無二欄、全站 `position: static`。

### 上游同步

以上 10 項凡是同時出現在 `systems/brutalist-web-design/DESIGN.md` 的，**都已一併改正**（G-8）——包含 YAML 色票的方向、`h2-sub` token、特徵 CSS 的兩套連結色與兩套陰影、行寬 672px、h1 的 480px 斷點。

---

## 來源

拆解自 https://api.example.com。

- **capture**：2026-08-28（修正 shadow DOM 穿透與第三方排除後重抓）
- **四支 probe**：page-patterns / interactive / responsive / theme-modes，同批擷取
- **bundle 重建**：2026-08-29，依上述資料全面校正

還原度已驗證：色彩 2/2、原站主色覆蓋 1/1、排版 6/6、圓角通過、特徵 CSS 2/2。

⚠ **色彩基準這一項在重建前是 0/2**（ΔE 91.01 與 80.55）。舊版的 `check-bundles` 是全綠的——因為它驗的是「bundle 有沒有自相矛盾」，而一套內部自洽的深色主題不會產生任何矛盾，**它只是不是這個站的預設**（G-7）。
