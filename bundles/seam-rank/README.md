# Seam Rank

> **疊層序是兩段有名字的階梯：元件內的個位數決定「相鄰元件共用的那條框線歸誰」，1000 起的一段決定「誰浮在誰上面」，中間的空檔保證兩段永遠不打架。**

拆解自 [Bootstrap v6 文件站](https://getbootstrap.com/docs/6.0/forms/input-group/)（MIT），擷取 **2026-11-13**（強制淺色）。
風格分類 `stacking-ordered` —— **第 1 份（新分類）**。

| | |
|---|---|
| 主題檔 | `systems/bootstrap-zindex/DESIGN.md` |
| 擷取存檔 | `captures/bootstrap-zindex/`（3622 元素／490KB CSS／按鈕 7／卡片 10／CSS 變數 464／四支 probe 齊，dualTheme false，`colorScheme: forced:light`）|
| 找缺席維度 | `bash scripts/_gap-2026-11-13.sh`（CB～CL 十一組新軸）|
| 選站（真瀏覽器）| `node scripts/_zlayer-live-2026-11-13.mjs <url>...`（34 站：層級 token 表 TIER、`z-index: var(` 規則數 VDECL、字面值 LDECL、頁面上真的吃 token 的元素 USE）|
| 原站實測 | `node scripts/_ss-orig-2026-11-13.mjs`（input-group focus 前後 z、ring 右段像素、注入 `z-index:auto` 反事實；btn-group hover／focus／active 的 z）→ `captures/bootstrap-zindex/_ss-orig.json` |
| 例頁產生 | `node scripts/_sr-kit-2026-11-13.mjs`（元件 markup 由 `components.bundle.js` 產，**改 JS 後要重跑**；標記重複會 exit 1）|
| 主張驗證 | `node scripts/_sr-claims-2026-11-13.mjs` → **14/14** |
| 負向控制 | `bash scripts/_sr-negctl-2026-11-13.sh` → **16/16**（15 個植入各紅在預期那條＋baseline 全綠；`code_freeze_guard` 包著跑）|
| 通用驗證 | verify 無問題（主色 5/5、特徵 CSS 4/4）／verify-fonts（`.no-webfonts`）／audit-render 三輪 lowContrast none／verify-forced-colors 1/1／design.md lint 0 error |
| 預覽圖 | `node scripts/shoot-bundle.mjs seam-rank --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/seam-rank/styles.css">
<script src="bundles/seam-rank/components/components.bundle.js"></script>
<script>SeamRank.wire(document)</script>
```

```css
/* 自己的元件：只回答「這個狀態重不重要」，答案就是段一的格子 */
.my-segment > button { position: relative; margin-inline-start: calc(-1 * var(--sr-border-w)); }
.my-segment > button:hover         { z-index: var(--sr-z-hover); }
.my-segment > button[aria-pressed="true"] { z-index: var(--sr-z-selected); }
.my-segment > button:focus-visible { z-index: var(--sr-z-focus); }

/* 自己的浮層：在段二找最接近的那一階，不新增階 */
.my-popup { position: absolute; z-index: var(--sr-z-popover); }
```

| 段 | token | 值 | 原站 | 用途 |
|---|---|---|---|---|
| 二 | `--sr-z-toast` | 1070 | `toast` | 通知 |
| 二 | `--sr-z-tooltip` | 1060 | `tooltip` | 提示 |
| 二 | `--sr-z-popover` | 1050 | `popover` | 氣泡 |
| 二 | `--sr-z-dialog` | 1040 | `dialog` | 非 modal 對話框（modal 走 top layer，不吃 z-index）|
| 二 | `--sr-z-drawer` | 1030 | `drawer` | 抽屜 |
| 二 | `--sr-z-fixed` | 1020 | `fixed` | 固定列 |
| 二 | `--sr-z-sticky` | 1010 | `sticky` | 黏著列 |
| 二 | `--sr-z-menu` | 1000 | `menu` | 下拉選單 |
| | | 6～999 | — | **空檔** |
| 一 | `--sr-z-focus` | 5 | input-group `:focus` 5 | 焦點（ring 歸它）|
| 一 | `--sr-z-invalid` | 4 | input-group `.is-invalid` 4 | 驗證失敗 |
| 一 | `--sr-z-valid` | 3 | input-group `.is-valid` 3 | 驗證通過 |
| 一 | `--sr-z-selected` | 2 | input-group 內按鈕 2、btn-group active 2 | 選取／平時的按鈕 |
| 一 | `--sr-z-hover` | 1 | btn-group hover 1 | 懸停 |

元件（`window.SeamRank`）：`InputGroup`、`ButtonGroup`、`Pager`、`Dropdown`、`Toast`、`Ladder`、`wire`。

---

## 選站紀錄

### 為什麼是這個維度

11-12 之後 `status.mjs --quota` 全滿（「未定義分類」無漏登記）。
用 `grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u` 列出已量過的約 330 軸，
再開 `_gap-2026-11-13.sh` 量**沒量過的**十一組（89 bundle／100 capture）：

| 軸 | bundle | capture | 判 |
|---|---|---|---|
| 🔴 **`z-index: var(`** | **2**（neon-notebook）| **366（patternfly 65、mmm-page 55、monocle 53、linear 37、gutter-hold 27、excalidraw 27、airbnb 23…）**| ✅ 量最大的真空缺，8 站以上 |
| `z-index ≥1000` 字面值 | 8 | 424 | 不是缺口（大家都在寫魔術數字 —— 這正是對照組）|
| 0.5px 髮絲線 | 0 | 61（linear 19、clerk 11）| 缺口，量小 |
| `@media` resolution／dpr | 0 | 93（codedex 52 單站）| 單站撐起（G-20 型）|
| text-decoration wavy/dotted/dashed/double | 2 | 109（redhat 22）| 缺口，但多為連結樣式 |
| `zoom` | 0 | 20 | 量少 |
| letter-spacing 負 em／var()、transition-duration var()、tap-highlight、text-fill-color、print-color-adjust、overflow-anchor | — | — | 不是缺口 |

⚠️ 第一輪 `-webkit-tap-highlight-color`／`-webkit-text-fill-color` 報 0／0 —— **grep 把 `-` 開頭的樣式當成選項，靜默回 0**。
改寫成 `[-]webkit-…` 後是 6／189、5／173（不是缺口）。腳本開頭已註明。

⇒ **89 份 bundle 只有 1 份讓 z-index 走 token**，而原站樣本裡 8 站以上有層級 token 表。

### 為什麼是 Bootstrap v6（G-203：CSS 文字裡有 ≠ 頁面上有）

`_zlayer-live` 真瀏覽器掃 34 站：

| 站 | TIER（:root 層級 token）| VDECL | LDECL | USE | 判 |
|---|---|---|---|---|---|
| patternfly.org | 13（100…600）| 68 | 11 | 5 | 只有段二；已是 `press-ledger` 的來源網域 |
| linear.app | 17（`--layer-*` 1…11000）| 27 | 4 | 3 | 只有段二，有 `--layer-1/2/3` 但沒有狀態語意；已是 `midnight-precision` 的來源網域 |
| mantine.dev | 5（app 100／modal 200／popover 300／overlay 400／max 9999）| 24 | **23** | 7 | 元件別名多，但字面值幾乎一樣多 |
| **getbootstrap.com/docs/6.0** | 0 在 :root（`--bs-z-*` 實際**有**，量測器的名字正則漏了 `z-` 開頭，見下）| 27 | 10 | **10～11**（button-group／input-group 頁）| ✅ 兩段都有、而且官方文件明寫 |
| chakra-ui.com、park-ui.com | 12～13 | 0／12 | 0／1 | **0** | 只有宣告，頁面沒人用 |
| paste.twilio、github.com | 15 | 1～2 | **126／172** | 0 | token 表在，元件全寫字面值 |
| mui.com、gitlab、notion、eui、open-props、heroui、mdn | 1～8 | ≤15 | — | 0～2 | 少 |
| primer、atlassian、shopify、figma、framer、raycast、sanity、cal.com、wordpress、stripe、tdesign、arco、semi、carbon、spectrum、lightning、fluent2、polaris | 0 | 0 | 0～89 | 0 | 沒有層級 token（或 CSS 跨源讀不到）|

⚠️ **量測器的 TIER 對 Bootstrap 報 0 是我的正則漏了**：`/(z-?index|zindex|layer|stack|elevation-z|--z-)/` 的 `--z-` 只匹配**開頭**是 `--z-` 的名字，`--bs-z-menu` 不中。
`_ss-orig` 直接讀 `--bs-z-*` 拿到 13 個（含 `.z-n1`～`.z-3` 的段一工具類）。**這不影響選站結論**（USE 是另一個量），但 TIER 那一欄對「有前綴」的系統是低估的。

Bootstrap 的 [layout/z-index](https://getbootstrap.com/docs/6.0/layout/z-index/) 頁原文：
> To handle overlapping borders within components (e.g., buttons and inputs in input groups), we use low single digit z-index values of 1, 2, and 3 for default, hover, and active states. On hover/focus/active, we bring a particular element to the forefront with a higher z-index value to show their border over the sibling elements.

這段就是段一的定義。**34 站裡只有這一站把「元件內那幾個小數字是做什麼的」寫成規則**；其他站的 1／2／3 都是散落的字面值。

`check_prior_verdict.py getbootstrap.com` → captures 裡沒有這個網域。

### 原站實測（`_ss-orig-2026-11-13.mjs`，強制淺色）

| 量 | 結果 |
|---|---|
| `:root --bs-z-*` | menu 1000／sticky 1010／fixed 1020／drawer 1030／dialog 1040／popover 1050／tooltip 1060／toast 1070；另有 `-n1`／`0`～`3` |
| 元件別名 | `.menu --bs-menu-zindex` 1000、`.popover` 1050、`.tooltip` 1060、`.toast-container` 1070、`.drawer` 1030（別名 → computed z 一致）|
| input-group「輸入框＋按鈕」 | 平時輸入框 `auto`、按鈕 `2`；focus 輸入框後 `5`。兩者重疊 **1px**（`inRight − btLeft = 1`）|
| ring 右段像素（按鈕左框那 1px）| 有 z：`(111,200,255)`＝ring 色；注入 `.input-group > * { z-index: auto !important }`：`(171,178,184)`＝按鈕框色 |
| btn-group（`btn-solid theme-primary` ×3）| 平時 `auto`、`margin-inline-start: -1px`；hover 第 2 顆 `1`、active `2`、focus `3` |
| 容器 isolation | `.input-group`／`.btn-group` 都沒有（頁面 iso=0；只有 `.nav-tabs .nav-link:hover` 一處用 isolation）|
| `.form-control` | 1px gray-200 框、8px 圓角、38 高、12px 左內距、`box-shadow: inset 0 1px 2px` 8% 黑、focus `outline: 3px` primary-focus-ring、offset −1px |

---

## 偏離

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | `.btn-solid.theme-primary`：白字壓 `--bs-primary-bg` `oklch(.6 .24 240)` ＝ **3.56:1** | 實心鈕底用原站自己的 `--bs-primary-fg`（`oklch(.504 .2016 240)`），hover／active 照原站 `oklch(from …)` 公式 | 不到 AA；換成原站色階裡下一格，不是我挑的色（⑭ 9.29）|
| 2 | 段一是字面數字；btn-group focus 3、input-group focus 5、pagination focus 3 | 段一命名成 token，數值取 input-group 那組（1～5），btn-group／pagination 的 focus 都是 5 | **同一元件內的相對順序沒變**（⑥ 量 rest<hover<pressed<focus），而相對順序是唯一有意義的東西。命名之後新元件不用再猜「focus 該是 3 還是 5」|
| 3 | 元件別名 `--bs-menu-zindex: var(--bs-z-menu)`（每個浮層一個可覆寫變數）| 不做別名，元件直接吃全域階 | 別名讓「這個選單在哪一階」多一層間接；本份要示範的是階梯本身。要讓單一元件可覆寫，照原站模式加一層就好 |
| 4 | 文件站字型 Geist／Geist Mono | 框架的 `--bs-body-font-family` 系統堆疊 | 文件站外框，不屬於框架；`.no-webfonts` |
| 5 | 選取中的 outline 鈕（原站沒有這個元件組合）| `--bs-primary-fg-emphasis` on `--bs-primary-bg-subtle`（原站 `.menu-item:hover` 的配對）| 第一版用 primary-fg（4.28）被 audit-render 抓到 |
| 6 | `.menu-item` border 0 | forced-colors 下給 1px ButtonText 邊框 | verify-forced-colors：高對比下選單項沒有可見邊界 |

---

## 主張（`_sr-claims-2026-11-13.mjs`，14 條）

| # | 主張（量「壞掉長什麼樣」）| 負向控制 |
|---|---|---|
| ① | 段二 8 階等於原站、段一嚴格遞增、空檔 ≥ 995 | `tierdrift`（toast 1065）、`menulow`（menu 4）|
| ② | 元件 CSS 沒有 z-index 數字字面值 | `literal` |
| ③ | input-group：按鈕平時 = selected、focus 後輸入框 = focus ＞ 按鈕 | `nofocusz`（只拿掉輸入框那條）|
| ④ | **像素**：focus 時 ring 右段在按鈕左框上是 ring 色；token 設 auto 時變回按鈕框色 | `focustie`（focus＝2，跟按鈕同層）|
| ⑤ | 每組相鄰元件實際重疊 1px（例頁 18 處，放大區排除）| `nooverlap` |
| ⑥ | btn-group rest < hover < pressed < focus | `bgorder`（hover＝focus）|
| ⑦ | 放大區左欄吃 token、右欄是 auto（兩欄真的不同）| `zoomsame` |
| ⑧ | **像素**：invalid 輸入框右緣中點，左欄是紅框色、右欄是鄰居灰框色 | `invalidlow`（invalid＝1）|
| ⑨ | 打開的選單 z = menu，在與下排（pressed z 2、focus z 5）重疊處 `elementFromPoint` 拿到選單 | `ddisolate`、`menulow` |
| ⑩ | 元件容器沒開堆疊脈絡（isolation／z／opacity／transform／filter／contain／will-change）| `igisolate` |
| ⑪ | 吃段一 token 的 39 個元素 position 都非 static | `staticpos` |
| ⑫ | toast = toast 階且是全頁最高；sticky = sticky 階 | `toastlow` |
| ⑬ | 元件 JS 輸出沒有 inline z-index | `inlinez`（重建 kit）|
| ⑭ | 實心鈕白字對比 ≥ 4.5 | `lowcontrast`（退回 primary-bg）|

---

## 抓到並修掉的

| # | 現象 | 實查 |
|---|---|---|
| ① | 第一輪 capture 是深色 | 本機 OS 深色 ⇒ `data-bs-theme="dark"`（KNOWN-ISSUES 10-27）。`CAPTURE_SCHEME=light` 重抓、probe／extract 全重跑 |
| ② | 主張 ④⑧ 第一輪紅，「有 token」「拿掉 token」兩種情況量到的距離完全一樣 | 我的 `toRGB` 讀 `ctx.fillStyle` 字串再拆數字 —— Chrome 157 對 oklch 色回 `"oklch(0.76 0.012 245)"`，拆出來是 L/C/h 不是 RGB（G-210③ 同型）。改成畫一個像素再讀 |
| ③ | 主張 ⑤ 10 處重疊 2.5px | 放大區 `scale(2.2)`，rect 是放大後的 ⇒ 排除 `.zoom` |
| ④ | `_ss-orig` 第一版找到的 input-group 是 `type="file"` | 那組 focus 不到文字框，z 一直是 auto。改找 `:not([type=file])` |
| ⑤ | 例頁出現兩個 toast | 我手改例頁時，用「未填的標記」去比對，舊的已填區塊沒被移除。`_sr-kit` 加了「每個標記必須恰好 1 次」|
| ⑥ | Claude 看預覽圖：放大區標題寫「上／下」實際是左右；實心分段組「三格都像被選」| 標題改「左／右」；說明補「實心組每格都是藍底，原站 btn-group＋btn-solid 就是這樣」|
| ⑦ | verify 報 `#C9EAFF` 沒對應 | 是 `--bs-primary-bg-subtle`，本份真的在用（選取中的 outline 鈕）⇒ 補進 front matter `selected` |
| ⑧ | 我第一版漏了 `.form-control` 的內凹陰影 | `draft.signature.css.shadows` 有 `inset 0 1px 2px` 38 處，是 `--bs-control-box-shadow: var(--bs-box-shadow-inset)`。補 `--sr-shadow-inset` |
| ⑨ | DESIGN.md hover 色 `#005DB7` 是我手估的 | 照原站公式實算 `#0060CA`（G-211④）|

---

## 已知限制

- 段二只示範 menu／sticky／toast 三階的實物；drawer／dialog／popover／tooltip 只有 token
- modal dialog 用 `<dialog>.showModal()` 時進 top layer，**不吃 z-index**（`anchored-overlay` 那份的主題）—— `--sr-z-dialog` 只給非 modal
- 沒做暗色（capture 是強制淺色抓的）
- **元件別名、語意名非等距、浮層高於 dialog** 這三個本份沒做的方向，由第 2 份 [`flyover-tier`](../flyover-tier/README.md)（Salt DS，2026-11-14）補上，那份 README 有兩份對照表（G-153：資訊雙向落地）
- 放大區用 `transform: scale(2.2)` —— 那是例頁裝置，transform 會開堆疊脈絡，所以放大區內的 z-index 只在區內比大小（剛好就是要示範的）
