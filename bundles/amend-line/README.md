# Amend Line

> 一對線說一件事：**這段文字正在被修訂**。刪除穿過字、加入在字下；修訂走到哪一步只寫在包住它的區塊上，線的樣式和念出來的字都從那裡來。只看單一版本時，線就消失。

拆解自 [www.w3.org/TR/webrtc/](https://www.w3.org/TR/webrtc/)（W3C Recommendation「WebRTC: Real-Time Communication in Browsers」，含 candidate amendments，擷取 2026-12-07，淺色）。風格分類 **`strike-voided`** —— **第 2 份（滿額 2/2）**，補 [`void-mark`](../void-mark/README.md) 的空洞：那份的線是「一個值作廢」、永遠在、意思由人手寫；這份的線是「一段文字被修訂」、成對、狀態分級、比較時才在、意思由 CSS 生成。capture／system slug `webrtc-amend`，設計說明在 `systems/webrtc-amend/DESIGN.md`。

## 一個屬性、兩件事

```css
/* tokens/amend.css —— 全 bundle 唯一宣告記號的地方（不進 layer）*/
:root { --al-del-style: solid; --al-ins-style: dashed; --al-status-word: ""; }
[data-amend-status="candidate"] { --al-del-style: dotted; --al-ins-style: dotted; --al-status-word: "candidate "; }
[data-amend-status="proposed"]  { --al-del-style: double; --al-ins-style: double; --al-status-word: "proposed "; }

del { color: var(--al-del-ink); text-decoration-line: line-through; text-decoration-style: var(--al-del-style); }
ins { color: var(--al-ins-ink); text-decoration-line: underline;    text-decoration-style: var(--al-ins-style); }
del::before { content: " " var(--al-say-open) var(--al-status-word) "deletion start" var(--al-say-close) " "; }   /* 看不見、進無障礙樹 */

[data-amend-view="current"] ins, [data-amend-view="future"] del { display: none; }
[data-amend-view="current"] del, [data-amend-view="future"] ins { color: inherit; text-decoration-line: none; }   /* 變回條文 */
```

```html
<div class="al-amend" data-amend-status="candidate">          <!-- 狀態寫在包住「標頭＋切換＋內容」的區塊上 -->
  <div class="al-box al-amend__head"><span class="al-amend__marker" id="cc-3-mk">Candidate Correction 3:</span> …</div>
  <fieldset class="al-views" aria-labelledby="cc-3-mk">      <!-- 群組名＝修訂編號 -->
    <label><input type="radio" name="view-cc-3" value="both" checked> Show Current and Future</label> …
  </fieldset>
  <div class="al-amend__body"><p>… <del>set size to 1</del><ins>throw a RangeError</ins> …</p></div>
</div>
```

| 狀態 | 刪除 | 加入 | 念成 | 原站 |
|---|---|---|---|---|
| 已套用的編輯（無屬性）| solid 穿過 | dashed 底下 | [deletion start]… | 459 個全長這樣 |
| candidate | dotted | dotted | [candidate deletion start]… | 規則有（`.correction del`），因結構 0 個套到 |
| proposed | double | double | [proposed deletion start]… | 規則有，本頁 0 個 |

⚠ **狀態不准寫在標頭上**：原站的 `.candidate.correction` 標記框是內容的兄弟，`.correction del { dotted }` 一個都沒套到（負向控制 `sibling-status`、`css-status-on-head`）。
⚠ **念的字不在根上組好**：`:root { --al-del-open-text: "[" var(--al-status-word) "deletion start]" }` 會在根上把狀態字解析成空字串（`root-word`）。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 單一入口（`@layer tokens, components`；amend.css 不分層）|
| `tokens/spec.css` | W3C TR base.css 的色、字、尺寸（逐字）|
| `tokens/amend.css` | ★ 修訂記號：唯一的 line-through、狀態 token、生成的隱藏文字、單一檢視、記號裡的連結 |
| `components/spec.css` | 版面、目錄側欄＋收合鈕、標題、連結、note／issue／example、修訂標頭、檢視切換、規則表（0 處 line-through、0 處選 del／ins）|
| `components/components.bundle.js` | 只寫 `data-amend-view` 與目錄的 `data-collapsed`／`aria-expanded`；不碰記號 |
| `examples/ui-kit.html` | 示範頁：§2 candidate correction（行內成對）、§3 candidate addition（整段 ins）、§4 proposed、§5 編輯修訂、§6 規則表（記號在最右兩欄）|
| `assets/preview-ui-kit.png`、`preview-amend.png`、`preview-single-view.png`、`preview-forced-colors.png`、`preview-phone-390.png` | 1280 整頁、§2 比較檢視、§2 Show Current＋§4 Show Future、高對比、390 整頁 |
| `.no-webfonts` | 原站沒有 web font（sans-serif／Menlo 堆疊）|

## 驗證

- 主張 `node scripts/_al-claims-2026-12-07.mjs` **22/22**：原始碼（line-through 只在 amend.css、元件 0 處選 del／ins、JS 不碰記號、HTML 0 inline）；17 個記號（del 8／ins 9，**集合＝DOM 的 del／ins**，狀態＝最近的 `[data-amend-status]` 祖先，三種狀態數也跟設計常數比）位置、色（原站 #AA0000／#006100）、線樣式（原站 base.css 四條的常數，不讀 amend.css）、線寬；生成文字的內容與看不見；**無障礙樹**每個記號 role＝deletion／insertion 且子孫文字含「[狀態 kind start]…end」；檢視切換群組名含修訂編號 3/3；三區 × 三檢視：拿掉的一邊不見、留下的變回普通文字（含連結）、別區不受影響；切換期間記號屬性變動 0；執行期改區塊狀態 ⇒ 記號跟著變；根上改線寬 token 全部跟著；像素（有線／去線相減：del 線在字身中段、ins 在底下）；390 寬不溢出（跟 390 比）；forced-colors 線位置與樣式保留、**像素 0 個彩色點且線還在**
- 負向控制 `node scripts/_al-negctl-2026-12-07.mjs` **12/12**（scratch 副本、repo 受測檔 md5 前後相同、含 1 個對照組；實際紅＝預期紅，沒有多出來的）：`comp-strike`、`sibling-status`、`css-status-on-head`、`root-word`、`no-plain`、`js-hidden`（原站 diff.js 的做法）、`no-contain`、`link-underline`、`fc-keep-red`、`thick-fixed`、`no-group-name`、`control-note-pad`
- 過程中修掉的（G-226：先印原始值再判是主張錯還是 bundle 錯）：B8 門檻 1 是沒數夾具（實際 2 個連結在記號裡）—— 主張錯；`no-contain` 第一輪全綠 —— 記號原本在表格中間兩欄，390 寬時沒超出 390，植入「走不到」⇒ 夾具改成記號在最右兩欄；`fc-no-color` 植入紅 F1 —— F1 比的是 computed 線色，量像素兩種寫法畫出來一樣 ⇒ 那條 CanvasText 規則是冗餘的，刪掉、F1 改量位置與樣式、另加 P2 量像素；**P1 第一輪「通過」是在亂碼上通過的**：從 `_vm-claims` 抄的 PNG 解碼器寫死 RGBA，Chrome 截圖是 RGB（G-235）
- `verify.mjs`：色彩 2/2、主色 2/2、排版 5/5、圓角通過、特徵 CSS 5/5
- `verify-fonts` 全過（零載入）；`check-bundles` 通過；`audit-render` 低對比 0、dirty none（示範句原本含「undefined」字樣被當成髒資料，改字）；`design.md lint` 0 errors（15 warnings：未被元件引用的色角色）
- `verify-forced-colors`：按鈕 1/1、焦點 8/8 —— 第一輪按鈕 0/1：目錄收合鈕照原站只靠 box-shadow 當邊界，forced-colors 下消失 ⇒ 補 `border: 1px solid ButtonText`

## 原站沒有、本份加的

- 狀態寫在包住內容的區塊上（原站寫在兄弟上，0/459 套到）
- 生成的隱藏文字（原站 del／ins name 是空字串）
- 單一檢視變回普通文字（原站 base.css 有 `.diff-inactive { all: unset }` 卻沒被用）
- 檢視切換的群組名（原站 34 組都沒有）
- 記號裡的連結讓出底線（原站疊在同一處）
- 線寬 token；目錄收合鈕的 forced-colors 框
- body 背景：原站是 W3C REC 直式標誌（商標），換成自畫「AMENDED」條

## 已知限制

- 生成文字是英文（跟示範頁 `lang="en"`）；換語言要改 amend.css 裡的 kind 字（"deletion start"…）—— 目前寫死在 content，沒做成 token
- 讀屏軟體實際念不念 `::before` 的內容沒測；本份量的是 Chrome 無障礙樹（主張 C1）
- `ins` 包整段區塊（§3）時，虛底線畫在每一行字下；原站同
- body 背景直條是 `fixed` 在視窗左上 —— 1280 寬時被固定的目錄側欄（不透明 #F7F8F9）蓋住、看不到；原站的 REC 標誌在 viewport.png 是看得到的（側欄怎麼讓出那一條沒查）。390 寬時看圖第二意見說「左上角有一道被左緣切掉的直書標籤殘影」，沒逐點量
- 「關閉的 issue 編號」（`.issue.closed .issue-number { line-through }`）是第四種意思，原站本頁沒有實例，不收
