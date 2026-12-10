# Gamut Lift

> 每個色先有一個 sRGB 值（地板），P3 螢幕再換成同一個色的廣色域版本（升級）。換的只有 token 的值 —— `@supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { … } }` —— 元件 CSS 一條都不進分級、一個顏色字面值都沒有。

風格分類 `gamut-graded` —— **第 1 份（新分類）**。拆解自 [resend.com](https://api.example.com/)（Resend 首頁），擷取 2026-12-02，深色為主、淺色走原站 `.light-theme` 那一組值。capture slug `resend-gamut`，DESIGN.md 在 `systems/resend-gamut/`。

## 看圖

| 檔案 | 內容 |
|---|---|
| `assets/preview-ui-kit.png` | 1280 寬深色整頁 |
| `assets/preview-light-1280.png` | 1280 寬淺色整頁 |
| `assets/preview-phone-390.png` | 390 寬深色整頁 |

⚠ **截圖看不到升級**：headless Chrome 截圖是 sRGB。要看 P3 那一組，在 P3 螢幕（近幾年的 Mac、iPhone）用瀏覽器開 `examples/ui-kit.html` —— 「One name, two gamuts」那一區會寫「這台螢幕拿到的是 P3 升級值」，色塊下面印的是它現在實際拿到的值。綠、紅、藍那幾格在 P3 螢幕上會比截圖鮮。

示範頁的品牌（Relay）、客戶名、數字都是虛構的；版面照 Resend 首頁的區塊順序（hero → 客戶列 → 程式碼卡 → 雙卡 → 指標 → 引言）。

## 用法

```html
<html class="dark">                       <!-- 深色；拿掉 class 就是淺色 -->
<link rel="stylesheet" href="styles.css">
<span class="gl-badge gl-badge--ok">Delivered</span>
<section class="light-theme">…</section>  <!-- 主題孤島：裡面拿淺色那一組，照樣分級 -->
```

新增一組色（例：cyan）：在 `tokens/gamut.css` 同一個選擇器寫兩段 —— 地板 `--cyan-a9: #…`，升級包在兩層條件裡 `--cyan-a9: color(display-p3 …)`；角色層加 `--gl-x-ink: var(--cyan-a12)`；元件只讀 `--gl-x-ink`。⚠ `tokens/gamut.css` 現在是產生器的輸出（`node scripts/_gg-tokens-2026-12-02.mjs`），要加色就改產生器的 `SCALES`。

## 為什麼這樣做

| 決定 | 原站 | 本份 |
|---|---|---|
| 分級在哪一層 | 36 個 `@media (color-gamut: p3)`，裡面 432 個自訂屬性、0 個一般屬性 | 14 個，裡面 168 個自訂屬性、0 個一般屬性；元件層 0 個顏色字面值（主張 G3、G7a）|
| 地板 | 432 個 p3 宣告各有同選擇器同名的 sRGB | 168/168（G4）；sRGB 模擬下頁上 0 個廣色域值（G1）|
| 兩層條件 | `@supports (color:color(display-p3 1 1 1))` 包 `@media` | 同（G7a）。為什麼不能省：自訂屬性不在解析時驗值，條件內換成算不出來的值時，computed 是**父層繼承的值**，不是地板（G7b 量到）|
| alpha 也換 | 432 對裡 311 對 alpha 不同 | 逐字照抄（G5）；為什麼會變原站沒寫，本份不推測 |
| 中性灰 | Resend 自有的 `--gray-*` 只有 sRGB | 照抄、不替它補（原站最常讀的一組就是它）|
| 角色 token | 原站 utility 直接讀 `var(--slate-a11)` | 多一層 `--gl-*`，宣告在 `:root, .dark, .dark-theme, .light, .light-theme` 上 —— 只寫 `:root` 的話主題孤島會拿到根上解析好的值（G8）|
| 漸層框 | `linear-gradient(in oklab, slate-a6, slate-a4)` | 同（G9）。地板是舊式 `rgb()`，預設在 sRGB 內插；升級是 `color()`，預設 oklab —— 寫明 `in oklab` 兩種螢幕才走同一條中間色 |
| 焦點環 | `--ring-brand: var(--gray-a4)`（深色 `#caecff33`）| `--blue-a10`，對頁面底深色 7.52、淺色 3.61（G12）|
| 字 | Domaine、ABC Favorit（商用）、Inter、Commit Mono | DM Serif Display、Inter、Geist Mono（Google Fonts，內嵌）|

## 這個做法的極限（量過的）

- **它只在 P3 螢幕上有差**：sRGB 螢幕上本份與「只寫 hex」長得一模一樣。差異的大小：原站 432 對把 p3 值壓回 sRGB 跟地板比，ΔE（OK ×100）中位 1.73、p90 5.85；超出 sRGB 的 311 個裡 262 個是高彩度色 —— 中性灰幾乎沒差（中位 0.44）
- **headless 截圖與大部分檢查工具量不到升級**：要用 CDP `Emulation.setEmulatedMedia` 的 `color-gamut` 模擬才看得到（本份所有主張都這樣量）
- **切換色域時會跑過場**：元件的 `color .2s` 過場在 token 值換掉時照樣跑（視窗拖到另一台螢幕時會看到 0.2 秒的漸變）。主張腳本第一輪就是量到這個中間值（`oklab(…)`）而假紅

## 驗證

| 指令 | 結果 |
|---|---|
| `node scripts/_gg-claims-2026-12-02.mjs` | 主張 16/16（2 寬 × 2 主題 × 2 色域＋原始碼＋反事實）|
| `node scripts/_gg-negctl-2026-12-02.mjs` | 負向控制 14/14（植入在 scratch 副本、repo md5 前後相同）。前兩輪 11/14、13/14：兩個植入讓主張腳本崩成 RUN、一個植入沒打到、`@media all` 換掉條件時 G7a 沒紅 —— 都改了主張腳本（G-230⑦⑧⑫）|
| `node scripts/_gg-tokens-2026-12-02.mjs --check` | `tokens/gamut.css` 與原站逐字一致 |
| `node scripts/_rg-orig-2026-12-02.mjs` | 原站分級的統計（上表的數字）|
| `node scripts/_gm-live-2026-12-02.mjs <url>` | 選站量測器（self-test 3/3，`--self-test`）|

第一輪主張紅了 6 條，全部先印原始值再判（G-226③）：G1 的 `/oklab/` 吃到漸層的 `in oklab` 關鍵字（量錯）、G2 的「沒換」全是預設透明底（量錯，透明不是顏色）、G12 用 `a.focus()` 不觸發 `:focus-visible`（量錯，改送 Tab）、G11 兩個主題的 text-3 與淺色 info／warn 徽章不到 4.5（**bundle 錯**，改 a11／a12）。之後又紅三次：390 收起的 `<details>` 裡的鈕過場停在中途（量錯，改 `checkVisibility`）、`innerWidth` 在 mobile 模擬被撐成 413 卻判綠（量錯，W 改用 390）→ 改完抓到卡片被表格撐寬（**bundle 錯**，補 `min-inline-size: 0`）。
