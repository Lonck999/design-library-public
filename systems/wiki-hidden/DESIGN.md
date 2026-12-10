---
version: alpha
name: Tucked Label
themeReinterpretation: false
description: '圖示按鈕的名字永遠寫在按鈕裡：<button class="tl-btn tl-btn--icon-only"><span 圖示></span><span>主選單</span></button>。「只剩圖示」是父層的修飾類，hidden.css 用結構選擇器 `.tl-btn--icon-only > span + span` 把第二個 span 收進 1px（display:block＋position:absolute !important＋1×1＋margin -1px＋border/padding 0＋overflow:hidden＋clip:rect(1px,1px,1px,1px)＋user-select:none —— 原站 Codex mixin 原樣，只有 position 是 !important、沒有 clip-path、沒有 nowrap）。拿掉修飾類、markup 一個字不改，按鈕就長回有字的版本（原站實測 6 顆：22→158、22→199、32→142…）。名字只有一個來源：內容；控制項不另寫 aria-label（原站下拉的假按鈕是 checkbox 的 aria-label＋label 裡的隱藏 span 兩份同字，本份只留一份），title 只當描述（原站 Save：名稱「Save」、title「Add this page to your saved items」）。目錄展開鈕的名字由章節名產生、不隨狀態改字，狀態交給 aria-expanded（收合轉 -90°）。隱藏的宣告全 bundle 只有一份：圖示按鈕的標籤、引用回連前的「跳回引用處：」、未聚焦的 skip link 共用一串選擇器 —— 原站同一個 mixin 被三份樣式表各自展開，頁上 19 個隱藏元素有 3 種簽名（cite 那份多了 top:-99999px、margin 0）。skip link 還原成普通連結：static／inline、#36C、底線、2px #36C 外框、無底色，在文件流裡把頁首推下去。視覺沿用 Vector 2022／Codex：正文 sans-serif 16/26、h1／h2 襯線 400、quiet 按鈕透明底＋1px 透明框（forced-colors 下變成看得見的按鈕邊界）、hover #EAECF0、按下 #DADDE3、聚焦 1px #36C 框＋1px 內陰影、圓角 2px、圖示用 mask＋currentColor（forced-colors 下改 ButtonText）。拆解自 en.wikipedia.org/wiki/Typography（Vector 2022 ＋ Codex），擷取 2026-11-22（只做淺色），風格分類 visually-hidden 第 2 份。'
colors:
  primary: "#3366CC"
  secondary: "#F8F9FA"
  tertiary: "#EAECF0"
  neutral: "#A2A9B1"
  background: "#FFFFFF"
  surface: "#F8F9FA"
  surfaceAlt: "#FFFFFF"
  text: "#202122"
  ink: "#202122"
  heading: "#202122"
  muted: "#54595D"
  line: "#A2A9B1"
  focus: "#3366CC"
  action: "#3366CC"
  onAction: "#FFFFFF"
  accent: "#404244"
typography:
  h1:
    fontFamily: '"Linux Libertine", Georgia, Times, "Source Serif 4", "Noto Serif TC", "Songti TC", serif'
    fontSize: 28.8px
    fontWeight: 400
    lineHeight: 39.6px
  h2:
    fontFamily: '"Linux Libertine", Georgia, Times, "Source Serif 4", "Noto Serif TC", "Songti TC", serif'
    fontSize: 24px
    fontWeight: 400
    lineHeight: 33px
  h3:
    fontFamily: 'sans-serif, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 19.2px
    fontWeight: 700
    lineHeight: 30.72px
  body:
    fontFamily: 'sans-serif, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
  button:
    fontFamily: 'sans-serif, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
rounded:
  none: 0px
  sm: 2px
components:
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 16px 24px 24px 24px
---

# Tucked Label

> **圖示按鈕的名字永遠寫在按鈕裡；「只剩圖示」是父層的修飾類，由結構選擇器 `> span + span` 把標籤收起來。拿掉修飾類，同一份 markup 就是有字的按鈕。名字只有一個來源（內容），title 只是描述。隱藏的宣告全 bundle 只有一份。**

拆解自 en.wikipedia.org/wiki/Typography（Vector 2022 ＋ Codex），擷取 2026-11-22。風格分類 `visually-hidden` —— **第 2 份**。bundle 名 `tucked-label`。

## 為什麼選這站（G-153：補第一份的空洞）

`unseen-cue`（GOV.UK）的空洞清單（BACKLOG 11-21「第 2 份」表）第一列是 🔴 **圖示按鈕的名稱**（那份沒有 icon-only 按鈕）。
`node scripts/_vh-live-2026-11-21.mjs --self-test <6 站>`（self-test 正向控制照預期 VH=5 CLIP=4 OFF=1 NOWRAP=4 REVEAL=1/2）：

| 站 | VH | clip | 離屏 | 角色 |
|---|---|---|---|---|
| **Wikipedia Typography** | 20 | 19 | 10 | **btn 5**、link 11、form 2、self 1 ← 選它 |
| gov.uk 首頁 | 7 | 6 | 0 | btn 3（Search GOV.UK）、head 2 —— 跟第 1 份同一套 |
| github.com/features | 11 | 11 | 0 | head 3、link 7 —— 沒有 btn |
| theguardian.com | 3 | 3 | 0 | btn 1 |
| bbc.com/news | 6 | 0 | 1 | 幾乎沒有 clip 型 |
| Codex 按鈕示範頁 | ✗ 載入失敗 | | | |

（Wikipedia 的 1 個 `noscript` 被量測器算進 VH —— KNOWN-ISSUES 11-21 WATCH；`_wh-orig` 已排除 title／noscript，實數 19。）

## 原站實測（`node scripts/_wh-orig-2026-11-22.mjs` → `captures/wiki-hidden/_wh-orig.json`）

| 欄 | 量什麼 | 結果 |
|---|---|---|
| A | 隱藏元素 computed 簽名 | 19 個、**3 種簽名**：skip link 1（margin -1px、normal）、圖示按鈕標籤 8（margin -1px、nowrap 從按鈕繼承）、`cite-accessibility-label` 10（margin 0、`top:-99999px`）|
| B | icon-only 按鈕 | 21 顆（1280 寬可見 8）；`<button>`（目錄展開鈕）名稱來源 `contents`＝隱藏 span 的字 |
| B2 | 拿掉 `--icon-only`（markup 不動）| 6 顆全部長回字：32→142、22→158、22→199、22→208、22→165、22→180 |
| C | 800／1280／1680 寬 | 可見 icon-only 11／8／8（窄版多了 Search、Appearance、目錄開關）|
| D | 複製 | 選取引用那條 → 不含「Jump up to:」（`user-select:none` 來自 `.mw-cite-backlink, .cite-accessibility-label`，H 欄）|
| E | skip link | 平常 1×1；聚焦 122×22、static／inline、`#36C`、底線、outline 2px `#36C`、無底色，頁首 0→22 被推下去；只 `:active` 仍 1×1；點下後 activeElement＝body（`#bodyContent` 沒有 tabindex）|
| G | 下拉假按鈕 | 真正的控制項是 opacity 0 的 checkbox（role=button），名稱來自它的 `aria-label`；旁邊 `<label aria-hidden="true">` 裡的隱藏 span 是同一段字 —— **兩份**（4 顆可見的全部相同）|
| I | 外觀 | quiet 按鈕：透明底、1px 透明框、2px 圓角、色 #404244、min 32×32（目錄鈕 22×22）、圖示 20／12px mask；hover #EAECF0、按下 #DADDE3；聚焦 border #36C＋`inset 0 0 0 1px #36C`＋outline 1px 透明 |
| J | 淺色 token | `--color-base #202122`、`--color-progressive #36c`、`--color-subtle #54595d`、`--border-color-base #a2a9b1`…（樣式表最後一份 :root 是 night，不能直接讀檔）|

## 特徵 CSS（探針槽位）

探針頁沒有「隱藏元素」槽位。`.btn` 對應 Codex quiet 按鈕（聚焦時的內陰影＝原站兩組陰影之一）；`.panel` 對應頁面工具列（原站另一組陰影 `0 1px #C8CCD1`）；`.input` 是搜尋框。

```css
.link, [data-comp="link"] { color: #3366CC; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; }
.btn, [data-comp="button"] { color: #404244; background-color: transparent; border: 1px solid transparent; border-radius: 2px; padding: 0 11px; min-height: 32px; font-size: 14px; font-weight: 700; box-shadow: inset 0 0 0 1px transparent; transition: background-color .1s, color .1s, border-color .1s, box-shadow .1s; }
.btn:hover, [data-comp="button"]:hover { background-color: #EAECF0; }
.btn:active, [data-comp="button"]:active { background-color: #DADDE3; }
.btn:focus, [data-comp="button"]:focus { border-color: #3366CC; box-shadow: inset 0 0 0 1px #3366CC; outline: 1px solid transparent; }
.panel, [data-comp="panel"] { background-color: #FFFFFF; box-shadow: 0 1px #C8CCD1; margin-bottom: 1px; font-size: 14px; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #202122; border-radius: 2px; padding: 16px 24px 24px; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #202122; border: 1px solid #A2A9B1; border-radius: 2px 0 0 2px; }
.tl-btn--icon-only > span + span, .tl-backlink > .tl-backlink__label, .tl-skip:not(:focus):not(:active) { display: block; position: absolute !important; width: 1px; height: 1px; margin: -1px; border: 0; padding: 0; overflow: hidden; clip: rect(1px, 1px, 1px, 1px); user-select: none; }
```

## 五條紅線

1. **名字寫在按鈕裡**：`IconButton` 的 `label` 必填，永遠是第二個 `<span>`；`iconOnly` 只決定父層有沒有 `.tl-btn--icon-only`（T3：拿掉修飾類 6 顆全長回字；對照區 5 組 markup 只差那個 class）
2. **名字只有一個來源**：控制項不收 `aria-label`／`ariaLabel`（T14 throw、T2 主體 a／button 的 aria-label 0 處）；`title` 是描述（T5：名稱「儲存」、描述「加入你的已儲存項目」）
3. **名字不隨狀態改**：目錄展開鈕「切換「歷史」子章節」，展開／收合交給 `aria-expanded` 與旋轉（T4）
4. **隱藏的宣告只有一份**：三個角色一串選擇器（T1：clip 來源規則 1 條；T11：全 bundle `clip:` 宣告 1 處、離屏／font-size:0／opacity:0 0 處）。要多藏一種角色，加選擇器
5. **skip link 還原成普通連結、在文件流裡**：不浮出、不畫底（T6：static／inline、頁首被推下 26px）；`:active` 也要還原（T8，原站沒有，本份的差異）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<button class="tl-btn tl-btn--icon-only"><span 圖示></span><span>主選單</span></button>` | `<button aria-label="主選單"><svg/></button>` 再在別處寫一份同字的隱藏 span（原站下拉就是兩份）|
| 窄版要藏字 → 掛修飾類 | 為了窄版另做一顆「只有圖示」的按鈕元件 |
| 目錄展開鈕名稱固定、狀態走 `aria-expanded` | 名稱在「展開」「收合」之間換字 |
| 新角色要藏字 → 在 hidden.css 那條規則加一個選擇器 | 在元件 CSS 裡再抄一份 clip＋1px（原站 cite 那份就多長了 `top:-99999px`）|
| skip link 聚焦時就是一顆連結 | 用 `top:-60px` 推出去、聚焦時滑進來（既有 60 份 bundle 的樣板）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 5／線索 34 | 5 顆裡 3 顆是 `external text` 外部連結（帶外連圖示被當成按鈕）；真按鈕是搜尋框的「Search」（14px 粗、`#F8F9FA` 底、`#72777D` 框）與側欄「hide」| 照收；本分類量的是隱藏文字，圖示按鈕另外用 `_wh-orig` B／I 量 |
| draft typography.button 11.2px／700 | 那是目錄展開鈕的 `font-size: .7rem`，字被收起來看不到 | DESIGN 的 button 取看得到的「Search」鈕 14px／700；.7rem 不收（字看不到，沒有視覺意義） |
| 間距【未測得】（候選 6 整除率 .43）| 樣本 4／6／8／12／16 | spacing 只列量到的值，不造基數 |
| 圓角 base 8／pill | 頁上幾乎全是 0 與 2px；pill 來自 Codex 開關類元件，本份沒有 | `rounded` 只收 0／2px |
| 11 組 keyframes | 全是 popups／reference tooltips／進度條／CentralAuth —— 都不在本份範圍 | 不收（verify 若要求再補）|
| `theme-modes` vars 是 night 值 | 樣式表最後一份 :root | 色票改用 `_wh-orig` J（淺色 computed）|
| 原站兩組陰影 | `inset 0 0 0 1px` 透明（按鈕聚焦的基底）；`0 1px #C8CCD1`（頁面工具列）| 都收：`.tl-btn:focus-visible`、`.tl-pagebar` |
| 字型 | 正文系統 sans-serif、標題 Linux Libertine／Georgia | 不內嵌（`.no-webfonts`）|
