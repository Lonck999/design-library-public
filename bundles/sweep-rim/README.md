# Sweep Rim

> 一組顏料、兩份工作：環與掃入。顏料是**語意角色**，由按鈕所在的表面指派 —— 同一段 markup 放進淺色面板，環與掃入自己換色。

拆解自 [sentry.io](https://api.example.com/)（Sentry 首頁，擷取 2026-12-05，深色）。風格分類 **`mask-ringed`** —— 第 2 份（**滿額 2/2**）。capture／system slug `sentry-ring`，設計說明在 `systems/sentry-ring/DESIGN.md`。第 1 份是 `rim-cut`（raycast，白色透明度環、沒有語意）；本份補的是「環色是語意」。

## 兩層、一組顏料

```css
/* 色標（原站逐字，:root，永遠不在子樹改） */
--sw-sunrise: rgb(250,127,170) 0%, rgb(255,150,145) 50%, rgb(255,178,135) 100%;
--sw-dusk:    rgb(200,56,82) 0%,  rgb(180,64,146) 50%,  rgb(106,95,193) 100%;

/* 表面指派角色 */
[data-surface="dark"]  { --sw-near: var(--sw-sunrise); --sw-far: var(--sw-dusk); }
[data-surface="light"] { --sw-near: var(--sw-dusk);    --sw-far: var(--sw-sunrise); }

/* 環：讀 near；漸層在讀取端組 */
.sw-rim::before  { background: linear-gradient(var(--sw-ring-angle), var(--sw-near)) border-box; padding: var(--sw-rim-w);
                   mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0); border-radius: inherit; }
/* 掃入：主按鈕讀 near、次按鈕讀 far；hover／focus-visible 從左打開，環讓位 */
.sw-sweep::after { background: linear-gradient(var(--sw-sweep-angle), var(--sw-sweep)); clip-path: inset(0 100% 0 0); }
```

| 表面 | 環（次按鈕）| 次按鈕掃入 | 主按鈕掃入 | 原站對應 |
|---|---|---|---|---|
| 深色 | sunrise | dusk | sunrise | `.btn-new.secondary-dark`／`.primary-dark` |
| 淺色 | dusk | sunrise | dusk | `.btn-new.secondary-light`／`.top-navigation`／`.primary-light` |
| 金（`.sw-pigment--gold`，不隨表面換）| gold | gold | gold | `.btn-new.gold`（只用在深色表面的主按鈕）|

⚠ **漸層不在根上組好**：`var()` 在宣告處就解析，`body { --sw-ring-paint: linear-gradient(…, var(--sw-near)) }` 會把最外層（深色）的 near 固定給所有巢狀表面 —— 淺色面板裡的環就換不了色（負向控制 `root-paint`、`root-paint-lit`）。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 單一入口 |
| `tokens/fonts.css` | Rubik 可變字型（OFL，`assets/fonts/rubik/`，取自本庫 bulkhead）；原站標題字 "Dammit Sans" 授權不明不收 |
| `tokens/roles.css` | 原站 `:root` 色票逐字、圓角、間距、兩個表面的底／字色 |
| `tokens/rim.css` | ★ 色標、表面→角色、唯一一條挖空遮罩、掃入、主／次變體、forced-colors／reduced-motion |
| `components/site.css` | 元件（0 條 mask、漸層裡 0 個顏色字面值）；換表面開關照原站 Marketing Mode 開關 |
| `components/components.bundle.js` | 只寫 `data-surface` 與 `aria-checked`（換表面示範）|
| `examples/ui-kit.html` | 示範頁（頁首下拉是淺色表面，預設收起）|
| `assets/preview-ui-kit.png`、`preview-hover-dark.png`、`preview-hover-light.png`、`preview-phone-390.png` | 1280 整頁、角色表深／淺各 hover 次按鈕、390 整頁 |

## 驗證

- 主張 `node scripts/_sw-claims-2026-12-05.mjs` **19/19**：原始碼（挖空遮罩 1 條、元件 0 mask／0 漸層字面值、自訂屬性裡沒有先組好的漸層、JS 不碰環）；8 個環宿主的 computed（exclude／content-box／pointer-events none／圓角＝宿主／環寬＝宿主框寬／inset＝負框寬）；**角色**（環第一個色標＝表面的 near，深 5、淺 3 含巢狀在深色頁的下拉；14 個掃入 主讀 near、次讀 far；金色；按開關 ⇒ 同一顆按鈕環與掃入互換、aria-checked）；狀態（平時、hover 4 顆、鍵盤 Tab）；**像素**（有環 vs 關環逐點相減：環帶 Δ>60、中央 9×9 Δ≤3）；forced-colors；reduced-motion；390 寬不溢出（跟 390 比）；對比（14 顆按鈕字 vs 平時底與掃入三個色標，最低 5.07）；根上 `--sw-rim-w: 3px` ⇒ 環 padding、框、inset 全跟著變
  - 集合從夾具 `examples/ui-kit.html` 的 `data-host` 列、預期顏料從原站色標常數，不讀 rim.css（G-231）
- 負向控制 `node scripts/_sw-negctl-2026-12-05.mjs` **19/19**（scratch 副本植入、repo 受測檔 md5 前後相同；含 1 個「應該照綠」的對照組）
  - 實際紅多於預期紅的四個都說得出理由（G-233 動作 2）：`root-paint`＋S3d（開關切到淺色後環仍是 sunrise）、`no-radius-inherit`＋S5（環變方角，圓角外那一點有色）、`light-not-swapped`／`secondary-near`＋S9（字配到同側顏料，對比掉到 4.5 以下）＋S3d
  - 第一版 `root-paint` 把 body 規則插在 `::before` 中間、把環本身打壞（多紅 S2b、S5）卻判過 —— 改成兩處替換（G-233②）
- `verify.mjs`：色彩 2/2、原站主色 5/5、排版 3/3、圓角通過、特徵 CSS 6/6
- `verify-fonts` 全過；`audit-render` 低對比 0；`design.md lint` 0 errors（12 warnings：未被元件引用的色角色，同前幾份）
- `verify-forced-colors`：按鈕 12/12、卡片 4/4、焦點 7/8 —— 那 1 個是收起的 `<details>` 裡的按鈕（拿不到焦點），工具的 `vis()` 把它當可見（KNOWN-ISSUES 12-05 OPEN）

## 原站沒有、本份加的

- 表面決定角色（原站每個表面一個變體 class）；三組色標 token（原站 16 條規則各自寫死，gold 有 token 卻沒讀）
- 掃入改 `::after` `clip-path`（原站 `background-size: 250%` ＋ position 98%→2%）—— 色標位置固定、不靠半透明停點
- 鍵盤 `:focus-visible` 跟 hover 同一個動作（原站 `:focus` 換成實心底）
- forced-colors：環與掃入關掉、宿主透明框寫明 `ButtonText`（原站 0 條）。⚠ 不靠「透明框會被強制上色」—— 兩個量測環境答案不同（KNOWN-ISSUES 12-05 WATCH）
- reduced-motion：兩個偽元素的過場關掉（原站 `*` 規則不匹配偽元素）

## 已知限制

- 宿主的 `::before` 給環、`::after` 給掃入；元件要另畫裝飾請包一層
- 金色只給深色表面的主按鈕：次按鈕的字是表面字色，深色表面白字配金對比不足（負向控制 `gold-secondary`）
- 換表面開關：原站 OFF 狀態的軌道是 #36166B 12%，在深色表面上看不見 ⇒ 本份兩態都用 ON 的軌道色，只移動圓鈕
- 舊 WebKit 只認 `-webkit-mask-composite: xor`，兩種都寫；Chrome 158 實測走標準 `mask`
