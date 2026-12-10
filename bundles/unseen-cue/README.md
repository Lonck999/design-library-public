# Unseen Cue

> **看不見但念得到的字只有一種寫法：`.uc-vh`（absolute＋1px＋clip＋clip-path＋nowrap＋user-select:none，全部 `!important`，前後補空白）；可聚焦的用 `.uc-vh-focusable`，聚焦或按下時還原 —— 還原出來的樣子就是焦點色（skip link 整條黃底）。隱藏的字只補「看得到的人從版面就懂、聽的人聽不到」的那一段。**

拆解自 GOV.UK Design System 文件站 [styles/layout](https://api.example.com/styles/layout/)（govuk-frontend 6.6.0），擷取 2026-11-21。
風格分類 `visually-hidden` —— **第 1 份**（新分類）。capture slug `govuk-hidden`，DESIGN.md 在 `systems/govuk-hidden/`。

## 這個分類在問什麼

| 分類 | 問的是 |
|---|---|
| `part-exposed`／`cascade-layered` | 樣式的邊界（誰改得到誰）|
| `presence-driven` | 留白與裝飾跟著內容有無出現（`:empty`、`:has()`）|
| **`visually-hidden`（本份）** | 🔴 元素**在，但只給聽的人**：怎麼藏才不會被讀屏器丟掉、什麼時候該還原、藏的字負責補哪一段 |

⚠ 跟 `gds-civic`（同樣拆自 gov.uk）的分工：那份是 GOV.UK 的視覺語言（硬邊、黃色焦點、字級）；本份只收那份沒有的**隱藏工具類與它服務的角色**，視覺 token 照用 GOV.UK 值（status 會報兩份色票重疊，屬預期）。
⚠ 跟既有 60 份 bundle 的 `.xx-skip`：那是 `top:-60px` 推出畫面、聚焦時滑回來的樣板；本份是 `clip` 型（1×1 留在原位、聚焦時在文件流裡展開成整條）。

## 為什麼選這站

```bash
bash scripts/_gap-2026-11-21.sh                           # clip: rect( bundle=1／capture=270（多站分散）
bash scripts/_vh-bundles-2026-11-21.sh                    # 既有 bundle：skip link 全是離屏樣板，clip／聚焦還原變體 0
node scripts/_vh-live-2026-11-21.mjs --self-test <url…>   # self-test 正向控制：預期 VH=5 CLIP=4 OFF=1 NOWRAP=4 REVEAL=1/2
```

| 站 | VH | clip 型 | nowrap | 聚焦還原 | 角色 |
|---|---|---|---|---|---|
| **GOV.UK Design System layout 頁** | **21** | **20** | **20** | **1/1（1280×40）** | link 17／head 2／form 1／skip 1 ← 選它 |
| 同站 table／summary-list 頁 | 18 | 17 | 17 | 1/1 | 同上 |
| nhs.uk／NHS service manual | 5／9 | 4／8 | 4／8 | 1/1 | GOV.UK 衍生，同一套 |
| Wikipedia Typography | 20 | 19 | 8 | 1/1 | `rect(1px…)` 舊寫法＋離屏 10 個混用 |
| apple.com | 40 | 14 | 0 | 0/0 | heading 12、link 22 |
| getbootstrap visually-hidden 文件頁 | 10 | 5 | 6 | 1/1 | 示範頁 |
| linear／oatly／guardian／DADS／vic.gov | 1～3 | 1～3 | — | 0～1 | 量少 |
| USWDS／MDN／Carbon／VA | ≤ 4 | 0～1 | 0 | 0/0 | 離屏或幾乎沒有 |

⚠ 第一輪 self-test REVEAL=0/2：headless 頁面沒有焦點，`el.focus()` 不觸發 `:focus` ⇒ 加 `Emulation.setFocusEmulationEnabled` 才對。沒有 self-test 的話 30 站的 REVEAL 全是 0，「沒有站做聚焦還原」就會變成結論。
⚠ 量測器盲區：SVG `<title>` 與 `<noscript>` 會被算進 VH（表中 clip=auto 的那幾列），不影響選站。

## 原站實測（`node scripts/_gh-orig-2026-11-21.mjs` → `captures/govuk-hidden/_gh-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 隱藏元素 computed | 36 個、只有 **2 種簽名**（35 個帶前後空白；skip link 不帶）|
| 無障礙名稱 | 16 顆「Open this example in a new tab」→ 名稱 16 個全不同；只有可見字的 0 個 |
| `!important` | 注入同類別 `position:static; width:auto` → 仍 absolute 1×1 |
| 複製 | 選取連結段落 → 只拿到可見字 |
| skip link | 1×1 → 聚焦 1280×40、#FFDD00 底、#0B0C0C 字、3px 同色框；只 `:active` 也還原；點下後焦點落在 `<main tabindex="-1">`、無框 |
| live region | 16 個空的 `aria-live="assertive"`（複製時才填）|

## 機制（原站 → 本份）

| 原站 | 本份 | 主張 |
|---|---|---|
| `.govuk-visually-hidden`（10 行，全 `!important` 除 user-select）| `.uc-vh`，同 10 行 | U1 U4 |
| `::before/::after { content: " " }` | 同（`--uc-vh-gap`）| U2 |
| `.govuk-visually-hidden-focusable:not(:active):not(:focus):not(.\:focus)` | `.uc-vh-focusable:not(:active):not(:focus)`（`.\:focus` 是原站 JS polyfill 掛鉤，本份不收）| U7 U8 |
| skip link 還原：block、10px 15px、焦點黃、3px 框 | `.uc-skip:is(:focus, :active)` | U7 |
| `.govuk-skip-link-focused-element:focus { outline: none }`（JS 加 class＋tabindex）| `<main class="uc-skip-target" tabindex="-1">`（靜態，不靠 JS）| U9 |
| 16 顆「Open this example in a new tab」＋隱藏「: 範例名」| `Example({ name })` → `ContextLink`，name 必填 | U5 U16 |
| h2「Pages in this section」「Support links」、label「Search Design system」| `SubNav`／`Footer`／`Header` 自帶 | U5 |
| 複製鈕旁空的 assertive | `Example` 自帶、`wireCopy(root)` 按下才填 | U10 |

## 為什麼每一行都在（反事實 ＝ 負向控制「刪掉那一行」）

| 那一行 | 拿掉之後 | 植入 |
|---|---|---|
| `white-space: nowrap` | 隱藏尾巴在 1px 盒子裡斷成 12 行（U3：1 → 12）| nowrapdel |
| `clip-path: inset(50%)` | 簽名不符（只剩 clip）| clippathdel |
| `user-select: none` | 選取工具列連結會把隱藏尾巴一起複製走（U6）| selectdel |
| `!important` | 元件規則 `position:static; width:auto` 就把它撐開（U4）| importdel |
| `:not(:active)` | 只按下（沒聚焦）時 skip link 縮回 1px，點擊落空（U8）| activedel |
| `.uc-skip-target:focus { outline: none }` | 跳到 main 時整塊內文畫出焦點框（U9）| targetol |
| `display:none`（不准用）| 尾巴從無障礙名稱消失（U13）| 反事實寫在 U13 裡 |
| `opacity:0`（不准用）| 名稱在，但連結從 144 撐到 336～340px（U13）| 同上 |
| ⚠ `::before/::after " "` | **Chrome 名稱不變**（Chrome 自己會補空白）；只有 U2（簽名）紅 | pseudodel |

## 跟原站不一樣的地方

1. 中文例頁：尾巴用全形冒號「：三分之二欄加三分之一欄」（原站 `: common two-thirds – layout`）
2. skip link 的落點用靜態 `tabindex="-1"`＋class，不靠原站的 JS（`govuk-skip-link-focused-element` 是 JS 加的）
3. （不是差異，記下來是因為我一開始寫錯）服務選單非目前項：原站 `.govuk-service-navigation__item { border-width: 0 }`，只有目前項有框 —— 本份第一版寫成 `5px solid transparent` 佔位，forced-colors 下會長出系統色框（G-218①），已改成跟原站一樣不畫框、用 padding 補同高（U11）
4. 字型不內嵌 GDS Transport（政府專用授權），fallback arial
5. 例頁加了「X 光」區（`.kit-xray`，例頁專用），bundle 本身沒有

## 沒做／沒量的

- 🔴 **前後空白的 `::before/::after` 在 Chrome 是冗餘的**（pseudodel 只紅 U2）。它防的是哪個瀏覽器／讀屏器把隱藏尾巴黏到前一個字上 —— 本機沒有 Safari＋VoiceOver、NVDA、JAWS，沒量
- `nowrap` 對讀屏器的實際影響（社群文件說會逐字念）—— 只量了「盒內斷成幾行」，沒用讀屏器聽
- `1px` vs `0px`：本份照抄 1px；0×0 在各讀屏器的行為沒量
- `left:-9999px`、`font-size:0` 的壞法沒量（只是不在准許清單裡，U17 擋住它們出現）
- 原站 `.\:focus` polyfill class 不收
- 原站搜尋框的自動完成（`app-site-search__status` 也是 inline style 的隱藏 live region）不收

## 怎麼驗

```bash
node scripts/_uc-kit-2026-11-21.mjs                       # 例頁元件由 components.bundle.js 產
node scripts/_uc-claims-2026-11-21.mjs                    # 主張 17/17
python3 ~/.hermes/scripts/code_freeze_guard.py --watch bundles/unseen-cue --watch scripts -- bash scripts/_uc-negctl-2026-11-21.sh   # 負向控制 20/20
node scripts/verify.mjs govuk-hidden && node scripts/audit-render.mjs unseen-cue && node scripts/verify-forced-colors.mjs unseen-cue
```
