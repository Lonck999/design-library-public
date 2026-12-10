---
version: alpha
name: Hairline Wrap
themeReinterpretation: false
description: '底線畫在陰影上：它跨行時會不會斷，看的是陰影有沒有往兩側長。拆解自 joshwcomeau.com 文章頁（/css/center-a-div/，Next.js＋Linaria），擷取 2026-11-06，風格分類 fragment-cloned 第 2 份（2/2），補第 1 份 clone-mark 沒有的「box-shadow 跨行」。原站線上 CSSOM（含 @import 子表）有 2 條 box-decoration-break: clone：① 正文連結 .a1tdgj4y 文字色 inherit、字重 500、無 text-decoration，唯一的辨識線索是 box-shadow: 0 1.5px 0 var(--color-primary)，hover 時陰影變透明；② inline code .i165vvr1 底色＋padding 2px 6px＋圓角 3px，light 用 mix-blend-mode: darken、dark 用 lighten。🔴 原站實測（scripts/_hw-pixels-2026-11-06.mjs，同一元素當場切 slice 截圖）：① 那行 clone 對畫面沒有作用（截圖位元組相同），因為陰影沒有 x 位移、沒有模糊、元素沒有左右 padding ⇒ 每一段的陰影本來就只畫在自己底下；植入 3px 模糊或 4px padding 才出現差異。② code 晶片有差。所以本份的規則是判準不是「一律 clone」：box-shadow 往兩側長（模糊、擴張環）或元素有 padding／圓角／邊框 ⇒ 必須 clone，否則 clone 是空宣告（寫了無害）。另補一個原站沒有的命中環 .hw-hit（0 0 0 2px 擴張環）示範「陰影真的需要 clone」的那一半。主張 15 條（scripts/_hw-claims-2026-11-06.mjs，含 DPR 2 逐像素比對與模糊對照自證），負向控制見 bundles/hairline-wrap/README.md。'
colors:
  # 🔴 capture 被 headless 跟 macOS 外觀抓成 dark（KNOWN-ISSUES 2026-10-27）⇒ YAML 用 dark 解析值以對得上 computed.json；
  #    light 值見正文表格與 bundles/hairline-wrap/tokens/colors.css（_hw-live-2026-11-06.mjs 兩輪實測）
  primary: "#809FFF"
  secondary: "#E6B3FF"
  tertiary: "#FFDC00"
  neutral: "#9CA8B4"
  background: "#182939"
  surface: "#0D0F12"
  text: "#E3E6E8"
  ink: "#E3E6E8"
  muted: "#B9C4D0"
  codeBg: "#1A1F23"
  card: "#151F28"
  onTertiary: "#000000"
  # light 主題的頁面底色；也是互動 demo（.l17lpp8k）在兩個主題下都強制的淺色面板
  backgroundLight: "#FFFFFF"
typography:
  h1:
    fontFamily: 'Wotfard, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 36px
    fontWeight: 500
    lineHeight: 54px
  h2:
    fontFamily: 'Wotfard, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 48px
  h3:
    fontFamily: 'Wotfard, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 36px
  p:
    fontFamily: 'Wotfard, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 27px
  body:
    fontFamily: 'Wotfard, system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 27px
  # 程式碼區塊（pre code）：16px / 1.6。inline 晶片是 0.9375em（18px 本文 → 16.875px），寫在特徵 CSS
  code:
    fontFamily: '"Cartograph CF", ui-monospace, "SF Mono", Menlo, Consolas, monospace'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 25.6px
spacing:
  xs: 2px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
rounded:
  none: 0px
  chip: 3px
  sm: 4px
  md: 8px
  lg: 12px
components:
  button-primary:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.onTertiary}"
    rounded: "{rounded.sm}"
    padding: 0px 24px
  card:
    backgroundColor: "{colors.card}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 24px
---

# Hairline Wrap

> **底線畫在陰影上：它跨行時會不會斷，看的是陰影有沒有往兩側長。**

拆解自 [joshwcomeau.com](https://api.example.com/css/center-a-div/) 文章頁，擷取 2026-11-06。
風格分類 `fragment-cloned` —— **第 2 份（2/2）**。bundle 名 `hairline-wrap`。

完整選站紀錄、原站實測、偏離：`bundles/hairline-wrap/README.md`。

## 一條判準（不是一條規則）

第 1 份 `clone-mark` 的規則是「行內裝飾一律 clone」。本份量到它的邊界：

| 原站元素 | 裝飾 | clone／slice 截圖 | 判 |
|---|---|---|---|
| 正文連結 `.a1tdgj4y` | `box-shadow: 0 1.5px 0`，無 padding | **位元組相同** | clone 是空宣告（原站寫了，無害）|
| inline code `.i165vvr1` | 底色＋`padding: 2px 6px`＋圓角 3px | 不同 | 必須 clone |
| 同一顆連結植入 `0 1.5px 3px` | 模糊往兩側長 | 不同 | 必須 clone |
| 同一顆連結植入 `padding-inline: 4px` | 兩端有留白 | 不同 | 必須 clone |

⇒ **陰影只往下、元素沒有左右 padding／圓角／邊框 ⇒ 每一段的陰影本來就只畫在自己底下，clone 與 slice 一樣。**
任何一項不成立就必須 clone。本份照原站保留連結上的 clone（防呆：有人加了 padding 就需要它），並明寫它目前不影響畫面。

## 雙主題（原站 `<html style="--color-*">`，`_hw-live` 兩輪）

| token | light | dark |
|---|---|---|
| 頁面 | `#FFFFFF` | `#0D0F12` |
| hero | `#C5EAFC` | `#182939` |
| 正文 | `#0A0C10` | `#E3E6E8` |
| 🔴 連結底線 primary | `#4242FA` | `#809FFF` |
| 內文 h2 | `#2C0B8E` | `#E6B3FF` |
| code 晶片 | `#E8F1FC`（darken）| `#1A1F23`（lighten）|
| Submit | 黑底白字 | `oklch(0.9 0.22 97.52)` 亮黃底黑字 |

## 特徵 CSS（探針槽位）

```css
:root { --hw-bg: #0D0F12; --hw-hero: #182939; --hw-ink: #E3E6E8; --hw-primary: #809FFF; --hw-code-bg: #1A1F23; }
/* primary：原站 Submit（dark 主題亮黃、4px 方角）*/
.gds-button, [data-comp="button-primary"] { background-color: #FFDC00; color: #000000; border: 0; border-radius: 4px; padding: 0 24px; font-family: Wotfard, system-ui, sans-serif; font-weight: 500; }
.gds-button:focus-visible, [data-comp="button-primary"]:focus-visible { outline: 2px solid #809FFF; outline-offset: 3px; }
/* 卡片：原站課程卡 —— 兩個主題都是深底、8px、無陰影 */
.card, [data-comp="card"], .panel, [data-comp="panel"] { background-color: #151F28; color: #E3E6E8; border: 0; border-radius: 8px; padding: 24px; box-shadow: none; }
/* 🔴 識別度：連結文字＝正文色，唯一線索是 1.5px 陰影；hover 時消失 */
.link, [data-comp="link"] { color: inherit; font-weight: 500; text-decoration: none; box-shadow: 0 1.5px 0 #809FFF; transition: box-shadow .2s; -webkit-box-decoration-break: clone; box-decoration-break: clone; }
.link:hover, [data-comp="link"]:hover { box-shadow: 0 0 0 transparent; }
.link:focus-visible, [data-comp="link"]:focus-visible { outline: 2px solid #809FFF; outline-offset: 4px; }
/* 🔴 inline code 晶片：padding＋圓角 ⇒ 必須 clone */
.figure, [data-comp="figure"] { font-family: "Cartograph CF", ui-monospace, monospace; font-size: .9375em; letter-spacing: -.5px; padding: 2px 6px; margin: 1px -1px; background: #1A1F23; border-radius: 3px; -webkit-box-decoration-break: clone; box-decoration-break: clone; mix-blend-mode: lighten; }
@media (prefers-reduced-motion: reduce) { .link, [data-comp="link"] { transition: none; } }
@media (forced-colors: active) { .link, [data-comp="link"] { text-decoration: underline; } }
```

## 四條紅線

1. **陰影底線的 clone 要看條件，不要當成「一律寫」的咒語** —— 只往下的 1.5px 陰影 clone 是空宣告；加了模糊、擴張環、padding 才需要（②④、`linkblur`／`linkpad`／`hitnoclone`）
2. **連結的唯一線索是那條線** —— 字色是 inherit，所以線對底色要 ≥3:1（WCAG 1.4.11），**且 forced-colors／print 必須換回 `text-decoration`**，否則連結在高對比模式下完全消失（⑩⑪⑬）
3. **callout 只換 `--hw-primary`，不寫專屬連結規則** —— 原站 `.i6el1g6.b1btlj5u { --color-primary: … }`；warning 在 light 另外換深一階（`#FF9D00` 在奶油底上不到 2:1）（⑦⑩、`warnlight`）
4. **覆寫連結規則時選擇器要帶同一條 `:not()` 鏈** —— `.hw-prose a:has(> code)`（0,1,2）輸給 `.hw-prose a:not(.hw-btn):not(.hw-skip)`（0,3,1），寫了等於沒寫（⑥⑫，今晚兩次）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 連結底線 `box-shadow: 0 1.5px 0`，字色 inherit | 底線改成 `text-decoration`＋`text-underline-offset` 然後說是同一個東西 —— hover 消失與 callout 換色都要重寫（`textdeco`）|
| 擴張環 `0 0 0 2px` 一定配 clone | 只因為「連結上的 clone 沒作用」就把所有陰影的 clone 拿掉（`hitnoclone`）|
| `kbd` 是 inline-block，什麼都不寫 | 在 inline-block 上寫 `box-decoration-break`（`kbdclone`）|
| callout 只重設 `--hw-primary` | `.hw-callout--warning a { box-shadow: … }`（`calloutrule`）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 間距基數 4（信心 0.62，樣本 11）| 尺標 `[2,4,6,8,16,18,22.5,24,32,48]`。線上逐元素查：2px／6px padding 有 72 個是 `code.i165vvr1`（晶片 `2px 6px`）；22.5 全部 86 個是 `p.prg881n` 的 margin-bottom（18px × 1.25em）| 採 4px 階；2／6 只留在晶片、22.5 不進尺標（段落外距用 em 寫）|
| 「29 組自訂 CSS 動畫，可完整複製」| fadeIn／slideFrom*／searchModalLeave／speakerWiggle／selfDraw…全是互動 demo、搜尋 modal、like 按鈕的動畫 | 不屬於本維度，不收（G-88）；連結只收 `transition: box-shadow .2s` |
| pill | 線上逐元素查（radius ≥ 短邊一半）：`span.b10n1zbt` 11 個（flexbox 互動 demo 的 4px 高指示條）、`button.w17zbdjf`／`a.w17zbdjf` 9 個（頁首圖示鈕）、`div.bl5hz2w` 6 個（demo 的拖曳把手）| 全是 demo 或圖示鈕，不是文字元件 → 不收 pill |
| primaryStack 是 `"Cartograph CF", monospace` | 權重第一是因為文章頁有大量程式碼區塊（318 vs 正文 212），正文其實是 Wotfard | 正文 Wotfard、mono 給 Cartograph CF；兩者都是商用 → `.no-webfonts` |
| 主題 dark | headless 跟 macOS 外觀切深色；原站預設跟 OS | YAML 用 dark 對 computed；bundle 用 `light-dark()` 兩套都給 |
| 按鈕 5 顆 | Skip link、主題切換（SVG）、Like（SVG）、Submit、主題切換重複 | 文字按鈕只有 Submit 一種，收它；Skip link 收進 `.hw-skip` |
| verify「元件邊框」有寫但沒生效 | 原站那筆 border 是**主題切換圖示**（`button.w17zbdjf`）的 SVG `stroke-width: 2px` —— capture 的 `svgPaint` 把 stroke 翻成 border 語彙；線上 computed `border-top-width` 是 0。本份沒有任何元件帶邊框（原站卡片、Submit 都無邊框）| **留紅不補**：為了 regex 在探針槽位塞一條 border 等於捏造原站沒有的特徵（genko-cell 同處置）|
| verify「code 字級差」（已修）| 原站 `typography.code` 取到的是第一個**程式碼區塊**（`pre code` 16px、白字），不是 inline 晶片 | YAML `code` 改成區塊值 16px／25.6px；晶片 0.9375em 寫在特徵 CSS |
| verify「#FFFFFF 沒有 token」（已修）| light 主題的頁底；互動 demo `.l17lpp8k` 兩個主題都強制淺色 | 補 `backgroundLight` |
| 遮罩衛生 | `claude -p` 看 viewport／mobile：無 cookie、modal、聊天機器人；HTML 裡 cookie 字樣是文章範例文字 | — |
