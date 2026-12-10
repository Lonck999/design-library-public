# Foundry Grid

字體鑄造廠的排版系統：14 欄網格、語意標題與內文同為 16px、展示字用 `vw`、純中性零彩色。

來源：[Grilli Type](https://api.example.com)（獨立瑞士字體鑄造廠）
擷取於 2026-08-29，`captures/grillitype/`。

## 這套系統在做什麼

| 一般現代網站 | Foundry Grid |
|---|---|
| 標題用字級拉出階層 | **h1～h3 全都是 16px**，階層靠位置與留白 |
| 大標題用 `px`／`rem` | 展示字用 `vw`，隨視窗連續縮放 |
| 品牌色 + 強調色 | **零彩色**，只有黑、白與四階灰 |
| 圓角 + 陰影做層次 | 直角、1px 細邊、**無陰影** |
| 下載 web font | **系統字體，零載入**（見 `.no-webfonts`） |
| 捲動動畫、視差 | 幾乎沒有動效 |

> ⚠ 原站是字體鑄造廠，**它的內文字體就是它在賣的商品**。
> 本 bundle 不內嵌任何商業字型，改用系統 Helvetica/Arial 堆疊逼近其調性。

## 視覺基礎

### 色彩

`theme-modes.json` 實測 `dualTheme: false` —— **原站只有淺色**，
沒有 `prefers-color-scheme`、沒有主題切換屬性、沒有 CSS 變數（`varCount: 0`）。
深色是本 bundle 補的。

| | 淺色（原站實測） | 深色（本 bundle 補） |
|---|---|---|
| 頁面底 | `#FFFFFF` | `#0A0A0A` |
| 區塊底 | `#F9F9F9` | — |
| 內文 | `#000000`（對比 21） | — |
| 次要文字 | `#8C8C8C`（**對比 3.36，未達 AA**） | 深底對比 5.89，達標 |
| 邊框 | `#A0A0A0` / `#323232` | — |

🔴 **`#8C8C8C` 是原站的真實數字，白底對比只有 3.36。**
原站靠 hover 變純黑補足，但 hover 對鍵盤與觸控使用者不成立。

本 bundle 的做法：**保留原站數字供對照，但元件預設用達標的值** ——
- `--color-ink-muted` `#8C8C8C`：原站實測值，僅供比對
- `--color-ink-muted-aa` `#767676`：白底對比 4.54
- `--color-ink-muted-on-surface` `#717171`：`#F9F9F9` 底上對比 4.64
- `--color-link` `#767676`：連結用達標值

> ⚠ 2026-08-29 `audit-render` 抓到：按鈕遵守了這條契約，**唯獨連結漏改**，
> 淺色模式 8 個導覽連結對比 3.36。**契約要當成可驗證的規格，不是註解。**

### 字體

原站是 `GT Corporate`（自家商品字型，不內嵌）。
堆疊實測 `"Helvetica Neue", Helvetica, Arial`，本 bundle 照抄並補系統回退。

`.no-webfonts` 標記使 `audit-fonts.mjs` 不會補下載字型 ——
2026-08-29 它曾補進 112 個 Inter woff2（4.4MB）並改寫原站堆疊，已還原。

### 排版階層

`page-patterns.json` 實測（1440px）：

| 頁面 | 主容器 | 佔視窗 | h1 | h2 | 文字量 |
|---|---|---|---|---|---|
| `/` | 1195px | 83% | 16px ×1 | 16px ×1 | 1562 |
| `/typefaces` | 1195px | 83% | — | 16px ×2 | 584 |

**h1 與 h2 都是 16px、與內文同級** —— 這不是抓錯，是這套系統的核心主張。
階層改由 14 欄網格中的位置、留白與細線劃分。

展示字另走 `--display-xl: 10.375vw` 一路。

### 間距

9 / 12 / 15 / 18 / 20 / 25 / 30 / 50px —— 非等比，來自原站實測值。

### 圓角

一律 `0`，唯一例外是按鈕 `5px`（原站 `.button` 實測 `border-radius: 5px`）。

## 響應式（`responsive.json` 實測）

| 斷點 | 實際改變 |
|---|---|
| **600px** | 一行欄數 1 → 2（`ul`） |
| **1100px** | 容器佔比 96% → 83%；`nav` `display: block` → `flex` |

| | @390px | @768px | @1440px |
|---|---|---|---|
| 主容器 | 367px | 737px | 1195px |
| 佔視窗 | 94% | 96% | 83% |
| 溢出 | 0% | 0% | 0% |

原站另有 `min-width: 1800px`（4 條規則），本 bundle 未實作。

## 互動元件（`interactive.json` 實測）

`found: []` —— **已探測，沒有互動後才出現的元件**。
原站是純靜態頁，互動以 CSS `:hover` 實作（`interactionRules: 20`）。

## 元件清單

| 元件 | 說明 |
|---|---|
| `Button` | 原生 `<button>`，1px 邊框 + 5px 圓角。**文字色用達標的 `#767676`，非原站 `#8C8C8C`** |
| `Card` | 有邊框的區塊，不做陰影浮起。**補的**（原站卡片樣本 0） |
| `Specimen` | 字體樣張，本系統的招牌元件 |
| `Field` | label + input |
| `Checkbox` | 方形無圓角 |
| `Tag` | 純文字加方框 |
| `Nav` | 水平連結列 |
| `Rule` | 1px 分隔線 |
| `Grid` | 14 欄網格容器 |

命名空間 `FoundryGrid`，`components.bundle.js` 提供 `FoundryGrid.create.<元件>`。

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
<script>
  document.body.append(FoundryGrid.create.Button({ label: '下載試用字型' }));
</script>
```

範例頁：`examples/home.html`、`examples/ui-kit.html`

## 已知限制

### 樣本偏少是「真的少」，不是「抓不到」

`sampleHealth` 警告：按鈕樣本 1 個、卡片 0 個。

**但原始碼線索也是 1** —— 數量吻合，代表原站本來就只有一個按鈕，
不是擷取器漏抓（對照 `brutalist-raw` 那條「原始碼線索 0 → 預期」的判準）。
因此 `Card` 等元件是本 bundle 補的。

### 其他

- 原站無深色模式，深色是補的
- 原站無等寬字（`monoStack: null`），`--font-mono` 是補的
- `min-width: 1800px` 的 4 條規則未實作
- `#8C8C8C` 保留為對照值，不可直接拿來當文字色

## 什麼時候不該用這個風格

- **需要靠字級建立階層的內容**（新聞、文件站）—— 全部 16px 會讓長文難以掃讀
- **需要品牌色的產品** —— 這套系統零彩色，硬加會破壞它
- **重互動的應用** —— 原站是靜態展示頁，沒有互動元件的實測依據

## 來源

- 擷取：`captures/grillitype/`（2026-08-29）
- 上游規格：`systems/grillitype/DESIGN.md`
- 四份 probe：`page-patterns` / `interactive` / `responsive` / `theme-modes` 皆已用進本 bundle
