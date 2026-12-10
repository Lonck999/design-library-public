# Clamp Shelf

> **內容的長度不是設計師能決定的。
> 設計師能決定的是：放不下的時候，誰讓步、讓多少、讀者怎麼拿回全文。**

拆解自 [todoist.com](https://api.example.com/)（Doist 的 marketing 站，Astro ＋ CSS Modules），擷取 **2026-10-26**。
風格分類 `overflow-truncated` —— **新分類，第 1 份（1/2）**。

主題檔：[`systems/todoist/DESIGN.md`](../../systems/todoist/DESIGN.md)
（capture slug 是 `todoist`，bundle 名是 `clamp-shelf`）

| 預覽 | 檔案 |
|---|---|
| 首頁（整合卡／部落格卡／功能卡）| `assets/preview-home.png`（1280）、`assets/preview-home-390.png` |
| App（側欄選單／任務列／節錄＋展開／附件網址）| `assets/preview-app.png`（1280）、`assets/preview-app-390.png` |

---

## 這個分類在問什麼

**內容長度不可控時，元件的外框誰說了算？** —— 不用 JS 數字數截字（`str.slice(0, 40) + "…"`、clamp.js、shave），
由 CSS 依「這是哪種內容」決定處置。

| 內容 | 處置 | 為什麼 |
|---|---|---|
| 名稱、標籤、選單項 | **單行省略** `nowrap ＋ overflow:hidden ＋ ellipsis` | 讀者靠前幾個字「認出來」|
| 摘要、說明、節錄 | **多行截斷** `line-clamp: var(--lines)` | 並排卡片要等高；給幾行是內容角色決定的 |
| 網址、雜湊、檔名 | **斷而不截** `overflow-wrap: anywhere` | 截掉一半的網址等於沒給 |
| 日期、計數 | **不讓步** `flex: none` | 「Oc…」比沒寫還糟 |

### 與既有分類的分界（G-22）

| 分類 | 問的問題 |
|---|---|
| `data-dense` | 資訊密度與表格 —— 欄寬固定是密度手段，不是截斷規則 |
| `view-transitioned`（`relay-passage`）| 有 9 處 `line-clamp`，但那是卡片裝飾，主題是跨頁轉場 |
| `cjk-line-breaking` | **在哪裡斷行**（UA 的語言知識）—— 本分類問**斷不下的時候怎麼收** |
| `metric-derived-spacing` | 留白從字型度量算 —— 本份的 `N × 1lh` 預留借用了它的單位，但主題不同 |

---

## 選站紀錄

### 為什麼問這個維度

三格舊缺口（`vertical-writing`／`metric-derived-spacing`／`cjk-line-breaking`）BACKLOG 09-28／10-04／10-06 已實測封鎖、
10-19／10-22 兩度維持。依 G-19／G-25 改問缺席維度：

```bash
bash scripts/_gap-2026-10-26.sh      # 71 bundle / 82 capture，新開 AK～AQ 七組（與 _gap*.sh 全部 row 比對過，都是沒量過的軸）
```

| 軸 | bundle | capture | |
|---|---|---|---|
| `text-overflow` | **4** | **376** | 量差 94 倍 |
| `line-clamp` | 11 | 130 | bundle 的 9 處全在 `relay-passage` 一張卡片 |
| `@media (orientation:)` | 0 | 33 | `_gap` 唯一標 🔴 的；未追（量最大的是 gwern／animista，兩者已是既有 capture）|

⚠ `_gap` 的 `bundle<=2` 門檻把 `text-overflow` 標成「不是缺口」—— 10-24 BACKLOG 已指出這個門檻會藏住「量差數百倍但 bundle 有零星幾處」的軸。

### 候選站（`node scripts/_cand-truncate-2026-10-26.mjs`，掃 40 站）

軸：A 單行省略／B 多行截斷（N>1 或 var）／C flex 子項 `min-width:0`／D `overflow-wrap:anywhere`／E `table-layout:fixed`。
排除 utility（`.truncate`、`.line-clamp-N`、反斜線轉義 —— G-188）與第三方（DocSearch／Osano 以外的 cookie 套件等），宣告去重（G-191）。

| 站 | core | 軸 | A,B,C,D,E | 元件 | 判定 |
|---|---|---|---|---|---|
| `notion.com` | 49 | 4/5 | 20,7,40,12,0 | 22 | ❌ 原站實測：真的被截的**只有一個元件**（templates 頁 `.RXWX3a_biography` 12 個），行數全是 3 |
| `codeberg.org` | 45 | 5/5 | 24,1,17,34,4 | 15 | ❌ 多行只有 1 條；Fomantic UI 的 `.ui.*` 佔大半 |
| `dev.to` | 37 | 4/5 | 20,0,33,23,2 | 16 | ❌ 多行 0 |
| 🔴 **`todoist.com`** | 36 | 4/5 | 7,9,8,3,0 | 13 | ✅ **選它**：9 條多行分散在 7 種卡片、行數 1～5 五種、其中 2 條已 token 化 |
| `atlassian.com`＝`bitbucket.org` | 34 | 5/5 | 5,6,12,7,2 | 11 | 同一支 CSS（數字逐位相同）；未深查 |
| `ikea.com` | 32 | 4/5 | 13,2,14,10,0 | 11 | ❌ 多行只 2 條；壓力測試單行 28 個裡 23 個撐破視窗（見下）|
| `goodreads.com` | 33 | 4/5 | 24,0,2,12,2 | 22 | ❌ 多行 0；舊式 `-ms-text-overflow` |

`check_prior_verdict.py`：todoist／notion／ikea／codeberg 皆無記錄。
⚠ `www.notion.com` 在 `atlas-thirtysix`（grid）與 `radix-input` 的選站表出現過，都是**別的維度**的候選、非否決。

### 原站實測（`node scripts/_td-origin-2026-10-26.mjs` → `captures/todoist/truncate-origin.json`）

首頁 `page.html` 對到的截斷 class 只有 `tile-body`、`blog-card-paragraph` 兩種 —— 其他卡片在內頁（curl 逐頁數 class）。
所以量 6 頁 × 1440／390：home、integrations、features、productivity-methods、templates、inspiration。

| 量的是 | 結果 |
|---|---|
| 真實內容下多行被截的 | **3/68**（只有 productivity-methods@1440 的 3 張部落格卡）|
| 🔴 負向：拿掉 `line-clamp` 後那 3 個變高 | **3/3** —— 截斷確實來自 line-clamp，不是固定高度 |
| 真實內容下單行被截的 | **0/87** |
| 被截元素帶 `title` 的 | **0** —— 原站被截的文字，看得到的使用者拿不回全文 |

🔴 **截斷是「內容變長時的保險」，用現有內容量不出來。** 所以另加 6 倍文字壓力測試（`STRESS`，同一支腳本）。

⚠ **壓力數字不穩定，不拿來當結論**：同一支腳本跑兩次，`methods@1440` 多行接住 0/12 → 8/12、`features@1440` 0/3 → 3/3
（推測是 lazy 區塊與字型時序，**未查證**）。

⚠ **量測器自己錯過一次**：「撐破」初版定義成「父層變寬」—— ikea 28/28 全中，但 shrink-to-fit 的父層在上限內長大是正常的。
改成「頁面出現水平捲動或元素右緣超出視窗」後 ikea 是 23/28、todoist 首頁 1/6、features@390 7/30。

本份從原站拿的是**做法**（行數 token、`block-size: calc(lines × line-height)` 預留、`flex: 1 1 0` 讓省略號出現），
不是「原站每個截斷都做對了」—— 上面的壓力數字顯示原站有撐破的情況。

---

## bundle 實測

```bash
node scripts/_cs-claims-2026-10-26.mjs        # 22/22（home／app × 1280／768／390）
bash scripts/_cs-negctl-2026-10-26.sh         # 8/8：拆掉一個機制，對應斷言必須轉紅
node scripts/_cs-forced-2026-10-26.mjs        # 2/2（NEG=1 → 0/2）
node scripts/_cs-shoot-2026-10-26.mjs         # 預覽圖
```

| 主張 | 斷言 | 負向控制（拆掉什麼 → 哪條紅）|
|---|---|---|
| 沒有任何東西撐破版面 | 每頁每寬 `scrollWidth ≤ 要求寬度` | `minw`：拿掉 flex/grid 子項的 `min-inline-size:0` |
| 長字串真的被截、仍是一行 | 390 寬 len≥40 全部 cut；所有 `.cs-ellipsis` 一行 | `nowrap` |
| 被截的才有 title | 被截 28/28 有、沒截的 0 個有 | `title`：JS 不量 |
| 日期、計數不讓步 | 12/12、12/12 | —— |
| 多行行數 = line-clamp 值 = 內容角色 | blurb 2／summary 3／feature 4／excerpt 5 | `clamp`、`token` |
| 全文留在 DOM | 被截元素的 textContent 與 HTML 原始檔**逐字相同** | 靜態：JS 無 `.slice(` 作用在文字上 |
| 短內容也佔滿 N 行高 | `min-block-size: N × 1lh` | `reserve` |
| 展開／收合 | 按鈕只在被截時出現；aria-expanded 切換；內容短時按鈕不出現 | —— |
| 網址斷而不截 | 9/9 不越框、`scrollWidth = clientWidth`、字串完整 | `anywhere` |
| 紙上全文印出 | print 下被截 0 | `print` |

### 量測器錯過的（交付前全部抓回）

1. 🔴 **viewport 被內容撐大，「沒有水平捲動」假綠**：`mobile: true` 時 layout viewport 被溢出的內容撐大（390 → 1228），
   `innerWidth` 跟著變，拿它比 `scrollWidth` 永遠相等。改 `mobile: false`、比較對象改成要求的寬度，並加一條自檢斷言。
2. 🔴 **「被截的仍是一行」空真綠**：只檢查被截的元素 —— 拿掉 `nowrap` 後字會換行、一個都不被截 ⇒ 0 個元素全部通過。
   負向控制 `nowrap` 抓到；改成檢查所有 `.cs-ellipsis`。
3. **「等高」不是預留給的**：負向控制 `reserve` 沒讓「同列等高」紅 —— 等高來自 grid 的 `align-items: stretch`。
   預留管的是單欄（每列一張卡、沒有 stretch 可依靠）時的高度，斷言改量那個。
4. **「全文留在 DOM」初版門檻 `> 120 字` 是我隨手挑的**，118 字的 blurb 卡就紅了。改成對照 HTML 原始檔逐字比。

### 例頁自己踩到的

`app.html` 初版主欄 `.app__main` 寫了 `min-inline-size: 0` 卻還是被撐到 **1573px**（1280 寬）——
它是 grid 容器，沒寫 `grid-template-columns` 時隱含欄是 `auto`，子項 section 的 min-content 就是整串 nowrap 任務名。
改成 `grid-template-columns: minmax(0, 1fr)`。**這正是本份紅線 3 在說的：min-inline-size:0 要每一層都有。**

---

## 偏離原站（附理由）

| 原站 | 本份 | 理由 |
|---|---|---|
| 9 條裡 7 條行數寫死 | 全部 `--lines: var(--cs-lines-*)` | 原站自己有 2 條這樣做；推廣成規則 |
| `block-size: calc(var(--lines) * var(--font-size) * var(--line-height))` | `min-block-size: calc(var(--lines) * 1lh)` | `1lh` 換字級不用重算；`min-` 讓展開不必另外解除 |
| `inline-size: 100px; flex: 1 1 0%` | `min-inline-size: 0` | 同一件事，意圖比較清楚 |
| 被截文字沒有 title | 只在真的被截時補 title | 原站實測 0 個有 title |
| 沒有展開 | 節錄有「Show more」 | 5 行節錄沒有展開，讀者拿不到後面的內容 |
| 紙上照截 | 紙上解除 | 紙上沒有 hover、沒有展開 |
| 主按鈕 `#e34432`（白字 4.09）| `#c83a2a`（5.13）| AA |
| 次要文字 `#1a2d31a3` 透明疊色（≈4.49）| `#5e6a6c` 不透明（5.51）| 被截的多半就是次要文字 |
| 焦點 `--shadow-focus`（box-shadow）| `outline` | forced-colors 下 box-shadow 會被拿掉 |
| Inter／Graphik | `.no-webfonts`，Helvetica Neue 堆疊 | Graphik 為商用字型；原站堆疊自己寫的退路 |

## 誠實的空洞（第 2 份該補的）

- 🔴 **沒有 CJK**：中文沒有空白可斷，`overflow-wrap: anywhere` 與 ellipsis 在中文下的行為（標點擠壓、`…` 落在哪）本份沒量
- **沒有表格欄截斷**（`table-layout: fixed` ＋ `td { text-overflow }`）—— 候選器 E 軸，todoist 是 0
- **沒有「中間省略」**（`report_final…v7.pdf`，保留副檔名）—— CSS 做不到，要 JS；本份選擇不做而是斷行
- **沒有容器查詢改行數**（窄卡 2 行、寬卡 4 行）—— todoist 的 line-clamp 全部不在 `@media`／`@container` 裡（styles.css 12 處 `line-clamp` 字樣：10 處外層是 `@layer legacy`、2 處無外層；臨時 python 走外層區塊量的，未存檔）；
  既有 `relay-passage` 有這個做法（`@container rp-card-section (width <= 450px) { … line-clamp: 4 }`），可當第 2 份的參照
- 壓力測試的原站數字不穩定（見上），第 2 份若要比較原站好壞，量測要先修到可重現

## 交付前未完成的

- ⚠ **預覽圖沒有人看過**：本機沒有看圖工具，`claude -p` 這晚 OAuth 過期（`Failed to authenticate`）。
  斷言量的是幾何（溢出、行數、邊界），**不量好不好看**。依 CLAUDE.md 第 3 條，請 Lonck 先看 `assets/preview-*.png` 再決定要不要往下做
- `verify.mjs` 排版 1/2：body 比對的是原站 reset `body { line-height: 1 }`，不補（見 DESIGN.md 處置表）
- `verify-forced-colors` 0/1：`[class*="card"]` 子字串把 `.cs-icard__icon／__body／__name` 當卡片（KNOWN-ISSUES 10-10／10-16 OPEN，第六站）。
  另量 `_cs-forced` 只量元件最外層 2/2，且有負向控制
