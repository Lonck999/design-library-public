---
version: alpha
name: Bulkhead
themeReinterpretation: false
description: '每一塊自己宣告「什麼不會漏出去」。拆解自 infrequently.org（Alex Russell 的部落格），擷取 2026-11-02，風格分類 render-contained 第 2 份（2/2）。第 1 份 paint-budget（csswizardry）問的是「這塊要不要算」（content-visibility 跳過 11 處、contain 1 處）；本份問的是「這塊算的時候影響範圍到哪裡為止」：原站把 contain 用在 11 個相異選擇器上，組成四種艙 —— room（header／main／article／older-newer／sidebar／pre，contain: content）、widget（<share-button>，contain: layout style，刻意不含 paint 讓 hover 放大 1.7 倍畫得出宿主）、strip（<wpt-filmstrip>，contain: inline-size layout paint，寬影格不准撐開 grid 的 auto 欄）、deferred（第 2 篇起的 article 與腳註，content-visibility: auto ＋ contain-intrinsic-size 10px 500px）。本份的識別度是把隔艙的「代價」也寫成 token：① paint 會裁掉越過艙邊的焦點環（原站實測 15 個連結裡 2 個被裁、原站未處理）⇒ overflow-clip-margin: .375rem，而且 Chrome 156 的 overflow-clip-margin 不吃任何數學函式（calc／max 解析通過但 computed 變 0px、不報錯），只能寫字面長度；② layout 讓艙成為 position: fixed 子孫的包含塊（原站實測 fixed 探針貼 article、拿掉 article 的 contain 改貼 main、兩層都拿掉才貼視窗）⇒ 艙裡的浮層一律走 top layer（popover），實測 popover 仍貼視窗 0,0；③ 列印時艙全拆。主張 16 條（scripts/_bh-claims-2026-11-02.mjs，量 computed＋幾何＋像素＋hit-test）、負向控制 12 個植入全部掉在預期那一條（scripts/_bh-negctl-2026-11-02.sh）。'
colors:
  # 🔴 capture 在深色下抓（03:00 系統外觀切深色，draft theme.mode = dark），
  #   所以 front matter 的基準色是深色那組；淺色那組在 tokens/colors.css（原站逐字）。
  #   雙主題已用 CDP 強制兩輪量 computed（_bh-orig 斷言 9）：淺 #FFFFFF/#464443、深 #1B1B1B/#D1DBE6。
  primary: "#FFFFFF"
  secondary: "#A7B2C2"
  tertiary: "#3C3C4D"
  neutral: "#A7B2C2"
  background: "#1B1B1B"
  text: "#D1DBE6"
  ink: "#D1DBE6"
  link: "#FFFFFF"
  muted: "#A7B2C2"
  raised: "#333333"
  stroke: "#BFBFCA"
  quoteBackground: "#3C3C4D"
  quoteBackgroundDark: "#28282F"
  quoteBorder: "#696969"
  codeBackground: "#1A1B26"
  onCodeBackground: "#A9B1D6"
  onPrimary: "#1B1B1B"
typography:
  h1:
    fontFamily: 'playfair-caps, Georgia, serif'
    fontSize: 60px
    fontWeight: 500
    lineHeight: 1.6
    letterSpacing: -0.9px
  h2:
    fontFamily: 'rubik, Roboto, Roboto-Light, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: 30px
    fontWeight: 500
    lineHeight: 1.6
  h3:
    fontFamily: 'rubik, Roboto, Roboto-Light, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: 23px
    fontWeight: 500
    lineHeight: 1.6
  p:
    fontFamily: 'rubik, Roboto, Roboto-Light, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: 20px
    fontWeight: 350
    lineHeight: 1.6
  body:
    fontFamily: 'rubik, Roboto, Roboto-Light, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  code:
    fontFamily: 'monospace'
    fontSize: 13.5px
    fontWeight: 350
    lineHeight: 1.25
spacing:
  # 原站全是 rem（--flow-space 1rem、--minimum-gutter 1.5rem）；extract 推的 base 4 不採用（只是 16 的因數）
  flow: 16px
  flowHalf: 8px
  gutter: 24px
  measure: 560px
  wide: 960px
  sidebar: 200px
rounded:
  none: 0px
  sm: 3px
  md: 4.5px
components:
  button-primary:
    backgroundColor: "{colors.quoteBackground}"
    textColor: "{colors.link}"
    rounded: "{rounded.md}"
    padding: 5px 13px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px 0
---

> **每一塊自己宣告「什麼不會漏出去」。**
> 隔艙不是為了效能數字，是為了讓一塊壞掉時不拖垮整艘船 —— 而隔艙的代價，要跟隔艙一起寫下來。

拆解自 [infrequently.org](https://api.example.com/)，擷取 2026-11-02。
風格分類 `render-contained` —— **第 2 份（2/2）**。bundle 名 `bulkhead`（船的水密隔艙）。

完整選站紀錄、原站實測、偏離與空洞：`bundles/bulkhead/README.md`。

## 機制（原站逐字，captures/infrequently/styles.css）

```css
body { & > header { contain: content; }  & > main { contain: content; } }
main { & > article { contain: content; }  & > div.older-newer-block { contain: content; } }
body > aside > div.sidebar { contain: content; position: sticky; }     /* ≥60rem */
article pre[highlighted], article micro-lighter > pre { isolation: isolate; contain: content; overflow-x: auto; }
share-button  { contain: layout style; will-change: opacity, transform; --hover-scale: 1.7; }
wpt-filmstrip { contain: inline-size layout paint; width: 100%; }
body > main > article + article, section.footnotes { content-visibility: auto; contain-intrinsic-size: 10px 500px; }
article img[loading="lazy"] { content-visibility: auto; }
```

## 特徵 CSS（bundle 版）

```css
:root { --bh-ring-room: .375rem; --bh-defer-size: auto 10px auto 500px; }
.bh-room, .bh-page > header, .bh-page > main, .bh-page > main > article, .bh-older-newer, .bh-sidebar__inner { contain: content; overflow-clip-margin: var(--bh-ring-room); }
.bh-share  { contain: layout style; }
.bh-strip  { contain: inline-size layout paint; inline-size: 100%; overflow-x: auto; }
.bh-code   { contain: inline-size layout paint style; }
.bh-page > main > article + article, .bh-footnotes, .bh-deferred { content-visibility: auto; contain-intrinsic-size: var(--bh-defer-size); }
.bh-pop    { position: fixed; inset: auto; margin: 0; }   /* 艙裡的浮層走 popover，不走 fixed */
@media print { /* 全部 contain: none、content-visibility: visible */ }

/* 探針槽位 */
.panel, [data-comp="panel"] { contain: content; background-color: #333333; color: #D1DBE6; border-inline-start: 1px solid #A7B2C2; border-radius: .3em; }
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] { background-color: #3C3C4D; color: #FFFFFF; border: 1px solid #696969; border-radius: .3em; padding: .35em .9em; transition: transform .21s ease-in-out; }
.btn:hover, [data-comp="button"]:hover { transform: scale(1.05); }
.card, [data-comp="card"] { contain: content; background-color: #1B1B1B; color: #D1DBE6; border-block-end: 1px solid #BFBFCA; border-radius: 0; }
.figure, [data-comp="figure"] { contain: inline-size layout paint; inline-size: 100%; }
.link, [data-comp="link"] { color: #FFFFFF; text-decoration-color: #FFFFFF33; text-underline-offset: .2rem; }
.link:hover, [data-comp="link"]:hover { text-underline-offset: .4rem; text-decoration-color: #A7B2C2; }
.dialogue, [data-comp="dialogue"] { background: linear-gradient(to bottom, #3C3C4D, #28282F); border: 1px solid #696969; border-radius: 3px; }
@keyframes fade-in { 0% { opacity: 0; } 100% { opacity: 1; } }
@keyframes zoom-in { 0% { transform: scale(0.95); } 100% { transform: scale(1); } }
@media (prefers-reduced-motion: reduce) { .btn, [data-comp="button"] { transition: none; } }
```

## 三條紅線

1. **艙的種類由「它裡面會發生什麼」決定，不是一律 `content`** —— 會放大的 widget 不可含 `paint`（`_bh-claims` ⑩、負向控制 `widgetpaint`）；內容會比欄寬的 strip／code 必須含 `inline-size`（⑥⑦⑭、`stripnoinline`／`codenoinline`）
2. **paint 艙要給焦點環留邊，而且只能寫字面長度** —— `overflow-clip-margin: calc(...)` 在 Chrome 156 解出 0px 且不報錯（⑤⑨、`calcmargin`）
3. **艙裡不准用 `position: fixed` 做浮層** —— layout 艙接走它；浮層走 popover（⑪）

## Do / Don't

| ✅ | ❌ |
|---|---|
| widget 艙 `contain: layout style` | 加上 `paint` —— hover 放大的圖示被切成半個、超出處點不到（`widgetpaint` 紅在 ②⑩）|
| strip／code 艙帶 `inline-size` 並給 `inline-size: 100%` | 只寫 `layout paint` —— 1366px 的影格把 auto 欄撐開、整頁橫捲（`stripnoinline` 紅在 ③⑥⑦⑭）|
| `overflow-clip-margin: .375rem`（字面）| `calc(.2rem + .175rem)` —— computed 0px（`calcmargin` 紅在 ⑤⑨）|
| deferred 艙每一個都配 `contain-intrinsic-size` | 只寫 `content-visibility: auto` —— 高度塌 0、捲軸抽動（`nodefercis` 紅在 ④）|
| 第 1 篇不延後（`article + article`）| 全部延後 —— 首屏那篇也被跳過（`firstdeferred` 紅在 ④）|
| `@media print` 拆艙 | 不拆 —— deferred 在紙上沒有視窗可言（`noprint` 紅在 ⑬）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 按鈕 3 個 / 原始碼線索 11 個（G-7 紅線）| `_bh-orig`：light DOM button **0**；shadowRoot 內 **24** 個（`share-button`×2、`micro-lighter`×6）| ibm 型（Web Components），不是遮罩。本份 `.bh-share` 改 light DOM；`.bh-btn` 是補寫（原站無 light-DOM 按鈕）|
| draft accent `#1A1B26`／按鈕樣本「Copy」 | 那是 `micro-lighter` 程式碼高亮的 tokyo-night 主題色（`data-syntax-theme`）| 只用在 `.bh-code`，不當品牌色 |
| draft「hover/active 有位移或縮放」| 來源是 `share-button` 的 `--hover-scale: 1.7` 與 `.skipLink:focus translateY` | 兩者都收（widget 艙、skip link）|
| 6 組 keyframes | `fade-in`/`zoom-in` 綁 `view-timeline`（屬 scroll-linked）、`unblur-opacity` 是 LQIP、`dim*` 是 view transition | 只收 `fade-in`/`zoom-in` 進探針槽位；不搬捲動綁定（別的維度，G-88）|
| `--rouding` 拼錯 | 原站焦點環 `border-radius: var(--rouding)` ⇒ 從未生效 | 改正，README 列偏離 |
| 間距 base 4（信心 0.87）| 原站全 rem | 不採用 |
| 遮罩衛生 | DOM 探測（cron 無視覺）：大面積 fixed 0、z≥1000 0、dialog/popover 0、iframe 0 | 乾淨 |
