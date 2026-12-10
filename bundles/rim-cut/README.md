# Rim Cut

> 框不是 border，是一層遮罩合成挖出來的環。

拆解自 [www.raycast.com](https://api.example.com/)（Raycast 首頁，擷取 2026-12-04，深色）。風格分類 **`mask-ringed`** —— 新分類第 1 份（1/2）。capture／system slug `rim-cut`，設計說明在 `systems/rim-cut/DESIGN.md`。

## 一個環怎麼畫

```css
.rc-rim { position: relative; isolation: isolate; }
.rc-rim::before {
  content: ""; position: absolute; inset: calc(-1 * var(--rc-host-bw, 0px)); z-index: 1;
  border-radius: inherit;                       /* 跟著宿主的圓角 —— border-image 做不到 */
  padding: var(--rc-rim-w);                     /* 環寬 */
  background: var(--rc-rim-paint) border-box;   /* 顏料（漸層） */
  opacity: var(--rc-rim-alpha, var(--rc-rim-on));
  pointer-events: none;
  mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);  /* 挖掉中央 */
}
```

全 bundle 只有這一條挖空遮罩（`tokens/rim.css`）。要環就在 markup 加 `.rc-rim`，再用修飾類選顏料與狀態：

| 修飾類 | 只換哪個 token | 原站對應 |
|---|---|---|
| `.rc-rim--edge` | `--rc-rim-paint: var(--rc-rim-edge)`（上下緣亮）| `.surface::before`（macOS 玻璃面板）|
| `.rc-rim--diag` | `--rc-rim-paint: var(--rc-rim-diag)`（兩個對角亮）| `.card::before` |
| `.rc-rim--sheen` | `--rc-rim-paint: var(--rc-rim-sheen)` | `.story::after`、`.templateCard::after` |
| `.rc-rim--fall` | `--rc-rim-paint: var(--rc-rim-fall)`（上亮下消失）| `.selectedBackdrop::after`、`.placeholder::after`、`.activeBackdrop::before` |
| `.rc-rim--faint`／`--soft` | `--rc-rim-on: .09`／`.2` | 原站 opacity .09／.2 |
| `.rc-rim--reveal` | `--rc-rim-alpha: 0`，hover／focus-visible 才回到 `--rc-rim-on` | `.story:hover::after { opacity: 1 }` |
| `.rc-rim--selected` | `--rc-rim-alpha: 0`，`[aria-selected="true"]` 才回到 `--rc-rim-on` | `.selectedBackdrop`（原站是另一個元素跟著移動）|

宿主自己有實心框時宣告 `--rc-host-bw: var(--rc-rim-w)`，環往外蓋到框上（故事格：平時 1px 實心框，hover 框變透明、漸層環淡入在同一個位置）。

⚠ `--rc-rim-alpha` **不在 `:root` 宣告**：`var()` 在宣告處就解析，根上寫 `--rc-rim-alpha: var(--rc-rim-on)` 會讓所有沒有狀態修飾類的宿主繼承到已解析的 1，`.rc-rim--soft` 改 `--rc-rim-on` 就沒用（負向控制 `root-alpha` 量這件事）。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 單一入口 |
| `tokens/fonts.css` | Inter（OFL，`assets/fonts/inter/`，取自本庫 gamut-lift 的 embed-fonts 產出）|
| `tokens/roles.css` | 原站 `--grey-*`／`--rounding-*`／`--spacing-*` 逐字抄、Download 鈕與面板的陰影 |
| `tokens/rim.css` | ★ 環：token、唯一一條挖空遮罩、修飾類、forced-colors／reduced-motion、兩條淡出取交集（`.rc-fade`）|
| `components/site.css` | 元件（0 條 mask）|
| `components/components.bundle.js` | 只寫 `aria-selected`（分段切換、命令列表方向鍵）；不碰環 |
| `examples/ui-kit.html` | 示範頁 |
| `assets/preview-ui-kit.png`、`preview-phone-390.png`、`preview-tiles-hover.png` | 1280 整頁、390 整頁、故事格 hover（第 2 格的環）|

## 驗證

- 主張 `node scripts/_rc-claims-2026-12-04.mjs` **21/21**：原始碼（挖空遮罩 1 條、元件 0 條 mask、JS 0 處碰環）、每個宿主的 computed（exclude／content-box／padding＝`--rc-rim-w`／圓角＝宿主／pointer-events none）、**像素**（同一頁「有環 vs `::before{display:none}`」逐點相減：環帶有差、內縮 r+w+2 的中央 9×9 格 Δ≤1、圓角外 (1,1) Δ≤1）、狀態（hover、鍵盤 Tab、分段切換、命令列表、無狀態修飾類的膠囊 .2）、根上改 `--rc-rim-w: 3px` ⇒ 非示範宿主全跟著變、forced-colors、reduced-motion、390 寬不溢出（跟 390 比，不跟 innerWidth 比）、窄層卡片圓角 20／環 20
- 負向控制 `node scripts/_rc-negctl-2026-12-04.mjs` **15/15**（scratch 副本植入、repo 受測檔 md5 前後相同；含 1 個「應該照綠」的對照組）
  - 第一輪 13/14：`root-alpha` 照綠 —— R4e 量的命令列表宿主有 `.rc-rim--selected` 自己宣告 alpha，陷阱碰不到它。補 R4f（沒有狀態修飾類的膠囊）後紅
  - ghost 鈕加透明框後 R3b 紅（環縮在框內 1px）—— bundle 錯，補 `--rc-host-bw` 與 R2c；植入 `btn-no-host-bw` 照綠是因為框也讀同一個 token（結構防住），改成 `btn-bw-untied`（G-232）
- `verify.mjs`：色彩 2/2、主色 2/2、圓角通過、特徵 CSS 6/6、排版 3/4（button 7.7%：原站第一個 `<button>` 是 13px 命令列，front matter 寫主按鈕 Download 14px —— DESIGN.md 說明）
- `verify-fonts` 全過；`audit-render` 低對比 0（頁尾原本 grey-300 3.75，改 grey-200）；`check-bundles` rim-cut 無問題；`design.md lint` 0 errors
- `verify-forced-colors`：按鈕 6/6、焦點 8/8、卡片 0/12 —— 工具只認 border 不認 outline（見下方已知限制）

## 原站沒有、本份加的

- forced-colors：環關掉、宿主畫 `outline: var(--rc-rim-w) solid CanvasText`（原站 0 條）；按鈕與分段切換鈕帶 1px 透明框
- 鍵盤：`:focus-visible` 也讓 `.rc-rim--reveal` 淡入（原站只有 `:hover`）
- reduced-motion：環的過場、故事格按下的 scale(.98) 關掉

## 已知限制

- 宿主的 `::before` 被環佔用；元件要另畫裝飾請用 `::after`
- 舊 WebKit 只認 `-webkit-mask-composite: xor`，本份兩種都寫；Chrome 158 實測走標準 `mask`
- 環是白色 5～15% 透明度，縮圖上不明顯 —— 看 `preview-tiles-hover.png` 或開 `examples/ui-kit.html`
- `verify-forced-colors` 只認 border 當「可見邊界」，不認 outline（KNOWN-ISSUES 2026-12-04）—— 本份卡片在 forced-colors 下的框是 outline，主張 R6 用 computed 量
