---
version: alpha
name: Tategaki Column
themeReinterpretation: false
description: '直排不是把橫排轉 90 度，是換一套座標系 —— writing-mode 一改成 vertical-rl，「行」的推進方向從左→右變成上→下，而「段落」的推進方向從上→下變成右→左，於是任何寫 top / left / width / margin-top 的規則在另一種書寫方向裡不會壞掉也不會報錯，只是安靜地變成另一個意思。所以這一份的唯一硬紀律是直排規則一律只用 logical 屬性，node scripts/_tc-vertical-verify.mjs 第 ⑦ 項用 CSSOM 掃過所有帶 writing-mode 的 .tc-* 規則，任何物理方向屬性洩漏都讓它變紅（實測 0 筆）。🔴 軸向映射是實測的不是推的：我第一版寫成「padding-top 是行的起點所以用 padding-block-start」，聽起來很合理但實測 vertical-rl 下 padding-inline-start 才算繪成 padding-top，padding-block-start 算繪成 padding-right —— inline 軸在直排裡是垂直的（因為行是垂直排的）。寫錯的後果是圖標留白跑到標題右側、標題變寬、圖標壓在字上，畫面不壞不報錯，是驗證器第 ② 項「直排標題必須窄而高」抓到的（錯版 115×200，正確版 30×285）。原站實測只把 writing-mode 用在三種元素上（#specialSite h2 與 #seriesSite h2 字距 10px @ 30px = 0.33em、#webmagazine .head h2 字距 15px = 0.5em、#webmagazine .head p 1.4rem），全部是區塊標題，本文是橫排；本份把它擴充成可用的容器 .tc-column-page（行長 32em ＝ 32 個字因為字是方的、行距 1.9 因為橫排的 1.2 在直排會讀成方陣、line-break: strict 套 JIS 禁則），理由是只做標題的話交付的是一個裝飾效果而不是一套排版語言。全庫首次補進四個真正缺席的 CSS 能力（46 bundle 與 59 capture 雙邊都是 0，可重跑 bash scripts/_gap-2026-09-28.sh）：text-combine-upright 的縦中横（不做的話直排裡的「2026」變成一個數字一行，實測合成後 box 是 17×14 的一團而非窄高）、text-emphasis 的傍点三種（日文沒有斜體傳統，明體斜了就不是明體，而合成斜體在直排還會斜錯軸，所以強調靠字旁加點；.tc-em 同時把 font-style 壓回 normal）、ruby-position: over 的ルビ（它在直排解讀成字的右側、橫排解讀成上方，同一個關鍵字兩種方向各自正確，這就是 logical 思維延伸到 ruby 上的樣子，並產生 <rp> 後備括號讓複製貼上不會把注音混進本文）、以及 forced-colors 支援（傍点與ルビ是語意不是裝飾，高對比模式下不能消失；書脊改用粗細表達因為粗細不會被系統色盤接管）。🔴 capture 側原本顯示 text-orientation 71 / text-combine-upright 35 / ruby 105 / text-emphasis 70，逐一展開後全部是 all: unset 的展開（G-20 同型假陽性，比例固定在 1:1:0.5:1.5:1 就是重置樣式的指紋），所以計數函式只算有真正值的宣告。選站實測 30 個日文站，writing-mode 真值最高的三站再開真瀏覽器量 computed（G-27）：kotoba.ninjal 0 個、kakuyomu 0 個（CSS 寫了但首頁沒渲染）、novelup 內頁 CloudFront 403，只有 iwanami 實際渲染 6 個直排文字元素且 box 全為窄高（36×386 / 36×748 / 60×296），CSS 143KB 全第一方唯一外網域是 Google Fonts。⚠ 不照抄原站的四處都是修正並逐條列在 README：原站用 border-right 給直排文字加行末界線所以 768px 切回橫排時要再寫一條 border-right: none 拆掉它（改用 border-inline-end 的話那條 media query 整個不必存在）；原站 html { font-size: 10px } + body { 1.6em } 不照抄因為那會讓使用者搬 token 時 1rem 突然變成 10px（所以 token 一律存換算後的 px 並註明原站寫幾 rem，3rem = 30px 不是 48px）；#999999 對紙面只有 2.48 所以只准當邊框不得當文字色；字距從 px 換算成 em（0.33em × 30px = 9.9px ≈ 原站 10px，是換算不是改值）因為 px 在改字級時會脫鉤。🔴 我在 tokens/colors.css 的註解裡編了三個對比數字（accent 對紙面寫 3.02 實際 2.66、accent-ink #017A83 寫 4.57 實際 4.44 根本不及格、白字疊 accent 寫 2.78 實際 3.06），五支通用驗證器一支都抓不到（G-7：內部自洽的假數字），只有自寫的 _tc-contrast.mjs 實算出來；第二個尤其糟，那個色本來就不能用而我用一個編的數字證明它可以，已改成 #017780（同色相壓到明度 73%，實算對紙面 4.62 對白底 5.31）。間距基數 extract 判定【未測得】（最佳候選 5 的整除率僅 0.28）故 spacing.base 留空，token 只收實測出現過的值沒有插補的數字；卡片 10 個樣本 box-shadow 全部 none，層次來自三階底色與兩階邊框，不要因為看起來平就補陰影 —— 書籍排版的層次語言是紙與墨不是投影；原站 dualTheme 實測 false 且 mechanism 四項全空、CSS 裡 0 次 prefers-color-scheme 與 light-dark()，與 chriscoyier 那個假陰性不同（那站是有雙主題但沒切換器所以測不到痕跡），是真的單一主題所以照實做不自己編深色。⚠ hanging-punctuation 寫了但 Chrome / Blink 不支援（實測 Chrome 153 的 CSS.supports 回 false），列為漸進增強不是識別度 —— 初稿我把它當成生效的特徵並讓驗證器去驗那一項，那是沒查支援度就宣告成立。驗證：_tc-contrast.mjs 17 項全部實算、_tc-vertical-verify.mjs 29 項（判準不是「CSS 裡有 writing-mode」而是 computed 真的換了座標系且幾何真的反過來）、_tc-negative-control.sh 植入 7 個真的犯過的 bug 證明驗證器有鑑別力。首輪 25/29，四個紅燈全是真 bug：軸向映射寫反、.tc-horizontal 與 .tc-column-page 同分而後者定義在更下方所以 class 加了 computed 卻沒變（改用 .tc-horizontal.tc-horizontal 提權而非 !important，後者會擋掉使用者覆寫）、line-break 的選擇器漏了 .tc-column-page 所以禁則在唯一真正排本文的容器上從未生效、以及那個沒查支援度的 hanging-punctuation —— 前三個的共同點是畫面不壞不報錯而五支通用驗證器全綠。'
colors:
  primary: "#01A3B0"
  secondary: "#2D95D9"
  tertiary: "#D7003A"
  neutral: "#999999"
  background: "#EFEFEF"
  text: "#222222"
  ink: "#222222"
  surface: "#FFFFFF"
  surfaceLift: "#EEEEEE"
  border: "#DDDDDD"
  borderSoft: "#999999"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#222222"
  muted: "#555555"
  link: "#017780"
  focus: "#017780"
  accent: "#01A3B0"
  accentInk: "#017780"
  catalog: "#4E370B"
  inkStrong: "#333333"
  inkMid: "#555555"
  inkSoft: "#6A6A6A"
  seriesShin: "#D7003A"
  seriesJr: "#2CB5CE"
  seriesJidou: "#AFC700"
  seriesBun: "#2D95D9"
  seriesGenbun: "#A8826D"
  seriesBunkei: "#E5901C"
  seriesRikei: "#46B515"
  seriesDegi: "#4C6CB3"
  seriesScience: "#59B9C6"
  seriesJunista: "#2CA9E1"
  seriesBooklet: "#C85179"
  seriesOndemand: "#3EB370"
typography:
  h1:
    fontFamily: '"Noto Serif JP", serif'
    fontSize: 30px
    fontWeight: 900
    lineHeight: 1.2
  h2:
    fontFamily: '"Noto Serif JP", serif'
    fontSize: 30px
    fontWeight: 900
    lineHeight: 1.2
  h3:
    fontFamily: '"Noto Serif JP", serif'
    fontSize: 20px
    fontWeight: 900
    lineHeight: 1.2
  p:
    fontFamily: 'Inter, "Noto Sans JP", sans-serif'
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.4
  a:
    fontFamily: 'Inter, "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.2
  li:
    fontFamily: 'Inter, "Noto Sans JP", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.2
  button:
    fontFamily: 'Inter, "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.2
  body:
    fontFamily: 'Inter, "Noto Sans JP", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.2
rounded:
  none: 0px
  base: 7px
spacing:
  2xs: 5px
  xs: 7px
  s: 10px
  m: 15px
  l: 20px
  xl: 30px
components:
  button:
    backgroundColor: "{colors.background}"
    textColor: "{colors.accentInk}"
    rounded: "{rounded.base}"
    padding: 7px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 7px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 15px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 20px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 7px
  tag:
    backgroundColor: "{colors.seriesBun}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 5px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Tategaki Column

## Overview

拆解自 **[www.iwanami.co.jp](https://api.example.com/)**（岩波書店），
擷取於 2026-09-28。
風格分類 `vertical-writing` —— **新增的第 24 類**，這是第 1 份（1/2）。

bundle 在 `bundles/tategaki-column/`，完整說明見該目錄的 `README.md`。

---

## 為什麼是這個站

### 配額表剩兩格，但兩格都不是「還沒找」

| 配額格 | 處理 |
|---|---|
| `anchored-overlay (1/2)` | 2026-09-23 實測 44 站判定「找不到誠實的第 2 份」（G-124），09-25、09-27 兩度維持 → **本次第四次維持，不推翻** |
| `form-stateful (1/2)` | **本次實測 8 個 classless CSS 框架**（`node scripts/_cand-form-2026-09-27.mjs`）—— 最接近的 picocss 的 `:user-invalid` / `:user-valid` 仍是 **0**，它用作者手設的 `aria-invalid` 屬性（53 處）控狀態，**那等於把 class 換成屬性，正是這個分類定義明文要排除的做法**。→ 記入 BACKLOG，不硬湊。 |

**與其湊一份定義不符的第 2 份，不如誠實留缺口**（G-124 的形狀）。

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

**先量再選**，三支腳本都可重跑：

```bash
bash scripts/_gap-2026-09-28.sh                        # 7 大類 / 40 個能力，46 bundle + 59 capture
node scripts/_cand-vertical-2026-09-28.mjs <url>...    # 候選站訊號（已過濾 all:unset）
node scripts/_vw-live-2026-09-28.mjs <url>...          # 開真瀏覽器量 computed（G-27）
```

掃過的七類：合成混色、顏色單源推導、型別化自訂屬性、幾何路徑、
版面新機制、**東亞直排排版**、列印分頁媒體。

前五類與第七類都已有 bundle 涵蓋（`mix-blend-mode` 7 / `color-mix` 71 /
`@property` 6 / `clip-path` 52 / `subgrid` 18 / `@page` 2 / `break-inside` 10），
**只有東亞直排是 bundle 與 capture 雙邊都真正歸零的**。

### 🔴 capture 側的數字是假陽性（G-20 同型）

第一次跑時 capture 側顯示 `text-orientation 71` / `text-combine-upright 35` /
`ruby 105` / `text-emphasis 70`，看起來這個維度在原站裡很常見。

逐一展開後**全部是 `all: unset` 的展開**：

```
beercss/styles.css:
  ...text-anchor: unset; text-autospace: unset; text-box: unset;
     text-combine-upright: unset;
  ...ruby-align: unset; ruby-overhang: unset; ruby-position: unset;
```

而且各站的比例固定在 `wm:to:tcu:ruby:te = 1:1:0.5:1.5:1` —— 那是重置樣式的指紋。
所以 `_cand-vertical-2026-09-28.mjs` 的計數函式**只算有真正值的宣告**
（排除 `unset` / `initial` / `revert` / `inherit`）。

### 選站：30 站實測，3 站進真瀏覽器，只有 1 站過關

| 站 | CSS 訊號 | computed 直排元素 | 結論 |
|---|---|---|---|
| `kotoba.ninjal.ac.jp` | wm 3 / to 1 / ruby 2 | **0 個** | CSS 有但沒渲染 → 排除 |
| `kakuyomu.jp` | wm 6（`vertical-rl` ×3） | **0 個** | 直排只在小說閱讀器內頁，首頁沒有 → 排除 |
| `novelup.plus` | wm 8 / to 1 / tcu 1 | 未測 | 內頁 **CloudFront 403** → 排除 |
| **`www.iwanami.co.jp`** | wm 6 | **6 個**（36×386 / 36×748 / 60×296，全窄高） | ✅ 選這個 |

也量過但全 0 的（擇要）：`vivliostyle.org`、`thetype.com`、`blog.justfont.com`、
`aozora.gr.jp`、`w3c.github.io/jlreq`、`shinchosha`、`kodansha`、`chuko`、
`hayakawabooks`、`asahi`、`gendai.media`、`bunshun`、`note.com`、`pixiv/novel`、
`syosetu`、`comic-days`、`tonarinoyj`、`kinokuniya`、`iwanami 以外的出版社 6 家`。

🔴 **直覺上最該有的站幾乎全是 0** —— 日本出版社官網絕大多數是橫排的
現代 Web 版面，直排只出現在閱讀器內頁（而那些多半擋抓取）。

---

## 資料健康

| 項目 | 值 |
|---|---|
| `sampleHealth` | 按鈕 8 / 卡片 10 / warnings **0** |
| 第三方污染（mkto / geo- / onetrust / truste / intercom…） | **0 命中** |
| CSS 來源 | 143KB，`common.css` + `top.css`，**全第一方**（唯一外網域是 Google Fonts） |
| 跨域 stylesheet | 2 份，Node 端補抓成功 2 / 失敗 0 |
| `dualTheme` | `false`（mechanism 四項全空，**真的單一主題**，非 chriscoyier 那型假陰性） |
| 間距基數 | **未測得**（候選 5 整除率 0.28）→ `spacing.base` 留空 |
| 互動元件探測 | 已探測，0 個（純靜態 + CSS `:hover`，已寫檔記明，G-9） |

---

## 驗證

```bash
node scripts/_tc-contrast.mjs            # 17 項：每個對比主張都實算
node scripts/_tc-vertical-verify.mjs     # 29 項：直排真的排出來了嗎
bash  scripts/_tc-negative-control.sh    # 7 個植入，證明上面那支有鑑別力
node scripts/_iw-vertical-measure.mjs    # 從離線 capture 量原站實值
```

首輪 **25/29**，四個紅燈全是真 bug（詳見 bundle README 的表）：
軸向映射寫反、`.tc-horizontal` specificity 打不贏、
`line-break` 選擇器漏了真正排本文的容器、
`hanging-punctuation` 沒查支援度就宣告生效。

⚠ **前三個的共同點：畫面不壞、不報錯、五支通用驗證器全綠。**

---

## 特徵 CSS

🔴 **這一節的每一條都是從 `captures/iwanami/styles.css` 逐條抄出來的實測值**，
不是我覺得好看才寫的。選擇器對應探針頁的固定槽位。

### 陰影：唯一的用途是「書有厚度」

⚠ **初稿我在 bundle 的 `styles.css` 寫「10 張卡片 box-shadow 全部 none，
所以這一份刻意零陰影」—— 那句話是錯的，而且我沒查就寫了。**
實測 `computed.json` 的 10 張卡片裡 **5 張有陰影**，全站 `shadows[]` 共 78 次。

回去逐條讀原站 CSS 後，第一方陰影有明確的語意分群：

| 選擇器 | 陰影 | 這是什麼 |
|---|---|---|
| `.booklist .item .image img` / `#newbook … img` | `rgba(0,0,0,.16) 0 3px 6px` | **書影**（180px） |
| `#pickup .item .image img` | `rgba(0,0,0,.16) 5px 5px 6px` | **書影**（150px） |
| `#ranking … .image img` | `rgba(0,0,0,.16) 2px 2px 4px` | **書影**（85px） |
| `#eyecatch .swiper-slide-active a img` | `rgb(170,170,170) 0 0 6px` | 輪播當前張的輝光 |
| `#gnavi .genre ul` | `rgb(204,204,204) 0 2px 5px` | 下拉浮層 |
| `.cms blockquote` | `rgb(170,170,170) 1px 1px 5px` | 引用區塊 |
| `.gsc-*`（10+ 組） | 各式 | 🔴 **Google Custom Search，第三方，不算** |

🔴 **偏移量隨書影尺寸縮放**（85px→2px、150px→5px、180px→3px）——
那是把實體書的投影關係搬上網頁，不是套一個通用的 elevation 階。
所以陰影收在書封上，**不收在卡片上**（卡片本身原站確實是 `none`）。

⚠ 這是 G-8 的「A 是錯的 ≠ A 的值是錯的」同型：
「卡片沒有陰影」為真，「這一份沒有陰影」為假。

```css
/* 書影 —— box-shadow 的唯一用途 */
.figure, [data-comp="figure"] {
  box-shadow: rgba(0, 0, 0, 0.16) 0 3px 6px;   /* 實測 180px 書影 */
  background-color: #EEEEEE;
  display: block;
}
/* 引用區塊（實測 .cms blockquote） */
.dialogue, [data-comp="dialogue"] {
  box-shadow: rgb(170, 170, 170) 1px 1px 5px;
  background-color: #F5F5F5;
  padding: 30px 45px;
  border-inline-start: 3px solid #999999;
}
/* 下拉浮層（實測 #gnavi .genre ul） */
.panel, [data-comp="panel"] {
  box-shadow: rgb(204, 204, 204) 0 2px 5px;
  background-color: #FFFFFF;
  border: 1px solid #DDDDDD;
}
```

### 漸層：日文網頁的「マーカー」螢光筆

實測 `background: linear-gradient(transparent 70%, rgb(235,235,235) 70%)` ——
用漸層的**硬邊界**在文字下半部畫色帶。

🔴 為什麼用漸層而不是 `border-bottom`：它跟著文字換行，
而且**在直排時會自動變成「字的側邊一條帶」**（70% 是沿 block 軸算的）。

⚠ 另外三組 `linear-gradient(to left/right/top, rgba(0,0,0,.5), …)` 是輪播的
邊緣遮罩 —— 那是功能不是識別度，不收。

```css
.link, [data-comp="link"] {
  background-image: linear-gradient(transparent 70%, #EBEBEB 70%);
  color: #017780;
  text-decoration-line: underline;
  text-underline-offset: 0.25em;
  text-decoration-thickness: 1px;
}
.card, [data-comp="card"] {
  background-color: #FFFFFF;
  border: 1px solid #DDDDDD;
  border-inline-start: 6px solid #2D95D9;   /* 書脊色條 */
  padding: 15px;
}
```

### 互動：hover 換品牌色 ＋ 書影 scale(1.02)

實測原站 `a:hover { color: var(--sub-color1) }`（#01A3B0）、
`a:hover img { opacity: .9 }`、
`#eyecatch .swiper-slide-active a img { transform: scale(1.02) }`。

🔴 本份把 hover 色改成 `#017780` —— 同色相但對比達標
（原站 #01A3B0 對紙面只有 **2.66**，hover 後文字仍然要讀得到）。

```css
.link:hover, [data-comp="link"]:hover { color: #017780; }
.figure:hover, [data-comp="figure"]:hover {
  transform: scale(1.02);
  box-shadow: rgb(170, 170, 170) 0 0 6px;
}
.btn:hover, [data-comp="button"]:hover {
  border-color: #017780;
  transform: translateY(-2px);
}
/* 焦點環用 outline 不用 border —— 🔴 直排裡 border 會改變 box 尺寸，
   整行的字會重排 */
.btn:focus-visible, [data-comp="button"]:focus-visible,
.link:focus-visible, [data-comp="link"]:focus-visible {
  outline: 2px solid #017780;
  outline-offset: 2px;
}
```

### 邊框與紙面層次

實測兩階邊框（`#DDDDDD` 細 / `#999999` 明確）＋
三階底色（`#EFEFEF` 紙 / `#FFFFFF` 卡 / `#EEEEEE` 下沉）。

```css
.btn, [data-comp="button"] {
  border: 1px solid #999999;
  border-radius: 7px;          /* 實測原站搜尋框 border-radius: 7px 0 0 7px */
  background-color: transparent;
  color: #017780;
  padding: 7px 20px;
  transition: transform .15s ease, border-color .15s ease;
}
.btn-primary, [data-comp="button-primary"] {
  background-color: #01A3B0;
  color: #FFFFFF;
  border: 1px solid #01A3B0;
  border-radius: 7px;
  /* 🔴 白字疊 #01A3B0 實算 3.06 → 強制大字走 large-text 的 3.0 門檻 */
  font-size: 24px;
  font-weight: 700;
}
.input, [data-comp="input"] {
  border: 1px solid #B9B9B9;   /* 實測原站搜尋框 */
  border-radius: 7px;
  background-color: #FFFFFF;
  padding: 8px 15px;
  font-feature-settings: 'palt';
  letter-spacing: 1px;         /* 實測 */
}
```

### body 背景圖層

實測原站 `body { background-image: url("/images/org/bg.jpg"); background-attachment: fixed }`
—— 紙紋。

🔴 **版權素材不搬**，改用 CSS 畫一層極淡的紙紋
（原站 `linear-gradient(to top, rgb(112,112,112) 1px, transparent 1px, transparent)`
這個「橫線紙」手法在原站另有使用，這裡借用它的做法而不是它的圖檔）。

```css
body {
  background-color: #EFEFEF;
  background-image: linear-gradient(to top,
    rgba(112, 112, 112, 0.05) 1px, transparent 1px, transparent);
  background-size: 100% 2em;
  background-attachment: fixed;
  font-feature-settings: 'palt';   /* 實測原站 4 處 */
}
```

### ✗ 不要做的事

```css
/* ✗ 不要給卡片加陰影 —— 原站卡片是 none，層次靠紙色與邊框 */
.card { box-shadow: 0 2px 8px rgba(0,0,0,.1); }

/* ✗ 不要在直排規則裡用物理方向屬性 —— 會在另一種書寫方向裡靜默變意思 */
.tc-section-title { padding-top: 85px; margin-right: 68px; }

/* ✗ 不要用 #999999 當文字色 —— 對紙面只有 2.48 */
.card__meta { color: #999999; }

/* ✗ 不要把 #01A3B0 當小字文字色 —— 對紙面只有 2.66 */
.link { color: #01A3B0; font-size: 14px; }

/* ✗ 不要用 JS 設 writing-mode —— 兩個真相來源會讓 media query 失效 */
el.style.writingMode = 'vertical-rl';
```
