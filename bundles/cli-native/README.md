# CLI Native

> 終端機介面語言：全等寬、純黑底、硬邊、行號與游標列。
> 用於開發者工具、CLI 產品官網、技術文件，或任何客群是工程師的介面。

---

## 這套系統在做什麼

**它不是「看起來像終端機」，它就是把網頁當成終端機在用。**

原站**首頁**實測整頁只有 **93 個元素、0 個按鈕、0 張卡片**——這不是資料缺漏，是這個風格的本質。
（2026-08-28 用修好的擷取器重抓後複驗，三個數字都沒有變。查證過程見「已知限制」。）
畫面上只有：分頁標籤、行號、文字、一條橘色游標列。

| 一般網站 | CLI Native |
|---|---|
| 按鈕引導操作 | **指令就是操作**（`ssh terminal.shop`） |
| 卡片分區塊 | 行號分行 |
| 圓角柔化 | 全站 `0` |
| 比例字體 | **全等寬，包括標題** |
| hover 變色 | `brightness(0.95)` 壓暗 |

---

## ⚠️ 用之前先確認客群

**這個風格假設使用者看得懂終端機。**

`terminal.shop` 的首頁就是要你跑 `ssh terminal.shop` 才能買咖啡——這個設計本身是一種篩選：
看不懂的人不是它的客群。

如果你的使用者不是工程師，這個風格會變成純粹的裝飾，而且會讓人不知道該點哪裡。

---

## 語氣與文案原則

**寫得像 commit message 和註解。**

- **全小寫**。`ssh terminal.shop`、`no account needed`——標題也不要大寫開頭。
- **用註解語法帶入說明**。`# order whole bean coffee without leaving your shell`
  這比「立即訂購優質咖啡」有效得多。
- **不要驚嘆號、不要行銷詞**。這個風格的語氣是「陳述」不是「推銷」。
- **指令要能真的複製貼上**。假的指令會立刻穿幫。
- **錯誤訊息用終端機格式**：`error: connection refused (port 22)`
  而不是「哎呀，連線出了點問題！」
- **狀態用方括號**：`[in stock]` `[sold out]` `[v1.0.0]`

分寸拿捏：**像在讀一份 README，不像在逛一個網站。**

---

## 視覺基礎

### 色彩

**純黑底 `#000000`，不是深灰。** 用 `#1A1A1A` 會立刻失去終端機感。

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#000000` | 頁面底 |
| `--color-surface` | `#151719` | 分頁列、面板（僅比底色亮一點點） |
| `--color-ink` | `#E5F2FF` | 主文字，帶極淡藍調的白（不是純白） |
| `--color-ink-bright` | `#FFFFFF` | 強調：當前分頁、重點指令 |
| `--color-cursor` | `#FF5E00` | **整站唯一的彩色**（原站 `.text-orange` 實測） |

⚠ **次要文字用「不透明度」而不是換一個更暗的顏色。**

```css
--color-ink-dim:    rgba(229, 242, 255, 0.47);
--color-ink-dimmer: rgba(229, 242, 255, 0.28);
```

這是終端機配色的慣例——終端機只有一組前景色，層級靠 dim/bright 屬性表現，不是靠色階。

### 字體

**全站等寬，包括標題和導覽。這是不可協商的。**

等寬字在這個風格裡不是「程式碼用的字體」，而是**唯一的字體**。
只要有一個標題用了比例字體，整個終端機的錯覺就破了。

原站用 Geist Mono。選它的理由：字腔開闊（純黑底上細字容易糊）、`0` 有斜線、`1` 有底座
（指令裡的字元不能有歧義）。

### 字級：首頁極度扁平，內頁不是

原站**首頁** h1 和 body **都是 16px**。

終端機沒有「標題字級」的概念——所有文字都是同一個大小，層級靠**字重、亮度、縮排**表現。
本 bundle 只在 h1 給了微幅放大（20px），因為網頁還是需要一點視覺錨點。

⚠ **但這只對首頁成立。** probe-pages 實測 `/cron` 內頁的 h1 是 **80px**，
整整 5 倍。同一個站裡有兩套版面規則：首頁是「終端機畫面」，
`/cron` 是「產品登陸頁」。內頁 hero 請用 `--text-display` / `.ds-display`。

### 圓角

**全站 `0`。** 實測原站 radii 只有一個值、27 個樣本。

終端機沒有圓角，這是最容易辨識也最容易破功的一點。

### 陰影

**沒有陰影。** 層次靠「亮度差」和「行號欄」建立。

面板 `#151719` 只比底色 `#000000` 亮一點點——這就是全部的層次。

### 動態規則

原站只有一個互動效果：

```css
.cli-tab:active { filter: brightness(0.95); }
```

**沒有 transition、沒有位移、沒有淡入。** 終端機的反應是瞬間的。

唯一的動畫是閃爍游標，而且用 `steps(1)` 而非 `ease`——終端機的游標是硬切，不是漸變。

---

## 圖示系統

**不要用圖示庫。用 ASCII 字元。**

| 用途 | 字元 |
|---|---|
| 提示符號 | `$` `>` `#` |
| 導向 | `→` `←` `↑` `↓` |
| 樹狀結構 | `├─` `└─` `│` |
| 分隔線 | `─` 重複（見 `.cli-rule`） |
| 狀態 | `[ok]` `[fail]` `[warn]` |

⚠ **不要用 emoji。** emoji 是彩色的、圓潤的、有漸層的——三件事都跟這個風格衝突。

需要真正的圖示時（例如社群連結），用 1px 線寬的單色 SVG，尺寸對齊字元格（16px）。

---

## 字型來源與替代說明

**Geist Mono** — 已內嵌本地（`assets/fonts/geist-mono/`，6 個 woff2、約 69KB）

- 授權：SIL Open Font License，可商用
- 來源：https://fonts.google.com/specimen/Geist+Mono
- ⚠ **不是 CDN 載入**。`tokens/fonts.css` 用本地 `@font-face`，
  `verify-fonts.mjs` 實測「沒有任何外部字型請求、沒有 404、Geist Mono 真的載入」。

**原站的字型宣告有個陷阱**（`captures/terminal-shop/styles.css` 實測）：

```css
@font-face { font-family: geist; src: url("/fonts/geist-mono-latin.woff2") ... }
@font-face { font-family: geist-fallback; src: local("Courier New"); ... }
.font-mono { font-family: geist, geist-fallback, ui-sans-serif, system-ui, sans-serif, ...; }
```

字族名叫 `geist`（不帶 Mono）、`.font-mono` 的 fallback 鏈裡寫的是
`ui-sans-serif, system-ui, sans-serif` —— **看起來像 sans-serif 的堆疊**。
但實際載入的檔案是 `geist-mono-latin.woff2`，而且 fallback 是
`local("Courier New")` 這支等寬字。

> ⚠ **不要照抄原站的 font-family 字串。** 照抄的話字型沒載到時會 fallback
> 到比例字體，整個終端機的錯覺當場破掉。本 bundle 的 fallback 鏈
> 一律只列等寬字。

**替代順序**（都是系統內建或已內嵌，零外部載入）：

```
Geist Mono → ui-monospace (SF Mono / Cascadia Mono)
→ Roboto Mono（已內嵌）→ monospace
```

### ⚠ 中英混排問題

等寬字的字寬固定，但中文是全形（等於兩個英文字寬）。理論上能對齊，
實際上不同字體的中文字寬比例會有微差，長篇中英混排仍會逐漸偏移。

建議：

- 指令、程式碼、表格 → 純英文
- 中文說明 → 獨立成段，不要插在指令中間
- 需要對齊的中文表格 → 用 CSS grid，不要靠空格對齊

---

## 目錄索引

```
cli-native/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口
├── tokens/
│   ├── colors.css                   純黑底 + opacity 文字階層 + 游標橘
│   ├── fonts.css                    Geist Mono（唯一字體）與中英混排說明
│   ├── typography.css               扁平字級 + 註解/提示符號樣式
│   └── spacing.css                  8px 基數、圓角 0、ASCII 分隔線
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.CLINative）
└── examples/
    ├── ui-kit.html                  所有元件的展示板
    └── home.html                    範例頁：CLI 產品首頁
```

字型檔在 `assets/fonts/`（Geist Mono 6 檔、Roboto Mono 6 檔），
**沒有任何外部 CDN 請求**。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = CLINative.Command({ text: 'ssh terminal.shop' });

// 啟用複製按鈕（整頁事件委派，呼叫一次即可）
CLINative.bindInteractions();
```

### 元件清單

| 元件 | 說明 |
|---|---|
| `Line` / `Lines` | **行號欄**，招牌元件。行號 `user-select: none` |
| `Panel` | 面板。`outlined` 只有邊框 / `cursor` 左邊一條橘線 |
| `Tabs` | 分頁標籤（原站的導覽） |
| `Button` | 預設 / `primary` 橘底 / `ghost` 前面加 `>` |
| `Command` | **可複製指令列**，`$` 不會被複製走 |
| `Tag` | 方括號包起來 `[draft]`，不是圓角膠囊 |
| `Input` / `Field` | label 前面自動加 `#` |
| `Breadcrumb` | 路徑語法 `~/shop/coffee` |
| `CodeBlock` | 含語法高亮 |
| `Output` | **指令輸出**，終端機專屬元件 |
| `Caret` | 閃爍游標，`steps(1)` 硬切 |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 全站等寬字，標題也是
- 純黑底 `#000000`
- 圓角一律 0
- 次要文字用 `opacity` 而非換色
- 指令要真的能執行
- 行號和 `$` 符號加 `user-select: none`

**Don't**

```css
/* ✗ 這些會立刻讓它不像終端機 */
font-family: system-ui;        /* 標題用比例字體 */
border-radius: 4px;
box-shadow: 0 4px 12px rgba(0,0,0,.3);
background: #1A1A1A;           /* 底色不是純黑 */
transition: all .3s ease;      /* 終端機沒有過場動畫 */
```

- **不要加漸層或發光效果**（那是 dark-tech，不是 terminal）
- 不要用 emoji
- 不要把指令做成按鈕——指令就該是可複製的文字
- 不要為了湊數加圓角卡片

---

## 內頁版面規則（probe-pages 實測）

掃了 4 個頁面（`origin: https://api.example.com/`）。
**這一站的內頁跟首頁不是同一套版面規則，差距非常大。**

| 頁面 | 主容器寬 | 行寬 measure | 標題 | 文字量 |
|---|---|---|---|---|
| `/` | **576px（40%）** | null | h1 **16px** ×1 | 287 |
| `/cron` | **1440px（100%）** | undefined | h1 **80px** ×1 | 977 |
| `/api` | **1440px（100%）** | **576** | h1 16px ×1、h2 16px ×10、h3 16px ×**373** | 25338 |
| `/about` | **576px（40%）** | null | h1 16px ×1、h2 ×2、h3 ×1 | 197 |

**三件跟首頁不一樣的事：**

1. **h1 從 16px 跳到 80px。** 首頁與 `/about` 的 h1 是 16px（跟內文同級，
   終端機沒有標題字級的概念），但 `/cron` 的 h1 是 **80px**，整整 5 倍。
   → 這是「終端機畫面」與「產品登陸頁」兩種版面在同一個站裡並存。
   已補成 `--text-display: 5rem` / `.ds-display`（見 `tokens/typography.css`）。
2. **容器寬度不是固定的。** 首頁與 `/about` 是 576px（視窗的 40%），
   `/cron` 與 `/api` 撐滿 1440px（100%）。
   → 用 `.ds-container--narrow`（576px）當內容頁預設，
     hero／文件頁再切回 `.ds-container`。
3. **`/api` 是文件頁，行寬 measure 量到 576。** 373 個 h3 是 API 端點清單，
   內文欄仍收在 576px —— 也就是說**長文件也維持首頁的行寬**，只是外框放寬。
   本 bundle 的 `--measure: 80ch` 是終端機慣例，不是原站值；
   要完全對齊原站請用 `--measure-narrow: 36rem`（= 576px）。

四頁的 header 一律 40px、nav 39px `static`（**不是 sticky**），
`aside` 與 `footer` **四頁全部沒有**。

> ⚠ **推測（非實測）**：`/api` 的 373 個 h3 幾乎確定是自動產生的端點清單，
> 但 probe 只給了標題數量與字級，沒有給文字內容，所以這是推論不是實測。

---

## 互動元件（probe-interactive 實測）

**已探測，結果為空 —— 抓到 0 個互動元件。**

卷宗 `note` 原文：

> 已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）

這是**有效結果，不是資料缺漏**（AGENT-LESSONS G-9）。全頁只有 93 個元素，
沒有 `aria-haspopup` / `aria-expanded` / `aria-controls`，
也沒有 dropdown / accordion / modal 類的 class 名稱。
新版 probe 已含全頁捲動、多層互動、hover 觸發、移除覆蓋層四項強化，
在這一站仍然是 0。

**唯一量到的互動狀態**是 capture 的 `interactionStates`（1 筆）：

```
.group/nav-item:active .group-active/nav-item:brightness-[0.95]
  → filter: brightness(0.95)
```

也就是**分頁標籤按下去時整體壓暗 5%**，沒有 hover 態、沒有 transition
（`transition 實測: []`，0 筆）、沒有陰影（`陰影: []`，0 筆）、
沒有 z-index 浮層。

因此本 bundle 的 `--press-filter: brightness(0.95)` 是原站實測值，
而元件庫裡的下拉、Modal、Tooltip **一個都沒有** —— 這是刻意的。

---

## 響應式斷點（probe-responsive 實測）

**CSS 宣告了 4 個斷點，但實測會換版的是 0 個。**

| | 值 |
|---|---|
| CSS 宣告（依規則數） | `min-768px`(26)、`min-640px`(23)、`min-1280px`(10)、`min-1024px`(8) |
| **實測會換版**（前後 1px 真的改了東西） | **（無）** —— `effectiveBreakpoints: []` |

三個視窗寬度的實測值：

| 視窗 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 1（`div.font-mono`） | 16px | 顯示 | 0% |
| 768px | **75%** | 1 | 16px | 顯示 | 0% |
| 1440px | **40%** | 1 | 16px | 顯示 | 0% |

**這個矛盾本身就是結論**：宣告了 67 條 media query 規則，但沒有一條改變版面。
原因是原站用 `max-width: 576px` 的定寬容器 —— 視窗變寬時只有**左右留白在長**，
版面從 390px 到 1440px 全程一欄、h1 全程 16px、nav 全程顯示、零溢出。

這跟終端機的行為一致：終端機不會因為視窗變寬就自己變成兩欄。

**bundle 的對齊方式**：只保留 `max-width: 640px` 一個斷點，而且它**不換版**，
只縮小行號欄（3.5rem → 2.5rem）與最大間距（80px → 40px）。
理由與差異已寫進 `tokens/spacing.css` 的註解區。
⚠ 刻意不加「一欄變兩欄」的斷點。

---

## 深淺主題（probe-theme 實測）

**`dualTheme: false` —— 原站只有一套主題，而且是深色。**

| 項目 | 實測值 |
|---|---|
| `prefersColorScheme` | `false`（沒有 `@media (prefers-color-scheme)`） |
| `attrs` / `classes` / `storageKeys` | 全部是空陣列 |
| 單一主題 | bg `#000000` / ink `#E5F2FF` / `isDark: true` |
| capture 的 `colorScheme` | `normal`（沒有宣告 `color-scheme`） |

也就是說**原站完全沒有主題切換機制**：沒有切換鈕、沒有 localStorage、
沒有 data 屬性、沒有 media query。

### 🔴 所以本 bundle 的淺色模式是「補的」

**原站沒有，這是補的。** 補法不是把黑白對調，是**換一個隱喻**：

> **從「螢光幕」變成「印表機報表紙」。**

黑白對調會得到一個「白底終端機」，看起來像沒設定好的 Notepad。
報表紙的隱喻讓淺色版有自己的存在理由：

| 決定 | 值 | 為什麼 |
|---|---|---|
| 底色 | `#FAFAF8` 微黃紙白，**不是純白** | 純白配等寬字太刺眼 |
| 游標橘（文字用） | `#B34400` | 原站 `#FF5E00` 在紙白上只有 **2.93**，壓暗後 **5.37** |
| 游標橘（底色用） | 維持 `#FF5E00` | 當按鈕底色配黑字對比 **6.85**，不需要壓暗 |
| 次要文字 | `rgba(26,26,26,0.62)` | 仍用不透明度，維持「終端機只有一組前景色」的原則 |
| 語法高亮 | 另一組五色 | 深色版的 `#C3E88D` 在紙白上只有 **1.16** |

⚠ **游標橘拆成兩組不是可有可無**（KNOWN-ISSUES #16）：
同一個變數不可能同時滿足「當文字放在紙白上」與「當底色配黑字」。
`--color-cursor` 是文字用、`--color-cursor-surface` 是底色用。

⚠ **這些不是註解裡的建議，是真的寫進 `tokens/colors.css` 的 CSS。**
`[data-theme="light"]` 與 `@media (prefers-color-scheme: light)` 各一份，
切換鈕在 `components.bundle.js`（沒存過偏好時**不寫 data-theme**，
交給 media query —— KNOWN-ISSUES #11）。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 游標橘是 `#FF6B1A` | 原站三處橘色全部量到：`.text-orange` / `.bg-orange` / `.border-orange` = **`rgb(255,94,0)` = `#FF5E00`**（12 處），`.focus:ring-[#FF5C00]`、`.text-[#FF6600]` 各 1 處。**`#FF6B1A` 在原站 CSS 裡一次都沒有出現** | 初版報告自己就寫了「原站色 #FF5E00 → tertiary，ΔE 2.46 可接受」——**它知道有誤差，但把調過的值當成 token 存下來了**。ΔE 2.46 是「可接受」不是「正確」，而這是整站唯一的彩色，不該被調 |
| 2 | 「字體由 Google Fonts CDN 載入，無 assets 目錄」 | `assets/fonts/geist-mono/` 有 6 個 woff2、`roboto-mono/` 有 6 個，`tokens/fonts.css` 全部是本地 `@font-face`。`verify-fonts.mjs` 實測零外部請求 | README 沒跟上 2026-08-22 的字型內嵌工程（KNOWN-ISSUES #1）。**檔案改了，說明沒改** |
| 3 | 淺色模式「已寫在註解裡」的三個值 | 深色專用的字面色值（語法高亮五色、`--color-ink-faint`、`--color-border-soft`、程式碼區塊底）**完全沒有淺色版**，直接漏進紙白底 | 算繪稽核實測：淺色 ui-kit **11 個**、淺色 home **12 個**低對比節點，最糟的 `SPAN.s`（字串綠 `#C3E88D` 配紙白）只有 **1.04**。這正是 KNOWN-ISSUES #12「深色寫死的 CSS 值在淺色模式失效」 |
| 4 | `.ds-skip` 有設 `color: var(--color-ink-bright)` | **只設在 `:focus` 裡**，未聚焦時是瀏覽器預設連結藍 `#0000EE`，純黑底對比 **2.23** | 跟 `.ce-skip` 是同一個坑（KNOWN-ISSUES 的 WATCH 條目）：元素平常在 `left:-9999px`，**目視截圖、人工瀏覽都看不到**，只有逐節點量對比才抓得到 |
| 5 | 「原站 h1 和 body 都是 16px」（隱含「全站如此」） | 首頁 h1 確實是 16px，但 **`/cron` 內頁的 h1 是 80px**。舊版只看首頁，所以「扁平字級」這個結論**只對首頁成立** | 這是 G-7 的「不要拿單一樣本做全稱推論」的變形：不是樣本髒，是**取樣範圍只有首頁**。修法是保留 16px 的主張並註明適用範圍，同時補 `--text-display: 5rem` 給內頁 |

**逐項比對後確認無矛盾的項目**（查過沒問題，不是沒查）：

- 底色 `#000000` —— `effectiveBackground.color` = `rgb(0,0,0)`，深度 2，來源 `div.font-mono`，✓
- 面板 `#151719` —— 背景色第 2 名 `rgb(21,23,25)`，權重 57600，✓
- 主文字 `#E5F2FF` 與 `rgba(...,0.47)` —— 文字色第 1 名就是 `rgba(229,242,255,0.47)`，✓
- **圓角全站 0** —— `圓角分佈: [{"value":"0px","count":27}]`，只有一個值、27 個樣本，✓
- **沒有陰影** —— `陰影: []`，0 筆，✓
- **沒有 transition** —— `transition 實測: []`，0 筆，✓
- `brightness(0.95)` —— `interactionStates` 唯一的 1 筆，✓
- 三個 keyframes（`blink` / `shake` / `spin`）—— 卷宗 keyframes 3 個，`tokens/motion.css` 的
  `cli-blink` / `cli-shake` / `cli-spin` 逐格對得上，✓
  （`cli-spinner-frames` 與 `cli-type` 是本 bundle 補的，原站沒有）
- 間距基數 8px、`--space-xl: 80px` —— `間距.common` 唯一值 `{"value":"80","count":1}`，✓
- 容器 576px —— `containerMaxWidth: 576`，✓
- `animationTech`：`libs: []`、`scrollDrivenCSS/JS: false`、`canvas 0`、`video 0`
  —— 與「沒有捲動進場動畫」的主張一致，✓

### 🟡 一個沒有改、但要說清楚的

`animationTech.prefersReducedMotion` 是 **`false`** —— **原站沒有做動效降級**。
本 bundle 有做（`tokens/motion.css` 與 `tokens/spacing.css` 各一段
`@media (prefers-reduced-motion: reduce)`）。
這是刻意**不照抄原站**：無障礙降級屬於 bundle 的品質底線，不是風格特徵。

---

## 已知限制

### 🔴 sampleHealth：按鈕 0 / 卡片 0 / 原始碼線索 0 —— 已複驗，是真的

2026-08-28 重抓（修正 shadow DOM 穿透與第三方排除後）的 `sampleHealth` 帶兩條警告：

```
⚠ 按鈕 0 個，但原始碼裡也找不到按鈕標記 —— 這站可能真的只用超連結，屬預期
⚠ 卡片樣本只有 0 個（<3）
```

依 REBUILD-BRIEF 的規定（按鈕 <5 或卡片 <3 就停下來查），**查證結果是「真的沒有」**：

| 檢查項 | 結果 |
|---|---|
| 原始碼線索 | **0** —— 擷取器在 `page.html` 裡連按鈕標記都找不到 |
| `thirdPartyExcluded` | **`[]`**，一筆都沒有 —— 沒有 Marketo / geo modal / chat widget 被濾掉，**候選清單沒有被第三方稀釋** |
| 抽到的 `cls` | 沒有 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom` 任何一個 |
| Web Components | `page.html` 裡只有 `astro-island` / `astro-slot`（Astro 框架的結構標籤，非按鈕）——**不是 IBM 那種 shadow DOM 藏樣式的情況** |
| 全頁元素數 | **93** —— 元素總量本身就極少，不是「抓到一部分」 |
| `viewport.png` 目視 | 無 modal、無遮罩、無聊天機器人 |

KNOWN-ISSUES 的全庫普查（2026-08-28）也把 `terminal-shop` 歸在
**「✅ 站本身就沒按鈕」**那一類：「HTML 裡 `<button>` 數量是 0，全站只用超連結。**不是缺陷**」。

> **結論：0/0/0 是這個風格的本質，不是資料缺漏。** 舊 README 的判斷是對的，
> 用新資料複驗後**數字沒有改變**（93 元素 / 0 按鈕 / 0 卡片，與舊版一致）。
> 這一段保留下來，是為了讓下次看到警告的人不用再查一遍（G-9 的精神）。

⚠ 因此本 bundle 的 `Button` / `Panel` 元件**沒有原站樣本可對**，
它們是依終端機語彙補的（分頁樣式 + 硬邊 + 圓角 0），不是實測值。
`Panel` 刻意叫 Panel 不叫 Card，就是為了不假裝原站有卡片。

### 其他限制

- **元件極少是刻意的**。原站 0 按鈕 0 卡片，本 bundle 補的元件都是「終端機語彙的延伸」（分頁、行號、游標列、指令）。不要為了填滿版面而加不屬於這個語彙的東西。
- 等寬字的中英混排會逐漸偏移，中文段落建議獨立
- **這個風格對非工程師使用者不友善**，用之前先確認客群
- 原站首頁容器寬 576px 很窄——終端機的行寬慣例是 80 字元（`--measure: 80ch`）。
  ⚠ 但 probe-pages 實測 `/cron` 與 `/api` 兩個內頁是撐滿 100% 的，576px 只是首頁與 `/about` 的規則
- **淺色模式是補的，原站沒有**（`dualTheme: false`）。理由與補法見上面的「深淺主題」段落
- **語法高亮、狀態四色、`--color-surface-hi`、`--code-bg` 都是補的**，原站 CSS 變數是 **0 個**（`原站 CSS 變數（0）: {}`），沒有任何 token 可以直接繼承
- `verify-fonts.mjs` 會提示「字型寬度與 monospace fallback 相同——可能沒真的套用」。
  這是**等寬字的必然結果**（Geist Mono 與系統 monospace 的字寬本來就都是固定的），
  同一支腳本的另外三項（零外部請求／零 404／`document.fonts` 確認載入 Geist Mono）全部通過

---

## 來源

拆解自 [terminal.shop](https://api.example.com)。

- **原始擷取**：2026-08-21
- **重抓**：2026-08-28（修正 shadow DOM 穿透與第三方排除後複驗）
- **四支 probe**：`page-patterns` / `interactive` / `responsive` / `theme-modes`，
  資料在 `captures/terminal-shop/`
- **上游拆解檔**：`systems/terminal-shop/DESIGN.md`（已同步本次的更正）

還原度已驗證：色彩基準 2/2、原站主色覆蓋 4/4、排版 3/3、圓角通過、**特徵 CSS 1/1**（實測注入後生效）。

**2026-08-29 重建**：依新擷取資料改正 5 處（見上方對照表），
補上四個 probe 段落，淺色模式從「註解裡的建議」改成**真的實作**。
算繪稽核的低對比節點從 **24 個降到 0 個**。
