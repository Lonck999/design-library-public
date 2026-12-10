---
version: alpha
name: Focus Step
themeReinterpretation: false
description: '焦點是兩個 class，不是一段 style：<img class="fs-crop fs-fx-70 fs-fy-10">。每一軸 21 格（0、5、…、100），兩軸各自獨立；tokens/focus.css 42 條一行規則把 class 換成 --fs-fx／--fs-fy（＝原站 bdgr.css 的 .nova-focal-x-NN／-y-NN 42 條，_fs-orig 從 document.styleSheets 數到 42），讀取端全 bundle 只有兩條：.fs-crop（img／video 的 object-fit: cover ＋ object-position）與 .fs-backdrop（背景圖的 background-size: cover ＋ background-position），兩條讀同一對變數 —— 原站同一套 class 同時餵輪播圖（70/10、75/10）與 hero 背景圖（50/15、50/30），讀取端分散在 6 條元件規則。兩個變數用 @property 註冊 inherits: false、initial-value 50%：原站文件寫「class 要放在畫圖的那個元素上、不能放外層，since custom properties inherit」是約定，本份改成機制 —— class 放錯在外框時裡面的圖照樣 50% 50%（錯得看得見），要讀外框焦點的子元素（焦點指示點）自己寫 --fs-fx: inherit。ui-kit 0 個 style 屬性（原站首頁 page.html 有 100 處，含 hero 背景圖網址），背景照片網址也收成 class（.fs-photo-*）。框的尺寸是另一半、由版面決定：hero calc(100svh − 72px)、lookbook band 70vh、輪播 620px（≤768px 300px）、商品 4:5、journal 16:9 —— 7 種視窗量過與原站同視窗一致（±2px）。object-position 的百分比是「圖上的 p% 對齊框上的 p%」⇒ 焦點那一點永遠落在框的 (p%, p%)；但它只保證那一點，主體大小 vs 框剩餘的空間是另一件事（README 有數字）。視覺沿用 Ashgrove（Atelier on Nova）：#F0F2F1 紙色底、#11181B 墨色字、Instrument Serif 400 標題、Hanken Grotesk 內文、深底上淺綠 #A9CBBD 膠囊主按鈕＋白框次按鈕、2px 圓角墨框按鈕、品牌綠 #2C6A58、頁尾 #0F1719 加暗綠大字標。拆解自 ashgrove.bdgr-demo.co.uk（Badger Commerce 時裝 demo，擷取 2026-12-01，只做淺色），風格分類 focal-framed 第 2 份。'
colors:
  primary: "#11181B"
  secondary: "#2C6A58"
  tertiary: "#A9CBBD"
  neutral: "#46535A"
  background: "#F0F2F1"
  surface: "#F0F2F1"
  surfaceAlt: "#CDD5D3"
  text: "#11181B"
  ink: "#11181B"
  heading: "#11181B"
  muted: "#46535A"
  line: "#11181B29"
  focus: "#2C6A58"
  action: "#11181B"
  onAction: "#FFFFFF"
  link: "#2C6A58"
  accent: "#2C6A58"
typography:
  h1:
    fontFamily: '"Instrument Serif", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
    fontSize: 56px
    fontWeight: 400
    lineHeight: 60.48px
    letterSpacing: -2.24px
  h2:
    fontFamily: '"Instrument Serif", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
    fontSize: 40px
    fontWeight: 400
    lineHeight: 44px
  h3:
    fontFamily: '"Instrument Serif", "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 22px
  body:
    fontFamily: '"Hanken Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 25.6px
  button:
    fontFamily: '"Hanken Grotesk", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 12px
    fontWeight: 500
    letterSpacing: 1.68px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
rounded:
  none: 0px
  sm: 2px
  full: 999px
components:
  button:
    backgroundColor: "{colors.tertiary}"
    textColor: "#0B1113"
    rounded: "{rounded.full}"
    padding: 16px 40px
  card:
    backgroundColor: "{colors.surfaceAlt}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 0px
---

# Focus Step

> **焦點是兩個 class，不是一段 style。每一軸 21 格、兩軸各自獨立；同一對變數同時餵 `<img>` 的 `object-position` 與背景圖的 `background-position`。變數註冊成不繼承 —— class 放錯位置時，錯得看得見。**

拆解自 [ashgrove.bdgr-demo.co.uk](https://api.example.com/)（Badger Commerce 的時裝 demo「Ashgrove」，Atelier 主題、建在 Nova 上），擷取 2026-12-01（淺色）。風格分類 `focal-framed` —— **第 2 份**（第 1 份 `subject-hold`）。bundle 名 `focus-step`，capture slug `ashgrove-focal`。

## 為什麼選這站、跟第 1 份怎麼分工（G-22）

`subject-hold`（11-30）把焦點做成**連續值、寫在 inline style**（`style="--focal: 64.9% 0.5%"`），只收 `<img>`／`<video>`，主角是「框比例 token」。BACKLOG 11-30 列了它的空洞：背景圖的焦點、焦點的別種表示法。

本份補的是**焦點本身的表示法**：

| | subject-hold | focus-step |
|---|---|---|
| 焦點寫在哪 | inline `style="--focal: X% Y%"` | 兩個 class `fs-fx-NN fs-fy-NN` |
| 值域 | 連續（64.8558%）| 量化，每軸 21 格（5% 一格）|
| 兩軸 | 一個變數兩個值 | 兩個變數，可以只寫一軸 |
| 讀取端 | `<img>`／`<video>` | `<img>`／`<video>` ＋ 背景圖 |
| 放錯位置 | 繼承（外層的值往下傳）| `@property inherits: false` ⇒ 不往下傳 |
| 適用環境 | 能寫 style 的模板 | **CSP 擋 inline style、模板棘輪不准寫 `style=""`** 的環境 |

選站依據（G-14／G-17：識別度要在 CSS 裡、要量得到）：

- 原站文件 [Image Focal Point](https://api.example.com/developers/design/image-focal-point/) 寫明三個決定：店面模板不准寫 `style=""`（`StorefrontStyleRatchetTest`）⇒ 焦點只能是 class；5% 一格（「5% of a tall photo is a few dozen pixels, finer than a merchant's click needs」）；class 放在畫圖的元素上、不能放外層（「since custom properties inherit」）
- `_fp-live-2026-11-30.mjs` 對 ashgrove 首頁：CROP 3、FOCAL 3、DIST 2（70% 10%×2、75% 10%×1）、ART 3（同一張圖在 1280 與 390 的框比例差 ≥15%）。⚠ 這支量測器不看背景圖（檔頭寫明的盲區）—— hero 與 band 兩個背景焦點是 `_fs-orig` 另外量的
- 同一個 Badger 的另外 8 個 demo（brightside、clatter、clearview、halden、hedgerow、kilnandkin、meridian、saucepanic）fetch 首頁 HTML：`nova-focal-` 都是 0 —— 只有 ashgrove 這個「時裝照片被裁掉頭」的起源 demo 有設焦點

## 原站實測（`node scripts/_fs-orig-2026-12-01.mjs` → `captures/ashgrove-focal/_fs-orig.json`）

捲動根是 document（html／body overflow visible，`full.png` 6332 高 —— 不是 11-30 那種 app shell）。`document.styleSheets` 數到 `.nova-focal-*` 規則 42 條（21 個 x 階、21 個 y 階），讀 `var(--focal-x…)` 的規則 6 條：`.nova-responsive-image`、`.nova-carousel .nova-carousel-image`、`.nova-hero.nova-hero--photo`（**background-position**）、`.nova-hero .nova-hero__slide`、split hero 兩條。

| 視窗 | 元件 | 框 | 原圖 | 焦點 class | 落點 | 改成 50% 50% 時 |
|---|---|---|---|---|---|---|
| 1440×900 | 輪播（3 張）| 1440×620（2.32:1）| 1.5 | x70/y10、x70/y10、x75/y10 | (0.70, 0.10) | **(0.70, −0.119)** 頭在框外 |
| 1440×900 | hero 背景 | 1440×828 | 1.5 | x50/y15 | (0.50, 0.15) | (0.50, 0.094) |
| 1440×900 | band 背景 | 1440×630 | 1.5 | x50/y30 | (0.50, 0.30) | (0.50, 0.195) |
| 768×1024 | 輪播 | 768×300（2.56:1）| 1.5 | x70/y10 | (0.70, 0.10) | **(0.70, −0.183)** |
| 768×1024 | hero 背景 | 768×952（0.81:1）| 1.5 | x50/y15 | (0.50, 0.15) | 同（直式框只裁左右，y 不起作用）|
| 390×844 | 輪播 | 390×300（1.3:1）| 1.5 | x70/y10 | (0.70, 0.10) | (0.731, 0.10) |
| 390×844 | hero 背景 | 390×772（0.505:1）| 1.5 | x50/y15 | (0.50, 0.15) | 同 |
| 全部 | journal 卡 | 16:9 | 1.5 | x75/y10、x75/y15、（第 3 張無）| — | — |

- 框尺寸：hero `calc(100svh − 72px)`（828／728／696／952／828／772）、band `70vh`、輪播 inline `height: 620px`＋`@media (max-width: 768px) { height: 300px !important }`、商品 `--product-image-ratio: 4 / 5`
- 原站首頁 `page.html` 有 **100 處 `style="`**：輪播的高、slide 的定位、hero 背景圖網址 `style="--hero-bg-image: url(…)"`、按鈕的 flex —— 焦點那一層守住了「不寫 style」，其他層沒有

## 特徵 CSS（探針槽位）

`.btn` 對應深底上的主按鈕膠囊（Shop women：#A9CBBD 底、#0B1113 字、全圓角、16/40、16px 600 大寫、`0 2px 8px rgba(0,0,0,.15)` —— capture 的 shadows[] 第一名、count 3，就是這組膠囊；hover 混 18% 白）。墨框方角按鈕（Use my location：2px 框、2px 圓角、12/24、12px 500 大寫、1.68px 字距）在 ui-kit 的 `.fs-btn`、`.link` 對應品牌綠連結、`.card` 對應商品圖框（#CDD5D3 底、2px 圓角、4:5）、`.panel` 對應公告列（#11181B 底、#F4F7F6 字）、`.input` 對應頁首搜尋框（1px #46535A 框、2px 圓角、8/12、14px 500 —— capture 按鈕樣本第 2 個）。最後兩條是本份識別度：焦點 class 與兩條讀取端。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; padding: 16px 40px; border: 0; border-radius: 999px; background-color: #A9CBBD; color: #0B1113; font-size: 16px; font-weight: 600; letter-spacing: .16px; text-transform: uppercase; box-shadow: 0 2px 8px rgba(0, 0, 0, .15); transition: background-color .3s cubic-bezier(.4, 0, .2, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: color-mix(in srgb, #A9CBBD 82%, #FFFFFF); }
.link, [data-comp="link"] { color: #2C6A58; text-decoration: underline; text-underline-offset: 3px; }
.card, [data-comp="card"] { background-color: #CDD5D3; color: #11181B; border-radius: 2px; padding: 0; }
.panel, [data-comp="panel"] { background-color: #11181B; color: #F4F7F6; border-radius: 0; }
.input, [data-comp="input"] { padding: 8px 12px; border: 1px solid #46535A; border-radius: 2px; background-color: transparent; color: #46535A; font-size: 14px; font-weight: 500; }
.fs-fx-70 { --fs-fx: 70%; } .fs-fy-10 { --fs-fy: 10%; }
.fs-crop { object-fit: cover; object-position: var(--fs-fx) var(--fs-fy); }
.fs-backdrop { background-size: cover; background-position: var(--fs-fx) var(--fs-fy); }
```

## 五條紅線

1. **焦點只能是 class**：每軸 21 個（`fs-fx-0`…`fs-fx-100`、步距 5），值＝名字（Q2 從原始碼數、與原站 42 比）；ui-kit 0 個 `style` 屬性（Q1s 原始碼、Q1 執行 JS 後）
2. **讀取端只有兩條**：`.fs-crop`（object-position）與 `.fs-backdrop`（background-position），都在 `tokens/focus.css`；元件 CSS 0 處取景屬性，指派 `--fs-f*` 只有指示點的兩個 `inherit`（Q3）
3. **class 放在畫圖的元素上**：變數註冊 `inherits: false`（Q7s）；放外框時裡面的圖是 50% 50%（Q7）；要讀的子元素自己 `inherit`（Q8）
4. **兩軸獨立**：只寫 `fs-fy-10` ⇒ `50% 10%`（Q15）；沒寫 ⇒ `50% 50%`（Q4）
5. **JS 不碰取景**：不讀 naturalWidth／getBoundingClientRect、不寫 style、不碰 fs-fx-*（Q9）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<img class="fs-crop fs-fx-70 fs-fy-10">` | `<img style="object-position: 70% 10%">`（CSP／樣式棘輪會擋）|
| `<section class="fs-backdrop fs-photo-h1 fs-fx-50 fs-fy-15">` | `<section style="--hero-bg-image: url(…)">` |
| 焦點貼著主體挑最近的 5% 格 | 為了 67.3% 加一條 `.fs-fx-67` —— 那就回到連續值，用 subject-hold 的寫法 |
| 只有一軸會被裁時只寫那一軸 | 兩軸都寫 50 「以防萬一」（等於沒寫，且讀起來像有設）|
| class 放 `<img>`；外框要用就子元素 `--fs-fx: inherit` | class 放 `<figure>` 期待裡面的圖跟著走 |
| 元件只決定框（高、比例）| 元件旁邊寫 `object-position: center top` |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | 按鈕 6／卡片 10／原始碼線索 31，warnings 空 | 夠用 |
| cls 有沒有第三方名稱 | computed.json 按鈕樣本：at-skip、at-header__link、nova-btn-*、`a`；無 mkto／geo-／onetrust／truste_／intercom | 乾淨 |
| viewport.png | `claude -p` 看三張截圖：無 modal、cookie 橫幅、聊天機器人、遮罩 | 乾淨 |
| extract「1 個按鈕文字對比低於 4.5」| 是「Shop men」白框白字，basis 是頁面底色 #F0F2F1 —— 它實際壓在 hero 照片上 | 不是問題；本份的白框按鈕也只放在深色照片上 |
| h1 font-weight 700 | 原站 h1 computed 700，但 Instrument Serif 只有 400 一個字重（@fontsource 只發 400）⇒ 瀏覽器合成粗體 | 本份寫 400，不合成 |
| 30 組 keyframes | 購物車、帳戶、shoppable、spinner、hero 進場 | 不在本份範圍（只收取景與輪播換頁）|
| 輪播自動播放 6 秒 | 原站 `data-interval="6000"`、沒有暫停鈕（WCAG 2.2.2）| 本份不自動播放 |
| 字型 | Instrument Serif、Hanken Grotesk（Google Fonts，OFL）| `embed-fonts.mjs` 內嵌 |
