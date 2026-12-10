# Section Broadsheet

> 長文散文雜誌的排版系統：**整頁色彩由文章分類驅動**、
> 襯線大標行高 1.0、等寬字專供後設資訊、零圓角零陰影。

拆解自 [aeon.co](https://api.example.com)，`capturedAt: 2026-08-31T15:01Z`。
Library `editorial` 分類的第二份，與 `longform-editorial`（Longreads）互補：

| | longform-editorial | **section-broadsheet** |
|---|---|---|
| 站的性質 | 聚合型（多來源選文）| 自製長文雜誌 |
| 版面重心 | 清單優先 | 單篇封面式大圖 |
| 色彩策略 | 固定品牌色 | **依文章分類換整頁的色** |

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = SectionBroadsheet.Button({ label: 'Subscribe' });
```

元件：`Button` `Card` `Meta` `Tag` `Field` `Checkbox` `Nav` `Rule` `Grid` `Section`

範例頁：`examples/home.html`（分類切換示範）、`examples/ui-kit.html`（全元件）

---

## 🔴 核心機制：`--color-section`

把分類 class 掛在 `<main>` 上，**整頁自動換色**：

```html
<header>…</header>
<main class="section-philosophy">…</main>
```

`<header>` 不需要知道分類是什麼 —— 它用 `:has(~ main.section-*)` 反向讀取：

```css
header:has(~ main.section-philosophy) { --color-section: var(--color-aeon-philosophy); }
```

**這是原站的做法，本 bundle 完整保留。** 好處是分類只寫在一個地方，
不必用 JS 同步，也不會出現 header 與內容不一致的狀態。

五個分類色（原站 `:root` 原文，一字未改）：

| 分類 | 色 | 白字對比 |
|---|---|---|
| society | `#9C110D` 磚紅 | 8.40 |
| psychology | `#930B51` 洋紅 | 8.72 |
| philosophy | `#0C796E` 松綠 | 5.28 |
| science | `#035A6D` 藍青 | 7.81 |
| culture | `#C16E15` 赭橙 | **3.81** ⚠ |
| （fallback）| `#9D1D20` 品牌紅 | 7.98 |

> ⚠ **元件裡不准出現十六進位色碼**，一律讀 `var(--color-section)`。
> 寫死顏色的元件掛上 `.section-*` 時不會跟著換，系統就破了。

---

## 這個系統的其他識別特徵

**1. h1 行高剛好 1.0**（實測 72px/72px）
散文標題常兩三行，1.0 讓多行標題緊成一個字塊，與 1.5 的內文形成強烈疏密對比。
改成 1.2 就不是這個站了。斷點只有一個：960px，42px → 72px（階梯式，**不是 clamp**）。

**2. 等寬字有嚴格用途**
實測三組 stack 完全不重疊：襯線 ×29 只給標題、無襯線 ×66 給內文、
**等寬 ×62 只給後設資訊**（分類、字數、日期、MORE 鈕），配 1.2px 字距。
等寬字用到與無襯線幾乎平起平坐，在一般網站很罕見。

**3. 零陰影**
`shadows` 實測是**空陣列**。層次全靠 1px `#CCCCCC` 細線與留白。

**4. 沒有卡片**
capture 卡片樣本 0 個，**已查證是真的**：`<article>` 0 個、`shadow-*` 0 個，
30 個文章連結全是「滿版圖 + 絕對定位的透明 `<a>`」。本 bundle 的 Card 因此無框無底色。

**5. 沒有 sticky 導覽**
`page-patterns` 實測 header 是 `static`。長文站刻意不佔垂直空間。

---

## ⚠ 刻意偏離原站之處

| 項目 | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| culture 上的字色 | 白字，對比 3.81 | 黑字，對比 5.51 | 未達 WCAG AA 4.5:1 |
| 卡片點擊區 | 絕對定位的**空** `<a>` 蓋住整塊 | 標題是真連結 + `::after` 擴大點擊區 | 空連結對螢幕閱讀器是無名連結 |
| `prefers-reduced-motion` | 實測 **false**（沒處理）| 補上 | 可及性 |
| 焦點框 | 未實測到 | `:focus-visible` 2px 分類色外框 | 可及性 |
| 深色模式 | `dualTheme: false`，沒有 | 補一套（五色提亮，色相不變）| Library 慣例 |
| web font | Academica / Atlas Grotesk 等商業字體 | 系統字體，零下載 | 授權不可散布 |

### 字體損失講清楚

Academica 換成 Georgia：**字身變寬、x-height 變大**，72px 大標的行寬會比原站長，
多行標題斷行位置不同。Atlas Grotesk 換成 Helvetica：調性接近但字腔較開。

**版面比例與行高關係可以還原，字體本身不行。** 不要假裝可以。
（這就是本 bundle 有 `.no-webfonts` 標記、`assets/fonts/` 為空的原因 ——
不是漏了，是刻意的。）

---

## ⚠ 擷取器對本站的誤判（已人工更正）

`extract.mjs` 產出的 `draft.json` 寫著 `theme.mode: "dark"`、
`pageBackground: "#930B51"`。**這是錯的。**

根因：Aeon 的 `<body>` 背景是 `rgba(0,0,0,0)`，擷取器的 `effectiveBackground`
退回 `body(fallback)` 拿不到有效色，改用 `colors.backgrounds[0]` ——
那是**分類色區塊**，不是頁面底色。

人工驗證：
1. `computed.json` 的 `colorScheme` 實測是 `light`、`bodyColor` 是 `#000000`
2. 直接對 `viewport.png` 取樣：**#FFFFFF 佔 22.3%**，前八名皆近白或近黑

→ 正確值是 **light / `#FFFFFF`**，本 bundle 採用更正後的值。

> 這是 G-7「內部一致不等於來源正確」的另一種形狀：
> `#930B51` 是原站真實存在的色，**值沒錯，錯的是它被指派的角色**。
> 同 G-8 附註的「A 是錯的 ≠ A 的值是錯的」—— 所以沒有刪掉它，
> 而是把它放回 psychology 分類色的正確位置。

---

## 未重現的部分

原站載入 `three.js` 與 `AOS` 兩個 JS 動畫庫 —— 拆解器抓不到，本 bundle **不重現也不假裝有**。
可完整複製的三組自訂 keyframes（`slideUp`、`reveal`、`progress-bar-stripes`）已收錄於 `styles.css`。
另 4 組（`spin`/`bounce`/`enter`/`exit`）是 Tailwind 內建，不是原站的設計決定，故不收錄。
