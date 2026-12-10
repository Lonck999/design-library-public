# Longform Editorial

> 雜誌式長文排版：全站襯線、20px 內文、紅色是唯一的顏色。
> 用於長文網站、深度報導、個人寫作站，或任何「希望讀者慢下來」的場合。

拆解自 [longreads.com](https://api.example.com)

---

## 這套系統在做什麼

**它假設你是來讀東西的，不是來瀏覽的。**

一般內容網站把「掃描效率」放第一：短段落、小字級、大量卡片、無限捲動。
這套系統反過來——每一個決定都在說「慢下來，這篇值得你花二十分鐘」。

| | 一般內容站 | Longform Editorial |
|---|---|---|
| 內文 | 16px 無襯線 | **20px 襯線** |
| 行高 | 1.5 | **1.6** |
| 行寬 | 滿版或 60rem | **40rem（約 68 字元）** |
| 主色 | 鋪滿介面 | **只用在行動點上** |
| 卡片 | 有邊框有陰影 | **靠留白與細線** |
| 導覽 | 無襯線 | **斜體襯線** |

---

## 語氣與文案原則

這套系統的文案有自己的規矩，跟視覺一樣重要：

- **標題可以長。** 「The Longreads Questionnaire, Featuring Jaya Saxena」——
  不縮寫、不下聳動標。讀者是衝著內容來的，不需要用標題騙點擊
- **署名與導讀是版面的一部分**，不是附加資訊。導讀用斜體，
  跟正文分開但不換字體
- **CTA 要具體。** 「Help Us Fund More Stories」比「Donate」有效，
  它說明了錢會變成什麼
- **不用驚嘆號。** 這套系統的聲音是平穩的

---

## 三個核心數字

```
內文 20px    比一般網站大 25%
行高 1.6     段落之間留得比較鬆
行寬 40rem   約 68 字元
```

⚠ **這三個數字是一組的，不要單獨改其中一個。**

字級放大但行寬不變 → 一行字數變少，節奏變碎。
行寬放寬但字級不變 → 一行超過 80 字元，眼睛回行會找不到位置。

常見的誤改是「為了一屏塞更多內容，把 20px 改回 16px」——
改了之後這套系統就只是「用了襯線字的普通部落格」。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<div class="le-container">
  <article class="le-measure">
    <h1 class="le-h1">標題</h1>
    <p class="le-dek">導讀用斜體襯線</p>
    <div class="le-prose">
      <p>內文自動套用 20px / 1.6 / 40rem。</p>
    </div>
  </article>
</div>

<script>
  LongformEditorial.initMotion();   // 進場淡入
  LongformEditorial.initImages();   // 圖片載入後淡入
  LongformEditorial.theme.restore();
</script>
```

---

## 視覺基礎

### 色彩：紅色是唯一的顏色

| token | 值 | 用途 |
|---|---|---|
| `--color-primary` | `#CC0000`（深色 `#FF6B6B`）| **文字用**：連結、kicker、logo |
| `--color-primary-surface` | `#CC0000`（深色**不變**）| **底色用**：按鈕底 |
| `--color-primary-on-dark` | `#FF6B6B` | 黑底／Hero 上的紅文字 |
| `--color-primary-dark` | `#990000` | 按鈕邊框與 hover |
| `--color-ink` | `#111111` | 主文（對比 18.88） |
| `--color-ink-muted` | `#5A5A5A` | 次要資訊、署名 |
| `--color-bg` | `#FFFFFF` | 頁面底 |
| `--color-surface` | `#F7F7F7` | 淺灰區塊 |
| `--color-hero` | `#000000` | Hero 純黑底 |

⚠ **紅色為什麼要拆三個**：同一個紅不可能同時滿足三個場景。
實測（`audit-render` 逐節點量）：

```
白底上的紅文字     #CC0000 → 5.89 ✓AA
紅底上的白文字     #CC0000 → 5.89 ✓AA
黑底上的紅文字     #CC0000 → 3.57 ✗    ← Hero 的 kicker 踩到
深色提亮後當底色   #FF4444 配白字 → 3.41 ✗  ← 深色按鈕踩到
```

⚠ **不要把紅色拿來當區塊背景。** 它的份量在於稀有。

Hero 用純黑底配白字，那是「這是本期重點」的訊號，**一頁最多一處**。

### 字體：零下載

```
Palatino → Georgia → serif
```

全是系統內建，**載入時間 0ms，不會有字型閃爍**。
這不是妥協——閱讀型網站最怕「文字先用備援字體畫一次、字型載完再跳一次」。

介面元素（按鈕標籤、麵包屑）用 Inter，跟內容區分開。

**中文情境**：Palatino 沒有中文字符，需要中文襯線感的話，
在 `tokens/fonts.css` 的 stack 裡插入 `"Noto Serif TC"`（檔案裡有註解掉的範例）。

### 圓角：最大 6px

實測分佈（546 個樣本）：

```
0px   525 (96%)  區塊、圖片、分隔      ← 骨架層全是方的
4px     8        內容區按鈕            --radius-md
pill    6        標籤                  --radius-full
6px     6        Newspack 帳號彈窗     --radius-lg（不是文章版面）
5px     3        大型 CTA              --radius-cta ← 新增
3px     3        Newspack 方案選擇鈕   （不是文章版面）
2px     1                              --radius-sm
```

⚠ 圓角一大就變成現代 SaaS 介面。印刷感來自方正。

⚠ **5px 是原站真的量到的**（Help Us Fund 360×52、Try it now 123×54），
不是誤差。3px / 6px 屬於 Newspack 帳號介面，**不是文章版面的一部分**。

### 陰影：只有一種

```css
--shadow-overlay: rgba(0,0,0,.1) 0 0 20px 10px;
```

實測 3 次，對應的第一方規則是
`.newspack-lightbox .newspack-popup-wrapper`（`rgba(0,0,0,.1) 0 0 1em .5em`）。

**只用在燈箱與彈出層。內容區塊完全不用陰影**——分層靠留白與細線。

---

## 深色模式

⚠ **原站沒有深色模式**（實測 `probe-theme`：單一主題）。
這是為了 bundle 完整性補的，不是原站行為。

兩個關鍵調整：

| | 淺色 | 深色 | 為什麼 |
|---|---|---|---|
| 紅（文字用）| `#CC0000` | `#FF6B6B` | 原色在 `#121212` 上只有 3.57，提亮到 6.75 ✓AA |
| 紅（底色用）| `#CC0000` | **`#CC0000` 不變** | 提亮後當按鈕底配白字只剩 3.41 ✗AA |
| 邊框 | `#DDDDDD` | `#333333` | 深色模式的邊框要比淺色亮一階才看得見 |

```js
LongformEditorial.theme.toggle();   // 手動切換
LongformEditorial.theme.restore();  // 還原使用者上次的選擇
```

也支援 `prefers-color-scheme` 自動跟隨系統。

---

## 元件

12 個。這套系統的複雜度在排版裡，不在元件裡。

| 元件 | 說明 |
|---|---|
| `Nav` | 斜體襯線導覽 |
| `Button` | 紅底白字／描邊／小尺寸。底色吃 `--color-primary-surface` |
| `Hero` | 純黑底，一頁最多一處。kicker 用 `--color-primary-on-dark` |
| `Card` | 文章卡，無邊框無陰影 |
| `Grid` | 自動填充網格 |
| `Prose` | 內文容器（20px/1.6/40rem） |
| `PullQuote` | 引文，紅色上下線 |
| `Tag` | pill 標籤 |
| `Input` | 輸入框 |
| `Rule` | 分隔線 |
| `Search` | **就地展開**的搜尋（300×42、圓角 0、visibility 切換）|
| `Lightbox` | 燈箱，全站唯一有陰影的元件 |

全部掛在 `window.LongformEditorial`。

---

## 動效

⚠ **閱讀型網站不該有東西在動。**

原站有 29 組 keyframes，但 **27 組是 WordPress／Gutenberg 框架產物**
（`components-modal__*`、`__wp-base-styles-*`）。真正屬於這個設計的只有兩組淡入。

```css
@keyframes le-fade-in { 0% { opacity: 0 } 100% { opacity: 1 } }
```

**只做 opacity，不做位移**——位移會打斷閱讀。

唯一有 `transform` 的地方是按鈕與卡片的 hover（±1-2px），
做出「按得下去」的實體感。

原站有 `prefers-reduced-motion` 支援，這份 bundle 保留了。

### ⚠ 進場動畫的陷阱

`tokens/motion.css` 用的是「預設不掛動畫、JS 確認環境後才啟用」的架構：

```css
/* ✗ 這樣寫，JS 沒跑就整段內容消失 */
.le-fade { animation: le-fade-in .4s ease backwards; animation-play-state: paused; }

/* ✓ 只有 .le-motion-ready 存在時才進入等待狀態 */
.le-motion-ready .le-fade { animation: ...; animation-play-state: paused; }
```

`initMotion()` 還加了 3 秒保險——就算 IntersectionObserver 沒觸發，
內容也一定會顯示。

---

## 響應式

實測原站**只有一個會換版的斷點：600px**（一行欄數 7 → 6，`ul.menu`）。
其餘靠流體排版。詳見下方「響應式斷點（probe-responsive 實測）」。

≤600px 的調整（原站 `max-600` 有 11 條規則）：

```
display 44 → 32px
h1      36 → 28px
body    20 → 18px   ⚠ 只降到 18，不要降到 16
measure 40rem → 100%
主容器   83% → 90%（實測）
```

⚠ 舊版寫的「401px h1 48→64px」在新資料裡**不存在**，已刪除。

---

## 目錄

```
longform-editorial/
├── README.md                        ← 你正在讀的
├── styles.css                       統一入口
├── tokens/
│   ├── fonts.css                    Palatino 家族 + 中文替代方案
│   ├── colors.css                   含深色模式
│   ├── typography.css               三個核心數字
│   ├── spacing.css                  間距、圓角、斷點
│   └── motion.css                   兩組淡入 + 降級
├── components/
│   ├── components.css               12 個元件的樣式
│   └── components.bundle.js         window.LongformEditorial
└── examples/
    ├── ui-kit.html                  全元件展示
    └── article.html                 完整文章頁
```

---

## Do's and Don'ts

**Do**

- 內文維持 20px / 1.6 / 40rem
- 導覽、按鈕、導讀都用斜體襯線
- 紅色一頁最多兩三處
- Hero 黑底一頁最多一處

**Don't**

```css
/* ✗ 這些會讓它變成一般部落格 */
font-family: system-ui;               /* 換掉襯線 = 換掉整個個性 */
font-size: 16px;                      /* 內文縮水，閱讀感消失 */
font-weight: 700;                     /* 襯線用粗體會顯得笨重 */
background: #CC0000;                  /* 紅色鋪大面積 */
box-shadow: 0 2px 8px rgba(0,0,0,.1); /* 內容卡片加陰影 */
border-radius: 12px;                  /* 圓角太大，失去印刷感 */
```

---

## 什麼時候不該用這個風格

- **儀表板、後台管理** —— 襯線字在密集數據裡辨識度差
- **電商列表** —— 這套系統的留白會讓一屏只放得下三四個商品
- **需要快速掃描的介面** —— 它刻意在拖慢你

它適合的是：**一頁只做一件事、而那件事是閱讀。**

---

## 內頁版面規則（probe-pages 實測）

### 🔴 先講最重要的：這一站的 probe-pages **沒有走到任何一篇文章頁**

`probe-pages` 走了 5 個路徑，但只有 `/`（首頁）是設計頁。
另外 4 個全是 WordPress 的 RSS／API 端點：

| 路徑 | 為什麼不算 |
|---|---|
| `/feed` | RSS XML，`parts` 四項全 null、無 measure、無標題 |
| `/comments/*` | 留言 feed，同上 |
| `/wp-json/oembed/1.0/*` | oEmbed JSON |
| `/wp-json` | REST 索引（文字量 242 萬字元，明顯是 JSON dump）|

> **所以：內文頁的版面規則是「未知」，不是「跟首頁一樣」。**
> 下面所有數字都來自首頁，不要拿它推論文章頁。

### 首頁實測

| 項目 | 值 |
|---|---|
| 主容器 | 1440px（佔視窗 **100%**）|
| 行寬 `measure` | **276px** ← 這是**列表欄**的行寬，不是內文的 |
| 標題 | h2 **32px × 20 個**、h3 **24px × 28 個**（**完全沒有 h1**）|
| 二欄 | **無**（`twoCol: null`）|
| 文字量 | 7608 字元 |
| header | 1440×**65**，`position: sticky` |
| nav | 435×38，`position: static`（x=2425，在捲動區內）|
| aside | 475×900，`position: **fixed**` ← 這站有**固定側欄** |
| footer | 1440×**199**，`position: static` |

**兩件值得注意的事：**

1. **首頁完全沒有 h1。** 20 個 h2（32px）扛起整個列表的階層。
   這跟 bundle 原本假設「首頁有 44px display 標題」不同 ——
   那個 display 是 Hero 用的，Hero 在版面上是 `.le-hero`，不是 `<h1>`。
2. **側欄是 `position: fixed` 的 475px。** 不是黏性、不是靜態。
   捲動時它整片不動，主內容從旁邊流過。

已寫成 CSS（`styles.css`）：`.le-header`（sticky 65px）、
`.le-aside`（fixed 475px，≤1168px 退回靜態）、`.le-footer`（min-height 199px）、
`.le-list-measure`（276px）、`.le-with-aside`（主內容讓開 475px）。
`examples/article.html` 的 header 已改用 `.le-header`。

⚠ `.le-list-measure`（276px）與 `--measure`（40rem ≈ 640px）是**兩個不同的東西**：
前者是首頁列表欄，後者是內文行寬。**不要混用。**

---

## 互動元件（probe-interactive 實測）

**已探測，結果實質為空。**

抓到 1 筆，但卷宗自己標了 `looksReal: false`：

```
Tooltip ← 觸發器「Open Search」(aria-expanded)
tag input / cls search-field / 子元素 0
box 300×42 @(1020,52)
position static / z-index auto / opacity 1
background #FFFFFF / border 1px solid #111111 / radius 0px
shadow null / padding 7.2px 50px 7.2px 13.2px
保留理由存疑：position: static 且與觸發器無 aria-controls 關聯
```

**它抓到的其實就是 `input.search-field` 本身，不是浮層。**
分類成「Tooltip」是誤判 —— 但**它量到的樣式是真的**，
因為那確實是搜尋框開啟後的元素。

### ⚠ 以前踩過的兩個坑，這次都確認過了

| KNOWN-ISSUES 記載 | 這次的狀態 |
|---|---|
| #14：「longreads Dropdown 底 `#000000`」→ 假的，是 **cookie 橫幅遮罩** | **已無此問題。** `effectiveBackground` 實測 `rgb(255,255,255)`，來源 `body`。`viewport.png` 目視也沒有 cookie 橫幅 |
| AGENT-LESSONS：`pageInk` 讀不到 text key 被判成 `#CC0000` 紅色 | **未復發。** `colors.texts` 權重最高的是 `rgb(255,255,255)`（50）與 `rgb(17,17,17)`（47），`theme-modes.json` 的 `ink` 是 `#111111`。紅色 `rgb(204,0,0)` 只出現在 `backgrounds`（權重 30508，排第 7），**沒有進 texts** |

### 這站真正的互動語彙：就地展開

以下來自 `captures/longreads/styles.css` 的第一方規則：

| 選擇器 | 樣式 |
|---|---|
| `#search-toggle` | `padding: .25rem 0 0`、`background: initial`、`:hover { opacity: .7 }` |
| `.search-form` | `position: relative` |
| `.search-form input` | `padding-right: 2.5rem`、`width: 100%` |
| `.search-form button` | `position: absolute`、`right: 2px` `top: 2px` `bottom: 2px`、`padding: 0 .5rem` |
| `.newspack-lightbox .newspack-popup-wrapper` | 底 `#FFFFFF`、無邊框、`box-shadow: rgba(0,0,0,.1) 0 0 1em .5em`、`transition: transform .2s ease-in-out` |
| `.wp-lightbox-overlay` | `position: fixed`、100vh、`z-index: 100000`、`visibility: hidden` |

**沒有浮層、沒有遮罩、沒有進場動畫。** 搜尋是就地 `visibility` 切換。
編輯型網站的典型做法：介面不要跟閱讀搶注意力。

已寫成 CSS 與元件：`components.css` 第 10／11 節
（`.le-search` / `.le-lightbox`）＋
`LongformEditorial.Search()` / `LongformEditorial.Lightbox()`，
`examples/ui-kit.html` 有可操作的範例。

---

## 響應式斷點（probe-responsive 實測）

### 原站 CSS 宣告的斷點（依規則數排序）

```
min-782px (276 條)   ← 規則最多，WordPress 主題的主斷點
min-600px (127)
min-1168px (28)
min-744px  (20)
min-960px  (12)
max-781px  (12)
max-600px  (11)
min-1054px (9)
```

### 實測會換版的：只有一個

| 斷點 | 實際改變 |
|---|---|
| **600px** | 一行欄數 7 → 6（`ul.menu`，導覽選單）|

### 三個視窗寬度的實測

| 視窗 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | **90%** | 4（`ul.menu`）| **null** | 隱藏 | 0% |
| 768px | **90%** | 8（`ul.menu`）| **null** | 隱藏 | 0% |
| 1440px | **83%** | 2（`div.site`）| **null** | 隱藏 | 0% |

**三個寬度的 `h1` 全是 `null`** —— 首頁真的沒有 h1。
**三個寬度的溢出都是 0%** —— 這站的 RWD 是乾淨的。

### bundle 已對齊

`tokens/spacing.css` 的斷點改成 `600 / 744 / 782 / 1168`，
並新增 `--container-content`（90% → 83%，對應實測佔比）。

⚠ 舊版寫的 `480 / 768 / 1024 / 1320` **沒有一個在原站的斷點清單裡**，已全部替換。

---

## 深淺主題（probe-theme 實測）

**已探測，結果為 `dualTheme: false`。**

```
mechanism: { prefersColorScheme: false, attrs: [], classes: [], storageKeys: [] }
單一主題：bg #FFFFFF（來源 body）/ ink #111111 / isDark false
topBackgrounds: #000000, #FFFFFF, #000000, #EEEEEE, #3E3E3E
varCount: 267（全部是 Newspack / WordPress 的變數）
```

**原站沒有深色模式**，也沒有任何切換機制。

⚠ `topBackgrounds` 第一名是 `#000000` —— 那是 **Hero 區塊**，不是頁面底色。
`theme-modes.json` 的 `bgFrom` 明確寫著 `body`，底色是 `#FFFFFF`。
**這一條特別重要，因為 AGENT-LESSONS 記載過 `effectiveBackground` 曾誤抓到黑色 hero。
這次的資料是乾淨的。**

### bundle 的深色是補的

| | 淺色 | 深色 | 為什麼 |
|---|---|---|---|
| 底色 | `#FFFFFF` | `#121212` | 不用純黑，純黑配 Hero 的 `#000000` 會分不出層 |
| 紅（文字用）| `#CC0000` | `#FF6B6B` | 原色在 `#121212` 上只有 3.57，提亮到 6.75 ✓AA |
| 紅（底色用）| `#CC0000` | **`#CC0000`（不變）** | 提亮後當按鈕底配白字只剩 3.41 ✗ —— 見下方對照表第 4 列 |
| 邊框 | `#DDDDDD` | `#333333` | 深色模式的邊框要往亮的方向走 |

⚠ 原站的 267 個 CSS 變數是 **Newspack / WordPress 主題**的，
不是 longreads 自己的設計 token，**刻意沒有拿來當深色色票**。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「實測原站在 **401px** 有 h1 字級變化（48px → 64px）」 | 新的 `responsive.json` 的 `effectiveBreakpoints` **只有 600px 一筆**，內容是「一行欄數 7 → 6」。三個快照的 `h1` **全是 `null`** | 舊資料的產物。而且它用「實測」包裝了一個新資料裡不存在的數字（G-7） |
| 2 | 斷點 `480 / 768 / 1024 / 1320`，行動版在 `max-width: 640px` 換版 | 原站是 `600 / 744 / 782 / 960 / 1054 / 1168`。**480 / 640 / 768 / 1024 一個都沒有** | 用了通用框架的預設斷點，沒對過 `responsive.json` |
| 3 | 主容器滿版（`.le-container` 只有 max-width）| 實測佔比 **90%（窄）→ 83%（寬）** | 沒量過。已新增 `--container-content` |
| 4 | 深色模式 `--color-primary: #FF4444`，按鈕底也吃它 | **提亮後當按鈕底配白字只有 3.41 ✗AA**。已拆成 `--color-primary`（文字用，深色 `#FF6B6B`）與 `--color-primary-surface`（底色用，深淺都是 `#CC0000`）| KNOWN-ISSUES 的 🟡 WATCH 條目原文：「深色主題把 accent 調亮後，拿它當按鈕底色會掉到 3.35」。**這份 bundle 就是那條 WATCH 說的「還沒回頭掃過」的其中一份** |
| 5 | Hero 的 kicker 用 `--color-primary`（`#CC0000`）| Hero 是純黑底，`#CC0000` 在上面只有 **3.57 ✗AA**。已改用 `--color-primary-on-dark`（`#FF6B6B`，黑底 7.57 ✓）| 同一個彩色 token 同時當「亮底文字」與「暗底文字」。#16 的第三個面向 |
| 6 | 圓角只列 `0 / 2 / 4 / 6 + pill` | 實測還有 **5px（3 個）與 3px（3 個）**。5px 在最大的兩顆 CTA 上（360×52、123×54）| 漏了兩級。已新增 `--radius-cta: 5px`，3px/6px 標明屬於 Newspack 帳號介面 |
| 7 | `--dur-fast: .15s` | 實測 transition 第一名是 **`color 0.11s ease-in-out`（68 次）**，0.15s 只有 `all`（10 次）與 `background`（4 次）| 估的。已改 `--dur-fast: .11s`，另加 `--dur-hover: .15s` 給按鈕背景 |
| 8 | header / aside / footer 沒有對應的 CSS | 實測 header **sticky 65px**、aside **fixed 475px**、footer **199px** | probe-pages 的產出從未被用進 bundle（REBUILD-BRIEF 的起因）|
| 9 | 互動段落只說「沒抓到可用資料」| 原站第一方 CSS 有完整的就地搜尋與燈箱規則，**已寫成 CSS 與元件** | REBUILD-BRIEF D 條：不要只在註解裡寫「可以這樣做」卻不實作 |

### 逐項比對後**無矛盾**的項目（查過，沒問題）

- `--color-bg: #FFFFFF` — `effectiveBackground` 實測 `rgb(255,255,255)`，
  **來源是 `body`**。⚠ 特別確認過：**不是黑色 hero 區塊**。
  `topBackgrounds` 第一名的 `#000000` 是 Hero，`bgFrom` 明確寫 `body`
- `--color-ink: #111111` — `theme-modes.json` 的 `ink` 就是 `#111111`；
  `colors.texts` 裡 `rgb(17,17,17)` 權重 47（第二名，第一名 `rgb(255,255,255)` 是 Hero 上的白字）。
  ⚠ 特別確認過：**沒有被判成 `#CC0000` 紅色**。紅色只出現在 `backgrounds`，不在 `texts`
- `--color-primary: #CC0000` — 8 個按鈕樣本裡 6 個用它當底色，白底對比 5.89 ✓AA
- `--color-primary-dark: #990000` — 實測按鈕邊框 `1px solid rgb(153,0,0)`
- `--color-hero: #000000` — `topBackgrounds` 第一名，`viewport.png` 目視確認是 Hero 區塊
- `--color-surface: #F7F7F7` — 原站 CSS 出現 3 次（`#f7f7f7`）+ 8 次 rgb 形式
- `--color-surface-2: #EEEEEE` — `topBackgrounds` 第四名
- `--color-border-dark: #3E3E3E` — `topBackgrounds` 第五名，原站 CSS 出現 3 次
- `--color-ink-dim: #767676` — 原站 CSS 出現 3 次
- 內文 **20px / 1.6** — `typography.elements.body` 就是 `20px` / `32px`（= 1.6）。
  `p` 也是 20px / 32px。**照原站寫**
- `--shadow-overlay: rgba(0,0,0,.1) 0 0 20px 10px` — `shadows` 實測 3 次，
  對應的第一方規則是 `.newspack-lightbox .newspack-popup-wrapper`
- `--container: 1320px` — `spacing.containerMaxWidth: 1320`
- 間距基數 4 — 對上 `spacing.common`（5×50、32×35、20×30、10×20、40×18、
  12×17、8×15、24×11、4×9）。⚠ 首位是 **5**（50 次）不是 4，但 4 的倍數
  （32/20/40/12/8/24/4）合計 135 次，基數 4 仍成立
- 30 組 keyframes 大多是 WordPress 產物 — 逐一核對後，
  **`lrFadeIn` 是 longreads 自己的**（`opacity 0→1` + `translateY(8px→0)`），
  其餘 `show-content-image` / `turn-on-visibility` / `lightbox-zoom-*` 等是 Gutenberg 的
- `prefersReducedMotion: true` — 原站確實有支援，bundle 保留

### ⚠ 沒有動到的值（G-8：先查它在原站有沒有立足點）

- `--color-ink-muted: #5A5A5A` 在原站 CSS 裡**查無字面值**（0 次）。
  但它白底對比 6.90 ✓AA、在 `#F7F7F7` 上 6.44 ✓AA，**沒有對比問題**，
  且 `#515151`（出現 1 次）與它很接近。**保留不動**，只在此標明它是補的。
- `--color-primary-dark` 在深色模式原本是 `#CC0000`，這次改成 `#990000`
  （跟淺色一致）——因為底色用的紅已經不再提亮，hover 也就不該再用 `#CC0000`
  （那樣 hover 等於沒變化）。

---

## 已知限制

- 原站沒抓到卡片樣本（文章列表是純連結 + 圖，沒有容器）
- 間距信心 0.56，尺標偏隨性（WordPress 主題的常態）
- 原站用 AOS（Animate On Scroll）做捲動觸發，
  這份 bundle 用 IntersectionObserver 重現，行為近似但不完全相同
- 深色模式是補的，原站沒有

### ⚠ 樣本健康度：按鈕 8 個 ✓、卡片 **0 個**

**按鈕 8 個（≥5，過門檻）—— 但其中 4 個不是文章版面的。**

| 樣本 | cls | 判定 |
|---|---|---|
| Support Us | `a` | ✓ 導覽列 CTA（92×34、`5px 10px`、radius 4）|
| Help Us Fund More Stories | `wp-block-button__link has-primary-background-color` | ✓ 內容區大型 CTA（360×52、`15px`、radius **5**）|
| More features | `wp-block-button__link` | ✓ 內容區次級（131×41、`10px 20px`、radius 4）|
| Try it now | `wp-block-button__link has-white-color` | ✓ 內容區大型 CTA（123×54、radius **5**）|
| Continue with Google | `newspack-ui__button--secondary--google-oauth` | ⚠ **Newspack 帳號彈窗**，不是文章版面 |
| Continue | `newspack-ui__button--primary` | ⚠ 同上（底 `#1E1E1E`、Inter 字體）|
| Select ×2 | `button` | ⚠ Newspack 方案選擇（radius 3、Inter 字體）|

⚠ **後 4 個是 Newspack 帳號系統的介面。**
`thirdPartyExcluded` 是空的 —— 因為 Newspack 是 WordPress.com 官方的新聞出版外掛，
**技術上是第一方**（同網域、同 CSS bundle），排除器不會擋。
但**設計上它不是 longreads 的編輯語彙**：
它用 Inter 無襯線、`font-weight: 600`、圓角 3/6px，
跟文章版面的 Palatino 襯線 + `font-weight: 700` + 圓角 4/5px 完全不同。

> 🔴 **這是 G-7「來源污染」的變形版：不是第三方，但也不是這個站的設計。**
> bundle 的 `.le-btn` 只採用前 4 個（襯線、紅底、radius 4/5），
> 沒有把 Newspack 的 Inter / 6px 圓角寫進 token。

**卡片 0 個 —— 真的沒有，這站的文章列表沒有卡片容器。**
`viewport.png` 目視確認：首頁的 features 區塊是「圖片 + 疊在上面的標題」，
**沒有背景、沒有邊框、沒有陰影、沒有 padding** —— 偵測器要靠這些特徵認卡片。
圓角分佈也佐證：546 個樣本裡 525 個是 0px（96%）。
`.le-card` 就是照這個做的（無邊框無陰影，只有圖片 + 文字）。

⚠ **0 個樣本代表「卡片的樣式」完全沒有實測依據。**
`.le-card` 的 hover 位移（`translateY(-2px)`）是**推測**的，不是量到的。

### ⚠ `audit-render.mjs` 跑不到 article.html

`scripts/audit-render.mjs` 的 `pages` 寫死
`['examples/ui-kit.html', 'examples/home.html']`，
但這份 bundle 的第二頁叫 **`article.html`**。
腳本會對不存在的 `home.html` 印「lowContrast: none」——**那是 Chrome 錯誤頁**。

本次改用複本（`home.html` → `article.html`）跑，兩頁深淺共 4 次，
修完後全部 `lowContrast: none`，`bodyFont` 都是 `Gelasio, ui-serif, serif`。
**腳本本身沒有動**（任務限制不改 `scripts/`），已記進 KNOWN-ISSUES。
