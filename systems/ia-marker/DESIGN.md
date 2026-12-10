---
version: alpha
name: Dash Hang
themeReinterpretation: false
description: '清單記號是排版決定（marker-glyphed 第 1 份）：無序清單的記號是一個字串字符「– 」（全站一條 list-style 宣告），記號左緣正好落在段落左緣 —— 清單的左邊距就是記號字串的寬度（用出貨的字型量出來，跟字串放在同一個 token 檔）；有序清單保留數字、靠右對齊，一位數懸到段落左緣，兩位數多的一位伸進左側留白；導覽與卡片裡的連結清單不畫記號但仍是清單（list-style-type 空字串＋role=list）；註腳數字用 counter＋::before 浮在左邊、固定欄寬、粗體 sans（::marker 給不了寬度與浮動）。記號色＝字色（原站兩種主題都一樣）。原站 iA（ia.net）：記號字串全站一條是對的，但左邊距 1.1em 是手打的，跟 iA Sans 的「– 」寬 0.873em 無關 ⇒ 記號比段落左緣往右偏 3px（1280）／4.5px（390）；字型是 iA 自家的 iA Sans／iA Serif（不收），本份換同公司開源的 iA Writer Quattro（OFL），並用它重量懸掛寬度。'
colors:
  primary: "#DEDEDE"
  secondary: "#1A1A1A"
  tertiary: "#122A3C"
  neutral: "#191919"
  background: "#141414"
  surface: "#191919"
  text: "#DEDEDE"
  ink: "#DEDEDE"
  heading: "#DEDEDE"
  muted: "#A0A0A0"
  line: "#2E2E2E"
  focus: "#DEDEDE"
  action: "#1A1A1A"
  onAction: "#FFFFFF"
  actionQuiet: "#EEEEEE"
  onActionQuiet: "#1A1A1A"
  link: "#DEDEDE"
  dayPage: "#F9F9F9"
  dayInk: "#1A1A1A"
  dayCard: "#FBFBFB"
  guide: "#00C3FF"
typography:
  h1:
    fontFamily: '"iA Writer Quattro", system-ui, sans-serif'
    fontSize: 57px
    fontWeight: 700
    lineHeight: 57px
    letterSpacing: -0.855px
  h2:
    fontFamily: '"iA Writer Quattro", system-ui, sans-serif'
    fontSize: 26.108px
    fontWeight: 700
    lineHeight: 28.7188px
  h3:
    fontFamily: '"iA Writer Quattro", system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 30px
  body:
    fontFamily: '"iA Writer Quattro", system-ui, sans-serif'
    fontSize: 22px
    fontWeight: 400
    lineHeight: 36.3px
  button:
    fontFamily: '"iA Writer Quattro", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 16px
spacing:
  xs: 5.5px
  sm: 11px
  md: 22px
  lg: 33px
rounded:
  none: 0px
  card: 12px
  pill: 9999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.pill}"
    padding: 12.8px 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
---

# Dash Hang

> 清單的左邊距，就是記號的寬度。

拆解自 [ia.net/topics/charts-and-tables](https://api.example.com/topics/charts-and-tables)（iA，擷取 2026-12-08；capture 的 Chrome 落在深色主題，`theme-modes.json` 另量到淺色）。風格分類 **`marker-glyphed`**（新分類，1/2）。bundle 在 `bundles/dash-hang/`。

## 為什麼是它（開分類）

2026-12-07 配額 54 類全滿。`_gap-2026-12-04.sh` 重跑，還沒開的 🔴 裡 `list-style-type 字串` bundle=0／capture=29，capture 側的原文（逐條讀過）：bootstrap-zindex 多是 `""`（去記號）、dropbox `"• "`、vercel `"— "`／`"▲"`、planetscale-gamut 巢狀 `"* "`→`"- "`、webrtc-amend `"↪ "`、stroke-ink `"» "`（DocSearch）—— 記號是一個被選過的字符。

選站 `scripts/_mg-curl-2026-12-08.sh`（文字層 98 站，欄位定義寫在檔頭；正向對照 planetscale.com LSS 3＝capture 側 3）：大多數站 0；DocSearch 的 `"» "` 出現在 react.dev／hono／alpine（第三方元件，不收）；Tailwind `.prose ::marker` 的 `--tw-prose-bullets` 出現在 tailscale／railway／zed／ghost（框架預設值，不是選擇）。**ia.net 是唯一一站「整站一條字串記號 ＋ 卡片清單去記號 ＋ 註腳 counter 懸掛」三種角色都有、而且是自家寫的**。blog.master.dev 有 `::marker { content: "👉 " }` 但網域已用（tint-inline）。

## 原站實測

### 真瀏覽器（`scripts/_im-orig-2026-12-08.mjs`，1280×900 與 390×844，淺色／深色）

| 量 | 1280 | 390 |
|---|---|---|
| 正文 ul 的 li | 5 個，computed `list-style-type: "– "`、outside | 同 |
| `::marker` 色／字重 | ＝ li 的字色／字重（淺 #1A1A1A、深 #DEDEDE；400）| 同 |
| ul `margin-left` | 22px（1.1em × 20px）| 19.03px |
| 「– 」在 iA Sans 的寬 | 19.20px（0.873em）| 14.48px |
| li 字的左緣 − 段落左緣 | 201.2 − 179.2 ＝ 22px | 42.6 − 23.6 ＝ 19px |
| ⇒ 記號左緣比段落左緣 | **往右 2.8px** | **往右 4.5px** |
| 卡片清單 | `list-style-type: none`（5 項）| 同 |
| 註腳 ol | `none`；`li::before` `counter(customlistcounter)`、float left、width 20px、margin-left −20px、700、oldstyle-nums、iA Sans（內文 iA Serif）| width 18.86px |
| AX role（Chrome）| 正文 ul／卡片 ul／註腳 ol 都是 `list` | — |
| 遮罩 | 只有 `#subheader-container`（sticky 頁首）；page.html 無 cookie／consent／intercom | 同 |

### 樣式表文字（`captures/ia-marker/styles.css`）

- `ul{list-style:"– ";padding:0}`、`ul{margin:var(--space-paragraph) 0 var(--space-paragraph) 1.1em}`、`ol,ul>ol{list-style:decimal}`、`p+ol,p+ol>li{list-style:decimal}`
- `.card ul,.card li{list-style-type:none}`、`.card ul>li a::after{content:" ›"}`（連結的方向記號）
- `.footnotes ol{counter-reset:item;list-style-type:none}`、`.footnotes ol>li::before{content:counter(customlistcounter);float:left;margin:0 0 0 -1.25em;width:1.25em}` —— ⚠ `counter-reset: item` 與實際用的 `customlistcounter` 名字不同（另一條 `.footnotes ol:first-child{counter-reset:customlistcounter}` 才是真的重置）
- 字型 `@font-face` iASansDay／iASansNight／iASerif*（static.ia.net，無公開授權）

## 本份改了什麼

| | 原站 | dash-hang |
|---|---|---|
| 左邊距 | 手打 1.1em | `--dh-hang: 1.05em` ＝「– 」在 iA Writer Quattro 的寬（0.6em ＋ 空白 0.45em，headless Chrome 量）—— 跟記號字串放在同一個檔 |
| 記號左緣 vs 段落左緣 | 差 2.8／4.5px | 0px（主張 H1：像素，對照＝同字型「– 」放在段落左緣）|
| ol | `decimal`，左邊距也是 1.1em | `--dh-hang-ol: 1.65em`（「1. 」的寬）⇒ 一位數懸到段落左緣，「10.」右緣與「1.」同一條（H3／H4）|
| 去記號 | `list-style-type: none` | `""` ＋ HTML `role="list"`（Safari 對 `none` 會丟清單語意 —— **本份沒量 Safari**，是業界已知行為，所以兩道都做）|
| 正文規則 vs 去記號規則 | 靠 `.card` 權重 | 正文規則帶 `:not([data-list])`，不靠權重；元件全進 `@layer dh-components`，記號規則不分層 |
| 註腳 | counter 名字不一致（`item`／`customlistcounter`）| 一個 `dh-note`，`counter-reset` 在 ol、`counter-increment` 在 li |
| 字型 | iA Sans／iA Serif（自家，不收）| iA Writer Quattro（OFL，同公司）；註腳內文用系統 serif |
| 記號色 | ＝字色（沒有 token）| `--dh-marker-ink: currentColor`（行為一樣，但想改只動一個 token）|

## 特徵 CSS（探針槽位）

`.btn` 是原站的「Download for Mac」（#1A1A1A、白字、pill、`--shadow-button` 兩層陰影、hover 放大）；`.card` 是 `.card`（12px 圓角、深色 #191919 ＋ `--night-card-edge` 1px 邊陰影）；`.panel` 是 sticky 頁首（玻璃底 `--night-page-glass`）；`.link` 是正文連結（字色＝正文、底線 offset .1em）；`.figure` 是註腳數字（counter 粗體 sans）；`.input` 原站文章頁沒有表單（newsletter 在頁尾，量測沒抓）—— 照頁尾 pill 寫；`.dialogue` 是頁尾「Ships from」對話框（`--shadow-raised`）。

```css
.btn, [data-comp="button"] { padding: 12.8px 24px; border: 0; border-radius: 9999px; background-color: #1A1A1A; color: #FFFFFF; font-family: "iA Writer Quattro", system-ui, sans-serif; font-size: 16px; font-weight: 700; box-shadow: 0 1px 2px rgba(0, 0, 0, .14), 0 2px 8px rgba(0, 0, 0, .1); transition: transform .2s ease, background-color .2s ease, color .2s ease; }
.btn:hover, [data-comp="button"]:hover { transform: scale(1.03); }
.card, [data-comp="card"] { padding: 24px; border-radius: 12px; background-color: #191919; color: #DEDEDE; box-shadow: 0 0 0 1px #2E2E2E, 0 8px 18px rgba(0, 0, 0, .05), 0 18px 36px rgba(0, 0, 0, .05); }
.panel, [data-comp="panel"] { padding: 9.6px 32px; background-color: rgba(20, 20, 20, .6); color: #DEDEDE; backdrop-filter: blur(12px); }
.link, [data-comp="link"] { color: #DEDEDE; text-decoration-line: underline; text-underline-offset: .1em; }
.link:focus-visible, [data-comp="link"]:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
.figure, [data-comp="figure"] { color: #DEDEDE; font-weight: 700; font-variant-numeric: oldstyle-nums; background: transparent; }
.input, [data-comp="input"] { padding: 12px 20px; border: 1px solid rgba(255, 255, 255, .16); border-radius: 9999px; background-color: transparent; color: #DEDEDE; font-size: 16px; }
.dialogue, [data-comp="dialogue"] { padding: 24px; border-radius: 12px; background-color: #191919; color: #DEDEDE; box-shadow: 0 8px 24px rgba(0, 0, 0, .5), 0 0 0 1px #2E2E2E; }
```

## 五條紅線

1. **記號只在 `tokens/marker.css`**：全 bundle 只有它寫 `list-style`／`::marker`（主張 A1）；`components/` 不寫清單的行內方向邊距、不讀 `--dh-hang*`／`--dh-marker-*`（A2）；JS 不碰（A3）；HTML 0 處 inline（A4）
2. **左邊距＝記號寬，用出貨的字型量**：換字型就重量 `--dh-hang`／`--dh-hang-ol`（負向控制 `font-swap`：換 Georgia 不重量 ⇒ H1／H3 全紅）
3. **去記號用空字串＋role=list**：不准 `list-style: none`（`plain-none`），不准拿掉 role（`no-role`）
4. **不靠權重贏**：正文規則帶 `:not([data-list])`（`plain-loses`：拿掉就把正文裡的卡片清單畫回破折號）
5. **註腳數字用 counter ＋ ::before**：固定欄寬、浮動；不用 `::marker`（`note-marker`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `--dh-marker-ul: "– "; --dh-hang: 1.05em;` 放在一起，ul 讀 `var(--dh-hang)` | `ul { margin-left: 1.1em }` 手打一個「差不多」的值 |
| 想要淡一點的記號 ⇒ 改 `--dh-marker-ink` | 元件裡寫 `li::marker { color: #888 }` |
| 導覽／卡片清單 `<ul data-list="plain" role="list">` | `list-style: none` 然後忘了 Safari |
| 換字型後跑 `node scripts/_dh-claims-2026-12-08.mjs` 看 H1／H3 | 換字型後看起來「差不多」就收 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 5、卡片 8 | 文章頁本來就少按鈕（語言切換 EN／日、Download、Learn More ×2）| 收 Download（`.dh-btn`）與 Learn More（`.dh-btn--quiet`）|
| 第三方 | `draft.json` 無 mkto／geo-／onetrust／truste_／intercom；page.html 0 處 cookie／consent | 乾淨 |
| capture 落在深色 | 原站跟 `prefers-color-scheme`；capture 的 Chrome 給 dark（G-218 同形）| front matter 寫深色（verify 比對的是 capture）；淺色值寫在 `dayPage`／`dayInk`／`dayCard`，bundle 兩套都有 |
| draft 間距基數 5（信心 0.58）| 原站用 em（.25em／.5em／1.1em／1.5em）| spacing 只收 22px 字級下的 .25／.5／1／1.5em |
| draft「存在全圓角（pill）」| 語言切換與按鈕 | rounded.pill |
| 字型 iA Sans／iA Serif | 自家字型、無公開授權 | 換 iA Writer Quattro（OFL）；`--dh-hang` 用它重量 |
| probe-interactive 0 個 | 文章頁無互動元件 | 參考線開關是本份加的示範工具 |
