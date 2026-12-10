# Geist Precision

> 黑白極簡的工程美學。純中性色、緊縮字距、細描邊取代陰影。
> 用於開發者工具、技術產品、API 文件，或任何客群是工程師的介面。

---

## 這套系統在做什麼

**它的自信來自於什麼都不加。**

沒有漸層、沒有插圖、沒有陰影、沒有品牌強調色。剩下的只有排版、間距，和一條 1px 的灰線。

| 一般 SaaS 網站 | Geist Precision |
|---|---|
| 品牌紫/藍當主視覺 | 純中性色，彩色只用於狀態 |
| 標題 `font-weight: 700` | 400/450，靠尺寸與字距分層 |
| `box-shadow` 做浮起 | 1px 描邊 + 4% 亮度差 |
| 圓角 8/12/16px 混用 | 只有 6px 和 pill 兩種 |
| hover 位移縮放 | hover 只換底色或描邊亮度 |

⚠ **這個風格對內容品質毫無包容度。** 少了裝飾遮掩，文案寫得不好會非常明顯。

---

## 語氣與文案原則

**寫給工程師看的，所以講事實不講故事。**

- **具體優於形容詞**。不寫「極速部署」，寫「冷啟動 < 50ms」。沒有數字就不要用最高級形容詞。
- **短句、主動語態**。「Deploy now」不是「Start your deployment journey」。
- **不要行銷腔**。避免「賦能」「重新定義」「無縫接軌」這類詞。
- **標題可以是完整句子**。「Build once. Deploy everywhere.」比「強大的部署能力」好。
- **技術名詞直接用英文**，不要硬翻。ISR、Edge Function、hydration 就寫原文。

分寸拿捏：**像同事在跟你解釋，不像業務在跟你推銷。**

---

## 視覺基礎

### 色彩

**這是一套純中性色系統。這不是「還沒挑顏色」，是刻意的決定。**

```css
--color-bg:      #000000;   /* 頁面與卡片底 */
--color-surface: #0A0A0A;   /* 浮起的表面：按鈕、輸入框 */
```

**這兩個顏色只差 4% 亮度**——這種極細微的區分就是本系統的簽名。層次不靠陰影，靠亮度微差加 1px 描邊。

文字三階（深色主題）：`#EDEDED`（主文，不是純白）→ `#A0A0A0`（次要、連結預設）
→ `#8F8F8F`（更次要）。淺色主題整組翻成 `#171717` → `#4D4D4D` → `#8F8F8F`。

描邊兩階（深色）：`#2E2E2E`（標準）→ `#454545`（hover）。
淺色是 `#EBEBEB` → `#C9C9C9`。

另附完整 **10 階**灰（`--gray-100` ~ `--gray-1000`）和 10 階藍。
⚠ **這兩組尺標整組跟著主題翻轉** —— 深淺各一套值，不是同一組共用。
每個值都對應原站的 `--ds-gray-*` / `--ds-blue-*`（見〈深淺主題〉的對照表）。

`success` / `warning` / `danger` 只在狀態提示出現，**不參與版面配色**，
而且**深淺各一組、還要再拆「底色用 / 文字用」**
（`--color-danger` vs `--color-danger-surface`）。
⚠ 深色的 warning `#FFB200` 在白底上對比只有 1.81，**絕對不能兩套共用**。

### 字體

Geist Sans + Geist Mono，Vercel 自研，已上架 Google Fonts。

**最具識別度的是字距**：

```css
h1 { font-size: 64px; font-weight: 400; letter-spacing: -0.06em; line-height: 1; }
```

這個緊縮程度遠超一般網站，字母幾乎要黏在一起——刻意製造「精密機械」的密度感。搭配 `line-height: 1`，大標題成為一個緊密的視覺塊體。

**字重維持 400，這是關鍵。** 用 700 就變成一般的科技公司網站了。

### 圓角

**只有兩種，用途分明：**

- `6px` — 緊湊元件（小按鈕、輸入框、卡片）
- `9999px` pill — 主要行動按鈕

**沒有中間值。** 不會出現 8px、12px、16px。

### 陰影 — 本系統的核心手法

**不用陰影，用 spread-only 的 box-shadow 當描邊：**

```css
--ring:        0 0 0 1px var(--color-border);
--ring-strong: 0 0 0 1px var(--color-border-strong);
--ring-focus:  0 0 0 1px var(--blue-700);
```

`0 0 0 1px` 是**沒有位移、沒有模糊、只有擴散**的陰影。視覺效果等同 `border`，但**不佔 box model**——所以 hover 時切換不會造成版面位移抖動。

唯一允許的真陰影是彈出層 `--shadow-popover`，即使如此也極度克制。

### 動態規則

```css
transition: color .1s cubic-bezier(.4,0,.2,1);   /* 顏色最快 */
transition: all .15s cubic-bezier(.4,0,.2,1);    /* 通用 */
transition: opacity .3s cubic-bezier(.4,0,.2,1); /* 淡入較慢 */
```

一律 Material 標準曲線，**沒有任何 bounce 或 elastic**。時間都在 .1~.3s，快到幾乎察覺不到。

**按鈕 hover 不做位移或縮放**——只換底色或描邊亮度。全站唯一的 `transform` 是卡片內圖片的 `scale(1.1)`。把按鈕做成會彈跳會立刻失去那份工程感。

系統自動尊重 `prefers-reduced-motion`。

#### 六組 keyframes（見 `tokens/motion.css`）

原站共有 25 組自訂 CSS 動畫，有設計價值的是這六組：

| class | 手法 | 重點 |
|---|---|---|
| `.gp-rise` / `.gp-stagger` | 進場位移 | **只有 8px** —— 這套系統的動態幅度極小 |
| `.gp-fade` | 柔性淡入 | 從 `.3` 而非 `0` 開始，避免內容「憑空出現」 |
| `.gp-bars` | 載入指示 | `scaleY` 縮放而非跳動，配合延遲做波浪 |
| `.gp-marquee` | 跑馬燈 | `calc(-100% - gap)` 無縫循環 |
| `.gp-logo-cycle` | Logo 輪播 | 一組 keyframes 靠延遲錯開多個元素 |
| `.gp-glow` | 光暈脈動 | **全站唯一用到藍色的動態** |

#### border-trail —— 沿邊框跑的光點

原站最進階的手法，用 `offset-path` 讓元素沿容器邊框移動：

```css
@keyframes gp-border-trail {
  0%   { offset-distance: 0%; }
  100% { offset-distance: 100%; }
}
.gp-trail::after {
  offset-path: rect(0 auto auto 0 round 12px);
  animation: gp-border-trail 5s linear infinite;
}
```

⚠ `offset-path: rect()` 需要 Safari 17.4+。已用 `@supports` 做降級——
不支援時光點不出現，但不影響版面。

#### ⚠ 進場動畫的兩個陷阱

**一、`backwards` + `paused` 會藏內容**

進場動畫預設**不掛在元素上**，由 `initMotion()` 確認環境後才加
`.gp-motion-ready`。否則 JS 沒載入時元素會永久停在 `opacity: 0`。

```js
GeistPrecision.initMotion();   // 內含 IO 觸發 + reduced-motion 降級 + 3 秒保險
```

**二、缺 `both` 會露內容**

Logo 輪播那種「疊在同一格輪流顯示」的元素，`animation-fill-mode` 必須是 `both`，
否則四個 logo 會同時可見疊在一起。

```css
.gp-logo-cycle > * { opacity: 0; animation: gp-logo-carousel 12s linear infinite both; }
```

---

## 圖示系統

**建議用 Lucide 或 Geist Icons**，這是少數適合細線圖示的風格。

規格：

- 線寬 `1.5px`，尺寸 16px 或 20px
- 顏色一律用 `--color-ink-muted`，不要用彩色
- 與文字並排時 `gap: var(--space-sm)`
- **圖示不要當主視覺**。這套系統的視覺重心在排版，不在圖示

Logo 位置用文字符號（範例頁用 `▲`）比用圖片更符合這個風格。

---

## 字型來源與替代說明

**Geist / Geist Mono** — **已內嵌為本地 `@font-face`，零外部請求**
（`assets/fonts/geist/` 11 檔 143KB，由 `embed-fonts.mjs` 從 Google Fonts 下載）

- 授權：SIL Open Font License，可商用
- 來源：https://fonts.google.com/specimen/Geist

⚠ 本份是 KNOWN-ISSUES #1 的起因（「Geist Precision 是唯一用 CDN 的」），
**不要改回 `@import`** —— 匯入 Claude Design 這類會擋外部資源的環境時會
fallback 到系統字體，而且症狀只是「字距看起來怪怪的」，很難發現
（字距是為 Geist 的窄字身調的，見 KNOWN-ISSUES #2）。

**替代方案**：

| 用途 | 替代順序 |
|---|---|
| Sans | Inter → system-ui → Helvetica Neue |
| Mono | JetBrains Mono → IBM Plex Mono → ui-monospace |

⚠ **換字型後務必重新檢查 `letter-spacing`。** Geist 字身較窄，`-0.06em` 在 Inter 上會顯得過於擁擠，建議放寬到 `-0.04em`。

⚠ **中文沒有對應的 Geist 版本**，會 fallback 到 PingFang TC / Noto Sans TC。字重與字寬有落差，中英混排時要留意行高。

---

## 內頁版面規則（probe-pages 實測）

`captures/vercel/page-patterns.json`，2026-08-29，視窗寬 1440px。
探測到 4 個 pattern，其中 1 個（`/manifest.webmanifest`）**不是頁面**，
是 JSON 資源 —— 沒有 header / nav / footer、沒有任何標題。
**只有 3 個是可用的版面樣本。**

| 頁面 | 主容器 | h1 | h2 | h3 | header | nav | footer 高 | 內文字數 |
|---|---|---|---|---|---|---|---|---|
| `/` | 1440px(100%) | **64px** ×1 | **56px** ×17 | 14px ×6 | 64px | 64px | 874px | 866 |
| `/home` | 1440px(100%) | **48px** ×1 | **32px** ×17 | 14px ×6 | 64px | 64px | 1958px | 883 |
| `/ai-sdk` | 1440px(100%) | **40px** ×1 | **40px** ×17 | 14px ×6 | 64px | 64px | 1958px | 1338 |
| `/manifest.webmanifest` | — | 無 | 無 | 無 | 無 | 無 | 無 | 519 |

### 內頁跟首頁的差別 —— 這裡有真的差別，跟 IBM 完全相反

**1. 標題級距三個頁面全部不同，而且是「首頁最大、內頁遞減」：**

| | h1 | h2 | h1:h2 比例 |
|---|---|---|---|
| `/`（首頁） | 64px | 56px | 1.14 |
| `/home` | 48px | 32px | 1.50 |
| `/ai-sdk` | **40px** | **40px** | **1.00 —— h1 與 h2 同級** |

`/ai-sdk` 的 h1 和 h2 一樣大，**層級完全靠位置與字重區分，不靠尺寸**。
這是 Geist 這類系統才敢做的事：字距與字重已經夠精密，不需要靠尺寸拉開差距。

⚠ **本 bundle 的 `--text-h1: 64px` 是首頁的值。** 做內頁時應該降到 40–48px，
`.ds-h1` 保留原尺寸不代表每頁都該用它。

**2. h3 三個頁面都是 14px** —— 這是三頁唯一一致的標題級距。
14px 的 h3 比內文（16px）還小，**它是分區標籤不是標題**（配合全大寫或 mono
字體使用，capture 量到的 `li` 就是 12px Geist Mono）。

**3. `<header>` 與 `<nav>` 三頁固定 64px，`position: static`。**
⚠ **不是 sticky。** 這與「導覽浮層 `top: 64px`」是一致的：面板貼在導覽列
下緣，但導覽列本身會跟著捲走。

**4. footer 首頁 874px，兩個內頁都是 1958px（超過兩倍）。**
內頁用的是完整的網站地圖式頁尾，首頁用精簡版。**這是本站最大的頁面差異。**

⚠ **`measure`（行寬）在首頁與 `/home` 都是 `undefined`** ——
探測器找不到任何長度 >80 字的 `<p>`。Vercel 首頁的文案短到量不出行寬，
這件事本身就印證了 README 上面那條「短句、具體優於形容詞」。
`/ai-sdk` 量到 1392px，那是滿版容器不是內文欄寬，**不能拿來設 `--measure`**。
本 bundle 的 `--measure: 42rem` 維持不變（那是排版慣例值，不是實測值，已標明）。

---

## 互動元件（probe-interactive 實測）

**這是 Library 裡少數 probe-interactive 真的抓到可用資料的站。**

`captures/vercel/interactive.json`，2026-08-29，2 筆，
**兩筆的 `looksReal` 都是 `true`**，而且 KNOWN-ISSUES #14 的全站人工複驗裡
（11 筆只有 4 筆可用）**vercel 這兩筆就佔了其中 2 筆**。

| 觸發器 | 自動判定 | 真實身分 | 實測樣式 |
|---|---|---|---|
| `Products`（`aria-expanded`） | 「Modal / 全螢幕覆蓋」 | ⚠ **是遮罩不是 Modal** | `div.pointer-events-none.fixed.inset-x-0`，1440×836 @(0,**64**)，`position: fixed`，**z-index 74**，背景 `oklab(0.984799 … / 0.5)`，radius 0，無陰影，padding 0，子元素 **0** |
| `Resources`（`aria-expanded`） | 「Dropdown / 導覽面板」 | ✅ 真的下拉面板 | `div.invisible.data-[open]:visible.fixed`，1440×213 @(0,**64**)，`position: fixed`，**z-index 75**，背景 **`#FAFAFA`**，radius **0px**，陰影 **`rgba(0,0,0,.1) 0 1px 0 0`**，padding 0，子元素 **72** |

### 三個容易做錯的實測細節

1. **radius 是 0px，不是 6px。** 這套系統的元件圓角只有 6px 與 pill，
   但**滿版浮層不跟著走** —— 它靠齊視窗左右緣，圓角會露出破綻。
2. **陰影是 `0 1px 0 0` 沒有模糊** —— 那是一條下緣線，不是浮起陰影。
   跟本系統「用 spread-only shadow 當描邊」的手法是同一件事，
   只是這次只畫下面一邊。
3. **底色是 `--color-surface`（`#FAFAFA` / 深色 `#0A0A0A`），不是頁面底。**
   面板要比頁面亮一階（深色模式下），這就是那 4% 亮度差。

### 「Modal」其實是遮罩 —— 兩個證據

- class 直接寫著 `pointer-events-none`：**它不攔截點擊**，Modal 一定會攔。
- **子元素 0 個**：Modal 必有內容，這個什麼都沒有，只負責壓暗。

這一點 KNOWN-ISSUES #14 已經記過（「vercel：Modal + Dropdown ✅ 真的，
但『Modal』其實是遮罩」），本次實測資料完全吻合。

### 已寫成 CSS

`components/components.css` 新增 `.gp-scrim` 與 `.gp-navpanel`
（含 `__inner`），z-index **74 / 75 照實測值寫死**，順序不能顛倒。
**這不是註解裡的建議，是可以直接用的元件。**

---

## 響應式斷點（probe-responsive 實測）

`captures/vercel/responsive.json`，2026-08-29。

### CSS 宣告的斷點（依規則數）

| 斷點 | 規則數 |
|---|---|
| `min-width: 961px` | **470** |
| `min-width: 601px` | **417** |
| `min-width: 401px` | 117 |
| `max-width: 600px` | 109 |
| `max-width: 960px` | 92 |
| `min-width: 1200px` | 76 |
| `min-width: 600px` | 42 |
| `max-width: 768px` | 27 |

### 實測「前後 1px 真的換版」

| 斷點 | 改變了什麼 |
|---|---|
| **401px** | **h1 字級 48px → 64px** |
| 600px / 601px | `div.grid` 一行 2 → **3 欄** |
| 960px / 961px | `div.grid` 一行 3 → **4 欄** |
| **1200px** | `div.grid` 一行 4 → **6 欄** |

⚠ **600/601 與 960/961 是成對的**，那是同一個換版點的兩側
（`max-600` 與 `min-601` 各寫一半），**不是六個獨立斷點，實際是四個**：
`401 / 600 / 960 / 1200`。

### 三個寬度的快照

| 視窗 | 主容器 | 欄數 | h1 | nav | 橫向溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 2（`div.relative`）| **48px** | 隱藏 | 0% |
| 768px | 100% | 3（`div.grid`）| **64px** | 隱藏 | 0% |
| 1440px | 100% | 6（`div.grid`）| **64px** | **顯示** | 0% |

**兩個關鍵發現：**

1. **h1 只在 401px 這一個點縮，而且只縮一次**（64 → 48px，比例 0.75）。
   768px 時已經是完整的 64px。
   ⚠ **舊版把 h1 的縮放寫在 `@media (max-width: 768px)` 裡**，
   等於 401–768px 這整段都被縮成 40px —— **比原站小了 24px**。
   已改成 `@media (max-width: 400px)` 且值改為實測的 48px。
2. **nav 在 390 與 768 隱藏、1440 顯示** —— 換言之桌機導覽在 768–1440 之間
   某處才出現，最可能是 `min-961px`（規則數最多的那個）。
   ⚠ 這是**推測**，probe 只量了三個寬度，中間沒有取樣。

**橫向溢出三個寬度都是 0%。**

### 本 bundle 的取捨

四個實測斷點已寫成 `--bp-xs/sm/lg/xl`（401 / 600 / 960 / 1200），
另保留 `--bp-md: 768px`（原站宣告有、本 bundle 的 `.ds-container` 內距在用）。

---

## 深淺主題（probe-theme 實測）

`captures/vercel/theme-modes.json`，2026-08-29。

### `dualTheme: true` —— 原站真的有兩套

| 探測項 | 結果 |
|---|---|
| `method` | **`移除 .dark-theme`** |
| `classes` | `["dark-theme", "light-theme", "dark"]` |
| `attrs` | `["data-theme=\"dark\""]` |
| `prefersColorScheme` | **false** |
| `storageKeys` | `[]` |
| 淺色實測 | bg **`#FAFAFA`**（來自 `body`）／ ink `#171717` |
| 深色實測 | bg **`#000000`**（來自 `body`）／ ink `#EDEDED` |
| 每套變數數 | 188 |

### ⚠ 切換機制是 `.dark-theme`，**不是 `.dark`**

`classes` 陣列裡三個名字都在，但 `method` 明確寫的是「移除 `.dark-theme`」。
在 `captures/vercel/styles.css` 裡兩個定義色票的規則區塊是：

```css
:root, .light-theme, .dark .invert-theme, .dark-theme .invert-theme { … }  /* 淺色 */
.dark, .dark-theme, .invert-theme { … }                                    /* 深色 */
```

**`.dark` 只是 Tailwind 的 variant 別名，跟 `.dark-theme` 掛在同一條選擇器上。**
真正被切換器加減的是 **`.dark-theme`**。
⚠ 只認 `.dark` 的話，會漏掉 `.invert-theme`（區域反轉主題）這個機制 ——
Vercel 用它在淺色頁面裡放深色區塊，反之亦然。

**本 bundle 用 `[data-theme]`**（`attrs` 裡也有），不是 class。
兩者行為等價，但要注意：**原站沒有 `prefers-color-scheme` 分支**
（`prefersColorScheme: false`），跟隨系統偏好這件事是本 bundle 補的
（KNOWN-ISSUES #11 要求：沒存過偏好時不寫 `data-theme`，交給 media query）。

### 188 個變數揭露：灰階與藍階是「整組翻轉」的

這是本次最大的修正。原站的兩個規則區塊各自定義了**一整組** `--ds-gray-*`
與 `--ds-blue-*`，**不是一組尺標兩套主題共用**：

| 階 | 淺色 | 深色 | 方向 |
|---|---|---|---|
| `--ds-background-100` | `#FFFFFF` | `#000000` | 反轉 |
| `--ds-background-200` | `#FAFAFA` | **`#000000`**（同 100）| 反轉 |
| `--ds-gray-100` | `#F2F2F2` | `#1A1A1A` | 反轉 |
| `--ds-gray-400` | `#EAEAEA` | `#2E2E2E` | 反轉 |
| `--ds-gray-700` | `#8F8F8F` | `#8F8F8F` | **同值**（中間階不動）|
| `--ds-gray-900` | `#4D4D4D` | `#A0A0A0` | 反轉 |
| `--ds-gray-1000` | `#171717` | `#EDEDED` | 反轉 |
| `--ds-blue-700` | `#0070F7` | `#0071F6` | 幾乎同值 |
| `--ds-blue-900` | `#0064E2` | `#50A8FF` | 深色調亮 |

**舊版 bundle 把深色那一組寫死在 `:root`，`[data-theme="light"]` 只覆寫語意
token，`--gray-*` / `--blue-*` 在淺色模式下全部還是深色值。**
任何直接取用 `var(--gray-300)` 的人，淺色模式下會拿到 `#292929`。
已修正：兩套主題各有完整的一組。

### 狀態色也是兩套，而且必須拆「底色用 / 文字用」

| | 淺色（白底對比） | 深色（黑底對比） |
|---|---|---|
| success 文字用 | `#107D32` (5.25 ✓) | `#00CA52` (9.57 ✓) |
| success 底色用 | `#279141` | `#009335` |
| warning 文字用 | **`#A64F00`** (5.62 ✓) | `#FFB200` (11.62 ✓) |
| warning 底色用 | `#FF9900` | `#FF9900` |
| danger 文字用 | `#D60020` (5.41 ✓) | `#FF5E63` (7.03 ✓) |
| danger 底色用 | `#E70022` | `#E2162A` |

⚠ **warning 是最危險的一個。** 深色主題的 `#FFB200` 在白底上對比只有
**1.81** —— 幾乎看不見。舊版 bundle 的 `--color-warning: #F5A623`
兩套主題共用（那是舊的 `--geist-warning` 傳統變數，白底對比 2.14，一樣不行）。
已改成兩套主題各自取原站的對應階（KNOWN-ISSUES #16）。

### 兩層黑的 `#0A0A0A` —— 唯一沒有變數出處的值

`--color-surface: #0A0A0A` 是本 bundle 的簽名（與 `#000000` 差 4% 亮度），
但它**不是任何 `--ds-*` 變數** —— 原站深色的 `--ds-background-200` 也是 `#000`。
`#0A0A0A` 是 `theme-modes.json` 深色 `topBackgrounds` 的**第 1 名實測值**，
由 Tailwind utility 直接畫在元素上。
**量到的，不是變數來的 —— 這個區別已寫進 `colors.css` 的註解。**

---

## 舊版與新資料的對照（2026-08-29 重建）

四份 probe 與 2026-08-29 重抓的 capture 補進來之後，逐項比對出的矛盾：

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 9 階灰 `--gray-100`~`--gray-900` 寫死在 `:root`，淺色模式不覆寫 | 原站有 **10 階**（到 `-1000`），而且**深淺各一整組**（`:root, .light-theme` vs `.dark, .dark-theme` 兩個規則區塊） | 只看了深色那一組。淺色模式下 `var(--gray-300)` 會拿到 `#292929`（深色值），**任何直接用階梯名的人都會踩到** |
| 2 | `--gray-900: #A1A1A1` | `--ds-gray-900`（深色）= **`#A0A0A0`** | 差 1 階，抄寫誤差 |
| 3 | 藍階 `#0A4380 / 0090FF / 0072F5 / 0062D1 / 52A8FF` | 原站深色 = `#004287 / #0090FF / **#0071F6** / **#005FD8** / **#50A8FF`** | 五個裡有四個對不上，**是自己調的**。只有 `--blue-600` 正確 |
| 4 | 淺色 `--color-ink-muted: #666666` | `--ds-gray-900`（淺色）= **`#4D4D4D`**（白底對比 8.45） | `#666666` 無出處。⚠ `#4D4D4D` 同時是 capture 文字色統計的**第 1 名**（weight 81），證據很強 |
| 5 | 淺色 `--color-border-strong: #D4D4D4` | `--ds-gray-500`（淺色）= **`#C9C9C9`** | 無出處 |
| 6 | `--color-success: #50E3C2` / `--color-warning: #F5A623` / `--color-danger: #671E21`，**深淺共用一組** | 三個狀態色**深淺各一組**，而且要拆底色用／文字用（見〈深淺主題〉的表） | 取的是原站的**傳統變數** `--geist-cyan` / `--geist-warning` / `--geist-error`（那是舊版 Geist UI 留下的），不是現行的 `--ds-green/amber/red-*` 尺標。⚠ 最嚴重的是 warning：`#F5A623` 白底對比 **2.14**，淺色模式讀不到 |
| 7 | h1 縮放寫在 `@media (max-width: 768px)`，值 `2.5rem`(40px) | 實測 h1 只在 **401px** 換版，且 390px 時是 **48px**；768px 已經是完整 64px | 沒有實測斷點資料時只能猜「手機才縮」。結果 **401–768px 整段的 h1 比原站小 24px** |
| 8 | 沒有任何斷點 token | 原站宣告 8 個、實測換版 4 個（401/600/960/1200） | 舊版連 768px 這個唯一在用的斷點都是硬寫在 media query 裡 |
| 9 | README「本系統字體由 CDN 載入，`assets/` 備用」 | `assets/fonts/` **已有 11 個 woff2（143KB）**，`tokens/fonts.css` 用的是本地 `@font-face` | KNOWN-ISSUES #1 修完字型內嵌後，**README 的目錄索引沒跟著更新**。這正是它列為「已修但要注意」的那份 |
| 10 | 「拆解自 https://vercel.com（2026-08-20 擷取）」 | `capturedAt: 2026-08-29T03:47:14Z`（修正 shadow DOM 穿透、子元素疊層、第三方排除後重抓） | 日期沒更新 |
| 11 | 「還原度：色彩 2/2、主色覆蓋 3/3、排版 5/5」 | 本次 `verify.mjs` 實跑結果見文末 | 數字是舊的，已重跑更新 |
| 12 | **上游 `systems/vercel/DESIGN.md` 的 `colors` 區塊用的是深色主題的值**（`neutral: #000000`、`ink: #EDEDED`） | vercel.com 的**預設是淺色**：`colorScheme: light`、`effectiveBackground: rgb(250,250,250) from body`，`theme-modes` 的切換機制是**「移除 `.dark-theme`」** —— 淺色才是基態 | ⚠ **這是這次唯一被 `verify.mjs` 抓到的錯**（色彩基準 0/2，頁面底色 ΔE=98、文字色 ΔE=85）。前幾版都是全綠，因為 DESIGN.md 內部完全自洽 —— 深色的一整組值彼此對得上，**只是不是這個站的基態**。已把 `colors` 換成淺色主題，深色整套移到〈深色模式〉段落 |

⚠ 第 12 列值得記：**G-7 說「內部一致 ≠ 來源正確」，但這次剛好相反 ——
`verify.mjs` 之所以能抓到，是因為它拿 `colors` 直接跟 `captures/` 的實測底色比。
所以那三關也不是完全驗不出來源問題，只是它們只比**基準色**這兩項。
八處 token 錯誤裡，它只抓到這一處。**

### 逐項比對後**沒有**矛盾的項目（已核對，不需改）

| 項目 | bundle 的值 | 佐證 |
|---|---|---|
| h1 64px / weight 400 / lh 1 | 同 | 字級實測 `fontSize: 64px`、`fontWeight: 400`、`lineHeight: 64px` |
| h1 字距 `-0.06em` | -0.06em | 實測 `letterSpacing: -3.84px` ÷ 64px = **-0.06em** 剛好 |
| h2 56px / weight 450 | 同 | 實測 `56px` / `450` / `-3.36px`（= -0.06em） |
| 內文 14px / lh 1.43 | 同 | `p` 實測 `14px` / `20px`（1.43） |
| 介面字 16px / weight 500 | 同 | `button` 實測 `16px` / `500` |
| 圓角只有 6px 與 pill | `--radius-sm: 6px` / `--radius-pill` | 圓角分佈：0px×473、**pill×22**、**6px×9**、100%×1。**沒有 8/12/16px** |
| 主要按鈕是 pill | 是 | 「Deploy now」「Talk to sales」實測 `borderRadius: pill/full`，size 124×40 |
| 小按鈕是 6px | `size:'sm'` 用 6px | 「Get a Demo」「Sign Up」實測 `6px`，size 101×32 / 75×32 |
| 主按鈕黑底白字 | `--color-primary: #171717` | 「Sign Up」實測 bg `rgb(23,23,23)` + color `rgb(255,255,255)` |
| spread-only 描邊當層次 | `--ring: 0 0 0 1px` | 按鈕實測 boxShadow 尾端 `rgb(235,235,235) 0px 0px 0px 1px`；卡片 `rgba(0,0,0,0.08) 0 0 0 1px` |
| 卡片 radius 6px / padding 20px | `--radius-sm` / `--space-xl: 20px` | 卡片實測 ×3 全部 `6px` + `20px` |
| 動效曲線 `cubic-bezier(.4,0,.2,1)` | 同 | transition 實測最高頻（80 次 @0.1s、8 次 @0.15s、5 次 @0.3s） |
| `.1 / .15 / .3s` 三段時長 | 同 | 同上，三個數字完全吻合 |
| 容器最大寬 1394px | 1394px | `spacing.containerMaxWidth: 1394` |
| 導覽高 64px | `--nav-height: 64px` | probe-pages 三頁 header/nav 都是 64px |
| Geist Sans + Geist Mono | 同 | 字體堆疊：`GeistSans` ×133、`Geist Mono` ×10 |
| 「沒有 bounce / elastic」 | 同 | transition 實測 30 種曲線全是 `cubic-bezier(.4,0,.2,1)` 或 `(0,0,.2,1)` |

### 渲染稽核另外抓到的 5 個對比問題（跟卷宗無關，是 bundle 自身的 bug）

`audit-render.mjs` 在**淺色模式**下量到 56 筆低對比（深色模式 2 筆）。
這些都不是「值抄錯」，而是「值對、用錯地方」或「深色寫死值在淺色失效」：

| # | 問題 | 實測對比 | 修法 |
|---|---|---|---|
| 1 | `examples/home.html` 的 `.topbar` 寫死 `rgba(0,0,0,.72)`，只用 `[data-theme="light"]` 覆寫 | logo **1.17** | 使用者「系統設淺色 + 沒手動切過」時 `data-theme` 根本不存在（那正是 #11 要求的行為）→ 深色頂欄配深色文字。改吃新增的 `--overlay-bar`（兩套主題各一組）。**KNOWN-ISSUES #12 的復發** |
| 2 | `.gp-card__meta` / `.kit-label` / `.kit-sw` / `.gp-breadcrumb` 用 `--color-ink-subtle` | **3.23**（12–14px 小字需 4.5） | `#8F8F8F` 是原站 `--ds-gray-700` 的真值，**值沒錯，是用錯地方**（G-8）。改用 `--color-ink-muted`。token 保留不刪 |
| 3 | `.gp-breadcrumb__sep` 用 `--color-border-strong` 當文字色 | 深色 **2.19** | 描邊色與文字色是兩回事 |
| 4 | 程式碼區塊的語法高亮（GitHub Dark 六色）配 `--color-code-bg`，而該 token 在淺色主題翻成 `#FAFAFA` | `'edge'` **1.47**、`GET` 1.87、`URL` 1.86 | **KNOWN-ISSUES #15**：底色不隨主題反轉的元件，文字色也不能反轉。程式碼區塊是「貼在介面上的實體物」，兩套主題都維持深色底。⚠ 刻意**不**自己發明一組淺色語法配色（那會是沒出處的值） |
| 5 | 一度改用 `color-mix()` 產生半透明色 | 誤報 1.16 | Chrome 回傳 `color(srgb …)` 格式，`audit-render.mjs` 的解析器讀成 `rgb(1,1,1)`。**半透明值改成兩套主題各寫一組 rgba**（`--overlay-scrim` / `--overlay-hairline` / `--overlay-bar`），已在 `colors.css` 註明原因 |

**修完後四個算繪面（ui-kit / home × light / dark）全部 `lowContrast: none`。**

---

## 目錄索引

```
geist-precision/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口，只要 import 這支
├── tokens/
│   ├── colors.css                   純中性色 + 9 階灰 + 9 階藍（含淺色模式）
│   ├── fonts.css                    Geist 載入與替代說明
│   ├── typography.css               字級階層與 .ds-prose
│   ├── spacing.css                  間距、圓角、描邊 ring、transition
│   └── motion.css                   ★ 六組 keyframes + border-trail + 進場觸發
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.GeistPrecision）
├── examples/
│   ├── ui-kit.html                  所有元件的展示板
│   └── home.html                    範例頁：產品首頁
└── assets/fonts/                    ★ 字型已內嵌，零外部請求
    ├── geist/                       11 檔 / 143KB
    └── geist-mono/
```

⚠ **舊版這裡寫「本系統字體由 CDN 載入，此目錄備用」——已經不對了。**
KNOWN-ISSUES #1（匯入 Claude Design 標示「缺字型」）修復時字型就已內嵌，
但 README 的目錄索引沒跟著更新。`tokens/fonts.css` 用的是本地 `@font-face`。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
// 產生 HTML 字串
el.innerHTML = GeistPrecision.Button({ label: 'Deploy now', variant: 'primary' });

// 或建立 DOM 節點
el.appendChild(GeistPrecision.create.Card({
  title: 'Edge Functions', tag: 'Runtime', date: '2026-08-12', excerpt: '…', href: '/post'
}));

// 主題
GeistPrecision.theme.restore();
GeistPrecision.theme.toggle();
```

### 元件清單

| 元件 | 變體 |
|---|---|
| `Button` | `primary`（白底黑字）/ 預設（黑底+描邊）/ `ghost`；`size:'sm'` 用 6px 圓角 |
| `Tag` | 預設 / `solid` / `success` / `warning` |
| `Avatar` | 有 `src` 用圖片，否則顯示 `name` 首字母 |
| `Card` | `href` 時算繪成 `<a>`；`image` 有 hover 縮放 |
| `Breadcrumb` | 用 `/` 分隔 |
| `Input` | focus 時出現整站唯一的藍 |
| `CodeBlock` | 可選檔名列；`raw: true` 保留語法高亮 span |
| `Divider` | 1px 灰線 |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 保持純中性色，強調色只用於狀態提示
- 標題字距收到 -0.06em，字重維持 400/450
- 用 `0 0 0 1px` 描邊和 4% 亮度差做層次
- 圓角只用 6px 或 pill

**Don't**

```css
/* ✗ 這些會立刻讓它變成一般 SaaS 網站 */
color: #7C3AED;                          /* 品牌彩色當主視覺 */
font-weight: 700;                        /* 標題用粗體 */
box-shadow: 0 4px 12px rgba(0,0,0,.3);   /* 有 blur 的陰影 */
border-radius: 12px;                     /* 6px 和 pill 以外的圓角 */
background: linear-gradient(...);
letter-spacing: normal;                  /* 標題不收字距 */
transform: translateY(-2px);             /* 按鈕 hover 位移 */
```

---

## 擷取健康度與誠實標示

### `sampleHealth`：按鈕 4 / 卡片 3 —— 兩項都在門檻邊緣，已查證

`captures/vercel/meta.json`，2026-08-29 重抓（修正 shadow DOM 穿透、
子元素疊層、第三方排除後複驗）。擷取器對按鈕數提出警告
（4 < 5），另有「原始碼線索 2 個」。

**按鈕 4 個，四個都是真貨，而且剛好涵蓋兩種尺寸 × 兩種變體：**

| 文字 | 底色 | 圓角 | 尺寸 | 對應本 bundle |
|---|---|---|---|---|
| Get a Demo | `#FFFFFF` | 6px | 101×32 | `size:'sm'` 次要 |
| Sign Up | `#171717` | 6px | 75×32 | `size:'sm'` primary |
| Deploy now | `#171717` | **pill** | 124×40 | primary |
| Talk to sales | `#FFFFFF` | **pill** | 145×40 | 次要 |

**這 4 個是 2×2 的完整組合，不是「抓漏了」。**
Vercel 首頁本來就只放這四顆 CTA —— 樣本少是**站的特性**，不是擷取缺陷。
（KNOWN-ISSUES 的全庫普查也把這類歸為「抓到的已是全部」。）
⚠ 但它涵蓋不到 `ghost` 與 disabled，那兩個變體是依原站 hover/focus 規則補的。

**卡片 3 個（= 門檻下限）**，三個 `cls` 完全相同
（`cursor-pointer focus-visible:outline-2 …`），實測值也完全一致：
`#FAFAFA` 底、6px 圓角、20px padding、`rgba(0,0,0,0.08) 0 0 0 1px` 描邊，
只有高度不同（580 / 280 / 280）。
⚠ **三個同型樣本只能證明「這一種卡片長這樣」，不能推論全站卡片。**
（G-7：不要拿單一樣本做全稱推論。）

**抽到的 `cls` 檢查**：四顆按鈕與三張卡片的 class 都是 Tailwind utility，
**沒有出現 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom`** —— 資料乾淨。

### 本 bundle 補的東西（原站沒有）

- **跟隨系統偏好（`prefers-color-scheme`）** —— 原站 `prefersColorScheme: false`，
  它只有手動切換。本 bundle 補了 media query 分支（KNOWN-ISSUES #11）。
- **`--measure: 42rem`** —— probe-pages 在首頁與 `/home` 都量不到行寬
  （`undefined`，找不到 >80 字的 `<p>`）。這是排版慣例值，**不是實測值**。
- **`ghost` 按鈕與 disabled 狀態** —— 依原站 hover/focus 規則補，不是元素實測。

---

## 來源

拆解自 https://vercel.com，**`capturedAt: 2026-08-29T03:47:14Z`**
（2026-08-20 首抓，08-29 依修好的擷取器重抓）。

⚠ 灰階與藍階尺標是從原站的 374 個 CSS 變數挖出來的，不是從色彩統計。
這類系統化的站務必翻 `originalCssVariables` —— 只看色票統計的話會漏掉大半。
**但 2026-08-29 學到的補充是：光翻 `originalCssVariables` 還不夠，
因為它只回傳「當下生效的那一套」。** 深淺兩套尺標要去 `styles.css` 裡
找 `.light-theme` 與 `.dark-theme` 兩個規則區塊，或看 `theme-modes.json`
的 `light.vars` / `dark.vars`。舊版就是只拿了深色那一套。
