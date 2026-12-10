---
version: alpha
name: Rim Cut
themeReinterpretation: false
description: '框不是 border，是一層遮罩合成挖出來的環：::before 填滿漸層、padding 當環寬、兩層遮罩（content-box 一層 exclude 整個盒子一層）挖掉中央，border-radius: inherit 跟著宿主圓角走。全 bundle 一條挖空遮罩，元件只換 token（環寬、顏料、出現時多亮）。原站 raycast.com 首頁同一件事寫了 9 條規則、兩種做法（padding 環／透明 border 環）、顏料各自寫死；頁上 40 個環全是漸層＋圓角。'
colors:
  primary: "#E6E6E6"
  secondary: "#9C9C9D"
  tertiary: "#FF6363"
  neutral: "#6A6B6C"
  background: "#07080A"
  surface: "#111217"
  surfaceAlt: "#1B1C1E"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  heading: "#FFFFFF"
  muted: "#9C9C9D"
  line: "#2F3031"
  focus: "#FF6363"
  action: "#E6E6E6"
  onAction: "#2F3031"
  link: "#FFFFFF"
  accent: "#FF6363"
typography:
  h1:
    fontFamily: 'Inter, "Inter Fallback", system-ui, sans-serif'
    fontSize: 64px
    fontWeight: 600
    lineHeight: 64px
    letterSpacing: -1.28px
  h2:
    fontFamily: 'Inter, "Inter Fallback", system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 500
    lineHeight: 24px
    letterSpacing: 0.2px
  h3:
    fontFamily: 'Inter, "Inter Fallback", system-ui, sans-serif'
    fontSize: 56px
    fontWeight: 400
    lineHeight: 65.52px
    letterSpacing: 0.2px
  body:
    fontFamily: 'Inter, "Inter Fallback", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: 0.2px
  button:
    fontFamily: 'Inter, "Inter Fallback", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 500
    letterSpacing: 0.2px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
rounded:
  xs: 4px
  sm: 6px
  md: 8px
  lg: 12px
  xl: 20px
  card: 30px
  full: 9999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.md}"
    padding: 8px 12px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
---

# Rim Cut

> **框不是 border，是一層遮罩合成挖出來的環。** ::before 填滿漸層、padding 當環寬、兩層遮罩 exclude 挖掉中央、`border-radius: inherit` 跟著宿主的圓角走。全 bundle 只有一條挖空遮罩；元件只換 token。

拆解自 [www.raycast.com](https://api.example.com/)（Raycast 首頁），擷取 2026-12-04（深色；原站只有深色，`theme-modes.json` dualTheme false）。風格分類 `mask-ringed` —— **新分類第 1 份（1/2）**。bundle 名與 capture slug 都是 `rim-cut`。

## 為什麼開這個分類（G-19／G-25）

配額 52 類全滿。`bash scripts/_gap-2026-12-04.sh`（109 bundle／120 capture，40 列）：

| 列 | bundle | capture | 判 |
|---|---|---|---|
| **`mask-composite`** | **1**（device-rule 一個元件附帶）| **104**（linear 59、resend 14、vercel 9、linear-hairline 8、primer 3…）| 🔴 缺口 |
| `background-blend-mode` | 0 | 23 | 🔴（未開）|
| `line-through` | 1 | 122 | 🔴（未開；dropbox 28 為主）|
| `:fullscreen`／`:modal` | 0 | 48 | 🔴（未開；aeon 23 單站為主）|
| `cursor: url(` | 0 | 28 | 🔴（未開）|
| `list-style-type` 字串 | 0 | 27 | 🔴（未開）|
| mask-image、mix-blend-mode、conic-gradient、@starting-style… | ≥3 | — | 不是缺口 |

capture 文字裡 `mask-composite` 的主要形狀是同一件事：linear `.gradientBorder:before { padding: var(--gradientBorder-size, 1px); background: var(--gradientBorder-gradient); mask: … content-box, …; mask-composite: xor }`、primer brand `Label::before { padding: var(--brand-borderWidth-thin); … mask-composite: exclude }` —— **漸層框**。

`node scripts/_mr-live-2026-12-04.mjs`（真瀏覽器 45 站；self-test 3/3：漸層環 ⇒ RING 1、`border-image` ⇒ 0、單層淡出 ⇒ 0）主指標 RING＝computed `mask-composite` 非 add、mask-image ≥2 層、mask-clip／origin 有 content-box 或 padding-box 的盒子（含偽元素）：

| 站 | RING | GRAD／RAD | RULES／TOKR | 備註 |
|---|---|---|---|---|
| **www.raycast.com** | **40** | 40／40 | 9／0 | 網域未用過 ← 選它 |
| inngest.com | 7 | 7／7 | 0（blocked 1）| |
| sentry.io | 4 | 4／4 | 16／**16** | 環色是每個按鈕變體的 token，但頁上只有 4 個 |
| stripe.com／modal.com | 4／4 | 4／4 | 0（stripe blocked 9）| |
| prisma.io | 3 | 3／3 | 1／0 | |
| linear.app（參考）| 3 | 0／3 | 21／13 | 網域已用 |
| github.com/features/copilot | 0 | — | 6／5 | 宣告了，首頁沒畫 |
| cal、dub、zed、framer、aceternity… | 0 | — | MC 有、非環 | 用 mask 做淡出 |
| 其餘 25 站 | 0 | — | — | |

## 原站實測（讀 capture 的 styles.css）

- **9 條環規則、兩種做法**：
  - A `padding: 1px` ＋ `mask: linear-gradient(#000,#000) content-box exclude, linear-gradient(#000,#000)` —— `.card::before`、`[data-platform="macos"] .surface::before`、`.activeBackdrop::before`
  - B `border: 1px solid transparent` ＋ `background: … border-box` ＋ `mask: … padding-box exclude, …` —— `.selectedBackdrop::after`、`.placeholder::after`、`.story::after`、`._5nHZHq_story::after`、`.templateCard::after`
- 顏料 **4 組漸層各自寫死在規則裡**（TOKR 0）；環寬 9 條全是 1px，但寫在 padding 或 border 兩種屬性上
- `.story`／`.templateCard`：平時 `border: 1px solid rgba(255,255,255,.05)`，hover 時框變透明、`::after { opacity: 1 }` —— 環當成可以單獨淡入的一層
- `.selectedBackdrop::after` opacity .09、`.activeBackdrop::before` opacity .2
- `.surface` 的環只在 `[data-platform="macos"]`；`[data-platform="windows"] .surface { background: 0 0; border-radius: 0 }`
- 唯一的非環用法：`.visual { mask-image: 兩條淡出; mask-composite: intersect }`（右側與下方同時消失）
- forced-colors：原站 0 條規則

## 本份改了什麼

| | 原站 | rim-cut |
|---|---|---|
| 挖空遮罩 | 9 條（A 3 條、B 6 條）| **1 條**（`tokens/rim.css`，A 做法）|
| 環寬 | padding 或 border，字面 1px | `--rc-rim-w`；宿主自己有實心框時宣告 `--rc-host-bw`，環往外蓋到框上 |
| 顏料 | 每條規則寫死 | `--rc-rim-edge／diag／sheen／fall`（四組逐字抄）＋修飾類 |
| 出現時多亮 | 每條寫 opacity | `--rc-rim-on`（faint .09、soft .2），**讀取端** `opacity: var(--rc-rim-alpha, var(--rc-rim-on))` |
| 狀態 | `:hover::after` 個別寫 | `.rc-rim--reveal`（hover／focus-visible）、`.rc-rim--selected`（`[aria-selected="true"]`）；JS 只寫 aria |
| 鍵盤 | 只有 hover | `:focus-visible` 也淡入 |
| forced-colors | 無 | 環關掉、宿主 `outline: var(--rc-rim-w) solid CanvasText`、offset 負值 |
| reduced-motion | 無 | 環的 transition 關掉 |

## 特徵 CSS（探針槽位）

`.card` 對應原站 `.card`（.02 白底、30px 圓角、對角漸層環）；`.btn` 是 Download 鈕（#E6E6E6、四層陰影含內陰影）；`.panel` 是命令面板（玻璃底＋上下緣亮的環）；`.figure` 是故事格的平時狀態（1px 實心框 .05、hover 框變透明，原站 `.story`；按下 scale(.98) 照原站 `.cardWrapper:has(:active)`）。環本身寫在 `::before`。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; padding: 7px 11px; border: 1px solid transparent; border-radius: 8px; background-color: #E6E6E6; color: #2F3031; font-family: Inter, "Inter Fallback", system-ui, sans-serif; font-size: 14px; font-weight: 500; letter-spacing: .2px; box-shadow: rgba(0, 0, 0, .5) 0 0 0 2px, rgba(255, 255, 255, .19) 0 0 14px 0, rgba(0, 0, 0, .2) 0 -1px .4px 0 inset, #fff 0 1px .4px 0 inset; transition: background-color .2s, box-shadow .2s ease-in-out; }
.btn:hover, [data-comp="button"]:hover { background-color: #FFFFFF; }
.card, [data-comp="card"] { position: relative; isolation: isolate; padding: 24px; border-radius: 30px; background-color: rgba(255, 255, 255, .02); color: #FFFFFF; }
.card::before, [data-comp="card"]::before { content: ""; position: absolute; inset: 0; z-index: 1; border-radius: inherit; padding: 1px; background: linear-gradient(135deg, rgba(255, 255, 255, .1), rgba(255, 255, 255, .06) 38%, rgba(255, 255, 255, .06) 62%, rgba(255, 255, 255, .1)) border-box; pointer-events: none; -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.panel, [data-comp="panel"] { position: relative; isolation: isolate; border-radius: 18px; background-image: linear-gradient(rgba(17, 18, 23, .96), rgba(17, 18, 23, .98)); color: #FFFFFF; box-shadow: rgba(0, 0, 0, .2) 0 16px 48px 8px, rgba(0, 0, 0, .75) 0 0 0 .5px, rgba(0, 0, 0, .4) 0 4px 8px 0, rgba(0, 0, 0, .8) 0 12px 32px 0; }
.panel::before, [data-comp="panel"]::before { content: ""; position: absolute; inset: 0; border-radius: inherit; padding: 1px; background: linear-gradient(rgba(255, 255, 255, .15), rgba(255, 255, 255, .05) 25%, rgba(255, 255, 255, .05) 75%, rgba(255, 255, 255, .15)) border-box; pointer-events: none; mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); }
.figure, [data-comp="figure"] { display: flex; align-items: flex-end; padding: 20px; border: 1px solid rgba(255, 255, 255, .05); border-radius: 8px; background-color: rgba(255, 255, 255, .05); color: #FFFFFF; transition: background-color .3s ease-in-out, border-color .3s ease-in-out, transform .1s ease-in-out; }
.figure:hover, [data-comp="figure"]:hover { background-color: rgba(255, 255, 255, .08); border-color: transparent; }
.figure:active, [data-comp="figure"]:active { transform: scale(.98); }
.link, [data-comp="link"] { color: #FFFFFF; text-decoration: underline; text-underline-offset: 3px; }
```

## 五條紅線

1. **全 bundle 一條挖空遮罩**：`mask: … content-box exclude, …` 只在 `tokens/rim.css`；`components/` 0 處寫 mask；JS 0 處碰環
2. **環寬只有一個來源**：`--rc-rim-w`；環的 padding、故事格的實心框都讀它（根上改 3px ⇒ 19 個非示範宿主全跟著變）
3. **環跟著宿主的圓角**：`border-radius: inherit`；不用 `border-image`（它讓圓角失效）
4. **「出現時多亮」不在 :root 解析**：`--rc-rim-alpha` 不在根上宣告，預設值寫在讀取端，否則 `.rc-rim--faint` 改 `--rc-rim-on` 拿到的是根上已解析的 1
5. **環是一層、不是框**：狀態變化動的是那一層的 opacity（框無法過場到漸層）；forced-colors 下改由宿主 outline 畫系統色

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<article class="rc-card rc-rim rc-rim--diag">` | 元件裡再寫一條 `mask: … exclude`（原站 9 條）|
| 宿主有實心框 ⇒ `--rc-host-bw: var(--rc-rim-w)` | 環和框各寫 1px，改一個忘另一個 |
| hover 淡入：`.rc-rim--reveal` | `:hover { border-image: … }`（圓角失效、無法過場）|
| 選中：`aria-selected="true"` ＋ `.rc-rim--selected` | JS `classList.add('has-ring')` |
| 宿主的 `::before` 留給環 | 在 `.rc-rim` 宿主上另寫 `::before` 內容 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | 按鈕 5／卡片 10，warnings 空 | 按鈕樣本：Download（2 顆同款）、「Introducing Raycast MCP」膠囊、「Sync linear tasks」命令列、「Send」—— 都是真的控制項 |
| cls 有沒有第三方名稱 | computed.json 樣本是 CSS Modules 雜湊（`YrGxoq_surface`、`WXKsXa_card`）；無 mkto／geo-／onetrust／truste_／intercom | 乾淨 |
| full.png 高度 | 見 README | 不是 app shell |
| 字型 | 原站 Inter（375 處）、GeistMono（21 處）| Inter 內嵌（OFL，取自本庫 gamut-lift 的 embed-fonts 產出）；等寬用系統字 |
| draft「inset 陰影」「backdrop-filter」「30 組動畫」 | 屬於 Download 鈕、玻璃面板、展示動畫 | 只收 Download 鈕的陰影；動畫不收（不是本分類的維度）|
| verify「排版 button 字級差 7.7%」| 原站第一個 `<button>` 是命令列「Sync linear tasks」13px／400／16px；主按鈕 Download 是 `<a>`，14px／500 | front matter 的 button 寫 Download 那一組（主要動作）；命令列 `.rc-cmd` 另照原站 13px。紅燈留著 |
| verify 排版 body 行高 1.15 vs 1.5 | 原站 body `line-height: normal` | 本份正文 1.5（長段落可讀性），標題照原站 |
