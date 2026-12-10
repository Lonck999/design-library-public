# Transit Sequence

> 換頁不是兩張畫面互換，是同一批東西換了位置。
> 這裡沒有一行在寫動畫 —— 寫的全是「身分」，位移由瀏覽器推導。

拆解自 **[chriscoyier.net](https://api.example.com/)**，擷取於 2026-09-25。
風格分類 `view-transitioned` —— Library **第 23 類**、這個分類的第 **1** 份。

---

## 🔴 為什麼是這個維度（G-19 / G-25 / G-124）

`status.mjs --quota` 當日唯一的缺口是 `anchored-overlay (1/2)`。
**但那個缺口已於 2026-09-23 實測 44 站後判定「找不到誠實的第 2 份」**
（見 `scripts/_gap-2026-09-23.sh` 檔頭與 G-124）——
命中錨定軸的站不是已收錄、就是 polyfill 測試夾具、就是第三方污染。

> 🔴 G-124 的教訓是「配額有缺口 ≠ 那個缺口填得了」。
> 不去推翻昨天的自己，改依 G-19/G-25 問「下一個整個空掉的表達維度是什麼」。

量到的缺口（可重跑：`bash scripts/_gap-2026-09-23.sh`，48 bundle / 58 capture）：

| 特徵 | bundles | 原站 captures |
|---|---|---|
| `view-transition-name` | **0** | 8 |
| `@view-transition` | **0** | 0 |
| `::view-transition-*` | **0** | 8 |
| `view-transition-class` | **0** | 0 |

**整個檢視轉場維度是空的，而原站早就在用。**
這正是 G-19 說的那種缺口 —— 配額表看不到，因為配額表只認它自己列的槽位。

### 選站過程（可重跑：`bash scripts/_cand-2026-09-25.sh`）

實測 24 站的 HTML ＋ 全部第一方樣式表，統計檢視轉場訊號。
命中的只有 3 站，而且差距很大：

| 站 | `@view-transition` | 具名 | `class` | `::view-transition` |
|---|---|---|---|---|
| **chriscoyier.net** | **1** | **2** | **1** | **1** |
| daverupert.com | 1 | 1 | 0 | 1 |
| nuxt.com | 0 | 1 | 0 | 1 |

其餘 21 站（含 polaris.shopify、carbondesignsystem、css-tricks、
smashingmagazine、astro.build、developer.chrome.com…）**全部是 0**。

🔴 **chriscoyier.net 是唯一三層機制都齊的站** ——
開關、具名身分、群組分類。少任何一層都示範不出這套語言。

---

## 🔴 先講這份拆的是什麼、不是什麼（G-7）

**拆的是**：`ChrisCoyierTheme10/style.css` 這一份第一方佈景主題。
**不是**：「這個網址上量得到的所有東西」。

這是一個 WordPress 站，所以有兩批東西混在一起。下表是逐項查證的結果：

| 量到的東西 | 身分 | 處理 |
|---|---|---|
| 72 個 CSS 變數 | **只有 8 個是第一方**（`--dark` `--light` `--accent` `--code-1~4` `--codepen-logo`），其餘 64 個是 `--wp--preset--color--*` / `--wp-admin-theme-color*` | **只收那 8 個** |
| 8 組 `@media` 斷點 | 第一方 theme CSS 裡**只有 500 / 600 / 700px**。`575.98` `767.98` `991.98` `1199.98` 是 Jetpack instant-search 帶進來的 Bootstrap 式斷點 | **只收 500/600/700** |
| 29 個符合按鈕選擇器的元素 | 只有 10 個可見；其中 7 個 `jetpack-instant-search__*` **全部 `w×h=0`，沒進樣本** | 真正的按鈕樣式只有 `copy-split` 一種 |
| shadow DOM | 只有 `<fart-button>` 一個玩具元件 | 不收 |

> ⚠️ `capture.mjs` 當時警告「按鈕只抽到 1 個，但原始碼有 7 個線索」。
> 依 G-7 停下來查（`node scripts/_cc-btn-audit.mjs`），
> 結論是**正確行為不是 bug**：這個站的 `<button>` 多半是卡片
> （`.cell`）與 popover 選單項，不是「按鈕長相」的東西。
> **沒有一個第三方樣式進入樣本。**

遮罩檢查（`node scripts/_cc-overlay-check.mjs`）：
覆蓋首屏 ≥8% 且脫離文件流的元素 **0 個**、第三方 widget 命中 **0 個**、
開啟中的 modal **0 個**。

> ⚠️ **這一項是程式化替代方案，不是等價方案。**
> G-7 原本要求「打開 `viewport.png` 用眼睛看」，
> 本次執行環境沒有可用的視覺工具，所以改成量「哪些元素蓋住首屏」。
> 它抓得到遮罩層，**抓不到「畫面美感上的異常」**。侷限記在這裡。

---

## 三層機制：缺一層就安靜地壞掉

這套語言不是一個屬性，是三層疊起來的。**每一層失效都不會報錯。**

### 1. `@view-transition { navigation: auto }` —— 跨文件開關

沒有這一行，下面兩層全部不會發生，而且**沒有任何錯誤訊息**，
畫面只是變回普通換頁。

🔴 本 bundle 把它包在 `@media (prefers-reduced-motion: no-preference)` 裡
（原站就是這樣寫的）—— 要求減少動態時是**整個關掉**，不是「動慢一點」。
轉場的本質是大範圍位移，對前庭敏感的人沒有溫和版本。

### 2. `view-transition-name` —— 單一元素的跨頁身分

兩個頁面上同名的元素會被配成一對，瀏覽器自己算出位移。

🔴 **名字在同一頁必須唯一。撞名的話整個轉場被放棄** ——
不是「那一個元素不動」，是**全部都不動**，一樣不報錯。

> 這件事我們實測驗證過（見下方負向控制③）：
> 把 `chip-b` 改名成 `chip-a` 之後，
> 偽元素動畫從 **16 個掉到 0 個**。一個撞名毀掉整頁。

### 3. `view-transition-class` —— 一群元素共用設定

首頁 8 個格線項目全掛 `ts-grid-cell`，所以翻頁時整片格線是一起重排的。

⚠️ 注意選擇器裡的那個點：`::view-transition-group(.ts-grid-cell)` 是 class，
`::view-transition-group(ts-site-title)` 是 name。
長得幾乎一樣但不通用，**寫錯就靜默失效**。

---

## 🔴 最反直覺的一行：`animation: none !important`

```css
::view-transition-old(ts-site-title),
::view-transition-new(ts-site-title) {
  animation: none !important;
  object-fit: fill;
  object-position: left bottom;
}
```

預設行為是舊快照淡出、新快照淡入。**對站名來說那是錯的** ——
它並沒有被換掉，它只是變小了。

關掉預設動畫之後，兩張快照都維持不透明、各自被拉伸到群組的當前尺寸，
於是看到的不是交叉淡化，是**一個東西在變形**。

> 🔴 **判準：形狀會變的用「變形」（關掉淡化），
> 只有位置變的用「位移」（保留淡化）。**

同一份系統裡兩種處理並存，是因為它們回答不同的問題：

| 元素 | 兩頁之間的差異 | 處理 |
|---|---|---|
| `ts-site-title` | 寬 92px → 200px（**實測**） | 關掉淡化 → 變形 |
| `ts-copy-split` | 只有位置略移，內容相同 | 保留淡化 → 位移 |

---

## 時間尺標：長短對應「移動距離」而不是「重要性」

| token | 值 | 用在哪 | 位移幅度 |
|---|---|---|---|
| `--ts-dur-press` | 0.1s | 按鈕按壓 | 3% |
| `--ts-dur-tap` | 0.15s | 標題縮放 | 3% |
| `--ts-dur-tint` | 0.35s | 濾鏡／底色 | 無位移 |
| `--ts-dur-morph` | **0.45s** | 🔴 跨文件：站名變形 | 108px |
| `--ts-dur-reflow` | **0.65s** | 🔴 跨文件：整片格線重排 | 整頁 |
| `--ts-dur-drift` | 0.8s | 捲動進場 | 550px |

🔴 **照抄數字而不照抄這個關係的話，轉場會塌成「每個都 0.3s」的平均值。**
這組比例才是原站的尺標，數字只是它的結果。

---

## 與原站的差異（🔴 逐項列出，不含糊帶過）

### 1. 連結色：淺色主題的明度被調過

原站 `a { color: oklch(0.68 0.17 228) }` 兩個主題共用同一個值。
**實算後發現它在淺色主題下不過 AA**：

| | 卡片 | 頁底 | 暖色帶 |
|---|---|---|---|
| 原站值 `L=0.68` | **2.30** ✗ | **2.66** ✗ | — |
| 深色主題（原值） | 6.01 ✓ | 5.17 ✓ | — |
| 本 bundle 淺色 `L=0.493` | 4.73 ✓ | 5.47 ✓ | 4.51 ✓ |

處理方式依 G-8（值有立足點，只是在某個主題下角色不成立）：
**色相 228 與彩度 0.17 完全不動，只把淺色主題的明度往下調**，
用 `scripts/_ts-solve-l.py` 二分搜尋出「剛好達標」的 L，不是隨手挑一個深藍。
原值保留在 `--ts-link-literal` 備查。

焦點環 `--ts-accent` 同理：`L 0.7528 → 0.636`（淺色主題），深色維持原值。

### 2. 按鈕底色改成隨主題翻轉

原站按鈕寫死 `background: #000`。深色主題下它落在 `oklch(0.25)` 的卡片上，
**實算對比 1.31**（需 3.0 才能辨識邊界）—— 這是原站的既有問題。
本 bundle 改成 `light-dark(#000, #fff)`，原值保留在 `--ts-btn-bg-literal`。

### 3. 相對色語法改寫成實測結果值

原站用 `oklch(from var(--light) calc(l - 0.05) 0 none)`。
那個寫法在較舊的 Safari 上會讓**整條規則失效**（不是降級，是消失）。
本 bundle 改寫成實測出來的結果值（`oklch(0.95 0 none)` / `oklch(0.25 0 none)`），
行為一致但支援度高一階。🔴 **原站的算式是對的，這是本 bundle 的取捨。**

### 4. 不收 `display: grid-lanes`

原站寫了這個 Chrome 實驗性值（不支援時整條 `display` 失效而落回 `grid`）。
實驗性語法進了 bundle 會變成別人踩的坑，而它的差異不影響這份系統的主張。

### 5. 不加主題切換器

原站**沒有**切換器：`color-scheme: light dark` ＋ `light-dark()`，
整份配色交給作業系統。加一個切換器會比較「好用」，
但那會改掉來源主張 —— 原站的主張正是「主題不是站的選項，是讀者的環境」。

---

## ⚠️ `probe-theme.mjs` 報 `dualTheme: false` 是假陰性

探針的四項機制偵測（`prefersColorScheme` / `attrs` / `classes` / `storageKeys`）
**全部是空的**，因為這個站刻意沒有切換器，站上沒有任何痕跡可偵測。

實測（`node scripts/_cc-theme-verify.mjs`，用 CDP `Emulation.setEmulatedMedia`
強制兩種 `prefers-color-scheme` 各渲染一次）：

| 欄位 | light | dark |
|---|---|---|
| `html` 背景漸層 | `rgb(255,229,203)` 起 | `rgb(19,19,18)` 起 |
| `body` 文字色 | `#000000` | `#ffffff` |
| `.cell` 底色 | `oklch(0.949994 0 none)` | `oklch(0.25 0 none)` |
| `.cell` 邊框 | `#ffffff` | `#333333` |
| 點取樣底色 | `oklch(0.949994 0 none)` | `oklch(0.25 0 none)` |

**10 個取樣欄位中 5 個不同 → 雙主題為真。**
已記進 `KNOWN-ISSUES.md`（2026-09-25 OPEN 條目），
與 2026-09-19 那條（webawesome / 純 Web Components）**根因不同**。

🔴 危險在於它報 `false` 而不是報「測不出來」——
沒查證就採信的話會做出只有單一主題的 bundle，
而 `verify.mjs` 只驗原站主題，**不會有任何一關抓到少了一半**。

---

## 🔴 主張驗證：`node scripts/_ts-vt-verify.mjs`

> **G-7 的核心：`verify.mjs` / `check-bundles` / `audit-render`
> 驗的都是「bundle 自己有沒有自相矛盾」，
> 它們不會問「這份系統宣稱的那件事，打開來真的會發生嗎」。**

這份 bundle 的主張是一句可以直接驗的話，所以必須驗。**8 項全通過：**

```
✓ @view-transition 規則被解析 — home=1 article=1
✓ 兩頁都有具名元素 — home=6 article=2
✓ home 無撞名
✓ article 無撞名
✓ 站名兩頁幾何確實不同 — 總位移 108px（需 ≥20）
✓ 格線卡片有 ts-grid-cell 分類 — 8 個（需 ≥4）
✓ 轉場實跑並建立偽元素 — 16 個
✓ 偽元素對上 ts-site-title
```

### 負向控制：植入三種 bug，確認驗證器真的會紅

🔴 **「全綠」正是一個壞掉的驗證器會做的事**，所以每一項都要反向測。

| 植入 | 預期 | 實際 |
|---|---|---|
| ① 移除 `@view-transition` | 第 1 項紅 | ✅ 7/8，正好那一項紅 |
| ② `chip-b` 改名成 `chip-a`（撞名） | 第 3 項紅 | ✅ 5/8，**且偽元素 16→0** |
| ③ 首頁站名寬度改成與內頁相同 | 第 4 項紅 | ✅ 7/8，正好那一項紅 |

> 🔴 **③ 是最值得留意的一項**：那個狀態下
> 「@view-transition 有、具名有、偽元素也真的建出來了」——
> 前五項全綠，**轉場技術上完全成立，但畫面上什麼都看不到**。
> 只有「幾何位置真的不同」這一項抓得到。
>
> ⚠️ 如果沒寫這一項，一份「宣告都對但視覺上等於沒做」的 bundle
> 會帶著滿分交付出去。

### 附帶：驗證器自己的一個 bug（2026-09-25 當場修）

初版報第 1 項為 0，我沒有先假設是 bundle 壞了，
而是寫 `scripts/_ts-atrule-probe.mjs` 去觀察（G-11：先觀察再動手）。
真相是**驗證器漏了 `CSSImportRule`**：

```js
// CSSImportRule 沒有 .cssRules —— 子規則掛在 .styleSheet.cssRules
if (r.styleSheet && r.styleSheet.cssRules) walk(r.styleSheet.cssRules);
```

而本 bundle 的 `styles.css` 正是一份純 `@import` 的入口檔，
所以**所有規則都掃不到**。壞的是尺，不是被量的東西。

### 也抓到一個真的 bundle bug

第 2 項報 `article=1`（應為 2）—— CSS 裡定義了 `.ts-copy-split`，
但兩個範例頁的 HTML **從來沒有掛上那個 class**。
分裂按鈕因此沒有跨頁身分，換頁時是重畫而不是滑移。已修。

> ⚠️ 這就是 G-12 說的「能力不會自己跨檔案傳遞」：
> CSS 寫好了不等於 HTML 用到了，而且**沒有任何訊號**。

---

## 檔案結構

```
transit-sequence/
├── styles.css                    入口（純 @import）
├── tokens/
│   ├── colors.css                🔴 只收 8 個第一方變數；雙主題用 light-dark 單源推導
│   ├── scale.css                 間距／圓角／🔴 轉場節奏尺標
│   └── fonts.css                 DM Sans + Instrument Serif（已內嵌，8 個 woff2 / 252KB）
├── components/
│   ├── transitions.css           🔴 這份系統的全部識別度在這裡
│   ├── components.css            卡片／分裂按鈕／引文／搜尋／對話框
│   ├── layout.css                格線（auto-fill，不靠斷點）／滿版色帶／頁尾
│   └── components.bundle.js      零相依，window.TransitSequence
├── examples/
│   ├── home.html                 🔴 與 article.html 互相連結 —— 真的可以點過去看轉場
│   ├── article.html              🔴 同一組頁首，站名寬度不同
│   └── ui-kit.html               色票／字級／間距／元件總覽
└── assets/
    ├── fonts/                    8 個 woff2
    └── preview-*.png
```

## 元件庫的四條約定

1. **JS 不算任何位移、不算任何時間。** 一旦開始 `getBoundingClientRect` ＋
   `requestAnimationFrame` 插值，這份 bundle 就變成又一個 FLIP 函式庫 ——
   而那正是這個 API 要取代的東西。
2. **`named()` 會主動檢查撞名並警告**（撞名是這個 API 最難察覺的坑）。
3. **不支援時要「照常做事」不是「不做事」**：`swap()` 在沒有
   `startViewTransition` 的瀏覽器上直接執行 DOM 變更。
4. **不產出顏色／字級／陰影的行內樣式。**

## 支援度（2026-09-25 查 MDN 原文）

| | 狀態 |
|---|---|
| `document.startViewTransition()`（同文件） | **Baseline 2025 — Newly available**（2025 年 10 月起） |
| `@view-transition`（跨文件） | **Limited availability** —— MDN 明說「not Baseline，因為它在某些最廣泛使用的瀏覽器上還不能運作」 |

🔴 **兩層支援度不一樣，不要一起講成「支援了」。**
不支援時的行為是一般換頁 —— 那是可用的狀態，所以**不附 polyfill，也不該附**。

⚠️ 跨文件轉場**只在同源之間發生**，且導覽須由使用者與頁面內容互動觸發。

---

## 可重跑的驗證

```bash
node scripts/_ts-vt-verify.mjs      # 🔴 主張驗證（8 項，含幾何位移）
python3 scripts/_ts-contrast.py     # 21 組色對實算對比
python3 scripts/_ts-solve-l.py      # 解出達標的明度值
node scripts/_cc-theme-verify.mjs   # 雙主題實測（探針假陰性的證據）
node scripts/_cc-btn-audit.mjs      # 按鈕樣本健康度（G-7）
node scripts/_cc-overlay-check.mjs  # 遮罩／第三方 widget
bash  scripts/_cand-2026-09-25.sh   # 選站實測（24 站）
```
