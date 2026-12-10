# Hard Copy

> **螢幕版是一個網站；紙上版是一份文件。**
> 換的不是「藏掉幾個按鈕」，是整套排版：字級單位、字族分工、連結的意義、出處。

拆解自 [en.wikipedia.org](https://en.wikipedia.org/wiki/ISO_216)（MediaWiki core ＋ Vector 2022 皮膚 ＋ Codex 設計 token），擷取 **2026-10-25**。
風格分類 `print-adaptive` —— **第 2 份（2/2，分類滿額）**。

主題檔：[`systems/hard-copy/DESIGN.md`](../../systems/hard-copy/DESIGN.md)

| 螢幕（淺色） | 螢幕（深色） | 紙上（**在深色模式下按列印**） |
|---|---|---|
| `assets/preview-article.png` | `assets/preview-article-night.png` | `assets/preview-article-print.png`、`assets/article.pdf` |

---

## 跟第 1 份 `paper-trail` 的分工（G-22／G-153）

| | `paper-trail`（vic.gov.au）| **`hard-copy`（wikipedia）** |
|---|---|---|
| 問的問題 | **互動元件**在紙上變成什麼 | **文件本身**在紙上換一套什麼排版 |
| 主角 | 摺疊攤開、捲動攤平、按鈕印網址 | pt 字級、字族分工反轉、連結分內外、固定版本出處 |
| 連結 | 三種元件各自印，站內補網域 | **只有外部連結印**；內部連結（同一部百科的另一條目）不印 |
| 出處 | 無 | **`Retrieved from "…&oldid=…"`** —— 印的是「那一版」 |
| 主題 | 原站只有淺色 | **深色模式不上紙**：token 整組包在 `@media screen` |
| 分頁 | 只有 `break-inside: avoid` | 加上 `orphans/widows 3`、標題 `break-after: avoid` |

paper-trail README「誠實的空洞」列的三項，本份補到的：**獨立的列印排版系統**（MediaWiki 有一整套 print 規則，69 條相異）、
分頁控制多兩種。**沒補到的**：tab 面板（Wikipedia 沒有）、`break-before: page`（原站 0 處）、`print-color-adjust`（原站 0 處）。

---

## 為什麼是這個站（選站紀錄）

```bash
node scripts/status.mjs --quota      # 缺口：vertical-writing／metric-derived-spacing／cjk-line-breaking（實測封鎖）＋ print-adaptive 1/2
```

三格舊缺口 BACKLOG 09-28／10-04／10-06 已實測封鎖。`print-adaptive` 的第 2 份照 BACKLOG 10-24 預列的三個候選：

```bash
V=1 N=80 node scripts/_cand-print-2026-10-24.mjs https://api.example.com https://en.wikipedia.org/wiki/Typography https://api.example.com/design-system
python3 scripts/check_prior_verdict.py <url>     # 三站皆「captures/ 沒有這個網域的既有記錄」（G-143）
```

| 站 | core | 判定（逐條展開後）|
|---|---|---|
| **en.wikipedia.org** | 33（軸 4/5）| ✅ 選它：規則幾乎全是「排版換軌」（pt、字族、標題、表格），而且有 paper-trail 完全沒有的兩個機制 —— **連結分內外**與**固定版本出處** |
| patient.info | 32（軸 5/5）| ❌ **選擇器多半對不到 DOM**：`@media print` 引用 58 個 `data-testid`，（curl 抓的 SSR HTML）首頁對到 **4 個**、文章頁（/heart-health/high-blood-pressure-hypertension）對到 **20 個**；`tab` 只有 1 組；`.page-break`／`.print-only`／`.no-print` 兩頁都是 **0**。寫了很多、用到很少（G-121「站在用 ≠ 站在跑」）|
| service-manual.nhs.uk | 67 | ❌ `a:after { content: " (Link: " attr(href) ")" }` 一條**通殺**（含內部連結）；墨水軸 33 大多是逐元件 `font-size: 13pt`，形狀接近「字級表」；且與既有 `nhs-forced` 同設計系統（G-133）|

### 選頁：ISO_216（＋ Paper_size 當第二頁量）

Typography 頁只是候選器的取樣頁。正式抓取選 **ISO_216**（`/wiki/ISO_216` 重新導向到 International standard paper sizes）：
curl 預先數 HTML：wikitable 3、`external text` 18、figure 6（CDP 實測可見的：外部連結 17、navbox 2、hatnote 1）。題材正好是「紙」，不影響量測。
`Paper_size` 頁更大（curl：wikitable 48；CDP：外部連結 104、navbox 5）—— 當第二頁驗「規則不是只在一頁成立」。

---

## 原站實測（`node scripts/_hc-origin-2026-10-25.mjs`，48/48）

🔴 **為什麼要量**：`styles.css` 只證明 `@media print` 裡**寫了**；同一頁 `Emulation.setEmulatedMedia` 量 screen／print 兩次，每條配負向。
只量 `#mw-content-text > .mw-parser-output` 內的正文（頁首頁尾工具列不混進來，G-193）。

| | screen | print（A ISO_216 ／ B Paper_size）|
|---|---|---|
| p 字級／行高 | 16px／26px | **16px（12pt）／21.33px（16pt）**，justify |
| p 字族 | sans-serif | **Linux Libertine**（襯線）|
| h3 字族 | sans-serif（＝正文，沒有對比）| sans-serif（正文換了，**對比才出現**）|
| h2 | 24px 襯線 | 24px 襯線（不換 —— 不在無襯線清單）|
| 外部連結印網址 | 0 | **17/17 ／ 97/97** |
| 內部 wiki 連結印網址 | — | **0/62 ／ 0/257** |
| 註腳上標印網址 | — | **0/14 ／ 0/87** |
| `.printfooter` | 不可見 | **可見**，`…&oldid=1375471349` |
| navbox／hatnote／[edit]／↑回連 | 2／1／14／12 可見 | **全 0**（B：5／11／45／66 → 0）|
| `<nav>` | 7 | **0** |
| Vector `#footer`（含「最後編輯於」）| 可見 | **不可見** |
| wikitable `break-inside` | auto | **avoid**（3 ／ 47 個全部）|
| 連結字色 | `#36c` | **`#000`**（跟正文）|
| 表頭底色 | `#eaecf0` | **`#fff`** |
| ⑦ night 主題 `--color-base` | `#eaecf0`、`color-scheme: dark` | **`""`**、`normal`、正文純黑 |
| ⑦ 日間 `--color-base` | `#202122` | **`""`** |

### 量測器與斷言的錯（交付前抓回，四個）

1. 🔴 **第一版量段落用 `:scope > p` ⇒ `p` 是 `null`** —— Parsoid 輸出把段落包在 `<section>` 裡（`page.html` 實見 `<section data-mw-section-id="0">`）。
   改 `:scope > section > p, :scope > p` 才量到。⚠ 同一輪我先把 root 改成 `#mw-content-text > .mw-parser-output`，**沒有修好**（仍是 null）——
   那個改動沒有證據證明是必要的，我在初稿把它寫成主因，交付前對 log 才改正。
2. 🔴 **內部連結第一版用 `a[href^="/wiki/"]` ⇒ n=0** —— Parsoid 輸出的內部連結 href 是**絕對網址或 `./X`**，
   不是 `/wiki/X`（`grep -o 'href="/wiki/' page.html` 40 個全在頁首頁尾）。改用 `a[rel~="mw:WikiLink"]`：62／257 個。
   ⚠ 若沒有改，「內部連結不印網址 0/0」會**空集合全綠**（G-187）。
3. 🔴 **斷言「print 下 h2 換無襯線」紅了** —— 我讀規則時漏看：無襯線清單是 `h3～h6`，**h2 不在裡面**。
   接著寫「h3 換成無襯線」又紅 —— **h3 螢幕上本來就是 sans-serif**。兩次都是「我讀規則的預測」錯，不是原站沒做好（G-193）。
   真正換的是正文 ⇒ 改量「screen 下正文與 h3 同字族、print 下正文襯線 h3 無襯線」。
4. 🔴 **⑦ 第一版斷言「print 下 `--color-base` 回到 `#202122`」紅了**：實測是**空字串** ——
   不只 night，**連淺色 token 也包在 `@media screen` 裡**。這比我預期的更徹底：紙上整組 token 不存在。

### 原站自己的缺口（本份補）

- 🔴 **`.noprint` 沒加 `!important`**：Paper_size 頁 8 個 `.noprint` 有 **1 個印上紙** —— `ul.noprint.portalbox`（「Contents portal」框）。
  原因：模板的 TemplateStyles `.mw-parser-output .portalbox { display: table }` 特異度 0,2,0，贏過 `.noprint`（0,1,0）。
  （CDP 診斷：該元素紙上 `display: table`、高 38.6px；規則來源是頁面內嵌的 TemplateStyles `<style>`，不在 capture 的 `styles.css` 裡 ——
  所以 `grep styles.css` 查不到，要從 `page.html` 的 `<style>` 撈。）
  ⇒ 本份 `.hc-noprint` 一律 `!important`，例頁放一個同形的 portal 框當證據（負向控制「拿掉 !important」紅在這條）。
- 原站**沒有 `@page`**（全檔 0 處）。
- 原站紙上的出處只有 `oldid` 網址，**沒有日期** —— Vector 2022 把含「最後編輯於」的 `#footer` 整個藏掉（實測），
  而 core 替 `#footer-info-lastmod` 排了 12pt 粗體的列印樣式，**被皮膚的規則蓋掉、從沒機會出現**。本份照原站只印 printfooter（記錄，不改）。

---

## bundle 實測（`node scripts/_hcb-claims-2026-10-25.mjs`，31/31）

print 量測寬 **673px**（paper-trail 的 A4 版心：210 − 16×2 ＝ 178mm）。⚠ 本份 `@page` 左右邊界是 18mm ⇒ 實際版心 174mm ≈ **658px**，
673 比真紙寬 15px —— 「沒有元素超出紙寬」這條在 673 量是偏寬鬆的；真紙的證據看 PDF（2 頁，抽字所有網址完整，無截斷）。
⑦ 先用 `HardCopy.setTheme(document, 'night')` 切深色，**再**切 print media 量。

| 主張 | screen | print |
|---|---|---|
| ① 正文 | 16px／26px 無襯線 | **16px／21.33px 襯線 justify** |
| ② h3 ／ h2 ／ h1 | — | **18.67px 無襯線 ／ 24px 襯線、行高 32px ／ 33.33px** |
| ③ 外部連結印網址 | none ×4 | **4/4** |
| ③ `//` 協定相對 | — | **補 `https:`**（2 個）|
| ③ 絕對網址不重複補 | — | ✅ |
| ③ 內部連結 | — | **0/4 印** |
| ③ 裸網址（`.hc-ext--free`）／`.hc-nourl` | — | **不重印 ／ 不展開** |
| ③ 註腳 | — | 3 個保留、不印網址 |
| ③ 連結字色 | `#36c` | **跟正文 `#000`** |
| ④ printfooter | 不可見 | **可見、含 oldid** |
| ⑤ 工具列／主題切換／navbox／hatnote／[edit]／↑／摺疊鈕／頁尾／portal | 全部可見 | **全 0** |
| ⑤ 收合內容 | 不可見 | **展開** |
| ⑥ 表格／圖 `break-inside`、表頭底色 | auto、`#eaecf0` | **avoid、`#fff`** |
| ⑥ 沒有元素超出紙寬 | — | **0** |
| ⑦ night 主題 | dark、底 `#101418` | **白底、純黑字、`--hc-ink` 空字串** |
| ⑧ bundle.js 不處理列印、不寫 inline style | — | ✅（靜態掃描）|
| ⑨ night 螢幕：navbox 標題不留寫死的 `#ccf` | day `#ccf` | night `inherit`（透明）、字色＝正文 |

**PDF 實際紙張**（`assets/article.pdf`，A4 2 頁，**在深色主題下列印**；`python scripts/_hcb-pdf-2026-10-25.py` 14/14）：
外部網址 4 個都在、兩個 `//` 都補了 `https:`、`A4_paper` 等內部路徑 0、`oldid` 在、收合內容在；
工具列／navbox／hatnote／portal／頁尾／[edit]／mirror 網址都不在；裸網址只出現一次。
⚠ 抽字時 `iso.org` 那條被 `word-break: break-all` 在網址中間斷行（`https://api.example.com` ／ `ww.iso…`）—— 比對前要先去掉換行，第一版因此誤報 1 紅。

### Claude 看圖（三張預覽，`claude -p … --allowedTools Read`）

我沒有本機看圖工具，請 Claude 逐張描述（不推測）。紙上那張她確認：白底、正文襯線、h3 無襯線、外部連結有 (網址)、內部沒有、
工具列／navbox／hatnote／portal／[edit] 全消失、printfooter 在、無截斷。

🔴 **她抓到兩個我的量測沒蓋到的深色模式問題**（都是「寫死顏色」在 night 下沒處理）：

| 她看到的 | 原因 | 修法（原站逐字）|
|---|---|---|
| navbox 標題白字壓淺紫 `#ccf`，幾乎看不清 | 標題底色寫死、字色卻跟 night token 變白 | night 下 `background: inherit !important; color: inherit !important` —— 原站 `html.skin-theme-clientpref-night … navbox-title` 同一條 |
| 圖在近黑頁面上一塊亮白 | 線稿是白底 SVG | night 下 `filter: brightness(.8)`（原站同值，不反相）|

修完補一條主張（⑨，植入「選擇器寫錯」→ 紅；還原 → 綠，兩向都跑過），重拍後再請她看一次：navbox 標題「深色底、白字清楚」。
⚠ 第二輪她說圖「還是刺眼純白、完全沒被壓暗」，但**她自己取色是 `#CFCFCF`** —— `brightness(.8)` × 255 ≈ `#CCC`，數字顯示已壓暗 20%（原站同值）。
**照數字不照結論**；那塊仍是全頁最亮處是原站的選擇（保留線稿可讀性），本份不另改。

### 負向控制（`bash scripts/_hcb-negctl-2026-10-25.sh`，19/19）

副本 `bundles/_tmp-hc-negctl/` 植入，每條都**紅在預期的那條主張**（不只是「有紅」）：

| 植入 | 紅在 |
|---|---|
| 正文不換襯線 ／ 正文行高不換 pt | ① 正文 12pt／16pt |
| h3 沒拉回無襯線 | ② h3 無襯線 |
| 🔴 h2 也被拉成無襯線（「看起來更一致」的誘惑）| ② h2 仍是襯線 |
| 外部連結不印 ／ `//` 沒補 https: | ③ |
| 🔴 **通殺：`.hc-body a::after` 全部印** | ③ 內部連結一個都不印 |
| 裸網址也重印 ／ nourl 失效 ／ 連結留藍色 | ③ |
| printfooter 螢幕也顯示 | ④ 負向 |
| 🔴 **printfooter 用一般規則藏（不包 screen）** | ④ print 下可見 |
| 🔴 **`.hc-noprint` 拿掉 `!important`** | ⑤ 全部消失（portal 框印上紙 —— 原站缺陷重現）|
| 摺疊不展開 ／ 表格可被切開 ／ 表頭底色上紙 ／ 長網址不斷行 | ⑤ ⑥ |
| 🔴 **token 不包 `@media screen`** | ⑦ night 不上紙 |
| JS `beforeprint` 切淺色 | ⑧ 紅線 |

🔴 **三條第一版全綠，三條都是「那行冗餘／例頁沒覆蓋」，不是斷言不夠**（AGENT-LESSONS 植入全綠三解釋）：

- **拿掉 `font-size: 12pt`** 全綠：12pt ＝ 16px，**正好等於螢幕字級**（原站同）—— 紙上真正改變的是**行高**（26px → 16pt）。⇒ 改植入行高。
- **拿掉「h3 拉回無襯線」** 全綠：初版 `components.css` 在螢幕的 `.hc-h3` 寫死了 `font-family: sans-serif`，紙上那條規則因此冗餘。
  原站 h3 的無襯線是**從 body 繼承**來的 —— body 一換襯線，h3 跟著換，所以原站才需要那條規則。⇒ 照原站改成繼承，植入就紅了。
- **拿掉 `word-break`** 全綠：例頁網址都含 `/`，Chrome 本來就能在那裡斷（paper-trail 同形）。⇒ 例頁 cite-note-2 補一條 160 字元無斷點的 query。

---

## 偏離原站（逐條）

| 偏離 | 理由 |
|---|---|
| 🔴 `.hc-noprint` 加 `!important` | 原站沒加，portalbox 印上紙（實測）|
| 🔴 補 `@page { size: A4; margin: 20mm 18mm 22mm }` | 原站 0 處 |
| 不載 Codex 全套 token，只收 13 個色 × 日夜 | 本份主題是紙；按鈕、連結、表格用得到的才收 |
| 外部連結加 `.hc-ext--free` 修飾子 | 原站用 `a.external.free`／`.text` 兩個類分；本份用一個基礎類＋修飾子 |
| `.hc-nourl` | 原站 `.nourlexpansion`，同義改名 |
| 深色值 `--hc-ink-neutral: #c8ccd1` | 原站 night 的 `--color-neutral` 逐字 |
| 主題用 `<html>` class（`hc-theme-day/night/os`）| 原站 `skin-theme-clientpref-*` 同機制；JS 只換 class，不寫 style |
| 例頁內容自寫（ISO 紙張的事實）| 不複製 Wikipedia 條目原文（CC BY-SA，要求署名＋同授權）|
| 零 web font（`.no-webfonts`）| 原站本來就不載 Linux Libertine（只寫 family 名，本機有才用），退路 Georgia |

## 誠實的空洞

- 🔴 **verify 特徵 CSS 3/4**：紅的是「inset 陰影有寫但探針頁沒生效」—— 原站 `computed.json` 唯一的 inset 是
  `rgba(0,0,0,0) 0 0 0 1px inset`（Codex 輸入框的**全透明佔位**），真正非零的 inset 只在 `:focus`。
  ⇒ **KNOWN-ISSUES 10-14 OPEN 再發**（零值佔位被當需求 ＋ 探針槽位沒有 :focus）。照那條結論**讓它紅著**，不在靜態槽位補原站沒有的陰影（G-67）。
- 🔴 `theme-modes.json` 報 `dualTheme: false`、量到的 `--color-base` 是深色值、**沒有 `changedVars` 欄位** —— 記在 KNOWN-ISSUES 10-14 OPEN（probe-theme）當第四站，但**症狀跟前三站的「空陣列」不同、原因沒讀程式碼確認**，不宣稱是同一個 bug。本份的雙主題證據來自 `_hc-origin` ⑦。（⚠ 初稿寫「10-14 OPEN 再發」—— 寫 KNOWN-ISSUES 時才發現欄位缺席跟空陣列不同，改正。）
- **沒有 `break-before: page`、`@page :first`、margin box**：原站 0 處，Chrome 也還不支援 `@top-center`。
- **沒有 `print-color-adjust: exact`**：原站 0 處（全部去色）。
- **紙上沒有日期**：照原站。若要加，printfooter 旁補 `<time>` 即可，但那是原站沒有的設計。

---

## 檔案

```
styles.css                     單一入口（@import 四支）
tokens/colors.css              Codex 色彩 token 日／夜／跟系統 —— 🔴 整組包在 @media screen
tokens/scale.css               字型堆疊（不包，紙上也要用）；字級、圓角（包 screen）
components/components.css      螢幕版：標題、工具列、Codex 按鈕、內外連結、註腳、hatnote、[edit]、wikitable、圖、摺疊、navbox、portal、頁尾
components/print.css           🔴 本份識別度：紙上換一套排版
components/components.bundle.js WikiLink／Ext／Ref／Hatnote／Button／Table／Printfooter、setTheme、摺疊、auditLinks()
examples/article.html          文章頁：所有元件 ＋ 三種外部連結（絕對／協定相對／裸網址）＋ nourl ＋ 長 query
assets/preview-article*.png    螢幕淺色 1280 ／ 螢幕深色 1280 ／ 紙上 673（深色主題下切 print）
assets/article.pdf             Page.printToPDF（A4，深色主題下）
.no-webfonts                   零字型載入
```

### 用法

```html
<html class="hc-theme-os">                                           <!-- 跟系統；day／night 手動 -->
<link rel="stylesheet" href="styles.css">
<a class="hc-wikilink" href="./Other_article">Other article</a>          <!-- 紙上：不印網址 -->
<a class="hc-ext" href="https://example.org/spec">the spec</a>           <!-- 紙上：the spec (https://example.org/spec) -->
<a class="hc-ext hc-ext--free" href="https://example.org">https://example.org</a>  <!-- 紙上不重印 -->
<div class="hc-printfooter">Retrieved from "<a href="…&oldid=123">…</a>"</div>      <!-- 只在紙上出現 -->
<aside class="hc-noprint">…</aside>                                       <!-- 紙上消失，打得過任何元件自己的 display -->
<script src="components/components.bundle.js"></script>
<script>console.table(HardCopy.auditLinks());</script>                    <!-- 外部網址卻沒標 hc-ext 的連結 -->
```

### 🔴 三條紅線

1. **連結分內外，紙上只印外部** —— 不寫 `a[href]::after` 通殺（負向控制「通殺」紅在內部連結那條）
2. **主題不上紙靠 `@media screen` 包 token，不靠 JS** —— 不准 `beforeprint` 切回淺色（`_hcb-claims` ⑧ 靜態掃描）
3. **「不印」是開關，要 `!important`** —— 不跟元件自己的 `display` 比特異度（原站 portalbox 實例）
