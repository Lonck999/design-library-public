# Void Mark

> 一條線、一個意思：**這個值／這個選項現在不成立**。舊價格被取代、規格售完 —— 畫同一條刪除線，只差多淡；線給眼睛，意思另寫成看不見的文字給所有人。

拆解自 [theme-dawn-demo.myshopify.com](https://api.example.com/)（Shopify 官方主題 Dawn 的示範店，擷取 2026-12-06，淺色＋Dawn 的 color scheme 區塊）。風格分類 **`strike-voided`** —— **新分類第 1 份（1/2）**。capture／system slug `dawn-strike`，設計說明在 `systems/dawn-strike/DESIGN.md`。

## 一條規則、兩種作廢

```css
/* tokens/void.css —— 全 bundle 唯一宣告 line-through 的地方 */
:root {
  --vm-void-line: max(1px, .075em);
  --vm-void-superseded-alpha: .75;   /* 原站舊價 */
  --vm-void-unavailable-alpha: .6;   /* 原站售完 pill */
}
.vm-scheme-accent-2 { --vm-void-unavailable-alpha: .85; }   /* 中明度底 */
.vm-scheme-inverse  { --vm-void-unavailable-alpha: .7; }    /* 已選取＝白底配 #242833 */

.vm-void {
  color: rgb(var(--vm-void-on, var(--vm-fg)) / var(--vm-void-alpha, var(--vm-void-superseded-alpha)));   /* 讀取端組 */
  text-decoration-line: line-through;
  text-decoration-color: currentColor;
  text-decoration-thickness: var(--vm-void-line);
}
.vm-void--superseded  { --vm-void-alpha: var(--vm-void-superseded-alpha); }
.vm-void--unavailable { --vm-void-alpha: var(--vm-void-unavailable-alpha); }
:checked + .vm-void   { --vm-void-on: var(--vm-bg); }   /* 已選取的 pill：字讀底色 */
```

```html
<!-- 被取代的舊價：前面一定有文字 -->
<span class="vm-vh">Regular price</span><s class="vm-price__was vm-void vm-void--superseded">$395.00 CAD</s>
<span class="vm-vh">Sale price</span><span class="vm-price__now">$320.00 CAD</span>

<!-- 售完的規格：還選得到（不是 disabled 屬性），label 裡一定有文字 -->
<input class="vm-pill-input" type="radio" name="color" id="c1" value="Clay" data-available="false">
<label class="vm-pill vm-void vm-void--unavailable" for="c1">Clay<span class="vm-vh">Variant sold out or unavailable</span></label>
```

| 作廢 | 元素 | 透明度 | 看不見的文字 | 原站 |
|---|---|---|---|---|
| 被取代 | `<s>` | .75 | Regular price | `.price--on-sale .price-item--regular` |
| 售完 | pill `<label>` | .6（accent-2 .85、inverse .7）| Variant sold out or unavailable | `.product-form__input--pill input.disabled + label` |
| 不是作廢 | 「Sold out」按鈕 | —（disabled，opacity .5）| 按鈕自己的字 | `.product-form__submit` |

⚠ **透明度不在根上組好**：`:root { --vm-void-ink: rgb(var(--vm-fg) / .6) }` 會在根上就把 fg 解析成 18 18 18 —— inverse 方案裡的售完字照樣是黑的（負向控制 `root-ink`）。
⚠ **作廢不靠權重贏**：`styles.css` 把 tokens／components 放進 `@layer`，`void.css` 不分層 —— 未分層永遠贏，`.vm-pill-input:checked + .vm-pill`（0,3,0）的字色蓋不掉 `.vm-void`（負向控制 `unlayer`）。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 單一入口（`@layer tokens, components`；void.css 不分層）|
| `tokens/fonts.css` | Assistant 可變字型 latin（OFL，`assets/fonts/assistant/`，取自 Fontsource）|
| `tokens/schemes.css` | Dawn 五個 color scheme 的三元組（逐字）、pill／徽章圓角、框透明度 |
| `tokens/void.css` | ★ 作廢：唯一的 line-through、兩個透明度、方案覆寫、`.vm-vh`、forced-colors |
| `components/site.css` | 頁首、商品卡、徽章、價格、規格 pill、按鈕、表（0 處 line-through、0 個作廢透明度）|
| `components/components.bundle.js` | 規格改變時只換送出鈕的字／disabled、徽章、status 文字；不碰作廢 |
| `examples/ui-kit.html` | 示範頁：商品卡 ×4、商品頁（淺）、同一段 markup 放 inverse 與 accent-2、規則表 |
| `assets/preview-ui-kit.png`、`preview-product.png`、`preview-schemes.png`、`preview-forced-colors.png`、`preview-phone-390.png` | 1280 整頁、商品區、深色／藍色方案、高對比模擬、390 整頁 |

## 驗證

- 主張 `node scripts/_vm-claims-2026-12-06.mjs` **15/15**：原始碼（line-through 只 1 處、元件與 HTML 0 處、沒有先組好的方案色、JS 不碰作廢）；13 個作廢（7 舊價＋6 售完，**集合從資料定義**：`.vm-price s`、`input[data-available="false"]` 的 label —— 不讀 `.vm-void`）有線、線色＝字色、線寬＝max(1px,.075em)；作廢色＝所在方案 fg（已選取讀 bg）× 預期 α（預期值從 Dawn 方案常數算，不讀 void.css）；無障礙名稱含 sold out 6/6、舊價前一個隱藏兄弟＝Regular price 7/7（`<s>` 在 Chrome AX 樹是 `deletion`）；可買的 pill／現價／送出鈕沒有線；**對比 39 次量測、三種選取狀態，最低 4.83**；換選取 ⇒ 送出鈕換字、刪除線數量不變；根上改 `--vm-void-line` 全部跟著變；像素（有線／去線相減，變色的列在字身中段）；390 寬不溢出（跟 390 比）；forced-colors 售完 GrayText＋保留線、已選取 3px Highlight 框（含已選取＋售完）
- 第一輪 4 紅（G-226：先印原始值再判）：V8 門檻是我猜的 ≥6（夾具 5 顆可買 pill）—— 量測錯；**V9 inverse 已選取 4.06** —— bundle 錯，inverse 方案補 `.7`；V16 截圖 clip 沒加 scrollY（KNOWN-ISSUES 11-15 那條）—— 量測錯；**V13 390 寬撐到 586** —— bundle 錯：表格格子裡的 `.vm-vh` 是 absolute、沒有定位祖先，逃出 `overflow-x: auto` 的捲動框，`.vm-scroll` 補 `position: relative`
- 負向控制 `node scripts/_vm-negctl-2026-12-06.mjs` **11/11**（scratch 副本植入、repo 受測檔 md5 前後相同；含 1 個「應該照綠」的對照組 `control-badge-pad`）：`site-strike`、`root-ink`、`unlayer`、`no-accent-alpha`、`no-inverse-alpha`、`fc-underline`（改回原站的底線）、`no-vh`、`js-strikes`、`thick-fixed`、`no-scroll-pos`
  - 實際紅多於預期紅的 4 個都寫了理由（G-233 動作 2）：`site-strike`＋V12（可買 pill 也畫線，刪除線數變多）、`root-ink`＋V9（深色方案作廢字變深灰）、`unlayer`＋V10（已選取規則在 forced-colors 下也蓋掉 GrayText，6 個剩 4 個）、`js-strikes`＋V8（已選取的可買 pill 被畫線）
- `verify.mjs`：色彩 2/2、主色 3/3、排版 5/5、圓角通過、特徵 CSS 4/4（`inkOverride` 理由：原站 body 是 `rgba(18,18,18,.75)`，verify 丟 alpha）
- `verify-fonts` 全過；`check-bundles` 通過；`audit-render` 低對比 0；`design.md lint` 0 errors（9 warnings：未被元件引用的色角色，同前幾份）
- `verify-forced-colors`：按鈕 3/3、焦點 8/8、**卡片 4/12** —— 過的 4 個是圖框（forced-colors 補了 `CanvasText` 框）；另 8 個是 `li.vm-card`（卡片本體照原站沒有框）與 `[class*="card"]` 抓到的 BEM 子元素 `.vm-card__shape`／`.vm-card__info`（KNOWN-ISSUES 11-24 OPEN 同一個選擇器問題）

## 原站沒有、本份加的

- 一條規則（原站兩條各寫死透明度）；透明度是方案 token（原站全站一個 .6；同一個值放在 accent-2 方案上只有 3.69:1 —— 原站示範店沒有把 pill 放在 accent-2 上，這是本份的推演，不是原站的 bug）
- 線寬 token（原站 `auto`）
- 售完 pill 的框維持 .55（原站降到 .1，白底 1.23:1，而這些 pill 仍可操作）
- forced-colors：已選取用框（原站底線被刪除線蓋掉，「已選取＋售完」看不出選了誰）、售完字 GrayText
- cascade layer 讓作廢層不靠權重

## 已知限制

- 已選取 pill 在 forced-colors 下框加粗到 3px，padding 同步減 2px 抵銷，版面不跳；但 `Highlight` 的實際顏色由系統決定
- `.vm-vh` 用 `!important`（跟原站 `.visually-hidden` 同）—— 不要拿它做 skip link（focus 時出不來）
- 售完 pill 的線穿過字、也穿過隱藏文字（看不見，不影響）
- 讀屏軟體念不念 `<s>` 的 deletion 角色沒測；本份不靠它，靠「Regular price」文字
