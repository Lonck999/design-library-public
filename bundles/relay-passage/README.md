# Relay Passage

> 清單上的那一則，就是內頁的標題本身。
> 這裡配對的不是每頁都有的框架元素，是**內容項目** ——
> 所以名字必須由資料生成，而那一點決定了整個實作方式。

拆解自 **[una.im](https://api.example.com/)**（Una Kravets 個人站，Astro MPA），擷取於 2026-09-26。
風格分類 `view-transitioned` —— 這個分類的第 **2** 份（配額 2/2 補滿）。

---

## 🔴 為什麼是這個站

`node scripts/status.mjs --quota` 當日有兩個缺口：

| 缺口 | 狀態 |
|---|---|
| `anchored-overlay (1/2)` | 🔴 **已於 2026-09-23 實測 44 站後判定「找不到誠實的第 2 份」**（G-124、`scripts/_gap-2026-09-23.sh`）。不去推翻昨天的自己。 |
| `view-transitioned (1/2)` | ✅ 本次要補的 |

### 選站過程（可重跑：`bash scripts/_cand-2026-09-26.sh`）

09-25 那次已測過 24 站（批次 A/B/C），本次換一組**不重複**的 24 站：
公開寫過用 MPA view transitions 的個人／工作室站、框架官方 docs、CSS 實驗站。

實測 HTML ＋ 全部第一方樣式表，統計檢視轉場訊號。命中只有 3 站：

| 站 | `@view-transition` | 具名 | `class` | `::view-transition` | 判定 |
|---|---|---|---|---|---|
| nerdy.dev | 1 | 664 | 0 | 3 | 🔴 **已收錄**（`captures/nerdy-dev/`，佔 `scroll-linked`）→ 重複來源，不用 |
| **una.im** | **1** | **2** | 0 | 0 | ✅ 選它 |
| view-transitions.chrome.dev | 0 | 1 | 0 | 0 | 🔴 官方**示範夾具**，不是真實網站 |

其餘 21 站（含 svelte.dev、qwik.dev、remix.run、vike.dev、11ty.dev、
tympanus、awwwards、gradient.style…）**全部是 0**。

> ⚠️ `nerdy.dev` 的 664 個具名元素看起來遠比 una.im 的 2 個「豐富」，
> 但它已經被收錄成另一個分類的樣本。**同一個來源不做兩份** ——
> 那會讓 Library 的多樣性帳面上增加、實際上沒有。

---

## 🔴 這一份與第 1 份（Transit Sequence）的差別

兩份都在 `view-transitioned` 分類裡，但講的不是同一件事。**不要互相套用。**

| | Transit Sequence（chriscoyier.net） | **Relay Passage（una.im）** |
|---|---|---|
| 配對對象 | 框架元素（站名、頁首按鈕） | **內容項目**（文章卡 ↔ 內頁） |
| 名字來源 | 寫死在 CSS | **由資料生成**，寫在 inline style |
| 群組機制 | `view-transition-class` 管 16 張卡 | 原站**沒用**（實測 0 次） |
| root 快照 | 關掉（`html{view-transition-name:none}`） | **保留** |
| 文字錨點 | `object-position: left bottom` | `left top` |
| 主題機制 | `light-dark()` 單源推導 | `@media` ＋ `[data-theme]` **兩條腿** |
| 內文字族 | DM Sans（無襯線） | **Azeret Mono（等寬）** |

🔴 **最關鍵的差別是「生命週期」不是「風格」：**
框架元素每頁都存在，名字可以寫死。內容項目不是 —— 首頁上有哪幾則由資料決定，
所以名字只能是 `<slug>-title` / `<slug>-img`，而 slug 來自那篇文章自己。

這連帶決定三件事：
1. 名字只能寫在 inline style（CSS 裡寫不出動態值）
2. 轉場參數只能靠 `view-transition-class` 分類套用
3. **清單頁與內頁必須共用同一套名字規則**，否則靜默失效

---

## 🔴 主張已在原站實測，6/6（`node scripts/_una-vt-live.mjs`）

G-128 的教訓：「機制有沒有啟動」與「使用者看不看得出來」是兩件事。
前五項全綠、偽元素真的建出來，畫面上仍可能什麼都沒發生 ——
如果配對的兩個元素在兩頁的幾何位置一模一樣。

```
✓ ① @view-transition 被解析且 navigation 非 none — home=1 post=1 nav=auto
✓ ② 兩頁都有具名元素 — home=9 post=3
✓ ③ 同頁內無撞名
✓ ④ 配對成立 — 3 組: root, contrast-color-title, contrast-color-img
✓ ⑤ 🔴 配對元素兩頁幾何確實不同 — 總位移 7977px
       contrast-color-title: Δx=500 Δy=617 Δw=395 Δh=97  字級 16px → 88px
       contrast-color-img:   Δx=500 Δy=1017 Δw=740 Δh=199
✓ ⑥ 轉場實跑並建立 ::view-transition 偽元素 — 27 種
```

**負向控制**（🔴 報全綠的驗證器必須做，否則那個 6/6 沒有意義）：

| 植入 | 預期 | 實測 |
|---|---|---|
| 讓幾何差一律算 0 | ⑤ 變紅 | ✅ ⑤ 紅（總位移 0px），其餘照綠 |
| 把跨網域守衛改回舊寫法 | ① 變紅 | ✅ ① 紅（home=0 post=0），其餘照綠 |
| 兩者還原 | 全綠 | ✅ 6/6 |

---

## ⚠️ 過程中修掉的兩個「尺壞掉」

### 1. `capture.mjs` 的卡片選擇器接不住語意化命名（已修在來源，G-8）

第一次 capture 報 `cards: 0`，依 G-7 停下來查（`scripts/_una-sample-probe.mjs`）：
**四張文章卡確實存在、確實過得了上色濾網，但從未進入候選。**

原因是選擇器只認 class 帶 `card|panel|tile|item` 的，
而 una.im 的文章卡是 `<a class="blog">`。

🔴 **修法不是擴白名單** —— 下一個站會叫 post / entry / story / note，永遠補不完。
改成量**結構訊號**：同一個父層下有 ≥3 個同 class 的兄弟，那就是卡片列表的形狀，
**與它叫什麼名字無關**。修完 `cards: 0 → 5`，且 `thirdPartyExcluded` 仍為空。

### 2. 走訪 CSSOM 的「守衛」自己會丟例外（本 bundle 的驗證器）

`@view-transition` 明明在第一方 CSS 裡，驗證器卻報 0。依 G-11 先觀察
（`scripts/_una-atrule-probe.mjs` / `-probe2.mjs`）才找到真因：

```js
if (r.styleSheet && r.styleSheet.cssRules) walk(r.styleSheet.cssRules);
//     ^^^^^^^^^^^^^^^^^^^^^^^^^^ 🔴 讀跨網域 @import 的子規則會丟 SecurityError
//     而例外是在 if 的條件式裡丟的 —— 守衛守不住自己
```

una.im 的 `_slug_.css` **第 0 條**就是 `@import` Google Fonts（跨網域），
於是整張表的走訪在第一條就中止，後面的 `@view-transition` 永遠掃不到。

🔴 **這是 G-128 那個坑的下一層**：那次的根因是「漏了 `@import` 的子規則」，
所以修法是「把子規則也走進去」—— 而那個修法本身引入了這個例外。
**取子規則必須包在 `try` 裡**，`audit-render.mjs:404` 早就這樣寫了（G-12：能力沒跨檔案傳遞）。

---

## 🔴 先講這份拆的是什麼、不是什麼（G-7）

**拆的是**：una.im 第一方的兩張 Astro 產出樣式表（`_slug_.css` / `index.css`）。
**不是**：「這個網址上量得到的所有東西」。

| 量到的東西 | 身分 | 處理 |
|---|---|---|
| 32 個 CSS 變數 | 其中 **11 個是 `--astro-code-*`** —— Shiki 語法高亮的產物，建置工具塞的 | **不收那 11 個** |
| 16 個顏料 + 角色對映 | 第一方（原站 `@layer base`） | **全收**，並保留兩層結構 |
| `sampleHealth: buttons 1` | 實測全站可見互動元素只有 3 個，唯一像按鈕的是 `a.sign-up-btn` | **正確行為**，不發明三階按鈕 |
| `containerMaxWidth: 1433` | 那是滿版區塊被視窗撐出來的寬度，不是設計值 | **改用原站的 `--pageWidth: 120ch`** |
| `interactive.json: found []` | 已探測，此站無「互動後才出現的 UI」（純 CSS `:hover`） | 空是**有效結果**（G-9） |
| 兩張大理石紋 `url()` 背景 | 原站素材（`/home/marble/*.webp`） | **不夾帶**，bundle 用 SVG 示範圖 |

---

## 🔴 兩個顏色被改過亮度，其餘原樣（G-130）

對比數字要「解」不要「挑」。可重跑：
`python3 scripts/_rp-contrast.py`（量）→ `python3 scripts/_rp-solve.py`（解）。

| 角色 | 原值 | 在哪個底上不合格 | 解出 | 結果 |
|---|---|---|---|---|
| 淺色 `code-color` | `--forest #5D755A` | 卡片 `#F3E8E5` = **4.21** | `oklch(0.519 0.0501 141.94)` | 4.51 / 5.09 |
| 深色 `link` | `--teal #8FB6B0` | 卡片 `#40533E` = **3.76**、文章卡 `#464F4E` = **3.81** | `oklch(0.798 0.0428 184.79)` | 4.50 / 4.57 / 6.55 / 9.38 |

🔴 **色相與彩度完全沒動**（141.94/0.0501、184.79/0.0428）——
它們在色輪上仍是原站那個綠、那個藍綠，只是在卡片底上站得住。
這是 G-8 的正確用法：值有立足點，只是在某個角色下不成立，所以**調整而不是刪除**。
原值保留在 `--rp-forest-literal` / `--rp-teal-literal`。

⚠️ **G-130 的附帶教訓在這裡實際生效過**：只列「頁面底」會得出「兩個都合格」的結論
（頁面底上分別是 4.75 與 7.83）。這個站的底至少有四種 ——
**少列一個，解出來的值就是錯的，而且會通過自己寫的檢查。**

---

## 這個站真正的識別度（不只轉場）

1. **內文是等寬字**（Azeret Mono 300 重 14.4px），襯線只給標題層
   （h1 Aboreto、h2/h3 Gloock）。標題華麗、內文機械 —— 對比來自字族不是字級。
   🔴 Azeret Mono 只載入 200/300，**沒有 400**，那個「細」是刻意的。
2. **卡片依自己有多寬換版**，不是依視窗 —— 卡片列表是容器查詢的宿主
   （`@container rp-card-section (width <= 550px / 450px)`）。媒體查詢做不到這件事。
3. **顏料與角色兩層分離**，深色主題只換角色指向，一個顏料都不改。
4. **版面尺標用 `ch` 不用 px**（`120ch` / `72ch`）—— 換字型時版面跟著走。
5. **縮圖套統一濾鏡** `sepia(.25) saturate(.75) hue-rotate(-10deg)`，
   讓不同來源的圖看起來成套；**內頁不套**（濾鏡的作用是讓列表成套）。
6. **直角為主、只有搜尋框是 pill**（100px）。卡片圓角 0、無邊框、無陰影 ——
   「卡片感」全部來自底色與網格。

---

## 用法

```bash
open bundles/relay-passage/examples/home.html   # 點第一張卡片看接力轉場
```

```html
<link rel="stylesheet" href="bundles/relay-passage/styles.css">
<script src="bundles/relay-passage/components/components.bundle.js"></script>

<!-- 清單頁 -->
<a class="rp-card" href="/posts/my-post" data-rp-slug="my-post">
  <figure class="rp-card-figure"><img src="thumb.png" alt=""></figure>
  <div class="rp-card-body">
    <h3 class="rp-card-headline">標題</h3>
    <p class="rp-card-summary">摘要</p>
  </div>
</a>

<!-- 內頁：🔴 slug 必須完全一樣 -->
<figure class="rp-post-figure" data-rp-slug="my-post"><img src="thumb.png" alt=""></figure>
<h1 class="rp-post-headline" data-rp-slug="my-post">標題</h1>
```

🔴 **`data-rp-slug` 在同一頁內必須唯一** —— 撞名會讓瀏覽器放棄整個轉場，
而且完全靜默。`RelayPassage.autoLink()` 偵測到撞名會在 console 警告
（**警告但不自動修正**：修正會配到錯的對象，比不轉場更糟）。

⚠️ **跨文件轉場不需要 JS** —— `@view-transition` 自動接管。
JS 只做三件事：產生名字（單一來源）、封裝同文件轉場、主題切換。

### 主題切換

```js
RelayPassage.theme.toggle();   // 深 ⇄ 淺，寫進 localStorage
RelayPassage.theme.reset();    // 清掉記憶，回到跟隨系統偏好
RelayPassage.theme.get();      // 'light' | 'dark'
```

🔴 **沒存過偏好時 `restore()` 什麼都不做** —— 硬寫 `data-theme`
會蓋掉 `@media (prefers-color-scheme)`，系統設定相反的人永遠看到錯的版本。

實測 5/5（`node scripts/_rp-toggle-live.mjs`，真的去 click 那顆按鈕）：

```
✓ ① 系統 dark、未點擊 → 深（跟隨系統）
✓ ② 點一次 toggle → 淺（使用者覆寫贏過系統）
✓ ③ 再點一次 → 深
✓ ④ reset 後 → 深（清掉記憶回到系統偏好）
✓ ⑤ 🔴 系統 light ＋ reset → 淺（證明 ④ 不是寫死深色才通過）
```

⚠️ **⑤ 才是關鍵**：只測 ④ 的話，一個「reset 什麼都不做」的實作也會通過。

### 伺服器端元件（10 個，回傳 HTML 字串）

```js
RelayPassage.CardList([{ slug:'my-post', href:'/posts/my-post',
  title:'標題', dek:'摘要', meta:'2026-09-26', image:'thumb.png' }]);
RelayPassage.PostHead({ slug:'my-post', title:'標題', image:'thumb.png' });
```

🔴 這些函式**不碰 DOM**，所以在 Node 裡也能跑（`check-bundles.mjs`
就是在沒有 `document` 的沙箱裡呼叫它們）。
⚠️ `Card` 沒給 `slug` 時會從 `href` 推 —— 但**明確給比較安全**，
因為 slug 是跨頁配對的身分來源，推錯就是靜默不轉場。

### 支援度（沿用 09-25 查證的 MDN 原文，不是版本號推測）

- `document.startViewTransition()`（同文件 / SPA）：**Baseline 2025 — Newly available**
- `@view-transition`（跨文件 / MPA）：**Limited availability**，MDN 明說「not Baseline」

🔴 兩層支援度**不一樣**，不要一起講成「支援了」。
未支援時安靜地變回一般換頁 —— **降級本身就是可用狀態，不需要也不該加 polyfill**。

---

## 檔案

```
relay-passage/
├── styles.css                    入口（@import 其餘六份）
├── tokens/
│   ├── colors.css                顏料 16 + 角色對映 + 雙主題兩條腿
│   ├── scale.css                 間距/容器(ch)/圓角/時間尺標
│   └── fonts.css                 三字族分工（字型已內嵌，82KB）
├── components/
│   ├── transitions.css           🔴 識別度全在這裡
│   ├── components.css            卡片/按鈕/搜尋/導覽/標籤
│   ├── layout.css                單欄 + 容器查詢
│   └── components.bundle.js      names() 單一來源 + swap()
├── examples/                     home / article / ui-kit
└── assets/
    ├── fonts/                    Aboreto 2 + Azeret Mono 2 + Gloock 3
    └── demo-thumb*.svg           示範圖（SVG，不夾帶原站素材）
```
