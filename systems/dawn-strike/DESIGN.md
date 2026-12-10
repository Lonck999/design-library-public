---
version: alpha
name: Void Mark
themeReinterpretation: false
inkOverride: "#4D4D4D"
inkOverrideWhy: "原站 body 的 computed color 是 rgba(18, 18, 18, 0.75)（_ds-orig 量 body／.card-information／.header__menu-item 皆同）；verify 的 origInk 用 parseCssColor 丟掉 alpha 得到 #121212 —— 畫面上不存在的顏色（KNOWN-ISSUES 2026-09-29 OPEN pageInk 丟 alpha 同一件事）。疊在白底的實際墨色是 18×.75＋255×.25 ＝ 77 ⇒ #4D4D4D。標題與價格才是實心 #121212（colors.ink／heading）。"
description: '刪除線是語意：一條線只說「這個值／這個選項現在不成立」。被取代的舊價格（<s>）與售完的規格 pill 共用全 bundle 唯一一條 line-through 規則，只差一個透明度 token；作廢色在讀取端組（rgb(var(--vm-fg) / α)），巢狀深色方案自己換色；透明度是方案的 token（accent-2、inverse 各自拉高）；線寬隨字級（max(1px, .075em)）；意思另寫成看不見的文字；forced-colors 下選取用框、不用底線。原站 Shopify Dawn 示範店：兩條規則各寫一次 line-through、各自寫死 .75／.6，售完 pill 的框降到 .1（1.23:1），forced-colors 下「已選取＋售完」的底線被刪除線蓋掉。'
colors:
  primary: "#121212"
  secondary: "#242833"
  tertiary: "#334FB4"
  neutral: "#F3F3F3"
  background: "#FFFFFF"
  surface: "#F3F3F3"
  text: "#4D4D4D"
  ink: "#121212"
  heading: "#121212"
  muted: "#4D4D4D"
  line: "#E7E7E7"
  focus: "#121212"
  action: "#121212"
  onAction: "#FFFFFF"
  link: "#121212"
  accent: "#334FB4"
  inverse: "#242833"
  onInverse: "#FFFFFF"
typography:
  h1:
    fontFamily: 'Assistant, sans-serif'
    fontSize: 40px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 0.6px
  h2:
    fontFamily: 'Assistant, sans-serif'
    fontSize: 40px
    fontWeight: 400
    lineHeight: 52px
    letterSpacing: 0.6px
  h3:
    fontFamily: 'Assistant, sans-serif'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 16.9px
    letterSpacing: 0.6px
  body:
    fontFamily: 'Assistant, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28.8px
    letterSpacing: 0.6px
  button:
    fontFamily: 'Assistant, sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 1px
spacing:
  xs: 5px
  sm: 10px
  md: 15px
  lg: 20px
  xl: 36px
rounded:
  none: 0px
  pill: 40px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.none}"
    padding: 0px 30px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 0px
  badge:
    backgroundColor: "{colors.inverse}"
    textColor: "{colors.onInverse}"
    rounded: "{rounded.pill}"
    padding: 5px 13px 6px
---

# Void Mark

> **一條線、一個意思：這個值／這個選項現在不成立。** 舊價格被新價格取代、規格售完 —— 兩件事都畫同一條刪除線，只差多淡。線是給眼睛的；意思另寫成看不見的文字，給所有人。

拆解自 [theme-dawn-demo.myshopify.com](https://api.example.com/)（Shopify 官方主題 Dawn 的示範店），擷取 2026-12-06（淺色；`theme-modes.json` dualTheme false —— 深色區塊來自 Dawn 的 color scheme：inverse／accent-1／accent-2）。風格分類 `strike-voided` —— **新分類第 1 份（1/2）**。capture slug `dawn-strike`，bundle `bundles/void-mark/`。

## 為什麼開這個分類、為什麼是它

12-05 `mask-ringed` 2/2 後配額全滿（G-19）。重跑 `scripts/_gap-2026-12-04.sh`，表上還沒開的 🔴：`text-decoration-line: line-through` **bundle 1（verdant-form 一個元件附帶）／capture 124**。capture 原文裡同一條線有兩種意思：

| 意思 | capture 裡的樣子 |
|---|---|
| 被取代的舊值 | ashgrove-focal `compare-price`、bento-count（IKEA）`.listing-price--comparison`、monocle `jetpack-search-results__price-regular` |
| 不能成交的選項 | ashgrove-focal `.bdgr-slots__window.is-full`、`…{ cursor: not-allowed; border-style: dashed; line-through }`、chain-brake disabled |
| （不算）| dropbox 28 全是 `dwg-text-decoration--line-through` utility class，沒有語意 |

選站：`scripts/_lt-curl-2026-12-06.sh`（文字層，16 個電商／定價頁）—— Dawn 首頁 `<s>` 9、visually-hidden 90、sold out 7；gymshark LT 17 但 `<s>` 0、visually-hidden 字樣 39（沒細查）；notion／1password 定價頁 LT 4；其他多數 0 或被擋（⚠ 0 不等於沒有：bombas／patagonia／kickstarter 拿到的 CSS 只有 1～4KB）。Dawn 的 product 頁 curl 回 429（`local_rate_limited`），改用真瀏覽器。
Dawn 是唯一一站**兩種意思都有、兩種都配看不見的文字**的：舊價前面是 `<span class="visually-hidden">Regular price</span>`、售完 pill 裡面是 `<span class="visually-hidden">Variant sold out or unavailable</span>`。

## 原站實測

### 真瀏覽器（`scripts/_ds-live-2026-12-06.mjs`、`_ds-orig-2026-12-06.mjs`，1280×900，淺色）

| 頁 | 畫線的元素（只數自己宣告的，不數繼承）| 字 | 線 |
|---|---|---|---|
| 首頁 | 3 個 `<s class="price-item price-item--regular">`（$395／$430／$315）| 13px、`rgba(18,18,18,.75)`、ls 1px | 色＝字色、粗細 `auto` |
| small-convertible-flex-bag | 舊價 1（16px）＋ 售完 pill 4（Cappuccino 已選取、Clay、Denim、Harvest）| pill 14px、`rgba(18,18,18,.6)`；已選取 `rgba(255,255,255,.6)` 疊 #121212 | 同上 |
| studio-denim | 舊價 1 ＋ pill 2 | 同上 | |
| louise-slide-sandal | 舊價 1 ＋ pill 7 | 同上 | |
| helix-denim | 舊價 1 | | |

- 每一個舊價的前一個兄弟是 `.visually-hidden` 「Regular price」；每一個售完 pill 的 label 裡有 `.visually-hidden` 「Variant sold out or unavailable」
- 售完的 input 是 `class="disabled"`、**不是** `disabled` 屬性 —— 選得到（選了才看到「Sold out」鈕與徽章）
- 正文字色也是 `rgba(18,18,18,.75)` —— 舊價跟周圍文字同色，區別只有字級（13 vs 16）與線
- 售完 pill 的框從 `.55` 降到 `.1`：白底上 **1.23:1**（`.55` 是 4.14:1）。這些 pill 仍可操作，框幾乎看不見
- **forced-colors**：`.product-form__input--pill input:checked + label { text-decoration: underline }`（forced-colors 區塊，原始碼第 100 行）與 `.disabled + label { text-decoration: line-through }`（第 115 行）同權重、後寫的贏 ⇒ 「已選取＋售完」的 Cappuccino 量到 `line-through`、底色被強制成白 ⇒ **看不出選了哪一個**（可買的已選取 pill 量到 `underline`，沒問題）

### 樣式表文字（Dawn 原始碼 github.com/Shopify/dawn main）

```css
/* component-price.css */
.price--on-sale .price-item--regular { text-decoration: line-through; color: rgba(var(--color-foreground), 0.75); font-size: 1.3rem; }
/* component-product-variant-picker.css */
.product-form__input--pill input[type='radio']:disabled + label,
.product-form__input--pill input[type='radio'].disabled + label { border-color: rgba(var(--color-foreground), 0.1); color: rgba(var(--color-foreground), 0.6); text-decoration: line-through; }
```

兩個檔案各寫一次 line-through、各寫死一個透明度；線色、線寬沒宣告。**好的部分照抄**：透明度在讀取端組（`rgba(var(--color-foreground), .75)`），區塊換 color scheme 時作廢字自己換色。

## 本份改了什麼

| | 原站 | void-mark |
|---|---|---|
| 宣告 line-through 的規則 | 2 條（價格、pill 各一）| **1 條**（`tokens/void.css` `.vm-void`）|
| 兩種作廢的差別 | 兩條規則各寫死 .75／.6 | `.vm-void--superseded`／`--unavailable` 只設 `--vm-void-alpha` |
| 透明度 | 全站同一個值 | **方案的 token**：accent-2 售完 .85（.6 白字 3.69:1、已選取 2.90:1）、inverse 售完 .7（已選取白底配 #242833 .6 只有 4.06:1）|
| 線寬 | `auto`（字型決定）| `--vm-void-line: max(1px, .075em)`（13px → 1px、16px → 1.2px）|
| 已選取的售完 pill | 字讀 `--color-background` | 同（`:checked + .vm-void { --vm-void-on: var(--vm-bg) }`）|
| 售完 pill 的框 | .1（1.23:1）| 跟可買的一樣 .55 —— 還能點的東西框不降級 |
| forced-colors 已選取 | `underline`，被 line-through 蓋掉 | **3px Highlight 框**；作廢線不受影響 |
| forced-colors 售完字 | 被拉回 CanvasText（變淡的線索消失）| `GrayText`；舊價維持 CanvasText（還要讀得到）|
| 誰贏 | 權重（後寫的贏）| **cascade layer**：tokens／components 進 layer，`void.css` 不分層 ⇒ `.vm-pill-input:checked + .vm-pill`（0,3,0）的字色蓋不掉 `.vm-void`（0,1,0）|
| 「Sold out」按鈕 | disabled 次要鈕、opacity .5、沒有線 | 同（動作做不了 ≠ 值作廢）|

## 特徵 CSS（探針槽位）

`.btn` 是原站主按鈕（`.button`：#121212 底、白字、15px／ls 1px、0 圓角、min-height 47、padding 0 30；1px 框原站畫在 `::after` 的 `box-shadow: 0 0 0 1px`，探針只量宿主，這裡寫在宿主上）；`.card` 是商品卡圖框（`.card__inner` #F3F3F3、0 圓角）；`.panel` 是「Sold out」徽章（`.badge` inverse #242833、白字、12px、40px 圓角、1px 白 .1 框）；`.input` 是可買的規格 pill（14px、ls 1px、40px 圓角、1px fg .55 框、padding 10 20）；`.figure` 是售完的 pill（同 pill，加作廢）；`.link` 是導覽連結（14px、fg .75）；`.link:hover .icon` 是原站唯一的位移（頁首圖示 `.header__icon:hover .icon { transform: scale(1.07) }`，本份 `.vm-header__icon`）。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; min-height: 47px; padding: 0 30px; border: 0; border-radius: 0; background-color: #121212; color: #FFFFFF; font-family: Assistant, sans-serif; font-size: 15px; font-weight: 400; line-height: 18px; letter-spacing: 1px; box-shadow: 0 0 0 1px #121212; }
.btn:hover, [data-comp="button"]:hover { box-shadow: 0 0 0 2px #121212; }
.card, [data-comp="card"] { padding: 0; border-radius: 0; background-color: #F3F3F3; color: rgba(18, 18, 18, .75); }
.panel, [data-comp="panel"] { padding: 5px 13px 6px; border: 1px solid rgba(255, 255, 255, .1); border-radius: 40px; background-color: #242833; color: #FFFFFF; font-size: 12px; line-height: 1; letter-spacing: 1px; }
.input, [data-comp="input"] { display: inline-block; padding: 10px 20px; border: 1px solid rgba(18, 18, 18, .55); border-radius: 40px; background-color: #FFFFFF; color: #121212; font-size: 14px; line-height: 1; letter-spacing: 1px; }
.figure, [data-comp="figure"] { display: inline-block; padding: 10px 20px; border: 1px solid rgba(18, 18, 18, .55); border-radius: 40px; background-color: #FFFFFF; color: rgba(18, 18, 18, .6); font-size: 14px; line-height: 1; letter-spacing: 1px; text-decoration-line: line-through; text-decoration-thickness: max(1px, .075em); }
.link, [data-comp="link"] { color: rgba(18, 18, 18, .75); font-size: 14px; letter-spacing: .6px; text-decoration: none; }
.link:hover .icon, [data-comp="link"]:hover .icon { transform: scale(1.07); }
```

## 六條紅線

1. **全 bundle 一條 line-through**：只在 `tokens/void.css` 的 `.vm-void`；`components/` 0 處、HTML 0 處 inline、JS 不碰（主張 V1、V2、V4）
2. **作廢色在讀取端組**：任何自訂屬性的值都不准先組好 `rgb(var(--vm-fg) …)` —— var() 在宣告處解析，根上組好會讓深色方案裡的作廢字還是黑的（V3、負向控制 `root-ink`）
3. **透明度是方案的事**：新增方案時，作廢字在「未選取」與「已選取」兩態都要量對比（V9），不夠就在方案上拉高 `--vm-void-unavailable-alpha`，不改 `.vm-void`
4. **意思寫成文字**：每一個舊價前面有「Regular price」、每一個售完 pill 裡有「Variant sold out or unavailable」（V7 量無障礙名稱）
5. **選取不走 text-decoration**：forced-colors 下已選取是框（V10）
6. **作廢不靠權重贏**：元件留在 `@layer components`；不准把 `.vm-void` 搬進 layer、也不准用 !important（負向控制 `unlayer`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<span class="vm-vh">Regular price</span><s class="vm-void vm-void--superseded">$395.00</s>` | `<span style="text-decoration: line-through; opacity: .6">$395.00</span>`（沒有文字、透明度寫死、forced-colors 下跟正文一樣）|
| 售完的 pill：`<input class="vm-pill-input" data-available="false">` ＋ label `vm-void vm-void--unavailable` ＋ 隱藏文字 | 售完就加 `disabled` 屬性（選不到，使用者不知道它存在過）|
| 新方案底色太亮／太暗 ⇒ 方案上設 `--vm-void-unavailable-alpha` | 在元件裡寫 `.vm-scheme-x .vm-pill { color: rgba(…) }` |
| 「Sold out」按鈕：換字＋disabled | 在按鈕上畫刪除線 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 4／線索 2 | 4 個樣本是「Skip to content」、地區選擇「Canada \| CAD」、選單「Shoes」、搜尋（draft.json）| 主按鈕另用 `_ds-orig` 量 product 頁的 `.product-form__submit` 與 `.button--secondary`（15px／ls 1px／47 高）|
| 第三方 | capture 首屏 viewport.png 經 `claude -p` 看：公告列、導覽、hero，無 modal／cookie／聊天機器人 | 乾淨 |
| draft「純中性色、無彩色 accent」| 唯一的彩色是 accent-2 #334FB4（「Sale」徽章）| 收為 `colors.accent`，只用在徽章與示範方案 |
| draft 間距基數 5（信心 0.51）| 原站尺標 5／6／8／10／11／12／15／17／20／36，不是等差 | spacing 只收尺標上的值，不寫「基數」|
| draft「位移／縮放」「11 組動畫」| 公告輪播、選單、購物車抽屜 | 不收（不是本分類的維度）|
| draft h3 13px | `.card__heading` | h3 13px |
| 原站字型 Assistant（Shopify CDN）| OFL 1.1 | 改用 Fontsource 可變字型 latin 子集，授權全文附在 `assets/fonts/assistant/` |
