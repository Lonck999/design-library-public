# Axis Recursive

> 字體階層由**連續軸值**表達，不是由離散字重名表達。

| | |
|---|---|
| 來源 | [recursive.design](https://api.example.com/)（Recursive Sans & Mono v1.085 官方樣本站）|
| 風格分類 | `variable-type`（2026-09-14 新增）|
| 字型授權 | SIL Open Font License 1.1 — `assets/fonts/Recursive/OFL.txt` |
| 字型體積 | 單一 702 KB woff2，**五個軸、零 subset** |

## 為什麼收這一份

`status.mjs --quota` 16 類全滿時，依 **G-19** 改問「缺席的設計語言是什麼」，
量到一個整個空掉的維度（數字可重跑）：

| 量的東西 | bundles | captures |
|---|---|---|
| `@font-face` 權重區間（載入可變字型）| **11 份 / 664 條** | — |
| 真的用 `font-variation-settings` | **1 份 / 1 行** | **31 站 / 231 行** |
| `font-optical-sizing` | 2 份 | 19 站 |
| 離散 `font-weight:` 單值 | **2,956 條** | — |

**庫載了可變字型，然後把它當靜態字型用。**
原站在用、庫沒收到 —— 這正是 G-19 描述的形狀。

## 核心機制

`tokens/fonts.css` 裡有一條全站唯一的字體出口：

```css
* {
  font-variation-settings:
    'MONO' var(--ar-mono),   /* 0 比例 ↔ 1 等寬 */
    'CASL' var(--ar-casl),   /* 0 直立 ↔ 1 手寫感 */
    'wght' var(--ar-wght),   /* 300 → 1000 連續 */
    'slnt' var(--ar-slnt),   /* 0 → -15 度 */
    'CRSV' var(--ar-crsv);   /* 0 / 0.5 自動 / 1 連筆 */
}
```

元件只改這五個變數，**永遠不碰 `font-family`、不寫 `font-weight`**。
`@property` 宣告讓這些變數可被 CSS 補間 —— 沒有它，軸值動畫會階梯式跳動。

### 三條排版規則

1. **字級 → 軸值反向補償**：`h1` 用 `wght 830`（原站實測值，不是 800 也不是 900），
   `small` 反而加重到 `450` 才與 `400` 的內文視覺等重。
2. **角色 → MONO / CASL 軸**：`code` 把 MONO 推到 1，`blockquote` 把 CASL 推到 1、
   slnt 帶 −5 —— 換身分不換字型檔。
3. **狀態 → 軸值過渡**：`a:hover` 是 `wght 400 → 600` 連續補間，
   `[aria-current]` 切 `MONO 1` 讓位置不跳動。

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = AxisRecursive.Button({ label: 'Get Recursive' });
el.innerHTML = AxisRecursive.AxisPanel({ target: ':root' });
AxisRecursive.bindAxes(document);   // 滑桿 → CSS 變數，載入時自動跑一次
```

元件：`Page` `Button` `AxisSlider` `AxisPanel` `Field` `Tag` `Nav`
`Card` `Specimen` `Code` `Quote` `Rule`

## ⚠ 來源誠實聲明（G-7）

原站 `sampleHealth`：**按鈕 1 / 卡片 0**。
這不是抓取失敗，是站體性質 —— 它是字型樣本站：
15 個 range 滑桿、32 個 input、3 個 button、37 個連結、**0 張卡片**。

| 元件 | 來源 |
|---|---|
| `.ar-btn` | ✅ 唯一真實樣本 `.get-rec-button` 一比一（pill / #0050FF / 2px 透明邊 / wght 700 / 250ms）|
| `.ar-slider` | ✅ 第一方變數 `--trackBg #bdbdbd` `--thumbBg #666` `--trackHeight 1px` `--thumbHeight 12px` |
| 色票 | ✅ 第一方 `--blue0~4` `--gray0~4` `--primary #0050FF` |
| 版面 `.ar-page` | ✅ `/process` 實測 grid `185 185 700 185 185` |
| 斷點 | ✅ `responsive.json` 實測，有效換版點 767.98 / 768 |
| **`.ar-card`** | ⚠ **推導，非量測** —— 原站 0 個卡片樣本。需要真卡片語言請用別的 bundle |
| 間距尺標 | ⚠ `extract.mjs` 報信心 0.55（KNOWN-ISSUES 2026-09-10 OPEN 的 rem/GCD 問題），改讀第一方 `--padding-unit: 1rem` / `--nav_height: 3rem` |

**已排除的第三方污染**：`computed.json` 的 `interactionStates` 含
`.editor-toolbar` / `.CodeMirror`（SimpleMDE 編輯器）與 FontAwesome —— 一律未抄。
原站 14 組 keyframes 中屬於第三方或無關的（`blink-181`/`blink-182`/
`progress-bar-stripes` 等 Bootstrap 殘留）亦未收，只重製了軸值位移（`ar-axis-shift`）。

**深色模式**：原站 `theme-modes.json` → `dualTheme: false`。
`[data-scheme="invert"]` 是**反轉區塊**（原站黑底樣本區），**不是全站 dark mode**，別當它用。

## 降級

- `@supports not (font-variation-settings: 'wght' 400)` → 回退到真的 `font-weight` 與系統等寬字
- `@media (prefers-reduced-motion: reduce)` → 軸值過渡與 `ar-axis-shift` 全部停用
