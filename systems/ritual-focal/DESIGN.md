---
version: alpha
name: Subject Hold
themeReinterpretation: false
description: '取景 ＝ 框的比例（版面決定）× 這張圖的焦點（圖自己帶），兩件事分開存。框比例是 token（tokens/frame.css：--sh-ar-card 2/3 ＝ 原站商品卡主題設定 0.6668、--sh-ar-resource 4/5、--sh-ar-square、--sh-ar-banner 21/9），元件只寫 --sh-frame: var(--sh-ar-*)，沒挑就退回素材自己的 --ratio（原站 .product-media { aspect-ratio: var(--gallery-aspect-ratio, var(--ratio)) }，主題設定 adapt）；焦點是每張圖的 inline --focal（百分比座標），全 bundle 只有一條規則 .sh-frame > img { object-fit: cover; object-position: var(--focal, 50% 50%) }。object-position 的百分比是「圖上的 p% 對齊框上的 p%」，所以焦點在任何框比例下都落在框的同一個百分比位置、永遠在框內：同一張圖放進 2:3 卡片、1:1、21:9 橫幅、層疊輪播（寬層 1440×900 是 2.27:1、窄層 390 寬 1.22:1），主體都在。原站 layered-slideshow 第 3 張焦點 (64.9%, 0.5%) 改成置中時，五個寬度都落在框外（1440 寬 y = −100%）。原站焦點有三條通道（inline object-position、--focal-point ＋ product-media 規則、swatch background-position），另有 12 條元件規則寫死 object-position: center center 靠 inline 特異度蓋掉 —— 本份收成一個 token、一條規則、元件 0 處 object-position。圖一律絕對定位填滿框，框大小只由比例 token 或外面給的高決定。層疊輪播：作用中 flex 1、其他 56px 條，每張內容寬固定＝容器 −(張數−1)×56 並貼 inline-end，切換只改露出多少、框不變；窄層改直排，作用中 320px、其他 44px。JS 只換 aria-current／inert，不讀圖尺寸也不碰焦點或比例。視覺沿用 Ritual：白底黑字、首屏 #C9584C 底上白色 Chivo 700 大寫 h1（clamp(3rem, 7.2vw, 4.5rem)、行高 1、字距 −0.03em）、Geist 14/19.6 內文、黑底白字 0 圓角按鈕（16/24 內距，hover #262626）、白底 1px inset 黑框的次要按鈕、頁尾 #202020。拆解自 theme-ritual-demo.myshopify.com（Shopify Horizon 家族 Ritual 預設，擷取 2026-11-30，只做淺色），風格分類 focal-framed 第 1 份。'
colors:
  primary: "#000000"
  secondary: "#262626"
  tertiary: "#C9584C"
  neutral: "#595959"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#DEDEDE"
  text: "#000000"
  ink: "#000000"
  heading: "#000000"
  muted: "#595959"
  line: "#E6E6E6"
  focus: "#000000"
  action: "#000000"
  onAction: "#FFFFFF"
  link: "#000000"
  accent: "#C9584C"
typography:
  h1:
    fontFamily: 'Chivo, "Helvetica Neue", Arial, sans-serif'
    fontSize: 72px
    fontWeight: 700
    lineHeight: 72px
    letterSpacing: -2.16px
  h3:
    fontFamily: 'Chivo, "Helvetica Neue", Arial, sans-serif'
    fontSize: 48px
    fontWeight: 700
    lineHeight: 52.8px
  h4:
    fontFamily: 'Chivo, "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 700
    lineHeight: 15.4px
  body:
    fontFamily: 'Geist, "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 19.6px
  button:
    fontFamily: 'Geist, "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 40px
rounded:
  none: 0px
  sm: 2px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.none}"
    padding: 16px 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 0px
---

# Subject Hold

> **取景 ＝ 框的比例 × 這張圖的焦點。框比例是版面的 token，焦點是圖自己的資料；全 bundle 只有一條規則把焦點交給 `object-position`。同一張圖換任何框，主體都在框內 —— 只換框、不換檔、不靠 JS。**

拆解自 [theme-ritual-demo.myshopify.com](https://api.example.com/)（Shopify Horizon 家族，Ritual 預設），擷取 2026-11-30（淺色）。風格分類 `focal-framed` —— **新分類第 1 份**。bundle 名 `subject-hold`，capture slug `ritual-focal`。

## 為什麼開這個分類、為什麼選這站

11-29 `count-adaptive` 2/2 後配額全滿（`status.mjs --quota` 50 類全部滿額，未定義分類照 G-201 看過）。`bash scripts/_gap-2026-11-30.sh`（105 bundle／116 capture，對照組 line-height 792／18095）：

| 軸 | bundle | capture | 說明 |
|---|---|---|---|
| `object-position` | **6**（只有 relay-passage 4、transit-sequence 2，都是附帶）| 198 | standard-count 22、airbnb 21、supabase 19、dropbox 18… |
| `image-set(` | **0** | 17 | |
| `object-fit` | 27 | 607 | 有在用，但沒有一份把「焦點」當資料 |
| `aspect-ratio` | 32 | 1471 | 同上 |

10-19 `_gap2` 的 AB 組「媒體的構圖控制 —— 裁切焦點」量過但從沒實測（BACKLOG 10-19 只寫了 R／T／X／AA）。

選站用真瀏覽器量頁上的圖（`scripts/_fp-live-2026-11-30.mjs`，self-test 3/3；主指標 DIST＝被裁的圖裡 object-position 相異值數，≥ 2 才是「每張圖各有焦點」，一條全站 `top` 只會是 1）：

| 站 | CROP | FOCAL | DIST | 備註 |
|---|---|---|---|---|
| 新聞 20 站（cnn、bbc、theverge、vox、guardian、newyorker、wired、lemonde…）| 0～28 | 0 | 0 | 🔴 裁切在伺服器端：`<picture>` 每個斷點各給一張裁好的圖（cnn PICT 333、guardian 662）—— 正是本維度要取代的做法 |
| supabase | 4 | 2 | 1 | 全站一條 `50% 100%` |
| sanity.io | 8 | 0（390 寬 4）| 1 | 一條規則 |
| theme-dawn-demo.myshopify.com | 3 | 2 | **2** | inline `object-position`，只有 banner |
| Horizon 家族 9 個預設（fetch HTML）| — | — | — | 每張圖 inline `--focal-point`＋`--ratio`；樣式表 `object-position: var(--focal-point, center center)`；Ritual 非置中焦點 3 個（layered-slideshow 三張） |

⇒ 選 **Ritual**：一頁上同一個元件的三張圖各自帶焦點，而那個元件（layered-slideshow）的框比例從 2.35:1 到 1.22:1 變化最大。⚠ 原站 demo 的商品卡焦點全是 `50% 50%`（商家沒設），所以「每張商品卡各自的焦點」在本份是自訂示範值（README 寫明）。

## 原站實測（`node scripts/_rf-orig-2026-11-30.mjs` → `captures/ritual-focal/_rf-orig.json`）

原站是 app shell：`html:has(.page-wrapper), body { height: 100dvh; overflow: hidden }`、捲動在 `.page-wrapper`（`_rf-diag` 量到 900／3534）⇒ capture 的 full.png 只有一屏、lazy 圖要捲 `.page-wrapper` 才會載。

| 寬 | layered 框 | 第 3 張焦點落點 | 改成置中時 |
|---|---|---|---|
| 1440×900 | 1327×583（2.28:1）| (0.649, 0.005) | **(0.649, −1.00)** |
| 1024×800 | 911×518（1.76:1）| 同 | (0.649, −0.66) |
| 750×900 | 637×493（1.29:1）| 同 | (0.649, −0.35) |
| 749×900（窄層）| 747×319（2.34:1）| 同 | (0.649, −1.04) |
| 390×844 | 388×319（1.22:1）| 同 | (0.649, −0.30) |

- 層疊輪播：作用中面板 1328、其他 56（寬層）；窄層直排，作用中 320、其他 44。每張的內容寬固定＝作用中寬，切換只改露出多少
- 商品卡 frame 0.6668（`--gallery-aspect-ratio`），原圖 0.667～0.751；resource card 4/5；media-block 原圖 3/4
- 區塊高 `--section-height-medium`：25rem／55svh／65svh（窄／中／寬）—— 所以 layered 框比例跟著「視窗寬 ÷ 視窗高」走

## 特徵 CSS（探針槽位）

`.btn` 對應主要按鈕（黑底白字、0 圓角、16/24 內距、hover #262626；原站 computed `box-shadow: rgb(0,0,0) 0 0 0 0 inset`，次要按鈕同一條換成 1px ＝ 白底黑框）、`.link` 對應文字連結（黑、hover 底線）、`.card` 對應商品卡（白底、0 圓角、無框）、`.panel` 對應層疊輪播的面板內容（原站 `layered-slideshow__panel-content` 1px 白框 —— capture 量到的唯一一種元件邊框；底 #DEDEDE ＝ 圖片佔位）。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; padding: 16px 24px; border: 0; border-radius: 0; background-color: #000000; color: #FFFFFF; font-size: 14px; font-weight: 400; box-shadow: inset 0 0 0 0 #000000; transition: color .125s ease-in-out, box-shadow .125s ease-in-out, background-color .125s ease-in-out; }
.btn:hover, [data-comp="button"]:hover { background-color: #262626; }
.link, [data-comp="link"] { color: #000000; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; text-underline-offset: 3px; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #000000; border-radius: 0; padding: 0; }
.panel, [data-comp="panel"] { background-color: #DEDEDE; color: #000000; border: 1px solid #FFFFFF; border-radius: 0; }
.sh-frame { position: relative; aspect-ratio: var(--sh-frame, var(--ratio, auto)); overflow: hidden; }
.sh-frame > img { position: absolute; inset: 0; inline-size: 100%; block-size: 100%; object-fit: cover; object-position: var(--focal, 50% 50%); }
```

## 五條紅線

1. **全 bundle 只有一條 `object-position`**，在 `tokens/frame.css`、讀 `var(--focal, 50% 50%)`（F3 從原始碼數）；元件不寫 `center`、不寫 `top`
2. **元件不寫比例數字**：`components/layout.css` 0 條 `aspect-ratio`，`--sh-frame` 只能指派 `var(--sh-ar-*)`／`auto`／`initial`（F4）
3. **焦點是圖的資料**：寫在 markup 上那張圖的框（`style="--focal: X% Y%"`），沒寫＝ 50% 50%（F12）；焦點落在框上同一個百分比位置、在框內（F1，7 種視窗 × 層疊輪播每個狀態），截圖上那一格是主體（F2，並有遠角對照 F2c）
4. **沒挑框就用素材自己的比例**：`--ratio` 退路讓影片在 metadata 回來前也佔好位置（F5 film、窄層 split）
5. **JS 不碰取景**：不讀 naturalWidth／getBoundingClientRect、不寫 style（F9）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<figure class="sh-frame" style="--focal: 64.9% 0.5%; --ratio: 3 / 4">` | 每個斷點各裁一張圖、`<picture><source media>` 換檔 |
| 元件挑框：`.sh-card > .sh-frame { --sh-frame: var(--sh-ar-card) }` | `.card img { aspect-ratio: 2/3; object-position: top }` 寫在元件旁 |
| 新的框 → frame.css 加一個 `--sh-ar-*` | 元件 JS 量圖、算 crop、寫 `style.objectPosition` |
| 沒設焦點的圖什麼都不寫（退回 50% 50%）| 每個元件類各寫一次 `object-position: center center` |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | **按鈕 3**（< 5，原始碼線索 10，G-7 停下來查）：Skip to content、SHOP TOPS、Account | 原站是 app shell，capture 只看得到第一屏（其他按鈕在 `.page-wrapper` 捲動區下方）。按鈕樣式三個樣本一致（Geist 14 400、16/24、0 圓角、黑底白字／白底 inset 1px 黑框），夠用；記 KNOWN-ISSUES |
| cls 有沒有第三方名稱 | computed.json grep mkto／geo-／onetrust／truste_／intercom：0 | 乾淨 |
| viewport.png | `claude -p` 看圖（見 README） | — |
| extract「主題 dark、底色 #C9584C」| theme-modes：bg #FFFFFF、dualTheme false；#C9584C 是首屏 section 的底（取樣權重第一）| 淺色；#C9584C 收成 `--sh-clay` 只給首屏 |
| 30 組 keyframes | 購物車、搜尋、modal、跑馬燈 | 不在本份範圍（本份只收取景與層疊輪播）|
| verify「頁面底色 ΔE 42.94：原 #C9584C」| 同上一列：capture 沒捲動（app shell），7/7 取樣落在首屏紅色 section；theme-modes 與 body computed 都是 #FFFFFF | 不改：重現 #FFFFFF 是對的（KNOWN-ISSUES 11-30 OPEN）|
| verify「缺互動位移 transform」| interactionStates 裡唯一的 transform 是 `search__reset-button:active … scale(0.9)`（搜尋框清除鈕）| 不收：本份沒有搜尋元件，不為了過檢查加一條原站按鈕沒有的位移 |
| 字型 | Chivo、Geist（Google Fonts，OFL）| `embed-fonts.mjs` 內嵌 |
