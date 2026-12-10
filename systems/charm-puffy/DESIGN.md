---
version: alpha
name: Sticker Halo
themeReinterpretation: false
bgOverride: "#6B50FF"
bgOverrideWhy: "capture 的 effectiveBackground 取到 depth 2 的 div：color null、只有 radial-gradient(circle, rgba(255,123,245,.6) 0%, transparent 70%)，persistence 7/7。verify 在沒有實色底時只平均不透明度 ≥ .5 的停駐點 ⇒ 算出純粉 #FF7BF5，但那層 0.6 透明度且 70% 處淡到 0，是疊在紫底上的粉色光斑。body computed rgb(107,80,255)，theme-modes.json bgFrom body #6B50FF，extract pageBackground #6B50FF 三者一致。"
description: '粗描邊不是用來描字，是用來長出一圈跟字同形的光暈：底層字的描邊色＝填色＝光暈色（字洞與字縫全被撐滿，只剩一塊同形剪影），上面再疊一層 0 描邊、絕對定位在原位的同一串字當墨色 —— 兩層對齊後只剩外圈，等於外描邊，不靠 paint-order。光暈寬寫成 em（puffy 0.21em、大一號 data-puff 0.1833em），根字級 18→17px 換斷點時光暈跟著縮、比值不變。光暈色＝卡片底色，標題壓到上方插圖時挖出一塊卡片色剪影。拆解自 charm.land（Charm），擷取 2026-11-15，強制淺色（原站只有一套主題），風格分類 glyph-stroked 第 1 份。選站：_stroke-live-2026-11-15.mjs 真瀏覽器 42 站，可見元素真的有描邊寬度的第一方只有 charm.land（14 個）、astro.build（1 個 6% 透明裝飾）；capture 那 106 筆多為 all:unset 展開的 reset。原站實測 _gs-orig-2026-11-15.mjs（390／768／1280 三寬）。'
colors:
  primary: "#6B50FF"
  secondary: "#FF6DFF"
  tertiary: "#4A30D9"
  neutral: "#201F26"
  background: "#6B50FF"
  surface: "#FFFDF5"
  surfaceAlt: "#222222"
  text: "#FFFDF5"
  ink: "#FFFDF5"
  heading: "#FFFDF5"
  muted: "#C3BEAB"
  halo: "#FFFDF5"
  focus: "#00FFB2"
  action: "#FF6DFF"
  onAction: "#201F26"
  success: "#00FFB2"
typography:
  h2:
    fontFamily: 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 67.5px
    fontWeight: 800
    lineHeight: 67.5px
  h3:
    fontFamily: 'ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 56.25px
    fontWeight: 800
    lineHeight: 56.25px
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 20.25px
    fontWeight: 400
    lineHeight: 25.3125px
  button:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 20.25px
    fontWeight: 520
    lineHeight: 20.25px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 36px
rounded:
  none: 0px
  sm: 9px
  md: 11.25px
  lg: 13.4156px
  pill: 999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.lg}"
    padding: 11.2691px 15.1875px 8.04937px 15.1875px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 22.68px 23.4px
---

# Sticker Halo

> **粗描邊不是用來「描」字，是用來長出一圈跟字同形的光暈：底層字的描邊色＝填色，上面再疊一層 0 描邊的同一串字當墨色 —— 只剩外圈。**

拆解自 charm.land（Charm），擷取 2026-11-15。風格分類 `glyph-stroked` —— **第 1 份**。bundle 名 `sticker-halo`。

## 機制（原站 → 本份）

| 原站（`captures/charm-puffy/styles.css`）| 本份 | 實測 |
|---|---|---|
| `h3.puffy span { -webkit-text-stroke: .65625rem <cream>; -webkit-text-fill-color: <cream>; font: 700 3.125rem "Anchor Web" }` | `.sh-puffy { -webkit-text-stroke: var(--sh-halo-w) var(--sh-halo); -webkit-text-fill-color: var(--sh-halo) }`，`--sh-halo-w: .21em` | ① |
| `h3.puffy span::before { content: attr(data-text); -webkit-text-stroke: 0; -webkit-text-fill-color: <violet>; position: absolute }` | `.sh-puffy::before { content: attr(data-text) / ""; inset: 0; -webkit-text-stroke-width: 0; color: var(--sh-ink) }` | ③ ⑤ |
| `h3[data-puff] { -webkit-text-stroke: .6875rem }`（字級 3.75rem）＝ 0.1833 | `.sh-puffy--puff { -webkit-text-stroke-width: var(--sh-halo-w-puff) }`，`.1833em` | ① |
| `h3[data-puff="gum"]::after` 15×40px 奶油補丁（補「g」字下方光暈的缺口）| **不收**（逐字補丁，換字型就錯位）| — |
| `:root { font-size: 18px }`／`≤820px 17px`／`≤320px 16px` | 同 | ①（390／1280 兩寬 px 對原站 ±0.15）|
| 卡片 `.cart` 底 `#FFFDF5`、標題光暈同色 | `.sh-card { --sh-halo: var(--sh-cream) }` | ④ |

## 特徵 CSS（探針槽位）

```css
:root { --sh-halo-w: .21em; --sh-halo-w-puff: .1833em; --sh-halo: #FFFDF5; --sh-ink: #6B50FF; }
.sh-puffy { position: relative; display: inline-block; white-space: nowrap; font: 800 3.125rem/1 ui-rounded, system-ui, sans-serif;
  color: var(--sh-halo); -webkit-text-fill-color: var(--sh-halo); -webkit-text-stroke: var(--sh-halo-w) var(--sh-halo); }
.sh-puffy::before { content: attr(data-text) / ""; position: absolute; inset: 0; -webkit-text-stroke-width: 0;
  color: var(--sh-ink); -webkit-text-fill-color: var(--sh-ink); pointer-events: none; }
@media (forced-colors: active) { .sh-puffy { -webkit-text-stroke-width: 0; } .sh-puffy::before { content: none; } }
.btn, [data-comp="button"] { background-color: #FF6DFF; color: #201F26; border: 0; border-radius: 13.4156px; padding: 11.2691px 15.1875px 8.04937px; font: 520 20.25px/1 system-ui, sans-serif; box-shadow: 0 1px 3px rgb(0 0 0 / .25); }
.btn:hover, [data-comp="button"]:hover { transform: translateY(1px); }
.btn:active, [data-comp="button"]:active { transform: translateY(2px); }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 3px solid #00FFB2; outline-offset: 2px; }
.card, [data-comp="card"] { background-color: #FFFDF5; color: #6B50FF; border-radius: 11.25px; padding: 22.68px 23.4px; box-shadow: 0 18px 18px 0 rgb(0 0 0 / .2); }
.link, [data-comp="link"] { color: #FFFDF5; text-decoration: underline; }
```

## 四條紅線

1. **光暈寬只准 `var(--sh-halo-w*)`（em）**，不准寫 px —— 1280 寬剛好對、390 寬根字級變 17 就歪（①；植入 `pxwidth`）
2. **墨色只在 `::before`，底層字描邊色＝填色**。墨色層拿掉、或墨色層也帶描邊，字都會被吃（③；植入 `nolayer`／`beforestroke`／`misalign`）
3. 🔴 **`::before` 的 `content` 必須帶空替代文字**（`attr(data-text) / ""`）—— 原站沒帶，實測 AX 名稱是「Bubble Tea Bubble Tea」（⑤；植入 `altmissing`）
4. **forced-colors 下光暈歸 0** —— 系統色把描邊與填色都換成同一色，兩層同色 ⇒ 字糊成一塊（⑥）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 光暈色＝標題所在底色（卡片上就用卡片底）| 光暈用跟底色無關的第三色（變成普通描邊字）|
| 只用在大字（≥ 2.5rem）短標題 | 內文、按鈕文字套光暈 |
| 墨色從 `violet`／`deep`／`night` 三選一 | 原站粉墨 `#FF7BF5` 配奶油光暈（2.19:1）|
| data-text 由元件從同一字串產生 | 手寫 data-text（差一個字就錯位）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 2（線索 1）| 數量吻合；`claude -p` 讀 viewport.png：無 modal／cookie／聊天機器人，頂端有一條站方促銷橫幅 | 按鈕取 `Buckle Up`／`Submit` 兩筆，皆第一方 `button, a.button` 規則 |
| 2 個按鈕對比 < 4.5 | 原站奶油字 `#FFFDF5` 配 `#FF6DFF`＝2.32:1 | 🔴 **改深字 `#201F26`（6.91:1）**，背離原站，README 註明 |
| 間距基數未測得 | 原站間距全是 `ex`／`rem` 混用（1.05ex、1.26rem…）| spacing 只填具名代表值，不宣稱基數 |
| 字型 Anchor Web／Mori Variable Web | 商用授權字型 | 不收；系統堆疊，`.no-webfonts` |
| 主題 dark（bg #6B50FF）| 原站本身就是紫底單一主題（theme-modes dualTheme false），不是 OS 深色誤抓 | 照收 |
| 4 組 keyframes（bg-gradient、cursor-blink、float、bg-colorcycle）| 背景漸層流動、游標閃爍、漂浮 —— 與光暈無關 | 不收：本份識別度是光暈字 |
| canvas/video | 卡片 `.art` 內是產品錄影 | 例頁用 CSS 條紋代替，只為示範「標題壓到圖上」|
