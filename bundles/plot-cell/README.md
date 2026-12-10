# Plot Cell

> **圖表不是一張畫，是一張表。
> 數字寫在格子裡，CSS 把它讀成長度、角度、頂點。**

拆解自 [chartscss.org](https://api.example.com/charts/bar/)（Charts.css v1.1.0 的文件站，MIT，VuePress 預設主題），擷取 **2026-10-29**。
風格分類 `value-drawn` —— **新分類，第 1 份（1/2）**。

主題檔：[`systems/chartscss/DESIGN.md`](../../systems/chartscss/DESIGN.md)
（capture slug 是 `chartscss`，bundle 名是 `plot-cell`）

| 預覽 | 檔案 |
|---|---|
| 文件頁（Bar／Orientation／Column／Area／Pie）| `assets/preview-docs.png`（1280）、`assets/preview-docs-390.png` |
| 月報頁（中文資料、四種圖、換資料）| `assets/preview-report.png`（1280）、`assets/preview-report-390.png` |
| 強制色彩 | `assets/preview-docs-forced.png` |

---

## 這個分類在問什麼

**一個數字能不能直接變成圖形，而不經過任何程式算座標？**

| 圖 | 數字 → 幾何 | 原站 |
|---|---|---|
| 橫條 | `inline-size: calc(軌道 × var(--size))` | `width: calc(100% * var(--size))` |
| 直條 | `block-size: calc(軌道 × var(--size))` | `height: calc(100% * var(--size))` |
| 面積 | `clip-path: polygon(0 y(--start), 100% y(--end), 100% 100%, 0 100%)` —— 每格一段梯形 | 同 |
| 圓餅 | `conic-gradient(… 1turn × --start … 1turn × --end …)` —— 每格一片 | 同 |

它取代的東西：SVG `stroke-dasharray` 手算、canvas、圖表 JS 套件（Chart.js、D3 的 scale）。
**而且資料一直是 `<table>`**：CSS 關掉、螢幕閱讀器、列印、複製，拿到的都是同一份數字。

### 與既有分類的分界（G-22）

| 分類 | 問的問題 |
|---|---|
| `data-dense` | 表格的**密度與留白** —— 數字是給人讀的字 |
| `overflow-truncated` | 字放不下時誰讓步 |
| `metric-derived-spacing` | 留白從**字型**的度量算 |
| **`value-drawn`** | **數字本身就是幾何** —— 同一份表，CSS 把值讀成長度／角度／頂點 |

---

## 選站紀錄

### 為什麼問這個維度

剩兩格配額缺口（`vertical-writing`／`cjk-line-breaking`）BACKLOG 09-28／10-06 已實測封鎖。依 G-19／G-25 改問缺席維度：

```bash
bash scripts/_gap-2026-10-29.sh      # 74 bundle / 85 capture，新開 AR～AX 七組（與 _gap*.sh 全部 row 比對過，都是沒量過的軸）
```

| 軸 | bundle | capture | |
|---|---|---|---|
| `conic-gradient(` | **0** | **53** | 🔴 |
| `column-width`／`columns`／`column-rule` | 0／0／1 | 27／30／8 | 🔴 —— 但逐條展開：daisy／vercel／gumroad／supabase 全是 `.columns-N` utility；ibm／monocle 是頁尾連結清單分欄；hard-copy／gwern 已是既有 bundle 的來源。**沒有新東西**，不追 |
| `tab-size` | 1 | 160 | 🔴 —— cloudscape 一站佔 109 ⇒ 不是生態 |
| `quotes`／`open-quote` | 1／2 | 29／53 | 🔴 —— 最大來源 vercel／linear 是 reset，未追 |

`conic-gradient` 的 53 處逐條展開（`grep -oE` 帶選擇器）：

| capture | 用途 |
|---|---|
| daisy-anchor `.radial-progress::before` | `conic-gradient(currentColor var(--radialprogress), #0000 0)` —— 值決定角度 |
| beercss `progress.circle` | `--_value: attr(value type(<number>), 50)` ＋ `conic-gradient(currentColor calc(var(--_value) * 1%), …)` —— **值從 DOM 屬性讀** |
| vercel donut | `conic-gradient(var(--ds-gray-1000) 0 calc(var(--donut-value) * 1%), #0000 …)` |
| gutter-hold（antd）`.ant-float-btn-progress` | 同形 |
| chain-brake／gutter-hold color picker | 透明棋盤（`repeating-conic-gradient`）—— **不是**這個形狀 |
| primer Tooltip | `border-image: conic-gradient(…)` 畫箭頭 —— **不是** |

⇒ 共同形狀是「**一個數字直接決定圖形的幾何**」。每站都只有 1～2 個元件（進度環）—— 要找把它當系統的站。

### 候選掃描

`node scripts/_cand-valuedraw-2026-10-29.mjs <url>...`（軸 A 角度由值決定／B 長度由值決定／C `@property` 數值型／D `attr()` 帶型別／E 圖樣（對照）／F HTML 行內給數值自訂屬性）掃 **61 站**：

| 站 | 結果 | 為什麼不選 |
|---|---|---|
| `wise.com` | core 16，F=51 | 行內 51 個全是 `--eds-width`／`--eds-height` ＝ **版面 token**，不是資料；A 軸 2 處是一顆按鈕的進度環 |
| `shopify.dev` | B=6 | 🔴 **假陽性**：`calc(var(--size-500) * -1)` 是間距 token 取負，不是值畫圖 —— 量測器第一版的名字清單含 `size`，已拿掉 |
| `mantine.dev` | A=1 | `RingProgress` 一個元件 |
| `deno.com` | A=2 | 品牌漸層裝飾，`--from/--to` 是顏色 |
| `atlassian.design` | A=2 | 品牌插圖的固定角度，沒有變數 |
| tremor／plausible／umami／betterstack／shadcn | C 軸 6～11 | `@property` 數值型：tremor／betterstack **全是 Tailwind v4 的 `--tw-*`**（產生器表面，G-188 假陽性一）；umami／shadcn 另有 5 個（`--scroll-fade-t/b/s/e`、`--shimmer-angle`）＝捲動淡出與閃光動畫，不是值畫圖。⚠ plausible 重抓時是 0（兩次結果不同，未查）|
| 其餘約 40 站 | core 0 | 圖表沒有用 CSS 值畫（未逐站確認是 SVG 還是 canvas —— 只確認 CSS 側沒有這個形狀）|
| **`chartscss.org`** | 量測器只給 6 分 | 🔴 **量測器低估**：真正的值在 **CDN 樣式表**（`cdn.jsdelivr.net/npm/charts.css`）與每一格 `<td style="--size:0.4">`，候選器只抓同網域 CSS、行內正則又排除了 `size` |

⚠ **最後選的站在量測器上分數很低** —— 是逐站讀 HTML 時看到 `style="--size:0.2;"` 重複 64 次才回頭查的。候選器的分數只拿來排除，不拿來選。

**選 chartscss.org**：50 張表、每格行內給值、五種圖共用同一條規則（`calc(100% * var(--size))` 換軸、換成 `clip-path`、換成 `conic-gradient`）—— 是「機制只寫一次、圖種是修飾子」的系統，不是一個元件。MIT（`gh api repos/ChartsCSS/charts.css` → `license.spdx_id: MIT`，6.5k stars）。`check_prior_verdict.py chartscss.org` 無既有記錄。

---

## 原站實測

`node scripts/_pc-origin-2026-10-29.mjs`（1280×900，固定淺色）：

| 頁 | 主張 | 結果 |
|---|---|---|
| bar | 長度 ＝ 軌道 × `--size`（量 90 條，門檻 ≥10）| 偏差 >1.5px **0 條**（例：0.2 → 60/300px）|
| bar | 負向控制：拿掉每格行內 `--size` | 長度種類 **17 → 4**（全部退回 `--size:1` 滿軌）|
| column | 同上（量 height）| 90 條偏差 0；負向 17 → 4 |
| area | 32 張表、280 格 td 都有文字 | ✓ |
| pie | 50 片 computed `background-image` | 全是 `conic-gradient`；例 `--end:0.10` ⇒ 第二停駐點 `36deg` |

🔴 **我的第一版斷言紅了一條：「每格 td 有文字」**。bar／column 頁 320 格裡 **280 格是空的** —— 文件示意圖只給 `--size` 不給值，只有 `hide-data` 那 6 張是「有字但視覺藏起來」。
那不是函式庫的要求，是原站示意圖的寫法；但它的後果是**螢幕閱讀器讀到一張空表**。原站量測改成記錄、不判紅；**bundle 把它升成紅線**。

---

## Bundle

### 機制（`components/plot.css`）

```css
@property --size  { syntax: "<number>"; inherits: true; initial-value: 0; }
.pc-chart td { --size: calc(var(--value, 0) / var(--max, 1)); transition: --size 450ms ease-out; }

.pc-chart--bar td::before    { inline-size: calc((100% - var(--pc-value-room)) * var(--size)); background: var(--c); }
.pc-chart--column td::after  { block-size: calc((100% - var(--pc-value-room-block)) * var(--size)); }
.pc-chart--area td::before   { clip-path: polygon(0 calc(100% - (100% - room) * var(--start)),
                                                  100% calc(100% - (100% - room) * var(--end)), 100% 100%, 0 100%); }
.pc-chart--pie td::before    { background: conic-gradient(transparent 0 calc(1turn * var(--start)),
                                                          var(--c) 0 calc(1turn * var(--end)), transparent 0); }
```

```html
<table class="pc-chart pc-chart--bar" style="--max:420">
  <caption>各區營收（萬元）</caption>
  <tbody><tr><th scope="row">台北市</th><td style="--value:420">420</td></tr>…</tbody>
</table>
```

### 跟原站不一樣的地方（偏離）

| 原站 | 本份 | 為什麼 |
|---|---|---|
| 作者先正規化：`--size:0.757` | HTML 寫原值 `--value:318`、table 寫 `--max:420`，比例由 CSS 除 | 換最大值時不用重算每一格；資料檔可以直接倒進 HTML |
| 長條本體是 `td`，值文字在色塊**裡面** | `td` 是**軌道**、長條是 `td::before`，值文字跟在尾端、落在白底上 | 原站系列色 75% 透明，字色要配六種底；本份字只對白底 18.4 |
| 系列色 `rgba(…, .75)` | 不透明，白底 3.66～3.71 | 原站疊白底後黃 **1.25**、橙 1.54、綠 1.65（python WCAG）—— 圖形物件 1.4.11 要 3:1，長度看不見＝資料遺失 |
| 換值會瞬間跳 | `@property` 註冊 `<number>` ⇒ 補間 | 未註冊的自訂屬性不能 transition（`prefers-reduced-motion` 時關掉）|
| 直條／面積 `aspect-ratio: 21/9` | `block-size: max(12rem, 100cqi × 9/21)` | 放進 329px 的卡片時 21/9 只剩 141px；🔴 而且 `aspect-ratio` ＋ `min-block-size` 會**反推寬度**（390 寬時 tbody 被撐到 448px）|
| 強制色彩：長條是背景色，會被換成 `Canvas` | `forced-color-adjust: none; background: CanvasText` | 不處理的話長條整條消失 |

### 例頁

- `examples/docs.html` —— 照原站文件頁的骨架（header 58px、側欄 288px、正文 700px、深色程式碼區）
- `examples/report.html` —— 中文月報：四種圖放進卡片；「套用」按鈕呼叫 `PlotCell.update()` **只改 `--value`、不重建 DOM**

### 驗證

```bash
node scripts/_pc-claims-2026-10-29.mjs     # 82/82（docs、report × 1280／768／390）
bash scripts/_pc-negctl-2026-10-29.sh      # 13/13（每條植入一個破壞，對應主張必須紅；植入沒生效也算失敗）
node scripts/verify.mjs chartscss          # 色彩 2/2、主色 3/3、排版 5/5、圓角通過、特徵 3/3
```

| # | 主張 | 負向控制（植入 → 必須紅）|
|---|---|---|
| ① | 長條／直條長度 ＝ 可達軌道 × value/max（±1.5px）| 不乘 `--size`、不除 `--max`、直條共用行內預留 |
| ② | 圓餅每片 conic-gradient 含 360×end 的停駐點 | 停駐點寫死半圈 |
| ③ | 面積每段梯形兩端高度 ＝ from／value 換算 | 右端不讀 `--end` |
| ④ | 每格 td 有可讀文字 | 拿掉一格的字 |
| ⑤ | CSS 檔裡沒有資料數字 | 在 components.css 塞 `--value: 42` |
| ⑥ | 值文字不壓在長條上 | 長條改絕對定位疊到字底下（＝原站的做法）|
| ⑦ | 三寬都不撐破 | 預留歸零、標籤欄不收縮 |
| ⑧ | `update()` 不重建 DOM、長度按新比例變 | update 裡重設 `innerHTML` |
| ⑨ | 樣式表全關時每格值文字可見 | （由 ④ 的植入一併覆蓋）|
| ⑩ | 直條可畫高 ≥120px、圓餅圖例每項一行 | 圓餅改回固定 padding |

### 看圖的第二意見（Claude，`claude -p --allowedTools=Read`）

本機沒有看圖工具。第一輪她抓到的，**我都先量再改**（G-196）：

| 她說 | 量到的 | 處置 |
|---|---|---|
| 「每週訂單數四根看起來一樣高」| 直條可畫高 **69px**：兩軸共用 4.5rem 預留（給橫條尾端數字用的） | 拆成 `--pc-value-room-block: 1.75rem`、加 12rem 最小高；斷言 ⑩ |
| 「圓餅圖例中文逐字直排（超商取貨付款 6 行）」| 圖例寬 **78px**：圓盤用 padding 佔位、@media 看視窗不看卡片 | 改容器查詢，窄時上下排；斷言 ⑩ |
| 「面積圖數值與日期錯開」| 日期 `translate: 50%`、數值 `padding-inline-end` | 兩者都對齊頂點的 x |
| 「資料來源貼著長條」「KPI 斷行」| 負 margin／`auto-fit 9rem` | 修 |
| 第二輪：「390 程式碼區溢出、切字」| `pre` scrollWidth 507 > 350，但 `overflow:auto` | **不是壞**：程式碼本來就該橫向捲動，截圖看起來像切字 —— 沒改 |
| 第二輪：「390 頁尾三欄交錯」| 三項一起折行 | 中間說明窄時 `order:3` 獨佔一行 |

---

## 誠實的空洞

1. **圓餅的 `--start` 必須上游算**。CSS 沒辦法把前面兄弟的值加總（`sibling-index()` 給序號不給值）——這是本份唯一「不是 CSS 自己算」的數，`PlotCell.Pie()` 代算
2. **強制色彩下**：橫條／直條／面積變成同一個 `CanvasText`，系列之間**靠顏色不能區分**（每條旁邊有值與標籤，所以資料不丟）；圓餅因為是 `background-image` **不會被強制**，仍是彩色 —— 頁面上兩種行為並存。沒找到用 CSS 讓 conic-gradient 吃系統色又保持可區分的做法
3. **多資料集（`multiple`／`stacked`）沒做**。原站有；本份只做單一系列，堆疊需要每段的起點（同 1）
4. **折線（line）沒做**：原站用 `clip-path` 畫一條細帶，跟面積同一招，例頁不重複
5. 量測器 `_cand-valuedraw` **抓不到 CDN 上的樣式表** —— chartscss 只拿到 6 分。若要找第 2 份，候選器要改成「同時抓 `jsdelivr`／`unpkg` 的 CSS」
6. `verify-fonts.mjs` 對本份印「略過」：沒有 `ui-kit.html`（KNOWN-ISSUES 10-28 OPEN）；本份是 `.no-webfonts`，本來就該略過，但**那支沒驗過本份**

## 第 2 份要補什麼（G-153）

| 方向 | 為什麼是空洞 |
|---|---|
| 🔴 **值從 DOM 屬性讀**：`attr(value type(<number>))` | 本份仍是行內 style；beercss `progress.circle` 已經這樣寫 —— `<progress value="40">` 不必再寫一次 `--value` |
| **`<meter>`／`<progress>` 原生元素** | 本份全是 table；量表、進度條的語意元素各有 a11y 角色 |
| **堆疊與多資料集** | 本份沒做 |
