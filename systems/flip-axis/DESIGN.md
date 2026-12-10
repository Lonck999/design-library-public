---
version: alpha
name: Edge Swap
themeReinterpretation: false
description: '版面的起點與終點全寫邏輯屬性（padding-inline-start、inset-inline-end、text-align: start），瀏覽器依 dir 自己翻；邏輯屬性碰不到的三件事 —— translate／keyframes 的 X 位移、env(safe-area-inset-*)（只有 left／right）、transform-origin 這類只收 left／right 關鍵字的值 —— 吃同一組方向 token：--es-factor（ltr 1／rtl -1，位移寫成「數值 × factor」）、--es-safe-start／--es-safe-end（rtl 時 start 取 env(…-right)）、--es-start／--es-end（關鍵字）。token 宣告在每個帶 dir 屬性的元素上（[dir="ltr"]／[dir="rtl"]），自訂屬性會繼承，所以 RTL 頁裡的 dir="ltr" 孤島（原站：zh-TW 的地區選擇橫幅）自己重設一組。元件 CSS 沒有任何 [dir] 或 :dir() 選擇器、沒有任何 left／right 物理屬性；元件 JS 不收 rtl／dir／flip 參數 —— 同一份輸出放進 dir="rtl" 或 dir="ltr" 就是彼此的鏡像。只有指向起點／終點的圖示翻面（返回、前往、麵包屑分隔，scale: var(--es-factor) 1），放大鏡、購物袋、關閉、播放永遠不翻。阿拉伯文 letter-spacing 歸 0（連寫字，原站 main.rtl.css 整份只做換字族＋歸零字距）。視覺沿用 Apple：44px 半透明深色導覽（rgba(29,29,31,.8)＋saturate(1.8) blur(20px)）、12px 導覽字、17/25 正文、56/60 600 主標、28/32 副標、980px 膠囊（實心 #0071E3／線框 #0066CC）、#F5F5F7 tile 與頁尾、點狀分頁 8px。拆解自 apple.com/ae-ar（擷取 2026-11-23，只做淺色），風格分類 direction-mirrored 第 1 份。'
colors:
  primary: "#0071E3"
  secondary: "#0066CC"
  tertiary: "#F5F5F7"
  neutral: "#6E6E73"
  background: "#FFFFFF"
  surface: "#F5F5F7"
  surfaceAlt: "#822704"
  text: "#1D1D1F"
  ink: "#1D1D1F"
  heading: "#1D1D1F"
  muted: "#6E6E73"
  line: "#D2D2D7"
  focus: "#0071E3"
  action: "#0071E3"
  onAction: "#FFFFFF"
  accent: "#2997FF"
typography:
  h1:
    fontFamily: '"SF Pro AR Display", "SF Pro Gulf", "SF Pro Display", "Geeza Pro", "Noto Sans Arabic", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 56px
    fontWeight: 600
    lineHeight: 60px
  h2:
    fontFamily: '"SF Pro AR Display", "SF Pro Gulf", "SF Pro Display", "Geeza Pro", "Noto Sans Arabic", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 40px
    fontWeight: 600
    lineHeight: 44px
  h3:
    fontFamily: '"SF Pro AR Display", "SF Pro Gulf", "SF Pro Display", "Geeza Pro", "Noto Sans Arabic", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 28px
    fontWeight: 400
    lineHeight: 32px
  body:
    fontFamily: '"SF Pro AR Text", "SF Pro Gulf", "SF Pro Display", "Geeza Pro", "Noto Sans Arabic", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 25px
  button:
    fontFamily: '"SF Pro AR Text", "SF Pro Gulf", "SF Pro Display", "Geeza Pro", "Noto Sans Arabic", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 20px
spacing:
  xs: 8px
  sm: 12px
  md: 22px
  lg: 40px
rounded:
  none: 0px
  sm: 8px
  md: 11px
  full: 980px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.full}"
    padding: 11px 21px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 52px 24px 40px 24px
---

# Edge Swap

> **起點終點全寫邏輯屬性；邏輯屬性碰不到的三件事（位移的 X、env 安全區、只收 left／right 的關鍵字）吃同一組方向 token。token 掛在每個帶 dir 的元素上，所以孤島自己重設。元件沒有 [dir] 分支、不收方向參數；只有指向起點／終點的圖示翻面。**

拆解自 [apple.com/ae-ar](https://www.apple.com/ae-ar/)，擷取 2026-11-23（淺色）。風格分類 `direction-mirrored` —— **第 1 份**（新分類）。bundle 名 `edge-swap`。

## 為什麼開這個分類、為什麼選這站

11-22 `visually-hidden` 2/2 後配額全滿（G-19）。BACKLOG 10-19「X 書寫方向鏡像」寫過「維度本身成立且與既有三份不重疊」（`tategaki-column` 是直排＝換座標軸；鏡像是沿縱軸翻面），當時卡在**最高分的站用的是要取代的舊做法**（aljazeera 311 條 `[dir=rtl]` 物理屬性複製）—— 因為那支候選腳本 `[dir]` 選擇器越多分越高。

本輪改量相反的東西：

1. `node scripts/_cand-rtl-2026-11-23.mjs <20 站>`（fetch 初篩）：量**邏輯屬性比例**與**方向分支裡放了什麼**（物理屬性複製 vs 翻面／位移）
2. `node scripts/_rtl-live-2026-11-23.mjs --self-test <8 站>`（真瀏覽器，G-203；self-test 兩組照預期：邏輯＋factor ⇒ MIRROR 1、物理 left ⇒ MIRROR 0）

| 站 | 邏輯比例 | 方向分支（翻面／物理）| 真瀏覽器：方向 token 規則／頁上吃 token 的元素 | 判 |
|---|---|---|---|---|
| **apple.com/ae-ar** | .88 | 123（6／6）| **13／23**，翻面 7 | ← 選它：唯一有方向 token 層 |
| apple.com/il（希伯來文）| — | — | 12／11 | 同一套，備用 |
| haaretz.co.il | .89 | 2 | 1／14 | ❌ class 全是 atomic hash（`.x1h0q493`）＝建置產物（G-143）|
| ikea.com/sa/ar | .75 | 147（51／51）| 0／17 | 一半是物理屬性複製 |
| careem.com/ar-AE | .80 | 1（`:dir(rtl)` 漸層角度）| 0 | 量太小 —— ⚠ 2026-11-24 推翻：這格只數了 fetch 看到的手寫規則；Tailwind `rtl:` 編譯產物另有 4 條 `:dir()`、首頁 6 個翻面 ⇒ 做成第 2 份 `turn-signal`（G-223①）|
| aljazeera.net（控制組）| .21 | 222（6／**197**）| 0 | 寫兩遍 |
| ar.wikipedia | .08 | 3 | 0 | 伺服器端 CSSJanus 翻檔，不在 CSS 層 |

⚠ 所有站 MIRROR（切 dir 後頁頂葉節點是否鏡像）都接近 1 —— **「會不會翻」分辨不出做法**（寫兩遍也會翻），分辨得出的只有 token 層與物理屬性數。

## 原站實測（`node scripts/_fa-orig-2026-11-23.mjs` → `captures/flip-axis/_fa-orig.json`）

| 欄 | 量什麼 | 結果 |
|---|---|---|
| A | html／#globalnav 的方向 token（rtl → 切 ltr）| `--r-sk-start` right→left、`--r-sk-end` left→right、`--r-sk-logical-factor` -1→1、`--r-globalnav-*` 同；#globalnav 自己帶 `dir`、自己宣告一次 |
| B | 值含方向 token 的宣告 | `padding-inline-start／end: max(22px, var(--r-globalnav-safe-area-inset-start))` 23 條（頁上 23 元素）；`transform: translate(calc(-8px * var(--r-globalnav-logical-factor)))` 11 條；`transform-origin: var(--r-globalnav-end)` 2；`float: var(--r-localnav-start)` 9（localnav，首頁沒有）；`margin-inline-start` 吃 token 的可見元素 9（Apple 標誌連結＋8 顆 dotnav）、`margin-inline-end` 8（dotnav） |
| C | 頁上翻面的元素 | 7 個，全是 Apple TV gallery 的 dotnav 項目（`.section-endless-entertainment-gallery ul .dotnav-item { transform: scaleX(-1) }`）；樣式表裡另有返回 chevron、搜尋結果箭頭、頁尾麵包屑 `::before` 三條 `[dir=rtl] … scaleX(-1)`（首頁未展開）|
| D | 切 ltr 後頁頂 37 個葉節點 | 31 個鏡像；6 個不動 —— **全是 zh-TW 地區選擇橫幅**（`aside#ac-localeswitcher`，LTR 孤島）|
| E | 樣式表 | `main.built.css` 1340 規則：`left:` 0、`right:` 0、邏輯屬性 242；`/mideast/…/main.rtl.css` 16 規則＝只換 SF Pro AR 字族＋`letter-spacing: 0` |
| F | 吃 factor 的 keyframes | `dotnav-shift-start/end-1/2/3/expand` 8 組：`translate: calc(±8／16／24px * var(--sk-dotnav-logical-factor))` |
| E2 | 漏網（grep styles.css）| `.media-gallery-bg-music { margin-left: 19px; box-shadow: rgba(0,0,0,.22) 3px 5px 30px }`（`/autopush/us/` 樣式表）—— 整份 styles.css 沒有它的 `[dir]` 覆寫（只查樣式表、沒量畫面）。本份把同一組陰影用在子選單並讓 X 乘 factor |
| H | 外觀 | 導覽 44px `rgba(29,29,31,.8)`＋`saturate(1.8) blur(20px)`、連結 `rgba(255,255,255,.8)` 12px；h2 56/60 600、p 28/32、h3 40/44 600；`.button` #0071E3／980px／11px 21px；線框 #0066CC；頁尾 #F5F5F7、12px、`rgba(0,0,0,.56)` |

## 特徵 CSS（探針槽位）

探針頁沒有「方向」槽位。`.btn` 對應膠囊按鈕、`.link` 對應「了解更多」連結、`.panel` 對應導覽子選單（原站浮層陰影）、`.card` 對應 tile。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; background-color: #0071E3; color: #FFFFFF; border: 1px solid transparent; border-radius: 980px; padding: 11px 21px; font-size: 17px; font-weight: 400; transition: background-color .24s cubic-bezier(.4, 0, .6, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #0076DF; }
.link, [data-comp="link"] { color: #0066CC; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; }
.card, [data-comp="card"] { background-color: #F5F5F7; color: #1D1D1F; border-radius: 0; padding: 52px 24px 40px; text-align: center; }
.panel, [data-comp="panel"] { background-color: #FFFFFF; border-radius: 8px; box-shadow: calc(3px * var(--es-factor, 1)) 5px 30px rgba(0, 0, 0, .22); padding: 12px 20px; transform-origin: var(--es-start, left) top; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #1D1D1F; border: 1px solid #D2D2D7; border-radius: 11px; padding-inline: 14px; }
[dir="rtl"] { --es-start: right; --es-end: left; --es-factor: -1; }
.es-icon--dir { scale: var(--es-factor, 1) 1; }
.es-more:hover .es-icon { translate: calc(4px * var(--es-factor, 1)) 0; }
```

## 五條紅線

1. **起點終點只寫邏輯屬性**：元件 CSS 沒有 `left`／`right`／`margin-left` 類／`text-align: left|right`／`float: left|right`（主張 E2）
2. **方向分支只有一份**：`[dir]` 選擇器只出現在 `tokens/direction.css`；元件要方向就讀 token，要別名寫 `--元件-factor: var(--es-factor, 1)`（E1、E3）
3. **邏輯屬性碰不到的地方只吃 token**：位移 X ＝ 數值 × `--es-factor`、安全區 ＝ `--es-safe-start／end`、`transform-origin` ＝ `--es-start／end`（E4、E5、E6、E7）
4. **token 掛在每個帶 dir 的元素上**：孤島（`dir="ltr" lang="zh-Hant"`）裡的 factor 是 1（E9）
5. **翻不翻由圖示名字決定**：chevron／back／arrow 翻，search／bag／close／play 不翻；元件不收 `flip`／`rtl`／`dir`（E8、E10）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `padding-inline-start: max(22px, var(--es-safe-start))` | `[dir=rtl] .nav { padding-left: 0; padding-right: max(22px, env(safe-area-inset-right)) }` |
| `translate: calc(4px * var(--es-factor)) 0` | `.x:hover { translate: 4px }` ＋ `[dir=rtl] .x:hover { translate: -4px }` |
| `transform-origin: var(--es-start) top` | `transform-origin: left top` 再為 RTL 寫一條 right |
| 孤島 `<aside dir="ltr" lang="zh-Hant">`，token 自己重設 | token 只宣告在 `html[dir=rtl]`，孤島裡的位移照 RTL 走 |
| 返回 chevron 翻、播放鍵不翻 | `[dir=rtl] svg { transform: scaleX(-1) }` 全部一起翻 |
| `:lang(ar) { letter-spacing: 0 }` | 拉丁字的負字距沿用到阿拉伯文（連筆被拉斷）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 截圖頂端黑色橫幅（zh-TW）| `aside#ac-localeswitcher`：依瀏覽器語系跳出的地區選擇，`localeswitcher.built.css` 是 zh_TW 版 | 不是首頁設計；但它正好是 **LTR 孤島**的實例（D 欄 6 個不鏡像的葉節點全在它裡面）⇒ 做成 `LocaleBanner` 示範孤島，色票不進主色 |
| draft 按鈕前兩名（#161617「台灣」、#F5F5F7「繼續」）| 同上，橫幅裡的 select 與按鈕 | 主按鈕取 `main .button`（#0071E3）|
| 間距【未測得】（候選 8 整除率 .23）| 樣本 2／8／9.6／11／12／24／40 | spacing 只列量到的值，不造基數 |
| 30 組 keyframes | globalnav 子選單／搜尋／dotnav；只有 dotnav-shift 8 組吃 factor | 收 dotnav-shift 的寫法（`es-dot-shift-start／end`），其餘不在本份範圍 |
| canvas／video 0/3 | 產品影片 | 不收；tile 圖片用漸層佔位（自訂色，非原站 token）|
| 2 個按鈕對比 < 4.5 | 橫幅與影片控制 | 不收 |
| 字型 | SF Pro／SF Pro AR 專有 | 不內嵌（`.no-webfonts`），阿拉伯文後備插 Geeza Pro／Noto Sans Arabic |
