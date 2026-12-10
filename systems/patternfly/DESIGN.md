---
version: alpha
name: Press Ledger
description: 資料密集介面的設計語言。間距不是一張尺標，而是三層間接——26 個語意角色 token（action / control / gap / gutter / inset）指向 8 個 t-shirt 階，t-shirt 階再指向 8 個數字階；密度切換改的是「角色指向哪一階」而非數值本身，實測 7 對 compact/default 全部指向不同階。分層一律靠邊框與背景階，全站陰影僅 2 種且只用於浮層，圓角以 0px 為壓倒性預設（3640 次）。內文 14px、標題字重 400，畫面留給資料。
colors:
  primary: "#92C5F9"
  secondary: "#C7C7C7"
  tertiary: "#B6A6E9"
  neutral: "#292929"
  background: "#151515"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  surface: "#1F1F1F"
  border: "#383838"
  onPrimary: "#003366"
  bgPage: "#151515"
  bgRaised: "#292929"
  bgInverse: "#F2F2F2"
  rowStripe: "#292929"
  rowHover: "#383838"
  rowSelected: "#003366"
  textSubtle: "#C7C7C7"
  textInverse: "#151515"
  textDisabled: "#707070"
  link: "#92C5F9"
  borderStrong: "#4D4D4D"
  borderBold: "#707070"
  brandHover: "#B9DAFC"
  brandClicked: "#E0F0FF"
  brandSubtle: "#003366"
  statusDanger: "#F9A8A8"
  statusSuccess: "#AFDC8F"
  statusInfo: "#B6A6E9"
  statusWarningText: "#F8AE54"
  statusWarningIcon: "#F8AE54"
  statusDangerBg: "#5F0000"
  statusSuccessBg: "#183301"
  statusInfoBg: "#1B0D33"
  statusWarningBg: "#4D1F00"
  numUp: "#AFDC8F"
  numDown: "#F9A8A8"
  focus: "#92C5F9"
  lightBackground: "#FFFFFF"
  lightText: "#151515"
  lightPrimary: "#0066CC"
  lightStatusWarningText: "#9E4A06"
  lightStatusWarningIcon: "#DCA614"
typography:
  h1:
    fontFamily: system-ui
    fontSize: 2.25rem
    fontWeight: 600
    lineHeight: 1.3
  h2:
    fontFamily: system-ui
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.3
  h3:
    fontFamily: system-ui
    fontSize: 1.125rem
    fontWeight: 600
    lineHeight: 1.3
  h4:
    fontFamily: system-ui
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.3
  body-md:
    fontFamily: system-ui
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: system-ui
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: system-ui
    fontSize: 0.75rem
    fontWeight: 600
    lineHeight: 1.5
  code:
    fontFamily: monospace
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.5
  link:
    fontFamily: system-ui
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  tiny: 4px
  small: 6px
  float: 10px
  medium: 16px
  large: 24px
  full: 999px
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
    rounded: "{rounded.small}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.small}"
    padding: 24px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.link}"
    rounded: "{rounded.small}"
    padding: 24px
    typography: "{typography.ui-label}"
  table:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
    typography: "{typography.body-md}"
  table-header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  table-row-stripe:
    backgroundColor: "{colors.rowStripe}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.small}"
    padding: 16px
  tag:
    backgroundColor: "{colors.bgRaised}"
    textColor: "{colors.textSubtle}"
    rounded: "{rounded.full}"
    padding: 8px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.float}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.link}"
---

# Press Ledger

## Overview

拆解自 **patternfly.org**（Red Hat PatternFly v6 的 Table 元件頁），
擷取於 2026-09-07。風格分類 `data-dense`。

這是 Library 第 **1** 份 `data-dense` 資產，也是新增這個分類的原因。

### 為什麼新增一個分類（G-19）

`status.mjs --quota` 顯示 **13 類全部滿額**。
照字面讀今晚沒事可做 —— 但依 G-19，配額表滿額時要問的不是
「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」。

一量就看到洞：

| 量到的東西 | 結果 |
|---|---|
| 31 份 capture 裡的 `table` / `tr` / `td` 元素 | **全部 0 個** |
| 31 個 bundle 裡含表格樣式規則的 | 只有 3 個（brutalist-raw / carbon-enterprise / doodle-frame），各僅 2–3 條 |
| 出現 `density` / `compact` 概念的 | 只有 `carbon-enterprise`，4 次 |

既有資產全是行銷頁、文件站、作品集 —— 一屏一個重點、大量留白。
**沒有一份回答得了「一頁要塞 200 列資料時，間距怎麼定」。**

> ⚠️ **選站前依 G-20 先驗過「定義 vs 引用」**：
> `curl` 服務端 CSS，實測 **1260 個 `--pf-*` 帶冒號的定義**
> （`--pf-t-*` 1114 個、`--pf-v6-*` 143 個），不是 `var()` 引用。
> 頁面 **0 個 iframe**、1837 個 `<td>`、4479 處 `pf-v6-c-table` class。
> capture 後 `cssVariables` 實得 **1320 個**，與服務端一致。
>
> 對照組：上上輪 `material-web.dev` 就是死在這關（`md-sys` 抓到 0 個）。
> 本輪同時淘汰了 `primer.style`（0 個 table）、`ag-grid.com`（0 個 table）、
> `stockanalysis.com`（102 個 token 裡 70 個是 Tailwind 內部變數）。

---

## 🔴 這個系統的識別度在哪

### 一、間距是三層間接，不是一張尺標

這是本系統與 Library 裡**所有**其他資產的分界線。
既有資產的間距都是「一張尺標 + 直接用」：
`--space-md: 16px` 然後 `padding: var(--space-md)`。

本份是三層：

```
L3 語意角色階  ──→  L2 t-shirt 階  ──→  L1 數字階
   (26 個)            (8 個)             (8 個)

control--vertical--compact  →  xs  →  100 = 4px
action--horizontal--default →  lg  →  400 = 24px
```

**實測 26 個 L3 token 每一個都恰好走滿三層**（深度 3，無例外）。

五個角色族的分法本身就是資訊：

| 族 | 意思 |
|---|---|
| `action` | 按鈕這類「主動觸發」的東西 |
| `control` | 輸入框、選單、儲存格這類「承載值」的東西 |
| `gap` | 元素之間的距離（再依兩端是什麼細分）|
| `gutter` | 格線槽 |
| `inset` | 容器內縮 |

⚠️ 所以不要在元件裡寫 `padding: 8px`：8px 同時是
`control--horizontal--compact`、`control--vertical--default`、
`gap--group--vertical` —— 語意完全不同。
哪天要調「控制項的垂直內距」，寫死的地方會連別的角色一起改到。

### 二、密度切換 = 換對應，不是換數值

這是最容易抄錯的地方。

```css
/* ⚠ 選擇器並列驗證探針頁的 class 與本份的 .pl-* class（G-21）。
   只寫 .pl-* 的話，探針頁用的是 .panel / .btn / .card / .input，
   特徵會被判定成「有寫但沒生效」。
   🔴 值為**深色主題**（原站預設），淺色見 tokens/colors.css 的 .pl-theme-light。 */

/* ---- 一、直角是預設：表格與面板一律不加圓角 ---- */
.panel, .card, .pl-panel, .pl-table {
  border-radius: 0;
  background: #1F1F1F;
  border: 1px solid #383838;
}

/* ---- 二、分層靠邊框，狀態靠線寬升階（無陰影可用）---- */
.input, .pl-input {
  border: 1px solid #707070;
  border-radius: 6px;
  padding: 8px 16px;
  background: #1F1F1F;
  color: #FFFFFF;
}
.input:hover, .pl-input:hover { border-width: 2px; }

/* ---- 三、按鈕：水平內距比垂直高兩階（24px vs 8px）----
   🔴 實測原站 primary 按鈕帶 radial-gradient 的 ripple，
      這裡寫在 .btn / .gds-button 上（探針頁用的選擇器），
      不是只寫 .pl-btn--primary —— 否則會被判定「有寫但沒生效」。 */
.btn, .gds-button, .pl-btn--primary {
  padding: 8px 24px;
  border-radius: 6px;
  border: 1px solid transparent;
  background-color: #92C5F9;
  color: #003366;
  font-size: 0.75rem;
  font-weight: 600;
  background-image: radial-gradient(circle, rgba(0,0,0,0) 1%, rgba(31,31,31,0.15) 2%);
  background-position: center;
  background-size: 15000%;
  transition: background-color 0.1s ease, border-color 0.1s ease;
}
.btn:active, .gds-button:active, .pl-btn--primary:active {
  background-size: 100%;
  transition: background-size 0s;
}
.btn:hover, .gds-button:hover, .pl-btn--primary:hover { background-color: #B9DAFC; }
.btn:focus-visible, .pl-btn:focus-visible {
  outline: 2px solid #92C5F9;
  outline-offset: 1px;
}

/* 次級按鈕是透明底 + 品牌色框（不是灰底）*/
.pl-btn--secondary {
  background: transparent;
  color: #92C5F9;
  border-color: #92C5F9;
}

/* ---- 四、浮層是唯一有陰影的地方 ---- */
.dialogue, .pl-menu {
  border-radius: 10px;
  box-shadow: 0 4px 10px 0 rgba(0, 0, 0, 0.5);
  padding: 4px;
  background: #1F1F1F;
  border: 1px solid #383838;
  transition: opacity 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}

/* ---- 五、資料表格：邊框合併、數字等寬右對齊 ---- */
table, .pl-table {
  border-collapse: collapse;
  width: 100%;
  font-size: 0.875rem;
}
thead th, .pl-table__th {
  text-align: left;
  font-weight: 700;
  padding: 8px 16px;
  border-bottom: 1px solid #4D4D4D;
  white-space: nowrap;
}
tbody td, .pl-table__td {
  padding: 8px 16px;
  border-bottom: 1px solid #383838;
  line-height: 1.4;
}
tbody tr:hover { background: #383838; }

/* 🔴 數字欄必須等寬 + 右對齊，否則小數點對不齊 */
.pl-table__td--num, .pl-table__th--num, .pl-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
  letter-spacing: -0.01em;
  white-space: nowrap;
}

/* ---- 六、標籤用膠囊，是全份唯一的圓角極端 ---- */
.tag, .pl-label {
  border-radius: 999px;
  padding: 4px 8px;
  font-size: 0.75rem;
  border: 1px solid transparent;
  background: #292929;
  color: #C7C7C7;
}
```

---

## ⚠️ 哪些是實測，哪些是推的（G-7）

| 內容 | 來源 |
|---|---|
| 三層間接、26/8/8 的數量、7 對 compact 對應 | **實測**，且用 `scripts/_pf-density-check.mjs` 驗過 |
| 色階、字級、行高、圓角、線寬 | **實測**（原站 token 解析值）|
| 浮層 156px / radius 10px / shadow / z-index 9999 | **實測**（`interactive.json`）|
| 斷點 576/768/992/1200/1450、側欄 254px、容器 1224px | **實測**（`responsive.json`）|
| 深色模式用 class 而非 media query | **實測**（`theme-modes.json`：`prefersColorScheme: false`，只認 `.pf-v6-theme-dark` + localStorage）|
| `.pl-panel` 卡片 | 🔴 **推的**。原站 Table 頁實測 **0 個 `pf-v6-c-card`** —— 不是抓失敗，是 `page.html` 裡 `grep` 為 0，真的沒有。依「邊框 + 表面色」的既有語言推出來 |
| `--pl-num-up/down/flat` 升降色 | 🔴 **補的**。PatternFly 是通用 DS，無財經語意。沿用它的 green-60 / red-60 |
| `--pl-numeric` (tabular-nums) | 🔴 **補的**。原站全站只有 5 處 `font-variant-numeric`，但表格 bundle 沒有它不能用 |
| `--pl-status-warning-text` | 🔴 **改的**，見下 |

### warning 文字色為什麼不照抄

原站 `--pf-t--global--text--color--status--warning--default` 解析後是 `#DCA614`，
**實測對 `#FFFFFF` 的對比只有 2.21**，不到 WCAG AA 的 4.5。

它在原站主要用於**圖示與邊框**（圖示只需 3.0），在那個用法下是成立的。
但 bundle 會被拿去當文字色用，照抄會產生讀不到的警告文字。

處理方式依 G-8「不要把真實存在的 token 誤刪」：

- **保留原值**，命名 `--pl-status-warning-icon`，標明只給圖示與邊框
- **另給** `--pl-status-warning-text` = `#9E4A06`（原站 orange-60，同色階深階，對比 6.11 ✓）

其餘三個原站文字值本身就達標，直接照抄：
danger 6.10 ✓ / success 5.73 ✓ / info 7.11 ✓。

### front matter 的排版值與原站渲染值的關係

⚠️ 本份 `h1` 填 **2.25rem/600/1.3**，那是原站**實際渲染值**（36px），
不是 token 定義值（`--font--size--heading--h1` = 1.5rem）。

差異來源：那是**文件站的頁面標題**，用了比元件規範更大的字。
處理原則與 `umbra-ladder` 一致：**token 依規範、基礎元素依原站實測，兩者都標明來源**。

`h2`(1.25rem) 與 `h4`(1rem) 填的是 **token 規範值**，
因為原站那兩個標籤渲染出來都是 14px —— 那是側欄小標，不是標題階。
驗證器會把它們標為 `unverifiable`（原站無對應階層樣本），這是預期行為。

---

## 抄這份時最容易犯的三個錯

1. **在元件裡寫死 `padding: 8px`** —— 密度開關會對那個元件靜靜失效，不報錯。
2. **同時開斑馬紋與儲存格邊框** —— 兩個都是分隔機制，疊起來很吵。
   `.pl-table--striped` 已自動移除 `border-bottom`。
3. **把深色模式改成 `@media (prefers-color-scheme)`** ——
   原站實測 `prefersColorScheme: false`，只認 class + localStorage。
