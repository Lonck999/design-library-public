# Quorum Grid

> **版面看「有幾個」決定，不看 class。** bento 容器用 `:has(> :nth-child(N):last-child)` 認出剛好 N 張（1～5），每一支只換 token（模板、列高、每一格的位置與比例）；6 張以上沒有分支命中時，預設版面就是「領頭 2×2、其餘方格」，最後一列用經典數量查詢補滿。數量分支只在 `tokens/count.css`、不進 @media；寬度層只有一條 `@media`，把窄（-n）／寬（-w）兩組 token 接到元件讀的那一組。輪播只有一張就收掉導航（`:only-child`）、麵包屑窄層只留上一層（`:nth-last-child(2)`）、5 層以上中間收成「…」。

拆解自 [IKEA us/en 首頁](https://api.example.com/us/en/)，擷取 2026-11-27（只做淺色）。
風格分類 `count-adaptive` —— **第 1 份（新分類）**。capture slug `bento-count`，DESIGN.md 在 `systems/bento-count/`。

## 看圖

| 檔 | 視窗 | 看什麼 |
|---|---|---|
| `assets/preview-ui-kit.png` | 1280 寬整頁（shoot-bundle，2 倍）| 寬層 4 欄：1～7 張各一區、1 張 vs 4 張輪播、2／3／6 層麵包屑 |
| `assets/preview-phone-390.png` | 390 寬整頁（`_qg-shoot`，2 倍）| 窄層 2 欄：領頭正方形、5 張錯開半格、麵包屑只剩「‹ 上一層」|

## 為什麼開這個分類、為什麼選 IKEA

- `bash scripts/_gap-2026-11-27.sh`（103 bundle／114 capture）：`:nth-last-child(` b=0／c=172、`:nth-last-child(n+K)` 0／26、`:first-child:nth-last-child(` 0／20、`:only-child` 2／292 —— 多站分散
- 與既有分類的分界：`presence-driven` 問「**有沒有**內容」（`:empty`）；本類問「**有幾個**」。`grid-composed` 問格線怎麼切；本類問「**誰決定**用哪一種切法」
- `node scripts/_qq-live-2026-11-27.mjs <url>...`（真瀏覽器 70 站，self-test 2/2）—— 主指標 **DISC**：把數量偽類換成 `:is(*)` 後基底選得到更多可見元素 ＝ 頁上**真的依數量挑人**。完整表見 `systems/bento-count/DESIGN.md`；DISC>0 又有版面屬性的只有 IKEA us（4）與 cnn（5，未細查）
- ⚠ 量測器第一版把數量偽類直接刪掉 ⇒ `.row > :nth-last-child(n+4)` 變成 `.row >`（懸空組合子）⇒ `querySelectorAll` 擲例外 ⇒ DISC 恆 0。**self-test 第一輪就紅**，改成換 `:is(*)`
- ⚠ IKEA 在 `clamp-shelf`（overflow-truncated）的候選表被否決過 —— 那是**截斷維度**的否決（多行截斷只 2 條），不是網域否決；`check_prior_verdict.py ikea.com`：captures 無記錄

## 原站實測（`scripts/_bc-orig-2026-11-27.mjs` → `captures/bento-count/_bc-orig.json`）

| 視窗 | 1 張 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 1440 盒高（盒寬 1344）| **1568** | 777 | **1164** | 777 | 777 | 1164 | 1566 |
| 1440 重疊組數 | 0 | 0 | 0 | 0 | 0 | **10** | **10** |
| 390 盒高（盒寬 350）| 350 | 712 | 559 | 921 | 740 | 378 | 406 |
| 390 重疊組數 | 0 | 0 | 0 | 0 | 0 | **10** | **10** |

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| `.hri-bento-box:has(> :nth-child(N):last-child) { grid-template-areas }` × 5，寬模板在 `@media (width >= 56.25em)` 裡**同一個選擇器再寫一次** | 每個數量一支，同時給 `--qg-areas-n` 與 `--qg-areas-w`；@media 只有一條、裡面沒有數量偽類 | 數量 × 寬度不再相乘（Q10）|
| `> :nth-child(k) { grid-area: a…e }` | `> :nth-child(k) { grid-area: var(--qg-pk); aspect-ratio: var(--qg-rk) }`，位置與比例也是數量分支給的 token | 6 張以上的預設可以把領頭改成 `span 2 / span 2` 而不用另一組選擇器 |
| 6 張以上沒有模板 ⇒ 10 組重疊 | 預設＝領頭 2×2、其餘方格；`:nth-child(4n + 6):last-child`／`:nth-last-child(2)`／`(3)` 依餘數讓最後一列跨欄補滿 | Q3、Q6（6～11 張）|
| 寬層 1 張高 1568、3 張 1164（其他 777）| 1 張 12:7（784）、3 張由領頭 6:7 決定（777）| Q4 的兩個「(改)」|
| 輪播 `:only-child { visibility: hidden }`、`:has(> :only-child) { grid-auto-columns: 100% }` | `.qg-rail:has(.qg-rail__track > :only-child)` 換 `--qg-rail-col: 100%`、`--qg-rail-nav: none`（捲動條與上一張下一張一起收）| 原站只藏點點；本份連按鈕一起 |
| 麵包屑窄層：server 在中間項加 `--expandable` class 再 `display: none` | 全部層級都輸出；`:nth-last-child(2)` 當「‹ 返回」、`:has(> :nth-child(5))` 收中間成「…」| markup 不帶 class（Q8）|
| CMS／React 有沒有讀張數：未查（樣式表裡 bento 沒有數量 class）| `Bento()` 收到 layout／count／columns／variant／template 直接 throw、不讀 `tiles.length` | Q14 |

窄層 1～5 張與寬層 2／4／5 張的盒高和原站同視窗逐點相同（Q4）；2～5 張的模板字串和原站相同（Q5，窄層 1、2 張原站是單欄寫法 `"a"`、`"a" "b"`，本份補成 2 欄 `"a a"`，比對時把重複字母收成一個）。

## 主張（`scripts/_qg-claims-2026-11-27.mjs`，21/21）與負向控制（`scripts/_qg-negctl-2026-11-27.mjs`，18/18）

負向控制**植入在 scratch 的 bundle 副本上**，repo 受測檔跑前跑後 md5 相同（腳本自己比）；每個植入先檢查「恰好命中一次」與「副本≠原檔」；REDS 出現 RUN 算失敗。

| 那一行 | 植入 → 紅 |
|---|---|
| 最後一列補滿（寬）| 拿掉 `:nth-child(4n + 6):last-child` → Q6@1440 |
| 最後一列補滿（窄）| 拿掉 `:nth-child(2n + 6):last-child` → Q6@390 |
| 數量分支不進 @media | 4 張那支包進 `@media (width >= 0)` → Q10 |
| 數量分支只寫 token | 3 張那支加 `gap: .75rem`（值與預設相同、畫面不變）→ Q10 |
| 數量偽類只在 count.css | layout.css 加 `.qg-bento > :only-child` → Q1 |
| 門檻＝原站 | 56.25em → 56em → Q2 |
| 盒高＝原站 | 寬層 4 張領頭 6:7 → 1:1 → Q4@1440；窄層 5 張第 3 列 1rem → 0 → Q4@390 |
| 模板＝原站 | 4 張寬模板 c、d 對調 → Q5@1440 |
| 輪播單張 | 拿掉 `:only-child` 分支 → Q7 兩個寬度（＋Q10 條數）|
| 麵包屑 | 收合門檻 5 → 7 → Q8@1440；返回記號 → none → Q8@390 |
| JS 不數 | `Bento()` 輸出 `qg-bento--n${tiles.length}` → Q14；FORBIDDEN 拿掉 count → Q14 |
| 剛好 N 只命中一條 | 5 張那支改成「至少 5」→ Q11 |
| 對比／動態／溢出 | 正文 #484848 → #9A9A9A → Q12；拿掉 reduced-motion → Q13；欄 `minmax(200px)` → Q9@390（＋Q3 Q4 Q6）|

## 本輪抓到的錯（順序照發現）

1. `_qq-live` 第一版 DISC 恆 0（懸空組合子，見上）—— self-test 抓到
2. `_qg-claims` 第一輪 5 紅：
   - Q8 兩個寬度：麵包屑每一項都顯示 —— 改寫 count.css 那一段時把 `display: var(--qg-crumb-show)` 那一行弄丟了（token 都在、沒有人讀）。**bundle 真的錯**
   - Q10：門檻寫 `=== 8`，count.css 實際 7 條 —— **又是猜的整數**（G-221 第三次，見 AGENT-LESSONS G-226）
   - Q6 兩個寬度：我寫「多一張盒子長高」，6、7 張同高是對的（同一列）—— 預期值是錯的；但把格子座標印出來後看到**寬層 6 張第三列只有一張、右邊空 3 格** ⇒ 補了最後一列補滿的數量查詢，Q6 改量「最後一列從左排到右緣」
3. 看圖（`claude -p`）三輪：第一輪白色標題框切過家具、黃膠囊壓紅沙發、7 區領頭一模一樣、麵包屑三組黏在一起、按鈕貼著麵包屑、左箭頭沒有 disabled 樣子 → 場景物件上移、領頭輪替四種、加分組標與分隔、prev 預設 `aria-disabled`；secondary 按鈕的框原站是 inset 陰影不是 border（讀樣式表 `.hnf-btn--secondary`）→ 改；手機版：植物場景底色太接近白框 → 加深
   - **不改**（原站同樣如此）：5 張的錯開排法、2 張窄層上下疊、標題框寬度跟著字長、藍色文字磚中段留白
   - Claude 說格距約 8px —— Q4 量到欄寬 327（=(1344−3×12)/4），格距是 12，縮圖誤讀

## 沒做／沒量的

- 原站暗色（Skapa `.theme-dark`）：未做
- cnn（DISC 5）的 `container_standard`：未細查 —— 第 2 份候選
- 原站 React／CMS 怎麼產 bento 的 markup、有沒有在 JS 讀張數：未查（只看樣式表）
- 真實照片：本份用 CSS 色塊當場景佔位（原站是產品照）
- 「…」不能點開（原站窄層的 expand link 也沒收）
