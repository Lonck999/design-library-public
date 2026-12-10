# Tategaki Column

> 縦組み — **直排不是把橫排轉 90 度，是換一套座標系。**

拆解自 **[www.iwanami.co.jp](https://api.example.com/)**（岩波書店），
擷取於 2026-09-28。風格分類 `vertical-writing` —— **新增的第 24 類**，這是第 1 份（1/2）。

---

## 主張

`writing-mode` 一改成 `vertical-rl`，兩個軸同時換方向：

| | 橫排 | 直排 |
|---|---|---|
| **行**的推進 | 左 → 右 | 上 → 下 |
| **段落**的推進 | 上 → 下 | 右 → 左 |

所以任何寫 `top` / `left` / `width` / `margin-top` 的規則，
在另一種書寫方向裡**不會壞掉、不會報錯 —— 只是安靜地變成另一個意思**。

這份 bundle 的唯一硬紀律：**直排規則一律只用 logical 屬性。**
`_tc-vertical-verify.mjs` 第 ⑦ 項用 CSSOM 掃過所有帶 `writing-mode` 的
`.tc-*` 規則，任何物理方向屬性都會讓它變紅（實測 0 筆洩漏）。

### 🔴 軸向映射是實測的，不是推的

我第一版把映射寫反了，而且反得很合理：
「`padding-top` 是行的起點，所以是 `padding-block-start`」。

實測（`/tmp/axis.html` 的三個 div，CDP 讀 computed）：

| 寫下去的 | `vertical-rl` 下算繪成 |
|---|---|
| `padding-inline-start: 85px` | `padding-top: 85px` ✅ |
| `padding-block-start: 85px` | `padding-**right**: 85px` ❌ |

**`inline` 軸在直排裡是垂直的**（因為行是垂直排的），
所以 `padding-top` 對應 `padding-inline-start`。
寫錯的後果：圖標的留白跑到標題右側，標題變寬、圖標壓在字上 ——
**畫面不壞、不報錯**。是驗證器第 ② 項「直排標題必須窄而高」抓到的
（錯版 115×200，正確版 30×285）。

---

## 為什麼是這個站

### 配額表剩兩格，但兩格都不是「還沒找」

`status.mjs --quota` 當日顯示 `anchored-overlay (1/2)` 與 `form-stateful (1/2)`。

| 配額格 | 處理 |
|---|---|
| `anchored-overlay` | 2026-09-23 實測 44 站判定「找不到誠實的第 2 份」（G-124），09-25、09-27 兩度維持 → **本次第四次維持** |
| `form-stateful` | **本次實測 8 個 classless CSS 框架**（`simplecss` / `picocss` / `watercss` / `missing.style` / `newcss` / `open-props` 等）—— 最接近的 picocss 的 `:user-invalid` 與 `:user-valid` 仍是 **0**，它用作者手設的 `aria-invalid` 屬性（53 處）控狀態，**那等於把 class 換成屬性，正是這個分類定義要排除的做法**（見 `status.mjs` 的 `form-stateful` 註解）。→ 記入 BACKLOG，不硬湊第 2 份。 |

**與其湊一份來源污染／定義不符的第 2 份，不如誠實留缺口** ——
那正是 `carbon-enterprise` 的形狀：數字全對，來源全錯（G-7）。

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

**先量再選**，可重跑：

```bash
bash scripts/_gap-2026-09-28.sh          # 7 大類 / 40 個 CSS 能力，46 bundle + 59 capture
node scripts/_cand-vertical-2026-09-28.mjs <url>...   # 候選站訊號（已過濾 all:unset）
node scripts/_vw-live-2026-09-28.mjs <url>...         # 開真瀏覽器量 computed（G-27）
```

量到的結果 —— **東亞直排是唯一 bundle 與 capture 雙邊都真正歸零的軸**：

| 能力 | bundle | capture（真值） |
|---|---|---|
| `text-orientation` | 0 | **0** |
| `text-combine-upright` | 0 | **0** |
| `ruby-position` / `ruby-align` | 0 | **0** |
| `text-emphasis*` | 0 | **0** |
| `writing-mode` | 2（fluid-measure 附帶） | 少數 |

### 🔴 capture 側那些數字是假陽性（G-20 同型）

第一次跑 `_gap-2026-09-28.sh` 時，capture 側顯示
`text-orientation 71` / `text-combine-upright 35` / `ruby 105` / `text-emphasis 70`，
看起來這個維度在原站裡很常見。

逐一展開後**全部是 `all: unset` 的展開**：

```
beercss/styles.css:
  ...text-anchor: unset; text-autospace: unset; text-box: unset;
     text-combine-upright: unset;
  ...ruby-align: unset; ruby-overhang: unset; ruby-position: unset;
```

而且比例固定（`wm:to:tcu:ruby:te = 1:1:0.5:1.5:1`）—— 那就是重置樣式的指紋。
所以 `_cand-vertical-2026-09-28.mjs` 的計數函式**只算有真正值的宣告**，
排除 `unset` / `initial` / `revert` / `inherit`。

### 選站：30 站實測，3 站進真瀏覽器，只有 1 站過關

`writing-mode` 真值最高的三站再開真瀏覽器量 computed（G-27）：

| 站 | CSS 裡的訊號 | computed 直排元素 | 結論 |
|---|---|---|---|
| `kotoba.ninjal.ac.jp` | wm 3 / to 1 / ruby 2 | **0 個** | CSS 有但沒渲染 → 排除 |
| `kakuyomu.jp` | wm 6（`vertical-rl` ×3） | **0 個** | 同上（直排只在小說閱讀器內頁，首頁沒有）→ 排除 |
| `novelup.plus` | wm 8 / to 1 / tcu 1 | 未測 | 內頁 **CloudFront 403**，抓不到 → 排除 |
| **`www.iwanami.co.jp`** | wm 6 | **6 個真的直排文字**（36×386 / 36×748 / 60×296，全為窄高） | ✅ 選這個 |

CSS 143KB **全第一方**（`common.css` + `top.css`），唯一外網域是 Google Fonts。
`sampleHealth`：按鈕 8 / 卡片 10 / warnings 0。
第三方污染檢查（mkto / geo- / onetrust / truste / intercom…）**0 命中**。

---

## 這份補了什麼（全庫首次）

| 能力 | 全庫原本 | 這份 | 為什麼它是必要的而不是炫技 |
|---|---|---|---|
| `text-combine-upright` | 0 | ✅ `.tc-tcy` | 不做的話直排裡的「2026」變成**一個數字一行** |
| `text-emphasis`（傍点） | 0 | ✅ 三種 | 日文**沒有斜體傳統**（明體斜了就不是明體），合成斜體在直排還會斜錯軸 |
| `ruby-position` / `rt` / `rp` | 0 | ✅ | `over` 在直排＝字的右側、橫排＝上方，**同一個關鍵字兩種方向各自正確** |
| `line-break: strict` | 0 | ✅ | JIS 禁則表 —— 不做「。」會掉到行首 |
| `text-orientation: sideways` | 0 | ✅ `.tc-sideways` | 5 位以上的數字合成會擠爛，改側躺 |
| `forced-colors` 支援 | 1 份 | ✅ | 傍点與ルビ是**語意不是裝飾**，高對比模式下不能消失 |

---

## 不照抄原站的地方（都是修正，逐條列出）

| 原站 | 這份 | 理由 |
|---|---|---|
| `border-right` 給直排文字加行末界線，並在 768px 寫 `border-right: none` 拆掉 | `border-inline-end` | logical 寫法下「行的末端」兩種方向都自動正確，**那條 media query 整個不必存在** |
| `html { font-size: 10px }` + `body { 1.6em }` | 不動 root，token 存換算後的 px | 照抄會讓使用者搬 token 時 `1rem` 突然變成 10px |
| `#999999` 當次要文字色（對紙面 **2.48**） | 只准當邊框，文字改 `--tc-ink-mid`（6.48） | 低於 AA 4.5 |
| 3 個按鈕文字對比低於 AA（extract 警告） | 小字用 `--tc-accent-ink` #017780（實算 4.62）；accent 底色版強制 24px/700 走 large-text 3.0（白字疊 #01A3B0 實算 **3.06**） | 同上 |
| 字距存 px（10 / 15 / 12） | 存 em（0.33 / 0.5） | px 在改字級時會脫鉤；`0.33em × 30px = 9.9px ≈ 10px`，是換算不是改值 |
| 紙紋背景圖 `/images/org/bg.jpg`、三個章節 SVG | 純色 + CSS 邊框菱形（尺寸沿用實測 46px） | 版權素材不搬 |
| 圓角 15 / 20 / 22 / pill | 只收 0 與 7px | 那些全在導覽與搜尋框（橫排 UI），不是本份主題；紙頁沒有圓角 |
| `--color-tan`（與 `--color-bunkei` 完全同值同語意群） | 略去，收 14 個 | 減法，留一個代表 |

### 原站真的只有標題直排 —— 本文直排是加法

實測原站 `writing-mode` 只用在 3 種元素上（`h2` ×2 組、`p` ×1），**全部是區塊標題**，本文是橫排。

🔴 但只做標題的話，這份 bundle 交付的是**一個裝飾效果，不是一套排版語言**。
使用者真正會問的是「本文直排要怎麼排才能讀」，所以加了
`.tc-column-page` 與 `examples/reader.html` 實際回答它
（行長 32em ＝ 32 個字、行距 1.9、禁則、滾輪映射）。

---

## 沒有做的事

- **深色主題**：原站 `theme-modes.json` 的 `dualTheme: false`，
  `mechanism` 四項全空，CSS 裡 0 次 `prefers-color-scheme`、0 次 `light-dark()`、
  0 次 `color-scheme`。
  🔴 **這與 chriscoyier 那個假陰性不同**（KNOWN-ISSUES 2026-09-25 OPEN）：
  那一站是「有雙主題但沒切換器所以測不到痕跡」，這一站是**真的單一主題**。
  所以照實做單一主題，不自己編一套深色。
- **`hanging-punctuation`**：寫了，但 🔴 **Chrome / Blink 不支援**
  （實測 Chrome 153：`CSS.supports('hanging-punctuation','allow-end')` → **false**）。
  只有 WebKit 有 → 列為**漸進增強，不是識別度**。
  ⚠ 初稿我把它當成生效的特徵並讓驗證器去驗那一項 —— 那是沒查支援度就宣告成立。
- **間距基數**：extract 判定【未測得】（最佳候選 5 的整除率僅 0.28），
  故 `spacing.base` 留空，token 只收實測出現過的值（5/7/10/15/20/30），
  沒有插補出來的數字。
- **陰影**：🔴 **不是零** —— 初稿我寫「10 張卡片 `box-shadow` 全部 `none`，
  所以這一份刻意零陰影」，**那句話是錯的而且我沒查就寫了**。
  實測 10 張卡片裡 **5 張有陰影**，全站 `shadows[]` 共 78 次。
  逐條讀原站 CSS 後發現第一方陰影**全部在書封圖上**，
  而且偏移量隨尺寸縮放（85px→2px / 150px→5px / 180px→3px）——
  那是「書有厚度」不是「卡片浮起來」。
  → 收成 `.tc-cover` 三階書影，**卡片本身仍然無陰影**（那部分觀察是對的）。
  ⚠ 這是 G-8 的「A 是錯的 ≠ A 的值是錯的」同型。
  `.gsc-*` 的十幾組陰影是 Google Custom Search，第三方，不收。

---

## 驗證

### 通用五關

```bash
node scripts/verify.mjs iwanami
node scripts/check-bundles.mjs tategaki-column
node scripts/verify-fonts.mjs tategaki-column
node scripts/audit-render.mjs tategaki-column
node scripts/design-lint.mjs iwanami      # 或 verify.mjs 內含的 lint
```

⚠ **但它們只驗內部一致性，不驗來源正確性**（G-7）。

### 專屬驗證（這份的核心）

```bash
node scripts/_tc-contrast.mjs            # 33 項：每個對比主張都實算
node scripts/_tc-vertical-verify.mjs     # 32 項：直排真的排出來了嗎
bash  scripts/_tc-negative-control.sh    # 7 個植入，證明上面那支有鑑別力
node scripts/_tc-shot-check.mjs          # 預覽圖有沒有畫出東西（含純色圖負向控制）
node scripts/_iw-vertical-measure.mjs    # 從離線 capture 量原站實值
```

`_tc-vertical-verify.mjs` 的判準**不是「CSS 裡有 writing-mode」**，
而是 computed 真的換了座標系 **且幾何真的反過來**
（直排標題必須窄而高、合成後的多位數必須寬≈高而不是一個一行）。

🔴 **負向控制自己也壞過兩次，兩次都是「樣本不是我以為的東西」：**

| # | 症狀 | 根因 |
|---|---|---|
| 1 | 3 個多行植入全報「植入無效」 | 用 `grep -cF` 算次數 —— **它算的是符合的行數**，多行字串會被拆開各自比對。改成 python 整體字串比對 |
| 2 | 「雙重逃脫」植入後仍全綠 | ① 我植入的是「非 ruby 區段多包一層 `esc()`」，對純文字是**無害的 no-op**；② 逃脫檢查只在 `booklist.html` 跑，而 `columnPage()` **只出現在 `reader.html` 與 `ui-kit.html`** |

⚠ 第 2 個的教訓：**檢查項要跟「產生它的元件實際出現在哪一頁」對齊**，
不是挑一頁驗了就算驗過。→ 補了第 ⑪d/e/f 項（共 32 項）。

🔴 **造假樣本失敗時，結論不是「檢查沒鑑別力」而是「樣本造錯了」。**
`_tc-shot-check.mjs` 的純色圖負向控制也踩過同一個坑：
用 `sips -p/--padColor` 去「壓成純色」其實只是加邊，原圖內容還在
（縮圖 2321 bytes 照樣過關）。改成自己寫一張真的純色 PNG
（zlib 壓的 raw scanline）後縮圖 **283 bytes**，
對照真實預覽圖的 1626~2117。

### 🔴 驗證器抓到的 4 個真 bug（不是測試太嚴）

首輪 **25/29**，四個紅燈全是真的：

| # | 症狀 | 根因 |
|---|---|---|
| ② | 標題 115×200（該是窄而高） | **軸向映射寫反** —— `padding-block-start` 在 vertical-rl 下算繪成 `padding-right` |
| ⑨b | class 加上去了但 computed 還是 `vertical-rl` | `.tc-horizontal` 與 `.tc-column-page` **同分**，而後者定義在更下方 → 用 `.tc-horizontal.tc-horizontal` 提權（不用 `!important`，那會擋掉使用者覆寫） |
| ⑪ | `line-break` computed 是 `auto` | 選擇器漏了 `.tc-column-page` —— **禁則在唯一真正排本文的容器上從未生效** |
| ⑪b | `hanging-punctuation` 是 `undefined` | 我沒查支援度就宣告它生效（Chrome 根本不支援）→ 改成斷言「支援度與 computed 一致」，在 Safari 上會自動升級成真檢查 |

⚠ 前三個的共同點：**畫面不壞、不報錯、五支通用驗證器全綠**。

### 🔴 `_tc-contrast.mjs` 抓到我編的 4 個數字

初稿我在 `tokens/colors.css` 的註解裡寫了幾個對比值，**全部是編的**：

| 我寫的 | 實算 |
|---|---|
| accent 對紙面「3.02」 | **2.66** |
| accent-ink #017A83「4.57」 | **4.44 —— 不及格** |
| 白字疊 accent「2.78」 | **3.06** |
| catalog 白字「11.28」 | **11.20** |

第二個尤其糟：那個色本來就不能用，而我用一個編的數字證明它可以。
→ 改成 `#017780`（HSV 同色相壓到明度 73%，實算 4.62 / 5.31）。
**五支通用驗證器一支都抓不到**（G-7：內部自洽的假數字）。

### 🔴 `audit-render.mjs` 抓到我用錯了「尺」

`_tc-contrast.mjs` 首版對叢書標籤用 **large-text 的 3.0** 門檻，
於是 `bun`(3.27) / `genbun`(3.45) / `booklet`(4.28) 被判定「白字可用」。

**但 `.tc-tag` 的字級是 `--tc-text-xs` = 12px —— 那是小字，門檻 4.5。**
`audit-render` 用正確的尺一量就抓到 6 筆。

⚠ **這比編數字更陰險：數字都算對了，是「該用哪把尺」錯了。**
而我當時還在註解裡把 3.0 寫得很有道理。
→ 兩支門檻統一為 4.5，需要墨字的從 9 個變成 **11 個**。

#### 而且其中一個色兩種文字色都不行

`--tc-series-booklet` #C85179：白字 **4.28**、墨字 **3.72**，都不到 4.5。

三個選項逐一評估過：

| 選項 | 判斷 |
|---|---|
| 調暗那個色 | ❌ **改掉原站的資料** —— 色是叢書識別，不是我能微調的 |
| 用 ≥24px 大字走 3.0 | ❌ 標籤不可能是 24px |
| **`.tc-tag--outline`**：白底 ＋ 該色邊框 ＋ 墨字 | ✅ 色的語意保住（還是那個色在標示叢書），文字對比變成 **15.91** |

🔴 所以 `.tc-tag--outline` 不是裝飾變體，是**對比無解時的唯一出路**。

---

## 檔案

```
bundles/tategaki-column/
├── styles.css                    入口（@import 不放進 @layer）
├── tokens/
│   ├── colors.css                紙 / 四階墨 / accent / 14 個叢書色
│   ├── scale.css                 字級 / 行高（直排另一套）/ 字距 / 間距 / 行長
│   └── fonts.css                 Noto Serif JP 給直排、Inter+Noto Sans JP 給本文
├── components/
│   ├── layout.css                🔴 直排座標系與 logical 紀律
│   ├── components.css            傍点 / ルビ / 卡 / 標籤 / 按鈕 / forced-colors
│   └── components.bundle.js      縦中横判定 / ルビ標記 / 滾輪映射 / 自我防線
└── examples/
    ├── ui-kit.html               8 個區塊，每個能力都有實例
    ├── booklist.html             重現原站版面（74% / 148px / 610px 全是實測值）
    └── reader.html               本文直排（加法）＋ 直排↔橫排切換
```

### `components.bundle.js` 的職責邊界

🔴 **紅線：不得改動任何元素的 `writing-mode`。**
書寫方向的真相只在 CSS —— 兩個真相來源會讓窄螢幕的 media query 失效
（JS 設的 inline style 會贏，於是手機上出現一個橫向捲不動的直排區塊，而且不報錯）。

`assertNoWritingModeChange()` 把這條紅線變成可執行的斷言。
驗證器第 ⑩ 項是它的**負向控制**：故意用 inline style 改，它必須 throw。

JS 只做 CSS 表達不了的三件事：
1. **縦中横的判定** —— 「文字裡哪幾個數字該合成」是內容問題，選擇器選不到
2. **ルビ標記的產生** —— `親字（よみ）` → `<ruby>` 是 DOM 結構不是樣式
3. **滾輪映射** —— 直排溢出是水平的但滾輪是垂直的，瀏覽器不會自動處理
   ⚠ `prefers-reduced-motion: reduce` 時**不接管**：那個偏好的其中一個理由是
   前庭敏感，而「滾輪往下、畫面往左」正是會誘發不適的映射

#### ⚠ `inline()` 而不是 `tcy(ruby(x))`

初稿的 `columnPage()` 寫成 `tcy(ruby(list[i]))` ——
`ruby()` 回傳 HTML，再丟給 `tcy()` 會被 `esc()` 逃脫成 `&lt;ruby&gt;`，
**畫面上直接出現標籤原文**。語法檢查與 lint 全過，只有真的呼叫元件才看得到
（正是 `check-bundles.mjs` 存在的理由）。
正解是 `inline()`：一次掃描、兩種標記一起產生，每個字元只 `esc()` 一次。

#### ⚠ 書脊色用 `--tc-spine` 不用影子覆蓋

初稿是 `style="--tc-series-bun: var(--tc-series-jr)"` ——
那會讓 `bun` 這個名字在某些卡片上指向別的色，
**變數名不再代表它的語意**，除錯時完全看不出來。
改用獨立的 `--tc-spine` / `--tc-tag-bg`，並對 series 名做白名單檢查
（否則字串會被塞進 `style` 屬性）。

---

## 使用

```html
<link rel="stylesheet" href="bundles/tategaki-column/styles.css">
<script src="bundles/tategaki-column/components/components.bundle.js"></script>
```

```js
const T = window.TategakiColumn;

// 直排區塊標題（原站的實際做法）
el.innerHTML = T.sectionTitle({ title: '特設サイト', sub: '2026年秋 全13巻' });

// 內容層：ルビ與縦中横一起處理（🔴 不要分兩次呼叫）
el.innerHTML = T.inline('岩波書店（いわなみしょてん）の2026年の縦組（たてぐみ）');

// 本文直排 + 滾輪映射
el.innerHTML = T.columnPage([段落1, 段落2], { id: 'book' });
T.enableWheelScroll(document.getElementById('book'));
```

ルビ的標記語法是**全角**括號 `親字（よみ）`——
半角 `()` 在日文文本裡是真的括號，拿它當語法會把正常內容也吃掉。
要換規則傳 `opts.pattern`。

### 直排要成立的最小條件

```css
.my-block {
  writing-mode: vertical-rl;
  text-orientation: mixed;   /* 日文直立、拉丁側躺 */
  line-height: 1.9;          /* 🔴 橫排的 1.2 在直排會讀成方陣 */
  inline-size: 32em;         /* 行長＝32 個字（字是方的） */
  line-break: strict;        /* JIS 禁則 */
}
```

⚠ 然後**這個區塊裡面的每一條規則都只能用 logical 屬性**。
這是整份 bundle 唯一真正重要的事。
