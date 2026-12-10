# Cutout Lift

> **影子畫在圖的剪影上，不是畫在圖的框上。**

拆解自 [dropbox.com](https://api.example.com) 首頁（zh_TW），擷取 **2026-11-10**。
風格分類 `silhouette-shadow` —— **第 2 份**（第 1 份是 `tail-cast`：浮層＋尖角）。

| | |
|---|---|
| 主題檔 | `systems/dropbox/DESIGN.md` |
| 擷取存檔 | `captures/dropbox/`（1725 元素／1290KB CSS／按鈕 5／卡片 10／CSS 變數 738／四支 probe 齊，dualTheme false）|
| 選站（真瀏覽器）| `node scripts/_ds-live-2026-11-09.mjs <url>...`（tail-cast 那支，本輪再掃 43 站）|
| 候選站逐元素實測 | `node scripts/_ds-svelte-2026-11-10.mjs <url>`（列出每個 drop-shadow 元素包著什麼媒體、落在什麼底上，並比 drop／同參數 box／none 三張截圖的像素差；`SHOT=1` 存圖）|
| 示意圖產生 | `~/.hermes/hermes-agent/venv/bin/python scripts/_cl-visual-2026-11-10.py` → `assets/visuals/stack.png`（**自繪**，不是 Dropbox 素材）|
| 主張驗證 | `node scripts/_cl-claims-2026-11-10.mjs` → **12/12** |
| 負向控制 | `bash scripts/_cl-negctl-2026-11-10.sh` → **13/13**（12 個植入各紅在預期那條＋baseline 全綠；`code_freeze_guard` 包著跑，全程程式碼未變）|
| 預覽圖 | `node scripts/shoot-bundle.mjs cutout-lift --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/cutout-lift/styles.css">
<script src="bundles/cutout-lift/components/components.bundle.js"></script>

<!-- 去背 PNG：影子在外層，圖本身什麼都不寫 -->
<div class="cl-cutout cl-cutout--firm"><img src="ui-cutout.png" alt="…"></div>

<!-- DOM 疊三層：每層只有底色與圓角，影子仍只有外層一道 -->
${CutoutLift.Cutout({ content: CutoutLift.Stack({ title: '分享「秋季提案」' }) })}

<!-- 一整段：左文右圖 -->
${CutoutLift.Plank({ eyebrow: '安全分享', title: '自己決定誰能看', text: '…', action: { text: '了解更多', href: '#', variant: 'outline' } })}
```

| 旋鈕 | 預設 | 作用 |
|---|---|---|
| `--cl-cast-x/y/blur` | 0 / 16px / 32px | 原站兩組 drop-shadow 共用的幾何 |
| `--cl-cast-color` | `rgb(0 0 0 / .1)` | 柔影（原站 `_mediaDropShadow`）|
| `.cl-cutout--firm` | `.3`（>=1024）| 原站分享 UI 合成圖那組；768–1023 退回 .1 |
| `.cl-rise` ＋ `.is-visible` | translateY(300px) → 0，.75s | 原站分享 UI 的入場；reduced-motion 直接到位 |
| `.cl-plank--inverse` | — | 反白段：影子歸零（本份選擇，見下方偏離）|

元件（`window.CutoutLift`）：`Cutout`、`Stack`、`Button`、`Plank`。

---

## 選站紀錄

### 為什麼是這個方向（G-153：補第一份的空洞）

`tail-cast` README 結尾「第 2 份」表列了四個空洞：clip-path 箭頭、**透明 PNG／去背圖的影子**、SVG 圖示的影子、文字 drop-shadow。
第一份只有 UI 浮層的尖角；而 drop-shadow 在網頁上最常見的「沿輪廓」用途其實是**去背的產品圖** —— 這正是第一份沒碰的。

### 本輪掃了哪些站（`_ds-live`，真瀏覽器、1280 寬、捲 4 屏、只看 light DOM）

| 結果 | 站 |
|---|---|
| 非矩形輪廓 > 0 | **dropbox**（CLIP 3、IMG 1）、svelte.dev（IMG 2、CLIP 1、TEXT 1）、bun.sh（SVG 4）、react.dev（SVG 4）、notion（IMG 3）|
| 0 | floating-ui、tippy、mantine、apple airpods、ark-ui、atlassian.design、chakra、mui、nintendo、pokemon、duolingo、deno、nuxt、mozilla firefox、mailchimp、toggl、headspace、warp、tailwindcss、framer、arc.net、nothing.tech、teenage.engineering、play.date、fairphone、allbirds、liquiddeath、discord、slack、github、spotify、sanrio、ritual、logitech |
| 被擋（「請稍候」）| lego、raspberrypi、lush —— **0 不代表沒有** |

⚠️ 量測器盲區照舊（G-207）：shadow DOM、iframe、canvas 看不到。

### 為什麼不是 svelte.dev（它在 `_cand-2026-09-26.sh` 評估過，那次是別的分類）

`_ds-svelte-2026-11-10.mjs` 逐元素量：

| 元素 | 包著什麼 | drop vs 同參數 box 差 | 判 |
|---|---|---|---|
| 2 個截圖連結 | `<img>` avif，**不透明矩形**（radius 4）| 0 / 3,167 px | 等同 box-shadow |
| video-player | 16:9 mp4（不透明）| 66,190 px | 差異來自影片 `radius 0` 與外框 `radius 4` 的錯位，**不是剪影** |
| h2「used by companies…」| 文字 | 0（影子色＝底色 `#1C1E22`，是「挖空」效果）| 屬於「文字 drop-shadow」空洞，另案 |

⇒ svelte 沒有任何一個 drop-shadow 是畫在透明輪廓上。

### 為什麼是 Dropbox

四個 drop-shadow 都包著**有 alpha 的媒體**：

| 元素 | 媒體 | 規則 | drop vs box 差 |
|---|---|---|---|
| `_mediaDropShadow` ×3 | `dropbox-home-{find,organize,share}-ui-transparent-*.webm`（帶 alpha 的 UI 影片）| `@media (min-width:768px)` `drop-shadow(rgba(0,0,0,.1) 0 16px 32px)` | 1,510／6,087／21,590 px |
| `_shareUiMedia` | `productvisual-security-pv-2496x2120-zh_TW.png`（**RGBA**：alpha=0 **24.9%**、255 72.2%、半透明 2.9% —— `curl` 下來用 PIL 量）| `@media (min-width:1024px)` `drop-shadow(rgba(0,0,0,.3) 0 16px 32px)` | **42,615 px** |

Claude 看三格對照截圖（drop／box／none）的描述：「三層圓角矩形錯開，整體輪廓是不規則的階梯狀剪影 … box-shadow 變成整個 bounding box 的單一矩形暈，右緣／下緣出現一條直的淺色帶，明顯壓在原本透明的區域上」。

選站前查過的既有判定：`dropbox` 在 `captures/*/meta.json`、`_gap*`／`_cand*`、BACKLOG、KNOWN-ISSUES、AGENT-LESSONS、既有 bundle README **全部零命中**。`capture.mjs` 內建的否決關卡也放行。

---

## 原站實測

| 項目 | 值 | 來源 |
|---|---|---|
| 影子層 computed | `filter: drop-shadow(...)`、`background-color: rgba(0,0,0,0)`、`box-shadow: none`、`border-radius: 0` | `_ds-svelte` 線上 |
| 影子落在什麼底上 | 3 個在白 plank（`_plankFrame` #FFF）、分享 UI 祖先全無底色 | 同上（`plankBg`）|
| 斷點 | <768 無規則（不投影）；768 起柔影；分享 UI 1024 起 | `captures/dropbox/styles.css` 規則外層的 `@media` |
| 頁面底 | `#F7F5F2`（`--color__core__secondary`），plank 白 | draft.json theme／colorVars |
| 主色 | `#0061FE`；hover `#0057E5`、active `#0050D0` | colorVars |
| 字 | `#1E1919`；faint `#524A3E` @ .82 | colorVars |
| 字級 | h1 40/48 500（<768 32）、h2 20/24、h3 18、p 16/24 | draft typography、responsive.json |
| 按鈕 | 2px 同色邊框、圓角 12（nav）／16（CTA）、底色 `.1s cubic-bezier(.4,0,.6,1)`、focus `box-shadow: 0 0 0 3px #428BFF` | draft components、interactionStates |
| 按鈕箭頭 | hover／focus-visible `translateX(8px/2)`，`.3s`，reduced-motion `none` | `.dwg-button2__icon--end` |

---

## 偏離（刻意與原站不同的地方）

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 去背媒體是 Dropbox 的產品截圖與影片 | **自繪** `stack.png`（PIL 幾何，同樣是三層錯開＋一顆半透明膠囊）＋ DOM 版 `Stack()` | 素材是 Dropbox 的，不可散布；本份要保留的是「怎麼投影」不是「投什麼」|
| 2 | 字型 Sharp Grotesk／Atlas Grotesk | 原站堆疊自己的系統字退路，`.no-webfonts` | 商用授權 |
| 3 | 原站沒有深底上的去背媒體樣本 | 反白 plank 裡 `filter: none` | **本份的選擇，不是實測**：黑影在 #1E1919 上看不見、只會讓剪影邊緣發髒 |
| 4 | 原站沒寫 forced-colors | 高對比下 `filter: none`、疊層加 1px `CanvasText` 外框 | 影子在高對比下沒有意義；層次改用線 |
| 5 | 分享 UI 入場靠 JS 加 `_mediaContainerVisible` | `.cl-rise.is-visible`（class 由使用者自己掛）| 本 bundle 不帶 IntersectionObserver |

---

## 做的過程中抓到的錯（都已修）

| # | 症狀 | 根因 → 修法 |
|---|---|---|
| ① | 主張② 第一版紅：drop 254.7／none 255.0／**box 255.0** —— box-shadow 也沒讓「透明角落」變暗 | 我量的是**圖框內**的透明角落，而 box-shadow 只畫在 border box **外面**。主張本身的描述就錯了（「透明角落會出現方影」）。改量「圖框右緣外、緊鄰透明段」那一條：box 232.5 vs drop 255.0。例頁與 CSS 註解的說法同步改成「透明的那一側，框外照樣一條方影」|
| ② | 主張⑧ 第一版紅：box 格反而比 ✅ 格**亮** | 用 `.cl-stack` 的相對座標取樣 ⇒ 量到照片層自己的邊（不同格的層位置因 figure 寬度不同而偏移）。改成讀每格實際 `photo`／`dialog` 的 rect 再取樣 |
| ③ | 預覽圖：選單層蓋掉半顆藍色主按鈕、反白段高亮列變深藍 | Claude 看預覽圖抓到。主按鈕移到對話框左下；高亮改不透明淡藍（半透明在反白段會透出深底）|
| ④ | verify 特徵 CSS 2/3「缺互動位移 transform」| **原站真的有**（`.dwg-button2__icon--end` hover 推 4px）—— 我第一版漏收。補進 `.cl-btn svg`，不是為了湊 regex |
| ⑥ | 第二輪預覽圖：三格對照的選單層超出欄位右緣、第三格被畫布切掉 | Claude 看圖抓到；實量 `.cl-stack` 348 寬、選單畫到 442。**隱式 grid 欄是 `auto`，被子層的 % 寬／% margin 反推撐大**。`.cl-stack` 補 `grid-template-columns: minmax(0,1fr)` 後選單 224..356 落在 stack 32..363 內 |
| ⑤ | 例頁「每層各一道」那格，Claude 說「遮住說明文字分不出 A 和 C」| 量化：對話框左緣外（壓在照片上）一層 121.8 vs 每層 109.6 —— 差異是真的但小（.35 的影子投在已經很深的照片上）。⚠ **視覺上仍偏弱**，留給 Lonck 看圖判 |

---

## 待 Lonck 決定

🔴 **請先看 `assets/preview-ui-kit.png` 決定要不要收**（CLAUDE.md 第 3 條）。
特別要他判的：「每層各一道 drop-shadow」那格對照，數字有差但肉眼不明顯（上方偏離表 ⑤）。

## 第 3 份（還沒補的空洞）

| 方向 | 狀態 |
|---|---|
| clip-path 箭頭 | ant.design 已收（gutter-hold）；本輪 43 站沒找到別站 |
| SVG 圖示／logo 的影子 | bun.sh、react.dev 各 4 個（logo），未逐元素驗 |
| 文字 drop-shadow（挖空字）| svelte.dev h2：影子色＝底色，做成「把背後網格挖掉」—— 量測器分成 TEXT，未做 |
