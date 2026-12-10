# Kinsoku Clamp

> **中文、日文沒有空白可以斷。
> 截在哪由行盒和禁則決定；作者要管的是行數、行高、跟夾在中間的那串英文。**

拆解自 [zenn.dev](https://api.example.com/)（Classmethod 的技術分享社群，Next.js ＋ CSS Modules），擷取 **2026-10-27**。
風格分類 `overflow-truncated` —— **第 2 份（2/2），分類滿額**。

主題檔：[`systems/zenn/DESIGN.md`](../../systems/zenn/DESIGN.md)（capture slug `zenn`，bundle 名 `kinsoku-clamp`）

| 預覽 | 檔案 |
|---|---|
| 首頁（日文：文章卡／窄卡／書卡／節錄）| `assets/preview-home.png`（1280）、`assets/preview-home-390.png` |
| 閱讀清單（繁中：同一套元件）| `assets/preview-reader.png`（1280）、`assets/preview-reader-390.png` |

---

## 補第 1 份的哪些空洞（G-153）

`clamp-shelf`（todoist，全英文）README 末尾列的空洞，本份補了三個：

| 第 1 份的空洞 | 本份 | 證據 |
|---|---|---|
| 🔴 **沒有 CJK** | 日文＋繁中兩張例頁、同一套元件；行高／字型／`text-autospace` 用 `:lang()` 分派；`line-break: strict` | `_kc-claims` ④（禁則掃 171 個行首字 0 違規）|
| **沒有容器查詢改行數** | 卡片 `< 15rem` 時標題 3 → 4 行（原站是 `@media (max-width:400px)` 看視窗）| `_kc-claims` ⑤、負向控制 `cq` |
| 壓力測試原站數字不穩定 | 原站量測加了 `isConnected` 防護（巢狀目標會讓舊版直接 crash）| `scripts/_zn-origin-2026-10-27.mjs` |

**沒補的**：表格欄截斷（`table-layout: fixed`）—— zenn 只有 1 條，不夠當主角。

## 這份在講什麼（跟第 1 份不一樣的三件事）

### ① 截斷高度的退路不要把行高寫死

原站 25 條第一方多行規則**全部**是這個形狀：

```css
._0jl3Vq_title { -webkit-line-clamp: 3; max-height: 4.55em; line-height: 1.5; … }
```

`4.55em = 3 × 1.5em + .05em` —— 給不支援 `line-clamp` 的瀏覽器用的退路。
但它等於宣告「行高永遠是 1.5」。繁中行高 1.7 時 4.55em 只夠 **2.68 行**，第三行下半被切掉。

🔴 **而且在 `line-clamp` 生效的瀏覽器上看不出來**（`-webkit-box` 先截了），只有退路路徑會壞 —— 所以沒有人會發現。

本份：`max-block-size: calc(var(--lines) * 1lh)`。負向控制 `em` 把原站寫法放回來、同時關掉 line-clamp 模擬退路路徑 → 「繁中被截的元素也是完整 N 行」轉紅。

### ② 標題夾英文：`anywhere`，不是 `break-all`

原站兩種並存：`.Wnq6kW_small { word-break: break-all }` 與 `.Wnq6kW_breakWord { overflow-wrap: break-word }`。

| | 放得下的英文字 | 放不下的長串 | 在 flex 子項裡 |
|---|---|---|---|
| `word-break: break-all` | 🔴 也切（Prom／ise）| 切 | 縮得動 |
| `overflow-wrap: break-word` | 不切 | 切 | 🔴 縮不動（不算進最小內容寬）|
| `overflow-wrap: anywhere` ✅ | 不切 | 切 | 縮得動 |

### ③ 欄窄就加行數

窄卡一行只放得下 8～10 個字，3 行講不完一句標題。原站 `@media (max-width:400px)` 把 `.iiLVnq_title` 從 3 行加到 4 行 —— 方向是對的，但它看視窗。本份看卡片寬（容器查詢），所以同一張窄卡在 1280 寬的五欄格線裡也是 4 行。

---

## 選站紀錄

### 為什麼是這個分類

`node scripts/status.mjs --quota`（2026-10-27）：四格缺口
`vertical-writing`／`metric-derived-spacing`／`cjk-line-breaking`／`overflow-truncated` 各缺 1。
前三格 BACKLOG 09-28／10-04／10-06 已實測封鎖、10-19／10-22／10-26 三度維持；
`overflow-truncated` 是 10-26 新開、第 1 份 README 明列「第 2 份要補 CJK」。

### 候選站（`node scripts/_cand-cjk-truncate-2026-10-27.mjs`，掃 40 站）

複製自 `_cand-truncate-2026-10-26.mjs`，多量 `html lang`、CJK 字數、`:lang()` 規則數、CJK 斷行配套。
11 站 403、5 站量測器抓不到 CSS（JS 注入）—— **那 16 站是「沒量到」不是「沒有」**（G-9）。

| 站 | core | 軸 A,B,C,D,E | lang | 判定 |
|---|---|---|---|---|
| `zhihu.com` | 170 | 97,28,20,8,2 | zh | ❌ 未登入首頁 CJK 字只有 328（登入牆）；BACKLOG 10-06 記過中文站全軍覆沒 |
| `matters.town` | 71 | 34,18,0,1,0 | **en**（內容中文）| ❌ `lang` 標錯 ⇒ `:lang()` 分派無從示範；行數 18 條幾乎全是 1 和 3 |
| 🔴 **`zenn.dev`** | 68 | 30,11,25,8,1 | ja | ✅ **選它**：軸 5/5、元件 28、多行 25 條全同形（正好露出 4.55em 問題）、body `line-break: strict`、兩種英文斷法並存 |
| `gamer.com.tw` | 66 | 18,21,1,6,0 | zh-Hant-TW | ⚠ 多行 21 條但 flex 子項只 1 條 —— 撐破風險未處理，像 ikea 那型反例 |
| `muji.com/jp` | 49 | 11,8,8,22,9 | ja | 次選：`max-height: 40px` 寫死 px，比 em 更糟，可當反例 |
| `bookwalker.com.tw` | 30 | 16,5,3,1,0 | zh-tw | 繁中最高，但多行只 5 條 |

`check_prior_verdict.py zenn.dev`：無既有記錄。

### 原站實測（`node scripts/_zn-origin-2026-10-27.mjs` → `captures/zenn/truncate-origin.json`）

4 頁（home、articles/explore、books、topics/javascript）× 1440／390，`prefers-color-scheme: light`。

| 量的是 | 結果 |
|---|---|
| 真實內容下多行被截 | **16/248**（home 與 topic，標題 3 行、Ideas 標題 2 行）|
| 🔴 負向：拿掉 line-clamp 後被截的變高 | **5/5** |
| 被截元素實際行數 = line-clamp 值 | 全對 |
| 單行被截 | 46/630 |
| 被截元素帶 `title` | **0** —— 同 todoist，看得到的使用者拿不回全文 |
| 單行省略在 flex/grid 子項 | 340 個，**min-width 非 auto 的 0 個**（多數靠祖先 `min-width:0` 或固定寬）|
| explore／books 頁 | 多行 0 —— SPA 未在 8 秒內渲染完，**不是「沒有」**（G-9）|

⚠ **量測器自己錯過一次**：`_td-origin` 的壓力測試在 zenn 直接 crash（`Cannot read properties of null (reading 'getBoundingClientRect')`）——
外層元素被灌字時 `textContent =` 把內層 span 拔掉，內層已脫離 DOM。複製一份加 `isConnected` 防護。原檔沒動（todoist 那份結果不受影響）。

---

## bundle 實測

```bash
node scripts/_kc-claims-2026-10-27.mjs        # 24/24（home=ja／reader=zh-Hant × 1280／768／390）
bash scripts/_kc-negctl-2026-10-27.sh         # 8/8：拆掉一個機制，對應斷言必須轉紅
node scripts/_kc-shoot-2026-10-27.mjs         # 預覽圖；ORIGIN=1 拍原站淺色版
```

| 主張 | 斷言 | 負向控制 |
|---|---|---|
| 沒有東西撐破版面 | 每頁每寬 `scrollWidth ≤ 要求寬度`（＋ innerWidth 自檢）| `minw` |
| 無斷點英數串斷而不截 | ≥25 字元的識別字／雜湊不越出卡片 | `anywhere` |
| 放得下的英文字不切 | 每頁每寬，4～12 字母的單字沒有跨兩行 | `breakall` |
| 被截的是完整 N 行、沒有半截行 | 用 Range 逐字取行框，數完整可見的行 | —— |
| 🔴 繁中也是完整 N 行 | 同上，只看 zh-Hant | `em` |
| 行數由內容角色決定 | 87 個 `.kc-clamp` 的 line-clamp ＝ `:root` 對應 token | `token` |
| 行高與字型跟語言走 | ja 與 zh-Hant 行高集合不相交；字型堆疊各自正確 | `lang` |
| 行首沒有禁則字 | 171 個行首字 0 個是「。、」ー ゃ…」| `strict` |
| 窄卡 4 行、寬卡 3 行 | 容器 `< 15rem` → 4 | `cq` |
| 名字讓步、日期讚數價格不讓步 | 36 個 ellipsis 一行在列內；42 個 meta 不被截 | —— |
| 全文在 DOM、展開、紙上 | 30/30 逐字對原始檔；兩頁展開／收合；print 0 被截 | —— |

### 量測器錯過的（交付前全部抓回）

1. 🔴 **負向控制 `anywhere` 第一次沒紅**：樣本挑法是 `/[A-Za-z@\/._-]{25,}/` —— 但帶 `/`、`-` 的字串（網址、`@typescript-eslint/…`）UA 本來就能斷（UAX #14），拆掉 `anywhere` 照樣不越框。**斷言在量一件不需要它的事**。改成只挑中間沒有任何斷點的英數串，例頁補兩個（`useSyncExternalStoreWithSelector`、40 位雜湊）
2. 🔴 **負向控制 `breakall` 第一次沒紅**：只量了 home@1280 —— 那個寬度剛好沒有英文字落在行尾。改成每頁每寬都量
3. 🔴 **負向控制 `token` 第一次沒紅**：書名改成寫死 5 行時，內容根本不到 5 行、不在「被截」名單裡，於是「被截的行數 = token」空真綠。另加一條直接比 line-clamp 值與 `:root` token
4. **「長名字一定被截」初版門檻 `len ≥ 20`**：`ts-strict-everything-enthusiast`（31 個拉丁字母）在 390 寬放得下，紅了。拉丁約 0.55em、CJK 約 1em —— **字數門檻在混排下沒有意義，正是本份紅線 3 在講的事**。改成「CJK 字 ≥ 20」
5. **繁中節錄第一次沒被截**：例頁內容不夠長（行高 1.7、4 行裝得下）。補長內容，不改斷言

### 例頁自己踩到的

- `@container kc-card (inline-size < 15rem) { .kc-card__title { --lines: … } }` 寫在 `truncate.css`，而 `components.css` 後載入、同權重 ⇒ 被元件的 `--lines: var(--kc-lines-title)` 蓋掉。選擇器加一層 `.kc-card .kc-card__title`
- 窄卡的 emoji 區初版用 `#ecf5ff`（＝頁底色）—— 幾何斷言全綠，但 **claude 看預覽圖說「emoji 浮在卡片外」**。改原站 `.iiLVnq_emojiContainer` 的 `--c-blue-350` `#cfe5ff`，卡片加框與 `overflow: hidden`，再請她看一次：「現在在卡片之內」

---

## 偏離原站（附理由）

| 原站 | 本份 | 理由 |
|---|---|---|
| `max-height: 4.55em`／`3.05em`（行高 1.5 寫死）| `max-block-size: calc(var(--lines) * 1lh)` | 本份紅線 1 |
| 25 條行數全部寫死 | `--lines: var(--kc-lines-*)` | 沿用第 1 份 |
| `word-break: break-all`（.Wnq6kW_small）| `overflow-wrap: anywhere` | 本份紅線 2 |
| `@media (max-width:400px)` 加行數 | `@container (inline-size < 15rem)` | 看卡片寬 |
| `._0jl3Vq_content { width: calc(100% - 108px) }` | `flex: 1; min-inline-size: 0` | emoji 尺寸換斷點時不用跟著改算式 |
| `._0jl3Vq_publicationLinkLabel { max-width: 200px }` | `flex: 0 1 auto; min-inline-size: 0` | 200px 在中文 14 字、英文 30 字 |
| 主按鈕 `#3ea8ff`（白字 2.55）、連結 `#0f83fd`（3.69）| `#0868ce`（5.41）| AA |
| `--c-text-body: #000000d1` | `#2e2e2e` 不透明 | 被截的字不要疊透明度 |
| 只有日文 | 日文＋繁中，`:lang()` 分派 | 本份主題 |
| 被截元素無 `title`、無展開 | 被截才補 title、節錄可展開 | 同第 1 份 |

## 誠實的空洞

- **沒有 `word-break: auto-phrase`**（日文詞組斷行）—— 那是 `cjk-line-breaking` 分類的主題，zenn 沒用
- **沒有直排截斷**（`writing-mode: vertical-rl` 下 line-clamp 的方向）—— `vertical-writing` 分類的事
- **繁中例頁的行高 1.7 是我定的**，不是量到的：zenn 沒有繁中版。依據只有「方塊字沒有假名的視覺空隙」這個推論
- **`text-autospace` 只在 Chrome 140+ 生效**；本機 Chrome 155 有，舊瀏覽器上英數兩側沒有空隙（不影響截斷）
- 原站 explore／books 兩頁多行 0 是渲染時序（SPA），不是沒有 —— 沒有重量

## 交付前未完成的

- `verify.mjs` 色彩 1/2：頁面文字色基準 `#000000` 是 KNOWN-ISSUES 09-29 OPEN `pageInk` 丟 alpha 的產物（computed 實際 `rgba(0,0,0,.82)`），刻意不改
- `design.md lint` 0 errors／8 warnings（orphaned-tokens：只出現在特徵 CSS 的色，README 251 行說明是預期行為）
