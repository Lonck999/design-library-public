# 待討論 / 待探索

> **這份檔案的用途**：想到但還沒動手的方向，以及還沒有結論的問題。
>
> 跟 `KNOWN-ISSUES.md` 的分工：那份記「已經發生的問題」，這份記「還沒開始的探索」。
> 有結論之後，該做的移到任務清單，做不到的移去 KNOWN-ISSUES 的能力邊界。

---

## 狀態說明

| 標記 | 意思 |
|---|---|
| ❓ 待釐清 | 問題本身還不夠具體，要先查清楚才能判斷 |
| 🔍 待探索 | 問題清楚，但還沒實際動手試 |
| ✅ 已結案 | 有結論了，保留紀錄與去向 |

---

## ❓ 待釐清

### D2 Claude Design 的 3D object 怎麼用？能配合網頁嗎？

- **提出日**：2026-08-23
- **狀態**：❓ 我目前不知道這個功能的實際行為，需要先查證再討論

**要先回答的問題：**

1. Claude Design 裡的 3D object 是什麼形式？（可匯出的模型檔／只能在畫布內預覽／算繪成靜態圖）
2. 匯出得到什麼？（glTF/GLB？OBJ？還是只有截圖）
3. 能不能放進網頁？如果可以，靠什麼跑？（`<model-viewer>`、Three.js、Spline embed）
4. 跟這個 Library 的關係是什麼？是「多一種可收的資產類型」，還是「消費端的新能力」

**⚠ 先確認第 4 點再往下做。** 這個 Library 的定位是 CSS design token 資產庫，
3D 物件不是 CSS 能表達的東西 —— 如果答案是「消費端能力」，
那它跟 Library 無關，不該塞進來（會重演 organic-handdrawn 的錯誤：
把「工具鏈抓不到的東西」硬塞進工具鏈）。

---

## 🔍 待探索

### D1 3D／滾動互動類網站該怎麼處理

- **提出日**：2026-08-23
- **範例**：https://api.example.com/ （3D + 滾輪驅動的互動）

**這一題不是新問題，是已知邊界的延伸。** `KNOWN-ISSUES.md` 的能力邊界已經寫了：

> **還是做不到的**（技術限制，不是沒做）：
> - JS 函式庫驅動的動畫（GSAP / Lottie / Framer Motion）— 只抓得到終點樣式
> - canvas / WebGL 程式繪圖

runrobrun 這類站**兩條都中**：3D 走 WebGL（computed style 拿不到東西），
滾動互動走 JS 函式庫（只抓得到終點）。所以現有工具鏈抓下去的結果，
會是「配色和字體對，但那個站的全部識別度都不見了」。

**這跟 organic-handdrawn 是同一種形狀的問題：**

> 抓得到的部分，剛好是這個風格最不重要的部分。

organic-handdrawn 的解法是**先驗證技法、再合成系統、誠實標示來源**
（見 KNOWN-ISSUES 該條）。這個模式當時就標註「可以複用」，
這裡可能就是第二次適用的場合。

**待決定的方向（還沒判斷哪個對）：**

| 方向 | 說明 | 疑慮 |
|---|---|---|
| A. 明確排除 | 寫進配額規則：3D／WebGL 站不收 | 放棄一整類真實存在的設計語言 |
| B. 只收可抓的部分 | 抓配色/字體/版面，3D 部分標「不可還原」 | 交付一份沒有識別度的資產，比不收更糟 |
| C. 走合成路線 | 驗證「純 CSS + 少量 JS 能做出多少滾動敘事感」，合成一份 | 成本高；且 3D 本體用 CSS 真的做不出來 |
| D. 換工具鏈 | 收 Three.js/Spline 場景本身當另一類資產 | **超出這個 Library 的定位**，等於是另一個專案 |

**先要回答的前置問題：** 這類站的價值是在「3D 本身」還是在
「滾動敘事的節奏與版面編排」？如果是後者，C 可行（節奏可以用 CSS
scroll-driven animations 做）；如果是前者，那答案就是 A 或 D。

**⚠ 動手前先做這個判斷，不要直接開 capture.mjs 抓下去。**
抓了也只會得到一份配色表。

---

## ✅ 已結案

### D3 全庫改用 `light-dark()` 消除重複的色票宣告

**結論：不做。**（2026-09-10，Lonck 決定「不要做了，重新的開始做就好」）

**起因：** 評估 modern-css.com 時掃到全庫缺口 ——
`light-dark()` / `@layer` / `@property` / `:where()` 都是 0 份，
而 26 份 bundle 用 `@media (prefers-color-scheme)` 把色票寫兩到三遍。
實測全庫 2,234 個變數宣告裡有 **805 個是深色重複（36%）**。

**做了 spike 實測（不是憑感覺估）**，量出三個坑：

#### 🔴 坑一：天真的 `light-dark()` 會砍掉手動切換功能

`light-dark()` 讀的是 `color-scheme`，**不是 `data-theme`**。
開真瀏覽器測四種情境（系統淺／深 × 有無手動覆蓋）：

| 寫法 | 通過 |
|---|---|
| 現在的（重複三遍） | 4/4 |
| 純 `light-dark()` | **2/4** ← 手動切換完全失效 |
| `light-dark()` + `[data-theme]` 驅動 `color-scheme` | 4/4 |

⚠️ 沒測就改的症狀是「跟隨系統正常、按切換鈕沒反應」，
而 **`audit-render` 三輪全綠** —— 因為它測的是 `data-theme` 被設定後的結果。
與 G-89（稽核工具驗了覆蓋值卻沒驗預設值）同型。

#### 🔴 坑二：轉換會吃掉註解（這條才是喊停的真正理由）

實測轉 quiet-editorial：82 行 → 47 行，`audit-render` 三輪全綠、
`check-bundles` 通過。**但註解從 5 條掉到 3 條**，弄丟的是：

- `⚠ 舊值 #8C8C8C 白底只有 3.36，不到 AA`
- `🔴 反白區塊（.qe-dark）不可跟著主題反轉（2026-09-09 修正）` ← **G-41，前一天才用真 bug 換來的**

`light-dark(A, B)` 把兩個值擠成一行，原本分開掛在淺色值與深色值旁邊的
說明就沒地方放。**那些註解是這個專案最有價值的東西**，
而檢查工具看的是 CSS 有沒有效，不是知識有沒有留下。

#### 坑三：23 份是「深色優先」結構

`:root` 就是深色、另外定義 `[data-theme="light"]`（例：tty-code）。
機械轉換器沒處理這個分支，會轉錯。

⚠️ 附帶：轉換器報 3 份「值不一致」（marginalia / oat-punk / wobble-orchard），
解析 `var()` 後確認**全是假警報**（`var(--color-terracotta)` 與 `#F0A88F` 等值）。
工具的失敗方向是安全的 —— 不確定就拒絕轉換，不會轉錯。

#### 工時實測

| 項目 | 時間 |
|---|---|
| 跑轉換器（單份 0.03 秒） | 0.5h |
| 改成方案 C 並驗四情境 | 1h |
| 處理 23 份深色優先結構 | 1.5h |
| **手工搬回註解（無法自動化）** | **2~3h** |
| 全庫 34 份三輪 audit ＋ 抽樣目視 | 1h |

**合計 4~6 小時，一半花在搬註解。**

#### 判準

省 805 行重複宣告，代價是 4~6 小時 ＋ 冒著弄丟踩雷註解的風險。
**而那些重複宣告沒有造成任何實際問題** —— 不會壞、不影響效能、使用者看不到。

🔴 **重構的價值要看「解決了什麼實際問題」，不是「消除了多少重複」。**
805 個重複宣告是統計數字，不是症狀。

#### 那什麼時候用 `light-dark()`

**全新專案，從第一行就用** —— 沒有既有註解要搬、沒有結構要相容。
已寫進 Obsidian `02-Projects/個人部落格.md` 的技術參考段。

🔴 **以後再掃到「light-dark() 0 份」不要再提** —— 這是查證過的既定決定，
不是缺口。要重開必須有新理由（例如那些重複宣告真的造成了某個 bug）。

---

## 2026-09-28：`form-stateful` 的第 2 份 —— 8 個 classless 框架全部不符定義

`status.mjs --quota` 顯示 `form-stateful (1/2)`。本次實測 8 個 classless CSS
框架（可重跑 `node scripts/_cand-form-2026-09-27.mjs <url>...`）：

| 站 | `:user-invalid` | `:user-valid` | 它怎麼控狀態 |
|---|---|---|---|
| `picocss.com` | **0** | **0** | `aria-invalid` 屬性 53 處 ＋ `:has()` 24 處 |
| `missing.style` | 0 | 0 | `:checked` 8 / `:disabled` 9 / `::file-selector-button` 11 |
| `simplecss.org` | 0 | 0 | `:checked` 4 / `:indeterminate` 2 |
| `open-props.style` | 0 | 0 | `:disabled` 3 / `field-sizing` 2 |
| `watercss` / `newcss` | 0 | 0 | 幾乎只有 `:disabled` |

🔴 **picocss 是最接近的一份，但它不符合定義**：狀態來源是**作者手設的
`aria-invalid` 屬性**，那等於把 class 換成屬性 —— CSS 仍然是被動接收，
而本分類的定義明文排除這種做法（見 `status.mjs` 的 `form-stateful` 註解：
「❌ 不算：用 JS 加 .error / .is-valid class 再套色（那是把狀態搬到
class 上，CSS 只是被動接收）」）。

⚠️ 屬性與 class 的差別只是**寫在哪個欄位**，不是**誰決定狀態**。
`:user-invalid` 的價值在於「使用者已經互動過而且現在無效」這個判斷
由瀏覽器做；`aria-invalid` 那個判斷還是作者自己寫的。

**與其湊一份定義不符的第 2 份，不如誠實留缺口**（同 `anchored-overlay`
的 G-124 形狀）。

### 重開的條件

要再找第 2 份，必須是**真的用 `:user-invalid` / `:user-valid` 當狀態來源**
的站。整個生態目前罕用（`_gap3-2026-09-27.sh` 實測 59 份 capture 的
`:user-valid` 是 **0 處**、`:user-invalid` 16 處），所以這個缺口可能要等
生態普及。⚠️ **不要拿「有表單樣式」的站來填** —— 46 份 bundle 每一份都有
`input` 的樣式，那是 reset 不是狀態設計。

---

## 2026-10-04：`metric-derived-spacing` 的第 2 份 —— 候選池實測只有 5 站核心非零

新分類第 1 份是 `capline-trim`（glyphsapp.com）。
第 2 份要找「同一個主題但解法不同」的站（G-153：第二份要補第一份的空洞）。

本次已掃 **62 站**（可重跑 `node scripts/_cand-metric-2026-10-04.mjs <url>...`），
核心軸①（`text-box-trim` / `text-box-edge` / `text-box`）非零的只有 5 站：

| 站 | `text-box` | 為什麼不能當第 2 份 |
|---|---|---|
| `glyphsapp.com` | 2（寫在 `*` 上） | ✅ 已是第 1 份 |
| `set.studio` | **11（最多）** | ❌ **已是既有 capture 網域**（`fluid-intrinsic`）|
| `matuzo.at` | 4 | △ 只在 `header nav li` **一個選擇器**上 —— 是「試用」不是「設計系統」|
| `zachleat.com` | 4 | ❌ **網域已有否決記錄**（`systems/webawesome/DESIGN.md` 的 `@layer` 那批）<br>🔴 **2026-10-20 校正：這句是誤讀。** 那張表是 `@layer` 維度「只有 1 個具名層 ⇒ 不是層序架構」，**不是網域否決**。本維度不適用的真正理由只有「`text-box` 4 處量太少」。它在 `presence-driven`（`:empty`）是第 2 份的首選候選（見 `bundles/presence-slot/README.md` 文末）|
| `piccalil.li` | 3 | ❌ 已是既有 capture 網域（`fluid-intrinsic`）|
| `bell.bz` | 2 | △ 只在 `.navigation a` 與 `kbd`；但它**同時有 `font-size-adjust: from-font`**，是目前最有希望的 |

### 🔴 第 2 份的條件（不要拿「有用 text-box」的站來填）

G-153 的教訓：第二份要**補第一份的空洞**，不是「同樣好的另一個」。

`capline-trim` 的解法是「**砍掉 half-leading，再用 lh/cap 當單位**」。
所以第 2 份該是**同一個問題的另一種解法**，例如：

- 🔴 **`margin-trim`** 型 —— 不砍行高，改砍「容器邊緣的外距」
  （全庫 bundle **0 處**，capture 側 11 處：yale-art / vercel / valtown / supabase / retool / monocle 各 1）
- 🔴 **`font-size-adjust`** 型 —— 不處理留白，改讓**不同字型的 x-height 對齊**
  （全庫 bundle **0 處**，capture 側 59 處，其中 **oatly 48 處**最集中）
- **基線網格**型 —— 但要小心與 `typeset-flow` / `latex-manuscript` 重疊

⚠️ **`oatly` 的 48 處 `font-size-adjust` 值得單獨查**：
它已是既有 capture（收在別的分類），所以不能重做 ——
但那 48 處可以當**對照組**，證明「這個能力在真實網站上有人大量在用」。

### 重開的條件

要再找第 2 份，必須是**真的把它當系統在用**的站
（不是「某一個選擇器上試了一下」）。
判準沿用本次：核心軸出現在**多個元件**上，且能說出
「它取代了什麼本來要手寫的數字」。

---

## 2026-10-06：`cjk-line-breaking` 的第 2 份 —— 要補第一份的空洞

第 1 份是 `cjk-measure`（ics.media），解法是
「**斷行交給 UA 的形態素解析與 JIS 禁則**」（`auto-phrase` + `line-break: strict`）。

G-153：第 2 份要**補第一份的空洞**，不是「同樣好的另一個」。
所以不要拿「另一個用 auto-phrase 的日文站」來填。

### 🔴 第 1 份沒有碰到的三個方向

| 方向 | 它問的問題不一樣在哪 | 全庫現況 |
|---|---|---|
| **`text-spacing-trim` 型** | 第 1 份管「斷在哪」，這個管「**行首行末的全角標點要不要擠掉半個字身**」| bundle **0** / capture **0** |
| **`hanging-punctuation` 型** | 標點**掛出版心之外**（引號不佔行首那一格）| bundle 3（皆為我補的）/ capture 2 |
| **中文 clreq 方向** | 第 1 份是日文 JIS 禁則；中文的禁則表與**漢字↔西文的四分空**規則不同 | 既有 capture 無任何中文排版站 |

### 本次已排除的站（不要重掃）

掃了 30 個 CJK 排版相關站（`node scripts/_cand-textspace-2026-10-06.mjs`），
核心軸非零只有 5 個，除 `ics.media` 外全部不合格：

| 站 | 數字 | 排除理由 |
|---|---|---|
| `www.nintendo.com/jp` | `palt` 28 | 🔴 **斷行一條都沒有**（`auto-phrase` 0 / `line-break` 0）—— 那是字間調整不是本維度 |
| `developer.hatenastaff.com` | `palt` 24 | 同上；且 offsite CSS |
| `note.jp` | 寬鬆 8 | 🔴 **假陽性** —— 逐一展開後只有 2 處真宣告（`_fp-palt-2026-10-06.mjs`）|
| `smarthr.design` | `text-spacing-trim: space-all` 1 | 單一處 ＝ 試用 |
| `www.ipentec.com` | `palt` 2 | 同上 |

中文站全軍覆沒（`thetype` / `sspai` / `zhihu` / `yuque` / `zcool` / `ruanyifeng`
核心軸全 0；`clreq` 403、`hanzi.co` / `ethantw.net` / `heti.sivan.dev` 抓不到）。

### 重開的條件

要找第 2 份，必須是**真的把它當系統在用**的站 ——
核心軸出現在**多個元件**上，且能說出「它取代了什麼本來要手寫的做法」。

🔴 特別注意本維度最常見的假陽性：
**`text-spacing-trim: normal` 與 `text-autospace: normal` 都是預設值**，
依 G-20 不算「用了它」。`ics.media` 的 `text-autospace` 那 1 處就是這種。

---

## 2026-10-07：新分類候選 —— `@scope` 作用範圍（34 站核心軸全 0，生態罕用）

四格配額缺口**全部已被實測封鎖**（form-stateful 09-28／vertical-writing 09-28／
metric-derived-spacing 10-04＋10-06／cjk-line-breaking 10-06），
依 G-19/G-25 改問缺席維度。

### 為什麼問這個維度

`bash scripts/_gap-2026-10-07.sh`（59 bundle / 70 capture）：

| 軸 | bundle | capture |
|---|---|---|
| `@scope` | **0** | 2（daisyui 1 / daisy-anchor 1，**同一個網域**）|
| `@scope ... to`（donut）| **0** | **0** |
| `:scope` | **0** | 20（全在同上兩份）|
| `@container style()` | **0** | **0** |

對照組 `line-height` 520 / `border-radius` 565 / `@container`(尺寸) 38 證明尺沒壞。

維度本身是成立的：它問「**樣式的邊界是誰界定的**」——
`@scope (root) to (limit)` 的 donut 能力**沒有任何 CSS 以外的等價做法**
（JS 框架是靠編譯期改 class 名字繞過去的）。
與 `cascade-layered` 不重疊：那一類問「覆蓋權」，本維度問「邊界在哪」。

### 🔴 但實測 34 站核心軸全部是 0

`node scripts/_cand-scope-2026-10-07.mjs <url>...`（可重跑）。
其中 **12 個設計系統／元件庫** —— 最該用 `@scope` 做元件隔離的那一批：

| 站 | `@scope` | 它實際怎麼隔離 |
|---|---|---|
| `designsystem.digital.gov`（USWDS）| **0** | BEM 前綴 |
| `shopify.dev/docs/api/polaris` | **0** | 編譯期 hash |
| `atlassian.design` | **0** | CSS-in-JS |
| `www.radix-ui.com` | **0** | BEM 雙底線 **59 處**（對照組計數）|
| `vanillaframework.io` | **0** | BEM 雙底線 **47 處** |
| `picocss.com` / `beercss.com` / `missing.style` | **0** | 元素選擇器（classless）|
| `shoelace.style` / `open-ui.org` / `open-props.style` / `baseweb.design` | **0** | — |

另 22 站（CSS 教學與個人站：`moderncss` / `css-tricks` / `web.dev` /
`developer.chrome.com` / `bram.us` / `nerdy.dev` / `utilitybend` / `ishadeed` /
`chriscoyier` / `kizu.dev` / `mayank.co` / `keithjgrant` / `12daysofweb` /
`every-layout` / `cube.fyi` / `buildexcellentwebsit.es` / `patterns.dev` /
`smashingmagazine` / `logrocket` / `adactio` / `blog.master.dev` / `tempos.dev`）
核心軸同為 0。

🔴 **這與 `form-stateful` 的 `:user-invalid` 完全同形**：
機制存在、規格穩定、瀏覽器支援，但**整個生態還沒開始用**。
⚠️ 連講 `@scope` 的那些教學站自己都沒在用它——
**寫文章介紹它 ≠ 拿它當設計系統**（G-20 的精神）。

### 重開的條件

要開這個分類，必須找到**真的把 `@scope` 當隔離機制在用**的站：
核心軸出現在**多個元件**上，且**最好有 donut（`to (limit)`）**——
那是本維度唯一無替代做法的能力。
⚠️ **不要拿「有用 `:scope` 偽類」的站來填**：`:scope` 在 `querySelectorAll`
的情境下早就存在，與 `@scope` 的邊界宣告是兩件事。
⚠️ **不要拿編譯器 hash class 的站來填**（`.framer-np6Tf` / `.svelte-1a2b3c`）——
那是建置工具的隔離，不是 CSS 的隔離，而且 `framer` 網域已有 G-143 否決記錄。

---

## 2026-10-07：新分類候選 —— `shape-outside` 正文繞形狀流（25 站核心軸僅 1 站且是試用）

同日第二個叢集。`_gap-2026-10-07.sh` 量到：

| 軸 | bundle | capture |
|---|---|---|
| `shape-outside` | **0** | 5（yale-art 2 / chriscoyier 2 / oatly 1）|
| `shape-margin` | **0** | 1（oatly）|
| `shape-image-threshold` | **0** | **0** |
| `initial-letter` | 3（**全在 `typeset-flow` 一份**）| 2（nerdy-dev）|

維度問的是「**正文的流動邊界是一個形狀還是一個矩形**」——
它取代的是「float 一個矩形再用 margin 假裝避開」。
`typeset-flow` 的 float 側註是**矩形繞流**，不是本維度。

### 🔴 實測 25 站，核心軸非零只有 1 站

`node scripts/_cand-shape-2026-10-07.mjs <url>...`（可重跑）。

| 站 | 數字 | 排除理由 |
|---|---|---|
| `24ways.org` | `polygon()` **1** ＋ `shape-margin` 1 | 🔴 **單一處 ＝ 試用**（值是 `polygon(50% 0,100% 50%,50% 100%,0 50%)` 一個菱形，用在單一裝飾）|
| 其餘 24 站 | 全 0 | 含 `pudding.cool`（資料新聞）、`robinrendle.com`、`alistapart.com`、`standardebooks.org`、`gutenberg.org`、`magculture.com`、`itsnicethat.com`、`typewolf.com`、`practicaltypography.com`、`fonts.google.com/knowledge`、`sarasoueidan.com`、`lynnandtonic.com`、`meyerweb.com`、`css-irl.info`、`daverupert.com`、`zachleat.com`、`are.na`、`poolsuite.net`、`aestheticsofjoy.com`、`thehistoryoftheweb.com`、`awwwards.com`、`typo.social` |
| `codepen.io` / `tympanus.net/codrops` | — | HTTP 403 抓不到 |

⚠️ **選站邏輯本身要記下來**：我挑的是「雜誌型／實驗排版型」站，
因為繞流是平面設計的語言。結果是**那些站用的是 grid ＋ 絕對定位**，
而不是繞流 —— **網頁的雜誌感是靠版面切割做的，不是靠文字繞圖**。

### 重開的條件

核心軸出現在**多個元件**上。
🔴 本維度最可能的來源是**印刷轉網頁的出版品**（雜誌數位版、展覽圖錄），
而那類站多半是 SPA 或擋抓取。
⚠️ **不要拿 `::first-letter` ＋ `float` 手設下沉字的站來填** ——
`initial-letter` 的價值在於「下沉幾行由 UA 依字型度量算」，
手設的那種是作者自己數行數，正是本維度要取代的做法。

---

## 2026-10-08：四個候選叢集落空（憑印象挑新規格 → 59 站全 0）

承 10-07：四格配額缺口全部封鎖、`@scope` 與 `shape-outside` 亦封鎖。
本輪先憑印象列了四個叢集，**實測全部落空**（教訓見 AGENT-LESSONS G-170）。

### H　`reading-flow` / `reading-order`（焦點順序跟著版面）

`node scripts/_cand-flow-2026-10-08.mjs`（可重跑）掃 **22 站**，核心軸全 **0**：
`developer.chrome.com/blog/reading-flow`（示範碼 30 處但核心 0 ＝ 在講它不是在用它）、
`chrome.dev` / `browser.style` / `una.im` / `web.dev` / `open-ui.org` /
`html-css-tip-of-the-week` / `htmhell.dev` / `heydonworks` /
`inclusive-components.design` / `tpgi`(vispero) / `deque` /
`bram.us` / `nerdy.dev` / `ishadeed` / `kizu.dev` / `mayank.co` /
`matuzo.at` / `hidde.blog` / `adrianroselli` / `scottohara` / `oddbird.net` / `brightonvt.org`。

🔴 **對照組 `order` 571/3958 證明問題真的存在**（視覺重排大量在用），
但沒有任何站用 `reading-flow` 修焦點順序 —— 連 a11y 專家站都沒有。

### I　`@counter-style` / `target-counter()` / `symbols()`（計數器系統）

`node scripts/_cand-counter-2026-10-08.mjs` 掃 **16 站**（分頁媒體與規格文件為主：
`pagedjs` / `standardebooks` / `gutenberg` / `rfc-editor` / `datatracker.ietf` /
`tc39.es/ecma262` / `drafts.csswg.org/css-counter-styles`（示範碼 64 處、核心 0）/
`html.spec.whatwg` / `infra.spec.whatwg` / `MDN @counter-style` / `caniuse` /
`unicode.org` / `en.wikisource`…）。

最高是 `infra.spec.whatwg.org` 的 **core=2**（`target-counter` 2 處），
但**CSS 全部 offsite**（`resources.whatwg.org`）⇒ 不符 G-7 第一方要求。

### J　`contrast-color()` / 相對色語法（顏色由 CSS 算出來）

`node scripts/_cand-cssfn-2026-10-08.mjs` 掃 **21 站**。
`contrast-color(` 全站 **0**（bundle 與 capture 側也都是 0）。

最高是 `lea.verou.me` 的相對色 —— `_cand` 報 J=20，
🔴 **逐一展開後實際是 10 處**（`_fp-relcolor-2026-10-08.mjs`；
`(rgb|hsl|lab|lch|color)\(from` 會在 `oklch(from` 裡命中子字串 ⇒ 重複計數）。
而那 10 處的 **9 個選擇器裡有 8 個是 Prism 語法高亮的 token 色**
（`.token.comment` / `.token.keyword` / `.token.function`…）
⇒ 🔴 **第三方套件的主題適配，不是第一方設計系統**（G-7／G-88 來源污染）。

⚠️ `color-mix()`（bundle 75）與 `light-dark()`（bundle 158）**不是缺席軸**，
已被 `layer-cascade` / `agent-reel` / `capline-trim` / `cjk-measure` 涵蓋。

### K　`@function` / `if()` / `sibling-index()`

同一支腳本。`@function` 與 `if()` 在 bundle 與 capture 側都是 **0**。

唯一真的在用的是 `kizu.dev`：`if(style(--preview: var(--preview)))` **7 處**
（`_fp-if-2026-10-08.mjs` 逐一展開確認是真宣告不是假陽性），
但**全部在單一 `@layer mixins.preview`** ⇒ 試用，不是設計系統。

### 重開的條件（四個共用）

必須找到**真的把它當系統在用**的站：核心軸出現在**多個元件**上，
且能說出「它取代了什麼本來要手寫的做法」。

🔴 **但更重要的是改變選軸的方式**（G-170）：
這四個叢集的共同形狀是「規格很新、瀏覽器支援、但整個生態還沒開始用」——
與 `form-stateful` 的 `:user-invalid`、`@scope` 完全同形。
✅ 改用 `bash scripts/_gap2-2026-10-08.sh` 的提問方式：
**只看「capture 側有真實訊號（≥8）而 bundle 側是 0」的軸** ——
那一跑就量到 `input-capability` 一整叢（hover 0/702、pointer 0/231…），
當晚就做成了 `radix-input`。

---

## 2026-10-19：四個叢集全部實測封鎖（約 100 站）—— 舊軸清單已榨完，新開 11 組軸

承 10-13：`_gap2-2026-10-08.sh` 的提問方式（G-170）仍然有效，
**但它那份軸清單本身已經問完了**。今晚重跑（65 bundle / 76 capture）
六個旗標**全部已被既有記錄封鎖**：

| 旗標 | 數字 | 為什麼不能用 |
|---|---|---|
| `text-underline-position` | b=0 c=8 | 量太小，且屬 CJK 底線位置 —— `cjk-*` 兩格皆已實測封鎖 |
| `background-blend-mode` | b=0 c=10 | 🔴 G-20 已三度確認多為 `all:unset` 展開值 |
| `caret-color` | b=1 c=63 | 🔴 最大來源 `monkeytype`(18) **已被 `typing-mono` 消化** |
| `masonry` | b=0 c=44 | 規格未定案（Chrome 要旗標） |
| `margin-trim` | b=0 c=13 | BACKLOG 10-04／10-06 **兩度實測**「全是單一選擇器試用」 |
| `anchor-size(` | b=0 c=10 | `anchored-overlay` 已滿額 ＋ 該網域**兩度否決**（G-143） |

⇒ 新開兩輪共 11 組軸，挑軸原則改成
**「它取代了一段本來必須寫 JS 的程式」**（生態採用率才會高）：

- `bash scripts/_gap-2026-10-19.sh`　R～W 六組
- `bash scripts/_gap2-2026-10-19.sh`　X～AB 五組

### 🔴 四個叢集逐一實測，全部封鎖

#### R　表單自己回報尺寸與狀態（`_cand-fieldself-2026-10-19.mjs`，掃 50 站）

量到的缺口是真的：`:placeholder-shown` b=0 c=105、`:autofill` b=0 c=65、
`field-sizing` b=1 c=9。**但最高分的站全部不可用**：

| 站 | core | 為什麼不能用 |
|---|---|---|
| `posthog.com` | 17 | 🔴 **假陽性** —— 逐一展開後全是 Tailwind utility（`.placeholder-shown\:bottom-4`、`.\[field-sizing\:content\]`）＝產生器表面不是第一方設計系統（同 `valtown` 的 G-7 否決形狀） |
| `kinfolk.com` | 42 | 🔴 已是既有 capture；且軸只命中 1 個 |
| `heroui.com` | 42 | 🔴 已是既有 capture（`chain-brake` 的候選池）；軸 1/3 |
| `radix-ui.com` | 20 | 🔴 已被 `radix-input` 消化。⚠ 但它的 `:autofill` 是**真的第一方**（`.rt-TextFieldInput:where(:autofill,[data-com-onepassword-filled])` —— 把密碼管理器的填入也算進同一個狀態，是個好洞見，記下來備用） |
| `daisyui.com` | 11 | 🔴 已有兩份 capture（`daisyui` / `daisy-anchor`） |
| `getbootstrap.com` | 10 | ❌ 命中**只在單一元件** `.form-floating` ＝ 試用 |

另 44 站核心軸全 0 或僅 1 軸：`beercss`（🔴 既有 capture，且 `check_prior_verdict`
對它的「否決」是**關鍵字誤判** —— 那段否決講的是 `material-web.dev`）、
`picocss` / `simplecss` / `watercss` / `missing.style` / `newcss` / `matcha` / `bulma` /
`tailwindcss` / `spectrum.adobe` / `lightningdesignsystem` / `vanillaframework` /
`material-web` / `mantine` / `formkit` / `chakra-ui` / `base-ui` / `ui.shadcn` /
`ariakit` / `hyperui` / `flowbite` / `zagjs` / `park-ui` / `clerk` / `stripe` /
`twilio` / `auth0` / `typeform` / `tally` / `fillout` / `jotform` / `cal.com` /
`fly.io` / `render` / `railway` / `netlify` / `planetscale` / `neon` / `upstash` /
`resend` / `buttondown` / `ghost` / `directus` / `appwrite` / `payloadcms` /
`medusajs` / `refine` / `keystonejs` / `workos` / `stytch` / `better-auth` / `ory`。

#### T　可用畫面範圍由 UA 回報（`_cand-viewport-2026-10-19.mjs`，掃 20 站）

`svh` b=0 c=114、`env(safe-area` b=0 c=68 —— 缺口是真的，
**但最高 core 只有 6**（`whatpwacando.today`）。

| 站 | core | 排除理由 |
|---|---|---|
| `art.yale.edu` | 33 | 🔴 **已否決的既有站**（Lonck 2026-09-10「太醜」） |
| `whatpwacando.today` | 6 | ❌ 動態視口零分工（`svh`/`lvh`/`dvh` 皆 0），只有 `env()` |
| `monocle.com` | 6 | 🔴 既有 capture；且 `env()` 零 fallback |
| `excalidraw` / `tldraw` | 2 | ❌ 單一選擇器；前者還是**已否決**的既有 capture |

⚠️ **我憑印象挑的「行動裝置框架」整批是 0**（`ionicframework` / `framework7` /
`quasar` / `konstaui` / `vaul` / `capacitorjs`）—— 這正是 G-170 的形狀又來一次：
**最該用這個技術的那一批，恰好沒在用**。

#### X　書寫方向鏡像（`_cand-mirror-2026-10-19.mjs`，掃 28 站）

`[dir=rtl]` b=0 c=507（**capture 側量最大的一個缺口**）、`:dir(` b=0 c=57、
`unicode-bidi` b=0 c=13、`float:inline-start|end` b=0 c=39。

🔴 **維度本身成立且與既有三份不重疊**（`tategaki-column` 是直排＝換座標軸、
`cjk-measure` 是斷行、`capline-trim` 是字型度量；鏡像是沿縱軸翻面）。
⚠️ 而 `margin-inline` b=165 **不構成「已經做過」** ——
那只是寫法換了，不等於處理了「哪些該翻、哪些絕對不能翻」。

**但最高分的站用的是這個維度要取代的舊做法**：

| 站 | core | 實查結果 |
|---|---|---|
| `aljazeera.net` | 1304 | 🔴 **311 條相異 `[dir=rtl]` 規則全是物理屬性複製** ＋ `float:left/right` **104 處** ＋ `margin-inline`/`padding-inline` **各 0 處** ＋ `unicode-bidi` 0 ＋ `:dir()` 0 ⇒ 那是「寫兩遍」而不是「用邏輯軸」，**正是本維度要取代的做法**。另 9 個選擇器來自第三方輪播 `slick-` |
| `patternfly.org` | 134 | 🔴 已被 `patternfly` capture 消化（`data-dense`） |
| `cloudscape.design` | 29 | 🔴 已被 `console-grid` 消化；且 `:dir()` 9 選但零 `unicode-bidi` |
| `zid.sa` | 57 | 🔴 命中以 utility 為主（`:dir` 23 util vs 19 真） |
| `tabby.ai` | 44 | ❌ 選擇器全是 MUI 的 emotion hash（`.mui-g3tkj6`）＝建置工具產物 |
| `ar.javascript.info` | 10 | ✓ **唯一無扣分訊號**，但量太小（2 選擇器 ＋ 2 處 bidi）⇒ 試用 |

另：`rtlstyling.com` 6、`bbc.com/arabic` 0（CSS offsite）、`m3.material.io` 0、
`fluent2.microsoft.design`／`carbondesignsystem` 抓不到 CSS、`wise.design` 0、
`spectrum.adobe` 0、`primer.style` 0（🔴 既有 capture）、`mui.com` 0、
`ant.design` 12（🔴 已被 `gutter-hold` 消化）、`developer.apple.com` 2、
`w3c.github.io` 0、`rtlcss.com` 0、`salla.dev` 0、`tamara.co` 0、
`lingui.dev` 4、`chakra-ui` 2。

#### AA　表格的版面機制（`_cand-colaxis-2026-10-19.mjs`，掃 20 站）

`col`/`colgroup` b=2 c=371、`border-spacing` b=2 c=181、`empty-cells` b=0 c=115、
`table-layout` b=0 c=69、`position:sticky` 在 `th/thead` b=0 c=14。

🔴 **與 `data-dense` 兩份的分界是清楚的**：那兩份問「格子裡的留白與邊框」
（密度＝視覺節奏），本維度問「**欄寬是誰算出來的、表頭怎麼留在畫面上**」——
`<col>` 讓樣式掛在「欄」這個軸上，而 CSS 選擇器本來只能選列與格，
**那是 `col` 元素唯一無替代做法的能力**。

| 站 | core | 排除理由 |
|---|---|---|
| `tabulator.info` | 159 | 🔴 **負向控制抓到**：`<table>` = **0** —— 它是 div 格線（`.tabulator-col`），正是本維度要取代的假表格 |
| `handsontable.com` | 12 | 🔴 同上，`<table>` = 0 |
| `postgresql.org` | 14 | 🔴 **假陽性**：`col` 命中全是 Bootstrap 的 `.col-1`…`.col-12` 格線類，不是 `<col>` 元素 |
| `federalreserve.gov` | 12 | ✓ 無扣分訊號但量太小（`table-layout` 1 處、`colgroup` 0 個） |
| `ssa.gov` | 12 | ❌ 軸 1/3（只有 `table-layout: fixed` 4 處） |

另：`caniuse`／`gov.uk`／`nvd.nist.gov`／`tablesgenerator`／`ag-grid` 皆 `<table>`=0、
`wikipedia` 3、`docs.python.org` 0、`sqlite.org` 0、`rfc-editor` 0、
`unicode.org` 0、`html.spec.whatwg.org` 抓不到 CSS（示範碼 144 處，G-34 排除）。

### 重開的條件（四個叢集共用）

必須找到**真的把它當系統在用**的站：核心軸出現在**多個元件**上，
且能說出「它取代了什麼本來要手寫的做法」。

🔴 **本輪新學到的兩種假陽性，以後要先驗再下判斷**：

1. **utility 偽裝成在用**：`.placeholder-shown\:bottom-4`、`.rtl\:mr-2`、
   `.\[field-sizing\:content\]` —— 特徵是**反斜線轉義**（修飾子被寫進 class 名字）。
   ✅ 兩支新腳本都內建 `isUtility()` 分流，`util` 欄會單獨印出來。
2. **用舊做法達成同一個效果**：`aljazeera` 的 `[dir=rtl]` 有 652 個選擇器，
   數字是全部候選裡最高的，**但它的做法恰好是這個維度要取代的那個**。
   🔴 **量大不代表做對** —— 必須看它「取代了什麼」還是「正是那個被取代的」。
   ✅ 已加負向訊號欄（`lfloat` / `lradius` / `float:left/right` 計數）。

🔴 **`check_prior_verdict.py` 的關鍵字推測會誤判**：
它對 `beercss.com` 報「有否決記錄」，但那段 note 講的是 `material-web.dev`
被否決、beercss 是**被選上**的那一份。
⇒ 判定依據顯示「關鍵字推測」時，**必須讀原文再決定**，不要直接當成否決。
（該 capture 的 note 建議補上 `[判定：…]` 標記，見 `verify_prior_verdict_tag.py`。）

---

## 2026-10-20：`presence-driven` 新分類 —— 第 1 份 `presence-slot` 已做，第 2 份要補「父層看子層」

承 10-19：W 組 `:empty` b=0 c=398 是那輪唯一沒實測的叢集。
`node scripts/_cand-empty-2026-10-20.mjs <url>...`（`V=1 N=20` 印出命中選擇器）掃約 120 站，
過門檻（core ≥10、≥2 軸、≥3 元件）只有五站，第 1 份選 `sarasoueidan.com`。

### 第 2 份

- 🔴 **首選 `zachleat.com`**（core 14、3/4 軸）：有本份缺的 `:has(… ol:empty)` 與
  「空狀態換外觀而不是藏起來」（`dl.nextprev dd:empty`）。
  ⚠️ 它用 CSS nesting，候選器的正則拆不出父選擇器 ⇒ 先用 CDP 走 CSSOM 重量
  （**而且要避開 KNOWN-ISSUES 10-16 的 `if (r.cssRules)` 歸零坑**）。
  ⚠️ 10-04 那句「網域已有否決記錄」是誤讀，已在原處校正（G-189 ②）。
- ❌ `chrisburnell.com`：16 條全是 `th:not(:empty)` 一個元件
- ❌ `gwern.net`／`daisyui`：已是既有 capture
- 不要拿「只有 `p:empty { display:none }` 一條」的站來填（`css-tricks`、`github.blog` 屬此）—— 那是 reset

---

## 2026-10-21：`presence-driven` 補滿 2/2 —— 第 2 份 `vacant-cell`（zachleat.com）

照 10-20 預先寫好的「第 2 份要補什麼」做：父層看子層（`:has(ol:empty)`）＋空狀態換外觀（`dd:empty`），
另加第三種處置「只拿掉跟內容綁定的間距」（`.tags:not(:empty)::before`）。
細節與誠實的空洞見 `bundles/vacant-cell/README.md`。

- ⚠️ 本維度兩份都**沒有** `:empty::before { content: "尚無資料" }`（空狀態提示）——
  10-20 預列的第三軸仍是 0。不用再開第 3 份補它（配額已滿），但若日後重開此維度可從這裡找
- ⚠️ `.sub em:empty` 本份沒收：`/web/` 與文章頁 `.sub` 皆 0 處，量不到
- 🔴 `probe-theme.mjs` 的 `changedVars` 空值已在第二個站再發（KNOWN-ISSUES 10-14 OPEN），值得排一晚修
- ⚠️ `check-bundles.mjs` 目前 66/67：失敗的是 `paint-budget`（10-13）`assets/` 為空、`bundle.js` 報 `document is not defined` —— **既有問題、非今晚**，未動

---

## 2026-10-22：`metric-matched-fallback` 新分類 —— 第 1 份 `understudy`（lemonde.fr）已做，第 2 份要補什麼

承 10-19：三格舊缺口（vertical-writing／metric-derived-spacing／cjk-line-breaking）仍是實測封鎖，
`bash scripts/_gap-2026-10-22.sh` 新開八組軸 AC～AJ，唯一的真空缺是 **AD 組**
（`ascent-override` b=0 c=55、`descent-override` b=0 c=61、`line-gap-override` b=0 c=41；
`size-adjust` b=28 但 26 筆是預設值 `100%`）。另一個旗標 `text-decoration-style` b=1 c=158
**沒查**（量最大的是 linear 60，已是既有 capture）。

`node scripts/_cand-fallback-2026-10-22.mjs <url>...`（已去重，見 AGENT-LESSONS G-191）掃約 60 站。

### 第 2 份（G-153：要補第一份的空洞，不是另一個新聞站）

`understudy` 沒碰到的方向：

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **產品／UI 站的替身**（不是編輯排版）| 第 1 份是長文報紙；UI 字級小、行高短，替身誤差的容忍度不同 | `figma.com`（core 20，`figmaSans`＋`figmaMono` 兩組，**含等寬**）|
| **等寬字型的替身** | 等寬字靠「每個字一樣寬」，size-adjust 單一係數**理論上可以完全對齊**——跟比例字的「平均字寬」是不同問題 | `figma.com` 的 `figmaMono Fallback` |
| **只有 size-adjust、沒有 override** 的半套 | 能拿來當「為什麼要四個都寫」的對照 | `latimes.com`（`Proxima Nova Adjust`，3/4 軸）|

❌ 不要拿來填的：
- `washingtonpost.com` —— `Postoni-fallback` 兩條是 `size-adjust:100%; *-override: normal` ＝ 宣告了但沒做事
- `developer.mozilla.org` —— `size-adjust:95%` 寫在**正式字型** JetBrains Mono 上（混排校正），不是替身
- next/font（`__X_Fallback_hash`）、Framer（`"X Placeholder"`）、Nuxt fontaine（`"X Fallback: Arial"`）的站 —— 產生器預設（候選器 `gen` 欄）

### 同晚發現但沒處理的（不中途換題）

- 🔴 `probe-theme` `changedVars: []` **第三站**再發（KNOWN-ISSUES 10-14 OPEN 已補）—— 三種主題機制全空，量測器本身壞，值得排一晚修
- 🔴 `verify-fonts` 把「字重未使用」報成「字型可能損毀」（KNOWN-ISSUES 10-22 OPEN 新增）
- `verify-forced-colors` `[class*=card]` 子字串**第三站**再發；建議修法已用 `_us-forced-2026-10-22.mjs` 在本份實跑過且有負向控制
- `verify-no-nested-css-comments` 的 1 紅是**既有** `radix-input`（`content: "單一輸入裝置"` 被當成中文散文）——那是 content 字串不是註解外洩，疑似誤報，未查

---

## 2026-10-23：`metric-matched-fallback` 第 2 份 `body-double`（astro.build）—— 分類滿額（2/2）

補的是 understudy 的三個空洞：產品站、等寬字替身、「只寫幾項」的半套（原站三個替身寫 4／2／1 項）。

### 🔴 候選器 `_cand-fallback-2026-10-22.mjs` 的 `gen` 欄漏掉 next/font 自訂 family 名

本晚掃到的 intercom（core 75）／raycast（30）／tailwind（28）／1password（14）／figma（20）**全部 `gen=0`**，
但等寬替身都是「`local(Arial)` ＋ `size-adjust: 131.49%`」（figma 是直接沿用比例字那組）——
四個不同的等寬正式字型得到同一個數字 ＝ 產生器指紋。HTML 有 `/_next/` 或 `__variable_` class。
⇒ 候選器要加兩個訊號：① HTML 有 `__variable_[0-9a-f]+` ② **等寬替身 `src` 是 Arial**。
⚠️ 加之前先確認它不會把 lemonde／astro 打成產生器（兩站都沒有 `/_next/`，等寬替身接 Courier New 或沒有等寬）。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` `[class*=card]` 子字串**第四站**再發（KNOWN-ISSUES 10-16 已補），四站、兩種命名都中 —— 值得排一晚修
- 原站 `obviously-fallback` 的 `line-gap-override: 19%` 在 `line-height: normal` 下行盒差 13px：原站自己的 bug，只記錄
- 預覽截圖：`_us-shoot` 用 `scrollHeight` 裁切，viewport 設成 h 時 scrollHeight ≥ h ⇒ 底部留白（🔴 已查：understudy 兩張正好 1280×1400／1280×1700 ＝ viewport 高 ⇒ 幾乎確定有留白，未重拍；修法見 `_bd-shoot-2026-10-23.mjs` 改量 `main` 底邊）


---

## 2026-10-24：`print-adaptive` 新分類 —— 第 1 份 `paper-trail`（vic.gov.au）已做，第 2 份要補什麼

承 10-22 `_gap` AH 組：`@media print` b=3 c=779（`_gap` 門檻 `bundle<=2` 把它標成「不是缺口」）。
`node scripts/_cand-print-2026-10-24.mjs <url>...` 掃約 60 站；細節、假陽性兩種、選站表見 `bundles/paper-trail/README.md`。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **分頁控制當主角** | 第 1 份只有 `break-inside: avoid`；沒有章節強制換頁、`@page :first`、表頭跨頁 | `service-manual.nhs.uk`（分頁軸 10、墨水 33；⚠ 與既有 `nhs-forced` 同設計系統，先讀那份 README 確認不重疊）|
| **tab 面板** | 第 1 份沒有 tab | `patient.info`（`[role=tablist]{display:none} [role=tabpanel]{display:block}`、五軸全中；⚠ Next.js、選擇器全是 `[data-testid]`）|
| **獨立 print 樣式表系統** | 第 1 份是 `@media print` 內嵌 | `en.wikipedia.org`（MediaWiki `media=print` 樣式表；core 33）|

❌ 不要拿來填的：H5BP 樣板站（canada.ca／nice.org.uk／plato —— 候選器 `boiler` 欄）、只藏不轉換的站（smittenkitchen 18 條全是 `display:none`）、
`media="print" onload` 非同步載 CSS 的站（nature.com 假陽性）。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `_cand-print` 的 `own` 沒去重（vic 72 → 實際相異 48；兩支 CSS 各帶一份）—— G-191 同形，候選器待補去重
- 🔴 `verify-forced-colors` 子字串**第五站**再發，而且 10-16 建議的「只留最外層」在本站會把**卡片容器** `.pt-cards` 選成根、仍誤報（KNOWN-ISSUES 10-16 已補）—— 修那支時建議改成「每個 bundle 宣告自己的元件選擇器」
- `_gap` 的 `bundle<=2` 門檻會把「量差數百倍但 bundle 有零星幾處」的軸藏起來（`@media print` 3 vs 779）—— 下次寫 `_gap` 建議改用比例或「有沒有 bundle 以它為主題」
- `check-bundles.mjs` 只認 `preview-<example>.png`；本份多的 `preview-*-print.png` 與 `*.pdf` 它不檢查（不擋，但也不保護）


---

## 2026-10-25：`print-adaptive` 第 2 份 `hard-copy`（en.wikipedia.org）—— 分類滿額（2/2）

補 paper-trail 的空洞：**文件整體換排版**（pt、字族反轉）、**連結分內外**、**固定版本出處**（`oldid`）、**深色模式不上紙**（token 包 `@media screen`）。
細節見 `bundles/hard-copy/README.md`。原站 48/48、bundle 31/31、負向控制 19/19、PDF 抽字 14/14、verify 3/4（inset 佔位，10-14 OPEN）。

### 本分類兩份都沒有的（若日後重開）

- `break-before: page`（章節強制換頁）、`@page :first`、margin box —— 兩個原站都 0 處
- `print-color-adjust: exact`（指定必須印出的色塊）—— 兩份都全部去色
- tab 面板 —— patient.info 有規則但選擇器多半對不到 DOM（58 個 testid，文章頁對到 20）

### 同晚發現但沒處理的（不中途換題）

- 🔴 `probe-theme` 第四站（hard-copy）：這次是 `changedVars` **欄位缺席**＋量到深色值，跟前三站「空陣列」不同 —— 原因未查（KNOWN-ISSUES 10-14 已補）。**四晚都靠 CSS 直接讀繞過，該排一晚修**
- 🔴 `verify.mjs` 零值 inset 佔位（KNOWN-ISSUES 10-14 OPEN）第二站再發：Codex 輸入框 `inset 0 0 0 1px transparent` —— 本份讓它紅著（3/4）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `_cand-print` 候選器沒量「選擇器對不對得到 DOM」—— patient.info core 32 看起來是好候選，實際 58 個 testid 首頁只對到 4 個。候選器若要再用，建議加一欄「print 選擇器在首頁的命中數」


---

## 2026-10-26：`overflow-truncated` 新分類 —— 第 1 份 `clamp-shelf`（todoist.com）已做，第 2 份要補什麼

承 10-22：三格舊缺口仍封鎖。`bash scripts/_gap-2026-10-26.sh` 新開 AK～AQ 七組（與 `_gap*.sh` 全部 row 比對過都沒量過），
`text-overflow` b=4 c=376（差 94 倍；`bundle<=2` 門檻把它藏成「不是缺口」）。
`node scripts/_cand-truncate-2026-10-26.mjs` 掃 40 站；選站表、原站實測、量測器的錯見 `bundles/clamp-shelf/README.md`。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **CJK 截斷** | 第 1 份全英文；中文沒有空白，ellipsis 落點、`overflow-wrap:anywhere` 對標點的行為都沒量 | 未掃。先找有 `:lang(zh)`／`:lang(ja)` 且有 line-clamp 的站（新聞列表、電商商品名）|
| **容器查詢改行數** | 第 1 份行數只看內容角色，不看欄寬 | 既有 `relay-passage` 有 `@container … line-clamp: 4` 但主題是轉場 —— 需要另找以它為主軸的站 |
| **表格欄截斷** | `table-layout: fixed` ＋ `td { text-overflow }` —— 候選器 E 軸，todoist 0 | `codeberg.org`（E=4，`.ui.fixed.table td`；⚠ Fomantic UI 框架樣式佔大半，先量第一方比例）|

❌ 不要拿來填的：
- `notion.com`（core 49 最高）：原站實測真的被截的只有 templates 頁一個元件，行數全是 3
- `ikea.com`：多行只 2 條；壓力測試單行 23/28 撐破視窗 —— 截斷寫了但 flex 子項沒處理，是反例不是範本
- 只有 `.truncate` utility 的站（Tailwind 系）—— 候選器 `util` 欄

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` `[class*=card]` **第六站**（KNOWN-ISSUES 10-16 已補）—— 第三種命名形狀 `cs-icard__*`
- `_gap` 的 AQ 組 `@media (orientation:)` b=0 c=33 標 🔴 —— **沒追**（量最大的 gwern-net／animista 已是既有 capture）
- 原站量測 `_td-origin` 壓力數字**不可重現**（同支腳本兩次：methods 0/12 → 8/12）—— 推測 lazy 區塊時序，未查
- `capture.mjs` 第一次 `Page.navigate` 60 秒逾時、加尾斜線重試成功（curl 同時 200）—— 偶發，未查
- `claude -p` OAuth 過期（`Failed to authenticate: OAuth session expired`）—— **只有 Lonck 能重新登入**；這晚預覽圖因此沒有人看過

---

## 2026-10-27：`overflow-truncated` 第 2 份 `kinsoku-clamp`（zenn.dev）—— 分類滿額（2/2）

補 clamp-shelf 的空洞：**CJK**（ja＋zh-Hant 兩張例頁、`:lang()` 分派行高字型）、**容器查詢加行數**。
主角是原站 25 條 `max-height: 4.55em`（＝3×1.5em）—— 行高寫死在截斷退路裡，繁中 1.7 時第三行切半。
細節見 `bundles/kinsoku-clamp/README.md`。主張 24/24、負向控制 8/8。

### 本分類兩份都沒有的（若日後重開）

- 表格欄截斷（`table-layout: fixed` ＋ `td { text-overflow }`）—— 候選 `codeberg.org`（E=4）、`muji.com/jp`（E=9，未查第一方比例）
- 「中間省略」（保留副檔名）—— CSS 做不到

### 同晚發現但沒處理的（不中途換題）

- 🔴 **capture 跟著本機 macOS 外觀抓配色**（KNOWN-ISSUES 10-27 新增）：已加 `CAPTURE_SCHEME`，但預設仍跟 OS；既有 captures 分不出是不是在深色下抓的；probe／verify／audit 未查 —— **值得排一晚**
- `pageInk` 丟 alpha（KNOWN-ISSUES 09-29 OPEN）又一站：zenn `rgba(0,0,0,.82)` → `#000000`，verify 色彩 1/2
- `_td-origin-2026-10-26.mjs` 壓力測試遇巢狀截斷元素會 crash（外層 `textContent =` 拔掉內層）—— 我在副本 `_zn-origin` 修了，**原檔沒動**
- `_cand-cjk-truncate` 40 站裡 11 站 403、5 站 CSS 由 JS 注入抓不到（sspai／douban／asahi／wantedly／speakerdeck）—— 若要再掃中文站，候選器要換 CDP 版
- muji.com/jp 的多行截斷用 `max-height: 40px`（寫死 px，比 em 更糟）—— 可當「截斷高度不寫死」的反例素材

---

## 2026-10-28：`metric-derived-spacing` 第 2 份 `xheight-tie`（clagnut.com）—— 分類滿額（2/2）

補 capline-trim 的空洞：**字形本身的 x-height**（`font-size-adjust` 依字重分三檔）、段距 `0.5lh`、icon `0.5ex − 0.5cap`。
細節見 `bundles/xheight-tie/README.md`。原站 20/20、主張 29/29、負向控制 9/9、verify 全綠。

### 本分類兩份都沒有的（若日後重開）

- `margin-trim`（10-04 第二方向）—— 仍是 0；今晚 40 站也全 0
- `font-size-adjust` 雙值語法（`cap-height`／`from-font`）當主角
- CJK 字型上的 `font-size-adjust`（中文字型的 ex 常是假值，另一個題目）

### 剩下兩格缺口

`vertical-writing`／`cjk-line-breaking` 仍是 09-28／10-06 的實測封鎖，今晚沒重開。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-fonts.mjs` 寫死 `ui-kit.html`、找不到就略過並印「全部通過」—— **5 份 bundle 從沒被驗過**（KNOWN-ISSUES 10-28 新增）
- 🟡 截圖腳本把 viewport 撐成整頁高 ⇒ `vh` 字級失真（KNOWN-ISSUES 10-28 WATCH）；其他 `_*-shoot`、`shoot-bundle.mjs` 未查
- extract 底色又抓到非頁面底色（左側書脊 `main.home` 紅，weight 比紙色大）—— KNOWN-ISSUES 10-20 同族第六站，用 `bgOverride` 繞過
- `probe-theme` `changedVars: []`、`varCount: 0` —— KNOWN-ISSUES 10-14 第五站
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `check-bundles` 73/74：既有 `paint-budget`（10-21 已記），非本份

---

## 2026-10-29：`value-drawn` 新分類 —— 第 1 份 `plot-cell`（chartscss.org）已做，第 2 份要補什麼

承 10-28：兩格舊缺口（vertical-writing／cjk-line-breaking）仍封鎖。`bash scripts/_gap-2026-10-29.sh` 新開 AR～AX 七組，
`conic-gradient(` b=0 c=53 —— 逐條展開的共同形狀是「一個數字直接決定圖形的幾何」。
`node scripts/_cand-valuedraw-2026-10-29.mjs` 掃 61 站；選站表、原站實測、兩輪看圖第二意見見 `bundles/plot-cell/README.md`。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **值從 DOM 屬性讀** `attr(value type(<number>))` | 第 1 份仍是行內 style 寫兩次（`--value` ＋ 文字）| `beercss.com` 的 `progress.circle`（🔴 既有 capture 網域，**不能重做**，只能當對照）—— 要另找 |
| **原生 `<meter>`／`<progress>`** | 第 1 份全是 table；量表與進度條有自己的 a11y 角色與 `::-webkit-meter-*` 偽元素 | 未掃 |
| **堆疊／多資料集** | 第 1 份只做單一系列；每段起點要上游給（同圓餅 `--start`）| chartscss 自己有，但同網域不重做 |

### 本輪的量測器問題（若要再用 `_cand-valuedraw`）

- 🔴 **抓不到 CDN 樣式表**：只取同網域或主網域含 `cdn|static|assets` 的 CSS，`cdn.jsdelivr.net/npm/charts.css` 被當成第三方 ⇒ 最後選的站只得 6 分。候選器要加「`jsdelivr`／`unpkg` 上的 npm 套件也算第一方」
- 🔴 **F 軸（行內數值自訂屬性）正則排除了 `size`**（為了擋 `--size-500` 這類 token），結果 chartscss 的 `--size:0.4` 也被擋掉。要改成「值是 0～1 的小數或純數字」判斷，而不是看名字

### 同晚發現但沒處理的（不中途換題）

- `_gap-2026-10-29` 的 AR 組（`column-width`／`columns`）標 🔴，逐條展開全是 utility 或頁尾清單分欄 —— **不是缺口**，下次不要再追
- `tab-size` b=1 c=160 —— 109 處來自 cloudscape 一站，不是生態
- `verify-fonts` 對本份印「略過」（KNOWN-ISSUES 10-28 OPEN 第六份）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `_pc-claims` 第一版有兩條**量錯對象**的假紅（直條拿 tbody 減邊框當軌道、面積只抓 `px` 漏掉 `calc(P% + Qpx)`），見 AGENT-LESSONS G-197

---

## 2026-10-30：`value-drawn` 第 2 份 `tally-strip`（2024.stateofcss.com）—— 分類滿額（2/2）

補 plot-cell 的「堆疊／多資料集」空洞：原站每段上游給 `--offset` 且把縫算進去；本份起點交給 flex、縫用 inset 陰影（不佔幾何）、經驗色由組 class 決定。
原站 9/9（96 段偏差 0、拿掉 `--width` 67→3 種）、bundle 81/81、負向控制 16/16。細節見 `bundles/tally-strip/README.md`。

### 本分類兩份都沒有的（若日後重開）

- `attr(value type(<number>))` —— 值從 DOM 屬性讀（beercss 是既有 capture 網域，不能重做）；今晚 39 站 D 軸全 0
- 原生 `<meter>`／`<progress>` 當主角 —— bulma 5 條但單一元件
- 原站的 hover tooltip（Radix）與「依評價分組」切換後的實際樣子 —— 本份沒點開量

### 候選器 `_cand-valuedraw-2026-10-30.mjs`（已修 10-29 記的兩條）

- ✅ jsdelivr／unpkg 算第一方、F 軸改看值不看名字 —— chartscss 重跑 core 16、F=296
- 🔴 **仍讀不到 styled-components 內嵌 `<style>` 以外的東西沒問題，但它把 `css=0/2` 顯示得像「抓不到」**：stateofcss 全部 CSS 在內嵌 `<style>`，core 12 是從 F 軸來的 —— 逐站讀 HTML 才看到

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-fonts` 第七份「略過→全部通過」，**而這份有內嵌字型**（KNOWN-ISSUES 10-28 OPEN 已補）—— 從「不影響」變成「真的漏驗」，值得排一晚修
- 🟡 `audit-render` 對比走不到 `::before` 填色（KNOWN-ISSUES 10-30 WATCH 新增）
- `verify.mjs` 零值 inset 佔位第三站（stateofcss `rgba(0,0,0,0) 0 0 0 0` ×50，KNOWN-ISSUES 10-14 OPEN）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p` OAuth 過期（10-26 同狀況再發）—— 預覽圖沒有第二意見

---

## 2026-10-31：`cjk-line-breaking` 第 2 份 `yakumono-trim`（design.digital.go.jp/dads）—— 分類滿額（2/2）

補 cjk-measure 的「text-spacing-trim 型」空洞：`.prose` 一條規則 `trim-start` ＋ `strict` ＋ `text-autospace`，繼承到 141/141 元素。
原站 17/17、bundle 6/6、負向控制 11/11、verify 無問題。細節見 `bundles/yakumono-trim/README.md`。
候選器 `_cand-cjkspace-2026-10-31.mjs` 是 CDP 版（`CSS.getStyleSheetText`），**10-27 記的「JS 注入 CSS 抓不到」已解**，下次掃 CJK 站用這支。

### 本分類兩份都沒有的（若日後重開）

- `hanging-punctuation` —— Chrome computed `undefined`（不支援），只能做 Safari 限定
- 中文 clreq 方向（台灣原站）—— 本輪 twreporter／matters／sspai／apple tw 核心軸 0～1
- Windows 字型（Meiryo／JhengHei）的 halt 未驗證

### 剩下一格缺口

`vertical-writing` 仍是 09-28 的實測封鎖（30 個日文站只有 iwanami 真的渲染直排），今晚沒重開。
⚠ 可以用 `_cand-cjkspace` 同一套 CDP 外殼重掃（09-28 那支是 fetch 版，同樣可能漏掉 JS 注入的 CSS）—— **未做**。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` `[class*="card"]` 子字串誤判**第七站**（`.ym-card__title`），又寫了一支臨時 `_ym-forced`（KNOWN-ISSUES 10-16 已記）—— 七站都靠臨時腳本繞過，值得排一晚修
- `probe-theme` 對 body 透明的站報 `isDark: true`、`bg: transparent`（像素 92.6% 白）—— KNOWN-ISSUES 10-20 同族
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p` 看圖時 Bash 被擋（`--allowedTools Read`），她兩次主動說「開 Bash 我就量給你」—— 下次可給 `Read,Bash(python3:*)` 讓她自己量像素

---

## 2026-11-01：`vertical-writing` 第 2 份 `genko-cell`（www.bunshun.co.jp）—— 分類滿額（2/2），**全部配額滿**

補 tategaki-column 的「原站只有標題直排」空洞：原站本文段落真的直排，字距＝格高、行距≈格寬（原稿用紙格圖 33×24）。
bundle 把格子畫在本文身上、全用 em，修掉原站三處出格（行步 33.12≠33、`――` 只佔 2em、引文續行少一個字距）。
原站 4 項實測（`_bs-grid`）、bundle 157/157、負向控制 15/15。細節見 `bundles/genko-cell/README.md`。

🔴 **09-28 的「實測封鎖」是儀器盲區**：bunshun 在那 30 站裡被判 0，直排規則在兩層 `@import` 裡（G-200）。
`capture.mjs` 同一個洞已修（KNOWN-ISSUES 11-01 FIXED）。

### 本分類兩份都沒有的（若日後重開）

- `ruby`（ルビ）在真實原站上 —— 兩份原站都 0 個 `<ruby>`；tategaki-column 是 bundle 加的
- `text-emphasis`（傍点）真實使用 —— 同上
- 直排的**內頁**（小說閱讀器）—— kakuyomu／novelup 擋抓取，09-28 已記
- 「――」接成真正連續的一條線（字形留白 3px，兩份原站都斷）

### 下一步（配額全滿）

`status.mjs --quota` 今晚之後**沒有缺口**。下次排程要嘛新開分類（G-19／G-25：先量缺席維度），要嘛停。
⚠ 建議第一件事先修 `tategaki-column` 的 forced-colors 卡死（KNOWN-ISSUES 11-01 OPEN，一行 CSS＋重跑 32 項）—— 它會讓任何 forced-colors 驗證器掛住且不報錯。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `tategaki-column` forced-colors 下渲染器卡死（Chrome 156 bug，見上）
- 🟡 另 6 份同網域 `@import` 的舊 capture 可能缺規則（`webawesome` 13 行最多）—— 凍結基準，沒重抓
- `verify-forced-colors` `[class*="card"]` 子字串誤判**第八站**（KNOWN-ISSUES 10-16）
- `verify.mjs` 特徵 CSS「互動位移」對選單關閉鈕的 `rotate(180deg)` 也算 —— 那不是按鈕按壓感，draft 的 note 同樣誤導
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p --allowedTools "Read,Bash(uv:*)"` 她回報 `uv` 仍被擋要核准（headless 沒人按）—— 她改讀上一輪逾時那次留下的放大圖作答；`Bash(python3:*)` 那次也一樣。下次要讓她量像素得換別的放行寫法

---

## 2026-11-02：`render-contained` 第 2 份 `bulkhead`（infrequently.org）—— 分類滿額（2/2）

🔴 **11-01 寫的「配額全滿」是錯的**：`render-contained` 從 10-13 起沒登記 `QUOTA`（G-201），今晚補登後才看到 1/2。

補 paint-budget 的「隔離」空洞（paint-budget 重心在「跳過」）：四種艙 room／widget／strip／deferred，
並把隔艙的三種代價寫成 token（焦點環留邊、艙裡浮層走 popover、列印拆艙）。
原站 9/9（`_bh-orig`）、bundle 17/17（`_bh-claims`）、負向控制 13/13（`_bh-negctl`）。細節見 `bundles/bulkhead/README.md`。

### 本分類兩份都沒有的（若日後重開）

- `contain: size`／`strict` 配明確尺寸用在真實元件（虛擬列表的列容器最可能）
- `content-visibility: hidden` 當 tab／分頁切換保留渲染狀態（paint-budget 只用在抽屜）
- `contain-intrinsic-size: auto` 記憶值的可量測效果（paint-budget 已記量不出）

### 下一步（配額真的全滿了嗎）

`status.mjs --quota` 今晚之後顯示全滿，**但「未定義分類」仍列 `neobrutalism`、`framer-agency`** —— 先查那兩個是刻意不入配額還是同樣漏登記（KNOWN-ISSUES 11-02 OPEN），再決定新開分類。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `status.mjs` 不偵測 QUOTA 漏登記（KNOWN-ISSUES 11-02 OPEN）
- `responsive.json` 390 溢出 31% 與重量不符（KNOWN-ISSUES 11-02 OPEN）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `paint-budget` 的 `check-bundles` 失敗（`bundle.js` 頂層碰 `document`、缺預覽圖，10-21 已記）—— 仍未修


---

## 2026-11-03：`part-exposed` 新分類 —— 第 1 份 `part-seam`（www.redhat.com）已做，第 2 份要補什麼

11-02 之後配額全滿。先查掉 11-02 OPEN 的「未定義分類」兩個名字（`neobrutalism`＝press-block 來源、`framer-agency`＝omnira 指定詳查，都不是缺口）。
`bash scripts/_gap-2026-11-03.sh` 新開 AY～BE 七組：`::part(` b=1 c=437、`:defined` b=0 c=23、`::slotted(` b=0 c=703。
`node scripts/_cand-wc-2026-11-03.mjs` 掃 40 站，redhat.com core=130、6/6 軸。原站線上實測、三條縫、主張 18/18、負向控制 18/18 見 `bundles/part-seam/README.md`。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **宣告式 shadow DOM**（`<template shadowrootmode>`）實際當主角 | 第 1 份只在 JS 裡 `attachShadow`；原站 135 個宣告式 shadow 沒收 | ux.redhat.com（180 個，但同一套 rhds ⇒ 不能重做）—— 要另找 |
| **`exportparts`** 巢狀元件轉出內層 part | 第 1 份 `ps-tabs` 沒轉出 `ps-tab` 的 part | 未掃 |
| **表單元件**（`ElementInternals`／`formAssociated`／`:state()`）| 原站首頁沒有表單元件 | shoelace.style（次選，core 54、part 宿主 8）未查表單 |

### 本輪的量測器問題（若要再用 `_cand-wc`）

- `lit.dev`、`carbondesignsystem.com`、`webcomponents.org` 抓不到外部 CSS（`css=0/0`）—— 原因未查；這台儀器看不到 adoptedStyleSheets（G-200），0 不代表沒用
- 自訂元素第三方濾網 `THIRD_TAGS` 是手列的，`cs-native-frame-holder`（redhat 頁上的第三方）沒擋到

### 同晚發現但沒處理的（不中途換題）

- 🔴 `audit-render`／`verify-forced-colors` 不進 shadow root（KNOWN-ISSUES 11-03 OPEN 新增）—— Web Components bundle 的這兩關是空的或假的
- 🔴 `handoff.mjs set --highlight` 只能追加，過期的 highlight 刪不掉（KNOWN-ISSUES 11-03 OPEN 新增）
- `capture.mjs` 修了 shadow 分支按鈕判準（slot 投影文字）—— 舊 capture 沒重抓；ibm／webawesome dry-run 沒變少
- `capture.mjs --update` 在**未凍結**的 capture 上不寫 `updateLog`（1255 行 `if (prevFrozen && updateReason)`）—— 今晚 redhat 重抓的理由沒進 meta，只在本 README 與 commit
- 原站自己有升級跳動：primary CTA 升級前 176px、升級後 192px（`:not(:defined)` 的 `<a>` padding 16px 24px vs part 的 16px 32px）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份


---

## 2026-11-04：`part-exposed` 第 2 份 `hydrate-gate`（www.va.gov）—— 分類滿額（2/2），配額再度全滿

第 1 份是「升級前畫替身」（Lit，文字經 slot）；本份是**「升級前藏起來、位置先留好」**（Stencil，文字在屬性）。
原站 `<style data-styles>`：所有 `va-*{visibility:hidden}`、`.hydrated{visibility:inherit}`。本份補上原站沒做的留位（`::before{content:attr(text)}`，Δ 0px）。
主張 14/14（`_hg-claims`）、負向控制 18/18（`_hg-negctl`）。細節見 `bundles/hydrate-gate/README.md`。

### ⚠ 11-03 BACKLOG 列的三個空洞，本份一個都沒補

宣告式 shadow DOM（va.gov 0 個）、`exportparts`、表單元件的 `ElementInternals`／`:state()` —— 本份補的是另一個空洞（升級閘門＋屬性文字），
那三個若日後重開分類仍是缺的。

### 下一步（配額全滿，要新開分類）

`status.mjs --quota` 全滿、無「未定義分類」異常。照 11-03 的流程：先 `grep '^row "' scripts/_gap*.sh` 比對既有軸，再開新一組 `_gap-YYYY-MM-DD.sh` 量缺席維度。
11-03 已量到但沒開分類的：`font-variant-alternates` b=0 c=50（oatly 一站 48）、`word-spacing` b=0 c=155（cloudscape 109）、`cursor: url(` b=0 c=26 —— 三條都是單站撐起來，要先查是不是 G-20 型的單站假象。

### 同晚發現但沒處理的（不中途換題）

- `ibm.com` 今天 `_cand-wc` 讀到 css 1 檔、core 0（11-03 是 119）—— 改版或被擋，**未查**
- `_hg-live` 量不到 `va-header-navigation`（nav = null）—— 首頁頁首導覽在線上是不是別的元件，**未查**
- `captures/va/mobile.png` 頂部 240px 純深藍（header 未渲染）—— capture 的 mobile 截圖時機問題，**未查**是否其他站也有
- `verify-forced-colors` 對本份仍印「按鈕 0/0」（11-03 OPEN 未修，本份用 `_hg-claims` ⑭ 直接量 shadow）
- `audit-render` 對本份 `lowContrast: none` —— 本份字在 shadow 裡、它不進 shadow，**這個 none 沒有量到元件的字**；本份用 ⑬ 實算
- 🔴 `capture.mjs --dry-run` 仍建空目錄，`status.mjs` 把它寫進 catalog（KNOWN-ISSUES 11-04 OPEN 新增；今晚 `_tmp-sf` 已手動刪）


---

## 2026-11-05：`fragment-cloned` 新分類 —— 第 1 份 `clone-mark`（polypane.app）已做，第 2 份要補什麼

11-04 之後配額全滿。`bash scripts/_gap-2026-11-05.sh` 新開 BF～BL 七組：`box-decoration-break` b=2 c=173（8 站以上，非單站假象）。
`node scripts/_bdb-live-2026-11-05.mjs` 真瀏覽器掃 52 站（390／1280）：「clone＋真的斷行＋有可見裝飾」只有 6 站，polypane 17 條規則、三種用途齊。
主張 15/15（`_cm-claims`）、負向控制 20/20（`_cm-negctl`）。細節見 `bundles/clone-mark/README.md`。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **`box-shadow` 跨行** | 本份沒有帶陰影的行內元素；clone 時每段各畫一份陰影 | 未掃 |
| **`:focus` 才套的 clone**（焦點底色跨行）| 本份焦點環是 outline（本來就逐段畫）| gov.uk 40 條（但 390／1280 首頁連結都沒斷）—— 要找內頁長連結 |
| **SVG 背景底線**（手繪感）| 本份只有漸層底線 | basecamp.com（`u { background: url(underline.svg) / 100% .2em; clone }`、`mark { oklch … clone }`）—— 次選 |
| 直排／RTL 下的 clone | 片段方向換了 | 未掃 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 `audit-render` 不量 `background-clip: text` 的停點色（KNOWN-ISSUES 11-05 OPEN 新增）—— 植入 1.75 的金色停點仍 `lowContrast: none`
- `claude -p --model claude-opus-5-5` 回 `Claude Code 2.1.278 does not support this model; 2.1.280 or newer is required` —— 不帶 `--model` 可跑；**她的 CLI 需要升級**，未處理
- `claude -p "<prompt>" --allowedTools Read`：`--allowedTools` 放在 prompt **前面**會把 prompt 吃掉（`Input must be provided…`）—— 要放後面
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `capture.mjs` 寫 catalog 會打亂順序（diff 121 行），`status.mjs` 重跑後才收斂成只多 2 筆 —— 未查是哪一支先寫


## 2026-11-06：`fragment-cloned` 2/2 滿額 —— 第 2 份 `hairline-wrap`（joshwcomeau.com 文章頁）

補 11-05 列的第一個空洞「`box-shadow` 跨行」。細節見 `bundles/hairline-wrap/README.md`。
主張 15/15（`_hw-claims`，連跑 3 次）、負向控制 19/19（`_hw-negctl`）。
🔴 核心發現：原站連結的 `0 1.5px 0` 陰影底線在 clone／slice 下**截圖位元組相同**（`_hw-pixels`）—— clone 是空宣告；模糊、擴張環、padding 才需要。所以本份寫的是判準、並補了一個原站沒有的擴張環 `.hw-hit` 示範需要的那半。

### 配額

`status.mjs --quota` 今晚之後**全部滿額**。🔴 G-201：同時讀「未定義分類」區 —— 收工時查過：只有 `unclassified`、`neobrutalism`、`framer-agency`，後兩者 KNOWN-ISSUES 11-03 已查明刻意不入配額。無漏登記。下次要嘛新開分類（`scripts/_gap-*.sh` 找缺席維度）要嘛停。

### `fragment-cloned` 剩下的空洞（若要開第 3 份或新分類時參考）

| 方向 | 候選 |
|---|---|
| `:focus` 才套的 clone（焦點底色跨行）| gov.uk 40 條，但首頁連結不斷行 —— 要找內頁長連結 |
| SVG 背景底線 | basecamp.com（`u { background: url(underline.svg) }`，390 寬 A=4）|
| 直排／RTL | 未掃 |
| 反例樣本 | theverge.com 390 寬 54 個帶陰影的行內元素斷行、**全沒 clone**（`_bdb-shadow` Csh=54）|

### 同晚發現但沒處理的（不中途換題）

- `_bdb-live-2026-11-05.mjs` 的 `rules` 走訪器不走 `@import` 子表（G-204① 同型）—— 我另寫 `_bdb-shadow-2026-11-06.mjs` 補上，**舊那支沒改**（它的 11-05 結果已寫進 clone-mark README，改它會讓那份數字無法重現）
- `probe-theme.mjs` 對「色值寫在 `<html style>`、JS 載入時依 OS 選」的站報 `dualTheme: false`（本份 29 個 token 有 28 個不同）—— 與 KNOWN-ISSUES 09-25／10-02 同家族，**未逐行驗根因、未開新條目**
- `verify.mjs`「元件邊框」把 capture 的 SVG `stroke` 翻譯值當成元件 border（`svgPaint` 語彙轉換）—— 原站元件實際無邊框，本份留紅。是否要讓 verify 在 `borderRadius === 'svg-shape'` 時排除，未決
- `_ct-hygiene-2026-10-04.mjs` 寫死 glyphsapp.com，對任何參數都量 glyphsapp —— 想當通用衛生檢查用會量錯站
- `claude -p` 仍是 2.1.278（11-05 記的「需要升級」未處理）


---

## 2026-11-07：`css-painted-icon` 新分類 —— 第 1 份 `stroke-ink`（lucide.dev）已做，第 2 份要補什麼

11-06 之後配額全滿（「未定義分類」無漏登記）。`bash scripts/_gap-2026-11-07.sh` 新開 BM～BS 七組：`stroke-width` bundle=0／capture=186（10 站以上）、`fill:` bundle=0（但 innocent-drinks 單站 543）。
`node scripts/_svgpaint-live-2026-11-07.mjs` 真瀏覽器掃 21 站：圖示跟字色是常態，「線寬由 CSS 旋鈕決定」只有 lucide.dev（/icons/ 336 顆實測生效）。
主張 17/17（`_si-claims`）、負向控制 16/16（`_si-negctl`）。細節見 `bundles/stroke-ink/README.md`。`QUOTA` 已登記（1/2）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **`fill` 由 CSS 決定**（實心圖示、雙色圖示 `fill` ＋ `stroke` 各一個 token）| 本份全是線稿，`fill: none` | innocent-drinks（`fill:` 543，**未實測頁面**）、phosphoricons.com（duotone 字重，首頁 1557 顆 svg 只有 33 顆 CSS 決定，要找 duotone 頁）|
| **`<use href>` sprite** 換色（CSS 是唯一能進 shadow tree 的路）| 本份全是 inline SVG | linear.app（`use` 10 個，線上 VE=3）—— 未細查 |
| **`vector-effect: non-scaling-stroke` 真的用在產品上**（圖表、地圖）| 本份用 calc 取代 | linear.app VE=3、lucide /icons/ VE=2 —— 要找圖表站 |
| `paint-order: stroke` 文字描邊 | 未掃 | 未掃 |

### 同晚發現但沒處理的（不中途換題）

- `verify-forced-colors` `[class*="card"]` 子字串誤判**第九站**（`.si-card__icon`／`__title`／`__body`，KNOWN-ISSUES 10-10／10-16 OPEN）
- 🔴 `verify-forced-colors`／`audit-render` 都不量 SVG 的 stroke 色（KNOWN-ISSUES 11-07 OPEN 新增）—— 而 forced-colors 下 computed `stroke` 本來就不可信
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `shoot-themes.mjs` 接 `| head` 被 SIGPIPE 砍掉時留下 headless Chrome（實測 1 個，已手動 kill 並刪 profile）—— 它沒有 exit handler（CLAUDE.md「55 支」之一）
- `claude -p` 看圖時想裁切放大被擋（headless 無人核准 Bash）—— 它只能看縮圖，11-01 已記同型
- lucide-static 已移除品牌圖示（`github.svg` 回空）—— 本份改用 `external-link`


---

## 2026-11-09：`silhouette-shadow` 新分類 —— 第 1 份 `tail-cast`（Spectrum CSS Popover）已做，第 2 份要補什麼

11-08 之後配額全滿。`bash scripts/_gap-2026-11-09.sh` 新開 BT～CA 八組：`drop-shadow(` bundle=0／capture=235（8 站以上）。
`node scripts/_ds-live-2026-11-09.mjs` 真瀏覽器 31 站：Tailwind 的 drop-shadow 在頁面上幾乎都套在矩形盒；沿非矩形輪廓走的只有 Spectrum Popover（25）、ant.design tooltip（已是 gutter-hold 來源）、linear 裝飾 SVG。
主張 11/11（`_tc-claims`）、負向控制 12/12（`_tc-negctl`）。細節見 `bundles/tail-cast/README.md`。`QUOTA` 已登記（1/2）。
🔴 **待 Lonck 看圖決定收不收**：來源是 Storybook 元件文件頁。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 候選 |
|---|---|
| 🔴 **clip-path 箭頭**（非 SVG）| ant.design 已收過，要找別站 |
| 透明 PNG／去背產品圖的影子 | 電商站，未掃 |
| SVG 插畫／圖示的影子 | linear（8 個裝飾）、vercel |
| 文字 drop-shadow 取代 text-shadow | 未掃 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify.mjs` 特徵 CSS 只認 box-shadow（KNOWN-ISSUES 11-09 OPEN 新增）
- 🔴 `capture.mjs` 的 `cssVarCount` 只量 `:root`，Spectrum 報 0（KNOWN-ISSUES 11-09 新增）
- `_gap-2026-11-09.sh` 另外量到但沒開分類的：`linear(` 多停點 b=0 c=34、`mask-composite` b=0 c=77（linear 單站 59）、`backface-visibility` b=2 c=75
- `claude -p` 看圖仍只能看縮圖、想裁圖被擋（11-01／11-07 同型）—— 本次我自己用 PIL 裁圖給她，並另以像素暗度量化
- `.last-auto-run.json` 與 `catalog/index.json` 在開工時就有未提交變動（capture 寫入），隨本份一起提交

---

## 2026-11-11：`spring-eased` 新分類 —— 第 1 份 `settle-curve`（clerk.com）已做，第 2 份要補什麼

11-10 之後配額全滿（「未定義分類」無漏登記）。沿用 `_gap-2026-11-09.sh` BT 組（已量但沒開分類）：`linear(` 多停點 bundle=0／capture=34。
`node scripts/_spring-live-2026-11-11.mjs` 真瀏覽器 50 站：只有宣告、0 個元素在用的佔多數（raycast／vercel／joshwcomeau／notion／motion.dev）；clerk.com 20 個元素、7 條第一方曲線。
主張 13/13（`_se-claims`）、負向控制 16/16（`_se-negctl`）。細節見 `bundles/settle-curve/README.md`。`QUOTA` 已登記（1/2）。
🔴 **待 Lonck 看圖決定收不收**；預覽圖看不到動作，要開 ui-kit.html。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 候選 |
|---|---|
| 🔴 曲線以 CSS 變數散佈、且頁面真的在用（第一份的 token 是我收斂的）| nerdy.dev 17 元素在用但已是 capture 網域 —— 要找別站 |
| `@keyframes` 多段模擬過衝 | 未掃 |
| `linear()` 非彈簧（彈跳、分段）| open-props `--ease-bounce-*`（夾具，不能收）|
| JS 彈簧的 CSS 退路 | emilkowal.ski／vaul（量測器 0，未讀原始碼）|

### 同晚發現但沒處理的（不中途換題）

- `_spring-fit` 反推不出 clerk 的**時長收尾判準**（試過 6 組 `|1−x|`／速度門檻，沒有一組 7/7 對上）—— 若第 2 份要自己產生曲線會需要
- `_se-orig` 合成滑鼠事件觸發不了原站 React Aria 的 `--prompt-press` 寫入 —— 原站按壓量 `.94` 未量到
- `check-bundles` 全庫 87/88：`paint-budget` 仍缺預覽圖＋`bundle.js` 頂層碰 `document`（10-21 已記）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p` 仍是 2.1.278（11-05 記的「需要升級」未處理）；看圖三輪都沒帶 `--model`

---

## 2026-12-10：`cursor-drawn` 新分類 —— 第 1 份 `pixel-glove`（nostalgic-css.github.io/NES.css）已做，第 2 份要補什麼

12-09 配額 54 類全滿。重跑 `bash scripts/_gap-2026-12-04.sh`，還沒開的 🔴 剩三條：`background-blend-mode` 0/28（G-20：all:unset 展開值）、`:fullscreen`／`:modal` 0/48（aeon 23 條全是 Tailwind 工具類、dads 是捲動鎖）、**`cursor: url(` 0/28 ← 開它**。
選站 `_cd-curl-2026-12-10.sh`（文字層 26 站，正向對照 recursive.design CUR 26；第一版 `grep -E '{0,4000}'` 撞到 255 上限，改 perl）：recursive.design 網域已用；NES.css 唯一把游標當系統 token（2 圖、7/7 退回值、6/7 熱點）；cinni.net `*{…,pointer}` 全頁可按；7 站沒量到（HTML < 5KB 或 CSS < 2KB，多半是 JS 注入，沒查）。
原站 `_nc-orig-2026-12-10.mjs`：只畫兩張 ⇒ 文字欄位系統 I 字、`.is-disabled` 系統 not-allowed；29 段落／35 標題／12 格表格是手套；手套無熱點（0 0 透明）；無 2x；不能關。
本份：四角色四張（手套／指尖原圖、I 字／禁止牌新畫）；token＝image-set(1x,2x 最近鄰)＋從像素算的熱點＋同角色關鍵字；角色只在生成檔 `tokens/cursor.css` 指派；`data-cursor="system"` 開關＋forced-colors 退回關鍵字。`QUOTA` 已登記（1/2）。
主張 28/28（`_pg-claims`）、負向控制 11/11（`_pg-negctl`，含原站的錯 4 個與對照組；repo md5 前後相同；第一輪 6/11 —— G-238）。verify 全綠（色彩 2/2、主色 5/5、排版 4/4、圓角、特徵 4/4）；check-bundles／verify-fonts／verify-forced-colors 過；audit-render dark 輪 2 條假紅（KNOWN-ISSUES 12-10）。細節 `bundles/pixel-glove/README.md`、`systems/nes-cursor/DESIGN.md`、G-238。
🔴 **待 Lonck 看圖決定收不收**（`bundles/pixel-glove/assets/preview-cursor-set.png`、`preview-form.png`、`preview-ui-kit.png`、`preview-phone-390.png`、`preview-forced-colors.png`）—— ⚠ 截圖裡沒有滑鼠游標，要看游標得開 `examples/ui-kit.html` 用滑鼠滑過。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 游標表達「操作狀態」：`grab`／`grabbing`、`col-resize`、`zoom-in` 這類動作游標隨拖曳／按下切換 | 本份四個角色都是靜態「這是什麼」，沒有「你正在做什麼」| recursive.design `grab1.svg`→`:active` `grab2.svg`（網域已用）；未掃：canvas／白板類（tldraw.com 文字層 CUR 0 —— 游標是不是在 JS 裡沒查）|
| SVG 游標（向量、跟主題色換色）| 本份是點陣 PNG | recursive.design 用 SVG 檔（網域已用）；supabase `realtime-cursor-light/dark.svg` 分淺深（但是 Tailwind 任意值，單一元件）|
| 游標跟隨效果（JS 畫的假游標）| 不在 `cursor:` 屬性裡，工具量不到 | 不收（G-200 型：JS 注入）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 `audit-render` dark 輪把 `.pg-box--dark` 這種 BEM 修飾 class 套到 `<html>`（KNOWN-ISSUES 12-10 OPEN）
- Chrome UA 樣式表 `label { cursor: default }` 會擋掉從 html 繼承的游標（負向控制 `orig-no-text` 量到 4 個 label 變 `default`）—— 原站靠 `label{cursor:inherit}`；其他 bundle 有沒有同樣的洞沒查
- `verify.mjs` 不量游標；探針頁沒有游標槽位 —— 第 2 份時要不要補，待定
- `claude -p` 看圖兩次（第一次 3 個問題：頁首蓋錨點、禁止牌看不出、390 表格被切 ⇒ 前兩項修、表格加可捲區域標示；說「深色容器標題只露上半」量像素不成立）
- `design.md lint` 0 errors／10 warnings（未被元件引用的色角色，同前幾份）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份

---

## 2026-12-09：`marker-glyphed` 第 2 份 `ebb-numeral`（lea.verou.me 首頁「最新文章」）—— 分類滿額 2/2

補 dash-hang 的空洞（12-08 第 2 份表第一列「`::marker` 自己有樣式」）。12-08 寫的候選 ishadeed.com 讀原文後只有頁尾電子報 3 個 li（文章正文是 `list-style: initial`）—— 單一實例不收。
選站 `_mg2-curl-2026-12-09.sh`（文字層 28 站，正向對照 ishadeed MCOL 2＝手讀 2）：frontendmasters.com/blog 轉址到 blog.master.dev（網域已用）、smolcss 是示範片段、vitepress／docusaurus 是 DocSearch；**lea.verou.me** `.subtle-markers li::marker` 灰色 ＋ `[reversed]` 依序號淡出，首頁 30 項在用。
原站 `_lo-orig-2026-12-09.mjs`：記號 `rgba(115,123,140, 1 − i × .05)`，`--index` 由 20 條全域 `:nth-child(N)` 給、封頂 20 ⇒ **第 19～30 篇（12 篇）編號像素 0 點**；第 1 篇 .95 也只有 3.82:1；深色主題同一個 50% 灰。
本份：近端／遠端色 token、`color-mix(in oklab)` 淡出、遠端＝地板 ≥ 4.5:1（淺 4.98／深 4.87）；`sibling-index()` ＋ `@property --en-i` 只掛 fade 清單的 li；不支援就整串靜態安靜色；`tabular-nums`；窄視窗左邊距 `--en-num-hang: 2.09em`（「246. 」在 Vollkorn 的寬）；正文清單記號＝字色；註腳 counter ＋ subgrid 靠右。`QUOTA` 註解＋desc 補第二種用法。
主張 39/39（`_en-claims`）、負向控制 12/12（`_en-negctl`，含原站的錯 `orig-alpha`／`far-fails`、對照組；repo md5 前後相同；第一輪 9/12 三條都是預期寫錯或冗餘 —— G-237）。verify 全綠（色彩 2/2、主色 2/2、排版 5/5、圓角、特徵 2/2）；check-bundles／verify-fonts／audit-render／verify-forced-colors 全過。細節 `bundles/ebb-numeral/README.md`、`systems/verou-marker/DESIGN.md`、G-237。
🔴 **待 Lonck 看圖決定收不收**（`bundles/ebb-numeral/assets/preview-latest-light.png`、`preview-latest-dark.png`、`preview-fade-off.png`、`preview-phone-390.png`、`preview-forced-colors.png`、`preview-ui-kit.png`）。

### marker-glyphed 滿額後，還沒做的方向

| 方向 | 為什麼還是空洞 | 候選 |
|---|---|---|
| 巢狀層級換記號（`"* "` → `"- "`）| 兩份都只有一層自訂記號（本份巢狀是瀏覽器預設 circle）| planetscale.com（網域已用）；未掃 |
| `::marker { content: … }`（emoji／圖示、標示「目前這一篇」）| 兩份都用 list-style-type 或數字 | blog.master.dev `.current-article::marker{content:"👉 "}`（網域已用）；htmhell.dev（未量）|

### 同晚發現但沒處理的（不中途換題）

- `_dh-shoot-2026-12-08.mjs` 的 `ev` 吞掉 `Runtime.evaluate` 的例外（本份抄它時，選擇器打錯 ⇒ 兩張預覽圖 md5 相同才發現；dash-hang 那支的選擇器都存在，所以它自己的圖沒事）—— 全 scripts 只有這一支是這個寫法
- 原站閱讀時間 hover／focus-within 才顯示：觸控裝置的取捨沒評估
- 原站 `/blog/2025/` 的 `<ol reversed start="">`（空字串）瀏覽器怎麼處理沒查
- `design.md lint` 0 errors／15 warnings（未被元件引用的色角色，同前幾份）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- 沒跑 `claude -p` 看圖第二意見；版面只靠像素主張與 R1 溢出量過 —— 「好不好看」沒驗
- 只量 Chrome 158；`sibling-index()` 在 Safari／Firefox 沒量

---

## 2026-12-08：`marker-glyphed` 新分類 —— 第 1 份 `dash-hang`（ia.net/topics/charts-and-tables，iA）已做，第 2 份要補什麼

12-07 配額 54 類全滿。重跑 `bash scripts/_gap-2026-12-04.sh`，還沒開的 🔴：`list-style-type 字串` b=0／c=29 ← 開它（同表另有 `background-blend-mode` 0/28、`:fullscreen`／`:modal` 0/48、`cursor: url(` 0/28 仍沒開）。
capture 側原文逐條讀：bootstrap-zindex 多為 `""`、dropbox `"• "`、vercel `"— "`／`"▲"`、planetscale-gamut 巢狀 `"* "`→`"- "`、webrtc-amend `"↪ "`、stroke-ink `"» "`。
選站 `_mg-curl-2026-12-08.sh`（文字層 98 站，正向對照 planetscale LSS 3＝capture 3）：多數 0；DocSearch `"» "`（第三方）、Tailwind `.prose ::marker`（框架預設）不收；ia.net 唯一三種角色（正文字串記號／卡片去記號／註腳 counter 懸掛）都自家寫。
原站 `_im-orig-2026-12-08.mjs`：記號字串全站一條（好），左邊距手打 1.1em ≠ iA Sans「– 」寬 0.873em ⇒ 記號左緣比段落左緣偏 2.8px（1280）／4.5px（390）；記號色＝字色；卡片清單 `none`；註腳 counter 名字兩個（`item`／`customlistcounter`）；Chrome AX 三種都是 list。
本份：`--dh-hang: 1.05em`＝「– 」在 iA Writer Quattro（OFL，換掉自家 iA Sans）的寬，跟字串同檔；ol `--dh-hang-ol: 1.65em`（「1. 」）數字靠右；去記號用 `""`＋`role="list"`；正文規則 `:not([data-list])` 不靠權重；元件進 `@layer`。`QUOTA` 已登記（1/2）。
主張 46/46（`_dh-claims`，H1／H3／F1 是「記號墨水 vs 同字型對照字串」像素比對，容差 0）、負向控制 12/12（`_dh-negctl`，含對照組、repo md5 前後相同；第一輪 9/12：容差 1px 擋不住原站的錯、兩個預期寫錯 —— G-236）。verify 全綠（色彩 2/2、主色 3/3、排版 5/5、圓角、特徵 2/2）。細節 `bundles/dash-hang/README.md`、`systems/ia-marker/DESIGN.md`、G-236。
🔴 **待 Lonck 看圖決定收不收**（`bundles/dash-hang/assets/preview-ui-kit.png`、`preview-dark-guide.png`（參考線開：藍線＝段落左緣）、`preview-phone-390.png`、`preview-forced-colors.png`）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 `::marker` 自己有樣式（色／字重／字級跟內文分開）| 本份記號色＝字色（照原站），token 有但沒用到別的值 | ishadeed.com（`.content li{list-style-type:"—"}`＋`::marker{color:#adb5bd}`、`.dark` 另一色） ⚠ 12-09：只在頁尾電子報 3 個 li ⇒ 不收；✅ 12-09 改收 lea.verou.me 做 `ebb-numeral` |
| 巢狀層級換記號（`"* "` → `"- "`）| 本份只有一層 | planetscale.com（網域已用）；未掃 |
| `::marker { content: … }`（emoji／圖示記號、標示「目前這一篇」）| 本份用 list-style-type 字串 | blog.master.dev（`.current-article::marker{content:"👉 "}`，網域已用）；htmhell.dev（`🔥`）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` 卡片 2/5：`[class*="card"]` 抓到 `.dh-cards`／`.dh-card__title`（KNOWN-ISSUES 11-24 OPEN 又一站）
- capture 又落在深色（Chrome 預設，G-218 同形）—— front matter 照 capture 寫深色、淺色值另列
- `design.md lint` 0 errors／13 warnings（未被元件引用的色角色，同前幾份）
- 沒跑 `claude -p` 看圖第二意見（省他白天的額度）；版面只靠像素主張與 R1 溢出量過 —— 「好不好看」完全沒驗
- iA Writer 是 OFL Reserved Font Name；Fontsource 子集算不算 Modified Version 沒查（沿用前幾份慣例）

---

## 2026-12-07：`strike-voided` 第 2 份 `amend-line`（www.w3.org/TR/webrtc/）—— 分類滿額 2/2

補 void-mark 的空洞（12-06 第 2 份表第一列：文件編修的 `<del>`／`<ins>` 成對）。curl 掃 9 個 W3C TR 頁，只有 webrtc 有（del 191／ins 268、candidate correction 25／addition 16）；`_wa-orig-2026-12-07.mjs` 真瀏覽器量全部 459 個。
原站：webrtc.css 的綠底白字 ins 被後載入的 base.css 蓋掉（459 個全是 #AA0000 solid／#006100 dashed）；base.css 的 `.correction del { dotted }` 因為標記框是內容的**兄弟**，0/459 套到；del／ins 無障礙名稱空字串；diff.js 單一檢視時留下的 ins 仍是綠字虛底線；34 組檢視切換沒有群組名。
本份：狀態寫在包住整個修訂的 `.al-amend[data-amend-status]`，一個屬性決定線樣式（solid·dashed／dotted／double）＋念出來的字（`::before` content 讀 `var(--al-status-word)`，讀取端組）；單一檢視留下的一邊變回普通文字；JS 只寫 `data-amend-view`；群組名 `aria-labelledby` 指向標記；記號裡的連結讓出底線改框線；forced-colors 不加規則（像素量過）。`QUOTA` 註解＋desc 補第二種用法。
主張 22/22（`_al-claims`）、負向控制 12/12（`_al-negctl`，含對照組、實際紅＝預期紅、repo md5 前後相同）。verify 全綠（色彩 2/2、主色 2/2、排版 5/5、圓角、特徵 5/5）。細節 `bundles/amend-line/README.md`、`systems/webrtc-amend/DESIGN.md`、G-235。
🔴 **待 Lonck 看圖決定收不收**（`bundles/amend-line/assets/preview-ui-kit.png`、`preview-amend.png`、`preview-single-view.png`、`preview-forced-colors.png`、`preview-phone-390.png`）。

### strike-voided 滿額後，還沒做的方向

| 方向 | 為什麼還是空洞 | 候選 |
|---|---|---|
| 使用者動作觸發的作廢（勾選待辦 ⇒ 整行畫線，可能有過場）| 兩份的線都來自資料，不是使用者剛做的事 | todomvc.com（curl 拿到 0：內容是 JS 注入，要真瀏覽器）—— 12-06 表第二列 |
| 關閉的 issue 編號（`.issue.closed .issue-number { line-through }`）| 第四種意思（狀態結束）；W3C base 規則有、webrtc 本頁 0 個實例 | 未掃：找有 closed issue 的 ReSpec／Bikeshed 草案 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 `_vm-claims` V16 的 PNG 解碼器寫死 RGBA ⇒ void-mark 的像素主張沒被驗過（KNOWN-ISSUES 12-07 OPEN；其他 7 支 claims 已查不受影響）
- 🟡 forced-colors 模擬在第一次 navigate 沒套上（12-07 WATCH，可能解釋 12-05 WATCH 的兩環境差異，未驗）
- 🟡 forced-colors 下 computed `text-decoration-color` 是作者色、畫出來是強制色（12-07 WATCH）
- body 背景直條在 1280 寬被固定側欄蓋住（README 已知限制，沒查原站怎麼讓出那一條）
- `design.md lint` 0 errors／15 warnings（未被元件引用的色角色，同前幾份）
- `claude -p` 看圖 5 張：capture 無 modal／cookie；比較檢視、單一檢視、高對比、390 都符合預期；說 390 左上「直書標籤殘影被切掉」沒逐點量

---

## 2026-12-06：`strike-voided` 新分類 —— 第 1 份 `void-mark`（theme-dawn-demo.myshopify.com，Shopify Dawn）已做，第 2 份要補什麼

12-05 配額全滿。重跑 `bash scripts/_gap-2026-12-04.sh`，表上還沒開的 🔴：`line-through` b=1／c=124 ← 開它（同表另有 `background-blend-mode` 0/28、`:fullscreen`／`:modal` 0/48、`cursor: url(` 0/28、`list-style-type` 字串 0/27 仍沒開）。
capture 原文兩種意思：被取代的舊值（ashgrove／IKEA／monocle 舊價）、不能成交的選項（ashgrove 額滿時段、售完規格、chain-brake disabled）；dropbox 28 全是 utility class。
選站 `_lt-curl-2026-12-06.sh`（文字層 16 站）＋ `_ds-live-2026-12-06.mjs`（真瀏覽器 Dawn 5 頁）：Dawn 是唯一兩種意思都有、兩種都配看不見文字的；product 頁 curl 被 429 擋。
原站：2 條規則各寫一次 line-through、各寫死 .75／.6；售完 pill 框降到 .1（1.23:1）但仍可操作；**forced-colors 下「已選取＋售完」的底線被同權重後寫的 line-through 蓋掉**（實測 Cappuccino `line=line-through`、底被強制白）。
本份：一條 `.vm-void`、兩個透明度 token、作廢色讀取端組、透明度是方案 token（inverse .7、accent-2 .85，V9 第一輪紅後定）、線寬 `max(1px,.075em)`、元件進 `@layer`／void 不分層、forced-colors 選取用框、售完字 GrayText。`QUOTA` 已登記（1/2）。
主張 15/15（`_vm-claims`，集合從資料定義）、負向控制 11/11（`_vm-negctl`，含對照組、repo md5 前後相同）。細節 `bundles/void-mark/README.md`、`systems/dawn-strike/DESIGN.md`、G-234。
🔴 **待 Lonck 看圖決定收不收**（`bundles/void-mark/assets/preview-ui-kit.png`、`preview-product.png`、`preview-schemes.png`、`preview-forced-colors.png`、`preview-phone-390.png`）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 文件編修的作廢：`<del>`／`<ins>` 成對（changelog、條款修訂、diff 檢視）| 本份只有 `<s>`（被取代）與 pill（不能選）；「被刪除」是第三種意思，而且有 `<ins>` 對偶 | 未掃 —— 量 `<del>` 數＋`::before { content: … }` 補文字的站 |
| 完成的待辦（勾選 ⇒ 整行畫線）| 本份的作廢是伺服端資料；這種是使用者動作觸發、可能有過場 | todomvc.com（curl 拿到 0：內容是 JS 注入，要真瀏覽器）|
| 時段／名額額滿 | ashgrove `.bdgr-slots__window.is-full` 有，但網域已用 | 未掃 |

### 同晚發現但沒處理的（不中途換題）

- `verify-forced-colors` 卡片 4/12：卡片本體照原站沒框＋`[class*="card"]` 抓 BEM 子元素（11-24 OPEN 同一題）
- `claude -p` 看圖說 accent-2 區的 S「選取靠框線亮度差」—— 量 computed：`sc-1` 已選取是白底 `rgb(255,255,255)` 配 `rgba(51,79,180,.85)` 字，跟深色區的 39 同一個填色機制 ⇒ **第二意見錯**（G-228⑤ 同形）；同一輪它說「390 寬表格右側被切」是真的，但那是 `.vm-scroll` 的橫向捲動（刻意）
- `_lt-curl` 對被擋／429 的站印 0（bombas／patagonia／kickstarter 只拿到 1～4KB，Dawn product 頁 18 bytes）—— **KNOWN-ISSUES 11-27 WATCH 的「動作前先做」就是這句**（寫「沒量到」不寫 0），我沒照做；DESIGN.md 表格已註明「0 不等於沒有」；腳本已補「HTML 或 CSS <5KB、或 rate_limited ⇒ 印沒量到」（改完對 Dawn product 頁與 bombas 重跑驗證，見 G-234）
- `status.mjs` 每次跑都會寫 `catalog/index.json` —— 我在 `git stash` 狀態下跑它想看舊配額表，`stash pop` 撞衝突（已 `checkout` 還原，無資料損失）
- `design.md lint` 0 errors／9 warnings（未被元件引用的色角色，同前幾份）

---

## 2026-12-05：`mask-ringed` 第 2 份 `sweep-rim`（sentry.io）—— 分類滿額 2/2

補 rim-cut 的空洞（12-04 第 2 份表第一列「環色是語意 token」）。`_mr-live` 重跑：sentry RING 4、TOKR 16 —— ⚠ 讀原文後 TOKR 16 全是環寬 `padding: var(--b)`，**顏料每條寫死**；sentry 的語意在「變體成對」：深色表面環暖（粉→桃）、次按鈕 hover 掃入冷（緋→紫）、主按鈕掃入暖；`*-light` 反過來（`_sr-live-2026-12-05.mjs` 真瀏覽器量 4 環＋hover 前後）。
原站：環 8 選擇器 × 2 份樣式表 ＝ 16 條、掃入漸層在宿主規則再寫一次、`.top-navigation.dark-mode::before` 同檔寫兩次顏料相反、`gold` 有 `:root` token 卻逐字重寫、forced-colors 0 條、reduced-motion 的 `*` 不涵蓋偽元素。
本份：三組色標 token（逐字）＋表面 `[data-surface]` 指派 `--sw-near`／`--sw-far`；環讀 near、主掃入 near、次掃入 far；**漸層在讀取端組**；掃入改 `::after` `clip-path`；宿主透明框＝環寬、forced-colors 明寫 `ButtonText`；換表面開關照原站 Marketing Mode 開關（原站唯一的 inset 陰影與 #79628C）。`QUOTA` 註解已補（desc 不改，同一維度）。
主張 19/19（`_sw-claims`）、負向控制 19/19（`_sw-negctl`，含 1 個對照組；repo md5 前後相同）。verify 全綠（色彩 2/2、主色 5/5、排版 3/3、圓角、特徵 6/6）。細節 `bundles/sweep-rim/README.md`、`systems/sentry-ring/DESIGN.md`、G-233。
🔴 **待 Lonck 看圖決定收不收**（`bundles/sweep-rim/assets/preview-ui-kit.png`、`preview-hover-dark.png`、`preview-hover-light.png`、`preview-phone-390.png`）。

### mask-ringed 滿額後，還沒做的方向

| 方向 | 為什麼還是空洞 | 候選 |
|---|---|---|
| 環會動（`@property` 註冊角度 ＋ conic-gradient 轉圈的流光框）| 兩份的環都是靜止漸層，只有 opacity 會變 | 未掃 —— `_mr-live` 加一欄「顏料含 conic 且有 animation」|
| `mask-composite` 的其他算子當主角（intersect 雙向淡出、subtract 挖洞）| rim-cut 只附帶一條 intersect | cal／dub MC 有但非環（未細查）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` 把收起的 `<details>` 內容當可見 ⇒ 焦點 7/8 假紅（KNOWN-ISSUES 12-05 OPEN）
- 🟡 forced-colors 模擬下透明框會不會被強制上色，`verify-forced-colors` 與自寫腳本答案不同（KNOWN-ISSUES 12-05 WATCH）—— ⚠ rim-cut 的 Download 鈕「6/6 有邊界」靠的是會上色的那個環境；要不要替 rim-cut 補 `border-color: ButtonText` 待 Lonck 決定
- `design.md lint` 0 errors／12 warnings（未被元件引用的色角色，同前幾份）
- `claude -p` 看圖：說 hover-dark 與 hover-light「幾乎一模一樣、hover 目標抓錯」—— 量像素：dark 圖左按鈕 (194,58,100) 已填、右按鈕白底未填；light 圖左按鈕 #1F1633 未填、右按鈕 (251,133,163) 已填 ⇒ **第二意見錯**（G-228⑤ 同形）；同一輪它抓到「下拉預設打開蓋住 hero」是真的 ⇒ 下拉改成預設收起、主張載入後才打開

---

## 2026-12-04：`mask-ringed` 新分類 —— 第 1 份 `rim-cut`（www.raycast.com）已做，第 2 份要補什麼

12-03 配額 52 類全滿（未定義分類無漏登記）。`bash scripts/_gap-2026-12-04.sh` 換一批 40 列：`mask-composite` b=1（device-rule 一個元件附帶）／c=104 ← 開它；同表另有 🔴 沒開的：`background-blend-mode` 0/23、`line-through` 1/122（dropbox 28）、`:fullscreen`／`:modal` 0/48（aeon 23）、`cursor: url(` 0/28、`list-style-type` 字串 0/27。
`_mr-live-2026-12-04.mjs` 真瀏覽器 45 站（self-test 3/3，主指標 RING＝computed mask-composite 非 add ＋ ≥2 層遮罩 ＋ content-box／padding-box）：raycast 40（GRAD 40、RAD 40、TOKR 0）、inngest 7、sentry 4（TOKR 16：環色是按鈕變體 token ← ⚠ 12-05 更正：TOKR 16 全是 `padding: var(--b)`（環寬），顏料每條寫死，見下方 12-05 段）、stripe 4、modal 4、prisma 3、linear 3（網域已用）；其餘 0。
原站：同一件事 9 條規則、兩種做法（padding 環 3 條／透明 border 環 6 條）、4 組漸層各自寫死；hover 時實心框變透明、環淡入；forced-colors 0 條。
本份：一條挖空遮罩（`tokens/rim.css`）、環寬／顏料／出現時多亮都是 token、`--rc-rim-alpha` 不在 `:root` 解析、宿主有框就宣告 `--rc-host-bw`、JS 只寫 aria、forced-colors 改宿主 outline。`QUOTA` 已登記（1/2）。
主張 21/21（`_rc-claims`，含「有環 vs 關環」逐點相減的像素主張）、負向控制見 `bundles/rim-cut/README.md`（`_rc-negctl`，scratch 副本、repo md5 前後相同）。細節 `systems/rim-cut/DESIGN.md`、G-232。
🔴 **待 Lonck 看圖決定收不收**（`bundles/rim-cut/assets/preview-ui-kit.png`、`preview-tiles-hover.png`、`preview-phone-390.png`；環是白色 5～15%，開 `examples/ui-kit.html` 比較看得清楚）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 環色是語意 token（按鈕變體各一組顏料）| 本份 4 組顏料全是白色透明度漸層、跟元件外觀綁，沒有語意 | sentry.io（TOKR 16：`.btn.secondary-dark::before`、`top-navigation` 各自一組，但首頁只 4 個環）⚠ 12-05 更正：TOKR 只代表環寬讀 `var(--b)`，顏料是寫死的 —— 語意在「變體成對」不在 token ✅ 12-05 已做 `sweep-rim` |
| 環會動（`@property` 註冊角度 ＋ conic-gradient 轉圈的「流光框」）| 本份的環是靜止漸層，只有 opacity 會變 | 未掃 —— `_mr-live` 加一欄「顏料含 conic 且有 animation」|
| `mask-composite` 的其他算子（intersect 雙向淡出、subtract 挖洞）當主角 | 本份只附帶一條 intersect | raycast `.visual`（已用）、cal／dub MC 有但非環（未細查）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` 只認 border 當可見邊界（KNOWN-ISSUES 12-04 OPEN）—— 卡片 0/12 是工具盲區；按鈕改透明 border 後 6/6
- verify 排版 3/4：button 7.7% —— 原站第一個 `<button>` 是 13px 命令列，本份 front matter 寫主按鈕 Download 14px（DESIGN.md 說明）
- `design.md lint` 0 errors／10 warnings（未被元件引用的色角色，同前幾份）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- 原站 `.surface` 的環只在 `[data-platform="macos"]`；Windows 版連玻璃底都拿掉 —— 本份不分平台（原因原站沒寫，不推測）
- `claude -p` 看圖一輪：原站 viewport 乾淨（底緣一條細線不確定是什麼）、版面沒壞、hover 那格看得出漸層環；手機 token 表擠成多行 → 加 `min-inline-size: 560px` 走橫向捲動；淡出那區後兩句幾乎看不清 —— 是 `.rc-fade` 的示範本身（`aria-hidden`），不改

---

## 2026-12-03：`gamut-graded` 第 2 份 `hex-floor`（planetscale.com）—— 分類滿額 2/2

補 gamut-lift 的空洞（12-02 第 2 份表第一列「實心色階也分級」）：原站三層 —— 色盤 `--color-<hue>-N`（hex）→ 色階別名 `--<hue>-N: var(--color-…)` → 角色；分級只在別名層、升級寫 oklch，灰 0/12、黃 0/11 不分級。
選站：`_gm2-live-2026-12-03.mjs`（複製 `_gm-live`，GVARS 分 a／s／o）40 站：planetscale FLIP 119、GVARS 24 全是實心；vercel 140 實心但網域已用、FLIP 被主題互換污染；nextjs／v0／clerk 宣告了頁上沒讀。
原站量測 `_ps-orig`：1 個 color-gamut、24 自訂、0 一般、**0 個 @supports**；24 個升級裡 4 個 sRGB 畫得出來（purple-700 ΔE 10.14）；**113 處繞過別名直接讀色盤、64 處因此拿不到升級**（h1 橘線與按鈕的橘在 P3 上不同）。
本份：色盤私有（角色／元件讀 `var(--color-` 0）、只收 20 個超出 sRGB 的升級、補 `@supports (color: oklch(0% 0 0))`、主按鈕字改近黑（原站白字 3.3）、淺色焦點 blue-600（原站 2.86）。
主張 19/19（`_hf-claims`）、負向控制 17/17（`_hf-negctl`；第一輪 13/16：兩個是主張的洞、一個植入字串沒打到 —— G-231）。細節 `bundles/hex-floor/README.md`、`systems/planetscale-gamut/DESIGN.md`、G-231。
🔴 **待 Lonck 看圖決定收不收**（`bundles/hex-floor/assets/preview-ui-kit.png`、`preview-light-1280.png`、`preview-phone-390.png`）。⚠ 截圖是 sRGB，看不到升級 —— 在 Mac／iPhone 開 `examples/ui-kit.html`。

### gamut-graded 滿額後，還沒做的方向

| 方向 | 為什麼還是空洞 | 候選 |
|---|---|---|
| `@supports (color: lab(…))` 漸進增強（Tailwind v4：hex 地板＋@supports 換 lab）| 兩份都是 `color-gamut` 分級（螢幕畫不畫得出）；這條分的是「瀏覽器認不認得」| tailwindcss.com（FLIP 0，量測器要換指標）|
| 條件是 `(dynamic-range: high) or (color-gamut: p3)` | 兩份都只有 color-gamut | open-props.style、linear.app |
| 色盤私有「機制化」| 本份靠紀律（主張 H3 數原始碼）；CSS 沒有私有變數 | `@property` 註冊型別？未查可行性 |

### 同晚發現但沒處理的（不中途換題）

- `_gm2-live` 的 FLIP 在 vercel.com 被「兩次掃描之間主題深淺互換」污染（DIFF 印出 82× 邊框 31→235），12-02 只記了「DOM 長度變了」那種；這種 DOM 長度不變 ⇒ 沒有 ⚠ —— 量測器應該在兩次掃描各印 body 底色
- `claude -p` 讀 viewport.png 說「Get in touch 是黑字」，computed.json 記的是 `rgb(255,255,255)`（白字）—— 兩者不符，**未查**是截圖時的狀態不同還是第二意見看錯（本份不受影響：字色是本份另外決定的）
- verify 「排版 4/4（1 項原站無對應樣本）」、`design.md lint` 11 warnings（未被元件引用的色角色，同 resend-gamut）

---

## 2026-12-02：`gamut-graded` 新分類 —— 第 1 份 `gamut-lift`（resend.com）已做，第 2 份要補什麼

12-01 配額全滿。11-30 缺口表剩的 🔴 早判過單站來源 ⇒ `bash scripts/_gap-2026-12-02.sh` 換一批沒量過的 30 列：`color-gamut`／`display-p3` b=6（snap-compass 5 附帶）／c=1,756；`font-palette` 0/72、`dynamic-range` 1/79 是 `all: unset` 展開的假命中（KNOWN-ISSUES 12-02 WATCH）。
`_gm-live-2026-12-02.mjs` 真瀏覽器 20 站（self-test 3/3，主指標 FLIP＝color-gamut srgb／p3 模擬下上色 computed 值不同的元素數）：resend.com 521（GATE 36、GVARS 432、GPROPS 0）、radix-ui.com/colors 1,460（網域已用）、open-props 124、nextjs 3；tailwind／shadcn／evilmartians 直接寫 oklch 不分級。
本份：`tokens/gamut.css` 由 `_gg-tokens` 從原站逐字抄（Radix 透明度階 8 組 × 淺深 × 兩色域，p3 宣告 168、每個都有同選擇器地板；Resend 自有 `--gray-*` 照原站只有 sRGB）；元件 0 個顏色字面值；角色 token 宣告在每個主題 class 上（孤島照樣分級）。
主張 16/16（`_gg-claims`，2 寬 × 2 主題 × 2 色域＋原始碼＋反事實 G7b：自訂屬性換成算不出來的值 ⇒ 父層繼承值、不是地板）、負向控制 14/14（`_gg-negctl`，scratch 副本、repo md5 前後相同；前兩輪 11/14、13/14 都是主張腳本的洞，G-230）。`QUOTA` 已登記（1/2）。細節 `bundles/gamut-lift/README.md`、`systems/resend-gamut/DESIGN.md`、G-230。
🔴 **待 Lonck 看圖決定收不收**（`bundles/gamut-lift/assets/preview-ui-kit.png`、`preview-light-1280.png`、`preview-phone-390.png`）。⚠ 截圖是 sRGB，看不到升級 —— 在 Mac／iPhone 開 `examples/ui-kit.html`，「One name, two gamuts」那區會寫拿到哪一組值。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 實心色階也分級（不只透明度階）| 本份 432／168 全是 `-aN`；原站沒用 Radix 實心階 | radix-ui.com/colors 本身（網域已用，要找用 Radix 實心階的產品站）|
| `@supports (color: lab(…))`／`oklch` 漸進增強（Tailwind v4 那條路：hex 地板 ＋ `@supports` 換 lab）| 本份是 `color-gamut` 分級；原站同一份 CSS 有 80 個 `@supports (color:lab(0% 0 0))` 是 Tailwind 的，本份沒收 | tailwindcss.com（FLIP 0：它分的是「瀏覽器認不認得 lab」不是「螢幕畫不畫得出」—— 量測器要換指標）|
| 條件是 `(dynamic-range: high) or (color-gamut: p3)` | 本份只有 color-gamut | open-props.style（FLIP 124，GVARS 只有 4，要看頁上讀的是什麼）|

### 同晚發現但沒處理的（不中途換題）

- 🟡 `_gap-*.sh` raw 模式數到 `all: unset` 展開（KNOWN-ISSUES 12-02 WATCH，建議修法寫在那）
- 🔴 `verify-forced-colors` 卡片選擇器（KNOWN-ISSUES 11-24 OPEN 補第 4 站）—— 本份沒改名繞過，`.gl-card` 本來就照原站不畫框
- verify 4/5：唯一紅＝互動位移，原站唯一 transform 在 `.fullHoverCard`（首頁 0 次），DESIGN.md 說明
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `_gm-live` 的 FLIP 會被「兩次掃描之間 DOM 變了」污染（evilmartians 294、railway 3,362 都印了 ⚠DOM長度變了）—— 量測器已印警告，沒修
- `claude -p` 看圖兩輪：①Hero 右側空、兩種 Get started、膠囊與分頁並存（原站就是，不改）、卡片標題不齊（改 subgrid）、色票換行、孤島在淺色無框、主題鈕字不變、手機頁首擠（改）、程式碼／表格手機被切（是橫向捲動，不改）；②色票面板的字在淺色頁是舊的（**真 bug**，改 MutationObserver ＋ G13）、說色塊也一樣（量了不一樣，不採納）、卡片內文比區塊標題多縮一層（照原站卡片內距，不改）

---

## 2026-12-01：`focal-framed` 第 2 份 `focus-step`（ashgrove.bdgr-demo.co.uk，Badger Commerce Atelier on Nova）—— 分類滿額 2/2

補 subject-hold 的空洞「焦點的表示法」與「背景圖的焦點」：焦點是兩個量化 class（`fs-fx-NN fs-fy-NN`，每軸 21 格、5% 一格，＝原站 `nova-focal-x/y-NN` 42 條），同一對變數餵 `<img>` 的 object-position 與背景圖的 background-position，讀取端 6 → 2；`@property inherits: false` 把原站文件的約定（class 放畫圖的元素上）改成機制；ui-kit 0 個 style 屬性（原站首頁 100 處）。
選站：BACKLOG 11-30 第 2 份表裡「background-image 的焦點」那列；Wonder（Nethype）的 `--image-object-position(-desktop)` 先查過 —— 5 個 demo 全是 50% 50%，且行動版靠另一張 `<img>` 換檔 ⇒ 不收。Badger 9 個 demo fetch：只有 ashgrove 有 `nova-focal-*`。
主張 19/19（`_fs-claims`，7 視窗 × 輪播 3 狀態，框尺寸與原站同視窗 ±2px、像素＋對照）、負向控制 12/12（`_fs-negctl`，scratch 副本、repo md5 前後相同、code_freeze_guard 全程未變）。細節 `bundles/focus-step/README.md`、`systems/ashgrove-focal/DESIGN.md`、G-229。
🔴 **待 Lonck 看圖決定收不收**（`bundles/focus-step/assets/preview-ui-kit.png`、`preview-phone-390.png`、`preview-hero-*.png`、`preview-carousel-*.png`）。

### focal-framed 滿額後，還沒做的方向

| 方向 | 為什麼還是空洞 | 候選 |
|---|---|---|
| 焦點跟著斷點換（窄層另一個焦點 ＝ `<picture>` art direction 的 CSS 版）| 兩份都是一張圖一個焦點；原站 ashgrove hero 在 390 寬（0.505:1）四個人只剩中間兩個 | Wonder 有 `--image-object-position` ＋ `-desktop` 兩個變數的架構，但 demo 值全 50% —— 若要做得自備示範值；或找 WordPress「Cover Responsive Focal」外掛的站 |
| 「把焦點置中」而不只是「保證在框內」（依框比例算 object-position）| 兩份都只保證那一點在框內，主體貼邊（G-229③）| insiteful.com.au 文章的 Liquid 算式；純 CSS 要 `round()`／container units，未查可行性 |
| 解析度選擇 `image-set()` | 仍 b=0 | codedex、standard-count |

### 同晚發現但沒處理的（不中途換題）

- `verify-forced-colors` 按鈕選擇器 `[class*="btn"]` 抓到排版容器 `div.fs-btn-row`（KNOWN-ISSUES 11-24 OPEN 補一筆）—— 本份改名繞過
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- 手機商品格同一列價格高低不一（標題換行數不同）—— 原站同樣；journal 已用 subgrid 對齊，商品格沒做
- `claude -p` 看圖三輪：①id 字樣像殘留 placeholder、頭太大被切、390 header 擠、標題四行、頁尾字標壓線 → 照改；②首屏底部接縫（示範照片的「地面」色帶）、手機輪播標題對比與箭頭位置、journal 日期不齊 → 照改；③剩下：頁尾大字標的降部被下方分隔列蓋住（原站 `.at-footer__big` line-height .72 同樣裁）、lookbook 標題壓在左側陪襯人形上 —— 未改，留給 Lonck 看圖
- 原站 h1 computed 700 但 Instrument Serif 只發 400 ⇒ 合成粗體；本份寫 400

---

## 2026-11-30：`focal-framed` 新分類 —— 第 1 份 `subject-hold`（theme-ritual-demo.myshopify.com，Shopify Horizon 家族）已做，第 2 份要補什麼

11-29 配額全滿。`bash scripts/_gap-2026-11-30.sh`（105 bundle／116 capture，40 列）：`object-position` b=6（只有 relay-passage／transit-sequence 附帶）／c=198、`image-set(` b=0／c=17、`caret-color` b=2／c=92、`tab-size` b=1／c=177。
媒體取景是 10-19 `_gap2` AB 組量過、從沒實測的那一組 ⇒ 開它。
`_fp-live-2026-11-30.mjs` 真瀏覽器 57 頁（self-test 3/3，主指標 DIST）：新聞 20 站 FOCAL 全 0（裁切在伺服器端 `<picture>`）、supabase／sanity DIST 1、Dawn DIST 2、**Horizon 家族每張圖 inline `--focal-point`＋`--ratio`** ← 選 Ritual。
主張 17/17（`_sh-claims`，7 種視窗 × 輪播每個狀態，含截圖像素與遠角對照）、負向控制 12/12（`_sh-negctl`，scratch 副本、repo md5 前後相同）。`QUOTA` 已登記（1/2）。細節 `bundles/subject-hold/README.md`、`systems/ritual-focal/DESIGN.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/subject-hold/assets/preview-ui-kit.png`、`preview-phone-390.png`、`preview-layered-1～3.png`；tally-column 以前那一串也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 焦點跟著斷點換（窄層另一個焦點 ＝ `<picture>` art direction 的 CSS 版）| 本份一張圖一個焦點，所有框共用 | 未掃 —— 找 `@media` 裡改 `--focal`／`object-position` 的站 |
| `background-image` 的焦點（`background-position: var(--focal)`）| 本份只收 `<img>`／`<video>`；原站 swatch 有一條 `var(--swatch-focal-point)` | 未掃 |
| 解析度選擇 `image-set()`（b=0／c=17：standard-count 12、codedex 5）| 本份不碰解析度 | cnn（已用過）、codedex |
| Horizon 其他預設（dwell、atelier 的 hero 各 1～2 個焦點）| 同一套系統，不算新空洞 | 不建議當第 2 份 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 `capture.mjs` 不認 app shell（KNOWN-ISSUES 11-30 OPEN）：full.png 只有一屏、lazy 圖不載、底色取樣錯 —— 本份用 `_rf-orig` 另捲容器
- `verify` 兩紅已在 DESIGN.md 說明：頁面底色（同上根因）、互動位移（原站唯一的 transform 在搜尋清除鈕）
- `verify-forced-colors` 卡片 0/12：抓到的是 `ul.sh-cards`／`li.sh-card`／`p.sh-card__price`（KNOWN-ISSUES 11-24 OPEN 同一個選擇器問題）；按鈕第一輪 0/9 → 加 1px 透明框 9/9
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p` 看圖三輪：①抓到 390 寬沒有選單入口、影片槽空洞、收起的面板像「底層露出」、L3 圓盤只有半顆（場景畫錯）→ 照改；②說 L3「上半被切掉」→ 量黃色像素外接框 198×198、整顆在，不採納（G-228⑤）；③剩下的意見未改：作用中那張沒有「01」編號、影片槽右欄文字只佔 39% 高、手機版 `code` 片段在 token 中間換行 —— 屬排版偏好，留給 Lonck 看圖時決定

## 2026-11-27：`count-adaptive` 新分類 —— 第 1 份 `quorum-grid`（www.ikea.com/us/en/）已做，第 2 份要補什麼

11-26 配額全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，11-03 確認刻意不入）。`bash scripts/_gap-2026-11-27.sh` 把 11-25 DM 組（`:only-child` b=2／c=292）拆成數量查詢各寫法 DO～DT：
`:nth-last-child(` b=0／c=172、`:nth-last-child(n+K)` 0／26、`:first-child:nth-last-child(` 0／20 ← 開它。`:has(:nth-child` b=3／c=177、`:nth-child(-n+K)` b=4／c=238 標「不是缺口」（門檻 b≤2），但量差仍是 40～60 倍。
`_qq-live-2026-11-27.mjs` 真瀏覽器 70 站（self-test 2/2，主指標 DISC）：IKEA us DISC 4（bento 依 2～5 張換模板）、cnn DISC 5、mantine 1（只換 cursor）、其餘 SITES 0。
主張 21/21（`_qg-claims`）、負向控制 18/18（`_qg-negctl`，植入在 scratch 副本、repo 受測檔 md5 前後相同）。`QUOTA` 已登記（1/2）。細節 `bundles/quorum-grid/README.md`、`systems/bento-count/DESIGN.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/quorum-grid/assets/preview-ui-kit.png`、`preview-phone-390.png`；headroom-rung、pin-yield、turn-signal、edge-swap、tucked-label、unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 「至少 N 個」換排法（`:nth-last-child(n+K)` ＋ `~ *`，Every Layout Switcher 型：超過 K 個就全部改直排）| 本份主角是「剛好 N 個」的模板表；至少型只用在麵包屑收合 | todoist（既有 capture，`.switcher--limit-N` 12 條，live 首頁 0 用）—— 要另找；cnn `container_standard__field-links:has(> …:nth-of-type(2))` 換欄（DISC 5，未細查）|
| 數量決定字級／密度（項目越多字越小、間距越緊）| 本份只換位置與比例 | 未掃 |
| 表單／選單裡的數量（只有一個選項就不顯示下拉、radio 只有一個就藏）| 本份全是展示型元件 | IKEA `.hnf-menu__promotion:last-child:not(:only-child)`（選單促銷，本份沒收）|

### 同晚發現但沒處理的（不中途換題）

- 🟡 `_qq-live` 的 0 有三種：跨網域 blocked（stripe／substack／booking／carbon／polaris）、RULES=0 且 blocked=0（hm／zara／nytimes／economist —— 疑似反爬蟲頁沒載入，未查）、真的沒有（KNOWN-ISSUES 11-27 WATCH）
- 原站 ikea.com/gb/en 同一套樣式 DISC 0：那頁三個 bento 張數相同 ⇒ DISC 量的是「這一頁」不是樣式表，選站時同站要多量幾頁
- 原站寬層 3 張高 1164、1 張 1568（比其他張數高 50%／100%）—— 原站自己的不一致，本份已改，原站行為只記錄
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `claude -p` 看圖三輪正常（不帶 `--model`）

---

## 2026-11-29：`count-adaptive` 第 2 份 `tally-column`（www.cnn.com `.container_standard`）已做 —— 配額又全滿

補的是上表第一列「至少 N 個」：門檻 `:has(> :nth-child(2))`、`(3)` 由小到大疊；最後一列用 `:last-child:nth-child(2n)`（原站同一條）、`3n`、`3n + 4` 補滿；跨出去的那幾則用 subgrid 接外層格線。
原站寬層 3 則以上全部疊在 442px 文字欄（W=1200 時 7 則高 2219、圖下方空白）⇒ 本份加「至少 3 則」那一級。
主張 78/78（`_tc-claims`）、負向控制 18/18（`_tc-negctl`，scratch 副本、repo md5 前後相同）。`QUOTA` 2/2。細節 `bundles/tally-column/README.md`、`systems/standard-count/DESIGN.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/tally-column/assets/preview-ui-kit.png`；quorum-grid 以前那一串也還在等）。

### 下一晚（G-19：配額全滿 ⇒ 缺口要重新定義成「缺席的設計語言」）

`node scripts/status.mjs --quota` 03:4x 已無缺口。上表剩下兩列（「數量決定字級／密度」「表單／選單裡的數量」）是 count-adaptive 的延伸，不是新分類 —— 下一晚先跑 `_gap-*.sh` 找新的缺席維度，不要再往 count-adaptive 塞第 3 份。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify.mjs` 永遠 exit 0（KNOWN-ISSUES 11-29 OPEN）—— 判 verify 結果只能讀輸出文字
- verify 探針頁沒有角標槽位 ⇒ box-shadow 紅（KNOWN-ISSUES 11-19 OPEN 第 2 站）
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- `check-bundles` 全庫：`paint-budget` 仍缺預覽圖＋`bundle.js` 頂層碰 `document`（10-21 已記）
- `claude -p` 看圖三輪正常（不帶 `--model`）

## 2026-11-26：`height-gated` 2/2 滿額 —— 第 2 份 `headroom-rung`（patternfly.org page react-demo「Sticky section breadcrumb (with breakpoints)」）

補 11-25 第 2 份表第一列 🔴「高度斷點做成設計系統 token＋修飾類」。11-25 卡在 patternfly 首頁與 html-demos 兩頁 SITES=0；讀 `/components/page/react-demos` 的 HTML 找到全頁 demo，`_hq-live` 量到 SITES 2／FLIPS 1（breadcrumb `pf-m-sticky-top-on-md-height` @ `(min-height: 40rem)`）。⚠ 頁上只有 1 個實例（G-20 型），收它的理由是識別度在系統（5 層尺標＋4 種修飾類），README 寫明。
本份：高度尺標 sm 0／md 40rem／lg 48rem／xl 60rem／2xl 80rem；每層一條 @media 只換 `:root` 的 4 個開關 token；修飾類 18 條、元件都沒有 @media；陰影／內距／z-index ＝數值 × `--hd-room`；中介 token `@property` 不繼承；JS 0 處讀高度（原站 React 另用 resize observer 寫 `pf-m-height-breakpoint-*`，樣式表 0 條規則吃它）。
原站實測 `_rr-orig`（12 視窗，self-test 1/1）；主張 15/15（`_hd-claims`，H14 逐點對照原站釘不釘＋捲動容器高）、負向控制 20/20（`_hd-negctl`，植入在 scratch 副本、repo 受測檔 md5 前後相同）。`status.mjs` 的 height-gated desc 改寫成兩份都成立的版本（地板放棄 or 尺標獲得）。細節 `bundles/headroom-rung/README.md`、`systems/room-rung/DESIGN.md`。
🔴 **配額全滿**（height-gated 2/2）。下一晚要開新分類 ⇒ 先跑缺席維度量測（11-25 同晚量到沒開的：`::picker(`／`base-select` b=0／c=13（2 站）、`:only-child` b=2／c=281、`line-through` b=1／c=101）。
🔴 **待 Lonck 看圖決定收不收**（`bundles/headroom-rung/assets/preview-tall-400.png`、`preview-mid-0.png`、`preview-short-400.png`、`preview-phone-nav.png` —— 視窗內截圖；`preview-ui-kit.png` 是整頁截圖看不出釘住行為；pin-yield、turn-signal、edge-swap、tucked-label、unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 11-25 第 2 份表沒補到的

- 「寬×高」視窗類別換 `:root` 尺寸 token（apple 首頁 `largetall`）、矮視窗壓縮而非放棄（neumorphism.io）、modal／sheet 的 `max-block-size` 與內捲（PF chatbot 有 `@media screen and (max-height: 518px) { overflow: auto }`，本頁沒有 chatbot）

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` `[class*="card"]` 抓 BEM 子元素第 8 站（`div.hd-card__body` ×6；真卡片 `article.hd-card` 6/6 有邊界）—— KNOWN-ISSUES 11-24 OPEN
- `status.mjs` 報 `rhds-links ↔ room-rung` 色票重疊 100%：兩份都是 Red Hat 淺色（#151515／#0066CC；dash-inline 與本份），維度不同（底線線型 vs 視窗高度）—— 預期內
- patternfly.org html-demos 版同名頁 `_hq-live` RULES=0（載不到樣式），原因未查
- 原站暗色（`.pf-v6-theme-dark`，head 內聯 script 依 localStorage／prefers-color-scheme 加 class）沒做；probe-theme 判單一主題（class 型暗色，同 KNOWN-ISSUES 11-22）
- `date-guard` 擋了一次 DESIGN.md 寫入（距 03:12 的 `date` 24 分鐘）；跑完 `date` 再寫就過
- Python heredoc 含中文時一次報「Non-UTF-8 code」（locale `LC_CTYPE=C.UTF-8`、`LANG` 空）—— 改寫成 scratch 裡的 .py 檔加 coding 宣告就過；跟本 repo 無關，只記現象

## 2026-11-25：`height-gated` 新分類 —— 第 1 份 `pin-yield`（apple.com/apple-vision-pro）已做，第 2 份要補什麼

11-24 配額全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，11-03 確認刻意不入）。`bash scripts/_gap-2026-11-25.sh` 新開 DE～DN 十組：
`@media` 高度查詢 b=0／c=257（flip-axis 84、airbnb 39、patternfly 30、retool 19…多站）← 開它。同晚量到沒開的：`::picker(`／`base-select` b=0／c=13（2 站）、`:only-child` b=2／c=281、`line-through` b=1／c=101（dropbox 28）。
`_hq-live-2026-11-25.mjs` 真瀏覽器 40 站（self-test 2/2）：頁上真的有「TALL／SHORT 會分支」的只有 apple AVP、apple 首頁、neumorphism.io、vercel（1 條）。⚠ 5 站樣式表 blocked，那些 0 不是沒有（KNOWN-ISSUES 11-25 WATCH）。
主張 16/16（`_py-claims`）、負向控制 22/22（`_py-negctl`，植入在 scratch 副本、repo 受測檔 md5 前後相同）。`QUOTA` 已登記（1/2）。細節 `bundles/pin-yield/README.md`、`systems/short-fold/DESIGN.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/pin-yield/assets/preview-tall-0.png`／`preview-tall-450.png`／`preview-short-0.png`／`preview-short-450.png` —— 四張是視窗內截圖，`preview-ui-kit.png` 整頁截圖看不出釘住行為；turn-signal、edge-swap、tucked-label、unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 高度斷點做成設計系統 token＋修飾類（`pf-m-sticky-top-on-{sm…2xl}-height`、`pf-m-hidden-on-*-height`，斷點 `--pf-t--global--breakpoint--height--sm…2xl`）| 本份是單一頁面的地板，不是一組可重用的高度斷點 | patternfly.org —— ⚠ 首頁與 page html-demos 兩頁都 0 用（`_hq-live` SITES=0），要先找真的掛了修飾類的頁（React demos、PatternFly 產品如 OpenShift console）|
| 「寬×高」視窗類別換 :root 尺寸 token（apple 首頁 `largetall`／`mediumtall`：`--hero-content-height` 692／650、tile padding）| 本份只有「放棄／不放棄」兩態，沒有「高就給更多」| apple.com 首頁（SITES 4，TALL 10 元素）—— ⚠ 566 條 `*-tall-*` 格線工具類頁上 0 用 |
| 矮視窗**壓縮**而非放棄（標題字級、區塊間距隨高度遞減）| 本份壓縮只有手機直向兩個間距 | neumorphism.io（SITES 14，SHORT 10 元素）—— ⚠ 已是 `neumorphism` 分類來源，同站第二用途要寫清楚分工 |
| modal／sheet 的 `max-block-size` 與內捲（矮視窗對話框）| 本份沒有浮層 | 未量 |

### 同晚發現但沒處理的（不中途換題）

- 🟡 shoot-bundle 整頁截圖看不出 sticky 行為（KNOWN-ISSUES 11-25 WATCH）—— 本份用 `_py-kit` 補拍四張
- 🟡 CDP `mobile: true` 下 innerWidth 會長大（KNOWN-ISSUES 11-25 WATCH）；probe-responsive 用 clientWidth，已查不中
- capture 的第三方排除仍不認 Apple 地區橫幅（KNOWN-ISSUES 11-23 OPEN）—— 本份 draft 按鈕前兩名又是「台灣」「繼續」
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
- retool.com：capture 有 19 條高度規則、今天 live 0 —— 改版或跨網域，**未查**
- 原站 1024×681～725 構圖塞得下也放棄釘住（門檻共用 725）—— 本份已拆，原站行為只記錄
- `status.mjs` 報 `flip-axis ↔ short-fold` 色票重疊 67%：兩份都是 Apple 淺色（edge-swap／pin-yield），維度不同（方向鏡像 vs 視窗高度）—— 預期內，不是重複收錄

## 2026-11-24：`direction-mirrored` 2/2 滿額 —— 第 2 份 `turn-signal`（careem.com/ar-AE ＋ /rides/）

補 11-23 第 2 份表的第 4 列「`:dir()` 偽類取代屬性選擇器」。11-23 候選表把 careem 判「量太小」，那是 fetch 只數了手寫規則（G-223①）。
本份：方向分支只用 `:dir(rtl)`、整份 0 條 `[dir]`；每條分支只換元件 token（遮罩角度 90↔270、箭頭 ±1、clip-path 多邊形 X × ±1、推廣卡漸層角度與光暈 X）。修掉原站兩個破口：Tailwind `rtl:` 的 `[dir=rtl] *` 在孤島裡翻箭頭（T5）、/rides/ 箭頭面板物理內距讓 RTL 尖端側只剩 44px。
主張 18/18（`_tsg-claims`）、負向控制 24/24（`_tsg-negctl`，code_freeze_guard 包著，跑的期間沒寫 repo）。`status.mjs` 的 direction-mirrored desc 改寫成兩份都成立的版本。細節 `bundles/turn-signal/README.md`。
第 2 份表沒補到的：伺服器端翻檔（CSSJanus／RTLCSS 的 `@noflip`）、希伯來文、**數字／符號的 bidi 隔離**（careem 也沒有 `<bdi>`；本份只記錄「+50 加號在右、%99 百分號在左」，沒判對錯 —— 需要母語讀者）。
🔴 **配額全滿**（direction-mirrored 2/2）。下一晚要開新分類 ⇒ 先跑缺席維度量測。
🔴 **待 Lonck 看圖決定收不收**（`bundles/turn-signal/assets/preview-ui-kit.png`；edge-swap、tucked-label、unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `verify-forced-colors` 的 `[class*="card"]` 抓 BEM 子元素（KNOWN-ISSUES 11-24）
- 🟡 `_rtl-live` 的 BIDI 欄是 UA 預設值（KNOWN-ISSUES 11-24 WATCH）
- `verify.mjs` box-shadow 假紅又一次（KNOWN-ISSUES 10-14 OPEN，Tailwind 全透明 ring 佔位）
- 原站推廣卡 en 頁用同一組 120deg ＋ `at 88% 10%`，亮角落在起點、正好在白字後面 —— 沒量對比
- `date-guard` 擋了三次寫入（patch 一次、scratch 草稿兩次），都是距上次單獨 `date` 十幾到二十幾分鐘；跑完 `date` 再寫就過

## 2026-11-23：`direction-mirrored` 新分類 —— 第 1 份 `edge-swap`（apple.com/ae-ar）已做，第 2 份要補什麼

11-22 配額全滿 ⇒ 重開 10-19「X 書寫方向鏡像」。當時卡住的原因是**候選腳本本身**：`_cand-mirror` 以 `[dir]` 選擇器數計分，寫兩遍的站分最高（AGENT-LESSONS G-222）。
本輪 `_cand-rtl-2026-11-23.mjs`（fetch 20 站）改量邏輯屬性比例與分支內容，`_rtl-live-2026-11-23.mjs`（真瀏覽器 8 站，self-test 2/2）量方向 token：只有 apple ae-ar／il 有（TOK 13／12）。
原站實測 `_fa-orig`；主張 15/15（`_es-claims`）、負向控制 22/22（`_es-negctl`，code_freeze_guard 包著）。`QUOTA` 已登記（1/2）。細節 `bundles/edge-swap/README.md`、`systems/flip-axis/DESIGN.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/edge-swap/assets/preview-ui-kit.png`；tucked-label、unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 數字／型號／電話在 RTL 句子裡的 bidi 隔離（`<bdi>`、`unicode-bidi: isolate`、`dir="ltr"` 片段）| apple 首頁 0 實例（`.icon-wrapper` bidi-override 規則在、頁上 0）| aljazeera（bdi 48、html dir=ltr 11 —— 但版面是寫兩遍，只看 bidi 那部分）、fa.wikipedia（bdi 117）、arabic.cnn（footer `unicode-bidi: plaintext`）|
| 翻面在伺服器端／建置期（CSSJanus、RTLCSS 產出 `.rtl.css`）| 本份是執行期 token | ar／fa.wikipedia（ResourceLoader 依 dir 出翻好的樣式表）、getbootstrap.com RTL 範例（`bootstrap.rtl.css`）—— 價值在「哪些要 `/* @noflip */`」|
| 希伯來文（RTL 但不是連寫字）| 本份 letter-spacing 歸 0 是阿拉伯文的規則 | apple.com/il（同一套 token，TOK 12）、haaretz（邏輯比例 .89，但 atomic hash）|
| `:dir()` 偽類取代屬性選擇器 | 本份 token 掛 `[dir]` | careem（`:dir(rtl)` 漸層角度，量小）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 capture 的第三方排除不認 Apple 地區選擇橫幅（KNOWN-ISSUES 11-23）
- 原站漏網：`.media-gallery-bg-music { margin-left: 19px; box-shadow … 3px … }` 沒有 `[dir]` 覆寫（只查樣式表、沒量畫面）
- 看圖第二版剩：MacBook Air 副標偏約 30px、兩欄基線差約 3px（未修）
- `date-guard`（Hermes plugin）擋了兩次含日期的寫入：第一次在 03:00 的 `date; cd …` 複合指令之後、第二次距上次單獨 `date` 22 分鐘；判定條件（認不認複合指令、有沒有時效）沒查，與本 repo 無關，只記現象

## 2026-11-22：`visually-hidden` 2/2 滿額 —— 第 2 份 `tucked-label`（Wikipedia Typography，Vector 2022＋Codex）

補 11-21 第 2 份表的第一列 🔴「圖示按鈕的名稱」：`_vh-live` 6 站（Wikipedia btn 5、gov.uk 首頁 btn 3 但跟第 1 份同一套、github btn 0、guardian 1、bbc clip 0、Codex 示範頁載入失敗）。
本份：名字寫在按鈕裡（第二個 span），父層 `.tl-btn--icon-only` ＋ `> span + span` 決定藏不藏；原站同一個 mixin 被三份樣式表展開成 3 種簽名 → 本份併成一條規則一串選擇器。
主張 16/16（`_tl-claims`）、負向控制 20/20（`_tl-negctl`，code_freeze_guard 包著 —— ⚠ 但 guard 對未追蹤目錄失明，見 KNOWN-ISSUES 11-22）。`status.mjs` 的 visually-hidden desc 改寫成兩份都成立的版本（原本「全部 !important、clip-path、nowrap」是第 1 份的做法）。細節 `bundles/tucked-label/README.md`。
第 2 份表沒補到的兩列：還原方式「浮出來」（原站 skip link 也是在文件流裡推開，跟第 1 份同一類）、table caption／live region 播報型。
🔴 **配額全滿**（visually-hidden 2/2）。下一晚要開新分類 ⇒ 先跑缺席維度量測（11-21 同晚量到沒開的：`grid-auto-flow: dense` b=1／c=45 radix 為主、`:any-link` b=0／c=83 radix 單站）。
🔴 **待 Lonck 看圖決定收不收**（`bundles/tucked-label/assets/preview-ui-kit.png`；unseen-cue、tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `code_freeze_guard` 看不見未追蹤目錄與已修改檔的再次修改（KNOWN-ISSUES 11-22，有最小重現）
- 🟡 `probe-theme` 的 `vars` 不看規則有沒有套用 ⇒ Wikipedia 的 vars 是 night 值、class 型暗色判不出（KNOWN-ISSUES 11-22）
- 🟡 `sampleHealth` 把 `a.external` 算按鈕（KNOWN-ISSUES 11-22）
- 我的主張門檻第一版又寫成「≥ 某個猜的整數」（T1 ≥12、T2／T3 ≥8，實數 9／6／6）—— G-219④ 才寫過（AGENT-LESSONS G-221）
- 例頁「拿掉修飾類」最右一組與 X 光區右上角偏擠（Claude 看圖意見），沒改

## 2026-11-21：`visually-hidden` 新分類 —— 第 1 份 `unseen-cue`（GOV.UK Design System styles/layout）已做，第 2 份要補什麼

11-20 underline-coded 補滿後配額全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，11-03 確認刻意不入）。`bash scripts/_gap-2026-11-21.sh` 新開 CU～DD 十組：
`clip: rect(` b=1／c=270（多站分散）；另 `grid-auto-flow: dense` b=1／c=45（radix 18 為主）、`:any-link` b=0／c=83（radix 42 單站撐起）沒開。
`_vh-live-2026-11-21.mjs` 真瀏覽器 30 站（self-test 第一輪 REVEAL=0/2 是 headless 沒焦點，G-220③）：GOV.UK DS VH=21／clip 20／nowrap 20／聚焦還原 1/1 ← 選它。
主張 17/17（`_uc-claims`）、負向控制 20/20（`_uc-negctl`，code_freeze_guard 包著）。`QUOTA` 已登記（1/2）。細節 `bundles/unseen-cue/README.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/unseen-cue/assets/preview-ui-kit.png`；tint-inline、dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 圖示按鈕的名稱（btn 角色）| 本份沒有 icon-only 按鈕 | Wikipedia（btn 5：`cdx-button--icon-only span + span`）、gov.uk 首頁（btn 3「Search GOV.UK」）、guardian「Show more」 |
| 還原方式不同：浮出來而非在文件流展開 | 本份 skip link 推開整頁 | primer／github（`a.px-2` 聚焦 114×69 @0,0）、bbc（142×38 @104,14）、dads（111×37 @6,6）—— 先量是不是 absolute 浮層 |
| 舊寫法 `clip: rect(1px…)`＋離屏混用、或只有 clip 沒有 nowrap | 本份是乾淨的單一簽名 | Wikipedia（clip 19／nowrap 8／離屏 10）、apple（nowrap 0）—— 若選它，價值在「同一頁兩種寫法各用在哪」，不是當範本 |
| table caption／live region 播報型 | 本份 live 只有複製鈕 | USWDS（`usa-sr-only` live「The table named…」）、oatly（「14 items loaded」）|

### 同晚發現但沒處理的（不中途換題）

- 🟡 Chrome 無障礙名稱自己補空白 ⇒ pseudo 空白那條本機量不到（KNOWN-ISSUES 11-21 WATCH）
- 🟡 `_vh-live` 把 SVG `<title>`／`<noscript>` 算進 VH（KNOWN-ISSUES 11-21）
- extract 把收合 tab 裡的程式碼算進主字型與文字色（monospace 458 次、語法高亮色排前三）—— 跟 10-20「底色 fallback」同族（量到看不見的東西），未開 issue
- `claude -p` 兩件事（互不相干）：① 帶 `--model claude-opus-5-5` 時 CLI 2.1.278 印「isn't described by this version's model catalog」警告（11-05 記的「需要升級」仍未處理）② `--allowedTools Read "<prompt>"` 這種空格寫法，prompt 被當成第二個工具名吃掉 ⇒ `Input must be provided`；寫成 `--allowedTools=Read` 放在 prompt 後面就正常
- 原站 `.\:focus` polyfill class、搜尋自動完成的 inline-style 隱藏 live region 沒收

## 2026-11-20：`underline-coded` 2/2 滿額 —— 第 2 份 `tint-inline`（blog.master.dev 文章頁）

補 11-19 第三列「底線色走 color-mix(currentColor) 而非獨立灰」。`node scripts/_ulcol-live-2026-11-20.mjs --self-test` 真瀏覽器 30 站：只有 blog.master.dev 有大量頁面實例（28 顆 alpha .45、23 顆同字色 RGB）；kottke／lea.verou 只在樣式表。
第一列（多種線型各有角色）`_deco-live` 再量 28 個網址：**仍只有 `abbr` dotted**，沒有可收的來源。
本份：底線 = `color-mix(in oklch, currentColor 45%, transparent)`、hover 顏色從字移到線（字退回正文色、底線實心 2px）、純 em 偏移、致謝角色借品牌色。主張 15/15（`_ti-claims`）、負向控制見 README（`_ti-negctl`，code_freeze_guard 包著）。細節 `bundles/tint-inline/README.md`。
🔴 **配額全滿**（underline-coded 2/2）。下一晚要開新分類 ⇒ 先跑 G-19／G-25 缺席維度量測（11-19 同晚量到沒開的：font-variant-emoji b=0／c=54 但 oatly 單站、`:fullscreen`／`:modal` b=0／c=46、zoom b=0／c=18）。
🔴 **待 Lonck 看圖決定收不收**（`bundles/tint-inline/assets/preview-ui-kit.png`；dash-inline、scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。

### 同晚發現但沒處理的（不中途換題）

- 🔴 probe-theme oklch 盲區已修，但 8 份 capture 對應的 bundle 有沒有漏暗色**未查**（KNOWN-ISSUES 11-20）；`capture.mjs`／`extract.mjs` 的 hex／lum 是否同病未查
- verify-forced-colors `[class*="card"]` 子字串第六站（`ti-cards`／`ti-card__title`／`ti-card__link`／`ti-card__meta` 7 個；真卡片 2/2 有邊界）；按鈕選擇器不認 `.ti-button`（0/0）
- forced-colors 下 `getComputedStyle().textDecorationColor` 仍回作者色（`_md-orig` 原站 forced 那輪），本份 T14 截圖的底線卻是 LinkText 0/0/159 —— computed 與畫面不一致（同 11-07「computed stroke 說謊」形狀）；原站 forced 畫面沒截圖驗
- 原站 3 組 @keyframes（`.sale-button` 光澤、`.single-featured-image` 捲動縮小、`.dollar-amount` 逐位進場）沒收
- device-rule／scale-seam 預覽圖的 claude -p 補看仍沒做

## 2026-11-19：`underline-coded` 新分類 —— 第 1 份 `dash-inline`（ux.redhat.com links 規範頁）已做，第 2 份要補什麼

11-18 之後配額全滿（未定義分類只有 unclassified／neobrutalism／framer-agency，後兩者 11-03 確認刻意不入）。`bash scripts/_gap-2026-11-19.sh` 新開 CM～CT 八組＋重跑 CG／CL：
`text-decoration 非 solid 線型` b=2／c=111（多站分散）。`_deco-live-2026-11-19.mjs` 真瀏覽器 26 站：只有 Red Hat 系把非 solid 底線當規則用（ux 15/15、topics 28/29、blog 23/24 dashed）。
主張 14/14（`_di-claims`）、負向控制 23/23（`_di-negctl`，code_freeze_guard 包著）。`QUOTA` 已登記（1/2）。細節 `bundles/dash-inline/README.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/dash-inline/assets/preview-ui-kit.png`；scale-seam、device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。`claude -p` 讀圖今晚恢復（KNOWN-ISSUES 11-18 更新）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 多種線型各有角色（dotted／wavy／double）| 本份只有 dashed | supabase `.ch-code-link` dotted、VA `.status-label` dotted、Wikipedia `a.new` wavy —— 先 `_deco-live` 量頁面實例 |
| hover 改變線型 | 本份 hover 線型不變 | monocle 樣式表 6 條 `:hover{style:dashed}`，首頁 0 元素 ⇒ 量內頁 |
| 底線色用 `color-mix(currentColor …)` 而非獨立灰 | 本份獨立 token | 未量 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 verify 探針頁沒有 kbd 槽位 ⇒ 原站陰影只長在非槽位元件時特徵 CSS 必紅（KNOWN-ISSUES 11-19 OPEN）
- `--force-prefers-color-scheme=light` 旗標下 light-dark() 仍解析成深色（KNOWN-ISSUES 11-19 WATCH，未證實是旗標被忽略）
- 16px 虛線在 1 倍螢幕「讀起來近乎連續」（claude -p 看圖；C5 像素確實 25 段）—— 原站取捨，README「沒做／沒量的」
- verify-forced-colors `[class*="card"]` 子字串第五站（`di-card__title` ×3；KNOWN-ISSUES 10-16）
- 同晚量到沒開的缺口：font-variant-emoji b=0／c=54（oatly 單站 48）、`:fullscreen`／`:modal` b=0／c=46（aeon 23）、zoom b=0／c=18
- device-rule／scale-seam 預覽圖的 claude -p 補看還沒做

## 2026-11-18：`device-hairline` 2/2 滿額 —— 第 2 份 `scale-seam`（TDesign Mobile 表單頁）

補 11-17 第一列「舊式偽元素 hack」與第二列「淺色預設」。`_ss-orig`（啟動旗標 DPR）：原站 `scaleY(.5)` 寫死＋中心原點 ⇒ DPR1 1 排半深（243）、🔴 DPR2 2 排各半深、DPR3 1.5 排 —— 沒有一種是 1 排全深。
本份：縮放係數 token（1／.5／1/3）＋原點釘邊＋縮排＋環（放大 1/scale 再縮回）。主張 25/25（`_ss-claims`）、負向控制 17/17（`_ss-negctl`，code_freeze_guard 包著）。細節 `bundles/scale-seam/README.md`。
🔴 **配額全滿**（device-hairline 2/2）。下一晚要開新分類 ⇒ 先跑 G-19／G-25 缺席維度量測。
🔴 **待 Lonck 看圖決定收不收**（`bundles/scale-seam/assets/preview-ui-kit.png`；device-rule、seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。⚠ `claude -p` OAuth 連兩晚過期（KNOWN-ISSUES 11-18）。

### 同晚發現但沒處理的（不中途換題）

- 原站寫偽元素 hack 的歷史理由（哪些瀏覽器不畫 < 1px border）仍沒查；Safari／Firefox 仍沒量
- `data-ring` 圓角的 `/ scale` 沒有像素主張
- 原站 outline 按鈕用 `200% 盒 ＋ 2px × .5` 畫 1 CSS px 圓角框（不是髮絲線）—— 為什麼不直接 1px border，未查
- `--td-shadow-inset-top: inset 0 .5px 0`（box-shadow 型髮絲線 token）本份不收

## 2026-11-17：`device-hairline` 新分類 —— 第 1 份 `device-rule`（linear.app）已做，第 2 份要補什麼

11-16 glyph-stroked 補滿後配額全滿。照 11-14 列的候選：`0.5px 邊框` b=0／c=62、`@media resolution` b=0／c=93（`_gap-2026-11-13.sh` CE 組 11-17 重跑）。
`_hair-live-2026-11-17.mjs`（🔴 Chrome 啟動旗標 DPR2；CDP emulation 版全部 HIT 0，KNOWN-ISSUES 11-17）：linear 75、clerk 4、raycast 3、glyphs 1、weui 23（scaleY hack）。
主張 28/28（`_dr-claims`，1／2／3 倍各開一次 Chrome）、負向控制 17/17（`_dr-negctl`，code_freeze_guard 包著）。`QUOTA` 已登記（1/2）。細節 `bundles/device-rule/README.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/device-rule/assets/preview-ui-kit.png`；seam-rank、flyover-tier、sticker-halo、hairline-mark 也還在等）。⚠ 本晚 `claude -p` OAuth 過期，**沒有任何看圖的第二意見**。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 舊式偽元素 hack：`::after` 200% 寬高 ＋ `transform: scale(.5)` | 本份是 token；hack 為什麼存在（哪個瀏覽器不畫 .5px）**未查**| weui.io SCL=23（`a::before matrix(1,0,0,.5)`）、Vant `.van-hairline--*` 要量 |
| 淺色預設的髮絲線系統 | 本份原站預設深色 | mobile.ant.design 有 `var(--adm-card-header-border-width, .5px)` 但文件頁 HIT 0 —— 要量 demo iframe 內 |
| 0.55px／0.33px 這類非 .5 的值（iOS 風）| 本份只有 1／.5／.333 | Ionic iOS mode `--border-width: 0 0 0.55px`（未量）|

### 同晚發現但沒處理的（不中途換題）

- 🔴 `capture.mjs` 走 CDP emulation ⇒ 全庫 computed／mobile.png 的 < 1px 邊框都是 1px（KNOWN-ISSUES 11-17 OPEN）
- `verify-forced-colors` `[class*="card"]` 子字串又一站（`dr-card__title`／`dr-card__text`）：工具自己量到 4/12 有邊界（＝真卡片數，未逐一對）；`_dr-claims` ⑧ 只實測深色第一張
- probe-all RWD 第一輪 exit 1 無訊息（KNOWN-ISSUES 11-17 WATCH）
- 只量了 Chrome 157；Safari／Firefox 怎麼畫 < 1 裝置像素邊框沒量（`safaridriver` 在 `/System/Cryptexes/App/usr/bin/`；要不要先 `safaridriver --enable`、能不能無頭跑，未試）

## 2026-11-15：`glyph-stroked` 新分類 —— 第 1 份 `sticker-halo`（charm.land）已做，第 2 份要補什麼

11-14 之後配額全滿。照 11-14 列的「最該先評估」：`-webkit-text-stroke` b=0／c=106（10-29 被 grep 選項 bug 錯關）。
`node scripts/_stroke-live-2026-11-15.mjs` 真瀏覽器 42 站：c=106 多為 `all: unset` 展開的 reset；可見元素真的有描邊的第一方只有 charm.land 14 個（膨膨字）、astro 1 個（6% 透明裝飾）。
主張 8/8（`_sh-claims`）、負向控制 14/14（`_sh-negctl`，code_freeze_guard 包著）。`QUOTA` 已登記（1/2）。細節 `bundles/sticker-halo/README.md`。
🔴 **待 Lonck 看圖決定收不收**（`bundles/sticker-halo/assets/preview-ui-kit.png`；seam-rank、flyover-tier 也還在等）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 `paint-order: stroke fill` 單元素外描邊 | 本份用兩層疊法 | 42 站 PO=0；要再掃（遊戲／運動／潮牌類）|
| 空心字（fill transparent ＋ 細描邊）| 本份是實心光暈 | astro 只有 1 個裝飾，太薄 |
| 描邊寬／色走 CSS 變數 | 本份原站是字面 rem | vercel、theverge 有規則但首頁 0 元素 —— 要量內頁 |

### 同晚發現但沒處理的（不中途換題）

- 🔴 audit-render 不看偽元素（KNOWN-ISSUES 11-15 OPEN）
- 🔴 `_pb-claims-2026-10-09.mjs` clip 沒加 scrollY，未驗證有沒有量錯（KNOWN-ISSUES 11-15 OPEN；G-214）
- verify-forced-colors `[class*="card"]` 子字串誤判第四站（`sh-card__art`）—— 用 `_sh-forced`（只留最外層）量，3/3 有邊界
- `_gap-*.sh` 的 `row()` 仍沒修（KNOWN-ISSUES 11-13 OPEN）：`-webkit-font-smoothing`／`-webkit-box-orient` 同樣被錯量過，不是缺口但數字錯

## 2026-11-14：`stacking-ordered` 第 2 份 `flyover-tier`（saltdesignsystem.com）已做 —— 分類 2/2 滿額，**配額全部滿了**

補了 11-13 列的空洞 ①（元件別名：只讀不宣告的 fallback 鏈）＋②（語意名非等距），並帶出「flyover 高於 modal」的相反取捨。細節 `bundles/flyover-tier/README.md`（兩份對照表）。
🔴 **待 Lonck 看圖決定收不收**（`bundles/flyover-tier/assets/preview-ui-kit.png`；seam-rank 11-13 那張也還在等）。

### 下一晚要做什麼

配額已無缺口 ⇒ 下一份新主題要先**開新分類**。11-13 量到但沒開的候選（照 b≤2 且 c≥8 判準）：
- 🔴 **`-webkit-text-stroke` b=0／c=106** —— 10-29 被 grep 選項 bug 錯判「不是缺口」（KNOWN-ISSUES 11-13）。**最該先評估**：它是唯一「曾被錯關」的缺口
- 0.5px 髮絲線 b=0／c=61（linear 19、clerk 11）
- text-decoration wavy/dotted/dashed/double b=2／c=109（redhat 22，多為連結樣式）
- `@media` resolution b=0／c=93（codedex 單站 52 —— G-20 型單站撐起，要先看其他站）

### 同晚發現但沒處理的（不中途換題）

- `_zlayer-live` 的 ALIAS 欄兩個盲區：Mantine 的別名在 React inline style（樣式表走訪看不到；`_zinline-live-2026-11-14` 可補量）；`stack` 這個字誤中 clarity 的 `--clr-stack-view-*`（色彩）
- capture 預設仍跟 OS 深色（KNOWN-ISSUES 10-27）—— 今晚帶 `CAPTURE_SCHEME=light` 所以沒中

## 2026-11-13：`stacking-ordered` 新分類 —— 第 1 份 `seam-rank`（getbootstrap.com/docs/6.0）已做，第 2 份要補什麼

11-12 之後配額全滿（「未定義分類」無漏登記）。`bash scripts/_gap-2026-11-13.sh` 新開 CB～CL 十一組：`z-index: var(` bundle=2／capture=366（8 站以上）。
`node scripts/_zlayer-live-2026-11-13.mjs` 真瀏覽器 34 站：層級 token 表常見，但頁面上真的吃 token 的少；只有 Bootstrap 文件把「元件內 1/2/3」寫成規則。
主張 14/14（`_sr-claims`）、負向控制 16/16（`_sr-negctl`）。細節見 `bundles/seam-rank/README.md`。`QUOTA` 已登記（1/2）。
🔴 **待 Lonck 看圖決定收不收**（`bundles/seam-rank/assets/preview-ui-kit.png`）。

### 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **元件別名層**（`--x-menu-zindex: var(--z-menu)`，單一元件可覆寫、預設指回全域）| 本份刻意不做（偏離 #3）| mantine.dev（16 個 `--*-z-index` 別名、USE 7，但字面值 23）、patternfly（`--pf-v6-c-*--ZIndex` 指 `--pf-t--global--z-index--*`，USE 5，但已是 press-ledger 網域）|
| 段二是**語意名＋非等距**（toast 10000、dialog 700…）| 本份是等距 +10 | linear（`--layer-*` 17 階，已是 midnight-precision 網域）、airbnb（`--dls-*_z-index`，已是 spring-ladder 網域）|
| 段二層級 token 由**元件包自己宣告**、沒有全域表 | 本份有全域表 | excalidraw（`--zIndex-*`，USE 未量）、vic-gov（`--rpl-layer-*`）|

⚠️ 量測器 `_zlayer-live` 的 TIER 正則對有前綴的名字低估（G-212②），第 2 份選站前先修。

### 同晚發現但沒處理的（不中途換題）

- 🔴 `_gap-*.sh` 的 `row` 遇 `-` 開頭樣式靜默報 0／0（KNOWN-ISSUES 11-13 OPEN）—— **`-webkit-text-stroke` b=0／c=106 在 10-29 被錯判「不是缺口」**
- `_gap-2026-11-13.sh` 量到但沒開分類的：0.5px 髮絲線 b=0 c=61（linear 19、clerk 11）、text-decoration wavy/dotted/dashed/double b=2 c=109（redhat 22）、`zoom` b=0 c=20、`@media` resolution b=0 c=93（codedex 單站 52）
- capture 預設仍跟 OS 深色走（KNOWN-ISSUES 10-27）—— 今晚第一輪又中，夜間 cron 應一律帶 `CAPTURE_SCHEME=light`
- `claude -p` 仍是 2.1.278：**帶 `--model claude-opus-5-5` 直接 400**（「version 2.1.280 or newer is required」）；不帶 `--model` 可用。11-05 記的「需要升級」仍未處理
- `verify-no-nested-css-comments` 仍 1 紅：既有 `radix-input`（10-22 已記），非本份
