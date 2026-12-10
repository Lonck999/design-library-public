---
version: alpha
name: Fourfold Page
description: 全站只有一張具名格線的版面語言。四個具名區間巢狀相套（full ⊃ content ⊃ wide ⊃ page），元件不決定自己多寬、只宣告自己排在哪兩條線之間。實測原站整站只有一個會動到格線的斷點（38rem），而它只重新定義欄寬，沒有任何一個元件的落位規則被包在 media query 裡；窄視窗時四個具名區間疊在同一個位置，所以宣告 wide 的區塊在手機上自動與內文同寬。間距系統只有一個自由變數 --gutter .75rem，其餘八個 token 全是它的倍數或分數；根字級本身是 calc(1.25em + .5vw)，所以整套排版隨視窗一起縮放。色彩是兩個彼此對等的彩色（#94CBDE 與 #DE94B9，色相差 135° 但飽和度與明度完全相同），冷色標可點、暖色標值得看，沒有主色次色之分。標題無襯線、內文襯線——與多數網站相反，這是它讀起來像文章而非產品官網的原因。整站零投影，層次只靠光暈與內描邊。
themeReinterpretation: false
excludeColors: "#FFFFFF"
excludeColorsWhy: "#FFFFFF 在 backgrounds 統計裡權重最高（166896），但實測它來自頁面上的客戶 logo SVG 與 lite-youtube 播放器縮圖底，不是版面底色。原站 html 的 effectiveBackground 實測為 #0B0D0E（深色模式）/#F1F3F4（淺色模式），兩者皆非白。把 #FFFFFF 當成頁面底會讓整組對比計算的基準錯掉——那正是 G-7（第三方/嵌入元件的樣式冒充設計系統特徵）的形狀。⚠ 本 bundle 仍保留 --bg-raised: #FFFFFF 作為淺色模式的卡片浮起底，那是元件層的用途，與頁面底色是兩回事。"
colors:
  primary: "#94CBDE"
  secondary: "#DE94B9"
  neutral: "#73868C"
  background: "#0B0D0E"
  text: "#F1F3F4"
  ink: "#F1F3F4"
  surface: "#172429"
  border: "#73868C"
  onPrimary: "#0B0D0E"
  onSecondary: "#0B0D0E"
  bgPage: "#0B0D0E"
  bgRaised: "#172429"
  bgSunken: "#15252B"
  action: "#94CBDE"
  accent: "#DE94B9"
  link: "#94CBDE"
  focus: "#94CBDE"
  actionLight: "#2C758E"
  accentLight: "#BD3A7C"
  bgLight: "#F1F3F4"
  textLight: "#0B0D0E"
typography:
  h1:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 62px
    fontWeight: 700
    lineHeight: 1.1
  h2:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 41.2px
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 27.2px
    fontWeight: 700
    lineHeight: 1.4
  h4:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 29.92px
    fontWeight: 700
    lineHeight: 1.4
  p:
    fontFamily: "Baskerville, Palatino, Cambria, Georgia, serif"
    fontSize: 21.76px
    fontWeight: 400
    lineHeight: 1.4
  body:
    fontFamily: "Baskerville, Palatino, Cambria, Georgia, serif"
    fontSize: 27.2px
    fontWeight: 400
    lineHeight: 1.4
  a:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 27.2px
    fontWeight: 700
    lineHeight: 1.4
  blockquote:
    fontFamily: "Baskerville, Palatino, Cambria, Georgia, serif"
    fontSize: 27.2px
    fontWeight: 400
    lineHeight: 1.4
  li:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 21.76px
    fontWeight: 400
    lineHeight: 1.4
  button:
    fontFamily: "\"Helvetica Neue\", Helvetica, Arial, system-ui, sans-serif"
    fontSize: 21.76px
    fontWeight: 400
spacing:
  xxs: 2.55px
  xs: 5.1px
  sm: 10.2px
  md: 15.3px
  lg: 20.4px
  xl: 30.6px
  xxl: 40.8px
  xxxl: 61.2px
rounded:
  none: 0px
  sm: 3.33px
  md: 5.1px
components:
  button:
    backgroundColor: "#DE94B9"
    textColor: "#0B0D0E"
    rounded: 5.1px
    padding: 10.2px 30.6px
  card:
    backgroundColor: "#172429"
    textColor: "#F1F3F4"
    rounded: 5.1px
    padding: 20.4px
  input:
    backgroundColor: "#172429"
    textColor: "#F1F3F4"
    rounded: 5.1px
    padding: 10.2px 20.4px
  dropdown:
    backgroundColor: "#172429"
    textColor: "#F1F3F4"
    rounded: 0px
    padding: 0px
---

# Fourfold Page

拆解自 [oddbird.net](https://api.example.com/)。擷取日 2026-09-13。
風格分類 `grid-composed`。

---

## 🔴 先讀這段：YAML 是深色基準，bundle 的 `:root` 是淺色

這不是矛盾，是兩個問題的答案：

| | 回答的問題 | 值 |
|---|---|---|
| **YAML front matter** | 「capture 抓到的那個原站長什麼樣？」 | **深色**（`#0B0D0E` / `#F1F3F4`）|
| **bundle 的 `:root`** | 「使用者第一次打開頁面該看到什麼？」 | **淺色**（`#F1F3F4` / `#0B0D0E`）|

capture 抓到深色，是因為無頭 Chrome 的 `prefers-color-scheme` 預設為深色。
那是原站**真實存在**的一個主題，所以 YAML 照實記錄它 —— `verify.mjs` 才有
對得上的基準可比。

但 bundle 的 `:root`（沒有任何 `data-theme` 時）是**使用者第一次打開、
localStorage 空的**那個狀態。那個狀態必須自己是對的，不能靠覆蓋值補。

⚠ 這條來自 `KNOWN-ISSUES.md` 2026-09-10：`audit-render.mjs` 曾經
**從不稽核 default 輪**，於是 `kelly-block` 有 bug 的 `:root` 預設值
從頭到尾沒被執行過，對比只有 1.3，工具卻回報 `lowContrast: none`。

所以這裡三種狀態**各自**都通過對比檢查：

```css
/* ✗ 這段只是示意三個狀態的關係，不是可用的 CSS（真正的定義在 tokens/colors.css）*/
:root                               { /* 淺色，AA 全數達標 */ }
[data-theme="dark"]                 { /* 深色，AAA 全數達標 */ }
@media (prefers-color-scheme: dark) { /* 跟隨系統 */ }
```

`themeReinterpretation` 刻意寫 `false` —— 這個 bundle **沒有**換掉原站的主題方向，
兩個模式都是原站真的有的。（那個欄位是留給「原站淺色但 bundle 做深色」
這種刻意反向的情況，寫在這裡會變成消音器。）

---

## 這個系統的一句話

**元件不決定自己多寬，只宣告自己排在哪兩條線之間。**

```
full  ⊃  content  ⊃  wide  ⊃  page
```

---

## 為什麼它跟「又一個 12 欄網格」不同

多數網站：

```css
/* ✗ 反例：這是本系統刻意避開的寫法，不要複製 */
.hero    { grid-column: 1 / 13; }
@media (min-width: 768px) { .hero { grid-column: 2 / 12; } }
.sidebar { grid-column: 9 / 13; }
@media (min-width: 768px) { .sidebar { grid-column: 1 / 13; } }
```

每個元件都要知道「現在有幾欄」，而**每個斷點都要重寫一次**。

這套系統：

```css
.hero    { --column: wide; }
.sidebar { --column: page; }
```

沒有數字，沒有 media query。

🔴 **實測：原站整份 CSS 只有一處會動到格線** ——
`@media (min-width: 38rem)` 裡重新定義 `--page-columns`，
**沒有任何一個元件的落位規則被包在 media query 裡**。

窄視窗時四個具名區間**疊在同一個位置**：

```
[full-start] margin [content-start wide-start page-start]
                    minmax(0, --page)
                    [page-end wide-end content-end] margin [full-end]
```

寬視窗時攤開成四層：

```
[full-start] margin [content-start] 1fr [wide-start] extra
             [page-start] minmax(min-page-column, page) [page-end]
             extra [wide-end] 1fr [content-end] margin [full-end]
```

所以在手機上，宣告 `wide` 的區塊自動跟內文一樣寬 ——
不是因為有人寫了規則，而是因為 `wide-start` 這條線**恰好就在** `page-start` 的位置。

---

## 間距：一個自由變數推出全部

原站 `html{}` 實測，八個 token 全是 `--gutter: .75rem` 的倍數或分數：

```
quarter-shim = gutter/8     half-shim = gutter/4
shim         = gutter/2     shim-plus = gutter*0.75
gutter-plus  = gutter*1.5   double    = gutter*2
triple       = gutter*3     spacer    = double + 3vw
```

### ⚠ 不要照 `draft.json` 的 px 尺標寫

`draft.json` 報「間距基數 5px，信心 0.7，尺標 `[2, 2.55, 5.1, 10.2, 12.59, 20.4, …]`」，
讀起來像「這個站沒有設計系統」。

實際上根字級在 1440px 視窗是 `calc(1.25em + .5vw)` = **27.2px**，
把 rem 關係式換算成 px 之後**完全對得上**：

| token | 關係式 | 算出來 | draft 量到 |
|---|---|---|---|
| quarter-shim | gutter/8 | 2.55 | 2.55 ✓ |
| half-shim | gutter/4 | 5.1 | 5.1 ✓ |
| shim | gutter/2 | 10.2 | 10.2 ✓ |
| gutter | .75rem | 20.4 | 20.4 ✓ |
| double-gutter | gutter*2 | 40.8 | 40.8 ✓ |

那個「信心 0.7」是浮點雜訊把 GCD 拉低造成的，不是設計不規則。
見 `KNOWN-ISSUES.md` 2026-09-10「extract.mjs 的間距基數對 rem-based 系統必然失準」。

🔴 **本 bundle 的 CSS 照 rem 關係式寫，不照 px 尺標寫。**
YAML 裡的 px 值只是為了讓 `verify.mjs` 有東西可比，
是「1440px 視窗下的切片」，不是設計意圖。

---

## 排版

字級全是 rem，而**根字級本身會動**：

```css
:root {
  --root: calc(1.25em + 0.5vw);
  --h1:   calc(1.75rem + 1vw);   /* 自己再加一層 vw，放大得比內文快 */
  --h2:   calc(1.25rem + 0.5vw);
  --h3:   1.25rem;               /* 從這裡開始是固定倍數 */
}
```

⚠ 所以 YAML 裡的 `62px` / `41.2px` 只在 1440px 視窗下成立。
**不要把它們當固定值抄進專案**，那會殺掉整個流體行為。

### 🔴 標題無襯線、內文襯線 —— 這是反過來的

實測 count：襯線 104 次（內文、引言、body）、無襯線 49 次（h1-h4、按鈕、導覽）。

多數網站是標題襯線、內文無襯線。這個系統相反，
而那正是它讀起來像「有人寫的文章」而不是「產品官網」的原因。

---

## 色彩：兩個對等的彩色，沒有主色

實測 HSL：

```
#94CBDE = H195 / S52.9 / L72.5
#DE94B9 = H330 / S52.9 / L72.5
```

**色相差 135°，但飽和度與明度完全相同。**

那不是巧合。原站用冷色（`--action`）標「可以點」，
用暖色（`--accent` / `--highlight`）標「這裡值得看」——
**角色分離，而不是層級高低**。所以本 bundle 不設 primary/secondary 語意，
只設 `--action` / `--accent`。

### 淺色模式的兩個彩色是推導值，不是實測值

原站是深底優先的設計，那兩個色在淺底上對比只有 **1.59 / 2.09**，完全不可讀。

| token | 值 | 對底色對比 | 來源 |
|---|---|---|---|
| `--action`（深） | `#94CBDE` | 11.0 ✓AAA | **原站實測** |
| `--accent`（深） | `#DE94B9` | 8.39 ✓AAA | **原站實測** |
| `--action`（淺） | `#2C758E` | 4.67 ✓AA | **本 bundle 推導**（保持 H195/S52.9，只降 L） |
| `--accent`（淺） | `#BD3A7C` | 4.65 ✓AA | **本 bundle 推導**（保持 H330/S52.9，只降 L） |

🔴 **不偷改原站數字，也不交付不合格的元件。** 兩組都標明來源。

---

## ⚠ 按鈕 token 不是從 capture 的按鈕樣本來的

`sampleHealth` 報「9 個按鈕」，通過門檻。但逐筆看之後：

```
[a] 'Mozilla: Mozilla Developer Channel'  borderRadius: svg-shape
[a] 'Salesforce.org: MetaDeploy'          borderRadius: svg-shape
[a] 'Django' / 'W3C CSS Working Group' …  borderRadius: svg-shape
[button] 'Send'                           ← 只有這一個是真按鈕
```

**8 個是客戶 logo 的 SVG 連結。** extract 抽到的「按鈕底色 `#94CBDE`」
其實是那些 logo 的填色，`draft.json` 的警告「8 個按鈕文字對比低於 AA」
也是在講 logo，不是在講按鈕。

→ 本 bundle 的按鈕一律從原站 `styles.css` 的第一方 `[data-btn]` 規則讀。

🔴 這是 **G-7** 的又一個實例：那 8 個樣本內部完全自洽、對比也算得出來，
**它們只是不是按鈕**。來源污染在下游驗不出來。

（已確認乾淨的部分：`thirdPartyExcluded` 為空、無 `mkto`/`onetrust`/`intercom`
類別名、`page.html` 裡無任何帶連字號的自訂標籤 → 不是 Web Components 站。）

---

## Do's and Don'ts

✅ **Do**
- 用 `--column: page | wide | content | full` 決定落位
- 滿版底色時，內部再開一次 `.ff-page-grid` 讓內容回到內文欄
- 新增間距時從 `--gutter` 推導，不要寫新的 px 值
- 連結的 hover 保持「底線變粗」而不是變色

❌ **Don't**
- **不要寫 `grid-column: 3 / 7`。** 一旦出現數字，這套系統就退化成普通 12 欄網格，
  跨頁對齊保證會漂掉（`Block()` 元件刻意不接受數字 column）
- **不要為了改版面加 media query。** 要改就改 `--page-columns` 的欄寬，
  不要改元件的落位規則
- 不要把 `--action` 與 `--accent` 當成主色／次色
- 不要在淺色模式沿用 `#94CBDE` / `#DE94B9`（對比 1.59 / 2.09）

---

## 特徵 CSS

schema 裝不下、但決定識別度的東西。可直接複製。

### 0. 先定義這一組變數（複製時不可省略）

```css
/* 🔴 下面每一段特徵 CSS 都依賴這組變數。
   ⚠ 它們**必須先被定義**，否則 `box-shadow: … var(--shadow)` 這類宣告
     會因為 var() 解析不到而整條失效 —— CSS 對未定義變數是
     **靜默忽略**，不報錯、不 fallback、不進 console。
     症狀是「CSS 明明寫了卻完全沒作用」，而且看不出原因。

   每個值都帶 fallback，所以這段貼到任何專案都能獨立運作；
   若專案已有 --color-* 命名的 token，它會自動接上去。 */
:root {
  --accent:       var(--color-accent, #DE94B9);
  --action:       var(--color-action, #94CBDE);
  --active:       var(--accent);
  --border:       var(--color-border, #73868C);
  --shadow:       var(--color-shadow, rgba(241, 243, 244, 0.4));
  --gutter:       0.75rem;
  --shim:         calc(var(--gutter) / 2);
  --quarter-shim: calc(var(--gutter) / 8);
  --half-shim:    calc(var(--gutter) / 4);
  --gutter-plus:  calc(var(--gutter) * 1.5);
  --double-gutter: calc(var(--gutter) * 2);
  --radius:       var(--half-shim);
  --small:        0.8rem;
  --text:         var(--color-text, #F1F3F4);
  --on-accent:    var(--color-onSecondary, #0B0D0E);
}
```

### 1. 全站唯一的具名格線

```css
:root {
  --gutter: 0.75rem;
  --shim: calc(var(--gutter) / 2);
  --quarter-shim: calc(var(--gutter) / 8);
  --double-gutter: calc(var(--gutter) * 2);
  --page-margin: calc(var(--quarter-shim) + 4vw);
  --spacer: calc(var(--double-gutter) + 3vw);

  --min-page-column: 22rem;
  --page: 30rem;
  --wide-page: 38rem;
  --extra: calc((var(--wide-page) - var(--page)) / 2);

  /* 窄視窗：四個具名區間疊在同一個位置 */
  --page-columns:
    [full-start] var(--page-margin)
    [content-start wide-start page-start] minmax(0, var(--page))
    [page-end wide-end content-end] var(--page-margin)
    [full-end];
}

/* 🔴 全站唯一會動到格線的斷點，而它只改欄寬 */
@media (min-width: 38rem) {
  :root {
    --page-columns:
      [full-start] var(--page-margin)
      [content-start] minmax(0, 1fr)
      [wide-start] minmax(0, var(--extra))
      [page-start] minmax(var(--min-page-column), var(--page))
      [page-end] minmax(0, var(--extra))
      [wide-end] minmax(0, 1fr)
      [content-end] var(--page-margin)
      [full-end];
  }
}

.ff-page-grid { display: grid; grid-template-columns: var(--page-columns); }
.ff-page-grid > * { grid-column: var(--column, page); }
```

### 2. subgrid 巢狀對齊

```css
.ff-subgrid {
  display: grid;
  grid-template-columns: inherit;   /* 舊瀏覽器降級 */
  grid-template-columns: subgrid;
  grid-column: var(--column, page);
}
```

### 3. 轉場常數（回彈曲線）

```css
:root {
  --fast: 150ms; --mid: 300ms; --slow: 3000ms;
  --move: transform 300ms cubic-bezier(0.175, 0.885, 0.32, 1.275);
  --pop:  box-shadow 150ms cubic-bezier(0.68, -0.55, 0.265, 1.55);
  --underline: text-decoration-thickness 150ms ease-out;
}
```

🔴 `--pop` 的 `-0.55` 讓陰影先縮進去再彈出來。多數系統的 hover 是線性放大，
這裡是「彈一下」。

### 4. 連結 hover：底線變粗，不是變色

```css
a {
  color: var(--action);
  text-decoration-thickness: 1px;
  text-underline-offset: 0.15em;
  transition: text-decoration-thickness 150ms ease-out, color 150ms ease-out;
}
a:hover, a:focus-visible { color: var(--active); text-decoration-thickness: 3px; }
```

### 5. 斜切角（綁間距系統）

```css
:root {
  --clip-angle: var(--double-gutter);
  --clip-space: calc(var(--clip-angle) + var(--gutter));
  --clip-left:  polygon(var(--clip-angle) 0, 100% 0, 100% 100%, 0 100%);
  --clip-right: polygon(0 0, 100% 0, calc(100% - var(--clip-angle)) 100%, 0 100%);
}
.ff-clip-left  { clip-path: var(--clip-left);  padding-inline-start: var(--clip-space); }
```

### 6. 零投影：只有光暈與內描邊

實測 `signature.shadows` 只有兩個，**都不是投影**：
`rgba(238,244,246,0.4) 0 0 2.55px`（淺色光暈）與
`rgb(222,148,185) 0 0 0 2.55px inset`（內描邊）。

🔴 整站沒有一個往下投的黑影 —— 深底上黑影根本看不見。

```css
/* 光暈：卡片、面板浮起的唯一手法 */
.ff-glow, .ff-card, [data-comp="card"], .panel, [data-comp="panel"] {
  box-shadow: 0 0 var(--quarter-shim) var(--shadow);
}

/* 內描邊：強調用。實測原站是 accent 色的 2.55px inset */
.ff-ring, .ff-glow-in, .input, [data-comp="input"] {
  box-shadow: 0 0 0 var(--quarter-shim) var(--accent) inset;
}
```

⚠ 這裡寫成雙選擇器（`.ff-card` ＋ `[data-comp="card"]`）是 README
「寫特徵 CSS 時的選擇器約定」要求的 —— 探針頁的元素同時帶 class 與
`data-comp`，只寫自家 class 的話 `verify.mjs` 驗不到，會報
「有寫但沒生效」。

🔴 **這不是為了讓測試變綠而改設計。** 光暈與內描邊本來就套在
bundle 的卡片與輸入框上（見 `components/components.css` 的
`.ff-card:hover` 與 `.ff-field__input:focus`），這裡只是把同一組規則
用探針頁認得的選擇器再寫一次。

### 6b. 元件邊框

```css
/* 一般元件：極細邊框 + accent 焦點 */
.ff-field__input, .input, [data-comp="input"] {
  border: thin solid var(--border);
}

/* 🔴 下拉面板是整個系統唯一用粗實框的元件 —— 3px 實色 + 直角 + 零內距。
   實測自 probe-interactive：background #172429 / border 3px solid #DE94B9。
   其餘元件全走光暈，所以這個對比非常強烈，是刻意的視覺焦點。 */
.ff-dropdown, [data-comp="dropdown"], .dialogue, [data-comp="dialogue"] {
  border: 3px solid var(--accent);
  border-radius: 0;
  padding: 0;
}
```

### 7. 允許元素歪掉

```css
.ff-rotate    { transform: rotate(var(--rotate, -3deg)); }
.ff-rotate-lg { --rotate: -6deg; }
```

實測 `[data-block~="rotate"] { --rotate: -6deg }`。配上斜切角，
整體有種「手工貼上去」的感覺 —— 那是刻意的，因為它抵銷了嚴謹格線的冷硬感。

### 8. 卡片內部也是具名格線

```css
.ff-card {
  display: grid;
  grid-template:
    [post-start type-start] auto [type-end] 1fr [post-end]
    / [post-start] 1fr [type-start] auto [type-end post-end];
}
.ff-card__flag { grid-area: type; place-self: start end; }
```

角落標籤用 `grid-area: type` 落位，不靠 `position: absolute`。

### 9. 按鈕：屬性值疊加，不是 class

```css
[data-btn] {
  --btn-bg: var(--accent);
  --btn-text: var(--on-accent);
  --btn-padding: var(--shim) var(--gutter-plus);
  padding: var(--btn-padding);
  background: var(--btn-bg);
  color: var(--btn-text);
  border: thin solid var(--btn-border, var(--btn-bg));
}
[data-btn~="small"]   { --btn-padding: var(--shim) var(--gutter); font-size: var(--small); }
[data-btn~="outline"] { --btn-bg: transparent; --btn-border: var(--border); --btn-text: var(--text); }
```

`data-btn="outline small"` 一次疊兩個修飾子，每個只覆蓋自己那幾個 `--btn-*`，
不重寫版面。

### 10. 焦點：虛線描邊

```css
:where(a, button, [data-btn], input, select, textarea, summary):focus-visible {
  outline: medium dotted var(--action);
  outline-offset: var(--quarter-shim);
}
```

虛線在深底上比實線好認 —— 實色描邊會跟邊框混淆。這是原站的選擇，不是預設值。
