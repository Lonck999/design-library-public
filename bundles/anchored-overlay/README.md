# Anchored Overlay

> 浮層不算座標，它宣告關係。
> 「這個選單貼著那顆按鈕的下緣」—— 位置是瀏覽器算出來的結果，
> 空間不夠時它自己往回退，而退路也是宣告的。

拆解自 **[primer.style](https://api.example.com/)**（GitHub Primer 設計系統），
擷取於 2026-09-22。
風格分類 `anchored-overlay` —— Library **第 21 類**、這個分類的第 **1** 份。

---

## 🔴 先看這個：本份的空洞由第 2 份補上（2026-10-03 補記）

下面「拆的是什麼、不是什麼」那節講了本份最大的限制：
**Primer 的錨定定位只存在於它出貨的 CSS 裡，線上並沒有在跑**
（實測 5 頁互動後 `anchor-name` producers = 0）。

**那個空洞已經由 `bundles/anchor-follow/` 補上**（daisyUI，2026-10-03）——
那份的錨定是真的在算位置：捲動 120px 時浮層位移與錨點位移完全相等。

| | 本份（#1 primer）| `anchor-follow`（#2 daisyUI）|
|---|---|---|
| 錨定線上在跑 | ❌ producers 0 / consumers 0 | ✅ **4 / 4 / orphan 0** |
| 退路機制 | ✅ **`@position-try` 6 個具名 ＋ flip-***  | ❌ 原站 0 個（那份 bundle 自己補的）|
| 方向怎麼表達 | 具名 fallback 清單 | **`position-area` 兩軸變數的乘積** |
| 浮層尺寸 | **具名尺標**（`medium × small`）| 寬度工具類（`w-52`）|

> 🔴 **兩份要一起讀。**
> 只看本份會以為「這技術還沒人真的用」；
> 只看第 2 份會以為「這流派不需要退路」。
> **本份是「退路階梯」的教材，第 2 份是「錨定真的會跟著走」的教材。**

---

## 🔴 先講這份拆的是什麼、不是什麼（G-27）

**拆的是**：Primer **出貨 CSS 裡**那道完整的錨定定位階梯。
**不是**：「Primer 的選單在線上就是這樣飛的」。

這個區別是實測出來的，不是保守講法。
`scripts/_pr-find-anchor-page.mjs` 打開 5 個元件頁
（action-menu / select-panel / overlay / tooltip / product），
把每頁所有 `button` / `summary` / `[aria-haspopup]` 都點過一輪，再量 computed 值：

| | 靜止 | 互動後 |
|---|---|---|
| `anchor-name` producers | 0 | **0**（5 頁全部）|
| `position-anchor` consumers | 0 | **0**（5 頁全部）|
| `:popover-open` | 0 | 1（popover 確實在跑）|
| `.prc-AnchoredOverlay-*` 元素 | 0 | 22（select-panel 頁）|

原因在 CSS 裡看得到 —— 錨定那條路被屬性開關擋著：

```css
.prc-Overlay-Overlay-jfs-T:not([data-anchor-position]):not([data-variant="modal"]) {
  left: var(--left, auto);     /* ← 線上走這條：JS 算好座標塞進來 */
  top:  var(--top,  auto);
}
```

**對照組**：同一支腳本量 `anchor-tool.com`，
`producers=2`（`anchor-name: --tooltip`、`--imcb-label`）、`consumers=2` ——
機制本身可用，是 Primer 還沒把開關打開。

> 🔴 所以本 bundle 的主張是「**這套 CSS 定義的關係**」，
> 不是「這個站的選單會這樣飛」。前者查得到證據，後者實測是假的。

---

## 為什麼收這一份（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 20 類全部滿額。
依 G-19 改問「表達手法上缺什麼」，依 G-25 答案必須是可重跑的數字。

```bash
bash scripts/_gap-2026-09-20.sh      # A 段就是這個維度
```

```
bundles 總數 45
  anchor-name      → 0 份      position-anchor → 0 份
  position-area    → 0 份      anchor()        → 0 份
  @position-try    → 0 份      :popover-open   → 0 份
  @starting-style  → 0 份

庫目前的替代手法：
  position: absolute  58 處
  position: fixed     22 處
  z-index             64 處    ← 全部靠數字硬排
```

⚠️ **captures 側那些「17 站有 anchor-name」大部分是假陽性**（G-20 早就警告過）：
逐一展開後只有 3 站真的寫了具名錨（nerdy-dev、oddbird、scroll-driven-animations），
其餘都是 `all: unset` 展開出來的 `anchor-name: unset`。
**但 bundles 側的 0 是乾淨的 0，結論不變且更強。**

### 選站實測（G-20：不靠印象）

`scripts/_cand-2026-09-22.sh`，curl 7 個候選的服務端 CSS：

| 候選 | `anchor()` | `@position-try` | popover | 判定 |
|---|---|---|---|---|
| open-ui.org | 0 | 0 | 0 | ❌ **講這個題目的官方站，自己沒用** |
| una.im | 0 | 0 | 0 | ❌ |
| **primer.style** | **20** | **6** | **6** | ✅ 兩軸都有分量 |
| anchor-tool.com | 1 | 0 | 0 | △ CSS 只有 6.5KB，拆不出系統 |
| chromestatus.com | 0 | 0 | 0 | ❌ |
| carbonplan.org | 0 | 0 | 0 | ❌ |
| backers.webawesome.com | 0 | 0 | 2 | ❌ 且已收過 webawesome |

> ⚠️ **「最像會用這個技術的站」跟「真的用了的站」是兩回事。**
> open-ui.org 正是 popover / anchor 規格的推廣站，實測 CSS 全 0。
> 這跟 G-20 記的 open-props.style 是同一個形狀。

並確認是**第一方**而非 docs 框架（G-7）：
選擇器 `.prc-AnchoredOverlay-*`、`.prc-TooltipV2-*`，
變數 `--anchored-overlay-anchor-offset-left/right`、`--anchored-overlay-top-override`。

---

## 三個識別特徵

### 1 · 四層降級階梯（最值得抄的一招）

浮層定位不是「算一個座標」，是「宣告一組關係 + 一組退路」：

| 層 | 機制 | 原站證據 |
|---|---|---|
| ① 貼邊 | `left: anchor(left)` / `top: calc(anchor(bottom) + 4px)` | 20 處 |
| ② 翻面 | `position-try-fallbacks: flip-inline, flip-block, flip-start` | 3 條 |
| ③ 具名退路 | `@position-try --outside-left-to-bottom` 等 | 6 個 |
| ④ 硬指定 | `top: var(--anchored-overlay-top-override, anchor(top))` | 3 處 |

瀏覽器由上往下試，用第一個放得下的。**全程沒有 JavaScript 參與定位。**

🔴 **② 與 ③ 是兩種不同性質的補救，別混用**：

```css
/* flip-* ＝ 整個翻到對面 → 用在「方向可換」的選單 */
position-try-fallbacks: flip-inline, flip-block, flip-start;

/* --fit-block-* ＝ 留在原邊，改成撐到視窗邊界
   → 用在「必須跟著錨點那一側」的長列表，翻面會讓人失去方向感 */
@position-try --ao-fit-block-top {
  bottom: calc(100vh - anchor(top) + var(--ao-overlay-offset));
  top: var(--ao-space-s);
  height: auto;
  max-height: none;
}
```

### 2 · 浮層尺寸是兩組正交的具名尺標

```
width:  xsmall 12rem / small 20rem / medium 30rem / large 40rem / xlarge 60rem
height: small 16rem / medium 20rem / large 27rem / xlarge 37.5rem
```

兩組**互相獨立、可任意組合**。
於是描述一個浮層是「medium × small」**兩個字**，不是四個數字。

⚠️ `27rem`（432px）、`37.5rem`（600px）不是 4px 尺標的倍數 ——
它們由**內容量**決定（能放幾列選項），不是尺標推出來的。
不要為了「一致」把它們硬對齊到 4 的倍數。

### 3 · 陰影四階與尺寸同構，且深淺主題「換掉哪一半在工作」

每階都是「1px 實邊界線 + 一組模糊投影」的疊加：

```css
/* 淺色：邊界線半透明，撐場的是投影 */
--ao-shadow-small: 0 0 0 1px rgba(209,217,224,.25), 0 6px 12px -3px …;

/* 深色：邊界線變實色 —— 深色底上投影幾乎看不見 */
--ao-shadow-small: 0 0 0 1px #3d444d,            0 6px 12px -3px …;
```

> 這不是「換個顏色」，是換掉分工。已用 negative control 驗過（見下）。

---

## 驗證

### 自己寫的幾何驗證器（G-23）

`verify.mjs` 驗 token 數字、`check-bundles` / `audit-render` 驗內部一致性 ——
**沒有任何現成工具會驗「這個浮層的左緣有沒有對齊那顆按鈕的左緣」**，
而那正是本 bundle 的核心主張。

```bash
node scripts/_ao-geom-verify.mjs      # 36 通過 / 0 失敗
```

七個案例（四方向 + 三對齊 + tooltip），每個都量實際座標並附 **negative control**：
拿掉 `position-anchor` 後座標**必須改變**，否則「對齊」可能只是兩者剛好都在同個位置。

```
✅ 上緣 = 錨點下緣 + 4px   computedTop=538.281  btn.bottom=534.3
✅ 左緣對齊錨點左緣        ov.x=492.3  btn.x=492.3
✅ negative control        (492.3,534.3) → (0,-4)
```

深色陰影那條也有 negative control：
把兩個主題的值弄成相同時，「兩者不同」那條**必須失敗**——
不然那個斷言沒有鑑別力。

### 🔴 做這份時踩到的兩個坑

**坑一：`inset` 簡寫在後載入的檔案裡，靜默吃掉 `top`（G-118 同型）**

原本 `inset: auto` 寫在 `top-layer.css` 的 `[popover].ao-overlay`（用來清掉 UA 的 `inset: 0`）。
但 `inset` 是**簡寫**，會一次覆蓋四個長寫方向 ——
它把 `overlay.css` 裡 `[data-side]` 設好的 `top` / `bottom` 整個吃掉，
**特異性相同、只是順序在後，完全合法、完全不報錯。**

症狀是這樣的：

```
❌ 上緣 = 錨點下緣 + 4px   ov.y=-4      ← 浮層飛到視窗頂端
✅ 左緣對齊錨點左緣        ov.x=492.3   ← 水平卻完全正確
```

**水平沒壞是因為 `[data-align][data-side]` 是 0-3-0，壓得過 `[popover].ao-overlay` 的 0-2-0；
垂直沒有那層保護就中了。** 修法是把 `inset: auto` 搬回 `.ao-overlay` 基礎規則。

**坑二：驗證器自己錯了，而它的錯看起來完全像 bundle 的 bug**

修好坑一後仍有兩條紅：

| 紅燈 | 真相 |
|---|---|
| 「上緣差 4px」 | 我用 `getBoundingClientRect` 量，**量到動畫第一格**（`translateY(-4px)`）。CSS 是對的 |
| 「深色邊界線不是實色」 | 我用 `split('),')[0]` 取第一層，**CSS 變數值有換行**，切過頭讀到第二層 |

⚠️ 第一條特別危險：差距**固定 4px、剛好等於 `--ao-overlay-offset`**，
極容易被讀成「offset 沒吃到」而跑去改 CSS —— **把對的東西改壞**。
兩條都改成讀 computed 值 / 用括號配對解析後，36/36 全綠。

> 🔴 **驗證器報錯時，先問「原站／我的產出到底長怎樣」再改自己的東西**（G-21）。
> 這次如果照著紅燈改 CSS，會得到一個「測試全綠但錯誤」的 bundle。

### 字型（G-117 / G-119 同型的預防）

Mona Sans 是 **OFL-1.1**（`assets/fonts/MonaSans/OFL.txt`），可內嵌。
實測本 bundle 內的 woff2（fontTools，可重跑）：

```
MonaSans-VF.woff2   wdth 75–125（預設 100）
                    wght 200–900（🔴 預設 200）
                    opsz 0–100  （預設 0）
                    ital 0–0
特性：aalt case ccmp dnom frac kern liga locl mark numr ordn
      pnum rlig sinf ss01–ss10 subs sups tnum
```

🔴 **預設 `wght` 是 200 不是 400** —— 沒寫 `font-weight` 的元素會是細體，
不報錯、不 404、截圖上只是「看起來比較細」。`layout.css` 的 `body` 明確寫了 400。

⚠️ `opsz` 軸存在但原站沒開 `font-optical-sizing`，本 bundle 也不開 ——
**原站沒用的東西加進來就不是拆解而是創作。**

---

## 怎麼用

```html
<link rel="stylesheet" href="bundles/anchored-overlay/styles.css">

<span class="ao-anchor-scope">
  <button class="ao-btn ao-anchor" style="--ao-anchor-name: --my-menu"
          popovertarget="my-menu">選單 ▾</button>

  <div popover id="my-menu"
       class="ao-overlay ao-overlay--w-small ao-overlay--h-small"
       style="--ao-anchor-name: --my-menu"
       data-side="bottom" data-align="start">
    <ul class="ao-menu">
      <li class="ao-menu__item">項目<span class="ao-menu__shortcut">⌘R</span></li>
    </ul>
  </div>
</span>
```

🔴 **`anchor-name` 與 `position-anchor` 必須成對**（上面兩個 `--my-menu`）。
只寫一半不會報錯，浮層會安靜地退回一般絕對定位 ——
看起來只是「位置怪怪的」，沒有任何訊號。

⚠️ 兩者還要在同一個**錨定可及範圍**內：錨點必須是浮層的祖先，或兩者都在 top layer。
`.ao-anchor-scope` 就是在給這個保證。

---

## Dos & Don'ts

**Do**

- 浮層先問「它貼著誰」，再決定貼哪一邊 —— 座標是結果不是輸入
- 退路寫成有序清單，讓瀏覽器自己挑第一個放得下的
- 尺寸用具名尺標，`width` 跟 `height` 分開挑
- 深色主題把邊界線調實，不要只把投影調暗
- 一定要寫 `@supports not (anchor-name: --x)` 的降級（本 bundle 已附）

**Don't**

- ❌ 不要用 `z-index` 疊浮層 —— top layer 根本不參與那場比賽
- ❌ 不要只寫 `anchor()` 不寫 `position-try-fallbacks`，浮層在視窗邊緣會被裁掉
- ❌ 不要把 `flip-*` 跟 `--fit-block-*` 用在同一個元件（一個換方向、一個撐滿，語意衝突）
- ❌ 不要在後載入的檔案裡用 `inset` 簡寫覆蓋單邊定位（見上面坑一）
- ❌ 不要假設可變字型的預設字重是 400

---

## 檔案

```
bundles/anchored-overlay/
├── styles.css                  主入口（@import 全部）
├── tokens/
│   ├── colors.css              深淺兩組完整 token（屬性切換，非 color-mix 推導）
│   ├── scale.css               4px 尺標 + 浮層具名尺寸 + 動效
│   └── fonts.css               Mona Sans VF（🔴 預設 wght 200 的警告在這）
├── components/
│   ├── layout.css              版面、斷點、窄螢幕退回 sheet
│   ├── components.css          按鈕/卡片/表單/標籤
│   ├── overlay.css             🔴 四層降級階梯（核心）
│   └── top-layer.css           popover / dialog / tooltip / backdrop
├── examples/
│   ├── home.html               首頁示範（縮窄視窗看 flip 生效）
│   └── ui-kit.html             七組元件示範
└── assets/fonts/MonaSans/      MonaSans-VF + Mono + OFL.txt
```

相關腳本：

```bash
bash scripts/_cand-2026-09-22.sh        # 候選站實測（選站依據）
node scripts/_pr-find-anchor-page.mjs   # G-27：線上有沒有真的渲染
node scripts/_ao-geom-verify.mjs        # 幾何驗證 36/36（含 negative control）
```
