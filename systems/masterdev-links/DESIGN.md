---
version: alpha
name: Tint Inline
themeReinterpretation: false
description: '底線色不是另一個顏色，是字色的淡版：行內連結（文章正文裡、旁邊有非連結文字）畫 1px 實線底線，底線色 = color-mix(in oklch, currentColor 45%, transparent) —— 原站 computed 是「字色同 RGB、alpha .45」，28/28 顆行內連結都是；偏移 .16em 純 em（16px → 2.56px、22px → 3.52px、32px → 5.12px，沒有固定下限）。hover／focus 時顏色從字移到線：字色退回正文色（淺 #323232／深 #E4E4E4），底線改 currentColor 實心，粗細 1px → 2px；只 transition color 與 text-decoration-color .15s（粗細是整數跳）。致謝行（頁尾「感謝 X 贊助」）是唯一借外來色相的角色：字是正文色，底線 = 品牌紅 oklch(.67 .24 27.98) × 50%、偏移 .25em，hover 變品牌紅實色。站頭、tag、文章卡標題、按鈕不畫底線，各有非顏色線索（深色條、框、粗體大字、框），站頭與標題 hover 才出現底線。底線一律長寫屬性。原站淺色連結 oklch(64% .172 24) 對 #F8F8F8 只有 3.45:1，本份淺色壓到 56%（#C53E3F，4.78:1），色相色度不動。拆解自 blog.master.dev 文章頁，擷取 2026-11-20（light-dark() ＋ color-scheme 雙主題），風格分類 underline-coded 第 2 份。'
colors:
  primary: "#C53E3F"
  secondary: "#EBEBEB"
  tertiary: "#FF3B34"
  neutral: "#D0D0D0"
  background: "#F8F8F8"
  surface: "#EBEBEB"
  surfaceAlt: "#FFFFFF"
  text: "#323232"
  ink: "#323232"
  heading: "#323232"
  muted: "#555555"
  line: "#D0D0D0"
  focus: "#C53E3F"
  action: "#C53E3F"
  onAction: "#323232"
  accent: "#FF3B34"
typography:
  h1:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 60px
    fontWeight: 860
    lineHeight: 61.2px
    letterSpacing: -1.68px
  h2:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 36px
    fontWeight: 750
    lineHeight: 41.04px
    letterSpacing: -0.612px
  h3:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 25.6px
    fontWeight: 700
    lineHeight: 32px
  body:
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, "Open Sans", "Helvetica Neue", "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 33px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 12px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 24px 24px 24px 24px
---

# Tint Inline

> **底線色是字色的淡版（`color-mix(currentColor 45%, transparent)`），不是另一個 token；hover／focus 時顏色從字移到線 —— 字退回正文色、底線實心加粗。**

拆解自 blog.master.dev（Frontend Masters 部落格）文章頁，擷取 2026-11-20。風格分類 `underline-coded` —— **第 2 份**。bundle 名 `tint-inline`。

## 為什麼選這站（G-153：補第 1 份 dash-inline 的空洞）

- 第 1 份 `dash-inline`（Red Hat）的底線色是**獨立的灰 token**（`--di-ul-quiet`）；BACKLOG 11-19 第三列「底線色走 color-mix(currentColor) 而非獨立灰」標「未量」
- `node scripts/_ulcol-live-2026-11-20.mjs --self-test <url…>` 真瀏覽器量 30 站「有底線的 `<a>` 的底線色跟字色的關係」（self-test 是正向控制：預期 UL=3 DIFF=2 ALPHA=1 SAMEHUE=1）：
  - **blog.master.dev 文章頁 UL=28、ALPHA=28、SAMEHUE=23**（另 5 顆是致謝行：灰字配品牌紅 50%）← 選它
  - kottke.org：樣式表有 `color-mix(currentcolor 35%)`，但那段在留言區，頁面實例只有 2 顆
  - atlassian.design：22 顆 alpha<1 但全是 `transparent`（subtle link 不畫線），SAMEHUE 0
  - tailwindcss.com：只在文件示範 `decoration-*/30`；lea.verou.me 樣式表有 `color-mix(currentcolor 30%)`，首頁 0 顆有底線
  - W3C 規範 739 顆底線色 ≠ 字色，但是固定灰 #707070（跟 dash-inline 同型，不補洞）
- `_deco-live-2026-11-19` 另量 28 個網址找「多種線型各有角色」（BACKLOG 第一列）：**只有 `abbr` dotted**（W3C、FT），沒有站把 dotted／wavy／double 當連結角色 ⇒ 那一列今晚找不到來源，不硬做

## 機制（原站 → 本份）

| 原站（`_md-orig.json` 實測 computed）| 本份 | 主張 |
|---|---|---|
| `.article-content a`：underline／solid／1px；底線 `color-mix(in oklch, var(--link-color), transparent 55%)` ⇒ computed 字色同 RGB、alpha .45 | `color-mix(in oklch, currentColor var(--ti-ul-mix), transparent)`，`--ti-ul-mix: 45%` | T1 T5 |
| offset `.16em`：12→1.92、16→2.56、19.2→3.072、24→3.84、32→5.12、48→7.68px | `--ti-ul-offset: .16em` | T2 |
| hover／focus：字 → `--text`（#323232／#E4E4E4）、底線 `currentcolor`、thickness 2px；offset 不動 | `:is(:hover, :focus-visible)` 同三項 | T3 T6 |
| transition `color, text-decoration-color .15s ease` | 同；reduced-motion 0s | T9 |
| `.contributions a`：字 = 正文色（繼承）、底線 `color-mix(in srgb, var(--brand-red), transparent 50%)`、thickness auto、offset .25em；hover 品牌紅實色 | `.ti-link--credit`，`--ti-ul-mix-credit: 50%`、thickness 1px | T4 T7 |
| 站頭 6、頁尾 21、tag 雲 11 顆：`none`；站頭 hover → underline | Header／Tags／Cards／Button 一律 none；Header、Card 標題 hover 才畫 | T8 |
| 深色：字 oklch(.71 .172 24) #FA6F6B、底線同 RGB alpha .45；hover 字 #E4E4E4 | `light-dark()` | T10 |

## 特徵 CSS（探針槽位）

探針頁的 `.link` 就是行內連結的位置；`.panel` 對應原站唯一有陰影的容器（程式碼框 `.wp-block-code`）。

```css
:root { --ti-ul-mix: 45%; --ti-ul-offset: .16em; --ti-ul-thin: 1px; --ti-ul-thick: 2px; }
.link, [data-comp="link"] { color: #C53E3F; text-decoration-line: underline; text-decoration-style: solid; text-decoration-thickness: var(--ti-ul-thin); text-decoration-color: color-mix(in oklch, currentColor var(--ti-ul-mix), transparent); text-decoration-skip-ink: auto; text-underline-offset: var(--ti-ul-offset); transition-property: color, text-decoration-color; transition-duration: .15s; transition-timing-function: ease; }
.link:hover, [data-comp="link"]:hover { color: #323232; text-decoration-color: currentColor; text-decoration-thickness: var(--ti-ul-thick); }
.link:focus-visible, [data-comp="link"]:focus-visible { color: #323232; text-decoration-color: currentColor; text-decoration-thickness: var(--ti-ul-thick); outline: 2px solid currentColor; outline-offset: 2px; border-radius: 2px; }
.card, [data-comp="card"] { background-color: #EBEBEB; color: #323232; border: 1px solid #D0D0D0; border-radius: 8px; padding: 24px; }
.panel, [data-comp="panel"] { background: linear-gradient(20deg, #F8F8F8 20%, #FF3B34, #F8F8F8 80%); box-shadow: 0 3px 5px rgba(0, 0, 0, .1); border-radius: 12px; padding: 1px; }
.btn, [data-comp="btn"] { color: #323232; background-color: transparent; border: 1px solid #FF3B34; border-radius: 4px; padding: .5rem 1rem; text-decoration-line: none; }
@media (prefers-reduced-motion: reduce) { .link, [data-comp="link"] { transition-duration: 0s; } }
```

## 五條紅線

1. **行內底線色只能從字色混出來**：`color-mix(currentColor X%, transparent)`；不另開底線色 token，也不寫成 `var(--ti-link)` —— 寫死對象，字色一換（深色、父層改色）底線就留在舊色相（T5 反事實）
2. **作用中是「顏色從字移到線」**：hover／focus 字退回正文色、底線 currentColor 實心、粗細 1→2px；只換字色不動線＝少了主要訊號（T3）
3. **偏移是純 em**：`.16em`（致謝 `.25em`）；不加 px 下限，也不寫死 px（T2）
4. **外來色相只給致謝角色**：正文色的字 ＋ 品牌色 50% 的底線；行內連結不借品牌色（T4）
5. **元件不收底線參數**：`Link({ role })` 只認 `inline`／`credit`（T11）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 段落裡的連結用 `Link()`，底線自動是字色 45% | 另開 `--underline-color` 灰 token（那是 dash-inline 的做法，不是這套）|
| hover 讓字退回正文色、底線加粗 | hover 只把字變深、底線停在淡色 |
| 致謝行用 `Credits()`：字跟正文一樣、線是品牌色 | 致謝行也用連結紅字（頁尾一排紅字會搶正文）|
| tag、卡片標題、按鈕不畫底線，靠框／字重 | 全站 `a { text-decoration: underline }` 一刀切 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 3、卡片 0 | 原始碼線索 2（RSS 鈕、側欄課程鈕）、文章頁本來沒有卡片元件；本分類量的是連結 | 照收；按鈕只做 `.ti-button`（原站 `.button` 1px 品牌紅框）|
| capture 第一輪 `colorScheme: os-default` ⇒ computed／draft 是深色，verify 底色 ΔE 84.85、字色 ΔE 65.41 | 凌晨本機 OS 深色（G-212④ 同型）| `CAPTURE_SCHEME=light` 重抓（meta `forced:light`）＋四支 probe `--force` 重跑＋重 extract；兩主題 token 取 `_md-orig`（`Emulation.setEmulatedMedia`、印 `matchMedia`，G-218②）|
| 🔴 probe-theme 第一輪「0/1 有雙主題」 | 原站色值是 oklch()，probe 的 `lum()` 只認 `rgb()` ⇒ 恆 null ⇒ 判單一主題。修 `norm()`（canvas 轉 rgba，G-39）後 1/1；回歸 22 站見 KNOWN-ISSUES 11-20 | 以修後為準 |
| draft 警告「1 個按鈕文字對比 < 4.5」 | RSS 鈕 oklch(63% 0 68) 對淺底 3.1 | 本份不做 RSS 鈕；次要字 `--ti-text-2` 壓到 45% |
| 原站淺色連結 3.45:1 | `_md-orig`：#E15856 on #F8F8F8 | 淺色 L 64% → 56%（README 差異 #1）|
| 原站 3 組 @keyframes（button-shine、scale-down-on-scroll、scroll-in）| 分別是 `.sale-button` 促銷鈕 hover 的光澤、`.single-featured-image` 文章首圖捲動縮小、`.dollar-amount` 金額數字逐位進場（讀樣式表第 1009／1031／1367 行的所屬選擇器） —— 都不是底線規則 | 不收（README「沒做的」）|
| 原站唯一陰影 `0 3px 5px` | 程式碼框 `.wp-block-code`（light-dark(.1, .9) 黑）| `.ti-code` 收；特徵 CSS 放 `.panel` 槽位（容器對容器，不是塞進不相干元件）|
