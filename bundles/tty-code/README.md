# TTY Code

> 純黑底、全等寬字、橙色游標——這是一個長得像 vim 的網頁設計系統。
> 用於開發者工具、CLI 產品首頁、技術部落格、API 文件。

拆解自 [terminal.shop](https://api.example.com)（擷取日 2026-08-28）。

> ⚠️ **先讀這一段再往下看：這站只有深色，淺色是補的。**
> `probe-theme` 實測 `dualTheme: false`，原站是純黑底（`#000000`）。
> 本 bundle 的淺色模式是為了完整性補的，不是原站實測值。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>

<script>
  TTYCode.theme.restore();  // 還原使用者主題偏好
  
  document.body.innerHTML = TTYCode.Terminal({
    lines: [
      { type: 'comment', text: '# 歡迎來到終端機' },
      { type: 'command', text: 'npm install tty-code' }
    ],
    showCursor: true
  });
</script>
```

`examples/home.html` 是完整範例，`examples/ui-kit.html` 是所有元件一覽。

---

## 這套系統在做什麼

**它把網頁做得像終端機。**

| 一般網頁 | TTY Code |
|---|---|
| 混合字體（標題無襯線、內文襯線） | **全部等寬**，沒有例外 |
| 圓角按鈕、卡片陰影 | **零圓角、零陰影** |
| 字級階層（h1 大、p 小） | **全部同大小**，用粗細區分 |
| 彩色按鈕、漸層背景 | **黑白灰 + 一個橙色** |
| 滑順的 ease-out 轉場 | **step() 函數**，有數位感 |

### 什麼時候不該用這套

- 想要「溫暖」「親切」「人性化」的感覺
- 目標用戶是非技術人員
- 需要大量圖片和視覺元素
- 想要「現代 SaaS」的感覺（那請用 Emerald Terminal）

---

## ⚠️ 三個容易寫錯的地方

### 1. 不要混入非等寬字型

```css
/* ✗ 這樣寫會破壞所有對齊 */
h1 { font-family: Inter, sans-serif; }

/* ✓ 只能用等寬 */
h1 { font-family: var(--font-mono); }
```

一旦混入比例字型，行號對齊會跑掉，程式碼區塊會歪，整個 terminal 質感就破功了。

### 2. 不要加圓角

```css
/* ✗ 圓角會讓它看起來像 SaaS 後台，不像終端機 */
.card { border-radius: 8px; }

/* ✓ 保持直角 */
.card { border-radius: 0; }
```

如果真的需要圓角（例如徽章），最多 2px。

### 3. 橙色只用一個地方

```css
/* ✗ 到處都用橙色，失去對比 */
h1 { color: var(--color-accent); }
p { color: var(--color-accent); }

/* ✓ 橙色只用於：游標、連結、強調 */
a { color: var(--color-accent); }
.cursor { background: var(--color-accent); }
```

橙色是這套系統的唯一亮色。用得太多會讓它失去意義。

---

## 視覺基礎

### 色彩

**深色模式（原站實測）：**
- 底色：`#000000`（純黑）
- 次級底色：`#151719`（導覽列、輸入框）
- 文字：`#FFFFFF`
- 次要文字：`rgba(229, 242, 255, 0.47)`
- 主色：`#FF5E00`（橙色，用於游標和連結）

**淺色模式（補的，原站沒有）：**
- 底色：`#FAFAFA`
- 次級底色：`#FFFFFF`
- 文字：`#1A1A1A`
- 主色：`#CC4A00`（壓暗的橙色，確保對比達標）

### 字體

**唯一字體：JetBrains Mono**

這套系統只用等寬字型。JetBrains Mono 是 OFL 授權的免費字型，
專為程式碼設計，識別度高。

字型堆疊：
```css
--font-mono: 'JetBrains Mono', ui-monospace, 'SF Mono', 
             'Cascadia Mono', Menlo, Consolas, monospace;
```

### 間距

```
--space-1:  4px
--space-2:  8px
--space-3:  12px
--space-4:  16px
--space-5:  24px
--space-6:  32px
--space-8:  48px
--space-10: 80px（原站實測）
```

容器最大寬：576px（非常窄，像終端機視窗）。

### 動效

**招牌動效：游標閃爍**

```css
@keyframes tc-blink {
  0%, 25%, 100% { opacity: 1; }
  50%, 75% { opacity: 0; }
}
```

用 `step-start` 而不是 `ease`，讓它有數位感。

原站還有 `shake`（錯誤抖動）和 `spin`（載入旋轉），都收錄在 `motion.css`。

---

## 元件

這套系統的元件極少，因為 terminal 介面本來就極簡。

| 元件 | 用途 |
|---|---|
| `Line` | 帶行號的文字行 |
| `Terminal` | 完整終端機介面 |
| `Input` | 輸入框 |
| `Nav` | 導覽列 |
| `Link` | 連結 |
| `Status` | 狀態指示（online/offline） |
| `Prompt` | 命令提示符（$ 或 #） |
| `Code` | 行內程式碼 |

**沒有按鈕**——terminal 介面用連結和 Enter 鍵，不用按鈕。
**沒有卡片**——terminal 介面用邊框字元分隔，不用卡片。

### Line

```js
TTYCode.Line({
  number: 1,
  text: '# 這是註解',
  type: 'comment',  // comment | command | output
  current: false    // 是否高亮當前行
})
```

### Terminal

```js
TTYCode.Terminal({
  lines: [
    { type: 'comment', text: '# 歡迎' },
    { type: 'command', text: 'ssh server.com' },
    { type: 'output', text: 'Connected.' }
  ],
  showCursor: true,
  startLine: 1
})
```

### Nav

```js
TTYCode.Nav({
  brand: 'terminal',
  brandHref: '/',
  links: [
    { text: 'home', href: '/', active: true },
    { text: 'docs', href: '/docs' }
  ]
})
```

### Status

```js
TTYCode.Status({ text: 'Online', type: 'success' })
TTYCode.Status({ text: 'Connecting...', type: 'warning' })
TTYCode.Status({ text: 'Offline', type: 'error' })
```

---

## 主題切換

```js
TTYCode.theme.get()           // 取得當前主題
TTYCode.theme.set('dark')     // 設定主題
TTYCode.theme.toggle()        // 切換深淺
TTYCode.theme.restore()       // 從 localStorage 還原
```

CSS 同時支援手動和自動：

```css
[data-theme="dark"] { ... }
[data-theme="light"] { ... }

@media (prefers-color-scheme: light) {
  :root:not([data-theme="dark"]) { ... }
}
```

---

## 語氣與文案原則

- **像在寫 man page**：簡潔、精確、沒有廢話
- **用程式註解的語氣**：`# 這是說明`，不是「歡迎使用！」
- **錯誤訊息要說怎麼修**：`錯誤：找不到檔案。試試 ls 看看有什麼`
- **不要用 emoji**
- **分寸拿捏**：這是 terminal，不是聊天室

---

## 字型來源與替代

- **JetBrains Mono**：OFL 授權，免費使用，已內嵌
- **來源**：https://github.com/JetBrains/JetBrainsMono
- **替代**：Fira Code、Source Code Pro、Cascadia Code（都是 OFL）

中文會 fallback 到系統等寬字型（PingFang TC 等），不需要額外載入。

---

## 檔案結構

```
tty-code/
├── README.md                   ← 你在讀這個
├── styles.css                  統一入口
├── tokens/
│   ├── fonts.css               JetBrains Mono 定義
│   ├── colors.css              深淺雙主題
│   ├── typography.css          字級與排版
│   ├── spacing.css             間距、容器
│   └── motion.css              閃爍、抖動、旋轉
├── components/
│   ├── components.css          元件樣式
│   └── components.bundle.js    零相依 JS，window.TTYCode
├── examples/
│   ├── ui-kit.html             元件一覽
│   └── home.html               首頁範例
└── assets/fonts/
    └── jetbrains-mono/         內嵌字型
```

---

## Do's and Don'ts

### ✓ Do

```css
/* 全部用等寬 */
* { font-family: var(--font-mono); }

/* 用行號 */
.line { display: flex; }
.line-number { ... }
.line-content { ... }

/* 用橙色強調焦點 */
*:focus-visible { outline: 2px solid var(--color-accent); }
```

### ✗ Don't

```css
/* 不要用比例字型 */
h1 { font-family: Inter; }

/* 不要用圓角 */
.card { border-radius: 16px; }

/* 不要用漸層 */
.hero { background: linear-gradient(...); }

/* 不要到處用橙色 */
h1, h2, h3 { color: var(--color-accent); }
```

---

## 已知限制

- **只有等寬字型**：這是特性，不是限制
- **元件極少**：terminal 介面本來就不需要很多元件
- **淺色模式是補的**：原站沒有，效果不如深色版
- **沒有品牌字型授權問題**：JetBrains Mono 是 OFL

---

## 來源

- **原站**：[terminal.shop](https://api.example.com)
- **擷取日期**：2026-08-28
- **風格分類**：terminal-mono
- **probe-theme 實測**：`dualTheme: false`，只有深色
