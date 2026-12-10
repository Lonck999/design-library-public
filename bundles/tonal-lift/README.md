# Tonal Lift

> **M3 色調層級**：層級由「表面色調階」與「陰影階」**同時**表達，
> 不是只靠陰影。表面被拆成五階色調梯，階與階只差 2–3% 明度。
> 按鈕是膠囊形、標題一律 font-weight 400。

拆解自 [beercss.com](https://api.example.com)（Beer CSS 5.0.3），`capturedAt: 2026-09-05T03:06Z`。
風格分類：`material-tonal`。

---

## 為什麼收這一份

**Library 的 12 個配額分類在 2026-09-04 已全部滿額。**
所以這一份補的不是「槽位」，是**缺席的設計語言**。

實測既有 28 份資產的層級表達方式：

| 表達層級的手法 | 既有資產 |
|---|---|
| 硬邊位移陰影 | neobrutalism、brutalist-web-design |
| 雙向柔和陰影 | neumorphism-io、themesberg-neumorphism |
| 模糊透明疊層 | css-glass、supaste |
| 粗框線 | brutalist-raw、press-block |
| **同色系微幅明度差** | **沒有任何一份** |

而且多數資產的 `shadows` 只有 0–8 個、`radii` 以 `0px` 壓倒性居多
（linear 2739 次、gov-uk 全部是 0）。
換句話說 **Library 在「深度」這個維度上是空的**。

M3 是世界部署量最大的設計語言（Android 全平台 + Google 全系列產品），
它的層級觀念跟上面每一種都不同：

> 🔴 **元件浮得越高，底色離頁面底色越遠** —— 亮色模式往深走，深色模式往亮走。
> 陰影只是輔助，真正撐開層級的是色調差。

---

## 選它的驗證過程（G-14 / G-17）

第一候選是 `material-web.dev`（Google 官方 Material Web）。
風格百分之百正確，但 **capture 完一量就否決了**：

| 我以為 | 實測 |
|---|---|
| `--md-sys-*` token 可拆 | 全站**只被引用、從未被定義** |
| 有色調層級 | `shadows: []`（一個都沒有）|
| 元件樣本充足 | 首頁 65 元素 / 1 按鈕 / 0 卡片 |

根因：Material Web 的樣式活在 **shadow DOM 的 adopted stylesheet** 裡，
`getComputedStyle` 抓不到，`elevation` 在整份 DOM 出現 **0 次**。
這正是 G-17 說的「風格對，但識別度不在可擷取的 CSS 裡」。

改抓 Beer CSS —— 它把同一套 M3 規範**完整實作在 light-DOM CSS**：

| 驗證項目 | 實測結果 |
|---|---|
| 色調梯 | 五階，light/dark 各一組完整值 |
| 陰影梯 | `--elevate1/2/3`，elevate1 用了 21 次 |
| 形狀尺標 | 8 個值全落在 4 的倍數（4/8/12/16/20/28/32）|
| 間距基數 | 8，信心 **0.94** |
| 樣本 | 5493 元素 / 14 按鈕 / 10 卡片 |

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = TonalLift.Button({ label: 'Get started', variant: 'filled' });
TonalLift.toggleTheme();          // 切換深淺（切 body.dark）
```

元件：`Button` `Fab` `Card` `Chip` `Field` `Dialog` `Snackbar`
`Badge` `List` `Progress` `Tabs` `Grid` `Row`

---

## 🔴 五個不能改的地方

### 1. 色調與陰影必須成對，不可只留一個

實測原站 `article`：

```css
background-color: var(--surface-container-low);   /* 色調升一階 */
box-shadow: var(--elevate1);                      /* 陰影升一階 */
border-radius: .75rem;
```

**只留 `box-shadow` 會退化成「加了陰影的白卡片」** ——
因為 M3 的陰影很淡（elevate1 只有 2px 模糊），
真正把層級撐開的是那 2–3% 的色調差。

### 2. 深淺模式的色調方向是相反的

| | 越高層 |
|---|---|
| light | 越**深**（#FFFFFF → #E6E1E6）|
| dark | 越**亮**（#0F0E11 → #363438）|

共同邏輯是「越高層，離背景越遠」。
⚠️ 深色模式**不是把亮色反相**：`primary` 從 `#6750A4` 換成 `#CFBCFF`
（低飽和、高明度），`on-primary` 跟著換成深色。深底上的飽和深紫會糊掉。

### 3. `on-*` 配對色不是可選的

```css
✅ background: var(--tl-primary);  color: var(--tl-on-primary);
✗ background: var(--tl-primary);  color: white;
```

配對是預先算過對比的。實測 15 組配對全部通過 WCAG AA（見下方無障礙）。

### 4. 標題 `font-weight` 是 400，不是 700

M3 靠**字級差**建立階層，不靠字重差。
把 h1 改成 bold 是最快破壞識別度的改法。
另外 `letter-spacing` 是**正值**（.0313rem），連大標題也是 ——
多數系統會把大標題字距收緊，M3 反其道而行。

### 5. `--tl-outline` 與 `--tl-outline-variant` 不可混用

| token | 對 surface 對比 | 用途 |
|---|---|---|
| `--tl-outline` #7A757F | **4.28** | 輸入框、chip 框（需被看見）|
| `--tl-outline-variant` #CAC4CF | **1.63** | divider、卡片描邊（只是分隔）|

⚠️ 拿 outline-variant 當輸入框框線會直接違反無障礙的 3:1 門檻。

---

## 無障礙

15 組配對色實測（WCAG 2.1 相對亮度公式）：

| 組合 | 對比 |
|---|---|
| on-surface / surface | 16.35 |
| on-primary-container / primary-container | 13.25 |
| on-surface / container-highest | 13.29 |
| on-secondary-container / secondary-container | 13.21 |
| on-tertiary-container / tertiary-container | 13.32 |
| dark: on-surface / surface | 14.35 |
| dark: on-surface-variant / surface | 10.85 |
| dark: on-surface / container-highest | 9.55 |
| on-surface-variant / surface | 8.92 |
| dark: primary / on-primary | 7.70 |
| on-error / error | 6.46 |
| primary / on-primary | 6.44 |
| dark: outline / surface | 5.86 |
| outline / surface | 4.28（UI 元件 3:1 門檻 ✓）|
| outline-variant / surface | 1.63（**僅限分隔線**）|

文字類全部 ≥ 4.5（AA），多數 ≥ 7（AAA）。

---

## 字型

**零載入**（見 `.no-webfonts`）。原站正文用系統字體堆疊
`Inter, Roboto, "Helvetica Neue", …`，beer.css 的 `--font`
**沒有任何對應的 `@font-face`**。

⚠️ 原站確實有 4 個 `@font-face`，但**全部是圖示字體**
（Material Symbols Outlined/Rounded/Sharp/Subset），不是正文字體。
本 bundle 不收圖示字體，理由寫在 `.no-webfonts`。
範例頁用文字與 Unicode 符號代替圖示。

---

## 與既有資產的差異

| | tonal-lift | soft-relief（neumorphism）| aurora-glass（glassmorphism）|
|---|---|---|---|
| 層級手法 | **色調階 + 淡陰影** | 雙向陰影擠壓 | 模糊透明疊層 |
| 底色關係 | 元件與頁面**同色系不同階** | 元件與頁面**完全同色** | 元件半透明穿透 |
| 深色模式 | **獨立調校的第二組值** | 需重算陰影方向 | 需重算模糊與透明度 |
| 適用 | **後台、行動 App、資訊密集介面** | 設定頁、儀表板 | landing、作品集 |
| 形狀 | **六階尺標** | 大圓角為主 | 中大圓角 |

---

## 已知限制

- **未收圖示系統**。M3 的圖示（Material Symbols）是可變字體，
  有字重／填滿／光學尺寸三個軸，本 bundle 不含。
- **未收 Material You 動態取色**。原站用的是預設基準紫 `#6750A4`；
  真正的 M3 會從使用者桌布算出整組色票，那需要執行期的取色演算法，
  不是靜態 CSS token 能表達的。
- **原站互動元件探測為空**（`interactive.json` 的 `found: []`）——
  beercss.com 首頁的元件展示是靜態的，互動效果靠 CSS `:hover`。
  本 bundle 的 hover／選取行為依 beer.css 的規則還原，非從互動探測取得。
