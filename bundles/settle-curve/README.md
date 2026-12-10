# Settle Curve

> **曲線不是挑出來的，是彈簧算出來的。**

拆解自 [clerk.com](https://api.example.com/) 首頁，擷取 **2026-11-11**。
風格分類 `spring-eased` —— **第 1 份**（新分類，2026-11-11 開，`status.mjs` `QUOTA` 已登記）。

| | |
|---|---|
| 主題檔 | `systems/clerk/DESIGN.md` |
| 擷取存檔 | `captures/clerk/`（7529 元素／960KB CSS／按鈕 6／卡片 10／CSS 變數 305／四支 probe 齊，dualTheme true：`.dark` class）|
| 缺口量測 | `bash scripts/_gap-2026-11-09.sh` BT 組：`linear(` 多停點 bundle=**0**／capture=34 |
| 選站（真瀏覽器）| `node scripts/_spring-live-2026-11-11.mjs <url>...`（50 站，只數「可見元素 computed timing 含 ≥3 停點 `linear()`」）|
| 單站展開 | `node scripts/_spring-detail-2026-11-11.mjs <url>`（每條宣告的選擇器／來源表、每個在用元素的屬性與時長）|
| 彈簧模型驗算 | `python3 scripts/_spring-fit-2026-11-11.py`（樣式表 11 條以原站參數重算＋inline 8 條格點反推）|
| 原站線上實測 | `node scripts/_se-orig-2026-11-11.mjs`（屬性分佈、reduce 下 transition 狀態）|
| 例頁產生 | `python3 scripts/_se-kit-2026-11-11.py`（曲線圖**直接讀 `tokens/spring.css`**、元件 markup 由 `components.bundle.js` 產出）|
| 主張驗證 | `node scripts/_se-claims-2026-11-11.mjs` → **13/13** |
| 負向控制 | `bash scripts/_se-negctl-2026-11-11.sh` → **16/16**（15 個植入各紅在預期那條＋baseline 全綠；`code_freeze_guard` 包著跑，全程程式碼未變）|
| 通用驗證 | verify 無問題（特徵 CSS 3/3）／check-bundles／verify-fonts（`.no-webfonts`）／audit-render 亮暗兩輪 lowContrast none／design.md lint 0 error（13 warning 全是 orphaned-tokens）|
| 預覽圖 | `node scripts/shoot-bundle.mjs settle-curve --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/settle-curve/styles.css">
<script src="bundles/settle-curve/components/components.bundle.js"></script>
<script>SettleCurve.wire(document)</script>
```

```css
/* 自己的元件：只挑名字，時長與曲線成對 */
.my-sheet { transition: translate var(--se-dur-std-bounce) var(--se-ease-std-bounce); }
.my-toast { transition: opacity var(--se-dur-quick) var(--se-ease-quick); }
/* ⚠ 一定要放進這個 media query（motion.css 整份都是）*/
@media (prefers-reduced-motion: no-preference) { … }
```

| token | 時長 | 峰值 | 參數 | 給誰用 |
|---|---|---|---|---|
| `quick` | .2s | 1.0000 | spring(0.08, 0) | 出現／淡入（opacity＋scale）|
| `quick-bounce` | .2s | **1.0460** | spring(0.12, 0.3) | hover 時圖示跳一下 |
| `fade` | .35s | 1.0000 | ≈(0.150, 0.00)* | 標籤交換的 opacity／filter／scale |
| `press` | .3s | **1.0098** | ≈(0.145, 0.19)* | 按壓放開（`--se-press`）|
| `std` | .35s | 1.0000 | spring(175ms) | 寬度、旋轉 |
| `std-bounce` | .35s | **1.0222** | ≈(0.195, 0.23)* | 位移（泡泡散開）|
| `slow` | .6s | 1.0000 | spring(0.3, 0) | 高度（手風琴）|

\* 原站 inline style 沒寫參數，`_spring-fit` 格點反推最接近值（誤差 ≤ .0033）。**停點是抄的，參數是推的。**

元件（`window.SettleCurve`）：`Prompt`、`Bubbles`、`Card`（`icon: user|team|card|hook`）、`Disclosure`、`Badge`，加上 `wire(root)` 掛點擊行為。

---

## 選站紀錄

### 為什麼開這個分類（G-19／G-25：配額全滿 ⇒ 量缺席維度）

11-10 之後 41 類全滿、「未定義分類」只有已查明的 `unclassified`／`neobrutalism`／`framer-agency`。
`_gap-2026-11-09.sh` 那晚已量到、但沒開分類的三條是 `linear(` 多停點（b=0 c=34）、`mask-composite`（linear 單站 59）、`backface-visibility`（b=2）。
後兩條單站撐起來；`linear(` 分布在 8 站 —— 但逐條展開，**大部分是 Open Props 帶進來的 `--ease-spring-*` 宣告**（ua-carousel、nerdy-dev 同一套數字），不代表有人在用。

維度的問題是「**從 0 走到 1 的路徑是怎麼算的**」——
與 `scroll-linked`／`view-transitioned` 的分界：那兩類問「動畫的進度由什麼驅動」，這類問「進度對應到多少位移」。

### 本輪掃了哪些站（`_spring-live`，真瀏覽器、1280 寬、捲 4 屏）

| 結果 | 站 |
|---|---|
| 可見元素在用（USE > 0）| **clerk.com 20**（7 條）、nerdy.dev 17（2 條）、open-props.style 10、deno.com 9（1 條）、todoist 2（1 條）、daisyui 1 |
| 只有宣告、頁面上 0 個元素在用 | raycast（`--spring-1`）、motion.dev（`--led-bounce`）、devouringdetails（3 個變數）、vercel（`--tw-ease`）、joshwcomeau（`--spring-easing` 等 3 個）、notion（`--checkbox-surface-exit-easing`）、clerk 的 changelog／blog 內頁 |
| 0 | linear-easing-generator（產生器本身！）、emilkowal.ski、sonner、vaul、animations.dev、rauno.me、family.co、arc.net、tldraw、paco.me、shadcn、jhey.dev、resend、liveblocks、warp、cal.com、pitch、apple、github、svelte、nuxt、tailwindcss、react.dev、bun、figma、dub、railway、framer、linear.app、adaline、basecamp、kirupa、supabase |
| 被擋／讀不到 | stripe（6/6 張表跨源 blocked）、developer.chrome.com 3/5 blocked、gui-challenges 404 |

⚠️ 量測器盲區（G-207）：shadow DOM、iframe、**JS 動畫（WAAPI／Framer Motion 的 easing 不出現在 computed style）**。
emilkowal.ski／vaul／family 這類「以動效聞名」的站報 0，最可能的原因就是彈簧在 JS 裡跑 —— **0 不代表沒有彈簧，代表沒有 CSS 彈簧**，而本分類收的正是後者。

### 為什麼不是另外幾個

| 站 | 排除理由 |
|---|---|
| open-props.style | USE=10 是**曲線展示夾具**（每個 div 就是一條曲線的示範，`transition: all`）—— 規格示範不是 UI 語言（G-133）|
| nerdy.dev | 既有 capture 網域；且曲線就是 Open Props 那套 |
| deno.com | 9 個元素都是同一顆 CTA 的 `--cta-draw-*`，單一元件 ＝ 試用 |
| todoist | 2 個元素、1 條曲線 |

### 為什麼是 clerk.com

- **兩批曲線、兩種來源，都是第一方**：
  - 樣式表 11 條：Tailwind 任意值工具類，**選擇器裡留著原始參數**（`.motion-safe:[transition:opacity_spring(0.08,0)]`）—— 這是建置期把 `spring()` 展開成 `linear()` 的鐵證。`_spring-fit` 用 `spring(visualDuration, bounce)` 解析解（ω0 = 2π ÷ 1.2vd、ζ = 1 − bounce）重算 **11/11，最大誤差 0.0021**
  - page.html inline 8 條：首頁 hero 真的在動的那 20 個元素（Copy prompt 膠囊、頭像泡泡、標籤交換）。參數沒寫，格點反推誤差 ≤ 0.004
- 7 個內頁（user-authentication／components／organizations／billing／nextjs-authentication…）**同樣 USE=20**：是全站共用的 hero 元件，不是單頁特效
- 原站 opacity 不回彈：`_se-orig` ④ 以峰值 > 1.01 判回彈，opacity 11 個、filter 4 個、translate 6 個**全部 0 個回彈**；只有 scale 8 個裡有 1 個（＝`quick-bounce` 那條 1.046）。⚠ 這個門檻下 `press`（1.0098）與 transform 類（1.0222）也算「不回彈」—— 本份 ④ 用的是 > 1.0001，兩個數字的門檻不同

選站前查過的既有判定：`check_prior_verdict.py clerk.com` ✅ 無記錄。
既有文件裡 clerk 出現三次，都是**別的分類的候選**：`retool` 選站表「col-span 6 種 20 次，次選」、`animista` 3D 表「零星效果 ✗」、BACKLOG 10-19 R 組「表單核心軸 0」—— 都不是否決這個維度。

---

## 原站實測

| 項目 | 值 | 來源 |
|---|---|---|
| 曲線數 | 樣式表 11 組（7 種不同停點）＋ inline 8 種 | `_spring-detail`、`_spring-fit` |
| 彈簧模型 | 11/11 條誤差 ≤ .0021 | `_spring-fit` |
| 時長 | 全部是 .05s 的倍數（.2／.25／.3／.35／.4／.6）；比 visualDuration 長 | 同上；**收尾判準未查出**（試過 `|1−x| ≤ δ` 與速度門檻六組，沒有一組 7/7 對上）|
| 拿到多停點的屬性 | opacity 11、scale 8、transform 8、translate 6、filter 4、width 1、`--prompt-press` 1、stroke-dashoffset 1 | `_se-orig` ④ |
| reduce 下 | 20 個帶 inline `linear()` 的元素 transition **全部 off**；祖先 `motion-reduce:**:transition-none!` 用 `!important` 蓋掉 inline | `_se-orig` ③、page.html class |
| 按壓 | `@property --prompt-press { syntax: "<number>"; inherits: true; initial-value: 1 }`、`scale: var(--prompt-press)` | styles.css 逐字 |
| 焦點 | `outline: 2px solid var(--focus-outline)`（gray-950／暗色 white）、offset 2px | styles.css |
| 色 | 純中性冷灰 gray-50…950（色相 233–240）；`--color-purple-500` 在 CSS 19 處、**computed 0** | styles.css、computed.json |
| 字 | h1 56/64 700 -1.96px、h2 32/35.84 600 -.48px、body 16/24 | draft typography |

⚠️ **按壓的過衝沒在原站量到**：`_se-orig` ① 對 Copy prompt 按住 500ms 再放開，`--prompt-press` 全程 1.0000 —— 按鈕帶 `data-react-aria-pressable="true"`（page.html 3 處），推測是 JS 在按下時改 inline 的 `--prompt-press`、而我的合成滑鼠事件沒觸發它 —— **寫入 `--prompt-press` 的程式碼沒讀到，這是推論**。**原站「有回彈曲線」是讀 inline style 讀到的，「按下去會縮」沒有實測證據**。本份的 ⑥ 量的是 bundle 自己。

---

## 偏離（刻意與原站不同的地方）

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 曲線散在工具類與 inline style，同一條在不同元素各寫一次 | 7 條有名字的 token，元件只挑名字 | 本分類的定義：曲線是 token 不是散落的數字 |
| 2 | 按壓量由 JS 寫 inline `--prompt-press` | `.se-prompt:active { --se-press: .94 }`，純 CSS | 本 bundle 不帶 React Aria；`.94` 是**我挑的**（原站 JS 寫入的值未量到）|
| 3 | 頭像是使用者照片 | 灰階色塊、名字只進 `title` | 素材不可散布；縮寫字會被下一顆壓住（看圖第一輪）|
| 4 | 沒有 `@supports not (linear())` 退路 | 退回原站 `--default-transition-timing-function` | Chrome < 113／Safari < 17.2 會丟掉整條 transition 宣告 |
| 5 | inline 那批 reduce 靠祖先 `!important` 關 | 動作整份包在 `prefers-reduced-motion: no-preference` | 效果相同，不需要 `!important` |
| 6 | 原站沒寫 forced-colors | 膠囊／卡片／泡泡改 1px 系統色外框 | 陰影在高對比下消失 |
| 7 | 卡片圖示格是插圖 | 自繪 4 個線稿圖示（16×16）| 素材不可散布 |

---

## 做的過程中抓到的錯（都已修）

| # | 症狀 | 根因 → 修法 |
|---|---|---|
| ① | `_spring-live` 第一版 SyntaxError | 檔頭註解寫了 `--ease-*/--spring-*`，`*/` 把 JSDoc 提前關掉 |
| ② | `_se-orig` 第一版量到 `--prompt-press` 1.0000、`over` 全部 >1 | rAF 在 headless 背景頁不跑（只 27 幀）→ 改 `setTimeout(4)`；`over` 門檻 1.0001 被 1.0003 這種收尾噪音撐過 → 改 1.01 |
| ③ | 我原本以為首頁在動的是樣式表那 11 條 | `_se-probe` 量到 **class 帶 spring 的元素 0 個** —— 那些工具類在首頁沒被用到；真的在動的是 inline style。⇒ 7 條 token 裡有 3 條改用 inline 來源，參數改標「推的」|
| ④ | 主張 ③ 第一版 4/9 | computed 把 `linear(0, .3763, …)` 序列化成 `linear(0 0%, 0.3763 11.1111%, …)`，字串比較必然不等 → 改比展開後的（位置, 值）序列 |
| ⑤ | 主張 ⑥ 第一版「最大 1.0005，要 > 1.004」紅 | **我量錯對象**：曲線峰值 1.0098 是「進度」不是 scale；.94→1 只走 .06，scale 最多 1.0006。改比相對過衝 (max−1)/(1−按住值) ＝ **0.0098**，跟曲線峰值完全一致 |
| ⑥ | 主張 ⑦ 第一版「80.19 → 80.19」 | ⑥ 結束時滑鼠還停在膠囊上，`:hover` 已經把泡泡散開。先把滑鼠移走再量 |
| ⑦ | 主張 ⑫ 第一版亮度 0.0010 | 用正則拆 computed 色字串，`oklab(0.31 0.002 -0.012 / .85)` 被當成 rgb 讀。改成畫進 canvas 讀像素（G-39）|
| ⑧ | 主張 ⑩ 同一份 bundle 量到 2.0／21.6／24.2／26.4 | 只讀「120ms 那一刻」，transition 起跑時間會晃。改 4ms 連續取樣、數中間值個數 |
| ⑨ | 看圖第一輪：卡片與手風琴的**標題＝內文** | `txt()` 先取 `text` 再取 `title`，標題也走它 → 分出 `head()`（title 優先）|
| ⑩ | 看圖第一輪：泡泡裡的縮寫被裁成「:H」「/T」| 泡泡互相壓 1/3，字一定被切 → 拿掉字 |
| ⑪ | 看圖第一輪：暗色膠囊看不出邊 | 膠囊底 gray-900 疊在 gray-950 上 → gray-800；並加主張 ⑫＋植入 `darkflat` |
| ⑫ | 看圖第三輪：泡泡「只剩描邊」| `.se-bubble--N`（0,1,0）輸給 `.se-bubbles > span { background }`（0,1,1）⇒ 四顆全白。**12 條主張全綠**，看圖才抓到 → 選擇器補 `.se-bubbles >`、加主張 ⑬ |
| ⑬ | ⑬ 第一版判「4 種不同色」，植入 `bubblespec` 全綠 | 只壞一顆時是白＋三灰，仍 4 種 —— 斷言沒鑑別力（G-185②）。改成「沒有一顆等於 `--se-surface`」|
| ⑭ | verify 第一輪 1/3：缺 inset 陰影、元件邊框沒生效 | 原站**真的有**：32px 圖示格 `inset-ring-1 inset-ring-gray-900/10`、框架磚 `1px solid #2F3037`。補進 DESIGN.md 與 `.se-card__icon`，不是為了湊 regex |
| ⑮ | DESIGN.md 第一版寫了四句沒查的原因（「17 來自 text-box 補償」「canvas 是粒子」「百分比圓角來自 SVG 包裝」「reduce 由 JS 關」）| 寫完回頭查：第四句是錯的（是祖先 `motion-reduce:**:transition-none!`），前三句查不到 ⇒ 改成「未查」|

---

## 待 Lonck 決定

🔴 **請先看 `assets/preview-ui-kit.png` 決定要不要收**（CLAUDE.md 第 3 條）。
⚠️ 預覽圖是**靜態截圖** —— 本份的識別度在動作上，圖裡只看得到曲線圖與元件外觀。要看彈簧本身得開 `examples/ui-kit.html`（按住膠囊右邊的按鈕再放開、滑過頭像、hover 卡片、點手風琴）。

## 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **曲線以 CSS 變數散佈、且頁面真的在用** | 本份原站曲線散在工具類與 inline，token 是我收斂的 | nerdy.dev（Open Props `--ease-spring-*` 17 個元素在用，但是既有 capture 網域）—— 要找別站 |
| **`@keyframes` 裡的彈簧**（多段 keyframe 模擬過衝）| 本份全是 transition | 未掃 |
| **`linear()` 不是彈簧**（彈跳球、`steps` 以外的分段）| 本份 7 條都是阻尼振盪 | open-props `--ease-bounce-*`（夾具，不能收）|
| JS 彈簧的 CSS 退路 | 本分類排除 JS 彈簧，但「JS 不可用時退回什麼曲線」是真問題 | emilkowal.ski／vaul（量測器 0，未讀原始碼）|
