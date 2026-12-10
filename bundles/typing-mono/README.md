# Typing Mono

> 極簡打字測試介面——深色底、全等寬字、黃色強調色、游標閃爍動畫。
> 用於開發者工具、CLI 產品、打字練習、編輯器主題、技術部落格。

拆解自 [monkeytype.com](https://api.example.com)（擷取日 2026-09-03）。

> ⚠️ **先讀這一段再往下看：這站只有深色，沒有淺色模式。**
> `probe-theme` 實測 `dualTheme: false`，原站是「Serika Dark」主題。
> 本 bundle 專注深色模式，不提供淺色變體。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>

<script>
  // 打字區示範
  document.body.innerHTML = TypingMono.TypingArea({
    text: 'the quick brown fox jumps over the lazy dog',
    typed: 10,
    errors: [4]  // 第 4 個字打錯
  });
</script>
```

---

## 設計語言

### 核心特徵

| 特徵 | 值 | 說明 |
|------|-----|------|
| 背景色 | `#323437` | 深灰但不全黑，長時間閱讀舒適 |
| 主文字 | `#D1D0C5` | 暖白帶米黃，減少藍光刺眼 |
| 次要文字 | `#9A9CA1` | 用於已打完的字、placeholder（原站 `#646669` 對比僅 2.17，本 bundle 提高至 4.54）|
| 強調色 | `#E2B714` | 金黃色，游標/選中項/active |
| 錯誤色 | `#EF7A85` | 打錯字標紅（原站 `#CA4754` 對比僅 2.70）|
| 字體 | Roboto Mono | 全站等寬，包含 body |
| 圓角 | 8px | 溫和但不圓潤 |

### 這套系統的「味道」

1. **全等寬** — 連 body 都用 monospace，整個介面像終端機
2. **極簡導覽** — 按鈕無背景無邊框，只靠 hover 變色
3. **游標閃爍** — 核心動畫，有平滑漸變和硬切兩種
4. **暖色調** — 不是冷白（`#FFFFFF`），而是暖白（`#D1D0C5`）
5. **錯誤抖動** — 打錯字時元素會水平震動

---

## 元件清單

### Button

無背景的文字按鈕，hover 時變亮：

```html
<button class="tm-btn" data-comp="button">
  ⏱ time
</button>

<!-- 啟用態 -->
<button class="tm-btn tm-btn--active" data-comp="button">
  30
</button>
```

### Tag

小標籤，用於模式選擇、統計：

```html
<span class="tm-tag">english</span>
<span class="tm-tag tm-tag--active">⭐ 27.9k</span>
```

### Panel

深色面板，用於結果、設定：

```html
<div class="tm-panel" data-comp="panel">
  <h3>Test Results</h3>
  <p class="tm-text-dim">You typed 85 WPM with 98% accuracy.</p>
</div>
```

### Input

等寬輸入框：

```html
<input type="text" class="tm-input" data-comp="input" placeholder="Search...">
```

### Caret

閃爍游標，支援兩種風格：

```html
<!-- 平滑漸變（預設） -->
<span class="tm-caret"></span>

<!-- 硬切 -->
<span class="tm-caret tm-caret--hard"></span>
```

### Typing Area

打字區域，核心元件：

```html
<div class="tm-typing-area" data-comp="typing-area">
  <span class="typed">the quick </span>
  <span class="error">brow</span>
  <span>n fox jumps</span>
  <span class="tm-caret"></span>
</div>
```

- `.typed` — 已打對的字，亮色
- `.error` — 打錯的字，紅色
- `.extra` — 多打的字，深紅色

---

## 動畫

原站有 18 組 CSS 動畫，本 bundle 保留核心 6 組：

| 動畫 | 用途 | CSS class |
|------|------|-----------|
| `tm-caret-smooth` | 游標平滑閃爍 | `.tm-caret` |
| `tm-caret-hard` | 游標硬切閃爍 | `.tm-caret--hard` |
| `tm-fade-in` | 淡入 | `.tm-fade-in` |
| `tm-fade-out` | 淡出 | `.tm-fade-out` |
| `tm-shake` | 錯誤抖動 | `.tm-shake` |
| `tm-loader` | 載入條 | `.tm-loader` |

---

## 檔案結構

```
typing-mono/
├── styles.css                  主樣式（import 所有 token）
├── tokens/
│   ├── colors.css              色彩變數
│   ├── typography.css          字體變數與基礎樣式
│   ├── spacing.css             間距與圓角
│   └── animation.css           動畫 keyframes
├── components/
│   └── components.bundle.js    元件函式
├── examples/
│   ├── home.html               首頁示範
│   └── ui-kit.html             元件總覽
└── README.md
```

---

## 原站 CSS 變數對照

| 原站變數 | 本 bundle |
|----------|-----------|
| `--bg-color` | `--tm-bg` |
| `--sub-alt-color` | `--tm-bg-alt` |
| `--text-color` | `--tm-text` |
| `--sub-color` | `--tm-text-dim` |
| `--main-color` | `--tm-accent` |
| `--caret-color` | `--tm-caret` |
| `--error-color` | `--tm-error` |
| `--error-extra-color` | `--tm-error-extra` |

---

## 適用場景

✅ **適合**
- 打字測試 / 速度練習
- CLI 工具文件
- 編輯器 / IDE 主題
- 開發者工具介面
- 技術部落格

❌ **不適合**
- 需要淺色模式的場景
- 非技術受眾的產品
- 豐富配色的行銷頁

---

## 已知限制

1. **無淺色模式** — 原站設計就是純深色
2. **字體載入** — Roboto Mono 需另外載入（或用 Google Fonts）
3. **CJK 支援** — 原站字體堆疊有 Vazirharf（阿拉伯語），CJK 會 fallback

---

## 授權

設計語言擷取自 monkeytype.com，僅供學習參考。
