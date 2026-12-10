# Spring Ladder

> **速度一根軸、回彈一根軸；曲線和時長是同一組彈簧參數算出來的一對。**

拆解自 [airbnb.com](https://api.example.com/) 首頁（地圖標記取自 `/s/Taipei/homes`），擷取 **2026-11-12**。
風格分類 `spring-eased` —— **第 2 份**（第 1 份是 `settle-curve`／clerk.com）。

| | |
|---|---|
| 主題檔 | `systems/airbnb/DESIGN.md` |
| 擷取存檔 | `captures/airbnb/`（1220 元素／2.0MB CSS／按鈕 0／卡片 0（見下）／CSS 變數 647／四支 probe 齊，dualTheme false）|
| 選站（真瀏覽器）| `node scripts/_spring-live-2026-11-11.mjs <url>...`（沿用第 1 份的量測器，本輪再掃 85 站）|
| 單站展開 | `node scripts/_spring-detail-2026-11-11.mjs https://api.example.com/` |
| 彈簧擬合 | `python3 scripts/_matrix-fit-2026-11-12.py`（26 條 springs＋next，最大誤差 0.0046）|
| 可見元素的回彈 | `node scripts/_sl-live-2026-11-12.mjs [url]`（靜態 → 點搜尋列三段 → 捲動，列出 timing 峰值 > 1.005 的可見元素）|
| 元件外觀實測 | `node scripts/_sl-measure-2026-11-12.mjs [url]`（搜尋膠囊、選取塊、搜尋鈕、地圖標記）|
| 選取塊軌跡 | `node scripts/_sl-pill-2026-11-12.mjs`（點第 1 → 第 2 段，逐 8ms 追 left／right）|
| token 產生 | `python3 scripts/_sl-build-2026-11-12.py`（🔴 `tokens/spring.css` 與例頁曲線階梯**由這支從 capture 產生**，不要手改）|
| 例頁元件 | `node scripts/_sl-kit-2026-11-12.mjs`（元件 markup 由 `components.bundle.js` 產出）|
| 主張驗證 | `node scripts/_sl-claims-2026-11-12.mjs` → **12/12** |
| 負向控制 | `bash scripts/_sl-negctl-2026-11-12.sh` → **17/17**（16 個植入各紅在預期那條＋baseline 全綠；`code_freeze_guard` 包著跑，全程程式碼未變）|
| 通用驗證 | verify 無問題（特徵 CSS 3/3）／verify-fonts（`.no-webfonts`）／audit-render 三輪 lowContrast none／design.md lint 0 error（10 warning）|
| 預覽圖 | `node scripts/shoot-bundle.mjs spring-ladder --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/spring-ladder/styles.css">
<script src="bundles/spring-ladder/components/components.bundle.js"></script>
<script>SpringLadder.wire(document)</script>
```

```css
/* 自己的元件：先回答兩個問題 —— 多快？彈不彈？—— 答案就是 token 名字，時長與曲線成對 */
@media (prefers-reduced-motion: no-preference) {
  .my-drawer { transition: translate var(--sl-dur-standard-small-bounce) var(--sl-ease-standard-small-bounce); }
  .my-toast  { transition: opacity var(--sl-dur-fade) var(--sl-ease-linear); }
}
```

| 速度 ＼ 回彈 | 無（ζ≈.97）| small（ζ≈.82）| medium（ζ≈.70）| large（ζ≈.49）|
|---|---|---|---|---|
| **snappy** | 294ms | 264ms | 291ms・峰 1.045 | 525ms・峰 1.162 |
| **fast** | 452ms | 355ms | 381ms・峰 1.044 | 605ms・峰 1.157 |
| **standard** | 584ms | 456ms | — 原站沒有 | 829ms・峰 1.162 |
| **slow** | 746ms | 583ms | — 原站沒有 | 1317ms・峰 1.171 |
| **gentle** | 746ms | 768ms | — 原站沒有 | 1421ms・峰 1.157 |

另有三條舊名（ζ≈.70）：`fast-bounce` 449ms、`medium-bounce` 574ms、`slow-bounce` 762ms。
時長顯示取整；實際 token 是原站的非整數毫秒（`355.2631578947368ms`）。
⚠ `slow` 與 `gentle` 兩條無回彈曲線停點與時長**完全相同**（原站就是同值），不是抄錯。

元件：`SearchBar`（分段膠囊＋兩條邊各走各的選取塊）、`Marker`（地圖價格標記）、`Switch`、`Header`（可縮小頁首）。

---

## 選站紀錄

### 為什麼是這個方向（第 1 份自己寫下的空洞）

`settle-curve` README「第 2 份」表的第一列：**曲線以 CSS 變數散佈、且頁面真的在用** ——
第 1 份原站的曲線散在 Tailwind 工具類與 inline style，那 7 條 token 是**我收斂出來的**。
本份要找的是**原站自己就把曲線做成 token** 的站。

### 本輪掃了哪些站（`_spring-live`，真瀏覽器、1280 寬、捲 4 屏；85 站，與第 1 份的 50 站不重疊）

| 結果 | 站 |
|---|---|
| 有成套 token **且**可見元素在用 | **airbnb.com**（DECL 69／VARS 33／USE 2）|
| 可見元素在用、但不是 token 系統 | rombo.co（USE 3，Tailwind 動畫外掛的展示頁＝夾具，G-133）、todoist（2 個元素 1 條，第 1 份已排除）|
| 只有宣告、頁面上 0 個元素在用 | atlassian.design（`--ds-easing-spring`）、pinterest（`--sema-motion-spring-spatial-*` 3 條）、discord（`--motion-spring-subtle`）、frontend.horse（Open Props `--ease-spring-*`）、css-tricks（同）、motion.dev（`--led-bounce`）、notion calendar |
| 0 | base-ui、una.im、ishadeed、bram.us、jakearchibald、web.dev、webkit、astro、posthog、mintlify、inngest、planetscale、fly.io、polypane、kelpui、picocss、webawesome、ark-ui、nuxt ui、radix、mantine、frontendmasters、smashing、nextjs、zed、anthropic、granola、superhuman、attio、loops、campsite、fey、mymind、teenage.engineering、nothing、play.date、expo、replicate、huggingface、perplexity、motion-primitives、magicui、originui、piccalilli、framer motion、rive、codepen、fontshare、unkey、openstatus、shadcn、val.town、tines、m3.material.io、polaris、primer、fluent2、carbon、spectrum、duolingo、moderncss、smolcss、cloudfour、chriscoyier、adactio、kevinpowell、headspace、telegram、ionic、wix studio、webflow、todoist/templates、deno/deploy、mozilla firefox、theverge、wordle |
| 被擋／讀不到（數字可能偏低）| polaris 31/32 張表跨源 blocked、carbon 14/16、superhuman 10/13、val.town 11/16 |

⚠️ 量測器盲區（G-207）：shadow DOM、iframe、JS 動畫（WAAPI／Framer Motion 的 easing 不出現在 computed style）。0 不代表沒有彈簧，代表沒有 CSS 彈簧。

### 為什麼是 airbnb

- **:root 上就是一張表**：`--motion-springs-{snappy,fast,standard,slow,gentle}[-{small,medium,large}-bounce]-easing／-duration`，每格一對。另有 `--motion-next-*`（6 條，其中 2 條與 springs 同值，像是改名中的下一版）—— 本份不收 next，因為樣式表裡 0 處引用。
- **是彈簧、不是手挑**：`_matrix-fit` 用阻尼彈簧擬合 26 條，最大誤差 0.0046；同一列 ζ 隨回彈等級單調下降、同一欄 ω0 隨速度下降。時長是非整數毫秒，`時長 × ω0` 在同一個 ζ 下落在很窄的範圍（無回彈 7.3–8.0）＝「收尾到靜止」的時間，跟曲線同一個來源。
- **真的被用**：樣式表 151 處 transition 引用 spring token，110 處時長也用成對 token。
- `check_prior_verdict.py airbnb.com`：✅ 無記錄。

---

## 原站實測

| 項目 | 值 | 來源 |
|---|---|---|
| token | 20 條 springs（5×4 缺 3 格＋3 條舊名）| styles.css `:root` |
| 擬合 | 最大誤差 0.0040（20 條）| `_sl-build` 檔頭表、`_sl-claims` ② |
| 引用 | 最多：`springs-standard` 254、`springs-fast` 80（easing）；有回彈的：`slow-bounce` 28、`fast-bounce` 27、`medium-bounce` 6、`fast-medium-bounce` 3 | grep `var(--motion-…)` |
| 成對使用 | 110 成對／41 寫死時長／6 時長與曲線不同名 | 逐條拆 transition |
| 回彈用在哪 | transform 9、left/right 8、translate 2、font-size 2、width/padding/margin/clip-path 各 1；**opacity 0** | 同上 |
| opacity 用什麼 | `--motion-linear-curve`（59 處）| 同上 |
| 可見元素上的回彈 | 首頁：**0**（只有 `springs-fast` 的 header transform，包在 `@media (min-width:744px) and (min-height:480px)` 裡的 `no-preference`）；台北搜尋頁：地圖標記 `ProminentMarkerPill` 3 個元素 width `0.762281s`（＝slow-bounce）、峰值 1.0442 | `_sl-live` |
| 降級 | `@media (prefers-reduced-motion: reduce), (update: slow), (update: none)`（8 處）逐元件 `transition: none`（37）／`animation-duration: 0s`（52）；`no-preference` 區塊只有 2 個 | grep |
| 搜尋膠囊 | 850×66、r 100px、1px #DDD、`0 0 0 1px rgb(0 0 0/.02), 0 8px 24px rgb(0 0 0/.1)`；選取後底變 #EBEBEB，選取塊 278×66、r 32、`0 3px 12px rgb(0 0 0/.1), 0 1px 2px rgb(0 0 0/.08)` | `_sl-measure` |
| 搜尋鈕 | 48×48、`rgb(218,18,73)`、r 50px、白色 16px 放大鏡 | `_sl-measure` |
| 按壓 | `:active:enabled { transform: scale(0.95) }`；開關 `:active:not(:disabled) > [data-slider] { scale: 0.84 }` 用 snappy | styles.css |

⚠️ **「兩條邊不同曲線的伸縮指示塊」這條規則在原站的哪個元件上，沒查出來**：
樣式表有 `.dir-ltr.atm_uc_1gpc80b { transition: right .5s fast-bounce, left .6s slow-bounce 50ms }`（ltr/rtl 各兩組，往回走時對調），但那幾個 class **不在首頁 DOM**；首頁搜尋列的白色選取塊 computed 是 `transition: all 0s`，`_sl-pill` 追 1.1 秒 left/right **完全沒動**（是重繪，不是滑過去）。
⇒ 本份的搜尋膠囊**把那條規則套到選取塊上**，是我的組合，不是原站在首頁的行為。見偏離 #1。

---

## 偏離（刻意與原站不同的地方）

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 首頁搜尋列選取塊不滑動（`transition: all 0s`）；兩條邊的伸縮規則存在於樣式表但用在哪個元件未查出 | 選取塊用那條規則滑動 | 那條規則最能說明「曲線是 token、各邊可以挑不同格」；原站首頁的選取塊是最接近的形狀 |
| 2 | 151 處裡 41 處寫死時長（例 `right 0.5s var(--motion-springs-fast-bounce-easing)`）| 全部成對 | 時長換了，同一組停點代表的就不是那個彈簧（紅線 1）|
| 3 | 那條伸縮規則的 `right .5s`／`left .6s` 是寫死的 | 改用 `--sl-dur-fast-bounce`（449ms）／`--sl-dur-slow-bounce`（762ms）| 同上；因此前緣比原站快 51ms、後緣慢 162ms |
| 4 | 降級逐元件 `transition: none` | 動作整份包在 `no-preference`；`update` 另寫一個關閉區塊 | 效果相同；新增元件不會忘了寫降級 |
| 5 | 不支援 `linear()` 時整條 transition 失效 | `@supports not` 退回原站 `--motion-standard-curve` cubic-bezier(0.2,0,0,1) | Chrome < 113／Safari < 17.2 |
| 6 | 開關圓鈕 transform 寫死 700ms medium-bounce | 成對 574ms | 偏離 #2 |
| 7 | 地圖標記是價格膠囊＋圓點 | 收合時只剩圓點、hover／選取時價格長出來 | 原站的展開觸發未查（推測是地圖縮放層級——**推測**），本份改成 hover／點擊 |
| 8 | 頁首 logo 粉紅字 | 字用 hof、圖示用 rausch | rausch 白底 3.52（audit-render 抓到）|
| 9 | 原站沒寫 forced-colors | 膠囊／標記／開關補 1px 系統色外框 | 陰影在高對比下消失 |
| 10 | 原站 dualTheme false | 只做亮色 | 不捏造暗色 |

---

## 做的過程中抓到的錯（都已修）

| # | 症狀 | 根因 → 修法 |
|---|---|---|
| ① | 我原本以為首頁就看得到回彈 | `_sl-live` 首頁回彈 **0** —— 首頁只用 `springs-fast`。回彈在搜尋結果頁的地圖標記上 ⇒ 地圖標記成為本份實測依據最強的元件 |
| ② | 我以為白色選取塊就是那條「兩條邊」規則的使用者 | `_sl-pill` 實測選取塊 `transition: all 0s`、1.1 秒內 left/right 沒動 ⇒ README 改寫成「規則在、元件未查出」並列為偏離 #1 |
| ③ | 主張 ⑤ 第一輪紅：兩條邊終點都差 **1.00px** | `wire()` 用 `getBoundingClientRect` 算位置，但 absolute 的 inset 以 padding box 為準 ⇒ 漏扣膠囊 1px 邊框。改 `- bar.clientLeft`，並加植入 `noborder` |
| ④ | 主張 ④ 第一輪 ERROR | 量測器 bug：SVG 的 `className` 是 `SVGAnimatedString`，`.split` 不存在 → 改 `getAttribute('class')` |
| ⑤ | 負向控制 `inlinejs` 假綠 | 例頁產生器另加一個 `style=""` 屬性放位置，**HTML 只認第一個 style** ⇒ 元件算的 `--sl-price-w` 被靜默丟掉、植入的 inline transition 也一起丟掉。改成併進元件自己的 style（找不到就 throw）|
| ⑥ | 負向控制 `tokdrift` 假綠 | 植入改第 17 位小數，parseFloat 後差 1e-17，低於容差 ⇒ 植入沒效果。改第 4 位 |
| ⑦ | DESIGN.md 特徵 CSS 的 `--sl-ease-standard` 尾段 3 個停點跟原站不同 | **我手打的**（憑印象補完尾巴）。改成從 `tokens/spring.css` 逐字貼，並比對過 |
| ⑧ | verify 第一輪 2/3：缺「互動位移 transform」| 原站**真的有**按壓縮放（見原站實測「按壓」列）。補進搜尋鈕與開關，主張 ③ 多驗一列 |
| ⑨ | 看圖第一輪：虛框格像「漏掉」、large 欄峰頂貼格子上緣、地圖三顆一樣看不出是價格標記 | 洞改斜紋底＋粗虛線；曲線 y 範圍 1.2 → 1.32；中間那顆預設選取（黑底白字 $2,480）。第二輪看圖確認三項都改好 |

---

## UX 自檢（`UX-CHECKLIST.md` 最小版）

1. 熟悉：搜尋膠囊、開關、地圖標記都是原站慣例形狀 ✅
2. 選擇清楚：每區只有一個會動的主角 ✅
3. 好按：搜尋鈕 48px、標記 34px 高、開關 48×32 ✅
4. 間距分群：階梯表格靠行列標題，拿掉框線仍分得出列 ✅
5. 回應：hover（標記）、focus（2px 底色環＋4px 主字環，原站逐字）、active（搜尋鈕 .95、開關圓鈕 .84）✅；⚠ 沒有 disabled 樣式（原站開關 `:not(:disabled)` 才縮，本份元件未提供 disabled 參數）

第二問（選擇還是預設值）：動作全部**回應使用者操作**，沒有進場動畫、沒有 hover 就動的卡片（C 類露餡 0）。

---

## 待 Lonck 決定

🔴 **請先看 `assets/preview-ui-kit.png` 決定要不要收**（CLAUDE.md 第 3 條）。
⚠️ 預覽圖是**靜態截圖** —— 識別度在動作上。要看彈簧本身得開 `examples/ui-kit.html`：依序點搜尋膠囊的三段再點回第一段、滑過地圖的圓點、按住開關。

## 第 3 份（如果要開；配額 2-3）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| **`@keyframes` 裡的彈簧** | 兩份都是 transition；airbnb 有 1 組 keyframes 也用彈簧 linear()（`@layer kf-1fsooii`），本份沒收 | 未掃 |
| JS 彈簧的 CSS 退路 | 本分類排除 JS 彈簧 | emilkowal.ski／vaul（量測器 0，未讀原始碼）|
| 「兩條邊不同曲線」用在原站哪裡 | 偏離 #1 的來源沒查出 | 登入後頁面、房源詳情頁未掃 |
