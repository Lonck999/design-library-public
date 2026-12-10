# Body Double

> **替身只改「跟正式字型不一樣」的那幾項。
> 等寬對等寬，字寬本來就一樣 —— size-adjust 寫了也是 100%。**

拆解自 [astro.build](https://api.example.com/)（Astro 官網首頁），擷取 **2026-10-23**。
風格分類 `metric-matched-fallback` —— **第 2 份（2/2）**，第 1 份是 [`understudy`](../understudy/README.md)（lemonde.fr）。

主題檔：[`systems/astro/DESIGN.md`](../../systems/astro/DESIGN.md)
（capture slug 是 `astro`，bundle 名是 `body-double`）

---

## 跟第 1 份的分工（G-153：第 2 份要補空洞，不是再做一個新聞站）

| | understudy（lemonde.fr）| **body-double（astro.build）** |
|---|---|---|
| 站的類型 | 報紙、長文 | 🔴 **產品站**（UI 字級、行高寫明）|
| 描述子 | 每個替身四項全寫 | 🔴 **每個替身寫的數量不同**：4／2／1 |
| 等寬字 | 沒有 | 🔴 **有**（MD IO → Courier New，只改行盒）|
| 可變字型 | 每個字重一組 | 🔴 **同一支字型兩個寬度 ＝ 兩組替身** |
| 主題 | 雙主題 | 原站只有深色 |

BACKLOG 10-22 列的三個空洞方向：「產品／UI 站」「等寬字型的替身」「只有 size-adjust 的半套當對照」——
本份的 obviously-fallback（size-adjust ＋ line-gap、沒有 ascent／descent）正好是第三個方向的現成例子，
所以三個方向一站補齊。

---

## 原站的寫法（逐字）

```css
@font-face { font-family: inter-fallback; src: local(Arial);
  ascent-override: 90.2%; descent-override: 22.48%; line-gap-override: 0%; size-adjust: 107.4%; }
@font-face { font-family: obviously-fallback; src: local(Verdana);
  size-adjust: 112%; line-gap-override: 19%; }
@font-face { font-family: md-io-fallback; src: local(Courier New);
  line-gap-override: 7%; }
```

**從寫法歸納出來的規則（原站沒有文件說明，這是本份的推論）**：
描述子只寫「系統字跟正式字型不一樣」的那幾項 ——

- MD IO 與 Courier New 的 advance 都是 0.600em（fontTools 實測）⇒ 不需要 size-adjust
- Obviously 是寬體，挑比 Arial 寬的 Verdana 來接（英文字頻加權平均字寬 Verdana Bold 0.5747 vs Arial Bold 0.4838，`_bd-metrics` 輸出）⇒ 只需要小幅 size-adjust

🔴 **判斷「可不可以省」要跟系統字自己的值比，不是跟 0 比**：描述子沒寫時，瀏覽器用的是
系統字自己的 hhea。Arial 的 lineGap 是 3.27%，所以 `line-gap-override: 0%` **不寫就壓不掉**
（負向控制②：48px 行盒 +2px、96px +3px）。

---

## 為什麼是這站（選站紀錄）

`status.mjs --quota` 四格缺口：vertical-writing／metric-derived-spacing／cjk-line-breaking
三格 BACKLOG 09-28／10-04／10-06 已實測封鎖；第四格 metric-matched-fallback 是 10-22 才開的新分類（1/2）⇒ 補它。

```bash
node scripts/_cand-fallback-2026-10-22.mjs <url>...   # 10-22 的候選器（已去重，G-191）
```

本晚另掃約 75 站（10-22 未掃的 SaaS／框架官網／歐洲報紙；`core=0` 不列）：

| 站 | core | 軸 | 判定 |
|---|---|---|---|
| **astro.build** | **23** | 4/4 | ✅ 三個替身 3 種寫法、`gen=0`、HTML 裡 `/_next/` 0 處、無 `__variable_` class |
| intercom.com | 75 | 4/4 | ❌ 量最大，但 6 個替身**全部**寫 `line-gap-override: 0.0%`，且等寬 `DmMono Fallback` 接的是 **Arial**、size-adjust **131.49%** |
| raycast.com | 30 | 4/4 | ❌ 同上：`jetBrainsMono Fallback` → Arial、**131.49%**；`/_next/` 479 處 |
| tailwindcss.com | 28 | 4/4 | ❌ 同上：`plexMono Fallback` → Arial、**131.49%**；`/_next/` 419 處 |
| 1password.com | 14 | 4/4 | ❌ `agileMono Fallback` → Arial、**131.49%**；HTML 有 `__variable_*`（next/font）|
| figma.com | 20 | 4/4 | ❌ BACKLOG 10-22 推的第一候選。HTML 有 `__variable_1a606a`（next/font）；`figmaSans`／`figmaMono` 兩個替身**四個數字完全相同**（等寬字用比例字的數字）|
| lefigaro.fr | 28 | 4/4 | ❌ 又一個法文報紙 —— 跟 understudy 重疊 |
| bbc.com | 24 | 4/4 | 保留：Reith Sans 的 `ascent-override: normal` 是「只改字寬」的半套，但仍是新聞站 |
| polygon.com | 20 | 4/4 | 保留：一支字型兩個字重，跟 understudy 同形 |

🔴 **四站的等寬替身都是「Arial ＋ size-adjust 131.49%」**（intercom／raycast／tailwind／1password，逐站 `V=1` 印出）：
不管正式字型是 JetBrains Mono、DM Mono、IBM Plex Mono 還是 1Password 自己的字，**數字一模一樣** ——
等寬字 advance 都是 0.6em，拿 Arial 去除就是同一個比值。figma 的等寬替身則**直接沿用比例字那組**（98.16%）。
兩種都是「替身一律接 Arial」的產生器指紋（推論：與 next/font `adjustFontFallback` 的行為相符，未讀其原始碼），不是作者決定。
對照 astro 的 `md-io-fallback` 接 Courier New、只寫 line-gap —— **那才是有人看過字型之後做的選擇**。

⚠️ 候選器的 `gen` 欄只認 `__X_Fallback_hash` 這種 **family 名**；next/font 允許自訂 family 名，
所以上面幾站 `gen=0` 仍可能是產生器輸出。**要另看 HTML 的 `/_next/`、`__variable_` 與「等寬字是不是也接 Arial」**（已記 BACKLOG）。

`check_prior_verdict.py astro.build` ⇒ captures/ 無既有記錄；`_cand-2026-09-25/26.sh` 只把它列進
view-transitions 的掃描清單，`transit-sequence` README 記錄它那一軸是 0 —— **不是否決，是別的維度沒有**。

---

## 原站實測（`node scripts/_as-origin-2026-10-23.mjs`，14/14）

**前提**：全頁 285 個文字元素，`line-height: normal` 是 **0 個**。
⇒ 原站的行高全部寫明，替身的 ascent／descent 只影響字在行盒裡的位置，版面跳不跳只看**字寬造成的折行數**。

同一串英文、同字級、300px 寬，排三次：

| 堆疊 | normal 行盒 real / fb / raw | normal 段高 real / fb / raw | 原站行高下段高 |
|---|---|---|---|
| Inter 300 16px | 20 / **19** / 18 | 120 / **114** / 108 | 144 / 144 / 144 |
| Obviously 36px | 44 / 🔴 **57** / 44 | 968 / 🔴 1140 / 704 | 990 / 900 / 720 |
| MD IO 14px | 17 / **17** / 16 | 119 / **119** / 112 | 119 / 119 / 112 |

**首頁真實版面**（三寬 390／768／1440，所有含替身堆疊的區塊元素＋整頁 `scrollHeight`）：

| | 整頁高三寬加總跳動 |
|---|---|
| 只剩替身 | **0px** |
| 沒有替身 | 33px（全部在 390 寬：Obviously 區塊 411 → 378）|

### ⚠️ 原站自己的不完美（不斷言、只記錄）

- 🔴 **obviously-fallback 的 `line-gap-override: 19%` 加太多**：`line-height: normal` 下行盒 57 vs 正式 44。
  因為原站**行高一律寫明**，這個誤差在首頁看不出來 —— 拿去 `line-height: normal` 的地方就會跳。
- Obviously 在原站行高下 300px 寬段高 900 vs 正式 990（少兩行）：size-adjust 112% 讓 Verdana 還是比 Obviously 窄。
  首頁標題容器比 300px 寬得多、折行數沒變，所以 scrollHeight 照樣 0 跳。
- MD IO 單行寬：替身 848.55 ＝ 裸 Courier New 848.55（size-adjust 確實沒寫）、正式 848.41（差 0.017%）。

### 量測器的錯（交付前抓回）

🔴 **第一版把 `display: inline` 的元素算進「版面高度」**：Obviously 群組「只剩替身跳 +30」，
逐元素診斷後**全部來自 8 個 inline `<strong>`**（每個 +5px），區塊元素一個都沒動。
inline 元素的 `getBoundingClientRect().height` 是**內容區**（ascent＋descent），
行高固定時它變高**不會推動任何版面** ⇒ 量到的是「字型度量本身」，不是「版面跳動」。
改成只算非 inline 元素＋整頁 `scrollHeight` 後：30 → 0。
（第一版的結論是「有替身跳得比沒替身多（90 vs 72）」—— 沒抓到的話會寫成「原站替身反而有害」。見 AGENT-LESSONS G-192。）

---

## 本份的數字是算出來的（不是抄原站的）

原站 **Obviously**（OH no Type）與 **MD IO**（Mass-Driver）是商用字型，不可內嵌
（本 repo 會推上 GitHub ＝ 再散布）。Inter 是 OFL，但為了保留「展示字與內文是同一個 family 的兩個寬度」這個結構，
本份用一支有 `wdth` 軸的字型同時擔兩個角色：

| 原站 | 本份 | 授權 | 來源 |
|---|---|---|---|
| Obviously（寬體展示）| **Mona Sans** `wdth 125` | OFL-1.1 | 沿用 `anchored-overlay` 已內嵌的 VF |
| Inter（內文）| **Mona Sans** `wdth 100` | OFL-1.1 | 同上（同一個檔）|
| MD IO（等寬）| **IBM Plex Mono** | OFL-1.1 | 沿用 `typeset-flow` 已內嵌的檔 |

```bash
~/.hermes/hermes-agent/venv/bin/python scripts/_bd-metrics-2026-10-23.py
```

同 understudy 的公式，多兩件事：

1. 🔴 **省略判斷**：每個描述子跟「系統字自己的值」比，差 < 0.5 個百分點就不寫
   - Display → Verdana Bold：省 `line-gap-override`（兩邊都 0）
   - Sans → Arial：🔴 **四項全寫**（Arial lineGap 3.27%，要用 0% 壓掉）
   - Mono → Courier New：省 `size-adjust`（算出 99.98%）與 `line-gap-override`
2. 🔴 **opsz 釘在實際字級**：Mona Sans 有 `opsz` 軸、`font-optical-sizing` 預設 `auto` ＝ opsz 跟著 px 走。
   第一版釘在軸預設值 0，內文平均字寬 0.4647；瀏覽器在 16px 實際用 opsz 16 ＝ 0.4551（**差 2.1%**）。
   改釘內文 16、展示字 36（展示字 opsz 24→48 平均字寬只變 0.4%，一組就夠）。

⚠️ **省略的代價**：「系統字自己的值」是在這台 macOS 的字型檔上量的。Windows／Linux 的 Arial、Courier New
度量若不同，省掉的那一項就不再是 0 誤差。原站也接受了這個代價。**要零假設就四項全寫 —— 那是 understudy 的寫法。**

---

## bundle 實測（`node scripts/_bd-claims-2026-10-23.mjs`，43/43）

| 組 | normal 行盒 real / fb / raw | normal 段高 real / fb / raw | 48px 行盒 | 96px 行盒 |
|---|---|---|---|---|
| Display 700 36px（stretch 125%）| 51 / **51** / 44 | 765 / **765** / 660 | 67 / **67** / 58 | 136 / **136** / 117 |
| Sans 400 16px | 22 / **22** / 18 | 110 / **110** / 90 | 67 / **67** / 55 | 136 / **136** / 110 |
| Sans 600 16px | 22 / **22** / 18 | 110 / **110** / 90 | 67 / **67** / 55 | 136 / **136** / 110 |
| Mono 400 14px | 18 / **18** / 16 | 108 / **108** / 96 | 62 / **62** / 54 | 124 / **124** / 109 |

例頁 `home.html` 15 個區塊、三個寬度：**只剩替身跳 0px、沒有替身跳 72.8px**；整頁 scrollHeight 0 ／ 73。

### 負向控制（`bash scripts/_bd-negctl-2026-10-23.sh`，6/6）

| 植入 | 必須掉的主張 |
|---|---|
| Display 拿掉三個描述子 | Display ③ normal 行盒高 |
| 🔴 Sans 400 拿掉 `line-gap-override: 0%`（「0 就可以省」）| Sans400 **③c 大字級** |
| Mono 誤加 `size-adjust`（「四項都寫比較保險」，抄了 Sans 的值）| Mono：只寫 ascent／descent ＋ ③b 寬度 |
| 展示字只拉寬、不換替身（h1–h3 改用內文堆疊）| 整頁 scrollHeight（實測跳 71px）|
| 堆疊拿掉替身 | `auditStacks()` 例頁 0 筆 |
| bundle.js 植入 `fonts.ready.then` | 紅線 |

🔴 **第二條逼出一條新主張**：第一版沒有 ③c。拿掉 Sans 的 `line-gap-override: 0%`，16px 行盒 22 → 23，
**只差 1px，被 ③「≤ 1px」吃掉**，量測層全綠、只剩宣告層的 ① 紅 —— 等於「量測根本沒驗到 line-gap」。
診斷 14～96px：差距隨字級線性長大（16px +1、48px +2、96px +3），16px 被整數取整吃掉。
⇒ 加 ③c：48px 與 96px 要求 **0 差**（本份數字是從字型檔算的，理論上就該 0）。

還原：快照逐檔 `cp` 回去、md5 逐位元相同、還原後全綠。

---

## 檔案

```
styles.css                   單一入口（@import 五支）
tokens/fonts.css             🔴 本份識別度全在這支：正式字型、4 個替身、3 條堆疊
tokens/colors.css            單一深色主題（原站 astro-* 色票逐字）
tokens/scale.css             間距／圓角／字級（行高一律寫明）
components/layout.css        基礎元素（h1–h3 走展示堆疊＋font-stretch 125%）
components/components.css    按鈕兩種、卡片、徽章、指令列＋複製鈕、下拉面板、skip link、三欄對照
components/components.bundle.js
examples/home.html           首頁：徽章、大標、導言、兩顆按鈕、指令列、三張卡、程式碼
examples/ui-kit.html         🔴 三組三欄對照（各附「省略了哪幾項」）＋按鈕＋卡片＋面板
assets/fonts/                Mona Sans VF、IBM Plex Mono（各附 OFL.txt）
```

### 用法

```html
<link rel="stylesheet" href="styles.css">
<h1>…</h1>                                   <!-- 自動走展示堆疊 -->
<button class="bd-btn bd-btn--light"><span>Get Started</span></button>
<script src="components/components.bundle.js"></script>
<script>
  console.table(BodyDouble.auditStacks());   // 應為空陣列
  console.table(BodyDouble.auditStretch());  // 應為空陣列：拉寬了卻用內文替身的元素
</script>
```

### 🔴 三條紅線

1. **省略要比「系統字自己的值」，不是比 0** —— 負向控制②
2. **同一個正式字型兩個寬度 ＝ 兩條堆疊** —— 只寫 `font-stretch: 125%` 不換替身，字型到之前用的是 Arial（`auditStretch()` 會抓；負向控制④整頁跳 71px）
3. **替身 `src` 只准 `local()`；不准用 JS 等字型**（`assertNoFontLoadingHacks()` 會 throw）

---

## 偏離原站（逐條）

| 偏離 | 理由 |
|---|---|
| 正式字型換成 Mona Sans（兩個寬度）／IBM Plex Mono | Obviously、MD IO 是商用字型不可再散布 |
| 四組數字全部重算 | 換了正式字型，原站數字失效 |
| 🔴 漸層紫端 `#b845ed` → `#ad29ea` | 原站兩種用法都不到 AA 4.5：白字在漸層底上 4.11、漸層字在白底上 4.11、在 hover 底 `#f2f6fa` 上 3.78（python WCAG 公式）。同色相只降明度 ⇒ 4.90／4.90／4.52。⚠ 16px／500 **不算** WCAG 大字（要 ≥18.66px 粗體），不能拿 3:1 當理由不改 |
| `.bd-btn--primary` 框改透明（原站 `border-style: none`）| forced-colors 下底圖被拿掉，透明框會變成 CanvasText，按鈕才有邊界 |
| `.bd-btn--light` 的漸層字加 `@media (forced-colors: active)` 退路 | `bg-clip-text ＋ color: transparent` 在高對比模式下底圖被拿掉 ⇒ 字整個消失 |
| 導言寫成 `.bd-lead` class，不寫行內色 | forced-colors 接管不了行內 `style="color:…"`（verify-forced-colors 報出）|
| `.bd-btn:disabled` | 補：原站無 disabled 規則 |
| `.bd-swap` 三欄對照 | 補：替身在字型載入後就退場，一般瀏覽下看不見（同 understudy／capline-trim 的理由）|
| 只拆有替身的三條堆疊 | 原站 285 個文字元素中 177 個第一順位是 Tailwind 預設 `ui-sans-serif`（導覽、頁尾）—— 那些沒有替身問題 |

---

## 量測器的錯（已記 KNOWN-ISSUES）

- `verify-forced-colors.mjs` 報「卡片 3/9 有邊界」—— 🔴 **KNOWN-ISSUES 2026-10-10／10-16 OPEN 第四站再發**：
  `[class*="card"]` 命中 `bd-card__title`／`bd-card__desc` 子元素。
  本份另跑 `node scripts/_bd-forced-2026-10-23.mjs`（只算最外層，沿用 `_us-forced` 的做法）：
  home 命中 9 → 最外層 3、沒邊界 0；ui-kit 命中 3 → 最外層 1、沒邊界 0。
- `verify-no-nested-css-comments` 全庫 1 紅是**既有** `radix-input`（`content: "單一輸入裝置"`），非本份。
- `theme-modes.json` `dualTheme:false` 與原站一致（無 prefers-color-scheme、無切換屬性），本份只做一套。
- draft warning「4 個按鈕對比低於 AA」：🔴 我初版寫成「4 個都是 logo 圓點」——**沒查就寫，錯了一半**
  （見 AGENT-LESSONS G-192）。實查：React／Vue 是 logo 圓點；Get Started／Trending 是 `color: transparent` 的漸層字。
