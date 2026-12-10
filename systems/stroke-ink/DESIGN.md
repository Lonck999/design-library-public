---
version: alpha
name: Stroke Ink
themeReinterpretation: false
description: '圖示沒有顏色、沒有粗細、沒有尺寸 —— 三樣都是祖先告訴它的。拆解自 lucide.dev（VitePress＋Lucide 自訂，首頁與 /icons/），擷取 2026-11-07，風格分類 css-painted-icon 第 1 份（新分類）。選站依據：scripts/_gap-2026-11-07.sh BN 組 stroke-width bundle=0／capture=186（10 站以上分散，非單站假象）、fill bundle=0；scripts/_svgpaint-live-2026-11-07.mjs 真瀏覽器掃 21 站，圖示庫官網與產品站幾乎全部 currentColor，但「線寬由 CSS 決定」只有 lucide.dev 有可量的機制。原站線上實測（scripts/_si-live-2026-11-07.mjs）：/icons/ 頁 336 顆 .lucide-icon.customizable 的 <svg> 寫著 stroke-width="2" 屬性，而 CSS 規則 stroke-width: var(--customize-strokeWidth,2) 壓過它（展示屬性權重低於任何作者樣式）；--customize-size 同時決定寬高；html.non-scaling-stroke 時 stroke-width 改為 calc(sw × 24 ÷ size) ⇒ 48px 時 1px、16px 時 3px，螢幕線寬固定 2；343/343 顆圖示 stroke＝它自己的 color。首頁 hero 圖示牆 247 條筆畫用 stroke-width="inherit" 從外層 svg 繼承。本份把四個旋鈕（--si-icon-px 純數字／--si-stroke／.si-fixed-stroke／color）收成 token，紅線是「圖示不准有自己的顏色」。主張 17 條（_si-claims），負向控制 16/16（_si-negctl）。'
colors:
  # 🔴 capture 被 headless 跟 macOS 外觀抓成 dark（html.dark）⇒ YAML 用 dark 值以對得上 computed.json；
  #    light 值見正文雙主題表與 bundles/stroke-ink/tokens/colors.css（theme-modes.json 兩輪）
  primary: "#F56565"
  secondary: "#F67373"
  neutral: "#98989F"
  background: "#1B1B1F"
  surface: "#202127"
  surfaceAlt: "#161618"
  text: "#DFDFD6"
  ink: "#DFDFD6"
  muted: "#98989F"
  faint: "#6A6A71"
  divider: "#2E2E32"
  border: "#3C3F44"
  altButton: "#32363F"
  onPrimary: "#FFFFFF"
  # 🔴 偏離：light 主題的連結字／圖示強調色。原站 light 用 #F67373 對白底 2.76:1 ⇒ 本份改 brand-5（4.55）
  accentInkLight: "#C45050"
  backgroundLight: "#FFFFFF"
  textLight: "#3C3C43"
typography:
  hero:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 56px
    fontWeight: 700
    lineHeight: 64px
  h1:
    # 原站 h1 是 VPHero 外層包裝（16px／400）—— 真正的大標是 .name/.text（hero 槽位）
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  h2:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  h3:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 500
    lineHeight: 32px
  p:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 24px
  body:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 38px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 64px
rounded:
  none: 0px
  icon: 6px
  input: 8px
  card: 12px
  pill: 20px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 0px 20px
  button-alt:
    backgroundColor: "{colors.altButton}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: 0px 20px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
  input:
    backgroundColor: "{colors.surfaceAlt}"
    textColor: "{colors.faint}"
    rounded: "{rounded.input}"
    padding: 11px 16px
---

# Stroke Ink

> **圖示沒有顏色、沒有粗細、沒有尺寸 —— 三樣都是祖先告訴它的。**

拆解自 [lucide.dev](https://api.example.com/)（首頁＋`/icons/`），擷取 2026-11-07。
風格分類 `css-painted-icon` —— **第 1 份（新分類）**。bundle 名 `stroke-ink`。

完整選站紀錄、原站實測、偏離：`bundles/stroke-ink/README.md`。

## 四個旋鈕（原站 → 本份）

| 原站（`.lucide-icon.customizable`）| 本份（`.si-icon`）| 實測 |
|---|---|---|
| `color: var(--customize-color, currentColor)` | `color: inherit; stroke: currentColor` | 343/343 顆 stroke＝自己的 color |
| `stroke-width: var(--customize-strokeWidth, 2)`（JS clamp 0.5–3）| `clamp(.5, var(--si-stroke), 3)` —— clamp 搬進 CSS | 屬性 `stroke-width="2"` 被壓過 |
| `width: calc(var(--customize-size,24) * 1px)` | `calc(var(--si-icon-px) * 1px)` | 🔴 變數是**純數字** |
| `html.non-scaling-stroke …{ calc(sw × 24 ÷ size) }` | `.si-fixed-stroke`，可掛在任何祖先 | 48px→1、16px→3，螢幕上恆為 2 |

⚠️ 為什麼用 calc 不用 `vector-effect: non-scaling-stroke`：兩者截圖**位元組相同**（`_si-claims` ⑥），但 calc 讓 computed `stroke-width` 說真話（1px），vector-effect 會讓它說 2px 而畫 1px —— 量測工具會被騙。

## 雙主題（原站 `:root`／`.dark`，theme-modes 兩輪）

| token | light | dark |
|---|---|---|
| 頁面 | `#FFFFFF` | `#1B1B1F` |
| 卡片（bg-soft）| `#F6F6F7` | `#202127` |
| 正文 | `#3C3C43` | `#DFDFD6` |
| 次要文字／圖示鈕 | `#67676C` | `#98989F` |
| 分隔線 | `#E2E2E3` | `#2E2E32` |
| 🔴 強調字／強調圖示 | 原站 `#F67373`（2.76）→ **本份 `#C45050`** | `#F67373`（6.23）|
| 實心按鈕底 | 原站 `#F56565`（白字 3.03）→ **本份 `#C45050`**（4.55）| 同左 |

## 特徵 CSS（探針槽位）

```css
:root { --si-icon-px: 24; --si-stroke: 2; --si-viewbox: 24; }
/* 🔴 識別度：圖示的色、線寬、尺寸全由祖先決定 */
.si-icon { inline-size: calc(var(--si-icon-px) * 1px); block-size: calc(var(--si-icon-px) * 1px); color: inherit; stroke: currentColor; fill: none; stroke-width: clamp(.5, var(--si-stroke), 3); stroke-linecap: round; stroke-linejoin: round; }
.si-fixed-stroke .si-icon { stroke-width: calc(clamp(.5, var(--si-stroke), 3) * var(--si-viewbox) / var(--si-icon-px)); }
/* primary：原站 View all icons（珊瑚紅、20px 膠囊、14/600）*/
.gds-button, [data-comp="button-primary"] { background-color: #F56565; color: #FFFFFF; border: 1px solid transparent; border-radius: 20px; padding: 0 20px; font: 600 14px/38px Inter, system-ui, sans-serif; transition: background-color .25s; }
.gds-button:hover, [data-comp="button-primary"]:hover { background-color: #FF7070; }
.gds-button:focus-visible, [data-comp="button-primary"]:focus-visible { outline: 2px solid #F67373; outline-offset: 2px; }
/* 次要：原站 Get Started */
.btn, [data-comp="button"] { background-color: #32363F; color: #DFDFD6; border: 1px solid transparent; border-radius: 20px; padding: 0 20px; font: 600 14px/38px Inter, system-ui, sans-serif; }
/* 卡片：原站 VPFeature —— bg-soft、1px divider（原站 !important）、12px、無陰影；hover 只換邊色 */
.card, [data-comp="card"], .panel, [data-comp="panel"] { background-color: #202127; color: #DFDFD6; border: 1px solid #2E2E32; border-radius: 12px; padding: 24px; box-shadow: none; transition: border-color .25s; }
.card:hover, [data-comp="card"]:hover { border-color: #F67373; }
/* 選單：原站 .VPMenu（Resources 下拉）—— 頁上唯一有陰影的元件，--vp-shadow-3 */
.dialogue, [data-comp="dialogue"] { background-color: #202127; color: #DFDFD6; border: 1px solid #2E2E32; border-radius: 12px; padding: 12px; box-shadow: 0 12px 32px #0000001A, 0 2px 6px #00000014; }
/* 搜尋框：原站 .fake-input.search-box */
.input, [data-comp="input"] { background-color: #161618; color: #6A6A71; border: 1px solid #2E2E32; border-radius: 8px; padding: 11px 16px; font: 400 14px/1.4 Inter, system-ui, sans-serif; }
/* 連結：圖示跟字走，所以連結只需要 color */
.link, [data-comp="link"] { color: #F67373; text-decoration: underline; text-underline-offset: 2px; font-weight: 500; transition: color .25s; }
@media (prefers-reduced-motion: reduce) { .gds-button, .card, .link, [data-comp] { transition: none; } }
```

## 四條紅線

1. **圖示不准有自己的顏色 token** —— 改色＝改那段文字的 `color`。任何 `.xxx .si-icon { stroke: … }` 都是違反（⑦，植入 `cardstroke`／`hoverstroke` 必紅）；hover、muted、callout、forced-colors 因此全部免費跟上（⑩⑨）
2. **`--si-icon-px` 是純數字** —— 它同時拿去 `× 1px` 算寬度和 `÷` 算筆畫補償；寫成 `24px` 讓 calc 變成長度÷長度，整條宣告靜默失效，而 SVG 的 `width="24"` 屬性剛好接手 ⇒ **24 的時候看不出來**，只有其他尺寸會壞（④，`pxunit`）
3. **`<svg>` 上只放退路屬性，不放 inline style** —— 屬性輸給 CSS（旋鈕有效），inline style 贏過 CSS（旋鈕全部失效）（⑦⑧，`inlinestyle`／`noattr`）
4. **行內圖示跟字級走、不用 inline-flex** —— 用 1.125em＋`vertical-align: -.2em`；inline-flex 會讓句子出現兩條基線（⑭，`inlineflex`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `.si-card:hover .si-card__icon { color: … }` | `.si-card:hover svg { stroke: … }`（`hoverstroke`）|
| customizer 寫 `card.style.setProperty('--si-stroke', v)` | 逐顆 `svg.setAttribute('stroke-width', v)`（`custattr`）|
| `--si-icon-px: 48` | `--si-icon-px: 48px`（`pxunit`）|
| 固定線寬用 `.si-fixed-stroke`（calc）| 固定線寬時忘了除以尺寸 —— 48px 會畫成 4px 粗（`fixednoop`）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 「8 組自訂 CSS 動畫，可完整複製」| fade-in／rotate／topBubbles／bottomBubbles／heartbeat 是 Sponsor 按鈕的彩帶與愛心；carbon-fade-in 是廣告 | 不屬於本維度、廣告不收（G-88）|
| 「SVG 路徑描繪動畫（stroke-dashoffset）」| 首頁 hero 圖示牆的進場動畫 | 不收：本份主題是「誰決定筆畫」，不是筆畫動畫（既有 `conference-vivid`／`omnira-tactical-hud` 已有 dasharray）|
| 2 個按鈕文字對比 < 4.5 | 白字 on `#F56565` 3.03（View all icons）；搜尋框 placeholder `#6A6A71` on `#161618` | 按鈕改 `#C45050`（偏離，見 README）；placeholder 改用 `--si-ink-2` |
| 按鈕 6 顆 | Sponsor ×2、版本 badge、View all icons、Get Started、搜尋框（fake-input）| 收 brand／alt 兩種＋icon-button；Sponsor 不收（彩帶動畫）|
| 卡片 10 張 | 6 VPFeature＋customizer 卡＋3 張成員卡 | 同一套（bg-soft／divider／12px），收 VPFeature 與 customizer |
| 間距基數 4（信心 0.86）| 尺標 2/4/6/8/12/16/20/24/32/64 | 採 4px 階；2／6 只在 icon-button padding 與圓角 |
| 圓角 0/6/8/11/12/20/32＋pill | 收 6／8／12／20（VPButton、VPFeature、搜尋框、icon-button 的值）；11／32 **未逐元素查來源** | 不收 11／32 |
| h1 16px／400 | VitePress 的 h1 是 hero 外層，大標在 `.name`／`.text`（32→48→56）| YAML 另立 `hero`；h1 照實記 |
| 字型 Inter | 原站自帶 `inter-roman-latin.woff2`（variable 100–900）；Inter 是 SIL OFL 1.1 | 內嵌 latin 子集一個檔（67KB）＋OFL.txt |
| 第三方 | capture 已排除 carbonads／VPCarbonAds；DocSearch 的 `--docsearch-icon-stroke-width: 1.4` 也是一個線寬 token，但屬於 Algolia 元件 | 不收 DocSearch |
| verify「互動位移 transform」留紅 | 原站 hover transform 只有兩處：`.VPNavBarHamburger:hover` 三條線 translate（手機漢堡鈕動畫）、`.VPFlyout:hover .menu` translateY(0)（開關兩態都是 0，**實際不位移**）；按鈕、卡片都沒有按壓位移 | **留紅不補**：為了 regex 塞一條 transform 等於捏造原站沒有的按壓感（genko-cell／hairline-wrap 同處置）|
| 遮罩衛生 | `claude -p` 看 viewport／mobile：無 cookie、modal、聊天機器人 | — |
