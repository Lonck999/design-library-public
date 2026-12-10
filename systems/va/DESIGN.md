---
version: alpha
name: Hydrate Gate
themeReinterpretation: false
description: '元件升級前不畫替身：整批藏起來、位置先留好、畫完才放行。拆解自 www.va.gov（VA Design System，Stencil 編譯的 va-* Web Components），擷取 2026-11-04，風格分類 part-exposed 第 2 份（2/2）。原站線上 57 個 shadow host（56 個用 adoptedStyleSheets）、styles.css 裡 ::part 規則 31 條。與第 1 份 part-seam（redhat，:not(:defined) 畫出同一顆紅藥丸）相反：va-button／va-link 的文字寫在屬性裡（<va-button text="Create account">），不經 slot ⇒ 關 JS 時宿主 0×0，沒有東西可畫 ⇒ 原站用 Stencil 執行期插入的 <style data-styles>：所有 va-* {visibility:hidden}、.hydrated {visibility:inherit}（放行訊號是 .hydrated 不是 :defined）。本份照搬閘門，並補原站沒做的：以 content: attr(text) 在宿主 ::before 撐出同尺寸隱形盒，放行時 Δ 0px。另兩個後果：① 字畫在 shadow 裡，全域 a{color} 甚至 !important 都碰不到（part-seam 的 G-202 問題不成立）；② ::part 只在升級後有對象 ⇒ 改尺寸的要走宿主參數，::part 只改外觀。主張 14 條（scripts/_hg-claims-2026-11-04.mjs）、負向控制 18/18（scripts/_hg-negctl-2026-11-04.sh）。'
colors:
  # captures/va/styles.css 的 --vads-color-* 逐字
  primary: "#005EA2"
  secondary: "#162E51"
  tertiary: "#8B0A03"
  neutral: "#565C65"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#E1F3F8"
  text: "#1B1B1B"
  ink: "#1B1B1B"
  muted: "#3D4551"
  link: "#005EA2"
  linkVisited: "#54278F"
  primaryHover: "#1A4480"
  focus: "#FACE00"
  onPrimary: "#FFFFFF"
  hubHealth: "#3F57A6"
typography:
  h1:
    fontFamily: '"Public Sans", "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif'
    fontSize: 22.08px
    fontWeight: 700
    lineHeight: 28.704px
  h2:
    fontFamily: '"Public Sans", "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif'
    fontSize: 16.96px
    fontWeight: 400
    lineHeight: 27.4752px
  h3:
    fontFamily: '"Public Sans", "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 41.6px
  p:
    fontFamily: '"Public Sans", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 25.6px
  body:
    fontFamily: '"Public Sans", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 40px
  4xl: 48px
rounded:
  none: 0px
  md: 4px
  pill: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.md}"
    padding: 9.6px 20px
  button-secondary:
    backgroundColor: "{colors.background}"
    textColor: "{colors.primary}"
    rounded: "{rounded.md}"
    padding: 9.6px 20px
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 8px
---

> **元件升級前不畫替身：整批藏起來、位置先留好、畫完才放行。**

拆解自 [www.va.gov](https://api.example.com/)，擷取 2026-11-04。
風格分類 `part-exposed` —— **第 2 份（2/2）**。bundle 名 `hydrate-gate`。

完整選站紀錄、原站實測、偏離：`bundles/hydrate-gate/README.md`。

⚠ draft 的 h1～h3 是首頁實際抽到的值（h1 22.08px 是 hero 卡片外的小標、h3 32px 是 hero 大標 —— 原站首頁的標題層級與字級不對應），
front matter 照抄量測值以供 verify 比對；bundle 的標題字級走 `--vads-font-size-heading-level-*`（見 `tokens/scale.css`）。

## 閘門（原站逐字，captures/va/page.html `<style data-styles>`）

```css
va-accordion, va-accordion-item, … , va-textarea { visibility: hidden }
.hydrated { visibility: inherit }
va-header-navigation:not(:defined), va-header-navigation:not(.hydrated)
  { display: block; min-height: var(--vads-spacing-8); background-color: var(--vads-color-primary-darker) }
```

## 特徵 CSS（探針槽位）

```css
:root { --hg-primary: #005EA2; --hg-primary-dark: #1A4480; --hg-ink: #1B1B1B; --hg-focus: #FACE00; }
/* primary（va-button 實測）*/
.gds-button, [data-comp="button-primary"] { background-color: var(--hg-primary, #005EA2); color: #FFFFFF; border: 0; border-radius: 4px; padding: 9.6px 20px; font-family: "Public Sans", "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif; font-weight: 700; line-height: 1.2; }
.gds-button:hover, [data-comp="button-primary"]:hover { background-color: var(--hg-primary-dark, #1A4480); }
/* 一般按鈕＝va-button[secondary] 實測：白底、框不是 border 而是 box-shadow inset 2px（原站 .usa-button--outline）*/
.btn, [data-comp="button"] { background-color: #FFFFFF; color: var(--hg-primary, #005EA2); border: 0; border-radius: 4px; padding: 9.6px 20px; box-shadow: inset 0 0 0 2px var(--hg-primary, #005EA2); font-family: "Public Sans", "Helvetica Neue", Helvetica, Roboto, Arial, sans-serif; font-weight: 700; line-height: 1.2; }
.btn:hover, [data-comp="button"]:hover { color: #1A4480; box-shadow: inset 0 0 0 2px #1A4480; }
.btn:focus-visible, [data-comp="button"]:focus-visible, .gds-button:focus-visible, [data-comp="button-primary"]:focus-visible { outline: 2px solid var(--hg-focus, #FACE00); outline-offset: 4px; }
.card, [data-comp="card"], .panel, [data-comp="panel"] { background-color: #FFFFFF; color: var(--hg-ink, #1B1B1B); border: 1px solid #565C65; border-radius: 0; padding: 24px; }
.link, [data-comp="link"] { color: var(--hg-primary, #005EA2); text-decoration: underline; }
.link:hover, [data-comp="link"]:hover { background-color: rgba(0, 0, 0, .05); }
.link:visited, [data-comp="link"]:visited { color: #54278F; }
.input, [data-comp="input"] { border: 1px solid #565C65; border-radius: 0; padding: 8px; }
/* 原站唯一一組元件陰影：頁首 Veterans Crisis Line 按鈕（captures computed rgb(27,27,27) 0 2px 5px）*/
.crisis { background-color: #8B0A03; color: #FFFFFF; border-radius: 0 0 3.2px 3.2px; box-shadow: 0 2px 5px 0 #1B1B1B; }
/* 原站首頁 Top pages／搜尋建議：箭頭平時透明且往左偏，hover／focus-visible 才滑進來（transform → none）*/
.link::after, [data-comp="link"]::after { content: "→"; display: inline-block; margin-inline-start: .25em; opacity: 0; transform: translateX(-4px); transition: opacity .2s ease, transform .2s ease; }
.link:hover::after, .link:focus-visible::after, [data-comp="link"]:hover::after { opacity: 1; transform: none; }
@media (prefers-reduced-motion: reduce) { .link::after, [data-comp="link"]::after { transition: none; transform: none; } }
```

## 四條紅線

1. **閘門只在 JS 會跑時才關** —— 原站的 `<style data-styles>` 是執行期插入，關 JS 時根本沒有它。本份掛在 `html.hg-gate`（head 的 inline script 加），3 秒後元件仍未註冊就自動拿掉（⑧、`notimeout`）
2. **閘門關著時位置已經留好** —— 每個宿主 `::before` 用 `content: attr(text)` 撐出同尺寸盒子，升級前後 Δ ≤ 2px（⑦；`nopadding`／`inputheight`／`linkweight`／`partsize` 都紅在這條）
3. **改尺寸走宿主參數、`::part` 只改外觀** —— 閘門關著時 shadow 不存在，`::part` 改的字級留不了位（`partsize`）
4. **variant 不進 shadow** —— secondary／reverse 只在宿主上換 `--hg-*` 值；所有 `hg-button` 共用同一張 adopted 表（⑤、`variantinshadow`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<hg-button text="Sign up">`（文字在屬性）| `<hg-button>Sign up</hg-button>` —— 本份不讀 slot，字不會出現 |
| `.hg-signup hg-text-input { --hg-heading-form: … }` | `hg-text-input::part(form-header) { font-size: … }` —— 放行時標題跳 5px（`partsize` 紅在 ⑦）|
| `::part(button):hover { background-color: … }` | `hg-link-action .text { … }` —— `.text` 沒開 part，碰不到也不報錯（⑨）|
| head 裡加 `hg-gate` ＋ 逾時移除 | 在 CSS 裡無條件 `hg-*:not(.hydrated){visibility:hidden}` —— JS 一壞整頁隱形 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 卡片樣本 1 個（<3）| 原站首頁沒有卡片元件（hub 是「圓形徽章＋連結＋說明」的清單）| 不做卡片；hub 用 `Card()` 字串函式產出 light DOM |
| 2 個按鈕對比 < 4.5 | `Search`（背景是 SVG data-URI，draft 讀不到底色 → 拿頁面白底算 ratio 1）、header 選單按鈕同型 | 誤判；本份所有元件的字在 `_hg-claims` ⑬ 沿 shadow→宿主→light DOM 找底色實算，最低 6.72 |
| 4 組 keyframes | `searchControlReveal`／`suggestionFade`（搜尋框）、`scrollBounce`（捲動提示）、`MDigital_spin`（Medallia 問卷第三方）| 不屬於「元件樣式邊界」維度，不收（G-88）|
| 漸層 | draft `signature.css.gradients` null；styles.css 有 `linear-gradient(to right, white 0 50%, primary-alt-lightest)` 等 8 條 | 是半版底色切割（左白右淡藍）與 utility class，不是視覺特徵，不收 |
| verify「box-shadow」| capture 抽到的兩組：crisis 按鈕 `0 2px 5px` 與一組 `0 450px 0 450px`（滿版延伸底色的技巧，不是陰影）| crisis 那組寫在 `.crisis`（探針頁沒有對應槽位）；探針的 `button` 槽放 va-button[secondary] 的 **inset ring**——那是原站按鈕實際用 box-shadow 的地方 |
| verify「互動位移 transform」| 原站 `topLink:hover .topArrow { opacity:1; transform:none }`（平時 `translateX(var(--home-arrow-offset))`）——**箭頭滑入**，不是按鈕按壓感（draft notes 那句「實體按壓感」是 extract 的通用文案）| 寫進特徵 CSS 與 UI kit 的 Top pages |
| `kampyleInviteContainer`（Medallia 問卷）| 第三方，`display:none` | 不採用 |
| 遮罩衛生 | `claude -p` 看 viewport／full／mobile：無 cookie、modal、聊天；mobile 頂部 240px 純深藍（header 未渲染）| 只影響 mobile 截圖，不採用其版面數字 |
