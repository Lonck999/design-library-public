# xheight-tie

> **小寫字母多高，問字型，不問作者。**
> 字型換了、字重換了、使用者自己覆寫了，x-height 都還是同一個高度。

拆解自 [clagnut.com](https://api.example.com/)（Richard Rutter，《Web Typography》作者、Clearleft 共同創辦人），擷取 2026-10-28。
風格分類 **`metric-derived-spacing` 第 2 份（2/2）**。上游 `systems/xheight-tie/DESIGN.md`。

## 一句話

第 1 份 `capline-trim`（glyphsapp）處理**行盒上下那段 half-leading**（`text-box-trim`）；
這一份處理**字形本身的 x-height**（`font-size-adjust`）—— 同一個問題的另一半：
「看起來多大、離多遠」不該是作者挑的數字，該問實際命中的那支字型。

## 本份的三個機制

| # | 機制 | 原站（styles.css 行號） | bundle |
|---|---|---|---|
| ① | **x-height 依字重角色分三檔** | 537 `body 0.507`／626 `h1 0.521`／629 `h2,h3,strong,b 0.514` | `tokens/scale.css` `--xt-xh-*`、`components/type.css` |
| ② | **段距 `0.5lh`**（原站同一個 token 寫兩次：`0.75em` 被 `0.5lh` 蓋掉） | 434～435、452 | `--xt-flow`、`.xt-stack` |
| ③ | **icon 尺寸 `1.25cap`、位移 `0.5ex − 0.5cap`**，放大鏡反號 | 1007、1021、1242、1284 | `.xt-icon`、`.xt-searchlink` |

附帶：Copy 鈕 `text-box-trim` ＋ `text-box-edge: cap alphabetic`（原站 1391～1392，全站唯一一處 —— 🔴 **但原站寫的 `both` 是無效值，瀏覽器整條丟掉**，見原站實測 ⑧）、深色下字重 ×0.85（633～641）、引言懸掛標點 ＋ `-0.87ch` 退路（682～692）、`light-dark()` 收斂兩組色票（263～283）。

### 為什麼字重越重、比例越高

直覺上粗體「看起來比較大」，應該把它縮小 —— 所以比例要**低**？
不對：`font-size-adjust` 固定的是**量出來的** x-height。粗體在同一個比例下量出來跟內文一樣高，
但筆畫加粗、字腔變小，**看起來**矮。作者把粗的拉高一點點（0.507 → 0.514 → 0.521），
讓它**看起來**一樣。這是光學校正，不是數學對齊 —— 而它仍然用比例寫，換字型照樣成立。

## 選站

### 為什麼是這個維度

`status.mjs --quota` 三格缺口（vertical-writing／metric-derived-spacing／cjk-line-breaking）都是**實測封鎖**（BACKLOG 09-28／10-04／10-06）。
今晚重開 `metric-derived-spacing`，因為 BACKLOG 10-04 已指名第 2 份的方向：
**`font-size-adjust` 型** ——「不處理留白，改讓不同字型的 x-height 對齊」。
（BACKLOG 10-04 寫「全庫 bundle 0 處」；今晚 grep 實際是 **1 處**：`capline-trim/components/layout.css:279` 在 code/kbd 上用 `ex-height from-font` —— 那是混排校正，單一選擇器，不是以它為主角。）
10-06 第一次重開時掃了 46 站（`_cand-metric2`），補空洞軸只找到「單一選擇器試用」的站。

### 今晚掃了什麼

`node scripts/_cand-metric2-2026-10-06.mjs <40 個 url>`（沿用 10-06 那支，權重已偏向 font-size-adjust／margin-trim），
40 站全部是 10-04／10-06 **沒掃過**的（字體公司、排版部落格、CSS 作者個人站）。補空洞軸非零只有 7 站：

| 站 | 補空洞軸 | 為什麼選／不選 |
|---|---|---|
| anthropic.com | 7 | ❌ 全是 `font-synthesis`（字型合成開關），**font-size-adjust 0**；不是這個維度 |
| **clagnut.com** | **3** | ✅ `font-size-adjust` 用在 **3 個不同選擇器**（body／h1／h2,h3,strong,b）且三個值不同；同時有 cap×4、ex×3、lh×2、ch×3；33KB 全第一方 |
| chriskirknielsen.com | 2 | ❌ font-size-adjust 只在 1 個選擇器（標題）＝ 試用 |
| typotheque.com | 2 | ❌ 只有 font-synthesis 2、ex 1 |
| bell.bz／lea.verou.me／webtypography.net | 1 | ❌ 單一處 |

🔴 G-143：`python3 scripts/check_prior_verdict.py https://api.example.com/` 無記錄；全 repo grep `clagnut` 零命中。
⚠️ `webtypography.net` 是同一位作者的書站，只有 1 處 —— 本份收的是他自己的部落格。

## 原站實測（`node scripts/_xt-origin-2026-10-28.mjs` → 20/20）

不是只看 CSS 有沒有寫，而是在真瀏覽器裡把字型換掉，看 x-height 有沒有被鎖住。
量法：在元素裡塞 `<i style="height:1ex">` 讀算繪高度（不用 `document.fonts.check` —— G-151、KNOWN-ISSUES 10-22）。

| 量什麼 | 結果 |
|---|---|
| computed `font-size-adjust`：body／h1／h2／h3／strong | 0.507／0.521／0.514／0.514／0.514 |
| **有 adjust**：內文段落換成 Georgia／Times／Arial／Courier／Literata | ex÷字級 **全部 0.5065** |
| **拿掉 adjust**：同五個字型 | 0.489／0.441／0.518／0.423／0.517 —— 極差 **0.0955** |
| `.stack > * + *` 段距 vs 行高 | 10 個樣本全部 ＝ 0.5 × lh（18.6/37.2、14.6/29.3） |
| icon `translate` vs `0.5ex − 0.5cap` | 6 個全部 −1.55px ＝ 預期 |
| 放大鏡 vs `0.5cap − 0.5ex` | +1.68px（預期 +1.86，差 0.18 在門檻內）|
| 深色 body font-weight | 382.5（＝ 450 × 0.85）|
| 🔴 Copy 鈕 `text-box-trim: both` | `CSS.supports('text-box-trim','both')` **false**、`'trim-both'` true；CSSOM 裡兩條規則的 `text-box-trim` 都是空的 ⇒ **原站的 trim 從沒生效**，只剩 `text-box-edge` |
| 🔴 `@font-face` 的 `size-adjust: 95.2%` | 沒有 adjust 的元素：寬度比 **0.9520**；繼承 adjust .507 的元素：寬度比 **1.0000** |

倒數第二行是今晚意外量到的：原站給 Plex Sans 寫了 `size-adjust: 95.2%`（註解「讓它跟內文配一點」），
但 Plex Sans 用在表格／日期／側欄，那些元素都繼承了 body 的 `font-size-adjust` ——
**`font-size-adjust` 量的是 size-adjust 之後的 x-height，再拉回同一個比例，於是 95.2% 被完全抵銷**。
⇒ 本份**只留 font-size-adjust**，不寫 `@font-face size-adjust`（`_xt-claims` ⑧ 斷言）。
⚠️ 這只證明「在繼承 adjust 的元素上被抵銷」；原站若有元素明確寫 `font-size-adjust: none` 再用 Plex，95.2% 就會生效 —— **未逐一查**。

### 量測器的錯（交付前抓回）

1. **段距斷言第一版紅 1 個**：`nav.pagination` 的段距 29.3 ＝ 1lh。查 styles.css 1150 行它另有 `margin-block-start: var(--textgrid-body)` —— 不是 `.stack` 的規則，是後面那條蓋過去。排除它（G-193：先問量到的是不是主張要的東西）。
2. **icon 斷言第一版紅 1 個**：`.icon svg` 選到了放大鏡（它的父層是 `a.searchlink.icon`），而放大鏡是反號。分開量，並加 ⑤b 驗反號。
3. **ex／cap 量錯對象**：第一版在 svg 的**父層**量 ex，但 translate 的 `ex` 是 svg 自己的字型。svg 裡 append `<i>` 不會算繪，改成「用 svg 的 computed font 開一個同層 span」量。

## bundle 實測（`node scripts/_xt-claims-2026-10-28.mjs`）

兩張例頁（home、article）× 1280／390，淺色＋深色（prefers-color-scheme 與點 radio 兩條路）。

| # | 主張 | 判準 |
|---|---|---|
| ① | 五個角色的 x-height 比例 | 實測 ex÷字級 與 0.507／0.514／0.521 差 ≤ 0.006 |
| ② | 換字型 x-height 不變 | 五個系統字型極差 ≤ 0.004；三個角色是三個不同 computed 值 |
| ③ | 段距 ＝ 0.5lh | 三組頁面 × 寬度樣本 ≥ 5，全部吻合；🔴 **且行高不是 1.5em 的元素 ≥ 1**（否則換回 `0.75em` 也會綠）|
| ④ | icon 1.25cap、位移 0.5ex−0.5cap 且非 0、放大鏡反號 | 樣本 ≥ 4 |
| ⑤ | Copy 鈕高度 ＝ 1cap ＋ 0.5em | trim 生效時字面上下就是 padding |
| ⑥ | 深色頁底與字重 ×0.85；OS 深色但使用者選淺色時回 450 | 兩條觸發路徑都測 |
| ⑦ | 390 不撐破 | `scrollWidth` 對**要求的寬度**比，並自檢 `innerWidth` ＝ 390（G-195 ②）|
| ⑧ | 靜態：沒有 `@font-face size-adjust`、沒有寫死 px 的 font-size | |

🔴 第一次跑 26/29，三紅全是**我的錯**：
- ② 「三個不同比例」用實測值四捨五入分組 → .5132／.5137 被拆成兩組變四檔。改用 computed 值分組。
- ③ home 的文章列 `li + li` 我寫了 `margin-block-start: var(--xt-lh-h3)`，蓋掉 `.xt-stack` 的 0.5lh。原站 1139 行其實是 `li + li **h3**`（掛在標題上，不在 li 上）—— 我抄錯層。改回原站的層級。

### 負向控制（`bash scripts/_xt-negctl-2026-10-28.sh`）

每個植入拆一個機制，對應斷言必須轉紅；最後是無植入基準。**9/9**（8 個植入各自紅在預期那條＋基準 29/29；最終版受測檔 md5 前後一致）。

| NEG | 拆掉什麼 | 必須紅的斷言 |
|---|---|---|
| `fsa` | 所有 font-size-adjust → none | ② 換五個系統字型 |
| `tier` | 全部用內文比例 | ② 三個字重角色 |
| `em` | `--xt-flow` 換回原站被蓋掉的 `0.75em` | ③ 行高非 1.5em 的元素 |
| `nudge` | icon 位移歸零 | ④ icon 位移 |
| `sizeem` | icon 尺寸 1em | ④ icon 尺寸 |
| `trim` | 拿掉 text-box-trim | ⑤ Copy 鈕高度 |
| `weight` | 手動深色不降字重 | ⑥ 點 radio 字重 |
| `minw` | 主欄 min-inline-size 30rem | ⑦ 沒有水平捲動 |

⚠️ `captures/xheight-tie/styles.css` 是 CSSOM 序列化（無效宣告已被丟掉、`0.75em` 那行被合併掉）；**原始檔另存 `source-all.css`**，本 README 的行號都指它。

## 預覽圖與看圖第二意見

`node scripts/_xt-shoot-2026-10-28.mjs` → `assets/preview-{home,article}{,-390}.png`、`preview-home-dark.png`。
本機沒有看圖工具，請 `claude -p --allowedTools=Read` 逐張描述。她抓到兩件事，**我都先量再處理**：

| 她說 | 實測 | 處置 |
|---|---|---|
| 「390 的 h1 大到失控，九行、佔 600px」| h1 字級含 `1.75vh`；截圖腳本把 viewport 拉成整頁高（2104）⇒ 字級 64.9px。viewport 900 時是 **43.81px，跟原站 390×900 完全一樣**（原站拉長也一樣變 64.9px）| 🔴 是**截圖腳本的假象**。改成 viewport 固定 900 ＋ `captureBeyondViewport`，重拍後她說「5 行，正常比例」|
| 「程式碼三行右側被切掉、看不到捲軸」| `.xt-code` `overflow-x: auto`，`scrollWidth 604 > clientWidth 362` —— 可以捲；macOS 隱藏式捲軸在截圖上不出現 | 原站 `pre[class*=language-]{overflow:auto}` 同樣做法；不改 |
| 「深色下 Notes kept by 灰字看起來像停用」| 實算 5.04（大字門檻 3.0，`_xt-contrast`）| 量起來過；是設計上的次要層級，不改 |

## 偏離原站

| 項目 | 原站 | bundle | 理由 |
|---|---|---|---|
| 淺色連結 hover | `hsl(3 99% 46%)` 頁底 3.31 | `hsl(3 99% 34%)` 5.35 | AA；色相不動（`_xt-contrast`）|
| 淺色 h1 span | `hsl(0 0% 0% / .4)` 頁底 2.72 | alpha `.45` 3.16 | 大字門檻 3.0 |
| `--textgrid-body-flow` | 寫兩次（0.75em、0.5lh）| 只留 0.5lh | 舊值是死碼 |
| `@font-face size-adjust` | Plex Sans 95.2% | 不寫 | 被 font-size-adjust 抵銷（原站實測 ⑦）|
| Copy 鈕 trim | `text-box-trim: both`（無效，被丟掉）| `trim-both` | 原站的意圖寫對、值寫錯；bundle 寫規格值，`_xt-claims` ⑤ 驗高度 ＝ 1cap＋0.5em、負向控制 `trim` |
| 字型 | 自架 Literata／Plex Sans／Inconsolata | 不內嵌（`.no-webfonts`）| 內嵌後只會用到 Literata（ex 比例本來就 0.517），看不出 adjust 在做事 |
| 主題切換 | inline `onchange="switchDark()"` | `components.bundle.js` 綁事件、寫 `data-color-scheme` | 不寫 inline handler |

## 誠實的空洞

- 原站的中文 fallback（`.PhoneFallback`、`Arial Unicode MS`）—— font-size-adjust 對 CJK 字型的效果**沒量**（CJK 的 ex 常是 0.5em 的假值，那會是另一個題目）
- `font-size-adjust` 的雙值語法（`ex-height 0.507`／`cap-height`／`from-font`）原站都沒用；bundle 也沒用
- 字重 ×0.85 只看 body，沒量 h1 900 × 0.85 ＝ 765 時 Literata 的字形變化

## 驗證結果（最終版）

| 工具 | 結果 |
|---|---|
| `_xt-origin-2026-10-28.mjs`（原站）| 20/20 |
| `_xt-claims-2026-10-28.mjs`（bundle）| 29/29 |
| `_xt-negctl-2026-10-28.sh` | 9/9 |
| `_xt-contrast-2026-10-28.py` | 16/16 組過門檻（exit 0）|
| `verify.mjs` | 色彩 2/2（`bgOverride` 附理由）、主色 3/3、排版 5/5、圓角通過、特徵 1/1 |
| `design.md lint` | 0 errors／6 warnings（orphaned token，雙層寫法的預期副作用）|
| `check-bundles.mjs` | 本份無問題（全庫 73/74，紅的是既有 paint-budget）|
| `audit-render.mjs` | 全部頁面 × default/light/dark：dirty／edgeBleed／lowContrast 皆 none |
| `verify-forced-colors.mjs` | 1/1（初版 Copy 鈕在 forced-colors 下沒邊界 → 只在 `forced-colors: active` 加 `ButtonText` 框）|
| `verify-fonts.mjs` | ⚠ **略過**（寫死 ui-kit.html；本份 `.no-webfonts`）—— 不算通過，KNOWN-ISSUES 10-28 |

## 檔案

```
styles.css                 單一入口
tokens/colors.css          l／d 兩組 → light-dark() 收斂；data-color-scheme 覆寫
tokens/scale.css           --xt-xh-*、字重、Utopia 流體字級、文字網格、icon
components/type.css        🔴 本份識別度
components/layout.css      紅色書脊、with-sidebar、容器查詢、旁注
components/components.css  文章列、引言、Copy 鈕、表格、搜尋、主題切換、探針槽位
components/components.bundle.js  主題切換＋元件產生器（不量字型）
examples/home.html         首頁（文章列＋側欄 icon）
examples/article.html      文章頁（表格、程式碼、引言、旁注）
```
