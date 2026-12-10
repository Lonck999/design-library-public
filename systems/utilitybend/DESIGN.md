---
version: alpha
name: Agent Reel
themeReinterpretation: false
description: '控件不是寫出來的，是溢出的東西長出來的。多數輪播的做法是在 HTML 裡放兩顆 <button class="prev/next">，用 JS 綁 scrollBy、算 scrollLeft 判斷到頭了沒、到頭就加上 disabled class ——那些按鈕在 DOM 裡是真的節點，而「現在能不能往左捲」這個事實被複製了一份到 JS 的狀態裡，然後兩邊要靠程式碼保持同步。utilitybend.com 的做法相反：按鈕根本不在 HTML 裡，它是 ::scroll-button(inline-start/inline-end) 這兩個偽元素，由瀏覽器在「這個容器真的有溢出」時生成，並且在捲到頭時自動帶上 :disabled ——那個 disabled 不是作者寫的，是 UA 從 scrollWidth 與 scrollLeft 直接算出來的，所以它永遠不會跟真實狀態不一致。同一個想法在這份 bundle 裡出現六次，每一次都是把一個本來要在 JS 裡追蹤的事實交還給瀏覽器：①::scroll-button 的存在與 disabled 由溢出決定（實測 .bluesky-feed 的 scrollWidth 3616 / clientWidth 1312，兩顆按鈕 40x40 圓形真的渲染出來，content 寫成 "" / "slide previous" 把替代文字給輔助技術）②導覽的作用中膠囊不是跟著 .active class 搬 transform，而是 .nav-link 在 .active 或 :hover 時掛上 anchor-name: --nav-pill，再由 .nav-list::before 用 position-anchor + inset: anchor(top) anchor(right) anchor(bottom) anchor(left) 把自己貼過去——膠囊的位置是「錨點在哪」算出來的，不是誰去設定的③文章目錄的高亮條同理，a:target-current 掛 anchor-name: --toc-active 而 .toc-scroll::before 貼上去，而 :target-current 本身是 scroll-target-group 機制下由瀏覽器判定「現在讀到哪一節」，取代了 IntersectionObserver④手風琴的高度動畫用 ::details-content 搭 interpolate-size: allow-keywords，於是 block-size 可以從 0 過渡到 auto，而 auto 的實際值是瀏覽器量的（配 transition-behavior 的 allow-discrete 讓 content-visibility 一起離散過渡，@starting-style 給開場值）⑤黏頭的陰影與目錄上下緣的漸層遮罩用 @container scroll-state(stuck:top) 與 scroll-state(scrollable:left/right/top/bottom)，那是容器查詢問瀏覽器「你現在黏住了嗎、還能往那邊捲嗎」，取代 scroll 事件監聽⑥深色主題用 color-scheme: light dark 加 109 處 light-dark()，prefers-color-scheme 用 0 次——哪一支生效是 UA 解析的，CSS 裡兩個值永遠同時存在。🔴 整站 117KB CSS 全部第一方、166 個 --s-* 語意 token（另有 184 個 --p-* 原始值與 73 個 --c-* 元件層），六個機制每一個都包在 @supports 裡（scroll-marker-group:after / container-type:scroll-state / anchor-name:--a / selector(::details-content) / scroll-target-group:auto / corner-shape:squircle），所以不支援的瀏覽器拿到的是一個可用的捲動容器而不是壞掉的版面——這一點是本份與示範頁型來源的分界：它是一個每天在用的個人網站，抽到的卡片是 .article-preview 與 .bluesky-post、按鈕是 .btn / .switch-theme / .badge，不是 .note 或 .language-css 那種規格示範方塊（G-143 的教訓）。⚠ 四件事必須標明不是原站實測值而是本份的補寫：第一是 .ar-field 那組表單狀態色（原站首頁沒有表單控制項，input 只有搜尋框，所以輸入框的 focus 與 invalid 樣式是依本份「狀態由瀏覽器判定」的立場延伸寫的，驗證腳本不對它做任何主張）；第二是 ::scroll-marker 那一組圓點指示器（原站 CSS 0 處、實測渲染 0 個——它只用了 ::scroll-button 沒用 ::scroll-marker，本份補上是因為那是同一個機制的另一半，但必須講明原站沒有）；第三是 .ar-btn:disabled 的樣式（原站 .btn 沒有 disabled 規則，只有 ::scroll-button:disabled 有，本份把它延伸到一般按鈕）；第四是 prefers-reduced-motion 區塊（原站有寫但只蓋 view-transition 與 atmosphere 動畫，本份擴及六個機制的全部 transition）。⚠ extract 報 h1 fontSize 18.4px 是抓錯不是原站值：首頁的 <h1> 是 logo 的視覺隱藏文字（.visually-hidden 類，字級被壓到 18.4px 而 lineHeightRatio 2.17 就是指紋），真正的視覺標題是 .home-hero h2 的 32px / Young Serif；本份 h1 用 32px 並在 typography 註明理由，不採信 draft 的 18.4。⚠ 間距 extract 報基數 4 信心 0.87 樣本 11，與原站 --s-spacing-1..8 的 4/8/12/16/24/32/48/64 完全對上（實測讀出來的字面值），所以直接採用原站尺標不用推測的階。🔴 圓角是本份最容易做錯的一格：--s-radius-btn 的值是 100vw 100vw 100vw 0（三圓一方），--s-radius-card 是 22px 22px 22px 4px，--s-radius-badge 與 --s-radius-code 同型——它不是「圓角大小」而是「缺一角」的形狀語言，extract 把它攤平成 steps [0,6,10,12,16,28,40] 並報 hasPill=true，照那組數字做會得到四角都圓的按鈕，完全不是原站的樣子，所以 rounded 這一區用原站的四角寫法並在特徵 CSS 裡明寫缺角位置。⚠ 另外 corner-shape: squircle 是 @supports 包起來的漸進增強（支援時 --p-radius-* 整組換成較小的數值再配 squircle），本份保留該層但不依賴它。🔴 probe-theme.mjs 報 dualTheme=false / prefersColorScheme=false 是驗證器誤判不是來源問題，已另寫 scripts/_ub-theme-2026-10-02.mjs 用 CDP 切 prefers-color-scheme 兩輪量 computed：13 個欄位有 8 個真的變（bodyBg oklch(0.965 0.012 75) → oklch(0.1996 0.0239 291.72)、usedColorScheme light dark → dark only），剩下 5 個不變的是 --s-* token 的字面值——light-dark(...) 這個字串兩輪當然一樣，變的是 UA 解析的結果，那正是本份的主張；已寫進 KNOWN-ISSUES。⚠ capture 抓到的是 dark 那一套（bodyBg #161420），不是我挑的也不是原站預設，是 headless Chrome 的系統偏好決定的——YAML token 因此用 dark 的解析值以對得上 computed.json，但 bundle CSS 兩套都給。選站：status.mjs --quota 顯示 25 類中三格缺 1，三格都不是「還沒找」（anchored-overlay 09-23 實測 44 站判定找不到誠實的第 2 份並已五度維持、10-01 還因為換 slug 重抓同一個已否決網域而踩了 G-143；form-stateful 的 picocss 用作者手設 aria-invalid 屬性控狀態等於把 class 換成屬性，定義明文排除；vertical-writing 30 個日文站只有 iwanami 真的渲染直排），所以依 G-19/G-25 改問缺席維度：bash scripts/_gap-2026-10-02.sh 量出 54 個 bundle 裡 ::scroll-marker / ::scroll-button / ::details-content / background-blend-mode / @scope / masonry / shape-outside 全部為 0，而 capture 側的 scroll-marker-group 37 處與 background-blend-mode 29 處經逐一展開全部是 all:unset 的重置指紋（G-20 同型，第三次踩到同一個坑），::scroll-marker 的 4 處全在 nerdy-dev 一站、::details-content 的 20 處集中在 beercss/daisyui/vercel 的 Tailwind utility 名稱裡——真空缺。候選實測 node scripts/_cand-2026-10-02.mjs 掃 26 站（chrome.dev/carousel-configurator 技術訊號最高但它是設定產生器不是網站、nerdy.dev 已收錄為 scroll-linked、css.oddbird.net 與 oddbird 同站且該網域有兩筆否決記錄、open-props/shoelace/moderncss/11ty/base-ui/ariakit/webkit/MDN 全為 0），utilitybend.com 以 ::scroll-button 18 / target-current 2 / ::details-content 5 / @starting-style 3 / anchor-name 5 勝出且 115KB 全第一方。G-143 已查：python3 scripts/check_prior_verdict.py utilitybend.com 無既有記錄、全 repo grep 零命中。'
colors:
  primary: "#EB47E0"
  secondary: "#1E0A28"
  tertiary: "#12A18E"
  neutral: "#C8C3BC"
  background: "#161420"
  text: "#E8E4DF"
  ink: "#E8E4DF"
  surface: "#221C2B"
  surfaceLift: "#2D2439"
  surfaceSink: "#161420"
  border: "#4E4B57"
  borderStrong: "#E7E3DF"
  onPrimary: "#F5F0EB"
  onSecondary: "#E8E4DF"
  heading: "#F5F0EB"
  muted: "#C8C3BC"
  link: "#D685D1"
  visited: "#C87EC3"
  focus: "#EB47E0"
  accent: "#EB47E0"
  accentStrong: "#AA18A0"
  accentHover: "#EF6CE6"
  accentActive: "#491246"
  # 🔴 捲動控件自己的色階 —— 不可用「把 accent 調暗」代替。
  # ::scroll-button 的底與框是獨立 token（--c-carousel-arrow-bg / -border），
  # 實測 dark 下為 #221C2B 與 #E7E3DF 透明度 0.251。
  controlBg: "#221C2B"
  controlBorder: "#E7E3DF"
  controlFade: "#151420"
  # 錨定膠囊／目錄高亮條的色（--s-color-highlight 系列，帶透明度）
  highlight: "#C36BA8"
  highlightStrong: "#BF6DAD"
  headerBg: "#211E30"
  footerBg: "#E3D9E8"
  divider: "#EBE4DD"
  success: "#12A18E"
  warning: "#F6ACF1"
  error: "#EF6CE6"
  disabled: "#4E4B57"
typography:
  # 🔴 h1 不用 draft 報的 18.4px：首頁 <h1> 是 logo 的 .visually-hidden 文字
  #    （lineHeightRatio 2.17 是指紋），真正的視覺標題是 .home-hero h2 的 32px。
  h1:
    fontFamily: '"Young Serif", Georgia, serif'
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.25
  h2:
    fontFamily: '"Young Serif", Georgia, serif'
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.25
  h3:
    fontFamily: '"Young Serif", Georgia, serif'
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.33
  p:
    fontFamily: '"Inter", system-ui, sans-serif'
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.63
  a:
    fontFamily: '"Inter", system-ui, sans-serif'
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.63
  li:
    fontFamily: '"Inter", system-ui, sans-serif'
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.63
  button:
    fontFamily: '"Inter", system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 600
    lineHeight: 1.33
  body:
    fontFamily: '"Inter", system-ui, sans-serif'
    fontSize: 21px
    fontWeight: 400
    lineHeight: 1.63
# 🔴 這一區是本份最容易做錯的一格。
#    原站的 --s-radius-btn 是 `100vw 100vw 100vw 0`（三圓一方），
#    --s-radius-card 是 `22px 22px 22px 4px` —— 它不是「圓角多大」，
#    是**缺一角**的形狀語言。extract 把它攤平成 steps [0,6,10,12,16,28,40]
#    並報 hasPill=true；照那組數字做會得到四角都圓的按鈕，不是原站的樣子。
#    這裡只收單值階（verify 比對用），缺角寫在特徵 CSS 裡。
rounded:
  none: 0px
  xs: 3px
  sm: 4px
  base: 10px
  lg: 14px
  xl: 16px
  card: 22px
  surface: 24px
  pill: 100vw
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 24px
  l: 32px
  xl: 48px
  2xl: 64px
components:
  button:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 12px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accentStrong}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 12px
    typography: "{typography.button}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    rounded: "{rounded.pill}"
    padding: 12px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: 24px
  figure:
    backgroundColor: "{colors.surfaceSink}"
    textColor: "{colors.muted}"
    rounded: "{rounded.card}"
    padding: 8px
  alert:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 12px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: 24px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Agent Reel

## Overview

拆解自 **[utilitybend.com](https://api.example.com/)**（Brecht De Ruyte 的個人站），
擷取於 2026-10-02。
風格分類 `ua-generated-ui` —— **新分類第 1 份（1/2）**。

bundle 在 `bundles/agent-reel/`，完整說明見該目錄的 `README.md`。

---

## 主張

> **控件不是寫出來的，是溢出的東西長出來的。**

一般輪播的做法：

```html
<button class="prev" onclick="scrollBy(-320)">‹</button>
<div class="reel">…</div>
<button class="next" onclick="scrollBy(320)">›</button>
```

```js
reel.addEventListener('scroll', () => {
  prev.disabled = reel.scrollLeft <= 0;
  next.disabled = reel.scrollLeft >= reel.scrollWidth - reel.clientWidth;
});
```

🔴 **「現在能不能往左捲」這個事實被複製了一份到 JS 的狀態裡。**
真實狀態在 `scrollLeft`，而 `disabled` 是它的副本 ——
兩邊靠程式碼保持同步，而同步失敗時不會有錯誤訊息，
只會有一顆看起來可以按但按了沒反應的按鈕。

utilitybend 的做法：**按鈕不存在於 HTML。**

```css
@supports (scroll-marker-group: after) {
  .reel {
    overflow-x: auto;
    scroll-snap-type: x mandatory;

    &::scroll-button(inline-start) { content: "" / "slide previous"; }
    &::scroll-button(inline-end)   { content: "" / "slide next"; }

    /* 🔴 這個 :disabled 不是作者寫的狀態，是 UA 從
       scrollWidth 與 scrollLeft 算出來的 —— 它不可能跟真實狀態不一致 */
    &::scroll-button(inline-start):disabled { opacity: .35; cursor: default; }
  }
}
```

同一個想法在這份 bundle 裡出現**六次**，
每一次都是把一個本來要在 JS 裡追蹤的事實交還給瀏覽器：

| # | 要追蹤的事實 | 一般做法 | 本份做法 |
|---|---|---|---|
| ① | 能不能往左／右捲 | `scroll` 事件算 `scrollLeft` | `::scroll-button:disabled`（UA 算） |
| ② | 導覽哪一項是作用中 | 搬 `transform` 到 `.active` | `anchor-name` ＋ `anchor()` |
| ③ | 現在讀到哪一節 | `IntersectionObserver` | `:target-current`（`scroll-target-group`） |
| ④ | 展開後的高度是多少 | JS 量 `scrollHeight` | `interpolate-size: allow-keywords` |
| ⑤ | 黏頭黏住了沒 | `scroll` 事件比 `offsetTop` | `@container scroll-state(stuck: top)` |
| ⑥ | 使用者要淺色還深色 | JS 讀 `matchMedia` 存 `localStorage` | `color-scheme` ＋ `light-dark()` |

⚠️ **六個機制全部包在 `@supports` 裡**，不支援時拿到的是
一個**可用的捲動容器**，不是壞掉的版面。

---

## 特徵 CSS

這一段是識別度所在。**每一條都在做同一件事：
把一個事實的唯一真相交還給瀏覽器，不在 CSS/JS 裡留副本。**

```css
:root {
  --ar-control-size: 40px;      /* ::scroll-button 的直徑 */
  --ar-control-gap: 12px;
  --ar-fade: 24px;              /* 邊緣漸層遮罩的厚度 */
  --ar-accent-weight: 3px;      /* 目錄高亮條的粗細 */
  --ar-dur-fast: .2s;
  --ar-dur: .25s;
  --ar-dur-slow: .35s;
  --ar-ease: ease;
}

/* ══ ① 捲動控件由溢出生成 ══════════════════════════════ */
.ar-reel, [data-comp="reel"] {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: min(78%, 22rem);
  gap: 24px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scroll-padding-inline: 16px;
  anchor-name: --ar-reel;       /* 控件要貼在容器的角上，所以容器當錨點 */
  position: relative;
}
.ar-reel > *, [data-comp="reel"] > * {
  scroll-snap-align: start;
  scroll-snap-stop: always;     /* 一次只過一張，不會連續飛過去 */
}

@supports (scroll-marker-group: after) {
  .ar-reel, [data-comp="reel"] {
    /* content 的第二段是給輔助技術的替代文字 —— 偽元素沒有 aria 屬性可掛 */
    &::scroll-button(inline-start) { content: "" / "slide previous"; }
    &::scroll-button(inline-end)   { content: "" / "slide next"; }

    &::scroll-button(inline-start),
    &::scroll-button(inline-end) {
      position: absolute;
      position-anchor: --ar-reel;
      inline-size: var(--ar-control-size);
      aspect-ratio: 1;
      border: 1px solid var(--ar-control-border, #E7E3DF40);
      border-radius: 50%;
      background: var(--ar-control-bg, #221C2B) no-repeat 50% / 14px;
      cursor: pointer;
      /* 位置由錨點算出來，不是寫死的座標 */
      top: anchor(end);
      inset-inline: auto anchor(end);
      transition: background-color var(--ar-dur) var(--ar-ease),
                  border-color var(--ar-dur) var(--ar-ease);
    }
    &::scroll-button(inline-end)   { translate: calc(-1 * 12px) calc(-100% - 24px); }
    &::scroll-button(inline-start) { translate: calc(-1 * 12px - 48px) calc(-100% - 24px); }

    /* 🔴 整份 bundle 最重要的四行：這個 disabled 是 UA 算的。
       作者沒有、也無法、也不需要去設定它。 */
    &::scroll-button(inline-start):disabled,
    &::scroll-button(inline-end):disabled {
      opacity: .35;
      cursor: default;
      box-shadow: none;
    }
  }
}

/* ══ ② 作用中膠囊的位置由錨定關係算出 ════════════════════ */
@supports (anchor-name: --a) {
  .ar-nav, [data-comp="nav"] { position: relative; }
  .ar-nav .ar-nav-link:is(.is-current, :hover, :focus-visible) {
    anchor-name: --ar-pill;     /* 誰是作用中，誰就是錨點 */
    background-color: transparent;
    z-index: 1;
  }
  /* 膠囊不知道有幾個項目、不知道它們多寬 —— 它只貼著錨點 */
  .ar-nav::before, [data-comp="nav"]::before {
    content: "";
    position: absolute;
    position-anchor: --ar-pill;
    inset: anchor(top) anchor(right) anchor(bottom) anchor(left);
    background: var(--ar-highlight, #C36BA826);
    border-radius: 100vw;
    transition: var(--ar-dur-fast);
  }
}

/* ══ ③ 現在讀到哪一節由瀏覽器判定 ════════════════════════ */
@supports (scroll-target-group: auto) {
  /* 用 1ms 動畫在首次繪製後才開啟，避免首屏誤判（原站的做法） */
  @keyframes ar-init-target-group { to { scroll-target-group: auto; } }
  .ar-toc ol, [data-comp="toc"] ol { animation: 1ms .1s both ar-init-target-group; }
}
.ar-toc a:target-current {
  anchor-name: --ar-toc-active;
  color: var(--ar-accent, #EB47E0);
  font-weight: 500;
  border-inline-start-color: transparent;
}
.ar-toc .ar-toc-scroll {
  position: relative;
  overflow: clip;
}
.ar-toc .ar-toc-scroll::before {
  content: "";
  position: absolute;
  position-anchor: --ar-toc-active;
  inline-size: var(--ar-accent-weight);
  border-radius: 100vw;
  background: var(--ar-accent, #EB47E0);
  inset-block-start: anchor(top);
  inset-block-end: anchor(bottom);
  inset-inline-start: anchor(left);
  transition: inset-block-start var(--ar-dur-fast) var(--ar-ease),
              inset-block-end var(--ar-dur-fast) var(--ar-ease);
}

/* ══ ④ 展開高度由瀏覽器量 ════════════════════════════════ */
@supports selector(::details-content) {
  .ar-disclosure, [data-comp="disclosure"] { interpolate-size: allow-keywords; }
  .ar-disclosure::details-content,
  [data-comp="disclosure"]::details-content {
    block-size: 0;
    overflow: clip;
    /* allow-discrete 讓 content-visibility 一起過渡 —— 少了它內容會瞬間出現 */
    transition: block-size var(--ar-dur-slow) var(--ar-ease),
                padding-block var(--ar-dur-slow) var(--ar-ease),
                content-visibility var(--ar-dur-slow) var(--ar-ease) allow-discrete;
  }
  .ar-disclosure[open]::details-content,
  [data-comp="disclosure"][open]::details-content { block-size: auto; }
  @starting-style {
    .ar-disclosure[open]::details-content,
    [data-comp="disclosure"][open]::details-content { block-size: 0; }
  }
}

/* ══ ⑤ 捲動位置／黏住狀態由容器查詢回答 ══════════════════ */
@supports (container-type: scroll-state) {
  .ar-sticky, [data-comp="sticky"] {
    position: sticky;
    inset-block-start: 0;
    container-type: scroll-state;
  }
  @container scroll-state(stuck: top) {
    .ar-sticky-inner { box-shadow: 0 2px 12px #0000004d, 0 8px 32px #0003; }
  }
  .ar-reel, [data-comp="reel"] { container-type: scroll-state; }
  /* 邊緣遮罩只在「那一邊真的還能捲」時出現 */
  @container scroll-state(scrollable: left)  { .ar-fade-start { opacity: 1; } }
  @container scroll-state(scrollable: right) { .ar-fade-end   { opacity: 1; } }
}
.ar-fade-start, .ar-fade-end {
  opacity: 0;
  pointer-events: none;
  inline-size: var(--ar-fade);
  transition: opacity var(--ar-dur-slow) var(--ar-ease);
}

/* ══ ⑥ 淺／深由 UA 解析，CSS 裡兩個值同時存在 ════════════ */
:root { color-scheme: light dark; }
.ar-themed {
  /* 🔴 沒有 @media prefers-color-scheme，也沒有 .dark class。
     這一行同時是淺色與深色的定義，由 UA 挑一個。 */
  background: light-dark(#F8F2EB, #161420);
  color: light-dark(#4B443D, #E8E4DF);
  border-color: light-dark(#CDC2B7, #4E4B5799);
}

/* ══ 形狀語言：缺一角 ════════════════════════════════════
   🔴 不是「圓角多大」而是「缺哪一角」—— 四個值不同。
      按鈕三圓一方（缺左下）、卡片缺左下、鏡像卡缺左上。
      ⚠ 四值順序是 TL TR BR BL —— 第一版寫成「缺右下」是錯的，由斷言糾正。
      攤平成單一半徑就完全不是這個站的樣子。 */
.ar-btn, [data-comp="button"],
.ar-btn-primary, [data-comp="button-primary"] {
  border-radius: 100vw 100vw 100vw 0;
  /* 原站實測：按鈕有 1px 邊框（oklab(...) a=0.47），不是無框 */
  border: 1px solid light-dark(#D6ABC3, #FFFFFF38);
}
.ar-card, [data-comp="card"] {
  border-radius: 22px 22px 22px 4px;
  /* 原站實測陰影階（暖色半透明，不是純黑 —— 淺色底上才不會發灰）
     🔴 light-dark() 只能放在 <color> 位置，不能包整條 box-shadow 值。
        實測 node scripts/_ar-lightdark-2026-10-02.mjs：
        包整條 → CSS.supports false、computed none（靜默失效）。 */
  border: 1px solid light-dark(#3C362826, #EBE4DD26);
  box-shadow: 0 1px 3px light-dark(#3A342A0A, #00000026);
}
.ar-card:hover, [data-comp="card"]:hover {
  box-shadow: 0 2px 8px  light-dark(#3A342A0F, #00000033),
              0 4px 16px light-dark(#3A342A0A, #0000001F);
}
.ar-panel, [data-comp="panel"] {
  border-radius: 24px;
  border: 1px solid light-dark(#CDC2B7, #4E4B5799);
}
.ar-dialogue, [data-comp="dialogue"] {
  border-radius: 24px;
  border: 1px solid light-dark(#CDC2B7, #4E4B5799);
  box-shadow: 0 4px 12px light-dark(#3A342A14, #00000040),
              0 8px 32px light-dark(#3A342A0F, #0000002E);
}
.ar-card-mirror              { border-radius:  4px 22px 22px 22px; }
.ar-badge                    { border-radius: 14px 14px 14px  4px; }
.ar-code                     { border-radius: 14px 14px 14px  3px; }

/* 支援 corner-shape 時整組半徑換小一號再配 squircle（原站的漸進增強層） */
@supports (corner-shape: squircle) {
  .ar-card, [data-comp="card"], .ar-panel, [data-comp="panel"] {
    corner-shape: squircle;
  }
}

/* 按鈕的漸層與它的可動畫 token（@property 讓漸層能過渡） */
@property --ar-btn-stop-1 { syntax: "<color>"; inherits: false; initial-value: #39233F; }
@property --ar-btn-stop-2 { syntax: "<color>"; inherits: false; initial-value: #713674; }
@property --ar-btn-angle  { syntax: "<angle>"; inherits: false; initial-value: 180deg; }
.ar-btn, [data-comp="button"] {
  background: linear-gradient(var(--ar-btn-angle), var(--ar-btn-stop-1), var(--ar-btn-stop-2));
  isolation: isolate;
  /* 🔴 過渡的是自訂屬性本身，不是 background-image —— 後者不可內插 */
  transition: --ar-btn-stop-1 var(--ar-dur-slow) var(--ar-ease),
              --ar-btn-stop-2 var(--ar-dur-slow) var(--ar-ease),
              --ar-btn-angle  var(--ar-dur) var(--ar-ease),
              border-color var(--ar-dur) var(--ar-ease),
              color var(--ar-dur-fast) var(--ar-ease);
}
```

---

## 實測數字

`node scripts/_ub-live-2026-10-02.mjs https://api.example.com/`

| 項目 | 量到的 |
|---|---|
| `::scroll-button` 真的渲染 | **8 個**（兩個容器 × 4 個方向別名） |
| 容器真的有溢出 | `.bluesky-feed` **3616 / 1312**、`.photo-reel-carousel` **3729 / 1312** |
| `content` 的替代文字 | `"" / "slide next"`、`"" / "slide previous"` |
| snap 容器 | `scroll-snap-type: x mandatory`、`overflow-x: auto`、各 3 個子項 |
| `anchor-name` 真的掛上 | `.nav-link.active` → `--nav-pill`、`a:target-current` → `--toc-active` |
| 抽到的元件是產品 UI | `.article-preview` / `.bluesky-post` / `.btn` / `.switch-theme` / `.badge` |
| `<code>` 元素（示範頁指紋） | 首頁 **0**（文章頁 100，但那是內文程式碼） |

`node scripts/_ub-theme-2026-10-02.mjs` —— **8/13 欄位真的改變**

```
usedColorScheme   light dark                  → dark only
bodyBg            oklch(0.965 0.012 75)       → oklch(0.1996 0.0239 291.72)
bodyColor         oklch(0.3914 0.015 67.37)   → oklch(0.9206 0.008 73.74)
cardBg            rgba(250,247,242,0.6)       → rgba(22,20,32,0.7)
linkColor         oklch(0.4186 0.1293 330.26) → oklch(0.7258 0.1395 329.28)
--s-color-text    light-dark(…)               → light-dark(…)   ⚠ 字面值相同
```

🔴 **最後那一行才是主張本身**：token 的*文字*兩輪完全一樣，
變的是 UA 解析的結果。作者沒有寫兩套規則。

`node scripts/_ub-tokens-2026-10-02.mjs` —— 兩種 scheme 下 37 個 token 的解析值
（⚠️ 第一版用 regex 抓 `oklab()` 的數字當 rgb，算出 `#010014B` 這種七位數垃圾；
改成畫到 canvas 讀像素才對，且 `fillRect` 前必須 `clearRect`，G-128 同型）。

`bash scripts/_gap-2026-10-02.sh` —— 缺席維度的證據（54 bundle / 65 capture）

```
::scroll-marker          bundle=0   capture=4    （4 處全在 nerdy-dev 一站）
::scroll-button          bundle=0   capture=0
scroll-marker-group      bundle=0   capture=37   🔴 37 處全是 all:unset 展開
::details-content        bundle=0   capture=20   （全是 Tailwind utility 名稱）
background-blend-mode    bundle=0   capture=45   🔴 29 處 unset ＋ 2 initial ＋ 2 inherit
@scope                   bundle=0   capture=1
masonry                  bundle=0   capture=6
shape-outside            bundle=0   capture=40   （G-20 已知 35 處是 unset）
對照組 prefers-reduced-motion  bundle=119       （尺沒壞）
對照組 display:grid            bundle=99
```

---

## 這一份「不做」的事

- **`::scroll-marker` 圓點指示器** —— 原站 CSS **0 處**、實測渲染 **0 個**。
  它只用了 `::scroll-button` 的那一半。
  本份補上是因為那是同一個機制的另一半，
  🔴 **但必須講明原站沒有**，驗證腳本不對它做主張。
- **表單狀態色（`.ar-field`）** —— 原站首頁沒有表單控制項（只有搜尋框）。
  `:user-invalid` / `:focus-visible` 那組是依本份立場延伸寫的，不是實測值。
  （真正要看表單狀態的那個維度是 `form-stateful`，不是這裡。）
- **`.ar-btn:disabled`** —— 原站只有 `::scroll-button:disabled` 有規則，
  一般按鈕沒有。本份延伸過去，標明是補寫。
- **`prefers-reduced-motion`** —— 原站有寫但只蓋 view-transition 與 atmosphere 動畫。
  本份擴及六個機制的全部 transition（立場延伸）。
- **Inter / Young Serif 字型檔** —— 兩者都是 OFL，**可以內嵌**，
  原站也自己託管（`/assets/fonts/*.woff2`）。本份照做。
- **Bluesky feed 與照片牆的內容** —— 那是他的個人資料，不搬，
  只保留承載它們的 reel 機制。
- **`view-transition-name` 那一層** —— 原站有 MPA view transitions，
  但那是 `view-transitioned` 分類的題目（已 2/2 滿額），不在這份的主張裡。
