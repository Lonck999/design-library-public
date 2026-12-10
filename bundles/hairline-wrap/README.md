# Hairline Wrap

> **底線畫在陰影上：它跨行時會不會斷，看的是陰影有沒有往兩側長。**

拆解自 [joshwcomeau.com](https://api.example.com/css/center-a-div/) 文章頁（Josh W. Comeau 的 CSS 教學站，Next.js＋Linaria），
擷取 **2026-11-06**。風格分類 `fragment-cloned` —— **第 2 份（2/2）**，補第 1 份 `clone-mark` 的空洞「`box-shadow` 跨行」。

| | |
|---|---|
| 主題檔 | `systems/hairline-wrap/DESIGN.md` |
| 擷取存檔 | `captures/hairline-wrap/`（2866 元素／298KB CSS／按鈕 5／卡片 10／四支 probe 齊）|
| 選站（真瀏覽器）| `W=390 node scripts/_bdb-shadow-2026-11-06.mjs <url>...`（由 `_bdb-live-2026-11-05` 衍生：走訪補 `@import` 子表、加陰影欄）|
| 原站線上實測 | `node scripts/_hw-live-2026-11-06.mjs [url]`（light／dark 兩輪讀 `<html>` 的 `--color-*`、連結與晶片 computed）|
| 原站像素實測 | `node scripts/_hw-pixels-2026-11-06.mjs`（同一元素當場切 clone／slice 截圖比對）|
| 主張驗證 | `node scripts/_hw-claims-2026-11-06.mjs` → **15/15**（連跑 3 次穩定）|
| 負向控制 | `bash scripts/_hw-negctl-2026-11-06.sh` → **19/19**（18 個植入各紅在預期那條＋baseline 全綠）|
| 預覽圖 | `node scripts/shoot-bundle.mjs hairline-wrap --force` → `assets/preview-ui-kit.png` |
| 看圖第二意見 | `claude -p --allowedTools Read`（capture 兩張、預覽圖兩輪）|

---

## 用法

```html
<link rel="stylesheet" href="bundles/hairline-wrap/styles.css">

<div class="hw-prose">
  <p>Flexbox has <a href="/docs">very good browser support across the board</a>.</p>
  <p>Set <code>margin-inline: auto</code>, or link to <a href="#"><code>fit-content</code></a>.</p>
</div>
<aside class="hw-callout hw-callout--warning hw-prose"><p>Links here draw an <a href="#">amber hairline</a>.</p></aside>
<mark class="hw-hit">search match that wraps</mark>
```

| class | 裝飾 | clone？ | 為什麼 |
|---|---|---|---|
| `.hw-link`／`.hw-prose a` | `box-shadow: 0 1.5px 0` | 寫了，**但目前是空宣告** | 陰影只往下、沒有 padding ⇒ 每段本來就只畫自己底下（②）。留著是防呆 |
| `.hw-code`／`.hw-prose code` | 底色＋`2px 6px`＋圓角 3 | **必要** | slice 時斷行處少 6px、角是直的（③）|
| `.hw-hit` 🔸 | `0 0 0 2px` 擴張環 | **必要** | slice 時環在斷行處開口（④）|
| `a > code` | 底線移到晶片 `border-bottom: 2px` | 跟著晶片 | 原站 `:has(> code)` |
| `.hw-callout--*` | 只重設 `--hw-primary` | — | 底線自己換色（⑦）|
| `.hw-kbd` | inline-block | 不寫 | 不會被切段（⑧）|

`<html data-color-mode="light|dark">` 可強制主題；不寫就跟 OS（`light-dark()`）。

---

## 選站

`status.mjs --quota`：只剩 `fragment-cloned` 缺 1。BACKLOG 11-05 列了第 2 份的四個方向，第一名是 🔴 **`box-shadow` 跨行**（`clone-mark` 沒有帶陰影的行內元素）。

`_bdb-live` 有一個 G-204 型的盲區：它算 `rules` 的走訪器只看 `.cssRules`，不走 `@import` 子表。衍生出 `_bdb-shadow-2026-11-06.mjs` 補上，並加兩欄：`Ash`（clone 且斷行且有陰影）、`Csh`（slice 斷行帶陰影）、`shRules`（clone 規則裡有 box-shadow 的條數）。
**儀器自證**：`/tmp/_bdb6/fx.html` 夾具（`@import` 進來的 clone＋陰影 span、inline style 的 slice＋陰影 span）→ `A=1 Ash=1 Csh=1 shRules=1 rules=1`，五格都對。

390 寬，首頁 18 站：

| 站 | A | Ash | Csh | shRules | 判 |
|---|---|---|---|---|---|
| basecamp.com | 4 | 0 | 0 | 0 | 已是 BACKLOG 的「SVG 底線」次選，沒有陰影 |
| **joshwcomeau.com**（首頁）| 0 | 0 | 0 | **1** | 有規則但首頁沒斷 ⇒ 進文章頁量 |
| theverge.com | 0 | 0 | **54** | 0 | 54 個帶陰影的行內元素斷行，**全沒 clone** —— 是反例不是範本 |
| github.blog | 0 | 0 | 0 | 0 | B=10（clone 宣告了、沒斷）|
| piccalil.li、every-layout、smashingmagazine、ishadeed | 0 | 0 | 1～6 | 0 | slice 斷裂、無 clone |
| moderncss、css-tricks、hey、37signals、world.hey、stripe/blog、web.dev、tailwindcss、astro、svelte | 0 | 0 | 0 | 0 | — |

joshwcomeau 文章頁（G-203：選定前開真瀏覽器量頁面上的實例）：

| 頁 | A | **Ash** | rules |
|---|---|---|---|
| `/css/center-a-div/` | **15** | **5** | 2 |
| `/css/interactive-guide-to-flexbox/` | 14 | 2 | 2 |

G-143：`check_prior_verdict.py` —— `captures/` 無此網域；`_cand3d-2026-09-23.sh` 提過它，但那是 3D 維度的候選，與本格無關。

---

## 原站實測

### 規則逐字（線上 CSSOM，`@import` 子表也走）

```css
.a1tdgj4y { color: inherit; font-weight: var(--font-weight-medium); text-decoration: none;
  box-shadow: 0 1.5px 0 var(--color-primary); transition: box-shadow .2s; will-change: transform;
  -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.a1tdgj4y:hover.a1tdgj4y:hover { box-shadow: transparent 0px 0px 0px; }
.a1tdgj4y:has(> code) { box-shadow: transparent 0px 0px 0px; }
html[data-color-mode="light"] .wcnkszl .a1tdgj4y { box-shadow: 0 1.5px 0 var(--color-warning-700); }
:not(pre) .i165vvr1 { display: inline; padding: 2px 6px; margin: 1px -1px; background: var(--color-code-bg);
  border-radius: 3px; letter-spacing: -.5px; font-size: .9375em; box-decoration-break: clone; }
html[data-color-mode="light"] :not(pre) .i165vvr1 { mix-blend-mode: darken; }
html[data-color-mode="dark"]  :not(pre) .i165vvr1 { mix-blend-mode: lighten; }
a .i165vvr1 { border-bottom: 2px solid var(--color-primary); padding-bottom: 0; border-radius: 3px 3px 1px 1px; }
.i6el1g6.b1btlj5u { --color-primary: var(--color-info-500); --color-background: var(--color-info-100); }   /* warning／success 同型 */
```

### 🔴 同一元素切 clone／slice 截圖（`_hw-pixels-2026-11-06.mjs`，390 寬 DPR 2，light）

| # | 元素 | clone vs slice |
|---|---|---|
| ① | 連結「very good browser support」`0 1.5px 0`、2 段 | **位元組相同**（27780／27780）|
| ② | code 晶片「fit-content」、2 段 | 不同 —— 幾何：clone 51.5＋81.1、slice 45.5＋75.1，差 12＝6px×2 |
| ③ | 同一顆連結植入 `0 1.5px 3px` | 不同 |
| ④ | 同一顆連結植入 `padding-inline: 4px` | 不同 |

⇒ **原站連結上的 clone 在目前的樣式下不影響畫面。** 這是本份的核心發現，也是本份跟 `clone-mark` 的分工：
`clone-mark` 示範「有 padding／圓角／漸層的行內裝飾一律 clone」，本份量出那條規則的邊界 —— **陰影只往下長時 clone 與 slice 等價；一往兩側長（模糊、擴張環）或加了 padding 就不等價**。

### 雙主題（`_hw-live`，CDP 強制 `prefers-color-scheme` 兩輪）

原站把整組 `--color-*` 寫在 `<html style>` 上、`data-color-mode` 標主題（JS 依 OS 選）。
`probe-theme.mjs` 報 `dualTheme: false`，而 `_hw-live` 在**載入前**就用 CDP 設好 `prefers-color-scheme` 兩輪：**29 個 `--color-*` 有 28 個不同**（只有 `--color-action` 相同），雙主題成立。
probe-theme 為什麼沒抓到（**推論，未逐行驗**）：讀 `probe-theme.mjs` 440～480 行，它在頁面載入**之後**切 media 與改 `data-color-mode` 屬性；而這個站的色值寫在 `<html style="--color-…">` 上，改屬性不會換掉 inline style、JS 也只在載入時讀 OS 偏好。同 KNOWN-ISSUES 2026-09-25／10-02 兩條假陰性的家族，**未新開條目**（下方「同晚發現」有記）。

---

## 主張（`_hw-claims-2026-11-06.mjs`，15/15）

UI kit 的「Clone vs. slice」把四組標記並排兩欄，右欄 `.hw-slice-demo` 強制 slice（自帶對照）。

| # | 主張 | 實測 |
|---|---|---|
| ① | 八個並排探針在 1440 都斷成 ≥2 段、左右欄段數相同（前提，擋 G-195）| link 4/4、code 2/2、hit 2/2、blur 3/3 |
| ② | 🔴 1.5px 陰影底線：clone／slice **DPR 2 逐像素相同**、DPR 1 最大差 ≤1 階；**模糊陰影 ≥20 階**（取樣器自證）| DPR2 0 px；DPR1 0 或 185 px（max 1）；blur max 76／85 |
| ③ | code 晶片：Σclone − Σslice ＝ 12×(段數−1) | 12.00 |
| ④ | 命中環第一段右緣：clone 是環色、slice 是頁底 | `204,112,0`／`255,255,255` |
| ⑤ | hover（真的滑鼠移動，非 forcePseudoState）：底線變透明、transition box-shadow .2s | ✓ |
| ⑥ | 連結包 code：連結陰影透明、晶片 `border-bottom: 2px solid primary`、圓角 3 3 1 1 | ✓ |
| ⑦ | callout 只換 `--hw-primary`：info／warning 裡的連結命中的規則與正文**完全相同**、底線色＝該語意色 | 走過 82 條；warning `204,112,0` |
| ⑧ | `kbd`（inline-block）不宣告 box-decoration-break；自證：code 命中 1 條 | ✓ |
| ⑨ | OS 淺／深各自正確；`data-color-mode=dark` 在淺色 OS 下強制成立 | light `#FFF`／`#4242FA`／darken；dark `#0D0F12`／`#809FFF`／lighten |
| ⑩ | 兩個主題：文字 ≥4.5（含 disabled）、**連結底線對底色 ≥3**（字色＝正文色，線是唯一線索 ⇒ WCAG 1.4.11）| 最低：文字 4.94（hero meta）、線 3.22（light warning）|
| ⑪ | forced-colors：連結 underline、命中環改 outline | ✓ |
| ⑫ | reduced-motion：連結 transition 0s | ✓ |
| ⑬ | print：連結 `box-shadow: none`＋underline | ✓ |
| ⑭ | 390 寬：正文連結斷 3 段；晶片每個斷點多 12px | ✓ |
| ⑮ | 零載入：無 `@font-face`、無字型檔、堆疊首位 Wotfard／Cartograph CF | ✓ |

### 🔴 今晚踩到的（主張腳本先紅）

| 現象 | 實查 | 處置 |
|---|---|---|
| ④⑥⑦ 量到的「環色／primary」是 `0,0,0` | `getPropertyValue('--hw-primary')` 回的是**未解析的 `light-dark(#4242FA, #809FFF)` 字串**，canvas 吃不下就留在黑色 | 新增 `varRGB()`：在該元素裡插一個 `color: var(--x)` 的子節點讓瀏覽器解析 |
| ⑥ 真紅：連結包 code 時陰影沒消失 | `.hw-prose a:has(> code)`（0,1,2）**輸給**主規則 `.hw-prose a:not(.hw-btn):not(.hw-skip)`（0,3,1）| 覆寫規則帶同一條 `:not()` 鏈；植入 `hasweak` 必紅在 ⑥ |
| ⑫ 真紅：reduced-motion 下 transition 仍 .2s | 同一個特異度坑 —— 我**同一晚寫了兩次** | 同上；植入 `rmweak` |
| ⑬ 紅：print 下陰影 `rgba(…,.075) 0 0.113px` | 切到 print 時陰影在 **transition 中途** | print 區塊加 `transition: none` |
| ⑨ 紅：強制 dark 後底線 `116,141,254` | 等 100ms，transition .2s 沒走完 | 等 450ms；還原用重開頁不用刪屬性（刪屬性又觸發一次 transition，汙染下一條）|
| ⑦ 紅：info 底線跟正文「沒換色」| 原站 light 的 info-500 `#4433FF` 與 primary `#4242FA` **本來就只差 Δ16** | 判準錯不是 bundle 錯：info 只驗「＝自己的 accent」，「確實換色」交給 warning（Δ>30）|
| ② 3 次裡 2 次紅：差 185 px、全在同一列、每個差 1 階 | DPR 1 下 1.5px 落在半個像素列上，clone 與 slice 兩條繪製路徑的抗鋸齒偶爾差 1 | **不降門檻**：改成 DPR 2 必須逐像素相同（1.5px＝3 裝置像素，沒有半像素）＋DPR 1 只容許 ≤1 階；模糊對照必須 ≥20 階 |
| ⑩ 第一版 light warning 底線 1.93、hero 底線 2.37 | 同上 `varRGB` 的問題 —— 量到的是退回的黑色 | 修好後 3.22／4.88 |

---

## 偏離原站

| 原站 | 本份 | 理由 |
|---|---|---|
| 主題色寫在 `<html style>`，JS 選 | `light-dark()` ＋ `[data-color-mode]` 強制 | 不需要 JS；原站的屬性介面保留 |
| 只有連結與 code 兩種 clone | 加 🔸 `.hw-hit` 擴張環 | 原站唯一的陰影裝飾 clone／slice 等價 —— 只收它的話「box-shadow 跨行」只示範了不需要的那半 |
| `a:focus-visible { outline: 2px auto }` | `outline: 2px solid` | `auto` 樣式各瀏覽器不同；solid 才量得到 |
| warning callout：light 單獨覆寫底線為 warning-700 | 一個 `--hw-warning-accent: light-dark(#CC7000, #FFAA00)` | 同一件事，一條寫完 |
| Submit `2.25rem` 方鈕、14px 字 | `min-block-size: 44px`、16px | 原站那顆是 newsletter 表單的圖示鈕；44px 是觸控下限 |
| 沒有 disabled | 🔸 實心 `--hw-rule` 底 | 第一版 `opacity: .5` 在 dark 下亮黃變橄欖、字讀不出（`claude -p` 抓到）|
| 卡片標題 `color: inherit` 寫 inline style | `.hw-course-title` | inline style 會被 `verify-forced-colors` 當成「JS 設的顏色」；也**不能**叫 `hw-card__title`（`[class*="card"]` 子字串誤判，KNOWN-ISSUES 10-10／10-16）|

## 字型

零載入（見 `.no-webfonts`）：Wotfard（Atipo）與 Cartograph CF（Connary Fagen）都是商用零售字型，repo 會推上 GitHub ＝ 再散布。
Sriracha（OFL）原站只用在手寫註解，本份沒有那個元件。**本份的識別度不在字型**，⑮ 守住零載入。

## UX-CHECKLIST 第二問：選擇還是預設值？

`claude -p` 看預覽圖：「**環那列是唯一一眼就看得出來的差異**」、「1.5px 那列兩欄一樣 —— 這也正是註腳自己寫的」。
⇒ 對照區的設計是對的：第一列刻意兩欄相同（對照組），後三列才有差。
她另指出 **hover 讓唯一的線索消失、方向跟一般相反**：那是原站的選擇（`box-shadow: transparent`），本份照收並寫進 DESIGN.md Do/Don't 的脈絡，不改。
⚠ 她提到 hero「which」上方可能有雜點 —— 裁切重看後**沒有**（她自己也說縮圖可能平滑掉 1～2px，未用像素掃描排除）。

## 本份沒有的（這個分類的剩餘空洞）

- **`:focus` 才套的 clone**（gov.uk 型）：焦點底色跨行 —— 兩份的焦點環都是 outline
- **SVG 背景底線**（basecamp `u { background: url(underline.svg) … }`）
- **直排／RTL 下的 clone**
- `theverge.com` 的 54 個「帶陰影但 slice 斷裂」是現成的**反例樣本**，若要做「沒處理會怎樣」的教學可以回來量

## 通用驗證器的結果要怎麼讀

| 驗證器 | 結果 | 讀法 |
|---|---|---|
| `verify.mjs` | 色彩 2/2、主色 4/4、排版 6/6、圓角通過、**特徵 CSS 2/3** | 🔴「元件邊框」**留紅不補**：原站那筆 border 是主題切換圖示的 SVG `stroke-width: 2px`（`svgPaint` 把 stroke 翻成 border 語彙），線上 `border-top-width` 是 0；原站卡片與 Submit 都沒邊框。塞一條 border 進探針槽位等於捏造（同 genko-cell 處置）|
| `check-bundles` | 見 commit 時的實跑 | — |
| `verify-fonts` | 無外部請求、無 404；`document.fonts` 0 —— 零載入的預期 | — |
| `audit-render` | light／dark 都 `lowContrast: none` | 🔴 它**不量 box-shadow 底線的顏色** —— 本份連結的唯一線索就是那條線，⑩ 才量得到 |
| `verify-forced-colors` | 按鈕 2/2、卡片 2/2、焦點 8/8、行內色 0 | 第一版行內色 2（例頁 `style="color:inherit"`）、改名後卡片 2/4（`hw-card__title`）—— 兩次都是例頁的寫法 |
| `design.md lint` | 0 error、5 warning（全是 orphaned-tokens）| 雙層寫法的預期（README 根目錄 251 行）|
