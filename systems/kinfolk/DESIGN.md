---
version: alpha
name: Quiet Editorial
description: 減法美學：四套襯線字撐起整個階層，留白比內容多。
colors:
  primary: "#000000"
  secondary: "#DBDED5"
  tertiary: "#6F6F6F"
  neutral: "#F7F7F7"
  background: "#FFFFFF"
  surface: "#DBDED5"
  text: "#000000"
  textMuted: "#6E6E6E"
  border: "#E3E3E3"
  onPrimary: "#FFFFFF"
typography:
  fontFamilies:
    display: "'Cormorant Garamond', 'Times New Roman', serif"
    body: "'EB Garamond', Georgia, serif"
    ui: "'Inter', system-ui, sans-serif"
  scale:
    display: { size: "50px", lineHeight: "1.04", weight: 400 }
    h1: { size: "40px", lineHeight: "1.1", weight: 400 }
    h2: { size: "32px", lineHeight: "1.19", weight: 400 }
    h3: { size: "24px", lineHeight: "1.25", weight: 400 }
    body: { size: "15px", lineHeight: "1.33", weight: 400 }
    small: { size: "13px", lineHeight: "1.4", weight: 400 }
    body-xs: { size: "11px", lineHeight: "1.4", weight: 400 }
spacing:
  base: 5
  scale: [5, 10, 15, 20, 25, 30, 40, 60, 80, 110]
rounded:
  none: "0px"
  sm: "2px"
  full: "9999px"
---

# Quiet Editorial

拆解自 [kinfolk.com](https://api.example.com)。

## 這套系統在做什麼

**它用「四套襯線字」取代了粗體、顏色、陰影這些強調手段。**

一般網站建立階層靠 `font-weight: 700` 和主色。這套系統**全站字重都是 400**，
沒有一個粗體字。階層完全靠**換字體**與**字級落差**：

| 用途 | 字體 | 字級 |
|---|---|---|
| 大標 | Serif **Display** | 50px |
| 副標 | Serif **Deck** | 32px |
| 內文 | Serif **Text** | 15px |
| 介面 | **Sans** | 13px |

同樣是襯線，Display 的筆畫對比最強（適合大字），
Text 的字腔最開（適合小字閱讀）——這是印刷業「字體家族」的做法，
搬到網頁上就成了這套系統的個性。

⚠ **內文只有 15px**，跟 Longform Editorial 的 20px 完全相反。
因為這裡的內文多是圖說與短介紹，不是長文——**版面主角是留白與影像**。

**如果你要拿它寫長文，把 body 提到 17-18px。**
15px 是原站的數字，忠實記錄在這裡；但那個尺寸只適合短段落，
連續讀三分鐘以上會累。這是這套系統的適用邊界，不是缺陷。

---

## 語氣與文案原則

- **句子要短。** 這套系統的視覺很安靜，長句會破壞節奏
- **不用驚嘆號，不用全大寫喊話**
- **標籤用單字**：「Subscribe」而不是「Subscribe Now For Free」
- **留白是內容的一部分** —— 寧可少寫，不要把空間填滿

---

## 視覺基礎

### 色彩：四個顏色，其中兩個是白

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#FFFFFF` | 頁面底 |
| `--color-surface` | `#DBDED5` | **鼠尾草綠灰**，區塊底色 |
| `--color-ink` | `#000000` | 全部文字（對比 21） |
| `--color-muted` | `#6E6E6E` | 次要資訊（白底 5.10 ✓AA） |
| `--color-dim` | `#6F6F6F` | 標籤、時間（白底 5.02 ✓AA） |

⚠ `--color-dim` 舊值是 `#8C8C8C`，白底對比只有 **3.36**，不到 AA。
`#8C8C8C` **在原站 CSS 裡查無字面值**（G-8：先查有沒有立足點 —— 沒有），
所以直接改成過關的 `#6F6F6F`，不是誤刪真實 token。

⚠ **在 `#DBDED5` 底色的區塊上，這兩個次要色要再壓暗一階**
（`#6E6E6E` 在 tint 上只剩 3.74）：用 `#545454`(5.56) / `#5A5A5A`(5.06)。
這是 KNOWN-ISSUES #16 的灰階版 —— **底色換了，文字色就要跟著換。**

`#DBDED5` 是整套系統唯一有彩度的顏色（HSL 80°, 12%, 85%）。
它**極淡**——跟白底的對比只有 1.36，只夠讓人感覺到「這是另一個區塊」，
不會形成視覺切割。

⚠ **不要提高它的飽和度。** 一旦變成明顯的綠色，整個安靜感就沒了。

### 字體替代方案

原站用自家的 `Kinfolk-Serif-Display/Deck/Text` 與 `Kinfolk-Sans`，
**沒有公開授權**。這份 bundle 用開源字體對應：

| 原站 | 替代 | 為什麼 |
|---|---|---|
| Kinfolk-Serif-Display | **Cormorant Garamond** | 同樣高對比、細筆畫，適合大字 |
| Kinfolk-Serif-Text | **EB Garamond** | x-height 適中，小字仍清晰 |
| Kinfolk-Sans | **Inter** | 中性無襯線，不搶戲 |

### 圓角：只有 0 和 2px

```
0    卡片、圖片、區塊、**按鈕**（實測 978 個）
2px  只有 SubscriberBar 那顆小鈕（實測 3 個）
```

**沒有 4px、沒有 8px。** 圓角在這套系統裡幾乎不存在——
它靠邊界的「有無」而不是「柔和度」來分隔。

⚠ 2px 是全站 981 個圓角樣本裡的 3 個，**不要當成按鈕的預設值**。

### 陰影：完全沒有

原站 `shadows: null`。**一個陰影都沒有。**
分層全靠底色差異（白 vs `#DBDED5`）與間距。

---

## 特徵 CSS

### 四套字體的分工

```css
:root {
  --font-display: 'Cormorant Garamond', 'Times New Roman', serif;
  --font-body:    'EB Garamond', Georgia, serif;
  --font-ui:      'Inter', system-ui, sans-serif;
}

/* ⚠ 全站字重 400，沒有粗體 —— 這是硬規則 */
.qe-display, [data-comp="heading"] {
  font-family: var(--font-display);
  font-size: 50px;
  font-weight: 400;
  line-height: 1.04;               /* 大字行高壓到接近 1 */
  letter-spacing: -0.01em;
}
.qe-deck {
  font-family: var(--font-display);
  font-size: 32px;
  font-weight: 400;
  line-height: 1.19;
}
.qe-text, .qe-prose, [data-comp="panel"] {
  font-family: var(--font-body);
  font-size: 15px;
  font-weight: 400;
  line-height: 1.33;
}
.qe-label, .qe-nav a, [data-comp="nav-link"] {
  font-family: var(--font-ui);
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.08em;          /* 小字拉開字距才讀得清楚 */
  text-transform: uppercase;
}
```

### 大字行高要壓到 1.04

```css
/* ✓ 大字：行距太鬆會散掉 */
.qe-display { font-size: 50px; line-height: 1.04; }

/* ✗ 錯：套用一般的 1.4 會讓標題各行離太遠 */
```

這是這套系統最反直覺的數字。**字級越大，行高比值要越小**——
50px 用 1.04（實際 52px），15px 用 1.33（實際 20px）。

### 按鈕：描邊，不填色

⚠ 以下數值全部來自 `captures/kinfolk/computed.json` 的 3 個按鈕樣本：

| 樣本 | padding | radius | font-size | transition |
|---|---|---|---|---|
| View Cart（描邊）| `9px 30px 7px 30px` | `0px` | 15px | `opacity .5s` |
| Checkout（實心）| `9px 30px 7px 30px` | `0px` | 15px | `background-color/color/opacity .4s` |
| Subscribe Now（bar）| `4px 8px` | `2px` | 15px | `opacity .5s` |

```css
.qe-btn, .btn, [data-comp="button"] {
  display: inline-block;
  background: transparent;
  color: #000000;
  border: 1px solid #000000;
  border-radius: 0;                /* ← 實測 0px，不是 2px */
  padding: 9px 30px 7px 30px;      /* ← 實測值，上下不對稱（9 上 / 7 下）*/
  font-family: var(--font-ui);
  font-size: 15px;                 /* ← 實測，不是 13px */
  font-weight: 400;
  letter-spacing: 0.05em;
  text-decoration: none;
  transition: opacity .5s cubic-bezier(.25, 1, .5, 1);
}
.qe-btn:hover { opacity: .6; }     /* ← hover 只降透明度，不換色 */

/* 深色區塊上的反白版本 */
.qe-btn--invert {
  color: #FFFFFF;
  border-color: #FFFFFF;
}

/* 實心版本：整套系統唯一「會換色」的元件 */
.qe-btn--solid {
  background: #000000;
  color: #FFFFFF;
  transition: background-color .4s ease, color .4s ease, opacity .4s ease;
}

/* bar 上的小型訂閱鈕：全站唯一用到 2px 圓角的地方 */
.qe-btn--bar {
  padding: 4px 8px;
  border-radius: 2px;
  letter-spacing: 0.15px;
}
```

⚠ **主按鈕圓角是 0px。** 全站圓角分佈實測 978 個 `0px` / 3 個 `2px`，
那 3 個 2px 全部來自 SubscriberBar 那顆 124×28 的小鈕。
**不要拿唯一的 2px 樣本套到所有按鈕上。**

⚠ **padding 上下不對稱（9/7）是原站數字，不是筆誤** ——
襯線字視覺重心偏上，上緣多 2px 才看起來置中。

⚠ **hover 用 `opacity` 而不是換色**，過場 `.5s`——比一般網站慢一倍。
急促的互動會破壞這套系統的節奏。
唯一的例外是實心鈕（`.4s` 換底色），那也是實測出來的。

### 區塊分隔：底色，不是線

```css
.qe-section--tint, [data-comp="card"] {
  background: #DBDED5;
  padding: 80px 0;                 /* ← 上下留白 80px 是常態 */
}
.qe-rule {
  border: 0;
  border-top: 1px solid #E3E3E3;   /* 需要線的時候只用 1px 淡灰 */
  margin: 40px 0;
}
```

### 間距尺標偏大

```
5 / 10 / 15 / 20 / 25 / 30 / 40 / 60 / 80 / 110
```

基數是 5（不是常見的 4 或 8）。**區塊間距從 60 起跳**，
80 和 110 是主要的呼吸空間。

---

## 動效

原站 19 組 keyframes **全部是 WordPress 框架產物**，
真正屬於這套設計的只有一個淡入：

```css
@keyframes qe-fade-in {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
.qe-fade { animation: qe-fade-in .8s ease both; }   /* .8s，慢 */
```

⚠ 原站有用 **three.js**（3D 函式庫）與 canvas，那是首頁的視覺實驗，
不是設計系統的一部分——**不要複製**。

⚠ 原站也有 SVG `stroke-dashoffset` 路徑描繪，用在 logo。
手法可複製，但那個 logo 是他們的品牌資產。

---

## Do's and Don'ts

**Do**

- 全站字重 400，用換字體建立階層
- 大字行高壓到 1.0-1.1
- 區塊間距 60px 起跳
- hover 用 opacity，過場 0.5s 以上

**Don't**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會破壞安靜感 */
font-weight: 700;                    /* 一個粗體字就毀了 */
box-shadow: 0 2px 8px rgba(0,0,0,.1);/* 完全不用陰影 */
background: #7FA86B;                 /* 綠色加飽和度 */
border-radius: 12px;                 /* 圓角超過 2px */
transition: all .15s;                /* 太快，變得急躁 */
padding: 24px 0;                     /* 區塊間距太小 */
```

---

## 已知限制

- 原站字體無公開授權，已改用 Cormorant Garamond / EB Garamond
- 按鈕對比 1（白底白框），那是 Hero 上的反白按鈕；
  一般情境用黑框版本，對比 21
- 原站首頁有 three.js 與 canvas，未納入
---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **1023px**
  - h1 字級 27.2786px → 36.5379px
- **1024px**
  - h1 字級 27.2835px → 36.5517px
- **1440px**
  - h1 字級 42.2621px → 50px

一行欄數：390px = 2　768px = 2　1440px = 2

⚠ 三個斷點改的**全是 h1 字級，沒有一個改欄數**。
原站 CSS 宣告的斷點是 `max-739 / min-740 / max-1023 / min-1024 / min-1440
/ min-1600 / min-1920 / min-4068` —— **清單裡沒有 768px**。

⚠ 390px 與 768px 量到橫向溢出 269% / 88%，來自首頁的橫向捲動畫廊
（`div.six-blocks`）。那是原站的設計，不是 bug。

---

## 內頁版面（probe-pages 實測）

`probe-pages` 走了 5 個路徑，其中只有 2 個是真的設計頁：

| | `/`（首頁）| `/product/*`（商品內頁）|
|---|---|---|
| 主容器 | 1440px（100%）| 1440px（100%）**相同** |
| 行寬 measure | 775px | 775px **相同** |
| **h1** | **50px × 2** | **32px × 1** |
| h2 / h3 | 50px×1 / 32px×13 | 32px×1 / 32px×1 |
| 二欄 | **有**（grid，24 欄 × 38px + 14px 邊）| **無** |
| header / nav / footer | 54px(fixed) / 132px(static) / 72px | **完全一致** |
| aside | 無 | 無 |

**內頁跟首頁的唯一版面差異是標題級距與二欄：**
內頁把 h1 從 **50px 降到 32px**，並拿掉二欄網格。
容器寬、行寬、header/nav/footer 全部一樣。

其餘 3 個路徑（`/wp-json`、`/wp-json/oembed/1.0/*`、`/xmlrpc.php`）
是 WordPress 的 API／RSD 端點，不是設計頁，**不列入版面規則**。

⚠ **只有 1 個內頁樣本**（商品頁）。文章頁的版面沒有量到。

---

## 深淺主題（probe-theme 實測）

`dualTheme: false`。
`mechanism` 四項全空：沒有 `prefers-color-scheme` 查詢、沒有 `data-theme` 屬性、
沒有切換 class、沒有 localStorage key。

單一主題實測：bg `#FFFFFF` / ink `#000000` / isDark `false`。

⚠ **原站沒有深色模式。** bundle 的深色是補的，不是拆出來的：
底色 `#16161A`（不用純黑，純黑會讓留白變壓迫）、
surface `#23261F`（保留一絲綠調）、panel `#1A1A1E`、文字 `#EDEDE8`。

⚠ 原站的 106 個 `--wpds-*` CSS 變數是 **WordPress 編輯器**的 design system，
不是 kinfolk.com 前台的設計 token，**刻意沒有拿來當色票**。

---

## 互動元件

⚠ **這站沒抓到可用的互動元件資料，本規格不含下拉／Modal 樣式。**

探測器回報「Dropdown / Popover 1440×900 @y0」，人工複驗後確認是**誤判**：
那是一個 `transparent`、無邊框、無陰影、尺寸剛好等於視窗的**定位殼**，
不是真正的面板。

實際點開 `Open dialog` 後，畫面上真正出現的是：

| 元素 | 樣式 |
|---|---|
| `.MiniCart` | `position: fixed`、`z: 50`、底 `#FFFFFF`、**516×100%**、無圓角無陰影、`transform: translateX(516px)` 收起 |
| `.MiniCart--overlay` | `position: fixed` 滿版、底 `#000000`、**`opacity: 0`**、`pointer-events: none`、`z: 30` |
| `.SiteNav` | `position: fixed`、`z: 99`、`clip-path: inset(0 0 100%)` |
| `.SiteNav__background` | 底 **`#F2F2F2`**、滿版、藏在 `translateY(-100%)` 靠 transform 滑入 |

⚠ **`.SiteNav__background` 是 `#F2F2F2`，不是 `#DBDED5`。**
`#DBDED5` 是頁面區塊的鼠尾草綠灰底，兩者是不同的東西。

⚠ **`.MiniCart--overlay` 的 `#000000` 是關閉狀態的遮罩（`opacity: 0`），
不是頁面底色。** `effectiveBackground` 實測是 `#FFFFFF`（來源 `main.[ l-Main ]`），
這個黑刻意不進色票。

**這站的浮層語彙很單純**：純色矩形、零圓角、零陰影、靠滑動進場。
z-index 只有三階：遮罩 30 < 抽屜 50 < 導覽 99。
要做這套系統的抽屜就照這個做 —— 不要加圓角或陰影，那會破壞它的平面感。

⚠ 數值是 1440×900 視窗量到的，行動版不同。
