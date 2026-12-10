# Tucked Label

> **圖示按鈕的名字永遠寫在按鈕裡：`<span 圖示></span><span>主選單</span>`。「只剩圖示」是父層的修飾類 `.tl-btn--icon-only`，由結構選擇器 `> span + span` 把第二個 span 收進 1px —— 拿掉修飾類，同一份 markup 就是有字的按鈕。名字只有一個來源（內容），不另寫 aria-label；title 只是描述。隱藏的宣告全 bundle 只有一份。**

拆解自 Wikipedia [Typography](https://en.wikipedia.org/wiki/Typography)（Vector 2022 ＋ Codex），擷取 2026-11-22。
風格分類 `visually-hidden` —— **第 2 份**（滿額 2/2）。capture slug `wiki-hidden`，DESIGN.md 在 `systems/wiki-hidden/`。

## 跟第 1 份（`unseen-cue`，GOV.UK）的分工

| | unseen-cue | **tucked-label（本份）** |
|---|---|---|
| 藏字的方式 | 一支工具類 `.uc-vh` 掛在要藏的元素上 | 要藏的元素**不掛 class**，由它在元件裡的位置決定（圖示按鈕的第二個 span）|
| 隱藏的字補什麼 | 連結的上下文尾巴、地標標題、搜尋標籤、live region | 🔴 **圖示按鈕的名字**（第 1 份沒有 icon-only 按鈕）、引用回連的說明 |
| 寫法 | absolute＋1px＋clip＋clip-path＋nowrap，全 `!important`，前後補空白 | 原站 Codex mixin：clip `rect(1px…)`、margin -1px、只有 position `!important`，沒有 clip-path／nowrap |
| skip link 還原 | 整條焦點黃，1280×40 | 一顆普通連結（inline、#36C、底線、2px 外框），在文件流裡推開頁首 |

## 原站實測（`node scripts/_wh-orig-2026-11-22.mjs` → `captures/wiki-hidden/_wh-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 隱藏元素 computed | 19 個、**3 種簽名** —— 同一個 Less mixin 被 Codex／Vector／Cite 三份樣式表各自展開，cite 那份多了 `top:-99999px` |
| 拿掉 `--icon-only` | 6 顆按鈕全部長回字（22→158、22→199、32→142…），markup 不動 |
| 名稱來源 | 目錄展開鈕 `<button>`：contents（＝隱藏 span）；下拉假按鈕：opacity 0 的 checkbox 的 `aria-label`，旁邊 `aria-hidden` 的 label 裡再放一份同字的隱藏 span（8 顆）|
| Save | 名稱「Save」（contents）、title「Add this page to your saved items」 |
| skip link | 1×1 → 聚焦 122×22 static／inline、頁首 0→22；只 `:active` 仍 1×1；點下後焦點留在 body |
| 寬度 | 800 寬可見 icon-only 11 顆、1280／1680 寬 8 顆（斷點 1120：搜尋框與側欄目錄收成圖示按鈕）|

## 機制（原站 → 本份）

| 原站 | 本份 | 主張 |
|---|---|---|
| `.cdx-button.cdx-button--icon-only span + span { mixin }` | `.tl-btn--icon-only > span + span`（同一條規則）| T1 T3 |
| `.mw-jump-link:not(:focus) { mixin }` | `.tl-skip:not(:focus):not(:active)`（同一條規則；加 `:active`）| T6 T8 |
| `.cite-accessibility-label { mixin＋top:-99999px }` | `.tl-backlink > .tl-backlink__label`（同一條規則，不再離屏）| T1 T7 T11 |
| 下拉：checkbox `aria-label`＋隱藏 span 兩份 | `IconButton` 只產隱藏 span；收 `aria-label` 直接 throw | T2 T14 |
| 目錄展開鈕名稱固定，`aria-expanded` 切換、收合轉 -90° | `Toc()` 由章節名產生「切換「X」子章節」，`wire()` 只改 `aria-expanded` | T4 |
| quiet 按鈕：透明底、1px 透明框、hover #EAECF0、按下 #DADDE3、聚焦藍框＋內陰影 | `.tl-btn`（透明框在 forced-colors 下變成看得到的按鈕邊界）| T10 |
| 圖示：mask＋`background-color: currentColor` | 同；forced-colors 下改 `ButtonText`（不然被系統蓋成 Canvas 消失）| T10 |
| 頁面工具列 `box-shadow: 0 1px #C8CCD1` | `.tl-pagebar` | verify 特徵 CSS |

## 為什麼每一行都在（負向控制 20/20：`_tl-negctl-2026-11-22.sh`）

| 那一行 | 拿掉／改掉之後 | 植入 → 紅 |
|---|---|---|
| 一串選擇器共用一份宣告 | 引用回連另抄一份 ⇒ clip 來源變兩條規則 | secondcopy → T1 |
| `user-select: none` | 選取時會把隱藏字帶走（＋T1 簽名不符）| selectdel → T7 |
| `position: absolute !important` | 元件規則 `.tl-header .tl-btn > span { position: relative }` 就把標籤撐開 | importdel → T16 |
| `:not(:active)` | 只按下沒聚焦時 skip link 縮回 1px | activedel → T8 |
| `iconOnly` 預設 true | 圖示按鈕全部變成有字的 | iconlabelon → T14 |
| 不收 aria-label | 名字變兩個來源 | arialabel → T2 |
| 名字來自內容 | 標籤 `aria-hidden` ⇒ 名稱退到 title | titlename → T5 |
| 名字不隨狀態改 | 點一下變「收合」 | labelflip → T4 |
| 收合時子目錄 `display:none`／轉 -90° | 收合了還看得到／箭頭不動 | collapsedel／rotatedel → T4 |
| label 必填 | 沒名字的按鈕照產 | needdel → T14 |
| skip link 還原成 static 連結＋外框 | 浮出／沒外框 | skipfloat／skipoutline → T6 |
| forced-colors 圖示 `ButtonText` | 圖示被蓋成 Canvas | forcedicon → T10 |
| 1px 透明框 | forced-colors 下按鈕沒有邊界 | borderdel → T10 |
| 隱藏寫法只在那一條規則 | 元件 CSS 出現 `left:-9999px` | offscreen → T11 |
| — | 看得到的字被縮成 1px | tinytext → T12 |
| 斷點 1120 | 改 900 ⇒ 1000 寬時仍是寬版 | bpmove → T13 |
| 例頁 X 光只在 `.kit-xray` | 外漏到主體 | xrayleak → T15 |

## 跟原站不一樣的地方

1. **三份宣告併成一份**（原站 3 種簽名 → 本份 1 種）；引用回連的說明不再 `top:-99999px` 推出畫面
2. skip link 加 `:not(:active)`（原站只有 `:not(:focus)`，實測只按下時仍 1×1）
3. 下拉不用「透明 checkbox＋aria-label＋aria-hidden 的 label」那套，改成真的 `<button aria-expanded>`（跟原站目錄展開鈕同一種寫法）
4. 單一回連：原站是 `<a aria-label="Jump up">↑</a>`；本份跟多重回連一樣用隱藏的「跳回引用處：」，控制項不帶 aria-label
5. 圖示是自己畫的簡單 SVG（不是 Codex icons 檔）；中文例頁內容
6. 只做淺色。原站有 night 主題（`html.skin-theme-clientpref-night`／`-os`），預設 day，probe-theme 報單一主題，沒做
7. 例頁加了「拿掉修飾類」對照區與「X 光」區（`.kit-xray`，例頁專用）

## 沒做／沒量的

- 原站 mixin 沒有 `white-space: nowrap`：按鈕裡的標籤靠按鈕繼承 nowrap，但引用的「跳回引用處：」在 1px 盒裡會斷行 —— 對讀屏器有沒有影響，本機沒有讀屏器，沒量
- 沒有 `clip-path`（只有舊的 `clip`，已 deprecated 但 Chrome 仍生效，T1 量 computed clip）；其他瀏覽器沒量
- 原站點 skip link 後焦點留在 body（目標沒 tabindex）—— 本份照原站不加 tabindex，T9 量的是「再按一次 Tab 落在內容裡」，沒量讀屏器的閱讀游標
- Chrome 無障礙名稱的空白處理（KNOWN-ISSUES 11-21 WATCH）本份沒有前後補空白，名稱比對都是整段字
- 搜尋框 input 用 `aria-label`（原站同），不在「控制項只有一個名字來源」的範圍
- 預覽圖 Claude 看過一次（2026-11-22）：無破版；「拿掉修飾類」最右一組與 X 光區右上角偏擠，沒改

## 怎麼驗

```bash
node scripts/_tl-kit-2026-11-22.mjs                        # 例頁元件由 components.bundle.js 產
node scripts/_tl-claims-2026-11-22.mjs                     # 主張 16/16
python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/tucked-label --watch scripts -- bash scripts/_tl-negctl-2026-11-22.sh   # 負向控制 20/20
node scripts/verify.mjs wiki-hidden && node scripts/audit-render.mjs tucked-label && node scripts/verify-forced-colors.mjs tucked-label
```
