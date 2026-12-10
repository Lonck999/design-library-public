# Yakumono Trim

> 約物 — **全角括號只畫半邊。行首那半格、兩個標點之間那一整格，該擠多少交給字型，作者只說「在哪個容器裡擠」。**

拆解自 **[design.digital.go.jp/dads/](https://api.example.com/dads/)**（デジタル庁デザインシステム β 版，Astro），
擷取於 2026-10-31（`CAPTURE_SCHEME=light`）。
風格分類 `cjk-line-breaking` —— **第 2 份（2/2），分類滿額**。

---

## 主張

全角的「（【 字形只畫在字身的右半邊，左半邊是空白。於是：

| 情況 | 不處理的話 | 傳統補法（全部會隨內容改動失效）|
|---|---|---|
| 段落以「開頭 | 左緣看起來縮排了半格 | 行首手動 `margin-left: -.5em` |
| 」「、。」相鄰 | 中間空出一整格 | JS 包 `<span>` 再調寬 |
| 漢字接英數（庁API）| 黏在一起 | 手打半形空白 |

原站把三件事交給 UA，而且**只寫兩個地方**：

```css
body   { text-autospace: normal; }          /* Chrome 初始值是 no-autospace ⇒ 真宣告 */
.prose { line-break: strict; text-autospace: normal; text-spacing-trim: trim-start; overflow-wrap: anywhere; }
```

`.prose` 是長文容器，靠**繼承**落到每個文字元素 —— 新加的 `<li>`、`<dd>` 自動吃到，元件不用各寫一次。

### 原站實測（`node scripts/_dads-origin-2026-10-31.mjs`，17/17，兩頁）

| 主張 | 量到的 |
|---|---|
| ① 繼承覆蓋 | 首頁 `.prose` 內 141/141、元件頁 19/19 個文字元素 computed `trim-start` ＋ `strict` |
| ② 宣告點 | body `normal`、html `no-autospace`（＝UA 初始值，about:blank 量）|
| ③ 行首「 | `trim-start` **0.52em** vs `space-all` **1.02em** |
| ④ 對照：行中「 | 兩種設定都是 **1.021em**（只砍行首，量法沒在亂報）|
| ⑤ 庁→A 交界 | `normal` 1.773em vs `no-autospace` 1.648em（**+0.125em** ＝ 1/8em）|
| ⑥ JIS 禁則 | `strict` [アイウエオ｜カァキク] vs `loose` [アイウエオカ｜ァキク] —— ァ不落行首 |

完整數字存在 `captures/dads/cjkspace-origin.json`。

---

## 🔴 bundle 改用系統字之後，有一個原站不必面對的前提

原站用 Google Fonts 的 Noto Sans JP（外站，G-7 不收）。本份 `.no-webfonts`，改系統字。
**`text-spacing-trim` 不是 CSS 自己會擠 —— 它問字型要 `halt`（半角化）資料，字型沒有就靜默不擠。**

本機實測（`node scripts/_ym-fontprobe-2026-10-31.mjs`、`_ym-pairs-2026-10-31.mjs` ＋ fontTools 讀 GPOS）：

| 字型 | GPOS 有 halt？ | 」「 相鄰（space-all → normal）| 行首「（第二行）|
|---|---|---|---|
| Hiragino Sans | ✅ halt／palt／vhal | 2em → **1.5em** | 1 → **0.5** |
| PingFang TC | ✅ halt | 2em → **1.5em** | 1 → **0.5** |
| **Heiti TC** | ❌ | 2em → **2em**（不擠，不報錯）| 1 → **1** |

⇒ **字型堆疊第一順位必須帶 halt。Heiti TC 不放進堆疊。**
⚠ Windows 的 Meiryo／Microsoft JhengHei 有沒有 halt：**本機查不到，未驗證**。

### 🔴 能擠哪些字，由字型決定，不由作者決定

同一串「。」」：

| 語言／字型 | 寬度 | 為什麼 |
|---|---|---|
| ja ／ Hiragino Sans | **1.5em**（擠）| 日文句號在字身左下，右半是空的 |
| zh-Hant ／ PingFang TC | **2em**（不擠）| 台灣句號在字身**正中**（教育部標點符號手冊），砍半格就切到字 |

所以 trim 對兩種語言**都開**，差別交給 `:lang()` 分派的字型 —— 作者不必為兩種語言各寫一套標點規則。
🔴 反過來說：**繁中頁拿日文字型排，句號會被切掉**（負向控制 `jafont` 實測轉紅）。

---

## 元件

| 元件 | 說明 |
|---|---|
| `.ym-prose` | 長文容器 —— 本份唯一的「識別度」規則 |
| `.ym-card` | 原站 `.card__link`（1px gray-420、圓角 1rem）；**自帶 trim**（卡片常被放到 `.ym-prose` 外面）|
| `.ym-note` | 註記；**自帶 trim**（常以【】開頭、常放在側欄）|
| `.ym-btn` | 原站 `.dads-button[data-type=solid-fill]`（`4px double transparent` 邊框 —— forced-colors 下才看得到的雙框）|
| `.ym-compare` | before／after 對照框（`.ym-raw` 關掉 trim）|
| `code` `input` `textarea` | 明設 `space-all` ＋ `no-autospace`：使用者打的字不被排版改寬 |

JS（`components.bundle.js`，`window.YakumonoTrim`）只輸出 HTML：`Button`／`Card`／`Prose`／`Note`／`Compare`。
🔴 **JS 不碰標點** —— 不包 `<span>`、不插空白。

例頁：`examples/guide.html`（日文手續說明）、`examples/notice.html`（繁中公告）、`examples/ui-kit.html`。

---

## 驗證

| 關卡 | 結果 |
|---|---|
| `_ym-claims-2026-10-31.mjs`（3 頁 × 1280／390，15 條斷言）| **6/6** |
| `_ym-negctl-2026-10-31.sh`（11 個植入，每個掉在預期那一條）| **11/11** |
| `verify.mjs dads` | 色彩 1/1、主色 2/2、排版 5/5、圓角、特徵 2/2，無問題 |
| `audit-render.mjs` | 全部頁面載入、lowContrast none |
| `verify-forced-colors.mjs` | ✗ 卡片 4/6 —— 🔴 **已知誤判**（`[class*="card"]` 子字串命中 `.ym-card__title`，KNOWN-ISSUES 10-16 OPEN 第七站）；另量 `_ym-forced-2026-10-31.mjs`（精確選擇器）3/3，NEG=1 0/3 |
| `check-bundles.mjs` | 見下方 commit |

### 驗證過程中抓到、已修的 bundle 錯誤

| 誰抓到 | 錯誤 | 修法 |
|---|---|---|
| `_ym-claims` ⑤⑥ | `body { font-family: ja }` 蓋掉 `html[lang=zh-Hant]` 繼承 ⇒ 繁中頁整頁用 Hiragino，置中句號被擠 | 字型只掛 `[lang]:lang(…)`，body 不設 |
| `_ym-claims` ② | `.ym-note` 放在 `.ym-prose` 外面時吃不到 trim（【 1.021em）| 元件自帶 |
| `_ym-claims` ⑮ | 例頁自己手打 CJK↔英數 半形空白（「2026 年」「bundle の」）—— 推翻 autospace 的主張 | 拿掉；⑮ 保留成斷言 ＋ 負向控制 `space` |
| Claude 看預覽圖 | 卡片格（`<ul>`）被 `.ym-article > ul` 縮排 2rem | `:not(.ym-grid)` |
| Claude 看預覽圖 | ui-kit 對照框「看不出行首差別」—— 實測機制正確（17.34 → 8.84px），是 16px 時差 8px 縮圖看不見 | 對照框字放大 1.5rem ＋ 左緣虛線 |
| Claude 看預覽圖 | 日文標題寫「関掉／本份」（中文詞）| 改成 space-all／trim-start |
| `verify-forced-colors` 行內色 | ui-kit 的 `<input style="border:…">` | 改 `.ym-input` class |
| 負向控制 `both` 不轉紅 | 植入 `trim-both`，Chrome 156 `CSS.supports` = **false** ⇒ 宣告被丟掉，什麼都沒測 | 換成 `space-first`（真的支援、真的會讓段首括號回到 1em）|

---

## 為什麼是這個站

`status.mjs --quota`：剩 `vertical-writing`、`cjk-line-breaking` 各缺 1，兩格自 09-28／10-06 起實測封鎖。
BACKLOG 10-06 寫明第 2 份要補第 1 份的空洞：**text-spacing-trim 型**（bundle 0／capture 0）、hanging-punctuation 型、中文 clreq 方向。

10-06 的 `_cand-textspace` 是 fetch 版，**CSS 由 JS 注入的站抓不到**（BACKLOG 10-27 記）。
本次改寫成 CDP 版 `scripts/_cand-cjkspace-2026-10-31.mjs`（`CSS.getStyleSheetText` 拿所有樣式表 ＋ 量 computed 與 UA 初始值的差），掃 15 站：

| 站 | core | 判定 |
|---|---|---|
| **design.digital.go.jp/dads** | **5** | ✅ trim-start ×3、autospace ×2、strict、pretty ×7；computed 141 個元素非初始值 |
| smarthr.design | 1 | `text-spacing-trim: space-all` ×1 —— 10-06 已記「單一處 ＝ 試用」|
| sspai.com | 1 | `text-autospace: normal` ×1；computed 沒有任何元素帶 trim |
| twreporter／matters／digital.go.jp／freee／LINE／apple jp・tw／chrome blog／morisawa／typesquare | 0 | apple 雖有 :lang() 1347 處但核心軸 0 |
| heti.sivan.dev、ethantw.net | ✗ | DNS 解析失敗 |

G-143：`check_prior_verdict.py https://api.example.com/dads/` 無既有記錄；全 repo grep `digital.go.jp` 零命中。

🔴 **一開始看起來只有 1 條 trim-start**（`_dads-rules` 正則只找到 `.dads-disclosure__back-link`），
computed 卻有 141 個元素是 trim-start。沒有猜，用 `CSS.getMatchedStylesForNode` 直接問瀏覽器（`_dads-matched-2026-10-31.mjs`）——
是 `.prose` 那條。原因是**我自己的診斷腳本只印前 80 條**（`hits.slice(0, 80)`），而那張表命中 104 條，`.prose` 排在後面被截掉。
⚠ 我第一版 README 把原因寫成「正則切不到巢狀 CSS」—— **那是推測**，curl 原檔一看，`.prose{…}` 是一條普通的扁平規則。
⇒ 臨時腳本的截斷上限要跟數字一起印（「顯示 80／104」），不然看起來就像「只有這些」。

---

## 誠實的空洞

- **hanging-punctuation 型**（標點掛出版心）：Chrome 不支援（`hangingPunctuation` computed 是 `undefined`），本份不碰
- **中文 clreq 方向**：本份的繁中例頁只是「同一套規則 ＋ 換字型」，不是台灣原站的設計語言 —— 15 站裡中文站核心軸全是 0 或 1
- **Windows 字型的 halt**：未驗證
- 原站的 `text-wrap: pretty` 只在標題，本份照收；pretty 在 CJK 上只保證「末行至少兩字」
