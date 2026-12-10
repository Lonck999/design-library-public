# Tally Column

> **「至少 N 則」就換排法，不數總數、不靠 class。** 同一份 `<ul class="tc-links">`，`tokens/count.css` 依門檻由小到大疊：只有 1 則＝左文右圖置中；`:has(> :nth-child(2))` 至少 2 則＝中寬兩欄、寬層次要新聞接在頭條文字下；`:has(> :nth-child(3))` 至少 3 則＝寬層 6 軌、第 3 則起在圖下方三則一列。最後一列用奇偶／餘數補滿（`:last-child:nth-child(2n)`、`3n`、`3n + 4`），跨出去的那幾則用 subgrid 接外層格線，圖不會變成最大的那張。分支只寫 token；寬度層只有 count.css 檔尾兩條 `@container tc`。

拆解自 [CNN 首頁](https://api.example.com/)的 `.container_standard`，擷取 2026-11-29（只做淺色）。
風格分類 `count-adaptive` —— **第 2 份**。capture slug `standard-count`，DESIGN.md 在 `systems/standard-count/`。

## 看圖

| 檔 | 視窗 | 看什麼 |
|---|---|---|
| `assets/preview-ui-kit.png` | 1280 寬整頁（shoot-bundle，2 倍）| 寬層 1～7 則各一區、650px 容器 1～4 則、400px 容器 1／3 則 |

## 跟第 1 份 `quorum-grid` 的分工

| | quorum-grid（IKEA）| 本份（CNN）|
|---|---|---|
| 數量查詢 | **剛好 N**：`:has(> :nth-child(N):last-child)` × 5 張模板 | **至少 N**：`:has(> :nth-child(2))`、`(3)` 兩級門檻，門檻之間的數量共用一種排法 |
| 沒列到的數量 | 6 張以上靠預設版面 | 沒有「沒列到」：每一級都涵蓋到無限大 |
| 補滿最後一列 | `:nth-child(4n + 6):last-child` 這類 | 奇偶與餘 3：`:last-child:nth-child(2n)`（原站同一條）、`3n`、`3n + 4` |
| 寬度層 | 一條 `@media` | 兩條 `@container`（元件看自己的寬，不看視窗）|

BACKLOG 11-27 第 2 份方向表第一列就是「至少 N 個」，候選欄寫了 cnn。

## 原站實測（`scripts/_sc-orig-2026-11-29.mjs` → `captures/standard-count/_sc-orig.json`）

| 容器寬 W | 1 則 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 1200 高 | 437 | 476 | 824 | 1173 | 1522 | 1870 | **2219** |
| 650 高 | 193 | 638 | 489 | 934 | 785 | 1231 | 1081 |
| 650 最後一則跨滿 | — | ✓ | ✗ | ✓ | ✗ | ✓ | ✗ |

- 寬層 3 則以上全部疊在 442px 文字欄，每多一則 +349px，右欄圖片下方整片空白 ⇒ 本份加「至少 3 則」那一級
- 中寬跨滿那則仍上圖下文，高 430（同區其他 280）⇒ 本份跨滿改左圖右文、圖仍佔一欄
- 首頁 11 個 standard 容器：8 個 1 則、3 個 2 則

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| `.container_standard__item:only-child … { align-self: center }` | 預設值就是 1 則（`--tc-lead-self-*: center`），至少 2 則才改 `start` | 不用 `:only-child`，門檻一路往上疊 |
| `:has(> item:nth-of-type(2)) { grid-template-columns: 1fr 1fr }` 寫在 `@container (480px～700px)` 裡 | `:has(> :nth-child(2)) { --tc-cols-m: … }`，@container 只把 `-m` 接上 | 數量分支不進 @container（S3a）|
| 寬層：頭條 `display: contents` ＋ 負 margin `calc(-100%*9/16 - credit)` ＋ `::after` 16:9 空盒 | 頭條 `display: contents`（同），圖直接 `grid-area: 1 / 2 / span 2` | 不用負 margin 與空盒 |
| 寬層 3 則以上：沒有規則 | `:has(> :nth-child(3))`：6 軌、文字 2 軌、圖 4 軌跨兩列 | 第 2 則靠自動排版落在文字下（負向控制證明另寫位置是冗餘，已刪）|
| `:last-child:nth-of-type(2n) { grid-column: 1 / -1 }` | 同一個判斷，改成給 token：跨滿＋subgrid「左圖右文」| 跨滿那則高 209（原站 430）|
| — | 寬層 `:last-child:nth-child(3n)` 跨滿、`:has(> :last-child:nth-child(3n + 4)) > :nth-last-child(-n + 2)` 各半 | 最後一列永遠補滿（C3）|
| `@media (width <= 959px) { @container (width <= 599px) }` 改單欄 | 不收：只看容器 `< 30rem` | 少一個「視窗 × 容器」雙條件 |
| `.card__label`（全頁唯一的陰影）在 standard 裡 `display: none` | 收成頭條圖上的 `.tc-flag` | 漸層起點 #FF3F3F → #D50000（白字 3.4 → 5.48:1）|

## 主張（`scripts/_tc-claims-2026-11-29.mjs`，78/78）與負向控制（`scripts/_tc-negctl-2026-11-29.mjs`，18/18）

負向控制植入在 scratch 副本，repo 受測檔 md5 前後相同（腳本自己比）；每個植入先檢查「恰好命中一次」與「副本≠原檔」；主張腳本崩了算失敗。

| 那一行 | 植入 → 紅 |
|---|---|
| 中寬奇偶補滿 | `:nth-child(2n)` → `2n + 99` → C3@mid/2、C3@mid/4 |
| 寬層餘 1 跨滿 | `3n` → `3n + 99` → C3@wide/3、C3@wide/6 |
| 寬層餘 2 各半 | `3n + 4` → `3n + 99` → C3@wide/4、C3@wide/7 |
| 至少 3 則門檻 | `(3)` → `(4)` → C2@wide/3 |
| 跨滿改左圖右文 | areas 改回上下 → C4@wide/3 |
| 各半那兩則小圖 | 拿掉 `"m t t"`＋subgrid → C10@wide/4、C10@wide/7 |
| 跨滿那則接格線 | subgrid → `1fr 2fr` → C10@wide/3、C10@wide/6 |
| 單則置中 | center → start → C5@mid/1、C5@wide/1 |
| 頭條拆進外層格線 | `contents` → `grid` → C1@wide/3、C1@wide/7 |
| 分支只寫 token／結構偽類只在 count.css／@container 裡沒有結構偽類／門檻 | S2／S1／S3a／S3b |
| 文字欄 326 | → 21rem → C8@mid/1（原站同寬逐點 `326px 300px`）|
| JS 不數 | 輸出 `tc-links--n${stories.length}` → S4；FORBIDDEN 拿掉 count → S4 |
| 對比／動態 | muted → #A0A0A0 → S5；reduced-motion 條件改掉 → S6 |

## 本輪抓到的錯（順序照發現）

1. 主張第一輪 13 紅：中寬示範框被 flex 分成 389px（例頁的錯，`flex: 1 1 18rem`）→ 改固定寬；S4 把 `SCENES.length`（圖的輪替）算成「讀則數」→ 主張改成去註解、排除 SCENES
2. **C6 第一版門檻寫「< 原站 2219 的一半」—— 又是猜的整數**（G-226 第四次）。改成頁上量：4 → 7 則只多一列（H7 − H4 ≤ 那一列最高＋gap）
3. 負向控制第一輪 3 個預期值錯（C4 在「沒有跨滿」時是空集合恆綠、頭條植入的紅落在別條、S6 只比對字串 `reduced-motion`）→ 前兩個改預期、S6 改成條件必須是 `(prefers-reduced-motion: reduce)` 且裡面真的壓 transition
4. 看圖（`claude -p`）三輪：
   - 第一輪：寬層 ≥3 則頭條文字欄下方空 300px → 第 2 則留在文字下（原站做法）；跨滿那則一行字配半頁高的圖 → subgrid、圖 2 軌
   - 第二輪：6 則最後一則圖文分家空一欄（左文右圖、文字欄太寬）→ 改左圖右文；7 則最後兩則圖比上一列大 53% → 各半那兩則圖 1 軌；區段分不清 → demo 區段加 3px 黑線
   - 第三輪：各半那兩則字被擠成 181px、下方空 160px → 圖 1 軌字 2 軌
   - **不改**（原站如此）：導言襯線、10px 右對齊圖說、紅字 label、分隔線各自斷開、卡片底不對齊、標題只有兩階
   - **沒採納**（量過不成立）：「紅白條紋那張比隔壁高 7px」→ C9 42 張全是 16:9；「頁底黑帶」→ 是我切圖時 sips 補的黑邊（裁切範圍超出圖高）
5. `verify.mjs`：body 字級 14 → 原站 16／normal（改 DESIGN.md 與 body）；box-shadow 紅 —— 原站唯一的陰影在 `.card__label`，探針頁沒有那個槽位（KNOWN-ISSUES 11-19 OPEN 同型，第 2 站），留紅

## 沒做／沒量的

- 原站暗色：probe-theme 判單一主題，未做
- 原站 `@media (width <= 959px)` × `@container (width <= 599px)` 的雙條件：不收
- 視窗 390 的整頁截圖：沒拍（寬度示範用 650／400 容器框）
