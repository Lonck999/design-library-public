# Midnight Precision

> 暗黑科技：近黑底、1px inset 描邊分層、超緊字距的巨大標題、克制到幾乎無色。
> 用於開發者工具、SaaS 產品官網、儀表板，或任何高密度資訊介面。

---

## 這套系統在做什麼

**它用 1px 的線把畫面切開，而不是用顏色。**

深色介面最常見的失敗是「所有東西都糊在一起」。這套系統的解法不是加陰影或提高色差，
而是用**極低對比的 1px 描邊**（`#23252A`，只比底色亮一點點）畫出每個區塊的邊界。

| 一般深色介面 | Midnight Precision |
|---|---|
| 用色差分層（#111 / #222 / #333） | **四階近黑**（08 / 0F / 10 / 12），色差不到 3% |
| 陰影做浮起 | `inset 0 0 0 1px` 描邊 |
| 品牌色當主視覺 | 幾乎無色，強調色只用於插圖 |
| 標題 `font-weight: 700` | **510 / 590**（可變字重的中間值） |

---

## ⚠️ 兩個容易寫錯的地方

### 1. `510` 和 `590` 不是打錯

這是可變字體（Inter Variable）才做得到的字重——比 500 重一點但不到 600 的那個微妙位置。

**用 `600` 會顯得太粗太商業。** 這是整套系統質感的關鍵。

退回靜態字體時只能用 500/600，質感會差一截。

### 2. 描邊要用 `inset shadow`，不是 `border`

```css
box-shadow: inset 0 0 0 1px #23252A;   /* ✓ 不佔 box model */
border: 1px solid #23252A;             /* ✗ hover 換色時會位移 1px */
```

`inset 0 0 0 1px` 不佔 box model，所以 hover 切換描邊顏色時**不會造成版面抖動**。

本 bundle 的 `components.css` 兩者都寫了：`border` 保證邊界在任何情境下都畫得出來，
`inset` 負責 hover 時的無痛切換。

---

## 語氣與文案原則

**寫給知道自己在做什麼的人看。**

- **標題是完整陳述句**。「The system for product development」——不是「強大的專案管理工具」。
- **不要解釋基本概念**。使用者是工程師和 PM，不需要告訴他們什麼是 issue。
- **具體的動詞**。「Plan」「Build」「Ship」比「提升團隊效率」有力。
- **副標一行講完價值**，不要鋪陳。
- **產品名詞用原文**：issue、cycle、triage、roadmap，硬翻成中文反而難懂。
- **數字要精確**。「p99 latency」比「速度很快」可信。

分寸拿捏：**冷靜、精確、不推銷。像產品文件的第一段。**

---

## 視覺基礎

### 色彩

**四階近黑，肉眼幾乎分不出差別：**

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#08090A` | 頁面底 |
| `--color-surface` | `#0F1011` | 卡片 |
| `--color-surface-hi` | `#101112` | 面板、hover |
| `--color-surface-top` | `#121314` | 最上層：彈出、選單 |

**這四個色差不到 3%。** 分層真正靠的是描邊，色差只是輔助。
不要為了「看得清楚」把色差拉大——那會變成一般的深色網站。

**文字四階**：`#F7F8F8`（主文，不是純白）→ `#D0D6E0` → `#8A8F98` → `#62666D`。

⚠ **強調色的角色本次更正**（見〈舊版與新資料的對照〉第 4 列）：

| 色 | 舊版說法 | 原站實測的真實角色 |
|---|---|---|
| `#F79CE0` 粉 | 「只用在插圖」 | **`--token-keyword`**：程式碼關鍵字 |
| `#F7BF8B` 琥珀 | 「只用在插圖」 | **`--token-variable`**：程式碼變數 |
| `#E4F222` 萊姆 | 「只用在插圖」 | ✓ 成立：客戶推薦卡的內聯底色（同組還有 `#1C85E8` 藍） |

**所以「不進介面」只對萊姆綠成立**，粉與琥珀本來就是程式碼區塊的色。
但**通則仍然成立**：不要讓這三個色進入按鈕、連結、標籤的配色，
它們的位置是「程式碼」與「客戶引言卡」這兩個明確劃出來的區域。

### 字體

Inter Variable，可變字重。

**最具識別度的是字距與字重的組合：**

```css
h1 { font-size: 64px; font-weight: 510; letter-spacing: -0.022em; line-height: 1; }
h2 { font-size: 48px; font-weight: 510; letter-spacing: -0.022em; line-height: 1; }
```

`-0.022em`（= `-1.408px` @ 64px）——**字級越大，字距收得越緊**。
這是專業排版的做法，大字不收字距會顯得鬆散業餘。

`line-height: 1` 讓大標題成為一個緊密的視覺塊體。

⚠ 中文沒有可變字重，510/590 會被四捨五入到 500/600，中英混排時字重會有肉眼可見的落差——
**中文標題建議統一用 600**。

### 圓角

**用途分明，且大多對得上原站的具名 token：**

| 值 | 用途 | 原站對照 |
|---|---|---|
| `4px` | 標籤、小徽章 | `--radius-4`，實測 21 次 |
| `6px` | 小元件 | `--radius-6`，實測 13 次 |
| `8px` | 按鈕、輸入框 | `--radius-8`，實測 **30 次** |
| **`9px`** | **卡片** | ⬅ **實測 18 次，本次才補上**（原本卡片誤用 12px） |
| `12px` | 面板、產品 UI 外框 | `--radius-12` / `--app-radius`，實測 26 次 |
| `22px` | 大面板／截圖容器 | ⚠ **不在圓角分佈裡**，只有 1 個 `border-radius` 命中。保留但降級 |
| `pill` | 主要 CTA | `--radius-rounded`，實測 **111 次** |

⚠ 原站的完整具名尺標還有 `--radius-16` / `--radius-24` / `--radius-32`，
本 bundle 沒有納入（首頁上量不到）。

### 陰影 —— 描邊才是主角

實測原站的 shadow 值：

```css
inset 0 0 0 1px #23252A;              /* 分層描邊，最常用 */
0 0 0 1px rgba(0, 0, 0, 0.2);         /* 外描邊 */
0 1.2px 0 rgba(0, 0, 0, 0.03);        /* 極淡的下緣線 */
0 2px 4px rgba(0, 0, 0, 0.4);         /* 唯一的真陰影，用於浮層 */
inset 0 0 12px rgba(0, 0, 0, 0.2);    /* 內部暗角 */
```

產品截圖用「外描邊 + 內暗角」的組合——內暗角讓截圖邊緣往內收，
避免亮色截圖在深底上「浮出來」太多。

### 動態規則

```css
--easing: cubic-bezier(0.25, 0.46, 0.45, 0.94);   /* easeOutQuad */
```

起步快、收尾慢，**沒有回彈**。時間 `.1s ~ .16s`，快到幾乎察覺不到。

---

## 圖示系統

**用線性圖示（Lucide、Phosphor），線寬 1.5px，尺寸 16px。**

規格：

- 顏色一律 `--color-ink-3`，hover 時變 `--color-ink`
- **不要用彩色圖示**，包括品牌色
- 與文字並排時 `gap: var(--space-sm)`（8px）
- Logo 用 CSS 幾何圖形或單色 SVG（範例頁的 `.brand__mark` 是白灰漸層方塊）

⚠ 線寬 2px 以上的圖示在這個系統裡會顯得太重——整體視覺重量是很輕的。

---

## 字型來源與替代說明

**Inter** — 由 Google Fonts 載入（已寫在 `tokens/fonts.css`）

- 授權：SIL Open Font License，可商用
- ⚠ **必須載入可變版本**（`wght@100..900`）才有 510/590

**Berkeley Mono**（程式碼）是商業字型（$75 買斷）。
本 bundle 的 fallback 是 **JetBrains Mono**（免費，OFL），字身比例接近，質感差異不大。

**替代順序**：Inter → SF Pro Display (macOS) → Segoe UI (Windows) → system-ui

中文會 fallback 到 PingFang TC / Noto Sans TC。

---

## 目錄索引

```
midnight-precision/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口
├── tokens/
│   ├── colors.css                   四階近黑 + 描邊三階 + 文字四階
│   ├── fonts.css                    Inter Variable（含可變字重說明）
│   ├── typography.css               字距/字重組合 + clamp() 響應式
│   └── spacing.css                  4px 基數、七階圓角、描邊與陰影 token
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.MidnightPrecision）
└── examples/
    ├── ui-kit.html                  所有元件的展示板
    └── home.html                    範例頁：SaaS 產品首頁
```

（本系統字體由 CDN 載入，無 assets 目錄。）

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = MidnightPrecision.Button({ label: 'Sign up', variant: 'primary' });

el.appendChild(MidnightPrecision.create.List({ items: [
  { id: 'ENG-142', title: 'Fix rate limiting', tag: 'In Progress',
    tagVariant: 'warn', dot: true, avatar: 'LK', href: '/issue/142' }
]}));
```

### 元件清單

| 元件 | 說明 |
|---|---|
| `Panel` | `top` 最上層色 / `lg` 大圓角大內距 |
| `Card` | hover 換描邊色，不位移 |
| `Button` | 預設描邊 / **`primary` 白底黑字 pill** / `ghost` |
| `Tag` | 預設 / `solid` / `ok` `warn` `error`（可加 `dot`） |
| `Avatar` / `Avatars` | 單個或**疊加顯示** |
| `Input` / `Textarea` / `Field` | focus 時描邊變亮 |
| `Nav` / `Topbar` | Topbar 有 `backdrop-filter` 毛玻璃 |
| `Breadcrumb` | 用 `/` 分隔 |
| `Figure` | **外描邊 + 內暗角**，產品截圖專用 |
| `CodeBlock` | 含語法高亮 |
| `List` / `Row` | **高密度資訊列**，dark-tech 最常見的版面 |
| `SurfaceFx` | **顆粒疊層 + 游標邊框高光**（原站實測，見〈互動元件〉）。用 `SurfaceFx.bind()` 啟用游標追蹤 |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 用 `inset 0 0 0 1px` 做分層
- 底色四階都在 `#08` ~ `#12` 之間
- 標題字重 510/590，字距 `-0.022em`
- **主要 CTA 用最亮的白**，不用品牌色
- 動效控制在 `.1s ~ .16s`
- 數字用 `font-variant-numeric: tabular-nums`（`.mp-tnum`）

**Don't**

```css
/* ✗ 這些會讓它變成一般的深色網站 */
background: #1A1A1A;                      /* 底色太亮 */
border: 2px solid #444;                   /* 描邊太粗太亮 */
font-weight: 700;                         /* 太粗太商業 */
letter-spacing: normal;                   /* 大標題不收字距 */
box-shadow: 0 4px 20px rgba(0,0,0,.5);    /* 深色介面用大陰影看不出來 */
color: #7C3AED;                           /* 品牌色當主視覺 */
```

- **不要用發光（glow）效果**——那是 cyberpunk，不是這個
- 不要讓強調色進入介面配色
- 不要用純白 `#FFF` 當內文色，太刺眼

---

## 內頁版面規則（probe-pages 實測）

`probe-pages` 走訪 4 個路徑（`/`、`/homepage`、`/customers`、`/pricing`），
origin `https://api.example.com/`。**這站的內頁跟首頁「骨架完全一樣、內容尺度不一樣」：**

| 項目 | 首頁 `/` | `/customers` | `/pricing` |
|---|---|---|---|
| 主容器 | 1440px (100%) | 1440px (100%) | 1440px (100%) |
| header / nav / footer | 73px / 72px `static` / 494px | **完全相同** | **完全相同** |
| **h1** | **64px** | **48px** | **48px** |
| **h2** | 48px × 8 | **72px × 1** ⬅ 比 h1 還大 | **72px × 1** |
| h3 | 20px × 6 | 13px × 5 | 24px × 9 |
| **行寬 measure** | 557 | **1282** ⬅ 兩倍多 | `null`（沒有連續段落） |
| twoCol | 無 | 無 | 無 |
| 文字量 | 8073 | 4217 | **2649** |

**四條可直接套用的規則：**

1. **只有首頁的 h1 是 64px。** 內頁一律 **48px**（`/customers`、`/pricing` 都是）。
   跟 GOV.UK「首頁 64 內頁 48」是同一個模式。
2. **內頁的 h2 比 h1 大（72px vs 48px）。** 這不是錯 ——
   內頁的 h1 是頁面標題（小、放在頂部），h2 才是視覺主角
   （大數字／大引言，例如客戶案例頁的成效數字）。
   **不要照抄「h1 一定最大」的預設。**
3. **`/customers` 的行寬 1282 是首頁的 2.3 倍。** 案例頁是長文，
   讓文字塊撐滿容器；首頁 557 是刻意收窄的行銷排版。
   `--measure: 42rem`（672px）是**本 bundle 的長文設定**，
   跟首頁的 557 接近，**跟案例頁的 1282 差很遠** —— 這是刻意的
   （1282 的行寬以閱讀性而言太寬，README 這裡照實記錄，不照抄）。
4. **header / nav / footer 四頁完全一致**（73 / 72 / 494），
   `<nav>` 是 `static` 不是 sticky —— 本 bundle 的 `.mp-topbar` 用了
   `position: sticky`，**跟原站不同，這是刻意的加強**，見「已知限制」。

⚠ `/homepage` 與 `/` 的量測值幾乎一模一樣（文字量 8073 vs 8075），
**是同一頁的兩個網址**。所以實際的內頁樣本數是 **2**（`/customers`、`/pricing`），
不是 3。

---

## 互動元件（probe-interactive 實測）

`probe-interactive` 2026-08-29 在首頁抓到 **10 個**候選。
**其中 8 個 `looksReal: false`，只有 2 個為 true** ——
而這 2 個我**回原站 `styles.css` 逐一查證過 class 名，確認是第一方樣式**
（不是只信 probe 的判定）。

### ✅ 兩個查證後成立的（已寫成 CSS）

**1. Grain 顆粒疊層** ← 觸發器「Inbox」

| 欄位 | probe 實測 | 原站 CSS 查證 |
|---|---|---|
| cls | `SPbJba_grain SPbJba_grainSubtle WS84WW_grainOverlay` | 三個 class 全部在 `styles.css` 裡找到 |
| box | 1318×718 @(61,528) | — |
| position / z-index | `absolute` / **2** | `.WS84WW_grainOverlay { z-index: 2 }` ✓ |
| opacity | **0.6** | `.SPbJba_grainSubtle { opacity: .6 }` ✓（基底 `.SPbJba_grain` 是 .9） |
| radius | 12px | `border-radius: inherit` |
| bgImage | `url(…/grain-default.png)` | `.WS84WW_grainOverlay` 的 `background-image` ✓ |
| 另外查到的 | — | `mix-blend-mode: overlay`、`background-size: 256px 256px`、`:after { background: #ffffff0f }` |

**本 bundle 的實作**：`.mp-grain`（`components.css`）。
`mix-blend-mode`、`background-size`、`opacity`、`z-index`、`:after` 疊層全部照抄；
**唯一改動是顆粒圖**——原站是外部 PNG，本 bundle 改用 SVG `feTurbulence`
就地產生，避免外部資源依賴（KNOWN-ISSUES #1 的教訓）。

**2. Shine 游標邊框高光** ← 觸發器「Reviews」

| 欄位 | probe 實測 | 原站 CSS 查證 |
|---|---|---|
| cls | `WS84WW_shine Fzcv4W_shine` | 兩個都找到 |
| box | 1320×720 @(60,527)，`absolute` | — |
| border | **`1px solid #FFFFFF @0.08`** | `border: 1px solid var(--color-border-translucent-strong)`，該變數 = `#ffffff14` ✓ |
| radius | **12px** | `.WS84WW_shine { border-radius: var(--app-radius) }`，`--app-radius: 12px` ✓ |
| probe 沒抓到但 CSS 裡有 | — | `--shine-beam-length: 200px`、`mask-image: radial-gradient(ellipse … at var(--mask-x) var(--mask-y), #000 0%, #0009 30%, #0003 50%, #0000 70%)` |

**這是「跟著游標走的邊框高光」**：整圈 1px 白 8% 描邊被 radial-gradient 遮罩切掉，
只有游標附近那一段亮起來。**probe 只量得到靜態的 border 與 radius，
量不到遮罩** —— 這一段是回原站 CSS 才補上的。

**本 bundle 的實作**：`.mp-shine` + `MidnightPrecision.SurfaceFx.bind()`
（JS 更新 `--mask-x` / `--mask-y`）。`prefers-reduced-motion` 時不綁事件，
高光固定在中央。

用法：

```js
el.innerHTML = MidnightPrecision.SurfaceFx({ raw: true, content: '<img src="…">' });
MidnightPrecision.SurfaceFx.bind(el);
```

### ❌ 八個 `looksReal: false`（不寫進 bundle）

| 觸發器 | 抓到的 | 駁回理由（`rejectReasons` 原文摘要） |
|---|---|---|
| Linear（`aria-haspopup`）×2 | `div[role=presentation]` 1440×900 `fixed`，子元素 0 | 無可見樣式；**尺寸剛好等於視窗**，像定位殼不是面板 |
| Linear（`aria-haspopup`） | `textarea._8fVXdW_editableTextarea` 784×432 | 無可見樣式 —— **這是產品截圖裡的輸入框，不是浮層** |
| Schedule for later | `span.qM9FAa_messageText` 275×20 | 無可見樣式；`static`、無 `aria-controls` |
| Edit code lines | `div.MwJdiW_container` 1344×578，border 1px #FFF@.08、radius **22px** | 有樣式但 `relative`、無 `aria-controls` —— 是頁面既有區塊 |
| Edit code lines › ENG-2039 | 同一個 `textarea` 784×432 | 無可見樣式（重複命中） |
| Inbox › Linear | `div[role=presentation]` 1440×900 `fixed` | 同第 1 列 |
| Inbox › Search workspace | `div._8qPNDW_text` 188×32 | 無可見樣式；`static`、無 `aria-controls` |
| Projects | `button.Midl_q_moreButton` 76×28 | 無可見樣式；`static`、無 `aria-controls` —— **這是按鈕本身，不是它打開的東西** |

> ⚠️ 「尺寸剛好等於視窗」「沒有任何可見樣式」是誤判的招牌症狀（KNOWN-ISSUES #14）。
> 特別注意：**這站首頁嵌了一整個產品 UI 的互動 demo**，
> 所以 probe 點到的很多東西是「demo 內部的元素」而不是「網站的浮層元件」。

---

## 響應式斷點（probe-responsive 實測）

**CSS 裡宣告的斷點**（依規則數，共 8 個，注意**幾乎全是 `max-`**）：

```
max-640px(147)  max-1024px(91)  max-768px(57)  max-1280px(35)
min-1536px(7)   max-600px(7)    max-928px(5)   min-1281px(3)
```

**實測會換版的只有 3 個**：

| 斷點 | 實測變化 |
|---|---|
| **640px** | 一行欄數 **2 → 4**（`div.Jmh1Wq_inner`）；h1 **38px → 56px** |
| **768px** | **nav 方向 `column` → `row`** |
| **1024px** | 一行欄數 **4 → 6**；h1 **56px → 64px** |

三個尺寸的完整量測（**皆無橫向溢出，溢出率 0%**）：

| 視窗 | 主容器 | 一行欄數 | h1 | nav |
|---|---|---|---|---|
| 390px | 100% | 2（`ul.TZTsQG_list`） | **38px** | 顯示 |
| 768px | 100% | 4（`div.Jmh1Wq_inner`） | **56px** | 顯示 |
| 1440px | 100% | 6（`div.Jmh1Wq_inner`） | **64px** | 顯示 |

**本次依此做的兩處實質修正：**

1. **h1 / h2 從 `clamp()` 改成階梯式。**
   舊的 `clamp(2.25rem, 6vw, 4rem)` 在 768px 算出 **46px**，
   實測是 **56px**，差 10px。原站根本不是流體縮放，
   是在 640 / 1024 兩個斷點上跳階 —— `typography.css` 已改成照實測跳階。
   （h2 的行動版尺寸原站沒量到，那兩階是**補的**，已在檔內標明。）
2. **`.mp-nav` 補上 768px 的方向切換。**
   bundle 原本的 nav 永遠橫排，實測原站 <768px 是 `column`。

> ⚠️ 這站的斷點清單**幾乎全是 `max-`**（8 個裡 6 個），
> 跟大多數 mobile-first 的站相反 —— 它是 desktop-first 寫法。
> 但本 bundle 的兩處修正仍用 `min-width`（mobile-first），
> **這是刻意的差異**：bundle 的預設值是行動版，加大才覆蓋。

---

## 深淺主題（probe-theme 實測）

```
dualTheme: true
mechanism: { prefersColorScheme: true,
             attrs:   ["data-theme=\"dark\"", "data-sonner-theme=\"dark\""],
             classes: ["light", "dark"],
             storageKeys: [] }
淺色: bg #FFFFFF / ink #282A30 / isDark false
深色: bg #08090A / ink #F7F8F8 / isDark true
```

### 🔴 舊 README 說 Linear「沒有淺色模式」—— 那是錯的

這是本次重建最重要的一條更正，詳見下方對照表第 1 列。
**原站有雙主題，切換機制是 `[data-theme="light"]`，而且也吃系統偏好
（`prefersColorScheme: true`）。**

更值得記的是：舊版**自己跟自己矛盾** ——
`tokens/colors.css` 的註解說「我原本寫沒有淺色模式，那是錯的」，
但 README 的「已知限制」同一時間又在講「原站的淺色模式看起來比深色平」。
一份文件裡同時有「沒有」和「原站的淺色模式如何如何」兩種說法，
代表**當初兩句話都不是量出來的**。

### 實測只量到 4 個值

| 模式 | bg | ink | isDark |
|---|---|---|---|
| 淺色 | **`#FFFFFF`** | **`#282A30`** | false |
| 深色 | **`#08090A`** | **`#F7F8F8`** | true |

**這四個值 bundle 全部對上了。** 但——

> 🟡 **probe 只量到 bg 與 ink。**
> `tokens/colors.css` 的淺色模式裡，除了 `#FFFFFF` 與 `#282A30`，
> **其餘全部是補的**：surface 三階、描邊三階、文字 2~4 階、
> 強調色、語法高亮、狀態色。這次已在檔內逐段標明哪些是實測、哪些是補的。

### 原站另外給了 19 個具名色變數（兩套主題共用）

`theme-modes.json` 的 `vars`（深淺兩套**完全相同**，代表這些是不隨主題變的品牌色）：

```
--color-blue   #4ea7fc    --color-red     #eb5757    --color-green  #27a644
--color-orange #fc7840    --color-yellow  #f0bf00    --color-indigo #5e6ad2
--color-teal   #00b8cc    --color-linear-plan     #68cc58
--color-linear-build      #d4b144        --color-linear-security #7a7fad
--header-bg    #fffc      --header-border #00000014  --mask-ease    #0003
--scrollbar-color #ffffff1a （+hover #fff3 / active #fff6）
```

本次據此修正了狀態色（見對照表第 3 列）。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | **Linear「沒有淺色模式」**（舊 `tokens/colors.css` 自承的錯誤，且 README「已知限制」同時又在描述「原站的淺色模式」） | `probe-theme` 實測 **`dualTheme: true`**：`[data-theme="light"]`、`prefersColorScheme: true`、淺色 **`#FFFFFF` / `#282A30`**、深色 `#08090A` / `#F7F8F8` | **同一份 bundle 裡兩句話互相矛盾**，代表兩句都不是量出來的。有矛盾卻沒有人比對 —— 這正是 REBUILD-BRIEF 要求「沒有矛盾也要寫對照表」的理由 |
| 2 | 語法高亮五色 `#C792EA` / `#C3E88D` / `#F78C6C` / `#82AAFF`（`#62666D` 註解） | **這四個色在 `page.html` 與 `styles.css` 的命中數都是 0**。原站是一整組 `--token-*` 內聯變數：keyword `#F79CE0`、string `#FFDF9F`、constant `#8FA6FF`、variable `#F7BF8B`、entity `#83DCDC`、punctuation `#D2D7DE`、text `#E2E4E7`、comment `#8B93A1` | 那四個是 **Material Palenight 的預設色**，憑印象填的，跟 Linear 沒有關係。深色底上「看起來像那麼回事」所以沒人發現 |
| 3 | 成功綠 `#4CB782` | 原站命中 **0** 次。原站的 `--color-green` 是 **`#27A644`**（命中 4 次） | 同上，是「深色 UI 常見的綠」不是這個站的綠。⚠ 但警告黃 `#F2C94C` 與錯誤紅 `#EB5757` **查證後保留**（紅色與原站 `--color-red` 完全一致）—— **G-8 的教訓：不要因為一個錯就把整組刪掉** |
| 4 | 強調色三色「**只用在插圖與圖表，不參與介面配色**」 | `#F79CE0` 是 `--token-keyword`、`#F7BF8B` 是 `--token-variable` ——**兩個都是程式碼區塊的色，本來就在介面裡**。只有 `#E4F222` 成立（它是客戶推薦卡的內聯底色 `.Dc5tqa_mobileCard`，同組還有 `#1C85E8`） | 拿「看起來很跳」推論「一定不在介面裡」。**沒有查它們實際掛在哪個選擇器上** |
| 5 | 卡片圓角 12px（`.mp-card` 吃 `--radius-xl`） | 7 個卡片樣本**全部是 9px**（`_5k-xcq_card`、`KFZpfa_commentCard`、`KFZpfa_connectedCard`），圓角分佈裡 9px 出現 **18 次**。12px 是**面板**的圓角（原站 `--app-radius`） | 卡片與面板用了同一個 token。原站分得很清楚，bundle 沒分 |
| 6 | 圓角 `22px` 列為「大面板、產品截圖容器」的正式一階 | **圓角分佈裡沒有 22px 這一階**（分佈：0px 2739 / pill 111 / 8px 30 / 12px 26 / 4px 21 / **9px 18** / 6px 13 / 2px 7）。`styles.css` 的 13 個 `22px` 有 12 個是尺寸／行高／間距，**只有 1 個是 `border-radius`** | 抓到一個 `border-radius: 22px` 就把它當成尺標的一階。**單一樣本的全稱推論**（G-7 同型）。⚠ 值本身存在（那個遮罩容器真的是 22px），所以**保留但降級標註**，不刪 |
| 7 | h1 用 `clamp(2.25rem, 6vw, 4rem)` 流體縮放 | 實測是**階梯式**：<640px 38px、640~1024px 56px、≥1024px 64px。舊 clamp 在 768px 算出 **46px**，比實測少 10px | 「大標題該用 clamp」是通則，但**沒有量原站到底是不是流體**。原站是 desktop-first 的斷點跳階 |
| 8 | `.mp-nav` 沒有任何響應式規則（永遠橫排） | 實測 **768px 時 nav 方向 `column` → `row`** | 舊版沒跑 probe-responsive，斷點資料等於沒有 |
| 9 | h4 行高 `1.5` | 原站實測 **16px / 28px = 1.75** | 沒有量，用了「16px 配 1.5」的直覺值 |
| 10 | 卡片底是純實色 `#0F1011` | 原站是**實色 + 一層極淡的白色平塗漸層**（`linear-gradient(rgba(255,255,255,.03), rgba(255,255,255,.03))`，7 個樣本裡 6 個有）。作用是在近黑底上把卡片提亮半階而不改變色相 | `verify.mjs` 一直在報「特徵 CSS『漸層』有寫但沒生效」，但那個訊息指向的是**另一個問題**（見下方新問題 1），所以真正缺的漸層被蓋過去了 |

### 🔴 audit-render 逐節點量對比抓到的 4 類實際 bug

**這一節的 bug 之前「全綠」過** —— 因為 `REBUILD-BRIEF.md` 寫的
`node scripts/audit-render.mjs <bundle>` 是從 repo 根目錄跑的，
而該腳本用 `path.resolve('..', …)` 解析路徑，**必須 `cd scripts` 才會開到真的範例頁**。
從根目錄跑會開到 Chrome 的錯誤頁，然後印出 `lowContrast: none` 並 exit 0。

用正確方式跑之後，深淺兩套主題共抓到 **29 個低對比節點**，修完剩 0：

| # | 元件 | 問題 | 修法 |
|---|---|---|---|
| 1 | `.ds-skip`（跳至主要內容） | **未聚焦狀態沒設 `color`**，是瀏覽器預設連結藍 `#0000EE`，深底對比 **2.12** | 未聚焦狀態也設 `color` / `background`。⚠ 這是 KNOWN-ISSUES 那條 `.ce-skip` 的**復發**，而且**只有鍵盤使用者按 Tab 才看得到**，目視完全發現不了 |
| 2 | `.mp-row__id`、`.mp-card__meta`、`.mp-figure__caption`、`.mp-code__bar`、`.metric__label` 等 | 全部吃 `--color-ink-4`（`#62666D`），深底對比 **3.30~3.45**，白底 **3.25** | ⚠ **`#62666D` 是原站真實的 token（`--color-text-quaternary`），不能改值**。照 KNOWN-ISSUES #16 拆成兩個：`--color-ink-4`（裝飾用，保留原值）+ `--color-ink-4-text`（文字用，深色 `#828790` 5.52、淺色 `#696E76` 5.13）。畫文字的元件全改吃後者 |
| 3 | `.mp-tag--ok` / `--warn`（淺色模式） | `#2E8B5F` → **4.22**、`#B8860B` → **3.25** | 壓深為 `#1B7A32`（5.42）、`#8A6508`（5.32）。⚠ 這兩個是**淺色模式的補值**，不是原站的（原站淺色只量到 bg/ink），所以可以自由調 |
| 4 | 範例頁的截圖佔位 `<div>` | 內聯 `color:#62666D` 配漸層底，**而且底色是漸層所以稽核器量不到實際底** | 文字色改 `#828790`，並補 `background-color` 讓稽核器量得到底色 |

**修完的實測結果**（`cd scripts && node audit-render.mjs midnight-precision`）：
`ui-kit.html` 與 `home.html` 的深淺四種組合**全部 `lowContrast: none`**，
`dirty: none`、`edgeBleed: none`。

> ⚠️ **第 2 列最值得記**：`#62666D` 在原站是真的存在的 token，
> 直接把它改亮就是**竄改原站數字**（G-15）。
> 正確做法是**保留原值 + 新增一個文字專用的**，
> 跟 carbon-enterprise 保留 `#393939` 但寫清楚適用場合是同一招（G-8）。

---

**已核對後確認無矛盾的項目**（查過沒問題，不是沒查）：

- 底色 `#08090A` —— 原站具名 token `--color-bg-primary: #08090a`。**完全一致**
- 描邊 `#23252A` —— 原站 `--color-border-primary: #23252a`。**完全一致**
- 文字四階 `#F7F8F8` / `#D0D6E0` / `#8A8F98` / `#62666D` ——
  原站 `--color-text-primary` / `secondary` / `tertiary` / `quaternary`
  **四個全部完全一致**
- 主要行動色 `#E5E5E6` —— 兩個 `S36ykG_variant-invert` 按鈕實測底色
  `rgb(229,229,230)`，`styles.css` 命中 1 次。**成立**
- 按鈕 pill 圓角 —— 3/4 個按鈕樣本是 `pill/full`，圓角分佈 111 次。**成立**
- 字重 510 / 590 —— h1/h2 實測 510、h3/h4 實測 590。**成立**
- 字距 `-0.022em` —— h1 實測 `-1.408px` @ 64px = 精確的 -0.022em。**成立**
- `line-height: 1` —— h1 64px/64px、h2 48px/48px。**成立**
- 字體 `Inter Variable`（361 次）+ `Berkeley Mono`（105 次）。**成立**
- 動效 `cubic-bezier(0.25, 0.46, 0.45, 0.94)` ——
  transition 實測 top 8 名裡有 6 名用這條曲線，`.1s` 出現 187 次、`.16s` 出現 26 次。**成立**
- 陰影 `inset 0 0 0 1px` 系列 —— 實測陰影 top 名單裡有
  `rgb(35,37,42) 0 0 0 1px inset`（= `#23252A`，3 次）、
  `rgba(255,255,255,0.05) 0 0 0 1px inset`（4 次）、
  `rgba(255,255,255,0.08) 0 0 0 .5px inset`（5 次）。**成立**
- 間距基數 4px —— top：8(233)、4(180)、6(140)、12(63)、2(26)。**成立**
- 容器寬 —— `containerMaxWidth: 1439`，bundle 的 `--container-wide: 1440px`。**成立**

---

## 已知限制

- **需要可變字體**才能用 510/590。靜態字體退回 500/600，質感差一截
- **四階近黑在校色不準的螢幕上可能完全看不出差別**，分層會全靠描邊
- 極低對比的描邊（`#23252A` vs `#08090A`）在亮環境下幾乎不可見——這是刻意的取捨，不適合戶外使用的介面
- **淺色模式不是反轉色值，是換一套分層策略**。深色版靠「四階近黑 + 幾乎看不見的描邊」，淺色版的 surface 幾乎不變、改由 border 承擔分隔。直接把底色換白而描邊維持 `#23252A`，那條 1px 會變成刺眼的深灰線——用 `[data-theme="light"]` 或系統偏好自動切換（**原站確實有淺色模式**，見〈深淺主題（probe-theme 實測）〉）
- Berkeley Mono 是商業字型，已用 JetBrains Mono 替代

### 🔴 來源資料本身的限制（2026-08-29 重建時查明）

- **`sampleHealth` 的按鈕只抽到 4 個，但原始碼裡有 24 個線索。**
  `meta.json` 的 warning 原文：「按鈕只抽到 4 個，但原始碼裡有 24 個線索：
  **很可能抓不到**（覆蓋層／shadow DOM／疊層樣式）」。
  依 G-7 的規則（按鈕 <5 要停下來查），我查了：
  - 抽到的 4 個 `cls` 全部是 Linear 自己的 CSS Modules hash
    （`S36ykG_root`、`_1uFtza_labelButton`），**沒有任何第三方名稱**
    （`mkto` / `geo-` / `onetrust` / `intercom` 全部 0 命中）→ **抽到的是乾淨的**
  - `viewport.png` 目視：**無 cookie 橫幅、無地區 modal、無外部聊天機器人**
  - 但 **20 個沒被抽到的按鈕仍然沒有樣本**。
    最可能的原因是首頁嵌了一整個產品 UI 的互動 demo，
    demo 內部的按鈕（`Midl_q_moreButton` 那類）沒有通過 `looksLikeButton` 的
    視覺門檻（多半是透明底無邊框的 icon button）。
  > **結論：抽到的 4 個可信，但「按鈕變體只有 4 種」這個推論不成立。**
  > 本 bundle 的 `.mp-btn--ghost` 等變體是**補的**，不是實測的。
- **擷取器排除了 3 類第三方元件**：`qM9FAa_chatInput`、`KFZpfa_chatBox`、
  `GkoSzG_chat`。⚠ **但這三個其實是 Linear 產品 demo 裡的聊天介面，
  不是外部 widget**（class 名是 Linear 自己的 CSS Modules hash）。
  也就是說**擷取器誤殺了第一方元件** —— 它們的樣式沒有進到本 bundle。
  這不影響已有 token 的正確性，但代表 Linear 的「訊息／聊天」類元件
  在本 bundle 裡是缺的。
- **互動元件 10 個裡只有 2 個可用**，且那 2 個是靠回查原站 `styles.css`
  才補齊細節（probe 量不到 `mask-image`）。
  其餘 8 個多半是產品 demo 內部的元素，不是網站的浮層元件。
- **淺色模式只有 bg 與 ink 兩個值是實測的**，其餘全部是補的。
- **內頁版面的樣本數是 2**（`/customers`、`/pricing`）——
  `/homepage` 與 `/` 是同一頁的兩個網址。
- **`.mp-topbar` 用 `position: sticky`，但原站的 `<nav>` 實測是 `static`**。
  這是本 bundle 刻意的加強（現代網站的常見期待），**不是原站行為**。
- 🟡 **`verify.mjs` 的「排版 ui-label」永遠報 -7.1%。**
  這是**驗證器的比對錯誤，不是 bundle 的錯**：
  原站沒有「ui-label」這個角色的樣本，驗證器 fuzzy-match 到了
  原站的 `code`（14px / w400 / lh1.71）。
  bundle 的 `ui-label` 是 **13px / 510 / 1.4**，
  來源是**按鈕實測值**（`Sign up` 與 `Get started` 兩顆都是
  `font-size: 13px`、`font-weight: 510`）。
  **照原站寫，不為了讓驗證器變綠而改數字**（G-15）。

---

## 來源

拆解自 [linear.app](https://api.example.com)（**2026-08-29 重抓並依四份 probe 重建**；
初版擷取日 2026-08-21）。更正清單見上方〈舊版與新資料的對照〉。

還原度已驗證：色彩基準 2/2、原站主色覆蓋 5/5、排版 8/8、圓角通過、**特徵 CSS 4/4**（實測注入後生效）。
