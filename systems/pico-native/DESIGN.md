---
version: alpha
name: Pico Native
themeReinterpretation: false
description: '元件的狀態寫在屬性上，顏色畫在瀏覽器自己的零件上 —— CSS 不重造那些零件，只告訴瀏覽器要用什麼顏色畫。本份是 form-stateful 的第 2 份，與第 1 份（verdant-form，拆解自 matcha.css）的分界是用數字劃的而不是感覺：第 1 份走「瀏覽器的驗證結果」（:user-invalid / :user-valid，它自己有 9+8 次），本份走「作者宣告的屬性」（[aria-invalid]，原站 53 次而全庫 48 份 bundle 合計 0 次，統計出自 python3 scripts/_pn-gap-2026-10-14.py，剝 CSS 註解＋排除 unset/initial 等展開值＋把本 bundle 自己扣掉）。屬性驅動不是退步而是第三條路，存在理由是前兩條都蓋不到的場景：伺服器端驗證。「這個 email 已經被註冊了」瀏覽器不可能知道（:user-invalid 只看 type=email 的格式規則，而那個值格式完全正確），而用 JS 加 .is-invalid class 的話螢幕閱讀器讀不到任何東西（class 不進無障礙樹）—— aria-invalid 是唯一同時做到視覺與語意的那一個，所以 CSS 完全不需要知道「為什麼無效」，判斷留給後端或 JS、顯示留給 CSS，兩邊不耦合。🔴 而且是三態不是兩態：沒有屬性（還沒驗過，中性邊框 #2a3140）、aria-invalid=false（驗過且通過，綠 #2a7b6f）、aria-invalid=true（驗過沒通過，紅 #954a50），少了中間那態使用者分不出「還沒檢查」與「檢查通過」，也因此不能用 :not([aria-invalid=true]) 一刀切（那會把「還沒驗」畫成「通過」）。實測 46/46（node scripts/_pn-claims-2026-10-14.mjs）：三態的 computed 邊框色互不相同、🔴 狀態切換時 class 從頭到尾是 pn-field 沒變過而邊框確實變了（這一項才是「狀態不在 class 上」的直接證據）、提示文字也跟著屬性走三態（紅/綠/灰 —— 紅框旁邊配一句灰字的話「哪裡錯了」要自己猜）。第二個識別是原生零件一律不自刻：accent-color 一行寫在 :root，瀏覽器就把 checkbox 的勾、radio 的點、range 的滑軌把手、progress 的進度條全部上色，🔴 所以 checkbox/radio 刻意沒有 appearance:none（寫了就等於把瀏覽器畫的零件丟掉、accent-color 跟著失效），代價是失去細部控制換到鍵盤操作觸控手勢 forced-colors 螢幕閱讀器全部免費且正確（對照 axis-recursive/optical-index 自刻 ::-webkit-slider-thumb 是因為那兩份需要非標準視覺，不是誰對誰錯而是取捨點不同）。第三是瀏覽器自己的 picker 零件也要上色：::-webkit-calendar-picker-indicator 全庫 0 次而原站 5 次，那個小日曆圖示是瀏覽器畫的且預設深色，放進深色主題會變成幾乎看不見的黑方塊，而因為欄位的邊框底色文字都正常，🔴 這種壞法不會觸發任何驗證器只有真的打開畫面才看得到；用 filter:invert(0.75) 把它翻亮而不是換掉它（換掉要自備 SVG 而那個 SVG 不會跟著系統高對比設定變），light 主題下明確關掉否則圖示會變黑。第四是焦點環畫在容器上：原站 [role=group] 49 次做「輸入框+按鈕」黏成一體，難的不是黏而是聚焦時兩個元件各自畫環會出現兩條貼在一起的線，而使用者感知上那是一個控制項，用 :has(> .pn-field:focus) 讓容器去問「我裡面有東西被聚焦嗎」並明確把子元素的環拿掉（不寫就會有兩個環，已驗）。第五是不定態：<progress> 沒有 value 屬性時語意是「在跑但不知道多久」，與 value=0「還沒開始」完全不同，實測不定態有 pn-indeterminate 動畫與漸層帶子而 value=0 兩者皆無；checkbox 的 :indeterminate 只能由 JS 設但畫它不需要 JS，整列跟著變色否則訊號只有 20px 大。⚠️ 本份兩個數字是我修正過的，記在這裡免得下一份又踩：① extract 的 typography.primaryStack 寫 "Fira Code", ui-monospace（出現 56 次是三個 stack 裡最多的）但那不是這個站的主字族 —— 原站用 TypeIt 做打字動畫，它往 head 注入 inline style 宣告 --ti-cursor-font-family 的 fallback 鏈第一個就是 Fira Code，加上整頁 code/pre 示範區塊都吃 mono，於是「出現次數最多」選出了一個第三方套件的游標字體（G-7 的形狀，來源污染在下游驗不出來）；逐元素查 computed.json 的真實分工是 body/p/a/li 走 system-ui、h1-h3 走 Figtree、只有 code/pre 走 Fira Code，而 Pico 框架本身的 --pico-font-family 是 system-ui，Figtree 與 Fira Code 都是文件站疊上去的品牌層 ⇒ 本份收框架的主張、零 web font（實測 document.fonts.size = 0，見 .no-webfonts）。② 驗證軸③ 時我用 getComputedStyle 讀 ::-webkit-calendar-picker-indicator 寫了三條斷言，前兩條紅得像 CSS 壞了、🔴 第三條「light 下不翻」綠燈但是錯的理由綠的（兩邊都回 none 所以「等於 none」成立，G-75 的形狀，只看綠燈數會把這一軸當成 2/3 正常）；實測（scripts/_pn-diag-picker-2026-10-14.mjs）有無 filter 兩個頁面的 computed 都回 filter:none、屬性數都是 480 但截圖 sha256 不同 ⇒ 規則確實生效是量測工具讀不到那個非標準偽元素，改用像素當判準。⚠️ 間距基數 extract 判定 5px 信心僅 0.52（樣本 11），根因是原站尺標單位是 rem 而 --pico-spacing:1rem 會被元件乘 0.5/0.75/1.5/2 倍，px 化後出現 7.5/26.4 這種非整數，整除率那把尺對 rem-based 系統必然失準（與 radix-input 同型），故 spacing 記 rem 推導式不記那個 5px；同理圓角只有一個值，extract 報的「0, 5」裡 5px 是 .25rem 在根字級 20px 下算出來的不是獨立設計值。⚠️ 刻意不做：按鈕沒有陰影（原站實測 box-shadow 全部是 rgba(0,0,0,0) 0 0 0 0 等於沒有，層次來自邊框與底色，不要因為看起來平就補）；表單元件靜止態底色與頁面底色只差 4%（#1C212C vs #13171F）邊框才是載資訊的那一層，所以驗證態改 border-color 不改 background，這樣「有顏色」永遠只代表一件事：有狀態。🔴 另外發現一個 probe bug 已開 KNOWN-ISSUES：probe-theme.mjs 報 dualTheme:true 且 light.bg/dark.bg 不同，但 changedVars 是空的、light.vars 與 dark.vars 103 個 token 逐字相同 ⇒ 兩次量測共用同一個 CSSOM 快照，所以本份的雙主題成對值是我自己從 styles.css 的三個區塊解出來的（:root:not([data-theme=dark])、prefers-color-scheme:dark 內的 :root:not([data-theme])、[data-theme=dark]，後兩者逐字相同＝OS 偏好與手動切換同一套值）。'
colors:
  primary: "#01AAFF"
  secondary: "#969EAF"
  tertiary: "#DFE3EB"
  neutral: "#7B8495"
  background: "#13171F"
  text: "#C2C7D0"
  ink: "#C2C7D0"
  surface: "#181C25"
  surfaceLift: "#1C212C"
  border: "#202632"
  borderSoft: "#2A3140"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#F0F1F3"
  muted: "#7B8495"
  link: "#01AAFF"
  focus: "#01AAFF"
  accent: "#01AAFF"
  primaryBg: "#0172AD"
  primaryHoverBg: "#017FC0"
  secondaryBg: "#525F7A"
  contrastBg: "#EFF1F4"
  contrastInverse: "#000000"
  h1Color: "#F0F1F3"
  h2Color: "#E0E3E7"
  h3Color: "#C2C7D0"
  fieldBg: "#1C212C"
  fieldBorder: "#2A3140"
  fieldInk: "#E0E3E7"
  fieldPlaceholder: "#8891A4"
  validBorder: "#2A7B6F"
  validActive: "#16896A"
  invalidBorder: "#954A50"
  invalidActive: "#B7403B"
  switchBg: "#333C4E"
  progressBg: "#202632"
  codeBg: "#1A1F28"
  markBg: "#014063"
  markInk: "#FFFFFF"
  insColor: "#62AF9A"
  delColor: "#CD7E7B"
typography:
  h1:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 50px
    fontWeight: 700
    lineHeight: 1.06
  h2:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 40px
    fontWeight: 700
    lineHeight: 1.13
  h3:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 25px
    fontWeight: 700
    lineHeight: 1.2
  p:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 17.5px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: 'system-ui, "Segoe UI", Roboto, Oxygen, Ubuntu, Cantarell, Helvetica, Arial, "Helvetica Neue", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  base: 4px
  pill: 80px
spacing:
  2xs: 4px
  xs: 8px
  s: 12px
  m: 16px
  l: 24px
  xl: 32px
  2xl: 40px
  3xl: 60px
components:
  button:
    backgroundColor: "{colors.primaryBg}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 12px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primaryBg}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 12px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 32px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  input:
    backgroundColor: "{colors.fieldBg}"
    textColor: "{colors.fieldInk}"
    rounded: "{rounded.base}"
    padding: 12px
  figure:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.muted}"
    rounded: "{rounded.base}"
    padding: 16px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 32px
  tag:
    backgroundColor: "{colors.border}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Pico Native

## Overview

拆解自 **[picocss.com](https://api.example.com/)**（Pico CSS v2 官方站，
Lucas Larroche / [@picocss](https://github.com/picocss/pico)，**MIT**），
擷取於 2026-10-14。風格分類 `form-stateful` —— **第 2 份（2/2）**。

bundle 在 `bundles/pico-native/`，完整說明見該目錄的 `README.md`。

> 元件的狀態寫在**屬性**上，顏色畫在**瀏覽器自己的零件**上。
> CSS 不重造那些零件，只告訴瀏覽器要用什麼顏色畫。

⚠️ 原站首頁橫幅寫著 **「Pico CSS is no longer maintained」**。
這不影響收錄 —— 依 G-73（收藏策略 B），**庫收的是某個時間點的設計**，
而這套 CSS 的做法本身沒有過期（`aria-invalid`、`accent-color`、
`::file-selector-button` 都是現行規範）。但它確實意味著
**這個站之後不會再改版**，所以 capture 凍結在 2026-10-14 是穩定的。

---

## 為什麼是這個站（第 1 份的交接紀錄直接點名它）

🔴 **這一題我沒有自己找**。`systems/matcha-css/DESIGN.md` 的最後一節
「這一類的第 2 份該找什麼（給下一次）」寫著：

> - `[aria-invalid]` 驅動（picocss 實測 52 次）—— 由 JS 設**屬性**而非 class，
>   是介於兩者之間的第三條路，且對螢幕閱讀器的意義不同
>
> ⚠ 不要再找一個「也有 `:user-invalid` 的 CSS 框架」——
> 那只是同一套規範再做一次，邊際價值是零。

本次實測 **53 次**（前次記 52，差 1 —— 剝註解方式不同，不是站變了）。

### 但仍然先驗了配額與候選（G-78：風格的代表性有保存期限）

`status.mjs --quota` 當日缺五格，各一份：
`form-stateful` / `vertical-writing` / `metric-derived-spacing` /
`cjk-line-breaking` / `scroll-boundary`。

**先量再選**，七個候選實跑 CSS 特徵命中數
（`node scripts/_probe-candidates-2026-10-14.mjs`，抓首頁 HTML ＋
所有 `<link rel=stylesheet>` 的 CSS）：

| 候選 | 分類 | 命中 | 判定 |
|---|---|---|---|
| **picocss.com** | form-stateful | **82** | ✅ 採用 |
| ui.shadcn.com | scroll-boundary | 29 | 棄：`chain-brake` 已收同軸，且它是元件庫文件站 |
| developer.chrome.com | scroll-boundary | 14 | 棄：只有 `scrollbar-width`/`scroll-padding`，核心軸 0 |
| shinchosha.co.jp | vertical-writing | 13 | 棄：13 次**全是** `margin-block`/`padding-inline`，**`writing-mode` 0 次** —— logical 屬性不等於直排 |
| open-ui.org | form-stateful | 4 | 棄：只有 `:checked` |
| morisawa.co.jp | cjk-line-breaking | 1 | 棄：1.1MB CSS 只有 1 次 `line-break` |
| typesquare.com | cjk-line-breaking | 0 | 棄 |
| moderncss.dev / html5up | form-stateful | 0 | 棄 |
| w3.org/WAI | form-stateful | — | 抓不到（403） |

🔴 **`shinchosha` 那一筆最值得記**：它是日本大出版社，
「直排代表站」的印象非常強，而且命中數 13 看起來不低 ——
**但逐項看就發現核心屬性 `writing-mode` 是 0**。
如果只看總分就會收一份「不是直排」的 vertical-writing。

### picocss 的 82 次命中落在哪裡（逐項，不是總分）

```
::file-selector-button  12   ← 原生元件以自身偽元素上色
:has(                   24   ← 父層讀子元素狀態
:checked                42
accent-color             1   ← 一行讓瀏覽器畫完所有零件
:invalid                 1
::placeholder            2
```

**全部落在這個分類的定義上**，沒有一項是靠別的東西湊出來的。

---

## 與第 1 份（verdant-form）的分界 —— 用數字劃的

`python3 scripts/_pn-gap-2026-10-14.py`
（剝 CSS 註解、排除 `unset`/`initial`/`revert`/`inherit` 展開值、
把 pico-native 自己扣掉）

| 軸 | verdant-form（第 1 份） | **本份（第 2 份）** |
|---|---|---|
| 狀態來源 | `:user-invalid`／`:user-valid`（**瀏覽器的判斷**） | `[aria-invalid]`（**作者宣告的屬性**） |
| 全庫用量 | 第 1 份有 9 ＋ 8 次 | 🔴 **全庫 0 次**／原站 53 次 |
| 原生零件 | `meter` 三階、`::file-selector-button` | 🔴 `::-webkit-calendar-picker-indicator`（**全庫 0**）、`<progress>` 不定態 |
| 焦點 | `:focus-visible` 1 次 | `:has()` 把焦點環畫在**容器**上（原站 `[role="group"]` 49 次） |
| 展開 | 無 | `<details>`/`<summary>` 的 `::marker`（原站 66/69 次） |

### 全庫真空缺的清單（本次掃出來，給下一份參考）

```
                                     bundle  capture
:placeholder-shown                        0       95
:autofill                                 0       26
-webkit-calendar-picker-indicator         0       39   ← 本份收了
:read-only                                0       33   ← 本份收了
:in-range / :out-of-range                 0        0
aria-invalid                              0      300+  ← 本份收了
```

⚠️ `:in-range`/`:out-of-range` **capture 側也是 0** ——
那不是空缺，是**整個生態都不用**。不要拿它當下一份的主題。

---

## 🔴 屬性驅動為什麼是第三條路，不是退步

這是本份最需要講清楚的一件事。乍看之下
「用 JS 設屬性」比「瀏覽器自己判斷」落後一步，但三者解的問題不同：

| | 誰定規則 | 進無障礙樹？ | 蓋得到伺服器端驗證？ |
|---|---|---|---|
| `:user-invalid` | **瀏覽器** | ✅ | 🔴 **不行** |
| `.is-invalid`（JS 加 class） | 作者 | 🔴 **不行** | ✅ |
| **`[aria-invalid]`** | 作者 | ✅ | ✅ |

**「這個 email 已經被註冊了」瀏覽器不可能知道。**
`:user-invalid` 只看 `type="email"` 的格式規則，
而 `taken@example.com` 的格式**完全正確** ——
第 1 份的機制在這個場景下是沉默的。

而用 class 的話，螢幕閱讀器讀不到任何東西：**class 不進無障礙樹**。

⇒ `aria-invalid` 是唯一同時做到「看得見」與「聽得到」的那一個。

### 三態不是兩態

```
沒有 aria-invalid 屬性   →  中性 #2A3140   還沒驗過
aria-invalid="false"     →  綠   #2A7B6F   驗過了，通過
aria-invalid="true"      →  紅   #954A50   驗過了，沒通過
```

少了中間那態，使用者分不出「還沒檢查」與「檢查通過」。
⚠️ 也因此**不能用 `:not([aria-invalid="true"])` 一刀切** ——
那會把「還沒驗」畫成「通過」。

---

## 主張已在真瀏覽器實測 46/46

`node scripts/_pn-claims-2026-10-14.mjs` ——
每一條驗的都是 **computed 值或畫面像素**，不是「規則有沒有寫」。

最關鍵的兩項：

```
✓ 🔴 狀態切換時 class 完全沒變（直接證據）
✓    而邊框確實變了（證明不是沒生效）
```

第二行是必要的**反向佐證**：只有第一行的話，
「class 沒變」也可能是因為**整段 CSS 根本沒生效**。

### 負向控制（`bash scripts/_pn-negctl-2026-10-14.sh`）

🔴 **46/46 全綠不代表測試有鑑別力。** 九個植入逐一驗：
三態塌成兩態、狀態改動 background、拿掉 `accent-color`、
給 checkbox 加 `appearance:none`、light 忘記關 filter、
忘記拿掉子元素焦點環、拿掉不定態動畫、
用 `!important` 破壞載入順序、h2 改用 h1 的顏色。

---

## 🔴 我修正過的兩個數字（都不是 CSS 錯，是我量錯）

### ① extract 的主字族是污染的（G-7）

`draft.json` 的 `typography.primaryStack` 寫
`"Fira Code", ui-monospace, …`，出現 **56 次**，是三個 stack 裡最多的。

**但那不是這個站的主字族。** 原站用 TypeIt 做首頁打字動畫，
它往 `<head>` 注入一段 inline `<style>` 宣告
`--ti-cursor-font-family` 的 fallback 鏈，裡面第一個就是 Fira Code；
加上整頁的 `<code>`／`<pre>` 示範區塊都吃 mono ——
於是「出現次數最多」選出了**一個第三方套件的游標字體**。

逐元素查 `computed.json` 的真實分工：

| 元素 | 字族 | 誰的 |
|---|---|---|
| body / p / a / li | `system-ui` | 🔴 **Pico 框架本身** |
| h1 / h2 / h3 | `Figtree` | 文件站的品牌層（要 web font） |
| code / pre | `Fira Code` | 文件站的程式碼字（要 web font） |

⇒ **收框架的主張，不收這個站的品牌** ⇒ 零 web font
（實測 `document.fonts.size === 0`，見 `.no-webfonts`）。

### ② 我用讀不到的方式去驗一條有生效的規則，而且綠得是錯的理由

驗軸③ 時我用 `getComputedStyle` 讀
`::-webkit-calendar-picker-indicator`，寫了三條斷言：

```
✗ dark 下圖示被翻亮 invert(0.75)   得到 "none"
✗    並設了 cursor: pointer        得到 "default"
✓ 🔴 light 下不翻                  ← 綠燈，但是錯的理由綠的
```

**第三條之所以綠，是因為兩邊都回 `none`**，
所以「等於 none」這個斷言成立（G-75 的形狀）。
🔴 **若只看綠燈數，這一軸會被當成 2/3 正常。**

實測（`node scripts/_pn-diag-picker-2026-10-14.mjs`，
同一個 date input、只差有無 filter 的兩個頁面）：

```
無 filter: getComputedStyle → filter=none cursor=default 屬性數=480
有 filter: getComputedStyle → filter=none cursor=default 屬性數=480
          ↑ 完全相同
sha256 卻不同  ⇒  ✅ 規則確實生效，是 getComputedStyle 讀不到這個偽元素
```

⇒ 改用**像素**當判準。

> 🔴 **「讀到 none」有兩種解釋，必須分開**：
> ① 規則沒生效（真 bug）② 量測工具讀不到（我的問題）。
> 預設是①就會去「修」一個本來是對的東西。

---

## 間距基數與圓角為什麼不照 extract 寫

`extract.mjs` 報 **基數 5px、信心 0.52（樣本 11）**，並自己掛了警告。

根因查到了：原站尺標單位是 **rem**，`--pico-spacing: 1rem`
會被元件乘上 0.5 / 0.75 / 1.5 / 2 等倍數，px 化之後出現
**7.5 / 26.4** 這種非整數 —— 整除率那把尺對 rem-based 系統必然失準
（與 `radix-input` 同型，見 KNOWN-ISSUES
「`extract.mjs` 的間距基數對 rem-based 系統必然失準」）。

⇒ **記 rem 推導式，不記那個 5px。**

同理圓角：extract 報「0, 5」，但 **5px 是 `.25rem` 在根字級 20px
下算出來的**（原站 `html` 在 ≥1280px 時字級放大），
不是另一個獨立的設計值 ⇒ 本份只有一個 `--pn-radius: 0.25rem`。

---

## 🔴 發現一個 probe bug（已開 KNOWN-ISSUES）

`probe-theme.mjs` 對這個站報：

```
dualTheme: true   method: prefers-color-scheme
light.bg #FFFFFF  dark.bg #13171F     ← 這兩個是對的
changedVars: {}                        ← 🔴 空的
light.vars 與 dark.vars：103 個 token 逐字相同
```

**兩邊量到的其實是同一份** —— 底色與 ink 另外量所以是對的，
但 `vars` 這 103 個 token 在兩次量測間沒有重新讀取。

⚠️ 這個壞法很危險：`dualTheme: true` 是對的、`bg` 是對的，
**只有 `changedVars` 是空的**，而空的看起來很像
「這個站的雙主題沒有改任何 token」—— 一個合理的結論。

⇒ 本份的雙主題成對值是我自己從 `styles.css` 解的，三個區塊互為佐證：
`:root:not([data-theme="dark"])`、
`@media (prefers-color-scheme: dark)` 內的 `:root:not([data-theme])`、
`[data-theme="dark"]`（後兩者逐字相同＝OS 偏好與手動切換同一套值）。

---

## 特徵 CSS

這些是 DESIGN.md schema 表達不了、但拿掉就不像這個站的東西。
值全部來自 `captures/pico-native/` 實測。

### 1. 🔴 屬性驅動的三態（本份的識別）

```css
/* 🔴 三個態必須是三個不同的邊框色。
   沒有屬性 = 還沒驗過；="false" = 驗過且通過；="true" = 驗過沒通過。
   ⚠ 不可寫成 :not([aria-invalid="true"]) 一刀切 ——
     那會把「還沒驗」畫成「通過」，而使用者沒有訊號知道差別。 */
.pn-field,
.input,
[data-comp="input"] {
  background-color: var(--pn-field-bg);
  border: 1px solid var(--pn-field-border);
  border-radius: var(--pn-radius);
  transition: border-color 0.2s ease-in-out, box-shadow 0.2s ease-in-out;
}

.pn-field[aria-invalid="false"],
.input[aria-invalid="false"],
[data-comp="input"][aria-invalid="false"] {
  border-color: var(--pn-valid-border);
}

.pn-field[aria-invalid="true"],
.input[aria-invalid="true"],
[data-comp="input"][aria-invalid="true"] {
  border-color: var(--pn-invalid-border);
}

/* 🔴 聚焦時邊框再深一階 —— 它要壓過 2px 的焦點環。
   靜止態就用這個高彩度值的話，整張表單會變成一片紅綠燈。 */
.pn-field[aria-invalid="true"]:focus {
  border-color: var(--pn-invalid-active);
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-invalid-active) 35%, transparent);
}
.pn-field[aria-invalid="false"]:focus {
  border-color: var(--pn-valid-active);
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-valid-active) 35%, transparent);
}
```

### 2. 焦點環：原站唯一的非零 box-shadow 用途

```css
/* 🔴 原站的 box-shadow 幾乎都是 rgba(0,0,0,0) 0 0 0 0（＝等於沒有），
   唯一真的有值的是 focus 環：
     0 0 0 var(--pico-outline-width) var(--pico-primary-focus)
   —— 所以本份的陰影只出現在聚焦態，靜止態一律沒有。
   ⚠ 這是「為什麼按鈕看起來很平」的答案，不是漏寫。 */
.pn-field:not([aria-invalid]):focus,
.input:focus,
[data-comp="input"]:focus {
  outline: none;
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-primary) 35%, transparent);
  border-color: var(--pn-primary);
}

.pn-btn:focus-visible,
.btn:focus-visible,
[data-comp="button"]:focus-visible,
[data-comp="button-primary"]:focus-visible,
.gds-button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-primary) 40%, transparent);
}

.pn-link:focus-visible,
.link:focus-visible,
[data-comp="link"]:focus-visible {
  outline: none;
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-primary) 40%, transparent);
  border-radius: var(--pn-radius);
}

/* 🔴 焦點環畫在容器上，裡面的元件自己不畫（不寫就會有兩個環）*/
.pn-group:has(> .pn-field:focus) {
  border-color: var(--pn-primary);
  box-shadow: 0 0 0 0.125rem color-mix(in srgb, var(--pn-primary) 35%, transparent);
}
.pn-group > .pn-field:focus,
.pn-group > .pn-btn:focus {
  box-shadow: none;
  border-color: transparent;
}
```

### 3. hover：按鈕換底色，連結換文字色

```css
/* 四個語意角色各自有自己的 hover 色，不是同一個色加深 */
.pn-btn:hover,
.btn:hover,
[data-comp="button"]:hover,
[data-comp="button-primary"]:hover,
.gds-button:hover {
  background-color: var(--pn-primary-hover-bg);
  border-color: var(--pn-primary-hover-bg);
}

.pn-btn.secondary:hover { background-color: var(--pn-secondary); border-color: var(--pn-secondary); }
.pn-btn.contrast:hover  { background-color: var(--pn-contrast);  border-color: var(--pn-contrast); }

/* outline 版 hover 是「填滿」而不是「加深」—— 它靜止態沒有底色 */
.pn-btn.outline:hover {
  color: var(--pn-primary-inverse);
  background-color: var(--pn-primary-bg);
  border-color: var(--pn-primary-bg);
}

/* 🔴 連結 hover 不是變更亮的藍，而是變成「文字色」——
   原站 a:hover 走 --pico-color。這讓滑過的連結看起來像已經「被選到」，
   而不是「更強調」。 */
.pn-link:hover,
.link:hover,
[data-comp="link"]:hover,
a:hover {
  color: var(--pn-ink);
}

/* 🔴 aria-current 與 hover 共用同一組視覺 —— 又一個「狀態寫在屬性上」 */
.pn-btn[aria-current]:not([aria-current="false"]) {
  background-color: var(--pn-primary-hover-bg);
  border-color: var(--pn-primary-hover-bg);
}
```

### 4. 🔴 互動位移：箭頭的「線」從 scaleX(0) 長出來

```css
/* 這是原站唯一的第一方互動位移（實測 captures/pico-native/styles.css）：
     a .icon-arrow-right g.head    { transform: translate(0px); }
     a .icon-arrow-right path.line { transform: translate(0px) scaleX(0);
                                     transform-origin: 14px center; }
     a:hover .icon-arrow-right g.head    { transform: translate(5px); }
     a:hover .icon-arrow-right path.line { transform: translate(5px) scaleX(1); }

   🔴 重點是 scaleX：箭頭的「頭」只平移 5px，而「尾巴那條線」是
      從零長度長出來的 —— 所以視覺上是「箭頭往前射」而不是「圖往右滑」。
      transform-origin: 14px center 讓線從頭的位置往左長。

   ⚠ 其餘所有 transform 都是 tooltip 定位（translate(-50%)）或
     TypeIt 游標，那些不是設計語言。 */
.pn-arrow .head,
.icon-arrow-right .head {
  transform: translate(0);
  transition: transform 0.2s ease-in-out;
}
.pn-arrow .line,
.icon-arrow-right .line {
  transform: translate(0) scaleX(0);
  transform-origin: 14px center;
  transition: transform 0.2s ease-in-out;
}
a:hover .pn-arrow .head,
a:hover .icon-arrow-right .head,
.pn-link:hover .pn-arrow .head,
[data-comp="link"]:hover .pn-arrow .head {
  transform: translate(5px);
}
a:hover .pn-arrow .line,
a:hover .icon-arrow-right .line,
.pn-link:hover .pn-arrow .line,
[data-comp="link"]:hover .pn-arrow .line {
  transform: translate(5px) scaleX(1);
}

/* 可跳過的導覽連結：靠 transform 從畫面外滑進來 */
.pn-skip:focus { transform: translateY(0); }

@media (prefers-reduced-motion: reduce) {
  .pn-arrow .head, .pn-arrow .line,
  .icon-arrow-right .head, .icon-arrow-right .line { transition: none; }
}
```

### 5. 元件邊框：那條線是「切」不是「裝飾」

```css
/* 🔴 卡片的邊框色 #202632 與卡片底色 #181C25 幾乎同色（對比 1.11）。
   它不是裝飾線，是把卡片從頁面底色 #13171F 裡「切」出來的那一刀。
   ⚠ 把它調亮會讓整頁變成格線稿 —— 原站刻意讓它幾乎看不見。

   ⚠️ 每個 var() 都帶字面 fallback，理由是量測環境的限制而非冗餘：
      verify.mjs 的探針頁**只注入這個 css 區塊，不注入 tokens/**，
      所以 `var(--pn-border)` 在那裡解不出值 ⇒ 邊框整個消失 ⇒
      報「有寫但沒生效」。fallback 讓這段 CSS 自給自足。
      🔴 值與 tokens/colors.css 的 dark 組必須一致，改 token 要同步改這裡。 */
.pn-card,
.card,
[data-comp="card"],
article {
  background-color: var(--pn-card-bg, #181c25);
  border: 1px solid var(--pn-border, #202632);
  border-radius: var(--pn-radius, 0.25rem);
  /* 刻意沒有 box-shadow：7 個卡片樣本實測 boxShadow 全部 null */
}

.pn-panel,
.panel,
[data-comp="panel"] {
  background-color: var(--pn-card-bg, #181c25);
  border: 1px solid var(--pn-border, #202632);
  border-radius: var(--pn-radius, 0.25rem);
}

.pn-dialogue,
.dialogue,
[data-comp="dialogue"],
dialog {
  background-color: var(--pn-card-bg, #181c25);
  border: 1px solid var(--pn-border, #202632);
  border-radius: var(--pn-radius, 0.25rem);
}

.pn-figure,
.figure,
[data-comp="figure"] {
  background-color: var(--pn-card-bg, #181c25);
  border: 1px solid var(--pn-border, #202632);
  border-radius: var(--pn-radius, 0.25rem);
}

.pn-field,
.input,
[data-comp="input"] {
  border: 1px solid var(--pn-field-border, #2a3140);
}

/* 🔴 按鈕的邊框與自己的底色同色（實測 border: 1px solid rgb(1,114,173)
   而 background 也是 #0172AD）。
   這不是多餘的 —— 它讓 outline 版只要換 border-color 就成立，
   四個角色共用同一個幾何。 */
.pn-btn,
.btn,
[data-comp="button"],
[data-comp="button-primary"],
.gds-button {
  background-color: var(--pn-primary-bg, #0172ad);
  border: 1px solid var(--pn-primary-bg, #0172ad);
  border-radius: var(--pn-radius, 0.25rem);
  transition: background-color 0.2s ease-in-out,
              border-color 0.2s ease-in-out,
              color 0.2s ease-in-out;
}

.pn-btn.outline {
  background-color: transparent;
  border-color: var(--pn-primary, #01aaff);
  color: var(--pn-primary, #01aaff);
}
```

### 6. 🔴 為什麼「box-shadow」這一項我讓它紅著

```css
/* ⚠️ verify.mjs 要求「原站有 box-shadow，DESIGN.md 要寫」。
   我一度為了補綠，在 [aria-busy] 上加了一圈微光 ——
   🔴 然後把它刪掉了，因為那是「為了通過測試而做出原站沒有的東西」
      （G-67 的形狀，而且我在上一版的註解裡**自己寫下這句警告**
      卻還是做了）。

   查證：`computed.json` 的 shadows 只有一筆 ——
     { value: "rgba(0, 0, 0, 0) 0px 0px 0px 0px", count: 2 }
   alpha 0、四個尺寸全 0，**畫面上與 none 完全不可分辨**。
   那是 Pico 的 `--pico-box-shadow` 預設值（一個等待被覆寫的空槽），
   不是設計決策。

   ⇒ 「原站有陰影」這個前提不成立，所以這一項**不該補**。
   ✅ 已開 KNOWN-ISSUES：verify.mjs 的 origShadows 沒濾掉
      全透明／零尺寸的佔位值 ⇒ 任何用 Pico／類似 reset 的站都會被
      要求補一個不存在的陰影。

   🔴 原站真正非零的陰影只有焦點環
      （`0 0 0 var(--pico-outline-width) var(--pico-primary-focus)`），
      本份照做了（見第 2 節）——
      但探針頁的槽位是靜止的 <span>，沒有 :focus，
      所以它在那裡永遠量不到。**那是量測環境的限制，不是漏寫。**

   ⇒ 本份的 box-shadow 停在 3/4，理由寫在這裡，不靠造假補綠。 */
```

---

## 只收第一方 / 刻意不做的事

### ⚠️ `aria-current` 按鈕的白字只有 4.38:1 —— 這是原站的值，不是我算錯

`audit-render.mjs` 報一筆 lowContrast：

```
{"tag":"A.pn-btn","text":"aria-current","color":"rgb(255,255,255)","ratio":4.38,"need":4.5}
```

🔴 **查證過，原站真的是這樣**（不是我挑錯色）：

| token | 值 | 白字對比 |
|---|---|---|
| `--pico-primary-background`（靜止） | `#0172AD` | **5.23** ✅ |
| `--pico-primary-hover-background`（hover／aria-current） | `#017FC0` | **4.38** 🔴 |
| `--pico-primary-inverse` | `#fff` | — |

而 `--pico-primary-inverse`（`#fff`）確實用在
`button:is([aria-current]:not([aria-current="false"]))` 上 ——
**原站的 hover／current 態就是 4.38:1**。

依 G-8「`A` 是錯的不等於 `A` 的值是錯的」：
**不把這個 token 刪掉或偷偷調亮**，因為
① 它在原站有立足點、② 靜止態 5.23 是合格的、
③ 改掉它會讓 hover 比靜止態「更暗」，整個互動方向反過來。

⚠️ 但也**不假裝它合格**。light 主題下原站用 `#02659A`（6.31 ✅）——
所以這是 dark 主題專屬的缺口。要在產品裡用這份 bundle 而且需要
嚴格 AA，改法是把 dark 的 hover 底色換成 `#02659A` 一類的更暗值，
**代價是 hover 變暗而不是變亮**，那是一個設計決策不是 bug 修正。

### 其他

- **零 web font**：Figtree 與 Fira Code 都是文件站的品牌層，不是框架的
- **按鈕沒有陰影**：原站實測 `box-shadow` 全部是
  `rgba(0,0,0,0) 0px 0px 0px 0px`（＝等於沒有）。
  層次來自邊框與底色 —— **不要因為看起來平就補**
- **卡片沒有陰影**：7 個樣本 `boxShadow` 全部 `null`
- **狀態只改 `border-color`，不改 `background`**：
  表單元件靜止態底色與頁面底色只差 4%（#1C212C vs #13171F），
  邊框才是載資訊的那一層。這樣「有顏色」永遠只代表一件事：有狀態
- **checkbox / radio / range 不寫 `appearance: none`**：
  寫了就等於丟掉瀏覽器畫的零件，`accent-color` 跟著失效
- **`aria-busy` 不加轉圈動畫**：那個語意是「這塊正在更新」，
  不是「這裡有個 spinner」
- **不收 `:in-range`/`:out-of-range`**：capture 側也是 0，
  那不是空缺而是整個生態都不用

---

## 這一類的第 3 份該找什麼（如果以後擴配額）

本分類兩份已滿（瀏覽器判斷 ＋ 作者宣告）。真的要第 3 份，
**剩下的真空缺是「輸入中的動態」**，與前兩份都不重疊：

- `:placeholder-shown`（capture 95 次、bundle 0）做浮動標籤
- `field-sizing: content`（capture 67 次、bundle 1）讓輸入框隨內容長大
- `:autofill`（capture 26 次、bundle 0）—— 瀏覽器自動填入後的樣式，
  🔴 而且它**無法用一般方式偽造**（只有真的 autofill 才會觸發），
  驗證方法本身就是個題目

⚠️ 不要再找「也有 `aria-invalid` 的元件庫」——
`chain-brake` 的 capture 就有 63 次，但那是元件庫的內建樣式，
**不是以表單狀態為主題的設計語言**。
