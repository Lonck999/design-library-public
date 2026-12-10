# Tether Stack

> **位置是關係，尺寸也是。**
> 浮層不算座標，它宣告「貼著誰的哪一邊」——
> 而它有多寬，也可以直接寫成「跟那個人一樣」。

拆解自 **[anchor-positioning.oddbird.net](https://api.example.com/)**
（OddBird 的 CSS Anchor Positioning Polyfill 示範站，**BSD-3-Clause**），
擷取於 2026-10-01。
風格分類 `anchored-overlay` —— 這個分類的第 **2** 份，補滿 2/2。

完整拆解報告在 `systems/oddbird-anchor/DESIGN.md`。

---

## 一分鐘看懂差在哪

```html
<!-- ❌ 一般做法 -->
<button class="btn">開選單</button>
<div class="menu">…</div>
<script>
  const r = btn.getBoundingClientRect();
  menu.style.top   = r.bottom + 4 + 'px';
  menu.style.left  = r.left + 'px';
  menu.style.width = r.width + 'px';        // 想同寬就得自己量
  // 還要監聽 resize / scroll 重算
  // 還要自己判斷「下面放不下了，翻上去」
</script>
```

```css
/* ✅ 這一份 */
.btn  { anchor-name: --btn; }
.menu {
  position: absolute;
  position-anchor: --btn;
  top:   anchor(bottom);
  left:  anchor(left);
  width: anchor-size(width);              /* ← 同寬，不用量 */
  position-try-fallbacks: flip-block;     /* ← 放不下自己翻 */
}
```

沒有 script。沒有 resize 監聽。沒有 z-index。

---

## 這一份補的是什麼（跟第 1 份差在哪）

`anchored-overlay` 的第 1 份拆 `primer.style`，而那份自己的結論是
**Primer 線上根本不跑錨定** —— `anchor-name` 生產端 0、消費端 0，
實際走 JS 算座標。它拆的是「規範怎麼寫」。

這一份是**瀏覽器真的在算**的那一邊：

| | primer（1/2） | **oddbird（本份）** |
|---|---|---|
| `anchor-name` producers | 0 | **37** |
| `position-anchor` consumers | 0 | **22** |
| `position-try-fallbacks` 使用者 | 0 | **5** |
| 規則層 `anchor()` | 0（線上） | **32 條** |
| 規則層 `anchor-size()` | 0 | **3 條** |
| 全站 `z-index` | — | **1 次** |

實測腳本 `scripts/_ts-anchor-live2-2026-10-01.mjs`，可重跑。

### 真正的新東西：`anchor-size()`

全庫 55 個 bundle 的 grep：

| 能力 | 哪些 bundle 有 |
|---|---|
| `anchor-scope` | 只有 `anchored-overlay` |
| `position-area` | `anchored-overlay`、`transit-sequence` |
| **`anchor-size(`** | 🔴 **全庫 0 → 這份是第一個** |

---

## 開始用

```html
<link rel="stylesheet" href="styles.css">
```

沒有建置步驟、沒有相依套件、**零 web font**。

⚠️ 但零 web font 的原因不是「原站沒用」——
原站有 **24 個 `@font-face`** 全來自 Adobe Typekit（商業字型、綁網域、
不可轉散布）。詳見 `.no-webfonts`。
🔴 **這份的識別度在幾何不在字型**，換字型不影響任何一個特徵。

```html
<!-- 錨點 + 浮層，成對出現 -->
<div class="ts-demo">
  <button class="ts-anchor">錨點</button>
  <div class="ts-overlay">跟著它、跟它同寬、放不下自己翻</div>
</div>
```

打開 `examples/ui-kit.html`：**把視窗縮窄**看浮層換位置，
**拖動滑桿**看浮層寬度跟著錨點變。

---

## 三個識別特徵

### 1. 尺寸也是關係（全庫首次）

```css
#panel { width:  anchor-size(width); }            /* 跟自己的錨同寬 */
#panel { width:  anchor-size(--btn width); }      /* 跟具名錨同寬 */
#panel { margin: anchor-size(height); }           /* 用錨的高當外距 */
```

實測連動：把錨點 width 改成 333px → 浮層由 196px 變 **333px** ✅

🔴 **與既有那份的具名尺標（xsmall/small/medium…）互斥，不要混用。**
具名尺標 = 大小由「它是哪一類浮層」決定；
`anchor-size` = 大小由「它貼著誰」決定。
同時吃兩者會出現「宣告了 medium 卻被錨點拉寬」這種**沒有訊號**的行為。

### 2. 退路是有序階梯，而且真的會換

| | 戰術翻面 | 具名方案 |
|---|---|---|
| 寫法 | `flip-block, flip-inline, flip-start` | `--ts-below-start, --ts-above-end, …` |
| 做什麼 | 把定位**鏡射**到對面 | 換**一整組宣告**（可含寬高） |
| 適合 | 方向可換的選單 | 需要連尺寸一起改的面板 |

原站實測（1440px → 420px）：**3/5 個浮層真的換了方案**。
另 2 個因為還有空間所以不動 —— 那是正確行為，不是失效。

🔴 **兩種不要用在同一個元件上** —— 一個要換方向、一個要換整組值，
同時存在時很難推論最後套用了哪個。

### 3. z-index 退場

原站全站 `z-index` **只 1 次**（既有 bundle 用了 **64 處**）。
浮層疊序靠 top layer：後開的在上面。

> 這個特徵的「程式碼」是**沒有程式碼** ——
> 要讓 B 蓋在 A 上，就晚一點 `B.showPopover()`。

---

## 🔴 兩個會靜默咬人的坑（本次實際踩到）

### 坑一：`anchor-name` 可以重複，撞名不報錯

原站有兩個元素都叫 `--my-anchor`，而 `anchor-size(--my-anchor width)`
解析到的是**較近的那一個**：

```
改 #my-anchor      → 浮層 196 → 196   （不動，看起來像「功能壞了」）
改 #my-anchor-size → 浮層 196 → 333   ✅ 真正驅動它的是這個
```

我為此連測 5 個寬度值都得到 196px，以為 `anchor-size` 沒生效。

✅ **正解是 `anchor-scope`**：不必全域唯一，只要在子樹內唯一。
範例見 `examples/ui-kit.html` 的第 6 節（兩個同名錨各自管自己的欄位）。

### 坑二：`position-anchor` 的初始值是 `normal`，不是 `none`

判斷「這個元素有沒有錨定」時寫 `!== 'none'` 的話，
**整個 DOM 都會被算成有**（我第一版量出 1964 個）。

> 兩個坑的共同形狀：**只寫一半、或判錯一個值，都不會報錯，
> 只是位置／大小「怪怪的」。**

---

## 主題

只覆寫 5 個語意 token，品牌色與五階灰兩個主題完全共用：

| token | light | dark |
|---|---|---|
| `--ts-bg` | `#FFFFFF` | `#0F242C` |
| `--ts-text` | `#0F242C` | `#FFFFFF` |
| `--ts-action` | `#A70043` | `#FF3487` |
| `--ts-border` | `#536972` | `#778084` |
| `--ts-callout` | `#D2E3E9` | `#2C4149` |

🔴 **這與第 1 份是相反的選擇**：Primer 寫兩組完整的值（52 + 41 個選擇器），
這份只換語意層。代價是**無法只改深色**，換來的是「一套色在兩種底色下都成立」。

五階灰的**色相鎖在 229.55deg 完全不動** —— 它們不是中性灰，
是帶著品牌藍的冷灰。這是為什麼深色底看起來是墨藍而不是純黑。

---

## 驗證

既有三關（`verify` / `check-bundles` / `audit-render`）驗的是內部一致性，
而**本份的識別度是位置與尺寸的計算結果** —— 它們三個一律看不到。

所以另外寫了 `scripts/_ts-claims-2026-10-01.mjs`：開真瀏覽器載入
`examples/ui-kit.html`，量 computed 與實際 rect。**10/10 通過。**

### 🔴 負向控制找到一個真的假綠

`scripts/_ts-negative-2026-10-01.sh` 逐一植入 6 個「不改顏色、不 crash」的 bug。
其中一個（把具名版的 `anchor-size()` 換成寫死的 `12rem`）
**第一版驗證器完全沒抓到** —— 因為它只量了一個浮層，
而植入落在另一個上。

> 🔴 **「驗了這個特徵」與「驗了每一個用到這個特徵的地方」是兩件事。**
> 已改成從 CSSOM 掃出所有宣告者再逐一驗。

### 刻意偏離原站的一處

深色主題的強調按鈕**改用深色字**：底 `#FF3487` 上白字只有 **3.45**
（僅過 AA-large），深墨字 **4.65**（過一般 AA）。
原站寫的是白字 —— 在 19.6px 粗體下剛好合規，換成小字就不合格。
**bundle 是給人照抄的，不能把「剛好過」當預設。**

---

## Dos & Don'ts

### ✅ Do

- 具名錨用夠獨特的名字並配 `anchor-scope`
- `anchor-name` 與 `position-anchor` **成對**出現
- **為浮層在版面上留一條溢出走廊** —— 沒空間的話退路無處可退
- 浮層要有自己的實底與邊框，不要靠陰影表達「浮在上面」
- 想疊層時先問是不是該用 top layer，而不是加大 z-index

### ❌ Don't

- 不要把 `flip-*` 與具名 `@position-try` 用在同一個元件上
- 不要混用具名尺標與 `anchor-size()`
- **不要用 `<dialog>` 做選單** —— 它搶焦點又鎖背景
- **不要用 `[open]` 選 popover** —— popover 沒有 `open` 屬性，
  樣式永遠不套且**沒有錯誤訊息**。用 `:popover-open`
- 不要判斷 `position-anchor !== 'none'`
- 不要把五階冷灰換成中性灰
- 不要把圓角「簡化」成單一 px 值（原站是 `4.9px 9.8px` 橢圓角，且隨字級縮放）

---

## 檔案

```
styles.css                    主入口（@import 以下全部）
.no-webfonts                  為什麼零字型（授權，不是「原站沒用」）
tokens/colors.css             3 個真值 + 五階冷灰 + 5 個語意 token
tokens/scale.css              間距（刻意留空的理由）、橢圓角、為何沒有 z-index 尺標
tokens/fonts.css              系統堆疊 + 原站字型的查證
components/layout.css         四欄 grid 與「浮層溢出走廊」
components/components.css     按鈕（透明邊框佔位）、卡片、程式碼、輸入框
components/overlay.css        🔴 核心：錨定、退路階梯、尺寸連動
components/top-layer.css      popover / dialog / ::backdrop 與 z-index 退場
examples/home.html            首頁範例
examples/ui-kit.html          🔴 完整示範（含可拖的尺寸連動滑桿）
```
