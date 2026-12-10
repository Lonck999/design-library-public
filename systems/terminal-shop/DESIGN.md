---
version: alpha
name: CLI Native
description: 終端機介面語言：全等寬、純黑底、硬邊、行號與游標列，介面即是編輯器。
colors:
  primary: "#E5F2FF"
  secondary: "#FFFFFF"
  tertiary: "#FF5E00"
  neutral: "#151719"
  background: "#000000"
  surface: "#151719"
  surfaceHi: "#1E2124"
  ink: "#E5F2FF"
  inkMuted: "#6C7278"
  inkBright: "#FFFFFF"
  border: "#22262A"
  cursor: "#FF5E00"
typography:
  h1:
    fontFamily: Geist Mono
    fontSize: 16px
    fontWeight: 400
    lineHeight: 2.5
  h2:
    fontFamily: Geist Mono
    fontSize: 16px
    fontWeight: 500
    lineHeight: 1.8
  body:
    fontFamily: Geist Mono
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: Geist Mono
    fontSize: 17px
    fontWeight: 500
    lineHeight: 1.69
  code:
    fontFamily: Geist Mono
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
spacing:
  xs: 8px
  sm: 16px
  md: 24px
  lg: 40px
  xl: 80px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: none
    padding: sm
  button-primary:
    backgroundColor: surface
    textColor: inkBright
    rounded: none
    padding: xs
    typography: ui-label
---

# CLI Native

拆解自 [terminal.shop](https://api.example.com)（2026-08-21 擷取）。

## 這套系統在做什麼

**它不是「看起來像終端機」，它就是把網頁當成終端機在用。**

實測整頁只有 **93 個元素、0 個按鈕、0 張卡片**——這不是資料缺漏，是這個風格的本質。
畫面上只有：分頁標籤、行號、文字、一條游標列。

| 一般網站 | CLI Native |
|---|---|
| 按鈕引導操作 | **指令就是操作**（`ssh terminal.shop`） |
| 卡片分區塊 | 行號分行 |
| 圓角柔化 | 全站 `0` |
| 比例字體 | **全等寬，包括標題** |
| hover 變色 | `brightness(0.95)` 壓暗 |

## 這個風格的核心矛盾

**它假設使用者看得懂終端機。**

`terminal.shop` 的首頁就是要你跑 `ssh terminal.shop` 才能買咖啡——這個設計本身是一種篩選：
看不懂的人不是它的客群。

用這個風格前先確認：**你的使用者是工程師嗎？** 如果不是，這個風格會變成純粹的裝飾，
而且會讓人不知道該點哪裡。

## 語氣與文案原則

**寫得像 commit message 和註解。**

- **全小寫**。`ssh terminal.shop`、`cat ~/.ssh/known_hosts`——標題也不要大寫開頭。
- **用註解語法帶入說明**。`# use the command below to order your delicious whole bean coffee`
  這比「立即訂購」有效得多。
- **不要驚嘆號、不要行銷詞**。這個風格的語氣是「陳述」不是「推銷」。
- **指令要能真的複製貼上**。假的指令會立刻穿幫。
- **錯誤訊息用終端機格式**：`error: connection refused` 而不是「哎呀，出錯了！」

分寸拿捏：**像在讀一份 README，不像在逛一個網站。**

## 視覺基礎

### 色彩

**純黑底 `#000000`，不是深灰。** 這個風格要的就是終端機的純黑。

- `#000000` — 頁面底
- `#151719` — 分頁列、面板（僅比底色亮一點點）
- `#E5F2FF` — 主文字，帶極淡藍調的白（不是純白）
- `#FFFFFF` — 強調文字（當前分頁、重點指令）
- `#FF5E00` — **游標橘**，整站唯一的彩色

⚠ 實測 `#E5F2FF` 在原站是 `rgba(229,242,255,0.47)`——**用不透明度做次要文字**，
而不是換一個更暗的顏色。這是終端機配色的慣例。

### 字體

**全站等寬，包括標題和導覽。** 這是不可協商的。

原站用 Geist Mono。等寬字在這個風格裡不是「程式碼用的字體」，是**唯一的字體**。

⚠ 等寬字的字寬固定，中文混排時會對不齊——中文內容建議獨立成段，
不要在等寬的英文指令中間插中文。

### 字級：首頁極度扁平，內頁不是

原站**首頁** h1 和 body 都是 16px —— 終端機沒有「標題字級」的概念，
層級靠字重、亮度、縮排表現。

⚠ **但 probe-pages 實測 `/cron` 內頁的 h1 是 80px。**
「扁平字級」只對首頁成立，詳見下方「內頁版面規則」。

### 圓角

**全站 `0`。** 實測 radii 只有一個值、27 個樣本。

終端機沒有圓角，這是最容易辨識也最容易破功的一點。

### 陰影

**沒有陰影。** 層次靠「亮度差」和「行號欄」建立。

面板 `#151719` 只比底色 `#000000` 亮一點點——這就是全部的層次。

### 動態規則

原站只有一個互動效果：

```css
.nav-item:active { filter: brightness(0.95); }
```

**沒有 transition、沒有位移、沒有淡入。** 終端機的反應是瞬間的。

---

## 特徵 CSS

### 頁面骨架：等寬 + 純黑

```css
body, [data-comp="page"] {
  background: #000000;
  color: #E5F2FF;
  font-family: 'Geist Mono', ui-monospace, 'SF Mono', Menlo, monospace;
  font-size: 16px;
  line-height: 1.5;
  letter-spacing: -0.32px;   /* 等寬字略收字距，避免太鬆散 */
}
```

### 行號欄 —— 這個風格的招牌

```css
.cli-line, [data-comp="panel"] {
  display: grid;
  grid-template-columns: 3.5rem 1fr;   /* 行號欄固定寬 */
  align-items: start;
  padding: 0;
}
.cli-line__num {
  color: rgba(229, 242, 255, 0.28);    /* 行號要很暗，不能搶主文 */
  text-align: right;
  padding-right: 1.5rem;
  user-select: none;                    /* 複製時不要把行號帶走 */
}
```

`user-select: none` 是細節但很重要——複製指令時把行號一起帶走會很煩。

### 游標列 —— 整站唯一的彩色

```css
.cli-cursor, [data-comp="card"] {
  background: #151719;
  border-left: 2px solid #FF5E00;   /* 橘色游標 */
  border-radius: 0;
}
```

### 分頁標籤（導覽）

```css
.cli-tab, [data-comp="button"], [data-comp="button-primary"] {
  display: inline-block;
  padding: 12px 20px;
  background: transparent;
  color: rgba(229, 242, 255, 0.47);
  border: none;
  border-right: 1px solid #22262A;   /* 只有右邊有分隔線 */
  border-radius: 0;
  font-family: inherit;               /* 繼承等寬 */
  font-size: 17px;
  font-weight: 500;
  letter-spacing: -0.15px;
  cursor: pointer;
}
.cli-tab[aria-current="true"] {
  background: #151719;
  color: #FFFFFF;
  font-weight: 700;
}
.cli-tab:active { filter: brightness(0.95); }   /* 原站唯一的互動效果 */
```

### 次要文字用不透明度，不換色

```css
[data-comp="link"], .cli-dim {
  color: rgba(229, 242, 255, 0.47);
}
.cli-dimmer { color: rgba(229, 242, 255, 0.28); }
```

### 動畫：step-start 的游標閃爍（原站實測，可完整複製）

```css
/* 1. 游標閃爍 —— 明暗各佔一半，中間沒有漸變 */
@keyframes cli-blink {
  0%, 25%, 100% { opacity: 1; }
  50%, 75%      { opacity: 0; }
}
.cli-caret, [data-comp="button"]::after {
  animation: cli-blink 1.45s step-start infinite;
}

/* 2. 錯誤震動 —— 帶 rotateY 的 3D 抖動，比純位移有實體感 */
@keyframes cli-shake {
  0%    { transform: translate(0); }
  6.5%  { transform: translate(-4px) rotateY(-9deg); }
  18.5% { transform: translate( 3px) rotateY( 7deg); }
  31.5% { transform: translate(-1px) rotateY(-5deg); }
  43.5% { transform: translate( 2px) rotateY( 3deg); }
  50%   { transform: translate(0); }
}
.cli-error, .is-invalid {
  animation: cli-shake .52s cubic-bezier(.36,.07,.19,.97) both;
}

/* 3. 載入轉圈 —— 配合 ASCII 字元（| / - \）才對味 */
@keyframes cli-spin { 100% { transform: rotate(360deg); } }
.cli-spinner { animation: cli-spin 1s linear infinite; }
```

⚠ **`step-start` 是這裡的關鍵**，不是 `steps(2)`。

| 寫法 | 效果 |
|---|---|
| `step-start` | 值在**區間開始**就跳過去——真正的硬切 |
| `steps(2)` | 均分兩段，仍有一次中間態 |
| `ease` | 漸變，變成「呼吸燈」不是游標 |

`1.45s` 這個週期也是刻意的——比常見的 1s 慢一點，接近真實終端機的游標頻率。

```css
@media (prefers-reduced-motion: reduce) {
  .cli-caret { animation: none; opacity: 1; }
  .cli-error { animation: none; }
  .cli-spinner { animation: none; }
}
```

---

## Do's and Don'ts

**Do**

- 全站等寬字，標題也是
- 純黑底 `#000000`
- 圓角一律 0
- 次要文字用 `opacity` 而非換色
- 指令要真的能執行
- 行號加 `user-select: none`

**Don't**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會立刻讓它不像終端機 */
font-family: system-ui;        /* 標題用比例字體 */
border-radius: 4px;
box-shadow: 0 4px 12px rgba(0,0,0,.3);
background: #1A1A1A;           /* 底色不是純黑 */
transition: all .3s ease;      /* 終端機沒有過場動畫 */
```

- 不要加漸層或發光效果（那是 dark-tech，不是 terminal）
- 不要用 emoji（用 ASCII 符號：`>` `$` `#` `→`）
- 不要把指令做成按鈕——指令就該是可複製的文字

## 已知限制

- **元件極少是刻意的**。原站 0 按鈕 0 卡片，本 bundle 補的元件都是「終端機語彙的延伸」（分頁、行號、游標列），不要為了湊數加卡片。
- 等寬字的中英混排會對不齊，中文段落建議獨立
- 這個風格對非工程師使用者不友善，用之前先確認客群
- 原站容器寬 576px，很窄——終端機的行寬慣例是 80 字元

---

## 響應式斷點（probe-responsive 實測）

⚠ **CSS 宣告了 4 個斷點，但實測會換版的是 0 個。**

- CSS 宣告（依規則數）：`min-768px`(26)、`min-640px`(23)、`min-1280px`(10)、`min-1024px`(8)
- **實測會換版**：`effectiveBreakpoints: []` —— 一個都沒有

| 視窗 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 1（`div.font-mono`） | 16px | 顯示 | 0% |
| 768px | 75% | 1 | 16px | 顯示 | 0% |
| 1440px | 40% | 1 | 16px | 顯示 | 0% |

原因是 `max-width: 576px` 的定寬容器 —— 視窗變寬只有左右留白在長，
版面全程一欄。**這本身就是個設計決定**：終端機不會因為視窗變寬就變兩欄。

---

## 內頁版面規則（probe-pages 實測）

🔴 **首頁與內頁是兩套版面規則，不要只看首頁。**

| 頁面 | 主容器寬 | 行寬 measure | 標題 | 文字量 |
|---|---|---|---|---|
| `/` | 576px（40%） | null | h1 **16px** ×1 | 287 |
| `/cron` | 1440px（100%） | undefined | h1 **80px** ×1 | 977 |
| `/api` | 1440px（100%） | 576 | h1 16px、h2 16px ×10、h3 16px ×373 | 25338 |
| `/about` | 576px（40%） | null | h1 16px、h2 ×2、h3 ×1 | 197 |

- **h1 從 16px 跳到 80px**（`/cron`）—— 上面「字級極度扁平」的主張**只對首頁成立**
- 容器寬度兩種：內容頁 576px、hero／文件頁 100%
- `/api` 是文件頁，外框放寬但內文欄仍收在 576px
- 四頁 header 一律 40px、nav 39px **`static`（不是 sticky）**、`aside` 與 `footer` 全部沒有

```css
/* 內頁 hero 專用，首頁不要用 */
.cli-display, [data-comp="display"] {
  font-size: 80px;      /* 原站 /cron 實測 */
  line-height: 1;
  font-weight: 700;
  font-family: inherit;  /* 仍然是等寬 */
  letter-spacing: -0.32px;
}
```

---

## 互動元件（probe-interactive 實測）

**已探測，結果為空 —— 0 個。**

卷宗 `note`：「已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）」。

全頁只有 93 個元素，沒有 `aria-haspopup` / `aria-expanded` / `aria-controls`，
也沒有 dropdown / accordion / modal 類的 class。
**這是有效結果，不是資料缺漏。**

唯一量到的互動狀態是 capture 的 `interactionStates`（1 筆）：
`.group/nav-item:active → filter: brightness(0.95)`。
沒有 hover 態、`transition` 0 筆、`shadows` 0 筆、沒有 z-index 浮層。

---

## 深淺主題（probe-theme 實測）

**`dualTheme: false`。** `prefersColorScheme: false`，
`attrs` / `classes` / `storageKeys` 全空。
單一主題：bg `#000000` / ink `#E5F2FF` / `isDark: true`。
capture 的 `colorScheme` 是 `normal`。

> 🔴 **原站完全沒有主題切換機制。**
> `bundles/cli-native/` 的淺色模式是**補的**，
> 而且不是黑白對調，是換隱喻：**螢光幕 → 印表機報表紙**，
> 底色 `#FAFAF8`（微黃紙白）。理由與實作見該 bundle 的 README。

---

## sampleHealth 的 0/0/0 已複驗（2026-08-28）

`sampleHealth` 是**按鈕 0 / 卡片 0 / 原始碼線索 0**，帶兩條警告。
依 G-7 的規定停下來查證，結論是**「真的沒有」不是「抓不到」**：

| 檢查項 | 結果 |
|---|---|
| `thirdPartyExcluded` | `[]` —— 候選清單沒有被第三方稀釋 |
| 抽到的 `cls` | 無 `mkto` / `geo-` / `onetrust` / `intercom` |
| Web Components | 只有 `astro-island` / `astro-slot`（框架結構標籤），不是 shadow DOM 藏樣式 |
| 全頁元素數 | 93 —— 元素總量本身就極少 |
| `viewport.png` | 無 modal、無遮罩、無聊天機器人 |

KNOWN-ISSUES 的全庫普查也把 `terminal-shop` 歸在「站本身就沒按鈕」那一類。
因此 `components.card` 與 `components.button-primary` 兩組 token
**沒有原站樣本可對**，是依終端機語彙補的。

---

## 2026-08-29 重建時改正的（G-8：上游同步）

| # | 舊值 | 新值 | 依據 |
|---|---|---|---|
| 1 | `tertiary` / `cursor` = `#FF6B1A` | **`#FF5E00`** | 原站 `.text-orange` / `.bg-orange` / `.border-orange` = `rgb(255,94,0)`，12 處。`#FF6B1A` 在原站 CSS 裡**一次都沒出現**。report.md 自己就寫了「ΔE 2.46 可接受」——知道有誤差卻把調過的值存成 token |
| 2 | `inkMuted` = `#7A8590` | **`#6C7278`** | `rgba(229,242,255,0.47)` 疊在 `#000000` 上的實際結果就是 `rgb(108,114,120)`。舊值方向對但偏亮 |
| 3 | 「原站 h1 和 body 都是 16px」 | 加註「**只對首頁成立**」 | `/cron` 內頁 h1 是 80px（probe-pages） |
| 4 | 「沒有量測到有效斷點」（只寫結論） | 補上 CSS 宣告 4 個 vs 實測 0 個的對照與原因 | probe-responsive |

⚠ 原本的四支 probe 資料**從未寫進這份檔案**，本次一併補上。
