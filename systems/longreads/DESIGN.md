---
version: alpha
name: Longform Editorial
description: 雜誌式長文排版：全站襯線、20px 內文、紅色是唯一的顏色。
colors:
  primary: "#CC0000"
  secondary: "#990000"
  tertiary: "#3E3E3E"
  neutral: "#EEEEEE"
  background: "#FFFFFF"
  surface: "#F7F7F7"
  text: "#111111"
  textMuted: "#5A5A5A"
  border: "#DDDDDD"
  onPrimary: "#FFFFFF"
typography:
  fontFamilies:
    display: "Palatino, Georgia, 'Times New Roman', serif"
    body: "Palatino, Georgia, 'Times New Roman', serif"
    ui: "Inter, system-ui, sans-serif"
  scale:
    display: { size: "44px", lineHeight: "1.15", weight: 400 }
    h1: { size: "36px", lineHeight: "1.15", weight: 400 }
    h2: { size: "28px", lineHeight: "1.2", weight: 400 }
    h3: { size: "24px", lineHeight: "1.2", weight: 400 }
    body: { size: "20px", lineHeight: "1.6", weight: 400 }
    small: { size: "16px", lineHeight: "1.5", weight: 400 }
    body-xs: { size: "14px", lineHeight: "1.45", weight: 400 }
spacing:
  base: 4
  scale: [4, 8, 12, 20, 24, 32, 40, 64, 96]
rounded:
  none: "0px"
  sm: "2px"
  md: "4px"
  lg: "6px"
  full: "9999px"
---

# Longform Editorial

拆解自 [longreads.com](https://api.example.com)。

## 這套系統在做什麼

**它假設你是來讀東西的，不是來瀏覽的。**

一般內容網站把「掃描效率」放第一：短段落、小字級、大量卡片、無限捲動。
這套系統反過來——**內文 20px、行高 1.6、全站襯線字**，
每一個決定都在說「慢下來，這篇值得你花二十分鐘」。

| 一般內容站 | Longform Editorial |
|---|---|
| 內文 16px 無襯線 | **20px 襯線** |
| 行高 1.5 | **1.6**，段落之間更鬆 |
| 主色鋪滿介面 | 紅色**只用在行動點上** |
| 卡片有陰影分層 | 靠留白與細線 |

---

## 語氣與文案原則

- **標題可以長。** 「The Longreads Questionnaire, Featuring Jaya Saxena」——
  不縮寫、不下聳動標，因為讀者是衝著內容來的
- **署名與導讀是版面的一部分**，不是附加資訊。導讀用斜體，
  跟正文分開但不用另一種字體
- **CTA 要具體**：「Help Us Fund More Stories」比「Donate」有效，
  它說明了錢會變成什麼
- **導覽用斜體襯線**——這是這套系統最容易被忽略的細節，
  換成無襯線立刻變成一般部落格

---

## 視覺基礎

### 色彩

**紅色是唯一的顏色。** 其餘全是黑白灰。

| token | 值 | 用途 |
|---|---|---|
| `--color-primary` | `#CC0000` | **文字用**：連結、kicker、logo（白底 5.89 ✓AA）|
| `--color-primary-surface` | `#CC0000` | **底色用**：按鈕底（配白字 5.89 ✓AA）|
| `--color-primary-on-dark` | `#FF6B6B` | **黑底上的紅文字**（黑底 7.57 ✓AA）|
| `--color-primary-dark` | `#990000` | 按鈕邊框與 hover 態 |
| `--color-ink` | `#111111` | 主文（對比 18.88） |
| `--color-bg` | `#FFFFFF` | 頁面底 |

⚠ **紅色必須拆三個，一個不夠。** 實測：

```
白底上的紅文字     #CC0000 → 5.89 ✓AA
紅底上的白文字     #CC0000 → 5.89 ✓AA
黑底上的紅文字     #CC0000 → 3.57 ✗    ← Hero 的 kicker 會踩到
深色提亮後當底色   #FF4444 配白字 → 3.41 ✗  ← 深色模式的按鈕會踩到
```

**深色模式時：文字用的紅提亮到 `#FF6B6B`，底色用的紅維持 `#CC0000` 不變。**
這是 KNOWN-ISSUES 的 🟡 WATCH 條目（「深色主題把 accent 調亮後，
拿它當按鈕底色會掉到 3.35」）在這份系統上的實例。

⚠ **不要把紅色拿來當區塊背景。** 它的份量在於稀有——
整頁只有一顆紅按鈕時，那顆按鈕才有力量。

Hero 區用純黑底 `#000000` 配白字，那是「這是本期重點」的訊號，
一頁最多一處。

⚠ **`#000000` 是 Hero 區塊，不是頁面底色。**
`effectiveBackground` 實測是 `#FFFFFF`，`bgFrom` 是 `body`。
（`topBackgrounds` 第一名是黑色，那是 Hero 的面積大，不是底色。）

### 字體

Palatino → Georgia → serif。**這個順序有意義**：

- Palatino 字腔開闊、筆畫對比溫和，長時間閱讀不累
- Georgia 是最可靠的網頁襯線 fallback，x-height 較大
- 兩者都是系統內建，**零載入時間**

介面元素（按鈕、標籤）用 Inter，跟內容區分開。

### 字級階層

```
display 44px  ← Hero 標題
h1      36px
h2      28px
h3      24px
body    20px  ← 內文，這是關鍵數字
small   16px
caption 14px
```

**內文 20px 是這套系統的核心決定。** 比一般網站大 25%，
配合 1.6 行高，一行約 65-75 字元——那是印刷排版累積出來的閱讀舒適區。

### 圓角

實測分佈（546 個樣本）：

```
0px   525 (96%)  骨架層：區塊、圖片、分隔  ← 全是方的
4px     8        內容區按鈕
pill    6        標籤
6px     6        Newspack 帳號彈窗（不是文章版面）
5px     3        大型 CTA（Help Us Fund 360×52、Try it now 123×54）
3px     3        Newspack 方案選擇鈕（不是文章版面）
2px     1
```

按鈕用 4px、大型 CTA 用 5px——**幾乎方正但不刺眼**。

⚠ **5px 是原站真的量到的，不是誤差。** 3px / 6px 屬於 Newspack
帳號系統的介面（Inter 字體、`font-weight: 600`），**不是 longreads 的編輯語彙**。

### 陰影

只有一種：`rgba(0,0,0,.1) 0 0 20px 10px`（實測 3 次），
對應的第一方規則是 `.newspack-lightbox .newspack-popup-wrapper`
（`rgba(0,0,0,.1) 0 0 1em .5em`、底 `#FFFFFF`、無邊框、
`transition: transform .2s ease-in-out`）。
內容區塊完全不用陰影。

```css
/* 燈箱／彈出層 —— 全站唯一用陰影的地方 */
.lr-lightbox, .lr-popover, [data-comp="card"], [data-comp="panel"] {
  box-shadow: rgba(0, 0, 0, 0.1) 0px 0px 20px 10px;
}
```

### 互動：位移，不是變色

```css
/* 原站的按鈕與卡片 hover 會實際位移，做出「按得下去」的感覺 */
.lr-btn:hover, .btn:hover, [data-comp="button"]:hover {
  background: #990000;
  transform: translateY(-1px);
}
.lr-btn:active, .btn:active, [data-comp="button"]:active {
  transform: translateY(1px);
}
.lr-card:hover, [data-comp="card"]:hover {
  transform: translateY(-2px);
  transition: transform .15s ease-in-out;
}
```

---

## 特徵 CSS

### 全站襯線，包含導覽

```css
body, .lr-nav a, [data-comp="link"] {
  font-family: Palatino, Georgia, 'Times New Roman', serif;
}
.lr-nav a, [data-comp="nav-link"] {
  font-style: italic;              /* ← 導覽用斜體，這是識別點 */
  font-size: 16px;
  color: #111111;
  text-decoration: none;
}
.lr-nav a:hover { color: #CC0000; }
```

### 內文排版

```css
.lr-prose, [data-comp="panel"] {
  font-family: Palatino, Georgia, serif;
  font-size: 20px;
  line-height: 1.6;
  color: #111111;
  max-width: 40rem;                /* 約 68 字元 */
}
.lr-prose p { margin: 0 0 24px; }
.lr-prose a {
  color: #CC0000;
  text-decoration: underline;
  text-underline-offset: 2px;
  text-decoration-thickness: 1px;
}
.lr-dek, [data-comp="caption"] {
  font-style: italic;              /* 導讀用斜體 */
  font-size: 20px;
  line-height: 1.5;
  color: #3E3E3E;
}
```

### 按鈕：紅底白字，方正

```css
.lr-btn, .btn, [data-comp="button"] {
  display: inline-block;
  background: #CC0000;             /* ⚠ 底色用的紅，深色模式**不提亮** */
  color: #FFFFFF;
  border: 1px solid #990000;
  border-radius: 4px;              /* 大型 CTA 用 5px */
  padding: 12px 24px;
  font-family: Palatino, Georgia, serif;
  font-style: italic;              /* 按鈕也是斜體襯線 */
  font-size: 18px;
  font-weight: 700;
  text-decoration: none;
  transition: background .15s ease-in-out;
}
.lr-btn:hover, .btn:hover, [data-comp="button"]:hover { background: #990000; }

/* 大型 CTA：實測 360×52 / 123×54，padding 15px、radius 5px */
.lr-btn--lg { padding: 15px; border-radius: 5px; font-size: 20px; }
```

⚠ 原站的按鈕內距實測有三種：
`5px 10px`（導覽列 Support Us，92×34）、
`10px 20px`（More features，131×41）、
`15px`（大型 CTA，360×52 與 123×54）。
內容區的 CTA 用 `12px 24px` 是折衷值，介於後兩者之間。

⚠ **不要把 Newspack 帳號彈窗的按鈕當成這套系統的**
（`newspack-ui__button--primary` 等）：它用 Inter 無襯線、
`font-weight: 600`、圓角 3/6px、底色 `#1E1E1E`，
跟文章版面的 Palatino 襯線 + 紅底完全不同。
`thirdPartyExcluded` 是空的，因為 Newspack 技術上是第一方——
**但設計上不是這個站的語彙。**

### Hero：純黑底

```css
.lr-hero, [data-comp="card"] {
  background: #000000;
  color: #FFFFFF;
}
.lr-hero .lr-dek { color: #DDDDDD; }

/* ⚠ 黑底上的紅要提亮 —— #CC0000 在 #000000 上只有 3.57，不到 AA */
.lr-hero .lr-kicker { color: #FF6B6B; }   /* 黑底 7.57 ✓AA */
```

### 動效：29 組動畫，但只有一組屬於這套系統

原站有 29 組 keyframes，**其中 27 組是 WordPress／Gutenberg 框架產物**
（`components-modal__*`、`__wp-base-styles-*`、`components-resizable-box__*`）。

真正屬於這個設計的只有：

```css
/* 內容進場：純淡入，不做位移 —— 閱讀型網站不該有東西在動 */
@keyframes lr-fade-in {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
.lr-fade { animation: lr-fade-in .4s ease both; }

/* 圖片載入後顯示 */
@keyframes lr-show-image {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
```

⚠ **原站用了 AOS（Animate On Scroll）這個 JS 函式庫**做捲動觸發。
拆解器抓不到觸發邏輯，上面是用純 CSS 重現的近似版本。

原站有 `prefers-reduced-motion` 支援，複製時務必保留：

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
}
```

---

## Do's and Don'ts

**Do**

- 內文維持 20px / 1.6，不要為了「塞更多」縮小
- 導覽、按鈕、導讀都用斜體襯線
- 紅色一頁最多兩三處
- 行寬控制在 40rem 以內

**Don't**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會讓它變成一般部落格 */
font-family: system-ui;              /* 換掉襯線 = 換掉整個個性 */
font-size: 16px;                     /* 內文縮水，閱讀感消失 */
background: #CC0000;                 /* 紅色鋪大面積 */
box-shadow: 0 2px 8px rgba(0,0,0,.1);/* 內容卡片加陰影 */
border-radius: 12px;                 /* 圓角太大，失去印刷感 */
```

---

## 已知限制

- 原站沒抓到卡片樣本（文章列表用純連結 + 圖，沒有容器）
- 間距信心 0.56，尺標偏隨性（WordPress 主題的常態）
- 29 組動畫裡 27 組是框架產物，已在上面標明哪些該用
---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **600px**
  - 一行欄數 7 → 6 (ul.menu)

**只有這一個。**

原站 CSS 宣告的斷點（依規則數）：
`min-782(276)` / `min-600(127)` / `min-1168(28)` / `min-744(20)` /
`min-960(12)` / `max-781(12)` / `max-600(11)` / `min-1054(9)`。

三個視窗寬度的實測：

| 視窗 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 90% | 4 (`ul.menu`) | **null** | 隱藏 | 0% |
| 768px | 90% | 8 (`ul.menu`) | **null** | 隱藏 | 0% |
| 1440px | **83%** | 2 (`div.site`) | **null** | 隱藏 | 0% |

⚠ **三個寬度的 h1 全是 `null`** —— 首頁真的沒有 h1（只有 h2×20、h3×28）。

⚠ **舊版寫的「401px h1 48px → 64px」在新資料裡不存在**，已刪除。
那是舊擷取資料的產物，而且被用「實測」兩個字包裝過（G-7）。

⚠ 主容器佔比 90% → 83%，不是滿版。

---

## 內頁版面（probe-pages 實測）

### 🔴 這一站的 probe-pages **沒有走到任何一篇文章頁**

5 個路徑裡只有 `/`（首頁）是設計頁，另外 4 個
（`/feed`、`/comments/*`、`/wp-json`、`/wp-json/oembed/1.0/*`）
是 RSS／API 端點，`parts` 四項全 `null`。

> **文章頁的版面規則是「未知」，不是「跟首頁一樣」。**

### 首頁實測

| 項目 | 值 |
|---|---|
| 主容器 | 1440px（佔視窗 100%）|
| 行寬 `measure` | **276px**（列表欄，不是內文行寬）|
| 標題 | h2 32px×20、h3 24px×28、**無 h1** |
| 二欄 | 無 |
| header | 1440×**65**，`position: sticky` |
| nav | 435×38，`static` |
| aside | 475×900，`position: **fixed**` |
| footer | 1440×**199**，`static` |

```css
.lr-header { position: sticky; top: 0; height: 65px; z-index: 10; }
.lr-aside  { position: fixed; right: 0; top: 65px; width: 475px;
             height: calc(100vh - 65px); overflow-y: auto; }
.lr-footer { min-height: 199px; }
```

⚠ 列表行寬 276px 與內文行寬 40rem 是**兩個不同的東西**，不要混用。

---

## 深淺主題（probe-theme 實測）

`dualTheme: false`。`mechanism` 四項全空。

單一主題實測：bg `#FFFFFF`（`bgFrom: body`）/ ink `#111111` / isDark `false`。

⚠ `topBackgrounds` 第一名是 `#000000`，**那是 Hero 區塊不是底色**。
`bgFrom` 明確寫 `body`。

⚠ 原站的 267 個 CSS 變數是 Newspack / WordPress 主題的，
不是 longreads 自己的設計 token，**刻意沒有拿來當色票**。

⚠ **原站沒有深色模式。** bundle 的深色是補的：
bg `#121212`、文字用的紅 `#FF6B6B`、**底色用的紅維持 `#CC0000`**、
邊框 `#333333`。

---

## 互動元件

⚠ **這站沒抓到可用的互動元件資料，本規格不含下拉樣式。**

探測器回報「Dropdown / Popover 1440×900 底 #000000 z-index 0」，
人工複驗後確認是**誤判** —— 那個滿版純黑層是 cookie 同意橫幅的遮罩，
不是搜尋面板。

實際的搜尋是**就地展開**，不是浮層：

| 元素 | 行為 |
|---|---|
| `[aria-controls="search-menu"]` | 觸發器，切 `aria-expanded` |
| `.header-search-container` | `position: relative`，20×32 的圖示容器 |
| `form.search-form` | 445×42，靠 `visibility` 切換顯示 |
| `input.search-field` | 底 `#FFFFFF`，零圓角零陰影 |

**這站的互動語彙是「就地顯示／隱藏」**，沒有浮層、沒有遮罩、沒有動畫。
編輯型網站的典型做法：介面不要跟閱讀搶注意力。

⚠ **複驗這站要先關掉 cookie 橫幅**，否則點擊會被它攔截，
而且會意外導向 `/?s=`。

⚠ 數值是 1440×900 視窗量到的，行動版不同。
