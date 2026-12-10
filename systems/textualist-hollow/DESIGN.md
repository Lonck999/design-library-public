---
version: alpha
name: Hairline Mark
themeReinterpretation: false
description: '描邊不是裝飾，是一把尺：字越小描邊越細，但細得比字慢。原站 style-guide 明文「Stroke attenuation scale」三階 3.5rem→1.5px、1.4rem→0.8px、1rem→0.6px（比值 0.027／0.036／0.0375：字越小描邊佔比越大、絕對值越細）—— 描邊寬綁在尺寸階上、不綁在字級上，寫成 em 會讓 16px 星號只剩 0.43px，全用 1.5px 會把小星號填實。品牌大字空心（color: transparent ＋ 1.5px 描邊，字洞露出紙色），hero 字級 clamp(2.2rem, 5.5vw, 3.5rem) 流體但描邊固定 1.5px，390 寬時 35.2px 的字配 1.5px，空心字自然變實。星號一律 25% 紅填色＋紅描邊。暗色主題空心字描邊色從 ink 換成 muted（暗底細線降一階亮度）。拆解自 textualist.org（textualist），擷取 2026-11-16，強制淺色擷取、原站有 prefers-color-scheme 暗色，兩組都收。風格分類 glyph-stroked 第 2 份。選站：_stroke-live-2026-11-15.mjs 再掃 20 站（liquiddeath／coachella／oatly／awwwards／nintendo／ufc…）全 HIT=0；textualist HIT=5、描邊色 7 條規則全走 var()。'
colors:
  primary: "#C41A1A"
  secondary: "#2E2A26"
  neutral: "#0E0B09"
  background: "#F5F0E8"
  surface: "#F5F0E8"
  text: "#2E2A26"
  ink: "#2E2A26"
  heading: "#0E0B09"
  muted: "#2E2A26"
  outline: "#0E0B09"
  accent: "#C41A1A"
  link: "#C41A1A"
  focus: "#C41A1A"
  darkBackground: "#1A1510"
  darkInk: "#EDE4D4"
  darkMuted: "#B5A898"
  darkAccent: "#D44030"
typography:
  h1:
    fontFamily: '"DM Mono", "SF Mono", ui-monospace, Menlo, monospace'
    fontSize: 56px
    fontWeight: 400
    lineHeight: 56px
    letterSpacing: 2.24px
  body:
    fontFamily: '"Source Serif 4", Georgia, "Noto Serif TC", serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 28.8px
  label:
    fontFamily: '"Source Sans 3", system-ui, "PingFang TC", sans-serif'
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16.8px
    letterSpacing: 1.44px
  nav:
    fontFamily: '"Source Sans 3", system-ui, "PingFang TC", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 22.4px
    letterSpacing: 0.96px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 20px
  xl: 48px
  xxl: 64px
rounded:
  none: 0px
  sm: 2px
components:
  link:
    textColor: "{colors.muted}"
    rounded: "{rounded.none}"
---

# Hairline Mark

> **描邊不是裝飾，是一把尺：字越小描邊越細，但細得比字慢。描邊寬綁在「尺寸階」上，不綁在字級上。**

拆解自 textualist.org（textualist），擷取 2026-11-16。風格分類 `glyph-stroked` —— **第 2 份**。bundle 名 `hairline-mark`。
第 1 份 `sticker-halo` 的描邊是**光暈**（寫成 em、跟字等比放大）；這份的描邊是**線**（寫成 px、跟字不等比）—— 兩份正好是同一個屬性的兩種相反規則。

## 機制（原站 → 本份）

| 原站（`captures/textualist-hollow/`＋`/css/tokens.css`）| 本份 | 實測 |
|---|---|---|
| `.hero-title { font-size: clamp(2.2rem, 5.5vw, 3.5rem); -webkit-text-stroke: 1.5px var(--ink); color: transparent }` | `.hm-mark--display { color: transparent; -webkit-text-stroke: var(--hm-stroke-display) var(--hm-outline) }` | ①④ |
| `.project-mark { font-size: 1.4rem; -webkit-text-stroke: .8px var(--red); color: rgba(196,26,26,.25) }` | `.hm-mark--entry .hm-star`／`--hm-stroke-entry: .8px` | ①② |
| `.footer-ornament { font-size: 1rem; -webkit-text-stroke: .6px var(--red) }` | `--hm-stroke-ornament: .6px` | ①② |
| `@media (prefers-color-scheme: dark) { .hero-title { -webkit-text-stroke-color: var(--muted) } }` | token `--hm-outline`：亮＝ink、暗＝muted | ⑤ |
| 390 寬：hero fs 35.2px、描邊仍 1.5px（`_hm-orig.json`）| 同（流體字級＋固定描邊）| ① |
| `<h1>textualist<span class="hero-star">*</span></h1>`（AX 名稱「textualist*」）| 星號 `aria-hidden` | ⑥ |
| forced-colors 無處理 → 被系統色畫成實心黑字（`_hm-orig-fc-active.png`）| 明寫 `stroke-width: 0; color: CanvasText` | ⑦ |

## 特徵 CSS（探針槽位）

```css
:root { --hm-stroke-display: 1.5px; --hm-stroke-entry: .8px; --hm-stroke-ornament: .6px; --hm-outline: #0E0B09; --hm-red: #C41A1A; --hm-red-tint: rgb(196 26 26 / .25); }
.hm-mark--display { font: 400 clamp(2.2rem, 5.5vw, 3.5rem)/1 "DM Mono", ui-monospace, monospace; letter-spacing: .04em;
  color: transparent; -webkit-text-stroke: var(--hm-stroke-display) var(--hm-outline); }
.hm-star { color: var(--hm-red-tint); -webkit-text-stroke-color: var(--hm-red); }
.hm-mark--entry .hm-star { -webkit-text-stroke-width: var(--hm-stroke-entry); }
.hm-mark--ornament .hm-star { -webkit-text-stroke-width: var(--hm-stroke-ornament); }
@media (forced-colors: active) { .hm-mark.hm-mark--display, .hm-mark .hm-star { -webkit-text-stroke-width: 0; color: CanvasText; } }
.link, [data-comp="link"] { color: #2E2A26; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { color: #C41A1A; }
.link:focus-visible, [data-comp="link"]:focus-visible { outline: 2px solid #C41A1A; outline-offset: 3px; }
```

## 五條紅線

1. **描邊寬只准 `var(--hm-stroke-*)`，且跟字級成對**（③；植入 `literal`）—— 元件 `Mark({ size })` 只收三階，非法 throw（⑨）
2. **不准寫成 em**：display 寫 `0.0268em` 在 1280 剛好 1.5px，390 寬變 0.94px（①；植入 `emwidth`）
3. **不准全階同寬**：ornament 用 1.5px 會把 16px 星號填實（②；植入 `flat`）
4. **暗色空心字描邊＝muted**（⑤；植入 `darkink`）；對比仍 7.78:1（⑧）
5. **裝飾星號 aria-hidden**（⑥；植入 `staraloud`）；**forced-colors 實心化**（⑦；植入 `noforced`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 空心只用在品牌大字（≥ 2.2rem）| 內文、按鈕、小標空心 |
| 新尺寸要描邊 ⇒ 先在 `stroke.css` 加一階（字級＋寬度成對）| 在元件裡寫 `-webkit-text-stroke-width: 1px` |
| 星號固定 25% 紅填＋紅描邊 | 星號實心紅（那是 nav mark 的寫法，原站規定 nav 永遠實心） |
| hover 只換成紅色、無 transition（原站 Motion policy 明文禁止動畫）| hover 加底線、陰影、緩動 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 0（原始碼也無按鈕標記）| 原站只有連結；`claude -p` 讀 viewport／mobile／full：無 modal／cookie／聊天機器人 | 不做按鈕；`components` 只填 link 槽位 |
| 卡片 0 | 原站 style-guide「Project listing」明文「No cards, no borders, no backgrounds」| 不做卡片：條目是書評式兩欄 grid |
| accent 判「純中性」| #C41A1A 只用在星號、專案名、hover —— 份量小但是唯一品牌色 | `primary`／`accent` 填 #C41A1A |
| 間距基數 4（信心 0.67）| 原站全是 rem（1.2／1.4／1.25／1.8rem）| spacing 只填代表值，不宣稱基數 |
| theme-modes `changedVars: []` | KNOWN-ISSUES 10-14 OPEN（兩次量測共用 CSSOM）—— 但 light／dark 的 bg／ink 正確不同 | 暗色值直接讀原站 `/css/tokens.css` 的 media 區塊 |
| 紙紋 `body::before` feTurbulence | 原站 style-guide「Paper grain」：亮 multiply .3／暗 soft-light .15 | 照收（`body.hm-page::before`），forced-colors 下關掉 |
| verify 第一輪「頁面文字色」ΔE 9.13（原 #2E2A26、我寫 #0E0B09）| 原站 style-guide 字級表：「Body text … --muted」、token 表「--ink: Primary text, headings／--muted: Secondary text, descriptions」—— 內文本來就是 muted | 🔴 改 DESIGN.md `text`／`ink` 為 #2E2A26（`heading` 仍 #0E0B09），**不用 inkOverride**（是我寫錯，不是量測假象）|
| audit-render 暗色專案名 3.95:1 | 原站 `--red` 暗色 #D44030 用在 21.6px 斜體文字上 | 🔴 文字用 `--hm-red-text` #E05A48（4.94），星號描邊維持 #D44030（`darkAccent` 照原站）|
| audit-render 空心字 ratio 1 | `color: transparent` 是空心的定義，墨在描邊 | 誤報；⑧ 另量描邊色 |
| 原站 `:focus` 規則 0 條 | `grep -c focus captures/textualist-hollow/styles.css` → 0 | 補 `:focus-visible` 2px 紅框（背離原站）|
