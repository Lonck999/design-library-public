---
version: alpha
name: Snap Compass
themeReinterpretation: false
description: '「現在在第幾張」這件事，由每一張自己回答。拆解自 chrome.dev/carousel（Chrome 團隊的 CSS carousel 展示庫，horizontal/cards 頁），擷取 2026-10-05，風格分類 ua-generated-ui 第 2 份（2/2）。與第 1 份 agent-reel（utilitybend）的分界必須講清楚：第 1 份講「控件由溢出長出來」——瀏覽器依容器的溢出狀態生成方向鍵並自己算 disabled，一個容器一個答案；本份講下一層，每一個項目各自開 container-type: scroll-state，用 @container not scroll-state(snapped: inline) 回答「我是不是被吸附在位的那一張」——N 個項目 N 個答案而且隨捲動連續變化，整份 CSS 裡連「現在是第幾張」這個概念都不存在。實測對照（bundle 內逐字數）顯示第 1 份在多數機制上覆蓋得更廣（scroll-button 48 vs 19、target-current 16 vs 2、anchor-name 17 vs 1、interpolate-size 10 vs 0、::details-content 19 vs 0），所以本份不是「更完整的版本」，它值得收的唯一理由是 scroll-state(snapped) 第 1 份完全為 0 而本份有 4 處，那是「狀態屬於項目而不是屬於容器」的唯一樣本。🔴 實測證據全部來自 CDP 開真瀏覽器量 computed，不是讀 CSS 推論：scripts/_uc-live-2026-10-05.mjs 量到 9 個 UA 偽元素真的算繪（::scroll-button 四方向各 44x44、::scroll-marker 五個各 14x14），content 是「圖示 / 無障礙名稱」雙值寫法，圓點的 content 為 "" / attr(data-label) 實測讀出五個真實投影片名（Cyber Jumper、Jam Strut、Mechanical Love、Waiting Patiently、New Beginnings Are Beautiful），捲動容器 scrollWidth 3549 / clientWidth 1138、scroll-marker-group=before links、scroll-snap-type=x mandatory，而 DOM 裡一顆輪播按鈕都沒有（37 個按鈕候選全是導覽連結與 logo）。scripts/_uc-end-2026-10-05.mjs 驗 disabled 由 UA 算且兩個方向都量到端點：起點 scrollLeft 251/2411 時 left 是 not-allowed/opacity .25 而 right 是 pointer/1，逐步捲到底 2161/2411 後完全對調 ——⚠️ 第一次量錯了必須記下來，用 el.scrollLeft = el.scrollWidth 想跳到底會被 scroll-snap-type: x mandatory 拉回 2144/2411 根本沒到底，right 鍵自然還是 pointer，只量那一次會以為機制不成立；而只量起點那一側的話「left 永遠 disabled」也會通過，所以必須一步一步 scrollBy 到真的不能再動。全站 0 個 IntersectionObserver、0 個 addEventListener(scroll)。🔴 G-7 來源誠實度是本份最重要的一段：scripts/_uc-openprops-2026-10-05.mjs 拿 unpkg 上的 Open Props 正本逐一比對變數名，站上 602 個自訂屬性有 555 個（92%）是 Open Props 預設、第一方只有 47 個，25 組 @keyframes 有 23 組是借來的（fade-in / scale-up / shake-x / slide-in-*），#212529 / #343A40 / #91A7FF 都是 Open Props 的 gray 階預設值而 accent #663399 就是 rebeccapurple —— 這個比例與被否決的 valtown 同型（283 個 :root 變數只有 11 個第一方、其餘 272 是 Tailwind v4 預設），所以色票與動畫一律不當成本份的識別度，colors 區每個值都標了 [繼承] 或 [第一方]。本份沒被否決的理由是識別度在機制層而機制層實測 100% 第一方：scroll-button / scroll-marker / scroll-marker-group / anchor-name / position-anchor / target-current / scroll-state 在 Open Props 裡命中數全部是 0。⚠️ extract.mjs 的 signature 欄要求「21 組自訂動畫務必寫進特徵 CSS」，本份刻意不照做——那 21 組有 19 組是 Open Props 的，照抄就是把別人的預設值寫成本站的設計決策，唯一收進來的是 scale-in-and-out 因為它掛在 ::scroll-marker 上。🔴 G-143 已查：python3 scripts/check_prior_verdict.py 顯示 chrome.dev 無否決記錄，但 AGENT-LESSONS G-133 記著 view-transitions.chrome.dev 曾被否決為「官方示範夾具不是真實網站」，同家族所以必須用同一把尺重量——scripts/_uc-fixture-2026-10-05.mjs 量出規格示範類 class（anchor/target/demo/example/fake/boxN）0 個、有 5 個 article / 1 個 dialog / 1 個 nav / 5 個 figure / 5 個 h2、0 個自訂元素、332 條規則、8 個 @layer、4 個 @container、4 個 @supports、2 個 forced-colors 區塊、24 個內頁共用同一份第一方 CSS 且 0 iframe，而 ::scroll-marker 的 content 讀出的是真實投影片名不是 box1/box2 ——判定為可取用的 UI 語言而非示範夾具；⚠️ 但誠實標明它的 body 文案確實是 lorem ipsum（4 處），所以本份的範例頁改用自己寫的中文文案，不搬原站的佔位文字。⚠️ preflight 兩條 WARN 都已實測處置（G-3）：WARN① 按鈕樣本只有 2 個（<5）不是 G-7 的 shadow DOM 漏抓，scripts/_uc-warn-2026-10-05.mjs 實測 DOM 裡 37 個按鈕候選、0 個帶連字號的自訂元素、0 個 shadowRoot，樣本少是這個分類的正確現象因為真控件是偽元素沒有 DOM 節點；WARN② 1 個按鈕文字對比 3.67 < 4.5 是誤報，那顆是站方 SVG logo 的 <a>，innerText 實測為空字串、文字全來自 SVG <title>/<desc> 的無障礙名稱（CSS Logo、A purple square with rounded corners…），畫面上不存在任何文字所以沒有文字對比可言，根因是 extract.mjs 用 textContent 取樣 ——🔴 與 KNOWN-ISSUES 2026-10-03 那條（透明底沒往上找祖先）根因不同，不要混成同一條。🔴 本份自己踩過一個靜默壞法並已修成防線：tokens/fonts.css 初版用了巢狀 CSS 註解（在長註解中間又開一組註解標字碼），而 CSS 註解不能巢狀，內層結束符號把外層提早關掉 ⇒ --sc-icon-* 整組讀不到、後面那段「若你想要原站外觀」的 @font-face 範例與 arrow_forward 宣告變成生效 CSS ⇒ 右鍵的 content 真的變成 arrow_forward 而圖示字型沒載入，正是本份在反對的那個壞法；⚠️ 當時 check-bundles 全綠、console 0 錯誤、截圖也有東西，只有 CDP 逐項量 computed 才抓到，已寫成 scripts/verify-no-nested-css-comments.mjs 掃全庫 375 個 .css，並順手修掉 typeset-flow/tokens/fonts.css 的同型 bug（註解裡寫 assets/fonts/<星號>/OFL.txt，glob 結尾正好是註解結束符號，5,713 字散文變成要被解析的 CSS，實測 7 個 @font-face 與 15 個 --tf-* 僥倖全存活所以畫面看不出來，但那是運氣不是設計）——G-8 修到錯誤的來源不只修自己這份。圖示層另一個決定：原站載 3,246,900 bytes 的 Material Symbols 只為了六個字符，且 content 放字面文字靠 ligature 變箭頭，字型沒載到時 44x44 圓圈裡會出現 arrow_forward 這串英文字而 font-display: block 讓它先隱形再出現所以本機快網路測不出來，本份改用 Unicode 幾何箭頭（U+25B8/25C2/25BE/25B4）零字型依賴把壞法移除而不是容忍，但無障礙名稱照樣保留。元件庫紅線：components.bundle.js 載入時掃自己的原始碼，出現 addEventListener(scroll)、scrollLeft/scrollWidth/clientWidth、IntersectionObserver、currentIndex 或 .is-active 就直接 throw，負向控制 scripts/verify-snap-compass-assert.mjs 逐一植入七種違規各自必須 throw、還原後必須靜默，12/12 通過（兩個方向都測，因為「永遠都 throw」也會讓單向測試全綠）。本份活的驗證 scripts/verify-snap-compass-live.mjs 28/28：token 載入、偽元素真的算繪 44x44、圓點 5/5、圓點帶 44px 觸控區、DOM 裡 0 顆輪播按鈕、disabled 起點與終點對調、caption 位移隨 snap 改變（停第 1 張時 [0,136,136,136,136]、捲到第 3 張時 [136,0,136,136,136]）、降級導覽在支援時隱藏而連結仍在 DOM、0 條 console error。'
colors:
  # 🔴 這一層幾乎都不是原站的設計決策（92% 是 Open Props 預設）。
  #    收錄是為了還原度，不是因為它是識別度。見 tokens/colors.css 的逐項標註。
  #    capture 抓到的是 dark 那一套（headless Chrome 的系統偏好決定），
  #    所以這裡用 dark 的解析值以對得上 computed.json；bundle CSS 兩套都給。
  primary: "#91A7FF"
  secondary: "#343A40"
  tertiary: "#663399"
  neutral: "#CED4DA"
  background: "#212529"
  text: "#F1F3F5"
  ink: "#F1F3F5"
  surface: "#343A40"
  surfaceLift: "#3F464D"
  surfaceSink: "#1C2024"
  border: "#4A5157"
  borderStrong: "#868E96"
  onPrimary: "#1C2024"
  onSecondary: "#F1F3F5"
  heading: "#F8F9FA"
  muted: "#CED4DA"
  link: "#91A7FF"
  visited: "#91A7FF"
  focus: "#91A7FF"
  accent: "#91A7FF"
  accentStrong: "#663399"
  accentHover: "#FFFFFF"
  accentActive: "#663399"
  # 🔴 控件自己的色階 —— 這幾個才是本份真正重要的顏色，
  #    實測自 ::scroll-button() / ::scroll-marker 的 computed style。
  #    idle 底色實測是 rgba(0,0,0,0)（透明），只有 hover 才填滿。
  controlBg: "#343A40"
  controlBorder: "#4A5157"
  controlInk: "#F1F3F5"
  # :target-current 的圓點（「現在在第幾張」唯一的視覺表現）
  controlActive: "#91A7FF"
  highlight: "#91A7FF"
  highlightStrong: "#663399"
  headerBg: "#1C2024"
  footerBg: "#1C2024"
  divider: "#3F464D"
  success: "#94D82D"
  warning: "#FFA94D"
  error: "#F06595"
  # 🔴 disabled 的視覺值，但「什麼時候套用」不是作者決定的 ——
  #    UA 從 scrollWidth/scrollLeft 算出來（opacity .25 + cursor not-allowed）。
  disabled: "#4A5157"
typography:
  # 實測全站 58 處 font-family 只有一種堆疊（Open Props --font-sans），零 web font。
  # 🔴 900 字重是實測值；system-ui 多半沒有真正的 900，瀏覽器會合成 —— 照收不修。
  h1:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 24px
    fontWeight: 900
    lineHeight: 1.25
  h2:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 40px
    fontWeight: 900
    lineHeight: 1.25
  h3:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 20px
    fontWeight: 900
    lineHeight: 1.25
  p:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 17.6px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 17.6px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 17.6px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.0
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, Ubuntu, Cantarell, "Noto Sans", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
# extract 實測 radius base 8（信心 0.98）階 [0, 5, 16] ＋ hasPill。
# 🔴 pill 的 computed 值是 100000px（原站寫 var(--radius-round)），
#    控件全部是全圓 —— 那不是裝飾，是「44px 的圓形觸控目標」。
# ⚠️ 這裡寫 100000px 而不是 1e5px：design.md lint 不接受科學記號
#    （'1e5px' is not a valid dimension），而兩者是同一個值。
#    bundle CSS 裡保留 1e5px 的寫法（瀏覽器接受，實測 computed 100000px）。
rounded:
  none: 0px
  xs: 3px
  sm: 5px
  base: 8px
  lg: 12px
  xl: 16px
  card: 16px
  surface: 16px
  pill: 100000px
# extract 實測間距基數 4（信心 0.92，樣本 7）尺標 [4,8,16,24,45,64,135]。
# ⚠️ 45 與 135 不是尺標的一階：45 是 scroll-marker-group 的 44px 高度鄰值、
#    135 是卡片 figcaption 的 padding 合成值 —— 不假裝它們是間距階。
# 🔴 這組 4/8/16/24/32/48/64 對上 Open Props 的 --size-N（[繼承]）。
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 24px
  l: 32px
  xl: 48px
  2xl: 64px
components:
  button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 16px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.pill}"
    padding: 16px
    typography: "{typography.button}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: 16px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: 24px
  figure:
    backgroundColor: "{colors.surfaceSink}"
    textColor: "{colors.muted}"
    rounded: "{rounded.card}"
    padding: 0px
  alert:
    backgroundColor: "{colors.surfaceSink}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  input:
    backgroundColor: "{colors.surfaceSink}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 12px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.surface}"
    padding: 24px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Snap Compass

## Overview

拆解自 **[chrome.dev/carousel](https://api.example.com/carousel/horizontal/cards/)**
（Chrome 團隊的 CSS carousel 展示庫），擷取於 2026-10-05。
風格分類 `ua-generated-ui` —— **第 2 份（2/2）**。

bundle 在 `bundles/snap-compass/`，完整說明見該目錄的 `README.md`。

---

## 主張

> **「現在在第幾張」這件事，由每一張自己回答。**

```css
.sc-slide { container-type: scroll-state; }

@container not scroll-state(snapped: inline) {
  .sc-card figcaption { transform: translateY(100%); }
}
```

🔴 **每一張卡片各自是一個容器**，各自回答
「我現在是不是被吸附在位的那一張」。

沒有任何一段程式碼在算「現在是第幾張」——
**連那個概念都不存在**，只有五張卡片各自知道自己的狀態。

### 與第 1 份的分界

| | agent-reel（第 1 份） | 本份 |
|---|---|---|
| 問的對象 | **容器**：你黏住了沒 / 還能往哪捲 | **每一個項目**：我是不是當前那張 |
| 答案數量 | 一個容器一個答案 | **N 個項目 N 個答案**，隨捲動連續變化 |
| `scroll-state` 用法 | `stuck: top`、`scrollable: left` | **`snapped: inline`** |

實測逐字數對照：

| 機制 | agent-reel | 本份 |
|---|---|---|
| `scroll-button` | 48 | 19 |
| `::scroll-marker` | 9 | 11 |
| `target-current` | 16 | 2 |
| `anchor-name` | 17 | 1 |
| `interpolate-size` | 10 | **0** |
| `::details-content` | 19 | **0** |
| **`scroll-state(snapped)`** | **0** | **4** |

🔴 **第 1 份在多數機制上覆蓋更廣，本份不是「更完整的版本」。**
它值得收的唯一理由是最後那一列。

---

## 實測證據

全部來自 CDP 開真瀏覽器量 computed（G-121 / G-27）。

### 偽元素真的算繪出來

```
::scroll-button(right)  44x44  content="arrow_forward" / "Scroll Right"
::scroll-button(left)   44x44  content="arrow_back" / "Scroll Left"
::scroll-marker × 5     14x14  content="" / attr(data-label)
                               → Cyber Jumper / Jam Strut /
                                 Mechanical Love / Waiting Patiently /
                                 New Beginnings Are Beautiful
容器  scrollWidth=3549  clientWidth=1138
      scroll-marker-group=before links   scroll-snap-type=x mandatory
```

🔴 **DOM 裡一顆輪播按鈕都沒有。**

### `:disabled` 由 UA 算 —— 兩個方向都量到端點

```
起點        scrollLeft=251/2411    left: not-allowed/.25   right: pointer/1
逐步捲到底  scrollLeft=2161/2411   left: pointer/1         right: not-allowed/.25
```

⚠️ **第一次量錯了**：用 `el.scrollLeft = el.scrollWidth` 想跳到底，
被 `scroll-snap-type: x mandatory` 拉回 2144/2411 —— **沒有真的到底**。
🔴 只量那一次會以為機制不成立；只量起點那側的話
「left 永遠 disabled」也會通過。必須一步一步 `scrollBy`。

---

## 🔴 來源誠實度（G-7）

`scripts/_uc-openprops-2026-10-05.mjs`：

| | 數量 |
|---|---|
| 站上自訂屬性 | 602 |
| 🔴 Open Props 預設 | **555（92%）** |
| ✅ 第一方 | 47 |
| `@keyframes` | 25（🔴 借來 23 / ✅ 第一方 2） |

> 這個比例與被否決的 `valtown` 同型。
> **本份成立的理由是：識別度在機制層，而機制層實測 100% 第一方**
> —— 七個機制關鍵字在 Open Props 裡命中數全部是 **0**。

⚠️ `extract.mjs` 要求「21 組動畫務必寫進特徵 CSS」，**本份刻意不照做** ——
19 組是 Open Props 的。只收 `scale-in-and-out`（它掛在 `::scroll-marker` 上）。

---

## 這一份「不做」的事

- **`interpolate-size` / `::details-content` 的手風琴** ——
  原站 CSS **0 處**。那是第 1 份的題目，本份不補。
- **`scroll-state(stuck:)` 的黏頭** —— 原站沒有，不補。
- **Material Symbols 圖示字型** —— 實測 3,246,900 bytes 只為六個字符，
  且字型失敗時畫面會露出 `arrow_forward` 這串英文字。
  改用 Unicode 幾何箭頭，🔴 **把壞法移除而不是容忍**。
- **原站的 lorem ipsum 文案** —— 實測 4 處佔位文字。
  範例頁改用自己寫的中文內容，不搬佔位文字。
- **垂直與雙向輪播** —— 原站有 `/vertical/*` 與 `/bidi/*` 共 24 個內頁，
  本份只拆 `horizontal/cards` 這一種版型，
  但 `::scroll-button(up/down)` 的樣式照樣給（同一個機制的另一軸）。
- **色票當識別度** —— 92% 是 Open Props 預設，不那樣呈現。

---

## 踩過的雷（都寫進防線了）

### 🔴 巢狀 CSS 註解 —— 本份自己踩的，而且是靜默壞的

`tokens/fonts.css` 初版在長註解中間又開了一組註解來標字碼。
**CSS 註解不能巢狀**：內層的結束符號把外層一起關掉 ⇒

1. `--sc-icon-*` 整組讀不到
2. 後面那段「若你想要原站外觀」的 `@font-face` 範例
   與 `arrow_forward` 宣告**變成生效的 CSS**
3. 於是右鍵的 content 真的變成 `arrow_forward`，而字型沒載入
   —— **正是本份在反對的那個壞法**

⚠️ 當時 `check-bundles` 全綠、console 0 錯誤、截圖也有東西。
**只有 CDP 逐項量 computed 才抓到。**

→ 防線：`scripts/verify-no-nested-css-comments.mjs`（掃全庫 375 個 `.css`）

### 🔴 G-8：修到錯誤的來源

同一支防線掃出 `typeset-flow/tokens/fonts.css` 的同型 bug ——
註解裡寫了結尾是星號加斜線的 glob 路徑，
檔頭註解提早關閉、**5,713 字散文變成要被解析的 CSS**。
實測 7 個 `@font-face` 與 15 個 `--tf-*` 僥倖全存活
（解析器錯誤回復跳過散文），所以畫面看不出來 —— **但那是運氣不是設計**。
已一併修掉。

⚠️ 防線的判準也修正過一次：最初把「註解裡出現 open-marker」當失敗，
結果對 **5 份健康的 bundle 誤報**（它們只是在註解裡寫 URL 路徑如 `/browse/*`）。
🔴 open-marker 在註解內是無害的普通字元，
真正會壞的只有「註解被提早關掉」，而那唯一的可觀測後果是**散文變成生效的 CSS**。
→ 改成只以後者判定成敗，誤報 5 → 0。

---

## 特徵 CSS

🔴 **token 只給顏色與尺寸，識別度在這一區。**

本份的識別度有一半不在這裡，而在
「控件根本不是元素」（`::scroll-button` / `::scroll-marker`）——
那些偽元素沒有探針頁的槽位可以驗，所以 `verify.mjs` 看不到它們。
它們的實測在 `verify-snap-compass-live.mjs`（28/28）。

下面這一區是**可以套在一般元件上**的那一半，全部來自實測：

```css
/* 卡片陰影 —— 實測原站兩階（Open Props --shadow-2 / --shadow-5 的值）。
   ⚠️ 這是 [繼承] 不是 [第一方]，但它是 computed 量到的真實外觀，
      所以照收並標明來源。 */
[data-comp="card"],
[data-comp="figure"] {
  box-shadow: 0 3px 5px -2px rgb(3 4 7 / .13),
              0 7px 14px -5px rgb(3 4 7 / .15);
  border: 0 solid #F1F3F5;
}

[data-comp="panel"],
[data-comp="dialogue"] {
  box-shadow: 0 1px 2px -1px rgb(3 4 7 / .19);
  border: 1px solid #3F464D;
}

/* 🔴 控件的形狀語言：全圓 ＋ 44px ＋ 邊框而非填色。
   實測 ::scroll-button() 的 computed：
     width/height 44px、border 1px solid、border-radius 100000px、
     background-color rgba(0,0,0,0)（透明，只有 hover 才填滿）
   ⇒ 一般按鈕沿用同一套形狀，讓 UA 生成的控件與手寫的按鈕看起來同族。 */
[data-comp="button"],
[data-comp="button-primary"],
[data-comp="button-outline"] {
  border: 1px solid #4A5157;
  border-radius: 1e5px;
  min-height: 44px;
  transition: transform .3s cubic-bezier(.25, 0, .3, 1),
              background-color .3s cubic-bezier(.25, 0, .3, 1);
}

/* 小標籤實測 border 1px + radius 5px + padding 1px 3px */
[data-comp="input"] {
  border: 1px solid #4A5157;
  border-radius: 5px;
  box-shadow: none;
}

[data-comp="link"] {
  color: #91A7FF;
  text-decoration-thickness: 1px;
  text-underline-offset: 2px;
}

/* 🔴 原站唯一真正第一方的 keyframes（另一組 offscreen-inert 不涉視覺）。
   它掛在 ::scroll-marker 上，用 animation-timeline: view(x) 驅動 ——
   圓點進出視野時自己縮放，不需要任何 scroll 事件。
   ⚠️ 其餘 23 組（fade-in / scale-up / shake-x …）是 Open Props 預設，
      extract 要我「務必寫進特徵 CSS」，本份刻意不照做（G-7）。 */
@keyframes scale-in-and-out {
  0%, 100% { scale: .75; }
  50%      { scale: 1; }
}

@media (prefers-reduced-motion: reduce) {
  [data-comp="button"],
  [data-comp="button-primary"],
  [data-comp="button-outline"] { transition: none; }
}
```

---

## 驗證

| 腳本 | 結果 |
|---|---|
| `verify-snap-compass-live.mjs` | **28/28** —— 偽元素算繪、disabled 兩向對調、caption 隨 snap 升降、降級路徑、0 console error |
| `verify-snap-compass-assert.mjs` | **12/12** —— 植入七種違規各自 throw、還原後靜默 |
| `verify-no-nested-css-comments.mjs` | 全庫 375 個 `.css` 乾淨 |
| `check-bundles.mjs` | ✓ 元件 10 個 |
| `verify-fonts.mjs` | ✓ 零外部字型請求 |
| `audit-render.mjs` | ✓ 四種主題組合全部 `dirty: none` / `lowContrast: none` |
