# Bulkhead

> **每一塊自己宣告「什麼不會漏出去」。
> 隔艙不是為了效能數字，是為了讓一塊壞掉時不拖垮整艘船 —— 而隔艙的代價，要跟隔艙一起寫下來。**

拆解自 [infrequently.org](https://api.example.com/)（Alex Russell，*Infrequently Noted*），
擷取 **2026-11-02**。風格分類 `render-contained` —— **第 2 份（2/2）**。

| | |
|---|---|
| 主題檔 | `systems/infrequently/DESIGN.md` |
| 擷取存檔 | `captures/infrequently/`（357 元素 / 33KB CSS，全第一方）|
| 原站實測 | `node scripts/_bh-orig-2026-11-02.mjs` → **9/9**（衛生＋G-7＋containment 副作用）|
| 規格夾具 | `node scripts/_bh-spec-2026-11-02.mjs`（paint／clip-margin／fixed／popover）|
| 主張驗證 | `node scripts/_bh-claims-2026-11-02.mjs` → **17/17** |
| 負向控制 | `bash scripts/_bh-negctl-2026-11-02.sh` → **13/13**（每個植入掉在預期那一條）|
| 看圖第二意見 | `claude -p --allowedTools Read`（兩輪，見下方）|
| 候選實測 | `node scripts/_cand-contain-2026-10-13.mjs https://api.example.com/ https://api.example.com/` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/bulkhead/styles.css">
<div class="bh-page">
  <header>…</header>
  <main>
    <article>…</article>                  <!-- room 艙 -->
    <article>…</article>                  <!-- 第 2 篇起自動成 deferred 艙 -->
  </main>
</div>
```

| 要放的東西 | class | 艙 |
|---|---|---|
| 自成一格的區塊 | `.bh-room`（或 `.bh-page` 的 header／main／article）| `contain: content` |
| hover 會放大的小元件 | `.bh-share`／`.bh-widget` | `contain: layout style` |
| 比欄寬還寬的內容 | `.bh-strip` ＋ 內層 `.bh-filmstrip` | `contain: inline-size layout paint` |
| 程式碼 | `.bh-code` | `contain: inline-size layout paint style` |
| 畫面外才看得到的 | `.bh-deferred`、`.bh-footnotes` | `content-visibility: auto` ＋ 佔位 |
| 艙裡的浮層 | `.bh-pop` ＋ `popover` 屬性 | 走 top layer，不走 fixed |

🔴 **`tokens/bulkhead.css` 必須最後載入**，艙的開與關都只寫在那裡（paint-budget 的教訓）。

---

## 為什麼選這站（G-22：第 2 份要補第 1 份的空洞）

`paint-budget`（csswizardry）README 最後一段自己點名：

> 次選 `infrequently.org`（core=14 但 `contain` 11 / `content-visibility` 僅 2，
> **重心在隔離不在跳過** —— 那其實更像另一個軸的第 1 份）

| | paint-budget | **bulkhead** |
|---|---|---|
| 問的問題 | 這塊**要不要算** | 這塊算的時候，**影響範圍到哪為止** |
| 主力宣告 | `content-visibility: auto` ×11 | `contain` ×11 個相異選擇器 |
| 艙的種類 | 一種（跳過＋佔位）| **四種**，依「裡面會發生什麼」選 |
| 代價 | 佔位值猜錯 → 捲軸跳 | **焦點環被裁、fixed 被接走、寬內容撐欄** |

`_cand-contain` 今晚重跑（2026-11-02）：

| 站 | core | contain 相異選擇器 | 第一方 | 判 |
|---|---|---|---|---|
| **infrequently.org** | **14** | **11**（header/main/article/older-newer/share-button/wpt-filmstrip…）| 30KB 全第一方 | ✅ |
| ui.shadcn.com | 7 | 2（`.contain-[paint]`、`.contain-content`）| 641KB | ❌ 全是 Tailwind 任意值 utility，不是系統 |

`check_prior_verdict.py`：兩站都無既有記錄。

### 🔴 順帶修掉的：QUOTA 漏登記

`status.mjs --quota` 昨晚報「全部滿額」—— **但 `render-contained` 從 10-13 開分類起就沒寫進 `QUOTA`**，
`paint-budget` 一直躺在「未定義分類」裡，於是這格 1/2 的缺口在配額表上**完全看不見**。
G-19 附帶條款（新增分類必須同步改 QUOTA）再犯一次。今晚補登後 `--quota` 才顯示 `缺 1 render-contained (1/2)`。

---

## 原站實測（`_bh-orig`，9/9）

| # | 量什麼 | 結果 |
|---|---|---|
| A | 衛生（cron 無視覺 ⇒ DOM 探測，不是目視）| 大面積 fixed／sticky 0、z≥1000 0、dialog/popover 0、iframe 0 |
| B | 🔴 G-7：按鈕 3 / 線索 11 | light DOM `button` **0**；shadowRoot 內 **24**（`share-button`×2、`micro-lighter`×6）⇒ ibm 型 Web Components |
| C | 線上真的帶 containment 的 | 9 種元素（pre ×6、share-button ×2、header、sidebar、main、article、footnotes、第 2 篇 article、older-newer）|
| D1 | `contain: content` 擋 margin 穿出 | article 頂到第一子元素 16px；拿掉 contain 變 0 |
| D2 | 🔴 艙接走 `position: fixed` | fixed 探針貼 article 左上；**只拿掉 article 的 contain 仍貼不到視窗 —— 改貼 main**（main 也是艙）；兩層都拿掉才貼 0,0 |
| D3 | 🔴 焦點環被裁 | 首頁 15 個文字連結裡 **2 個**的焦點環（外緣 5.6px）越過 article 邊緣 —— 原站未處理 |
| — | 雙主題 | `prefers-color-scheme`：淺 `#FFFFFF`/`#464443`、深 `#1B1B1B`/`#D1DBE6` |

⚠️ D2 第一版判準寫錯：只拿掉 article 的 contain 就斷言「貼視窗」，紅了。
**判準錯不是原站錯** —— 父層 main 也是艙，接手當包含塊。改成分兩步量。

---

## 規格行為實測（`_bh-spec`＋今晚臨時夾具）

| 量什麼 | 結果 | 用在哪 |
|---|---|---|
| `overflow-clip-margin` 對 `contain: paint` | ✅ 生效（夾具 a 裁、b/c 不裁）| 焦點環留邊 |
| `contain: layout style`（無 paint）時子孫放大超出宿主 | ✅ 畫得出且 hit-test 點得到 | widget 艙 |
| `contain: layout style paint` 同上 | ❌ 被裁 | widget 不可含 paint |
| `popover` 在 `contain: content` 祖先裡 | ✅ 仍貼視窗 0,0 | `.bh-pop` |
| `position: fixed` 在 `contain: layout` 裡 | 貼宿主；`contain: paint` 也貼宿主；`contain: style` 貼視窗 | 紅線 3 |
| 🔴 **`overflow-clip-margin` 寫數學函式** | **`calc(var()+var())` → computed `0px`；`max(5px,6px)` → 被丟掉；`5px`／`.35rem` 正常** | 只能寫字面長度 |

🔴 最後一條是**本份第一版真的踩到的**：我寫 `max(calc(offset + width), calc(halo + 1px))`，
CSS 完全合法、console 零訊息、畫面上焦點環照樣被裁 —— `_bh-claims` ⑤（computed 0px）與 ⑨（像素）同時紅才發現。
負向控制 `calcmargin` 把它留成永久防線。

⚠️ 我原本在 bundle 註解寫「`contain: style` 讓程式碼行號計數器只活在這一塊」——
**那是錯的**：每塊從 1 起算靠的是 `counter-reset`，`contain: style` 只擋「往外漏」。
沒量就寫進註解，寫出來之前自己抓到，已改正（不當主張）。

---

## 主張（`_bh-claims`，17/17）

| # | 主張 | 量法 |
|---|---|---|
| 1 | room 艙五種全是 `contain: content` | computed |
| 2 | widget 艙＝`layout style` | computed |
| 3 | strip 艙＝`inline-size layout paint` | computed |
| 4 | deferred：第 2、3 篇＋腳註 `auto`＋`auto 10px auto 500px`；第 1 篇 `visible` | computed |
| 5 | clip margin＝.375rem | computed |
| 6 | strip 不寬於文章、內容比它寬且可捲 | 幾何 |
| 7 | 1440 寬無橫捲 | 幾何 |
| 8 | 兩支內嵌字型載入 | `document.fonts` |
| 9 | 🔴 焦點環越過艙左緣 3px 仍畫得出 | **像素**（＋取樣器自證：連結內必非底色）|
| 10 | 🔴 widget 放大後超出宿主 ≥3px 且超出處點得到 | 幾何＋hit-test |
| 11 | 艙接走 fixed、popover 不受影響 | 幾何 |
| 12 | 雙主題 | 強制 media |
| 13 | 列印拆艙 | 強制 print |
| 14 | 390 寬無橫捲 | 幾何 |
| 15 | ui-kit 元件到位 | computed＋幾何 |
| 16 | code＝`inline-size layout paint style` | computed（比集合，序列化順序≠宣告順序）|
| 17 | 🔴 程式碼行號遞增 | **AX tree 讀 `::before` 計數器文字**（computed 看不到 counter 值）|

### 負向控制（13/13）

`widgetpaint`→②⑩　`stripnoinline`→③⑥⑦　`stripnowidth`→③　`noclipmargin`→⑤⑨　`calcmargin`→⑤⑨
`nodefercis`→④　`firstdeferred`→④　`noprint`→⑬　`nodark`→⑫　`nofont`→⑧　`roomlayoutonly`→①　`codenoinline`→⑭⑯　`resetonroom`→⑰

植入前斷言植入點只命中一次；還原用快照目錄不用 git。

### 🔴 16 條全綠時，行號全是 1 —— 看圖才抓到

搬原站 `& > code { counter-reset: step }` 時我往上提了一層寫成 `.bh-code { counter-reset }`。
`.bh-code` 帶 `contain: style` ⇒ 艙本身的 reset 管不到艙裡的子孫，每一行都從 1 起算。
**16 條主張全綠**（它們量的是「艙宣告對不對」，沒有一條量「艙裡原本會動的東西還正常嗎」），
是 `claude -p` 讀預覽圖第一句就指出「行號全部是 1」。
最小夾具（AX tree 讀 `::before`）確認：reset 在 pre＋`contain: style` → `1 1 1`；reset 在 code → `1 2 3`。
補了主張 ⑰ 與負向控制 `resetonroom`。

同一輪看圖另外修了：卡片整張被連結底線糊住（`.bh-card { text-decoration: none }`）、
影格條全空（改成「白屏→頁首→文字→圖」的漸層骨架）、ui-kit 夾中文開發註記（改英文）。
第二輪看圖：行號 1–5 ✅、骨架 ✅（前兩格空白是刻意的白屏階段）、卡片無底線 ✅。
未改：腳註 `[1]` 緊貼內文（原站 `::marker` 逐字，`letter-spacing: 2px` 是原站的間距）、
右欄側欄下方大片空白（原站 ≥60rem 版面就是 auto ＋ 200px 側欄，側欄 sticky 內容只有導覽）。

### 驗證器本身踩的四個坑（都是判準錯，不是 bundle 錯）

1. **headless 跟著 macOS 外觀**：03:00 系統自動切深色 ⇒ 不鎖 `prefers-color-scheme: light` 時「淺色」主張量到深色，⑫ 假紅
2. **`Page.captureScreenshot` 的 clip 是文件座標**：捲動後用視窗 y 取樣，量到 300px 上方的白底，帶不帶 contain 都是 255 ⇒ ⑨ 假紅。修法同時補了「取樣器自證」（連結內那一點必須不是底色，否則取樣器本身沒對準）
3. **computed `contain` 的序列化順序**：寫 `inline-size layout paint style`，讀回 `inline-size layout style paint` ⇒ ⑯ 假紅，改比集合
4. **第一版 `min-inline-size: 0` 讓 strip 的負向控制失明**：main 寫了 `min-inline-size: 0`，auto 欄本來就不會被撐開，拿掉 strip 的 `inline-size` 量不出差別。拿掉後 `stripnoinline` 才紅在 ⑥⑦ —— 🔴 **防線只有一道才驗得到那一道**

---

## 偏離原站（每條都有理由）

| 偏離 | 原站 | 本份 | 理由 |
|---|---|---|---|
| 焦點環留邊 | 無 | `overflow-clip-margin: .375rem` | D3：2/15 個環被裁 |
| 焦點環外圈 | outline `#E1D3C8` 疊白 1.46:1（實算） | 光暈外加 1px `--bh-glare` | 原 outline 不及 WCAG 2.4.11 的 3:1 |
| 焦點環圓角 | `var(--rouding)`（拼錯，從未生效）| `var(--bh-round)` | 改正 typo |
| code 艙 | `contain: content` | `+ inline-size` | 本份 390 寬實測 pre min-content 420px 撐欄 |
| 程式碼註解色 | 淺 `#888B94`（2.76）／深 `#565F89`（2.76）| `#64666F`（4.63）／`#7B83AC`（4.63）| 不及 4.5:1，保色相只動明度。🔴 第一版我寫「壓到 4.5+」**沒有實算**，`audit-render` 量出 4.11 才抓到 |
| share-button | Web Component（shadow DOM）| light DOM `.bh-share` | 艙宣告掛宿主即可，不需要 shadow root；也讓 verify 量得到 |
| 列印 | 艙不拆 | `@media print` 全拆 | deferred 在紙上沒有視窗 |
| body 底色 | 透明（底色在 body grid 本身）| `body` 也塗 `--bh-bg` | 本份底色在 `.bh-page`，寬螢幕兩側要一致 |
| `.bh-btn` | 無 light-DOM 按鈕 | 補寫（引文底＋引文框，與焦點環同一組色）| 不當主張 |

### ⚠️ 未解：390 寬原站到底溢不溢出

`captures/infrequently/responsive.json` 記 390 寬 `overflowPct: 31`；
今晚 `_tmp` 用 mobile 模式重量原站，`scrollWidth = 390`（不溢出），給 pre 加 inline-size 也不變。
**兩次量測對不上，原因未查**（可能是 probe 用非 mobile 模式、或 capture 時載入了不同內容）。
本份的 code 艙 inline-size 是依**本份自己**的 390 量測決定的，不依賴原站這個數字。

---

## 字型

| 檔 | 原站路徑 | 授權 |
|---|---|---|
| `assets/fonts/rubik-var.woff2` | `/assets/fonts/rubik_var_latin_greek.woff2`（wght 300–900）| OFL 1.1，`OFL-Rubik.txt` |
| `assets/fonts/playfair-caps.woff2` | `/assets/fonts/playfair_caps.woff2`（opsz/wdth/wght，57 字形）| OFL 1.1，`OFL-Playfair.txt` |

授權依據：字型 name table 版權列指向 `github.com/googlefonts/rubik`／`googlefonts/Playfair`，
GitHub API 報 `OFL-1.1`，兩份 OFL.txt **無 Reserved Font Name**（grep 零命中）⇒ 原站的子集可再散布。
檔案原封不動（未再子集化）。

h1 `font-stretch: 400%` 照抄 —— 超出 wdth 軸上限 112.5%，瀏覽器夾到最寬；抄的是「最寬」這個意圖。

---

## 誠實的空洞

- **`contain: size` / `strict` 在真實元件上** —— 原站 0 處，本份也沒做
- **`contain-intrinsic-size: auto` 記憶值的效果** —— paint-budget 已記無法量出差別，本份沿用原站寫法、不做主張
- **原站的 `wpt-filmstrip` 真的內容**（WebPageTest 影格）—— 首頁無此元件，本份用佔位格子示範
- **view transition（`view-transition-name: sidebar`）** —— 屬 view-transitioned 維度，只保留宣告不驗
- 預覽圖拍攝時系統是深色外觀（03:27），兩張預覽是**深色主題**

## 第 3 份若要重開

- 找真的用 `contain: strict`（配明確尺寸）的元件庫 —— 虛擬列表的列容器最可能
- `content-visibility: hidden` 當分頁／tab 切換（保留渲染狀態），paint-budget 只用在抽屜
