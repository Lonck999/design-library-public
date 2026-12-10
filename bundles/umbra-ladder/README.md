# Umbra Ladder

M3 的層級語言，重點在**六階三層合成陰影**與**七階形狀尺標的方向性變體**。

- **風格分類**：`material-tonal`
- **來源**：[material.angular.dev](https://api.example.com)（Angular Material，M3）
- **擷取日期**：2026-09-05
- **字型**：不內嵌（見 `.no-webfonts`）

---

## 這份跟 `tonal-lift` 有什麼不同？

兩份都是 M3，但表達層級的**機制**不同，放在一起才看得完整。

| | `tonal-lift`（beercss） | `umbra-ladder`（本份） |
|---|---|---|
| 陰影階數 | 3 階 | **6 階** |
| 每階結構 | 單層 | **三層合成**（umbra/penumbra/ambient）|
| 色調梯方向 | 深色預設，越高**越亮** | 淺色預設，越高**越白** |
| 零階寫法 | 無 | **三道 0 值陰影**（可動畫）|
| 方向性圓角 | 無 | **有**（-top / -start / -end）|
| 狀態層 | 疊半透明灰 | 疊 `currentColor` ＋四階不透明度 token |

---

## 🔴 三件最該知道的事

### 1. 層級升高，是影子變大變散，不是變濃

六階裡三道陰影的不透明度**完全不變**：

```
umbra    rgba(0,0,0,.20)   最深、最貼近、帶負 spread
penumbra rgba(0,0,0,.14)   中等擴散
ambient  rgba(0,0,0,.12)   最淡、最大模糊
```

改變的只有位移與模糊半徑。把陰影調深來表示「更高」是錯的。

### 2. `level0` 是三道 0 值陰影，不是 `none`

實測原站卡片的 `boxShadow` 就是 `rgba(0,0,0,0.2) 0px 0px 0px 0px, ...`
（出現 8 次，是全站最常見的陰影值）。

理由：`box-shadow` 從 `none` 過渡到有值**無法動畫**，
從「0 值陰影」過渡則可以。**照抄，不要優化成 `none`。**

### 3. 色調與陰影要一起動

```css
/* ✓ 對：兩個機制同時升階 */
.ul-card--elevated {
  background-color: var(--ul-surface-container-low);
  box-shadow: var(--ul-level1);
}
```

只升陰影不升色調，會退回成「加了陰影的白卡片」——
M3 的陰影很淡，真正撐開層級的是色調差。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<button class="ul-btn ul-btn--filled">主要動作</button>
<div class="ul-card ul-card--elevated">…</div>
```

JS API：

```js
el.innerHTML = UmbraLadder.Button({ label: '開始', variant: 'tonal' });
el.innerHTML = UmbraLadder.ElevationScale({ from: 0, to: 5 });
```

元件：`Button` `Fab` `Card` `Chip` `Field` `Panel` `Sheet` `Tooltip`
`Segmented` `List` `Divider` `Grid` `Row` `ElevationScale`

---

## 檔案結構

```
umbra-ladder/
├── styles.css              統一入口（import 順序不可調換）
├── tokens/
│   ├── colors.css          色票 ＋ 七階表面色調梯 ＋ 狀態層不透明度
│   ├── shape.css           七階圓角 ＋ 方向性變體 ＋ 間距
│   ├── elevation.css       🔴 六階三層陰影（先讀這支）
│   └── typography.css      五族十五階字級
├── components/
│   ├── components.bundle.js
│   └── components.css      只放元件內部排版
├── examples/
│   ├── ui-kit.html         全元件展示
│   └── home.html           實際頁面組合
└── .no-webfonts            刻意不內嵌字型的理由
```

---

## 常用 token 速查

| 用途 | token |
|---|---|
| 主色 / 其上的字 | `--ul-primary` `#005CBB` / `--ul-on-primary` `#FFFFFF` |
| 頁面底 / 內文 | `--ul-background` `#FAF9FD` / `--ul-on-surface` `#1A1B1F`（對比 16.41）|
| 色調梯 | `--ul-surface-container-lowest` → `--ul-surface-dim`（七階）|
| 陰影 | `--ul-level0` → `--ul-level5` |
| 圓角 | `--ul-corner-none/xs/sm/md/lg/xl/full` |
| 方向性圓角 | `--ul-corner-lg-top/-start/-end`、`--ul-corner-xl-top`、`--ul-corner-xs-top` |
| 狀態層 | `--ul-hover-opacity` `.08` / `--ul-focus-opacity` `.12` / `--ul-pressed-opacity` `.12` |

---

## 已知限制與取捨

- **沒有深色模式。** 原站實測 `dualTheme: false`——服務端 CSS 裡
  沒有任何 `prefers-color-scheme: dark` 或 `.dark` 定義，
  首頁的「Select a theme」只切換色相（primary 色），不切深淺。
  ⚠ 這不是擷取失敗，是原站真的沒有。要深色版請看 `tonal-lift`。
- **`code` / `pre` 的樣式是延伸推導的**，不是原站實測值——
  extract 量到的 `monoStack` 為 `null`（原站沒有獨立等寬字族）。
  此處依色調梯邏輯補上，已在 `styles.css` 就地標註。
- **h1 的 56px/500 是原站 docs 站自訂值**，與 M3 規範的
  `display-large`（400、比值 1.12）不同。token 依規範、h1 實作依原站，
  兩者都在 `typography.css` 標明來源。
- **`fixed` 系列與 `container` 在淺色模式下同值**，語意不同不可合併：
  fixed 色的定義是「深淺模式下都不變」。
