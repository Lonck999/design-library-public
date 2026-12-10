# Edge Swap

> **版面的起點與終點全寫邏輯屬性，瀏覽器依 `dir` 自己翻；邏輯屬性碰不到的三件事 —— 位移的 X（translate、keyframes、陰影偏移）、`env(safe-area-inset-*)`（只有 left／right）、只收 `left`／`right` 關鍵字的值（`transform-origin`）—— 吃同一組方向 token。token 掛在每個帶 `dir` 的元素上，RTL 頁裡的 LTR 孤島自己重設。元件 CSS 沒有 `[dir]` 分支、元件 JS 不收方向參數；只有指向起點／終點的圖示翻面。**

拆解自 [apple.com/ae-ar](https://www.apple.com/ae-ar/)，擷取 2026-11-23（只做淺色）。
風格分類 `direction-mirrored` —— **第 1 份**（新分類）。capture slug `flip-axis`，DESIGN.md 在 `systems/flip-axis/`。

## 方向 token（`tokens/direction.css`，全 bundle 唯一有 `[dir]` 選擇器的檔）

| token | `dir="ltr"` | `dir="rtl"` | 原站對應 | 給誰 |
|---|---|---|---|---|
| `--es-factor` | 1 | -1 | `--r-sk-logical-factor`、`--r-globalnav-logical-factor` | 了解更多 hover 位移、點狀分頁 keyframes、子選單陰影 X、方向圖示 `scale` |
| `--es-safe-start` | `env(safe-area-inset-left)` | `env(safe-area-inset-right)` | `--r-sk-safe-area-inset-start` | 導覽／頁尾／橫幅 `padding-inline-start: max(22px, …)` |
| `--es-safe-end` | `env(safe-area-inset-right)` | `env(safe-area-inset-left)` | `--r-sk-safe-area-inset-end` | 終點內距、橫幅關閉鈕 `inset-inline-end` |
| `--es-start`／`--es-end` | left／right | right／left | `--r-sk-start`／`--r-globalnav-end` | 子選單 `transform-origin` |

元件別名照原站 dotnav：`.es-dotnav { --es-dotnav-factor: var(--es-factor, 1) }`（原站 `--sk-dotnav-logical-factor: var(--r-sk-logical-factor, 1)`）。

## 原站實測（`scripts/_fa-orig-2026-11-23.mjs` → `captures/flip-axis/_fa-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 方向 token | html 與 #globalnav 各宣告一組（`html[dir=rtl]`／`html:not([dir=rtl])`、`#globalnav[dir=rtl]`…）；切 ltr 後 start／end 對調、factor -1→1 |
| 吃 token 的宣告 | 安全區 padding-inline 23 條／頁上 23 元素；`translate(calc(-8px * factor))` 類 11 條；`transform-origin: var(--r-globalnav-end)` 2；`float: var(--r-localnav-start)` 9 |
| keyframes | `dotnav-shift-*` 8 組，X 全部 `calc(±8／16／24px * factor)` |
| 主樣式表 | `main.built.css`：`left:` 0、`right:` 0、邏輯屬性 242 |
| `main.rtl.css` | 16 條規則，只做兩件事：換 SF Pro AR 字族、`letter-spacing: 0` |
| 切 ltr 鏡像 | 頁頂 37 葉節點 31 鏡像；6 個不動全是 zh-TW 地區選擇橫幅（LTR 孤島）|
| 翻面 | 頁上 7 個（gallery dotnav）；樣式表另有返回 chevron、搜尋結果箭頭、頁尾麵包屑 `::before` 三條 `[dir=rtl] … scaleX(-1)` |
| 漏網 | `.media-gallery-bg-music { margin-left: 19px; box-shadow: … 3px 5px 30px }`，styles.css 沒有它的 `[dir]` 覆寫（只查樣式表、沒量畫面）|

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| `#globalnav[dir=rtl] … svg { transform: scaleX(-1) }`（三處分支）| `.es-icon--dir { scale: var(--es-factor) 1 }`（一條，沒有分支）| 本份不寫分支；結果相同 |
| `html[dir=rtl]`／`#globalnav[dir=rtl]` 各宣告一次 token | `[dir="ltr"]`／`[dir="rtl"]` —— 任何帶 dir 的元素 | 孤島自動重設（原站橫幅是另一份 zh_TW 樣式表自己處理）|
| `padding-inline-start: max(22px, var(--r-globalnav-safe-area-inset-start))` | 同（`--es-safe-start`）| — |
| `translate(calc(-4px * factor))` | `.es-more:hover .es-icon { translate: calc(4px * factor) 0 }` | 方向與數值是本份選的（往終點推）|
| dotnav-shift keyframes × factor | `es-dot-shift-start／end` × `--es-dotnav-factor` | 只收兩組 |
| `main.rtl.css` 的 `letter-spacing: 0` | `:lang(ar) { letter-spacing: 0 }` | 掛在語言上，不掛在方向上（希伯來文 RTL 但不是連寫字）|
| gallery 陰影 X 寫死 3px | 子選單 `calc(3px * factor)` | 補原站漏網 |

## 主張（`scripts/_es-claims-2026-11-23.mjs`，15/15）與負向控制（`scripts/_es-negctl-2026-11-23.sh`，22/22）

| 那一行 | 植入 → 紅 |
|---|---|
| 方向分支只在 token 檔 | 元件加一條 `[dir="rtl"] .es-more:hover …` → **E1＋E5**（那條分支也命中 RTL 頁裡的 LTR 欄 ⇒ 孤島裡位移方向錯 —— 這正是不准寫分支的理由）|
| 起點只寫邏輯屬性 | `padding-left` → E2；`padding-left: 60px` → E11（切 dir 後導覽不再鏡像）|
| rtl factor = -1 | 改 1 → E3 E5 E7 E8 E14 E15 |
| token 掛在每個 `[dir]` | 只掛 `:root` → E9（孤島拿到 RTL factor）|
| 安全區對調 | rtl 的 start 仍取 inset-left → E4 |
| 只翻方向圖示 | 全部翻 → E8；都不翻 → E8 |
| 位移 × factor | `translate: 4px` → E5；keyframes `16px` → E7；拿掉元件別名 → E7 |
| origin 吃關鍵字 token | `transform-origin: 0 0` → E6 |
| 陰影 X × factor | `3px` → E15 |
| 阿拉伯文字距 0 | 刪 `.es-nav__link:lang(ar)` → E12 |
| 麵包屑分隔翻面 | 刪 `scale` → E14 |
| reduced-motion | 刪 → E16；寫成 `.es-dotnav .es-dotnav__dot`（特異度輸）→ E16 |
| 元件不收方向參數 | `FORBIDDEN = []` → E10；橫幅不檢查 dir → E10；橫幅不輸出 dir → E9 |

## 沒量的（G-220：理由來源三選一）

- `float: var(--es-start)` 這種寫法本份沒收：`float: inline-start` 已經是邏輯值，原站用 token 推測是相容舊瀏覽器（推測，未查原站註解） —— **本機未量舊瀏覽器**
- 數字、電話、型號在 RTL 句子裡的 bidi 隔離（`<bdi>`、`unicode-bidi: isolate`）：原站首頁沒有實例（`.icon-wrapper` 的 `bidi-override` 規則在樣式表裡、頁上 0 個）⇒ 留給第 2 份
- 讀屏器在孤島切換語言：只寫了 `lang`，**沒有讀屏器可量**
- 希伯來文：`apple.com/il` 同一套 token（_rtl-live TOK 12），本份只用阿拉伯文

## 驗證紀錄（2026-11-23）

| 工具 | 結果 |
|---|---|
| `verify.mjs flip-axis` | 色彩 2/2、主色覆蓋 5/5、排版 2/2、圓角通過、特徵 CSS 3/3 |
| `design.md lint` | 0 errors（9 warnings 全是 orphaned-tokens，README 已說明為雙層寫法副作用）|
| `check-bundles` | 1/1 |
| `verify-fonts` | 通過（`.no-webfonts`，無外部字型請求）|
| `audit-render` | lowContrast none、dirty none（單一主題）|
| `verify-forced-colors` | 第一輪 11/12 顆按鈕沒邊界 → 導覽按鈕、點狀分頁、橫幅關閉補 1px 透明框 → 12/12 |
| `_es-claims` | 第一輪 13/15：E5 是腳本錯（`DOM.getDocument` 讓前一次 forcePseudoState 失效）、**E16 是 bundle 錯**（reduced-motion 的 `animation: none` 特異度輸給 `[data-shift]`）→ 15/15 |
| `_es-negctl` | 22/22，`code_freeze_guard` 包著（⚠ guard 對未追蹤目錄失明，KNOWN-ISSUES 11-22；跑的期間沒寫任何檔）|
| 看圖（`claude -p`）| 第一版：英文欄導覽被切、tile 下方大片空白 → 修；第二版剩：MacBook Air 副標偏移約 30px、兩欄基線差約 3px（阿拉伯／拉丁後備字型行高不同）—— 未修 |
