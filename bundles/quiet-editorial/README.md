# Quiet Editorial

> 減法美學：四套襯線字撐起整個階層，留白比內容多。
> 用於雜誌、生活風格品牌、攝影集、作品集，或任何「安靜」比「醒目」重要的場合。

拆解自 [kinfolk.com](https://api.example.com)

---

## 這套系統在做什麼

**它用「換字體」取代了粗體、顏色、陰影這些強調手段。**

一般網站建立階層靠 `font-weight: 700` 和主色。
這套系統**全站字重都是 400，沒有一個粗體字**。

| 用途 | 字體 | 字級 |
|---|---|---|
| 大標 | Cormorant Garamond | 50px |
| 副標 | Cormorant Garamond | 32px |
| 內文 | EB Garamond | 15px |
| 介面 | Inter | 11px |

同樣是襯線，Cormorant 的筆畫對比最強（適合大字），
EB Garamond 的字腔較開（適合小字閱讀）——
這是印刷業「字體家族」的做法，搬到網頁上就成了這套系統的個性。

---

## 三條硬規則

```
1. 字重永遠 400        一個粗體字就破壞整個安靜感
2. 完全沒有陰影         分層靠底色差異與間距
3. 圓角最大 2px        靠邊界的「有無」而非「柔和度」分隔
```

原站實測 `shadows: null`——**一個陰影都沒有**。

---

## 語氣與文案原則

- **句子要短。** 視覺很安靜，長句會破壞節奏
- **不用驚嘆號，不用全大寫喊話**
- **標籤用單字**：「Subscribe」而不是「Subscribe Now For Free」
- **留白是內容的一部分** —— 寧可少寫，不要把空間填滿

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<div class="qe-container">
  <h1 class="qe-display">大標</h1>
  <div class="qe-text"><p>內文</p></div>
</div>

<script>
  QuietEditorial.initMotion();
  QuietEditorial.theme.restore();
</script>
```

---

## ⚠ 內文 15px 的適用邊界

15px 是原站的數字，忠實記錄在這裡。
但那個尺寸**只適合圖說與短介紹**，連續讀三分鐘以上會累。

要拿它寫長文，加上 `.qe-longform`：

```html
<div class="qe-prose qe-longform">
  <p>17px / 行高 1.6 / 38rem —— 適合連續閱讀。</p>
</div>
```

這是這套系統的適用邊界，不是缺陷。它的版面主角是留白與影像，不是文字量。

---

## 視覺基礎

### 色彩：四個顏色，其中兩個是白

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#FFFFFF` | 頁面底 |
| `--color-surface` | `#DBDED5` | 鼠尾草綠灰，區塊底色 |
| `--color-panel` | `#F2F2F2` | 導覽面板底（實測 `.SiteNav__background`）|
| `--color-ink` | `#000000` | 全部文字（對比 21） |
| `--color-ink-muted` | `#6E6E6E` | 次要資訊（白底 5.10 ✓AA） |
| `--color-ink-dim` | `#6F6F6F` | 標籤、時間（白底 5.02 ✓AA） |
| `--color-border` | `#E3E3E3` | 需要線的時候只用這個 |

`#DBDED5` 是整套系統唯一有彩度的顏色（HSL 80°, 12%, 85%）。
它**極淡**——跟白底的對比只有 1.36，只夠讓人感覺到「這是另一個區塊」。

⚠ **不要提高它的飽和度。** 一旦變成明顯的綠色，整個安靜感就沒了。

### 字體：內嵌，不依賴 CDN

原站用自家的 Kinfolk-Serif-Display/Deck/Text，**沒有公開授權**。
這份 bundle 用開源字體對應：

| 原站 | 替代 | 授權 | 大小 |
|---|---|---|---|
| Kinfolk-Serif-Display | **Cormorant Garamond** | OFL | 23KB |
| Kinfolk-Serif-Text | **EB Garamond** | OFL | 34KB + 35KB（斜體） |
| Kinfolk-Sans | **Inter** | 系統 fallback | — |

字型檔已放在 `assets/fonts/`，**共 92KB，不依賴外部 CDN**。

**中文情境**：兩套 Garamond 都沒有中文字符。
這套系統的日式減法美學跟思源宋體很搭，`tokens/fonts.css` 裡有註解掉的範例。

### 行高：字級越大，比值越小

```
50px → 1.04   （實際 52px）
40px → 1.1
32px → 1.19
15px → 1.33   （實際 20px）
```

這是最反直覺的數字。大字用一般的 1.4，標題各行會離太遠、散掉。

### 間距：基數 5，區塊從 60 起跳

```
5 / 10 / 15 / 20 / 25 / 30 / 40 / 60 / 80 / 110
```

**80px 和 110px 是主要的呼吸空間。** 留白不是「剩下的地方」，是主要材料。

---

## 深色模式

⚠ **原站沒有深色模式**（實測 `probe-theme`：單一主題）。這是 bundle 補的。

**這套系統的深色模式特別難做**：它的識別來自大量留白，
而黑底不會給人「空」的感覺，反而顯得重。

所以做了兩個調整：

| | 一般做法 | 這裡的做法 | 為什麼 |
|---|---|---|---|
| 底色 | `#000000` | `#16161A` | 純黑會讓留白變壓迫 |
| surface | 灰階 | `#23261F` | 保留一絲綠調，維持系統識別 |
| 文字 | `#FFFFFF` | `#EDEDE8` | 略帶暖調，配合綠灰 |

```js
QuietEditorial.theme.toggle();
QuietEditorial.theme.restore();
```

---

## 元件

14 個。這套系統的複雜度在留白裡，不在元件裡。

| 元件 | 特點 |
|---|---|
| `Nav` | 全大寫小字，字距 0.08em |
| `Button` | **描邊不填色**，hover 只降透明度。實測 padding `9px 30px 7px 30px`、圓角 0 |
| `Card` | **沒有邊框、陰影、背景**，直式圖片 |
| `Grid` | 欄距 40px 起跳 |
| `Hero` | 大標 + 大量留白 |
| `Prose` | 內文（支援 `.qe-longform`） |
| `Quote` | 32px 襯線引文 |
| `Figure` | 圖 + 圖說 |
| `Tag` / `Tags` | **純文字，沒有膠囊** |
| `Input` | **只有底線，沒有框** |
| `Rule` | 1px 淡灰 |
| `Drawer` | 右側抽屜 516px + 黑遮罩（實測 `.MiniCart`，z-50 / z-30）|
| `NavPanel` | 從上滑入的滿版導覽（實測 `.SiteNav__background` `#F2F2F2`，z-99）|

全部掛在 `window.QuietEditorial`。

---

## 動效：慢

⚠ 原站 19 組 keyframes **全部是 WordPress 框架產物**，
真正屬於這套設計的只有一個淡入。

```
hover      0.5s   （比一般網站慢一倍）
淡入       0.8s
圖片縮放   1.2s，只放大 3%
stagger    間隔 120ms（一般是 60ms）
```

**hover 一律用 `opacity`，不換色**——這是最一致的互動規則，
按鈕、連結、卡片、圖片全部同一種反應。

急促的互動會破壞這套系統的節奏。

### ⚠ 進場動畫的陷阱

`tokens/motion.css` 用「預設不掛動畫、JS 確認環境後才啟用」的架構。
`initMotion()` 還有 3 秒保險——就算 IntersectionObserver 沒觸發，內容也會顯示。

---

## 目錄

```
quiet-editorial/
├── README.md
├── styles.css
├── tokens/
│   ├── fonts.css              @font-face + 中文替代方案
│   ├── colors.css             四個顏色 + 深色模式
│   ├── typography.css         四套字的分工 + .qe-longform
│   ├── spacing.css            基數 5，區塊 60 起跳
│   └── motion.css             一個淡入，全部很慢
├── components/
│   ├── components.css
│   └── components.bundle.js   window.QuietEditorial
├── examples/
│   ├── ui-kit.html
│   ├── magazine.html          完整雜誌首頁
│   └── product.html           內頁版面（h1 32px、單欄、fixed header 54px）
└── assets/fonts/              Cormorant + EB Garamond（92KB）
```

---

## Do's and Don'ts

**Do**

- 全站字重 400，用換字體建立階層
- 大字行高壓到 1.0-1.1
- 區塊間距 60px 起跳
- hover 用 opacity，過場 0.5s 以上

**Don't**

```css
/* ✗ 這些會破壞安靜感 */
font-weight: 700;                     /* 一個粗體字就毀了 */
box-shadow: 0 2px 8px rgba(0,0,0,.1); /* 完全不用陰影 */
background: #7FA86B;                  /* 綠色加飽和度 */
border-radius: 12px;                  /* 圓角超過 2px */
transition: all .15s;                 /* 太快，變得急躁 */
padding: 24px 0;                      /* 區塊間距太小 */
```

---

## 什麼時候不該用這個風格

- **需要引導行動的頁面** —— 這套系統刻意沒有視覺重點，
  使用者找不到「下一步該點哪」
- **資訊密集的介面** —— 儀表板、後台。留白吃掉太多空間
- **電商結帳流程** —— 描邊按鈕的存在感不夠，轉換率會掉

它適合的是：**讓人停下來看，而不是讓人趕快做完。**

---

## 內頁版面規則（probe-pages 實測）

`probe-pages` 走進 5 個路徑，其中 2 個是真的頁面（`/` 與 `/product/issue-60/`），
另外 3 個是 WordPress 的 API／RSD 端點（`/wp-json`、`/wp-json/oembed/1.0/*`、
`/xmlrpc.php`），**不是設計頁，不列入版面規則**。

### 內頁跟首頁哪裡不一樣

| | `/`（首頁）| `/product/*`（商品內頁）|
|---|---|---|
| 主容器 | 1440px（佔視窗 100%）| 1440px（佔視窗 100%）**相同** |
| 行寬 measure | 775px | 775px **相同** |
| **h1** | **50px × 2 個** | **32px × 1 個** ← 唯一的版面差異 |
| h2 | 50px × 1 | 32px × 1 |
| h3 | 32px × 13 | 32px × 1 |
| 二欄 | **有**（CSS grid，24 欄 × 38px + 14px 邊）| **無** |
| 文字量 | 5767 字元 | 3313 字元 |
| header / nav / footer | 54px(fixed) / 132px(static) / 72px | **完全一致** |
| aside | 無 | 無 |

**兩件事實測出來：**

1. **內頁把最大標題從 50px 砍到 32px。** 首頁的 50px 是封面級的展示標題，
   內頁一律降到跟 h3 同級 —— 這套系統在內頁刻意不讓標題搶戲。
2. **二欄網格只在首頁。** 商品頁的 `twoCol` 是 `null`，整頁單欄。

已寫成 CSS：`styles.css` 的 `.qe-page--inner`
（`--text-display: 32px` + `.qe-grid--2` 退回單欄）、
`.qe-measure-page`（775px）、`.qe-header`（54px fixed）、`.qe-footer`（72px）。
可運行的範例：`examples/product.html`（`<body class="qe-page--inner">`）。

⚠ **只有 1 個內頁樣本**（商品頁）。文章頁的版面**沒有量到**，
不要把這套規則當成「所有內頁」的通則。

---

## 互動元件（probe-interactive 實測）

**已探測，結果實質為空。**

`probe-interactive` 抓到 1 筆，但卷宗自己標了 `looksReal: false`：

```
Dropdown / 導覽面板 ← 觸發器「Open dialog」(header/nav button)
tag div / cls [ SiteNav__col ] / box 328×350 @(730,135)
position static / z-index auto / background transparent
border null / radius 0px / shadow null
保留理由存疑：沒有任何可見樣式；position: static 且與觸發器無 aria-controls 關聯
```

**這是誤判**，而且是 KNOWN-ISSUES #14 記載過的同一筆
（「kinfolk Dropdown 1440×900『無特殊樣式』→ 假的，真的是 `.MiniCart` 抽屜」）。
「無底色、無邊框、無陰影」是這個 bug 的招牌症狀。

### 所以浮層樣式改用原站第一方 CSS

以下數值來自 `captures/kinfolk/styles.css` 的規則本身（**實測 CSS 宣告**，
不是 probe 的元素快照）：

| 選擇器 | 樣式 |
|---|---|
| `.MiniCart` | `fixed` / `right:0` `top:0` / **516px** × 100% / **z-index 50** / 底 `#FFFFFF` / `transform: translateX(516px)` |
| `.MiniCart`（窄視窗）| `width: 100vw` / `translateX(100vw)` |
| `.MiniCart__inner` | 左右內距 **25px**（窄）/ **35px**（寬）|
| `.MiniCart__header` | `padding-top: 25px`、`position: absolute`、`z-index: 3` |
| `.MiniCart--overlay` | `fixed` 滿版 / 底 `#000000` / **`opacity: 0`** / `pointer-events: none` / **z-index 30** |
| `.SiteNav` | `fixed` / **z-index 99** / `clip-path: inset(0 0 100%)` |
| `.SiteNav__background` | 底 **`#F2F2F2`** / `absolute` 滿版 / `transform: translateY(-100%)` |
| `.SiteNav__header` | `padding-top` 20px（窄）/ 30px（寬）|

**這站的浮層語彙**：純色矩形、**零圓角、零陰影**、靠 `transform` 滑入
（不是淡入、不是縮放）。z-index 只有三階：遮罩 30 < 抽屜 50 < 導覽 99。

已寫成 CSS 與元件：`components.css` 第 10 節
（`.qe-drawer` / `.qe-drawer-overlay` / `.qe-navpanel`）＋
`QuietEditorial.Drawer()` / `QuietEditorial.NavPanel()`。

⚠ **`.MiniCart--overlay` 的 `#000000` 是關閉狀態的遮罩（`opacity: 0`），
不是頁面底色。** 它刻意不進色票，只寫在遮罩那條規則裡。
（`effectiveBackground` 實測是 `#FFFFFF`，來源 `main.[ l-Main ]`。）

---

## 響應式斷點（probe-responsive 實測）

### 原站 CSS 宣告的斷點（依規則數排序）

```
max-739px (547 條)   ← 規則最多，是主要的行動斷點
min-1440px (463)     ← 桌機主斷點
min-1024px (158)
max-1023px (127)
min-1600px (111)
min-740px  (87)
min-1920px (34)
min-4068px (30)
```

### 實測會換版的（前後 1px 真的改了東西）

| 斷點 | 實際改變 |
|---|---|
| **1023px** | h1 字級 27.2786px → 36.5379px |
| **1024px** | h1 字級 27.2835px → 36.5517px |
| **1440px** | h1 字級 42.2621px → **50px** |

**三個斷點改的全是 h1 字級，沒有一個改欄數。**
三個視窗寬度的欄數實測都是 2：

| 視窗 | 主容器 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 2（`div.[`）| 25px | 顯示 | **269%** |
| 768px | 100% | 2（`div.[`）| 26.05px | 顯示 | **88%** |
| 1440px | 100% | 2（`div.six-blocks`）| 50px | 顯示 | 0% |

⚠ **390px 與 768px 量到橫向溢出 269% / 88%。**
那是原站首頁的橫向捲動畫廊（`div.six-blocks`）造成的，
`h1` 的實測寬度在 390px 視窗下是 1296px —— 內容本來就比視窗寬。
**這是原站的設計，bundle 沒有複製這個行為**（bundle 的容器一律 `max-width` 內收）。

### bundle 已對齊

`tokens/spacing.css` 的斷點改成 `739 / 740 / 1024 / 1440` 四段，
每段的 `--text-display` 取自實測端點（25 → 27 → 40 → 50）。
**舊版寫的 `768px` 在原站的斷點清單裡根本不存在**，已移除。

⚠ 1024–1439 之間原站是 `calc(px + vw)` 流體變化（36.55 → 42.26），
bundle 用階梯近似，這是**推測**的取捨，不是實測。

---

## 深淺主題（probe-theme 實測）

**已探測，結果為 `dualTheme: false`。**

```
mechanism: { prefersColorScheme: false, attrs: [], classes: [], storageKeys: [] }
單一主題：bg #FFFFFF / ink #000000 / isDark false
topBackgrounds: #FFFFFF, #DBDED5, #FFFFFF, #000000, #F7F7F7
```

**原站沒有深色模式**，也沒有任何切換機制 ——
沒有 `prefers-color-scheme` 查詢、沒有 `data-theme` 屬性、沒有切換用的 class、
沒有 localStorage key。

### 所以 bundle 的深色是「補的」

| | 一般做法 | 這裡的做法 | 為什麼 |
|---|---|---|---|
| 底色 | `#000000` | `#16161A` | 純黑會讓留白變壓迫 —— 這套系統的識別來自「空」，黑底反而顯重 |
| surface | 灰階 | `#23261F` | 保留 `#DBDED5` 那一絲綠調，維持系統識別 |
| panel | 灰階 | `#1A1A1E` | 對應淺色的 `#F2F2F2` 導覽面板 |
| 文字 | `#FFFFFF` | `#EDEDE8` | 略帶暖調，配合綠灰 |

⚠ 這四個值**沒有任何一個來自原站**，全部是補的。
原站的 106 個 CSS 變數（`--wpds-*`）是 WordPress 編輯器的 design system，
不是 kinfolk.com 前台的設計 token，**刻意沒有拿來當深色色票**。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 按鈕 `padding: 10px 20px` | **`9px 30px 7px 30px`**（View Cart 與 Checkout 兩個樣本一致）| 圓整過的估計值，不是量到的。上下不對稱（9/7）是原站真實數字 |
| 2 | 按鈕 `border-radius: var(--radius-sm)`（2px）| 主按鈕 **0px**。2px 只出現在 SubscriberBar 那顆 124×28 小鈕 | 拿全站唯一的 2px 樣本套到所有按鈕上。圓角分佈實測 978 個 0px / 3 個 2px |
| 3 | 按鈕字級用 `--text-small`（13px）| 三個按鈕樣本**全是 15px** | 未區分「按鈕文字」與「介面小字」兩個級距 |
| 4 | 實心按鈕沿用 `opacity .5s` | Checkout 實測 `background-color .4s, color .4s, opacity .4s` | 把「hover 一律用 opacity」這條規則過度推廣。**實心鈕是唯一會換色的元件** |
| 5 | 斷點 `--bp-md: 768px`，`@media (max-width: 768px)` | 原站斷點是 **739 / 740 / 1024 / 1440**，清單裡沒有 768 | 用了通用框架的預設斷點，沒對過 `responsive.json` |
| 6 | 行動版 `--text-display: 32px` | 實測 @390px 是 **25px** | 沒有量，估的 |
| 7 | 導覽面板底色（DESIGN.md 寫 `.SiteNav__background` 是 `#DBDED5`）| 實測 CSS 是 **`#F2F2F2`** | `#DBDED5` 是頁面區塊底色，被誤套到導覽面板上 |
| 8 | 互動元件段落只寫「沒抓到可用資料」| 原站第一方 CSS 有完整的抽屜／遮罩／導覽面板規則，**已寫成 CSS 與元件** | REBUILD-BRIEF D 條：不要只在註解裡寫「可以這樣做」卻不實作 |
| 9 | `--color-ink-dim: #8C8C8C`（淺）/ `#75756F`（深）| 改成 **`#6F6F6F`** / **`#8F8F88`**。舊值白底只有 **3.36**、深底 **3.89**，兩邊都不到 AA 4.5 | `audit-render` 逐節點量對比才抓到（G-6）。這個色**原站 CSS 裡查無字面值**，是 bundle 自己補的，所以直接改成過關的值 |
| 10 | `.qe-tint` 區塊沿用同一組次要文字色 | tint 底 `#DBDED5` 上 `#6E6E6E` 只有 **3.74**。已在 `.qe-tint` 裡改寫成 `#545454`(5.56) / `#5A5A5A`(5.06)，深色模式另寫 `#9A9A94` / `#96968F` | KNOWN-ISSUES #16 的灰階版：**底色換了，文字色就要跟著換**。深淺兩套都要拆，方向相反 |

### 逐項比對後**無矛盾**的項目（查過，沒問題）

- `--color-bg: #FFFFFF` — `effectiveBackground` 實測 `rgb(255,255,255)`，
  來源 `main.[ l-Main ]`。**確認乾淨，不是 `.MiniCart--overlay` 的黑遮罩。**
- `--color-surface: #DBDED5` — `colors.backgrounds` 權重最高的一筆（9,084,996）
- `--color-ink: #000000` — `colors.texts` 權重最高（183）
- `--color-ink-muted: #6E6E6E` — 原站 CSS 出現 4 次
- 全站字重 400 — 字級實測 h1/h2/h3/h4/p/a/li/body **全部 `fontWeight: 400`**
- `shadows: []` — 一個陰影都沒有，確認
- 間距尺標 `5/10/15/20/25/30/40/60/80/110` — 對上 `spacing.common`
  （2×34、15×29、170×13、25×13、20×8、60×7、40×5、30×4、80×4、110×3）
- `--container: 1372px` — `spacing.containerMaxWidth: 1372`
- hover `opacity .5s cubic-bezier(.25,1,.5,1)` — transition 實測第一名（86 次）
- 內文 **15px** — `typography.elements.p.fontSize` 就是 `15px`。
  **照原站寫，沒有改成 16px。** 意見寫在「內文 15px 的適用邊界」那一段
  與 `.qe-longform`（17px）裡，數字本身不動。
- 19 組 keyframes 全部是 WordPress 產物 — 逐一核對名稱
  （`components-*`、`__wp-base-styles-*`、`slide-in/out-*`、`fade-in/out`、`fadeIn`），
  **確認沒有一組屬於 kinfolk 自己的設計**

### ⚠ 沒有動到的值（G-8：先查它在原站有沒有立足點）

- `--color-ink-dim`、`--color-border: #E3E3E3`、
  `--color-surface-2: #F7F7F7` 在原站 CSS 裡**都找不到字面值**
  （`#F7F7F7` 出現在 `colors.backgrounds` 的權重第三名，是實測色；
  另外兩個是 bundle 自己補的灰階）。
  `--color-border` 沒有動（它只當 1px 線，不是文字色，沒有對比問題）；
  `--color-ink-dim` 因為當文字用而且不到 AA，**已改值**（見對照表第 9 列）——
  改它的前提正是「查過原站沒有這個值」，不是誤刪真實 token。
- `--text-xs: 11px` 原站 CSS 只出現 2 次（`13px` 出現 179 次）。
  保留 11px 當 bundle 的最小級距，但已在 token 註解標明來源薄弱。

---

## 已知限制

- 原站字體無公開授權，已改用 OFL 授權的 Cormorant / EB Garamond
- 原站首頁有 three.js 與 canvas 視覺實驗，**未納入**（那不是設計系統的一部分）
- 原站按鈕在 Hero 上是白框白字（對比 1），
  這份 bundle 用黑框版本（對比 21），反白版本另外提供
- 深色模式是補的，原站沒有

### ⚠ 樣本健康度：按鈕 3 個、卡片 1 個（都低於門檻）

`sampleHealth` 兩項都亮警告，**已停下來查過**，結論分兩類：

**按鈕 3 個 —— 真的就這麼多，抓得到的已是全部。**
`rawButtonHints` 是 5，跟抓到的 3 個數量吻合，沒有大量漏抓的跡象。
三個樣本是 `[ SubscriberBar__label ]`、兩個 `<a>`（View Cart / Checkout），
**沒有一個帶第三方特徵**（沒有 `mkto`／`geo-`／`onetrust`／`truste_`／`intercom`）。
`viewport.png` 目視確認：畫面只有 logo、漢堡選單、封面圖、「Buy | Read」兩個文字連結，
**沒有 modal、沒有遮罩、沒有聊天機器人**。
kinfolk 是雜誌站，主要互動就是超連結，這是真實情況不是缺陷。

⚠ 但這代表 **danger / ghost / disabled 這些 variant 完全沒有樣本**。
bundle 只提供描邊 / 反白 / 實心 / bar 四種，都有實測依據；沒有補猜的 variant。

**卡片 1 個 —— 抓不到，因為這站的「卡片」沒有容器樣式。**
唯一樣本是 `[ SubscribePanel ]`（1440×625、黑底、無邊框無圓角無陰影、padding 0），
那是訂閱區塊不是內容卡。首頁的文章卡是「圖片 + 文字」直接排在網格裡，
**沒有背景、沒有邊框、沒有陰影** —— 偵測器要靠這些特徵認卡片，所以認不出來。
`.qe-card` 就是照這個做的（`display: block`，只有 3:4 直式圖片）。

⚠ **1 個樣本不能做全稱推論。** 「這站的卡片都沒有容器」是從
`.qe-card` 的視覺結構＋圓角分佈（978/981 是 0px）推出來的**推測**，
不是 1440×625 那一個樣本量出來的。

### ⚠ `audit-render.mjs` 只跑得到 ui-kit.html

`scripts/audit-render.mjs` 的 `pages` 寫死 `['examples/ui-kit.html',
'examples/home.html']`，但這份 bundle 的第二頁叫 `magazine.html`
（外加新增的 `product.html`）。
**它會對不存在的 `home.html` 回報「lowContrast: none」** ——
那是 Chrome 錯誤頁的結果（`bodyFont` 顯示 `system-ui, PingFang TC`，
不是本 bundle 的 EB Garamond），**不是驗證通過**。

這次改用複本（把 `home.html` 換成 `magazine.html` / `product.html`）各跑一次，
三頁深淺共 6 次全部 `lowContrast: none`。
**腳本本身沒有動**（任務限制不改 `scripts/`），已記進 KNOWN-ISSUES。
