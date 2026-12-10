---
version: alpha
name: Part Seam
themeReinterpretation: false
bgOverride: "#FFFFFF"
bgOverrideWhy: "computed.json effectiveBackground 自己標 ambiguous:true（#151515 與 #000000 各 1/7 同票、from div.bg-purple-gradient），draft 因此判 dark #151515。但 full.png 像素最大桶 #FFFFFF 44.4%（#151515 19.6%、#1F1F1F 7.7%），probe-theme 獨立判 bg #FFFFFF from point-sample、isDark false；原站是黑白交替帶狀（hero 黑→Featured 白→產品黑→topics 白→頁尾黑），頁面本體是白。KNOWN-ISSUES 2026-10-20 extract 底色 fallback 同族。"
description: '元件的內部是封住的，要改它只有三條縫。拆解自 www.redhat.com（Red Hat Design System rhds ＋ felt 主題），擷取 2026-11-03，風格分類 part-exposed 第 1 份。原站線上 240 個 shadow host、16 組 part、135 個 <template shadowrootmode>（宣告式 shadow DOM），styles.css 裡 ::part 規則 95 條、:not(:defined) 規則 31 條。三條縫：① part —— rh-cta 的紅藥丸其實是 shadow 內 <span part="container">（#EE0000、1px 框、16px 32px、64px 圓角），rh-card 開 container／header／image／body／footer，rh-tab 的紅色指示線是 [part=button]::after 3px；rh-tag 的外框 #container 沒開 part ⇒ 消費端改不到。② 宿主參數 —— variant 只是一組 --rh-cta-* 值寫在宿主上，畫法在 shadow 裡只有一份；顏色全是 light-dark() 一行兩值，區塊用 color-palette 屬性切 color-scheme，元件不必知道自己在黑底還白底。③ 升級前佔位 —— rh-cta[variant=primary]:not(:defined) 用 light DOM 規則畫出同一顆紅藥丸（原站關 JS 實測：宿主 #EE0000、1px 框、64px），升級後自動失效。主張 15 條（scripts/_ps-claims-2026-11-03.mjs）、負向控制 15/15 每個紅在預期那一條（scripts/_ps-negctl-2026-11-03.sh）。'
colors:
  # 原站 --rh-color-* 的淺色值（light-dark 的第一個值）；深色值在 tokens/colors.css
  primary: "#EE0000"
  secondary: "#151515"
  tertiary: "#0066CC"
  neutral: "#4D4D4D"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceRaised: "#F2F2F2"
  surfaceDark: "#151515"
  text: "#151515"
  ink: "#151515"
  muted: "#4D4D4D"
  link: "#0066CC"
  linkHover: "#003366"
  linkOnDark: "#92C5F9"
  borderSubtle: "#C7C7C7"
  borderSubtleOnDark: "#4D4D4D"
  brandHover: "#A60000"
  onPrimary: "#FFFFFF"
  tagInk: "#3D2785"
typography:
  h1:
    fontFamily: 'RedHatDisplay, "Red Hat Display", Helvetica, Arial, sans-serif'
    fontSize: 36px
    fontWeight: 500
    lineHeight: 46.8px
  h2:
    fontFamily: 'RedHatDisplay, "Red Hat Display", Helvetica, Arial, sans-serif'
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36.4px
  h3:
    fontFamily: 'RedHatDisplay, "Red Hat Display", Helvetica, Arial, sans-serif'
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36.4px
  h4:
    fontFamily: 'RedHatDisplay, "Red Hat Display", Helvetica, Arial, sans-serif'
    fontSize: 20px
    fontWeight: 500
    lineHeight: 26px
  p:
    fontFamily: 'RedHatText, "Red Hat Text", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  body:
    fontFamily: 'RedHatText, "Red Hat Text", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 27px
spacing:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 16px
  xl: 24px
  2xl: 32px
  4xl: 64px
rounded:
  none: 0px
  sm: 3px
  md: 6px
  lg: 16px
  pill: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 16px 32px
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: 16px 32px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 24px
---

> **元件的內部是封住的。要改它，只有三條縫：part 開放的部位、宿主上的參數、升級前的佔位。**
> 縫以外的地方，選擇器碰不到 —— 那不是限制，是合約。

拆解自 [www.redhat.com](https://api.example.com/en)，擷取 2026-11-03。
風格分類 `part-exposed` —— **第 1 份（1/2）**。bundle 名 `part-seam`。

完整選站紀錄、原站實測、偏離：`bundles/part-seam/README.md`。

## 三條縫（原站逐字，captures/redhat/styles.css）

| 縫 | 原站寫法 | 本份 |
|---|---|---|
| ① part | felt 主題 `&::part(button):hover { background-color: var(--felt-preview-color-interactive-primary-hover) }`，共 95 條 | `ps-card::part(container)`／`::part(header)` |
| ② 宿主參數 | `rh-cta[variant="primary"] { --rh-cta-background-color: var(--rh-color-brand-red-on-light,#ee0000); … }` | `ps-cta[variant="primary"] { --ps-cta-bg: var(--ps-brand); … }` |
| ③ 升級前佔位 | `rh-cta[variant="primary"]:not(:defined, [rh-shared-libs-dsd]) { … }`，共 31 條 | `ps-cta:not(:defined) { background-color: var(--ps-cta-bg); … }` |

## 特徵 CSS（探針槽位）

```css
:root { --ps-brand: #EE0000; --ps-brand-hover: #A60000; --ps-text: #151515; --ps-border-subtle: #C7C7C7; --ps-link: #0066CC; }
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] { background-color: var(--ps-brand, #EE0000); color: #FFFFFF; border: 1px solid var(--ps-brand, #EE0000); border-radius: 64px; padding: 16px 32px; font-family: RedHatDisplay, "Red Hat Display", Helvetica, Arial, sans-serif; font-weight: 700; transition: background-color .2s ease, border-color .2s ease; }
.btn:hover, [data-comp="button"]:hover, .gds-button:hover, [data-comp="button-primary"]:hover { background-color: var(--ps-brand-hover, #A60000); border-color: var(--ps-brand-hover, #A60000); }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid var(--ps-link, #0066CC); outline-offset: 2px; }
.card, [data-comp="card"], .panel, [data-comp="panel"] { background-color: #FFFFFF; color: var(--ps-text, #151515); border: 1px solid var(--ps-border-subtle, #C7C7C7); border-radius: 16px; padding: 24px; }
.card:hover, [data-comp="card"]:hover { border-color: var(--ps-text, #151515); }
.link, [data-comp="link"] { color: var(--ps-link, #0066CC); font-weight: 700; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { color: #003366; text-decoration: underline; }
.input, [data-comp="input"] { border: 1px solid #C7C7C7; border-radius: 3px; padding: 8px 16px; }
@media (prefers-reduced-motion: reduce) { .btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] { transition: none; } }
```

## 元件端（bundle 版，components.bundle.js 的 shadow 樣式節錄）

```css
:host { display: inline-flex; border-radius: var(--ps-cta-radius, 64px); }
[part=container] { padding: var(--ps-cta-padding, 16px 32px); border: 1px solid var(--ps-cta-border, transparent); border-radius: var(--ps-cta-radius, 64px); background-color: var(--ps-cta-bg, transparent); color: var(--ps-cta-ink, #0066CC); }
:host(:hover) [part=container] { background-color: var(--ps-cta-bg-hover, var(--ps-cta-bg, transparent)); }
:host(:focus-within) [part=container] { outline: 2px solid var(--ps-focus, #0066CC); outline-offset: 2px; }
```

## 四條紅線

1. **variant 不進 shadow** —— shadow 裡每個值只寫一次 `var(--ps-<元件>-*, …)`；variant 是宿主上的一組值。三種 CTA 共用同一張 adopted 樣式表（`_ps-claims` ④、負向控制 `variantinshadow`／`nocache`）
2. **沒開的部位就是改不到** —— tag 的外框 `#container` 刻意不開 part（原站同）。外部 `ps-tag #container`、`ps-tag::part(container)` 都無效（⑥、`tagpart`）
3. **slot 進來的內容，保證值寫在宿主外面** —— 外部文件的一般宣告在層疊上贏過 shadow 裡的 `::slotted()`；今晚第一版用 `::slotted(*){margin:0}` 擋 `h3` 的 margin，擋不住，升級後卡片高 21px（⑬、`hostfontpre`）
4. **升級前後尺寸差 ≤ 2px** —— `:not(:defined)` 規則與 shadow 樣式量出同一個盒子，否則 JS 一載入版面就跳（⑫⑬、`noprebg`／`prenopad`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `ps-cta[variant="primary"] { --ps-cta-bg: … }` | 在 shadow 裡寫 `:host([variant=primary]) [part=container] { … }` —— 每加一個 variant 就要改元件 |
| 消費端 `.ps-compact ps-card::part(container) { padding: … }` | `.ps-compact ps-card .inner { … }` —— 碰不到 shadow，而且不會報錯 |
| 深區用 `data-ps-palette="darkest"` 切 `color-scheme` | 做一個 `variant="dark"` —— 原站 rh-card 沒有 dark variant，靠 `light-dark()` 繼承 |
| 焦點環寫 `:host(:focus-within)` | `:host(:focus)` —— 焦點在 slot 進來的 `<a>` 上時宿主不是 `:focus`（`focusonly` 紅在 ⑩） |
| `ps-card { font-size: … }` 不限升級前 | 只寫在 `:not(:defined)` —— 升級後 footer 跳回 body 的 18px/27（`hostfontpre` 紅在 ⑬） |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 首抓按鈕 0 個／線索 51（G-7 紅線）| `_wc-diag`：shadow 內 `<span part="container">` 才有外觀，但文字是 light DOM 經 `<slot>` 投影，span 的 `textContent` 是空字串 ⇒ `capture.mjs` 的 `shortText` 判 false | **修 `capture.mjs`**（shadow 分支文字改看宿主），`--update` 重抓 → 4 顆真 CTA。其餘 47 個是無外觀的 link 型 `rh-cta`，不是按鈕 |
| draft theme dark #151515 | 見 front matter `bgOverrideWhy` | `bgOverride: #FFFFFF` |
| 1 個按鈕對比 < 4.5 | `Get portfolio details` 白字在深區、draft 拿頁面底色算（`contrastBasis: page-background`）| 誤判；primary 白／#EE0000 = 4.53（原站值，貼線，`_ps-claims` ⑮）|
| 3 組 keyframes（bounce／pop-in／shimmer）| `rh-navigation-event-bounce` 是導覽列通知點、`hp-hero-pop-in-centered` 是首頁 hero、`shimmer` 是 skeleton loader | 都不屬於「元件樣式邊界」這個維度，不收（G-88）|
| `trustecm.css`（TrustArc cookie）在 styles.css | 第三方，G-7 | 不採用任何值 |
| 遮罩衛生 | `claude -p` 看 viewport／full／mobile 三張：無 cookie 橫幅、modal、遮罩、聊天、登入彈窗；`_wc-live` 大面積 fixed 0 | 乾淨 |
