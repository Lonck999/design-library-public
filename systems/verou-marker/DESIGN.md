---
version: alpha
name: Ebb Numeral
themeReinterpretation: false
description: '清單記號有自己的顏色角色（marker-glyphed 第 2 份）：文章清單的編號是倒數的文章序號（<ol reversed start>），記號色是專屬 token、不跟字色；越舊的那篇編號越安靜 —— 淡出是「近端色 → 遠端色」的混色（color-mix in oklab），不是透明度，遠端色本身 ≥ 4.5:1，所以最舊的那篇也讀得到（地板）；位置用 sibling-index() 算一次、註冊成整數 --en-i、只掛在要淡出的清單的 li 上；不支援 sibling-index() 的瀏覽器整串用靜態安靜色（也 ≥ 4.5:1）；編號用等寬數字、寬視窗懸進左側留白、窄視窗清單左邊距＝「246. 」在出貨字型的寬；正文清單記號＝字色（只有 opt-in 的清單換色）；註腳編號是 counter，在自己的 grid 欄裡靠右。原站 lea.verou.me：記號透明度 1 − 序號 × .05、序號封頂 20 ⇒ 30 篇裡第 19～30 篇（12 篇）的編號畫不出來（像素 0 點）；第 1 篇 alpha .95 也只有 3.82:1；序號變數是對頁上每一個元素宣告的 20 條 :nth-child 規則。'
colors:
  primary: "#FF0067"
  secondary: "#C6004B"
  tertiary: "#FFF4E6"
  neutral: "#FFFDFA"
  background: "#FFFDFA"
  surface: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  heading: "#000000"
  muted: "#676F7E"
  line: "#E3E5E8"
  focus: "#C6004B"
  action: "#C6004B"
  onAction: "#FFFFFF"
  link: "#C6004B"
  markerNear: "#454A54"
  markerFar: "#676F7E"
  markerOriginal: "#737B8C"
  nightPage: "#1F1A14"
  nightInk: "#DEDAD3"
  footer: "#353941"
typography:
  h2:
    fontFamily: 'Inter, system-ui, -apple-system, "Helvetica Neue", Helvetica, sans-serif'
    fontSize: 41.6px
    fontWeight: 800
    lineHeight: 45.76px
    letterSpacing: -1.248px
  h4:
    fontFamily: 'Inter, system-ui, -apple-system, "Helvetica Neue", Helvetica, sans-serif'
    fontSize: 16.64px
    fontWeight: 800
    lineHeight: 19.968px
    textTransform: uppercase
  body:
    fontFamily: 'Vollkorn, "Hoefler Text", Garamond, "Times New Roman", serif'
    fontSize: 20.8px
    fontWeight: 400
    lineHeight: 31.2px
  li:
    fontFamily: 'Vollkorn, "Hoefler Text", Garamond, "Times New Roman", serif'
    fontSize: 20.8px
    fontWeight: 400
    lineHeight: 31.2px
  button:
    fontFamily: 'Inter, system-ui, -apple-system, "Helvetica Neue", Helvetica, sans-serif'
    fontSize: 16.64px
    fontWeight: 700
    lineHeight: 19.968px
    textTransform: uppercase
spacing:
  xs: 4.992px
  sm: 10.4px
  md: 20.8px
  lg: 41.6px
rounded:
  none: 0px
  pill: 9999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.pill}"
    padding: 10.3168px 21.632px 9.152px 21.632px
  link:
    textColor: "{colors.link}"
---

# Ebb Numeral

> 越舊的那篇，編號越安靜 —— 但永遠讀得到。

拆解自 [lea.verou.me](https://api.example.com/)（Lea Verou 個人網站首頁「最新文章」，擷取 2026-12-09，`CAPTURE_SCHEME=light`）。風格分類 **`marker-glyphed`**（第 2 份，2/2 滿額）。bundle 在 `bundles/ebb-numeral/`。

## 為什麼是它（補 dash-hang 的空洞）

BACKLOG 12-08「第 2 份」表第一列 🔴：`::marker` 自己有樣式（色／字重跟內文分開）—— dash-hang 的記號色＝字色（照 ia.net），token 有但沒用到別的值。

選站 `scripts/_mg2-curl-2026-12-09.sh`（文字層 28 站，欄位定義寫在檔頭；正向對照 ishadeed.com MCOL 2 ＝ 手讀原文 2 條）：

| 站 | MCOL | 判讀 |
|---|---|---|
| ishadeed.com | 2 | 12-08 BACKLOG 的候選。讀原文：`.content li::marker{color:#adb5bd}` 只用在頁尾電子報區塊 3 個 li（文章正文 `.prose>ul li{list-style:initial}`）—— 單一實例（G-20 型），不收 |
| frontendmasters.com/blog | 2 | 轉址到 blog.master.dev —— 網域已用（tint-inline）|
| smolcss.dev | 2 | `.smol-list-markers li::marker{color:var(--marker-color)}` 是示範片段 —— 夾具，不收 |
| vitepress／docusaurus | 1 | DocSearch 第三方 |
| docs.astro.build | 1 | 只在 `summary::marker` 與檔案樹 |
| **lea.verou.me** | 2 | `.subtle-markers li::marker` 灰色 token ＋ `[reversed]` 依序號淡出，首頁 30 項在用 ← 收 |

## 原站實測（`scripts/_lo-orig-2026-12-09.mjs`，1280 淺／深、390 淺）

| 量 | 結果 |
|---|---|
| 首頁清單 | `<ol class="subtle-markers posts compact" reversed start="246">` 30 項；AX role `list` |
| `::marker` 色 | `rgba(115,123,140, 1 − i × .05)`；`--index` 由 20 條 `:nth-child(N)`（選擇器是**每一個元素**）給，第 20 項起封頂 20 ⇒ alpha 0 |
| 對比（疊在底上）| 第 1 項 .95 ⇒ 淺 3.82／深 3.80；第 10 項 .5 ⇒ 1.87；第 19 項 .05 ⇒ 1.06 |
| 像素（記號區、色差 > 60 的點）| 第 1 項 197／第 10 項 164／**第 19 項 0（max 20）／第 20、25、30 項 0（max 0）** ⇒ 30 篇裡 12 篇的編號畫不出來 |
| 深色主題 | 記號同一個 `hsl(220 10% 50%)`（沒走 light-dark 的灰階層），字色換成 #DEDAD3 |
| 390 寬 | 記號左緣墨水 x=22（UA 40px padding，沒被裁）|
| `/blog/` 正文清單 | 67 個 li：`decimal`／`disc`／`circle`，記號色＝字色（淺 #000、深 #DEDAD3）|
| `/blog/` 註腳 | `ol` grid ＋ li subgrid（li 不再是 list-item ⇒ 自己數 `counter(footnote)`）、`::before` `justify-self: end`、75% |
| 遮罩 | 0 個（無 cookie／modal）|

## 本份改了什麼

| | 原站 | ebb-numeral |
|---|---|---|
| 淡出 | 透明度 `1 − i × .05`，沒有地板 | `color-mix(in oklab, far p%, near)`，p＝min(i − 1, 10) / 10；**遠端色本身 ≥ 4.5:1**（淺 4.98、深 4.87）|
| 最舊那篇 | 第 19 篇起看不到 | 第 11 篇起停在地板（主張 S1：14/14 ≥ 4.5；P1：第 14 項有墨水）|
| 序號 | 20 條全域 `:nth-child(N) { --index: N }` | `sibling-index()` ＋ `@property --en-i <integer>`，只在 `[data-markers~="fade"] > li`（A5）|
| 不支援 sibling-index() | — | `@supports` 外的靜態 `--en-marker-ink`（＝地板色）；淡出開關可預覽（G1）|
| 深色 | 同一個 50% 灰 | `light-dark()`：近端 30%／80%、遠端 45%／55% |
| 數字 | 比例數字 | `tabular-nums`（三位數同寬，靠右對齊）|
| 窄視窗左邊距 | UA 40px | `--en-num-hang: 2.09em`＝「246. 」在 Vollkorn 的寬（H1-390：記號墨水左緣 ≥ 欄左緣）|
| 寬視窗 | `padding-inline-start: 0`（編號懸進留白）| 同（H1-1280：墨水右緣 < 欄左緣）|
| 正文清單 | 記號＝字色 | 同，寫成 `--en-marker-prose: currentColor`（只有 opt-in 的清單換色）|
| 註腳 | counter ＋ subgrid、`justify-self: end`、字色 | 同結構；編號色走 `--en-marker-ink` |
| 日期等 meta | `--color-gray-medium` 50%（4.18）| 45%（4.98）|
| 標題連結／主按鈕 | magenta oklch(64% .26 10)：連結 3.8、白字按鈕 3.85 | 文字用 `--en-accent-ink`（5.9／6.83）、按鈕底壓暗到白字 6.0；框線仍是原 magenta |

## 特徵 CSS（探針槽位）

`.btn` 是原站 `.cta`（magenta pill、大寫、`0 .15em .5em -.4em` 陰影、hover 漸層流動 `cta-hover`）；`.link` 是文章標題連結；`.figure` 是記號數字（安靜色、等寬數字）；`.panel` 是頁首（`--color-accent2-light2` 底）；`.card`／`.dialogue`／`.input` 原站首頁沒有，照頁面底色寫。

```css
.btn, [data-comp="button"] { padding: 10.3168px 21.632px 9.152px 21.632px; border: 1px solid transparent; border-radius: 9999px; background-color: #C6004B; color: #FFFFFF; font-family: Inter, system-ui, sans-serif; font-size: 16.64px; font-weight: 700; text-transform: uppercase; box-shadow: 0 2.496px 8.32px -6.656px rgba(0, 0, 0, .2); transition: .3s; }
.btn:hover, [data-comp="button"]:hover { scale: 1.05; background-image: linear-gradient(to right, #C6004B, #AE3200, #C6004B); background-size: 200% 100%; animation: cta-hover 2s infinite ease-in-out; box-shadow: 0 .2em 1em -.5em rgba(0, 0, 0, .5); }
@keyframes cta-hover { to { background-position: -200% 0; } }
@property --number { syntax: "<number>"; inherits: false; initial-value: 0; }
@keyframes to1 { from { --number: 0; } to { --number: 1; } }
.link, [data-comp="link"] { color: #C6004B; text-decoration: none; }
.link:focus-visible, [data-comp="link"]:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.figure, [data-comp="figure"] { color: #676F7E; font-variant-numeric: tabular-nums; background: transparent; }
.panel, [data-comp="panel"] { padding: 16px 48px; background-color: #FFF4E6; color: #000000; }
.card, [data-comp="card"] { padding: 20.8px; border-radius: 0; background-color: #FFFFFF; color: #000000; }
.dialogue, [data-comp="dialogue"] { padding: 20.8px; border-radius: 0; background-color: #FFFFFF; color: #000000; }
.input, [data-comp="input"] { padding: 8px 12px; border: 1px solid #676F7E; border-radius: 0; background-color: #FFFFFF; color: #000000; }
```

## 五條紅線

1. **記號只在 `tokens/marker.css`**：全 bundle 只有它寫 `list-style`／`::marker`／`counter-*`／`sibling-index`（A1）；元件不讀記號 token（A2）；JS 只改 `data-markers` 的字（A3）；HTML 0 處 inline（A4）
2. **淡出要有地板**：遠端色本身 ≥ 4.5:1；不准用透明度淡出（負向控制 `orig-alpha`：S1／S2／S4 全紅）、不准把地板拉回原站的 50% 灰（`far-fails`）
3. **序號不對整頁宣告**：`--en-i` 只在 fade 清單的 li（`global-index` ⇒ A5 紅）
4. **正文清單記號跟字**：安靜色只給 opt-in 的清單（`prose-styled` ⇒ S3 紅）
5. **註腳編號靠右、自己一欄**（`notes-left` ⇒ S5 紅）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<ol data-markers="subtle fade hang" reversed start="246">` | `<ol class="subtle-markers">` 然後 20 條全域 `:nth-child` |
| 想更淡 ⇒ 改 `--en-marker-far`，先確認 ≥ 4.5:1 | `color: rgb(… / .05)` |
| 淡出步數改 `--en-fade-steps` | 改步數卻沒改 min() 封頂 |
| 換字型後重量 `--en-num-hang`（主張 H1-390）| 窄視窗讓三位數伸出視窗左緣 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 2、卡片 0 | 原始碼線索 3 個 ＝ 數量吻合；個人網站首頁本來就只有兩顆 CTA、沒有卡片 | 收兩顆 CTA；`.card` 槽位照頁面底色寫 |
| 第三方 | `thirdPartyExcluded` 0；page.html 無 cookie／consent／intercom；`_lo-orig` 遮罩 0 | 乾淨 |
| cssVariables 只量到 1 個 | capture 只量 `:root` 的 computed（KNOWN-ISSUES 11-09 同形）；`theme-modes.json` 量到 32 個 | token 值從 tokens-1／tokens-2.css 原文抄 |
| 間距基數未測得 | 原站用 rem／em（html 130%）| spacing 只收 .24／.5／1／2rem 對應的實量值 |
| 2 個按鈕對比 < 4.5 | 白字 on magenta 3.85、magenta 字 on 底 3.8 | 按鈕底與文字用的 magenta 另開 token（見上表）|
| draft「全站圓角 0 ＋ pill」| 只有 CTA 是 pill | rounded.none／pill |
| 2 組 keyframes | `cta-hover`（hover 漸層流動）、`to1`（`:target` 光暈，`@property --number`）| 都寫進特徵 CSS；bundle 只做 `cta-hover`（`to1` 是錨點跳轉的光暈，本份沒有那個元件）|
| 字型 | Vollkorn／Inter 自架、都是 OFL | 換 Fontsource 5.3.1 latin 可變字重（原封不動）|
| probe-interactive 0 個 | 首頁無互動元件（閱讀時間是 hover／focus-within 才顯示 —— CSS）| 照做；淡出開關是本份加的示範工具 |
