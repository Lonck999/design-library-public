# Paper Trail

> **紙沒有滑鼠、沒有捲軸、沒有點擊。
> 螢幕上「藏起來等你點」的東西，在紙上要變成「攤開讓你讀」。**

拆解自 [vic.gov.au](https://api.example.com/)（維多利亞州政府，**Ripple** 設計系統），擷取 **2026-10-24**。
風格分類 `print-adaptive` —— **新分類，第 1 份（1/2）**。

主題檔：[`systems/vic-gov/DESIGN.md`](../../systems/vic-gov/DESIGN.md)
（capture slug 是 `vic-gov`，bundle 名是 `paper-trail`）

| 螢幕 | 紙上（同一份 HTML） |
|---|---|
| `assets/preview-content.png` | `assets/preview-content-print.png`、`assets/content.pdf` |
| `assets/preview-home.png` | `assets/preview-home-print.png`、`assets/home.pdf` |

---

## 這個分類在問什麼

**同一份 DOM 換到紙上時，互動 UI 要變成什麼？** —— 不另做列印版頁面（`?print=1`、`/print/` 路由），
也不在 `window.print()` 前用 JS 改頁面。

| 螢幕上 | 紙上 | 原站怎麼做 |
|---|---|---|
| 摺疊收起，等你點 | 全部攤開 | `.rpl-expandable { display: block !important }` |
| 表格太寬就橫向捲 | 不能捲 ⇒ 攤平 | `.rpl-table__scroll-container { overflow-x: visible }` |
| 連結點了就去 | 點不了 ⇒ 把網址印出來 | 三個元件各一條 `::after { content: " <" attr(href) "> " }` |
| 頁內導覽（錨點） | `#id` 在紙上沒意義 ⇒ 不印 | `.rpl-in-page-navigation .rpl-list__link:after { display: none }` |
| 導覽、頁尾、評分、回到頂端 | 消失 | `.rpl-u-screen-only { display: none !important }` |
| 彩色漸層 logo | 換一張印得出來的 | `.rpl-u-print-only`（`*-print-friendly.png` 單色 logo）|

🔴 **原站的組織方式是本份的重點：規則綁在元件上**，不是一條 `a[href]::after` 通殺。
「哪個元件在紙上變成什麼」是那個元件自己的事 —— 新增元件就在 `components/print.css` 加一段。

### 與既有分類的分界（G-22）

| 分類 | 問的問題 |
|---|---|
| `typeset-flow` / `latex-manuscript` 的列印段 | 長文排版在紙上怎麼維持（`@page`、側註回頁緣）—— 兩份都是「排版 bundle 附帶一段列印」|
| `preference-adaptive` | 使用者**偏好**（forced-colors、reduced-motion）—— 列印不是偏好，是**媒體** |
| **本分類** | **互動 UI 在沒有互動的媒體上要變成什麼** —— 摺疊、捲動容器、按鈕、錨點，那些在 typeset-flow 裡根本不存在 |

---

## 為什麼是這個分類、這個站（選站紀錄）

`status.mjs --quota` 三格缺口（vertical-writing／metric-derived-spacing／cjk-line-breaking）
BACKLOG 09-28／10-04／10-06 已實測封鎖。依 G-19/G-25 改問缺席維度：

```bash
bash scripts/_gap-2026-10-22.sh        # AH 組
```

| 軸 | bundle | capture |
|---|---|---|
| `@media print` | **3**（typeset-flow 1、latex-manuscript 2）| **779** |
| `@page` | 2 | 3 |

⚠️ `_gap` 把它標成「不是缺口」只因門檻寫死 `bundle<=2`；260 倍的落差、而且沒有任何一份以它為主題。
KNOWN-ISSUES 09-30（forced-colors 那條）也點名「`print` 沒有任何關卡在看」。

### 候選器

```bash
node scripts/_cand-print-2026-10-24.mjs <url>...    # V=1 印命中規則
```

五軸（只計 `@media print` 區塊內 ＋ `media="print"` 的整支 CSS）：
A 藏螢幕專屬／**B 連結印網址**／**C 分頁控制**／D `@page`／E 墨水。
掃約 60 站（政府、醫療資訊、食譜、學術、法律），**實測出兩種假陽性，已內建分流**：

1. 🔴 **H5BP／Bootstrap 3 列印樣板**：canada.ca、nice.org.uk、plato.stanford.edu 的
   `a[href]:after { content:" (" attr(href) ")" }`、`h2,h3,p { orphans:3; widows:3 }`、
   `thead { display: table-header-group }` **逐字相同** ⇒ `boiler` 欄扣掉（G-20：樣板不算用了它）。
   扣完 plato 從 core 22 掉到 6、canada 49 → 31。
2. 🔴 **`media="print" onload="this.media='all'"`**（非同步載 CSS 的技巧）：nature.com 因此報 `own=2136`
   —— 那是整支一般樣式表偽裝成列印 ⇒ 有 `onload` 改 media 的不算列印。

| 站 | core | 判定 |
|---|---|---|
| **vic.gov.au** | 33 | ✅ 規則全綁元件（`.rpl-*`），三個核心動作都有：摺疊展開、捲動攤平、三種連結各自印網址；`check_prior_verdict` 無記錄 |
| service-manual.nhs.uk | 67 | 保留（第 2 份候選）：分頁軸 10、墨水 33 最多；⚠ 與既有 `nhs-forced` 同一個設計系統，網域不同但要先讀那份 README |
| patient.info | 32 | 保留：五軸全中、`break-inside: avoid-page` ＋ `[role=tabpanel]{display:block}`（**tab 面板全攤開**，本份沒有）；但 Next.js ＋ 選擇器全是 `[data-testid=…]` |
| en.wikipedia.org | 33 | 保留：MediaWiki 有獨立的 print 樣式表系統，可能是第 2 份的「另一種解法」|
| kingarthurbaking.com | 18 | 食譜站，分頁軸 5；量偏少 |
| canada.ca | 31 | ❌ 扣樣板後主體是 `#wb-*` 一長串 `display:none !important`（WET 框架）—— 藏東西多，轉換少 |
| nature.com | 68 | ❌ 假陽性②；真正的 print CSS 只有 `article-print-*.css` |
| smittenkitchen.com | 20 | ❌ 18 條全是 `display:none`（軸 A）—— 只藏不轉換 |
| cdc.gov / irs.gov / nist.gov | 14–18 | ❌ 量少或 3rd 佔大宗 |

⚠️ **候選器的 `own=72` 沒去重**（vic 有兩支 CSS 各帶一份 Ripple 元件的 print 規則）——
逐條展開去重後是 **48 條相異規則**，其中 9 條 `.ol-ext-print-*` 是 OpenLayers 擴充（第三方，不收）。
這是 G-191 同一個形狀，候選器尚未加去重（已記 BACKLOG）。

---

## 原站實測（`node scripts/_vg-origin-2026-10-24.mjs`，14/14）

🔴 **為什麼要量**：styles.css 只證明 `@media print` 裡**寫了**規則；選擇器可能對不到 DOM、可能被蓋掉。
同一頁在真瀏覽器裡 `Emulation.setEmulatedMedia({ media: 'print' })` 量兩次。
首頁沒有摺疊與表格 ⇒ 量兩個內頁（先逐頁數 class 選的）：

| | screen | print |
|---|---|---|
| A /school-term-dates…：摺疊可見 | 0/13 | **13/13** |
| A：表格捲動容器 overflow-x | auto ×5 | **visible ×5** |
| A：非錨點 text-link 印網址 | 0 | **5/5** |
| A：錨點（頁內導覽）印網址 | 0 | **0/6** |
| B /annual-reports：文件連結印網址 | 0 | **20/20** |
| A：screen-only 可見 | 22/23 | **0** |
| B：print-only 可見 | 0 | **1/1** |
| 文件高（觀察）| A 7548／B 3396 | A 8438／B 4716 |

### 量測器的錯（交付前抓回，兩個）

1. 🔴 **摺疊「13/31 展開」看起來像原站沒做好** —— 逐個診斷：另外 18 個在 `.rpl-vertical-nav.rpl-u-screen-only`
   （側欄垂直導覽 17 個）與 `tide-content-rating.rpl-u-screen-only`（1 個）**底下**，
   它們自己是 `display:block`，是祖先在紙上被藏了 —— **本來就不該印**。改成只算祖先不是 screen-only 的：13/13。
2. 🔴 **我在量測腳本裡先寫了一句「原站沒有排除錨點的規則」才去查**，而同一次的數據顯示 6 個錨點**一個都沒印**。
   查 CSS 才找到 `.rpl-in-page-navigation .rpl-list__link:after { display: none }` ——
   錨點的 `::after` content 裡**其實有** `" <#2026-term-dates> "`，是 `display` 把它藏掉的。
   第一版的 `hasUrl` 只看 `content` 不看 `display`，所以那 6 個被算成「有印」、主張變成 82/88 紅。
   ⇒ 判準改成 content ＋ display；並把「排除點在元件不在 href」變成一條主張（6/6）。

### 原站自己的缺口（本份補）

- 🔴 **印出來的是相對路徑**：`</victorian-government>`、`</sites/default/files/…/Annual-Report.pdf>` —— 紙上看不出是哪個網站。
- 原站**沒有 `@page`**（全檔 0 處）—— 邊界交給瀏覽器預設，每家不同。
- 原站表格欄少，攤平後剛好塞得進 A4；**寬表格會被切掉**，原站沒處理。

---

## bundle 實測（`node scripts/_pt-claims-2026-10-24.mjs`，24/24）

每一條「print 下成立」都配一條「screen 下不成立」—— 否則量到的是預設樣式不是列印規則。
print 量測時 viewport 設 **673px**（A4 210mm − 邊界 16mm×2 ＝ 178mm ≈ 673 CSS px）——
表格會不會被切要在紙寬下量，1280 寬下什麼都塞得下。

| 主張 | screen | print |
|---|---|---|
| ① 摺疊面板 | 0/3 | **3/3** |
| ②b 原生 `<details>` 內容高 | 0 | **55px**（`::details-content`）|
| ② 捲動容器 | auto | **visible** |
| ② 表格右緣 ≤ 紙寬 | — | **673 ≤ 673** |
| ③ 正文連結印網址 | 0 | **全部**，站內路徑補 `vic.gov.au` |
| ③ 絕對網址不重複補網域 | — | ✅ |
| ③ 錨點不印 | — | **0/3** |
| ③ 文件連結、`<a>` 按鈕、卡片標題印網址 | 0 | **全部** |
| ③ `<button>` | 可見 | **全部隱藏**（沒有目的地可印）|
| ③ 卡片整張可點的 `::before` 覆蓋層 | 有 | **移除** |
| ④ screen-only／print-only | 8 可見／0 | **0／1** |
| ⑤ hero 底色、內文、陰影 | 深藍 | **透明、純黑、0** |
| 沒有元素超出紙寬 | — | **0** |
| ⑥ bundle.js 不處理列印 | — | ✅ |

PDF 文字抽取（`assets/content.pdf` 3 頁、`home.pdf` 2 頁，pypdf）：三個摺疊與 details 的內文都在、
導覽／麵包屑／頁尾／評分／「Subscribe」／Related links 都不在、印出的 15 個網址全部帶網域（站內補 `vic.gov.au/`、站外原樣）。

### 負向控制（`bash scripts/_pt-negctl-2026-10-24.sh`，13/13）

在副本 `bundles/_tmp-pt-negctl/` 植入，每條都**紅在預期的主張**（不只是「有紅」）：

| 植入 | 紅在 |
|---|---|
| 摺疊規則清空 | ① 面板全部展開 |
| 🔴 例頁面板加 `style="display:none"`（模擬 JS 寫 inline）| ① 面板全部展開 |
| 拿掉 `::details-content` | ②b details 內容高度 |
| 捲動容器不攤平 | ② visible |
| 表格 `min-inline-size` 沒解除 | ② 右緣不超出紙寬 |
| 相對路徑不補網域 | ③ 補上網域 |
| 錨點排除選擇器失效 | ③ 錨點不印 |
| screen-only 規則拿掉 | ④ |
| `button.pt-btn` 留在紙上 | ③ button 全部隱藏 |
| 卡片覆蓋層沒拿掉 | ③ 覆蓋層移除 |
| hero 底色沒拿掉 | ⑤ |
| 拿掉 `overflow-wrap: anywhere` | 沒有元素超出紙寬 |
| bundle.js 加 `beforeprint` | ⑥ 紅線 |

🔴 **兩條第一版全綠，兩條的解釋都是「那行本來就冗餘」，不是斷言不夠**（AGENT-LESSONS 植入全綠三解釋之③）：

- **拿掉 `!important`** 全綠：本份面板用 `hidden` 屬性，UA 的 `[hidden]{display:none}` 在 cascade 裡
  **輸給作者的一般宣告**，不需要 `!important`（原站需要，是因為它的 JS 寫 inline style）。
  ⇒ 刪掉 `!important`、植入改成「JS 寫 inline」—— 那才是這行規則真正在防的事，而且它會紅。
- **拿掉 `overflow-wrap`** 第一、二次都全綠：例頁的長網址含 `-` 或 `/`，Chrome 本來就能在那裡斷。
  換成**沒有斷點的 160 字元 query string**（`?formId=…`）才紅。⇒ 例頁保留那條網址，它是這行規則的證據。

---

## 偏離原站（逐條）

| 偏離 | 理由 |
|---|---|
| 🔴 站內路徑前補 `--pt-print-host` | 原站印 `</victorian-government>`，紙上看不出網域 |
| 🔴 `@page { margin: 18mm 16mm }` | 原站 0 處 |
| 🔴 紙上 `.pt-table { min-inline-size: 0 }` | 原站表格剛好塞得下；本份例頁 6 欄 720px 會被切 |
| 🔴 補原生 `<details>` 的 `::details-content` | closed details 的內容**沒被 slot**，`[hidden]`／`details > *{display:block}` 都管不到。⚠ 需 Chrome 131+；不支援時維持收起（不會壞，只是沒展開）|
| 摺疊面板用 `hidden` 屬性，紙上不用 `!important` | 原站 JS 寫 inline style，所以紙上要 `!important` |
| `<button>` 在紙上隱藏 | 原站只處理 `a.rpl-button`；`<button>` 沒有目的地可印 |
| 卡片的整張可點覆蓋層在紙上移除 | 原站卡片是 `.rpl-card:after` 印網址；本份卡片用 `::before` 做整張可點，會蓋住 |
| 錨點排除寫兩層（元件 ＋ `href^="#"`）| 原站只在元件層；正文裡的錨點會漏 |
| 字型用 Arial（`.no-webfonts`）| 原站 VIC 字型從自家網域載入、查不到公開授權；Arial 是原站堆疊的退路 |
| success／warning 字色用 `-dark` | 原值對自己的淺底 4.30／4.10 不到 AA |
| print-only logo 用文字標「VIC」 | 原站是一張 `*-print-friendly.png`；第一版用空心框，截圖看起來像「圖沒載入」（claude 看圖抓出）|
| 文件連結的網址不縮排 | 第一版 48px 縮排對齊圖示，但圖示在紙上已隱藏 ⇒ 看起來像跑版（同上）|

## 誠實的空洞（第 2 份可以補）

- **tab 面板**：本份沒有 tab 元件。patient.info 有 `[role=tablist]{display:none} [role=tabpanel]{display:block}`
- **分頁控制只有 `break-inside: avoid`**：沒有 `break-before: page`（章節強制換頁）、沒有 `@page :first`、沒有頁首頁尾（`@top-center` 等 margin box，Chrome 尚未支援）
- **`print-color-adjust: exact`**（指定「這塊顏色一定要印」）：本份全部去色，沒有必須保留的色塊
- **圖表／地圖**：原站 OpenLayers 有自己的列印對話框（`.ol-ext-print-*`），第三方，不收
- 候選池見上表：service-manual.nhs.uk（分頁軸最多）、patient.info（tab）、wikipedia（獨立 print 樣式表系統）

---

## 檔案

```
styles.css                     單一入口（@import 五支）
tokens/colors.css              原站 --rpl-clr-* 逐字
tokens/scale.css               間距、圓角、字級、🔴 --pt-print-host
components/layout.css          基礎元素與版面（螢幕）
components/components.css      元件（螢幕）：連結、按鈕、卡片、頁內導覽、提示框、摺疊、details、表格、文件連結
components/print.css           🔴 本份識別度全在這支：每個元件在紙上變成什麼
components/components.bundle.js 元件 HTML、摺疊開合（只動 hidden）、auditPrintGaps()
examples/home.html             首頁：hero、六張卡片、提示框、<a> 與 <button> 各一
examples/content.html          內頁：頁內導覽、表格、摺疊三個、details、文件連結三個、長網址
assets/preview-*.png           螢幕 1280 ／ 紙上 673（print media）
assets/*.pdf                   Page.printToPDF（A4）實際輸出
.no-webfonts                   零字型載入
```

### 用法

```html
<link rel="stylesheet" href="styles.css">
<style>:root { --pt-print-host: "example.gov"; }</style>   <!-- 換成你的網域 -->
<nav class="pt-screen-only">…</nav>                        <!-- 紙上消失 -->
<a class="pt-link" href="/apply">Apply</a>                  <!-- 紙上印 <example.gov/apply> -->
<script src="components/components.bundle.js"></script>
<script>console.table(PaperTrail.auditPrintGaps());</script> <!-- 螢幕上藏起來、紙上也沒人攤開的東西 -->
```

### 🔴 三條紅線

1. **規則綁元件，不寫 `a[href]::after` 通殺**
2. **不准用 JS 處理列印**（`beforeprint`、`window.print()` 前加 class）—— Ctrl+P、選單列印、另存 PDF 不一定走同一個事件，`@media print` 全部生效（`_pt-claims` ⑥ 靜態掃描）
3. **摺疊面板用 `hidden` 屬性，不讓 JS 寫 inline style** —— inline 一出現，紙上規則就得 `!important`（負向控制實測）
