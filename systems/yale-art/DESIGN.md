---
version: alpha
name: Campus Bulletin
description: 公佈欄式的機構資訊版面：顏色即分類、層級靠大寫與字距、零陰影零圓角、根字級隨大螢幕放大。
colors:
  primary: "#000000"
  secondary: "#0051E8"
  tertiary: "#676767"
  neutral: "#FFFFFF"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  inkMuted: "#676767"
  surface: "#F0F0F0"
  surfaceStrong: "#D9D9D9"
  link: "#0051E8"
  urgent: "#FF1B18"
  urgentText: "#D40D0A"
  notice: "#FEF212"
  border: "#000000"
  borderSubtle: "#D9D9D9"
  invertBg: "#000000"
  invertInk: "#FFFFFF"
typography:
  h1:
    fontFamily: Georgia
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.33
  h2:
    fontFamily: Georgia
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.33
  h3:
    fontFamily: Helvetica Neue
    fontSize: 1.333rem
    fontWeight: 400
    lineHeight: 1.33
  h4:
    fontFamily: Georgia
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.33
  display:
    fontFamily: Helvetica Neue
    fontSize: 5.333rem
    fontWeight: 400
    lineHeight: 1
  body-md:
    fontFamily: Georgia
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.33
  body-sm:
    fontFamily: Helvetica Neue
    fontSize: 0.778rem
    fontWeight: 400
    lineHeight: 1.43
  ui-label:
    fontFamily: Helvetica Neue
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.33
rounded:
  none: 0px
spacing:
  xs: 4.5px
  sm: 9px
  md: 13.5px
  gutter: 14.994px
  lg: 18px
  xl: 24px
  xxl: 32px
  xxxl: 120px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 14.994px
    typography: "{typography.h3}"
  button-hover:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.link}"
  button-primary:
    backgroundColor: "{colors.invertBg}"
    textColor: "{colors.invertInk}"
    rounded: "{rounded.none}"
    padding: 14.994px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 14.994px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  input:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 14.994px
  tag:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 9px
    typography: "{typography.ui-label}"
  dialogue:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 24px
  figure:
    backgroundColor: "{colors.neutral}"
    rounded: "{rounded.none}"
  link:
    textColor: "{colors.link}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.ink}"
---

## Overview

Yale School of Art 的網站是一個**校內公佈欄**，不是一個品牌網站。

它要解決的問題是：一個學院每天有幾十則互不相干的訊息
（展覽、講座、設備維護、選課、天氣、施工改道），
要讓人**掃一眼就知道哪則跟自己有關**。

於是它做了三件多數網站不會做的事：

1. **顏色只用來分類，不用來美化。**
   紅＝緊急、黃＝公告、藍＝連結。三色互斥，不會出現在同一個元件上。
2. **標題不靠字級也不靠粗體建立層級。** 字重全站 400，
   `h1`／`h2`／`h4` 是 18px 襯線全大寫加 0.15em 寬字距（欄位標籤），
   `h3` 是 24px 無襯線（條目標題）——**h3 比 h1 大**。
3. **根字級在大螢幕放大**（1536／1920／2400px → 21／24／27px），
   而不是在小螢幕縮小。資訊密集的版面在大螢幕上才需要放大。

拆解自 https://api.example.com，`capturedAt: 2026-09-10T...`。
這份是 Library 裡 `brutalism` 分類的第二份，與 `brutalist-raw` 互補：

- **Brutalist Raw**（brutalist-web.design 宣言站）＝ 單欄長文、105px 巨大標題、黑白 + 連結藍
- **Campus Bulletin**（Yale 機構實際站）＝ 主欄 65% + 側欄、條目列表、三個分類色

寫長文用前者，做資訊列表用這份。

適用：學校／機構官網、活動列表、社群公告板、內部知識庫首頁、
任何「一則一則的條目」為主的頁面。

**注意**：這是**功能型 brutalism**，不是 neo-brutalism。
沒有粗黑框、沒有硬邊位移陰影、沒有 press-down 互動 ——
它拒絕裝飾本身，不是用裝飾去表演粗糙。
要那一路請看 `bundles/neobrutalism`。

## Colors

🔴 **色票來自原站第一方 CSS 變數，不是面積統計。**

`captures/yale-art/styles.css` 有完整的 8 色語意變數。
capture 的面積統計只抓到 5 色，漏掉 `#FEF212`、`#D9D9D9`、`#676767` ——
它們首屏面積小，但在原站是有名字的系統色（`.bg-yellow`、`.text-gray`）。

> ⚠ **量測沒找到不代表不存在**（G-60）。這是 G-7 的反向應用。

| token | 值 | 原站變數 | 白底對比 |
|---|---|---|---|
| `background` | `#FFFFFF` | `--color-white` | — |
| `ink` | `#000000` | `--color-black` | 21 |
| `surface` | `#F0F0F0` | `--color-gray-light`（面積第 1，126044） | — |
| `surfaceStrong` | `#D9D9D9` | `--color-gray-bg` | — |
| `inkMuted` | `#676767` | `--color-gray` | **5.66 ✓** |
| `link` | `#0051E8` | `--color-blue`（32 個元素） | **6.28 ✓** |
| `urgent` | `#FF1B18` | `--color-red` | 3.87 ✗ |
| `notice` | `#FEF212` | `--color-yellow` | 1.17 ✗ |

🔴 **紅與黃當文字色都不達標 —— 那是用法限制，不是缺陷。**

- 紅底**配黑字** 5.42 ✓（⚠ 紅底白字只有 3.87，直覺想配白字但不行）
- 黃底**配黑字** 17.92 ✓（黃底白字 1.17，完全不可讀）
- 需要紅色文字時用 `urgentText` `#D40D0A`（白底 5.44 ✓）
  —— **這是本 bundle 補的值，原站沒有**，命名帶 `Text` 後綴以資區別

⚠ `inkMuted` 放在 `surface`（`#F0F0F0`）上是 **4.96**，仍過 AA，但別再往更深的底放。

### 沒有深色模式

`probe-theme` 實測 `dualTheme: false`，`prefersColorScheme`／`attrs`／
`classes`／`storageKeys` 全空。**原站沒有，本份也不補。**

三個分類色是 100% 飽和平塗，搬到深底要全部重新校色，
那等於重新設計一套配色。`foundry-grid` 能補深色是因為它無彩，翻明度不破壞語意。

## Typography

### 🔴 h3 比 h1／h2 大

`probe-pages` 五頁實測：`h1` 18px、`h2` 18px、`h3` 24px、`h4` 18px。

| | 字體 | 大小 | 處理 | 角色 |
|---|---|---|---|---|
| h1 / h2 / h4 | Yale New 襯線 | 18px | 全大寫 + **0.15em 字距** | 欄位標籤 |
| h3 | Univers 無襯線 | 24px | 全大寫 + 0.02em | 條目標題 |

capture 對得上：`h2` = `"Yale New", serif` + `letterSpacing: 2.7px`
（2.7 ÷ 18 = 0.15em ✓），`h3` = `Univers, sans-serif` 24px。

**字重全部 400** —— capture 實測所有排版元素皆 400，整站沒有粗體標題。
層級靠**大寫、字距、襯線／無襯線的切換**三件事。

### ⚠ `body-sm` 與 `display` 在 verify 對不上，是預期的

擷取器每個 HTML 標籤只留**一個代表實例**，原站資料裡 `a`／`li`
只有 24px 那一種，沒有小字與展示字的樣本（README「unverifiable」那節）。

- `display` 5.333rem — 原站 `--text-xl`（CSS 直讀）。首頁巨大標題用它，
  但 capture 的代表樣本抽到的是 24px 的 `a`。
- `body-sm` 0.778rem — 原站 `--text-sm`。
  ⚠ **這個變數在 `page.html` 沒有任何元素在用**（`.text-sm` 出現 0 次），
  是系統定義了但首頁沒用到的一級。保留給內頁圖說與表頭。

🔴 **`ui-label` 初版我寫 0.778rem，那是錯的，verify 抓到後已改成 1rem。**
`responsive.json` 實測導覽字級 390px→17、768px→18、1440px→18 ——
UI 標籤是 **18px** 不是小字。
根因：**拿「系統定義的最小級」當 UI 字級，那是想當然不是量出來的。**

### 根字級隨視窗放大（原站 CSS 直讀）

```
預設                        18px / 24px
@media (min-width: 1536px)  21px / 28px
@media (min-width: 1920px)  24px / 32px
@media (min-width: 2400px)  27px / 36px
```

🔴 **`probe-responsive` 沒量到這三個斷點** —— 它取樣 390／768／1440，
第一個斷點在 1536px，全部落在取樣範圍外。
probe 報的唯一有效斷點是 768（容器 96%→63%、欄數 2→1）。
**這條規則是讀原站 CSS 得到的，不是量出來的。**

### 字型不內嵌

原站兩個 web font 都是授權字型（`Univers` 是 Monotype 商業字型、
`Yale New` 是 Matthew Carter 為耶魯委製的機構專用字型），
本 bundle 帶 `.no-webfonts`，用 `Helvetica Neue`／`Georgia` 逼近。

⚠ 不要用 Inter／Roboto 代替 Univers —— 字腔閉、末端斜切，
會讓整體從「瑞士公文」變成「現代 SaaS」。

## Spacing

`extract.mjs` 報「基數 5px，信心 0.28，尺標不規則」——**現象對，原因錯**。

除以根字級 18px 後全部歸位：`4.5=0.25rem`、`9=0.5rem`、`13.5=0.75rem`、
`14.994=0.833rem`、`18=1rem`、`23.994=1.333rem`、`31.984=1.777rem`、`120=6.667rem`。

**基數是 0.25rem 不是 5px**，小數是 rem→px 的浮點誤差。
🔴 `extract.mjs` 用 px 求最大公因數，遇到 rem-based 系統必然失準（已記 KNOWN-ISSUES）。

`gutter: 14.994px`（`--spacing-gutter: .833rem`）是版面骨幹 ——
所有卡片、通知列、日曆格、導覽項目的左右內距都是它。

## Rounded & Shadow

```
radii:   0px × 603，18px × 1（swiper 輪播套件內建，非 Yale 選擇）
shadows: []          ← 零筆
borders: []          ← 空陣列
```

**603 個 0 不會被 1 個第三方例外推翻。**

⚠ 不要幫卡片加框 —— 區塊靠 `#F0F0F0` 色塊區分。框線只用在表格與輸入框。

## Motion

```
×44  color, background-color, border-color… | 0.25s | cubic-bezier(.4,0,.2,1)
少數 opacity 0.6s ease
```

🔴 **只有顏色會動，版面不會動。** 沒有位移、縮放、捲動淡入。

⚠ 原站 `--default-transition-duration: .15s` 有定義但**實際生效的是 .25s**
（Tailwind `transition-colors` 預設）。兩個數字都在 CSS 裡，別抄錯。

## Do's and Don'ts

**✓ Do**

- 用 `#F0F0F0` 色塊分區，不加框線
- 標題保持 400 字重，靠大寫與 0.15em 字距建立層級
- 黃底黑字、紅底黑字
- 條目標題（h3）無襯線、欄位標籤（h1/h2/h4）襯線
- 卡片 padding 保持上 0.75rem／下 0.3rem 的不對稱（那個緊下緣是條目感來源）
- 焦點框用 `currentColor`（原站做法，任何底色上都自動正確）

**✗ Don't**

- ✗ 加圓角、陰影、漸層（原站三者皆為 0）
- ✗ 把標題加粗
- ✗ 讓 h1 比 h3 大
- ✗ 紅底配白字（3.87，未達 AA）
- ✗ 紅／黃／藍同時用在一個元件上
- ✗ 用 Inter／Roboto 代替 Univers
- ✗ 補深色模式
- ✗ 為了湊數發明 Modal／Dropdown（`probe-interactive` 實測 0 個互動元件）

## 特徵 CSS

以下是 YAML schema 裝不下、但決定識別度的東西。

### 1. 🔴 欄位標籤 vs 條目標題 —— 這套系統的核心

```css
/* 欄位標籤（h1/h2/h4）：襯線、18px、全大寫、0.15em 極寬字距、不加粗 */
h1, h2, h4, .cb-label, [data-comp="panel"] > h2 {
  font-family: Georgia, "Times New Roman", ui-serif, serif;
  font-size: 1rem;
  font-weight: 400;
  letter-spacing: 0.15em;
  text-transform: uppercase;
  line-height: 1.33333;
}

/* 條目標題（h3）：無襯線、24px —— 比 h1 大 */
h3, .cb-item-title {
  font-family: "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif;
  font-size: 1.333rem;
  font-weight: 400;
  letter-spacing: 0.02em;
  text-transform: uppercase;
}
```

### 2. 灰色平塗方塊（按鈕與卡片）

```css
.cb-btn, [data-comp="button"] {
  background: #F0F0F0;
  color: #000000;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  padding: 9px 14.994px;
  font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
  font-weight: 400;
  transition: color .25s cubic-bezier(.4,0,.2,1),
              background-color .25s cubic-bezier(.4,0,.2,1);
}
.cb-btn:hover, [data-comp="button"]:hover { color: #0051E8; }

/* 🔴 padding 上下不對稱是原站實測值，不要「修正」成對稱 */
.cb-card, [data-comp="card"] {
  background: #F0F0F0;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  padding: 0.75rem 14.994px 0.3rem 14.994px;
}
```

### 3. 分類色卡

```css
.cb-card--notice, [data-comp="panel"].cb-card--notice {
  background: #FEF212; color: #000000;   /* 17.92 ✓ */
}
.cb-card--urgent {
  background: #FF1B18; color: #000000;   /* 5.42 ✓，配白字只有 3.87 ✗ */
}
```

### 4. 🔴 Marquee —— 招牌元件

```css
@keyframes cb-marquee {
  0%   { transform: translateX(0); }
  100% { transform: translateX(-50%); }   /* 🔴 -50% 不是 -100% */
}
.cb-marquee { overflow: hidden; background: #F0F0F0; padding: 9px 0; }
.cb-marquee__track {
  display: inline-flex;
  gap: 6.667rem;
  white-space: nowrap;
  animation: cb-marquee 30s linear infinite;
}
@media (prefers-reduced-motion: reduce) {
  .cb-marquee__track { animation: none; transform: none; overflow-x: auto; }
}
```

`-50%` 要求**內容複製一份接在後面**（複製的那份加 `aria-hidden="true"`），
捲到一半剛好接回原點形成無縫循環。寫成 `-100%` 會出現空白斷點。

⚠ 重要資訊不要只放在跑馬燈裡 —— reduced-motion 停住後只看得到前半段。

### 5. 焦點用 currentColor（原站做法，值得照抄）

```css
:focus-visible, [data-comp="input"]:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 2px;
}
.cb-calendar-day:focus-visible {
  box-shadow: currentcolor 0 0 0 2px inset;
}
```

在紅底、黃底、黑底上焦點框都會自動跟著文字色走，不必每個情境重寫。

### 6. 根字級放大（讓整個版面等比長大）

```css
:root { font-size: 18px; line-height: 24px; }
@media (min-width: 1536px) { :root { font-size: 21px; line-height: 28px; } }
@media (min-width: 1920px) { :root { font-size: 24px; line-height: 32px; } }
@media (min-width: 2400px) { :root { font-size: 27px; line-height: 36px; } }
```

⚠ 這份 bundle 的 `styles.css` 用 `--base-font-size` 變數包裝，
避免直接改 `:root` 的 `font-size` 影響嵌入它的專案。
要完整重現原站行為時才用上面這段。
