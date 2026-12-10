---
version: alpha
name: Paper Trail
themeReinterpretation: false
description: '紙沒有滑鼠、沒有捲軸、沒有點擊；螢幕上「藏起來等你點」的東西，在紙上要變成「攤開讓你讀」。拆解自 vic.gov.au（維多利亞州政府，Ripple 設計系統）：不做列印版頁面，同一份 DOM 在 @media print 裡換規則，而且每條規則綁在元件上——摺疊 .rpl-expandable 強制展開、表格捲動容器 overflow-x 攤平、.rpl-text-link／.rpl-document__link／a.rpl-button 各自 ::after attr(href) 印出網址、頁內導覽的錨點在元件層 display:none 不印、.rpl-u-screen-only／.rpl-u-print-only 一對工具類收斂開關（print-only 的實際用途是換一張印得出來的單色 logo）。原站實測 node scripts/_vg-origin-2026-10-24.mjs 14/14：摺疊 screen 0/13 → print 13/13、非錨點連結 5/5 與文件連結 20/20 印網址、錨點 6/6 不印且 content 裡其實有 #id（是 display 藏掉的）、screen-only 22 → 0。print-adaptive 第 1 份（1/2）。本份補原站三個缺口：①原站印的是相對路徑（</victorian-government>），紙上看不出網域 ⇒ 站內路徑前接 --pt-print-host；②原站沒有 @page ⇒ 補邊界；③原站表格欄少剛好塞得進 A4，本份表格 min-inline-size 720px 會超出 673px 版心 ⇒ 紙上解除。另補原生 <details>：closed details 的內容不是 display:none 而是沒被 slot，[hidden] 規則管不到，要走 ::details-content。原站摺疊用 JS 寫 inline style 所以紙上要 !important；本份面板改用 hidden 屬性，紙上規則不需要 !important（負向控制實測）。bundle 實測 node scripts/_pt-claims-2026-10-24.mjs 24/24、負向控制 bash scripts/_pt-negctl-2026-10-24.sh 13/13。'
colors:
  # 原站 --rpl-clr-* 逐字；只有淺色（theme-modes dualTheme:false）
  primary: "#0052C2"
  secondary: "#003174"
  tertiary: "#0095EC"
  neutral: "#666666"
  background: "#FFFFFF"
  text: "#1A1A1A"
  ink: "#1A1A1A"
  muted: "#666666"
  surface: "#F5F5F5"
  border: "#CCCCCC"
  onPrimary: "#FFFFFF"
  focus: "#FF9E1B"
typography:
  # 原站 VIC 字型不內嵌（.no-webfonts），堆疊的退路 Arial 就是本份字型
  h1:
    fontFamily: 'Arial, Helvetica, sans-serif'
    fontSize: 56px
    fontWeight: 700
    lineHeight: 60px
  h2:
    fontFamily: 'Arial, Helvetica, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 28px
  h3:
    fontFamily: 'Arial, Helvetica, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 32px
  p:
    fontFamily: 'Arial, Helvetica, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  body:
    fontFamily: 'Arial, Helvetica, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
spacing:
  # 原站 --rpl-sp-1…14，4px 一階
  base: 4px
  s1: 4px
  s2: 8px
  s3: 12px
  s4: 16px
  s5: 20px
  s6: 24px
  s8: 32px
  s10: 48px
  s12: 64px
rounded:
  s: 2px
  m: 4px
  l: 8px
  full: 999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.m}"
    padding: 12px 20px
  button-elevated:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    rounded: "{rounded.m}"
    padding: 15px 19px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 24px
---

> **紙沒有滑鼠、沒有捲軸、沒有點擊。**
> 螢幕上「藏起來等你點」的東西，在紙上要變成「攤開讓你讀」。

拆解自 [vic.gov.au](https://api.example.com/)（Ripple 設計系統），擷取 2026-10-24。
風格分類 `print-adaptive` —— **第 1 份（1/2）**。bundle 名 `paper-trail`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/paper-trail/README.md`。

## 機制（原站逐字，`@media print` 內）

```css
.rpl-u-screen-only { display: none !important }
.rpl-u-print-only  { display: block !important }
.rpl-expandable    { display: block !important; height: auto !important }
.rpl-table__scroll-container { background-image: none; overflow-x: visible }
.rpl-text-link:after       { content: " <" attr(href) "> " }
.rpl-document__link:after  { color: var(--rpl-clr-link); content: " <" attr(href) "> "; display: block; … }
a.rpl-button:after         { content: " <" attr(href) "> "; font-size: var(--rpl-type-size-2) }
a.rpl-button               { background-color: transparent; border: none; color: var(--rpl-clr-link); … }
.rpl-in-page-navigation .rpl-list__link:after { display: none }
.rpl-callout               { background-color: transparent }
```

| 原站實測（`_vg-origin`）| screen | print |
|---|---|---|
| 摺疊可見（不含 screen-only 祖先底下的） | 0/13 | **13/13** |
| 表格捲動容器 overflow-x | auto ×5 | **visible ×5** |
| 非錨點 text-link 印網址 | 0 | **5/5** |
| 文件連結印網址（/annual-reports） | 0 | **20/20** |
| 錨點（頁內導覽）印網址 | 0 | **0/6**（content 裡有 `#id`，是 display 藏掉的）|
| screen-only 可見 | 22/23 | **0** |
| print-only 可見 | 0 | **1/1**（單色 logo）|

## 特徵 CSS（bundle 版）

```css
@page { margin: 18mm 16mm; }
@media print {
  .pt-screen-only { display: none !important; }
  .pt-print-only  { display: block !important; }
  .pt-accordion__panel[hidden] { display: block; }            /* 不需要 !important：UA 的 [hidden] 輸給作者一般宣告 */
  .pt-disclosure::details-content { content-visibility: visible; display: block; }
  .pt-table-scroll { overflow: visible; border: 0; }
  .pt-table { min-inline-size: 0; }
  .pt-link::after, a.pt-btn::after, .pt-doc::after { content: " <" attr(href) ">"; overflow-wrap: anywhere; }
  .pt-link[href^="/"]::after, a.pt-btn[href^="/"]::after, .pt-doc[href^="/"]::after { content: " <" var(--pt-print-host) attr(href) ">"; }
  .pt-toc .pt-link::after, .pt-link[href^="#"]::after { content: none; }
  button.pt-btn { display: none; }
  .pt-card, .pt-callout, .pt-doc { break-inside: avoid; }
}

/* 探針槽位（螢幕） */
.pt-btn, .btn, [data-comp="button"] { background: #0052c2; color: #fff; border: 2px solid #0052c2; border-radius: 4px; padding: 12px 20px; font-weight: 700; }
.pt-btn:hover { background: #003174; border-color: #003174; }
.pt-btn:active { transform: translateY(1px); }
.pt-card, .card, [data-comp="card"] { background: #fff; border: 1px solid #ccc; border-radius: 4px; padding: 24px; }
.pt-card:hover { box-shadow: 0 2px 8px rgba(26, 26, 26, .16); }
/* 原站全頁唯一的靜態陰影：.rpl-button--elevated（Back to top，--rpl-elevation-1）—— 浮在內容上的那一層。
   探針沒有「浮起按鈕」槽位 ⇒ 放在 panel（同一個角色：浮在內容上）；紙上 box-shadow 拿掉 */
.pt-btn--elevated, .panel, [data-comp="panel"] { background: #fff; border: 1px solid #e6e6e6; border-radius: 4px; box-shadow: 0 2px 8px rgba(26, 26, 26, .16); }
:focus-visible { outline: 3px solid #ff9e1b; outline-offset: 2px; }
```

## 三條紅線

1. **規則綁元件，不寫 `a[href]::after` 通殺**（H5BP 樣板就是通殺版 —— canada.ca／nice.org.uk／plato 三站逐字相同，候選器 `boiler` 欄扣掉的就是它）
2. **不准用 JS 處理列印**（`beforeprint`、`window.print()` 前加 class）—— Ctrl+P、選單列印、另存 PDF 不一定走同一個事件；`_pt-claims` ⑥ 靜態掃描
3. **摺疊面板用 `hidden` 屬性，不讓 JS 寫 inline style** —— 一旦 inline，紙上規則就得 `!important` 才贏（負向控制「JS 改寫 inline style」實測）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 站內相對路徑前補網域（`--pt-print-host`）| 照原站印 `</victorian-government>` —— 紙上看不出是哪個站 |
| `<button>` 在紙上整個隱藏 | 讓「Subscribe」按鈕印出來 —— 紙上點不了，也沒有網址可抄 |
| 卡片整張可點的 `::before` 覆蓋層在紙上 `content: none` | 留著 —— 它會蓋住同一個 `<a>` 上要印的網址 |
| 量表格要在紙寬（673px ≈ A4 版心）量 | 在 1280 量「沒被切」—— 螢幕寬下什麼都塞得下 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| `sampleHealth` 按鈕 1 個（<5）| 首頁只有 `Back to top` 一顆 `.rpl-button`；原始碼線索 2 個吻合。內頁 /safety-and-emergencies 有 10 個 `rpl-button`（逐頁數 class）| 不是第三方污染（cls 全是 `rpl-`）。按鈕收 filled（內頁）＋ elevated（首頁實測） |
| extract「8 組自訂動畫」| 7 組是 `ol-*`（OpenLayers 地圖擴充，第三方）、1 組 `rpl-file-spin`（上傳中）| 都不是本份識別度，不收（G-90）|
| extract「pill 圓角」| `--rpl-border-radius-full: 999px` | 收進 `rounded.full`，本份元件不用 |
| 候選器 `@media print` 裡 9 條 `.ol-ext-print-*` | OpenLayers 的列印對話框 | 第三方，不收 |
| 原站 VIC 字型 | 從 `/assets/fonts/VIC-*.woff2` 自家載入，查不到公開授權 | 不內嵌，用堆疊退路 Arial；`.no-webfonts` |
| success／warning 字色 | `#007d85` 對 `#e6f2f3` 4.30、`#b75b00` 對 `#f8efe6` 4.10 不到 AA | 換成原站自己的 `-dark` 值（`#00646a`、`#924900` 5.82）|
