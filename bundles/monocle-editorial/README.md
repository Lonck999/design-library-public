# Monocle Editorial

> 全球視野的文人氣質：襯線為主、黃色強調、嚴謹網格、大量留白。
> 用於媒體、生活風格品牌、文化雜誌、評論平台，或任何需要「專業權威感」又要「優雅可親」的場合。

拆解自 [monocle.com](https://api.example.com)（2026-09-03）

---

## 這套系統在做什麼

**它用「字體雙軌」建立權威與親和的平衡。**

| 用途 | 字體 | 特點 |
|---|---|---|
| 標題、文章 | Plantin（襯線） | 老式襯線，傳達傳統與權威 |
| 按鈕、導覽 | Helvetica Neue（無襯線） | 全大寫、粗體、實用主義 |

這不是「內文襯線、UI 無襯線」的通用做法——Monocle 的無襯線**只出現在行動呼籲**（按鈕、分類標籤），而且一律大寫。這讓介面元素從編輯內容中跳出來，卻不破壞整體的書卷氣。

---

## 四條硬規則

```
1. 標題字重永遠 400        粗體只給按鈕，標題靠字級分層
2. 按鈕全大寫              大小寫混用的按鈕會顯得軟弱
3. 只有一個強調色          金黃 #FFC500，沒有次要彩色
4. 邊框極細或沒有          視覺分隔靠留白，不靠線
```

原站實測 `radii: [0, 1, 8]`——**按鈕直角、頭像藥丸**，中間幾乎沒有。

---

## 語氣與文案原則

- **句子要有觀點。** Monocle 不是中立媒體，它有態度
- **標籤用短名詞**：「AFFAIRS」「DESIGN」「CULTURE」
- **數字不要縮寫**：「3 min read」而不是「3m」
- **不用 emoji、不用感嘆號**——靠內容本身的力量

**分寸拿捏：權威但不傲慢，像在跟見過世面的讀者對話。**

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<div class="me-container">
  <header class="me-header">
    <span class="me-label">AFFAIRS</span>
    <h1 class="me-display">全球化時代的城市競爭力</h1>
  </header>
  <article class="me-prose">
    <p>內文段落…</p>
  </article>
</div>

<script>
  MonocleEditorial.theme.restore();
</script>
```

---

## 視覺基礎

### 色彩：黑白金三色系統

| token | 淺色 | 深色 | 用途 |
|---|---|---|---|
| `--color-bg` | `#FFFFFF` | `#1A1A1A` | 頁面底 |
| `--color-surface` | `#2A2929` | `#2A2929` | 深色區塊（Radio 面板） |
| `--color-ink` | `#000000` | `#FFFFFF` | 主要文字 |
| `--color-ink-muted` | `#6E6E6E` | `#A0A0A0` | 次要文字、時間戳記 |
| `--color-accent` | `#FFC500` | `#FFC500` | 按鈕、連結 hover |
| `--color-accent-surface` | `#FFC500` | `#D4A300` | 按鈕底色（深色模式壓暗避免刺眼） |
| `--color-border` | `#000000` | `#333333` | 細線分隔（1px） |

⚠ 原站沒有深色模式（實測 `prefersColorScheme: false`）。
這套是為了 bundle 完整性補的，不是原站行為。
深色底用 `#1A1A1A` 而非純黑，保留一點雜誌紙張的溫度。

### 字體

| 變數 | 字體堆疊 | 用途 |
|---|---|---|
| `--font-serif` | Plantin, "Book Antiqua", Georgia, serif | 標題、內文 |
| `--font-sans` | "Helvetica Neue", Helvetica, Arial, sans-serif | 按鈕、標籤 |

⚠ Plantin 是商業字體。bundle 內嵌開源替代品 **Crimson Pro**，
視覺特性接近（老式襯線、x-height 適中）。原站用戶若有授權可自行替換。

### 字級階層

| token | 桌面 | 手機 | 用途 |
|---|---|---|---|
| `--text-display` | 32px / 1.5 | 28px / 1.4 | 頁面大標 |
| `--text-headline` | 20px / 1.25 | 18px / 1.3 | 文章標題 |
| `--text-body` | 18px / 1.44 | 16px / 1.5 | 內文 |
| `--text-small` | 13px / 1.5 | 12px / 1.5 | 標籤、時間、按鈕 |
| `--text-caption` | 11px / 1.4 | 11px / 1.4 | 圖說 |

### 間距尺標

以 4px 為基數：`4 / 8 / 12 / 16 / 24 / 32 / 40 / 80`

```css
--space-xs:  4px;
--space-sm:  8px;
--space-md:  16px;
--space-lg:  24px;
--space-xl:  40px;
--space-2xl: 80px;
```

### 圓角

```css
--radius-none: 0px;    /* 按鈕、卡片 */
--radius-sm:   1px;    /* 輸入框 */
--radius-md:   8px;    /* 圖片 */
--radius-pill: 9999px; /* 頭像、標籤藥丸 */
```

---

## 圖示系統

Monocle 使用自訂 SVG 圖示，風格細線、實心、幾何。
bundle 不含圖示檔——建議搭配 [Phosphor Icons](https://api.example.com)（thin 或 light 粗細）。

---

## 字型來源與替代

| 原站字型 | 授權 | bundle 替代 | 替代來源 |
|---|---|---|---|
| Plantin | 商業（Monotype） | Crimson Pro | Google Fonts (OFL) |
| Helvetica Neue | 系統字型 | 系統字型 | — |

如需完全還原原站視覺，購買 Plantin 授權後替換 `assets/fonts/` 內的 woff2。

---

## 目錄索引

```
monocle-editorial/
├── README.md                 本文件
├── styles.css                統一入口（import 順序固定）
├── tokens/
│   ├── fonts.css             @font-face
│   ├── colors.css            色彩變數（含深色模式）
│   ├── typography.css        字級階層
│   ├── spacing.css           間距尺標
│   └── motion.css            動畫 timing
├── components/
│   ├── components.css        元件樣式
│   └── components.bundle.js  元件 JS（UMD）
├── examples/
│   ├── ui-kit.html           元件展示板
│   └── article.html          文章頁範例
└── assets/fonts/             Crimson Pro woff2
```

---

## 元件清單

| 元件 | 函式 | 說明 |
|---|---|---|
| **Button** | `MonocleEditorial.Button(opt)` | 主要按鈕（黃底黑字）、次要（透明框線） |
| **Label** | `MonocleEditorial.Label(opt)` | 分類標籤（全大寫、襯線） |
| **Tag** | `MonocleEditorial.Tag(opt)` | 藥丸標籤（黃底、小字） |
| **Card** | `MonocleEditorial.Card(opt)` | 文章卡片（圖 + 標題 + 摘要） |
| **Avatar** | `MonocleEditorial.Avatar(opt)` | 作者頭像（圓形） |
| **Byline** | `MonocleEditorial.Byline(opt)` | 作者署名（頭像 + 名字 + 閱讀時間） |

### Button

```js
MonocleEditorial.Button({
  text: 'SUBSCRIBE',
  variant: 'primary',   // 'primary' | 'secondary' | 'ghost'
  href: '/subscribe'    // 有 href 算繪成 <a>，沒有則 <button>
});
```

### Card

```js
MonocleEditorial.Card({
  image: 'cover.jpg',
  label: 'DESIGN',
  title: '米蘭家具展的五個趨勢',
  excerpt: '從永續材料到模組化系統...',
  href: '/article/...',
  meta: '5 min read'
});
```

---

## Do's and Don'ts

### ✓ Do

```css
/* 標題用襯線、字重 400 */
.me-display {
  font-family: var(--font-serif);
  font-weight: 400;
  font-size: var(--text-display);
}

/* 按鈕用無襯線、全大寫 */
.me-btn {
  font-family: var(--font-sans);
  text-transform: uppercase;
  font-weight: 700;
}
```

### ✗ Don't

```css
/* ✗ 不要把標題加粗——破壞安靜感 */
.me-display { font-weight: 700; }

/* ✗ 不要給按鈕加圓角——這套系統是直角的 */
.me-btn { border-radius: 8px; }

/* ✗ 不要用彩色漸層——只有純色 */
.me-btn { background: linear-gradient(...); }
```

---

## 來源

- **原站**：[monocle.com](https://api.example.com)
- **擷取日期**：2026-09-03
- **風格分類**：japanese-minimal
- **擷取筆記**：全球生活風格雜誌，細緻排版、大量留白、淡色系、細線條

---

## 驗證結果

| 檢查項 | 結果 |
|---|---|
| 色彩對比 AA | ✓（ink/bg 21:1） |
| 字型內嵌 | ✓（Crimson Pro woff2） |
| 深色模式 | ✓（補的，非原站） |
| 行動版字級 | ✓ |
| reduced-motion | ✓ |
| focus-visible | ✓ |
