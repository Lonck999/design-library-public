# Anchor Follow

> 浮層不記座標，它記關係 —— 而且關係是**兩個軸的格子座標**。
> 「貼著那顆按鈕的下緣、向行尾展開」寫成兩個變數，
> 位置由瀏覽器算，捲動時它真的跟著走。

拆解自 **[daisyui.com/components/dropdown](https://api.example.com/components/dropdown/)**
（daisyUI 5.7.47），擷取於 2026-10-03。
風格分類 `anchored-overlay` —— 這個分類的第 **2** 份（配額補滿 2/2）。

---

## 🔴 先講這份拆的是什麼、不是什麼（G-27）

**拆的是**：原站「方向 = 垂直軸 × 水平軸」這個座標系，
以及**錨定定位真的在線上算位置**這件事。

**不是**：daisyUI 的全部（它有 60+ 元件，這裡只收浮層相關的那組）。
**也不是**：一套可以直接取代 daisyUI 的框架 ——
`.af-*` 是為了讀懂做法而重寫的，class 名字刻意不同。

---

## 🔴 它與第 1 份（`anchored-overlay`）是互補，不是重複

這是收它最重要的理由。`anchored-overlay`（拆自 Primer）的 README
自己明寫：「拆的是 Primer **出貨 CSS 裡**那道階梯，
不是『Primer 的選單在線上就是這樣飛的』」——
實測 5 個元件頁、把所有觸發器點過一輪，`anchor-name` producers **仍是 0**。

| | `anchored-overlay`（#1，Primer）| 本份（#2，daisyUI）|
|---|---|---|
| 錨定在線上跑嗎 | ❌ producers 0 / consumers 0 | ✅ **producers 4 / consumers 4 / orphan 0** |
| 退路機制 | ✅ `@position-try` 6 個具名 ＋ flip-* | ❌ **原站 0 個**（本 bundle 補上）|
| 方向怎麼表達 | 具名 fallback 清單 | **兩軸變數的乘積** |
| 浮層尺寸 | 具名尺標（`medium × small`）| 寬度工具類（`w-52`）|
| 主題機制 | `[data-color-mode]` 兩組完整值 | `[data-theme]` 兩組完整值（oklch 原生）|

> 🔴 **兩份合起來才是完整的 anchored-overlay**：
> 一份教「退路怎麼排」，一份教「錨定真的會跟著走」。
> 單看任何一份都會得到偏掉的印象。

---

## 🔴 核心機制：一條宣告，十二個方向

原站 `.dropdown` 只有**一條**定位宣告：

```css
.dropdown {
  position-area: var(--anchor-v, block-end) var(--anchor-h, span-inline-end);
}
```

然後 12 個修飾類別**只改這兩個變數，一行定位都不再寫**：

```css
.dropdown-top    { --anchor-v: block-start; }
.dropdown-bottom { --anchor-v: block-end; }
.dropdown-center { --anchor-h: center; }
.dropdown-start  { --anchor-h: span-inline-end; }
.dropdown-end    { --anchor-h: span-inline-start; }
.dropdown-left   { --anchor-h: left;  --anchor-v: span-bottom; }
.dropdown-right  { --anchor-h: right; --anchor-v: span-bottom; }
/* 再加 6 個 center/end/start × left/right 的組合覆寫 */
```

🔴 **要新增一個方向 = 給兩個變數值，不要再寫一條 `position-area`。**
寫了就讓座標系退化成 case 列表，而那正是這份的設計決策被破壞的方式。

實測線上 `position-area` 的 **29 個真值**正好是兩軸的笛卡兒乘積：

```
end span-end 10 / end span-start 7 / end center 3
start span-end 1 / start center 1 / start span-start 1
left  span-bottom 1 / left  center 1 / left  span-top 1
right span-bottom 1 / right center 1 / right span-top 1
```

⚠ `.dropdown-left` 為什麼要寫**兩個**值：只改 `--anchor-h: left`
會讓 `--anchor-v` 停在預設的 `block-end`，浮層卡在左下角而不是正左方。

---

## 🔴 錨定追隨 —— 本份存在的理由（實測數字）

打開 popover → 捲動 120px → 量浮層與錨點各自的位移：

| 浮層 | 錨點 | 浮層位移 | 錨點位移 | 跟上了 |
|---|---|---|---|---|
| `#changelog` | `--changelog` | (0, −32) | (0, −32) | ✅ |
| `#popover-1` | `--anchor-1` | (0, −120) | (0, −120) | ✅ |

**位移完全相等** ⇒ 位置由錨定關係算出，不是 JS 在 scroll 事件裡補。
頁面上 JS 定位庫（floating-ui / popper / tippy）命中數 = **0**。

### ⚠ 同一頁上就有一個反例，值得單獨記住

`#navbar-item-5` 的 computed `position-anchor` 是 **`normal`**（沒有錨點），
但 `position-area: end center` 照樣宣告著 —— 捲動測試位移 **(0, 0)**。

> 🔴 **那是「只寫一半」的實物**：`position-area` 有、錨點沒有，
> 於是整條 `position-area` 失效，而**畫面上看不出錯**。
> 這條在 Primer 那份就寫過（「必須成對，否則安靜地退回一般定位」），
> 本次在真站上抓到實例。

---

## 🔴 三個刻意偏離原站的地方

### ① 補上退路（原站完全沒有）

實測：

```
computedWithFallbacks   = 0
cssHasPositionTryAtRule = false
CSS.supports("position-try-fallbacks", "flip-block") = true   ← 瀏覽器支援，是它沒寫
```

擠壓測試（CDP 改成 420×420 再開浮層）：

```
pop [164,111,144,277]   anchor [164,56,36,15]
popBelowAnchor=true   overflowsRight=-112   overflowsBottom=-32
```

⚠ **沒有溢出，但也沒有翻邊** —— 那個浮層本來就小，塞得進去。
🔴 **「沒出事」不等於「有退路」**，真正的證據是 `computedWithFallbacks = 0`：
空間不夠時原站沒有任何補救。

本 bundle 補了 4 個具名退路 ＋ `flip-*`（見 `components/anchor.css`）。
理由：**不要把原站的缺口當成「這個流派就是這樣」。**

### ② outline 按鈕不寫死近白文字

原站那顆 `btn-outline` 的文字色是 `oklch(0.97807 0.029 256.847)`（近白），
它成立是因為**躺在一張深藍卡片上**（實測對比 4.89 ✓）。
本 bundle 改用 `currentColor` 承襲脈絡 —— 寫死的話在淺色底上就不合格。

### ③ 停用狀態不用半透明文字

原站 disabled 文字色是 alpha 0.5。本 bundle 改成不透明混色
（`color-mix(in oklab, var(--af-base-content) 62%, var(--af-base-300))`），
維持可讀 —— 「停用」靠游標、`aria-disabled`、不可點來表達，
不是靠把字淡到看不見。

---

## 🔴 兩個 probe／extract 的假陰性與誤報（都已查證）

### `extract` 的 contrast warning 是**量法誤報**，不是缺陷

`extract` 報「1 個按鈕文字對比低於 WCAG AA 4.5:1」。那顆是 contrast **1.07**
的 "More details"：

```
cls             = btn btn-block group btn-outline mt-6 shadow-none
color           = oklch(0.97807 0.029 256.847)   ← 近白
backgroundColor = rgba(0, 0, 0, 0)               ← 🔴 透明
contrastBasis   = page-background                ← 於是拿白色頁面底去比
```

實測往上層找有效底色（`scripts/_af-contrast-2026-10-03.mjs`）：

```
祖先鏈  a.btn.btn-block     rgba(0,0,0,0)  alpha 0  data-theme="dark"
        div.card-body       rgba(0,0,0,0)  alpha 0
        div.card.not-prose  oklch(0.546 0.245 262.881)  alpha 1  ← 藍色卡片

對白色頁面底      1.07   ← extract 算的
🔴 對真實有效底色 4.89   ← 真的對比，通過 AA
```

→ **原站沒有做錯**，所以本 bundle 不因為這條 warning 改任何設計
（G-8：「A 是錯的」不一定等於「A 的值是錯的」）。
⚠ 根因與 KNOWN-ISSUES 2026-09-25 那條（`audit-render` 的 `effBg` 走不到 `html`）
同源：**底色透明時往上層找有效背景這一步，`extract.mjs` 沒有做。** 已另記一條。

### `probe-theme` 的 `dualTheme: false` 是假陰性

實測 CDP 切 `data-theme="dark"` 後 **8 個欄位真的變**：

```
htmlColorScheme  light                    → dark
base100          oklch(100% 0 0)          → oklch(25.33% .016 252.42)
base200          oklch(98% 0 0)           → oklch(23.26% .014 253.1)
baseContent      oklch(21% .006 285.885)  → oklch(97.807% .029 256.847)
primary          oklch(45% .24 277.023)   → oklch(58% .233 277.117)
cardBg           oklch(0.98 0 0)          → oklch(0.2326 0.014 253.1)
```

本站是完整的雙主題。（這是 `dualTheme: false` 的第三條假陰性路徑，
前兩條見 KNOWN-ISSUES 2026-09-25 與 2026-10-02。）

🔴 `primary` 在深色下**不是把淺色調亮**：L 45%→58% 而 C 從 .24→.233 微降。
照「同色調亮」做會得到過飽和的紫。**兩組值各自寫，不要推導。**

---

## 🔴 其他「照抄會壞」的細節

| 細節 | 實測 | 不照做的後果 |
|---|---|---|
| `inset: auto` | 四邊 inset 必須都是 auto | 任一邊被指定（含被 reset 設成 0）⇒ `position-area` **整個失效**（G-122 同型）|
| 轉場清單含 `display, overlay` | ＋ `transition-behavior: allow-discrete` | 少了它們 ⇒ 關閉時瞬間消失，退場動畫播不完 |
| `@starting-style` | 進場起點 | 沒有它 ⇒ **進場動畫整段不播**（退場照播，很容易誤判成「有動畫」）|
| 按鈕陰影第一層是 `inset` | `0 .5px 0 .5px oklch(1 0 0 / .06) inset` | 拿掉 ⇒ 按鈕從「有厚度」變「平貼」，不報任何錯 |
| 按鈕上下 padding = **0** | 高度靠 `min-height` | 寫 `padding: 8px 16px` ⇒ 高度不同且文字不垂直居中 |
| ghost 按鈕邊框是**透明的 1px** | `1px solid rgba(0,0,0,0)` | 寫 `border: none` ⇒ hover 加邊框時按鈕長大 1px 而抖動 |
| 圓角是**三個角色**不是一條尺標 | `--radius-selector/field/box` | 壓成單值階 ⇒ 所有東西圓角一致，失去「膠囊徽章＋小圓角按鈕＋中圓角浮層」的味道 |
| menu item 用 **grid 三欄** | `minmax(auto,max-content) auto max-content` | 換成 flex + space-between ⇒ 尾端有長徽章時文字被擠掉 |
| 浮層底色 = 頁面底色 | 都是 `base-200`，靠**邊界線**分層 | 拿掉 border ⇒ 浮層與頁面融在一起 |
| 選單作用中項用 `neutral` | 不是 `primary` | 用主色 ⇒ 當前項看起來像主要行動 |

---

## 檔案結構

```
anchor-follow/
├── styles.css                 主入口（@import 全部）＋ 本份的總說明
├── tokens/
│   ├── colors.css             oklch 原生色票、兩組完整主題值
│   ├── scale.css              🔴 圓角三角色 ＋ 間距 ＋ 動作
│   └── fonts.css              Outfit（唯一 webfont）＋ 兩組系統堆疊
├── components/
│   ├── anchor.css             🔴 **先讀這個** —— 兩軸座標系與退路階梯
│   ├── components.css         按鈕、選單、徽章
│   └── layout.css             版面、容器、焦點環
├── examples/
│   ├── home.html              範例首頁（sticky 導覽裡的錨定選單）
│   └── ui-kit.html            完整元件展示（7 個浮層、5 個方向）
└── assets/fonts/Outfit/       46KB，兩檔 woff2
```

## 用法

```html
<link rel="stylesheet" href="styles.css">

<!-- 觸發器：給一個具名錨 -->
<button class="af-btn af-anchor" style="--af-anchor-name: --my-menu"
        popovertarget="m1" type="button">開啟 ▾</button>

<!-- 浮層：指回同一個名字。🔴 兩邊必須成對 -->
<ul popover id="m1" class="af-dropdown af-menu"
    style="--af-anchor-target: --my-menu">
  <li><button type="button">項目一</button></li>
</ul>
```

換方向就加類別（**不要自己寫 `position-area`**）：

```html
<ul popover class="af-dropdown af-dropdown-top af-dropdown-end af-menu" …>
```

零 JS 的 `<details>` 版本（⚠ 這條路徑**不走錨定**，靠父層
`position: relative`，捲動時不跟隨）：

```html
<details class="af-dropdown">
  <summary class="af-btn">開啟</summary>
  <ul class="af-dropdown-content af-menu">…</ul>
</details>
```

---

## 驗證

這份除了跑過庫內的五關（`verify` / `design.md lint` / `check-bundles` /
`verify-fonts` / `audit-render`），另外補了兩支**針對「真的能用」**的腳本：

```bash
node scripts/_af-usable-2026-10-03.mjs     # 26 項：錨定配對、追隨、退路、擠壓、
                                           # details、雙主題、字型、CSS 錯誤、token
bash scripts/_af-negctl-2026-10-03.sh      # 負向控制：植入 6 個真的會犯的 bug
```

🔴 **負向控制是必要的** —— 26/26 全綠也可能是「斷言量錯目標」。
植入的六個：拿掉 `position-anchor`（孤兒錨點）、刪掉退路、
token 名字拼錯、`inset: auto` 改成 `inset: 0`、刪掉深色主題、刪掉 `@font-face`。
每個都必須讓測試變紅，還原後必須回到全綠（**兩個方向都測**）。

### ⚠ 寫測試時踩到的坑（記在這裡，因為它很容易重犯）

初版擠壓測試報 `ovp` 溢出 **1136px**，看起來像 CSS 寫壞了。
實際上：那支測試先 `scrollTo(0,0)` 再開浮層，而 `ovp` 的錨點在 **y=1644**
（頁面深處）—— 浮層**正確地**跟著畫面外的錨點跑出視窗。
`1514 + 122 − 500 = 1136`，數字完全對得上。

> 🔴 **是測試量錯目標，不是 bundle 有問題。**
> 退路只該在「錨點可見但空間不足」時介入，所以正解是
> **先把錨點 `scrollIntoView` 再量**，並只對錨點真的可見的浮層斷言。
> （同 KNOWN-ISSUES 的「斷言會安靜地量錯目標」那組。）

---

## 選站的量測依據（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 `anchored-overlay` 缺 1（1/2）。
20+ 個候選站實測（`scripts/_cand-anchor-2026-10-03.mjs`，
判準沿用 G-7 第一方 / G-17 識別度在 CSS / G-20 排除 `unset` 展開）：

| 站 | anchor 維度合計 | 結果 |
|---|---|---|
| **daisyui.com/components/dropdown/** | **42** | ✅ 本份 |
| nerdy.dev | 21 | 已抓過（`scroll-linked`）|
| chrome.dev/carousel-configurator | 8 | 偏 `ua-generated-ui` |
| anchor-tool.com | 6 | 太小，無產品 UI |
| m3 / spectrum / atlassian / polaris / radix / ark / flowbite / shoelace / open-ui / franken-ui | 0 ~ 2 | 全部不足 |

G-143 已查：`check_prior_verdict.py daisyui.com` → exit 0，**無否決記錄**
（既有 capture 是 `cascade-layered`，不同維度、不同頁面）。

CSS 第一方 169 條規則 / offsite 0 條（只有 fonts.googleapis.com 的字型）。

---

## 相關

- 同分類第 1 份：`bundles/anchored-overlay/`（Primer，退路階梯的教材）
- 擷取資料：`captures/daisy-anchor/`（四支 probe 齊全）
- 拆解草稿：`systems/daisy-anchor/draft.json`
- 實測腳本：`scripts/_cand-anchor-2026-10-03.mjs`（選站）、
  `_du-anchor-live-2026-10-03.mjs`（線上錨定）、
  `_da-claims-2026-10-03.mjs`（逐條主張）、
  `_af-contrast-2026-10-03.mjs`（contrast 誤報）、
  `_af-usable-2026-10-03.mjs`（可用性）、
  `_af-negctl-2026-10-03.sh`（負向控制）
