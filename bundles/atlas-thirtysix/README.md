# Atlas Thirtysix

拆解自 **retool.com**，擷取於 2026-09-12。風格分類 `grid-composed`。

Library 第 **1** 份 `grid-composed` 資產（1/2）。

---

## 一句話

**整個網站只有一張格線。每一塊不自己排版，只宣告自己「從哪條線到哪條線」。**

---

## 選站：先量再選（G-19 / G-25）

動手前 `status.mjs --quota` 顯示 **15 類全部滿額**。
依 G-19，滿額時要問的不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」。

### 缺口是量出來的，不是我覺得的

```bash
cd bundles
grep -rlE "grid-template-columns:[^;]*\[[a-z-]+\]" --include="*.css" . | wc -l   # → 0
grep -rl "subgrid"        --include="*.css" . | wc -l                            # → 0
grep -rl "grid-auto-rows" --include="*.css" . | wc -l                            # → 0
grep -rl "grid-auto-flow" --include="*.css" . | wc -l                            # → 0
grep -rlE "grid-(column|row): *[^;]*span" --include="*.css" .                    # → 3 / 226 檔
```

那 3 份要再打折：2 份寫在 `tokens/spacing.css` 是備用變數，
只有 `section-broadsheet` 真的在排版，共 **2 行**。

**35 個 bundle、226 個 CSS 檔，真正用「跨欄」表達版面的只有 2 行。**

### 對照組：不是沒人這樣做，是庫沒收到

```bash
cd captures && grep -l "subgrid" */styles.css | wc -l   # → 15 個原站
```

15 個原站的服務端 CSS 都有 subgrid，35 個 bundle 一個都沒有。
既有 bundle 的版面幾乎清一色 `flex` 或 `repeat(auto-fit, minmax())` ——
那是「每個區塊各自排版」，**沒有全站共用的座標系**。

### 為什麼是 retool.com

用**原始 HTML**（未經瀏覽器算繪）掃 16 個候選站：

| 站 | col-span | row-span | 結論 |
|---|---|---|---|
| **retool.com** | 8 種階數 37 次 | 7 次 | ✓ 選它，且有具名線與 subgrid |
| tailwindcss.com | 4 種 48 次 | 6 次 | ✗ 框架自家 demo，不是產品站版面語言 |
| clerk.com | 6 種 20 次 | 13 次 | 次選，留給第 2 份 |
| liveblocks.io | 6 種 27 次 | 0 | ✗ 有跨欄無跨列 |
| mintlify.com | 5 種 18 次 | 0 | ✗ |
| attio.com | 1 種 5 次 | 1 次 | ✗ |
| cal.com / rive.app / arc.net / notion.com / contra.com / raycast.com / resend.com / warp.dev | 0 | 0 | ✗ 全 flex |

依 G-78 抓完先驗「它現在還是不是那個風格」：
span-1~36 全套、2 個具名區間類別（DOM 用 18 次）、5 條 subgrid 規則、
`grid-auto-rows: minmax(2rem, auto)`、`thirdPartyExcluded` 空、
`sampleHealth.warnings` 空 —— 判準成立。

---

## 這一份跟既有 35 份差在哪

| | 既有 bundle | **atlas-thirtysix** |
|---|---|---|
| 版面 | flex / auto-fit，每塊各自排 | **一張全站格線** |
| 定位 | width / gap / padding | **具名線 + 跨欄數** |
| 跨區對齊 | 做不到（或靠 min-height） | **subgrid** |
| 響應式 | @media 搬版面 | **只改欄數 26→36，版面不動** |
| 超寬螢幕 | 等比放大或卡 max-width | **欄寬凍結，只增留白** |

---

## 識別度來自哪裡

### 1. 欄寬是「文件寬 ÷ 欄數」，不是 1fr

```css
--at36-doc-width: min(100dvw, 2240px);
--at36-items: 26;                      /* @media (min-width:768px) → 36 */
--at36-col: calc(var(--at36-doc-width) / var(--at36-items));
```

🔴 欄寬是**一個具體長度**，所以它能拿去當 padding、當位移、當任何長度。
1440px 之後改用 `1440 / 欄數` → **欄寬凍結**，版面不再長大。

### 2. 位置有名字

```css
grid-template-columns:
  [start-edge] 1fr [start-inner] repeat(10, …) [start-third] repeat(7, …)
  [center] repeat(2, …) [off-center] repeat(9, …) [aside] repeat(6, …)
  [end-inner] 1fr [end-edge];
```

所以寫的是 `grid-column: start-inner / end-inner`，不是 `2 / 37`。
數字在 26 欄與 36 欄下不同，**名字不變** —— 這就是版面能不管斷點的原因。

### 3. subgrid 讓不等高的卡片橫向對齊

```css
.at36-stack { grid-row: 1 / -1; grid-template-rows: subgrid; }
```

三張內容長度完全不同的卡，標題／價格／說明／按鈕四個部位自動對齊。
**沒有 JS、沒有 min-height、沒有 flex:1 硬撐。**

---

## 🔴 幾何驗證：不是「看起來有對齊」，是量出來的

`verify.mjs` / `check-bundles.mjs` / `audit-render.mjs` 驗的是
token 一致性與 CSS 語法，**不量畫面上的座標**（G-7 同型）。
截圖也不夠 —— 「看起來有對齊」本來就不是證據（G-79）。

所以這份附一支**開真瀏覽器量 `getBoundingClientRect`** 的驗證器：

```bash
node scripts/_at36-grid-verify.mjs     # 27 項通過 / 0 失敗
```

它在 1400px 與 420px 兩個寬度各量一次，回答四件事：

```
✓ 欄數 --at36-items = 36 / 26（跟著斷點切換）
✓ lead 右緣 700 == trail 左緣 700           （同一條 center 線）
✓ main 右緣 1127.63 == aside 左緣 1127.63   （同一條 aside 線）
✓ subgrid 第 1–4 列跨 3 卡對齊，最大落差 0px
✓ 跨欄數遞增：c8 311 < c12 466.5 < c17 660.88
✓ 無水平溢出（scrollWidth 1400 == vw 1400）
```

### ⚠ 最重要的是那條反證

```
✓ 反證：關掉 subgrid 後確實變不齊（落差 48px / 740px，>8 才算有效測試）
```

它**把 subgrid 就地關掉、重量一次、再還原**。
沒有這一條的話，「四列落差 0px」可能只是因為內容剛好一樣長 ——
那樣測試永遠會過，卻什麼都沒證明（G-66：答案對不等於走對路）。

> 🔴 **這支驗證器第一次跑就抓到 4 個真 bug**，而且全都是
> 「不報錯、只是默默排錯」的那種。細節見下面「踩到的雷」。

原始量測資料：`scripts/_at36-grid-verify.json`

---

## 踩到的雷（都是量出來才發現的）

### ① `grid-column: span 8` 其實只跨 1 欄

shorthand 展開後是 `start = span 8`、**`end = auto`** → 跨 1 欄。
**完全不報錯**，只是每一塊都變成一欄寬。

實測 c8 / c12 / c17 三者寬度都是 `38.88px` —— 剛好一欄。

正解是 `grid-column: span 8 / span 8`（原站寫的就是 `span 24 / span 24`，
那不是囉嗦）。

### ② inline `grid-column-start` 會把 shorthand 打回 auto

範例頁原本寫 `class="at36-c8" style="grid-column-start:start-inner"` ——
inline 的 start 蓋掉 shorthand 後 end 變 auto，又變成跨 1 欄。
改用 `.at36-from-inner` + `--at36-span`（明確設 start 與 end 兩端）。

### ③ subgrid 容器不能跟 auto-fill 併用

`.at36-stack` 的子項都是 `grid-row: 1 / -1`（佔滿全部列），
所以**排不進下一列**。`repeat(auto-fill, …)` 只生出 1 條明確欄，
其餘全變成隱含欄（寬度 auto）→ 版面橫向爆開。

實測 420px 容器量到 `224px 162px 162px`，`scrollWidth 612 > vw 420`。
正解：欄數寫明確 `repeat(var(--at36-stack-count,3), minmax(0,1fr))`，
窄視窗降成單欄。

### ④ 我自己寫的反證是錯的

第一版反證寫「三張卡高度要不同」—— 但卡片本來就被 grid 拉成等高，
量到的永遠是 0px 落差，**這條檢查從一開始就不可能失敗**。
改成真正的 before/after（關掉 subgrid 再量）才有意義。

⚠ 這是 G-80 的同型：**自己寫的新探針會犯剛修好的那個錯**。

---

## 色彩

### 底色是溫暖的近黑，亮色是帶綠的米白

```
#151515  頁面底（black-2）          #E9EBDF  內文與主按鈕底（white-2）
```

`#E9EBDF` 的 HSL 是 **70° / 23% / 90%** —— 有色相。
純白 `#fff` 在這套系統裡**只用在按鈕 hover**，不當內文色。
這是整站質感不「刺」的原因。

實測對比（全部 AAA 或 AA，沒有一階掉下去）：

| | 對比 |
|---|---|
| `#E9EBDF` / `#151515` | 15.14 |
| `#CBCCC4` / `#151515` | 11.28 |
| `#B6B8AF` / `#151515` | 9.10 |
| `#E9EBDF` / `#242424` | 12.87 |
| `#94958E` / `#151515` | 6.04 |

### 兩種極端圓角並存

```
0px    1318 次   ← 容器，壓倒性
pill     13 次   ← 全部是 CTA
```

**方的容器 + 圓到底的按鈕。** 這讓「可以點的東西」在畫面上自成一類，
比「全部 8px」更有識別度。

唯一的例外是圖框（20px）—— **圖片有圓角、內容容器沒有**。

### 分隔線用 alpha，不用實色灰

`rgba(233,235,223,.12)` —— 主色的透明版。
同一條線在 `#151515` 與 `#242424` 上都自然。

---

## 深淺主題

機制是 **`.at36-dark` / `.at36-light` 類別**（原站是 `.dark` / `.light`），
不是 `prefers-color-scheme`，也不是 `data-theme`。

🔴 關鍵：兩邊指到**同一組語意變數**，只是換來源。

| 語意變數 | dark | light |
|---|---|---|
| `--at36-btn-primary-bg` | `#e9ebdf` | `#151515` |
| `--at36-btn-primary-text` | `#151515` | `#e9ebdf` |

所以主按鈕在深色區是米白底黑字、在淺色區是黑底米白字 ——
**同一組 class，沒有第二套樣式。**

原站實測 `.dark` ×4、`.light` ×11 —— 這是**逐區塊反轉**不是全站切換
（頁尾強制深、產品示範區強制淺）。

---

## 動效

原站有 28 組自訂 keyframes，只收 3 類：

| 收 | 不收 |
|---|---|
| 跑馬燈（9 組 → 1 個通用版）| 視差捲動（3 組，依賴 JS 供給捲動進度）|
| 漸層流動（shimmer）| 元件內部動畫（progress-bar / bounce-x 等，綁定特定語意）|
| 進場淡入 | |

🔴 **緩動曲線是整站最一致的訊號**：

```css
--at36-ease: cubic-bezier(.72, 0, .12, 1);
```

實測 90 次 `opacity` transition 全部用它。前段快、後段慢得極端 ——
是「重物停下來」的感覺。**換成 ease-out 整個站的手感會垮掉。**

⚠ 依 G-90：`extract.mjs` 把 28 組全部列成「務必寫進特徵 CSS」，
但至少 8 組是第三方或 JS 驅動的產物。照單全收會把不屬於這個設計的東西
寫成必要特徵。

---

## 字型

🔴 **帶 `.no-webfonts` 標記。**

原站用 **Saans VF**（可變字重 100–900）與 **Px Grotesk**，
皆商業授權（`@font-face` 指向 `/media/SaansVF-*.woff2`），**不得內嵌散布**。
已改為等價系統堆疊。`audit-fonts.mjs` 不得補 web font，也不得改寫堆疊。

**代價要講清楚**：標題字重是 **300（Light）** 配 72px 大字 ——
那是這個站最強的視覺簽名之一。換成系統字體後細字重的纖細感會掉一截
（macOS 上落到 SF Pro Light），而 380 / 570 這兩個可變字型的中間值
會被四捨五入成 400 / 600。**這是授權限制下的必然損失，不是做壞了。**

---

## 一個沒收進來的東西

首頁 hero 有一塊模擬 Retool 編輯器的**產品示範畫布**
（`PromptBox-module__*`、`CursorBox-module__*`、`tokenDom-module__*`），
有自己的一套 UI 色（`#D9D9D9` 底、12px 圓角）。

**那是產品截圖的向量化版本，不是設計系統。**
判準不是「我覺得它像產品」，而是原站 111 個第一方 CSS 變數裡
**沒有任何一個等於 `#D9D9D9`** —— 它是硬寫在元件裡的一次性值。
已用 `excludeColors` 聲明排除並附理由。

⚠ 但要分清楚兩件事（差點一起排除掉，G-8）：

| | 處置 |
|---|---|
| 這個畫布**外框**的陰影與模糊（`bg-surface-background-base` 第一方變數）| ✓ 收，成為 `.at36-elevated` |
| 框**裡面**那套模擬編輯器的 UI 色 | ✗ 不收 |

---

## 對 preflight WARN 的處置（G-3）

**「5 個按鈕文字對比低於 AA」→ 是量測方式的問題，不是設計的問題。**

7 個按鈕樣本裡 4 個的 `color` 量到 `rgba(0,0,0,0)`。讀 `page.html` 找到原因：
原站按鈕文字用**雙層 span** 做滑入動效，第二層是刻意透明的佔位層
（`aria-hidden="true"` + `invisible`，用來撐寬度避免 hover 時跳動）。
擷取器抽到的是它。

真正的文字色 `#151515` 配 `#E9EBDF` = **15.14，AAA**。

→ 按鈕 token 取**語意變數解析後的值**，不取被佔位層污染的量測值。

---

## 檔案

```
styles.css                 統一入口（import 順序不可調換）
tokens/colors.css          原色階 → 語意別名 兩層
tokens/scale.css           🔴 格線 / 間距 / 字級 / 圓角 / 動效
components/components.css  元件
components/layout.css      🔴 具名格線 / span 落位 / subgrid
examples/ui-kit.html       全元件樣本（最下面兩段是格線與 subgrid 示範）
examples/home.html         首頁組合範例
.no-webfonts               字型授權標記
```

---

## 怎麼用

```html
<link rel="stylesheet" href="styles.css">

<section class="at36-grid">
  <h2 class="at36-span-inner at36-h2">標題</h2>
  <div class="at36-span-main">主欄</div>
  <aside class="at36-span-aside at36-card">側欄</aside>
</section>
```

加 `at36-grid--debug` 可以把欄線畫出來 ——
**具名格線的好處要看得見才用得起來。**

---

## Do / Don't

**Do**

- 版面先問「這塊從哪條線到哪條線」，再寫 CSS
- 跨區塊對齊用 `subgrid`，不要量高度
- 容器直角、CTA 膠囊 —— **這個對比本身就是識別度**
- 所有 transition 用同一條 `cubic-bezier(.72,0,.12,1)`
- 深淺用 `.at36-dark` / `.at36-light` 包區塊，不要寫第二套元件樣式

**Don't**

- ❌ 不要用 `repeat(auto-fit, minmax())` 取代具名格線 —— 會退回「各自排版」
- ❌ 不要把欄數當響應式手段。欄數只有 26 / 36，**版面靠跨欄數變**
- ❌ 不要在 1440px 以上讓欄寬繼續長大
- ❌ 不要寫 `grid-column: span N`（少了 end，只跨 1 欄且不報錯）
- ❌ 不要用純白 `#FFF` 當內文色 —— 它只屬於 hover
- ❌ 不要補 web font（商業授權）
