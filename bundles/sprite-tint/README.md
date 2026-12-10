# Sprite Tint

> **圖示住在 sprite 裡，外面的選擇器碰不到它；能穿過去的只有繼承。**

拆解自 [ionic.io/ionicons](https://api.example.com/ionicons)（Ionicons 8.0.13），擷取 2026-11-08。
風格分類 `css-painted-icon` —— **第 2 份**（第 1 份 [`stroke-ink`](../stroke-ink/README.md)，lucide.dev）。
主題檔 `systems/ionicons/DESIGN.md`。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 單一入口（@import 四份）|
| `tokens/colors.css` | 原站 `--color-*`（逐字）＋四個偏離 |
| `tokens/scale.css` | Inter（OFL）、尺標、三階陰影 |
| `tokens/icon.css` | 🔴 識別度：`.ionicon` 三條規則、`--st-stroke`／`--st-icon-size` |
| `components/layout.css` | 導覽、按鈕、搜尋、toggle、圖示格、toast |
| `components/components.bundle.js` | `SpriteTint.{Icon, Sprite, Button, Search, Cell, Grid, Toggle, Toast, Note}`；內含 81 個 symbol |
| `examples/ui-kit.html` | 由 `scripts/_st-build-kit-2026-11-08.mjs` 產生（**改 JS 後要重跑**）|
| `assets/IONICONS-LICENSE.txt` | Ionicons MIT（GitHub API `spdx_id: MIT`）|
| `assets/fonts/Inter/` | Inter latin 子集＋OFL.txt |

| 工具 | 指令 |
|---|---|
| 重建 sprite | `python3 scripts/_st-build-sprite-2026-11-08.py`（從 `captures/ionicons/page.html` 逐字抽，驗 path 零顏色屬性）|
| 重建 kit | `node scripts/_st-build-kit-2026-11-08.mjs` |
| 主張 | `node scripts/_st-claims-2026-11-08.mjs`（11 條）|
| 負向控制 | `bash scripts/_st-negctl-2026-11-08.sh`（14/14）|
| 原站實測 | `node scripts/_ion-live-2026-11-08.mjs`（`PIX=1` 量綠像素、`CLICK=1` 點格子看 toast）|

---

## 選站

### 為什麼還要第 2 份：stroke-ink 只涵蓋一半

`stroke-ink` 的機制是 **inline `<svg>`，CSS 壓過 svg 上的展示屬性**。
但圖示庫的另一大用法是 **sprite ＋ `<use>`** —— 一份 `<symbol>` 定義、全站引用。
那條路的規則完全不同：`<use>` 的複本在 shadow tree 裡，**外部選擇器根本碰不到 path**，
能改它的只有繼承。只收 inline 那半，這個分類就少了一半的真實寫法。

### 真瀏覽器重掃 10 站（`_svgpaint-live-2026-11-07.mjs`，W=1280）

| 站 | 可見 svg | `<use>` | 跟字色 | 線寬 CSS 決定 | 判 |
|---|---|---|---|---|---|
| **ionic.io/ionicons** | 522 | **519** | 0¹ | 0/1 | ✅ sprite，path 零顏色屬性 |
| phosphoricons.com | 1557 | 0 | 1555 | 0/154 | inline、線寬在屬性 |
| basicons.xyz | 729 | 0 | 726 | 0/827 | 同上，有 2 個 overlay |
| hugeicons.com/icons | 16 | 0 | 15 | 0/20 | 同上 |
| streamlinehq.com/icons | 54 | 0 | 14 | 0/57 | 同上，有 2 個 overlay |
| radix-ui.com/icons | 333 | 0 | 333 | — | fill 屬性 `currentColor`（屬性不是 CSS）|
| oddbird.net | 30 | 0 | 25 | 2/2 | 只有 2 條筆畫，量太少 |
| remixicon／akar-icons／mynaui | 0 | — | — | — | 首頁沒有 inline svg（圖示在 canvas／內頁／icon font）|

¹ 量測器只看 light DOM 的 path —— `<use>` 的 path 在 shadow tree，**它量不到**，所以報 0。
這正是要另外寫 `_ion-live` 的原因：

### 原站實測（`_ion-live-2026-11-08.mjs`）

| 量什麼 | 結果 |
|---|---|
| 隱藏 sprite | `<svg data-ionicons="8.0.13" style="display:none">`，**1,357** 個 `<symbol class="ionicon">` |
| path 上的屬性 | `d`、`class`、`stroke-linecap`、`stroke-linejoin`、`stroke-miterlimit`…（**沒有 fill／stroke 顏色**）|
| path 的 class | `ionicon-fill-none ionicon-stroke-width`／`ionicon-stroke-width`／`ionicon-fill-none`／（無）|
| 三條規則 | `.ionicon{fill:currentcolor;stroke:currentcolor}`、`.ionicon-fill-none{fill:none}`、`.ionicon-stroke-width{stroke-width:32px}` |
| 格子 color 改 `#0f0`（32×32 截圖）| 綠像素 0 → **207**（墨量 275 不變）—— 顏色穿過 `<use>` |
| 點格子 | 選中 `rgb(236,240,246)`、底部 toast 顯示名稱＋`<ion-icon name>` 程式碼 |

⚠️ 同一批實測的限制：`PIX` 那次把 `style.strokeWidth = 64px` 寫在外層 svg 上，墨量**沒變** ——
因為 `.ionicon-stroke-width` 直接寫在 path 上，贏過繼承。所以原站的線寬**不是**旋鈕；
**本份把它改成 `calc(var(--st-stroke) * 1px)`，是加上去的，不是原站有的**（見「偏離」）。

### 被否決 / 不重抓

| 站 | 理由 |
|---|---|
| tabler.io/icons、iconoir、heroicons、feather | stroke-ink 已否決過（見那份 README）|
| oddbird.net | 2 條筆畫，量太少；且 `anchor-positioning.oddbird.net` 有否決紀錄（G-143）—— 網域不同，但本份沒用到它 |

---

## 偏離原站

| 項目 | 原站 | 本份 | 理由 |
|---|---|---|---|
| 🔴 線寬 | 寫死 `32px`（外層改不動）| `calc(var(--st-stroke) * 1px)` | 讓線寬也走繼承；預設 32 時畫面與原站相同（④ 預設格 `--st-stroke=32`）|
| 🔴 連結／toggle 藍 | `#3880FF` 對白 **3.68** | `#3171E0`（4.60）| 13–18px 文字要 4.5（⑩，`linkorig` 必紅）|
| 🔴 toggle 未選中 | 藍字 `opacity .5`（≈1.9）| pale-sky 實色 `#697384`（4.79），選中才是藍 | ⑩，`toggleorig` |
| 按鈕字 | `#697384` on `#ECF0F6` **4.19** | `#4C5873`（原站 melrose-dark，6.22）| ⑩ |
| 搜尋圖示 | heather `#BEC7D5` **1.70** | oslo-gray `#868B95`（3.42）| 非文字要 3（⑧，`heather`）|
| 焦點 | 3px `#C2D8FF` 光暈（1.44）| 2px `#3171E0` outline | 原站焦點幾乎看不見 |
| logo 藍 | 寫在 svg 上 | 寫在包裝 `<span>` 上 | forced-colors 不強制 svg 自己的 color（⑦，見下方③）|
| 退路 | 無（樣式表掛掉 ⇒ outline 灌成實心）| sprite 內嵌 `:where()` 三條 | ⑨，`nofallback` |
| h1 字型 | IonEina（Ionic 自有，無公開授權）| `"Helvetica Neue", Helvetica`（原站自己的 fallback）| 授權 |
| toast | 點了才滑上來 | kit 裡多放一份 in-flow 的展示版 | 預覽圖看得到；真的那份仍是 fixed＋點擊開 |

---

## 量出來的結論（寫 bundle 前不知道的）

1. **外部選擇器碰不到 `<use>` 複本**：`.x path, .x use { stroke: red; fill: red }` ⇒ 畫面 0 紅像素；
   改祖先 `color` ⇒ 立刻變紅（③）。所以 `use` 上的 fill 對 `.ionicon` 已明寫 `currentColor` 的 path **也無效** ——
   `usefill` 植入只能靠 ② 的規則走訪抓到，畫面上看不出來
2. **樣式表載不到時，outline 圖示會變實心塊** —— path 沒有 `fill` 屬性，預設 black。
   原站沒有任何退路；本份在 sprite 內放 `:where()` 規則（權重 0，不會蓋過 `tokens/icon.css` 的旋鈕）
3. 🔴 **Chrome 156 forced-colors 不強制 SVG 元素自己的 `color`**（`/tmp/_tmp-st-fc` 實測）：
   `svg { color: rgb(49,113,224) }` 在 forced 下 computed 與畫面都不變；同色寫在 `span`／`a` 上 ⇒ 變成系統色。
   第一版 logo 把藍寫在 `.st-brand .st-icon` 上，⑦ 抓到。**stroke-ink 那份沒踩到，因為它的圖示色全是繼承來的**
4. **`getComputedStyle` 拿不到 shadow tree 裡 path 的值** ⇒ 本份所有「畫成什麼」的主張都量截圖（① ③ ④ ⑥ ⑦ ⑨）
5. **對比要把 opacity 混進去**：⑩ 第一版只讀 `color`，`toggleorig`（原站 opacity .5）全綠 —— 植入全綠的第②種解釋（斷言沒有分辨力）

---

## 主張（`_st-claims`，11 條）

| # | 主張 | 負向控制 |
|---|---|---|
| ① | 抽 9 顆圖示，畫面主色＝外層 computed color | `iconhex` |
| ② | 紅線 1：沒有規則替圖示上色；svg／use 無 inline style 或顏色屬性 | `usefill`／`inlinestyle` |
| ③ | 外部選擇器碰不到 `<use>` 複本；只有 color 穿過去 | （平台事實；`iconhex` 連帶紅）|
| ④ | `--st-stroke` 16 < 32 < 48 墨量嚴格遞增 | `swfixed`／`swunit` |
| ⑤ | 尺寸 16／32／48，格子 32 | `sizenoop` |
| ⑥ | 變體＝換 href：三變體墨量兩兩不同；toggle 21 格 href 全換、svg 屬性不動 | `variantcls` |
| ⑦ | forced-colors 下畫成系統字色，且與非 forced 不同 | `fcsvg` |
| ⑧ | 42 顆可見圖示對底色 ≥3:1 | `heather` |
| ⑨ | 樣式表載不到時 outline 仍是線稿（墨量 1.00 倍）| `nofallback` |
| ⑩ | 連結／按鈕／toggle 兩態／nav ≥4.5（含 opacity）| `toggleorig`／`linkorig` |
| ⑪ | hover 長陰影圖示色不變；點選 ⇒ 選中＋toast 名稱與 href 更新 | `toastdead` |

負向控制 **14/14**（13 植入＋baseline），以 `code_freeze_guard.py` 包著跑：「程式碼全程未變，結果可信」。
第一輪 13/14：`toggleorig` 全綠 → 見上方結論 5。

---

## 交付前檢查（2026-11-08 實跑）

| 工具 | 結果 |
|---|---|
| `verify.mjs ionicons` | 色彩 1/1、主色覆蓋 3/3、排版 6/6、圓角通過、**特徵 CSS 2/3**（「互動位移 transform」刻意留紅：原站唯一的 hover transform 是 nav 外連小箭頭 `#arrow translate(1px,-1px)`，不是按壓感 —— stroke-ink／genko-cell／hairline-wrap 同處置）|
| `design.md lint` | 0 errors、9 warnings（orphaned-tokens，雙層寫法預期）|
| `check-bundles` | 1/1（元件 9 個，命名空間 SpriteTint）|
| `verify-fonts` | Inter 本地載入、生效 |
| `audit-render` | 三輪 `lowContrast: none`、dirty none（第一輪抓到版本 badge `#697384` on `#ECF0F6` 4.19 → 改 btn-ink）|
| `verify-forced-colors` | 按鈕 12/12、焦點 8/8（第一輪 11/12：`a.st-btn` 原站 `border: 0` → 補 1px 透明邊、padding 減 1px 外框不變）|
| `verify-no-nested-css-comments` | 1 紅為既有 `radix-input`（10-22 已記），非本份 |
| `_st-claims` | 11/11 |
| `_st-negctl` | 14/14（`code_freeze_guard` 包著跑，程式碼全程未變）|

### UX-CHECKLIST 最小版

| 題 | 結果 |
|---|---|
| 觸控尺寸 | 圖示格 ≥70×70 ✅；`.st-btn` 高 32（原站值）**< 44** ⚠️ —— 照收原站，桌機工具站；要上手機自行加 `min-block-size: 44px` |
| `:focus-visible` | 按鈕、格子、toggle、連結、nav 都有 2px `#3171E0` ✅ |
| 顏色不是唯一提示 | toggle 選中＝藍＋2px 底線；格子選中＝底色＋`aria-pressed` ✅ |
| 狀態回饋 | 點格子 ⇒ toast（`role="status"`）✅ |
| 減少動態 | `prefers-reduced-motion` 關掉全部 transition ✅ |

### 「這是選擇還是預設值？」（UX-CHECKLIST 第二問）

⚠️ **白底＋藍灰中性＋單一藍是 SaaS 文件站的高度預設值**（五種 AI 生成感裡的「SaaS 卡片組」那一型色票）。
本份的識別度**不在色票** —— 它在「圖示是 sprite 的複本、只能靠繼承上色」這條規則，換色票規則照樣成立。
色票照原站收，是因為這個庫收的是「某個時間點的設計」。**好不好看只有 Lonck 能回答** —— 預覽圖已附。
