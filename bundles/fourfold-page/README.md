# Fourfold Page

> 全站只有**一張具名格線**的版面語言。
> 拆解自 [oddbird.net](https://api.example.com/)，擷取日 2026-09-13。

風格分類：`grid-composed`

---

## 一句話

**元件不決定自己多寬，只宣告自己排在哪兩條線之間。**

版面的四個具名區間是巢狀的：

```
full  ⊃  content  ⊃  wide  ⊃  page
```

`page` 是內文欄（約 30rem），往外每一層各寬一圈，`full` 貼齊視窗兩側。

---

## 為什麼這是一個獨立的風格，而不是「又一個網格」

多數網站的 12 欄網格是這樣用的：

```css
.hero    { grid-column: 1 / 13; }
@media (min-width: 768px) { .hero { grid-column: 2 / 12; } }
.sidebar { grid-column: 9 / 13; }
@media (min-width: 768px) { .sidebar { grid-column: 1 / 13; } }
```

每個元件都要知道「現在有幾欄、我該從第幾欄排到第幾欄」，
而**每個斷點都要重寫一次**。

這套系統是這樣：

```css
.hero    { --column: wide; }
.sidebar { --column: page; }
```

沒有數字，沒有 media query。

🔴 **斷點只做一件事：重新定義欄寬。**
整個 bundle 只有一個斷點（`38rem`），它改的是 `--page-columns` 的內容，
**沒有任何一個元件的落位規則被包在 media query 裡**。

窄視窗時四個具名區間**疊在同一個位置**：

```
[full-start] margin [content-start wide-start page-start]
                    minmax(0, --page)
                    [page-end wide-end content-end] margin [full-end]
```

所以在手機上，宣告 `wide` 的區塊自動跟內文一樣寬 —— 不是因為有人寫了規則，
而是因為 `wide-start` 這條線**恰好就在** `page-start` 的位置。

到了 `38rem` 以上，四層攤開，同一個 `--column: wide` 自動變寬。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```html
<main class="ff-page-grid">
  <div class="ff-block">內文欄（預設）</div>
  <div class="ff-block" style="--column: wide;">寬一圈</div>
  <div class="ff-block" style="--column: full;">
    <!-- 滿版底色 + 內容仍對齊內文欄：裡面再開一次 grid -->
    <div class="ff-page-grid">
      <div style="--column: page;">對齊內文</div>
    </div>
  </div>
</main>
```

### 巢狀對齊（subgrid）

```html
<div class="ff-subgrid" style="--column: content;">
  <p style="grid-column: page;">跟頁面另一端的段落對齊</p>
</div>
```

### JS 元件

```js
el.innerHTML = FourfoldPage.Block({ column: 'wide', content: '…' });
el.innerHTML = FourfoldPage.Button({ label: 'Get in touch', variant: 'cool' });
```

`PageGrid` / `Block` / `Subgrid` / `Button` / `Card` / `Grid` /
`Field` / `Tag` / `Banner` / `Dropdown` / `Rule` / `Flash` / `ThemeToggle`

---

## 設計決定（以及它們的來源）

| 決定 | 來源 | 說明 |
|---|---|---|
| 一個 `--gutter` 推出全部間距 | 原站 `html{}` 實測 | 八個間距 token 全是 `.75rem` 的倍數或分數，沒有一個是另外挑的 |
| 根字級流體 `calc(1.25em + .5vw)` | 原站實測 | 字級全用 rem，所以整套排版一起縮放 |
| 標題無襯線、內文襯線 | 實測 count（襯線 104 / 無襯線 49） | **跟多數網站相反**，這是它讀起來像文章的原因 |
| 兩個對等的彩色 | 實測 HSL | `#94CBDE` 與 `#DE94B9` 色相差 135° 但 S/L 完全相同 —— 沒有主色 |
| 連結 hover 是底線變粗 | 實測 `transition: text-decoration-thickness` | 不是變色。最小但最容易漏掉的識別特徵 |
| 零投影，只有光暈與內描邊 | 實測 `signature.shadows` | 整站沒有一個往下投的黑影 —— 深底上看不見 |
| 斜切角綁 `--double-gutter` | 實測 `--clip-left/right` | 形狀跟間距系統一起縮放 |
| 允許元素歪掉（-3deg / -6deg） | 實測 `[data-block~="rotate"]` | 抵銷嚴謹格線的冷硬感 |
| 按鈕修飾子走屬性值不走 class | 實測 `[data-btn~="…"]` | `data-btn="outline small"` 疊加，每個只覆蓋自己的 `--btn-*` |

---

## 🔴 已知限制與刻意的取捨

### 1. 字型不是原站的字型

原站用 Adobe Typekit 的 **freight-text-pro / freight-sans-pro**
（實測載入 `use.typekit.net/slx1xnq.css`）。那是授權字體，kit 綁在原站網域，
**下載內嵌等於再散布**。

本 bundle 用的是**原站自己寫在 `font-family` 裡的 fallback 堆疊**，
不是我另外挑的替代品：

```
freight-text-pro, Baskerville, Palatino, Cambria, Georgia, serif
                  └────────── 從這裡開始用 ──────────┘
```

⚠ 視覺會有差（Freight 字腔更開）。但**結構關係是對的** ——
內文襯線、標題無襯線、兩者強烈對比。那組對比才是識別度來源，不是 Freight 本身。

見 `.no-webfonts`。

### 2. 淺色模式的兩個彩色不是原站量到的值

原站是**深底優先**的設計，`#94CBDE` / `#DE94B9` 在深底上對比 11.0 / 8.39，
但在淺底上只有 **1.59 / 2.09** —— 完全不可讀。

所以淺色模式用的是同色相、同飽和度、只降明度的版本：

| token | 淺色模式 | 對 `#F1F3F4` 對比 | 來源 |
|---|---|---|---|
| `--action` | `#2C758E` | 4.67 ✓AA | **本 bundle 推導**（保持 H195/S52.9） |
| `--accent` | `#BD3A7C` | 4.65 ✓AA | **本 bundle 推導**（保持 H330/S52.9） |
| `--action`（深色） | `#94CBDE` | 11.0 ✓AAA | 原站實測 |
| `--accent`（深色） | `#DE94B9` | 8.39 ✓AAA | 原站實測 |

🔴 **不偷改原站數字，也不交付不合格的元件** —— 兩組都標明來源。

### 3. `:root` 預設是淺色，跟 capture 抓到的深色相反

capture 抓到 `theme: dark`，因為無頭 Chrome 預設深色偏好。
但 `:root`（沒有任何 `data-theme`）是**使用者第一次打開頁面**的狀態。

這裡 `:root` 寫淺色、`[data-theme="dark"]` 覆蓋深色，
`@media (prefers-color-scheme: dark)` 再接系統偏好 —— **三種狀態各自都通過對比檢查**。

⚠ 這條來自 `KNOWN-ISSUES.md` 2026-09-10：
`audit-render.mjs` 曾經**從不稽核 default 輪**，於是有 bug 的 `:root` 預設值
從頭到尾沒被執行過，工具卻回報全綠。

### 4. 按鈕 token 不是從 capture 的按鈕樣本來的

`sampleHealth` 報「9 個按鈕」，但實際檢查後**8 個是客戶 logo 的 SVG 連結**
（Mozilla / Django / W3C CSS WG …），只有 1 個是真按鈕。
extract 抽到的「按鈕色 `#94CBDE`」其實是那些 logo 的填色，
`draft.json` 的「8 個按鈕文字對比低於 AA」也是在講 logo。

→ 本 bundle 的按鈕一律從原站 `styles.css` 的第一方 `[data-btn]` 規則讀。

🔴 這是 **G-7**（驗證內部一致 ≠ 驗證來源正確）的又一個實例：
那 8 個樣本內部完全自洽、對比也算得出來，**它們只是不是按鈕**。

### 5. 沒有等寬字

原站 `monoStack` 實測是 `null` —— 它整站沒有等寬字。
`tokens/fonts.css` 補了一組 `--font-mono` 給程式碼用，**並標明原站沒有**。

### 6. 間距基數不是 extract 報的 5px

`draft.json` 報「間距基數 5px，信心 0.7，尺標 `[2, 2.55, 5.1, …]`」。
那組怪數字是 rem 換算成 px 的浮點結果，不是設計上的不規則。

本 bundle **照原站的 rem 關係式寫，不照 px 尺標寫**。
見 `KNOWN-ISSUES.md` 2026-09-10「extract.mjs 的間距基數對 rem-based 系統必然失準」。

---

## 什麼時候用它

**適合**：內容型網站、工作室官網、文件站、部落格 ——
任何「段落寬度要舒服、但偶爾需要一張圖或一排卡片衝出去」的場景。

**不適合**：儀表板、資料密集的後台。
這套系統的核心假設是「有一條主要的閱讀欄」，
而儀表板沒有主欄，只有一堆等權重的面板。那種場景請看 `console-grid` 或 `data-dense` 類。

---

## Do's and Don'ts

✅ **Do**
- 用 `--column: page | wide | content | full` 決定落位
- 滿版底色時，內部再開一次 `.ff-page-grid` 讓內容回到內文欄
- 新增間距時從 `--gutter` 推導，不要寫新的 px 值

❌ **Don't**
- **不要寫 `grid-column: 3 / 7`。** 一旦出現數字，這套系統就退化成普通 12 欄網格，跨頁對齊保證會漂掉（`Block()` 元件刻意不接受數字 column）
- **不要為了改版面加 media query。** 要改就改 `--page-columns` 的欄寬，不要改元件的落位
- 不要把 `--action` 與 `--accent` 當成主色／次色 —— 它們是對等的，只是角色不同（可點 vs 值得看）
