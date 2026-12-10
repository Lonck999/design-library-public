---
version: alpha
name: Amend Line
themeReinterpretation: false
description: '刪除線是語意（第 2 份）：一對線說「這段文字正在被修訂」—— 刪除穿過字（del，#AA0000）、加入在字下（ins，#006100）。修訂的狀態（已套用的編輯／candidate／proposed）只寫在包住整個修訂的區塊上（[data-amend-status]），同一個屬性決定線的樣式（solid·dashed／dotted／double）與念出來的字（[candidate deletion start]）；意思由 ::before／::after 從 token 生成，看不見但進無障礙樹；切成單一版本（Show Current／Show Future）時，拿掉的一邊消失、留下的一邊變回普通文字。原站 W3C WebRTC Recommendation：459 個 del／ins，狀態樣式寫在「祖先是 .correction」上，而標記框是內容的兄弟 ⇒ 0 個套到；del／ins 的無障礙名稱是空字串；單一檢視時留下的一邊仍是綠字虛底線；34 組檢視切換沒有群組名稱。'
colors:
  primary: "#005A9C"
  secondary: "#034575"
  tertiary: "#330099"
  neutral: "#F7F8F9"
  background: "#FFFFFF"
  surface: "#F5F0FF"
  text: "#000000"
  ink: "#000000"
  heading: "#005A9C"
  muted: "#707070"
  line: "#C0C0C0"
  focus: "#034575"
  action: "#FFFFFF"
  onAction: "#707070"
  link: "#034575"
  page: "#EEEEEE"
  deleted: "#AA0000"
  inserted: "#006100"
  amendHeading: "#220066"
  noteBg: "#E9FBE9"
  noteBorder: "#52E052"
  exampleBg: "#FCFAEE"
  issueBg: "#FBE9E9"
  definitionBg: "#DDEEFF"
typography:
  h1:
    fontFamily: 'sans-serif'
    fontSize: 35.2px
    fontWeight: 700
    lineHeight: 42.24px
  h2:
    fontFamily: 'sans-serif'
    fontSize: 22.4px
    fontWeight: 400
    lineHeight: 26.88px
  h3:
    fontFamily: 'sans-serif'
    fontSize: 19.2px
    fontWeight: 400
    lineHeight: 23.04px
  body:
    fontFamily: 'sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  code:
    fontFamily: 'Menlo, Consolas, "DejaVu Sans Mono", Monaco, monospace'
    fontSize: 14.4px
    fontWeight: 400
    lineHeight: 21.6px
spacing:
  xs: 4.8px
  sm: 8px
  md: 16px
  lg: 24px
rounded:
  none: 0px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.none}"
    padding: 2.4px 7.2px 48px 7.2px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 8px
  note:
    backgroundColor: "{colors.noteBg}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 8px 32px
---

# Amend Line

> **一對線說一件事：這段文字正在被修訂。** 刪除的線穿過字、加入的線在字下；修訂走到哪一步（已套用、candidate、proposed）只寫在包住整個修訂的區塊上，線的樣式和念出來的字都從那裡來。只看單一版本時，線就消失 —— 那時它是條文，不是修訂。

拆解自 [www.w3.org/TR/webrtc/](https://www.w3.org/TR/webrtc/)（W3C Recommendation「WebRTC: Real-Time Communication in Browsers」，含 candidate amendments 的版本），擷取 2026-12-07（淺色；`<meta name="color-scheme" content="light">`，`theme-modes.json` dualTheme false —— W3C 的 dark.css 有 `--del-text: #f44` 等深色值，但這一頁沒載入它）。風格分類 `strike-voided` —— **第 2 份（滿額 2/2）**。capture slug `webrtc-amend`，bundle `bundles/amend-line/`。

## 為什麼是它（補 void-mark 的空洞）

`void-mark`（12-06，Shopify Dawn）的刪除線有兩種意思：被取代的舊值、不能成交的選項 —— 都是**一個值作廢**，線永遠在，意思由人手寫一段看不見的文字。BACKLOG 12-06「第 2 份」表第一列：**文件編修的作廢 `<del>`／`<ins>` 成對**，因為「被刪除」是第三種意思，而且有一個對偶（加入）。

| | void-mark | amend-line |
|---|---|---|
| 線的意思 | 這個值／選項不成立 | 這段文字正在被修訂 |
| 有沒有對偶 | 沒有（只有刪除線）| **有**：刪除（穿過）／加入（底下）|
| 第二個維度 | 透明度（作廢種類） | **線樣式＝狀態**（編輯 solid·dashed／candidate dotted／proposed double）|
| 意思寫成文字 | 人手寫 `.vm-vh` span | **CSS 從 token 生成**（::before／::after）—— 原站 459 個是 htmldiff 機器產生，不可能逐一手寫 |
| 線會不會消失 | 不會 | **會**：單一檢視時留下的一邊變回普通文字 |

選站：`curl` 文字層掃 9 個 W3C TR 頁（webrtc、payment-request、IndexedDB、webauthn-2、json-ld11、WCAG22、css-color-4、Process 2023、base.css）—— 只有 webrtc 有 `<del` 191、`<ins` 268、`class="candidate correction"` 25、`candidate addition` 16，其他 0。G-78：抓的當下（2026-12-07）頁面就是這個樣子（`_wa-orig` 真瀏覽器 459 個全部可見）。

## 原站實測

### 真瀏覽器（`scripts/_wa-orig-2026-12-07.mjs` → `captures/webrtc-amend/_wa-orig-2026-12-07.json`，1280×900，淺色）

| 項目 | 量到 |
|---|---|
| del | 191 個，全部 `#AA0000`、`line-through solid`、底透明、線寬 `auto` |
| ins | 268 個，全部 `#006100`、`underline dashed`、底透明 |
| 樣式表誰贏 | `webrtc.css` 的 `ins { background: green; color: white; text-decoration: none }`／`del { background: maroon; color: white }` **先載入、同權重，被 base.css 蓋掉** —— 459 個沒有一個是綠底白字 |
| 狀態樣式 | base.css `.correction del, del[cite] { dotted }`、`.proposed … { double }`；**有 `.correction`／`.addition`／`.amendment` 祖先的 del 0 個、帶 `cite` 的 0 個** ⇒ 全文件 41 個 candidate amendment，記號一律長成編輯修訂 |
| 結構 | `li > div.candidate.correction`（標記框）→ `fieldset.diff-ui` → 內容（`li.diff-rm` 或 `ins`）：標記框是內容的**兄弟的前一個** |
| 標記框 | `#F5F0FF` 底、1px／8px（左）`#330099` 框、padding 8px、margin 16px 0；「Candidate Correction 5:」`#220066`、padding-right 16px |
| 檢視切換 | 34 組（modify 16／append 18）radio：Show Current and Future／Show Current／Show Future；瀏覽器預設 fieldset（2px groove #EFEFEF）；**沒有 legend、沒有 aria-label** ⇒ 34 組群組名都是空的，選項字一模一樣 |
| 切換行為（diff.js）| modify：del／ins 逐一設 `hidden`；current ⇒ ins 0／del 1、future ⇒ del 0／ins 1；**future 時留下的 ins 仍是 `rgb(0,97,0) underline dashed`** |
| 無障礙樹 | del role `deletion`、ins role `insertion`，name 都是 `""`；整段新增的 `li` 有 `aria-label="Addition from Candidate Correction 5"`（52 個）—— 行內的修訂沒有任何文字 |
| forced-colors | del 176／ins 252 字色 `rgb(0,0,0)`、在連結裡的 15／16 是 `rgb(0,0,159)`；線（穿過／虛底線）保留 |
| 其他刪除線 | `.issue.closed span.issue-number { line-through }`（關閉的 issue 編號 —— 第四種意思，本頁沒有實例，不收）|

base.css 其實為「單一檢視」預留了 `ins:not([hidden]).diff-inactive { all: unset }`，但 webrtc 的 diff.js 沒用它。

### 樣式表文字（`captures/webrtc-amend/styles.css`）

```text
/* base.css（W3C TR 2021）*/
:root { --del-text: #AA0000; --del-bg: transparent; --ins-text: #006100; --ins-bg: transparent; … }
del { color: var(--del-text); background: var(--del-bg); text-decoration: line-through; }
ins { color: var(--ins-text); background: var(--ins-bg); text-decoration: underline dashed; }
ins:not(#dontusethisid) *, del:not(#dontusethisid) * { color: inherit; }
.amendment ins, .correction ins, .addition ins, ins[cite] { text-decoration-style: dotted; }
.amendment.proposed ins, … ins[cite].proposed { text-decoration-style: double; }
```

## 本份改了什麼

| | 原站 | amend-line |
|---|---|---|
| 狀態寫在哪 | 祖先選擇器，但標記框是兄弟 ⇒ 0/459 套到 | 包住標頭＋切換＋內容的 `.al-amend[data-amend-status]`；記號從祖先繼承 `--al-del-style`／`--al-ins-style`／`--al-status-word` |
| 念出來的字 | 沒有（name 空字串）| `::before`／`::after` 的 `content` 由 token 組：`[candidate deletion start]`…`[candidate deletion end]`；看不見（absolute、1px、`clip-path: inset(50%)`），進無障礙樹 |
| 狀態字在哪組 | — | **讀取端**（記號的 content 裡 `var(--al-status-word)`）—— 在 `:root` 組好會讓狀態字永遠是空的（負向控制 `root-word`）|
| 單一檢視 | 留下的一邊仍是綠字虛底線 | 留下的一邊變回普通文字：無線、色＝父層、不念 deletion／insertion、裡面的連結變回連結 |
| JS | 逐一設 del／ins 的 `hidden` | 只寫區塊的 `data-amend-view`；不碰記號（主張 D2：切換 9 次記號屬性變動 0）|
| 檢視切換的群組名 | 無 | `aria-labelledby` 指向標記（「Candidate Correction 3:」）|
| 記號裡的連結 | 連結底線與 ins 虛底線疊在同一處 | 底線讓給記號、連結改 1px 框線（原站 `a.internalDFN` 本來就用 border-bottom）|
| 線寬 | `auto` | `--al-mark-line: max(1px, .0625em)` |
| 隱藏文字的包含塊 | — | `del, ins { position: relative }` ＋ 捲動框 `position: relative`（G-234③：absolute 的隱藏文字會逃出捲動框撐寬整頁）|
| proposed | 規則有，本頁 0 個 | 示範頁 §4 一個（double）＋ 標頭上下框 .25em（base.css `.proposed { border-block-width: .25em }`）|

## 特徵 CSS（探針槽位）

`.btn` 是原站唯一的按鈕「← Collapse Sidebar」（`#toc-nav` 的收合鈕：白底、#707070 字、24px、右上角 1.33em 圓角、`box-shadow: 0 0 2px #707070`，hover 變黑）；`.panel` 是目錄側欄（#F7F8F9、**唯一的 inset 陰影** `-.1em 0 .25em rgba(0,0,0,.1) inset`）；`.card` 是修訂標頭（#F5F0FF、1px／8px #330099）；`.dialogue` 是定義彈出面板（`.dfn-panel`，interactive.json：#F7F8F9、2px 圓角、兩層陰影）；`.input` 是檢視切換 fieldset（瀏覽器預設 groove）；`.figure` 是 candidate 刪除（dotted line-through）；`.link` 是文件連結（#034575、#707070 底線、hover 灰底）。body 的背景圖層：原站是 W3C「REC」直式標誌（`url(…/logos/REC.svg)` 固定左上）—— W3C 商標不收，本份換成自畫的「AMENDED」直式條（data URI SVG）。

```css
body { background: #FFFFFF url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='26' height='140'%3E%3Crect width='26' height='140' fill='%23005A9C'/%3E%3C/svg%3E") no-repeat top left fixed; }
.btn, [data-comp="button"] { padding: 2.4px 7.2px 48px; border: 0; border-radius: 0 31.92px 0 0; background-color: #FFFFFF; color: #707070; font-family: sans-serif; font-size: 24px; box-shadow: 0 0 2px #707070; }
.btn:hover, [data-comp="button"]:hover { color: #000000; box-shadow: 0 0 2px #000000; }
.panel, [data-comp="panel"] { padding: 0 16px 16px 42px; background-color: #F7F8F9; color: #000000; box-shadow: -1.6px 0 4px rgba(0, 0, 0, .1) inset; }
.card, [data-comp="card"] { padding: 8px; border: 1px solid #330099; border-left-width: 8px; border-radius: 0; background-color: #F5F0FF; color: #000000; }
.dialogue, [data-comp="dialogue"] { padding: 6.5px 9.75px; border-radius: 2px; background-color: #F7F8F9; color: #000000; box-shadow: 0 13px 39px -5.2px rgba(0, 0, 0, .1), 0 0 1px 1px rgba(0, 0, 0, .1); }
.input, [data-comp="input"] { padding: 5.6px 12px 10px; border: 2px groove #EFEFEF; border-radius: 0; background-color: transparent; color: #000000; font-size: 16px; }
.figure, [data-comp="figure"] { color: #AA0000; background: transparent; text-decoration-line: line-through; text-decoration-style: dotted; text-decoration-thickness: max(1px, .0625em); }
.link, [data-comp="link"] { color: #034575; text-decoration-line: underline; text-decoration-color: #707070; }
.link:hover, [data-comp="link"]:hover { background: rgba(191, 191, 191, .25); }
.link:focus-visible, [data-comp="link"]:focus-visible { outline: 2px solid #034575; outline-offset: 2px; }
```

## 六條紅線

1. **記號只在 `tokens/amend.css`**：全 bundle 只有它宣告 line-through；`components/` 不選 del／ins、不讀 `--al-del-`／`--al-ins-` token；HTML 0 處 inline；JS 不碰記號（主張 A1～A4、D2）
2. **狀態寫在包住內容的區塊上**：`data-amend-status` 不准放在標頭或任何「內容的兄弟」上（負向控制 `sibling-status`、`css-status-on-head`）；執行期改區塊的狀態，記號立刻跟著變（E1）
3. **念的字在讀取端組**：`content` 裡直接 `var(--al-status-word)`，不准先在 `:root` 組成一條字串（`root-word`）
4. **單一檢視＝普通文字**：留下的一邊沒有線、沒有色、不念 kind（D1、`no-plain`）
5. **隱藏文字有包含塊**：記號 `position: relative`；放進 `overflow` 容器時容器也要 relative（R1、`no-contain`）
6. **高對比模式什麼都不用加**：線由記號用強制後的字色畫（P2：0 個彩色像素、線還在）；不准 `forced-color-adjust: none`（`fc-keep-red`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<div class="al-amend" data-amend-status="candidate">` 包住標頭、切換、內容 | 標頭 `<div class="candidate correction">` 放在內容前面當兄弟，再寫 `.correction del { dotted }` |
| 機器產生的 diff 直接輸出 `<del>`／`<ins>`，意思由 CSS 生成 | 每個記號旁手寫一段隱藏文字（459 個寫不完，也會漏）|
| 切換只寫 `data-amend-view` | JS 逐一設 `ins.hidden`／改 style |
| 新狀態（例：rejected）＝在 amend.css 加一個 `[data-amend-status="rejected"]` 設三個 token | 在元件裡寫 `.al-x del { text-decoration-style: wavy }` |
| 修訂裡的連結讓出底線 | 連結底線與 ins 虛底線疊在一起 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 1 個（<5）、原始碼線索 0 | 規格文件本來就只有一顆按鈕（目錄收合）；互動控制是 34 組 radio（`_wa-orig` C）—— 數量吻合，不是擷取漏掉 | 按鈕收為 `.al-toc-toggle`；radio 另量 |
| 第三方 | `draft.json` 無 mkto／geo-／onetrust／truste_／intercom；頁面無 cookie banner、無聊天 | 乾淨 |
| draft「pop 動畫」| ReSpec 的 `.respec-offending-element:target`（編輯工具標錯用）| 不收（不是本分類的維度）|
| draft「body 有背景圖層」| W3C REC 直式標誌 | 換成自畫條（商標不收），特徵 CSS 保留 body 背景圖層 |
| draft「存在全圓角（pill）」| 來源是目錄收合鈕的 `0 31.92px 0 0` 單角圓角，不是 pill | rounded 只收 none；單角圓角寫在 `.al-toc-toggle` |
| draft 間距基數 8（信心 0.63）| base.css 用 em 尺標（.3em／.5em／1em／1.5em）| spacing 只收尺標上的值，不寫基數 |
| draft 字型 sans-serif | 原站沒有 @font-face | 零載入（`.no-webfonts`）|
| probe-interactive 只抓到 dfn 面板，沒點 34 組 radio | 它找的是 haspopup／tab／hover 觸發 | 檢視切換的行為由 `_wa-orig` D 量（真的點 radio、數 hidden）|
