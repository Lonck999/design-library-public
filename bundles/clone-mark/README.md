# Clone Mark

> **換行不是裝飾的終點：每一行都拿到自己完整的底線、底色與漸層。**

拆解自 [polypane.app](https://api.example.com/)（Polypane 瀏覽器官網，Gatsby＋CSS Modules），
擷取 **2026-11-05**。風格分類 `fragment-cloned` —— **新分類第 1 份（1/2）**。

| | |
|---|---|
| 主題檔 | `systems/polypane/DESIGN.md` |
| 擷取存檔 | `captures/polypane/`（2151 元素／617KB CSS／按鈕 14／卡片 10／四支 probe 齊）|
| 缺口量測 | `bash scripts/_gap-2026-11-05.sh`（BF～BL 七組新軸）|
| 選站（真瀏覽器）| `node scripts/_bdb-live-2026-11-05.mjs <url>...`（`W=390`／`W=1280`，52 站）|
| 原站線上實測 | `node scripts/_cm-live-2026-11-05.mjs`（同一元素當場切 clone／slice 量片段）|
| 主張驗證 | `node scripts/_cm-claims-2026-11-05.mjs` → **15/15** |
| 負向控制 | `bash scripts/_cm-negctl-2026-11-05.sh` → **20/20**，每個植入紅在預期那一條 |
| 預覽圖 | `node scripts/shoot-bundle.mjs clone-mark --force` → `assets/preview-ui-kit.png` |
| 看圖第二意見 | `claude -p --allowedTools Read`（capture 兩張、預覽圖三輪）|

---

## 用法

```html
<link rel="stylesheet" href="bundles/clone-mark/styles.css">

<div class="cm-prose">
  <p>Read the <a href="/docs">device presets docs and the full product tour</a>.</p>
  <p>Use <mark>a highlighter that wraps</mark> or <code>inline code</code> anywhere.</p>
</div>
<h1 class="cm-h1">Build <span class="cm-punch">while you build</span>.</h1>
<span class="cm-flow">a ribbon that continues across the break</span>
```

| class | 斷行時 | 為什麼 |
|---|---|---|
| `.cm-link`／`.cm-prose a` | **clone** | 底線是 2px 背景＋2px padding；hover 撐滿成螢光筆，每段都要有自己的留白 |
| `.cm-punch`（`--gold`／`--teal`）| **clone** | `background-clip: text` 的漸層每行從起點色重來 |
| `.cm-mark`／`.cm-prose mark` | **clone** | 圓角＋左右 padding；slice 會在換行處切成直角 |
| `.cm-code`／`.cm-prose code` | **clone** | 同上 |
| `.cm-flow` | 🔴 **明寫 slice** | 要的就是「一條帶子貫穿整句」|
| `.cm-tag` | 不寫 | `inline-block` 不會被切段 |

🔴 **`tokens/fragment.css` 必須最後載入**。

---

## 選站

`status.mjs --quota` 11-04 起全滿、無「未定義分類」異常。先 `grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh` 比對既有 287 列，挑出**沒量過**的七組（BF～BL），寫成 `_gap-2026-11-05.sh`：

| 軸 | bundle | capture | 判 |
|---|---|---|---|
| 🔴 **`box-decoration-break`** | **2**（cjk-measure 一處）| **173**（gov-uk 78、linear 48、vic-gov 12、primer 10、gwern 6…）| 排除 unset/initial/inherit/revert 後仍 **≥8 站** —— 不是 G-20 型單站假象 |
| `background-attachment` | 1 | 48 | retool 8、其餘 ≤4 —— 零散 |
| `:open` | 0 | 49 | valtown 23＋daisy 12＋vercel 11 —— 與既有 `::details-content`／`ua-generated-ui` 重疊 |
| `::scroll-marker`／`::scroll-button(` | 30／49 | 82／36 | 已有（snap-compass、agent-reel）|
| `:lang(`、`text-transform` | 42／68 | — | 已有 |
| `math-*`、`ruby-*`、`background-repeat: space` | ≤3 | ≤1 | 不是缺口 |

### 為什麼 fetch 數字不能直接選站（G-203）

capture 裡 173 筆大多是：gov.uk 的 **`:focus` 才套**（40 條規則，`.govuk-link:focus`）、linear 的漸層字工具類。所以寫了 `_bdb-live` 開真瀏覽器，只認**「computed 是 clone ＋ `getClientRects() > 1` 真的斷行 ＋ 有可見裝飾」**：

| 站 | 390 A | 1280 A | clone 規則 | focus 後 clone | 判 |
|---|---|---|---|---|---|
| **polypane.app** | 2 | 0 | **17** | **131/131** | ✅ 三種用途齊（連結背景底線、漸層字、一處 slice）|
| basecamp.com | 4 | 7 | 2（`mark`、`u`）| 0 | 次選：只有 mark＋SVG 底線兩條規則 |
| health/education.vic.gov.au | 3 | — | 6～10 | 9～15 | 與既有 `vic-gov`（paper-trail）同一套 Ripple |
| zachleat.com | 2 | — | 2 | 2 | 已有 `zachleat-post` capture |
| frontendmasters.com/blog | 1 | — | 2 | 0 | 量少 |
| gov.uk | **0** | 0 | 40 | 0 | 🔴 規則全掛在 `:focus`，而首頁連結在 390／1280 都沒斷行 |
| linear.app | 0 | 0 | 13 | 0 | 漸層字都是單行 |
| 其他 45 站 | 0 | — | 0～2 | 0 | — |

**儀器自證**：`/tmp/_tmp-bdb/fx.html` 夾具（clone span／slice span／`a:focus` clone）→ A=1、C=1、focusA=1，三格都對。

---

## 原站實測（`_cm-live-2026-11-05.mjs`，390 寬）

同一個元素在原站上**當場**把 `box-decoration-break` 改成 slice 再量：

| 元素 | clone 片段寬 | slice 片段寬 | Σ差 |
|---|---|---|---|
| 「Deep dive into our social media previews」| 260.2＋78.7＝338.9 | 203.8＋131.1＝334.9 | **4.0 ＝ 2px×2 邊×(2−1)** |
| 「Polypane Portal」 | 76.1＋50.6 | 74.1＋48.6 | 4.0 |
| 「Polypane on Instagram」（footer，`padding: 0`）| 119.6＋78.2 | 同 | **0** —— clone 宣告了但沒東西可複製 |

漸層字 `.Punchout` 三個實例在 390／1440 都**只有 1 段**：原站另寫了 `white-space: nowrap`。

原站規則逐字（`captures/polypane/styles.css`）：

```css
.link-like, a { font-weight: 600; color: inherit; text-decoration: none;
  background: linear-gradient(rgba(16,175,220,.25), rgba(16,175,220,.25)) 100% 100% / 100% 2px no-repeat;
  padding: 2px; margin: -2px; transition: background-size .25s ease-out;
  -webkit-box-decoration-break: clone; box-decoration-break: clone; }
:is(.link-like, a):focus, :is(.link-like, a):hover { background-size: 100% 100%; }
.Punchout-styles-module--punchout--1aX-t { background: linear-gradient(135deg, rgb(103,178,111), …, rgb(60,176,255)) text;
  -webkit-text-fill-color: transparent; box-decoration-break: clone; white-space: nowrap; }
.responsive-website-test-styles-module--link--1ql2O { display: inline-block; box-decoration-break: slice; … }
```

---

## 主張（`_cm-claims-2026-11-05.mjs`，15/15）

UI kit 的「Clone vs. slice」把同一段標記並排兩欄，右欄 `.cm-slice-demo` 強制 slice ——
**每條像素主張都同時量兩欄，右欄必須呈現 slice 的樣子，否則是取樣器壞了**（自帶正向對照）。

| # | 主張 | 實測 |
|---|---|---|
| ① | 九個探針在 1440 都斷成 ≥2 段（前提，擋 G-195 空集合）| 9/9 |
| ② ×3 | link／mark／code：Σclone−Σslice ＝ (pl+pr)×(段數−1) | 4.00／9.59／10.06（應 4.00／9.60／10.08）|
| ③ | 連結底線＝背景 100% 2px、hover 撐滿 100% 100%、無 text-decoration | ✓ |
| ④ | mark 第一段右上角：clone 露底色（圓角）／slice 是 mark 色（直角）| clone `236,246,253`、slice `189,231,246` |
| ⑤ | 漸層字：clone 第 2 行最左≈第 1 行最左；slice 不是 | clone Δ15.4、slice Δ59.7 |
| ⑥ | `.cm-flow` 明寫 slice，帶子跨行接續 | 第 2 段左端 Δ135.7（不從綠色重來）|
| ⑦ | `.cm-tag` 不宣告 box-decoration-break | 走過 74 條規則；`.cm-link` 命中 1 條當自證 |
| ⑧ | 字色對比 ≥ 4.5，**含漸層字每個停點** | 最低 4.59 |
| ⑨ | Inter 內嵌載入、字重範圍含 900 | `100 900`、h1 900 |
| ⑩ | forced-colors：連結改回 underline、mark 不透明 | ✓ |
| ⑪ | reduced-motion：連結 transition 0s | ✓ |
| ⑫ | print：連結 underline、漸層字無背景 | ✓ |
| ⑬ | 390 寬：本文連結斷行且每段都有 2px padding | ✓ |

### 🔴 今晚踩到的（主張腳本先紅／先綠）

| 現象 | 實查 | 處置 |
|---|---|---|
| ③ 紅：hover 量到 `100% calc(0% + 2px)` | `forcePseudoState` 之後立刻讀，量到 **transition 中途**的值 | 等 400ms 再讀；不是 bundle 錯 |
| `punchnowrap`、`tagslice` 兩個植入**沒紅** | ① nowrap 後只剩 1 段 ⇒ `leftInk` 讀 `rects[1]` 崩潰、**摘要行沒印**，negctl 把「沒摘要」讀成「沒紅」。② ⑦ 的走訪器只看 `.cssRules`，而 `styles.css` 全是 `@import` —— **一條規則都沒走到，⑦ 空集合恆綠** | ① 讀不到段就回 null；negctl 遇到 rc=2 或無摘要行直接判失敗。② 走訪 `CSSImportRule.styleSheet`，並要求同一個走訪器在 `.cm-link` 上找到 clone 當自證 |
| ⑦ 修好後**真紅**：`.cm-tag` 命中 `.cm-link, .cm-prose a` | 標籤也是 `<a>`，在 `.cm-prose` 裡被 prose 規則套上底線、clone、`margin:-2px` | `.cm-prose a:not(.cm-tag)` |
| ⑧ 綠但 `claude -p` 說金色字「整頁最難讀」| ⑧ 量的是 `color`（退路色 4.59），**漸層字畫出來的是停點色**：原站綠 2.46、藍 2.27、金 1.75 | 停點壓深成 `--cm-*-text`（≥4.5）；⑧ 改成量每個停點；植入 `punchbright`／`goldbright` 回原站亮色必紅在 ⑧ |
| ⑤ 停點換深色後**兩欄同時假紅** | 取樣門檻 90 先撿到字左緣的反鋸齒淡邊 | 門檻提到 160（只收實心墨）|

---

## 偏離原站

| 原站 | 本份 | 理由 |
|---|---|---|
| 漸層字停點 `rgb(103,178,111)`→`rgb(60,176,255)` | `#008300`→`#0079B1`（原站自己另外用過的兩個可讀色）| 原站停點在淺底 2.27～2.46，大字 3:1 都不到 |
| `.Punchout { white-space: nowrap }` | 不寫 | nowrap 是「不讓它斷」，跟 clone 要解的問題互斥；390 寬會溢出 |
| `Start Free Trial` 漸層底白字 | 實心 `#0A1530`（原站 CTA-small）| 白字在漸層兩端 3.80／2.89 |
| 只有連結與漸層字 clone | 加 mark、inline code | 兩者都是「有 padding＋圓角＋底色的行內盒」，原站 code 沒 clone（basecamp 的 `mark` 有）|
| inline-block 上寫 slice | 不寫 | 空宣告 |
| `a:focus { border-color }` | `:focus-visible` outline 2px `#1E90FF` offset 2px | 原站 focus 只改 border-color，而 `a` 沒有 border |
| 例頁 `.kit-filled`（固定在 hover 撐滿 ＋ 6px padding）| 只在 UI kit | 平時 2px 底線的 clone 差別肉眼看不出（`claude -p` 兩輪都說「連結看不出差別」），撐滿後才看得見 |

## 字型

Inter（SIL OFL 1.1，`assets/fonts/OFL-Inter.txt`），`embed-fonts.mjs` 從 Google Fonts 內嵌 14 檔 442KB。
🔴 **字重範圍要 `100..900`**：原站 h1／h2／漸層字都是 900；照 agent-reel 的 `300..700` 抓會被夾成 700（⑨、`weight700`）。

## UX-CHECKLIST 第二問：選擇還是預設值？

`claude -p` 第一輪：「**Cards 三欄白卡、色票列、Hero 雙按鈕——換題目可以原封不動搬過去**」。
處置：拿掉三欄卡片組，改成「In running text」雙欄＋「Big type」（漸層字大標配一張卡）；色票標出實際值。
Hero 雙按鈕保留 —— 那是原站的 CTA 形狀，不是本份的識別度。
五種 AI 生成感落點：無暖奶油、無近黑酸綠、非 broadsheet；SaaS 卡片組已移除；**仍有模板感的是 hero**。

## 本份沒有的（第 2 份要補）

- 🔴 **`box-shadow` 跨行**：clone 時每段各畫一份陰影 —— 本份沒有帶陰影的行內元素
- **`:focus` 才套的 clone**（gov.uk 型）：焦點環／焦點底色跨行；本份的焦點環是 outline（本來就逐段畫，不需要 clone）
- **SVG 背景底線**（basecamp `u { background: url(underline.svg) … / 100% .2em }`）—— 手繪感底線在 clone 下每段重新拉伸
- **直排／RTL 下的 clone** —— 片段方向換了，padding 是 inline-start/end
- `::first-line`／多欄（`columns`）裡的片段

## 通用驗證器的結果要怎麼讀

| 驗證器 | 結果 | 讀法 |
|---|---|---|
| `verify.mjs polypane` | 色彩 2/2、主色 5/5、排版 5/5、圓角通過、特徵 CSS 6/6 | 只驗探針頁重現度，**不驗 clone** —— 那是 ②～⑥ 在驗 |
| `check-bundles` | 見 commit 時的實跑 | — |
| `verify-fonts` | Inter 本地載入 | — |
| `audit-render` | `lowContrast: none` | 🔴 它不量 `background-clip: text` 的停點色 —— 原站亮色停點放回去它照樣 none（⑧ 才抓得到）|
| `verify-forced-colors` | 按鈕 2/2（補了 forced-colors border）、行內色 0 | 第一版 0/2：膠囊按鈕靠 box-shadow 與背景，forced-colors 下只剩字 |
| `design.md lint` | 0 error、7 warning（全是 orphaned-tokens）| 與 hydrate-gate 同型 |
