# Genko Cell

> **字距與行距不是挑好看的，是照格子量出來的。**
> 一個字往下走一格、一行往左走一格，格子畫在同一個 em 上。

拆解自 **[www.bunshun.co.jp](https://api.example.com/)**（株式会社 文藝春秋）首頁，擷取 2026-11-01。
風格分類 `vertical-writing` —— **第 2 份（2/2），本分類滿額**。
`genko` ＝ 原稿用紙（げんこうようし），一格一字的稿紙。

---

## 主張

原站首頁是橫排的企業站，中間嵌一塊**直排島**（菊池寬的創刊辭），背景鋪 33×24 px 的原稿用紙格圖。
量下去發現：本文的字距與行距**是照那張格圖調的** ——

| 量 | 原站實測（`scripts/_bs-grid-2026-11-01.mjs`）| 對應 |
|---|---|---|
| 字步（同一直行相鄰字 y 差）| **24px × 153 次** | = 格圖高 24 |
| 行步（相鄰直行 x 差）| **33px × 5 次**（line-height 2.07 = 33.12）| ≈ 格圖寬 33 |
| 字的 y 相位 | 16.6 × **164 / 166** | 每個字落在同一格位 |
| 字的 x 相位 | 5.5～8.5 **散成六組** | 33.12 ≠ 33，每行差 0.12px，慢慢滑出格線中央 |

所以這份的主張是一句可以直接驗的話：**每個字的 rect 對格子原點取 mod，相位必須全部一樣。**
`scripts/_gc-claims-2026-11-01.mjs` 對每一個字量這件事（不是量 CSS 裡有沒有寫）。

### 補了 tategaki-column 的什麼

| | `tategaki-column`（第 1 份，iwanami）| `genko-cell`（本份）|
|---|---|---|
| 原站直排的是 | **只有區塊標題**（本文直排是 bundle 加的）| **本文段落**（原站真的這樣排）|
| 直排怎麼嵌進頁面 | 整欄 `.tc-column-page` | `inline-block` 島＋父層 `text-align: center`，**依內容寬度置中**（orthogonal flow）|
| 字距行距的依據 | 實測原站值 | **格子**（字步＝格高、行步＝格寬，同一個 em）|
| 主題 | 座標系（logical 屬性）| 度量（字落在格子裡）|

---

## 為什麼是這個站

### 🔴 09-28 的「30 站只有 iwanami」是量測儀器的盲區

`vertical-writing` 自 09-28 起標「實測封鎖」，理由是 `_cand-vertical-2026-09-28.mjs` 掃 30 個日文站只有 iwanami 真的直排。
**bunshun 就在那 30 站裡，被判 0**（`systems/iwanami/DESIGN.md` 第 200 行）。

今晚用真瀏覽器重量（`_vw-live-2026-09-28.mjs`）：bunshun **21 個直排元素**，含 4 個引文行（41×588）與 5 個本文段落（98×528）。
差異來源：

```
<link> skin.css
   └ @import skincommon.css
        ├ @import base.css
        └ @import contents.css   ← 直排規則全在這裡
```

fetch 版候選器只讀 `<link>`，**`@import` 進來的表完全看不到** —— 10-31 BACKLOG 已預告「09-28 那支是 fetch 版，可能漏掉 JS 注入的 CSS」，實際是漏掉 `@import`。
`scripts/_vw-source-2026-11-01.mjs`（CDP `CSS.getStyleSheetText`，拿得到所有樣式表）列出規則與來源，全第一方。

### 🔴 而且 `capture.mjs` 也有同一個洞

第一次 capture：`styles.css` 26KB、`vertical-rl` **0 處**，capture 照樣印 ✓。
`capture.mjs` 用 `sheet.cssRules` 取頂層 `cssText`，`@import` 只留一行字、被引入的表整份不見。
**修了**（遇到 `CSSImportRule` 遞迴收子表；跨網域維持舊行為不補；`seen` 去重）—— 重抓 104KB、`vertical-rl` 2 處、三張子表都進來。
全庫還有 9 份 capture 有 `@import`，影響範圍見 KNOWN-ISSUES 2026-11-01（今晚沒重抓 —— 那些多半是跨網域字型，凍結基準不動）。

今晚另掃 20 個日文站（出版社、博物館、和菓子、茶舖）只有 3 站有直排：`bunshun`（本文）、`ippodo-tea`（2 個標題）、`msz`（1 個 `<em>`）。選本文直排的那站。

### 資料健康

| 項目 | 值 |
|---|---|
| `sampleHealth` | 按鈕 3（原始碼線索 4，吻合）/ 卡片 10 / warnings 1（樣本少，已查證）|
| 第三方污染（mkto / geo- / onetrust / truste / intercom）| **0 命中** |
| CSS 來源 | 全第一方（`/Portals/…`）；lightcase（lightbox 套件）不收 |
| 截圖 | Claude 看三張圖：無 modal、無 cookie 遮罩、無聊天機器人 |

---

## 不照抄原站的地方（都是修正，逐條列出，全部有負向控制）

| # | 原站 | 實測問題 | 本份 | 負向控制 |
|---|---|---|---|---|
| 1 | 格子是父層背景圖（`center center`），字在子層 | 對齊靠「剛好都置中」，相位由視窗寬決定；格子是 px，字級一改就脫鉤 | 格子畫在 `.gc-genko` 自己的 content-box、全用 em（16→21px 格子跟著）| `pxgrid` |
| 2 | `line-height: 2.07`（33.12px）對 33px 的格 | 每行偏 0.12px，x 相位散成六組 | 行步與格寬綁同一個 token `--gc-lead: 2.0625em`（33px）| `lh207` |
| 3 | 引文續行 `text-indent: 1em` | 少一個字距：首行「私」y=72.63、續行首字 y=67.19，差 5.44px | 懸掛縮排 = 一個字步（`1em ＋ .2em`），不必手動斷行 | `indent1` |
| 4 | `<span style="letter-spacing: normal">――</span>` | 線接起來了，但兩個 dash 只佔 2em（不是 2 格 3em），後面的字偏 1em（原站剛好接「。」後換段，看不出來）| `.gc-dash` inline-block 撐成兩格、線置中 | `nodash`／`dashgap`／`dashjust`／`dashind` |
| 5 | 段落 `padding: 4em 1em 0` | 2.67 格、0.48 行 —— 非整數格 | 段間空一整行、段首縮一整格 | `pemb` |
| 6 | 日期色 `#A5A5A5` | 白底 2.46 不及格 | `#666666`（5.74）| — |
| 7 | `html, body { min-width: 1040px }`、無 meta viewport | 沒有手機版，整頁橫捲 | 頁面回流、直排島自己橫捲（390 寬 `scrollWidth` = 390）| — |

### 加法（原站沒有、但格子成立需要）

| 加了什麼 | 為什麼 | 負向控制 |
|---|---|---|
| `text-spacing-trim: space-all` | Chrome 預設 `normal` 會把相鄰全形標點（「、」」）擠半格 → 後面全部偏 .5em。原站本文剛好沒有相鄰標點。⚠ 這是 `yakumono-trim` 的反面 —— 那份要擠，這份不能擠 | `trim` |
| `.gc-genko p { line-height: inherit }` | layout.css 的全域 `p { line-height: 1.6 }`（原站逐字）會蓋掉格子的行步 —— 初稿就是這樣，每行偏 7.4px | `plh` |
| `.gc-tcy`（縦中横）| 半形數字在 `mixed` 下側躺，一個「1」佔 0.6em。原站全部打全形（１００），本份兩條路都給 | `notcy` |
| 行長定在島上 | 不定的話引文的行長是 orthogonal flow 的 fallback（≈ 視窗高），比本文多拖 380px（Claude 看預覽圖抓到）| `islen` |
| `line-break: strict` | 格子裡「。」掉到行首會留一格空 | — |

---

## 🔴 Chrome 156：forced-colors ＋ 直排縦中横 ＋ 拉丁字型 ⇒ 渲染器卡死

第一次跑 forced-colors 驗證，頁面**整個沒有回應** —— 連 `Runtime.evaluate('1+1')` 都不回。二分到最小重現：

```bash
bash scripts/_gc-fc-hang-2026-11-01.sh
# == forced-colors: active ==
# 卡死 a1 Arial 80    卡死 a2 Georgia 80    卡死 a3 system-ui 80
# OK   b1 Arial 8（1 字）  OK b2 Hiragino 80  OK b3 forced-color-adjust:none
# == forced-colors 關閉 ==
# OK   a1
```

條件：`writing-mode: vertical-rl` ＋ `text-combine-upright: all` 合成 **≥ 2 字** ＋ 字型堆疊第一個能畫那串數字的是**拉丁字型**。
繞法：`.gc-tcy { forced-color-adjust: none; color: CanvasText; background-color: Canvas }`（自己指回系統色）。負向控制 `tcyfc` 拿掉繞法 → CDP 逾時。

🔴 **既有的 `tategaki-column` 兩頁在 forced-colors 下也卡死**（`ui-kit.html`、`reader.html`）—— 它的驗證 09-28 跑過 forced-colors，所以這是 Chrome 版本之後才出現的。記入 KNOWN-ISSUES，今晚沒修那份（不中途換題）。
⚠ 只驗過 headless macOS。Windows 實機高對比模式沒驗（本機沒有）。

---

## 沒有做的事（誠實的空洞）

- **「――」中間仍有 3px 斷口**：`scripts/_gc-dash-pixels-2026-11-01.mjs` 截 4 倍圖掃中線 —— bundle 與原站**都是兩段各 52px、中間斷 12px（@4x）**。那是 Hiragino「―」字形本身的上下留白，字距拿掉也消不掉。Claude 看預覽圖說「兩格之間斷開」是對的。要接成一條得改用畫的線（`border`／漸層），但那會讓 forced-colors 與複製文字變複雜 —— 今晚沒做
- **原站的格子比本份淡**：原站直線 2px `#F6F6F6`、橫線 1px `#F8F8F8`（逐像素讀 `bg_introduction.png`），本份照抄色值與線寬；Claude 目視「單條線差不多、但整體比原站重」—— 原站格子是滿版鋪到整個區塊，本份只畫在本文的 content-box 裡，**有邊界**，所以看起來是一塊方格。這是設計選擇（格子屬於本文，不屬於區塊），但確實跟原站不一樣
- **引文的實際文字底緣不一定與本文切齊**：⑬ 驗的是**盒子**底緣相同（同一個行長）；文字本身的長度由內容決定，最後一行沒排滿就會短一截
- **深色主題**：原站 `dualTheme: false`、mechanism 全空 —— 照實做單一淺色
- **互動位移**：draft 說「hover/active 有位移」，實查是漢堡選單關閉鈕的 `rotate(180deg)` 與第三方 lightcase。本份沒有那些元件 ⇒ `verify.mjs` 特徵 CSS 2/3 留紅（見 DESIGN.md 處置表；**刻意不在 DESIGN.md 裡引一段 CSS 湊 regex**）
- **事業紹介的照片**：原站 5 張實拍，本份 `.gc-card__fig` 是灰底佔位（不搬圖）

---

## 驗證

| 關卡 | 結果 |
|---|---|
| `node scripts/_gc-claims-2026-11-01.mjs` | **157 / 157**（3 頁 × 1440／字級 21px／390／forced-colors）|
| `bash scripts/_gc-negctl-2026-11-01.sh` | **15 / 15** 轉紅，每項都轉在它該轉的那一條 |
| `node scripts/verify.mjs bunshun` | 色彩 2/2、主色 3/3、排版 3/3、圓角通過、特徵 CSS **2/3**（互動位移，見上）|
| `npx @google/design.md lint` | 0 errors（9 warnings 皆為「token 未被元件引用」）|
| `node scripts/check-bundles.mjs genko-cell` | 1/1 無問題（元件 5 個，命名空間 GenkoCell）|
| `node scripts/verify-fonts.mjs genko-cell` | 無外部請求、無 404（`.no-webfonts`，系統字）|
| `node scripts/audit-render.mjs genko-cell` | 三頁 × 兩輪 lowContrast none、dirty none |
| `node scripts/verify-forced-colors.mjs genko-cell` | ✗ ui-kit 卡片 3/12。3 個 `a.gc-card` 本身沒框 —— 原站就是無框卡片，靠內部圖區的框辨識（那條框是這支抓到後補的，12 → 3）；另 6 個是 `[class*="card"]` 子字串把 `.gc-card__num`／`.gc-card__title` 當卡片（KNOWN-ISSUES 10-16，**第八站**）|

### 🔴 驗證器第一版自己的錯（都修了，留紀錄）

| 現象 | 實際 |
|---|---|
| ⑨「島寬 < 父層 90%」在 ui-kit 紅 | ui-kit 把島放在會收縮的 `<figure>` 裡，父層跟著縮 ⇒ **量錯對象**（同 G-197）。改成「島寬 = 子元素 margin-box 聯集」|
| ⑫「兩個 dash rect 間隙 = 0」植入字距也是 0 | Range rect **包含字距** ⇒ 無鑑別力。改量每條 dash 的 rect 高 = 1em |
| 植入用 `addScriptToEvaluateOnNewDocument` append `<style>` | 那時 `document.head` 不存在，被 HTML 解析器丟掉 ⇒ **植入全部沒生效**（G-199）。改寫臨時副本、`<style>` 放在 `</head>` 前；每輪印「🧪 植入的 style 在頁面上」|
| 「forced 下改回漸層」植入不轉紅 | Chrome 在 forced-colors 下自己把漸層 `background-image` 算成 `none`（實測對照）⇒ 那條規則**冗餘**，不是斷言壞了。已從負向控制移除並註明 |

---

## 檔案

```
genko-cell/
├── styles.css                 單一入口
├── tokens/
│   ├── colors.css             黑白四灰＋格線色（逐像素讀原站格圖）
│   ├── fonts.css              @no-webfonts；明朝（內容）／角ゴ（介面）
│   └── scale.css              🔴 --gc-track／--gc-cell／--gc-lead／--gc-box
├── components/
│   ├── layout.css             橫排的地：標題、頁首尾、焦點、窄寬
│   ├── components.css         按鈕（白／黑／切角）、卡片、新聞列、標籤
│   ├── genko.css              🔴 識別度：直排島＋原稿用紙格
│   └── components.bundle.js   window.GenkoCell：Button／Genko／Heading／Card／News
├── examples/                  manifesto（創刊辭）／column（隨筆）／ui-kit
└── assets/preview-*.png
```

### `components.bundle.js` 的職責邊界

🔴 **不量字、不插空白、不算格子。** 對齊是 CSS 的事。
縦中横只在呼叫端明確給 `{ tcy: "12" }` 時包 —— 不自動掃數字（3 位以上合成會擠扁，打全形還是合成是寫稿的人決定的）。

```js
GenkoCell.Genko({
  quote: "「頼まれて書くことに飽きた。」",
  rows: 22,                                   // 一行幾格（4～40）
  items: ["第一段。", ["以来", { tcy: "80" }, "年", { dash: true }, "。"]],
});
```

## 使用

```html
<link rel="stylesheet" href="genko-cell/styles.css">
<section class="gc-stage">
  <div class="gc-island" style="--gc-rows: 22">
    <h2 class="gc-quote">「…」</h2>
    <div class="gc-genko">
      <p>第一段。</p>
      <p class="gc-indent">第二段，段首空一格。</p>
    </div>
  </div>
</section>
```

### 格子要成立的最小條件

1. `--gc-rows` 寫在 `.gc-island` 上（島與本文共用行長）
2. 本文裡任何 `p` 都不能有自己的 `line-height`／`letter-spacing`
3. 數字：兩位以內 `.gc-tcy`、三位以上打全形
4. 「――」包 `.gc-dash`
5. `.gc-genko` 背後必須是紙色（行間白是不透明的）
