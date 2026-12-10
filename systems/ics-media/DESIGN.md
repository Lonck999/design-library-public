---
version: alpha
name: CJK Measure
themeReinterpretation: false
description: '斷行的位置不是作者排的，是瀏覽器用語言知識算的。傳統做法是作者自己插手（<br> 硬換行、<wbr> 給提示、&thinsp; 手動塞空隙、或用 JS 量寬度再切字），那些做法的共同問題是內容一改就要重排而且換語言全部失效。ics.media 把這整件事交給瀏覽器並且依語言分派（實測 :lang(ja) 16 處 vs :lang(en) 9 處，連 :root:lang(en) 都換掉字族）：日文斷在哪交給 UA 的形態素解析（word-break: auto-phrase 10 處）、行首行末不能放什麼交給 JIS 禁則表（line-break: strict 在 body）、英文段落的末行孤字交給 UA 的 pretty 演算（text-wrap: pretty 只給 :lang(en)，ja 實測是 wrap）、全角標點的空隙交給字型的 palt 表（font-feature-settings "palt" 12 處）、漢字字身寬度交給字型的比例度量（font-variant-east-asian: proportional-width，文章內頁實測 30 個）、真的塞不下時交給 UA（overflow-wrap: anywhere 在 body）。🔴 auto-phrase 真的改變斷行而不只是 CSS 裡寫了：scripts/_ics-claims-2026-10-06.mjs 開真瀏覽器掃 4 句日文 × 9 個容器寬度，27/36 組的每行寬度與 word-break: normal 不同，對照組 keep-all 只有 1/36 不同證明量法不是在亂報差異；首例 @180px auto-phrase [80,175,144,144] vs normal [176,175,176,16]，normal 的最後一行只剩 16px 一個字。🔴 我差點宣告這個機制沒生效：初版只量一句日文乘一個寬度（260px），結果兩者完全相同 [255,256,175]，那個數字看起來就是鐵證；_ics-autophrase-2026-10-06.mjs 掃格點後才知道 CSS.supports 回 true、computed 沒有靜默退回 normal、27/36 組真的不同，而我那一組剛好落在無差異的那 9 組——單一樣本量不出差異不等於沒有差異，這是 G-7 不要拿單一樣本做全稱推論的另一面，而且後者更危險因為它會讓人放棄一個其實可用的機制。選站：缺席維度量測（bash scripts/_gap-2026-10-06.sh，58 bundle + 69 capture）掃三個候選叢集，A 顏色是算出來的不是空缺（bundle 側已有 oklch(from 5 處、color-mix 75 處）、B 圓角形狀的核心軸非零站全被排除（framer.com core 37 最高但選擇器全是 .framer-np6Tf 這類編輯器 hash 且既有 capture 已有四份 omnira.framer.website 同一個產生器，utilitybend 與 nerdy.dev 都已收錄）、只有 C 斷行與字間是真空缺（text-spacing-trim 0/0、text-autospace 0/0、text-wrap-style bundle 側 0）。三批候選實測共 140 站去重後（bash scripts/_count-scanned-2026-10-06.sh 數出來的：A 46 / B 70 / C 30，合計 146 去重 140），⚠ README 初稿我寫 102/50/42 三個數字全部是憑記憶且全錯，而掃了 N 站正是誠實留缺這個結論的唯一支撐。C 叢集 30 站裡核心軸非零只有 5 個：nintendo.com/jp 28 與 developer.hatenastaff.com 24 全部是 palt 而斷行一條都沒有、note.jp 8 處只有 2 處是真宣告、smarthr.design 的 text-spacing-trim: space-all 只有一處是試用，只有 ics.media 四條軸都有而且是依語言分派的一整套，CSS 39KB 全第一方 0 個外部網域。🔴 我自己的候選腳本產生過一個假陽性：font-feature halt/palt 那一項的 pattern 沒有 word boundary 會命中 palette 與 asphalt，nintendo 報 core 28 全來自這一項，在用它下判斷之前寫了 _fp-palt-2026-10-06.mjs 逐一展開（nintendo 28/28/28 無假陽性、hatenastaff 24/24/24 無、note.jp 8 寬鬆但只有 2 在宣告裡且假陽性來源是 ture-settings-palt 與 font-palt、ics.media 6/6/6 無）——這次運氣好但 note.jp 證明破口是真的，pattern 是我隨手定的而輸出的數字看起來跟真的量過一模一樣。🔴 cards: 0 是有效結果不是抓取失敗：_ics-cards-2026-10-06.mjs 用 CDP 逐條判定 capture.mjs 的四道濾網，74 個 .entry 全部進了候選（2026-09-26 加的 ≥3 個同 class 兄弟結構訊號成功命中）但被塗裝濾網擋下，而濾網的判斷是對的——ics.media 的卡片刻意零塗裝（background rgba(0,0,0,0)、border 0px、box-shadow none），邊界由縮圖界定、層次由間距與字級對比做出來，那正是日系扁平卡片的做法；與 G-7 的 ibm 事故不同（那次真元件從未進候選、抓到的是第三方 widget），這次沒有抓到任何錯的東西只是沒抓到東西，已記進 KNOWN-ISSUES 2026-10-06 因為 sampleHealth 分不出這兩種 0。所以 .cm-card 沒有 background/border/box-shadow，不要因為看起來平就補陰影——那會把一個刻意的決定當成缺漏來修。🔴 我在 tokens 註解裡編了四個對比數字（今晚第二次同型錯誤，與 tategaki-column 2026-09-28 完全同型）：寫 #5B4BD6 對淺底 5.78 實際 5.46、#5B4BD6 對深底 2.85 實際 2.66、#A79CFF 對深底 8.18 實際 6.86 這三個結論不變，但 #202020 on accent 寫 8.49 實際只有 4.37 結論整個反了——我用一個編的數字證明一個不合格的組合可以用，改成 #1A1A1A（實算 4.67）並另開 --cm-ink-on-accent token；五支通用驗證器一支都抓不到因為編出來的數字與其他內容完全不矛盾（G-7），只有 _cm-contrast-2026-10-06.py 把註解裡宣稱的值寫死進斷言才抓得到（27/27）。⚠ 另一個今晚的誤判：draft.json 報 2 個按鈕對比低於 AA，因為 10-03 與 10-05 已有兩條對比誤報記錄我預設它又是誤報，挑了 #D0D0D0/#404040 手算得 6.72 就斷言 extract 錯了並寫了一整條 KNOWN-ISSUES OPEN——但那條 warning 從來沒說是哪兩筆，逐筆實算後真正被標記的是兩顆 #7E70FE 紫底白字按鈕（3.73），extract 零誤報，我那條 OPEN 整條是錯的已改標 FIXED 留作教訓；挑樣本手算不等於查證，而既有的前例會讓又是誤報變成一個很有說服力的預設。不照抄原站的六處都逐條列在 README：lightningcss 降級後的 var(--lightningcss-light,…) 不是作者寫的語法所以改用原生 light-dark() 加 @supports 後備、主要按鈕 #7E70FE 配白字實算 3.73 不合格所以改用原站自己的 --color-bg-btn #1976D2（實算 4.60）、連結 hover 原站用 #7E70FE 深底實算 4.37 差一點不到 4.5 所以改用 --cm-accent-ink（深色模式 6.86）、--color-border 的 10% 白在淺底幾乎看不見所以淺色模式改實色、欄數原站用 max-width 768 切而本份改用 grid auto-fill minmax(280px,1fr) 因為行寬才是斷行的條件不是視窗寬（同一張卡放進側欄時視窗沒變但行寬變了）、斷行規則抽成 token 因為同一份版面要能換語言。字型刻意不內嵌並帶 .no-webfonts 標記加 tokens/fonts.css 開頭的 @no-webfonts 註解（audit-fonts.mjs:162 讀這兩個，⚠ 它不是 CSS class——初稿我寫成一條 .no-webfonts { … } 規則那完全沒有作用而且畫面不壞不報錯），理由是原站字族是純系統字體堆疊 0 個 @font-face 而本份的主張正是換字型後留白與斷行要自己對，內嵌一套字型等於把 palt 與 proportional-width 的答案寫死。漸進增強不是識別度：text-spacing-trim 與 text-autospace 原站都只有 normal（＝預設值，依 G-20 不算用了它）所以只放在 @supports 裡，這是 tategaki-column 踩過的坑（把 hanging-punctuation 當成生效的特徵而 Chrome 不支援）。驗證：_ics-claims-2026-10-06.mjs 13/13（開真瀏覽器量 computed，首頁與文章內頁兩個頁面，判準是 computed 真的是那個值且換掉那個值後幾何真的不一樣）、_ics-negctl-2026-10-06.sh 8/8（植入 6 個真的會犯的 bug 各自只掉在預期那一條，還原後回到基準）、_cm-contrast-2026-10-06.py 27/27（每個註解裡的對比數字都實算）。🔴 負向控制第一輪 6/8，兩個植入後仍全綠但追查後都不是斷言沒鑑別力：WIDTHS 縮成 [260] 實測仍有 3/4 組差異（我記錯了哪個寬度沒差異）、.article h3 放寬成 h3 後首頁 pw 仍是 0（那個規則是 :lang(ja) 加 .article 雙條件而首頁沒有 .article）——兩個都屬植入無害所以不補斷言（補了就是為了讓紅燈出現而改判準），改成兩個真的會改變行為的植入。'
colors:
  primary: "#1976D2"
  secondary: "#7E70FE"
  tertiary: "#7A0099"
  neutral: "#A0A0A0"
  background: "#202020"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  surface: "#303030"
  surfaceLift: "#282C34"
  border: "#D6D6D6"
  onPrimary: "#FFFFFF"
  onSecondary: "#1A1A1A"
  heading: "#FFFFFF"
  muted: "#A0A0A0"
  link: "#90CAF9"
  linkHover: "#A79CFF"
  linkVisited: "#90CAF9"
  focus: "#A79CFF"
  accent: "#7E70FE"
  accentInk: "#A79CFF"
  inkOnAccent: "#1A1A1A"
  btnSecondary: "#404040"
  onBtnSecondary: "#D0D0D0"
  footer: "#090909"
  markBg: "#7A0099"
  onMark: "#FFFFFF"
typography:
  h1:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.75
  h2:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.75
  h3:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.75
  p:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
  a:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
  li:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: '"Helvetica Neue", Arial, "Hiragino Sans", "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.75
rounded:
  none: 0px
  base: 4px
  m: 6px
spacing:
  3xs: 3px
  2xs: 4px
  xs: 6px
  s: 8px
  m: 12px
  l: 16px
  xl: 32px
  2xl: 48px
components:
  button:
    backgroundColor: "{colors.btnSecondary}"
    textColor: "{colors.onBtnSecondary}"
    rounded: "{rounded.base}"
    padding: 6px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 6px
    typography: "{typography.button}"
  button-accent:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.inkOnAccent}"
    rounded: "{rounded.base}"
    padding: 6px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 0px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 6px
  tag:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.inkOnAccent}"
    rounded: "{rounded.base}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# CJK Measure

## Overview

> **斷行的位置不是作者排的，是瀏覽器用語言知識算的。**

拆解自 [ics.media](https://api.example.com/)（ICS MEDIA），擷取 2026-10-05。
風格分類 `cjk-line-breaking` —— 新增的第 27 類，第 1 份（1/2）。

完整的選站理由、驗證數據與「不照抄原站的地方」寫在
[`bundles/cjk-measure/README.md`](../../bundles/cjk-measure/README.md)。
這一份只列 token 與特徵 CSS。

## 特徵 CSS

### 🔴 核心：三行基底 ＋ 依語言分派

這是整份 bundle 的主張，其餘都是讓它有作用的腳手架。

```css
.cm-root {
  line-break: strict;
  word-break: normal;
  overflow-wrap: anywhere;
}
.cm-root:lang(ja) {
  line-height: 1.75;
  font-feature-settings: "palt";
}
.cm-phrase:lang(ja) {
  word-break: auto-phrase;
}
.cm-root:lang(en) :is(h1, h2, h3, h4, h5, h6, p) {
  text-wrap: pretty;
}
.cm-article:lang(ja) {
  line-height: 2;
}
.cm-article:lang(ja) :is(h3, h4, h5) {
  font-variant-east-asian: proportional-width;
  letter-spacing: 0.025em;
}
```

🔴 **前提是 HTML 要有 `lang` 屬性。** 沒有 `lang` 這整節靜默失效，
而且畫面不壞、不報錯 —— 只是斷行變回 UA 預設。

### 按鈕與互動

實測 `signature.interactionStates` 有 21 條，`transitions` 含
`color, background-color, border-color, box-shadow | 0.15s ×4 | ease-in-out ×4`
與 `all | 0.2s | ease`；signature.notes 寫「hover/active 有位移或縮放（實體按壓感）」。

```css
.cm-btn, [data-comp="button"] {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 12px;
  /* 🔴 實測原站按鈕 border 是 `1px solid rgb(126, 112, 254)`（主要）
     與 `1px solid rgba(0, 0, 0, 0)`（次要）—— 邊框寬度一律 1px，
     差別在顏色。次要按鈕用透明邊框是為了讓兩種按鈕**尺寸一致**。
     ⚠ 預設值不可寫 transparent：那會讓「刻意用透明對齊尺寸」
       與「忘了寫邊框」在 computed 上長得一模一樣。
       bundle 裡用的是 var(--cm-border)，這裡展開成實值給探針頁。 */
  border: 1px solid #D6D6D6;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 400;
  background: #404040;
  color: #D0D0D0;
  transition: all 0.2s ease;
}
.cm-btn-primary, [data-comp="button-primary"] {
  background: #1976D2;
  color: #FFFFFF;
  border: 1px solid #1976D2;
}
.cm-btn-accent {
  background: #7E70FE;
  color: #1A1A1A;
  border: 1px solid #7E70FE;
}
.cm-card, [data-comp="card"] {
  /* 🔴 刻意零塗裝 —— 但邊框要寫 0 讓它是「明確的決定」而不是「沒寫」*/
  border: 0 solid transparent;
  box-shadow: none;
  background: transparent;
}
.cm-panel, [data-comp="panel"] {
  background: #303030;
  border: 1px solid #D6D6D6;
  border-radius: 6px;
  padding: 16px;
}
.cm-input, [data-comp="input"] {
  background: #303030;
  color: #D0D0D0;
  border: 1px solid #D6D6D6;
  border-radius: 4px;
  padding: 6px 12px;
}
.cm-btn:hover, [data-comp="button"]:hover {
  filter: brightness(1.12);
  transform: translateY(-1px);
}
.cm-btn:active, [data-comp="button"]:active {
  transform: translateY(0);
  filter: brightness(0.95);
}
.cm-btn:focus-visible, [data-comp="button"]:focus-visible {
  outline: 2px solid #A79CFF;
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .cm-btn, [data-comp="button"] { transition: none; }
  .cm-btn:hover, .cm-btn:active,
  [data-comp="button"]:hover, [data-comp="button"]:active { transform: none; }
}
```

⚠ **選擇器要雙寫 `.cm-xxx, [data-comp="xxx"]`** ——
`verify.mjs` 的探針頁用通用 class（`.btn` / `.card` / `.panel`）取樣，
只寫自家前綴的話特徵 CSS **寫了但量不到**，報「選擇器可能對不上」。
初稿我只寫 `.cm-btn`，那個紅燈是對的。

🔴 **焦點環用 `outline` 不用 `box-shadow`** ——
後者在 `forced-colors: active` 下會被整個移除，`outline` 不會。

⚠ **位移量 1px 是加法**：原站 signature 只說「有位移或縮放」沒給數字，
取最小可感知的 1px。

### ripple

實測 signature 寫「原站有 1 組自訂 CSS 動畫（ripple）—— 可完整複製」。

```css
@keyframes cm-ripple {
  from { transform: scale(0); opacity: 0.4; }
  to   { transform: scale(2.5); opacity: 0; }
}
.cm-btn-ripple { position: relative; overflow: hidden; }
.cm-btn-ripple::after {
  content: "";
  position: absolute;
  inset-block-start: 50%;
  inset-inline-start: 50%;
  inline-size: 100%;
  aspect-ratio: 1;
  translate: -50% -50%;
  border-radius: 50%;
  background: currentColor;
  opacity: 0;
  pointer-events: none;
}
.cm-btn-ripple:active::after { animation: cm-ripple 0.45s ease-out; }
@media (prefers-reduced-motion: reduce) {
  .cm-btn-ripple:active::after { animation: none; }
}
```

### 卡片：刻意零塗裝

```css
.cm-card {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.cm-card-thumb {
  aspect-ratio: 16 / 9;
  inline-size: 100%;
  object-fit: cover;
  border-radius: 4px;
}
.cm-card-title {
  font-size: 16px;
  font-weight: 700;
  line-height: 1.75;
  word-break: auto-phrase;
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  overflow: hidden;
  min-inline-size: 0;
}
```

實測 74 個 `.entry` 的 `background` 全是 `rgba(0,0,0,0)`、
`border` 全是 `0px`、`box-shadow` 全是 `none`。
**不要補陰影** —— 層次來自縮圖、間距與字級對比。

### 程式碼區塊：明確關掉斷行規則

```css
.cm-code {
  background: #282C34;
  border-radius: 4px;
  padding: 12px;
  font-family: ui-monospace, "SF Mono", Menlo, Consolas, monospace;
  font-size: 14px;
  overflow-x: auto;
  word-break: normal;
  overflow-wrap: normal;
  line-break: auto;
}
```

`auto-phrase` 會對英數做詞組判斷，把 `getComputedStyle` 斷成兩段 ——
讀起來像兩個不同的識別字。

### 分段控件：相連的圓角

```css
.cm-segment { display: inline-flex; }
.cm-segment > .cm-btn { border-radius: 0; }
.cm-segment > .cm-btn:first-child {
  border-start-start-radius: 4px;
  border-end-start-radius: 4px;
}
.cm-segment > .cm-btn:last-child {
  border-start-end-radius: 4px;
  border-end-end-radius: 4px;
}
```

實測原站的「新着／人気」是 `border-radius: 4px 0 0 4px` 與 `0 4px 4px 0`
兩顆併成一個控件 —— 這個細節在 `normRadius` 攤平成單值時很容易丟掉。

### 螢光筆標記

```css
.cm-mark {
  background: #7A0099;
  color: #FFFFFF;
  padding-inline: 0.15em;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
```

日文網頁常見的「マーカー」手法。`box-decoration-break: clone` 不寫的話
標記跨行時第二行的左緣會缺一塊 —— **底色要跟著斷行走**。

### 漸進增強（不是識別度）

```css
@supports (text-spacing-trim: trim-start) {
  .cm-root:lang(ja) { text-spacing-trim: trim-start; }
}
@supports (text-autospace: normal) {
  .cm-root:lang(ja) { text-autospace: normal; }
}
```

🔴 實測原站這兩個屬性**只有 `normal`**（預設值，依 G-20 不算用了它），
所以不寫成識別度。

### forced-colors

```css
@media (forced-colors: active) {
  .cm-mark {
    background: Mark;
    color: MarkText;
    text-decoration: underline;
  }
  .cm-btn { border: 1px solid ButtonBorder; }
}
```

本 bundle 的識別度完全不依賴顏色（它依賴斷行位置），
所以高對比模式下主張自動保留。唯一要處理的是螢光筆標記 ——
它靠底色傳達語意，顏色被接管後改用底線。

## ✗ 不要做的事

- ❌ 給卡片補陰影或邊框 —— 實測 74 個卡片塗裝全為零，那是刻意的
- ❌ 內嵌字型 —— 主張是「換字型後要自己對」，釘死字型等於主張消失
- ❌ 把 `auto-phrase` 套在程式碼或英數識別字上
- ❌ 忘記 `lang` 屬性 —— 整套規則會靜默失效
- ❌ 把 `text-wrap: pretty` 也給日文 —— 日文每個字都能斷，本來不會出現孤字
- ❌ 用 `em` 當行寬 —— 日文在意「一行幾個字」，用 `ch`
- ❌ 用 `#7E70FE` 配白字（實算 3.73）或配 `#202020`（實算 4.37）——
  要配深色文字就用 `#1A1A1A`（4.67）
