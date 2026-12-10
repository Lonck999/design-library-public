---
version: alpha
name: Umbra Ladder
description: M3 的層級語言，層級由六階「三層合成陰影」（umbra .20 / penumbra .14 / ambient .12，三個不透明度恆定、只有位移與模糊在長大）與七階表面色調梯共同表達。形狀走七階尺標並帶方向性變體（-top / -start / -end），五種按鈕變體形狀相同只差底色與陰影，字級為五族十五階。
colors:
  primary: "#005CBB"
  secondary: "#565E71"
  tertiary: "#343DFF"
  neutral: "#FAF9FD"
  background: "#FAF9FD"
  text: "#1A1B1F"
  ink: "#1A1B1F"
  surface: "#FAF9FD"
  border: "#C4C6D0"
  onPrimary: "#FFFFFF"
  primaryContainer: "#D7E3FF"
  onPrimaryContainer: "#00458F"
  onSecondary: "#FFFFFF"
  secondaryContainer: "#DAE2F9"
  onSecondaryContainer: "#3E4759"
  onTertiary: "#FFFFFF"
  tertiaryContainer: "#E0E0FF"
  onTertiaryContainer: "#0000EF"
  error: "#BA1A1A"
  onError: "#FFFFFF"
  errorContainer: "#FFDAD6"
  onErrorContainer: "#93000A"
  surfaceContainerLowest: "#FFFFFF"
  surfaceContainerLow: "#F4F3F6"
  surfaceContainer: "#EFEDF0"
  surfaceContainerHigh: "#E9E7EB"
  surfaceContainerHighest: "#E3E2E6"
  surfaceBright: "#FAF9FD"
  surfaceDim: "#DBD9DD"
  surfaceVariant: "#E0E2EC"
  onSurfaceVariant: "#44474E"
  outline: "#74777F"
  outlineVariant: "#C4C6D0"
  inverseSurface: "#2F3033"
  inverseOnSurface: "#F2F0F4"
  inversePrimary: "#ABC7FF"
  primaryFixed: "#D7E3FF"
  primaryFixedDim: "#ABC7FF"
  onPrimaryFixed: "#001B3F"
  onPrimaryFixedVariant: "#00458F"
  secondaryFixed: "#DAE2F9"
  secondaryFixedDim: "#BEC6DC"
  tertiaryFixed: "#E0E0FF"
  tertiaryFixedDim: "#BEC2FF"
  scrim: "#000000"
  shadow: "#000000"
  focus: "#005CBB"
typography:
  h1:
    fontFamily: Roboto
    fontSize: 3.5rem
    fontWeight: 500
    lineHeight: 1.0
  h2:
    fontFamily: Roboto
    fontSize: 2rem
    fontWeight: 400
    lineHeight: 1.25
  h3:
    fontFamily: Roboto
    fontSize: 1.75rem
    fontWeight: 400
    lineHeight: 1.286
  h4:
    fontFamily: Roboto
    fontSize: 1.5rem
    fontWeight: 400
    lineHeight: 1.333
  h5:
    fontFamily: Roboto
    fontSize: 1.375rem
    fontWeight: 400
    lineHeight: 1.273
  h6:
    fontFamily: Roboto
    fontSize: 1rem
    fontWeight: 500
    lineHeight: 1.5
  body-md:
    fontFamily: Roboto
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.75
  ui-label:
    fontFamily: Roboto
    fontSize: 0.875rem
    fontWeight: 500
    lineHeight: 1.429
  code:
    fontFamily: monospace
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 28px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-tonal:
    backgroundColor: "{colors.secondaryContainer}"
    textColor: "{colors.onSecondaryContainer}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-elevated:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-outlined:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.full}"
    padding: 24px
    typography: "{typography.ui-label}"
  fab:
    backgroundColor: "{colors.primaryContainer}"
    textColor: "{colors.onPrimaryContainer}"
    rounded: "{rounded.lg}"
    padding: 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 16px
  card-elevated:
    backgroundColor: "{colors.surfaceContainerLow}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surfaceContainerHigh}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: 24px
  input:
    backgroundColor: "{colors.surfaceVariant}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: 16px
  tag:
    backgroundColor: "{colors.secondaryContainer}"
    textColor: "{colors.onSecondaryContainer}"
    rounded: "{rounded.full}"
    padding: 16px
  tooltip:
    backgroundColor: "{colors.inverseSurface}"
    textColor: "{colors.inverseOnSurface}"
    rounded: "{rounded.xs}"
    padding: 8px
  link:
    textColor: "{colors.primary}"
    typography: "{typography.body-md}"
---

# Umbra Ladder

## Overview

拆解自 **material.angular.dev**（Angular Material 的 M3 實作），
擷取於 2026-09-05。風格分類 `material-tonal`。

這是 Library 第 **2** 份 material-tonal 資產，補滿該分類配額（1/2 → 2/2）。

### 為什麼選它，以及它跟第一份的分工

第一份 `tonal-lift`（來源 beercss.com）表達的是 M3 的**色調層級**。
這一份補的是它**沒有**的部分：**陰影本身的結構**。

| | `tonal-lift` | `umbra-ladder`（本份）|
|---|---|---|
| 陰影階數 | 3 | **6** |
| 每階結構 | 單層 | **三層合成** |
| 色調梯方向 | 深色，越高越亮 | 淺色，越高越白 |
| 零階 | 無 | **三道 0 值陰影** |
| 方向性圓角 | 無 | **有** |

> ⚠️ **選站前依 G-20 先驗過「定義 vs 引用」**：
> `curl` 服務端 `styles-OILTTX73.css`，實測 **165 個 `--mat-sys-*` 帶冒號的定義**
> （不是 `var()` 引用），全部在 light DOM。
> capture 後 `cssVariables` 實得 **165 個**，與服務端一致——
> 這正是上一輪 `material-web.dev` 被否決的那一關（它的 `md-sys` 抓到 0 個）。

---

## 🔴 這個系統的識別度在哪

### 一、六階陰影，每階三層，不透明度恆定

這是本系統與 Library 裡**所有**其他資產的分界線。
既有資產表達深度的方式是：硬邊位移陰影（neobrutalism）、
雙向柔和陰影（neumorphism）、模糊透明疊層（glassmorphism）、
單層淡陰影（tonal-lift）。**三層合成的物理光學模型，這是第一份。**

```css
:root {
  /* 三道疊層的角色：
     umbra    本影   —— 最深、最貼近物體、帶負 spread（收窄）
     penumbra 半影   —— 中等擴散
     ambient  環境光 —— 最淡、模糊半徑最大 */
  --ul-level1:
    0 2px 1px -1px rgba(0, 0, 0, .2),
    0 1px 1px 0    rgba(0, 0, 0, .14),
    0 1px 3px 0    rgba(0, 0, 0, .12);
  --ul-level3:
    0 3px 5px -1px rgba(0, 0, 0, .2),
    0 6px 10px 0   rgba(0, 0, 0, .14),
    0 1px 18px 0   rgba(0, 0, 0, .12);
  --ul-level5:
    0 7px 8px -4px   rgba(0, 0, 0, .2),
    0 12px 17px 2px  rgba(0, 0, 0, .14),
    0 5px 22px 4px   rgba(0, 0, 0, .12);
}
```

🔴 **`.20` / `.14` / `.12` 這三個不透明度，在六階裡完全不變。**
階數改變的只有 y 位移與模糊半徑。

這是最容易做錯的地方：直覺會想「更高＝影子更濃」，
但 M3 的模型是「更高＝離光源更遠＝影子更大更散」。
把不透明度調高只會得到「髒」，不會得到「高」。

### 二、`level0` 是零值陰影，不是 `none`

實測原站首頁最常見的 `boxShadow` 值（出現 **8 次**）就是：

```css
.ul-level-0 {
  box-shadow:
    0 0 0 0 rgba(0, 0, 0, .2),
    0 0 0 0 rgba(0, 0, 0, .14),
    0 0 0 0 rgba(0, 0, 0, .12);
}
```

**為什麼不寫 `none`：** `box-shadow` 從 `none` 過渡到有值**無法動畫**，
從「0 值陰影」過渡則可以。這是為了升降層轉場而存在的零階。

⚠️ 照抄，不要「優化」成 `none` —— 那會讓所有層級動畫靜靜失效。

### 三、七階表面色調梯，且方向與 tonal-lift 相反

```css
:root {
  --ul-surface-container-lowest:  #FFFFFF;
  --ul-surface:                   #FAF9FD;
  --ul-surface-container-low:     #F4F3F6;
  --ul-surface-container:         #EFEDF0;
  --ul-surface-container-high:    #E9E7EB;
  --ul-surface-container-highest: #E3E2E6;
  --ul-surface-dim:               #DBD9DD;
}
```

⚠️ **`lowest` 是純白，比頁面底色 `#FAF9FD` 更亮。**
M3 淺色模式的「升高」是往白走；深色模式（tonal-lift 抓到的）才是往亮灰走。
兩份放在一起才看得出：**M3 的色調梯是相對的，不是絕對階梯。**

階距只有 1–3% 明度（`low` → `container` 約 2%）。
色調梯負責**分層**，不負責**對比** —— 想做強調請用 `primary-container`。

### 四、色調與陰影必須一起動

```css
/* 選擇器並列：.ul-* 是本 bundle 的命名，
   .card / .panel / .btn / .input 是驗證探針頁與通用場景的命名。
   兩邊都要寫，否則特徵在探針頁量不到（AGENT-LESSONS G-21）。 */
.ul-card,
.card {
  background-color: #FAF9FD;
  border: 1px solid #C4C6D0;
  border-radius: 12px;
  box-shadow:
    0 0 0 0 rgba(0, 0, 0, .2),
    0 0 0 0 rgba(0, 0, 0, .14),
    0 0 0 0 rgba(0, 0, 0, .12);
}

.ul-card--elevated {
  background-color: #F4F3F6;
  border-color: transparent;
  box-shadow:
    0 2px 1px -1px rgba(0, 0, 0, .2),
    0 1px 1px 0    rgba(0, 0, 0, .14),
    0 1px 3px 0    rgba(0, 0, 0, .12);
}

.ul-card--elevated:hover {
  background-color: #EFEDF0;
  box-shadow:
    0 3px 3px -2px rgba(0, 0, 0, .2),
    0 3px 4px 0    rgba(0, 0, 0, .14),
    0 1px 8px 0    rgba(0, 0, 0, .12);
}

/* 最高層：對話框／面板 */
.ul-panel,
.panel {
  background-color: #E9E7EB;
  border: 1px solid #C4C6D0;
  border-radius: 28px;
  box-shadow:
    0 7px 8px -4px  rgba(0, 0, 0, .2),
    0 12px 17px 2px rgba(0, 0, 0, .14),
    0 5px 22px 4px  rgba(0, 0, 0, .12);
}

/* outlined 按鈕：原站實測 1px solid #74777F */
.ul-btn--outlined,
.btn {
  border: 1px solid #74777F;
  border-radius: 9999px;
}

/* filled 輸入框：只圓上兩角 ＋ 一條底線 */
.ul-input,
.input {
  background-color: #E0E2EC;
  border: 1px solid #44474E;
  border-radius: 4px 4px 0 0;
}
```

只升陰影不升色調，會退回成「加了陰影的白卡片」。

⚠️ 反過來也要注意：原站首頁的卡片實測是 **outlined 型**
（`level0` ＋ `1px solid #C4C6D0`），靠邊框而非陰影分界。
兩種型態都是對的，但**不要混用**——同一頁裡卡片要嘛都有框、要嘛都靠陰影。

### 五、方向性圓角（全庫首見）

```css
:root {
  --ul-corner-lg-start: 16px 0 0 16px;
  --ul-corner-lg-end:   0 16px 16px 0;
  --ul-corner-xl-top:   28px 28px 0 0;
  --ul-corner-xs-top:   4px 4px 0 0;
}
```

⚠️ **這些是完整的 `border-radius` 速記值，不是單一數字。**
直接 `border-radius: var(--ul-corner-lg-start)` 即可；
寫成 `border-radius: var(--ul-corner-lg-start) 0 0` 會壞掉。

實際用途：`-start` / `-end` 給 segmented control 的頭尾，
`-top` 給 bottom sheet 與 filled 輸入框。

### 六、五種按鈕，同一個形狀

實測 `material.angular.dev/components/button/overview` 的 14 個按鈕樣本，
五種變體（filled / tonal / outlined / text / elevated）
**全部** `border-radius: 9999px`、`padding: 0 24px`、`font: 500 14px`、
`letter-spacing: .096px`。

```css
.ul-btn {
  min-height: 40px;
  padding: 0 24px;
  border-radius: 9999px;
  font: 500 .875rem / 1.25rem Roboto, Helvetica, Arial, sans-serif;
  letter-spacing: .096px;
}
```

差別只在底色與陰影：

| 變體 | 底色 | 字色 | 陰影 |
|---|---|---|---|
| filled | `#005CBB` | `#FFFFFF` | 無 |
| tonal | `#DAE2F9` | `#3E4759` | 無 |
| elevated | `#FAF9FD` | `#005CBB` | **level1** |
| outlined | 透明 ＋ `1px solid #74777F` | `#005CBB` | 無 |
| text | 透明 | `#005CBB` | 無 |

🔴 **FAB 是唯一例外**：實測 `16px`（large），mini FAB `12px`（medium），
帶 level3 陰影。⚠️ 不要做成圓形——那是 Material 2 的做法。

### 七、狀態層：不換底色，疊 `currentColor`

實測四個不透明度 token 全部拿得到：
`hover .08` / `focus .12` / `pressed .12` / `dragged .16`。

```css
.ul-state::after {
  content: "";
  position: absolute;
  inset: 0;
  background: currentColor;
  opacity: 0;
  pointer-events: none;
}
.ul-state:hover::after { opacity: .08; }
.ul-state:active::after { opacity: .12; }
```

**為什麼這樣做：** 同一組狀態規則可套在任何底色的元件上，
不必為每種按鈕各配一組 hover 色。

---

## 字級：五族十五階

實測服務端定義了完整的 `font` 速記值：

| 族 | large | medium | small |
|---|---|---|---|
| display | 400 3.562rem/4rem | 400 2.812rem/3.25rem | 400 2.25rem/2.75rem |
| headline | 400 2rem/2.5rem | 400 1.75rem/2.25rem | 400 1.5rem/2rem |
| title | **400** 1.375rem/1.75rem | **500** 1rem/1.5rem | **500** .875rem/1.25rem |
| body | 400 1rem/1.5rem | 400 .875rem/1.25rem | 400 .75rem/1rem |
| label | 500 .875rem/1.25rem | 500 .75rem/1rem | 500 .688rem/1rem |

🔴 **字重的分界線在 title 內部**：display/headline/body 全 400，label 全 500，
title 則 large 是 400、medium 與 small 是 500。

⚠️ 這不是不一致：title-large 用於頁面標題（大字靠尺寸就顯眼），
title-medium/small 用於列表項與卡片標題（小字需要字重才站得住）。
**不要「統一」成同一字重**——那會讓列表標題糊進內文。

⚠️ **實測與規範的落差要講清楚**：原站 h1 量到 **56px / 500 / 行高比 1.0**，
但規範的 `display-large` 是 **400 / 比值 1.12**。
差異來自那是 docs 站自訂的 h1，不是套用 token。
本文件 front matter 的 h1 依**原站實測**（56px/500/1.0），
`typography.css` 的 `--ul-display-large` 依**規範定義**（400），兩者都標明來源。
（G-7：1 個 h1 樣本不能推翻 15 個 token 定義。）

---

## 沒有深色模式，而且這是實測結論

`probe-theme` 回報 `dualTheme: false`，機制欄位全空：
`prefersColorScheme: false`、`attrs: []`、`classes: []`、`storageKeys: []`。

依 G-21「先問原站到底長怎樣」，另外 grep 了 `captures/angular-material/styles.css`：

```
prefers-color-scheme: dark  → 0 筆
.dark / [data-theme] 定義   → 0 筆
```

⚠️ 首頁那顆「Select a theme」按鈕切換的是**色相**（primary 換色），
不是深淺模式。**所以這不是擷取失敗，是原站真的沒有。**
需要 M3 深色版請看 `tonal-lift`（它的深色是原站出廠預設）。

---

## 字型

不內嵌 webfont（見 `.no-webfonts`）。

原站字族 `Roboto, "Helvetica Neue Light", "Helvetica Neue", Helvetica, Arial,
"Lucida Grande", sans-serif`。Roboto 是 Android 系統字，
其他平台由堆疊裡的 Helvetica / Arial 接手。

本系統的識別度在色調梯與陰影梯，不在字型檔；
實測 label 類 `letter-spacing` 僅 `.096px`，不需特殊字型即可還原。

---

## 已知限制

- **`code` / `pre` 的樣式是延伸推導的**，非原站實測——
  extract 量到的 `monoStack` 為 `null`（原站沒有獨立等寬字族）。
  依色調梯邏輯補上並就地標註。
- **首頁按鈕樣本只有 2 個**（`sampleHealth` 警告）。
  已另抓 `components/button/overview` 補到 14 個樣本，
  兩份都確認是第一方 class（`mdc-button` / `mat-mdc-*`），
  無 Marketo / OneTrust / Intercom 等第三方污染（G-7 檢查通過）。
  該補充 capture 已標為 `unclassified`，不佔配額（G-14 附帶條款）。
- **level4 / level5 在原站首頁沒有實際樣本**：
  首頁只量到 level0（8 次）、level1（2 次）、level2（1 次），
  元件頁另見 level3（FAB）。
  level4/5 的值抄自服務端 CSS 定義，**是定義值不是使用實測值** ——
  依規範它們屬於抽屜與對話框，一般頁面用不到。
- **`h6` 的驗證報錯是工具的問題，不是本 bundle 的問題。**
  `verify.mjs` 報「h6 行高差 -0.25」，但**原站 `page.html` 裡 `h6` 出現 0 次**
  （`h5`、`h3` 也是 0），它是模糊比對到 `p`（內文段落）才產生的數字。
  本 bundle 的 h6 用 M3 規範的 `title-medium`（500 / 1rem / 1.5）是正確值；
  照那個報錯改成 `p` 的 400 / 1.75 反而會讓列表與卡片標題糊進內文。
  已記進 `KNOWN-ISSUES.md` 的 🔴 OPEN 區。
- **`fixed` 系列與 `container` 在淺色模式下同值**，
  語意不同不可合併（fixed 的定義是「深淺模式下都不變」）。
  要驗證兩者的差異需要深色模式，而原站沒有。
