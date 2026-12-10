> **公開版**：此 repo 為作品展示用的公開版本，已移除環境設定檔、內部伺服器位址、帳號密碼、個資與內部文件，API 位址改以 `api.example.com` 代替，不保留原始 git 歷史，因此無法直接連線執行。

# Design Library

收集 UI 主題樣式 → 拆解成 design tokens → 供 claude-design 取用的個人資產庫。

> ## 🔴 動手之前：這裡的規矩優先於任何 skill（2026-09-09 立）
>
> 如果你載了 `design-system-extraction` 之類的 skill，**那是通用方法，不是本專案的流程。**
> 衝突時一律以本 repo 為準，因為這裡的每條規矩都是被實際失敗餵出來的。
>
> **動手前依序讀完這三份，一份都不能跳：**
>
> | 檔案 | 讀它是為了 |
> |---|---|
> | 本 `README.md` | 完整流程（尤其下面那段「為什麼只抓首頁不夠」）|
> | `AGENT-LESSONS.md` | 33 條踩過的雷。**寫 DESIGN.md 前必讀**，它是品味校準層 |
> | `KNOWN-ISSUES.md` | 已知但還沒修的東西，避免重複回報 |
>
> **踩雷紀錄（G-30）：** 2026-09-09 拆 omnira 時，我載了 skill 就直接開跑，
> 交付時宣稱「四頁全查」，實際上**四支 probe 一支都沒跑** ——
> 多頁面版面、互動元件、RWD 斷點、雙主題全部缺席，而報告讀起來像是量過的。
>
> **判準：skill 是我帶進來的，README 是這裡長出來的。**

## 目錄結構

```
design-library/
├── captures/          agent 1 的產出：每個站一個資料夾，離線存檔
│   └── <slug>/
│       ├── meta.json       來源、抓取時間、風格分類、選它的理由
│       ├── computed.json   結構化視覺證據（配色/字體/按鈕/卡片/間距/hover）
│       ├── page.html       算繪後的完整 DOM
│       ├── styles.css      所有 stylesheet 彙整
│       ├── viewport.png    首屏截圖
│       ├── full.png        整頁截圖
│       ├── mobile.png      手機寬度截圖
│       │
│       │   ↓ 以下四份由 probe-all.mjs 產出，缺一份就不算擷取完成
│       ├── page-patterns.json  多頁面版面規則（內頁跟首頁長得不一樣）
│       ├── interactive.json    互動後才出現的 UI（下拉/Modal/Tooltip/手風琴）
│       ├── responsive.json     斷點值與換版時實際改了什麼
│       └── theme-modes.json    深淺兩套色票
├── catalog/
│   └── index.json     總目錄，含 extracted 旗標（是否已拆解）
├── systems/           agent 2 的產出：DESIGN.md 格式的主題檔
└── scripts/
    ├── capture.mjs       搜集器（agent 1）—— 只看首頁的靜態畫面
    ├── probe-all.mjs     🔴 四支 probe 的總入口，補上 capture 看不到的東西
    ├── probe-pages.mjs       └ 多頁面
    ├── probe-interactive.mjs └ 互動元件
    ├── probe-responsive.mjs  └ RWD
    ├── probe-theme.mjs       └ 雙主題
    ├── extract.mjs       拆解器（agent 2 的機械部分）
    ├── preflight.mjs     寫 DESIGN.md 前的強制關卡（BLOCK / WARN / INFO）
    ├── verify.mjs        驗證器（agent 3）
    ├── audit-render.mjs  開真瀏覽器量 computed style（check-bundles 抓不到的）
    ├── verify-fonts.mjs  字型真的載入且算繪得出來（不靠寬度猜）
    ├── verify-motion.mjs 動作層：token 有值、reduced-motion 有降級、
    │                     且「不載入 motion 版面不變」的選配承諾成立
    └── status.mjs        狀態總覽 + 配額稽核（curator）
```

## 🔴 為什麼「只抓首頁」不夠（2026-08-28）

`capture.mjs` 做的事是：**打開首頁、截圖、讀 stylesheet**。它從來沒有：

- 點開任何東西（下拉、Modal、手風琴 → 完全不在資料裡）
- 走進任何內頁（文章頁、列表頁、表單頁的版面規則跟首頁完全不同）
- 量過斷點在哪裡換版（只存了 1440 和 390 兩張圖）
- 切換過深淺主題

**四支 probe 就是補這四個洞的，而且早就寫好了** ——
但它們一度不在這份 README 的流程裡，所以沒有人記得跑。

實測 15 站的覆蓋率（2026-08-28）：RWD 14/15、雙主題 14/15、
**互動元件只有 7/15、多頁面只有 7/15**，而昨晚自動產出的 ibm **四項全空**。

> ⚠️ **能力寫好了不等於能力被使用。沒進流程的步驟等於不存在。**
> 這跟同日發現的另外兩起（推播日期判斷 bug、Gmail token 失效）是同一個病：
> **沒有人負責問「該做的都做了嗎」。**


## 用法

```bash
cd ~/AIAgent/design-library/scripts

# 0. 先看現況：每份走到哪、還缺哪些分類
node status.mjs
node status.mjs --quota        # 只看配額缺口
node status.mjs --stale 180    # 超過 180 天沒更新的

# 1. 抓取
node capture.mjs https://example.com --slug example --style brutalism --note "選它的理由"
node capture.mjs --batch my-list.json

# 1.5 🔴 四支 probe（缺一支就不算擷取完成）
node probe-all.mjs example         # 跑這站缺的
node probe-all.mjs --check         # 只檢查，列出全庫缺漏（exit 1 = 有缺）
node probe-all.mjs --all           # 補齊全庫

# 2. 拆解成 draft.json
node extract.mjs example
node extract.mjs --all

# 3. agent 讀 draft.json + 看截圖，寫成 systems/<slug>/DESIGN.md
#    （命名、rationale、特徵 CSS 需要判斷，腳本刻意不猜）

# 4. 驗證還原度（產 report.md + report.json + probe.png）
node verify.mjs example
node verify.mjs --all

# 5. 匯出
cd ../systems/example
npx -y @google/design.md lint DESIGN.md
npx -y @google/design.md export --format css-tailwind DESIGN.md > theme.css
npx -y @google/design.md export --format dtcg DESIGN.md > tokens.json
```

`status.mjs` 掃的是**實際檔案**（不信任 catalog 旗標），會回報四階段流轉
`captured → extracted → designed → verified`、下一步該跑什麼指令、
配額缺口、疑似重複（色票重疊 ≥60% 且同明暗模式）、過期資產，
並依實況同步 `catalog/index.json`。

批次清單格式：

```json
[
  { "url": "https://api.example.com", "slug": "名稱", "style": "風格分類", "note": "理由" }
]
```

## 風格配額

**目的是避免 Library 長歪。** 不要用「找好看的」當任務，要用「填空缺」——否則會一路往深色＋大字＋滾動動畫傾斜，因為設計獎站首頁全長那樣。

每類配額 2-3 個：

| 分類 slug | 特徵 |
|---|---|
| `swiss-minimal` | 網格嚴謹、無襯線、大留白 |
| `brutalism` | 粗邊框、原始 HTML 感、高對比 |
| `editorial` | 襯線標題、雜誌感、閱讀優先 |
| `terminal-mono` | 全等寬、CLI 質感 |
| `retro-game` | 像素字、硬邊、多階色 |
| `neumorphism` | 柔和凸起、低對比陰影 |
| `glassmorphism` | 模糊透明層 |
| `memphis-y2k` | 撞色、幾何塗鴉、螢光 |
| `japanese-minimal` | 細線、淡色、大量呼吸感 |
| `corporate-neutral` | 藍灰、資訊密集、可信賴感 |
| `organic-handdrawn` | 不規則邊、插畫、暖色 |
| `dark-tech` | 霓虹光暈、漸層、發光邊 |

**來源也要分散**，否則同樣會偏：

- 設計獎站（Awwwards、Godly、SiteInspire、Land-book）→ 實驗性風格
- Brutalist Websites、Minimal Gallery → 極端風格
- **實際產品站 / 政府機構站** → 企業中性、資訊密集（設計獎站永遠沒有這種）
- 獨立部落格、線上雜誌 → 編輯排版

## DESIGN.md 的雙層寫法

**這是這套 Library 的核心約定。**

DESIGN.md 的 component 白名單很窄，只吃 `backgroundColor`、`textColor`、`typography`、`rounded`、`padding`、`size`、`height`、`width`。

但真正決定風格識別度的東西幾乎都不在裡面——GOV.UK 的黃底黑字焦點狀態、按鈕底部 3px 實心陰影、SNES 的三層 inset 邊框、關閉抗鋸齒。只存標準 token 的話，還原出來會是「配色對但完全沒有那個味道」的東西。

所以每個主題檔分兩層：

- **YAML front matter** → 標準 token。能被 `design.md` CLI 驗證、能匯出 Tailwind / DTCG、跨專案通用
- **Markdown body 末段「特徵 CSS」** → schema 裝不下但決定識別度的東西，寫成可直接複製的 CSS 片段

不要為了塞這些東西去擴充 YAML schema——自訂欄位會讓 lint 跳 `unknown-key`，也失去和其他工具的相容性。寫在 body 反而是 `popular-web-designs` 的既有做法，claude-design 讀得懂。

參考範例：`systems/gov-uk/DESIGN.md`（lint 0 errors）

## extract.mjs 的職責邊界

腳本只做**機械推導**：色彩正規化（含 `lab()`/`oklch()` → hex）、依角色分類、對比計算、間距/圓角尺標反推、元件樣式彙整、特徵 CSS 蒐集。

刻意**不做**命名、rationale、Do's and Don'ts——那需要判斷，是 agent 的工作。`draft.json` 裡的 `todoForAgent` 就是留給 agent 的填空欄位。

`warnings` 欄位會主動說出哪裡資料不足（沒抓到按鈕、accent 可疑、間距不規則、對比不足），agent 應該據此決定要不要回去看截圖人工判讀。

## capture.mjs 的技術重點

零外部相依：用 Node 內建 fetch + WebSocket 直接講 CDP，不需要 puppeteer/playwright。

擷取器（在瀏覽器內執行）處理了這些真實世界的陷阱：

1. **配色用「首屏可見交集面積」加權**，不是元素總面積。否則頁尾的大塊深色區塊會蓋過首屏主色，導致淺色站被判成深色站。
2. **字體堆疊排除 CJK fallback**。抓英文站時瀏覽器會套用本機的 PingFang TC，那是本機字體不是設計選擇；只在頁面真的有 CJK 內容時才保留。
3. **字體統計只算文字葉節點**，不是所有元素，避免容器 div 灌票。
4. **按鈕過濾誤判**。很多站的導覽連結帶 `role=button` 或 class 含 button，但無背景無邊框無內距——那是純文字連結。要有背景或邊框，才算按鈕。同樣式的按鈕會去重。
5. **圓角正規化**。`3.35544e+07px`、`9999px`、`50%` 都代表全圓，統一標成 `pill/full`。
6. **背景色保底**。有些站背景畫在 `html`/`body` 上，子元素全是透明的，會導致 backgrounds 是空陣列——這時直接取 body/html 的實際背景色。
7. **hover / focus 從 CSS 規則直接讀**。computed style 抓不到 hover，但 hover 是設計系統的一部分，所以掃 stylesheet 找 `:hover`/`:focus` 規則。
8. **自動關閉 cookie 橫幅**。否則它會遮住真正的設計，也污染配色統計。只點 accept 類按鈕，不點 reject；殘留的 fixed/sticky 橫幅直接移除。
9. **捲動一輪觸發 lazy-load** 再回頂端截圖。
10. **按鈕偵測不靠 class 名稱**。用雜湊 class 的站（styled-components / CSS modules）選 `class*="button"` 會全漏；改成掃所有互動元素，再用視覺特徵（有背景/邊框/描邊陰影 + 尺寸合理 + 短文字）過濾。實測 Vercel 從 1 個變 6 個，brutalist 站正確回報 0 個（該站真的只有底線連結，沒有按鈕）。
11. **排版取「最具代表性的可見實例」**，不是 `querySelector(tag)` 拿第一個。有些站第一個 `<p>` 是隱藏的。實測 gov.uk 從 2 個元素變 8 個。
12. **透明背景不轉成 `#000000`**。否則「無背景的按鈕」會被記成黑底，還算出 1.07 這種假對比值。現在透明就是 `null`，對比改拿頁面底色當基準並標記 `contrastBasis`。

## verify.mjs 的驗證邏輯

**核心洞見：token 全對 ≠ 還原成功。**

SNES 那份第一次驗證時，色票和字級全部正確，但探針頁看起來完全沒有 SNES 的味道——沒有立體邊框、沒有厚度、沒有像素字。因為那些全在特徵 CSS 裡，而第一版驗證器只檢查「DESIGN.md 裡有沒有寫這段文字」。

所以驗證器做的是：

1. 用 YAML token 生一頁**探針頁**（固定版面，只有樣式來自 token）
2. **把 Markdown body 的 css 區塊真的注入探針頁**（自動過濾掉「不要做的事」的反面示範）
3. 用 CDP 量測探針頁的實際 computed style
4. 跟原站 `computed.json` 做數字比對

比對項目與容差：

| 項目 | 方法 | 容差 |
|---|---|---|
| 色彩 | CIEDE2000 色差 | ΔE<2 肉眼難辨、<5 可接受 |
| 字級 | 百分比差異 | ±5% |
| 行高 | 無單位比值差 | ±0.15 |
| 圓角 | 完全比對 | 零容差（圓角是風格特徵） |
| 特徵 CSS | **寫了 + 實際生效** | 兩者都要 |

最後一項是關鍵：特徵 CSS 不只檢查有沒有寫，還會量測注入後 `box-shadow`/`background-image`/`border` 有沒有真的出現在元素上。**寫了但選擇器對不上等於沒寫**——gov-uk 第一版就是這樣，報告直接指出「有寫但沒生效」。

### 寫特徵 CSS 時的選擇器約定

探針頁的元素同時帶 `class` 和 `data-comp`，所以特徵 CSS 要寫成雙選擇器才驗得到：

```css
.panel, [data-comp="panel"] { ... }
.btn, [data-comp="button"] { ... }
```

### unverifiable：不是失敗，是無從驗證

擷取器每個 HTML 標籤只留**一個代表實例**，所以：

- 原站有側欄 h2（22px）和文章 h2（26px），資料裡只會有一筆
- DESIGN.md 定義了 body-sm/md/lg 三級，但原站只擷到一種內文尺寸

這些情況字級對不上是必然的，**不代表拆解錯誤**。驗證器會標為 `unverifiable` 並在報告分開計算，交給 agent 目視判斷，避免報一堆假錯淹沒真問題。

## 已知限制（重要）

- **漸層色不會進 palette**。`extract.mjs` 的色彩統計只收 `backgroundColor`，元件若用 `linear-gradient` 當背景，那些色階不會出現在色票裡。SNES 那份的面板三階色（`#3B2F63`/`#2B2150`/`#211A41`）就是這樣漏掉的——當時靠原站自己的 CSS 變數救回來，但**抓外部站沒有這種好運**。寫 DESIGN.md 前務必檢查 `draft.json` 的 `signature.css.gradients`。
- **`orphaned-tokens` 警告是雙層寫法的必然副作用**。只出現在特徵 CSS 裡的顏色（邊框亮暗色、goldHigh/Low）lint 看不到，會警告「定義了但沒被引用」。SNES 那份有 9 個這種警告，**是預期行為，不用修**。


- 跨網域 stylesheet 若無 CORS 標頭讀不到 `cssRules`，會嘗試用 fetch 補，仍失敗則在 styles.css 留註記
- 需要登入的頁面抓不到
- 純 canvas / WebGL 算繪的站，computed style 拿不到東西
- `full.png` 上限 12000px 高

## 流程定位：四個角色

**找 → 拆 → 造 → 驗**

| # | 角色 | 代號 | 負責 | 主要工具 | 產出 |
|---|---|---|---|---|---|
| 1 | **搜集者** | `scout` | 找站、離線存證、判斷值不值得收 | `capture.mjs` | `captures/<slug>/` |
| 2 | **拆解者** | `analyst` | 讀 captures，推導 token 與風格識別度 | `extract.mjs`、`probe-*.mjs`、`preflight.mjs` | `systems/<slug>/DESIGN.md` |
| 3 | **打造者** | `builder` | 依 DESIGN.md 做出可用的元件庫 | `embed-fonts`、`add-theme-api`、`check-bundles`、`audit-render`、`verify-fonts`、`verify-motion` | `bundles/<name>/` ＋ zip |
| 4 | **驗證者** | `auditor` | 拿成品對回凍結的 capture，量差異 | `verify.mjs`、`audit-*.mjs` | `systems/<slug>/report.md` |

> 🔴 **第 3 個角色是 2026-09-09 才補上名字的，但它一直都在做事。**
> 舊版 README 只寫三個角色，於是 `bundles/` 的 32 個成品、30 個 zip、
> 六支專屬工具全都沒有流程定位 —— 而今天修的低對比、缺字型、
> motion 層問題**全部出在這一段**。
> 沒有名字的階段不會有人檢查它。

### 🔴 第 4 個角色的盲點：驗「像不像」不等於驗「好不好用」

`verify.mjs` 量的是**重現度**（色彩 ΔE、字級差、圓角數、污染）——
它回答「這個 bundle **像不像原站**」。

⚠️ **它完全不驗可用性。** 一個 bundle 可以 ΔE 全綠、圓角一個不差，
同時按鈕小到手機點不到、focus 狀態根本沒寫。

**交付前另外跑一次 [`UX-CHECKLIST.md`](UX-CHECKLIST.md)**
（10 個 UX 面向，最小版只有 5 題）。

🔴 **那是人工清單，刻意不做成腳本** ——
「選項是不是太多」沒有閾值，硬做只會產生一個**永遠報 0 的檢查**，
而 0 正是我期待的數字，所以永遠不會被懷疑。
可量的那幾項（觸控尺寸 44px、`:focus-visible` 存在、
顏色非唯一提示）列在該檔末尾，**應該進 `verify.mjs`**。

完整法則說明：`~/Obsidian/04-Resources/介面驗收的10個UX法則.md`

claude-design 是最後**消費**這份資產的人，不是流程中的一站。

### 資產的生命週期（`meta.json` 的 `lifecycle`）

不是每份 capture 都要走完四段。三種終止狀態要**明確聲明**，
不能靠「做到哪一步」推斷：

| lifecycle | 意思 | 例子 |
|---|---|---|
| （不填） | 正常流程，會往下走 | 多數站 |
| `reference` | 別份資產的證據頁 | `omnira-about/works/contact` 是 `omnira-home` 的佐證，四頁一起抓才驗得出間距基數 |
| `rejected` | 實測後否決，理由寫在 `note` | `excalidraw`（手繪感在 canvas 不在 CSS）、`gumroad`（已改版，不再是 neo-brutalism） |
| `scratch` | 臨時比對用 | `am-btn-probe` |

⚠️ **為什麼需要這組詞彙：** 在此之前 `stage` 只有「做到哪一步」四級，
上述 7 份資產只能顯示成「卡在 extracted」。
我自己就因此得出「9 站待拆」的錯誤結論 —— **實際只有 2 站**。
報表的詞彙不足，會讓看的人得到錯誤結論。

## 收藏策略：某個時間點的設計（2026-09-09 定案）

**這個庫收藏的是「某個時間點的設計」，不是「當下的網站」。**

bundle 是成品，`captures/<slug>/` 是它的來源證據。原站之後改版與這份成品無關。

因此 verify 的問句是「這份 bundle 符合**它自己那份 capture** 嗎？」，
不是「符合現在的原站嗎？」。

### capture 預設凍結

`meta.json` 的 `frozen: true` 會擋住重抓，避免靜默覆蓋 bundle 依據的基準。

```bash
# 看原站現在長什麼樣，不寫檔
node scripts/capture.mjs <url> --slug x --style y --dry-run

# 真的要換基準（理由記進 meta.updateLog，永遠查得到）
node scripts/capture.mjs <url> --slug x --style y --update "為什麼要換"
```

⚠️ **為什麼需要這道防線：** 全庫 36 個線上站，vercel.com 只花 11 天就從
淺色改成深色。2026-09-09 我為了驗證底色修正重抓 17 站，其中 vercel 的基準
被靜默換掉，verify 因此報了兩項 ΔE 破百的「失敗」——**那不是 bundle 的問題，
是尺換了**。那次靠極端差異才被發現；若只是把字級 16px 調成 15px，會靜默通過。

### 原站改版了怎麼辦

開新 slug（例如 `vercel-dark`），**不要覆蓋既有那份** —— 改版後的設計
是另一套東西，覆蓋等於刪掉一份已經做好的成品。

### 🔴 選站前必查：這個站以前被判過什麼（G-143）

選站的前提驗證有**兩個獨立的問題**，缺一不可：

| | 問什麼 | 怎麼查 |
|---|---|---|
| ① 技術訊號 | 這個站**有沒有**這個技術？ | `curl` 服務端 CSS 數關鍵字命中 |
| ② **既有判定** | 這個站**以前被判過什麼**？ | `check_prior_verdict.py` |

```bash
# exit 3 = 有否決記錄，讀完理由再決定
python3 scripts/check_prior_verdict.py "https://example.com/"

# 掃全庫既有的否決清單（目前 10 個）
python3 scripts/check_prior_verdict.py --audit
```

**`capture.mjs` 已內建這道關卡**：抓到有否決記錄的網域會在
**開瀏覽器之前** `exit 4` 中止。要推翻既有判定就加 `--force-recapture`，
並在 `--note` 寫明推翻的理由。

⚠️ **為什麼需要這道防線：** 2026-10-01 我花了一整晚做
`anchor-positioning.oddbird.net` 的 bundle（驗證 12/12、負向控制 6/6、
截圖驗到像素），**然後才發現這個站在 09-23／09-24 已兩度被否決**，
`captures/oddbird-anchor/meta.json` 明寫「不應做成 bundle」。

🔴 當時我**做了**前提驗證，但只做了①。而②的記錄只存在於一個
我沒有讀的 JSON 欄位裡 —— 而且我換了 slug
（`oddbird-anchor` → `tether-stack`），於是四道關卡全部靜默放行：

- `capture.mjs` 不會說「這個 URL 抓過了」
- `status.mjs --quota` 只看 `style` 欄位，看不到 note 裡的否決
- 目錄名不同 ⇒ 沒有檔案衝突
- 檔名不同 ⇒ 沒有覆蓋警告

🔴 **判準是網域不是 slug** —— 同一個站可以有無限多個 slug，
但只有一個網域。

⚠️ 而且**越是技術訊號強的站越危險**：技術訊號強正是它當初被抓來評估的原因，
而否決理由（「是規格示範夾具、不是可取用的 UI 語言」）跟技術強弱無關。
只做①的話會越查越有信心。

### 報告會寫出基準來源

```
比對基準：2026-08-29 的 capture（已凍結）　距今 11 天
```

超過 30 天會附上警告與查看原站現況的指令。少了這行，紅字會被誤讀成
「bundle 做錯了」。

### 五個「人工聲明」機制（判準用聲明，不用推斷）

有些事情工具**推斷不出來**，只能由人宣告。所以 `verify.mjs` 開了五個
frontmatter 欄位讓人明確聲明 —— 🔴 **每一個都要填理由，否則不生效**
（沒有理由欄，聲明就會變成萬用消音器）。

| 欄位 | 用途 | 為什麼工具判不出來 |
|---|---|---|
| `themeReinterpretation` | 刻意換主題方向（原站淺色，bundle 做深色） | 「刻意」與「做錯」在數據上長得一樣 |
| `builderChrome: framer\|webflow\|wix` | 陰影來自建置器徽章不是設計 | 徽章的 CSS 跟真設計混在同一份 |
| `inkOverride` ＋ `inkOverrideWhy` | 內文色四判準全否決時人工指定 | 🔴 **「哪一段是內文」是編輯決策，不是視覺屬性** |
| `excludeColors` ＋ Why | 排除第三方元件色（如 AWS cookie 橫幅） | 那些色在統計裡是真的，只是不屬於這個設計 |
| capture `meta.lifecycle: reference\|rejected\|scratch` | 標記這份 capture 的身分 | 「技術合格但審美被否決」需要人來判 |

⚠️ 實作在 `scripts/verify.mjs`（`inkOverride` 見 L614 附近的註解）。

⚠️ **加 `ok: null` 第三態時所有消費端都要改** —— 分母要排除、issues 過濾
要用 `=== false` 不可用 `!x`（2026-09-09 一天內踩三次）。

### 要用新的 CSS 特性之前先驗支援度

```bash
node scripts/css-support-check.mjs          # 人看的表
node scripts/css-support-check.mjs --json   # 給其他腳本用
```

🔴 **為什麼需要這道：CSS 不支援的屬性是靜默忽略** —— 不報錯、不 fallback、
不進 console。抄到草案階段的語法，症狀是「開發機正常、使用者打開就壞」。

2026-09-10 實測（Chrome 152，49 個特性）：

```
合計 46/49 在本機可用
  ✅ 可放進 bundle（Baseline wide/newly）：30 項
  ⚠️  本機能跑但別人可能沒有：16 項 —— 用了要加 @supports 降級
```

⚠️ **46 減 30 = 16 個陷阱。** `CSS.supports()` 只能回答「這台機器支不支援」，
回答不了「該不該用」—— 所以腳本裡每一項都人工標了 Baseline 狀態
（`wide` / `newly` / `chrome` / `draft`），**那份標記有到期日，用前重新確認**。
