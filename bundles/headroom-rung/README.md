# Headroom Rung

> **夠高才釘。高度斷點是一組跟寬度斷點分開的設計系統尺標（sm 0／md 40rem／lg 48rem／xl 60rem／2xl 80rem），元件用修飾類宣告自己要多少高度 —— `.hd-m-sticky-top-on-md-height`＝視窗至少 40rem 高才釘在捲動容器頂。門檻只在 `tokens/height.css` 寫一次（每層一條 @media、只換 `:root` 的開關 token）；修飾類只挑「讀哪一層」、元件只讀開關，兩者都沒有 @media。釘住才有的陰影、內距、z-index 跟同一個開關走。**

拆解自 [patternfly.org page react-demo「Sticky section breadcrumb (with breakpoints)」](https://api.example.com/components/page/react-demos/sticky-section-breadcrumb-with-breakpoints)，擷取 2026-11-26（只做淺色）。
風格分類 `height-gated` —— **第 2 份（滿額 2/2）**。capture slug `room-rung`，DESIGN.md 在 `systems/room-rung/`。

## 跟第 1 份 `pin-yield` 的分工

| | pin-yield（apple.com/apple-vision-pro）| headroom-rung（本份）|
|---|---|---|
| 門檻從哪來 | 這一頁的構圖地板（725／680／560，寬度層決定）| 設計系統的高度尺標（5 層，跟寬度無關）|
| 方向 | `max-height ≤ 地板` ⇒ **放棄**釘住 | `min-height ≥ 層` ⇒ **獲得**釘住（mobile-first）|
| 誰決定用哪個門檻 | 頁面（舞台只有一個）| 每個元件用修飾類自己選（breadcrumb 要 md、action bar 要 lg）|
| 狀態 token | 放棄時換 6 個值（pin／top／舞台高／pin 高／overlap…）| 每層 4 個開關（room 0/1、pin、vis、hid），裝飾 = 數值 × room |
| 釘在哪 | 視窗（document 捲動）| 捲動容器（`.hd-main`，視窗 − masthead − 外框）|

## 看圖

| 檔 | 視窗 | 看什麼 |
|---|---|---|
| `assets/preview-tall-0.png` | 1440×900，捲 0 | ≥48rem：篩選展開、Save 列釘在白色容器底 |
| `assets/preview-tall-400.png` | 1440×900，主容器捲 400 | breadcrumb 釘在容器頂（帶陰影）、Save 列仍在底 |
| `assets/preview-mid-0.png` | 1440×700，捲 0 | 40～48rem：篩選收成一顆 `Filters (3)`、Save 列排在最後（不在視窗內）|
| `assets/preview-mid-400.png` | 1440×700，捲 400 | breadcrumb 仍釘（≥40rem）、Save 列不釘 |
| `assets/preview-short-400.png` | 1440×600，捲 400 | <40rem：breadcrumb 跟著捲走 |
| `assets/preview-phone-400.png` | 390×844，捲 400 | 手機也釘（高度層跟寬度無關）|
| `assets/preview-phone-nav.png` | 390×844，按漢堡 | 側欄疊在變暗的主容器上 |
| `assets/preview-ui-kit.png` | 整頁（shoot-bundle）| ⚠ `captureBeyondViewport` 整頁截圖，釘住行為看不出來（KNOWN-ISSUES 11-25 WATCH）|

## 高度 token（`tokens/height.css`，全 bundle 唯一有高度 @media 的檔）

| 層 | `--hd-h-*` | 門檻 | 同名的寬度斷點 | 本例頁誰用 |
|---|---|---|---|---|
| sm | 0rem | 永遠成立 ⇒ 寫在 `:root` 預設，不開 @media | 576 | — |
| md | 40rem | `@media (min-height: 40rem)` | 768 | breadcrumb `sticky-top-on-md` |
| lg | 48rem | `@media (min-height: 48rem)` | 992 | action bar `sticky-bottom-on-lg`、toolbar `visible／hidden-on-lg` |
| xl | 60rem | `@media (min-height: 60rem)` | 1200 | — |
| 2xl | 80rem | `@media (min-height: 80rem)` | 1450 | — |

每層的開關：`--hd-room-*`（0／1）、`--hd-pin-*`（static／sticky）、`--hd-vis-*`（none／flex）、`--hd-hid-*`（flex／none）。
修飾類（`components/layout.css`，18 條，0 條在 @media 裡）把它們接到元件的中介 token：`--hd-room`、`--hd-pin`、`--hd-at-start／end`、`--hd-edge`（±1，陰影方向）—— 中介 token 用 `@property` 註冊成**不繼承**。

```css
/* 元件只讀中介 token —— 沒掛修飾類時 @property 初值讓它是一般區塊 */
.hd-section {
  position: var(--hd-pin);                       /* static | sticky */
  inset-block-start: var(--hd-at-start);
  inset-block-end: var(--hd-at-end);
  z-index: calc(var(--hd-stuck-z) * var(--hd-room));
  box-shadow: 0 calc(4px * var(--hd-edge)) 6px -4px rgba(var(--hd-shadow-rgb), calc(var(--hd-stuck-shadow-a) * var(--hd-room)));
}
.hd-m-sticky-top-on-md-height { --hd-room: var(--hd-room-md); --hd-pin: var(--hd-pin-md); --hd-at-start: 0px; --hd-edge: 1; }
```

## 原站實測（`scripts/_rr-orig-2026-11-26.mjs` → `captures/room-rung/_rr-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 門檻 | 1440×640 釘、×639 不釘；1024、390 寬同一條（跟寬度無關）|
| 釘住時 | padding-block-end 16、shadow rgba(41,41,41,.2) 0 4px 6px -4px、z 300、breadcrumb 高 53（390 寬換兩行 74）|
| 不釘時 | padding-block-end 0、shadow none、高 37（390：58）|
| 捲動容器 | `.pf-v6-c-page__main`，1440×640 時 539px（640 − 69 − 24 − 8）|
| JS 高度層 | `.pf-v6-c-page` 上 `pf-m-height-breakpoint-{sm,md,lg}`，門檻與 CSS 一致；styles.css 0 條規則用它 |
| 視覺 | `scripts/_rr-orig-2026-11-26.mjs --dump [寬]` → `_rr-dump*.json`（1440／1024／390）|

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| 每層 @media 裡對 6 種區塊各寫一條完整 sticky 規則（6 條宣告），上下兩側各一份 | 每層 @media 只換 `:root` 4 個開關；修飾類挑層、元件讀開關 | 門檻只有一處、分支只有自訂屬性 |
| breadcrumb 下方內距再一組 5 層 @media | `calc(16px × --hd-room)` | 裝飾跟開關 |
| `@media (min-height: 0)` | 寫在 `:root` 預設 | — |
| React resize observer 寫 JS 高度層 class | 不寫，JS 0 處讀高度 | 單一來源 |
| 一般繼承的元件變數 | `@property … inherits: false` | 巢狀區塊不誤釘 |
| 卡片／使用者選單的邊框畫在 `::before` | 同（卡片、toggle）| — |
| 按鈕點擊漣漪 `radial-gradient … center/15000%`，`:active` 縮回 100% | 同 | verify 第一輪「缺漸層」查到的 |
| 漢堡收起側欄（≥1200）／疊上來（<1200）| 同，切換 `data-nav-toggled`；差別全在 `tokens/scale.css` 的 token、腳本不量視窗 | 抽屜寬 `min(290px, 85%)`、主容器那一格壓暗 .4 |
| 手機 masthead：品牌一列、漢堡＋通知＋⋮ 一列（122px）| 同（設定／說明／使用者選單收起，⋮ 只是外觀、沒有選單）| — |

## 主張（`scripts/_hd-claims-2026-11-26.mjs`，15/15）與負向控制（`scripts/_hd-negctl-2026-11-26.sh`）

負向控制**植入在 scratch 的 bundle 副本上**（`cp -R` 後改副本、把副本路徑傳給主張腳本），repo 受測檔跑前跑後 md5 相同 —— 不需要 `code_freeze_guard`。每個植入先檢查「恰好命中一次」與「副本≠原檔」。

| 那一行 | 植入 → 紅 |
|---|---|
| 門檻＝尺標 | md 門檻 40→41rem → H2 H5 H6 H14 H15；改成 max-height → H2（＋H5 H6 H9 H14 H15）|
| 高度 @media 只在 height.css | layout.css 加一條 `@media (min-height: 40rem)` → H1（＋H2 H3 H4）|
| 分支只換開關 | lg 分支加 `.hd-card { opacity }` → H3；xl 分支選擇器改 `.hd-section` → H3 |
| 修飾類沒有 @media | 一條修飾類包進 `@media (min-width: 0)` → H4 |
| 裝飾跟開關 | 陰影 alpha 不乘 room → H6（＋H9）；breadcrumb 內距不乘 room → H6 |
| 元件選哪一層 | 例頁 action bar 改成 `sticky-bottom-on-md` → H7 H8 |
| visible／hidden | `--hd-vis-lg` 預設改 flex → H10 |
| 不繼承 | `@property --hd-room` 改 `inherits: true` → H9 |
| JS 不讀高度 | Section() 裡讀 `window.innerHeight` → H8；拿掉 guard → H8；拿掉尺標名檢查 → H8 |
| 不溢出 | 卡片 `minmax(420px)` → H11（🔴 第一版只量 document 照綠：溢出在捲動容器裡）|
| 對比 | `--hd-ink-2` 改 #8C8C8C → H12 |
| reduced-motion | 拿掉 `.hd-btn` → H13 |
| 捲動容器高＝原站 | 主容器外距 24→20 → H14 |
| 盒子位置 | 標題區加 8px 上距 → H15；釘住 top 0→8px → H5 H14 H15 |

第一輪 18/20：`barrung` 讓主張腳本崩潰（H7／H8 用修飾類當選擇器，植入一改就選不到 ⇒ RUN，該紅的兩條根本沒量）、`overflow` 不紅（H11 只量 document）。兩個都是主張腳本的錯，改完第二輪 19/20（H8 還有一處同樣的選擇器）→ 第三輪 **20/20**。

## 本輪抓到的錯（順序照發現）

1. H6 第一版把量到的 breadcrumb 高存成 `h`，再被 `{...res, w, h}` 的視窗高蓋掉 ⇒ 12 點全紅、印出「h=900」才看出是自己的欄位撞名
2. H6 第二版把高寫死 53／37 ⇒ 390 寬兩點紅；查 `_rr-orig` **原站 390 寬也是 74／58**（breadcrumb 換兩行）—— 改成對照原站同視窗的值，不是改 bundle
3. H14 第一版 390 寬容器高差 4px：原站 <768 主容器**下框 0**（只有上框 4px），我照桌機寫了四邊 4px ⇒ 補 `--hd-mc-end-border`；加了漢堡與頭像後又差 3px／48px（頭像 24px 撐高 toggle、手機工具列換到第三列）⇒ 頭像 `margin-block: -1.5px`、手機收起設定／說明／使用者選單（原站同樣只剩通知＋⋮）
4. 看圖第一輪（`claude -p`）指出的 17 點裡，對照原站後**照改**：breadcrumb 第一項原站是純文字（`_tmp-eval` 實查 innerHTML）、使用者選單原站有 `::before` 1px #8C8C8C 框＋24px 頭像、側欄目前項有 3px #0066CC 直條（`nav__item::before`）、缺漢堡、credit 混在 Save 列、手機表格擠；**不改**：breadcrumb 換行時 › 落在行首（原站相同）、Save 按鈕 37px 高（原站 8px 24px）、捲動時內容被釘住列或容器切到（就是本份在做的事）
5. 看圖第二、三輪：漢堡疊出的側欄沒有遮罩、寬度 290 在 390 寬只剩 100px 縫 ⇒ 補遮罩與 85% 上限；遮罩第一版放在主容器 `::after`，被它自己的 `overflow: hidden` 裁在 4px 白框內側 ⇒ 改成 `.hd-page::after` 佔格線第 2 列
6. verify 特徵 CSS 2/3「缺漸層」：查到是按鈕點擊漣漪（不是裝飾漸層）⇒ 收進 `.hd-btn`，`background` 簡寫全改成 `background-color` 免得蓋掉圖層
7. verify-forced-colors：圖示按鈕與 primary 按鈕 `border: 0` ⇒ forced-colors 下 7/8 顆沒有邊界 ⇒ 改透明 1px 框、內距各減 1px（尺寸不變，H14／H6 重跑仍綠）

## 沒量的（理由來源三選一）

- `sticky-bottom-on-*` 與 `visible／hidden-on-*-height`：**原站這頁沒有實例**，是依樣式表（`styles.css` 4218–4238、5788–5832）寫的；行為由 H7、H10 在本份量，原站行為**未量**
- 原站暗色（`.pf-v6-theme-dark`，JS 依 localStorage／prefers-color-scheme 加 class）：**未做**
- 鍵盤彈出（visual viewport 變矮、layout viewport 不變）時高度 @media 會不會翻：**未量**（同 pin-yield）
- ⋮ kebab 選單只是外觀，沒有實作選單內容（原站收進去的是設定／說明／使用者）
- 原站 html-demos 版同名頁載不到樣式的原因：**未查**

## 驗證紀錄（2026-11-26）

| 工具 | 結果 |
|---|---|
| `verify.mjs room-rung` | 色彩 2/2、主色覆蓋 3/3、排版 3/3（2 項原站無樣本）、圓角通過、特徵 CSS 第一輪 2/3（缺漸層 → 查到是按鈕點擊漣漪、收進來）→ **3/3** |
| `design.md lint` | 0 errors（11 warnings 全是 orphaned-tokens）|
| `check-bundles` | 1/1（元件 8 個，命名空間 HeadroomRung） |
| `verify-fonts` | 通過（`.no-webfonts`）|
| `audit-render` | lowContrast none、dirty none、edgeBleed none（單一主題，深淺兩輪同底色） |
| `verify-forced-colors` | 第一輪按鈕 1/8（`border: 0`）→ 透明 1px 框 → 按鈕 8/8、焦點 8/8；卡片 6/12 —— 紅的 6 個全是 `div.hd-card__body`（`[class*="card"]` 子字串抓到 BEM 子元素，KNOWN-ISSUES 11-24 OPEN 第 8 站）；前 12 個裡的 6 張真卡片（`article.hd-card`，邊框在 `::before`）6/6 有邊界 |
| `_hd-claims` | 第一輪 13/15（H6 欄位撞名、H14 手機下框）→ 15/15；加漢堡與頭像後 H14 又紅（3px／48px）→ 修 → **15/15** |
| `_hd-negctl` | 18/20 → 19/20 → **20/20**（三輪都是主張腳本的錯，見上）|
| 看圖（`claude -p`）| 三輪：第一輪 17 點（照改 6、不改 3 並寫理由、其餘是捲動裁切的預期行為）；第二輪抽屜沒遮罩、寬 290 → 修；第三輪遮罩被主容器 overflow 裁在白框內側 → 改格線項目 → 整格變暗、無白邊 |
