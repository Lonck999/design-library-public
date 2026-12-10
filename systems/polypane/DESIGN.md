---
version: alpha
name: Clone Mark
themeReinterpretation: false
description: '換行不是裝飾的終點：每一行都拿到自己完整的底線、底色與漸層。拆解自 polypane.app（Polypane 瀏覽器官網，Gatsby＋CSS Modules），擷取 2026-11-05，風格分類 fragment-cloned 第 1 份（1/2）。原站線上 CSSOM 有 17 條 box-decoration-break: clone：① 所有 <a> 的底線不是 text-decoration，是 linear-gradient 畫的 100% 2px 背景，hover 撐成 100% 100% 螢光筆，配 padding 2px／margin -2px／clone ⇒ 斷行處兩端各自留 2px；② 13 種 punchout 漸層字（background-clip: text）配 clone ⇒ 每行從起點色重來；③ 一處 inline-block 上寫 slice（空宣告，inline-block 不會被切段）。本份收前兩種、補 mark 與 inline code 兩種原站沒 clone 的行內裝飾，並把 slice 收成「要一條帶子貫穿整句時才明寫」的選擇。主張 15 條（scripts/_cm-claims-2026-11-05.mjs，clone／slice 並排量幾何與像素）、負向控制 20/20（scripts/_cm-negctl-2026-11-05.sh）。'
colors:
  # captures/polypane/styles.css 與 _cm-live-2026-11-05.mjs 線上 computed
  primary: "#0A1530"
  secondary: "#0079B1"
  tertiary: "#008300"
  neutral: "#506478"
  background: "#F7FAFF"
  surface: "#FBFBFB"
  text: "#333338"
  ink: "#333338"
  heading: "#0A1530"
  muted: "#506478"
  onPrimary: "#FFFFFF"
  linkMark: "#BDE7F6"
  # backgrounds 權重第 1：產品 demo 區的深色面板（FeatureVideo 卡片底，1354×844）
  surfaceDark: "#353447"
  # rgba(103,178,111,.1) 疊在 #F7FAFF：Full Changelog 綠底、選中分頁的淡綠底
  surfaceGreen: "#E9F3F1"
  tag: "#0069A1"
typography:
  h1:
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 48px
    fontWeight: 900
    lineHeight: 47.04px
  h2:
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 44px
    fontWeight: 900
    lineHeight: 52.8px
    letterSpacing: -0.66px
  h3:
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 18.72px
    fontWeight: 700
    lineHeight: 32.76px
  p:
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
  body:
    fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28px
spacing:
  xs: 2px
  sm: 4px
  md: 8px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 80px
rounded:
  none: 0px
  sm: 4px
  md: 8px
  lg: 10px
  pill: 40px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 5.94px 32px
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.muted}"
    rounded: "{rounded.pill}"
    padding: 0px 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 32px
---

# Clone Mark

> **換行不是裝飾的終點：每一行都拿到自己完整的底線、底色與漸層。**

拆解自 [polypane.app](https://api.example.com/)，擷取 2026-11-05。
風格分類 `fragment-cloned` —— **第 1 份（1/2）**。bundle 名 `clone-mark`。

完整選站紀錄、原站實測、偏離：`bundles/clone-mark/README.md`。

## 一條規則

裝飾畫在 `background`／`padding`／`border-radius`／`box-shadow` 上的**行內**元素，一律 `box-decoration-break: clone`。
要「一條帶子貫穿整句」才寫 `slice`，而且要明寫（`.cm-flow`），不靠預設值。
`inline-block` 不會被切段，**不寫**（原站在 inline-block 上寫 slice 是空宣告）。

| 元素 | 原站 | 本份 |
|---|---|---|
| 連結 `a` | 背景 2px 底線＋clone ✅ | 照搬 |
| 漸層字 punchout | clip:text＋clone ✅，但另加 `white-space: nowrap` | 照搬 clone，**不抄 nowrap** |
| `mark` | 原站沒有 | 補（basecamp.com 同型）|
| inline `code` | 有底色＋padding＋圓角，**沒 clone** | 補 clone |
| tag（inline-block）| 寫了 slice（空宣告）| 不寫 |

## 特徵 CSS（探針槽位）

```css
:root { --cm-bg: #F7FAFF; --cm-ink: #333338; --cm-heading: #0A1530; --cm-muted: #506478; --cm-link-mark: rgba(16, 175, 220, .25); }
/* primary：原站 CTA-small 深墨藍膠囊（四層陰影逐字）*/
.gds-button, [data-comp="button-primary"] { background-color: #0A1530; color: #FFFFFF; border: 0; border-radius: 40px; padding: 5.94px 32px; font-family: "Inter", system-ui, sans-serif; font-weight: 800; box-shadow: rgba(0, 0, 0, .024) 0 0 0 1px, rgba(0, 0, 0, .05) 0 1px 0 0, rgba(0, 0, 0, .03) 0 0 8px 0, rgba(0, 0, 0, .1) 0 20px 30px 0; }
/* 一般按鈕：原站 Watch video —— 透明底、1px muted 框、膠囊 */
.btn, [data-comp="button"] { background-color: transparent; color: #506478; border: 1px solid #506478; border-radius: 50px; padding: 0 12px; font-family: "Inter", system-ui, sans-serif; font-weight: 600; }
.btn:focus-visible, [data-comp="button"]:focus-visible, .gds-button:focus-visible, [data-comp="button-primary"]:focus-visible { outline: 2px solid #1E90FF; outline-offset: 3px; }
/* 卡片：原站 testimonial */
.card, [data-comp="card"], .panel, [data-comp="panel"] { background-color: #FBFBFB; color: #000000; border: 1px solid rgba(0, 10, 20, .2); border-radius: 8px; padding: 32px; box-shadow: rgba(0, 0, 0, .024) 0 0 0 1px, rgba(0, 0, 0, .05) 0 1px 0 0, rgba(0, 0, 0, .03) 0 0 8px 0, rgba(0, 0, 0, .1) 0 20px 30px 0; }
/* 🔴 識別度：連結底線是背景，hover 撐滿；clone 讓斷行處兩端各留 2px */
.link, [data-comp="link"] { color: inherit; font-weight: 600; text-decoration: none; background: linear-gradient(rgba(16, 175, 220, .25), rgba(16, 175, 220, .25)) 100% 100% / 100% 2px no-repeat; padding: 2px; margin: -2px; -webkit-box-decoration-break: clone; box-decoration-break: clone; transition: background-size .25s ease-out; }
.link:hover, [data-comp="link"]:hover { background-size: 100% 100%; }
/* 輸入框：原站搜尋框的 1px inset ring（DocSearch 元件，但它是首頁唯一的輸入框外觀）*/
.input, [data-comp="input"] { border: 0; border-radius: 40px; padding: 0 8px; background: rgba(255, 255, 255, .533); box-shadow: rgba(97, 97, 97, .2) 0 0 0 1px inset; }
/* 互動位移：原站 CTA 箭頭 hover translateX(8px)、本份按鈕 hover translateY(-1px) */
.gds-button:hover, [data-comp="button-primary"]:hover, .btn:hover, [data-comp="button"]:hover { transform: translateY(-1px); }
@media (prefers-reduced-motion: reduce) { .link, [data-comp="link"] { transition: none; } .gds-button:hover, [data-comp="button-primary"]:hover, .btn:hover, [data-comp="button"]:hover { transform: none; } }
```

## 四條紅線

1. **行內裝飾一律 clone** —— 連結、mark、code、漸層字（②④⑤ 量 clone 與 slice 並排的幾何差與角落像素）
2. **漸層字不准用 nowrap 逃避斷行** —— 原站 `.Punchout { white-space: nowrap }` 是「不讓它斷」，不是「讓它斷得好看」（①、`punchnowrap`）
3. **漸層停點用可讀色** —— 原站綠 2.46、藍 2.27、金 1.75，大字 3:1 都不到；停點換成 ≥4.5 的 `--cm-*-text`，亮色只給非文字裝飾（⑧、`punchbright`／`goldbright`）
4. **背景畫的底線在 forced-colors 與 print 要換回 `text-decoration`** —— 系統色會吃掉背景，紙上沒有 hover（⑩⑫）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<a class="cm-link">` 的底線走 background | `text-decoration: underline` ＋ `text-underline-offset` —— 撐不成螢光筆（`textdeco`）|
| 漸層字讓它斷，靠 clone 每行重來 | `white-space: nowrap` —— 390 寬直接溢出 |
| `.cm-flow` 明寫 slice | 什麼都不寫然後說「slice 是我要的」—— 讀的人分不出是選擇還是忘了 |
| inline-block 標籤什麼都不寫 | 在 inline-block 上寫 `box-decoration-break`（`tagslice`）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 4 個按鈕對比 < 4.5 | `Start Free Trial`×3（漸層底 `linear-gradient(135deg,#0086E3,#00B03B)`，draft 讀不到漸層底，拿頁面底色算 1.05）、`Polypane` logo（漸層字）| 誤判；但實算白字在漸層兩端是 3.80／2.89 —— **原站真的不達標**。本份 CTA 改用原站另一顆 CTA-small 的實心 `#0A1530`（18.06）|
| 21 組 keyframes | Flask 球、3D hero、404 浮動、複製提示…全是產品 demo 動畫 | 不屬於本維度，不收（G-88）|
| inset 陰影 | DocSearch 搜尋鈕 `inset 0 0 0 1px`（Algolia 元件，但站方用 `--docsearch-*` 改過色）| 收進探針 `input` 槽位；bundle 本身沒有輸入框元件 |
| 漸層 | `signature.css.gradients` 5 條：punchout 兩組、Hero 按鈕、FeatureList 淡綠底、logo | punchout 收（壓深停點）、其餘不收 |
| 「hover 有位移或縮放」| 原站 `CTA-small:hover svg { translateX(8px) }`、case study 圖片 `translateY(-4px)` | 按鈕收 `translateY(-1px)`（寫進特徵 CSS）；圖片不收 |
| 主色覆蓋 `#353447`／`#E9F3F1` | 前者是產品 demo 深色面板（backgrounds 權重第一）、後者是 10% 綠底疊在頁底 | 補成 `surfaceDark`／`surfaceGreen` token；本份 UI kit 不畫 demo 面板 |
| 遮罩衛生 | `claude -p` 看 viewport／mobile：無 cookie、modal、聊天；右上角暫停鈕屬內容 | — |
