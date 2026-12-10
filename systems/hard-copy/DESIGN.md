---
version: alpha
name: Hard Copy
themeReinterpretation: false
description: '螢幕版是一個網站；紙上版是一份文件。拆解自 en.wikipedia.org（MediaWiki Vector 2022 ＋ Codex token）：@media print 不是「藏掉幾個按鈕」，是整套換排版——字級改 pt（p 12pt／16pt 左右對齊、h2 18pt、h3 14pt）、字族分工反轉（螢幕大標襯線內文無襯線 → 紙上正文襯線、h3～h6 與表格無襯線，h1/h2 仍襯線）、只有外部連結 a.external 印 (網址)（內部 wiki 連結與註腳不印；// 協定相對補 https:；a.external.free 不重印）、.printfooter 印出 Retrieved from …&oldid=…（固定版本出處，Vector 2022 把頁尾整個藏掉，紙上出處只剩這行）、navbox／hatnote／[edit]／↑回連／nav 全部消失、表格與圖 break-inside avoid、收合內容 display:revert。而色彩 token（含深色模式 skin-theme-clientpref-night）整組包在 @media screen ⇒ 深色模式不會上紙，紙上 token 是空字串。原站實測 node scripts/_hc-origin-2026-10-25.mjs 48/48（ISO_216／Paper_size 兩頁）。原站缺陷一條：.noprint 沒 !important，Paper_size 的 portalbox（TemplateStyles 0,2,0）照樣印上紙——本份 .hc-noprint 改 !important。print-adaptive 第 2 份（2/2），補 paper-trail 沒有的：分頁之外的排版換軌、連結分內外、固定版本出處、主題不上紙。bundle 實測 _hcb-claims 31/31、負向控制 _hcb-negctl 19/19、PDF 抽字 14/14；深色模式下寫死顏色的 navbox 標題照原站 inherit、圖 brightness(.8)。'
colors:
  # Codex token 逐字（:root 段）；深色值見 body 與 tokens/colors.css
  primary: "#3366CC"
  secondary: "#6A60B0"
  tertiary: "#BF3C2C"
  neutral: "#404244"
  background: "#FFFFFF"
  text: "#202122"
  ink: "#202122"
  emphasized: "#101418"
  muted: "#54595D"
  # neutral＝Codex --color-neutral #404244：按鈕字色（computed.json「Search」按鈕 rgb(64,66,68)）
  surface: "#F8F9FA"
  surfaceNeutral: "#EAECF0"
  border: "#A2A9B1"
  borderSubtle: "#C8CCD1"
  onPrimary: "#FFFFFF"
typography:
  # 螢幕版（computed.json 實測）；紙上版見 body「機制」
  h1:
    fontFamily: '"Linux Libertine", Georgia, Times, "Source Serif 4", serif'
    fontSize: 28.8px
    fontWeight: 400
    lineHeight: 39.6px
  h2:
    fontFamily: '"Linux Libertine", Georgia, Times, "Source Serif 4", serif'
    fontSize: 24px
    fontWeight: 400
    lineHeight: 33px
  h3:
    fontFamily: sans-serif
    fontSize: 19.2px
    fontWeight: 700
    lineHeight: 30.72px
  p:
    fontFamily: sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
  body:
    fontFamily: sans-serif
    fontSize: 16px
    fontWeight: 400
    lineHeight: 26px
spacing:
  # extract「未測得」（候選 6 整除率 0.19）——原站內距是 em 推出來的（.2em .4em 等），不是等差尺標，base 留空
  cellBlock: 3.2px
  cellInline: 6.4px
  hatnote: 25.6px
  heading: 8px
rounded:
  # 原站 border-radius：2px ×16、50% ×2（圓形頭像／圖示，schema 不收 %，寫在 body）、0.875em ×1
  none: 0px
  s: 2px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.s}"
    padding: 4px 11px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 3.2px 6.4px
  link:
    textColor: "{colors.primary}"
---

> **螢幕版是一個網站；紙上版是一份文件。**

拆解自 [en.wikipedia.org](https://en.wikipedia.org/wiki/ISO_216)（MediaWiki Vector 2022 ＋ Codex 設計 token），擷取 2026-10-25。
風格分類 `print-adaptive` —— **第 2 份（2/2）**。bundle 名 `hard-copy`。

完整選站紀錄、量測、偏離、誠實的空洞：`bundles/hard-copy/README.md`。

## 機制（原站逐字，`@media print` 內，69 條相異規則節選）

```text
.toc, body { font-family: "Linux Libertine", Georgia, Times, "Source Serif 4", serif }
.printfooter, .mw-footer, .thumb, figure, table, ol, dl, ul, h3, h4, h5, h6 { font-family: sans-serif }   ← h1、h2 不在清單
p { font-size: 12pt; line-height: 16pt; text-align: justify; orphans: 3; widows: 3 }
.mw-heading2, h2 { font-size: 18pt; line-height: 24pt }    .mw-heading3, h3 { font-size: 14pt; line-height: 20pt }
.mw-parser-output a.external.text::after { content: ' (' attr(href) ')'; word-break: break-all }
.mw-parser-output a.external.text[href^="//"]::after { content: ' (https:' attr(href) ')' }
.printfooter { border-top: 3px solid var(--color-emphasized,#101418); font-size: 10pt }
.wikitable { break-inside: avoid; border: 1pt solid #aaa }   .wikitable td, th { background: #fff !important }
.mw-parser-output .mw-collapsed … { display: revert !important }
#mw-navigation, .noprint, .mw-jump-link, … { display: none }            ← 🔴 沒有 !important
.vector-page-toolbar, …, nav, #footer { display: none !important }
```

```text
@media screen {
  :root, .skin-invert, … { --color-base: #202122; … }                   ← 淺色 token
  html.skin-theme-clientpref-night { color-scheme: dark; --color-base: #eaecf0; … }
  .printfooter { display: none }
}
```

| 原站實測（`_hc-origin`，48/48）| screen | print |
|---|---|---|
| p 字級／行高／字族 | 16px／26px／sans | **16px（12pt）／21.33px（16pt）／Linux Libertine、justify** |
| h3 字族 | sans | sans（正文換襯線，對比才出現） |
| h2 | 24px 襯線 | 24px 襯線（不在無襯線清單）|
| 外部連結印網址 | 0/17、0/104 | **17/17、97/97** |
| 內部 wiki 連結印網址 | — | **0/62、0/257** |
| `.printfooter` | 不可見 | **可見，含 `oldid=`** |
| navbox／hatnote／[edit]／↑ | 可見 | **0** |
| Vector `#footer`（含最後編輯時間）| 可見 | **不可見** —— 紙上出處只剩 printfooter |
| night 主題 `--color-base` | `#eaecf0` | **`""`（空字串）**，正文純黑 |
| 日間 `--color-base` | `#202122` | **`""`** —— token 整組在紙上不存在 |
| `.noprint`（Paper_size）| 7/8 可見 | **1/8 仍可見**（portalbox，原站缺陷）|

## 特徵 CSS（bundle 版）

探針頁槽位（螢幕）：button＝Codex 安靜按鈕、card＝wikitable 儲存格、link＝內部連結、panel＝navbox、figure＝thumb。

```css
.btn, [data-comp="button"] { background-color: #f8f9fa; color: #404244; border: 1px solid #a2a9b1; border-radius: 2px; padding: 4px 11px; font-weight: 700; transition: background-color .1s, color .1s, border-color .1s, box-shadow .1s; }
.btn:hover, [data-comp="button"]:hover { background-color: #fff; }
.btn:focus-visible, [data-comp="button"]:focus-visible { border-color: #36c; box-shadow: inset 0 0 0 1px #36c, inset 0 0 0 2px #fff; }
.card, [data-comp="card"] { background-color: #f8f9fa; border: 1px solid #a2a9b1; border-radius: 0; padding: .2em .4em; }
.panel, [data-comp="panel"] { border: 1px solid #a2a9b1; padding: 3px; box-shadow: 0 1px #c8ccd1; }
.figure, [data-comp="figure"] { border: 1px solid #c8ccd1; background-color: #f8f9fa; padding: 3px; }
.link, [data-comp="link"] { color: #36c; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; }
.link:visited, [data-comp="link"]:visited { color: #6a60b0; }
```

紙上版（`components/print.css` 節選）：

```css
@page { size: A4; margin: 20mm 18mm 22mm; }
@media print {
  .hc-noprint, .hc-toolbar, .hc-navbox, .hc-hatnote, .hc-editsection, .hc-backlink, .hc-footer, nav { display: none !important; }
  body { font-family: "Linux Libertine", Georgia, Times, serif; background: #fff; color: #000; }
  .hc-body p { font-size: 12pt; line-height: 16pt; text-align: justify; orphans: 3; widows: 3; }
  .hc-h3, figure, table, ul, ol, dl, .hc-printfooter { font-family: sans-serif; }
  .hc-ext:not(.hc-ext--free)::after { content: " (" attr(href) ")"; word-break: break-all; }
  .hc-ext[href^="//"]:not(.hc-ext--free)::after { content: " (https:" attr(href) ")"; }
  .hc-printfooter { border-top: 3px solid #000; font-size: 10pt; }
  .hc-table { break-inside: avoid; }
  .hc-collapsible[data-collapsed] .hc-collapsible__content { display: revert !important; }
}
```

## 三條紅線

1. **連結分內外，紙上只印外部** —— 不寫 `a[href]::after` 通殺（H5BP 樣板就是通殺版，內部連結的相對路徑會印滿整頁）
2. **主題不上紙靠 `@media screen` 包 token，不靠 JS** —— 不准 `beforeprint` 切回淺色（Ctrl+P、選單、另存 PDF 不一定走同一個事件）
3. **「不印」是開關，要 `!important`** —— 原站 `.noprint` 沒加，輸給模板自己的 `display: table`（實測 portalbox 印上紙）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 紙上印「那一版」的永久網址（`oldid=`）| 只印條目網址 —— 紙上的內容可能早已被改掉 |
| 紙上字級用 pt，螢幕用 px／em | 螢幕的 px 直接上紙（行高 26px 在紙上鬆散）|
| 協定相對網址補 `https:` | 印出 `(//www.example.org/…)` —— 紙上沒有「目前的協定」|
| 收合內容 `display: revert` | `display: block` —— 被收起的可能是 `<tr>`，會把表格列拆成區塊 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證（指令／檔案） | 處置 |
|---|---|---|
| `sampleHealth` 按鈕 4／線索 26 | `grep -o 'class="[^"]*cdx-button' page.html`：26 個全是 Codex `.cdx-button`（第一方），幾乎全是 icon-only quiet 與下拉選單標籤 | 不是第三方、也不是抓不到；文件站沒有 CTA。按鈕收 Codex 安靜型 |
| 間距「未測得」（6 整除率 0.19）| `computed.json` spacing 觀測值 3.2、3.52、3.784、6.4 —— 全是 em × 16 | `spacing.base` 留空，只列實際用到的三個值 |
| extract「11 組自訂動畫」| 名稱 `mw-spinner`／`rt-fade-*`（ReferenceTooltips）／`mwe-popups-*`（頁面預覽）／`centralAuth*` | 全是互動浮層與載入動畫，紙上與本份無關，不收（G-90）|
| extract「inset 陰影」／verify「特徵 CSS inset 陰影有寫但沒生效」（3/4）| `computed.json` shadows：`rgba(0,0,0,0) 0 0 0 1px inset` ＝ Codex 輸入框 `--box-shadow-color-transparent` 的**全透明佔位**；原站真正非零的 inset 只在 `:focus`（`grep -o 'box-shadow:[^;}]*' styles.css`：`inset 0 0 0 1px …focus` 11 次） | 🔴 **KNOWN-ISSUES 10-14 OPEN 再發**（零值佔位被當成陰影需求 ＋ 探針槽位沒有 :focus 狀態）。照那條的結論**讓它紅著**，不在靜態槽位補一個原站沒有的 inset（G-67）。焦點環照原站寫在 `:focus-visible` |
| extract「pill」| ⚠ 初稿寫「`--border-radius-pill: 9999px`（搜尋框）」—— **沒查就寫，全檔 0 處**。實際 `border-radius` 只有 `2px`×16、`50%`×2（圓形頭像／圖示）、`0.875em`×1 | 不收進 YAML（schema 只認 px／rem／em，lint 擋 `%`）；本份元件不用圓形 |
| `theme-modes.json` `dualTheme: false` | `mechanism.prefersColorScheme: true`，但 `theme.vars` 的 `--color-base` 是 **`#eaecf0`（深色值）**、沒有 `changedVars` 欄位 ⇒ 量到的已是深色那輪，兩輪比不出差 | 記為 KNOWN-ISSUES 10-14 OPEN 的**第四站**，但症狀不同（欄位缺席 vs 前三站空陣列）、**原因未讀 `probe-theme.mjs` 確認**，不宣稱同一個 bug（⚠ 初稿寫「再發，不是新形狀」—— 過度斷言，已改）。本份以原站 CSS 逐字＋`_hc-origin` ⑦ 實測為準 |
| 字型 Linux Libertine | 原站只寫 family 名、不從網路載入（本機有才用）| 不內嵌，`.no-webfonts`；退路 Georgia 照原站堆疊 |
