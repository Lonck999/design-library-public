---
version: alpha
name: Unseen Cue
themeReinterpretation: false
description: '看不見但念得到的字只有一種寫法：.uc-vh = position:absolute＋1px×1px＋margin/padding/border 0＋overflow:hidden＋clip:rect(0 0 0 0)＋clip-path:inset(50%)＋white-space:nowrap＋user-select:none，全部 !important（工具類要贏元件），前後各補一個空白（::before／::after content " "，原站 35/35；用意是隱藏尾巴不跟可見字黏在一起 —— ⚠ 但 Chrome 自己就會補，拿掉這兩行無障礙名稱不變，它防的是其他瀏覽器／讀屏器，本機沒量）。可聚焦的東西改用 .uc-vh-focusable：只在 :not(:active):not(:focus) 時隱藏 —— 聚焦或按下就還原，還原出來的樣子就是焦點色（skip link 平常 1×1px，Tab 進來變成頁面最上方整條 #FFDD00 黃底、#0B0C0C 字、3px 同色外框，落點 <main tabindex="-1"> 不畫框）。隱藏的字只做一件事：補上「看得到的人從版面就懂、聽的人聽不到」的那一段 —— 十幾顆長得一樣的「另開新分頁檢視範例」各自的範例名（原站 16 顆，無障礙名稱 16 個全不同）、側欄與頁尾地標的標題、搜尋框的標籤、複製鈕旁邊空著的 aria-live="assertive"（按下才填「已複製程式碼」）。不准的寫法：display:none（主張 U13 實測：隱藏尾巴從無障礙名稱消失）、opacity:0（U13：名稱還在但連結從 144 撐到 340px，仍佔版面）；left:-9999px 推出畫面、font-size:0 本份沒量它們的壞法，只是不在准許清單裡。視覺沿用 GOV.UK：圓角 0、間距 5 的倍數、連結 #1A65A6 底線 max(1px,.0625rem) 偏移 .1578em、聚焦黃底加 4px 黑底線。拆解自 design-system.service.gov.uk/styles/layout/（govuk-frontend 6.6.0），擷取 2026-11-21（只有淺色），風格分類 visually-hidden 第 1 份。'
colors:
  primary: "#1D70B8"
  secondary: "#F4F8FB"
  tertiary: "#FFDD00"
  neutral: "#CECECE"
  background: "#FFFFFF"
  surface: "#F4F8FB"
  surfaceAlt: "#FFFFFF"
  text: "#0B0C0C"
  ink: "#0B0C0C"
  heading: "#0B0C0C"
  muted: "#484949"
  line: "#CECECE"
  focus: "#FFDD00"
  action: "#1A65A6"
  onAction: "#FFFFFF"
  accent: "#00823B"
typography:
  h1:
    fontFamily: '"GDS Transport", arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 48px
    fontWeight: 700
    lineHeight: 50px
  h2:
    fontFamily: '"GDS Transport", arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 36px
    fontWeight: 700
    lineHeight: 40px
  h3:
    fontFamily: '"GDS Transport", arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
  body:
    fontFamily: '"GDS Transport", arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 19px
    fontWeight: 400
    lineHeight: 25px
  button:
    fontFamily: '"GDS Transport", arial, "PingFang TC", "Microsoft JhengHei", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 20px
spacing:
  xs: 5px
  sm: 10px
  md: 15px
  lg: 20px
  xl: 30px
  xxl: 40px
rounded:
  none: 0px
components:
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 20px 20px 20px 20px
---

# Unseen Cue

> **看不見但念得到的字只有一種寫法（`.uc-vh`）；可聚焦的用 `.uc-vh-focusable`，聚焦或按下時還原，還原出來的樣子就是焦點色。隱藏的字只補「看得到的人從版面就懂、聽的人聽不到」的那一段。**

拆解自 design-system.service.gov.uk/styles/layout/（GOV.UK Design System 文件站，govuk-frontend 6.6.0），擷取 2026-11-21。風格分類 `visually-hidden` —— **第 1 份**（新分類）。bundle 名 `unseen-cue`。

## 為什麼開這個分類、為什麼選這站

- `bash scripts/_gap-2026-11-21.sh`（97 bundle／108 capture，十組過去沒量過的軸）：**`clip: rect(` bundle=1／capture=270**（linear 22、oatly 21、primer 12、ibm 10、gov-uk 10…，多站分散）
- `bash scripts/_vh-bundles-2026-11-21.sh`：既有 60 份 bundle 有 `.xx-skip`，**全是 `top:-60px` 的離屏樣板**，`clip` 寫法與「聚焦還原」變體 0
- G-203（CSS 文字裡有 ≠ 頁面上有）⇒ `node scripts/_vh-live-2026-11-21.mjs --self-test <url…>` 真瀏覽器量 30 站「有自己文字、rect ≤ 2px 或在畫面外」的元素（self-test 正向控制：預期 VH=5 CLIP=4 OFF=1 NOWRAP=4 REVEAL=1/2，第一輪 REVEAL=0/2 是 headless 沒焦點，加 `setFocusEmulationEnabled` 後通過）：
  - **GOV.UK Design System layout 頁 VH=21、CLIP=20、NOWRAP=20、REVEAL 1/1**，角色 link 17／head 2／form 1／skip 1 ← 選它
  - 同站 table／summary-list 頁 VH=18；nhs.uk VH=5、service-manual VH=9（GOV.UK 衍生，同一套）
  - Wikipedia VH=20 但 clip 舊寫法 `rect(1px…)` 與離屏 OFF=10 混用；Apple VH=40 但 NOWRAP 0、REVEAL 0/0；Bootstrap 文件頁 VH=10（示範頁）
  - USWDS／MDN／Carbon：`clip` 0 或頁上 ≤ 2 個
- 本頁自己有一節「Hide elements and keep them accessible to screen readers」：`govuk-visually-hidden` 與 `govuk-visually-hidden-focusable` 就是它在講的東西

## 原站實測（`node scripts/_gh-orig-2026-11-21.mjs` → `captures/govuk-hidden/_gh-orig.json`）

| 量什麼 | 結果 |
|---|---|
| A 隱藏元素 computed | 36 個、**只有 2 種簽名**：35 個＝absolute／1×1／margin・padding・border 0／overflow hidden／`rect(0,0,0,0)`／`inset(50%)`／nowrap／user-select none＋`::before`/`::after` `" "`；1 個（skip link）同上但沒有前後空白 |
| B 無障礙名稱 | 16 顆「Open this example in a new tab」→ 名稱 16 個全不同（`"Open this example in a new tab  : common two-thirds – layout "`），只有可見文字的 0 個 |
| C `!important` | 注入 `.govuk-visually-hidden{position:static;width:auto…}` 後 computed 仍 absolute 1×1 |
| D 複製 | 選取整段連結 → `toString()` 只有 "Open this example in a new tab"（不含隱藏尾巴）|
| E skip link | 平常 1×1；`focus()` 後 **1280×40**、`#FFDD00` 底、`#0B0C0C` 字、outline 3px 同色、padding 10px 15px、底線 1px、16/20；只 `:active` 也是 1280×40；點下後 activeElement＝`<main id="main-content" tabindex="-1">`、outline none |
| F live region | 16 個 `aria-live="assertive"` 隱藏 span，全部是空的（複製時才填）|

## 特徵 CSS（探針槽位）

探針頁沒有「隱藏元素」槽位（隱藏的東西量不到外觀）。`.link` 對應 GOV.UK 連結；`.btn` 對應原站唯一有陰影的元件（複製鈕 `0 2px 0 #0F7A52`）。

```css
.link, [data-comp="link"] { color: #1A65A6; text-decoration-line: underline; text-decoration-thickness: max(1px, .0625rem); text-underline-offset: .1578em; }
.link:hover, [data-comp="link"]:hover { color: #0F385C; text-decoration-thickness: max(3px, .1875rem, .12em); text-decoration-skip-ink: none; }
.link:focus, [data-comp="link"]:focus { outline: 3px solid transparent; color: #0B0C0C; background-color: #FFDD00; box-shadow: 0 -2px #FFDD00, 0 4px #0B0C0C; text-decoration-line: none; }
.btn, [data-comp="button"] { color: #00823B; background-color: #FFFFFF; border: 1px solid #00823B; border-radius: 0; padding: 3px 10px; font-size: 16px; line-height: 20px; box-shadow: 0 2px 0 0 #0F7A52; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #0B0C0C; border: 1px solid #CECECE; border-radius: 0; padding: 20px; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #0B0C0C; border: 2px solid #0B0C0C; border-radius: 0; }
.uc-vh { position: absolute !important; width: 1px !important; height: 1px !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; clip: rect(0 0 0 0) !important; clip-path: inset(50%) !important; border: 0 !important; white-space: nowrap !important; user-select: none; }
.uc-vh::before, .uc-vh::after { content: " "; }
.uc-vh-focusable:not(:active):not(:focus) { position: absolute !important; width: 1px !important; height: 1px !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; clip: rect(0 0 0 0) !important; clip-path: inset(50%) !important; border: 0 !important; white-space: nowrap !important; user-select: none; }
```

## 五條紅線

1. **隱藏只有一種寫法**：`.uc-vh`／`.uc-vh-focusable`（U17 靜態檢查：裁切與離屏寫法只出現在這兩支）。`display:none` 會把尾巴從無障礙名稱拿掉、`opacity:0` 仍佔版面（U13 兩個反事實）；`left:-9999px`、`font-size:0` 沒量，不在准許清單
2. **前後補空白**：`::before`/`::after` `" "`（原站 35/35；原站名稱實測兩個空白＝Chrome 自己補一個＋這裡一個）。⚠ 在 Chrome 是冗餘的（拿掉後名稱仍有空白，負向控制 pseudodel 只紅 U2）；照抄是為了沒量的瀏覽器
3. **可聚焦的不准用 `.uc-vh`**：用 `-focusable`，`:focus` 與 `:active` 都要還原；還原出來的樣子＝焦點色（skip link 整條黃底）
4. **隱藏的字只當補充**：看得到的人需要的資訊不准只放在 `.uc-vh` 裡；也不可被複製帶走（user-select none）
5. **元件不收 class／hidden 參數**：要藏哪段由角色決定（`ContextLink`／`Example({ name })` 必填／`SubNav`／`Footer`／`Header` 搜尋標籤），隱藏字不可是空字串（live region 除外）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 十幾顆一樣的「另開新分頁」各自帶隱藏的範例名 | 十幾顆同名連結（讀屏器的連結清單裡全是同一句）|
| 側欄、頁尾的地標放隱藏 `<h2>` | 為了「有標題」放一個看得到但重複版面意思的大標 |
| skip link 用 `-focusable`，聚焦時整條焦點色 | skip link 用 `top:-60px` 推出去、聚焦時滑進來一顆小膠囊（既有 60 份 bundle 的樣板）|
| 複製鈕旁放空的 `aria-live`，按下才填字 | 把「已複製」只寫在按鈕字上（讀屏器不會主動念）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 1／線索 43 | page.html：cookie 橫幅 4 顆（capture 已移除，claude -p 看 viewport 無覆蓋層）、收合 tab 裡的 copy 鈕 16、tab 標頭 16、hidden 的手機導覽 toggle | 照收；本分類量的是隱藏文字 |
| draft primaryStack 是 monospace（458 次）| 頁上 16 組收合中的程式碼範例 | 主字型取 GDS Transport 堆疊（115 次，h1～p 全是）|
| draft pageInk `#000000`、文字色前三名 `#003078`／`#D13118`／`#00703C` | 前者是 `--govuk-print-text-colour`；後三者是程式碼語法高亮 | 正文色用 `--govuk-text-colour` `#0B0C0C`（:root 第 5 行，computed texts 第 4 名）|
| 原站唯一陰影 `0 2px 0 #0F7A52` | `.app-copy-button` | `.uc-copy` 收；特徵 CSS 放 `.btn` 槽位 |
| GDS Transport | 英國政府專用授權字 | 不內嵌（`.no-webfonts`），fallback arial |
