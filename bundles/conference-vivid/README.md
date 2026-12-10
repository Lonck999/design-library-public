# Conference Vivid

> 活潑的研討會／活動站：Vue 綠配電光紫的三色漸層、pill 按鈕、大字標題、SVG 路徑描繪動畫。
> 用於技術研討會、社群活動、工作坊報名頁，或任何需要「有記憶點但不能吵到看不清資訊」的場合。

---

## 這套系統在做什麼

**它用「一條彩色漸層」當整個活動的視覺主張，其餘全部留白。**

活動站的難題是：既要有記憶點（讓人記得這場研討會），又不能吵到看不清資訊
（時間、地點、講者）。這套系統的解法是把所有視覺能量集中在**一條斜向三色漸層**上，
其他地方一律純白配深灰。

| 一般企業站 | Conference Vivid |
|---|---|
| 主色鋪滿大面積 | 主色只在**漸層**與 pill 按鈕上 |
| 卡片有陰影分層 | 純白底、細線分隔、**無陰影** |
| 標題 32-40px | **h1 64px**，字級落差 4 倍 |
| 圓角統一 8px | **只有三種**：0 / 24px / pill |

---

## 動畫：這是 Library 第一個有專屬 motion 檔的 bundle

原站實測判定 **`full — 動畫皆為純 CSS，可完整複製`**：

- 自訂 CSS keyframes：**2 組**（路徑描繪 + 漂浮）
- JS 動畫函式庫：**0 個**
- 觸發方式：JS 只負責加一個 class

**動畫本身 100% 在 CSS，JS 只決定「什麼時候開始」**——這是最好複製、
也最該學的動畫架構。拿掉 `components.bundle.js`，頁面仍然完整可用，
只是沒有進場效果。

### ⚠️ 進場動畫最容易踩的坑

```css
/* ✗ 這樣寫，JS 沒跑就整段內容消失 */
.cv-rise {
  animation: cv-rise .5s ease backwards;   /* backwards = 停在 0% */
  animation-play-state: paused;             /* paused = 永遠不動 */
}
```

`backwards` + `paused` 會讓元素**永久停在 `opacity: 0`**。
只要 JS 沒載入、IntersectionObserver 沒觸發、或爬蟲抓頁面，內容就完全看不見。

**本 bundle 的解法**：預設不掛動畫，由 JS 確認環境後才加 `.cv-motion-ready`：

```css
.cv-motion-ready .cv-rise { animation: cv-rise .5s ease backwards; animation-play-state: paused; }
.cv-motion-ready .is-started .cv-rise { animation-play-state: running; }
```

```js
// reduced-motion 或不支援 IO → 絕對不加 cv-motion-ready
if (reduced || !window.IntersectionObserver) {
  targets.forEach(el => el.classList.add('is-started'));
  return;
}
```

另外 `initMotion()` 有 **3 秒保險**：IO 沒回呼就直接顯示內容。

### 兩段式路徑描繪

```css
/* 階段一：路徑畫出來（播一次，停在終點） */
@keyframes cv-draw {
  0%   { opacity: .2; stroke-dashoffset: var(--cv-path-len, 700); }
  65%  { opacity: 1; }
  100% { opacity: 1; stroke-dashoffset: 0; }
}
/* 階段二：畫完後永久輕微漂浮 */
@keyframes cv-float { /* translate3d + rotate 的五格循環 */ }
```

⚠ **`stroke-dasharray` 必須 >= 路徑實際長度**，否則會出現虛線。
`initDrawPaths()` 會自動用 `path.getTotalLength()` 量測並寫進 `--cv-path-len`。

---

## 語氣與文案原則

活動站的文案有明確的功能性：**讓人知道什麼時候、在哪裡、有誰、多少錢。**

- **時間地點永遠放最前面**，而且要大。使用者來這裡第一件事就是確認能不能參加。
- **中英混排是特色不是問題**。「早鳥優惠」「All Speakers」並置很自然，
  這類活動的受眾就是這樣說話。
- **講者用全名 + 一句話頭銜**，不要寫成長篇簡介。
- **CTA 動詞要具體**：「早鳥優惠 NT$1,800」比「了解更多」有效十倍。
- **票種要寫清楚含什麼**，用 checklist 不要用段落。
- **不要用驚嘆號堆熱情**。版面已經夠活潑了，文字保持冷靜反而更可信。

分寸拿捏：**視覺很嗨，資訊很冷靜。**

---

## 視覺基礎

### 色彩

**三色漸層是整套系統的主角：**

```css
linear-gradient(160deg, #873DFF 0px, #000000, #41B983);
/*                電光紫        →  黑  →     Vue 綠   */
```

**中間穿過黑色是關鍵**——它讓紫和綠不會直接混成濁色，而是形成兩段清楚的色域。

| token | 值 | 用途 |
|---|---|---|
| `--color-primary` | `#41B983` | Vue 綠：按鈕、邊框、強調 |
| `--color-secondary` | `#35475A` | 深藍灰：次要標題 |
| `--color-accent` | `#FF7800` | 橘：票種標記、警示 |
| `--color-violet` | `#873DFF` | 電光紫，**只出現在漸層裡** |
| `--color-ink` | `#171717` | 主文（對比 17.93） |

⚠ **電光紫在色票統計裡抓不到**——它只存在於 `linear-gradient` 中。
這是「漸層色不會進 palette」的典型案例，必須從原站 CSS 挖出來。

**不要把它拿出來當獨立色塊用。**

### 字體

Noto Sans TC。**重點不在字體，在字級落差。**

```
h1  64px / 700   ← 主視覺
h3  24px / 700
p   16px / 400
sm  14px / 400   ← 輔助資訊
```

`64px` 對 `16px` 是 4 倍落差。標題負責喊，內文負責交代細節，中間沒有模糊地帶。

⚠ **標題用 700 就夠，不要用 900。** 900 在中文會糊成一團（筆畫太密），英文才撐得住。

### 圓角

**只有三種：`0` / `24px` / `pill`。** 沒有 8px 這種「中間值」——那會讓版面顯得猶豫。

⚠ **原站的圓角分佈實測是 `0px×297 / pill×3 / 24px×1`** ——
那唯一的 24px 是早鳥按鈕的 `24px 0 0 24px`（**只有左邊圓**，形成票根形狀），
已做成 `--radius-ticket-l`。

⚠ **原站的 5 張卡片全部是方角（`borderRadius: 0px`）。**
本 bundle 的卡片用 24px（`--radius-card`）是為了與票根圓角呼應，
**這是設計選擇不是原站行為**。要完全還原原站觀感，
把 `--radius-card` 設成 `var(--radius-none)`。

### 陰影

**沒有陰影。** 卡片靠 `#F1F1F1` 細線和留白分隔。

活潑的配色配上陰影會變得很俗，這是刻意的克制。

### 動態規則

⚠ **這裡有一個舊版的錯誤，2026-08-29 更正：**

| | 值 | 身分 |
|---|---|---|
| **原站元件的互動過場（實測）** | `0.15s cubic-bezier(0.4, 0, 0.2, 1)` | Tailwind `transition-colors` 預設；`computed.json` 統計到 4 筆，**全部是 0.15s** |
| 0.35s / 0.4s / 0.5s | `.page-enter-active` / `.layout-enter-active` | **Nuxt 的換頁過場**，不是元件的互動過場 |

舊版把換頁過場當成元件過場，還標成「原站實測」。

**本 bundle 的選擇**：元件過場沿用換頁過場的節奏（`--motion-fast/normal/slow`
= 0.25 / 0.35 / 0.5s），理由是活動站要「輕快」不是「即時」——
但這是**設計判斷，不是原站元件的實測值**。
真正的實測值保存在 `--motion-site: 0.15s cubic-bezier(0.4, 0, 0.2, 1)`，
想完全貼合原站就改吃它。

---

## 圖示系統

**用線性圖示或 SVG 插畫，不要用 emoji。**

- 功能圖示：Lucide / Phosphor，線寬 2px，尺寸 20px
- 顏色跟隨文字（`currentColor`），只有強調時才用 Vue 綠
- **插畫用單線稿 + 三色**（綠/紫/橘），配合 `.cv-draw` 做路徑描繪動畫

⚠ **不要抄原站的碎片 logo。** 那是 14 個 `<svg>` 組成的美術資產，
是為那場研討會畫的。可以抄動畫手法，不要抄那張圖。

---

## 字型來源與替代說明

**Noto Sans TC** — 由 Google Fonts 載入（已寫在 `tokens/fonts.css`）

- 授權：SIL Open Font License，可商用
- 字重載入 400/500/700/900

**替代順序**：Noto Sans TC → PingFang TC (macOS) → Microsoft JhengHei (Windows) → system-ui

---

## 目錄索引

```
conference-vivid/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口
├── tokens/
│   ├── colors.css                   三色漸層 + 中性色 + 深色模式
│   ├── fonts.css                    Noto Sans TC
│   ├── typography.css               大字級落差 + 漸層文字
│   ├── spacing.css                  三種圓角 + 票根圓角
│   └── motion.css                   ★ 動畫：路徑描繪、漂浮、進場、漸層流動
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.ConferenceVivid）
└── examples/
    ├── ui-kit.html                  所有元件 + 動畫展示區
    └── home.html                    範例頁：研討會首頁
```

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = ConferenceVivid.Button({ label: '立即報名', variant: 'primary' });

// 啟用動畫：量測路徑長度 + IntersectionObserver 觸發 + reduced-motion 降級
ConferenceVivid.initMotion();
```

### 元件清單

| 元件 | 說明 |
|---|---|
| `Card` | `gradient` 變體用品牌漸層（一頁最多兩處） |
| `Speaker` | **講者卡**：圓形頭像 + 全名 + 一句話頭銜 |
| `Button` | 預設外框 / `primary` 實心 / **`ticket` 票根形狀** / `ghost` |
| `Tag` | pill：預設 / `primary` / `accent` / `outline` |
| `Slot` / `Schedule` | **議程列**：時間 + 標題 + 講者 + 標籤，`type:'break'` 淡化 |
| `Ticket` | **票種卡**，`featured` 用漸層底 |
| `Nav` / `Topbar` | Topbar 有毛玻璃 |
| `Sponsor` / `Sponsors` | 贊助商 logo 牆，預設灰階 hover 才上色 |
| `Input` / `Field` | pill 形狀輸入框 |
| `HeroGradient` | 漸層區塊 |

### 動畫 API

| 函式 | 說明 |
|---|---|
| `initMotion(opts)` | 一次搞定：路徑量測 + IO 觸發 + reduced-motion 降級 + 3 秒保險 |
| `initDrawPaths(root)` | 單獨量測 SVG 路徑長度 |

動畫 class：`.cv-draw`（路徑描繪）、`.cv-float`（漂浮）、
`.cv-rise`（進場）、`.cv-stagger`（依序進場）、`.cv-gradient-animate`（漸層流動）

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 漸層**一頁最多兩處**（hero 一處 + CTA 或精選票種一處）
- 標題和內文的字級落差拉大
- 圓角只用 0 / 24 / pill
- 動畫分兩段：描繪播一次 + 漂浮無限循環
- `stroke-dasharray` 用 `getTotalLength()` 算精確值
- 進場動畫一定要有 no-JS 降級

**Don't**

```css
/* ✗ 這些會讓它變俗 */
box-shadow: 0 4px 12px rgba(0,0,0,.15);   /* 活潑配色加陰影會很俗 */
background: #41B983;                       /* 主色鋪大面積，變成廉價企業站 */
border-radius: 8px;                        /* 中間值圓角，兩邊不討好 */
animation: bounce 1s infinite;             /* 彈跳太吵，這站的動態是「輕柔漂浮」 */
transition: all 0.15s;                     /* 太快，活動站要輕快不是即時 */
```

- 不要把電光紫拿出來當獨立色用——它只屬於漸層
- 不要用 emoji 當圖示
- **不要抄原站的碎片 logo**

---

## 內頁版面規則（probe-pages 實測）

探測 4 個頁面（`/`、`/about`、`/agenda`、`/speakers`，origin `https://api.example.com/`）。

| 頁面 | 主容器 | 行寬 measure | 標題 | 二欄 | 文字量 | header / nav / footer |
|---|---|---|---|---|---|---|
| `/` | 1440px（100%） | null | h1:16px×1、h2:64px×4、h3:24px×14 | 無 | 664 | 101 / 101(relative) / 1210 |
| `/about` | 1440px（100%） | **1464** | h1:16px×1、h2:64px×3 | 無 | 807 | 101 / 101(relative) / 1210 |
| `/agenda` | 1440px（100%） | null | **（無標題）** | 無 | **13** | **無 / 無 / 無** |
| `/speakers` | 1440px（100%） | null | h1:16px×1、h2:64px×1 | 無 | 497 | 101 / 101(relative) / 1210 |

**內頁跟首頁哪裡不一樣（這是 probe-pages 存在的理由）：**

1. **主容器規則跨頁完全一致** —— 四頁都是 1440px 佔滿 100%，沒有任何頁面收窄。
   對照 GOV.UK「首頁 h1 64px 但內頁一律 48px」那種模式，**這個站沒有內頁降級**。
2. **h1 一律 16px，h2 才是視覺標題（64px）** —— 四頁都一樣。
   h1 被拿來當非視覺的語意標題用，真正「大字」永遠是 h2。
3. **標題密度是唯一的差異**：首頁 h3 有 14 個（議程列），
   `/speakers` 只有 1 個 h2，`/about` 3 個 h2 —— 內頁是「單一長條內容」，首頁是「多區塊拼盤」。
4. **`/about` 是唯一量到 measure 的頁面：1464px** ——
   換句話說原站內文**沒有行寬上限**，整段跟著容器攤平。
   ⚠ 本 bundle 刻意**不照做**：`--measure: 38rem`（608px）。
   1464px 的行寬一行超過 80 個中文字，長文完全不可讀。
   這是設計判斷，不是原站行為。
5. **`/agenda` 是空殼**：0 標題、文字量 13、header/nav/footer 全部量不到。
   推測是純 client-side render 且探測當下尚未載入（**推測，非實測結論**）。
   ⚠ 因此「議程頁的版面規則」這份 bundle **沒有原站依據**，
   `Schedule` / `Slot` 元件的版面是自行設計的。

---

## 互動元件（probe-interactive 實測）

**已探測，結果為空 —— 抓到 0 個互動元件。**

卷宗的 `note` 原文：

> 已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）

這是**有效結果，不是失敗**（G-9）。搭配 capture 的其他數字一起看，這個結論站得住：

| 佐證 | 數值 |
|---|---|
| hover / focus 狀態擷取 | **0 筆** |
| `<button>` 元素數（`page.html`） | **0 個** —— 全站只用超連結 |
| 陰影統計 | **空陣列** —— 沒有任何浮層 |
| z-index 線索 | 只有按鈕自身的 `z-10` / `z-30`（Tailwind），沒有 modal 層 |

**推論（不是實測）**：這是**內容集中在首頁**的活動站，資訊全部攤在頁面上，
本來就不需要下拉、手風琴或 Modal。

**因此本 bundle 的所有互動樣式都是自己設計的**，沒有原站依據：
`:hover`（卡片上移 3px、按鈕反白）、`:focus-visible`（Vue 綠 2px outline）、
`.cv-topbar` 的毛玻璃。這些在 README 的其他段落沒有標「實測」兩個字。

---

## 響應式斷點（probe-responsive 實測）

**CSS 宣告的斷點**（依規則數排序）：

| 斷點 | 規則數 | Tailwind 對應 |
|---|---|---|
| `min-width: 768px` | **390** | `md` |
| `min-width: 1024px` | 68 | `lg` |
| `min-width: 480px` | 26 | （自訂） |
| `min-width: 1280px` | 20 | `xl` |

**實測會換版的斷點（前後 1px 真的改了東西）：0 個。**

三個量測寬度的結果完全一致：

| 寬度 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 3（`div.flex`） | 16px | 顯示 | **11%** |
| 768px | 100% | 3 | 16px | 顯示 | 1% |
| 1440px | 100% | 3 | 16px | 顯示 | 0% |

**怎麼讀這張表**：原站是流體排版，`clamp()` 與 `flex` 撐開，
沒有離散的換版點。**這本身就是設計決定，不是缺陷。**

⚠ **但 390px 的 11% 橫向溢出是原站的實際缺陷** ——
窄螢幕會出現水平捲軸。本 bundle **不複製這個行為**：
`styles.css` 有 `html, body { max-width: 100%; overflow-x: hidden; }`。

**本 bundle 的斷點（2026-08-29 對齊）**：只有一個 `max-width: 767.98px`，
從舊版的 640px 改成 **768px**，因為那是原站規則數最多的斷點（390 條）。
640px 是 Tailwind 的 `sm`，原站幾乎沒用到。

---

## 深淺主題（probe-theme 實測）

**`dualTheme: true` —— 原站真的有雙主題**（不是補的）。

| | 底色 | 文字 | 來源 |
|---|---|---|---|
| 淺色 | `#FFFFFF` | `#171717` | `body` |
| 深色 | `#020517` | `#FAFAFA` | `body` |

**切換機制實測**：

| 欄位 | 值 |
|---|---|
| `method` | **`加上 .dark`** |
| `classes` | `["dark", "light"]` |
| `attrs` | `[]` —— 不用 data 屬性 |
| `prefersColorScheme` | **`false`** —— 原站沒有媒體查詢 |
| `storageKeys` | `[]` —— 探測不到 localStorage key |
| `changedVars` | `[]` —— 切換前後 CSS 變數值沒變 |

**兩個要注意的地方：**

1. **`changedVars` 是空的**，唯一被記錄的變數 `--gradient-gold` 在兩套主題下值一模一樣。
   代表原站的深色模式**不是靠 CSS 變數換值**，而是靠 Tailwind 的 `dark:` 前綴
   逐條寫死在 utility class 上。所以 probe 只能量到 body 的底色與文字色，
   **其餘 token（邊框、次要文字、卡片底）原站沒有可對照的值**。

2. **本 bundle 只有 `--color-bg` / `--color-ink` 是原站實測值**，
   其餘六個深色 token（`surface` / `surface-alt` / `border` / `border-mid` /
   `ink-muted` / `ink-dim` / `secondary`）是**依 #020517 的藍調推導出來的**，
   不是原站的值。這些在 `colors.css` 已標註。

**本 bundle 的實作**（比原站多做兩件事，都標明是補的）：

- `[data-theme="dark"]` **和** `.dark` 兩個選擇器都掛（原站只有 `.dark`）
- 補上 `@media (prefers-color-scheme: dark)` —— **原站沒有**。
  理由：第一次進站時還沒有偏好紀錄，此時該跟隨作業系統而不是硬套一套。
  `theme.restore()` 在沒存過偏好時**什麼都不做**，正是為了不蓋掉這個媒體查詢。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 | 處理 |
|---|---|---|---|---|
| 1 | 「過場都在 `0.25s ~ 0.5s`，**原站實測**」（`spacing.css` 寫「原站實測 0.35s ~ 0.5s」） | `computed.json` 的 transition 統計只有 **0.15s**（cubic-bezier(0.4,0,0.2,1) ×3、opacity ×1）。0.35s/0.4s/0.5s 在 `styles.css` 裡的身分是 **Nuxt 換頁過場**（`.page-enter-active` / `.layout-enter-active`，2489/2485/2487 行） | 把「換頁過場」當成「元件互動過場」，而且用「實測」兩個字包裝 —— G-7 那個錯誤的同型復發 | 保留 0.25/0.35/0.5s 為 bundle 的設計選擇並註明「非原站元件實測值」；新增 `--motion-site: 0.15s cubic-bezier(0.4,0,0.2,1)` 保存真正的實測值 |
| 2 | pill 按鈕 `font-weight: 500`、`padding: var(--space-sm) var(--space-xxl)`（14px / 56px） | 「All Speakers」實測 **`font-weight: 700`**、**`padding: 12px 48px`**、`letter-spacing: 0.42px` | 用整理過的 `--space-*` 尺標去湊，而那組尺標是規律化過的版本，跟按鈕實際內距對不上 | 改為 700 + 新增 `--btn-pad-y: 12px` / `--btn-pad-x: 48px` |
| 3 | 票根按鈕 `padding: var(--space-md) var(--space-sm) var(--space-md) var(--space-lg)`（19/14/19/24） | 原站實測 **`19px 13px 19px 24px`**（右側 13px 不是 14px） | 同上：拿尺標湊，右內距差 1px | 直接寫實測值 |
| 4 | 「圓角**只有三種**：0 / 24px / pill」＋ 卡片用 `--radius-lg: 24px` | 圓角分佈實測：**0px×297 / pill×3 / 24px×1**。那唯一的 24px 是**票根按鈕**，不是卡片。5 張卡片全部 `borderRadius: 0px` | 「系統只有三種圓角」是對的，但把 24px 套到卡片上是**推論不是實測** —— 而且原站卡片是方角 | ⚠ **不刪 24px**（G-8：值有立足點，只是指的對象錯）。改成新增 `--radius-card: 24px` 並註明「這是本 bundle 的選擇，原站卡片是 0px」 |
| 5 | 斷點 `max-width: 640px` | 原站宣告的斷點是 768(390 條) / 1024(68) / 480(26) / 1280(20)，**沒有 640** | bundle 自己選了 Tailwind `sm`，沒對照 `responsive.json` | 對齊到 **767.98px**（原站規則數最多的 md） |
| 6 | 「原站是**單頁式**活動站」 | `page-patterns.json` 有 **4 個頁面**（`/`、`/about`、`/agenda`、`/speakers`） | 只看首頁截圖下的結論 | 改寫為「內容集中在首頁的多頁活動站」，並補上內頁版面段落 |
| 7 | 「深色模式是本 bundle **新增的，原站沒有**」（README 已知限制第 5 條） | `dualTheme: **true**`，原站有，`#020517` / `#FAFAFA` | README 的已知限制沒跟著 `colors.css` 一起更新 —— `colors.css` 寫的是「原站有（實測 probe-theme）」，兩處自相矛盾 | 改為「原站有雙主題；本 bundle 補的是媒體查詢與 `[data-theme]` 選擇器」 |
| 8 | `.cv-nav a`（特異性 0,2,0）無排除 | —— | 不是資料矛盾，是 KNOWN-ISSUES #13 的同型隱患：會蓋掉 topbar 裡 `.cv-btn` 的文字色 | 改成 `.cv-nav a:not(.cv-btn):not(.cv-tag)` |

**逐項比對後確認無矛盾的項目**（查過，沒問題）：

- 主色 `#41B983`、深藍灰 `#35475A`、橘 `#FF7800`、電光紫 `#873DFF`、主文 `#171717`
  —— 全部對得上 `computed.json` 的色票與原站 CSS 變數（`--color-primary: 153 48% 49%` = `#41B983`）
- 三色漸層 `linear-gradient(160deg, #873DFF 0px, #000000, #41B983)` —— 與按鈕實測的 `backgroundImage` 逐字相同
- h2 64px/700/76.8px、h3 24px/700、p 14px/400/22.4px —— 與字級實測一致
- 「h1 實測 16px，本 bundle 依視覺階層改成 64px」—— 實測值確實是 16px，且已誠實標明是改的
- **無陰影** —— 陰影統計是空陣列 ✓
- 容器 1408px —— 與 `spacing.containerMaxWidth` 一致
- 兩組 keyframes（`airplane-draw` / `airplane-float`）—— 與卷宗的 keyframes 逐格相同
  （框架產生的 `enter` / `exit` 已正確排除，那是 Tailwind 的）
- `prefersReducedMotion: true` —— 原站有做，本 bundle 保留 ✓

### 擷取健康度：查證結論（sampleHealth 按鈕 2 個 < 5）

**結論：是「真的沒有」，不是「抓不到」。**

| 檢查項 | 結果 |
|---|---|
| `page.html` 的 `<button>` 數量 | **0 個** —— 全站用 `<a>`（23 個） |
| 抽到的 `cls` 有無第三方名稱（`mkto` / `geo-` / `onetrust` / `truste_` / `intercom`） | **無**。兩個都是原站的 Tailwind class（`gold-stroke fixed bottom-12…`、`absolute bottom-0 left-1/2…`） |
| 有無自訂標籤（Web Components / shadow DOM，IBM 那種根因） | **無**。這是 Nuxt/Vue SSR，DOM 是一般 HTML |
| `viewport.png` 有無 modal / 遮罩 / 聊天機器人 | 無 |
| 卡片 | 5 個（≥3，健康） |

KNOWN-ISSUES 的全庫普查（2026-08-28）已把 `vue-conf-tw` 歸在
**「站本身就沒按鈕」** 那一類，與本次查證一致。

⚠ **因此「2 個按鈕」是全部樣本，不是抽樣。**
本 bundle 的 `--ghost` / `--sm` / `disabled` 三種按鈕變體**沒有原站依據**，是補的。

### 進場動畫回歸驗證（pitfall #5c，第一版最嚴重的坑）

第一版的災難：`animation: cv-rise .5s ease backwards` + `animation-play-state: paused`
讓元素永久停在 `opacity: 0`，UI Kit 截圖裡講者卡整區空白。

**修法仍在，且本次以 headless 實測確認沒有回歸：**

| 檢查 | motion.css | components.bundle.js |
|---|---|---|
| 預設不掛動畫 | ✓ 動畫只寫在 `.cv-motion-ready .cv-rise` 底下 | —— |
| JS 確認環境後才加 class | —— | ✓ `document.documentElement.classList.add('cv-motion-ready')` 在 reduced-motion / 無 IO 的早退之後 |
| reduced-motion / 無 IO 直接顯示 | ✓ `@media (prefers-reduced-motion)` 補 `opacity: 1` | ✓ `targets.forEach(el => el.classList.add('is-started')); return;` |
| 3 秒保險 | —— | ✓ `setTimeout(…, opts.fallbackDelay || 3000)` |

**實測結果**（headless Chrome 量 computed `opacity`，不是用眼睛看）：

| 情境 | ui-kit.html | home.html |
|---|---|---|
| JS 正常執行 | 11 個動畫目標，**0 個 opacity < 0.9**，`cv-motion-ready: true` | 12 個目標，**0 個隱形** |
| **JS 完全停用**（`Emulation.setScriptExecutionDisabled`） | 7 個目標，**0 個隱形**，`cv-motion-ready: false` | 4 個目標，**0 個隱形** |

JS 停用時 `cv-motion-ready` 不存在 → 進場動畫的規則整條不生效 → 內容直接顯示。
**這正是修法要達成的行為。**

---

## 已知限制

- **內容集中在首頁的多頁活動站**（`/`、`/about`、`/agenda`、`/speakers` 共 4 頁），
  元件偏少（**2 按鈕 / 5 卡片，且已查證是全部樣本不是抽樣**）。
  做多頁應用時需自行擴充表單、表格
- 電光紫只存在於漸層中，色票統計抓不到——已在 `colors.css` 補上
- 間距尺標信心低（0.53），原站用 Tailwind 預設但沒嚴格遵守，本 bundle 已整理成規律版本。
  ⚠ **但按鈕內距不吃這組尺標**，改用原站實測值（`--btn-pad-*`、票根寫死 `19px 13px 19px 24px`）
- 原站 h1 實測 16px（用在非視覺標題上），本 bundle 依實際視覺階層改成 64px
- **原站有雙主題**（`dualTheme: true`，`#020517` / `#FAFAFA`，靠 `.dark` class）。
  本 bundle 補的是 `@media (prefers-color-scheme)` 與 `[data-theme]` 選擇器 ——
  這兩項原站沒有。⚠ 深色模式只有底色與文字色是原站實測值，其餘六個 token 是推導的
- **卡片圓角 24px 是設計選擇，不是原站值**（原站卡片實測 `0px`）。
  要完全還原原站觀感把 `--radius-card` 設成 `var(--radius-none)`
- 互動元件探測結果為 0，所以 hover / focus / 毛玻璃 **全部是自己設計的**
- `/agenda` 探測到的是空殼（文字量 13、無 header/nav/footer），
  `Schedule` / `Slot` 元件的版面**沒有原站依據**

---

## 來源

拆解自 [v-conf.vue.tw](https://api.example.com/)（2026-08-21 擷取）。

還原度已驗證：色彩基準 2/2、排版 5/5、圓角通過、**特徵 CSS 2/2**（實測注入後生效），
lint 0 errors。
