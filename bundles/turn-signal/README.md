# Turn Signal

> **起點終點全寫邏輯屬性；方向分支只用 `:dir(rtl)` 偽類、整份沒有任何 `[dir]` 選擇器 —— `:dir()` 看的是元素自己的方向，所以 RTL 頁裡 `dir="ltr"` 的孤島不必重設任何東西就不中。每條 `:dir(rtl)` 只改該元件自己的一個 token：遮罩／漸層角度、箭頭 ±1、clip-path 多邊形 X 的 ±1（一個公式算出兩個方向的鏡像）。字族跟 `:lang()` 走，不跟方向走。**

拆解自 [careem.com/ar-AE](https://api.example.com/ar-AE/)（＋[/ar-ae/rides/](https://api.example.com/ar-ae/rides/) 的箭頭面板），擷取 2026-11-24（只做淺色）。
風格分類 `direction-mirrored` —— **第 2 份（滿額 2/2）**。capture slug `careem-dir`，DESIGN.md 在 `systems/careem-dir/`。

## 跟第 1 份 `edge-swap` 的差別

| | edge-swap（apple.com/ae-ar）| turn-signal（careem.com/ar-AE）|
|---|---|---|
| 方向從哪來 | 全域 token 檔，`[dir="ltr"]`／`[dir="rtl"]` 宣告 `--es-factor` 等 | 元件自己旁邊一條 `.元件:dir(rtl) { --元件-token: … }` |
| LTR 孤島 | token 掛在每個帶 dir 的元素上 ⇒ 孤島重設一次 | `:dir()` 本來就看元素自己的方向 ⇒ **不用重設**（T4、T5）|
| 邏輯屬性碰不到的 | translate／keyframes X、env 安全區、transform-origin 關鍵字 | **漸層／遮罩角度、clip-path 多邊形、radial 光暈座標**、圖示 scale |
| 字 | 阿拉伯文 letter-spacing 歸 0 | 字族後備串掛在 `:lang(ar)`；孤島 `:lang(en)` 重設 ⇒ 還要 `[lang] { font-family: var(--ts-font) }` 重套（T10）|
| JS | 元件不收方向參數 | 同；軌道另外不讀 direction：`Math.abs(scrollLeft)`、`scrollIntoView({ inline: 'start' })`（T9、T16）|

## 元件 token（全部列在這裡；整份 bundle 只有這 5 條方向分支）

| 規則 | ltr | rtl | 給誰 | 原站 |
|---|---|---|---|---|
| `.ts-arrow:dir(rtl) { --ts-arrow-x: -1 }` | 1 | -1 | `scale: var(--ts-arrow-x) 1` | `rtl:-scale-x-100`（首頁 6 個，全是服務卡 CTA 箭頭）|
| `.ts-chevron:dir(rtl) { --ts-chev-f: -1 }` | 1 | -1 | 多邊形每個 X ＝ `50% + (x − 50%) × f` | `sm:[clip-path:…]` ＋ `sm:rtl:[clip-path:…]` 兩個手寫多邊形 |
| `.ts-fade:dir(rtl) { --ts-fade-angle: 270deg }` | 90deg | 270deg | `mask-image: linear-gradient(角度, transparent, #000 起點長度, …)` | `.edge-fade:dir(rtl)` **原封**（原站唯一手寫的一條）|
| `.ts-promo:dir(rtl) { --ts-promo-f: -1 }` | 1 | -1 | 漸層角度 `180deg + 60deg × f`、光暈 X `50% − 38% × f` | `bg-[linear-gradient(120deg,…)]`、`radial-gradient(… at 88% 10%, …)`（原站兩個都寫死、沒有 rtl 變體）|
| `.ts-split:dir(rtl) { --ts-split-angle: 270deg }` | 90deg | 270deg | 面板背後的漸層：起點深、終點亮 | 本份補的（原站那塊是照片）|

## 原站實測

| 腳本 | 量什麼 | 結果 |
|---|---|---|
| `_cand-rtl-2026-11-23.mjs`（fetch）| 邏輯屬性比例、方向分支 | 邏輯 144／物理 37（.80）；`:dir(` 5 條、`[dir]` 分支 1 條 |
| `_cd-orig-2026-11-24.mjs`（ar＋en 兩頁）| 翻面、`:dir` 規則頁上命中、邏輯 utility、[dir]／[lang]、字族 | 翻面 6（全是 CTA 箭頭）；`:dir` 規則頁上只有 `rtl:-scale-x-100` 命中；`ps-*`5／`pe-*`5／`text-start`／`lg:start-*`／`lg:end-*`／`border-s`，物理只有 `left-1/2 -translate-x-1/2`（對稱置中）；live DOM 只有 `<html dir>` ＋ `a lang=en` 2；ar 頁字族多了 SF Arabic／Geeza Pro 後備 |
| 同上 | BIDI（unicode-bidi ≠ normal）| ar 與 en **都是 117、分組完全相同** ⇒ 是 UA 給區塊元素的 `isolate`（T13），不是站做的 bidi 隔離 |
| `_cd-chevron-2026-11-24.mjs`（/rides/ ar＋en）| 箭頭面板多邊形與內距 | ar：`padding-left 44／right 88`，尖端在**左** ⇒ 尖端那側只剩 44；en：尖端在右、那側 88。兩個多邊形不是鏡像（尖端削 57px 對 80px）|
| `_cd-look-2026-11-24.mjs` | 外觀 | header 76px `rgba(8,20,17,.96)`；lozenge 8px／8px 12px／14·20 600，主 `#00342C`／`#00E784`、次白底 `#D4D6D6` 框 `#232424` 字；服務卡白底 1px `#E8EBEA` 16px 28px 32px、標題 20/28 600 `#232424`、描述 14/20 300 `#474747`、CTA 14/20 600 `#008470`；h2 40/48 700；頁尾 `#002923`；body color `#000000` |
| fetch 12 個服務頁 | `.edge-fade` 實例 | **0** —— 規則只在樣式表，頁上沒有用到；本份照規則做了軌道，**這一塊是本份的組裝，不是原站畫面** |

## 原站的兩個破口（本份修掉）

1. **Tailwind `rtl:` 變體 ＝ `:where(:dir(rtl), [dir=rtl], [dir=rtl] *)`**：後兩支是屬性選擇器，孤島裡的子孫照中。T5 在孤島（`dir="ltr"`）裡插原寫法 ⇒ `scale: -1 1`（英文的「→」被翻成「←」）；插純 `:dir(rtl)` ⇒ 不翻。原站首頁剛好沒有孤島裡的箭頭，所以沒出事。
2. **箭頭面板內距寫物理**：見上表。本份 `padding-inline: 44px 88px` ⇒ 兩個方向都是「起點 44、尖端那側 88」（T6）。

## 數字的符號（只記錄，不判對錯）

照原站字串的邏輯順序寫：「+50 مليون」、「24/7」、「%99」。Chrome 實際畫出來（T14，`DUMP=1` 存放大裁圖、Claude 讀圖確認）：

- `+50 مليون` ⇒ **＋ 在數字右邊**（行首的 `+` 是中性字元，在 RTL 段落裡跟著段落方向走）
- `%99` ⇒ **% 在數字左邊**（`%` 緊貼數字，跟數字同一段 LTR）

兩個符號一個在起點側、一個在終點側。哪個才符合阿拉伯文讀者的習慣 **本機沒辦法驗**（沒有母語讀者），所以照原站字串原樣、不加 `<bdi>`。⚠ 第一次看縮圖時 Claude 說「+ 在左」—— 縮圖讀錯，放大裁圖才確定；**符號位置只信 Range 量測或放大圖**。

## 主張（`scripts/_tsg-claims-2026-11-24.mjs`，18/18）與負向控制（`scripts/_tsg-negctl-2026-11-24.sh`，24/24）

| 那一行 | 植入 → 紅 |
|---|---|
| 方向分支只用 `:dir()` | `.ts-arrow:dir(rtl)` 換成 `[dir="rtl"] .ts-arrow`（值不變）→ **T1＋T4**（孤島裡的箭頭被翻）；換成 Tailwind 的 `:where(:dir(rtl), [dir="rtl"], [dir="rtl"] *)` → T1＋T4 |
| 分支只放 token | `.ts-arrow:dir(rtl) { scale: -1 1 }` → T1 |
| 起點終點只寫邏輯屬性 | 箭頭面板 `padding-left／right` → T2＋T6；header 動作群 `margin-left: auto` → T2＋T12 |
| 箭頭 token | 刪 `.ts-arrow:dir(rtl)` → T4 |
| 多邊形 token | 刪 `.ts-chevron:dir(rtl)` → T6；尖端 X 寫死 `100% 50%` → T6＋T7 |
| 遮罩角度 token | 刪 `.ts-fade:dir(rtl)` → T8 |
| 推廣卡 token | 刪 `.ts-promo:dir(rtl)` → T15；光暈寫死 `at 88% 10%` → T15 |
| 字族跟 `:lang` | 孤島重設改成 `:lang(xx)` → T10；刪 `[lang] { font-family }` → T10 |
| 不溢出 | 刪 `.ts-rail { min-inline-size: 0 }` → T3（＋T8）；刪 390 寬隱藏次按鈕 → T3 |
| reduced-motion | 刪 `.ts-cue { animation: none }` → T11 |
| JS 不讀方向 | `Math.abs(scrollLeft)` → `scrollLeft` → T9＋T16；`inline: 'start'` → `'end'` → T9＋T16 |
| 同一份 markup | ltr 欄多一個 class → T17 |
| forced-colors 邊框 | chip `border: 0` → T18 |
| baseline | 18/18 |

24/24，`code_freeze_guard` 包著（⚠ guard 對未追蹤目錄失明，KNOWN-ISSUES 11-22；本份植入全在 scratch 副本、跑的期間沒寫任何 repo 檔）。

## 沒量的（理由來源：本機沒有／原站沒有／沒時間）

- 讀屏器在孤島切換語言：只寫了 `lang`，**本機沒有讀屏器可量**
- 希伯來文頁：本份字族規則掛 `:lang(ar)`，希伯來文會拿到預設串（沒有阿拉伯文後備）—— 這是刻意的，但**沒找希伯來文的 careem 頁實測**（careem 沒有希伯來文版）
- `.ts-promo` 在 LTR 的樣子是本份推的（原站 en 頁用同一組 120deg，亮角在起點、正好壓在白字後面）—— **沒量原站 en 頁那塊的對比**
- 箭頭面板在 forced-colors 下：背景落差塌掉，只剩文字（多邊形沒有邊框可畫，clip-path 也會切掉斜邊的框）

## 驗證紀錄（2026-11-24）

| 工具 | 結果 |
|---|---|
| `verify.mjs careem-dir` | 色彩 2/2、主色覆蓋 5/5、排版 4/4、圓角通過、特徵 CSS 3/4 —— 第一輪 1/2 色彩（body 色原站是 `#000000`，有字的元素才是 `#232424` ⇒ 補 `--ts-body-ink`）、2/4 特徵（補原站真的有的下載推廣卡漸層）。**剩下的 box-shadow 紅是 KNOWN-ISSUES 10-14 OPEN**：原站 `shadows` 只有 Tailwind 全透明 ring 佔位 `rgba(0,0,0,0) 0 0 0 0`，依 G-67 不補假陰影 |
| `design.md lint` | 0 errors（10 warnings 全是 orphaned-tokens）|
| `check-bundles` | 第一輪缺 `components.bundle.js` → 把軌道行為併進去並加 5 個字串元件 → 通過（README 寫入後）|
| `verify-fonts` | 通過（`.no-webfonts`，無外部字型請求）|
| `audit-render` | lowContrast none、dirty none（單一主題）|
| `verify-forced-colors` | 按鈕 8/8、焦點 8/8；「卡片 3/12」是 `[class*="card"]` 抓到 BEM 子元素的誤報（KNOWN-ISSUES 11-24）—— T18 量元件本體全有框 |
| `_tsg-claims` | 第一輪 12/14：**T10 是 bundle 錯**（`:lang()` 只改 token，body 的 font 簡寫已把 var 算死）、T3 是 390 寬 header 溢出 → 18/18 |
| 看圖（`claude -p` 讀 `preview-ui-kit.png` 四輪）| 第一輪抓到鏡像區左欄溢出 140px（grid 子項 `min-width: auto`）、header 主次按鈕順序與原站相反、頁尾 `من نحن` 標題與連結同名、數字區自編內容不一致 → 全修；第四輪：無溢出、無重疊，只剩軌道刻意的 peek |
