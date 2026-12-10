# CJK Measure

> 改行 — **斷行的位置不是作者排的，是瀏覽器用語言知識算的。**

拆解自 **[ics.media](https://api.example.com/)**（ICS MEDIA，日本的前端技術媒體），
擷取於 2026-10-05，報告日 2026-10-06。
風格分類 `cjk-line-breaking` —— **新增的第 27 類**，這是第 1 份（1/2）。

---

## 主張

傳統上「一行放到哪裡斷」是作者的事：`<br>` 硬換、`<wbr>` 給提示、
`&thinsp;` 手動塞空隙、或用 JS 量寬度再切字。
那些做法有同一個問題 —— **內容一改就要重排，換語言全部失效**。

原站把這整件事交給瀏覽器，而且**依語言分派**：

| 決定什麼 | 交給誰 | 實測 computed | 處數 |
|---|---|---|---|
| 日文要斷在哪 | UA 的形態素解析 | `word-break: auto-phrase` | 10 |
| 行首行末不能放什麼 | JIS 禁則表 | `line-break: strict`（`body`）| 2 |
| 英文段落的末行孤字 | UA 的 pretty 演算 | `text-wrap: pretty`（只給 `:lang(en)`）| 1 |
| 全角標點的空隙 | 字型的 `palt` 表 | `font-feature-settings: "palt"` | 12 |
| 漢字的字身寬度 | 字型的比例度量 | `font-variant-east-asian: proportional-width` | 2 |
| 真的塞不下時 | UA | `overflow-wrap: anywhere`（`body`）| 1 |

規則依語言分派的證據：`:lang(ja)` **16 處** vs `:lang(en)` **9 處**，
而且 `:root:lang(en)` 連字族都換掉（`--font-sans: sans-serif`）。

### 🔴 auto-phrase 真的改變斷行 —— 不是「CSS 裡寫了」而已

`node scripts/_ics-claims-2026-10-06.mjs` 開真瀏覽器量 computed ＋ 幾何，
掃 **4 句日文 × 9 個容器寬度**：

```
27/36 組的每行寬度與 word-break: normal 不同
對照組 keep-all 只有 1/36 不同   ← 證明那個量法不是在亂報差異
首例 @180px：
  auto-phrase [80, 175, 144, 144]
  normal      [176, 175, 176, 16]   ← 最後一行只剩 16px（一個字）
```

### 🔴 我差點宣告「這個機制沒生效」—— 單一樣本的陷阱

初版的量測只用**一句日文 × 一個寬度**（260px），結果
`auto-phrase` 與 `normal` 的每行寬度**完全相同** `[255, 256, 175]`。
那個數字看起來就是「機制沒有生效」的鐵證。

`scripts/_ics-autophrase-2026-10-06.mjs` 掃格點後才知道：

| 查到的事實 | 值 |
|---|---|
| `CSS.supports('word-break','auto-phrase')` | **true** |
| 設定後的 computed | **auto-phrase**（沒有靜默退回 normal）|
| 4 句 × 9 寬度的差異率 | **27/36** |
| 我那一組 | 剛好落在無差異的那 9 組 |

> 🔴 **單一樣本量不出差異 ≠ 沒有差異。**
> 這是 G-7「不要拿單一樣本做全稱推論」的另一面 ——
> 那條講的是「量到一個就推論全部」，這條是「**量不到就推論沒有**」。
> 兩個方向都錯，而且後者更危險：它會讓人放棄一個其實可用的機制。

---

## 為什麼是這個站

### 配額表三格缺 1，三格都不是「還沒找」

`node scripts/status.mjs --quota` 當日顯示：

| 配額格 | 處理 |
|---|---|
| `form-stateful` (1/2) | 2026-09-28 實測 8 個 classless 框架，picocss 用作者手設的 `aria-invalid` 控狀態 ＝ **定義明文排除**。誠實留缺。 |
| `vertical-writing` (1/2) | 2026-09-28 實測 30 個日文站，只有 iwanami 真的渲染直排（已收）。 |
| `metric-derived-spacing` (1/2) | **本次實測 46 站**（`node scripts/_cand-metric2-2026-10-06.mjs`）—— 見下。 |

### `metric-derived-spacing` 第 2 份：46 站實測後判定仍留缺

BACKLOG 2026-10-04 指明第 2 份該補第一份的空洞
（`margin-trim` 型或 `font-size-adjust` 型，兩者全庫 bundle 皆為 0）。
本次掃 46 站（CSS 專家部落格／字型廠商／Safari 生態／CJK 字型／元件庫五批），
**補空洞軸的最高分只有**：

| 站 | `margin-trim` | `font-size-adjust` | 判定 |
|---|---|---|---|
| `pangrampangram.com` | 0 | 2 | ❌ 只在 `.card-product__pangram` 與一個 badge ＝ **試用** |
| `bell.bz` | 0 | 1（`body`）| ❌ BACKLOG 已記，單一選擇器 |
| `www.sarasoueidan.com` | 1（`blockquote`）| 0 | ❌ 單一選擇器 |
| `webkit.org` | 1 | 0 | ❌ 同上 |
| `kizu.dev` / `chenhuijing.com` | 0 | 1 | ❌ 同上 |

**全部是「某一個選擇器上試了一下」，不是把它當系統在用** ——
沿用 10-04 訂的判準（核心軸要出現在多個元件上）⇒ **第五次誠實留缺**。

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

**先量再選**，可重跑：

```bash
bash scripts/_gap-2026-10-06.sh                      # 3 個候選叢集，58 bundle + 69 capture
node scripts/_cand-textspace-2026-10-06.mjs <url>... # 候選站訊號
node scripts/_fp-palt-2026-10-06.mjs <url>...        # 🔴 假陽性查驗（見下）
node scripts/_ics-claims-2026-10-06.mjs              # 開真瀏覽器量 computed
```

掃了三個叢集，**只有第三個是真空缺**：

| 叢集 | 結果 |
|---|---|
| A. 顏色是算出來的（`rgb(from)` / `color-mix` / `contrast-color`）| ❌ **不是空缺** —— bundle 側已有 `oklch(from` 5 處、`color-mix` 75 處 |
| B. 圓角形狀是獨立變數（`corner-shape` / `superellipse`）| ❌ 核心軸非零的站全被排除（見下）|
| C. **斷行與字間由 UA 依語言決定** | ✅ `text-spacing-trim` 0/0、`text-autospace` 0/0、`text-wrap-style` bundle 0 |

B 叢集排除的理由（掃 70 站）：

| 站 | core | 為什麼不能用 |
|---|---|---|
| `www.framer.com` | 37（最高）| ❌ 選擇器全是 `.framer-np6Tf .framer-1m8d8uo` 編輯器 hash；且既有 capture 已有 **4 份** `omnira.framer.website`（同一個產生器）|
| `utilitybend.com` | 28 | ❌ 已收錄（`ua-generated-ui`）|
| `nerdy.dev` | 24 | ❌ 已收錄（`scroll-linked`）|

⚠ `agent-reel` 那 4 處 `corner-shape` 是**我自己補的 `@supports` 漸進增強**
（`var(--ar-corner, round)` ＋ 一個 `@supports`），不是「把形狀當設計變數」——
與 2026-09-29 的 `forced-colors` 同形（bundle 側的 2 處也都是我補的）。

### 🔴 我自己的腳本產生了一個假陽性數字

`_cand-textspace` 的 ①軸有一項 `font-feature halt/palt` 用的 pattern
**沒有 word boundary**：

```js
n(t, /["']?(halt|palt|pwid|hwid)["']?/g)   // 🔴 會命中 palette / asphalt
```

`nintendo.com/jp` 報 core=28 全部來自這一項。
在用那個數字下判斷之前寫了 `_fp-palt-2026-10-06.mjs` 逐一展開：

| 站 | 寬鬆（無邊界）| 嚴格（帶引號）| 在宣告裡 | 假陽性來源 |
|---|---|---|---|---|
| `nintendo.com/jp` | 28 | 28 | **28** | ✅ 無 |
| `developer.hatenastaff.com` | 24 | 24 | **24** | ✅ 無 |
| `note.jp` | 8 | 3 | **2** | 🔴 `ture-settings-palt`×2、`font-palt`×1 |
| `ics.media` | 6 | 6 | **6** | ✅ 無 |

> 🔴 **這次運氣好**（最高分那兩站剛好沒有假陽性），但 `note.jp` 證明破口是真的。
> 判準：**pattern 是我隨手定的，而輸出的數字看起來跟真的量過一模一樣。**

### 選站：140 站實測（三批去重後），ics.media 勝出

🔴 站數是數出來的不是憑印象：`bash scripts/_count-scanned-2026-10-06.sh`
→ A 46 ／ B 70 ／ C 30，合計 146、去重後 **140**。
⚠ 初稿我在這裡寫「102 站」「50 站」「42 站」三個數字，**全部是憑記憶寫的且全錯** ——
而「掃了 N 站」正是「誠實留缺」這個結論的唯一支撐。

C 叢集（斷行與字間）掃了 30 個 CJK 排版相關站，核心軸非零的只有 5 個：

| 站 | 核心軸 | 為什麼不是它 |
|---|---|---|
| `www.nintendo.com/jp` | 28（全是 `palt`）| ❌ 只有字型特性，**斷行一條都沒有**（`auto-phrase` 0 / `line-break` 0）|
| `developer.hatenastaff.com` | 24（全是 `palt`）| ❌ 同上；且 offsite CSS |
| `note.jp` | 8 | ❌ 2 處真宣告，其餘是假陽性 |
| `smarthr.design` | 1 | ❌ `text-spacing-trim: space-all` 一處 ＝ 試用 |
| **`ics.media`** | **6 `palt` ＋ 10 `auto-phrase` ＋ 2 `line-break:strict` ＋ 1 `text-wrap:pretty`** | ✅ **四條軸都有，而且是依語言分派的一整套** |

🔴 **G-143 已查**：`python3 scripts/check_prior_verdict.py https://api.example.com/`
→ exit 0，無既有記錄；全 repo `grep ics.media` 零命中。
CSS **39KB 全第一方**（0 個外部網域）。

---

## 資料健康

| 項目 | 值 | 判讀 |
|---|---|---|
| 元素數 | 1448 | ✅ |
| 按鈕樣本 | 5 | ✅ 全部第一方（`btn` / `btn-primary` / `btn-secondary`），**無任何第三方 class** |
| 卡片樣本 | **0** | 🔴 **這是有效結果，不是抓取失敗** —— 見下 |
| CSS 變數 | 22 | ✅ |
| 雙主題 | `true`（`prefers-color-scheme`）| ✅ |
| CSS | 39KB 第一方 / 0KB 外站 | ✅ |

### 🔴 `cards: 0` 為什麼是正確的

`scripts/_ics-cards-2026-10-06.mjs` 用 CDP **逐條判定 `capture.mjs` 的四道濾網**：

```
div.entry         339x264  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 被「有底色/邊框/陰影」擋
div.sc            524x365  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 同上
div.youtube-card  524x295  bg=rgba(0,0,0,0)  border=0px  shadow=none  → 同上
li.category-list-item 216x42                                          → 被尺寸擋（h<60，正確）
```

**74 個 `.entry` 全部進了候選**（2026-09-26 加的「≥3 個同 class 兄弟」結構訊號成功），
卡掉的是後面那道「塗裝」濾網 —— 而**濾網的判斷是對的**：
ics.media 的卡片**刻意零塗裝**，邊界由縮圖界定，層次由間距與字級對比做出來。

⚠ **與 G-7 的 ibm 事故不同**（那次真元件從未進候選、抓到的是第三方 widget）：
這次沒有抓到任何錯的東西，只是沒抓到東西。
已記進 `KNOWN-ISSUES.md` 2026-10-06（`sampleHealth` 分不出這兩種 0）。

🔴 **所以 `components/layout.css` 的 `.cm-card` 沒有 background / border / box-shadow。
不要因為看起來平就補陰影 ——** 那會把一個刻意的決定當成缺漏來修。

---

## 驗證

```bash
node scripts/_ics-claims-2026-10-06.mjs       # 13/13　開真瀏覽器量 computed，兩個頁面
bash scripts/_ics-negctl-2026-10-06.sh        #  8/8　 植入 6 個 bug，各自只掉在預期那一條
python3 scripts/_cm-contrast-2026-10-06.py    # 27/27　每個註解裡的對比數字都實算
node scripts/_ics-autophrase-2026-10-06.mjs   # 追查「幾何無差異」是哪一種原因
```

### 🔴 負向控制：兩個「植入後仍全綠」都不是斷言沒鑑別力

第一輪 6/8，兩個植入後仍全綠。
判準是「植入全綠有三種解釋，不可預設是②斷言無鑑別力」，
所以寫了 `_ics-negctl-why-2026-10-06.sh` 追查：

| 植入 | 我以為 | 🔴 實測 | 結論 |
|---|---|---|---|
| `WIDTHS` 縮成 `[260]` | 差異會掉到 0 | **3/4 組仍有差異** | ③植入無害 —— 我記錯了哪個寬度沒差異（無差異的是另一句日文）|
| `.article h3` 放寬成 `h3` | 首頁 pw 會變 >0 | **仍是 0** | ③植入無害 —— 那個規則是 `:lang(ja)` ＋ `.article` **雙條件**，首頁沒有 `.article` |

⇒ **兩個都不補斷言**（補了就是為了讓紅燈出現而改判準），
改成兩個**真的會改變行為**的植入：
`auto-phrase` 換成 `normal vs normal`、`fontVariantEastAsian` 讀成 `fontVariantCaps`。
兩個都正確掉在預期那一條 ⇒ **8/8**。

### 🔴 我在註解裡編了四個對比數字（今晚第二次同型錯誤）

`_cm-contrast-2026-10-06.py` 的斷言寫死「註解裡宣稱多少」，所以抓到了：

| 寫的 | 實算 | 後果 |
|---|---|---|
| `#5B4BD6` 對淺底 5.78 | **5.46** | 結論不變（仍過 AA）|
| `#5B4BD6` 對深底 2.85 | **2.66** | 結論不變（仍不過）|
| `#A79CFF` 對深底 8.18 | **6.86** | 結論不變 |
| `#202020` on accent **8.49** | **4.37** | 🔴 **結論反了** —— 那個組合其實不及格，改用 `#1A1A1A`（4.67）|

⚠ 最後那個最嚴重：**我用一個編的數字證明一個不合格的組合可以用**，
與 tategaki-column 2026-09-28 完全同型（那次也是三個編的數字，
其中一個同樣是「用假數字證明一個不能用的色可以用」）。
五支通用驗證器一支都抓不到 —— 因為編出來的數字與其他內容完全不矛盾（G-7）。

---

## 特徵 CSS

### 🔴 核心：三行基底 ＋ 依語言分派

```css
/* 每個頁面都要有的三條（實測 body 的 computed）*/
.cm-root {
  line-break: strict;        /* JIS 禁則 */
  word-break: normal;
  overflow-wrap: anywhere;   /* 真的塞不下時交給 UA */
}

/* 日文：行距、palt */
.cm-root:lang(ja) {
  line-height: 1.75;
  font-feature-settings: "palt";
}

/* 日文標題與卡片標題：交給 UA 依詞組斷 */
.cm-phrase:lang(ja) { word-break: auto-phrase; }

/* 拉丁段落：避免末行孤字（🔴 原站只給 :lang(en)，ja 不給）*/
.cm-root:lang(en) :is(h1,h2,h3,h4,h5,h6,p) { text-wrap: pretty; }
```

🔴 **前提是 HTML 要有 `lang` 屬性。** 沒有 `lang` 這整節靜默失效，
而且**畫面不壞、不報錯** —— 只是斷行變回 UA 預設。
`examples/ui-kit.html` 有一個「忘記寫 lang」的對照區塊。

### 🔴 程式碼區塊要明確關掉

```css
.cm-code {
  word-break: normal;            /* 不要 auto-phrase */
  overflow-wrap: normal;         /* 不要 anywhere（會切斷識別字）*/
  line-break: auto;              /* 不套 JIS 禁則 */
  text-autospace: no-autospace;  /* 若支援 */
}
```

程式碼的斷行必須由作者控制。`auto-phrase` 會對英數做詞組判斷，
把 `getComputedStyle` 斷成兩段 —— 讀起來像兩個不同的識別字。

### 漸進增強（不是識別度）

```css
@supports (text-spacing-trim: trim-start) { … }
@supports (text-autospace: normal)        { … }
```

🔴 實測原站這兩個屬性**只有 `normal`**（＝預設值，依 G-20 不算用了它），
所以**不把它們寫成識別度**。
⚠ 這是 tategaki-column 踩過的坑（把 `hanging-punctuation` 當成生效的特徵，
而 Chrome 不支援）—— 沒查支援度就宣告成立。

---

## 不照抄原站的地方（逐條）

| # | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| 1 | `--color-bg: var(--lightningcss-light,#eff2f5) var(--lightningcss-dark,#202020)` | 原生 `light-dark()` ＋ `@supports` 後備 | 那是 **lightningcss 的建置輸出**，不是作者寫的語法 |
| 2 | 主要按鈕 `#7E70FE` 配白字（實算 **3.73** < AA）| 改用原站自己的 `--color-bg-btn` `#1976D2`（實算 4.60）| 🔴 原站真的不合格（`draft.json` 那 2 筆 warning 是對的，**不是誤報**）|
| 3 | 連結 hover 用 `#7E70FE`（深底實算 **4.37**）| `--cm-accent-ink`（深色模式 6.86）| 差一點不到 4.5 |
| 4 | `--color-border: #D6D6D61A`（10% 白）| 淺色模式改實色 `#DDDDDD` | 10% 白在淺底幾乎看不見 |
| 5 | 欄數用 `max-width: 768px` 切 | `grid-template-columns: repeat(auto-fill, minmax(280px, 1fr))` | 🔴 **行寬才是斷行的條件，不是視窗寬** —— 同一張卡放進側欄時視窗沒變但行寬變了 |
| 6 | 斷行規則寫死在選擇器上 | 抽成 `--cm-wordbreak-ja` 等 token | 同一份版面要能換語言 |

⚠ **`#7E70FE` 保留但限定用途**（G-8 的做法：不要把一個真實存在的 token 誤刪，
改成寫清楚它能用在哪）：✅ 底色配深色文字、邊框、小面積裝飾 ／ ❌ 底色配白字。

---

## ✗ 不要做的事

- ❌ **不要給卡片補陰影或邊框** —— 實測 74 個卡片塗裝全為零，那是刻意的
- ❌ **不要內嵌字型** —— 主張是「換字型後要自己對」，釘死字型等於主張消失
  （帶 `.no-webfonts` 標記 ＋ `tokens/fonts.css` 開頭的 `@no-webfonts` 註解）
- ❌ **不要把 `auto-phrase` 套在程式碼或英數識別字上**
- ❌ **不要忘記 `lang` 屬性** —— 整套規則會靜默失效
- ❌ **不要把 `text-wrap: pretty` 也給日文** —— 日文每個字都能斷，本來不會出現孤字
- ❌ **不要用 `em` 當行寬** —— 日文在意「一行幾個字」，用 `ch`

---

## 檔案

```
bundles/cjk-measure/
├── .no-webfonts              🔴 零載入標記（audit-fonts.mjs 讀這個）
├── styles.css                入口（@import 四個檔）
├── tokens/
│   ├── colors.css            light-dark() 雙主題 ＋ forced-colors
│   └── fonts.css             🔴 字族／字級／字距 ＋ **斷行與字間那一整節**
├── components/
│   ├── layout.css            容器／網格／卡片（零塗裝）／行寬
│   └── components.css        按鈕／分段控件／標記／程式碼區塊／ripple
└── examples/
    ├── ui-kit.html           🔴 左右對照：同文章同寬度，只差 word-break
    └── article.html          文章內頁：長段落、內頁小標的 proportional-width
```
