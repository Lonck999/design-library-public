# 已知問題與預警追蹤

> **這份檔案的用途**：只要在對話中「預警過但沒當場處理」的事，一律寫進來。
>
> 還沒動手的探索方向不放這裡，放 [`BACKLOG.md`](BACKLOG.md)。
> 分工：**這份記已經發生的問題，那份記還沒開始的探索。**
>
> 教訓來源：2026-08-21 我預警過「Geist Precision 是唯一用 CDN 的，如果 Claude Design
> 擋外部資源會 fallback 到系統字體」，但沒追下去。結果隔天使用者回報**每份匯入
> Claude Design 都標示「缺字型」**——問題早就看到了，卻因為沒記錄而漏掉。
>
> **規則：預警 = 建立條目。** 不管當下有沒有要處理。

---

## 狀態說明

| 標記 | 意思 |
|---|---|
| 🔴 OPEN | 已確認是問題，尚未修 |
| 🟡 WATCH | 預警過，尚未確認是否真的會發生 |
| 🟢 FIXED | 已修，保留紀錄供日後參考 |

---

## 🔴 OPEN

### 🔴 2026-12-10 OPEN：`audit-render.mjs` 的 dark 輪把「名字含 dark 的元件修飾 class」套到 `<html>` —— 假紅

做 `pixel-glove` 時 audit-render default／light 輪 `lowContrast: none`，**dark 輪 2 條**：頁首站名連結與 `a.pg-btn`「Link」色 `rgb(158,210,246)` 對白底 1.61。
**實查**：第 388～428 行從所有樣式表撈出名字含 light/dark 的 class，`if (c.toLowerCase().includes(on)) de.classList.add(c)` —— 本份的深色**容器**修飾 `.pg-box--dark` 被加到 `<html>`，於是 `.pg-box--dark a { color: #9ED2F6 }` 套到全頁連結（權重 0,1,1 蓋過 `.pg-head__name a{color:inherit}` 與 `.pg-btn`）。手動重現：html 加 `pg-box--dark` ⇒ 兩個連結都變 `rgb(158,210,246)`；不加 ⇒ `rgb(33,37,41)`。
⚠ 方向：**把好的報成壞的**（誤報）。反方向也可能：元件修飾 class 剛好讓某些字對比變好，dark 輪印綠。
**本份處置**：沒有為了工具改 class 名（G-67）；README 註明 dark 輪 2 條是假紅。
**建議修法（未做，本輪任務是新主題）**：只套用「出現在 `:root`／`html`／`body` 複合選擇器裡」的 class（例：`html.dark`、`.dark body`、`:root.theme-dark`），BEM 修飾（`--dark`、`__dark`）跳過；回歸：pixel-glove dark 輪必須 0、tonal-lift（`.dark`）dark 輪底色必須仍跟 light 不同。

### 🔴 2026-12-07 OPEN：`_vm-claims-2026-12-06.mjs` V16（void-mark 像素主張）的 PNG 解碼器寫死 RGBA，Chrome 截圖是 RGB —— V16 的「通過」是在亂碼上通過的

做 `amend-line` 時把 `_vm-claims` 的 `png()` 抄過來量 P1（有線／去線逐列相減），第一輪「通過」。之後寫 forced-colors 像素探針，正向對照（一般模式下 del 應該有紅色像素）**量到 0 個紅點、只有 `1,255,255` 這種顏色** —— 回頭讀 IHDR：`captureScreenshot` 的 PNG 是 **bit depth 8、color type 2（RGB，每像素 3 bytes）**，`png()` 寫死 `bpp = 4`。stride 錯 ⇒ 每列的 filter byte 讀錯位置 ⇒ 整張圖是亂碼；兩張圖用同一種錯法解，「相減後某幾列變色」照樣算得出來，所以 V16／P1 都印綠。
修好解碼後重量 amend-line：del 線那一列變色 50／136、65／136（37%、48%，穿過字的線只改變字與字的空隙），**照抄的門檻「≥50% 寬」根本不會過** —— 那個門檻是在亂碼上定出來的。
本份處置：`_al-claims` 的 `png()` 讀 IHDR color type（6 ⇒ 4、2 ⇒ 3、其他丟錯），門檻改 25% 並寫出處（G-235）。
**動作前先做**：任何自寫 PNG 解碼，先對一張已知顏色的圖做正向對照（例：純 #AA0000 方塊解出來是不是 170,0,0）；`grep -ln "const bpp = 4" scripts/*.mjs` 找同一份抄本。
**影響範圍（已查）**：`grep -ln "inflateSync" scripts/*.mjs` 9 支，其他 7 支（_bh／_cm／_hw／_pb／_rc／_sh／_sw）都讀 IHDR color type —— **只有 `_vm-claims` 寫死 4**（怎麼變成這樣的沒查）。所以 void-mark 的 V16「像素：變色的列在字身中段」主張沒有被驗過，其他份不受影響。
**建議修法（未做，本輪任務是新主題）**：`_vm-claims` 換成 `_al-claims` 的解碼器，重跑 V16 看線是不是真的在字身中段；門檻依實量重定。

### 🟡 2026-12-07 WATCH：CDP `Emulation.setEmulatedMedia` 設 forced-colors 後的**第一次** `Page.navigate` 沒有套上 forced-colors

`_tmp-fcpix`（scratch，forced-colors 像素探針）依序載入 3 份 bundle：第一份 del 量到紅色像素 183 個（字色沒被強制），第二、三份 0 個；把順序對調，永遠是**第一個載入的那份**沒套上。新開的 headless Chrome、`setEmulatedMedia` 在 `Page.enable` 之後、第一次 navigate 之前。
⚠ 可能跟上面 12-05 WATCH「兩個環境答案不同」有關（那邊的臨時腳本也是「setEmulatedMedia 後 navigate」—— 若是第一次 navigate，量到的就是沒強制的值）—— **未驗證，只是形狀相同**。
`_al-claims`／`_al-shoot` 不受影響：forced-colors 之前都已經載入過一次頁面。
**動作前先做**：forced-colors 量測要嘛先 navigate 一次再設模擬、再 navigate；要嘛量之前先驗一個「一定會被強制」的值（例：`getComputedStyle(body).color` 是不是系統色）。

### 🟡 2026-12-07 WATCH：forced-colors 下 computed `text-decoration-color` 回報作者色，畫出來的是強制色

`amend-line` 負向控制 `fc-no-color`（拿掉 `del, ins { text-decoration-color: CanvasText }`）：computed 線色 del `rgb(170,0,0)`、ins `rgb(0,97,0)`，字色已是 `rgb(0,0,0)`；**截圖逐點看兩種寫法都是 0 個彩色像素**。⇒ 那條規則是冗餘的，computed 不是畫出來的值。11-07 OPEN（SVG `stroke` 在 forced-colors 下 computed 不可信）同族。
**動作前先做**：forced-colors 下判「線／框是什麼色」一律量像素（視窗內截圖，KNOWN-ISSUES 11-16），不比 computed。

### 🔴 2026-12-05 OPEN：`verify-forced-colors.mjs` 的 `vis()` 把收起的 `<details>` 裡的元素當成可見 —— 焦點那一項把「根本拿不到焦點」報成「沒有焦點環」

做 `sweep-rim`（mask-ringed 第 2 份）時：`焦點 7/8 —— a.sw-btn`。那顆是頁首下拉 `<details class="sw-menu">`（預設收起）裡的「See all products」。
實測（臨時腳本，forced-colors 模擬、1280 寬）：`getBoundingClientRect()` **172×40**、`checkVisibility()` **false**、`el.focus()` 之後 `document.activeElement === el` **false**。
第 109 行 `vis = el => rect.width > 4 && rect.height > 4 && visibility !== 'hidden'` —— 收起的 details 內容 rect 不是 0、visibility 也不是 hidden，於是進了 `focusables` 的前 8 個，`focus()` 沒作用 ⇒ outline 0 ⇒ 判「沒有焦點環」。
本份處置：bundle 不改（下拉預設收起是對的）；主張 `_sw-claims` S4c 用真的 Tab 鍵量焦點、S6 量全部 14 個按鈕宿主。
**動作前先做**：verify-forced-colors 報「焦點 n−1/n」時，先看那個元素在不在收起的 `<details>`／`hidden`／`inert` 裡（`checkVisibility()`）。
**建議修法（未做，本輪任務是新主題）**：`vis()` 加 `el.checkVisibility?.({ checkVisibilityCSS: true }) !== false`；回歸：sweep-rim 焦點要從 7/8 變 8/8（第 8 個換成下一個真的可聚焦元素）、既有全綠 bundle 不變。⚠ 同一個 `vis()` 也用在按鈕與卡片樣本 —— 改了會換掉樣本組成，要重看那兩欄的數字。

### 🟡 2026-12-05 WATCH：forced-colors 模擬下「透明框會不會被強制上色」，兩個量測環境答案不同 —— 原因未查

| 環境 | rim-cut `a.rc-btn`（`border: 1px solid transparent`）在 forced-colors 下的 `borderTopColor` |
|---|---|
| `verify-forced-colors.mjs`（`--disable-gpu --window-size=1440,900`，setEmulatedMedia 後 navigate，等 2.5s）| **rgb(255, 255, 0)**（被強制成系統色）⇒ 判「有邊界」|
| 臨時腳本（同樣 setEmulatedMedia 後 navigate、`--window-size=1440,900`、等 2.5s，**沒有** `--disable-gpu`）| **rgba(0, 0, 0, 0)** ⇒ 沒有邊界 |
| `_sw-claims` S6（`--force-color-profile=srgb`）| sweep-rim 負向控制 `no-forced-border`（拿掉 `border-color: ButtonText`）**紅** ⇒ 也是透明 |

⚠️ 後果：rim-cut README 寫的「按鈕改 `border: 1px solid transparent` 後 6/6」靠的是**第一種環境會把透明框上色**；在第二種環境下那兩顆 Download 鈕在 forced-colors 下沒有可見邊界。哪一種才是 Windows 高對比的真實行為，本機無法驗（沒有 Windows）。
本份 sweep-rim 不靠這件事：forced-colors 下明寫 `border-color: ButtonText`，兩種環境都看得見。
**動作前先做**：forced-colors 的防線不要依賴「透明框會被強制上色」—— 要框就明寫系統色。
**建議（未做）**：先查是不是 `--disable-gpu` 造成差異（兩支腳本只差這個旗標＋metrics override）；查清楚之前，rim-cut 的 `.rc-btn` 補一條 forced-colors `border-color: ButtonText` 比較保險（**未改，留給 Lonck 決定要不要動已交付的 bundle**）。

### 🔴 2026-12-04 OPEN：`verify-forced-colors.mjs` 的「可見邊界」只認 border，不認 outline —— 用 outline 在 forced-colors 下畫框的元件一律報「沒有可見邊界」

做 `rim-cut`（mask-ringed）時：本份的環畫在 `::before`（遮罩挖空的漸層），forced-colors 下環關掉、改由宿主 `outline: var(--rc-rim-w) solid CanvasText; outline-offset: calc(-1 * var(--rc-rim-w))`（不佔版面）。主張 R6 用 computed 量：23/23 個宿主 `::before` display none、`outlineStyle` solid、寬＝環寬。
`verify-forced-colors` 仍報「卡片 0/12 有可見邊界」—— `hasEdge()`（約 112 行）只看本體與偽元素的 `border*Width`／`borderTopColor`，outline 完全不在判準裡。另外 12 個裡也混了 `div.rc-cards`（格線容器）、`div.rc-seg-panel`（11-24 OPEN 的 `[class*="card"]` 同一個選擇器問題）。
按鈕 0/6 → 改成 `border: 1px solid transparent` 後 6/6（跟 subject-hold 同一招）；卡片沒改（改成 forced-colors 下加 border 會讓內容位移 1px，而 outline 才是不位移的做法）。
**動作前先做**：verify-forced-colors 報「沒有可見邊界」時，先量那個元素在 forced-colors 模擬下的 `outlineStyle`／`outlineWidth`；有 outline 就是工具的盲區，不是 bundle 錯。
**建議修法（未做，本輪任務是新主題）**：`hasEdge()` 加一支：`outlineStyle !== 'none' && outlineWidth > 0 && outlineColor.a > .1` ⇒ `{ via: 'outline' }`；回歸：rim-cut 卡片要從 0/12 變綠、既有全綠 bundle 不變。⚠ 改之前 grep 有沒有 bundle 是「平時 outline: none 但 forced-colors 下才有 outline」以外的用法（例如焦點環常駐）會因此被誤判成有框。

### 🟡 2026-12-02 WATCH：`_gap-*.sh` 的 `raw` 模式會數到 `all: unset` 展開出來的屬性 —— `font-palette` 0/72、`dynamic-range` 1/79 是假缺口

`row()` 的 `prop` 模式會濾掉 `: unset|initial|inherit|revert`，`raw` 模式不濾。radix-input、beercss、codedex、cloudscape 等站的 styles.css 有 `all: unset` 被 capture 展開成逐條宣告（`font-palette: unset; … dynamic-range-limit: unset; …`），raw 正則 `(font-palette|@font-palette-values)`、`dynamic-range` 直接命中。
兩列的 capture 側排名一模一樣（radix-input 18、beercss 8、codedex 4…）就是訊號。
**動作前先做**：raw 列的 capture 數字跟另一列排名完全相同時，先 `grep -o '.{60}<pat>.{60}'` 看原文；量屬性一律用 prop 模式，raw 只給 at-rule／函式。
**建議修法（未實作）**：raw 模式也排除前後緊接 `: unset` 的命中，或 capture 時不展開 `all:`。

### 🔴 2026-11-30 OPEN：`capture.mjs` 不認 app shell（`html`／`body` overflow:hidden、捲動在內層容器）—— full.png 只有一屏、lazy 圖不載、sampleHealth 與底色取樣全落在第一屏

做 `subject-hold`（capture `ritual-focal`，theme-ritual-demo.myshopify.com）時：

| 現象 | 實查（`scripts/_rf-diag-2026-11-30.mjs`）|
|---|---|
| `full.png` 與 `viewport.png` 同為 1440×900、同 150055 bytes | `html:has(.page-wrapper), html:has(.page-wrapper) body { height: 100dvh; overflow: hidden }`，捲動在 `.page-wrapper`（900／3534）|
| sampleHealth 按鈕 3／原始碼線索 10 | 其他按鈕在 `.page-wrapper` 第一屏以下，capture 從沒捲到 |
| extract 報「主題 dark、底色 #C9584C」| `effectiveBackground` 7/7 次取樣都落在首屏的 `div.section-background`（頁面沒動過）；theme-modes 的 bg 是 #FFFFFF |
| `_fp-live` 對 Ritual 報 FOCAL 0，HTML 裡有 3 張非置中焦點 | 量測器只捲 window ⇒ layered-slideshow 的 lazy 圖沒載，naturalWidth 0 被跳過 |

Shopify Horizon 家族量過的 4 個預設全是這個結構（`_rf-diag` 量 ritual／dwell／atelier／horizon 都是 `DIV.page-wrapper 900/…`；另 5 個未量）；11-26 `room-rung`（patternfly）的 full.png 也是 900 高，當時沒查原因。
**本份的處置**：原站量測改用 `_rf-orig-2026-11-30.mjs`（先捲 `.page-wrapper` 再量）；按鈕樣式三個樣本一致，記在 DESIGN.md。
**建議修法**：capture 在截圖／取樣前找「`overflow-y: auto|scroll` 且 `scrollHeight > clientHeight` 且 `clientHeight ≥ 視窗 80%`」的容器，當成捲動根來捲（lazy 圖、取樣、full.png 都用它）；`_fp-live` 同一招。
⚠ 修之前，凡 `full.png` 高度＝視窗高的 capture，底色與按鈕樣本都只代表第一屏。

### 🔴 2026-11-29 OPEN：`verify.mjs` 永遠 `process.exit(0)` —— 有 ✗、甚至「驗證失敗：沒有 DESIGN.md」也是 0（G-31 同形）

做 `tally-column` 時 DESIGN.md 寫入被擋、檔案不存在，`node scripts/verify.mjs standard-count` 印「驗證失敗: 沒有 DESIGN.md」—— `echo $?` 是 **0**；`node scripts/verify.mjs no-such-slug` 也是 0。
讀原始碼：第 1486 行 `process.exit(0)` 無條件；`catch` 只 `console.log`，`rep.issues` 有東西也不改 exit code。唯一非 0 是第 1464 行「沒給 slug」。
⚠️ 方向：**把失敗報成成功**（假綠）。任何用 exit code 判 verify 成敗的流程（cron、handoff `--verify-status`、`&&` 串接）都看不到失敗 —— 只能讀輸出文字。
**動作前先做**：判 verify 結果一律 grep 輸出的「✗」與「驗證失敗」，不看 `$?`。
**建議修法（未做，本輪任務是新主題）**：`rep.issues.length` 或 catch 時記一個 `failed++`，結尾 `process.exit(failed ? 1 : 0)`；回歸：缺 DESIGN.md 的 slug 必須 rc=1、既有全綠 bundle rc=0。⚠ 先查有沒有下游把 verify 的 rc≠0 當「整晚失敗」（夜間 cron prompt、`design_bundle_push.py`）—— 改了 exit code 可能讓那些地方從「從不擋」變成「擋掉已知可接受的紅」（如下面 11-19 OPEN 的 box-shadow 紅）。

### 🟡 2026-11-27 WATCH：`_qq-live-2026-11-27.mjs` 有一批站 RULES=0 且 blocked=0 —— 可能是頁面沒載入（反爬蟲），不是沒有數量查詢

hm.com、zara.com/us、bestbuy、etsy、asos、muji/us、lego、sony、nytimes、washingtonpost、reuters、economist、dezeen、behance、dribbble、bbc 全部 `RULES=0 SITES=0 blocked=0`（WAIT=6000）。
blocked=0 表示樣式表都讀得到 —— 但 RULES 連 `:only-child` 這種常見 reset 都 0，在 70 站裡太集中在大型電商／新聞站。**未查**是頁面本身就是擋爬蟲的空殼、還是真的沒寫。
**動作前先做**：再用這支選站前，對 RULES=0 的站印 `document.title` 與 `document.styleSheets.length`；title 是「Access Denied」或樣式表 <3 的，表格寫「沒量到」不寫 0。

### 🟡 2026-11-25 WATCH：`shoot-bundle.mjs` 的整頁截圖（`captureBeyondViewport: true`）看不出 sticky／蓋上來的捲動行為 —— height-gated 類 bundle 的 `preview-ui-kit.png` 不能拿來判斷

pin-yield 的舞台是 `100svh + 跑道` 高、釘在產品導覽下、下一段用 `margin-block-start: -100svh` 蓋上來；整頁截圖在捲 0 的狀態一次拍完，
**釘住與蓋上來兩件事都不會出現**，矮視窗的「放棄釘住」也拍不到（截圖視窗固定 1280×800）。
本份另寫 `scripts/_py-kit-2026-11-25.mjs` 用視窗內截圖拍 1440×900／700 × 捲 0／450 四張（`assets/preview-tall-*`、`preview-short-*`），看圖第二意見也是看這四張。
與 10-28 WATCH（整頁高 ⇒ vh 字級變大）同源。**建議**：height-gated 第 2 份照抄 `_py-kit` 的做法；shoot-bundle 本身不改（其他分類不需要）。

### 🟡 2026-11-25 WATCH（量測環境事實，非 bug）：CDP `mobile: true` 模擬下內容超寬時 `innerWidth` 會自己長大，`clientWidth` 不會

pin-yield 主張 P10 第一版寫 `scrollWidth − innerWidth`：390 寬、全站導覽溢出 23px，innerWidth 回 **413**、差永遠 0 ⇒ 假綠。
data: 頁對照（390 寬、450px 的 div）：`innerWidth 450／clientWidth 390／scrollWidth 450`。
已查 `probe-responsive.mjs`：它用 `document.documentElement.clientWidth` 當 vw（第 161 行）⇒ **不中**。
**動作前先做**：自己寫的主張／臨時腳本量橫向溢出，跟「模擬的寬度常數」或 `clientWidth` 比，不跟 `innerWidth` 比。
**2026-12-02 重踩一次**（gamut-lift `_gg-claims` G10 第一版 `const W = innerWidth`）：印出 `413／413` 判綠。改成 390 後抓到卡片被表格撐到 412（真 bug）。根因：沒讀這一條（G-230⑤）。

### 🟡 2026-11-25 WATCH：`_hq-live-2026-11-25.mjs` 的 0 有一半是「樣式表跨網域讀不到」

carbon 14、polaris 31、booking 33、spotify 16、duolingo 9 個樣式表 `blocked` ⇒ 那些站的 RULES=0 **不是沒有高度查詢，是沒量到**（同 _rtl-live 的盲區）。
height-gated 第 2 份若要從這些站選，先用 capture（會收跨網域 CSS）或 fetch 樣式表文字再量。

### 🔴 2026-11-24 OPEN：`verify-forced-colors.mjs` 的卡片選擇器 `[class*="card"]` 會抓到 BEM 子元素 —— 「卡片沒有邊界」誤報

turn-signal 第一輪：`9/12 個卡片／面板沒有可見邊界 —— ul.ts-cards, h3.ts-card__title, p.ts-card__desc`。
第 127 行：`document.querySelectorAll('[class*="card"], [class*="panel"], …').slice(0, 12)` —— 子字串比對，
`ts-cards`（清單）、`ts-card__title`、`ts-card__desc`、`ts-card__cta` 全部算「卡片」，而且 `slice(0, 12)` 只取前 12 個，
真正的 `.ts-card` 在 DOM 順序裡被子元素擠到只剩 3 個進樣本。
本份用 `_tsg-claims` T18 只量元件本體（`.ts-card` 8/8、`.ts-chip` 20/20、`.ts-quote` 1/1、`.ts-stat` 3/3、`.ts-promo` 3/3 有可見邊框）＋負向控制 `chipborder` 證明 T18 有鑑別力。
**影響範圍**：任何用 BEM（`block__element`）且 block 名含 card／panel 的 bundle，這一項都是假紅。
**建議修法（未實作，本輪任務是新主題）**：只收 classList 裡有一個 token 以 `card`／`panel` 結尾、且該 token 不含 `__` 的元素。
**2026-11-26 又一站**（headroom-rung）：`6/12 —— div.hd-card__body ×6`；前 12 個是 `article.hd-card`／`div.hd-card__body` 交錯，真卡片 6/6 有邊界（邊框畫在 `::before`）。仍未修。
**2026-12-02 又一站**（gamut-lift）：`6/6 —— article.gl-card, div.gl-card__body, a.gl-card__more`。`.gl-card` 本身刻意沒有框（照原站：框只包上半的示意圖，標題與說明在框外），框在子元素 `.gl-frame`（透明框＋border-box 漸層，forced-colors 下看得見）。按鈕 12/12、焦點 8/8。仍未修。
**2026-12-03 又一站**（hex-floor）：`1/1 —— div.hf-tabs__panel`（分頁面板的 BEM 子元素；外框畫在 `.hf-tabs` 上）。同一輪按鈕那條是**真紅**：第一顆分頁 `border-inline-start: 0` ⇒ forced-colors 下 0 框，改成四邊 1px 透明框後 7/7。仍未修。
**2026-12-01 按鈕選擇器同一個病**（focus-step）：第 126 行按鈕也是 `[class*="btn"]` 子字串 ⇒ `div.fs-btn-row`（放兩顆按鈕的排版容器）被當成「沒有邊界的按鈕」。本份把 class 改名 `fs-cta-row` 繞過（**繞過不是修**）；另外兩顆 `button.fs-ctl`（輪播箭頭 `border: 0`）是真紅，已加 1px 透明框。建議修法同上：只收 classList 裡有 token 以 `btn` 結尾、且不是排版容器（`-row`／`-group`／`-list`）的元素，或改用 `button, a[class~=…], [role=button]`。
**2026-12-08 又一站**（dash-hang）：`卡片 2/5 —— div.dh-cards, h3.dh-card__title ×2`（格線容器與卡片標題）；兩張 `section.dh-card` 本體在 forced-colors 下有 1px CanvasText 框。沒改名繞過。仍未修。

### 🟡 2026-11-24 WATCH：`_rtl-live-2026-11-23.mjs` 的 BIDI 欄量到的是 Chrome UA 預設值

careem ar 與 en 兩頁都是 BIDI=117、分組相同；Chrome UA 給 div／p／section／header… `unicode-bidi: isolate`（`_tsg-claims` T13 實測）。
這欄對「站有沒有做 bidi 隔離」沒有鑑別力。若再用這支選站，BIDI 要改成「排除 UA 預設的區塊元素」或只數 `<bdi>`／inline 元素上的 isolate。

### 🔴 2026-11-23 OPEN：`capture.mjs` 的第三方排除不認 Apple 的地區選擇橫幅（`aside#ac-localeswitcher`、`.ac-ls-*`）—— draft 按鈕前兩名是橫幅的「台灣」「繼續」

抓 `apple.com/ae-ar`（`flip-axis`）時，headless Chrome 的語系是 zh-TW ⇒ 原站在頁首插入一條 zh-TW 地區選擇橫幅（獨立樣式表 `/ac/localeswitcher/4/zh_TW/…`）。
`THIRD_PARTY_SEL`（capture.mjs 第 276 行起）的語系彈窗只列 `geo-`／`region-select`／`country-select`／`locale-modal`，**`localeswitcher` 與 `ac-ls-` 都沒有** ⇒ 橫幅進了截圖、進了按鈕樣本（`#161617` 11px「台灣」、`#F5F5F7` 8px「繼續」排第一、第二），`sampleHealth.warnings` 是空的。

- 本份處置：主色取 `main .button`（#0071E3），橫幅反而是 LTR 孤島的實例，做成 `LocaleBanner`（DESIGN.md preflight 表）
- ⚠ 下游驗證抓不到：verify 的「原站主色覆蓋 5/5」照樣通過（橫幅色也在原站 CSS 裡）
- 建議修法（未做，本輪任務是新主題）：`THIRD_PARTY_SEL` 加 `[id*="localeswitcher" i]`、`[class*="locale-switch" i]`；或 capture 時 `Accept-Language` 跟著目標網址的語系走（`/ae-ar/` ⇒ `ar-AE`），讓這類橫幅根本不出現 —— 後者也會影響其他站的內容語言，要先量

### 🔴 2026-11-22 OPEN：`code_freeze_guard.py` 看不見「未追蹤目錄裡的改動」與「已修改檔案再被改」—— 新 bundle 的負向控制，guard 的「結果可信」是空的

做 `tucked-label` 時第二輪負向控制跑的期間，我寫了 `systems/wiki-hidden/DESIGN.md`（不被主張讀，結果不受影響），guard 照樣印「✅ 程式碼全程未變」。讀 `snapshot()`（`~/.hermes/scripts/code_freeze_guard.py` 第 46–55 行）：只比 `HEAD` 與 `git status --porcelain` 的**文字**。
**最小重現**（scratch 一個 git repo：先有一個 ` M a.txt` 與一個未追蹤目錄 `u/`，guard 包住的指令自己 `echo c >> a.txt; echo 2 > u/y`）：guard 印 `✅ 結果可信`。
- porcelain 對「已經是 ` M` 的檔」只印一行 ` M a.txt`，再改幾次都一樣
- 對未追蹤目錄只印 `?? u/`，裡面新增／修改任何檔都一樣
⚠️ 方向：**把「被改過」報成「沒改」**（假綠）。而夜間新主題的 `bundles/<新名>/`、`scripts/_xx-*.mjs` **永遠是未追蹤目錄／檔** ⇒ 每晚 `--watch bundles/<新名> --watch scripts` 對 bundle 本身完全失明（scripts 裡既有的已追蹤檔才看得到）。
本晚的結果仍成立的理由是我記得順序（兩輪 negctl 期間只寫了 systems/ 與 /tmp），**不是 guard 證明的**。
**建議修法（未做，不換題）**：snapshot 對 `--watch` 路徑下所有檔（含未追蹤，`git ls-files -co --exclude-standard`）取 mtime＋size 或內容雜湊；回歸：本條的 scratch 重現必須轉紅、既有用法（stock、design-library 舊 bundle）不可誤報。

### 🟡 2026-11-22 WATCH：`probe-theme.mjs` 的 `vars` 讀的是「樣式表裡最後一份 root 類選擇器」，不管它有沒有套用 —— class 切換的暗色主題會被寫成淺色的值

`captures/wiki-hidden/theme-modes.json`：`isDark false`、底 `#F8F9FA`，但 `vars` 裡 `--color-base #eaecf0`、`--background-color-base #101418` —— 那是 `html.skin-theme-clientpref-night` 的值。
讀原始碼（第 275–290 行）：`ROOT_SEL` 認得 `html\b`，對每條符合的規則 `rootVars[p] = …` 後寫覆蓋前寫，**不看規則有沒有匹配到目前的 `<html>`**。淺色真值要用 `getComputedStyle(document.documentElement)` 讀（`_wh-orig` J 欄：`--color-base #202122`）。
⚠️ 兩個後果：① 任何人照 theme-modes.json 的 vars 抄色票，Wikipedia 這類站會抄成暗色；② 判雙主題的 `varsChanged` 兩輪讀到同一份字串 ⇒ class 型暗色（不跟 prefers-color-scheme 走）永遠判單一主題（Wikipedia 有 night 主題，報 dualTheme false）。
本份處置：色票一律用 `_wh-orig` J（computed）。**未查**：其他 capture 的 `vars` 是不是也混到非作用中的變體（`grep -l 'clientpref\|\.dark\b' captures/*/styles.css` 未跑）。

### 🟡 2026-11-22 WATCH：`sampleHealth.buttons` 把帶外連圖示的 `a.external` 算成按鈕 —— G-7「按鈕 < 5 停下來查」在 Wikipedia 剛好 5、其中 3 顆是連結

`captures/wiki-hidden/meta.json` 按鈕 5：Search、hide、`"dot-font: Being a Typographer"`、`AIGA on typography`、`GND`（後三者 `cls: external text`，有 `background-image` 外連圖示＋`padding-right`）。
真的按鈕只有 2 顆 ⇒ 依 G-7 應該停下來查；門檻判斷看的是數字，數字被連結灌到剛好過線。本份照做（圖示按鈕另外用 `_wh-orig` B／I 量），但**機制沒擋住**。

### 🟡 2026-11-21 WATCH（量測環境限制，非 bug）：Chrome 的無障礙名稱會自己在 absolute 子元素前後補空白 —— 「隱藏文字要補空白」這條防線在本機量不到

做 `unseen-cue`（visually-hidden 第 1 份）時，負向控制 `pseudodel` 刪掉 `.uc-vh::before/::after { content: " " }`：**只紅 U2（computed 簽名），U5（`Accessibility.getPartialAXTree` 名稱）照綠** —— 名稱仍是「另開新分頁檢視範例 ：二分之一欄」。
原站 GOV.UK 35/35 個隱藏元素都有這兩行（原站名稱實測兩個空白＝Chrome 補一個＋pseudo 一個）。

- 影響：任何「隱藏文字與可見文字之間要有空白」的主張，在本機 Chrome 上**一定綠**，不管 bundle 有沒有寫
- 本機沒有 Safari＋VoiceOver／NVDA／JAWS ⇒ 那行防的是哪個環境沒法驗
- 處置：保留原站的兩行，README「沒量的」寫明；**不要**把 U5 綠當成「補空白有效」的證據

### 🟡 2026-11-21 WATCH：`_vh-live-2026-11-21.mjs` 把 SVG `<title>` 與 `<noscript>` 算成「隱藏文字」

兩者 rect 為 0 且有自己的文字節點 ⇒ 進 VH 計數（clip=auto、ROLE other／link）。本晚選站不受影響（govuk 只有 1 個 title），下一份若用它比 VH 數字要先排除 `title, noscript`。

### 🔴 2026-11-20 OPEN（工具已修、下游未查）：`probe-theme.mjs` 對 oklch()／lab() 色值的站一律判「單一主題」—— 8 份 capture 的暗色主題從沒被看見

做 `tint-inline`（blog.master.dev）時 probe-all 報「雙主題 0/1」，但原站 `html { color-scheme: light dark; --bg: light-dark(…) }`，我用 `Emulation.setEmulatedMedia` 直接量：淺 `oklch(.98 0 68)`、深 `oklch(.22 0 68)`。
**根因（讀 `SAMPLE_FN` 第 114–128 行）**：`hex()`／`lum()` 只認 `rgba?\(`；Chrome 對 oklch／lab 寫的顏色 computed 原樣回 `oklch(...)` ⇒ `lum` 恆 null ⇒ `lumDelta` 恆 0；`vars` 比的是樣式表裡的 `light-dark(…)` 原字串（兩輪相同）⇒ `real` 永遠 false。G-39（色彩解析交給瀏覽器）第 N 次。
**已修**：加 `norm()`（非 rgb 的先畫到 canvas 讀回 rgba），`rgb()` 原樣不動。
**回歸（G-51：同一時間跑舊版 `git show HEAD:` 與新版，22 站 offline page.html）**：

| 類 | 站 | 結果 |
|---|---|---|
| rgb 雙主題（舊 True）| clerk、pointer-branch、primer、rhds-links、ua-carousel、vercel、zachleat-post、zenn | 新舊逐欄相同 ✅ |
| 非雙主題 | aeon、gutter-hold、hairline-wrap | 相同 ✅ |
| 🔴 **舊 False → 新 True** | bootstrap-zindex、chain-brake、chriscoyier、daisy-anchor、daisyui、neobrutalism、supabase、utilitybend | 新的深色底 #080A0C／#060607／#222222／#1D232A／#1D232A／#20294B／#131413／#161420 —— 都是真的深色變體 |
| 只是格式 | todoist（bg 從 `oklch(...)` 字串變 `#FEFDFC`，仍單一主題）；linear（舊版這次跑出 False、備份是 True、新版 True —— 舊版不穩，未查原因）；sara-speaking（第一次新版 bg `transparent`，連跑兩次新舊都 `#000000 point-sample` ⇒ 偶發）| — |

8 份的 `theme-modes.json` 已換成新版結果（其餘 14 份還原成 commit 版）。
**未查（不換題）**：這 8 份 capture 對應的 bundle（`chain-brake`、`press-block`（neobrutalism）…）當年是不是因此漏做暗色、或 audit-render 的 dark 輪沒跑。`grep -l '"<slug>"' bundles/*/meta.json` 找不到對應 ⇒ 要從 bundle README 的 capture slug 欄反查。
⚠ 同族未查：`capture.mjs`／`extract.mjs` 自己的 hex／lum 是不是同一個寫法（G-12：能力不會自己跨檔案）。`grep -n "rgba\?\\\\\\\\(" scripts/capture.mjs scripts/extract.mjs` 未跑。

### 🟡 2026-11-20 WATCH：probe-all 第一輪「雙主題 ✗ (exit 0)」但 `theme-modes.json` 沒有寫出

（上一條修之前）probe-all 印「結果寫入 captures/<slug>/theme-modes.json」，`ls` 卻沒有檔；單獨跑 `probe-theme.mjs` 就寫出來了。同 11-17 WATCH（RWD 第一輪 exit 1 無訊息、單跑成功）的形狀 —— **probe-all 包一層之後偶爾少一份產出**，原因未查。

### 🔴 2026-11-19 OPEN：verify 探針頁沒有 `kbd`（以及任何「不是 btn／card／panel／link／input／figure／dialogue」的元件）槽位 —— 原站唯一的陰影長在那種元件上時，特徵 CSS 永遠紅

`rhds-links`（dash-inline）：capture `shadows[]` 唯一一組 `rgb(199,199,199) 0 2px 0 1px` ×4，來源是 `:where(kbd)` 鍵帽（鍵盤操作表）。
verify 的規則是「原站有 shadow ⇒ DESIGN.md 特徵 CSS 必須寫、且探針頁 `measured.sig` 任一槽位有 box-shadow」（verify.mjs 1322 行 `check('box-shadow', …, appliedShadow)`）。
DESIGN.md 寫了 `kbd { box-shadow: … }` ⇒ 報「有寫但在探針頁沒生效」；**唯一能讓它綠的做法是把鍵帽陰影塞到 `.card`／`.panel`，那會讓探針說謊**。本份留紅、DESIGN.md G-3 表註明。
**建議修法（未做）**：verify 比對 shadow 時帶上來源元素的 tag（capture 的 shadows[] 目前只有 value/count，沒有 tag —— 要先改 capture），來源不在探針槽位清單內的 ⇒ `ok:null` 並印出「原站陰影來自 <kbd>，探針頁無對應槽位」。
**2026-11-29 第 2 站**（`tally-column`／CNN）：capture `shadows[]` 唯一一組 `rgba(106,115,129,.22) 0 12px 20px` ×5，來源是圖上角標 `.card__label`（原站在 standard 容器裡 `display: none`，5 個都在別種容器）。DESIGN.md 寫成 `.tc-flag { box-shadow }` ⇒ 同樣「有寫但在探針頁沒生效」，留紅。

### 🟡 2026-11-19 WATCH：Chrome 啟動旗標 `--force-prefers-color-scheme=light` 下，原站 `light-dark()` 仍解析成深色

`_rl-orig-2026-11-19.mjs` 第一版帶這個旗標：13 顆連結字色全是 #92c5f9（深色變體）。改 `Emulation.setEmulatedMedia([{prefers-color-scheme: light}])` 後同一顆 #0066cc，輸出 `scheme.prefersDark: false`。
⚠ **第一版沒有印 matchMedia**，所以「旗標被忽略」是推論、未證實；也可能是旗標值格式不對。
`_deco-live-2026-11-19.mjs` 仍帶這個旗標 —— 它只量線型不量顏色，結果不受影響。`grep -n force-prefers-color-scheme scripts/_*-live*.mjs` 另外只有 `_zinline-live-2026-11-14.mjs`（量 z-index，不量顏色）；非 `-live` 命名的腳本沒查。

### 🔴 2026-11-18 OPEN：`claude -p` OAuth 過期第二晚 —— 夜間 bundle 連兩份沒有看圖的第二意見

11-17 device-rule、11-18 scale-seam 兩晚 `claude -p … Read viewport.png` 都回 `Failed to authenticate: OAuth session expired and could not be refreshed`。本機 agent 沒有讀圖工具 ⇒ 兩晚的 `viewport.png`（G-7 第 3 點：有沒有 modal／遮罩）與 `preview-ui-kit.png` **都沒有人看過**。
代替做法（不等價）：scale-seam 用 `page.html` 查 `t-overlay`／`t-popup` 都是 inline `display:none`、`_ss-claims` ⑫ 幾何檢查、`verify-forced-colors`、`audit-render`。
**需要 Lonck**：在本機重新登入 Claude Code（`claude` 互動登入一次）。登入後補看 `bundles/device-rule/assets/preview-ui-kit.png` 與 `bundles/scale-seam/assets/preview-ui-kit.png`。
**11-19 更新**：同一台機器 `claude -p --allowedTools Read`（2.1.278、不帶 `--model`）可正常讀圖，dash-inline 用了三輪。**登入已恢復**；device-rule／scale-seam 兩張預覽圖的補看**還沒做**（今晚任務是新主題，不換題）。

### 🔴 2026-11-17 OPEN：CDP `Emulation.setDeviceMetricsOverride` 的 `deviceScaleFactor` **不影響邊框進位** —— `capture.mjs` 記到的髮絲線全是 1px

做 `device-rule`（device-hairline 第 1 份，linear.app）時，`_hair-live` 第一版用 emulation 設 DPR2：**9 站全部 HIT 0**，連 `--border-hairline: .5px` 被引用 92 次的 linear 也是 0。
**最小重現**（scratch 一頁 `border: .5px solid`，Chrome 157 headless）：

| 設 DPR 的方法 | `devicePixelRatio` | computed `border-width` | 盒高 |
|---|---|---|---|
| CDP Emulation `deviceScaleFactor: 2` | 2 | 🔴 `1px` | 22（多 1px）|
| 啟動旗標 `--force-device-scale-factor=2` | 2 | `0.5px` ✅ | 21 |

（emulation 下 `matchMedia('(min-resolution: 2dppx)')` 命不命中，**未量**。）
⚠️ 方向：**把「有髮絲線」報成「沒有」**（假陰性）—— 正是 G-212「量測器的 0 也可能是盲區」那個形狀，而 0 就是缺口判準。
**影響範圍**：`capture.mjs` 桌面 `deviceScaleFactor: 1`（第 1276 行）、手機 `deviceScaleFactor: 2`（第 1644 行）都走 emulation ⇒ 全庫 `computed.json` 與 `mobile.png` 的 < 1px 邊框一律記成／畫成 1px。`captures/linear-hairline/computed.json` 的按鈕 `border: 1px solid …` 就是這樣來的。
**本份處置**：所有線寬量測（`_hair-live`、`_dr-orig`、`_dr-claims`、`_dr-snap`）一律用啟動旗標，檔頭註明。
**建議修法（未做）**：capture 加一輪 `--force-device-scale-factor=2` 的子行程，只量「可見元素 computed border-width < 1px」的數量與樣本寫進 `meta.json`；不要改既有 emulation 那輪（會改變全庫 computed 基準）。

### 🟡 2026-11-17 WATCH：`probe-all.mjs` 的 RWD 斷點第一輪 exit 1、沒有錯誤訊息；單獨重跑 `probe-responsive.mjs` 就成功

`linear-hairline`：probe-all 只印 `✗ (exit 1)` 與 `RWD 斷點:  | 結果寫入 captures/<slug>/responsive.json | ✗ 1/1 份失敗`（輸出裡沒有真正的錯誤訊息；為什麼沒有，未查）。單跑一次直接寫出 `responsive.json`（三尺寸無溢出、斷點 640／768／1024）。
未查是逾時還是頁面載入競態；只發生一次，先觀察。
（11-18 `tdesign-hairline`：probe-all 四支第一輪全部 ✓，沒有重現。）

### 🔴 2026-11-16 OPEN：CDP `captureScreenshot` 帶 `captureBeyondViewport: true` ⇒ 截圖**不套 forced-colors 模擬**（像素與非 forced 逐點相同）

做 `hairline-mark` 時，原站 forced-colors 裁圖跟 light 那張**逐像素相同**（Pillow 前五色一模一樣）；Claude 讀圖起疑才查。
**最小重現**（`/tmp` 一頁空心字，Chrome 157 headless）：`setEmulatedMedia forced-colors: active` 後 `matchMedia` 回 true ——

| 截法 | 最常見色 |
|---|---|
| 不帶 clip | `(0,0,0)` ✅ 系統色生效 |
| clip ＋ `captureBeyondViewport: false` | `(0,0,0)` ✅ |
| clip ＋ `captureBeyondViewport: true` | `(245,240,232)` 🔴 **還是作者色** |

⚠️ 方向：**把「forced-colors 下沒處理」報成「看起來跟平常一樣」** —— 任何「forced 下畫面要跟非 forced 不同」的像素主張都會**假紅**；反過來「forced 下仍可見」的主張會**假綠**（截到的是非 forced 畫面）。
**影響範圍（未驗）**：`grep -l forced-colors scripts/*.mjs` 中截圖帶 `captureBeyondViewport: true` 的有 `_cl-claims-2026-11-10`、`_tc-claims-2026-11-09`、`_pc-shoot-2026-10-29`、`_ts-shoot-2026-10-30`。`_tc-claims` ⑩ 是「forced 下尖角色≠非 forced」—— 依上表它應該紅，而那份當時是綠的 ⇒ **要嘛它的截法有別的差異、要嘛當時沒真的套到**，未查。
**本份處置**：`_hm-claims`／`_hm-forced` 改 `scrollIntoView` ＋ `captureBeyondViewport: false`（註解標明）。
**建議修法（未做）**：四支舊腳本逐支重跑 forced 那條，比對 true／false 兩種截法的像素；有差就改 false 並補一條「forced 下畫面≠非 forced」的斷言。

### 🔴 2026-11-15 OPEN：`audit-render.mjs` 不看偽元素 —— 用 `::before` 畫墨色的光暈字，對比永遠報成「光暈 vs 底 1:1」

做 `sticker-halo`（glyph-stroked 第 1 份）時，audit-render 三輪都報 `lowContrast: 3`：卡片上三個 `H3.sh-puffy`，`color rgb(255,253,245)`、ratio **1**。
**實查**：那是底層字的 `color`（奶油光暈，刻意＝卡片底色）。使用者看到的字是 `::before { content: attr(data-text) / ""; color: var(--sh-ink) }` 畫的紫墨（4.89:1）。audit-render 第 207 行起只走 `childNodes` 的文字節點與元素本身的 `color`，**不讀 `getComputedStyle(el, '::before')`**。
⚠️ 方向：**把好的報成壞的**（誤報）。同型 11-05 OPEN（`background-clip: text` 漸層字報 none）—— 「字的顏色不在元素自己的 `color` 上」的第二種形狀。
**本份處置**：`_sh-claims` ⑦ 直接量 `::before` 填色 vs 底層描邊色（三種墨色 4.89／7.59／16.04），植入 `pinkink`／`btncream` 紅在 ⑦。
**建議修法（未做）**：元素有 `::before`／`::after` 且 `content` 為 `attr(...)` 或字串、`position: absolute` 覆蓋元素本身時，改用偽元素的 `-webkit-text-fill-color`／`color` 當前景。回歸：既有 bundle 的 lowContrast 結果不可變。

### 🔴 2026-11-15 OPEN（未驗證）：`_pb-claims-2026-10-09.mjs` 第 320 行 `captureScreenshot` clip 沒加 scrollY

G-214：clip 吃文件座標。`pixelOf()` 用 `getBoundingClientRect` 的 x/y 直接當 clip —— 只有在 `scrollY=0` 時才對。
**未驗證它有沒有真的量錯**（要看 pressbutton 例頁的按鈕在不在首屏）。本輪任務是新主題，不中途換題。

### 🔴 2026-11-14 OPEN：`audit-render.mjs` 的主題切換只動 `<html>` —— 主題屬性掛在 provider（`<body>` 或更內層）上的 bundle，暗色對比沒人在驗

做 `flyover-tier`（Salt：主題是 `.ft-provider[data-mode="dark"]`，provider 是 `<body>`）時，audit-render 三輪都印「深淺兩輪底色相同（rgb(255,255,255)）」，而輸出仍是 `lowContrast: none`。
**實查原始碼（第 388–429 行）**：它會從樣式表撈出 `[data-mode="dark"]` 這類屬性選擇器（撈得到 `data-mode`），但**只對 `<html>` 設屬性**（註解寫明刻意不動 `<body>`，避免把元件 class 誤加到 body —— quiet-editorial 踩過）。
本份 `<body data-mode="light">` 自己帶著屬性，`.ft-provider[data-mode="dark"]` 比對的是 body ⇒ 在 html 上設什麼都不生效。
⚠️ 我第一版這條寫成「dark 輪不認 data-mode」—— 那是沒讀原始碼的推測，讀完才知道它認得，只是**設錯元素**。
**本份處置**：`_ft-claims` ⑨ 在巢狀暗色 provider 內量實心鈕與清單字對比 ≥4.5（植入 `darkfg` 紅在 ⑨）。
**建議修法（未做）**：屬性類（不是 class 類）可以安全地設到「所有已帶該屬性的元素」上（`document.querySelectorAll('[data-mode]')`）—— 屬性值本來就是 light/dark，不會有元件 class 誤傷的問題。回歸：既有雙主題 bundle 的 dark 輪結果不可變；quiet-editorial 的 body 底色不可變。

### 🔴 2026-11-13 OPEN：`_gap-*.sh` 的 `row` 遇到 `-` 開頭的樣式會被 grep 當成選項 ⇒ 靜默報 0／0、判「不是缺口」

做 `seam-rank` 時 `_gap-2026-11-13.sh` 第一輪 `-webkit-tap-highlight-color` 報 0／0。實查：`grep -rhoE '-webkit-…'` 的 pattern 被當成 grep 選項，stderr 被 `2>/dev/null` 吞掉，`wc -l` 得 0。

回頭實跑三支舊腳本（11-13）：

| 腳本 | 列 | 當年報 | 正確（`[-]webkit-…`）|
|---|---|---|---|
| `_gap-2026-10-26.sh` | `-webkit-box-orient` | 0／0 | bundle 6／capture 290 |
| `_gap-2026-10-29.sh` | `-webkit-text-stroke` | 0／0（「不是缺口」）| 🔴 **bundle 0／capture 106 ⇒ 依判準（b≤2 且 c≥8）是缺口** |
| `_gap-2026-11-07.sh` | `-webkit-font-smoothing` | 0／0 | bundle 67／capture 659 |

⚠️ **危險在方向**：0／0 落進「不是缺口」那支，所以永遠不會被看第二眼。`-webkit-text-stroke` 這條缺口在 10-29 被錯誤關掉。

**已做**：`_gap-2026-11-13.sh` 改寫 `[-]webkit-…` 並在開頭註明。
**未做**（本輪任務是新主題）：①三支舊腳本沒改 ②`row()` 本體（在 `_gap-2026-10-22.sh`，被 eval 共用）沒加 `-e` —— 改它會一次修好所有腳本，但要先跑舊腳本全部比對前後數字（G-51）③`-webkit-text-stroke` 要不要開分類未評估（BACKLOG 11-13）。


### 🔴 2026-11-09 OPEN：`verify.mjs` 的「特徵 CSS box-shadow」只認 `box-shadow`，對「刻意用 drop-shadow 取代 box-shadow」的 bundle 必紅

做 `tail-cast`（silhouette-shadow）時：capture 的 `shadows[]` 只有一組 `rgba(0,0,0,.1) 0 1px 3px`（Storybook 預覽框 `.sb-previewBlock`），
verify 據此要求 DESIGN.md 寫 box-shadow 並在探針頁生效 —— 而本份的識別度正是「浮層不用 box-shadow」。
`builderChrome` 排除只認 framer/webflow/wix/squarespace，Storybook 不在清單。
**本份處置**：留紅，DESIGN.md G-3 表寫明理由（同 stroke-ink／genko-cell「互動位移」留紅的處置）。
**建議修法（未做）**：① `appliedShadow` 也接受 `filter` 含 `drop-shadow`；② `builderChrome` 加 `storybook`（Storybook docs 外框是另一種「平台 chrome」）。
⚠️ 兩條都要回歸：既有 85 份的 box-shadow 判定不可變。

### 🔴 2026-11-09 發現：`capture.mjs` 的 `cssVarCount` 只量 `:root` —— 變數掛在 class 上的設計系統報 0

Spectrum CSS 的 token 全掛在 `.spectrum`／`.spectrum--light` 上，capture 報 `CSS變數 0`，`originalCssVariables` 空。
實際 `.spectrum` 上 computed 有上百個 `--spectrum-*`。**方向是漏報**：會讓人以為這站沒有 token 系統。
**本份處置**：用 `_tc-live-2026-11-09.mjs` 對 `.spectrum` 讀 computed 補。**未修 capture**。


### 🔴 2026-11-08 OPEN：`_svgpaint-live-2026-11-07.mjs` 看不進 `<use>` 的 shadow tree —— sprite 圖示站的「跟字色」永遠報 0

做 `sprite-tint`（ionic.io/ionicons）選站時：量測器對 ionicons 報 `svg=522 跟字色=0 線寬CSS決定=0/1`，
**看起來像「這站圖示不跟字色」**。實際 519/522 顆是 `<svg><use href="#x"/></svg>`，
path 在 `<use>` 的 shadow tree 裡，`svg.querySelectorAll('path')` 拿不到 ⇒ 計數 0。
另寫 `_ion-live-2026-11-08.mjs` 改祖先 color 量截圖：綠像素 0 → 207，**跟字色是真的**。
⚠️ 方向是**漏報**（把最典型的 CSS 上色站判成「沒有」），而 stroke-ink 選站時這支掃了 21 站 —— **那 21 站裡用 sprite 的都被低估了，未查是哪幾站**。
**本份處置**：選站改用截圖量（`_ion-live` 的 PIX 模式）；`_st-claims` 全部量像素。
**建議修法（未做）**：`_svgpaint-live` 對 `svg use` 另計一欄 `USE`（已有）並在 `USE>0` 時印「⚠ shadow tree 量不到，CC／SWC 不可信」，或改截圖法。
同族：11-07 forced-colors 下 computed stroke 說謊 —— **兩條都是「computed 讀不到畫面」**。

### 🔴 2026-11-08 發現（非工具 bug，記為平台事實）：Chrome 156 forced-colors 不強制 SVG 元素自己的 `color`

`/tmp/_tmp-st-fc`：`svg { color: rgb(49,113,224) }` 在 forced-colors 下 computed 與畫面都不變；
同色寫在包住它的 `span`／`a` 上 ⇒ 變系統色（白／黃）。
⇒ **品牌色寫在 `<svg>` 上的圖示，在高對比模式下不會變** —— `verify-forced-colors` 只看邊框與 outline，**不會報**。
`sprite-tint` 第一版的 logo 就是這樣，只有 `_st-claims` ⑦（截圖＋「與非 forced 時不同」）抓到。
stroke-ink 沒中：它的圖示色全是繼承來的。**其他 83 份 bundle 有沒有把 color 寫在 svg 上，未查。**

### 🔴 2026-11-07 OPEN：`audit-render`／`verify-forced-colors` 都不量 SVG 圖示的 stroke —— 而 forced-colors 下 computed `stroke` 根本不可信

做 `stroke-ink` 時：圖示是頁上唯一的非文字資訊（icon-button 只有圖示），但 `audit-render` 只量文字 `color`、`verify-forced-colors` 只量邊框與 outline。
**實證**（兩個植入，複製到 `bundles/_tmp-*` 跑完已刪）：
- `accentorig`（`--si-accent-ink` light 改回原站 `#F67373`）→ `audit-render` **有抓到**（default／light 各 `lowContrast: 2`）—— 但抓到的是**同色的連結字與 hero 字**，不是圖示
- `_tmp-siwarn`（只改 callout 圖示色 light 成 `#F9B44E`，對 `#F6F6F7` **1.67**；同一則 callout 的正文仍是 ink）→ `audit-render` default／light／dark **三輪 `lowContrast: none`**；`_si-claims` ⑪ 紅在 1.67
⇒ **圖示跟文字同色時它會間接抓到；圖示單獨一個顏色時完全看不到。**
**更麻煩的一層**：forced-colors 下 Chrome 156 把 SVG stroke 畫成系統色，但 `getComputedStyle(path).stroke` **仍回作者色**（實測 `rgb(246,115,115)`，畫面 `rgb(255,255,0)`）—— 任何用 computed 量的工具在這裡都會報錯的東西。
**本份處置**：`_si-claims` ⑪（每顆圖示 stroke 對實際底色 ≥3，兩主題）、⑨（截圖量畫面主色＋要求與非 forced 時不同）。
**建議修法（未做）**：audit-render 對可見 `svg` 的第一個 shape 取 computed stroke（非 none 時）量 ≥3；forced-colors 模式下改截圖。回歸：複製 bundle 植入 `accentorig` 必須報出來。
同族：11-05 漸層字停點、11-06 box-shadow 底線 —— **三條都是「畫出來的顏色不在 `color` 上」**。

### 🔴 2026-11-06 OPEN：`audit-render.mjs` 不量 `box-shadow` 畫的底線 —— 連結字色＝正文色時，連結的唯一辨識線索沒有任何通用工具在驗

做 `hairline-wrap` 時：連結 `color: inherit`，唯一線索是 `box-shadow: 0 1.5px 0 var(--hw-primary)`。
`audit-render` light／dark 都報 `lowContrast: none`，但它只量文字 `color` 對底色 —— 那條線對底色是多少它不知道。
**實證**：複製 bundle 到 `bundles/_tmp-hwsky`、植入 `herosky`（primary 換成原站 decorative 天藍 `#63BCE9`）→ `_hw-claims` ⑩ 紅（正文 2.12、hero 1.67）；**`audit-render` default／light／dark 三輪都 `lowContrast: none`**。已刪除臨時目錄。
**本份處置**：`_hw-claims` ⑩ 量每個語境（正文、hero、info、warning、卡片）的陰影色對底色 ≥3（WCAG 1.4.11），兩個主題。
**建議修法（未做）**：元素是 `a` 且 `text-decoration-line: none` 且 `color` 與父層相同時，取 `box-shadow`／`border-bottom`／`background-image` 的顏色量非文字對比。回歸：複製 bundle 植入 `herosky` 必須報出來。
同族：11-05 的 `background-clip: text` 停點色 —— 兩條都是「畫出來的顏色不在 `color` 上」。

### 🔴 2026-11-05 OPEN：`audit-render.mjs` 不量 `background-clip: text` 漸層字的停點色 —— 漸層字的對比永遠報 none

做 `clone-mark`（漸層字是識別度之一）時：`audit-render` 對原站亮色停點（綠 2.46、藍 2.27）報 `lowContrast: none`。
**實證**：複製 bundle 到 `bundles/_tmp-cmar`、把 `.cm-punch` 的停點換成 `rgb(231,185,88)`（1.75:1）→ 仍 `lowContrast: none`（三頁）；已刪除臨時目錄。
**根因**：它只讀 `getComputedStyle().color`；`-webkit-text-fill-color: transparent` 時畫出來的是背景停點，`color` 只是退路色。
**影響範圍（未查）**：既有 bundle 裡用 `background-clip: text` 的 —— `grep -rl "clip: text\|background-clip:text" bundles/*/` 未跑。
**本份處置**：`_cm-claims` ⑧ 改成讀 `background-image` 每個停點實算；植入 `punchbright`／`goldbright` 必紅在 ⑧。
**建議修法（未做）**：`text-fill-color` 為 transparent 且 `background-clip` 含 text 時，對比改取停點中最差的一個。回歸：上述 `_tmp-cmar` 植入必須報出來。

### 🔴 2026-11-04 OPEN：`capture.mjs --dry-run` 仍會建空目錄 → `status.mjs` 把它寫進 `catalog/index.json`

選站時跑 `capture.mjs https://api.example.com/ --slug _tmp-sf --dry-run`（印「未寫檔」），
收工 `git status` 看到 `catalog/index.json` 多一筆 `"slug": "_tmp-sf", "stage": "unknown"` —— `captures/_tmp-sf/` 是**空目錄**。
**根因**：`capture()` 第 1237 行 `await mkdir(dir, { recursive: true })` 在 dry-run 判斷（1618、1763 行）**之前**；
09-19 那次只擋了「寫檔」，沒擋「建目錄」。`status.mjs` 掃目錄不掃檔 ⇒ 空目錄就是一筆 capture。
**今晚處置**：`rmdir captures/_tmp-sf`（明確列舉）後重跑 `status.mjs`，catalog 只剩 `va`／`hydrate-gate`。
**建議修法（未做）**：mkdir 移到 dry-run 判斷之後；或 dry-run 時 `dir` 指向 `os.tmpdir()`。回歸：`--dry-run` 後 `ls captures/<slug>` 必須不存在。

### 🔴 2026-11-03 OPEN：`audit-render.mjs`／`verify-forced-colors.mjs` 都不進 shadow root —— Web Components bundle 的對比與高對比檢查是空的或假的

做 `part-seam`（第一份把元件畫在 shadow 裡的 bundle）時：

| 工具 | 對本份報 | 實際 |
|---|---|---|
| `audit-render` 第一版 bundle | `lowContrast: none` | 紅藥丸裡是**藍字紅底，對比 1.23**（`_ps-claims` ⑯ 量到）|
| `audit-render` 修好後 | `lowContrast: 1`：`A "Get started" ratio 1` | 白字 #EE0000 底 = **4.53**（合格）|
| `verify-forced-colors` | `按鈕 0/0 有邊界、卡片 0/0`，總結「✓ 所有元件都有邊界」| 一顆都沒量到 |

**根因（讀 `audit-render.mjs` 208、244 行）**：`document.querySelectorAll('body *')` 不進 shadow root；
`effBg(el)` 往 `parentElement` 找底色 —— slot 進來的 `<a>` 的 DOM 父層是宿主、再往上是 section，
**看不到字實際疊在 shadow 內 `[part=container]` 的紅底上**。兩個方向都會錯：
修好前把壞的報好（紅底被當成白底 → 藍字合格），修好後把好的報壞（找到深色祖先 → 白字白底 1）。
`verify-forced-colors.mjs` 126 行的選擇器（`button, [class*="btn"]…`）不認自訂元素，量到 0 個仍印 ✓（G-9／G-32 同型：跑過但沒東西 ≠ 通過）。

**為什麼今晚不修**：本份用 `_ps-claims` ⑯⑰ 直接量 shadow（含負向控制），不修也完成得了。
**建議修法（未做）**：① 對比的底色要走 **flat tree**（slot 進來的元素先跳到 `assignedSlot`，再往上走 shadow 祖先）；
② forced-colors 的候選集加「帶 shadowRoot 的自訂元素 → 其 `[part]`」；③ 兩支都要在「候選 0 個」時印「沒量到」不印 ✓。
🔴 改之前用 `part-seam` 第一版（`git show <本份 commit>~` 前的 seam.css 拿掉 `ps-cta > a` 那條）當負向控制。
同族：`carbon-enterprise`、`chain-brake` 也有 `:host`，**未查**它們的元件是否畫在 shadow 裡。

### 🔴 2026-11-03 OPEN：`handoff.mjs set --highlight` 只能追加，不能改或刪

交付前修了東西，先前寫的 highlight（「主張 15 條」）就過期了，沒有指令能移除 ⇒ 今晚手動用 python 原子改寫 `.last-auto-run.json`。
早上推播會照抄 highlights，過期的數字會送到 Lonck 面前。**建議**：加 `--reset-highlights`（或 `set --highlight` 帶 `--replace`）。

### 🟢 2026-11-03 部分解答：`未定義分類` 的 `neobrutalism`、`framer-agency` 是刻意不入配額

（承下方 11-02 OPEN「那兩個是刻意不入配額，還是也漏了，**未查**」）查了：`neobrutalism` capture 是 `press-block` 的來源（commit `4dcaae6`「brutalism 2/2 滿額，來源 neobrutalism.dev」），
已計入 brutalism，只是 capture 的 style 標籤沒改；`framer-agency` 是 Lonck 09-09 指定的 omnira 詳查（G-30），不是配額格。
**機制仍未修**（`--quota` 全滿時不提示未定義分類）—— 下一條的建議修法照舊。

### 🔴 2026-11-02 OPEN：`status.mjs` 不檢查「未定義分類裡有非 unclassified 的分類名」—— QUOTA 漏登記會讓缺口靜默消失

`render-contained` 10-13 開分類、`QUOTA` 沒加 ⇒ 19 天配額表報「全部滿額」，11-01 BACKLOG 據此寫「沒有缺口、要嘛新開要嘛停」。
今晚手動補登（`status.mjs` QUOTA 加 `render-contained`）。

**未修的是機制**：`未定義分類` 區目前還列著 `neobrutalism`、`framer-agency` —— 那兩個是刻意不入配額，還是也漏了，**未查**。
建議修法：`--quota` 在「全部滿額」時，若「未定義分類」有 `unclassified` 以外的名字，改印 `⚠️ 全部滿額（但 N 個分類未登記 QUOTA：…）`，不印乾淨的「全部滿額」。

### 🔴 2026-11-02 OPEN：`captures/infrequently/responsive.json` 記 390 寬溢出 31%，重量原站不溢出

`_tmp` 以 mobile 模式（390×844）重量 infrequently.org：`scrollWidth = 390`。probe 記 `overflowPct: 31`、`mainW: 462`。
可能是 probe 用非 mobile 模式、或抓到的內容不同 —— **原因未查**。`bulkhead` 的 code 艙 `inline-size` 依本份自己的 390 量測決定，不依賴這個數字。

### 🔴 2026-11-01 OPEN：Chrome 156 forced-colors ＋ 直排縦中横 ＋ 拉丁字型 ⇒ 渲染器卡死 —— **既有 `tategaki-column` 也中**

做 `genko-cell` 時第一次跑 forced-colors，頁面整個沒回應（`Runtime.evaluate('1+1')` 15 秒不回）。
二分到最小重現（`bash scripts/_gc-fc-hang-2026-11-01.sh`，Chrome 156.0.8078.74 headless macOS）：

| 條件 | 結果 |
|---|---|
| `writing-mode: vertical-rl` ＋ `text-combine-upright: all` 合成「80」＋ Arial／Georgia／system-ui | **卡死** |
| 同上但只合成 1 字（「8」）| OK |
| 同上但字型 Hiragino Kaku Gothic ProN | OK |
| 同上加 `forced-color-adjust: none` | OK |
| 同上但 forced-colors 關閉 | OK |

🔴 **`bundles/tategaki-column/examples/ui-kit.html` 與 `reader.html` 在 forced-colors 下都卡死**
（`node scripts/_gc-fc-hang-probe.mjs <絕對路徑>` 實測）。它 09-28 的 `_tc-vertical-verify` 跑過 forced-colors，
所以是之後的 Chrome 版本才出現。**任何走 forced-colors 的驗證器打開它都會掛住而且不報錯**（`verify-forced-colors.mjs genko-cell` 第一版就掛了 120 秒）。

**繞法**（genko-cell 已採用）：`@media (forced-colors: active) { .tc-tcy/.gc-tcy { forced-color-adjust: none; color: CanvasText; background-color: Canvas } }`
**為什麼今晚不修 tategaki-column**：本輪任務是新主題，那份不修也完成得了（不中途換題）。修法一行，但要重跑它的 32 項驗證。
⚠ Windows 實機高對比未驗。

### 🟢 2026-11-01 FIXED：`capture.mjs` 不收 `@import` 進來的樣式表 —— 被引入的規則整份不見，照樣印 ✓

bunshun 第一次 capture：`styles.css` 26KB、`vertical-rl` 0 處 —— 而真瀏覽器量到 21 個直排元素。
原站是 `<link> skin.css → @import skincommon.css → @import base.css／contents.css`，直排規則全在 contents.css。
`capture.mjs` 只取 `sheet.cssRules` 頂層的 `cssText`，`CSSImportRule` 的 cssText 就是 `@import url(...)` 那一行。

**修法**：遇到 `r.type === 3` 就把 `r.styleSheet.cssRules` 遞迴接在後面（標頭 `(@import)`）；
取子表包 try（跨網域 SecurityError，09-26 那條守衛教訓）；**讀不到的維持舊行為不補抓**（多半是 Google Fonts／Typekit，補了會把第三方 @font-face 灌進來，G-7）；`seen` 去重（bunshun 的 portal.css 又 import 一次 skincommon）。
重抓：26KB → 104KB、`vertical-rl` 0 → 2、三張子表都在。

🔴 **影響範圍（未重抓）**：全庫另有 9 份 capture 的 `styles.css` 留著 `@import` 行 ——
`monocle`、`papercss`、`utopia-fyi`（只有跨網域字型，修法不改變它們）、
`oddbird`、`oddbird-anchor`、`tether-stack`、`relay-passage`、`themesberg-neumorphism`、**`webawesome`（13 行，同網域相對路徑）**。
後六份若是同網域，舊 capture **缺了那些表的規則**。capture 預設凍結（bundle 依據的基準），所以沒動；
要評估：capture 預設凍結、`--dry-run` **只印背景色與樣本數，不印 CSS 大小**（2026-11-01 讀 capture.mjs 1770～1779 行確認）——
所以要比的話得另寫一支用新邏輯抓 CSS 到 `/tmp` 再比 `styles.css` 大小；**未做**。
⚠ 同一個洞也在 09-28 的 `_cand-vertical`（fetch 版只讀 `<link>`）—— 那就是 bunshun 被判 0 的原因。

### 🔴 2026-10-28 OPEN：`verify-fonts.mjs` 寫死 `examples/ui-kit.html`，沒有就「略過」然後印「全部通過」

做 `xheight-tie` 時：

```
【xheight-tie】
  ⚠ 沒有 examples/ui-kit.html，略過
全部通過：字型都從本地載入
```

`scripts/verify-fonts.mjs` 79～81 行：`const page = path.join(dir, 'examples', 'ui-kit.html')`，
不存在就 `warn(...)` 後 **`return true`**。

🔴 **目前 5 份 bundle 沒有 `ui-kit.html`**（`clamp-shelf`、`hard-copy`、`kinsoku-clamp`、`paper-trail`、`xheight-tie`）——
（2026-10-29 補：第 6 份 `plot-cell`，`.no-webfonts`，同樣印「略過」後「全部通過」）
（2026-10-30 補：第 7 份 `tally-strip` —— 🔴 **這份有內嵌字型**（IBM Plex Mono 20 檔＋Bebas Neue 2 檔），不是 `.no-webfonts`，而它照樣印「全部通過」。本份靠 `audit-render` 載入兩頁驗過，但這支的總結行對它是假的）
這 5 份的字型**從來沒被這支驗過**，而總結行說「全部通過」。G-9／G-32 同型（跑過但沒東西 ≠ 通過），
也是 G-12（`audit-render.mjs` 89～93 行早就改成「掃 examples/*.html，一頁都沒有就是硬錯誤」，這支沒跟上）。

**為什麼今晚不修**：本份是 `.no-webfonts`（不內嵌字型），這支本來就該略過；不修也完成得了。
另外 4 份有沒有受影響**未查**（kinsoku-clamp 是 `.no-webfonts`；其餘三份未查）。

**建議修法（未做）**：照 `audit-render.mjs` 的做法改成逐頁掃 `examples/*.html`；
有 `.no-webfonts` 時印「略過（.no-webfonts）」且**不計入通過數**；兩者都沒有才是硬錯誤。
🔴 改之前跑一次全庫，確認不會把真的壞掉的分片字型變綠（G-75）。

---

### 🟡 2026-10-30 WATCH：`audit-render.mjs` 對比計算讀不到 `::before`／`::after` 的填色

`tally-strip` 第一版：段的顏色畫在 `.ts-seg::before`，數值字 `.ts-seg__val` 疊在上面。
`audit-render` 往上找有效底色時只走元素鏈，**跳過偽元素** ⇒ 拿到頁面底 `#272325`，字也是 `#272325` ⇒ 報 `ratio 1` 數十筆。
實際畫面對比 4.88～12.26（`_ts-claims` ⑤b 用 `getComputedStyle(seg, "::before")` 量）。

**本份繞過**：字自己帶段色當 `background-color`（並加 `_ts-claims` ⑤c 保證兩者一致）。
🟡 **其他把色塊畫在偽元素上、字疊在上面的 bundle 未查**（plot-cell 的值字刻意落在頁面底，不受影響）。
偵測：`audit-render` 的 `lowContrast` 出現 `ratio: 1` 且 color 等於頁面底色。

---

### 🟡 2026-10-28 WATCH：截圖腳本把 viewport 拉成整頁高 ⇒ 含 `vh` 的字級在截圖裡變大

`_xt-shoot` 第一版沿用 `_kc-shoot` 的做法：先量整頁高、再 `setDeviceMetricsOverride({ height: docH })` 截圖。
xheight-tie 的 h1 字級是 `calc(var(--step-8) + 1.75vh)` ⇒ 390×2104 時 h1 從 **43.81px 變 64.88px**，
Claude 看圖說「h1 大到失控、九行」—— **是截圖造成的假象**（原站 390×900 同樣是 43.81px，拉長後一樣變 64.88px）。

已在 `_xt-shoot-2026-10-28.mjs` 改成 viewport 固定 900 ＋ `captureBeyondViewport`。
🟡 **其他 `_*-shoot` 與 `shoot-bundle.mjs` 未逐支查**：只要 bundle 有 `vh`／`dvh`／`svh` 字級或高度，預覽圖就會失真。
偵測：`grep -l 'height: docH' scripts/_*-shoot*.mjs scripts/shoot-bundle.mjs`，再看對應 bundle 有沒有 `[0-9]vh`。

---

### 🟢 2026-10-27 部分修正（仍 OPEN）：本機 macOS 深色外觀 ⇒ headless Chrome 回報 `prefers-color-scheme: dark` ⇒ 用 JS 選主題的站整份被抓成深色

做 `kinsoku-clamp`（zenn.dev）時，extract 報 **dark** `#081D35`／`#ECF5FF`。
一開始以為是 10-20 那條 fallback bug，**查了才知道不是**：

| 證據（實測） | 值 |
|---|---|
| `viewport.png` 像素最大桶 | `#081D35` **71.8%** —— 截圖真的是深色 |
| `page.html` | `<html data-theme="dark-blue">`；inline script `getSystemTheme()` 讀 `matchMedia('(prefers-color-scheme: dark)')` |
| 本機 | `defaults read -g AppleInterfaceStyle` → `Dark` |
| `capture.mjs` | 從來沒呼叫過 `Emulation.setEmulatedMedia` ⇒ headless Chrome 跟著 OS |

🔴 **為什麼危險**：`computed.json`、`viewport.png`、draft、色票全部是深色值，**內部完全自洽**（G-7 的形狀），
`meta.json` 也沒有任何欄位記下「這次是用哪個配色抓的」。同一個站，Lonck 白天淺色外觀時抓 vs 晚上 cron 抓，會得到兩套色票。
純 CSS `@media (prefers-color-scheme)` 的站同樣中（只是沒有 `data-theme` 痕跡可查）。

**已做**：`capture.mjs` 加 `CAPTURE_SCHEME=light|dark`（不設 ⇒ 舊行為，跟著 OS），
`meta.json` 新增 `colorScheme` 欄（`forced:light` 或 `os-default`）。zenn 用 `CAPTURE_SCHEME=light` 重抓，viewport 最大桶 `#ECF5FF` 63.4%、extract 報 light。

**仍 OPEN 的理由**：
1. 預設仍是 `os-default` —— 要不要改成預設 light 會影響**全庫重抓結果**，屬於獨立任務（G-51：比對基準要同一版程式跑兩次）
2. 既有 captures **沒有 `colorScheme` 欄**，分不出哪些是在深色外觀下抓的。可疑訊號：`theme-modes.json` 的 `dualTheme: true` 且 draft `mode: dark`
3. `probe-*.mjs`（除 probe-theme 外）、`audit-render.mjs`、`verify.mjs` 的探針頁同樣沒固定配色 —— G-12（能力不會自己跨檔案傳遞）。**未逐支查**
4. 每晚 03:00 cron 跑的時候 OS 外觀是什麼，取決於 Lonck 的「自動」設定 —— **未查**

**偵測方式**：`page.html` 的 `<html>` 有 `data-theme`／`class` 含 `dark`，且 `theme-modes.json` 說 `dualTheme: true`。

---

### 🔴 2026-10-22 OPEN：`verify-fonts.mjs` 把「這個字重沒被用到」報成「字型檔可能損毀」

做 `understudy` 時：

```
✓ 實際載入：Understudy Serif, Understudy Sans, …
⚠ Understudy Serif 已載入但無法算繪 ASCII——字型檔可能損毀或 subset 不含拉丁字母
✓ 字型確實生效（可算繪 ASCII，且寬度與 fallback 不同）
```

實查（診斷腳本，`document.fonts`）：`Understudy Serif` 有三個 face ——
`400 normal: unloaded`、`400 italic: unloaded`、`600 normal: loaded`。
例頁的襯線**只用到 600**，而 `document.fonts.check('32px "Understudy Serif"', 'ABCabc123')`
問的是**預設字重 400** ⇒ 那個 face 沒載 ⇒ `false`。
🔴 **字型檔沒有損毀**：同一支工具的下一行（寬度與 fallback 不同）就是反證。

### ⚠️ 為什麼這個壞法危險

訊息**推論的方向是錯的**（「損毀」），而讀的人會照著它去做：重下字型檔、換 subset ——
全部白做。G-151 已經記過 `check()` 不能驗「有沒有載到」；這裡是同一個 API 的另一面：
**它也不能驗「這支字型能不能畫 ASCII」**，因為它只問其中一個 face。

### 建議修法（未實作，本輪任務是新主題）

把 `ascii` 判準改成「**任一** `status === 'loaded'` 的 face 能畫」：
對每個 loaded face 用它自己的 `weight`／`style` 組 font 字串再 `check()`。
🔴 改之前跑一次全庫，確認**不會把真的壞掉的分片字型變綠**（G-75；CJK 分片那條路徑另有判斷，見 line 219 起）。

---

### 🔴 2026-10-20 OPEN：`extract.mjs` 底色 fallback 在「整頁沒有元素畫底色」時拿到中段的深色區塊 ⇒ 白底站報成 dark

抓 `sara-speaking`（sarasoueidan.com/speaking/）時 extract 報：
**主題 dark、底色 `#000000`、文字 `#EEEEEE`、對比 18.1**。方向完全相反。

| 證據（實測，不是推測） | 值 |
|---|---|
| 線上 CDP：`body`／`html` computed `background-color` | 皆 `rgba(0, 0, 0, 0)` ⇒ 畫布白 |
| `computed.json` `effectiveBackground` | `rgba(0,0,0,0)`，`from: body(fallback)` |
| `computed.json` `backgrounds` | **只有一筆** `rgb(0,0,0)` weight 64416 |
| 那一筆是誰 | 頁面中段 **1 個** `.slice--black`（黑底 `#EEE` 字） |
| `viewport.png` 像素 | `#FFFFFF` **90.0%** / `#000000` 6.2% |
| `full.png` 像素 | `#FFFFFF` **84.1%** / `#000000` 10.6% |

**根因**：`extract.mjs` 191～216 行（2026-08-30 innocent-drinks 那次修的）
在 `effectiveBackground` 是 fallback 時改用 `backgrounds[0]`。
但 `capture.mjs` 457 行的保底只在 `bgArea.size === 0` 時才補 body/html 的底色，
**而 body/html 也是透明時什麼都不補** ⇒ 只要頁面上有任何一塊元素自己畫了底色，
它就會變成 `backgrounds[0]`，不管它佔多少面積。

🔴 **這是 G-126（`backgrounds[0]` 不是頁面底色）在 extract 端的再發。**
G-126 修的是「我寫 token 時讀錯」，這條是**工具自己讀錯**，
而下游 `contrastOnPageBg`、accent 挑選、`mode` 全部建立在這個值上 ——
**每個數字看起來都正常**（對比 18.1 是一個很合理的深色主題數字）。

**偵測方式**：`draft.json` 的 `theme.mode` 與截圖像素統計的最大桶方向相反；
或 `computed.json` 的 `effectiveBackground.color` 是 `rgba(0, 0, 0, 0)` 且 `backgrounds` 只有 1～2 筆。

**建議修法（未做）**：根元素與 body 皆透明時，pageBg 應該是**畫布色**
（`color-scheme` 為 normal/light 時 = `#FFFFFF`），不是任何元素的底色；
`backgrounds[0]` 只在「它的面積 ≥ 視窗 50%」時才可當 fallback。
⚠️ 修之前要先用 `--all` 跑一次全庫，比對有多少份的 `mode` 會翻面。
同一條 fallback（`measured:backgrounds[0]`）目前命中五份，**我逐一對過 viewport 像素**：

| system | draft 報 | viewport 最大桶 | 判定 |
|---|---|---|---|
| `sara-speaking` | dark `#000000` | `#FFFFFF` 90.0% | 🔴 **方向錯** |
| `utopia-fyi` | light `#E5E9EB` | `#FFFFFF` 55.7%（`#E5E9EB` 10.4%） | ⚠️ 方向對、**值錯** |
| `chriscoyier` | dark `#000000` | `#222222` 32.5% / `#2D2D2D` 27.4% | ✅ 方向對（值偏深） |
| `oatly` | light `#FFFEF6` | `#FFFEF6` 28.8% | ✅ |
| `css-glass` | light `#FFFFFF` | 漸層（最大桶 0.9%） | — 漸層站，另案 |

🔴 **`chriscoyier` 是反例**：body 也透明、也走這條 fallback，但它**真的是深色站**——
所以「body 透明 ⇒ 一律當白」也是錯的修法。
✅ 已查分辨點：`chriscoyier` 的 `computed.json` `colorScheme` 是 **`light dark`**
（畫布跟著 UA 偏好變深），`sara-speaking` 是 **`normal`**（畫布恆白）。
⇒ 修法應是「透明根元素時，畫布色由 `color-scheme` ＋ 擷取當下的 `prefers-color-scheme` 決定」。
畫布色要看 `color-scheme`，或乾脆以截圖像素最大桶為準（G-79：統計不會告訴你畫面長什麼樣，但像素會）。
**不能預設新版一定對**（G-51：比對基準必須同一版程式跑兩次）。

**為什麼標 OPEN 不當場修**：本輪任務是做一份新主題，
這個 bug 不修也能完成（bundle 的色值全部改讀線上實測 `presence-origin.json`，不讀 draft）。
它影響 5 份既有 systems 的 draft，屬於獨立任務。

---

### 🔴 2026-10-16 OPEN：CSS nesting 之後，`if (r.cssRules)` 讓所有規則走訪歸零

做 `gutter-hold` 時自寫的驗證器回報「CSSOM 只有 0 條規則」，
而診斷顯示規則**讀得到**：

```
import→3  import→2  import→19  import→26  import→13     ← 每個 @import 的規則數
total: 0                                                 ← 卻數不到
```

根因：**Chrome 支援 CSS nesting 之後，普通的 `CSSStyleRule` 也有
`.cssRules`** —— 一個空的 `CSSRuleList`，而且是 **truthy**。
於是這個很常見的寫法：

```js
if (r.cssRules) { walk(r.cssRules); continue; }   // @media / @supports
if (!r.style) continue;
total++;
```

**對每一條規則都成立** ⇒ 全部遞迴進空清單 ⇒ 計數永遠是 0。

正解是把順序反過來（先數 `r.style`，再往下走子規則）：

```js
if (r.style) { total++; /* …讀屬性… */ }
if (r.cssRules && r.cssRules.length) walk(r.cssRules);
```

### ⚠️ 為什麼這個壞法危險

🔴 **它的方向是「讓所有計數歸零」，而很多斷言正是「必須是 0」**
（例：「`overflow-anchor` 宣告數 = 0，因為原站沒用」）
⇒ 那些斷言會**因為量測壞掉而通過**。

本次只有一條哨兵攔得住：
```js
check("CSSOM 真的讀得到規則（N 條）", total > 50, …);
```

### 影響範圍（🔴 未查，所以標 OPEN）

```bash
grep -rn "\.cssRules" scripts/*.mjs
```

需要逐支確認有沒有同樣的順序問題 ——
⚠️ **症狀是「數出來比實際少」或「全是 0」，不會報錯**。
🔴 本輪任務是做新主題，沒有順手改（不中途換題）。

---

### 🔴 2026-10-16 OPEN：`verify-forced-colors.mjs` 的 `[class*="card"]` —— 避開 BEM 不等於避開子字串

承 2026-10-10 那條（`card__title` 被當成卡片本體）。

做 `gutter-hold` 時我**刻意避開 BEM**，把子元素命名為
`gh-cardtitle` / `gh-cardbody`（沒有 `__`）—— **照樣被誤判**：

```
✗ ui-kit.html：6/9 個卡片／面板沒有可見邊界 —— h3.gh-cardtitle, p.gh-cardbody, …
```

🔴 **判準是子字串，不是命名慣例。** 任何含 `card` 的 class 都會命中，
`cardtitle`、`card-title`、`mycard`、`discard` 都一樣。

⇒ 本份改名為 `gh-ct` / `gh-cb`（從名字上不可能命中），
卡片計數從 9 降到 **3**（＝真正的卡片數），12/12 按鈕通過。

⚠️ **這是繞過，不是修**。那條原始問題仍 OPEN。
🔴 而且繞過的代價是**類別名失去語意** ——
`gh-ct` 看不出是 title，下一個人讀 bundle 時要先查註解。

建議修法（同 2026-10-10 那條）：排除「本體的子元素」，
例如要求命中的元素**不可以有**同樣命中的祖先：

```js
const cards = [...document.querySelectorAll(SEL)]
  .filter(vis)
  .filter(el => !el.parentElement?.closest(SEL));   // 只留最外層
```

🔴 改之前要先確認它**不會把任何既有的紅燈變綠**（G-75）——
目前至少 `radix-input`（0/12 本體有邊界）與 `contrast-yield` 是真的紅，
那兩份不該因為這個修正而通過。

**2026-10-22 第三站再發（`understudy`）**：`us-card__title`／`us-card__desc`／`us-card__kicker` 被當成卡片，
報 home 9/12、ui-kit 5/7 沒邊界。這次**沒有改名繞過**（改名會讓 class 失去語意，10-16 已講過代價），
而是寫了 `scripts/_us-forced-2026-10-22.mjs` 用本條建議的「只留最外層」量：
home 命中 15 → 最外層 4、ui-kit 7 → 2，**全部有邊界**；
🔴 負向控制：把 `.us-card` 的 `border-top` 改成 0 ⇒ home 3／ui-kit 1 個沒邊界、exit 1；還原 md5 相同。
⇒ 建議修法在第三個 bundle 上實際跑過、有鑑別力。**改 `verify-forced-colors.mjs` 前仍要先做 G-75 那一步**。
⚠️ 同一次 `verify-forced-colors` 也抓到**真的** bug：按鈕 `border: 0` 在 forced-colors 下無邊界 ——
已改 `1px solid transparent`（padding 各減 1px 抵銷）。子字串誤判不影響按鈕那條。

**2026-10-23 第四站再發（`body-double`）**：`bd-card__title`／`bd-card__desc` 被當成卡片，報 home 3/9、ui-kit 1/3。
同樣沒改名繞過，另寫 `scripts/_bd-forced-2026-10-23.mjs`（只留最外層）：home 9 → 3、ui-kit 3 → 1，**全部有邊界**；
🔴 負向控制：`.bd-card` 的 border 改 0 ⇒ home 3／ui-kit 1 個沒邊界、exit 1；還原 md5 相同、回到 exit 0。
⇒ **四站、兩種命名（BEM 與非 BEM）都是同一個誤判**，建議修法已在兩站實跑過。值得排一晚把 `verify-forced-colors.mjs` 修掉（先做 G-75）。
⚠️ 同一次也抓到**真的** bug：例頁行內 `style="color:…"` 2 處（forced-colors 接管不了）——已改成 `.bd-lead` class。

**2026-10-24 第五站再發（`paper-trail`），而且揭露建議修法的一個漏洞**：
報 home 8/12 卡片沒邊界（`div.pt-cards`、`p.pt-card__meta`、`h3.pt-card__title`）＋ 按鈕 1 顆（`span.pt-btn__icon`）。
🔴 兩個新形狀：
① **按鈕那條也有子字串問題**：`[class*="btn"]` 命中按鈕內的圖示 `span.pt-btn__icon`（前四站只在卡片那條）。
② 🔴 **「只留最外層」會把卡片的「容器」選成根**：`div.pt-cards`（grid 容器）也含 `card`，
   它是所有 `.pt-card` 的祖先 ⇒ 最外層篩選後**只剩容器**，而容器本來就沒有框 ⇒ **仍然誤報**。
   （實測：home 命中 19 → 最外層 1 個 `pt-cards [無框]`；用 `_bd-forced` 同一段篩選邏輯另跑）
   ⇒ 10-16 的建議修法**不夠**；要嘛改用精確類別（每個 bundle 宣告自己的卡片選擇器），要嘛排除「有 ≥2 個同類子孫」的元素（容器）。
本份另寫 `scripts/_pt-forced-2026-10-24.mjs`（精確選擇器 `.pt-card`／`.pt-btn, .pt-accordion__toggle, .pt-linkbtn`）：
home 卡片 6 沒邊界 0、按鈕 3／content 按鈕 8，全部有邊界；🔴 負向控制（植入 `.pt-card{border:0}`）⇒ 6/6 沒邊界、抓到。
⚠️ 同一次也抓到**真的** bug：`.pt-accordion__toggle` 與 `.pt-linkbtn`（無框文字按鈕）在 forced-colors 下 3 顆沒邊界 —— 已在 `@media (forced-colors: active)` 給 `1px solid ButtonText`。

**2026-10-26 第六站再發（`clamp-shelf`）**：home 9/12 沒邊界，前三個是 `span.cs-icard__icon`／`__body`／`__name`
（`cs-icard` 含子字串 `card`，第三種命名形狀：**前綴黏在 card 前面**）。
同樣另寫 `scripts/_cs-forced-2026-10-26.mjs`（精確選擇器 `.cs-card, .cs-icard, .cs-ref, .cs-more, .cs-btn`）：2/2，負向控制 0/2。
⚠️ 這次也抓到**真的** bug：`.cs-card--soft`／`--mint`（邊框 transparent、只靠底色）與 `.cs-more`（border:0）—— 已補 forced-colors 邊界。
⇒ **六站，每站都靠臨時腳本繞過**；有記錄的真 bug（paper-trail 無框文字按鈕、本站只靠底色的卡片）都是「沒有實線邊界」的元件 —— 量測器的**意圖**是對的、選擇器是錯的。


**2026-10-31 第七站再發（`yakumono-trim`）**：guide／ui-kit 各報 4/6 沒邊界（`h3.ym-card__title`、`p.ym-card__body`）。
另寫 `scripts/_ym-forced-2026-10-31.mjs`（精確選擇器 `.ym-card, .ym-btn, .ym-note, .ym-input`）：3/3；🔴 負向控制 NEG=1（注入 border:0）0/3。
⚠️ 同一次抓到**真的** bug：ui-kit 的 `<input style="border:…">` 行內色 1 處 —— 已改 `.ym-input` class。
**2026-11-01 第八站（`genko-cell`）**：ui-kit 9/12（`span.gc-card__num`、`p.gc-card__title`、`div.gc-card__fig` 等子元素）。
同一次抓到**真的** bug：`.gc-card__fig` 的 `#F9F9F9` 底在 forced-colors 下消失，圖區看不出在哪 —— 已補 `border: 1px solid CanvasText`（12 → 3 的那 3 個就是這個）。
剩下 9 個：3 個 `a.gc-card` 本身 —— **原站就是無框、無陰影卡片**（白底上一張圖＋文字），在 forced-colors 下靠內部圖區的框辨識，判為設計如此；
其餘 6 個（`span.gc-card__num`、`p.gc-card__title` ×3）是子字串誤判。🔴 **八站都靠「讀名單逐個判」繞過，這支的總結行對有 BEM 卡片的 bundle 從來沒對過**。
---

### 🔴 2026-10-14 OPEN：`probe-theme.mjs` 兩次量測共用同一份 CSSOM，`changedVars` 永遠是空的

做 `pico-native`（picocss.com）時，`theme-modes.json` 報：

```
dualTheme: true        method: prefers-color-scheme
light.bg #FFFFFF       dark.bg #13171F        ← 這兩個是對的
light.ink #373C44      dark.ink #C2C7D0       ← 也是對的
changedVars: {}                                ← 🔴 空的
light.vars 與 dark.vars：103 個 token **逐字相同**
```

🔴 **底色與 ink 是對的，但 `vars` 這 103 個 token 在兩次量測之間
沒有重新讀取** —— 兩邊拿到的是同一份快照。

實查原站 CSS，兩個主題至少有 **32 個 token 真的不同**：

| token | light | dark |
|---|---|---|
| `--pico-primary` | `#0172ad` | `#01aaff` |
| `--pico-card-background-color` | `var(--pico-background-color)` | `#181c25` |
| `--pico-form-element-valid-border-color` | `rgb(76,154.5,137.5)` | `#2a7b6f` |
| `--pico-contrast-inverse` | `#fff` | `#000` |
| …（另 28 個） | | |

### ⚠️ 為什麼這個壞法危險

`dualTheme: true` 是對的、`method` 是對的、`bg`/`ink` 是對的 ——
**只有 `changedVars` 是空的**。

而「空的」看起來很像一個**合理的結論**：
「這個站的雙主題沒有改任何 CSS 變數，只換了 body 的底色」。
那是完全說得通的設計（有些站真的這樣做），
所以**沒有任何訊號告訴讀的人這是量測失敗而不是量測結果**。

🔴 **這是 G-9 的下一層（G-32 同型）**：
「跑過但沒東西」與「真的沒有」在檔案裡分不出來。
`changedVars: {}` 應該要能區分
「量到了，確實沒有變」與「沒量到」。

### 短期處置

本份的雙主題成對值**我自己從 `styles.css` 解出來**，
三個區塊互為佐證（不是同一處抄三遍）：

```
① :root:not([data-theme="dark"]), [data-theme="light"]
② @media (prefers-color-scheme: dark) 內的 :root:not([data-theme])
③ [data-theme="dark"]
```

②③ 逐字相同 ⇒ OS 偏好與手動切換用同一套值。

🔴 **不要在沒修這支 probe 之前，拿 `changedVars` 判斷
「這個站的雙主題有沒有換 token」** —— 它目前對所有站都回空的。
⚠️ 需要再驗幾個站才能確定是「對所有站都空」還是「只有這個站」，
本輪任務是做新主題，沒有順手改（不中途換題）。

**2026-10-21 第二個站再發（`zachleat-post` → bundle `vacant-cell`）**：
`changedVars: []`，`light.vars` 與 `dark.vars` 逐字相同（全是深色值），`bg`／`ink` 兩欄對
（`#FFFFFF`／`#1D1D1D`）。原站本身實測正常：`Emulation.setEmulatedMedia` 切兩輪，
`--z-color-bg` `#fff → #1d1d1d`、`<html>` 兩輪都沒有 `data-theme`。
⇒ 兩個站、兩種主題機制（pico 的 `[data-theme]`＋media、zachleat 的 media＋`[data-theme]` 覆寫）
都回空 ⇒ **「對所有站都空」的可能性大幅提高**。仍未修（本輪任務是新主題）。

**2026-10-22 第三個站再發（`lemonde` → bundle `understudy`）**：`changedVars: []`，
而原站機制是**第三種**——**只有** `html[data-color-mode="dark"]`，`prefersColorScheme: false`（probe 自己報的）。
CSS 直接讀（`scripts/_lm-theme-vars-2026-10-22.cjs`）：`--ds-color-storm-bg-white` `#fff → #181a1e`、
`--ds-color-storm-content-white-dark` `#2a303c → #f5f6f8` 等 20 個都真的變。
⇒ **三個站、三種主題機制（media＋attr／attr 覆寫 media／純 attr）全部回空** —— 機制無關，是量測器本身。
🔴 三晚都靠「從 CSS 直接讀」繞過，代價是每晚多寫一支 `_xx-theme-vars` 腳本。**值得排一晚修**（已在 BACKLOG 10-21／10-22 點名）。
⚠️ 我第一版把它解釋成「`<html>` 被 JS 標了 `data-theme=dark`、屬性鎖住主題」—— 是推測，
實測推翻（AGENT-LESSONS G-190）。**看到 `changedVars` 空的，先查這一條，不要自己編機制。**

**2026-10-25 第四個站（`hard-copy` → en.wikipedia.org），症狀形狀不同**：`theme-modes.json` 是
`dualTheme: false`、`mechanism.prefersColorScheme: true`，而且**根本沒有 `changedVars` 欄位**；
`theme.vars["--color-base"]` 是 `#eaecf0`（**深色值**）。原站實際有三種模式（`html.skin-theme-clientpref-day/night/os`，
os 走 `prefers-color-scheme`），token 整組包在 `@media screen`。`_hc-origin-2026-10-25.mjs` ⑦ 實測：
class 換 night 後 screen `--color-base` `#eaecf0`、日間 `#202122` —— **原站雙主題是真的**。
⚠ 欄位缺席跟前三站的「空陣列」不一樣，**我沒有讀 `probe-theme.mjs` 確認原因**（不中途換題），
所以不寫成「同一個 bug」，只記「第四站、症狀不同、原因未查」。本份照前三晚的繞法以 CSS 直接讀為準。

---

### 🔴 2026-10-14 OPEN：`verify.mjs` 的 `origShadows` 沒濾掉「全透明／零尺寸」的佔位陰影

做 `pico-native` 時，特徵 CSS 卡在 3/4：

```
✗ 特徵 CSS「box-shadow」有寫但在探針頁沒生效——選擇器可能對不上
```

但原站 `computed.json` 的 `shadows` **只有一筆**：

```json
{ "value": "rgba(0, 0, 0, 0) 0px 0px 0px 0px", "count": 2 }
```

🔴 **alpha 是 0、四個尺寸全是 0 —— 畫面上與 `none` 完全不可分辨。**
那是 Pico 的 `--pico-box-shadow` 預設值
（一個等待被覆寫的空槽），不是設計決策。

`verify.mjs` 第 ~1320 行：

```js
const origShadows = (orig.shadows || []).map(s => s.value);
if (!skipShadow && origShadows.length)
  check('box-shadow', /box-shadow/.test(allCss), appliedShadow);
```

`origShadows.length` 只看**有幾筆**，不看那些筆是不是真的畫得出東西。

### 影響範圍

🔴 **任何用 Pico／類似 reset 的站都會被要求補一個不存在的陰影。**
而「補」的方向是錯的：照它做就會產出原站沒有的視覺
（G-67「為了通過測試而扭曲設計」）。

⚠️ 我自己當下就踩了：一度在 `[aria-busy]` 上加了一圈微光去補綠，
**而且在同一段註解裡寫下「這樣做就是 G-67」卻還是做了**，
後來才刪掉並讓它紅著。

### 建議修法

過濾掉「不可能畫出東西」的值再數：

```js
const isNoopShadow = (v) =>
  /rgba?\([^)]*,\s*0(\.0+)?\s*\)/.test(v) ||        // alpha 0
  /(^|\s)0px\s+0px\s+0px\s+0px(\s|$)/.test(v) ||     // 四個尺寸全 0
  v === 'none';
const origShadows = (orig.shadows || [])
  .map(s => s.value).filter(v => !isNoopShadow(v));
```

🔴 **並且要留訊號不可靜默跳過**（同 `builderChrome` 的做法）：
用 `ok: null` ＋ `note` 寫明「原站的 N 筆陰影全部是零值佔位，
不列入特徵需求」，否則下一個人會以為這站真的沒有陰影需求。

### ⚠️ 同時暴露的第二件事（不是 bug，是量測環境的限制）

原站**真正非零**的陰影只有焦點環
（`0 0 0 var(--pico-outline-width) var(--pico-primary-focus)`），
本份照做了。但探針頁的 signature 槽位是靜止的 `<span>`，
**沒有 `:focus`**，所以 `appliedShadow` 永遠量不到它。

⇒ 「焦點環型」的陰影在目前的探針頁架構下無法驗證。
這與 G-68（atlas-thirtysix 的漸層只用在連結底線，探針頁沒有連結槽位）
同型 —— 當時的解法是補槽位。
🔴 但這次要補的不是槽位而是**狀態**（讓探針頁對某個槽位呼叫 `.focus()`），
那會動到 `buildProbe` 的量測流程，影響全部 50 份 bundle，
**不在本輪任務範圍**（不中途換題），所以先記下來。

---

### 🔴 2026-10-10 OPEN：`verify-forced-colors.mjs` 的 `[class*="card"]` 把 BEM 子元素當成卡片本體

做 `chain-brake` 時首跑報「8/12 個卡片／面板沒有可見邊界」，
被點名的是 `h3.cb-card__title` 與 `p.cb-card__body` ——
**那是卡片的子元素，不是卡片**。

選擇器是 `[class*="card"], [class*="panel"], [data-comp="card"], [data-comp="panel"]`，
而 BEM 的 `block__element` 命名必然讓 `card__title` / `card__body`
也含有 `card` 這個子字串。

🔴 **逐一量過才確定這不是我的 bundle 壞掉**
（`node scripts/_cb-fc-probe-2026-10-10.mjs radix-input chain-brake`，
該支已內建 `forcedActive` 斷言，G-71）：

| bundle | 卡片命名 | 本體有邊界 | 子元素被誤判 | verify 結果 |
|---|---|---|---|---|
| `nhs-forced` | `nf-card` / `nf-panel`（**扁平**） | ✅ | 無子元素可誤判 | **1/1 通過** |
| `chain-brake` | `cb-card` ＋ `cb-card__title/__body` | ✅ **4~5 個全有** | 🔴 7~8 個 | ✗ |
| `radix-input` | `ri-card` ＋ `ri-card__title/__body` | 🔴 **0 個有** | 🔴 9~12 個 | ✗ |
| `contrast-yield` | `cy-card` ＋ `cy-card__title/__meta` | 部分 | 🔴 9 個 | ✗ |

⚠️ **`nhs-forced` 之所以 10/10，是因為它沒有用 BEM 子元素命名** ——
不是因為它的高對比防線比別人完整。
🔴 **所以「通過」與「沒通過」目前反映的是命名風格，不是無障礙品質。**

### 為什麼不當場改成「讓它變綠」

最快的做法是給 `.cb-card__title` 也加 1px 邊框 ——
🔴 **那會在標題文字外圍畫一個框**，是為了通過測試而扭曲設計（G-67），
而且會讓真正的問題（`radix-input` 的卡片**本體**在高對比下真的沒有邊界）
繼續藏著。

### 修的方向（兩個都要，不可只做第一個）

1. **選擇器改成排除 BEM 子元素**：`[class*="card"]:not([class*="card__"])`
   —— ⚠️ 但這只擋雙底線，`card-title` 那種單連字號命名擋不掉，
   所以還要加「這個元素的父層是不是也命中了同一個選擇器」這條判準
   （子元素不該與本體重複計數）。
2. 🔴 **修完之後 `radix-input` 與 `contrast-yield` 會露出真缺陷**
   （本體真的沒邊界）—— 那是兩件獨立的事，要分開排。
   ⚠️ **不可因為「修了選擇器之後數字變好看」就當成問題解決了**，
   那正是本檔「模糊比對」條目第二層的教訓。

⚠️ 另外 `verify-forced-colors.mjs --all` 在本機跑超過 420 秒逾時
（每頁 2.5 秒 × N 份 × 2~3 頁）—— 要逐份跑或加並行。

**本輪的處理**：`chain-brake` 已補 `@media (forced-colors: active)` 的邊界防線
（卡片／浮層／抽屜／捲動容器 `1px solid CanvasText`、按鈕 `ButtonText`、
並關掉 `mask-image` 避免文字糊掉），**卡片本體與按鈕實測全部有邊界、
焦點環 8/8、行內顏色 0 處**。剩下的紅字全部是上述子元素誤判。
依「不中途換題」排進待辦。

---

### 🔴 2026-10-10 OPEN：`capture.mjs` 的第三方排除用 `[id*="chat"]`，誤殺 React Aria 的自動 id

抓 `heroui.com`（`chain-brake`）時 `sampleHealth.warnings` 報
「已排除 2 類第三方元件：`tabs__tab gap-1.5`, `tabs__tab whitespace-nowrap`」。

🔴 **`tabs__tab` 是 HeroUI 自己的 Tabs 元件**，不是第三方 widget。

逐一追根因：`THIRD_PARTY_SEL` 裡有 `[id*="chat" i]`（擋 Intercom / Drift
那類客服元件），而 React Aria 給分頁產生的 id 是

```
react-aria-_R_1mbaanqbpl6ivbH1_-tab-chats
react-aria-_R_cmanqbpl6ivbH1_-tab-chat
```

—— 那個 `-tab-chats` 只是因為**示範用的分頁標籤剛好叫「Chats」**。

⚠️ `looksFirstParty()` 的雜湊白名單（`[hash]_[name]` / `[name]__[hash]` /
`sc-[hash]`）認不出 `react-aria-` 這種前綴式自動 id，所以放行機制沒接住。

🔴 **這與本檔既有的「`[class*="chat"]` 命中 Linear 的 CSS Modules」
是同一個形狀**，只是這次命中的是 **id 而不是 class**，
而且來源是 **a11y 函式庫的自動 id**（那類 id 的內容由**使用者的文案**決定，
所以任何語意關鍵字都可能出現在裡面）。

### 修的方向

1. 把 `react-aria-` / `radix-` / `headlessui-` / `:r` 這類
   **已知 a11y 函式庫的自動 id 前綴**加進 `looksFirstParty()`。
2. 🔴 更根本的一條：**id 的比對應該只認「整段就是那個 widget 名」**，
   不該用子字串 —— 因為自動 id 會把文案塞進 id。
   ⚠️ class 側可以保留子字串（第三方腳本的 class 命名是固定的），
   **兩側的判準本來就不該一樣**。

**本輪為什麼不擋下交付**：被誤殺的是 tabs，而 tabs 不進按鈕樣本；
`sampleHealth` 仍是 14 按鈕 / 5 卡片（健康），
抽到的 `cls` 也沒有任何第三方名稱（已 grep 確認）。
⚠️ 但**換一個站就可能誤殺真的按鈕** —— 例如一個分頁叫「Chat」的產品頁。

---

### 🔴 2026-10-08 OPEN：四份 bundle 露出真實排版差異（`familyOfToken` 修好後才看得見）

修 `verify.mjs` 的 `familyOfToken()` 第三層漏洞之後（見下一條），
**四份原本「全綠」的 bundle 露出真差異**。它們不是新壞的 ——
是舊版把 `li` / `a` / `p` 配到**跨語意族的標籤**，數字剛好落在容差內。

| bundle | 項目 | 舊版配到 | 新版配到 | 真實差異 |
|---|---|---|---|---|
| `daisy-anchor` | `li` | **`pre`** | `li` | 字級 **-12.5%**（原 16px → 重現 14px）、行高 -0.15 |
| `ics-media` | `p` | **`a`** | `li`（模糊） | 行高 **+0.25**（原 1.5 → 重現 1.75） |
| `relay-passage` | `a` | **`p`** | `a` | 字級 **-10%**（原 16px → 重現 14.4px） |
| `webawesome` | `li` | **`h4`** | `li` | 字級 **-12.5%**（原 16px → 重現 14px） |

🔴 **證據**：`git stash` 舊版 `verify.mjs` 重跑同四份，`report.json` 的
`matchedAgainst` 分別是 `pre` / `a` / `p` / `h4`，而且 `ok: true`。
⚠️ **拿標題的行高比內文的行高，數字本身沒有意義** ——
舊版的綠燈是「比錯對象之後剛好落在容差內」，不是「值對了」。

**為什麼標 OPEN 不當場修**：本輪任務是「做一個新主題」，
修這四份 bundle 的排版值是四件獨立的事（而且每一件都要回去查原站的
真實樣本，不能照著 verify 的數字改 —— 那是 KNOWN-ISSUES
「模糊比對」條目第二層的教訓：`lhOnlyMismatch` 改 `>=` 就是
「把真缺陷藏起來」）。依「不中途換題」排進待辦。

🔴 **修的時候要注意的兩件事**：
1. `ics-media` 的 `p` 現在配到 `li`（仍是模糊比對，只是同族了）——
   要先確認原站的 `p` 樣本到底是哪一個，不要照 `li` 的值改
2. 四份的方向都是「bundle 的字比原站小」—— 若四份都用同一個
   `--text-*` 階推導，可能是**同一個根因**（某個 rem 基準差一階），
   先查有沒有共同來源再逐份改

### 🟢 2026-10-08 FIXED：`verify.mjs` 的 `familyOfToken()` 認不出 HTML 標籤名當 token 鍵（第三層）

`radix-input` 驗證時報「排版『li』字級差 0%、行高差 0.23」。
查 `report.json`：**原站的 `li` 樣本是 `null`**（首頁沒有清單元素），
而 `matchedAgainst` 是 **`h4`** —— 拿標題的行高比內文的行高。

🔴 **根因**：`familyOfToken()` 只認語意化的 token 名
（`display` / `title` / `ui-label` / `code` …），
而 DESIGN.md 的 `typography` 鍵**常常就是 HTML 標籤名**
（`li` / `blockquote` / `small` / `pre` / `dd` / `dt`）：

```
familyOfToken('li')  →  'other'
      ↓
tFam === 'other'  →  familyPool = origList（**全域**，不是同族）
      ↓
最接近字級的是 h4  →  配到 h4
      ↓
crossFamily 判定：familyOfToken(tokenName) !== 'other' 不成立 → **整條被跳過**
      ↓
落到一般判定，因行高差 0.23 > 容差 0.15 而報錯
```

⚠️ **誤報方向是「把對的報成錯的」**（同 G-16）：
照它「修」會讓 `li` 變成 700 粗體的 1.38 行高，列表糊進標題。

**這是同一個條目的第三層。** 前兩層見本檔
〈verify.mjs：模糊比對到「原站根本沒有的標籤」時，仍當成可驗證〉：
① 跨族判 `unverifiable` ② 模糊比對只在同族內找。
🔴 **兩層都修了，但 `familyOfToken` 認不出標籤名這件事讓它們都失效** ——
因為 `'other'` 同時關掉「同族內找」與「跨族判定」兩道防線。

✅ **修法**：`familyOfToken` 最後退回 `familyOf` 的標籤規則：

```js
const byTag = familyOf(name);
if (byTag !== 'other') return byTag;
return 'other';
```

🔴 **順序很重要**：標籤規則必須放在**最後**。放前面會讓
`title` 這類語意 token 被 `familyOf` 的 `'other'` 搶走。

**驗證**：`radix-input` 的 `li` 改判為「無法驗證」（排版 10/10），
而全庫 59 份重跑之後有四份露出真差異（見上一條）。
⚠️ **那四份不是這個修正弄壞的** —— 已用 `git stash` 跑舊版比對確認
（舊版的 `matchedAgainst` 是 `pre` / `a` / `p` / `h4`，全是跨族亂配）。


### 🟢 2026-10-06 FIXED（誤判，非程式問題）：`ics-media` 的 2 筆對比 warning 經實算**完全正確**

⚠️ **這條原本被我寫成 OPEN「extract 對比誤報第二型」，是錯的。留下紀錄當教訓。**

抓 `ics-media`（ics.media）時 `draft.json` 的 `warnings` 報
「2 個按鈕文字對比低於 WCAG AA 4.5:1」。

因為 2026-10-03／10-05 已有兩條對比誤報記錄，我**預設它又是誤報**，
手算了兩個顏色組合就寫了一整條 OPEN，說「一真一假混在同一個計數裡」。

**實算（`python3 scripts/_ics-contrast-2026-10-06.py`，逐筆讀 `draft.json`）**：

| 樣本 | 前景／背景 | 字級/粗 | 對比 | 門檻 | 判定 |
|---|---|---|---|---|---|
| `ICS MEDIA` | `#FFFFFF` on `#202020` | 32/700 | 16.29 | AA-large | ✅ |
| `Go to English site` | `#FFFFFF` on `#7E70FE` | 16/400 | **3.73** | AA | 🔴 真的不足 |
| `もっと見る` | `#D0D0D0` on `#404040` | 16/400 | 6.72 | AA | ✅ |
| `新着` | `#FFFFFF` on `#7E70FE` | 16/400 | **3.73** | AA | 🔴 真的不足 |
| `人気` | `#D0D0D0` on `#404040` | 16/400 | 6.72 | AA | ✅ |

> **extract 標記 2 個；實際不足也正是那 2 個。零誤報。**

🔴 **我錯在哪（根因，不是「我沒注意」）**：
我**假設了那條 warning 指的是哪兩筆按鈕** ——
手算時挑了 `#D0D0D0/#404040`（因為它「看起來灰得可疑」），
算出 6.72 通過，就斷言 extract 誤報。
**但 warning 從來沒說是那兩筆**，真正被標記的是兩個紫底按鈕。

⚠️ **這個錯誤有兩個放大器**：
① **既有的兩條 KNOWN-ISSUES 讓「又是誤報」變成一個很有說服力的預設** ——
   前例多了之後，「這大概也是誤報」會自動冒出來，而它看起來像經驗而不是猜測。
② 我把它寫成**完整的 OPEN 條目**（含比較表、建議修法、短期處置），
   **形式上的嚴謹讓一個沒查證的前提看起來查證過了**。

🔴 **動作前先做**：要說「某個 warning 是誤報」之前，
**先把那個 warning 指的是哪幾筆列出來**（`_ics-contrast-2026-10-06.py`
就是為此寫的：它逐筆算、並印出 `extractWouldFlag` 與真實判定兩欄做對照）。
挑樣本手算 ≠ 查證。

### ✅ 附帶真的學到的一件事：門檻不只一條

寫那支腳本時順便處理了 WCAG 1.4.3 的大字例外
（≥24px 或 ≥18.66px 粗體 ⇒ 門檻 3.0 而非 4.5）。
`ICS MEDIA` 那顆 32px/700 若用 4.5 一條線去量會被誤報 ——
**這次它恰好 16.29 遠超標所以沒出事，但那個破口是真的**。
`extract.mjs` 目前只用 4.5 單一門檻（`scripts/_ics-contrast-2026-10-06.py`
的 `threshold()` 有正確實作，可供日後搬進 extract）。

---

### 🔴 2026-10-06 OPEN：`capture.mjs` 的卡片濾網要求「有底色或邊框或陰影」，零塗裝卡片必然抓不到

抓 `ics-media` 時 `sampleHealth` 報 `卡片樣本只有 0 個（<3）`，
但 `page.html` 裡 `.entry` 有 **74 個**、`.sc` 有 8 個、`.youtube-card` 有 3 個。

**根因（實測，不是推測 —— `scripts/_ics-cards-2026-10-06.mjs` 用 CDP 逐條判定四道濾網）**：

```
div.entry         339x264  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 🔴 被「有底色/邊框/陰影」擋
div.sc            524x365  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 🔴 同上
div.youtube-card  524x295  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 🔴 同上
li.category-list-item 216x42                                          → 🔴 被尺寸擋（h<60，正確）
```

🔴 **候選階段是對的**（2026-09-26 加的「≥3 個同 class 兄弟」結構訊號成功命中 74 個），
**卡掉的是後面那道「塗裝」濾網**（`capture.mjs:783`）。

⚠️ **與 G-7 的 ibm 事故不同，不可混為一談**：

| | ibm（G-7）| ics.media（本條）|
|---|---|---|
| 真元件有沒有進候選 | ❌ 從未進入 | ✅ 進了 74 個 |
| 濾網的判斷 | — | **正確**（它們真的沒有塗裝）|
| 後果 | 抓到第三方 widget 的 token | **抓到 0 張，但沒有抓到錯的** |

🔴 **所以 `cards: 0` 在這個站是「有效結果」不是抓取失敗**（G-9 的精神）——
ics.media 的卡片**刻意零塗裝**：靠縮圖、標題排版與網格間距成立，
那正是日系扁平卡片的做法。

**但這個站的「0」與「濾網壞掉的 0」在 `sampleHealth` 裡長得一模一樣** ——
這才是要修的點。

**建議修法（尚未做）**：塗裝濾網加第四個條件 ——
**有背景圖 / 有 `overflow:hidden` 裁切 / 子層含 `img|picture|video`**
任一成立也算（零塗裝卡片靠縮圖界定邊界）；
並在 `sampleHealth` 多記 `cardCandidatesBeforePaintFilter`，
讓「候選 74 → 通過 0」與「候選 0 → 通過 0」在報告裡分得出來。

⚠️ 影響範圍：**所有以縮圖為主體的列表**（部落格、作品集、影片站）。
這類設計在日系與極簡風格裡是主流，所以這個 0 會反覆出現。


### 🔴 2026-10-05 OPEN：`extract.mjs` 用 `textContent` 取樣，把 SVG 的無障礙名稱當成可見文字

抓 `ua-carousel`（chrome.dev/carousel）時 `draft.json` 報：

```json
{ "sample": "CSS Logo A purple square with roun", "backgroundColor": "#663399",
  "textColor": "#91A7FF", "contrast": 3.67, "contrastBasis": "own-background" }
```

並讓 `warnings` 出現「1 個按鈕文字對比低於 WCAG AA 4.5:1」。

**根因（實測，不是推測）**：那顆是站方 logo 的 `<a>`，裡面只有一個 SVG。
`scripts/_uc-warn-2026-10-05.mjs` 用 CDP 走 TreeWalker 逐一列出文字節點：

```
<a> innerText = ""            ← 🔴 算繪出來的文字是空字串
  <title> 「CSS Logo」                         （SVG 無障礙名稱，不算繪）
  <desc>  「A purple square with rounded…」    （同上）
```

🔴 **畫面上不存在任何文字，所以沒有「文字對比」可言。**
`textContent` 會把 `<title>` / `<desc>` 這種**給螢幕閱讀器的名稱**
一起撈出來，而它們永遠不會被算繪。

**影響範圍**：所有「只有圖示、沒有文字」的連結與按鈕 ——
logo、社群圖示、icon-only 的工具列按鈕。
這類元件很常見，所以這個誤報會反覆出現。

⚠️ **與 2026-10-03 那條（`extract` 的按鈕對比不往上找有效底色）根因不同**：
那條是**底色**解析錯，這條是**文字**取樣錯。
🔴 不要混成同一條去修 —— 修好底色解析不會讓這個誤報消失。

**建議修法（尚未做）**：取樣文字時改用 `innerText`
（只含算繪出來的內容），或在走 DOM 時跳過
`svg title`、`svg desc`、`[aria-hidden="true"]` 與
`.visually-hidden` 這類節點；
並在 `draft.json` 多記一個 `textSource: "innerText" | "textContent"`，
讓讀的人看得出那個字串是不是真的看得到。

⚠️ 短期處置：`status.mjs` 仍會對 `ua-carousel` 印這條 warning。
**那是誤報不是未處理的問題**，判讀依據寫在
`systems/ua-carousel/DESIGN.md` 與 `bundles/snap-compass/README.md`。

---

### 🔴 2026-10-03 OPEN：`extract.mjs` 的按鈕對比不往上層找有效底色，透明底元件必然誤報

抓 `daisy-anchor`（daisyUI dropdown 頁）時 `draft.json` 報：

```json
{ "sample": "More details", "backgroundColor": null,
  "textColor": "#ECF9FF", "contrast": 1.07, "contrastBasis": "page-background" }
```

並讓 `warnings` 出現「1 個按鈕文字對比低於 WCAG AA 4.5:1」。

**根因（實測，不是推測）**：那顆是 `btn-outline`，
computed `background-color` 是 `rgba(0, 0, 0, 0)`（透明）。
`extract.mjs` 遇到透明底就退回 `page-background`（白），
但**沒有往上層走找第一個不透明的祖先**。

實測（`scripts/_af-contrast-2026-10-03.mjs`，CDP 逐層讀 computed）：

```
祖先鏈  a.btn.btn-block     rgba(0,0,0,0)  alpha 0  data-theme="dark"
        div.card-body       rgba(0,0,0,0)  alpha 0
        div.card.not-prose  oklch(0.546 0.245 262.881)  alpha 1   ← #155DFC 藍

對白色頁面底      1.07   ← extract 算的
🔴 對真實有效底色 4.89   ← 真的對比，**通過 AA**
```

🔴 **這個誤報有兩層危險**：

① **它看起來像 G-7 要抓的那種真問題**（一個數字低到不可能是設計決策），
   於是很容易被當成「原站做錯了」而在 bundle 裡「修掉」——
   那就變成拿錯的量測去改對的設計（G-8 反例）。
② 它**同時**讓 `preflight.mjs` 出現 WARN，而 G-3 要求每條 warning
   都要處置 —— 於是會逼著人去處理一個不存在的問題。

**與 2026-09-25 那條（`audit-render` 的 `effBg` 走不到 `html`）同源**：
都是「底色解析沒有走完整條祖先鏈」。
🔴 兩支腳本各有一份自己的底色解析邏輯，所以修一支不會修到另一支
（G-12：同一個坑在別的檔案裡）。

**建議修法（尚未做）**：抽一個共用的 `effectiveBackground(el)` ——
往上走到第一個 alpha > 0 的祖先，走到 `html` 都透明才用 `canvas` 白底；
並在 `draft.json` 多記 `contrastBasisChain`，讓讀的人看得出它是跟誰比的。

⚠️ 影響範圍：**所有 outline / ghost / text-button 型的元件**，
以及任何「放在彩色卡片上的按鈕」。這類設計很常見，
所以這個誤報會反覆出現。

---

### 🟡 2026-10-03 WATCH：`probe-theme.mjs` 的 `dualTheme` 第三條假陰性路徑（`[data-theme]` + oklch）

抓 `daisy-anchor` 時 `theme-modes.json` 報 `dualTheme: false`，
但 `mechanism` 欄位自己就寫著：

```json
{ "prefersColorScheme": true,
  "attrs": ["data-theme=\"dark\"", "data-theme=\"black\"", "data-theme=\"night\""],
  "classes": ["dark"], "storageKeys": ["theme"] }
```

🔴 **`attrs` 有三個、`storageKeys` 有 `theme`，卻判 `dualTheme: false`** ——
欄位之間互相矛盾，而矛盾本身就是訊號。

實測（`scripts/_da-claims-2026-10-03.mjs`，CDP 切 `data-theme="dark"` 兩輪量 computed）
**8 個欄位真的變**：

```
htmlColorScheme  light → dark
base100   oklch(100% 0 0)         → oklch(25.33% .016 252.42)
base200   oklch(98% 0 0)          → oklch(23.26% .014 253.1)
baseContent oklch(21% .006 285.885) → oklch(97.807% .029 256.847)
primary   oklch(45% .24 277.023)  → oklch(58% .233 277.117)
cardBg    oklch(0.98 0 0)         → oklch(0.2326 0.014 253.1)
```

> 🔴 這是 `dualTheme: false` 的**第三條**假陰性路徑：
> | 日期 | 根因 |
> |---|---|
> | 2026-09-25 | 有 `prefers-color-scheme` 但沒有切換器（chriscoyier）|
> | 2026-10-02 | 連 `prefers-color-scheme` 都沒有，用 `light-dark()`（utilitybend）|
> | **2026-10-03** | **有 `[data-theme]` 屬性機制且偵測到了，但仍判 false**（daisyui）|
>
> ⚠️ 前兩條是「沒偵測到機制」，**這條是「偵測到了卻沒反映在結論上」** ——
> 性質不同，而且更該修：資料已經在手上了。

**標 WATCH 不標 OPEN 的理由**：還沒讀 `probe-theme.mjs` 判 `dualTheme`
的那段邏輯，不確定是「attrs 不計入」還是「要同時滿足某幾個條件」。
🔴 但結論與前兩條一致且更強：
**`dualTheme: false` 不可以當成「這站是單一主題」的證據，一律自己用 CDP 兩輪量 computed。**

---
### 🔴 2026-10-02 OPEN：`probe-theme.mjs` 對 `color-scheme` + `light-dark()` 型的雙主題報假陰性

抓 `utilitybend.com` 時 `theme-modes.json` 報：

```
dualTheme: false
mechanism: { prefersColorScheme: false, attrs: ["data-theme=\"dark\""],
             classes: ["dark"], storageKeys: [] }
```

照字面讀會得出「這是單一主題的站」—— **而它其實是完整的雙主題。**

**根因（實測出來的）**：原站的 `prefers-color-scheme` 用了 **0 次**，
深色主題全靠 `color-scheme: light dark` ＋ **109 處 `light-dark()`**。
`probe-theme.mjs` 只找 `prefers-color-scheme` 媒體查詢與
class／attr／localStorage 這四種機制，**沒有第五種**。

驗證方式（`node scripts/_ub-theme-2026-10-02.mjs`）：
用 CDP 切 `prefers-color-scheme` 兩輪量 computed，13 個欄位 **8 個真的變**：

```
usedColorScheme   light dark                  → dark only
bodyBg            oklch(0.965 0.012 75)       → oklch(0.1996 0.0239 291.72)
bodyColor         oklch(0.3914 0.015 67.37)   → oklch(0.9206 0.008 73.74)
cardBg            rgba(250,247,242,0.6)       → rgba(22,20,32,0.7)
--s-color-text    light-dark(…)               → light-dark(…)   ← 字面值相同
```

⚠️ **最後那一行是這個誤判的核心**：token 的*字面值*兩輪完全一樣，
變的是 **UA 解析的結果**。任何「比對 CSS 原始碼有沒有兩套值」的偵測
對這種做法都是零鑑別力 —— 作者只寫了一份。

**與 2026-09-25 那條（chriscoyier，OS 驅動但無切換器）是不同的根因**：
那次是「有 `prefers-color-scheme` 但沒有切換器」，
這次是「**連 `prefers-color-scheme` 都沒有**」。
🔴 兩者合起來說明 `dualTheme: false` 這個欄位至少有兩種假陰性路徑，
**不可以當成「這站是單一主題」的證據**。

**未修的部分**：`probe-theme.mjs` 本身還是只認四種機制。
建議的修法（尚未做）：加第五種偵測 ——
`color-scheme` 宣告含 `dark` 且 CSS 裡有 `light-dark(` ⇒ 判為雙主題，
並**一律用 CDP 兩輪比對 computed 當最終判準**（那是唯一對所有機制都有效的量法）。

⚠️ 影響範圍：`light-dark()` 從 2024 起進 Baseline，
往後抓的站會越來越多用這個做法 —— 這個假陰性會越來越常發生。
見 AGENT-LESSONS G-145（同一個 bundle 的另一個 `light-dark()` 坑）。

---

### 🟡 2026-10-02 WATCH：`extract.mjs` 把「四角不同的圓角」攤平成單值階

`utilitybend.com` 的圓角 token 是**缺一角**的形狀語言：

```
--s-radius-btn:         100vw 100vw 100vw 0     （三圓一方，缺左下）
--s-radius-card:        22px  22px  22px  4px   （缺左下）
--s-radius-card-mirror: 4px   22px  22px  22px  （缺左上）
```

`draft.json` 報的是：

```json
"radius": { "base": 8, "steps": [0,6,10,12,16,28,40], "hasPill": true }
```

**那組數字本身沒有錯**（22、4、0 都在裡面），
但「**四個角不一樣，而且小的那角位置會換**」這個資訊**完全消失了**。

🔴 照 `steps` 做會得到四角都圓的按鈕 —— 配色全對、味道完全不見。
這正是 README 警告的「只存標準 token 會得到配色對但沒有那個味道的東西」，
而且它**不會觸發任何警告**：`baseConfidence` 是 0.88（很高）。

**本次的處理是在 bundle 裡分兩層**（`--ar-radius-*` 單值階給 `verify` 比對、
`--ar-shape-*` 四角寫法給元件用），並在 DESIGN.md 與 README 明寫理由。

**未修的部分**：`extract.mjs` 仍只輸出單值階。
建議（尚未做）：`radius` 多一個 `asymmetric` 欄位記「有幾個元件的四角不全等」，
有值就讓 `status.mjs` 印警告 —— 否則下一個拆到這類站的人會重複踩。

⚠️ 標 WATCH 不標 OPEN 的理由：目前只在這一份遇到，
還不確定是不是普遍現象（`corner-shape` 進 Baseline 後可能會變多）。

---

### 🟢 2026-09-30 FIXED：`capture.mjs` 的 `deepQueryAll` 穿不過 iframe，文件站的元件全抓不到

抓 `service-manual.nhs.uk/design-system/components/buttons` 時
`sampleHealth` 報 **按鈕 0 顆 / 原始碼 47 個線索** —— G-7 的紅線。

**根因（實測出來的，不是推測）**：寫 `scripts/_pa-btn-why-2026-09-30.mjs`
開真瀏覽器把 capture 的四道關卡逐一重跑，印出每顆按鈕卡在哪一關：

```
統計：不可見 17 / 第三方 2 / 外觀不像 1 / 通過 0
```

頂層文件裡唯一「可見」的按鈕是 cookie banner 的（被正確地當成第三方排除），
所有真元件都在 `<iframe src="/design-example/...">` 裡 —— 尺寸 0x0。

> 🔴 **shadow DOM 與 iframe 是兩件事。**
> `deepQueryAll` 為 Web Components 而寫，它會遞迴進 `shadowRoot`，
> 但 iframe 是**另一個 document**，同源也要先取 `contentDocument`。

**本次的處理是換頁不是改擷取器**：官方預覽站
`nhsuk.github.io/nhsuk-frontend`（`iframe=0`）擷取結果
10 按鈕 / 10 卡片 / 76 CSS 變數、零警告，且規則命中數比原頁高。

**仍未修的部分（所以留在 OPEN 區的理由）**：
`capture.mjs` 本身**還是穿不過 iframe**。文件站／設計系統站特別容易中 ——
用 iframe 隔離示範元件是設計系統文件的標準做法。
下次遇到「有線索但抽到 0」，先 `grep -c '<iframe' captures/<slug>/page.html`。
見 AGENT-LESSONS G-139。

---

### 🔴 2026-09-30 OPEN：既有三關對「一般模式下看不見的設計」零鑑別力

`nhs-forced`（preference-adaptive 2/2）的主張是
「一般模式下就先把幾何建好、只是不上色」——
它的識別度**在一般模式下完全看不見**。

交付前對 bundle CSS 植入四個真的會犯的 bug
（`bash scripts/_nf-negative-2026-09-30.sh`）：

| 植入 | 高對比模式下的後果 | audit-render / verify / check-bundles |
|---|---|---|
| 拿掉按鈕的透明邊框 | 按鈕失去外框 | 🔴 **全綠** |
| 焦點環改用 `box-shadow` | 焦點完全消失（鍵盤使用者唯一的訊號） | 🔴 **全綠** |
| 卡片拿掉隱形邊框 | 卡片整個消失 | 🔴 **全綠** |
| 文字改淺灰（**對照組**） | 對比不足 | ✅ 被抓到 |

🔴 **對照組證明關卡本身沒壞** —— 它們是在結構上看不到這類問題：
`check-bundles` 在 Node 沙箱檢查字串（沒有 CSSOM，G-6）、
`verify` 比對 token 值、`audit-render` 量對比，
而**這三個 bug 都不改變任何顏色值**，它們只讓某個東西在
**另一個媒體模式下**消失。

**已補的關卡**：`scripts/verify-forced-colors.mjs`
（開真瀏覽器、CDP 強制 forced-colors、量 computed，檢查按鈕邊界／
卡片邊界／焦點環活著／無行內顏色；`--all` 只挑 CSS 裡真的有
`forced-colors` 的 bundle）。
負向控制 `bash scripts/_nf-negative2-2026-09-30.sh` **6/6 OK**。

**為什麼仍是 OPEN**：
① 這支還沒接進 `preflight.mjs` 或夜間流程，要手動跑。
② 只涵蓋 `forced-colors`。同類的「另一個媒體模式下才出事」還有
`prefers-reduced-motion`（動畫關掉後資訊有沒有消失）、
`print`（列印時的版面）—— 那些一樣沒有任何關卡在看。

見 AGENT-LESSONS G-141 / G-142。

---

### 🔴 2026-09-29 OPEN：`extract.mjs` 的 `pageInk` 丟掉 alpha，存進一個畫面上不存在的顏色

抓 `contrast-yield`（USWDS）時 `draft.json` 寫著：

```json
"pageInk": "#000000",
"bodyContrast": 12.5
```

🔴 **這兩個欄位互相矛盾，而且矛盾本身就是訊號**：
`#000000` 對 `#FCFCFC` 的對比是 **20.47**，不是 12.5。

**根因（已查證，不是推測）**：原站 `body` 的 computed color 是
`rgba(0, 0, 0, 0.8)`（半透明）。`extract.mjs` 第 220 行：

```js
let pageInk = parseColor(c.colors.bodyColor);   // ← 保留 alpha
...
pageInk: toHex(pageInk),                         // ← 🔴 toHex 丟掉 alpha → #000000
bodyContrast: contrast(pageBg, flatten(pageInk, pageBg))   // ← ✅ 這個有 flatten
```

**同一個值，一個欄位 flatten 了、一個沒有。**
`bodyContrast` 是對的（12.5），`pageInk` 是錯的。

實算（可重跑）：

| 值 | 對 `#FCFCFC` 對比 | 說明 |
|---|---|---|
| `rgba(0,0,0,.8)` 合成後 = `#323232` | **12.50** | ✅ 畫面上真正看到的 |
| `#000000` | 20.47 | 🔴 `pageInk` 存的值，**畫面上不存在** |
| `#1B1B1B` | 16.79 | USWDS `gray-90`，`texts[]` 統計第一名（15 個元素） |

**影響**：`verify.mjs` 拿 `pageInk` 當基準比對 bundle 的文字色，
於是任何**照實做**的 bundle 都會被報「色彩偏移」——
本次 `contrast-yield` 用 `#1B1B1B` 被判 `ΔE=5.84`，
但那個 5.84 是**跟一個不存在的顏色比出來的**。

⚠ **影響範圍不只這一份**：任何 `body { color: rgba(...) }` 的站都會踩到。
這在 reset / normalize 裡是常見寫法。

**修法方向（未做，兩條）**：
1. `pageInk` 也走 `flatten(pageInk, pageBg)` 再 `toHex` —— 與 `bodyContrast` 用同一個值；
2. 🔴 或更好：**存兩個欄位**（`pageInkRaw` 與 `pageInkRendered`），
   因為「作者寫了什麼」與「使用者看到什麼」是兩個不同的事實，
   而下游（verify 比對用渲染值、DESIGN.md 記錄用原始值）需求不同。

🔴 **這條與 2026-09-25 那兩條（`effBg` 走不到 `html`、regex 解析 `oklch`）是同一個家族**：
**顏色在「被算之前」就已經錯了，而下游的每一個數字都看起來很正常。**
判準同樣是「這個形狀合理嗎」—— 一個 `bodyContrast` 與 `pageInk` 自己對不起來的
`draft.json`，就是尺壞了的形狀。

---

### 🟢 2026-09-26 FIXED：`flatten.mjs` 把註解裡的 `@import` 當成語句，吃掉真的 import

`relay-passage` 的單檔版 `verify-flatten` 只有 **5/8** ——
三個範例頁的渲染全部不一致（body 沒底色、字型掉回 PingFang TC）。

**根因（已查證）**：那份 bundle 的 `styles.css` 註解裡寫了
「⚠ 本 bundle 的 @import 不放進 layer」這句話，而 `importOrder()` 的：

```js
const own = css.replace(/@import[^;]+;/g, "").trim();
```

從**註解裡**的 `@import` 一路吃到第一個分號 ——
路上先吃掉註解的結尾符號，再吃掉第一條真的 `@import url("./tokens/colors.css");`。
於是註解沒關起來，往後把 `html{...}` 整段都吞進註解。

🔴 **這個失敗完全靜默**：同一支腳本第 130 行有個 leftover 檢查，
但它只數「還剩幾個 `@import`」—— 全被刪掉時是 0，判定通過。

> ⚠️ **只有 `verify-flatten` 的渲染比對抓得到**（它去比對原始版與單檔版
> 每個元素的 computed style）。那正是它存在的理由 ——
> 而它在流程裡不是必跑的一步，所以這個坑可能已經存在一段時間。

**修法**：抓 `@import` 前先把區塊註解換成等量空白（保留換行以免位置跑掉），
在遮罩後的文字上定位，再回到原文取值／刪除。

**回歸驗證**（不是只看它變綠）：
- relay-passage：5/8 → **8/8**
- 負向控制：把遮罩那行拿掉 → **又掉回 5/8**；還原 → 8/8
- 🔴 **全庫 35 份逐一比對新舊版輸出**：**34 份 byte-identical，
  只有 relay-passage 不同**（就是本來壞掉的那份）→ 零回歸。
  做法：`git show HEAD:scripts/flatten.mjs` 跑舊版，`diff` 兩邊輸出。

---

### 🟢 2026-09-26 FIXED：`capture.mjs` 的卡片選擇器接不住語意化命名的卡片

una.im 首頁有四張 `<a class="blog">` 文章卡（各 525×193、帶底色），
畫面上是不折不扣的卡片列表，但 `capture` 報 `cards: 0`。

**根因**：候選判準只認 class 帶 `card|panel|tile|item` 或標籤是 `article`
／自訂元素 `*-card`。`blog` 三個條件都不符 → **真元件從未進入候選**。

🔴 **這與 G-7 的 ibm 事故同形**，而且下游沒有任何一關會發現 ——
`sampleHealth` 只會說「卡片樣本 0 個」，不會說「有四張卡被漏掉了」。

**修法不是擴白名單**（下一個站會叫 post / entry / story / note / recipe，
永遠補不完，而且每次補都是事後）。改成量**結構訊號**：

```js
/* 同一個父層下有 ≥3 個同 class（或同標籤）的兄弟 = 卡片列表的形狀 */
const byGroup = groupCount.get(groupKey(el)) >= 3;
return byCls || byTag || byGroup;
```

名字白名單仍保留（單張卡片沒有兄弟可數）。上色濾網不動，
所以「看起來像卡片但沒有任何 surface」的東西仍然不會被收進來。

**驗證**：relay-passage `cards: 0 → 5`，`thirdPartyExcluded` 仍為空
（沒有把第三方東西一起放進來）。

⚠️ **尚未做的事**：沒有回頭重跑既有 58 個 capture 看這個判準會多抓到什麼。
可能有若干 bundle 的 `cards` 樣本偏少是同一個原因。
**排隊，不在本次任務範圍**（不中途換題）。

---

### 🟢 2026-09-26 FIXED：走訪 CSSOM 的「守衛」自己會丟例外，整張表靜默中止

驗 `@view-transition` 時明明 CSS 裡有，驗證器卻報 0。

**根因（依 G-11 先觀察才找到）**：

```js
if (r.styleSheet && r.styleSheet.cssRules) walk(r.styleSheet.cssRules);
//     ^^^^^^^^^^^^^^^^^^^^^^^^^^ 讀跨網域 @import 的子規則會丟 SecurityError
//     而例外是在 if 的「條件式」裡丟的 —— 守衛守不住自己
```

una.im 的 `_slug_.css` **第 0 條**就是 `@import` Google Fonts（跨網域），
於是整張表的走訪在第一條就中止，後面的 `@view-transition` 永遠掃不到。

🔴 **這是 G-128 那個修法引入的下一層坑**：
G-128 的根因是「漏了 `@import` 的子規則」，所以修法是「把子規則也走進去」——
而那個修法本身沒有考慮跨網域。

⚠️ **`audit-render.mjs:404` 早就用 `try` 包了**（`try { sub = r.styleSheet ? … }`），
但那個寫法沒有傳到後來新寫的驗證器裡 —— **G-12 的又一次**。

**正確寫法**：把「取子規則」本身包進 try，不要放在條件式裡。

```js
let sub = null;
try { sub = r.styleSheet ? r.styleSheet.cssRules : null; } catch { sub = null; }
if (sub) walk(sub);
```

**負向控制**：把守衛改回舊寫法 → `@view-transition` 報 0（① 變紅）；還原 → 6/6。

---

### 🔴 2026-09-25 OPEN：`audit-render` 的 `effBg` 走不到 `html`，底色畫在根元素時整頁誤報

抓 `transit-sequence` 時 `audit-render` 在 dark 輪報 **`lowContrast: 78`**，
**但那 78 筆全部是假陽性**。

**根因（已查證，不是推測）**：`scripts/audit-render.mjs` 的 `effBg`：

```js
const effBg = el => {
  let n = el;
  while (n && n !== document.documentElement) { ... }   // ← 走到 html 就停
  let base = [255,255,255];                            // ← 找不到就當白底
```

它**刻意排除 `documentElement`**，找不到不透明底時預設白色。
本 bundle 依原站把頁面漸層畫在 `html` 上
（`html { background: linear-gradient(to bottom, light-dark(#ffe5cb,#131312) 70px, ...) }`），
而 `body` 是透明的 → 走訪永遠到不了那一層 → **深色主題的白字被算成白底上的白字**。

🔴 **訊號很明顯但容易被忽略：那 78 筆的 `ratio` 幾乎都是 `1`。**
「整頁每個元素剛好對比 1.00」不是設計會產生的形狀，是量錯的形狀。

**實測證據**（可重跑：`node scripts/_ts-real-contrast.mjs`）：
同樣的走訪邏輯，**只把 `documentElement` 也算進去**（並解析它的漸層色標，
對每個端點都算、取最差），三個頁面 × 兩個主題共 **424 個文字元素，0 個未達標**。

負向控制（證明那支驗證器不是「永遠回 0」）：
植入一行 `color:#777` 的灰字 → 淺色 3.69、深色 3.08，**兩輪都紅**；移除後回到 0。

⚠️ **影響範圍不只這一份**：任何把頁面底色畫在 `html`（而非 `body`）的 bundle
都會踩到。這是相當常見的寫法（頁面漸層、滿版背景圖）。

**修法方向（未做，兩條都要）**：
1. `effBg` 的走訪改成包含 `documentElement`；
2. 🔴 **顏色正規化一律走 canvas，不要用 regex**
   —— 見下一條，那是同一次修這支驗證器時踩到的第二個坑。

---

### 🔴 2026-09-25 OPEN：對比計算用 regex 解析顏色，遇到 `oklch()` 會靜默算錯

修上一條時自己寫的驗證器也踩到：ui-kit 的橘色色票上，
黑字被算成 **對比 1.13**（實際應為 8.9 左右）。

**根因（已查證）**：Chrome 的 `getComputedStyle().backgroundColor`
對 `oklch()` / `oklab()` / `color(srgb ...)` / `color-mix()`
**原樣回傳，不會轉成 `rgb()`**：

```
computed backgroundColor : oklch(0.7528 0.2068 52.09)
只認 rgba?( 的 parser    : 🔴 認不得 → 回 null
→ 往上找底色 → 找到頁面深色底 → 黑字 on 近黑 → 1.13
```

**修法（已在 `_ts-real-contrast.mjs` 採用，可抄）**：
用 1×1 canvas 讓瀏覽器自己正規化，支援所有 CSS 顏色語法：

```js
_cx.fillStyle = '#000';
_cx.fillStyle = s;                 // 無效值會維持 #000
_cx.fillRect(0, 0, 1, 1);
const d = _cx.getImageData(0, 0, 1, 1).data;   // → [r, g, b, a]
```

⚠️ `audit-render.mjs` 的 `parseWithAlpha` 已經是 canvas 版（正確），
但**漸層色標的擷取**仍用 `matchAll(/rgba?\(...\)/g)` —— 抓不到 oklch 色標。
隨著 bundle 越來越多用 oklch（目前 92 處），這會越來越常見。

🔴 **這兩條的共同教訓：驗證器報出一整片失敗時，先問「這個形狀合理嗎」。**
78 筆全是 1.00、或某個顏色語法全軍覆沒，通常是尺壞了不是東西壞了。

---

### 🔴 2026-09-25 OPEN：`probe-theme.mjs` 對「無切換器的 OS 驅動雙主題」報假陰性（chriscoyier）


抓 `chriscoyier.net` 時探針報 `dualTheme: false`，**但原站確實是雙主題**。

**根因（已查證，不是推測）**：`probe-theme.mjs` 偵測「機制」時找的是
切換器留下的**痕跡** —— `prefersColorScheme` 旗標、`data-theme` 之類的屬性、
`.dark` 之類的 class、`localStorage` 鍵。這一站**四項全部是空的**：

```json
"mechanism": { "prefersColorScheme": false, "attrs": [], "classes": [], "storageKeys": [] }
```

因為它根本**沒有切換器**。雙主題完全由
`html { color-scheme: light dark }` ＋ 全站 `light-dark(a, b)` 交給作業系統決定，
使用者無從在站內切換，所以站上沒有任何可偵測的痕跡。

**實測證據**（可重跑：`node scripts/_cc-theme-verify.mjs`，
用 CDP `Emulation.setEmulatedMedia` 強制兩種 `prefers-color-scheme` 各渲染一次）：

| 欄位 | light | dark |
|---|---|---|
| `html` 背景漸層 | `rgb(255,229,203)` 起 | `rgb(19,19,18)` 起 |
| `body` 文字色 | `rgb(0,0,0)` | `rgb(255,255,255)` |
| `.cell` 底色 | `oklch(0.949994 0 none)` | `oklch(0.25 0 none)` |
| `.cell` 邊框 | `rgb(255,255,255)` | `rgb(51,51,51)` |
| 點取樣底色 | `oklch(0.949994 0 none)` | `oklch(0.25 0 none)` |

**10 個取樣欄位中 5 個不同 → 雙主題為真。**

⚠️ **這與 2026-09-19 那條（webawesome / 純 Web Components）不是同一個根因**：
那條是元素沒有 box、亮度算不出來；這條是**元素與亮度都量得到，
但「機制」欄位查的是切換器痕跡，而這一站刻意沒有切換器**。

🔴 **危險在於它報 `false` 而不是報「測不出來」** ——
一個沒查證就採信的下游，會做出一份只有單一主題的 bundle，
而且 `verify.mjs` 只驗原站主題，**不會有任何一關抓到少了一半**。

**修法方向（未做）**：`probe-theme.mjs` 在四項機制全空時，
不要直接判 `false`，改用 `Emulation.setEmulatedMedia` 實際渲染兩次比對 ——
這是唯一不依賴「站有沒有留痕跡」的判準。
成本是每站多一次渲染（約 6 秒）。

⚠️ **本次的處理**：`view-transitioned` bundle 已依實測值做出完整雙主題
（`light-dark()` 單源推導），並在 bundle README 記明探針報 false 但實際為真。

---

### 🔴 2026-09-19 OPEN：`adoptedStyleSheets` 的樣式完全抓不到（linear）

`capture.mjs` 蒐集 CSS 有兩條路：`sheet.cssRules`（同源）與
Node 端 fetch 補抓（跨域，2026-09-19 新增）。**兩條都救不了第三種情況。**

`linear.app` 的 `cssVariables` 是 0，但 `styles.css` 裡有 **730 個宣告**
（`:root, .sx-*` 的形式），所以不是 G-114 那個「不遞迴群組規則」的問題
—— 那個已經修好了，linear 仍然是 0。

**根因推測（尚未證實）**：它用 `document.adoptedStyleSheets`
（Constructable Stylesheets）。那個陣列**不在 `document.styleSheets` 裡**，
所以任何走 `document.styleSheets` 的蒐集器都看不到它，
而且它是 JS 建構出來的、沒有 `href`，Node 端 fetch 也無從下手。

⚠️ **為什麼只是「推測」**：驗證需要在頁面裡讀
`document.adoptedStyleSheets.length` 與帶 shadowRoot 元素的
`shadowRoot.adoptedStyleSheets`，本次沒做（手上任務是新主題，
依 AGENTS.md §7「不中途換題」排隊）。

**下次要做的第一步（不要跳過）**：
```js
document.adoptedStyleSheets.length
[...document.querySelectorAll('*')].filter(e => e.shadowRoot).length
```
兩個數字先量出來，再決定是不是這個原因。

**修法方向（未做）**：`cssRules` 迴圈之外，另外走一遍
`document.adoptedStyleSheets` 與所有 `shadowRoot.adoptedStyleSheets`，
它們同樣有 `cssRules` 可讀。

⚠️ **影響**：`linear` 是 `dark-tech` 分類的資產之一。它的 bundle
（`midnight-precision`）是在 `cssVariables: 0` 的情況下做出來的 ——
值不一定錯（可以從 `styles.css` 文字讀），但**當時沒有人知道那個 0 是 bug**。

---

### 🔴 2026-09-19 OPEN：`probe-theme.mjs` 對純 Web Components 站結構性無效

抓 `webawesome.com` 時探針報 `dualTheme: false`，**但原站確實有雙主題**
（`<html class="wa-dark">` 是預設、`.wa-dark` 在 CSS 出現 18 次、
有 `.color-scheme-selector` 切換器 UI、`localStorage` 鍵 `color-scheme`）。

**根因（已查證，不是推測）**：`probe-theme.mjs` 在
`file://<capture>/page.html` 的**離線快照**上執行，
而那份 HTML 有 **382 個 `wa-*` 自訂元素**。
離線頁沒有那些元件的 JS，custom element **不會 upgrade** →
底色所在的 `<wa-page>` 從未算繪 → 取樣拿到 `transparent`
→ 亮度算不出來 → 兩套主題比不出差異。

⚠️ **這次加的後援救不了它**：我加了 `elementFromPoint` 點取樣
（對「底色畫在深層 div」的站有效，例如 terminal.shop 那類），
但這一站的元素**根本沒有 box**，取樣點上沒有東西可讀。

🔴 **所以這條標 OPEN 而不是 FIXED** —— 修不動的要明說修不動，
不要留一個「看起來已經加了後援」的假象。

**修法方向（未做，兩條都有代價）**：

| 方向 | 代價 |
|---|---|
| 對這類站改用**線上頁**跑 probe-theme | 違反「離線存檔就是基準」（G-13），且原站會變 |
| capture 時把元件的 JS 也存下來一起離線化 | 要處理 module import 與 CDN 路徑改寫 |

**目前的繞法（webawesome 已用）**：深淺兩套值從**第一方 CSS 變數**
直接讀（`:where(:root), .wa-light, .wa-dark` 那組宣告），
不依賴探針結果，並在 DESIGN.md 與 bundle README 明寫探針為何測不到。

⚠️ **偵測方式**：`theme-modes.json` 的 `theme.bg` 是 `transparent`
且 `page.html` 有大量帶連字號的自訂標籤時，就是這個情況 ——
**不要當成「這個站只有單一主題」**。

---

### 🟢 2026-09-10 FIXED：`audit-render.mjs` 從不稽核「使用者第一次打開頁面」的狀態

**這是本檔記載過最典型的沉默失敗：缺陷明顯到截圖一眼就看到，工具卻回報全綠。**

`kelly-block` 的 `tokens/colors.css` 裡，`:root` 那組區塊變數預設值
誤抄成黑區塊的值（`--kb-text-color: #E2E2E2`）。
於是所有**沒有包在 `[data-scheme]` 裡**的元件 —— UI kit 的按鈕列、Tag、Field ——
在白色頁面底上變成灰白字，對比 **1.3**。

但 `audit-render.mjs` 回報 `lowContrast: none`。

**根因**：該腳本的 themeProbe 會掃出 CSS 裡所有含 light/dark 的選擇器，
然後對 `<html>` 設 `data-theme="light"`。而 `[data-theme="light"]` 那組覆蓋值是寫對的
—— **所以有 bug 的 `:root` 預設值從頭到尾沒被執行過**。

原本的 `light` / `dark` 兩輪都是「主題已被明確指定」的狀態。
而使用者第一次打開頁面時 `localStorage` 是空的、什麼屬性都沒設。
**那個最常見的狀態，反而是唯一沒被驗過的。**

**修法**：迴圈改成 `['default', 'light', 'dark']`，`default` 輪不做任何主題操作。

**⚠ 修完必須證明它會動，不能只看它變綠。**
`scripts/_kb_default_round_check.py` 會自動植入 bug → 跑 → 還原 → 再跑：

```
【植入 bug 後】ui-kit.html [default] lowContrast = 30
              ui-kit.html [light  ] lowContrast = 0   ← 原本漏報的原因
【還原後】    ui-kit.html [default] lowContrast = 0
```

全庫回歸（34 份、207 輪，含 69 個新增的 default 輪）：全綠，
沒有其他 bundle 有同型問題。統計用 `scripts/_default_round_tally.py`
（啟動先驗格式，抓不到預期標頭就 `sys.exit`，避免「讀錯欄位 → 永遠回報 0」）。

**通則**：任何「有預設值 + 有覆蓋值」的結構，稽核工具都必須**分別驗兩者**。
只驗覆蓋值等於預設值永遠沒人看 —— 而預設值正是使用者第一眼看到的東西。

---

### 🟢 2026-09-10 FIXED：`extract.mjs` 把第三方套件的 keyframes 當成設計特徵

抓 `config.figma.com` 時，extract 報告寫：

> 特徵: 原站有 22 組自訂 CSS 動畫（Toastify__trackProgress, Toastify__bounceInRight,
> …）——**可完整複製，務必寫進特徵 CSS**

那 22 組**全部**是 `react-toastify` 這個 npm 套件自帶的通知動畫，
跟 Figma 的視覺語言毫無關係。照著做就會把別人的套件程式碼
當成設計識別度抄進 bundle。

**根因**：`FRAMEWORK_KF` 只濾「名稱剛好等於 `enter`/`exit`/`spin`…」的，
帶命名空間前綴的（`Toastify__bounceIn`）一個都攔不到。

**修法**：加 `VENDOR_KF` 前綴白名單
（`Toastify__` / `swiper-` / `slick-` / `aos-` / `mui-` / `chakra-` /
`ant-` / `ReactModal__` / `nprogress` / `leaflet-` / `plyr-` / `vjs-` / `splide`）。
重跑後 figma-config 的動畫數正確歸零。

⚠ 這個清單是列舉式的，**新的套件出現時仍會漏**。
判準寫在這裡：**keyframe 名稱帶 `__` 或已知函式庫前綴的，
先假設它是第三方，回去 grep 原站 HTML 確認再決定**。

---

### 🟡 2026-09-10 WATCH：`min-height: 100dvh` 的 bundle 不能用大視窗截圖

`kelly-block` 的區塊是 `min-height: 100dvh` —— **視窗開多高，每個區塊就多高**。

用 `--window-size=1280,4400` 截 conference 範例頁時，hero 獨佔 4400px，
看起來像「版面壞掉」，實際上是量測條件不對。

**正解**：視窗維持真實比例（1280×900），用 CDP 的
`Page.captureScreenshot({ captureBeyondViewport: true })` 拍完整頁。
已封裝成 `scripts/_kb-shoot-page.mjs`。

⚠ 這會影響所有用 `100dvh` / `100vh` 的 bundle。
目前只有 kelly-block，但未來抓活動網站幾乎一定會再遇到。

---

### 🔴 2026-09-10 OPEN：`extract.mjs` 的間距基數對 rem-based 系統必然失準

拆 `yale-art` 時 draft 報「間距基數 5px，信心 0.28，尺標可能不規則」。
**現象是對的，推論的原因是錯的。**

實測尺標看起來毫無規律：

```
4.5 / 5.4 / 9 / 13.5 / 14.994 / 18 / 18.9 / 23.994 / 31.984 / 120.006
```

除以該站的根字級 18px 之後全部歸位：

```
4.5    = 0.25rem   ← 原站 --spacing: .25rem（真正的基數）
9      = 0.5rem      13.5  = 0.75rem      18 = 1rem
14.994 = 0.833rem  ← --spacing-gutter，版面骨幹
23.994 = 1.333rem    31.984 = 1.777rem    120.006 = 6.667rem
```

那些小數（14.994 / 23.994 / 31.984）是**瀏覽器把 rem 換算成 px 的浮點誤差**，
不是設計上的不規則。

**根因：** `extract.mjs` 在 px 空間找最大公因數。
rem-based 的系統換算後帶浮點尾數，GCD 會被雜訊拉低，
於是**任何 rem-based 的站都會拿到低信心分數**。

⚠ **這個 warning 的殺傷力在於它讀起來像「這個站沒有設計系統」**，
會誘導 agent 自己編一組間距尺標，而原站其實有完整的第一方變數。

**修法方向（未做）：** 先偵測根字級（`html { font-size }` 與其 media query），
把尺標除以根字級後再找 GCD；或直接優先讀 `--spacing*` 類的第一方變數。

**繞過方式（yale-art 已用）：** 去 `captures/<slug>/styles.css`
grep `--spacing`、`--text-`、`--tracking-` 等變數，用第一方定義覆蓋統計推估。

---

### 🟡 2026-09-10 WATCH：`probe-responsive` 取樣點涵蓋不到 1536px 以上的斷點

`yale-art` 的根字級有三個放大斷點（1536 / 1920 / 2400px），
**probe 一個都沒量到** —— 它固定取樣 390 / 768 / 1440，全部落在斷點之外。

probe 回報的 `effectiveBreakpoints` 只有 768 一筆，
讀起來像「這個站只有一個斷點」，但實際上它有四個。

⚠ **這不是 probe 壞了，是取樣點的涵蓋範圍問題**，
但輸出沒有任何欄位表達「1440px 以上我沒看過」——
與 G-76 同型：資料沒錯，**呈現層缺乏「我沒測到」的詞彙**。

**影響：** 大螢幕優先的站（機構網站、資訊密集版面常見）
會被系統性地漏掉一整類版面規則。

**修法方向（未做）：** 加一個 1920 取樣點；
或至少在輸出加 `sampledWidths` 欄位，讓讀的人知道涵蓋到哪裡。

**繞過方式：** 寫 DESIGN.md 前 grep 一次
`@media[^{]*min-width:\s*(1[5-9]|2[0-9])[0-9][0-9]px`，自己補。

---

### 🟠 innocent-drinks 的頁面文字色比對（2026-09-09，已查證，暫不修）

```
verify 報：原 #000000 → 重現 #212721  ΔE=10.91
```

**DESIGN.md 沒記錯。** `#212721` 在原站 CSS 出現 **286 次**
（`.txt-color-sharpieBlack .cmp-text{color:#212721}`）。

⚠️ 我一度以為它記錯，因為新舊兩版 capture 的 typography.elements
裡都找不到這個值 —— **量測沒找到不代表不存在**（G-60）。

**為什麼沒有跟 cloudscape 一起修好（兩站症狀相同，根因不同）：**

```
cloudscape        純黑沒有任何元素在用       → usedByAny=false，新規則命中，已修
innocent-drinks   純黑用在 body + li        → usedByAny=true，不觸發
                  但面積統計只有 白42/棕10/綠4，純黑進不了榜
```

**試過但否決的修法：** 把判準放寬成「body 色不在面積統計 texts 裡就換掉」。
先量影響範圍，發現會弄壞 6 站：

```
innocent-drinks → 白（按鈕白字）   gov-uk → 藍（連結色）
vue-conf-tw     → 綠（強調色）     codedex → 白
```

🔴 **面積最大不等於內文色。** 深色站的白字面積本來就大。
為了修一站而讓 6 站的基準劣化，是 G-53 / G-67 說的作弊 —— **否決**。

**候選解法「從 CSS 統計內文類選擇器的出現次數」—— 已驗證並否決。**

`scripts/_ink_rule_eval.py` 拿全庫 26 個「目前判定通過」的站當回歸對象
（它們的基準是既有共識，不是我現在訂的答案）：

```
一致 8、不一致 17、抓不到 1  ← 否決門檻是「已通過的站必須全部一致」
```

不一致的樣態：

```
kinfolk    #000000 → #FFFFFF   深色區塊的白字
monocle    #000000 → #FFFFFF   同上
linear     #F7F8F8 → #6F6E77   次要文字
cloudscape #0F141A → #C6C6CD   淺灰
```

🔴 **「CSS 出現次數最多」與「面積最大」是同一個病** ——
次要文字、反白區塊的字，宣告次數本來就多。
它只在 innocent-drinks 剛好命中，`#212721 ×21` 那個數字很有說服力，
但那是巧合不是規律。採用它＝弄壞 17 站換修好 1 站。

⚠️ **第一版評估腳本只認 hex，全庫 23/26 站回報「CSS 抓不到」。**
那不是判準不適用，是我的擷取器壞了（cloudscape 的 `color:#xxx` 是 0 次，
但 `color:var(…)` 有 942 次）。差點把「量測沒跑」讀成「判準不成立」。
修好 var()/rgb() 解析後才得到上面的數字。

**第四個判準「原站實際渲染取樣」—— 已實作並否決（2026-09-10）。**

這條是前一版條目自己提出的方向：「真正的解法可能需要原站實際渲染的
內文區塊取樣而非統計推測」。今天在 monocle/themesberg 做出了注入
`styles.css` 量真實渲染的技術，所以回頭試它。

`scripts/_ink-sample-probe.mjs` 的判準：
① 可見 `<p>`/`<li>`，字級 12–24px（排除標題與微型註記）
② 排除疊在深色區塊上的段落（反白字不是內文色）
③ 依**文字總長度**加權 —— 內文的定義就是「字最多的那一種顏色」

```
✓ cloudscape #0F141A  ✓ monocle #000000  ✓ kinfolk #000000  ✓ gov-uk #0B0C0C
✗ innocent-drinks #3D2C17   ← 目標站，而正解是 #212721
✗ vue-conf-tw    #41B983   ← Vue 綠，把強調色當內文
   linear / codedex 量不到（0 字）
```

🔴 **它連自己的目標站都沒修好。** `#3D2C17` 是深棕，那是果汁包裝的
品牌色系文案，不是內文黑 —— **「字最多的顏色」在這站命中的是行銷文案**。

⚠️ 這比前三個判準更值得記：前三個是「統計代表不了語意」，
這個已經改成量真實渲染了，**仍然失敗**，因為
「哪一段是內文」本身就不是能從渲染結果推導出來的東西 ——
它是**編輯決策**，不是視覺屬性。

**四個判準的共同結論：這一站需要的是人工聲明，不是更好的啟發式。**
與 `themeReinterpretation` / `builderChrome` / `lifecycle` 同型 ——
該由聲明解決的不要用猜的（G-76）。

**目前結論：暫不修。** 四個候選判準（body 繼承值、面積權重、CSS 次數、渲染取樣）
都無法在不弄壞其他站的前提下修好這一站。
真正的解法可能需要「原站實際渲染的內文區塊取樣」而非統計推測，
成本較高，且這一站的偏差（ΔE=10.91，兩個都是近黑）視覺影響有限。

---

---

## 🟡 WATCH

### 改設定重啟 gateway 會砍掉正在跑的夜間 job（2026-08-31）

**原因已查明，不是故障。** 重啟是 Lonck 改 Hermes 設定後的正常動作
（設定寫進檔案後，行程記憶體還是舊值，必須重啟才生效）。
但重啟會直接砍掉當下正在跑的 cron 行程 —— 夜間 job 23:00 開跑、
跑三十幾分鐘，正好是容易撞上的時段。

8/29、8/30 連續兩晚，夜間 cron（job `666e4a7f0ae4`）都做出了 bundle
（foundry-grid 23:50、wobble-orchard 23:33），但 `.last-auto-run.json`
停在 **2026-08-28**。隔天 09:35 的推播看到舊日期，判定
「連續多天沒跑或跑失敗」拒推 —— Lonck 連續三天只收到錯誤訊息。

`executions.db` 的紀錄：

```
8/29 23:00→23:02  unknown  Scheduler restarted after this execution's owner
8/30 23:00→23:34  unknown  exited before a durable terminal state
```

⚠️ 注意 `cronjob list` 顯示的 `last_status: error` **不是任務失敗**，
是 gateway 重啟。這正是 memory 裡那條「`last_status: ok` 只代表行程跑完」
的鏡像 —— 反過來，`error` 也不代表事情沒做成。**兩個方向都要驗終點。**

成果最後是靠 01:00 的 `repos_daily_sync` 撿回來 commit 的，純屬僥倖。

**真正的缺陷是交接檔的寫入時機**：狀態只在終點寫一次，
所以任何原因造成的中斷（重啟、當機、逾時）都會讓成果變成孤兒。
重啟只是觸發條件，不是根因 —— 就算這次原因無害，缺陷仍然要修。

**已做的修正（2026-08-31）：**

1. 新增 `scripts/handoff.mjs` —— 階段性、merge、原子寫入（tmp + rename）。
   每完成一步就落地一次，`stages[]` 記錄走過哪些階段。
2. 夜間 cron prompt 改成每步呼叫 `handoff.mjs stage <名稱>`。
   `--bundle` 要在目錄一建好就 set，不等內容寫完。
3. `~/.hermes/scripts/design_bundle_push.py` 學會處理 `in_progress`：
   - 有 bundle → **照推**，但標示「job 沒跑完，這是搶救出來的」
   - 沒 bundle → 報告停在哪一階段
   - `failed` 時印出**失敗前的真實階段**，不再印「死在階段：failed」這種廢話
4. 新增 `~/.hermes/scripts/design_bundle_manual_push.py` —— 手動補推積欠的
   bundle（支援 `--all` / `--since` / 指定名稱，自動分包避開 Telegram 50MB 上限）。

**操作面的建議**：要改 Hermes 設定並重啟，避開 23:00-24:00
（夜間 job 的執行窗口）。現在就算撞上也不會丟成果，但會少做半份工。

### bundle 體積不是健康指標 —— 差異來自字型語系（2026-08-31）

寫 `design_bundle_manual_push.py` 時我自己踩的：看到 18 個 bundle 裡
6 個小於 1MB（其他都 4~8MB），就訂了「< 1MB = 內容不完整」的判準，
結果**6 個健康的 bundle 全被誤報**。

查完真相：

| bundle | 體積 | woff2 數 | 原因 |
|---|---|---|---|
| marginalia | 8.0 MB | 211 | 中文字型 LXGW WenKai TC，要切 200+ subset |
| carbon-enterprise | 4.7 MB | 121 | IBM Plex Sans 多語系 |
| cli-native | 328 KB | 12 | 純拉丁等寬字型，十幾個 subset 就夠 |
| wobble-orchard | 312 KB | 8 | Fredoka + Nunito，純拉丁 |
| foundry-grid | 84 KB | 0 | 有 `.no-webfonts`，刻意用系統字體 |

**三種都是正常的。** CJK 字型的 subset 數量本來就比拉丁多一個數量級。

正確判準（與 `verify-fonts.mjs` 一致）：
**沒有 `.no-webfonts` opt-out，卻也沒有內嵌 woff2** → 字型會 404，那才叫壞。

改用這條後 18 個 bundle 零誤報。

⚠️ 通則：**用「數量級差異」推論品質前，先查差異的來源是什麼。**
這次差 50 倍看起來很像壞掉，實際上是資料本身的性質。
夜間 cron prompt 也一併加了這條，避免未來的 agent 重蹈。

### 深色主題把 accent 調亮後，拿它當按鈕底色會掉到 3.35（2026-08-27）

做 carbon-enterprise 時抓到。這是 **#16 的深色版變體**，方向剛好相反，
所以照著 #16 的結論做反而會踩到。

#16 的結論是「淺色要拆兩組（底色用／文字用），深色不用拆」。
但那是**彩色粉筆配深底**的情境。這次是**彩色底配白字**：

| | 深色模式的 accent | 當按鈕底色配白字 |
|---|---|---|
| `#4589FF`（Blue 50，為了在 `#161616` 上讀得到而調亮） | 對比 7.2 ✓ | **3.35 ✗** |
| `#0F62FE`（Blue 60，不調亮） | 對比 3.4 ✗ | 5.0 ✓ |

**同一個變數不可能同時滿足兩邊。**

**修法**：拆成 `--color-accent`（文字用，深色模式調亮）與
`--color-accent-surface`（底色用，兩套主題都維持 Blue 60）。

⚠ **通則補強（#16 的完整版）**：
> 彩色 token 一律拆「底色用 / 文字用」兩組，**深淺兩套都要拆**。
> #16 說的「深色不用拆」只在「彩色當文字」的場景成立。

**為什麼列 WATCH 不列 FIXED**：只確認 carbon-enterprise 這一份。
其他 14 份有深色主題的 bundle **還沒回頭掃過**有沒有同樣的問題。

#### 掃描進度（每掃一份就補一列）

| bundle | 結果 | 日期 |
|---|---|---|
| `carbon-enterprise` | 已修（拆 `--color-accent` / `--color-accent-surface`）| 2026-08-27 |
| `longform-editorial` | **確認踩到，已修。** 深色把紅提亮到 `#FF4444` 後當按鈕底配白字 **3.41 ✗**。拆成 `--color-primary`（文字用，深色 `#FF6B6B`）／ `--color-primary-surface`（底色用，深淺都是 `#CC0000`）／ `--color-primary-on-dark`（黑底文字用 `#FF6B6B`）| 2026-08-29 |
| `quiet-editorial` | **不適用**（無彩色 token，全站只有黑白灰＋一個極淡的 `#DBDED5` 底色）。但發現同型的**灰階**版本：`#DBDED5` 底色上的次要文字掉到 3.74，已在 `.qe-tint` 裡拆一組壓暗值 | 2026-08-29 |
| `conference-vivid` | **確認踩到，已修。** Vue 綠 `#41B983` 當按鈕底配白字 **2.47 ✗**。拆 `--color-primary-surface` `#2A8159`（白字 4.79）／`--color-accent-surface` `#C55200`。**同時踩到第三面向**：它當「文字」畫在白底上也只有 2.47，淺色需壓暗成 `#277A53`(5.26)、**深色必須明確覆蓋回亮版** `#41B983`(8.19) | 2026-08-30 |
| **其餘 12 份** | **已用 `audit-surface-contrast.mjs` 全庫掃過**，招牌症狀歸零。該支專驗「在頁面底上過關、在實際畫的底色上不過關」的組合 | 2026-08-30 |

> ✅ **掃描進度表已完成全庫 17 份。** 本條原本列 WATCH 的理由是
> 「只確認 carbon-enterprise 一份」，現在有自動化掃描器接手，
> 不再需要靠人逐份回頭掃。

> ⚠ **longform-editorial 的第三個面向**：除了「底色用 vs 文字用」，
> 還有「**亮底文字 vs 暗底文字**」。
> `#CC0000` 在白底 5.89 ✓，在 Hero 的純黑底上只有 **3.57 ✗** ——
> 所以彩色 token 實際上要拆到 **三組**，不是兩組。

> ⚠ **quiet-editorial 證明這條通則不限於「彩色」**：
> 只要**底色換了**，文字色就要跟著換。灰階系統一樣會踩。

### 容器級 `a:not(...)` 漏掉自己帶底色的連結元件（2026-08-27）

**#13 的復發，而且更難發現。**

carbon-enterprise 的 `a:not(.ce-btn):not(.ce-tile)` 特異性 0,4,0，
蓋掉了 `.ce-skip`（跳至主要內容）的白色文字 —— 變成**藍底藍字，對比 1**。

⚠ **為什麼比 #13 危險**：`.ce-skip` 平常在畫面外（`left: -9999px`），
**只有鍵盤使用者按 Tab 才看得到**。目視截圖、人工瀏覽都發現不了，
是渲染稽核逐一量對比才抓到的。

**修法**：`a:not(.ce-btn):not(.ce-tile):not(.ce-skip):not(.ce-header__brand)`

**動作前先做**：寫容器級連結規則時，先列出「所有自己帶底色或帶專屬文字色的
連結型元件」，全部放進 `:not()`。新增這類元件時要回頭補。

#### ✅ 全庫掃描結果（2026-08-30）

掃「HTML 裡實際掛在 `<a>` 上、CSS 自帶顏色、卻沒被 `:not()` 排除」的 class：
**4 份中招，全是同一個 `.ds-skip`**（conference-vivid、emerald-terminal、
marginalia、oat-punk），已補 8 處 `:not(.ds-skip)`。

⚠ **這批正是今早才補過顏色的 skip link** —— 補了顏色卻可能被容器級規則蓋掉，
兩個問題疊在一起才是完整的缺陷。

⚠ **第一版掃描器判準太寬，掃出 13 條全是誤報**：
`.ce-btn--primary` 是修飾子（元素同時帶 `.ce-btn`，已被涵蓋）、
`.ce-card` 是卡片容器不是連結。
收緊成「**實際出現在 HTML 的 `<a class>` 裡、且基底 class 未被排除**」後才是 4 份。
**寧可漏報也不要用一堆誤報淹沒真缺陷** —— 同 `audit-surface-contrast` 那條教訓。

### probe-interactive 的自動判定仍不可靠，一律人工複驗（2026-08-22）

> ⚠ **2026-08-30 補充：這條今天再次被證實有效。**
> 修完 shadow DOM 那個 fallback 後跑 5 站回歸，**總數看起來退步 1 個**，
> 但逐筆查 `looksReal` / `rejectReasons` 才發現消失的三筆全是誤報
> （無可見樣式的 Tooltip、與觸發器無關聯的既有區塊），真元件反而 +2。
> **只看總數會下錯結論 —— 這正是本條要求人工複驗的理由。**

已改善但**沒有解決**。這支腳本的輸出目前只能當「線索」，不能當結論。

**已修的三件事**：
1. 視窗外的元素直接排除（`r.bottom < 0 || r.top > innerHeight`）——
   修掉「點擊改變版面高度，下方區塊被當成新浮層」
2. 外層是無樣式定位殼時，往下找最大的有樣式後代取代（`promotedFrom`）
3. 新增 `looksReal` / `rejectReasons` / `linkedToTrigger` 欄位

**仍然不可靠**：2026-08-22 全站複驗 11 筆，自動判定 7 真 4 假，
但**人工複驗後真正可用的只有 4 筆**（gov-uk ×1、linear ×1、vercel ×2）——
自動判定放行了 3 個 transparent 空殼。

⚠ **規則：interactive.json 一律人工複驗後才寫進 DESIGN.md。**
複驗方式是開瀏覽器實際點一次，直接量 `aria-controls` 指到的元素。

複驗時的三個坑：
- **量測時機**：Linear 的面板剛點開是 `opacity: 0` 尺寸 18×18，
  要等進場動畫跑完（約 2 秒）才量得到真值
- **cookie 橫幅**：Longreads 的點擊會被它攔截，還會導向 `/?s=`。先關掉
- **hover 觸發**：Linear 的下拉要 `pointerover` 系列事件，純 `click()` 不會開

---

## 🟢 FIXED

> `organic-handdrawn` 的方法論轉向（改用合成）也收在這裡，見最後一條。

### audit-render 修好後暴露：cli-native 與 tty-code 有真實低對比（2026-09-09）

**這兩份不是我今天做壞的，是原本就有、但被壞掉的偵測器遮住的。**

`audit-render.mjs` 的前景色解析丟掉 alpha（G-16 只修了背景那一半），
於是 `rgba(26,26,26,0.45)` 被讀成不透明 `#1A1A1A` → 對比算成合格。
修正後全庫回歸比對，**128 頁中只有 8 頁數字改變，全部集中在這兩份**：

| bundle | 頁面 | 主題 | 修正前 | 修正後 |
|---|---|---|---|---|
| cli-native | home | dark | 0 | 29 |
| cli-native | home | light | 0 | 6 |
| cli-native | ui-kit | dark | 0 | 41 |
| cli-native | ui-kit | light | 0 | 6 |
| tty-code | home | dark | 0 | 11 |
| tty-code | home | light | 0 | 11 |
| tty-code | ui-kit | dark | 1 | 25 |
| tty-code | ui-kit | light | 21 | 45 |

> ✅ **其餘 120 頁數字完全沒變** —— 修正沒有波及任何其他 bundle（G-16 附帶條款）。

**已定位的根因（cli-native）：** `--color-ink-dimmer: rgba(26,26,26,0.45)`
實測對比 2.78–2.87，卻用在 `.cli-line__num`（程式碼行號）與
`.cli-breadcrumb__sep`（麵包屑分隔）上 —— 兩者都承載可讀資訊。

⚠️ 同一個檔案裡的 `--color-ink-dim: 0.62` **有註解寫著「對比 4.81，0.55 只有 3.84」**，
代表當初算過那一階；但 `dimmer` 這階沒有註解、也沒算過。
**算過一個就以為整組都安全，是這個錯誤的形狀。**

🔴 **這個偵測器至少壞了五天**（G-16 是 09-04 修的一半）。
期間所有「audit-render 通過」的 bundle，對比其實沒有被真正檢查過。

---

> ✅ **2026-09-09 結案：兩份都修完，且逐條查證過。**
>
> **cli-native 41 → 0**
> | token | 原值 | 新值 | 實算 |
> |---|---|---|---|
> | `--color-ink-dim`（深） | 0.47 | **0.60** | 4.40/4.37/4.22 → 6.50/6.33/5.98 |
> | `--color-ink-dim`（淺） | 0.62 | **0.65** | 4.80/4.59/4.41 → 5.30/5.04/4.83 |
> | `--syntax-comment`（深） | 0.35 | **0.55** | 2.92 → 5.63 |
> | `.cli-line__num` / `::placeholder` / `.foot` | dimmer | **dim** | 皆承載資訊 |
> | 麵包屑分隔符 | dimmer | 維持＋`aria-hidden` | 真裝飾，配對處理 |
>
> **tty-code 45 → 0**（逐條看過，全部是真缺陷，無誤報）
> `line-number` 2.18→4.81、`ink-muted` 3.85→5.31、`accent` 4.42→4.82、
> `syntax-comment` 深 3.73→5.84 / 淺 4.61→5.68、`keyword` 4.38→5.60、
> `variable` 3.34→4.85，ui-kit 色票白字改深字 3.00→5.56。
>
> ⚠ **三個順帶發現：**
> 1. **`ink-dim` 的淺色定義有兩處**（`[data-theme="light"]` 與
>    `:root:not([data-theme="dark"])`），只改第一處會讓「手動切 light」
>    與「跟隨系統偏好」的使用者看到不同結果。G-8 全庫 grep 才抓到。
> 2. **`audit-render` 少一條 `aria-hidden` 豁免** —— 已正確標記的裝飾
>    與真正看不清的文字混在同一份報告裡。已補，並註明
>    「標 aria-hidden 是為了讓輔助技術跳過，不是為了讓稽核閉嘴」。
> 3. **註解裡「#CC4A00 對比 4.88」是錯的**（實算 4.42），
>    當初沒算過就寫上去了。已刪除並換成實算值 —— 見 G-40。
>
> **全庫最終：130/130 頁 `lowContrast: none`。**


### extract.mjs 對 `color(display-p3 …)` 的站，回報「純中性色設計」（2026-09-09）

`piccalilli`（來源 piccalil.li）擷取後 `extract.mjs` 回報：

```
主題: unknown  底色 null / 文字 null (對比 null)
色票: 2 個，accent 候選: 無（純中性）
⚠ 色票少於 3 個，可能抓取不完整；找不到彩色 accent，這是純中性色設計
```

**全部是錯的。** 這個站有一個很亮的黃 `#fdd000` 與一個很純的紅 `#ff0000`，
`theme-modes.json` 同時就抓到了 44 個 `--color-*` 變數（含 primary/secondary）。

**根因與既有的 `audit-render.mjs` oklch 條目是同一個**：
色彩解析用正則抓數字，而本站全站使用 `color(display-p3 0.964706 0.823529 0)`。
正則取前三個數字當 RGB 0–255 → 得到 `rgb(0.96, 0.82, 0)` ≈ 純黑，
於是所有顏色被判成「中性」、底色與文字色直接變 `null`。

⚠️ **這條的方向是「把有的報成沒有」**，比報錯更危險：
它不會產生任何矛盾，`verify.mjs` 的色彩基準只會顯示 `n/a`（無法驗證），
**看起來像通過**。若照著它寫 bundle，會做出一份「純中性色」的設計系統，
而原站其實是黃黑撞色的。

**已處置（本次）：** 未改 `extract.mjs`（不在本次任務範圍，避免中途換題）。
`fluid-measure` 的所有色彩改用瀏覽器 canvas（`fillStyle` + `getImageData`）
取實際 sRGB 像素，腳本 `scripts/_pic-srgb.mjs`，
並在 DESIGN.md／README 標明 draft.json 的 `theme`／`palette` 未採用。

> ✅ **2026-09-09 已修。**
> `extract.mjs` 的 `parseColor` 補上 `color(<colorspace> r g b [/ a])`
> 分支，支援 `srgb` / `srgb-linear` / `display-p3`。
>
> ⚠ **沒有照搬 oklch 那條的 canvas 做法** —— `audit-render` 本來就在
> 瀏覽器裡跑，而 `extract.mjs` 是純 Node，開瀏覽器只為了轉色不划算。
> 改用純 JS 的 P3 → XYZ(D65) → sRGB 轉換。
>
> 🔴 **但沒有直接相信自己推的矩陣**：先用 Chrome 的 canvas 取出 6 個
> 實際樣本的真值當基準，再拿純 JS 版逐一比對，**誤差全部為 0**
> （含本條記載的黃 `#FDD000` → `[253,208,0]`）。
> 日後改動那段矩陣要重跑同樣的比對，不可憑推導。
>
> **piccalilli 結果：**
> ```
> 前  主題 unknown  底色 null / 文字 null      色票 2 個，accent 無（純中性）
> 後  主題 dark     #181617 / #EDECE4 (15.2)  色票 6 個，accent #FDD000 ✓
> ```
> 紅 `#FF4945` 也一併抓到。
>
> ⚠ 未實作的色域（rec2020、a98-rgb…）**回 null 而不是當成 sRGB 硬算** ——
> 後者會給出看似合理的錯誤顏色，null 至少會讓「抓不到色票」的警告浮現。
>
> **回歸：37 份只有 piccalilli 一份變動**（過程見 G-51：
> 第一次比對報 10 份，是因為基準拿了 8/30 的舊產物，而 extract 在 8/31 改過）。

⚠️ 附帶：`status.mjs` 會持續對 `piccalilli` 顯示
「色票少於 3 個／找不到彩色 accent／純中性色設計」三個警告，
**那是本缺陷的下游顯示，不是資料有問題**，不要據此重抓。

---

### verify.mjs：模糊比對到「原站根本沒有的標籤」時，仍當成可驗證（2026-09-06）

`umbra-ladder`（來源 material.angular.dev）驗證時報：

```
✗ 排版「h6」字級差 0%、行高差 -0.25
```

**但原站 `page.html` 裡 `h6` 出現 0 次**（`h5`、`h3` 也都是 0）。
擷取器只留了 `h1 / h2 / p / a / button / li / body` 七個標籤，
`verify.mjs` 於是把 `h6` **模糊比對到 `p`** —— 拿內文段落當標題的基準。

它沒被標成 `unverifiable`，是因為兩個條件差一點都不成立：

| 條件 | 需要 | 實際 | 結果 |
|---|---|---|---|
| `fuzzy && sizeMismatch` | 字級差 > 8% | 差 **0%**（h6 與 p 都是 16px）| 不成立 |
| `lhOnlyMismatch` | 行高差 **> 0.25** | 差**正好 -0.25** | 不成立（差一點點）|

於是它落到一般判定，因行高差 0.25 > 容差 0.15 而報錯。

> 🔴 **根因：`fuzzy` 只被當成「要放寬多少」的修飾詞，
> 沒有被當成「這個比對的基準是不是同一種東西」的判斷依據。**
> 模糊比對到**不同語意的標籤**（標題 vs 內文）時，
> 不管數字差多少，那個比對本身就沒有意義。

⚠️ **這次的方向是「把對的報成錯的」**（與 G-16 同型）：
本 bundle 的 `h6` 用 M3 規範的 `title-medium`（500 / 1rem / 1.5），
是**正確**的值。若照著它「修」成 `p` 的 400 / 1.75，
反而會讓列表與卡片標題糊進內文——而且帳面會變綠燈。

**已處置：** 未改 `verify.mjs`（不在本次任務範圍，避免中途換題），
`umbra-ladder` 的 h6 維持規範值，並在 DESIGN.md 的「已知限制」寫明原因。

> ✅ **2026-09-09 已修，但實作後發現本條原本寫的修法只對一半。**
>
> **① 語意族判定 —— 採納，且比原建議更前面一步**
> 原建議是「跨語意族時判 unverifiable」，那只擋住症狀。
> 實作時發現更根本的問題：**模糊比對本身就不該跨族**。
>
> `linear` 的 `ui-label`（13px）本該比 `button`（16px），
> 但 13 對 16 差 3px 超過 10% 門檻 → 啟動模糊比對 →
> **全域**找字級最接近的 → 被 `code`（14px，差 1px）搶走。
> ⚠ 這掩蓋了一個真差異：對 button 是 **-18.75%**（該報），
> 對 code 只有 -7.1%（落在容差內，看起來沒事）。
>
> 所以改成模糊比對**只在同語意族內找**：
> ```
> ① 同族內找最接近的                → 有意義的模糊比對
> ② 同族無候選但 MAP 指定的元素存在 → 用它做精確比對，把真差異報出來
> ③ 兩者皆無                        → crossFamily 判為無法驗證
> ```
> 修正後 linear 報出 `ui-label 字級差 -18.8%`。
>
> 🔴 **2026-09-09 當日再更正：那個 -18.8% 也是假的。**
> 原站真的有一顆 13px 的「Sign up」按鈕，`ui-label` 完全吻合 ——
> 假差異來自 `typography.elements.button` 只留一個代表值（16px）。
> 詳見下方〈互動元素的單一代表值〉條目。
> **「只在同族內找」這條規則仍然必要**（拿 code 當 ui-label
> 的基準無論如何不成立），但當時說的「兩層遮蔽都清掉了」是錯的 ——
> 實際只清掉一層，露出的是第二層假差異。
>
> **② `lhOnlyMismatch` 改 `>=` —— 實測後否決**
> 🔴 **本條原本建議的這一半是錯的。** 照做之後 `monkeytype` 一次消掉
> 4 個失敗，查下去是真差異（原站 `a`/`body` 16px/20px = 1.25，
> bundle 重現 1.5）。改成 `>=` 等於**把真缺陷藏起來**。
>
> **分界不在數字，在基準是否成立：**
> ```
> 基準不成立（跨語意族、原站無此階層）→ 無法驗證
> 基準成立、值真的不同                → 失敗，不管差多少
> ```
>
> ⚠️ **教訓：KNOWN-ISSUES 裡的「修法建議」也是推測，不是事實。**
> 「邊界值落在錯誤側是 off-by-one」聽起來很有道理，
> 但它從來沒拿實際資料驗過。實作前要先跑一次看影響哪些站。
>
> **③ 報告新增 `unverifiableReason`**
> 原本只有一個 `null`，看的人無從分辨「真的無從驗證」與「工具放棄了」。
>
> **順帶抓到同型問題：** `angular-material` 的 `code` 被配到 `button`
> （原站沒有 `<code>`），`aeon`/`ibm`/`cloudscape` 等 11 份也各有
> 跨族誤配，只是剛好沒觸發失敗條件所以沒人注意。

---

### audit-render.mjs 讀不懂 `oklch()`，對比數字全是假的（2026-09-01）

`press-block`（來源 neobrutalism.dev）是 Library 第一份大量使用 `oklch()`
的 bundle，`audit-render.mjs` 立刻報 **`lowContrast: 56`**，
其中包含「黑字對比 1.00」這種不可能的值。

**根因在解析函式**（`scripts/audit-render.mjs` 約 121 行）：

```js
const parse = s => (s.match(/[\d.]+/g) || []).slice(0,3).map(Number);
```

它假設顏色字串裡的前三個數字就是 **RGB 0–255**。
但新版 Chrome 的 `getComputedStyle` 會**原樣回傳 `oklch()`**，於是：

| 實際顏色 | 被讀成 | 後果 |
|---|---|---|
| `oklch(0 0 0)` 純黑 | `rgb(0,0,0)` | 剛好對 |
| `oklch(100% 0 0)` 純白 | `rgb(100,0,0)` | 讀成暗紅 |
| `oklch(93.46% .0304 254.32)` 淡藍 | `rgb(93.46,0.03,254.32)` | 讀成深藍紫 |

所以「白底黑字」被算成「暗紅底黑字」→ 對比 1.00。

**已用真瀏覽器 canvas 取像素獨立驗證，實際對比全部達標：**

| 組合 | 實測 |
|---|---|
| 黑字 on 頁面底 `#DCEBFE` | 17.36 ✓ |
| 黑字 on 卡片白 | 21.00 ✓ |
| 黑字 on 主色藍 `#5294FF` | 7.04 ✓ AAA |
| 深色：近白字 on 深底 | 11.37 ✓ |
| 深色：近白字 on 深卡片 | 13.21 ✓ |

> 🔴 **所以 press-block 的 56 個 lowContrast 全部是誤報**，
> 但**不能因此忽略這個欄位** —— 缺陷在工具，不在 bundle。
> 只要日後再有 bundle 用 oklch / lab / color()，同樣會被誤判，
> 而且方向是「把好的報成壞的」與「可能把壞的報成好的」兩種都有。

⚠️ **同一個坑在別的檔案裡也在**（G-12）：
`verify.mjs` 的 `parseCssColor`、`extract.mjs` 的色彩解析都要一起查。
本次 `verify.mjs` 沒出錯是因為它比對的是 DESIGN.md 的 hex token，
沒碰到原站的 oklch —— **是繞過去了，不是沒問題。**

**修法（尚未做，排隊中）：** 解析顏色不要用正則，
改成在頁面內用 canvas `fillStyle` + `getImageData` 取實際 sRGB 像素，
瀏覽器會負責所有色彩空間轉換。驗證腳本原型在
`/tmp/pb-contrast-check.cjs`（本次用它證明誤報）。

> ✅ **2026-09-04 部分處理**：同一支 `audit-render.mjs` 的 `effBg()`
> 另有一個**丟掉 alpha** 的變體缺陷（`rgba(0,0,0,0.03)` 被讀成純黑），
> 已修成「半透明層往上找底、用 `blend()` 合成」——
> 修完 `doodle-frame` 的 12 個誤報歸零，且用舊版跑 `--all` 做 diff
> 確認其餘 bundle 數字完全未變。詳見 AGENT-LESSONS G-16。
>
> ✅ **2026-09-09 結案：色彩空間那一半也修好了。**
> `parseWithAlpha` 改用 canvas `fillStyle` + `getImageData`
> （沿用 `scripts/_pic-srgb.mjs` 的原型），並**刪除**舊的正則 `parse()`。
> `rgb()/rgba()` 走快速路徑保留 alpha，其餘一律交給瀏覽器轉換。
>
> 實測 press-block：`oklch(93.46% .0304 254.32)` → `rgb(220,235,254)`、
> h2 黑字對比從假的 2.44 變成真的 17.36，**55 個假缺陷歸零**。
> ⚠ 已用 CDP 印出解出的 sRGB 值確認解析器真的在算，
> 不是全回 null 導致靜默跳過。
> 全庫回歸：130 頁只有預期中的 12 頁變動，其餘完全未變。
> 詳見 AGENT-LESSONS G-39。

⚠️ 另外 `audit-render.mjs` 的 `[dark]` 模式對本 bundle 無效：
它用 `prefers-color-scheme` 模擬，但原站（與本 bundle）
實測 `prefersColorScheme: false`，只認 `.dark` class + localStorage。
所以 light/dark 兩次量到的 `bodyBg` 完全相同 —— **深色模式其實沒被驗到。**

> 🔴 **2026-09-05 第二次出現，確認是系統性缺陷不是個案。**
> `tonal-lift`（來源 beercss.com）完全同型：原站 `<body class="dark">`，
> 機制是 class 不是 media query，`audit-render` 的 light/dark 兩輪
> 量到的 `bodyBg` 一模一樣（`rgb(253,248,253)`）——
> **它印出 `[dark] lowContrast: none` 但根本沒進深色模式。**
>
> ⚠️ 這個失敗的方向特別危險：它**不會報錯，只會給你一個綠燈**，
> 而那個綠燈的內容其實是把淺色驗了兩次。（G-10 沉默失敗同型）
>
> **繞法（已實作）**：`scripts/verify-class-dark.mjs` ——
> 直接 `document.body.classList.add('dark')`，再用 canvas
> `fillStyle`+`getImageData` 取實際 sRGB 像素算對比
> （順便繞開本條主文的正則解析問題）。
> 實測 `bodyBg` 從 `#FDF8FD` 變 `#141316`，深淺兩模式全部達 AA。
>
> ✅ **2026-09-09 已根治，且比原本設想的更複雜。**
> `audit-render.mjs` 現在**每一輪**都做三件事：
> ① `Emulation.setEmulatedMedia` ② 從 bundle 自己的 CSS 撈出主題選擇器
> ③ 套用該輪對應的 class / 屬性，並回報底色是否真的改變。
>
> 實作時踩到兩個坑，都已寫進 AGENT-LESSONS：
> - **G-46 方向性假設**：原本只在 dark 輪動手，隱含「淺色是預設」。
>   但 `press-ledger` / `fluid-measure` 照抄原站——`:root` 就是深色、
>   加 class 才變淺色，於是**這兩份的淺色模式從來沒被驗過**。
> - **G-47 沒遞迴進 `@import`**：`.pl-theme-light` 定義在被 `@import`
>   進來的 `tokens/colors.css`，只掃頂層 `cssRules` 會撈到空陣列，
>   然後靜靜地什麼都不套。
>
> **修好後立刻抓到真缺陷**：`clipboard-glass` 的深色主題只覆寫了 5 個變數，
> 中性色與按鈕色整組沒翻（`neutral-900` 純黑 on `#0D0D0D` = **1.08**）。
> 這個缺陷從 bundle 建立起就存在，一直被假綠燈蓋著。
>
> ⚠ 訊息措辭也修了：「底色沒變」有三種成因（單一主題／深色為預設／
> 機制沒觸發），其中兩種合法，原本寫成「深色模式未生效」會讓人去修沒壞的東西。

### verify.mjs 的探針頁把 body 文字色算成 accent（2026-09-09）

修好 `monkeytype` 的 DESIGN.md 排版格式後，色彩檢查浮出來：

```
✗ 色彩「頁面文字色」ΔE=25.61（完全不同）：原 #D1D0C5 → 重現 #E2B714
```

`#E2B714` 是這套系統的 **accent（黃）**，不是文字色。

> ✅ **2026-09-09 當日修完。**
>
> **根因：** `pageInk` 的 fallback 鏈是
> `colors.text || colors.ink || colors.textMuted || colors.primary`，
> 而 monkeytype 用的是 **`foreground`**（CSS 慣例寫法）——
> 三個候選都沒中，掉到 `primary`。
>
> ⚠ 該行的註解**已經記過同型事故**（longreads 被判成 `#CC0000`），
> 但當時只補了 `ink` —— **修了症狀沒修形狀**。
>
> **兩層修正：**
> ① 補上 `foreground`（全庫掃過，這是第三種寫法，只有 monkeytype 用；
>    底色那條 `background || neutral || surface` 無同樣風險）
> ② **讓 fallback 不再靜默**：拿強調色當內文色在任何設計系統裡都不成立，
>    但直接拿掉會讓缺 key 的站變成黑字白底，同樣是編造。
>    改成仍 fallback 但留訊號（探針頁 meta → 量測讀回），
>    文字色改報 `ok: null` 並寫明「請在 DESIGN.md 補上文字色 key，
>    這個數字不代表 bundle 有問題」。
>
> **兩種情況都實測：** 現況（有 foreground）色彩 2/2 排版 4/4；
> 暫時改名成 fgcolor 模擬第四種寫法 → 色彩 1/1 + 說明文字，測後已還原。
> 全庫回歸：28 份只有 monkeytype 變動（色彩失敗 1→0、無從驗證 0→1）。

---

### 色彩檢查的 `grade: n/a`（2026-09-09）

原本 9 項，當日查完 6 項、修好 6 項，**剩 3 項為同一個根因**。

> ✅ **已修（6 項）：**
> - `neobrutalism` / `piccalilli` / `supabase` 的文字色 —— `oklch()`、
>   `color(display-p3 …)` 解析不出來。根因是色彩解析在 repo 裡有
>   **三份獨立實作**，`verify.mjs` 那份只認 rgb/hex。
>   已抽成 `scripts/_color.mjs` 單一入口（11 筆測資驗過）。
> - `supabase` 的底色/文字色 —— 解析修好後浮出 ΔE=91 真值，
>   查證為 `themeReinterpretation`（刻意與原站相反的主題方向），
>   已加 front matter 聲明欄位，改判「不適用」。
> - `oatly` 的底色 —— 兩個缺陷疊加（`origBg` fallback 鏈斷在半路 +
>   漸層停駐點丟掉 alpha），均已修，現為 `#FFFFFF → #F6F5ED` ΔE=4.42。

---

### capture 抓不到頁面底色：長頁面的「25% 高度」過濾誤殺（2026-09-09）

> ✅ **當日修完並重抓驗證。**

`aeon` / `innocent-drinks` / `neobrutalism` 的 capture 完全沒找到底色
（`effectiveBackground.from: 'body(fallback)'`），verify 只能報 `grade: n/a`。

**根因：** 「候選高度 < 整頁 25% 就淘汰」誤殺 —— 那條規則是為了擋
codedex 的滿版 hero，但假設了「頁面底色元素跟頁面一樣高」。
這三站頁面 4500–6000px，底色元素只渲染首屏。

**修法（判準經五個假設實測，證偽四個，見 G-63～G-65）：**

```
① 持續性 >= 50% 且 DOM 深度 <= 5 的滿版層（實色或漸層）
② 否則 body / html 的不透明背景色
③ 否則實色層眾數
```

**重抓 13 站的實測結果：**

```
aeon              rgba(0,0,0,0) → rgb(255,255,255)   via=persistent 7/7
innocent-drinks   rgba(0,0,0,0) → rgb(255,253,241)   via=mode 3/7
neobrutalism      rgba(0,0,0,0) → oklch(1 0 0)       via=mode + ambiguous ✓
codedex（回歸）    rgb(2,6,23) 不變                    hero #157DD0 未被選中 ✓
```

**9 符合、0 不符**，13 站全部確認 `bgSampling.ran: true` 且走新規則路徑。

**同時加上的兩個可觀測欄位（G-66）：**
- `effectiveBackground.via` —— 走了規則①②③哪一條
- `colors.bgSampling.ran` —— 取樣有沒有真的執行

⚠️ 這兩個欄位是必要的：第一次驗證 snes-devlog 時**值完全正確但
新規則根本沒生效**（走舊邏輯，兩條路徑答案剛好相同）。
只看輸出值無法區分「邏輯正確」與「邏輯沒跑但預設值剛好對」。

**neobrutalism 的處理：** 該站每個 section 換底色，滿版層同票
（白 2 次、`#DCEBFE` 2 次），capture 標記 `ambiguous: true` +
`colorTotals`，verify 據此判「不適用」不計分。
🔴 同票是按**顏色**彙整而非按元素 —— 這個彙整**只影響警示旗標，
不影響回傳值**（拿它改「選哪個顏色」才是 G-53 說的作弊，G-67）。

**順帶修好：** `capture.mjs` 只認 `http` 不認 `file://`，
導致 `snes-devlog`（來源是本機檔案）從建立以來就無法用 CLI 重抓（G-68）。

---

#### 📐 判準已驗證完成（2026-09-09），實作尚未開始

**五個假設，證偽四個**（每一個都是實測，不是推論）：

| 版本 | 假設 | 結果 |
|---|---|---|
| v1 | 首屏/中段/深部三處一致 | ✗ 判定式把「量不到」當否定票，誤殺 innocent-drinks |
| v2 | 捲動取樣取眾數，看佔比 | ✗ longreads 100% 卻是 hero（分母只有 1） |
| v3 | DOM 深度最淺者 | ✗ 10 站錯 2（見 G-65：單獨用錯，當資格條件對） |
| v4 | body/html 不透明底優先 | ✗ css-glass 證偽（body 白，真底是滿版漸層） |
| v5 | 滿版層的跨捲動持續性 | ✗ 單獨用不成立（kinfolk 的 7/7 是圖片容器） |

**成立的是三層組合（9/10）：**

```
① 持續性 >= 50% 且 DOM 深度 <= 5 的滿版層（實色或漸層）
② 否則 body / html 的不透明背景色
③ 否則實色層的眾數（最後手段）
```

各層負責的頁面結構不同，這是它成立的原因：

```
①  aeon 7/7 d=4 · css-glass 7/7 漸層 · terminal-shop 7/7 d=2
    kinfolk 6/7 d=4（d=16 的圖片容器被深度上限排除）· monocle 5/7 d=2
②  codedex #020617 · longreads #FFFFFF · snes-devlog #16102B
③  innocent-drinks 3/7
```

⚠️ **參數不敏感**：持續性 50–60%、深度上限 5–10 都是 9/10，
不是硬湊出來的邊界。

**唯一不過的是 `neobrutalism`，且刻意不硬湊：**

```
2/7 d=4  section.inset-0     #FFFFFF   ← 規則產出
1/7 d=3  main.relative       #DCEBFE   ← DESIGN.md 記的
1/7 d=4  section.border-b-4  #DCEBFE
```

`#DCEBFE` 合計 2 次，與 `#FFFFFF` 同票 —— **這站真的是每個 section
換底色，沒有單一頁面底色。**

🔴 可以把「同色不同元素」合併計數讓它變 3/7 勝出，但那是
**為了讓這站過而加的規則**，不是從結構推出來的（G-53 同型）。
正確處理：規則照常產出，另外在報告標明
「無主導底色，前兩名同票」交人判斷 —— 與 `themeReinterpretation`
同樣屬於「該由聲明解決的，不要用啟發式猜」。

**實作前必須知道的成本：** `capture.mjs` 是全庫 34 份 capture 的
共用入口，改完必須**重抓才能驗證**，且重抓要連外網。
前五版都只是「量」，實作是第一次動到會改變產出的程式。

**工具：**
- `scripts/_bg-diag.mjs` —— 印出候選落在哪一關過濾
- `scripts/_bg-persist-probe.mjs` —— 十站 × 7 捲動位置，存 `/tmp/bg-persist.json`
- `scripts/_bg_rule_eval.py` —— 離線掃參數空間評估判準（毫秒級）

---

### monocle 的 body 字級差 12.5%（2026-09-09）

> ✅ **當日修完，且查證為假差異 —— DESIGN.md 沒記錯。**
>
> ```
> bundle body 18px   原站 <body> 16px   原站 <p> 18px  ← 吻合 p
> ```
>
> `<body>` 的字級常只是「大家繼承的根值」，真正的段落字級在 `<p>`。
> **哪一個代表「內文」因站而異：**
>
> ```
> linear   body 16 / p 24（導言大字）  ← body 才對
> kinfolk  body 20 / p 15             ← 反過來
> monocle  body 16 / p 18
> oatly    body 16 / 無 p
> ```
>
> **修法：** `body` token 改為在 body 語意族（p/li/blockquote…）
> 內找最接近的，並在報告寫明 `bodyTierNote`（族內全貌 + 選了誰）。
> 🔴 只放行 `body` 這一個 token —— `body-sm`/`body-lg` 維持 NO_FUZZY。
> **負向測試：** monocle 改 40px → 報 122.2%，檢查沒失效。
> **回歸：** linear / supabase 維持比對 `body` 未被改動（無全域放寬）。

---

### 五站的排版檢查從來沒執行過（2026-09-09）

追 monocle 時翻出的，**比 monocle 那條嚴重得多**。

`codedex` / `innocent-drinks` / `kinfolk` / `longreads` / `oatly`
的 `probe.html` 裡 `[data-typo]` 規則數 = **0**，排版檢查跑 0 項，
報告印「排版：n/a」。

> ✅ **當日修完。**
>
> **根因：** 這 5 份 DESIGN.md 用 YAML 行內流式寫法
> `body: { size: "16px", lineHeight: "1.4", weight: 400 }`，
> 而 `parseFrontMatter`（手寫簡化解析器）把整段 `{...}` 當成
> **字串值**存起來 → 下游 `typeof t !== 'object'` 整個跳過
> → 探針頁一個節點都不產生。
>
> 🔴 **5 站 × 7 行 = 35 個排版階層從來沒被驗證過，且每次都印綠燈。**
>
> ⚠ **比「算錯」更難發現**：算錯至少有個可疑數字，
>   這種是連數字都沒有，而「沒有數字」在報告裡長得跟「沒有問題」一樣。
>   `n/a` 尤其危險 —— 它同時可以表示「不適用」與「工具壞了」。
>
> **修法：** `parseFrontMatter` 正式支援行內流式寫法
> （引號感知的切分，值裡有逗號如 font stack 也不會壞；
> 解析不出合法 key: value 才退回字串，不生半殘物件）。
>
> **驗證：** 全庫排版檢查項目 **169 → 204**（+35），0 項的站歸零。

### vercel.com 已改版為深色（2026-09-09）

> ✅ **當日處理完成 —— 依收藏策略 B 還原 capture，不動 bundle。**

重抓時發現原站換了配色方向（capture 才 11 天）：

```
8/29 capture   colorScheme: light   body rgb(250, 250, 250)
9/09 原站現況   colorScheme: dark    body rgb(0, 0, 0)
```

我當天為了驗證底色修正而重抓，**把基準靜默換成了深色版** →
verify 報兩項 ΔE 破百的失敗。

🔴 **那兩項失敗不是 bundle 的問題，是我換了尺。**
DESIGN.md 與 bundle 都是依 8/29 淺色版做的。

**處理：** 從 git 取回 8/29 的四個檔案（computed/meta/page/styles），
補上 `frozen: true`，note 記下緣由 → **色彩 2/2、排版 4/4 全過**。

**原站深色版的現況**（`--dry-run` 實測，未寫檔）：
`effectiveBackground: rgb(0,0,0) via=bodyOpaque`。
若日後想收深色版，開新 slug（例如 `vercel-dark`），
不要覆蓋這份 —— 那是另一套設計。

---

---

### 對比不達標普查：4 個 bundle 共 162 處（2026-08-29，修好 audit-render 後首次全庫掃出）

**狀態：✅ 已修（2026-08-30 09:52）。全庫低對比 167 → 0。**

不是「重新校一套色階」那麼大 —— 拆開看是**少數幾個 token 的群聚**：

| bundle | 根因 | 修法 |
|---|---|---|
| `conference-vivid` | `--color-ink-dim` 淺色 `#C9C9C9`（白底 1.66）、深色 `#6A6A7A`（3.82） | 取**較嚴格的次級底色**定值：`#6E6E6E`(4.51) / `#9295A8`(5.87) |
| `conference-vivid` | Vue 綠 `#41B983` 當**文字**在白底上 2.47（24 處） | 淺色壓暗成 `#277A53`(5.26)，**深色明確覆蓋回亮版** `#41B983`(8.19) |
| `sfc-console` | `--color-syntax-comment` `#8B82A8` 畫在 code 底 `#2A2140` 上 4.21 | `#9790B4`(5.01)。**挑色要用 code block 的底，不是頁面底** |

> **通則：一個 token 若被用在多種底色上，要用最嚴格的那個底色定值。**
> `--color-ink-dim` 同時出現在 `#FFFFFF` 與 `#F1F1F1` 上，只用白底算會漏。

#### ⚠ 修的過程踩到兩個坑

**① 修完淺色，深色從 0 變成 24 —— 把問題搬到另一邊。**
`--color-primary` 只在 `:root` 定義、深色沿用。壓暗給淺色用之後，
深色也跟著變暗（`#277A53` 在 `#020517` 上只有 3.85）。
**必須在深色區塊明確覆蓋回亮版**，這正是本檔通則「彩色 token 要拆三組」的實例。

**② 用正則插入 CSS 宣告時插進了多行註解中間**，把後面的宣告全吞掉，
於是深色覆蓋看似寫了卻沒生效。**改完一定要回頭讀那段檔案，不能只看取代次數。**

#### 順手修好 `audit-render` 的一個盲點

`effBg()` 只看 `backgroundColor`，完全忽略 `background-image`。
`conference-vivid` 的 `.cv-btn--ticket` 是**漸層底**（紫→黑→綠）配白字，
稽核器往上找到繼承的白底，算出「白字白底、對比 1.0」的假缺陷。
已改為遇到 `background-image` 就回傳 null 並跳過該節點 ——
**漸層底無法用單一顏色代表，寧可不驗也不要給假數字。**

---

（以下為原始記錄）

**這是 #9「emerald-terminal 淺色對比」那條通則的全庫版本。**

修好 `audit-render.mjs` 的五個沉默失敗後，第一次跑出可信的全庫報告，
立刻掃出**舊版看不到**的問題（舊版只驗 `home.html` 一頁，且常靜默驗到錯誤頁）：

| bundle | 頁面 | 處數 |
|---|---|---|
| **conference-vivid** | home light 46 / home dark 17 / ui-kit light 40 / ui-kit dark 16 | **119** |
| **sfc-console** | article light 20 / article dark 7 / home light 4 / home dark 10 / ui-kit light 5 / ui-kit dark 5 | **51** |
| carbon-enterprise | ui-kit light | 1 |
| oat-punk | ui-kit dark | 1 |

`conference-vivid` 與 `sfc-console` 是**深淺兩套主題都不達標**，
不是單一 token 漏改，比較像整套色階就沒有按 AA 校過 —— 要逐一量測，不能只改一個值。

⚠ `sfc-console` 的 `article.html` **在舊版稽核器下從來沒被驗過**（#4 頁面清單寫死），
它單頁就佔 27 處。這正是 #4 的實際代價。

#### 已修的同型案例（可照抄的修法）

`foundry-grid` 淺色 8 個導覽連結對比 3.36 —— 根因是 `--color-link` 用了原站實測的
`#8C8C8C`，但同一份 `tokens/colors.css` 上方就寫著契約：
「保留原站值供對照，**但元件預設用達標的那個**」。
按鈕遵守了（改用 `#767676`），**唯獨連結漏改**。改 token 一處即修好，四頁全綠。

> **通則：bundle 自己寫下的契約要當成可驗證的規格，不是註解。**
> 契約與實作的落差，稽核器抓得到 —— 前提是稽核器本身沒壞。

---

### `audit-render.mjs` 有兩個沉默失敗，會產出「全綠但什麼都沒驗」的報告（2026-08-29 全庫重建收尾時發現）

**狀態：✅ 已修並驗證（2026-08-29 23:30）。五個問題一次修完，見下方「修法」全部落地。**

修完後的驗證：
- `node scripts/audit-render.mjs 不存在的東西` → exit 1 並列出可用清單（原本靜默全綠）
- 從**專案根目錄**跑 `node scripts/audit-render.mjs brutalist-raw` → 正常（原本必失敗）
- `--all` 不再被當成 bundle 名稱
- 依本檔指定的判準複驗：跨 bundle 比對 `bodyFont` → **9 種不同字體堆疊**，確認是真實頁面
- 失敗時 exit 1 並印「這份報告不完整」，不再靜靜全綠

⚠ 修的過程中自己踩到一個：`--port` 未給時 `indexOf` 回 -1，
`i !== portArg+1` 變成 `i !== 0`，**把第一個 bundle 名稱吃掉**。
是因為測了真實路徑（而不是只測錯誤路徑）才發現 —— 已修並加註解。

#### 症狀

拿到一份看起來完全正常的報告，四個檢查項目全部 `none`：

```
=== examples/ui-kit.html [light] ===
  dirty: none
  edgeBleed: none
  radii: {"0px":20}
  sample: {"bodyFont":"system-ui, \"PingFang TC\", \"Heiti TC\", sans-serif","bodyBg":"rgb(255, 255, 255)"}
  lowContrast: none
```

**這是 Chrome 錯誤頁的指紋，不是乾淨的 bundle。**
`radii` 只有一種值、`bodyFont` 是系統預設堆疊、`bodyBg` 純白/純深灰 —— 頁面上真的什麼都沒有。

#### 兩個獨立的根因

**① 不驗參數是否為真實 bundle（第 41-42 行）**

```js
const bundle = process.argv[2];
if (!bundle) { console.error('用法：node audit-render.mjs <bundle>'); process.exit(1); }
```

只檢查「有沒有給參數」，沒檢查「那個 bundle 存不存在」。
`--all` 會被當成 bundle 名稱去開 `bundles/--all/examples/ui-kit.html`。
而 `--all` 是本專案其他腳本（`check-bundles` / `verify-fonts` / `audit-fonts` / `probe-*`）
**普遍支援的旗標**，順手加上去非常自然 —— 我這次就這樣做了。

**② 路徑寫死相對 `..`，只能從 `scripts/` 底下執行（第 166 行）**

```js
const file = path.resolve('..', 'bundles', bundle, page);
```

從專案根目錄跑 `node scripts/audit-render.mjs aurora-glass`，
解析出的是 `~/AIAgent/bundles/aurora-glass/...`（少一層），檔案不存在 → 又是錯誤頁。
**專案裡其他腳本都可以從根目錄跑，只有這支不行，而且它不會抗議。**

#### 為什麼危險

兩個根因**產生一模一樣的輸出**，而那份輸出與「一個完美無瑕的 bundle」
在畫面上無法區分。我第一次排查時只找到根因 ①，
以為換成 shell 迴圈就解決了 —— 迴圈跑完 16 份仍然全是錯誤頁，
**是因為「16 份的 bodyFont 完全相同」才發現還有第二個根因**。

> 🔴 **這是 G-10「沉默覆蓋」的同型第二例。**
> 上次是 capture 對 Chrome 錯誤頁回報成功並覆蓋好資料；
> 這次是 audit 對不存在的路徑回報「全部乾淨」。
> **「程式沒有 crash」不等於「做對了事」。**

#### 怎麼辨認自己中招了

**跨 bundle 比對 `bodyFont` 與 `radii`。**
16 份風格迥異的 bundle 不可能有相同的字體堆疊與單一圓角值。
一旦所有 bundle 的 `sample` 完全相同 → 一定是錯誤頁。

#### 正確跑法（已驗證）

```bash
cd ~/AIAgent/design-library/scripts        # ⚠ 必須在 scripts/ 底下
for b in $(ls ../bundles); do
  echo "### $b"; node audit-render.mjs $b
  pkill -f "remote-debugging-port=9411"; sleep 2   # 見下方 port 問題
done
```

⚠ **附帶第三個問題：port 9411 寫死。** 前一次跑剩的 Chrome 沒收乾淨時，
下一次的 CDP 連線會接到**舊的那個瀏覽器**，量到上一份的畫面。
每輪之間要 `pkill`。

#### 修法（未做）

1. 開檔前確認 `bundles/<name>/` 存在，不存在就 `exit(1)` 並列出可用清單
2. 路徑用 `fileURLToPath(import.meta.url)` 推 ROOT，不要靠 cwd
3. 支援 `--all` 迭代（與其他腳本一致）
4. 導航後檢查是否為錯誤頁（元素數過少 / URL 為 `chrome-error://`）就中止
5. port 改成隨機或可用 `--port` 指定

---

### `audit-fonts.mjs` 對「刻意零載入」的 bundle 補錯方向（2026-08-29，重建 brutalist-raw 時發現）

**狀態：✅ 已修（2026-08-29 23:48）。實作本檔建議的 `.no-webfonts` opt-out。**

修法：bundle 根目錄放 `.no-webfonts` 就跳過補檔，並反過來檢查有沒有人偷塞 web font ——
讓「零載入」這個特性真的有東西在守它。

**決定性驗證**：實際跑 `--fix`（就是夜間 cron 會做的事），
brutalist-raw 維持 88K / 0 個字型檔。

🔴 驗證時發現**同一個 bug 正在對 `foundry-grid` 重演，而且更嚴重**：
`--fix` 下載 112 個 Inter woff2（4.4MB），並把原站實測的
`"Helvetica Neue", Helvetica, Arial` 堆疊整段改寫成 `'Inter'` 開頭 ——
**那是改掉原站資料，不只是多幾個檔案。** 已還原並一併加上標記。

#### 事實

`brutalist-raw` 的核心特性是「系統字體、零載入」——
README 的對照表明文寫著「下載 web font → **系統字體，零載入**」。

但 bundle 裡實際內嵌了 **105 個 woff2、4.2MB 的 Noto Sans TC**。
**README 說的和 bundle 做的完全相反，而且沒有任何一關驗得出來。**

#### 根因：#1 的修復邏輯套到了不該套的 bundle 上

`tokens/fonts.css` 的變數寫成 `'Noto Sans TC', system-ui, sans-serif`，
`audit-fonts.mjs` 偵測到「變數列了具名字型卻沒有實體檔案」
（正是 KNOWN-ISSUES #1 的 B 類問題），於是把字型下載下來補齊。

**它忠實執行了 #1 規定的事，但對這份 bundle 而言方向是反的。**

⚠ 諷刺的是 **#1 自己就寫了正解**：
> `system-ui` / `ui-serif` / `ui-monospace` 這些泛型名稱，在各平台本來就會
> 解析到正確的系統字體……所以再列 `PingFang TC` 是多餘的，**拿掉沒有任何視覺損失**。

#1 提供了「補檔案」與「拿掉具名字型」兩種修法，
自動化只挑了前者，因為它**不知道哪些 bundle 是刻意不要品牌字型的**。

#### 已處理

刪掉 `assets/fonts/`，變數改成原站實測值
`Helvetica, "Helvetica Neue", Arial, system-ui, sans-serif`。
**bundle 從 4.2MB 縮到 68KB**，`verify-fonts` 仍通過。

#### 未解：下次自動產出會把它補回來

`audit-fonts.mjs` 無法分辨這兩件事：

| | 應該補檔案 | 應該拿掉具名字型 |
|---|---|---|
| 情境 | bundle 真的需要品牌字型 | bundle **刻意**只用系統字體 |
| 例子 | `geist-precision`、`sfc-console` | **`brutalist-raw`**、`terminal-shop`(?) |

建議加一個 opt-out 標記（bundle 根目錄放 `.no-webfonts`，
或 `fonts.css` 開頭放一行 `/* @no-webfonts */`），讓稽核器跳過。

⚠ **同時要看懂 `verify-fonts.mjs` 對這類 bundle 的輸出**：
它會報 `⚠ document.fonts 沒有任何已載入字型（可能全用系統字體）`，
但總結仍是「全部通過」。
**對零載入 bundle 而言這個警告才是正確結果** ——
不要為了消掉這行警告去補字型，那正是這次事故的成因。

#### 更普遍的一條

> **當 bundle 的 README 描述了一個「特性」，那個特性應該要有東西在守它。**
> 這次「零載入」只寫在散文裡，沒有任何檢查在保護它，
> 所以自動化把它破壞掉時，三關驗證全部沉默。

---

### `audit-render.mjs` 對**不存在的範例頁**回報「通過」（2026-08-29）

**狀態：✅ 已修（2026-08-29 23:30）。導航後檢查 `chrome-error://` 與元素數 <20，命中就 exit 1。**

**狀態：已確認，未修（重建任務限制不得改 `scripts/`）。**

> ⚠ 這條與下一條「必須從 `scripts/` 執行」是**同一個根因的兩個入口**：
> 導到錯誤頁後腳本照樣往下量。下一條講的是**目錄跑錯**，
> 這一條講的是**目錄跑對了、檔名卻不存在**。兩個都要修。

#### 事實

`scripts/audit-render.mjs` 第 43 行寫死頁面清單：

```js
const pages = ['examples/ui-kit.html', 'examples/home.html'];
```

但 `bundles/soft-relief/` 的第二個範例頁叫 **`dashboard.html`**，
根本沒有 `home.html`。**即使 cwd 正確**，這一頁也永遠導到錯誤頁，
而錯誤頁上沒有任何文字節點會低對比，於是印出 `lowContrast: none`。

招牌症狀與下一條完全相同（`radii: {"0px":20}`、白底、系統字型），
差別在於**另外那個頁面是正常的**，所以只有一半的輸出是假的 ——
比整份都假更容易被忽略。

#### 影響範圍

**任何第二個範例頁不叫 `home.html` 的 bundle，那一頁從來沒被稽核過。**
`soft-relief` 確定中招。其餘 15 份的 `examples/` 檔名尚未清查。

#### 繞過方式（本次重建採用）

```bash
sed 's#examples/home.html#examples/dashboard.html#' scripts/audit-render.mjs > /tmp/audit-dash.mjs
cd scripts && node /tmp/audit-dash.mjs soft-relief
```

實測結果：dashboard 深淺兩套主題低對比各 0 筆（真的量到了）。

#### 建議修法

**頁面清單改成掃 `bundles/<slug>/examples/*.html`，不要寫死檔名。**
配合下一條的「元素數過低就 exit 1」，兩個入口一起堵住。

---

### `audit-render.mjs` 必須從 `scripts/` 目錄執行，否則靜默驗過空頁（2026-08-29）

**狀態：✅ 已修（2026-08-29 23:30）。改用 `fileURLToPath(import.meta.url)` 推 ROOT，任何目錄都能跑。**

**狀態：未修（不得改 `scripts/`，僅記錄）。**

`REBUILD-BRIEF.md` 的交付前檢查寫：

```bash
cd ~/AIAgent/design-library
node scripts/audit-render.mjs <bundle>
```

**但腳本第 166 行是 `path.resolve('..', 'bundles', bundle, page)`** ——
它假設 cwd 是 `scripts/`。從 repo 根目錄跑的話解析到
`~/AIAgent/bundles/...`（不存在），Chrome 開到錯誤頁，
**腳本照樣印出 `dirty: none / lowContrast: none` 並 exit 0。**

#### 招牌症狀（看到這三個就是跑錯目錄了）

```
radii: {"0px":20}                       ← 只有 20 個元素，而且全是 0 圓角
bodyFont: system-ui, "PingFang TC"…     ← bundle 的字型完全沒生效
bodyBg: rgb(255,255,255) / rgb(32,33,36) ← Chrome 錯誤頁的預設底色
```

正確跑法（`cd scripts` 之後）在 emerald-terminal 上得到
`radii: {"0px":120,"6px":26,"4px":9,…}`、`bodyFont: Inter, "Noto Sans TC"…`，
**並且抓出 2 個真的低對比 bug**（見下一條）。

> 🔴 **這是 G-10「沉默覆蓋」的同型：程式沒有 crash ≠ 做對了事。**
> 更糟的是它偽裝成「全綠」，正是 G-6 明確警告過的那種假保證 ——
> 而 `audit-render` 本來就是為了補 `check-bundles` 的洞而存在的。

#### 該怎麼修（給有權改 scripts/ 的人）

- `path.resolve(__dirname, '..', 'bundles', bundle, page)`，不要吃 cwd
- 導頁後檢查 `document.querySelectorAll('*').length`，
  低於某個門檻（例如 60，跟 `capture.mjs` 的 G-10 防護同一個數字）
  就**報錯並 exit 1**，不要印 `none` 然後 exit 0
- 順手把 `REBUILD-BRIEF.md` 的指令改成 `cd scripts && node audit-render.mjs`

**影響範圍**：任何照 `REBUILD-BRIEF.md` 跑過這關的 bundle，
它們的 audit-render「全綠」都不可信，**需要重跑一次**。
本次已確認 emerald-terminal 與 midnight-precision 兩份用正確方式跑過。

---

### `audit-render.mjs` 的頁面清單寫死 `home.html`，第二個範例頁一半的 bundle 從沒被稽核（2026-08-29）

**狀態：✅ 已修（2026-08-29 23:30）。改成逐 bundle 掃 `examples/*.html`。
代價已現形：`sfc-console/article.html`、`quiet-editorial` 第三頁從沒被驗過，一驗就抓到 27 處對比問題。**

**狀態：未修（不得改 `scripts/`，僅記錄）。與上一條是兩個獨立的 bug，
即使 cwd 正確，這一條照樣讓稽核跑到空頁。**

第 43 行：

```js
const pages = ['examples/ui-kit.html', 'examples/home.html'];
```

**但不是每份 bundle 的第二頁都叫 `home.html`：**

| bundle | 實際第二頁 |
|---|---|
| `quiet-editorial` | `magazine.html`（本次另新增 `product.html`）|
| `longform-editorial` | `article.html` |
| `brutalist-raw` | `article.html` |
| `gds-civic` | `service-page.html` |
| `sfc-console` | `article.html` + `home.html` |

檔案不存在 → Chrome 開錯誤頁 → 稽核照樣印
`dirty: none / lowContrast: none / edgeBleed: none`。
症狀跟上一條一樣（`radii: {"0px":20}`、`bodyFont: system-ui, "PingFang TC"`），
**所以兩個 bug 會互相掩護：修好 cwd 之後 ui-kit 那頁變正常，
看起來就像整支腳本好了，但第二頁其實還在驗空頁。**

#### 該怎麼修

- `pages` 改成掃 `bundles/<slug>/examples/*.html`，不要寫死檔名
- 或導頁後檢查 `document.title` / 元素數，對不上就報錯 exit 1

#### 本次的繞法

```bash
sed 's|examples/home.html|examples/magazine.html|' scripts/audit-render.mjs > /tmp/ar.mjs
cd scripts && node /tmp/ar.mjs quiet-editorial
```

quiet-editorial 三頁（ui-kit / magazine / product）深淺共 6 次全部
`lowContrast: none`，且 `bodyFont` 都是 `"EB Garamond", ui-serif, serif`（確認真的載到了）。

---

### emerald-terminal 淺色模式的語法高亮色不到 AA（2026-08-29 已修，但通則要掃全庫）

**狀態：✅ 已修（2026-08-30 09:37）。寫了 `scripts/audit-surface-contrast.mjs` 掃全庫。**

新增靜態掃描器 `audit-surface-contrast.mjs`：讀 token 與 CSS 規則，
找「同一條規則裡 background 與 color 配在一起」且對比不足的組合，
特別標記本條的招牌症狀 —— **在頁面底上過關、在實際畫的底色上不過關**。

跟 `audit-render` 的分工：後者開真瀏覽器量「範例頁真的用到的節點」，
本支驗「宣告出來的色票組合」，抓得到範例頁沒用到、但別人一用就中的組合。

#### 掃出並修好的（全庫 17 份）

| bundle | 問題 | 修法 |
|---|---|---|
| `emerald-terminal` | `--color-ink-3` 也是 `#6E7270`，同樣畫在 `--code-bg` 上 = 4.38 | 原修復只改了 `--syntax-comment`，**同值的 `ink-3` 是漏網之魚** |
| `conference-vivid` | Vue 綠 `#41B983` 當按鈕底配白字 = **2.47**（6 處） | 依既有通則拆 `--color-primary-surface` `#2A8159`（白字 4.79）與 `--color-accent-surface` `#C55200` |
| `sfc-console` | 淺色 inline code `#F4CF6A` 畫在 `#E6D3AE` 上 = **1.02**（幾乎隱形） | 見下方兩點 |

🔴 **sfc-console 挖出兩層問題，第二層更嚴重：**
1. `--color-primary-low` `#86590A` 對比 4.15 —— **修過但沒修夠**，調到 `#7A5008`（4.80）
2. **只有 `[data-theme="light"]` 有覆蓋，沒有 `@media (prefers-color-scheme: light)`**
   → 使用者不手動切主題、讓系統決定時，套到的是深色值，**對比 1.02，而那是預設路徑**

> **通則：每一條 `[data-theme=X]` 的覆蓋，都要有對應的 `@media` 版本。**
> 只寫其中一個，另一條路徑會靜默套用另一套主題的顏色。

**成效**：`audit-render --all` 低對比 **167 → 120**（conference-vivid −30、sfc-console −17）。

#### ⚠ 寫這支掃描器時自己踩的四個坑（都已寫進程式註解）

1. **主題判定不能靠位置**：`emerald-terminal` 與 `sfc-console` 的 `:root` 都是深色，
   淺色寫在 `@media` / `[data-theme=light]` 裡。用「`:root`＝淺色」會拿 A 套的文字色
   配 B 套的底色，算出純屬虛構的對比。改用**頁面底的亮度**判定。
2. **alt 區塊只含被覆蓋的 token**，要以 base 為底疊上去，否則沒覆蓋的會整個消失。
3. **全配對會淹沒真缺陷**：第一版「每個文字色 × 每個底色」掃出 271 組，
   絕大多數是不存在的組合（`--color-ink` 根本不會畫在深色 code block 上）。
   改成只驗「同一條規則裡真的配在一起」的組合 → 18 組。**寧可漏報也不要淹沒真缺陷。**
4. **半透明色不能當不透明算**：`rgba(...,.28)` 會與底下的顏色混合，
   直接拿 RGB 算對比無意義（`marginalia` 的 `::selection` 誤報 1.19）→ 一律跳過。
   另加 WCAG 停用控制項豁免（同 `audit-render`）。

#### 尚未處理（非本條的招牌症狀）

`conference-vivid` 的 `.cv-speaker__photo` 佔位字母 `--color-ink-dim` 對比 1.47 ——
那是裝飾性佔位符不是要讀的文字，且它在頁面底上本來就偏低（1.66），
不屬於「沒回頭重算」這個問題，留給對比普查那條處理。

正確跑 `audit-render` 後抓到：

| token | 舊值 | 在 `--code-bg` `#F1F3F2` 上的對比 | 新值 | 新對比 |
|---|---|---|---|---|
| `--syntax-func` | `#B05A16` | **4.36** ✗ | `#9A4E13` | 5.43 ✓ |
| `--syntax-comment` | `#6E7270` | **4.38** ✗ | `#5F6361` | 5.47 ✓ |

**根因**：這兩個色是**在頁面底 `#FDFDFD` 上**挑的（在那裡是 5.94 / 5.48，過關），
但它們實際被畫在**比頁面暗一階的 code block 底 `#F1F3F2`** 上。
`--code-bg` 這個 token 是 FIXED #12 為了修「白底白 code」而新增的 ——
**新增了底色 token，卻沒有回頭重算畫在它上面的所有文字色。**

> 🔴 **通則：新增／變更任何底色 token 之後，
> 要重算所有會出現在該底色上的文字色，不能沿用原本在頁面底上算的值。**
> 差距不大（4.36 vs 4.5）所以目視完全看不出來，只有逐字量對比會抓到。

**待辦**：其餘 14 份有 `--code-bg` 或類似「比頁面暗一階」底色的 bundle
還沒回頭掃過同一個問題。

---

### DESIGN.md 用 ```css 包「值的清單」會靜默吃掉下一條規則（2026-08-29）

**狀態：✅ 已修（2026-08-29 23:52）。全庫掃描並批次改為 ```text。**

全庫掃描判準：` ```css ` 區塊內**沒有任何 `{`** 但有 `prop: value` 頂層裸宣告。
掃出 **24 處 / 14 個 DESIGN.md**（不只 linear），已全數改為 ` ```text ` 並在檔內留說明。

⚠ 第一版判準（只看有沒有 `{`）太寬，會把純註解區塊也算進去 —— 收緊後才是 24 處。

`verify.mjs` 會把 DESIGN.md 裡**所有** ` ```css ` 區塊接起來注入探針頁。
`systems/linear/DESIGN.md` 有兩個 ` ```css ` 區塊裝的是**值的清單**，不是合法規則：

```
inset 0 0 0 1px #23252A;              /* 陰影段 */
0 0 0 1px rgba(0, 0, 0, 0.2);
…
transition: color .1s ease;           /* 動態規則段 */
transition: filter, transform .16s …;
```

CSS 剖析器碰到頂層的裸宣告時，**會把它後面的整條規則當成 prelude 一起吞掉** ——
於是 `.mp-card` 那條規則整條失效，`verify.mjs` 報
「特徵 CSS『漸層』有寫但在探針頁沒生效」。

#### 為什麼難發現

- **只有 `verify.mjs` 看得到**，因為只有它會把 DESIGN.md 的 CSS 拼起來執行
- bundle 端的 `components.css` 完全正常 —— 錯的是**上游文件的排版**
- 報錯訊息說「選擇器可能對不上」，會把人引導到錯誤的方向
  （選擇器其實沒問題，是它**前面**的區塊把它吃掉了）

#### 修法

值的清單改用 ` ```text `，不要用 ` ```css `。兩處都已改並留了原地註解。

#### 待辦

**其餘 14 份 `systems/*/DESIGN.md` 還沒掃過**同型問題。
檢查方式：跑 `node scripts/verify.mjs <slug>`，
看特徵 CSS 有沒有「有寫但沒生效」。

> 🔴 **工具的錯誤訊息要看懂，不要照字面修。**
> 它說「選擇器對不上」，真正的原因在上一個區塊的語法。

---

### `.ds-skip` 未聚焦狀態沒設顏色 —— `.ce-skip` 那條 WATCH 的復發（2026-08-29）

**狀態：✅ 已修（2026-08-29 23:52）。全庫掃描補齊。**

掃出另外 **7 份** bundle 有同樣問題（geist-precision、oat-punk、marginalia、
conference-vivid、sfc-console、brutalist-raw、emerald-terminal），已全數補上
`color: var(--color-ink)` 與 `background: var(--color-bg)`。

⚠ 動手前先確認七份的 token 命名是否一致 —— 自動推測曾誤判出
`--color-sage-ink`、`--color-tag-ink`、`--motion-bg` 等不存在或不對的名稱。
實際查證後七份都有 `--color-ink` / `--color-bg`，且 `body` 就是用它們。

```css
.ds-skip { position: absolute; left: -9999px; }   /* ✗ 沒有 color */
.ds-skip:focus { background: var(--color-primary); color: var(--color-on-primary); }
```

**未聚焦時它是瀏覽器預設的連結藍 `#0000EE`，在近黑底上對比 2.12。**

跟 WATCH 區那條 `.ce-skip`（藍底藍字對比 1）是**同一個坑的不同形狀**：
那次是被容器級 `a:not()` 蓋掉，這次是**根本沒設**。
共同點是元素平常在 `left: -9999px`，
**目視截圖與人工瀏覽都看不到**，只有 `audit-render` 逐節點量對比才抓得到。

**修法**：未聚焦狀態也設 `color: var(--color-ink)` 與 `background: var(--color-bg)`。

> **通則：任何「平常在畫面外」的元件，未聚焦／未啟用狀態也要把顏色設好。**

**待辦**：其餘 14 份 bundle 的 skip link 還沒回頭掃。

---

### 擷取器把 Linear 的第一方元件當成第三方排除（2026-08-29）

**狀態：✅ 已修（2026-08-30 10:05）。實作本節「建議修法」的 CSS Modules 雜湊判定。**

`capture.mjs` 新增 `looksFirstParty()`：**元素自己帶建置工具產生的雜湊 class
就視為第一方**，不受 `THIRD_PARTY_SEL` 的字串比對影響。

| 格式 | 例子 | 來源 |
|---|---|---|
| `[hash]_[name]` | `qM9FAa_chatInput` | Linear / Next.js CSS Modules |
| `[name]__[hash]` | `chatBox__2fXq1`、`Nav_wrapper__3xK9a` | CSS Modules 變體 |
| `sc-[hash]` | `sc-bdVaJa` | styled-components |

**驗證（實際重抓 linear，非只跑單元判斷）**：
`thirdPartyExcluded` **3 → 0**，按鈕 4／卡片 10 不變，
`check-bundles` 與 `audit-render` 對 midnight-precision 皆通過。

#### ⚠ 兩個踩到的坑

**① `zendesk_chat` 會被誤判成第一方。** 單純的 `[a-z]+_[a-z]+` 規則命中它 ——
真的雜湊是隨機字元，不會是純小寫英文單字。
加上「雜湊段必須混合大小寫或含數字」的約束才分得開。
用 23 個真實 class 對照驗過：**第一方 7 個全放行、第三方 16 個全排除**。

**② 註解裡的反引號讓整支腳本語法錯誤。** 這段程式碼位於 `page.evaluate`
的**模板字串內**，註解寫 `` `zendesk_chat` `` 會提前終止模板字串。
已在原地標註這個限制。

#### 尚未解決（另記）

重抓後仍有警告「按鈕只抽到 4 個，但原始碼裡有 24 個線索」——
**這在重抓前就存在，不是本次修改造成的**，屬既有的擷取限制。
另外 Linear 首頁已改版，那三個 chat 元件目前不在頁面上，
所以這次重抓沒有多拿到聊天類元件的樣式 —— 是外部變化，不是修復失效。

---

（以下為原始記錄）

`captures/linear/computed.json` 的 `thirdPartyExcluded`：

```json
["qM9FAa_chatInput", "KFZpfa_chatBox", "GkoSzG_chat"]
```

**這三個不是外部 widget，是 Linear 產品 demo 裡的聊天介面** ——
class 名是 Linear 自己的 CSS Modules hash（`[hash]_[name]` 格式），
不是 Intercom / Drift 那種第三方腳本注入的名字。
`isThirdParty()` 大概用了 `[class*="chat"]` 之類的字串比對，**命中了第一方**。

#### 這正是本檔早就記過的誤殺模式

carbon-enterprise 那節的調參表格裡就有一列：

| 嘗試 | 後果 |
|---|---|
| `[class*="chat"]` 排除第三方 | 命中 IBM `<body>` 的 `unified-chat-theme-light` → **全站 0 個** |

**同一個模式又發生一次**，只是這次沒造成 0 個所以沒被注意到。

> ⚠ 那節結尾寫的「**擋型態不對的東西，不是擋數量／名字異常的東西**」
> 已經是正確的方向，但實作沒跟上。

#### 影響

Linear 的「訊息／聊天」類元件樣式沒有進到 `bundles/midnight-precision`。
**不影響已有 token 的正確性**，但該類元件在 bundle 裡是缺的。

#### 建議修法

第三方判定不要只看 class 名字串。可用的訊號：
元素是否來自跨網域的 `<script>` / `<iframe>`、
class 是否符合該站自己的 CSS Modules hash 格式、
是否掛在 `<body>` 直屬的高 z-index 固定定位容器上。

---

### `probe-interactive` 在 ibm 上退步：舊版抓到 1 個、新版 0 個（2026-08-29）

**狀態：✅ 已解（2026-08-30 10:20）。根因是 shadow DOM 攔截座標點擊，不是任何過濾條件。**

#### 怎麼找到的：照本節「下一步」寫的做 —— 停止猜測，改成觀察

前四輪都是「改一個條件再跑一次」。這次先寫一支一次性診斷腳本，
不改 probe 的任何邏輯，只在同一顆元素上試不同觸發方式並 dump 實際狀態：

| 觸發方式 | `aria-expanded` | 面板 | 結果 |
|---|---|---|---|
| `el.click()` | **true** | visible | ✅ |
| `dispatch pointerdown+up` | **true** | visible | ✅ |
| `elementFromPoint().click()` | false | hidden | ❌ 點到的是另一個 DIV |
| CDP 座標派送（probe 用的） | false | hidden | ❌ |

**根因**：那顆的 `outerHTML` 帶 `part="earth-l0-icon"` —— 是 Web Component，
**CDP 用座標派送滑鼠事件會被 shadow DOM 內的子元素攔截**。

> 🔴 **前四輪方向從一開始就錯了。** 四個假設全是「哪個過濾條件擋住了它」，
> 但它根本沒被過濾掉 —— 它有被點，只是點不到。
> **「改條件再跑一次」永遠問不出「點下去發生了什麼」。**

#### 修法

不動任何過濾條件。在座標點擊後檢查是否毫無變化（`aria-expanded=true` 為 0），
若是則補一次**元素層級**的觸發（`closest()` 找回真正的觸發器 →
派送 pointerdown/mousedown/pointerup/mouseup/click → `el.click()`）。
**兩種方式都試過才算真的沒反應。**

#### ⚠ 記錄本身已經過時（誠實補記）

實際跑之前的檔案，`captures/ibm/interactive.json` 是 **2 個**而非記錄說的 0 ——
昨天全庫重跑時就已經恢復了，本檔沒有同步。而那 2 個裡有 1 個是誤報
（`rejectReasons: ["沒有任何可見樣式（底色/邊框/陰影全無）"]`、`looksReal: false`）。

修完後 ibm 抓到 1 個真手風琴，且**面板內多找到 2 個可再點的元件**。

> **教訓：排查前先確認「現況」還是不是記錄裡寫的那樣。**
> 我差點拿一份過時的基準去比對，得出錯誤的改善幅度。

#### 回歸測試（5 站）

新增的 fallback 會對**每一個非 hover 觸發器**執行，必須確認沒有副作用：

| 站 | 修前 | 修後 | 說明 |
|---|---|---|---|
| linear | 10 | **12** | ↑ 多抓到 2 個 |
| vercel | 2 | 2 | 不變 |
| supabase | 15 | 14 | 消失的是 `looksReal:false` 的 Tooltip（無可見樣式） |
| oatly | 1 | 0 | 消失的是 `looksReal:false` 的區塊（與觸發器無關聯） |
| ibm | 2 | **1** | 消失的是誤報，**真手風琴保留**且面板內多找到 2 個 |

**三筆「退步」全是原本就被標記為誤報的項目，真元件一個都沒少。**
淨效果：誤報 −3、真元件 +2。

> ⚠ **只看總數會得出「退步 1 個」的錯誤結論。**
> 逐筆比對 `looksReal` / `rejectReasons` 才看得出實際上是變乾淨了。

#### 事實

| | 舊版 | 新版 |
|---|---|---|
| 候選觸發器 | 4 個 | 19 個 |
| 實際抓到 | **1 個**（`div` `340×160 @y889` 手風琴）| **0 個** |

新版候選清單裡**確實有**舊版成功的那一顆
（`["aria-haspopup","div",1366,24,sticky=true]`，排在第 1 位），
排序也對、沒被 `--max` 截掉 —— **但點下去沒有任何面板出現。**

#### 已排除的假設（四輪，全部無效）

1. **排序把它擠掉** → 加了 `RANK` 依可信度排序，它排第 1，仍然 0
2. **`--max 18` 截斷** → 用 `--max 40` 全部點過，仍然 0
3. **可見性邊界誤殺**（`r.top > vh - 10` 對 `@y889` 剛好卡邊）
   → 改成重疊判定 `r.bottom < 4 || r.top > vh - 4`，仍然 0
4. **sticky 元素捲動位置不對** → sticky 一律捲回頂端再點，仍然 0

#### 下一步該做什麼（給未來的自己）

**停止猜測，改成觀察。** 前四輪都是「改一個地方再跑一次」，
沒有任何一次是先看到現象再動手。建議：

- 在點擊前後各截一張圖，用眼睛比對到底有沒有東西打開
- 或用 `Runtime.evaluate` 在點擊後直接 dump 該 `div` 的
  `aria-expanded` / 子元素數量，確認「是沒觸發」還是「觸發了但沒被偵測到」
- 舊版能成功這件事本身就是最強的線索：
  **用 `git diff` 逐段比對兩版在「點擊」到「快照比對」之間的差異**，
  而不是繼續猜哪個條件擋住了它

#### 影響範圍

僅 ibm 一站的一個元件。其餘 14 站同期大幅改善（總計 13 → 28 個）。

---

### `carbon-enterprise` bundle 建立在污染的擷取樣本上，需重建（2026-08-28）

**狀態：✅ 已修（重建於 2026-08-28，最後一項待辦於 2026-08-30 完成）。**

兩個待辦項都已打勾：
1. 依新的 `captures/ibm/` 重建 bundle（2026-08-28，三處錯誤全部改正並附佐證）
2. `sampleHealth` 警告帶進推播（2026-08-30，見下方 checklist）

#### 怎麼發現的

Lonck 看了 `captures/ibm/viewport.png` 問「這張是這次抓的設計嗎」——
畫面上蓋著地區切換 modal 與聊天機器人。追下去發現**整份 bundle 的按鈕資料都是錯的**。

#### 根因有三層，第三層才是真的

| # | 現象 | 真相 |
|---|---|---|
| 1 | 地區 modal 遮住 hero | 是問題，但不是主因 |
| 2 | 抽到的 3 個按鈕全是第三方（`.mktoButton`、`.geo-btn`）| 是**結果**不是原因 |
| 3 | **IBM 的按鈕是 Web Components（`<c4d-button>`），樣式在 shadow DOM** | ⬅ **真正的根因** |

`capture.mjs` 的選擇器 `button, a, [role=button], [class*="btn"], [class*="cta"]`
對 `<c4d-button>` **一個都不匹配** —— 不是 button、沒 role、class 沒有 btn/cta。
所以真按鈕**從頭到尾沒被選中過**，候選清單只剩 modal 與 Marketo 表單，
那三顆「長得像按鈕」就被當成 IBM 的設計寫進 token 與 README。

#### 因此寫錯了什麼（重抓後對照）

| 舊 bundle 的主張 | 實際 | 污染源 |
|---|---|---|
| 「次要按鈕用深灰 `#393939`，不是第二個藍」 | tertiary 是**透明底** | modal 的 Cancel 鍵 |
| 「按鈕 padding `14px 63px 14px 15px`」 | IBM 是 **`12px`** 63px 12px 15px | Marketo（字型 Helvetica、圓角 4px，兩項都非 IBM） |
| 「圓角實測 412/429 是 0px，少數 4px **全部來自第三方嵌入**」 | 13 個 4px **全是 IBM 自己的**：`ibmcom-tile__wrapper`、`cmp-case-study-card-section__card`、`c4d-button` | 只有 1 個 4px 樣本（Marketo），據此做了全稱推論 |

> ⚠️ **最值得記的是第三列：不是抄錯數字，是拿單一污染樣本做全稱推論，
> 然後把推論寫成「實測」。** 報告裡「實測 412/429」的語氣讓它看起來像事實。

#### 為什麼所有驗證都是全綠

`verify.mjs`、`audit-render.mjs`、`check-bundles.mjs` 驗的都是
**bundle 內部一致性**（token 有沒有對上、對比夠不夠、參數會不會 NaN）。
**沒有任何一關驗「這些值是不是真的來自原站的設計系統」。**

**來源污染在下游驗不出來，只能在擷取階段擋。**

#### 已修（`scripts/capture.mjs`）

1. `deepQueryAll()` —— 遞迴穿透所有 shadowRoot
2. `isCustomEl()` + custom element 一律納入候選，由視覺特徵決定
3. `resolveButtonStyleHost()` —— 外殼判不過時往 shadow root 內找真正帶樣式的元素
4. `THIRD_PARTY_SEL` / `isThirdParty()` —— 排除 Marketo、geo modal、chat widget 等
5. 覆蓋層關閉：按「關閉/取消」（**絕不按會導頁的確定/更新**）＋ 用**行為特徵**移除全屏遮罩
6. `sampleHealth` —— 按鈕 <5 或卡片 <3 時**大聲警告**，並列出排除掉的第三方

**重抓驗證**：按鈕從 0 → 3，且全是真貨（`c4d-button`、`cds--header__menu-item`）。

#### 還沒做

- [x] 依新的 `captures/ibm/` 重建 `bundles/carbon-enterprise/`
      （2026-08-28 23:08 自動產出完成。三處錯誤全部改正並附佐證：
      padding 14px→**12px**、tertiary 改回**透明底**、
      4px 圓角正名為 **IBM 自己的內容元件**並啟用 `--radius-sm: 4px`。
      同步修正了上游的 `systems/ibm/DESIGN.md`，否則下次重建會把錯誤帶回來。
      驗證：verify ✓ / lint 0 errors / check-bundles ✓ / verify-fonts ✓ /
      audit-render 僅 disabled 低對比（WCAG 豁免）。
      算繪實測 `padding: 12px 63px 12px 15px`、`radius: 4px`。）
- [x] `sampleHealth` 的警告目前只印在 console，夜間 cron 應該把它帶進交接檔並在推播中顯示
      （2026-08-30 完成。`~/.hermes/scripts/design_bundle_push.py` 直接讀
      `captures/<slug>/meta.json` 的 `sampleHealth`，**不依賴夜間 agent 記得填**
      —— 原本的 `warnings_handled` 是 agent 自填的欄位，會漏。
      實測輸出：「按鈕樣本只有 3 個（<5）…」＋「（按鈕 3／卡片 10）」。
      找不到檔案或 JSON 壞掉也會出聲，不靜默跳過。）

#### ⚠️ 全庫普查與修復結果（2026-08-28）

用「按鈕樣本數」掃過 15 份 captures，發現 9 份低於 5 個。
**逐站查證後分成三類，不是每個低樣本都是 bug：**

| 類別 | 站 | 結論 |
|---|---|---|
| **✅ 真的抓不到，已修** | `codedex` 0→5<br>`neumorphism-io` 4→7<br>`ibm` 0→3<br>`kinfolk` 3→3(內容改正)<br>`css-glass` 1→1(濾掉廣告) | 見下方兩種新根因 |
| **✅ 站本身就沒按鈕** | `brutalist-web-design`<br>`terminal-shop`<br>`vue-conf-tw` | HTML 裡 `<button>` 數量是 0，全站只用超連結。**不是缺陷** |
| **✅ 抓到的已是全部** | `gov-uk` 3 個 | 另外 7 個是 cookie 橫幅（已正確排除）與隱藏表單內的按鈕 |

#### 新發現的第二種根因：子元素疊層（codedex）

Codédex 的像素風按鈕用**三層 span** 疊出立體感：

```
<button>                      ← 透明，無背景無邊框
  <span class="before">       ← 亮面 #14ADFF
  <span class="btn-content">  ← 文字
  <span class="after">        ← 暗面 #0065AB
```

外殼永遠透明 → `looksLikeButton` 必然失敗 → **22 個 `<button>` 全滅**。
這是像素風的標準做法（`box-shadow` 畫不出硬邊階梯）。

**與 IBM 的 shadow DOM 是同一類問題的不同形狀：真正的樣式不在被檢查的元素上。**
已用同一個 `resolveButtonStyleHost()` 統一處理。

#### 調參過程本身的教訓（都寫進程式註解了）

| 嘗試 | 後果 |
|---|---|
| `[class*="chat"]` 排除第三方 | 命中 IBM `<body>` 的 `unified-chat-theme-light` → **全站 0 個** |
| 「外殼文字 ≤40 字」才往內找 | 矯枉過正，kinfolk 6→3、css-glass 3→1 |
| `[class*="-ad-"]` 擋廣告 | 命中 vue-conf-tw 的 Tailwind `items-center justify-center border` |
| 用正則判斷程式碼文字 | 模板字串吃掉反斜線 → **8 站全部擷取失敗** |

> ⚠️ **每一次「修得更嚴」都造成新的誤殺。**
> 這類過濾器的正確方向是**擋型態不對的東西，不是擋數量異常的東西**。

---

### #1 匯入 Claude Design 後標示「缺字型」

- **發現日**：2026-08-22（使用者回報）
- **預警日**：2026-08-21（我提過 CDN 風險，但沒追）
- **修復日**：2026-08-22

**根因其實有兩個，第一個只是表象：**

| # | 問題 | 影響份數 |
|---|---|---|
| A | `@import` 抓 Google Fonts CDN，匯入端擋外部資源 | 6 份 |
| B | **`font-family` 列了沒有實體檔案的具名字型** | **9 份（全部）** |

B 才是真兇。Claude Design 會把 font-family 裡**每一個具名字型**都當成
需要上傳的品牌字型，包括：

- `PingFang TC`、`Microsoft JhengHei` — 系統內建，無法散布
- `SF Mono`、`Menlo`、`Consolas` — 系統內建
- `Georgia`、`Times New Roman`、`Songti TC` — 系統襯線字
- `GDS Transport` — 英國政府專有字體，有授權限制
- `Noto Sans TC` — 可下載但當時沒打包

**關鍵洞見**：`system-ui` / `ui-monospace` / `ui-serif` 這些泛型名稱，
在各平台本來就會解析到正確的系統字體：

```
macOS    system-ui → SF Pro / PingFang TC
Windows  system-ui → Segoe UI / 微軟正黑體
```

所以再列 `PingFang TC` 是多餘的，**拿掉沒有任何視覺損失**，卻能消掉警示。

**修法**：三支腳本

| 腳本 | 職責 |
|---|---|
| `embed-fonts.mjs` | CDN `@import` → 下載 woff2 到 `assets/fonts/`，改本地 `@font-face` |
| `audit-fonts.mjs` | 稽核「變數列的字型」vs「實際有檔案的字型」，能下載的補、系統字體移除 |
| `verify-fonts.mjs` | CDP 三層驗證：無外部請求 / 無 404 / `document.fonts` 真的載入 |

**成果**：
- 9 份全部通過稽核，零外部字型請求
- 新增約 40MB 字型檔（Noto Sans TC 完整版 4MB × 7 份）
- **完整檔比預期小很多**：woff2 壓縮後 Noto Sans TC 只有 4.2MB，
  不是 ttf 的 10-20MB，所以**不需要子集化**

**⚠ 使用者需重傳全部 9 份到 Claude Design。**

### #2 Geist Precision 的字距是為 Geist 設計的（已隨 #1 解決）

`-0.06em` 配合 Geist 窄字身。fallback 時「標題看起來還可以但字距怪怪的」——
不會壞掉所以容易忽略。字型內嵌後已無此風險。

### #3 Midnight Precision 需要可變字體（已隨 #1 解決）

原站用 `font-weight: 510` / `590`，需 Inter Variable。
內嵌時抓的是 `wght@100..900` 的 Variable 版本，確認可用。

### #4 SFC Console 檔案數最多

- **內容**：內嵌字型後為 9 份中最大（4.97MB，含 Cubic 11 像素字 + Noto Sans TC）
- **結果**：2026-08-22 使用者重傳 9 份全部成功，缺字型警示消失。體積不是問題。

### #5 進場動畫把內容藏起來

- **發現**：2026-08-21，Conference Vivid UI Kit 截圖時講者卡整區空白
- **根因**：`animation-fill-mode: backwards` + `animation-play-state: paused`
  讓元素永久停在 `opacity: 0`
- **修法**：預設不掛動畫，由 JS 確認環境後才加 `.cv-motion-ready`，另加 3 秒保險
- **已寫入**：skill pitfall #5c

### #6 Logo 輪播四個字疊在一起

- **發現**：2026-08-21，Geist Precision UI Kit 截圖
- **根因**：缺 `animation-fill-mode: both`，動畫前後回到元素自身的 opacity
- **修法**：加 `both`
- **教訓**：`backwards` 會藏內容，缺 `both` 會露內容——**兩個方向都要檢查**

### #7 模板字串裡的正則被吃掉一層跳脫

- **發現**：2026-08-21，css.glass 拆出「白底白字、對比 1」
- **根因**：`capture.mjs` 的 EXTRACTOR 是模板字串，`\\(` 傳到瀏覽器變成 `\(`，
  正則永遠比對失敗，**所有 `rgba(0,0,0,0)` 被當成不透明黑**
- **影響範圍**：色彩統計、按鈕偵測、卡片偵測全部失準
- **修法**：EXTRACTOR 內完全不用正則，改字串切割
- **已寫入**：skill pitfall #7

### #8 body 文字色是沒被用到的繼承值

- **發現**：2026-08-21，terminal.shop 拆出「黑底黑字、對比 1」
- **根因**：`body` 的 `color` 從未被使用，實際文字都畫在子元素上
- **修法**：body 文字色與底色幾乎相同時，改用統計出的主要文字色

### #9 底色判定：實色 vs 漸層誰說了算

- **發現**：2026-08-21，修 css.glass 後 SNES 反而壞掉
- **根因**：SNES 是深紫實色 + 極淡格線漸層（該用實色），
  css.glass 是白 body 被上層漸層完全蓋住（該用漸層）
- **修法**：看 `effectiveBackground.from`——來自 `body`/`html` 則漸層是裝飾疊加，
  來自子層元素則那層才是使用者看到的底

### #10 embed-fonts 把多家族 @import 全倒進同一個目錄

- **發現日**：2026-08-22（做 Emerald Terminal 時）
- **修復日**：2026-08-22

`embed-fonts.mjs` 的 `familyFromUrl()` 用 `/family=([^&:]+)/` 只讀**第一個**
`family=` 參數，所以：

```
?family=Manrope:..&family=Inter:..&family=Source+Code+Pro:..&family=Noto+Sans+TC:..
```

四個家族 125 個 woff2 檔**全部倒進 `assets/fonts/manrope/`**，
目錄名跟內容對不上。

**為什麼危險**：檔案能用、驗證會過（`verify-fonts` 只檢查有沒有載入成功），
所以完全不會報錯。但之後要換掉其中一個家族時，
根本分不出 125 個亂數檔名裡哪些是誰的。

**修法**：新增 `splitFamilies()`，把一個 `@import` 依 `family=` 拆成多個請求，
各自一個目錄。修完重跑：manrope 6 檔 / inter 7 檔 / source-code-pro 7 檔 /
noto-sans-tc 105 檔，分得清清楚楚。

**⚠ 舊 bundle 沒有這個問題**，因為它們都是一個 `@import` 一個家族。

### #11 initTheme() 無條件寫 data-theme，鎖死系統偏好

- **發現日**：2026-08-22（`shoot-themes` 抓到深淺兩張截圖一模一樣）

bundle JS 的 `initTheme()` 寫成 `applyTheme(saved === 'light' ? 'light' : 'dark')`
—— 沒存過偏好時直接寫上 `data-theme="dark"`，
CSS 裡的 `@media (prefers-color-scheme: light)` 永遠命中不了。

**症狀**：使用者系統設淺色，第一次進站還是被強制深色。

**修法**：沒存過偏好就**什麼都不寫**，交給 media query。
另加 `currentTheme()` 讀出「含 media query 結果」的實際主題，
切換鈕才知道現在到底是哪個。

範例頁的 `<html>` 也不要寫死 `data-theme="dark"`。

### #12 深色寫死的 CSS 值在淺色模式失效

- **發現日**：2026-08-22（淺色截圖目視）

三個地方把深色專用值寫死在共用 CSS 裡：

| 位置 | 深色寫死值 | 淺色的下場 |
|---|---|---|
| `--ring` | `rgba(255,255,255,.12)` | 白底白塊，**色票前四格整片消失** |
| code block 底 | `var(--color-bg)` | 白底白 code，凹槽感全無 |
| ThemeToggle | `variant: 'ghost'` | 無底無框，看起來像散落的文字 |

**修法**：`--ring` 改吃 `var(--color-border)`（兩套主題各自定義）；
新增 `--code-bg` token（深色 = 頁面底，淺色 = `#F1F3F2` 壓暗一階）；
切換鈕改用一般 variant。

**通則**：**任何寫死的 rgba(255,255,255,…) 都是雙主題的地雷。**
共用 CSS 只能用 token，不能有字面色值。

### #13 `.et-nav a` 特異性蓋掉 topbar CTA 的文字色

- **發現日**：2026-08-22（淺色模式量對比抓到）

`.et-nav a`（特異性 0,2,0）高於 `.et-btn--primary`（0,1,0），
topbar 裡的 CTA 按鈕文字被染成次要灰 —— 淺綠底配 `#4A4D4B` **對比只剩 4.0**，不到 AA。

**修法**：`.et-nav a:not(.et-btn)`。

**通則**：容器選擇器（`.nav a`、`.card p`）碰到裡面的元件時一定要排除，
否則元件自己的 token 會被容器蓋掉。

### #14 七站的互動元件段落有 6 站是誤判（全面複驗）

- **發現日**：2026-08-22（做 Supabase 時發現，回頭全面複驗）

11 筆互動紀錄，人工複驗後**只有 4 筆是真的**：

| 站 | 原本記錄 | 複驗結果 |
|---|---|---|
| gov-uk | 手風琴 ×2 | ✅ 真的（文件流內展開，`aria-controls` 綁定） |
| linear | Modal 1440×900「無特殊樣式」 | ❌ 假的，transparent 定位殼 |
| linear | Dropdown 1416×768 圓角 6px | ⚠ 位置對但抓錯層，真面板有 `blur(32px)` |
| vercel | Modal + Dropdown | ✅ 真的，但**「Modal」其實是遮罩**（`pointer-events: none`） |
| kinfolk | Dropdown 1440×900「無特殊樣式」 | ❌ 假的，真的是 `.MiniCart` 抽屜 |
| longreads | Dropdown 底 `#000000` | ❌ 假的，那是 cookie 橫幅遮罩 |
| snes-devlog | 手風琴 680×846 | ❌ 假的，整份 mockup **零個** `aria-expanded` |
| supabase | 手風琴 ×2 | ❌ 假的，其一是 logo 跑馬燈 |

**「無特殊樣式」是這個 bug 的招牌症狀** —— 真正的浮層不可能沒有底色、
沒有邊框、也沒有陰影。看到這五個字就該懷疑。

**處理**：六份 DESIGN.md 的互動段落全部改寫。假的改成「沒抓到可用資料 +
人工複驗到的真實樣式 + 用既有 token 自己組的建議」，真的補上完整 CSS。

**bundle 沒受影響** —— 互動段落從來沒有進到 bundle 的 README，
所以沒有錯誤資料被交付出去。

### #15 亮色底元件的文字色不能跟主題反轉

- **發現日**：2026-08-22（做 Marginalia 時，同一個 bug 犯了兩次才看出規律）

標籤 `.m-tag` 與便利貼 `.m-sticky` 的文字色寫了 `var(--color-ink)`。
淺色模式沒問題（深墨配亮底），**深色模式變成粉筆白配亮底 —— 對比 1.19**，
整顆元件的字消失。

**根因**：這兩個元件的底色（芥末黃 `#E9C46A`、鼠尾草綠 `#81A684`）
在深淺兩個模式下**都是亮色**，但文字色跟著主題反轉了。

**修法**：寫死 `color: #2B2622`，不吃 token。

**通則（重要）**：

> **底色不隨主題反轉的元件，文字色也不能反轉。**

典型就是「貼在介面上的實體物」—— 便利貼、標籤、貼紙、螢光筆標記。
它們在現實裡有自己的固定顏色，不會因為房間燈光變暗就變色。

⚠ 這條跟 #12「共用 CSS 不能有字面色值」看似矛盾，其實互補：
共用**結構**用 token，但「模擬實體物」的元件用固定色值才對。
判準是問自己：**這個東西在現實中會因為環境變暗而改變顏色嗎？**

### #16 彩色墨水當底色 vs 當文字色，必須是兩組值

- **發現日**：2026-08-22（Marginalia 對比掃描）

陶土色 `#E07A5F` 當按鈕底色配深墨字，對比 5.07 完全可用；
但同一個色**當文字色放在紙面上只有 2.85**，讀不到。

原本只有一組 `--color-terracotta` 兩邊共用，旁批、連結、focus 環
全部不過 AA。

**修法**：拆成兩組 token。

```css
--color-terracotta: #E07A5F;   /* 底色用 */
--color-accent-ink: #B84E34;   /* 文字用，對比 4.86 */
--color-sage-ink:   #54785A;   /* 文字用，對比 4.82 */
```

⚠ 深色模式反而不用拆 —— 彩色粉筆本來就夠亮（`#F0A88F` 對比 7.04），
兩組指向同一個值即可。**這種「淺色要拆、深色不用拆」的不對稱很常見。**

**另外**：主按鈕 hover **要更亮不是更暗**。按鈕文字是深墨時，
把底色壓暗（`#C9634A`）反而讓對比從 5.07 掉到 3.83。

### #17 `padding: X 0` 簡寫把 container 的左右內距歸零

- **發現日**：2026-08-22（做 Oat Punk 首頁範例時目視抓到）
- **影響**：**5 份 bundle**（oat-punk、conference-vivid、emerald-terminal、
  marginalia、midnight-precision）—— 其中 4 份已經交付過

```css
.ds-container { padding: 0 var(--space-lg); }   /* 左右內距 */
.ds-section   { padding: var(--space-3xl) 0; }  /* ✗ 上下內距 */
```

同時掛兩個 class 的元素（`<section class="ds-section ds-container">`），
**後者的簡寫會把左右內距覆蓋成 0**，內容直接貼到視窗邊緣。

**症狀很容易漏掉**：桌機寬螢幕時 `max-width` 還在生效，看起來只是「有點靠左」，
不像壞掉。要到全頁截圖或窄視窗才明顯。

**修法**：

```css
.ds-section { padding-top: var(--space-3xl); padding-bottom: var(--space-3xl); }
```

**通則**：**可組合的 utility class 不要用 padding/margin 簡寫。**
兩個 class 各管各的軸向，才能安全疊加。

⚠ 這條同樣適用於 `margin: X auto` —— 只改 `max-width` 不重設 margin
會讓窄容器貼左（Marginalia 踩過，見 #14 之後的紀錄）。

### #18 「缺字型」沒修乾淨 —— #1 的殘留

- **發現日**：2026-08-22（使用者回報 Longform Editorial 跳
  「Missing brand font: Palatino Linotype」）
- **根因**：#1 當時標成 FIXED，但**只修了「能下載的字型」**。
  `audit-fonts` 把 Palatino / Segoe UI / SF Mono 歸進「無解，需人工判斷」
  就跳過了 —— 而「跳過」在報告裡看起來跟「沒問題」一樣。

**影響 3 份**：

| bundle | 殘留的具名字型 |
|---|---|
| longform-editorial | Palatino Linotype、Palatino LT STD、Segoe UI、SF Mono |
| pixel-quest | Segoe UI、SF Mono |
| quiet-editorial | Segoe UI、SF Mono |

**兩類問題要分開處理：**

**(a) 純系統字** — `Segoe UI`、`SF Mono`、`Consolas`、`Menlo`、
`BlinkMacSystemFont`：直接刪。`system-ui` / `ui-monospace` 這些泛型名稱
在各平台本來就會解析到正確的系統字，列具名的只會讓匯入端誤判。

**(b) 構成設計識別的系統字** — Palatino：不能直接刪，那是這套系統的
內文字體。要找 metric-compatible 的可散布替代品。

**Palatino 的解法：Gelasio（OFL）**

做了 spike（`spike/palatino-alternatives.html`）實測 10 個候選，
量測「行寬差 + x-height 差」：

| 字型 | 行寬差 | x-height 差 | 綜合 |
|---|---|---|---|
| Palatino | 0.0% | 0.0% | **0.0**（基準） |
| Georgia | +0.2% | +2.1% | 2.3 |
| **Gelasio** | **+0.2%** | **+2.1%** | **2.3** ← 跟 Georgia 完全並列 |
| Vollkorn | -2.8% | -2.1% | 5.0 |
| Crimson Pro | -10.4% | -10.6% | 21.0 |

Gelasio 與 Georgia 數值完全一致不是巧合 —— 它就是為了
**metric-compatible with Georgia** 而做的，而 Georgia 正是原站宣告的 fallback。

⚠ **中途走過一次錯路**：我先做成 `Palatino, Gelasio, ui-serif`
（想說「有 Palatino 就用，沒有就用 Gelasio」）。那樣**還是會跳警告** ——
觸發條件是「列了具名字型卻沒有檔案」，跟排第幾順位無關。
而且會讓 macOS 使用者看到 Palatino、其他人看到 Gelasio，
**設計系統的價值在一致，不在「在我的機器上最好看」**。最後完全拿掉。

**新增稽核指令**（`audit-fonts` 的補充，會連沒引號的具名字型一起抓）：

```bash
# 列出所有 bundle 中「font-family 列了但沒有 @font-face」的字型
for d in bundles/*/; do ... done   # 見 session 記錄
```

15/15 全部通過。

### organic-handdrawn 改用「合成」解決（2026-08-22 結案）

**狀態：已解決，但用的是不同的方法。**

四個候選站（Jessica Hische、Oh Hello Co、Oatly、Tony's）全部不合格，
根本原因不是「沒找到好站」，是**方法論不適用**：

> 手繪風的載體是圖片素材、SVG 形狀、自訂字體，不是 CSS token。
> 這套工具鏈抓的是 CSS，所以「抓得到的部分」剛好是這個風格最不重要的部分。

實例：Oatly 的動畫叫 `slide-in-from-top-squiggle`、`-jagged`，
名字是波浪和鋸齒，**實際只是 `translateY` 位移** —— 手繪感全在 SVG 形狀裡。

**解法：先驗證技法，再合成系統。**

做了兩份 spike（`spike/handdrawn-techniques.html`、`spike/cjk-handwriting.html`），
實測「純 CSS/SVG 能做出多少手繪感」，六個技法全部通過目視驗證：

| 技法 | 成本 | 結論 |
|---|---|---|
| 不對稱 border-radius | 零 | ✓ 最有效，一行 CSS |
| feTurbulence 位移 | GPU | ✓ 真抖動，但 scale>5 文字會糊 |
| 雙層描邊 | 兩個偽元素 | ✓ 只給主角區塊 |
| SVG path 手繪線 | 零 | ✓ 底線、分隔線 |
| clip-path 不規則色塊 | 零 | ✓ 標籤、便利貼 |
| feTurbulence 紙紋 | 零，檔案 0KB | ✓ 可無限縮放 |

產出 **Marginalia** bundle，README 開頭就標明「這份是合成的，不是拆解自單一網站」。

⚠ **這個模式可以複用**：遇到「CSS 抓不到識別度」的風格分類，
不要硬找站，改成「驗證技法 → 合成系統 → 誠實標示來源」。

**候選站不合格原因：**

| 候選站 | 為什麼不行 |
|---|---|
| Figma | 乾淨產品站，完全沒有手繪元素 |
| Mailchimp | Intuit 收購後手繪風大幅淡化，且被 Modal 擋住 |
| Jessica Hische | 手繪在**作品圖裡**，介面本身保守 |
| Oh Hello Co | Shopify 樣板，只有 logo 是手寫 |

另外 Oatly / Tony's 雖然有手感，但實際是 **memphis 撞色**，
已把 Oatly 收進 `memphis-y2k`（Oat Punk）。

**未來要找的方向**（都還沒試）：
- 繪本／兒童教育出版社
- 獨立咖啡店、麵包店、小農品牌
- 手作市集、工作坊平台
- 日系文具品牌（有機感 + 手寫，且常有完整設計系統）

**判定標準**：介面元件本身要有手繪特徵（歪斜的框線、不規則分隔線、
手寫感的底線與箭頭），而不是只有插畫是手繪的。

---

## 能力邊界（2026-08-22 全數測完）

原本列的五項「還沒測過」，現在都有對應工具：

| # | 能力 | 工具 | 實測結果 |
|---|---|---|---|
| 1 | 登入牆後面的介面 | `capture.mjs --profile/--attach/--login` | 三種模式可用 |
| 2 | 互動狀態序列 | `probe-interactive.mjs` | 抓到下拉/Modal/遮罩層 |
| 3 | 響應式斷點 | `probe-responsive.mjs` | 9/10 有資料 |
| 4 | 深色/淺色雙主題 | `probe-theme.mjs` | 5/10 有雙主題 |
| 5 | 多頁面版面模式 | `probe-pages.mjs` | 7 站 |

**還是做不到的**（技術限制，不是沒做）：

- JS 函式庫驅動的動畫（GSAP / Lottie / Framer Motion）— 只抓得到終點樣式
- canvas / WebGL 程式繪圖
- 需要多步驟操作才會出現的畫面（填表→送出→成功頁）
- 需要真實資料才有意義的介面（空狀態的儀表板看不出設計）

**刻意不做的**：

- 抓別人家產品後台（服務條款＋會抓到其他使用者資料）
- 複製 SVG 美術資產（可以抄手法，不要抄圖）

## 🔴 2026-09-03 OPEN：夜間 cron 遇 API 429 會整晚失敗

**事件**：9/2 晚上 23:00 的夜間 cron 沒有產出，9/3 早上推播發現交接檔日期是 9/1。

**根因**：23:55:25 開始 Anthropic API 回 429 rate limit，重試三次都失敗（00:05:27 放棄）。
不是 gateway 掛掉，是 **API 額度撞牆**。

**時間線**：
- 23:00 cron 該觸發
- 23:55 開始報 429
- 00:05 三次重試失敗，session 死掉
- 23:29 gateway 重啟（但 9/2 那班已經錯過）

**影響**：9/2 無產出、9/3 早上推播報舊檔。

**處理**：
1. 9/3 09:37 手動補跑一次（背景執行）
2. 記入 KNOWN-ISSUES

**待辦**（預防再發）：
- [ ] 考慮把 design-library 夜間 cron 改到更冷門的時段（例如 03:00），避開晚間流量高峰
- [ ] 考慮用 no_agent 腳本模式，減少 LLM 依賴（但會損失 agent 的判斷能力）
- [ ] 加入「連續 N 天無產出」的主動告警（而非被動靠早上推播發現）


#### 補充（同日 09:43）：model drift 保護機制

手動補跑時又遇到另一個問題：
```
[drift_skip] model 'claude-opus-5' -> 'claude-opus-4-5-20251101'
```

這是 Hermes 的安全機制 —— job 建立時用的 model 跟現在全域設定不同，為防意外花費就跳過。

**處理**：`hermes cron edit 666e4a7f0ae4 --provider anthropic --model claude-opus-4-5-20251101` pin 住。

#### 已完成的預防

- ✅ **改到 03:00**（原本 23:00）—— 避開晚間流量高峰
- ✅ **pin model** —— 不再因 global config 變動而跳過

---

## 🔴 2026-09-17 已修：55 支 spawn Chrome 的腳本全都會洩漏 headless 瀏覽器

**發現方式**：Lonck 問「還有東西在執行嗎？」——
node 腳本全跑完了，但機器上躺著 **75 個 Chrome 行程、5 組瀏覽器、
RSS 上限 10.7 GB、最久活了 12 天**，5 個 CDP port 全部還在 `200` 回應，
`/tmp` 有 **16 個 profile 目錄共 845 MB**。

### 根因：`close()` 只在 `finally` 裡被呼叫

`capture.mjs` 的 `close()` 邏輯本身完全正確
（註解甚至明寫「接上使用者自己的 Chrome 時絕對不能殺掉它」），
問題是它的呼叫點：

```js
} finally {
  cdp.close();      // 🔴 node 行程被殺時，這裡不會跑
}
```

再加上 `spawn(CHROME, args, { detached: true })`
（為了能 `process.kill(-pid)` 殺整個 group），
於是 **任何非正常結束都留下一個永生的瀏覽器**：

| 觸發情境 | 頻率 |
|---|---|
| 工具呼叫逾時（agent 這邊 300 秒） | 高 —— 抓大站很容易超過 |
| gateway 重啟 | 中 |
| Ctrl-C | 中 |
| 未捕捉的例外逃出 try | 低 |

⚠️ **而它完全靜默** —— 成果檔案照樣產出、`catalog/index.json` 照樣更新，
只有記憶體與 `/tmp` 在背後長大。**12 天沒有任何人發現。**

### 附帶發現：`persistProfile` 設了卻從來沒人讀

```js
this.persistProfile = !!opts.userDataDir;   // 指定的目錄不要刪
```

這行在 2026-09-17 之前就存在，註解也寫明意圖 ——
但**全檔搜不到任何地方讀取它**（`grep -c rmSync` = 0）。
於是拋棄式 profile 從來沒被清過，那 845 MB 就是這樣累積的。

🔴 **「變數名稱與註解宣告了意圖」不等於「行為存在」。**
這種缺陷特別難發現，因為讀程式碼的人（包括我）
看到 `persistProfile` 就會假設有對應的刪除邏輯。

### 修法（兩層，解不同的失效模式）

**① 腳本層**（`capture.mjs`，本次）：
- `#hook()`：`exit` / `SIGINT` / `SIGTERM` / `SIGHUP` 都呼叫 `close()`
- 🔴 掛在 `spawn` 的**下一行**，不是啟動成功之後 ——
  下面的等待迴圈最長 25 秒，**中途逾時正是最容易洩漏的窗口**
- `close()` 改成冪等（`this.closed`）—— handler、訊號、`finally` 都會呼叫
- `#unhook()` 解除監聽，避免 batch 模式累積 listener
- 補上 `rmSync` 真的刪 profile（前綴重驗 `/tmp/`）
- 🔴 `exit` 事件裡**只能跑同步程式碼** → 用 `rmSync` 不是 `rm`
- 🔴 SIGINT/SIGTERM handler **必須自己 `process.exit()`**，
  否則裝了 handler 反而讓 Ctrl-C 失效（預設行為被蓋掉）

**② 系統層**（`~/.hermes/scripts/headless_chrome_reaper.py`，每日 06:00）：
撿「連 handler 都來不及跑」的情況（SIGKILL、斷電、OOM）。

### 驗證：`_verify-cdp-cleanup.mjs`（25/25）

🔴 **開真的 Chrome** —— 洩漏是「行程活著」這個事實，mock 不出來。
判準一律是事後重查 `ps` / `curl` / `ls`，不是「函式有沒有被呼叫」。

| 結束方式 | 預期 |
|---|---|
| 正常 `close()` | 行程 0、CDP 死、profile 刪 |
| 例外（finally 跑得到） | 同上 |
| 🔴 SIGTERM | 同上 —— **這條是新 handler 的全部意義** |
| 🔴 SIGINT | 同上 ＋ **3 秒內真的結束、exit 130** |
| 🔴 SIGKILL | **必須留下孤兒**，再證明 reaper 收得掉（兩層接得上）|

⚠️ 反向斷言也要有：不給 `--force` 時 reaper **必須因為
「有 node .mjs 在跑」而跳過** —— 否則 `--force` 只是繞過保護機制，
那條端到端斷言就沒有意義。

### ⚠️ 寫測試時自己踩的三個坑（都造成假結論）

1. **`grep -c` 數到自己**：`ps | grep -c -- "--remote-debugging-port=9830"`
   把 `grep` 那行**和包它的 `/bin/bash -c`** 都算進去 → 「起始時乾淨」報 10。
   🔴 假數字方向是「以為有洩漏」，**害我差點去改沒問題的 capture.mjs**。
2. **寬鬆 pattern 誤匹配**：`grep 9850` 命中 Chrome 命令列裡
   `--field-trial-handle=...9850...` 的隨機數字。
3. **`child.on('exit')` 掛太晚**：等印出 READY 之後才掛，
   子行程可能已經結束 → `'exit'` 不再觸發 → 測試卡死在 `await`。
   🔴 exit promise 必須在 `spawn` 的**同一刻**建立。

### 🔴 還沒修的部分

`spawn(CHROME)` 的腳本共 **55 支**，這次只修了 `capture.mjs`。
**沒有共用模組** —— 每支都有一份 CDP class 的複本。

非 `_` 前綴（會重複使用的）還有 12 支：
`audit-render` `css-support-check` `probe-interactive` `probe-pages`
`probe-responsive` `probe-theme` `shoot-class-dark` `shoot-themes`
`verify-class-dark` `verify-fonts` `verify-motion` `verify`

⚠️ **判準：要不要抽共用模組？** 12 支各貼一次 handler 會漏，
而且下一支新寫的還是會忘。但抽模組會動到 12 支的 import ——
風險與收益要一起評估，**不在本次範圍**。
🔴 在那之前，`headless_chrome_reaper.py`（每日 06:00）是唯一防線。
