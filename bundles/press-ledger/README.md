# Press Ledger

資料密集介面的設計語言，重點在**間距的三層間接**與**表格優先**的元件集。

- **風格分類**：`data-dense`
- **來源**：[patternfly.org](https://api.example.com/components/table)（Red Hat PatternFly v6）
- **擷取日期**：2026-09-07
- **字型**：不內嵌（見 `.no-webfonts`）

---

## 為什麼這份要存在？

本庫原有 31 份資產，量過之後發現一整個維度是空的：

| 量到的東西 | 結果 |
|---|---|
| 31 份 capture 裡的 `table` / `tr` / `td` 元素 | **全部 0 個** |
| 31 個 bundle 裡含表格樣式的 | 只有 3 個，各僅 2–3 條規則 |
| 出現 `density` / `compact` 概念的 | 只有 `carbon-enterprise`，4 次 |

**「資料密集介面」在這個庫裡完全缺席。**
既有資產都是行銷頁、文件站、作品集 —— 一屏一個重點、大量留白。
沒有一份回答得了「一頁要塞 200 列資料時，間距怎麼定」。

---

## 🔴 三件最該知道的事

### 1. 間距是三層間接，不是一張尺標

```
L3 語意角色階  ──→  L2 t-shirt 階  ──→  L1 數字階
   (26 個)            (8 個)             (8 個)

control--vertical--compact  →  xs  →  100 = 4px
```

實測原站：L1 = 8 個、L2 = 8 個、L3 = 26 個，
**26 個 L3 token 每一個都恰好走滿三層**（深度 3，無例外）。

已用 `scripts/_pf-density-check.mjs` 在原站 CSS 上驗過，見下方「識別度怎麼驗」。

### 2. 密度切換 = 換對應，不是換數值

這是本份最容易被抄錯的地方。

```css
/* ❌ 一般做法：直接改數值 */
.compact td { padding: 4px 8px; }

/* ✅ 本份做法：把角色重新指到低一階 */
.pl-density-compact {
  --pl-space-control-v-default: var(--pl-space-control-v-compact);
  --pl-space-control-h-default: var(--pl-space-control-h-compact);
}
```

實測 7 對 compact/default，**7/7 指向不同的 t-shirt 階**：

| 角色 | compact | default |
|---|---|---|
| `control--vertical` | xs (4px) | sm (8px) |
| `control--horizontal` | sm (8px) | md (16px) |
| `action--horizontal` | md (16px) | lg (24px) |
| `gap--group-to-group--h` | sm (8px) | **2xl (48px)** |

**尺標本身永遠不動**，動的只是「角色指到哪一階」。
所以切 compact 不會冒出尺標外的新數字，節奏依然對得齊。

用法是加在**容器**上，元件完全不需要參數：

```html
<div class="pl-density-compact">
  <!-- 裡面所有元件自動變密 -->
</div>
```

### 3. 預設是深色，淺色是加 class

用全新的 headless profile（無 localStorage）開啟原站，
`<html>` 實得 `class="pf-v6-theme-dark"` —— **深色是新訪客看到的預設**。
（服務端 HTML 本身沒有這個 class，是 JS 在 runtime 加的。）

所以本份的 `:root` 是深色，淺色要加 `.pl-theme-light`：

```html
<body class="pl-theme-light">  <!-- 不加就是深色 -->
```

⚠️ 機制實測 `prefersColorScheme: false` —— 原站**只認 class + localStorage**，
不看系統偏好。**不要把它改成 `@media (prefers-color-scheme)`**，
那會讓主題切換在原站的操作方式下失效。

⚠️ 深色主題的品牌色是**淺藍 `#92C5F9`**，不是 `#0066CC`
（後者在 `#151515` 上對比只有 2.8）。所以品牌底上的文字用
`--pl-on-brand`（深藍 `#003366`，對比 6.95）而**不是白色**（白字只有 1.81）。

### 4. 分層靠邊框與背景階，不靠陰影

實測原站 `shadows` 只有 **2 種**，且都用在浮層（選單、彈出層）。
圓角實測 `0px` 出現 **3640 次**，`6px` 302 次 —— 直角是壓倒性預設。

這不是「陰影不足」，是刻意的：
**幾百列資料每列都有陰影會糊成一團。**

要表達層級請用 `--pl-bg-surface` / `--pl-bg-page` / `--pl-bg-raised` 這組背景階，
以及 `--pl-border` / `--pl-border-strong` / `--pl-border-bold` 這組線階。
**不要幫表格加圓角或陰影。**

---

## 這份跟庫裡其他 bundle 有什麼不同？

| | 一般 bundle | `press-ledger`（本份）|
|---|---|---|
| 內文字級 | 16px 起跳 | **14px**（畫面要留給資料）|
| h1 : 內文 | 3 倍以上（editorial 類）| **1.71 倍**（24px : 14px）|
| 標題字重 | 700 | **400**（靠字級與位置分，不靠加粗）|
| 圓角 | 8–16px 常見 | **0px 為主**（3640 次）|
| 陰影 | 表達層級 | **只用於浮層**（全站 2 種）|
| 連結 | 無底線，靠顏色 | **有底線**（儲存格裡周圍全同色文字）|
| 預設主題 | 淺色 | **深色**（原站新訪客預設）|
| 間距 | 一張尺標 | **三層間接 + 語意角色** |

---

## 識別度怎麼驗？（G-23）

五支通用驗證器都不會問「三層間接是不是真的」——
它們只驗 bundle 內部有沒有自相矛盾。

所以另寫了 `scripts/_pf-density-check.mjs`（跑在原站擷取的 CSS 上）：

```
=== 三層間接結構 ===
L1 數字階（字面 rem）    8 個
L2 t-shirt 階（→ L1）    8 個
L3 語意角色階（→ L2）    26 個

=== L3 → 最終 px（每個都要走滿三層）===
✓ 26/26 深度皆為 3

=== compact ≤ default ===
✓ 7/7

=== L1 單調遞增 ===
✓ 100=4px 200=8px 300=16px 400=24px 500=32px 600=48px 700=64px 800=80px

=== compact 與 default 指向不同階 ===
✓ 7/7 —— 密度切換 = 換對應，不是換數值

✓ 全數通過
```

---

## ⚠ 哪些是拆到的，哪些是補的

**這份文件嚴格區分「實測」與「推論」**（G-7）。

| 內容 | 來源 |
|---|---|
| 三層間接、26/8/8 的數量、7 對 compact 對應 | **實測**（原站 CSS，腳本驗過）|
| 色階、字級、行高、圓角、線寬 | **實測**（原站 token 解析值）|
| 浮層 156px / radius 10px / shadow / z-index 9999 | **實測**（interactive.json 探針）|
| 斷點 576/768/992/1200/1450、側欄 254px、容器 1224px | **實測**（responsive.json）|
| 深色模式用 class 而非 media query | **實測**（theme-modes.json：`prefersColorScheme: false`）|
| `.pl-panel` 卡片 | 🔴 **推的**。原站 Table 頁實測 **0 個 `pf-v6-c-card`**（不是抓失敗，是真的沒有）。依「邊框 + 表面色」的既有語言推出來 |
| `--pl-num-up/down/flat` 升降色 | 🔴 **補的**。原站是通用 DS，沒有財經語意。沿用它的 green-60 / red-60 |
| `--pl-numeric` (tabular-nums) | 🔴 **補的**。原站全站只有 5 處 `font-variant-numeric`，但表格 bundle 沒有它不能用 |
| `--pl-status-warning-text` | 🔴 **改的**。見下 |

### warning 文字色為什麼不照抄

原站 `--pf-t--global--text--color--status--warning--default` 解析後是 `#DCA614`，
**實測對 `#FFFFFF` 的對比只有 2.21**，不到 WCAG AA 的 4.5。

它在原站主要用於**圖示與邊框**（圖示只需 3.0），那樣是成立的 ——
但 bundle 會被拿去當文字色用，照抄會產生讀不到的警告文字。

處理方式（依 G-8「不要把真實存在的 token 誤刪」）：

- **保留原值**，命名為 `--pl-status-warning-icon`，標明只給圖示與邊框
- **另給** `--pl-status-warning-text` = `#9E4A06`（原站 orange-60，同一條色階的深階，對比 6.11 ✓）

其餘三個狀態色原站文字值本身就達標，直接照抄：
danger 6.10 ✓ / success 5.73 ✓ / info 7.11 ✓。

---

## 檔案結構

```
press-ledger/
├── styles.css                   ← 統一入口，只 import 這支
├── tokens/
│   ├── colors.css               背景階 / 文字階 / 邊框階 / 狀態三用途
│   ├── density.css              🔴 招牌：三層間接 + 密度開關 + 形狀 + 斷點
│   └── typography.css           字級（14px 內文）+ 等寬數字工具
├── components/
│   ├── components.css           表格為主的元件樣式
│   └── components.bundle.js     15 個元件，零相依，window.PressLedger
└── examples/
    ├── ui-kit.html              全元件 + 密度對照 + 三層視覺化
    └── console.html             實際的管理後台版面
```

⚠ `@import` 順序不可調換：`colors → density → typography`
（typography 的 h1 margin 用到 density 的 gap token；
`.pl-num--up/down` 用到 colors 的 `--pl-num-*`）。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<div id="app"></div>
<script>
  document.getElementById('app').innerHTML = PressLedger.Table({
    columns: [
      { label: 'Service', sort: 'ascending' },
      { label: 'Status' },
      { label: 'Requests', numeric: true }
    ],
    rows: [
      ['api-gateway', { text: 'Running', status: 'success' }, '1,284,003'],
      ['auth-service', { text: 'Degraded', status: 'warning' }, '842,110']
    ],
    striped: true
  });
</script>
```

元件：`Table` `Toolbar` `Button` `ButtonGroup` `Field` `Input` `Label` `Dot`
`Num` `Panel` `Menu` `Pagination` `Divider` `DescList` `Stack`

---

## 抄這份時最容易犯的三個錯

1. **在元件裡寫死 `padding: 8px`** —— 密度開關會對那個元件靜靜失效，不會報錯。
   一律用 `--pl-space-<角色>` token。
2. **同時開斑馬紋與儲存格邊框** —— 兩個都是分隔機制，疊起來很吵。
   `.pl-table--striped` 已自動移除 `border-bottom`。
3. **把主題切換改成 `@media (prefers-color-scheme)`** ——
   原站實測 `prefersColorScheme: false`，只認 class + localStorage。
   改成 media query 會讓它在原站的操作方式下失效。
4. **在品牌底上寫死白字** —— 深色主題的品牌色是淺藍，
   白字對比只有 1.81。一律用 `var(--pl-on-brand)`。
