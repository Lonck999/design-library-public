# Console Grid

雲端主控台的資料密集設計語言，重點在**兩條平行的間距尺標**與**局部密度切換**。

- **風格分類**：`data-dense`
- **來源**：[cloudscape.design](https://api.example.com/examples/react/table.html)（AWS Cloudscape Design System，官方 React demo）
- **擷取日期**：2026-09-08
- **字型**：不內嵌（見 `.no-webfonts`）

---

## 為什麼這份要存在？

補滿 `data-dense` 分類的第 2 格。但依 G-22，同分類的第二份
**價值在「跟第一份的差異」，不在「又一個範例」** ——
若只是「同一種密度機制再做一次」，邊際價值是零。

與 `press-ledger`（PatternFly v6）的差異逐條列：

| | `press-ledger` | `console-grid`（本份）|
|---|---|---|
| 尺標結構 | **三層間接**：26 語意角色 → 8 t-shirt → 8 數字 | **兩條平行**：scaled / static，各 9 階 |
| 密度作用範圍 | 容器內全部（全域式）| **context class，可只套一塊區域** |
| 「不准縮的距離」 | **無法表達**（角色一起縮）| **static 尺標**，compact 區塊 0 次重定義 |
| 邊框與間距 | 各自獨立 | **padding 減掉 border 寬**，14 處補償 |
| 預設主題 | 深色 `#151515` | **淺色 `#FFFFFF`** |
| 圓角 | 0px 壓倒性（3640 次）| **語意分層**：容器 16 / 項目 8 / 按鈕 20 / 徽章 4 |
| 表格連結 | **有底線** | **無底線**（兩者都是對的，見下）|

---

## 🔴 三件最該知道的事

### 1. scaled 會縮，static 不縮

t-shirt 階不是一組，是**兩組**，預設下數值完全相同：

```
--cg-space-scaled-m  →  --cg-space-m (16px)   ← 密度改變時會被重新指向
--cg-space-static-m  →  --cg-space-m (16px)   ← 永遠指著 --cg-space-m
```

實測 `.awsui-compact-mode` 區塊（3398 字元）：

| token 類型 | 被重新定義 |
|---|---|
| `--space-scaled-*` | **14** |
| `--space-static-*` | **0** |
| 基底尺標 | **0** |

用途分工：

| 用 scaled | 用 static |
|---|---|
| 儲存格 padding、區塊間距、面板留白 | 圖示與文字的間隙、焦點環 gutter、按鈕內圖示邊距 |
| 「資料多了就該擠一點」 | 「擠了會壞掉」的結構性距離 |

> 🔴 這解掉 press-ledger 那套解不掉的問題：
> 三層間接是「所有角色一起縮」，**沒有辦法說「這個距離不准跟著縮」**。
> Cloudscape 用第二條軌道表達它 —— 不是加參數，是加一條平行的軌道。

### 2. 密度可以只套一塊區域

```html
<div class="cg-compact">…</div>                  <!-- 整塊變密 -->
<table class="cg-context-compact-table">…</table><!-- 只有這張表變密 -->
```

實測原站 `awsui-context-*` 共 7 個。9 個 scaled 階**全部往下一階，無例外**：

| scaled | 預設 | compact |
|---|---|---|
| xxxs | 2px | **0px** |
| xxs | 4px | **2px** |
| xs | 8px | **4px** |
| s | 12px | **8px** |
| m | 16px | **12px** |
| l | 20px | **16px** |
| xl | 24px | **20px** |
| xxl | 32px | **24px** |
| xxxl | 40px | **32px** |

**密度切換不產生新數字** —— compact 下的每個值仍是基底那 10 階之一。
所以工具列可以維持寬鬆、只有中間那張 200 列的表變密，**兩者節奏仍對得齊**。

⚠️ 元件不吃 density 參數：`ConsoleGrid.Table()` 不知道自己被放在哪，
密度純粹是容器層的事。

### 3. 每個儲存格 padding 都減掉邊框寬

原站 14 處：

```css
padding-inline: calc(var(--cg-space-scaled-l) - var(--cg-border-divider-width) * 1);
```

分隔線 1px。padding 若直接寫 20px，有邊框那側視覺內縮變 21px，
沒邊框的是 20px —— 整欄下來歪 1px，**且只在有分隔線的地方歪**。

⚠️ 1440px、20px padding 下肉眼幾乎看不出來。
但 compact 時 `scaled-l → 16px`，1px 佔 6.25%，欄位一多就出現看得見的抖動。
**密度越高這個補償越重要 —— 這正是資料密集介面才需要它的原因。**

---

## 檔案

```
console-grid/
├── styles.css                  統一入口（import 順序不可換）
├── .no-webfonts                刻意不內嵌字型的理由
├── tokens/
│   ├── colors.css              21 階中性色 + 狀態色 + 4 類陰影
│   ├── density.css             🔴 本份核心，改之前先讀完
│   └── typography.css          14/20 內文 + 數字等寬
├── components/
│   ├── components.css          表格、按鈕、徽章、容器、分頁
│   └── components.bundle.js    零相依 vanilla JS（window.ConsoleGrid）
└── examples/
    ├── console.html            主控台實例（同一份表格的兩種密度並排）
    └── ui-kit.html             全套 token 與元件展示
```

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<script>
  el.innerHTML = ConsoleGrid.Table({
    columns: [{ label: 'Name', sortable: true }, { label: 'Size', numeric: true }],
    rows: [['dist-a1b2', '1,024'], ['dist-c3d4', '38']]
  });
</script>
```

密度切換：把它包進 `.cg-compact` 或 `.cg-context-compact-table`，不必改元件。

---

## 對比實測

用 WCAG 公式實算（`scripts/_cg-contrast.py`），非目測。全部達 AA 以上，
唯一例外是禁用色：

🔴 **`#B4B4BB` on 白 = 2.06，不達 AA。** 這是原站的值。
WCAG 2.x 對 disabled 元素無對比要求，所以「不算違規」，
但不代表使用者看得清楚。`colors.css` 裡標了註解，
需要合規時往下取 `neutral-550 #72747E`（4.72，AA）。

⚠️ 警告色用 `warning-900 #855900`（6.13）不是鮮豔的
`warning-600 #F2B100`（**1.90，FAIL**）—— 黃色系一定要往深階取文字色。

---

## 為什麼連結無底線（與 press-ledger 相反）

`press-ledger` 是深色主題：連結 `#92C5F9` 與內文 `#FFFFFF` 都是淺色，
只差飽和度 —— 只靠顏色分辨太吃力，所以需要底線。

本份是淺色主題：連結 `#006CE0`（藍）與內文 `#0F141A`（近黑）色相差極大。

> **同一個問題（表格裡的連結怎麼分辨）有兩種解法，
> 選哪一種取決於底色與內文色的距離。** 兩份放在一起才看得出這件事。

---

## 已知限制

1. **深色模式沒有被驗到。** `dualTheme: false`、`prefersColorScheme: false`。
   Cloudscape 深色靠 `.awsui-dark-mode` class（原站 CSS 93 次），
   但 demo 頁預設淺色且無切換器。**本份只做淺色，深色留白而不是猜。**

2. **卡片樣本 0 個。** Table demo 頁沒有卡片元件。`.cg-container` 的值取自
   `--border-radius-container` 與 `--shadow-container` 的 **token 定義**，
   不是量測到的實例 —— 這是 token 值不是實測值，區分清楚。

3. **按鈕樣本 3 個（非擷取失敗）。** `page.html` 有 82 個 `<button>`，
   45 個是透明 icon/checkbox 鈕，去重後真正不同的視覺樣式就是
   normal / primary / trigger 三種。

4. **原站 class 帶 build hash**（`awsui_button_vjswe_mkip9_70`），每次建置都變。
   本份選擇器全部重寫成語意名，**不要拿原站 class 對照**。
