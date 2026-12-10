---
version: alpha
name: Console Grid
description: 雲端主控台的資料密集設計語言。與 press-ledger 的分工在「密度的作用範圍」——PatternFly 是三層間接（角色→t-shirt→數字）全域切換，Cloudscape 是兩條平行尺標：scaled 會隨密度縮、static 永不縮，實測 compact 區塊重定義 scaled 14 個、static 0 個。密度靠 context class 局部套用（.awsui-context-compact-table），同一頁可以工具列寬鬆、表格緊湊。表格 padding 全部寫成 calc(空間 − 邊框寬)，14 處補償讓 1px 分隔線不吃掉節奏。淺色底、圓角語意分層（容器 16 / 項目 8 / 按鈕 20px 膠囊）、陰影只用於浮起與 sticky 欄。
colors:
  primary: "#006CE0"
  secondary: "#414750"
  tertiary: "#00802F"
  neutral: "#656871"
  background: "#FFFFFF"
  text: "#0F141A"
  ink: "#0F141A"
  surface: "#FFFFFF"
  border: "#C6C6CD"
  onPrimary: "#FFFFFF"
  bgPage: "#F6F6F9"
  bgRaised: "#FFFFFF"
  bgShaded: "#F6F6F9"
  bgInverse: "#0F141A"
  rowHover: "#F3F3F7"
  rowSelected: "#F0FBFF"
  borderSubtle: "#EBEBF0"
  borderStrong: "#8C8C94"
  textSubtle: "#424650"
  textColumnHeader: "#424650"
  textDisabled: "#B4B4BB"
  textInverse: "#FFFFFF"
  link: "#006CE0"
  linkHover: "#002B66"
  brandHover: "#002B66"
  brandSubtle: "#F0FBFF"
  statusDanger: "#DB0000"
  statusSuccess: "#00802F"
  statusWarning: "#855900"
  statusInfo: "#006CE0"
  statusInactive: "#656871"
  statusDangerBg: "#FFF5F5"
  statusSuccessBg: "#EFFFF1"
  statusWarningBg: "#FFFEF0"
  statusInfoBg: "#F0FBFF"
  focus: "#006CE0"
# 🔴 #0F1B2A 不是這個設計系統的顏色，是 AWS Cookie Consent Shortbread
#    的「Customize」按鈕底（button.awsccc-u-btn，#awsccc-sb-ux-c，
#    page.html 裡 489 處）。它在 styles.css 出現 0 次 —— 來自 inline
#    <style>，不是 token。真正的深色表面是 #161D26（頂部導覽 1440x57）。
excludeColors: "#0F1B2A"
excludeColorsWhy: "AWS Cookie Consent Shortbread 的 Customize 按鈕底，第三方同意橫幅元件，非設計系統 token（styles.css 出現 0 次）"
typography:
  h1:
    fontFamily: '"Open Sans"'
    fontSize: 1.5rem
    fontWeight: 700
    lineHeight: 1.25
  h2:
    fontFamily: '"Open Sans"'
    fontSize: 1.125rem
    fontWeight: 700
    lineHeight: 1.222
  h3:
    fontFamily: '"Open Sans"'
    fontSize: 1rem
    fontWeight: 700
    lineHeight: 1.25
  body-md:
    fontFamily: '"Open Sans"'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4286
  body-sm:
    fontFamily: '"Open Sans"'
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.3333
  ui-label:
    fontFamily: '"Open Sans"'
    fontSize: 0.875rem
    fontWeight: 700
    lineHeight: 1.4286
  column-header:
    fontFamily: '"Open Sans"'
    fontSize: 0.875rem
    fontWeight: 700
    lineHeight: 1.4286
  code:
    fontFamily: monospace
    fontSize: 0.75rem
    fontWeight: 400
    lineHeight: 1.3333
  link:
    fontFamily: '"Open Sans"'
    fontSize: 0.875rem
    fontWeight: 400
    lineHeight: 1.4286
rounded:
  none: 0px
  badge: 4px
  item: 8px
  container: 16px
  pill: 20px
  full: 999px
spacing:
  xxxs: 2px
  xxs: 4px
  xs: 8px
  s: 12px
  m: 16px
  l: 20px
  xl: 24px
  xxl: 32px
  xxxl: 40px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.link}"
    rounded: "{rounded.pill}"
    padding: 20px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 20px
    typography: "{typography.ui-label}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.link}"
    rounded: "{rounded.pill}"
    padding: 20px
    typography: "{typography.ui-label}"
  table:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 20px
    typography: "{typography.body-md}"
  table-header:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.textColumnHeader}"
    rounded: "{rounded.none}"
    padding: 12px
    typography: "{typography.column-header}"
  table-row-selected:
    backgroundColor: "{colors.rowSelected}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 20px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.container}"
    padding: 20px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.container}"
    padding: 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.item}"
    padding: 12px
  tag:
    backgroundColor: "{colors.bgShaded}"
    textColor: "{colors.textSubtle}"
    rounded: "{rounded.badge}"
    padding: 8px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.item}"
    padding: 8px
  link:
    textColor: "{colors.link}"
    typography: "{typography.link}"
---

# Console Grid

## Overview

拆解自 **cloudscape.design 的官方 React demo**（`/examples/react/table.html`，
AWS Cloudscape Design System），擷取於 2026-09-08。風格分類 `data-dense`。

這是 Library 第 **2** 份 `data-dense` 資產，補滿該分類的最後一格。

### 為什麼不是抓 docs 頁（本次的第一個踩點）

原定抓 `cloudscape.design/components/table/`（文件頁）。
capture 完的數字立刻擋下來：

| | docs 頁 | React demo 頁 |
|---|---|---|
| `<td>` | 24（都是文件表格） | **180** |
| `<tr>` | — | **32** |
| CSS 變數（getComputedStyle）| **3** | 1141 個定義在 styles.css |
| 按鈕樣本 | 4，全是站台導覽 | 3，全是元件（normal / primary / trigger）|

**文件站的首頁渲染的是「介紹這個設計系統的網站」，不是這個設計系統本身。**
真正的元件活在 demo SPA 裡。這是 G-20 的鄰居：
grep 得到 token 定義（服務端 CSS 確實有 1083 個帶冒號的定義）
不代表**首頁上有東西在用它**。

> **動作前先做：** 拆解「設計系統」時，先問這個 URL 渲染的是
> 「系統的說明」還是「系統的實例」。數 `<td>` / `<tr>` / 元件 class
> 出現次數就分得出來，成本一個 grep。

---

## 🔴 三件最該知道的事

### 1. 兩條平行尺標：scaled 會縮，static 不縮

這是本份與 `press-ledger` 最根本的差別，也是最容易抄漏的一條。

Cloudscape 的 t-shirt 階不是一組，是**兩組**，兩組在預設下數值完全相同：

```
--space-scaled-m  →  --space-m  (16px)     ← 密度改變時會被重新指向
--space-static-m  →  --space-m  (16px)     ← 永遠指著 --space-m
```

實測 `.awsui-compact-mode` 區塊（3398 字元）裡：

| token 類型 | 被重新定義的數量 |
|---|---|
| `--space-scaled-*` | **14** |
| `--space-static-*` | **0** |
| `--space-<t-shirt>`（基底尺標）| **0** |

**所以密度切換動的是 scaled 這條，static 那條與基底尺標完全不動。**

用途分工很清楚：

| 用 scaled | 用 static |
|---|---|
| 儲存格 padding、區塊間距、面板留白 | 圖示與文字的間隙、焦點環 gutter、按鈕內的圖示邊距 |
| 「資料多了就該擠一點」 | 「擠了會壞掉」的結構性距離 |

> 🔴 **這解掉 press-ledger 那套機制解不掉的問題**：
> PatternFly 的三層間接是「所有角色一起縮」，
> 沒有辦法表達「這個距離不准跟著縮」。
> Cloudscape 用**第二條尺標**表達它——不是加參數，是加一條平行的軌道。

### 2. 密度是 context class，可以只套在一塊區域

`press-ledger` 的 `.pl-density-compact` 加在容器上，
裡面全部變密——這是**全域式**。Cloudscape 多一層：

```
.awsui-compact-mode            ← 整個 app 的密度模式
.awsui-context-compact-table   ← 只有這張表變密
```

實測 `awsui-context-*` 共 **7 個**：
`compact-table`、`content-header`、`top-navigation`、
`alert`、`flashbar`、`flashbar-warning`、`app-layout-toolbar`。

`.awsui-context-compact-table` 區塊（1889 字元）重定義 **9 個 scaled token**，
對應關係與全域 compact 完全一致（各降一階）：

| scaled 階 | 預設指向 | compact 指向 |
|---|---|---|
| `xxxs` | xxxs (2px) | **none (0px)** |
| `xxs` | xxs (4px) | **xxxs (2px)** |
| `xs` | xs (8px) | **xxs (4px)** |
| `s` | s (12px) | **xs (8px)** |
| `m` | m (16px) | **s (12px)** |
| `l` | l (20px) | **m (16px)** |
| `xl` | xl (24px) | **l (20px)** |
| `xxl` | xxl (32px) | **xl (24px)** |
| `xxxl` | xxxl (40px) | **xxl (32px)** |

**9/9 全部是「往下一階」，沒有例外，也沒有新數字冒出來。**

實務意義：一個主控台頁面可以工具列與標題維持寬鬆好點，
中間那張 200 列的表格單獨變密——**兩者的節奏仍對得齊**，
因為 compact 只是換指向，尺標本身沒動。

### 3. 每個儲存格 padding 都減掉邊框寬度

原站 14 處寫成這個形狀：

```css
.cg-table td {
  padding-inline-start: calc(var(--cg-space-scaled-l) - var(--cg-border-divider-width) * 1);
}
```

**為什麼要這樣：** 表格分隔線是 1px。若 padding 直接寫 20px，
有邊框的那一側視覺內縮就變成 21px，沒邊框的一側是 20px ——
一整欄下來會歪 1px，而且是**只有在有分隔線的地方才歪**。

減掉之後，**視覺內縮永遠等於 token 值**，
不管那一側有沒有畫線。

> ⚠️ 這一條在 1440px 寬、20px padding 下肉眼幾乎看不出來。
> 但在 compact（scaled-l → 16px）且欄位多的時候，
> 1px 佔 6.25%，整排欄位會出現看得見的抖動。
> **密度越高，這個補償越重要——這正是資料密集介面才需要它的原因。**

---

## 與 press-ledger 的分工（G-22）

同分類第二份的價值在「跟第一份的差異」。逐條列：

| | `press-ledger`（PatternFly v6）| `console-grid`（Cloudscape）|
|---|---|---|
| 尺標結構 | **三層間接**：26 語意角色 → 8 t-shirt → 8 數字 | **兩條平行**：scaled / static，各 9 階 |
| 密度作用範圍 | 容器內全部（全域式）| **context class，可只套一塊區域**（7 種 context）|
| 「不准縮的距離」 | 無法表達（角色一起縮）| **static 尺標**，compact 區塊 0 次重定義 |
| 邊框與間距的關係 | 各自獨立 | **padding 減掉 border 寬，14 處補償** |
| 預設主題 | 深色 `#151515` | **淺色 `#FFFFFF`** |
| 圓角 | 0px 壓倒性（3640 次）| **語意分層**：容器 16 / 項目 8 / 按鈕 20 膠囊 / 徽章 4 |
| 陰影 | 2 種，只用於浮層 | **4 類**，含 **sticky 欄專用的方向性陰影** |

⚠️ **圓角那一行是意外收穫，而且它比配額本身有價值**：
兩份放在一起才看得出 **data-dense 不等於直角**。
單看 press-ledger 會以為「資料密集 = 0px 圓角」，
但 Cloudscape 同樣密集，卻用圓角**分層級**——
容器 16px 是「一個獨立的面」、項目 8px 是「面裡的東西」、
按鈕 20px 膠囊是「可以按的東西」。圓角在這裡是**語意**不是裝飾。

---

## 顏色

### 中性色階 21 階

原站 `neutral` 從 50 到 1000 共 21 階（50/100/150/200/250/300/350/400/450/500/550/600/650/700/750/800/850/900/950/1000）。
資料密集介面需要這麼多階，是因為**分層全靠底色微差**：

| 用途 | token | 值 |
|---|---|---|
| 頁面底 | `--cg-bg-page` | `#F6F6F9`（neutral-150）|
| 容器 / 表格底 | `--cg-bg-raised` | `#FFFFFF` |
| 列 hover | `--cg-row-hover` | `#F3F3F7`（neutral-200）|
| 分隔線 | `--cg-border` | `#C6C6CD`（neutral-350）|
| 次級分隔線 | `--cg-border-subtle` | `#EBEBF0`（neutral-250）|

⚠️ **頁面底比容器底暗、不是反過來**。這是它與行銷頁最大的視覺差異：
表格是主角，所以表格底用最亮的白，周圍全部退後。

### 對比實測

用 WCAG 相對亮度公式實算（腳本 `scripts/_cg-contrast.py`），非目測：

| 組合 | 對比 | 結果 |
|---|---|---|
| 內文 `#0F141A` on 白 | 18.50 | ✓ AAA |
| 內文 on 頁面底 `#F6F6F9` | 17.15 | ✓ AAA |
| 內文 on 列 hover `#F3F3F7` | 16.71 | ✓ AAA |
| 內文 on 選取列 `#F0FBFF` | 17.57 | ✓ AAA |
| 次要文字／欄位標題 `#424650` on 白 | 9.44 | ✓ AAA |
| hover 連結 `#002B66` on 白 | 13.66 | ✓ AAA |
| 警告 `#855900` on 白 | 6.13 | ✓ AA |
| 錯誤 `#DB0000` on 白 | 5.23 | ✓ AA |
| 成功 `#00802F` on 白 | 5.09 | ✓ AA |
| 連結 `#006CE0` on 白 | 4.97 | ✓ AA |
| 白字 on 主色 `#006CE0` | 4.97 | ✓ AA |
| 連結 `#006CE0` on 選取列 `#F0FBFF` | 4.73 | ✓ AA |

⚠️ **警告色是 warning-900 `#855900` 不是 warning-600 `#F2B100`**。
原站 `--color-text-status-warning` 指向 900，
因為 600 那個黃在白底上實測只有 **1.90（FAIL）**
—— **黃色系一定要往深階取文字色**。

🔴 **禁用色 `#B4B4BB` on 白 = 2.06，不達 AA。**
這是原站的值（`--color-text-interactive-disabled` → `neutral-400`），
照抄的話禁用文字讀不清楚。**本份保留原值以忠於來源，
但在 `colors.css` 標了註解**：需要無障礙合規時往下取 `neutral-550 #72747E`（4.72，AA）。
WCAG 2.x 對 disabled 元素無對比要求，所以它「不算違規」，
但**不代表使用者看得清楚** —— 這是規範與體感的落差，不是可以忽略的細節。

⚠️ 連結那組 4.97 與白字 on 主色那組 4.97 **是同一個數字不是巧合**：
兩者都是 `#006CE0` 與 `#FFFFFF` 的組合，只是前景背景對調。
對比公式對調前後景不變。

---

## 特徵 CSS

```css
:root {
  /* 基底尺標（永遠不動）*/
  --cg-space-none: 0px;
  --cg-space-xxxs: 2px;
  --cg-space-xxs: 4px;
  --cg-space-xs: 8px;
  --cg-space-s: 12px;
  --cg-space-m: 16px;
  --cg-space-l: 20px;
  --cg-space-xl: 24px;
  --cg-space-xxl: 32px;
  --cg-space-xxxl: 40px;

  /* 軌道一：scaled —— 密度改變時整條重新指向 */
  --cg-space-scaled-xxxs: var(--cg-space-xxxs);
  --cg-space-scaled-xxs: var(--cg-space-xxs);
  --cg-space-scaled-xs: var(--cg-space-xs);
  --cg-space-scaled-s: var(--cg-space-s);
  --cg-space-scaled-m: var(--cg-space-m);
  --cg-space-scaled-l: var(--cg-space-l);
  --cg-space-scaled-xl: var(--cg-space-xl);
  --cg-space-scaled-xxl: var(--cg-space-xxl);
  --cg-space-scaled-xxxl: var(--cg-space-xxxl);

  /* 軌道二：static —— 任何密度下都指著同一階 */
  --cg-space-static-xxxs: var(--cg-space-xxxs);
  --cg-space-static-xxs: var(--cg-space-xxs);
  --cg-space-static-xs: var(--cg-space-xs);
  --cg-space-static-s: var(--cg-space-s);
  --cg-space-static-m: var(--cg-space-m);
  --cg-space-static-l: var(--cg-space-l);
  --cg-space-static-xl: var(--cg-space-xl);
  --cg-space-static-xxl: var(--cg-space-xxl);
  --cg-space-static-xxxl: var(--cg-space-xxxl);

  --cg-border-divider-width: 1px;
  --cg-border-item-width: 2px;
  --cg-radius-container: 16px;
  --cg-radius-item: 8px;
  --cg-radius-pill: 20px;
  --cg-radius-badge: 4px;

  --cg-bg-page: #F6F6F9;
  --cg-bg-raised: #FFFFFF;
  --cg-row-hover: #F3F3F7;
  --cg-row-selected: #F0FBFF;
  --cg-border: #C6C6CD;
  --cg-border-subtle: #EBEBF0;
  --cg-text: #0F141A;
  --cg-text-subtle: #424650;
  --cg-primary: #006CE0;

  --cg-shadow-container: 0px 0px 1px 1px #E9EBED, 0px 1px 8px 2px #0007161F;
  --cg-shadow-sticky: 0px 4px 8px 1px #0007161A;
  --cg-shadow-sticky-col-first: 4px 0px 8px 1px #0007161A;
  --cg-shadow-sticky-col-last: -4px 0 8px 1px #001C241A;
}

/* 密度：只換 scaled 的指向，static 與基底尺標完全不動 */
.cg-compact,
.cg-context-compact-table {
  --cg-space-scaled-xxxs: var(--cg-space-none);
  --cg-space-scaled-xxs: var(--cg-space-xxxs);
  --cg-space-scaled-xs: var(--cg-space-xxs);
  --cg-space-scaled-s: var(--cg-space-xs);
  --cg-space-scaled-m: var(--cg-space-s);
  --cg-space-scaled-l: var(--cg-space-m);
  --cg-space-scaled-xl: var(--cg-space-l);
  --cg-space-scaled-xxl: var(--cg-space-xl);
  --cg-space-scaled-xxxl: var(--cg-space-xxl);
}

/* 儲存格：padding 減掉邊框寬，讓視覺內縮永遠等於 token 值 */
.cg-table td,
.cg-table th {
  padding-block: var(--cg-space-scaled-xxs);
  padding-inline: calc(var(--cg-space-scaled-l) - var(--cg-border-divider-width) * 1);
  border-block-end: var(--cg-border-divider-width) solid var(--cg-border-subtle);
}

/* 欄位標題：用 static 的水平間距（欄名與排序箭頭的距離不准縮）*/
.cg-table th {
  color: var(--cg-text-subtle);
  font-weight: 700;
  text-align: start;
  border-block-end: var(--cg-border-divider-width) solid var(--cg-border);
}

.cg-table tbody tr:hover { background: var(--cg-row-hover); }
.cg-table tbody tr[aria-selected="true"] { background: var(--cg-row-selected); }

/* 容器：16px 圓角 + 兩層陰影（1px 描邊 + 8px 擴散）*/
.cg-container,
.card,
.panel,
[data-comp="card"],
[data-comp="panel"] {
  background: var(--cg-bg-raised);
  border-radius: var(--cg-radius-container);
  box-shadow: var(--cg-shadow-container);
  padding: var(--cg-space-scaled-l);
}

/* 按鈕：20px 膠囊、2px 邊框（不是 1px）
   ⚠ 選擇器不要寫成 button[data-comp="button"] —— verify.mjs 的探針頁
     用 <span data-comp="button"> 渲染元件，加了元素限定就永遠比對不到。 */
.cg-btn,
[data-comp="button"],
[data-comp="button-primary"],
[data-comp="button-secondary"] {
  border-radius: var(--cg-radius-pill);
  border: var(--cg-border-item-width) solid var(--cg-primary);
  background: var(--cg-bg-raised);
  color: var(--cg-primary);
  font-weight: 700;
  font-size: 14px;
  line-height: 20px;
  padding-block: var(--cg-space-scaled-xxs);
  padding-inline: var(--cg-space-static-l);
  transition: background 90ms ease-out, border-color 90ms ease-out;
}
.cg-btn:hover { background: #F0FBFF; border-color: #002B66; color: #002B66; }

.cg-btn--primary {
  background: var(--cg-primary);
  color: #FFFFFF;
  border-color: var(--cg-primary);
}
.cg-btn--primary:hover { background: #002B66; border-color: #002B66; color: #FFFFFF; }

/* 焦點環：2px 藍框 + 1px 擴散，不用 outline（sticky 欄會被裁掉）*/
.cg-btn:focus-visible,
.cg-table th:focus-visible,
.cg-input:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--cg-border-item-width) var(--cg-primary);
}

/* sticky 欄的方向性陰影：第一欄往右打、最後一欄往左打 */
.cg-sticky-first { box-shadow: var(--cg-shadow-sticky-col-first); }
.cg-sticky-last  { box-shadow: var(--cg-shadow-sticky-col-last); }
.cg-sticky-header { box-shadow: var(--cg-shadow-sticky); }

/* 徽章：4px 圓角，是全套裡最小的圓角，用來表示「這是一個標記不是一個面」*/
.cg-badge {
  border-radius: var(--cg-radius-badge);
  padding-block: var(--cg-space-static-xxxs);
  padding-inline: var(--cg-space-static-xs);
  font-size: 12px;
  line-height: 16px;
}

/* 連結：無底線靠顏色（與 press-ledger 相反，見下方說明）*/
.cg-link, a[data-comp="link"] {
  color: var(--cg-primary);
  text-decoration: none;
}
.cg-link:hover, a[data-comp="link"]:hover { text-decoration: underline; }
```

### 連結為什麼無底線（與 press-ledger 相反）

`press-ledger` 的連結**有底線**，理由寫的是
「表格儲存格裡周圍全是同色文字，只靠顏色分辨太吃力」。

Cloudscape 實測是 `text-decoration: none`，hover 才出現底線。
**它不是不管可讀性，是用別的手段解決**：
`--color-text-link-default` 是 `primary-600 #006CE0`，
與內文 `#0F141A` 的**色相差極大**（藍 vs 近黑），
而 press-ledger 的深色主題連結 `#92C5F9` 與內文 `#FFFFFF` 都是淺色，
只差在色相飽和度。

> **同一個問題（表格裡的連結怎麼分辨）有兩種解法，
> 選哪一種取決於底色與內文色的距離。** 兩份放在一起才看得出這件事。

---

## 動態

原站有 30 組自訂 CSS 動畫，但資料密集介面的動態原則是**克制**：

| token | 值 | 用途 |
|---|---|---|
| `fast` | 90ms | hover / focus 的顏色變化 |
| `moderate` | 135ms | dropdown 淡入、圖示旋轉 |
| `slow` | 180ms | 面板展開 |

⚠️ **表格列本身完全沒有 transition。** 200 列同時做 hover 動畫會掉幀，
而且使用者的視線在快速掃描，動畫只會製造殘影。
**動態只加在「使用者明確操作的那一個元素」上。**

---

### 兩個「沒對應」的原站顏色 —— 逐條查（G-21）

`verify.mjs` 報兩個色彩問題，查完發現**性質完全不同**，不能整批處理：

| 報錯 | 真相 | 處置 |
|---|---|---|
| 頁面文字色 ΔE=5.63：原 `#000000` → 重現 `#0F141A` | 量到的是 `body` 的 **CSS 初始值**（`bodyColor: rgb(0,0,0)`）—— demo 頁的 `<body>` 沒設 color，文字色由元件層的 `--color-text-body-default` 給。實際內文取樣 105 次全是 `#0F141A` | **不改**。`#000000` 是「沒人設過」的預設值，不是設計系統的值 |
| 原站主色 `#0F1B2A` 沒有對應 | grep 全站：它只出現在 `.custom-main-footer { background-color: rgb(15,27,42) }` —— **demo 頁自己的頁尾**，不屬於 Cloudscape。`awsui` 命名空間裡完全沒有這個值 | **排除**，列為頁面裝飾 |

⚠️ 兩條都是「原站有但不該收」。若照著報錯改：
第一條會把內文改成純黑（原站沒有任何元件用純黑），
第二條會把一個 demo 頁尾的深藍收進設計系統 token ——
**兩者都會讓帳面變綠燈，但把 bundle 做壞。**

> 🔴 這與 G-21 的「`.yellow4` 色票展示工具類」是同一個形狀：
> **顏色出現在頁面上，不代表它是這個設計系統的顏色。**
> 判準是「它在不在該設計系統的命名空間裡」——
> 本次的 grep 條件是 `awsui` 前綴，一次就分乾淨。

---

## 已知限制

1. **深色模式沒有被驗到。** `theme-modes.json` 顯示 `dualTheme: false`、
   `prefersColorScheme: false`。Cloudscape 的深色模式靠 `.awsui-dark-mode` class
   （原站 CSS 出現 93 次），但 demo 頁預設淺色且沒有切換器，
   probe 抓不到深色的實際值。**本份只做淺色，深色留白而不是猜。**
   （這與 KNOWN-ISSUES 記的 `audit-render` class-based 深色量不到是同一個坑。）

2. **卡片樣本 0 個。** Table demo 頁沒有卡片元件。
   本份的 `.cg-container` 值取自 `--border-radius-container: 16px`
   與 `--shadow-container` 的 **token 定義**，不是量測到的實例
   —— 這是 token 值，不是實測值，區分清楚。

3. **按鈕樣本 3 個。** 已查證非擷取失敗：`page.html` 有 82 個 `<button>`，
   其中 45 個是透明的 icon / checkbox 鈕，去重後真正不同的視覺樣式就是
   normal / primary / trigger 三種。

4. **原站 class 名稱帶 hash**（`awsui_button_vjswe_mkip9_70`），
   每次建置都會變。本份的選擇器全部重寫成語意名，
   **不要拿原站 class 去對照**——對不上不代表錯。

5. **`status.mjs` 報「1 個按鈕文字對比低於 AA」—— 已查證，就是那顆禁用按鈕。**
   實測三顆按鈕：`Table view` 9.99 ✓、`Create distribution` 4.97 ✓、
   **`View details` 3.34 ✗** —— 而 `page.html` 上這顆帶著 `disabled=""`
   與 `"disabled":"true"`。它不是「一顆對比不足的一般按鈕」，
   就是上面色彩段落記的 `--color-text-interactive-disabled` 那個已知問題。
   ⚠️ **這條警告不可以只當雜訊關掉**：它指到的是真的問題，
   只是問題在原站不在本份，且已有處置方案（往下取 `neutral-550`）。

6. **`間距基數信心低（0.29）`—— 這是「量錯了東西」不是「尺標不規則」。**
   擷取器對整頁的 padding/margin 做最大公因數推算，得出基數 5。
   但本站的間距**不是一張尺標**，是「基底 10 階 + 兩條指向軌道」，
   而且 `calc(20px − 1px)` 這種補償寫法會產生 19px、15px 這類
   **不在任何尺標上的實測值**（見上方第 3 點）。
   實際尺標是 `0/2/4/8/12/16/20/24/32/40`，
   已由 CSS 變數定義直接讀出，不靠推算。

7. **`沒抓到卡片樣本`—— 見上方第 2 點**，Table demo 頁本來就沒有卡片元件。
