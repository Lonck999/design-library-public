---
version: alpha
name: Sprite Tint
themeReinterpretation: false
description: '圖示住在 sprite 裡，外面的選擇器碰不到它；能穿過去的只有繼承。拆解自 ionic.io/ionicons（Stencil 站，Ionicons 8.0.13），擷取 2026-11-08，風格分類 css-painted-icon 第 2 份。選站依據：scripts/_svgpaint-live-2026-11-07.mjs 對 10 個圖示庫官網重掃，ionicons 是唯一「519/522 顆可見圖示都是 <use href=#symbol>」且 symbol 內 path 零顏色屬性的站（phosphor／basicons／hugeicons／streamline 是 inline svg、線寬寫在屬性上；radix 是 fill 屬性；remixicon／akar／mynaui 首頁 svg=0）。原站線上實測（scripts/_ion-live-2026-11-08.mjs）：隱藏的 <svg data-ionicons style=display:none> 有 1,357 個 <symbol class=ionicon>，path 只帶 class（ionicon-fill-none／ionicon-stroke-width），三條規則 .ionicon{fill:currentColor;stroke:currentColor}、.ionicon-fill-none{fill:none}、.ionicon-stroke-width{stroke-width:32px} 決定一切；格子圖示 color 改 #0f0 ⇒ 截圖 207 個綠像素。與第 1 份 stroke-ink（lucide，inline svg、CSS 壓過屬性）是不同機制：<use> 複本在 shadow tree 裡，外部選擇器碰不到 path（_st-claims ③ 實測 0 紅像素），旋鈕只能做成可繼承的東西。主張 11 條（_st-claims），負向控制 14/14（_st-negctl）。'
colors:
  primary: "#3171E0"
  secondary: "#ECF0F6"
  neutral: "#697384"
  background: "#FFFFFF"
  surface: "#ECF0F6"
  surfaceAlt: "#F6F7F9"
  text: "#272A2F"
  ink: "#272A2F"
  heading: "#171C24"
  lead: "#3C4B62"
  muted: "#697384"
  faint: "#868B95"
  cellInk: "#373737"
  buttonInk: "#4C5873"
  toast: "#272A2F"
  onToastLink: "#AEC6FF"
  # 🔴 偏離：原站連結／toggle 藍 #3880FF 對白 3.68 ⇒ Ionic 自己的 primary-shade #3171E0（4.60）
  originalBlue: "#3880FF"
typography:
  h1:
    # 原站 IonEina（Ionic 自有字型、無公開授權）⇒ 不收，用原站自己的 fallback
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 48px
    fontWeight: 700
    lineHeight: 54px
    letterSpacing: -1.44px
  h4:
    fontFamily: 'Inter, "Inter UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: -0.24px
  p:
    fontFamily: 'Inter, "Inter UI", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 32px
  body:
    fontFamily: 'Inter, "Inter UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    letterSpacing: -0.24px
  li:
    fontFamily: 'Inter, "Inter UI", Helvetica, Arial, sans-serif'
    fontSize: 13px
    fontWeight: 600
    letterSpacing: -0.24px
  button:
    fontFamily: 'Inter, "Inter UI", Helvetica, Arial, sans-serif'
    fontSize: 13px
    fontWeight: 600
    lineHeight: 13px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 20px
  xl: 32px
  2xl: 60px
rounded:
  none: 0px
  badge: 4px
  input: 6px
  button: 8px
  toast: 15px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.buttonInk}"
    rounded: "{rounded.button}"
    padding: 9px 10px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.cellInk}"
    rounded: "{rounded.button}"
    padding: 0px
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.input}"
    padding: 20px 50px
  toast:
    backgroundColor: "{colors.toast}"
    textColor: "{colors.background}"
    rounded: "{rounded.toast}"
    padding: 0px 20px
---

# Sprite Tint

> **圖示住在 sprite 裡，外面的選擇器碰不到它；能穿過去的只有繼承。**

拆解自 [ionic.io/ionicons](https://api.example.com/ionicons)，擷取 2026-11-08。
風格分類 `css-painted-icon` —— **第 2 份**（第 1 份 `stroke-ink`）。bundle 名 `sprite-tint`。

完整選站紀錄、原站實測、偏離：`bundles/sprite-tint/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `<svg><use href="#name"/></svg>` ×519 | `Icon()` 只輸出這一種形狀 | ⑥ |
| `<symbol class="ionicon">` 的 path 只帶 class | 逐字收 81 個 symbol（27 名 × 3 變體）| 建置腳本驗「顏色屬性 0」|
| `.ionicon { fill/stroke: currentColor }` | 同名照收 | ① 9/9 畫面色＝外層字色 |
| `.ionicon-stroke-width { stroke-width: 32px }` | `calc(var(--st-stroke) * 1px)`，`--st-stroke: 32` | ④ 16／32／48 墨量遞增 |
| 格子 `svg { width: 32px; color: #373737 }` | `--st-icon-size`（長度，預設 1em）| ⑤ |
| Outline／Filled／Sharp 切換 | 只換 href 後綴，class 不動 | ⑥ 21 格 |
| 樣式表載不到 ⇒ outline path 預設 fill black ＝ 實心塊 | sprite 自帶 `:where()` 退路 `<style>`（權重 0）| ⑨ 墨量 1.00 倍 |

⚠️ **為什麼旋鈕只能是可繼承的**：`<use>` 的複本在 shadow tree，`.card path { stroke: red }` 選不到（③ 實測 0 紅像素）。能穿過邊界的只有繼承屬性（`color`、`fill`、`stroke`、`stroke-width`）與自訂屬性 —— 這是平台限制，不是本份的偏好。

## 特徵 CSS（探針槽位）

```css
:root { --st-stroke: 32; --st-icon-size: 1em; }
/* 🔴 識別度：sprite 的三條規則 —— path 只帶 class，顏色從 <use> 外面繼承進來 */
.ionicon { fill: currentColor; stroke: currentColor; }
.ionicon-fill-none { fill: none; }
.ionicon-stroke-width { stroke-width: calc(var(--st-stroke) * 1px); }
.st-icon { inline-size: var(--st-icon-size); block-size: var(--st-icon-size); color: inherit; vertical-align: -0.125em; }
/* 按鈕：原站 .btn（Designer pack）—— catskill 底、13/600、8px；hover 轉 #E3E9F3 */
.btn, [data-comp="button"] { background-color: #ECF0F6; color: #4C5873; border: 0; border-radius: 8px; padding: 9px 10px; font: 600 13px/13px Inter, Helvetica, Arial, sans-serif; letter-spacing: -0.24px; transition: box-shadow .3s, background-color .3s; }
.btn:hover, [data-comp="button"]:hover { background-color: #E3E9F3; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid #3171E0; outline-offset: 2px; }
/* 圖示格：原站 .icon-results__cell —— 透明、8px、2px 透明邊；hover 長出陰影（shadowIn），選中 catskill 底 */
.card, [data-comp="card"] { background-color: transparent; color: #373737; border: 2px solid transparent; border-radius: 8px; padding: 0; box-shadow: none; transition: background-color .4s, box-shadow .6s; }
.card:hover, [data-comp="card"]:hover { box-shadow: 0 3px 6px 0 rgb(0 0 0 / .1), 0 1px 3px 0 rgb(0 0 0 / .08); transition: background-color .4s, box-shadow .3s; }
/* 搜尋框：原站 search-input--large —— 白底無邊、6px、陰影浮起，focus 加深 */
.input, [data-comp="input"] { background-color: #FFFFFF; color: #272A2F; border: 0; border-radius: 6px; padding: 20px 50px; font: 400 16px/22px Inter, Helvetica, Arial, sans-serif; box-shadow: 0 3px 6px 0 rgb(0 0 0 / .1), 0 1px 3px 0 rgb(0 0 0 / .08); }
.input:focus, [data-comp="input"]:focus { box-shadow: 0 6px 12px 0 rgb(0 0 0 / .1), 0 1px 3px 0 rgb(0 0 0 / .08); outline: 2px solid #3171E0; outline-offset: 2px; }
/* toast：原站 toast-bar —— shark 底、15px、最深陰影；連結 melrose */
.dialogue, [data-comp="dialogue"] { background-color: #272A2F; color: #FFFFFF; border-radius: 15px; padding: 0 20px 0 30px; box-shadow: 0 16px 32px 0 rgb(0 0 0 / .1), 0 8px 16px 0 rgb(0 0 0 / .08); }
.link, [data-comp="link"] { color: #3171E0; text-decoration: underline; text-underline-offset: 3px; }
h1, [data-comp="h1"] { letter-spacing: -0.03em; color: #171C24; }
@media (prefers-reduced-motion: reduce) { .btn, .card, .input, [data-comp] { transition: none; } }
```

## 四條紅線

1. **不准用 `.xxx path`／`.xxx use { fill }` 替圖示上色** —— path 選不到（shadow 邊界），`use` 上寫 fill 會讓沒明寫 fill 的 path 被灌實。改色 ＝ 改祖先的 `color`（②，植入 `usefill`／`inlinestyle` 必紅）
2. **換變體 ＝ 換 href 後綴**，不是換 class（⑥，`variantcls`）
3. **`--st-stroke` 是 viewBox 512 單位的純數字**；寫成 `48px` 讓 calc 變成長度×長度、整條宣告失效，退回 32 —— 粗的那列跟預設一樣粗（④，`swunit`）
4. **color 寫在 HTML 祖先上，不寫在 `<svg>` 上** —— Chrome 156 forced-colors 不強制 SVG 元素自己的 `color`，寫在 svg 上的品牌色在高對比模式下原封不動（⑦，`fcsvg`；`_tmp-st-fc` 實測）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `.st-note--warn { color: #A33A00 }`（圖示跟句子一起變）| `.st-note--warn svg use { fill: #A33A00 }` |
| `<span class="mark" style="color:…">` 包 svg | `<svg style="color:…">`（`fcsvg`）|
| `use.setAttribute('href', '#leaf-sharp')` | `svg.classList.add('is-sharp')`（`variantcls`）|
| `--st-stroke: 48` | `--st-stroke: 48px`（`swunit`）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 按鈕樣本 1 個（<5）| page.html `class="btn"` 只有 1 處（Designer pack）；其他互動元件是圖示格（button 但無底無邊 ⇒ capture 不收）、toggle（文字）、announcement 的 button（第三方公告列，手機版 display none）| 小站屬實。元件改以圖示格／toggle／搜尋框／toast 為主體 |
| 卡片 0 張 | 原站沒有卡片 —— 版面是「hero → 搜尋 → 圖示格」| `card` 槽位給圖示格（同為可點擊方塊）|
| 「hover/active 有位移或縮放」＋verify「互動位移 transform」留紅 | 原站 hover transform 只有 `header-bar .nav__item:hover svg #arrow { translate(1px,-1px) }`、`.btn:hover svg #arrow { translate(0,1px) }` —— 外連／下載小箭頭的微動，不是按壓感；格子、按鈕本體都沒有位移 | **留紅不補**：為了 regex 塞一條 transform 等於捏造原站沒有的按壓感（stroke-ink／genko-cell／hairline-wrap 同處置）|
| 6 組 CSS 動畫 | shimmer＝骨架屏、slideIn/Out＝toast、shadowIn/Out＝格子 hover、slideInOut＝「Copied」確認 | 收 shadowIn/Out（改寫成 transition，同時長與時序）、slideIn（toast translate .6s easeOutExpo）；shimmer 不收（無骨架屏）|
| h1 -1.44px | `letter-spacing: -0.03em` @48 | 照收 |
| accent「純中性」| 藍只出現在連結／toggle／logo（weight 40），屬實 | primary 給藍（改 #3171E0），其餘全中性 |
| 1 個按鈕對比 <4.5 | `#697384` on `#ECF0F6` 4.19 | 改 `#4C5873`（6.22），偏離 |
| 雙主題 | theme-modes `dualTheme: false`，無 prefers-color-scheme 規則 | 不捏造暗色 |
| 第三方 | announcement-bar（OutSystems 公告）、Disqus、internal-ad | 不收 |
| 遮罩衛生 | `claude -p` 看 viewport／mobile：無 cookie／modal／聊天；有公告列 | 公告列不收 |
