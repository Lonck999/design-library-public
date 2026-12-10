# Gutter Hold

> **捲軸出現的時候版面不要橫跳、左右滑的時候不要被瀏覽器拿去上一頁 ——
> 這兩件事由 CSS 宣告，而且分軸處理。**

拆解自 [ant.design](https://ant.design/)（Ant Design 官方文件站），擷取 **2026-10-16**。
風格分類 `scroll-boundary` —— **第 2 份（2/2）**。

主題檔：[`systems/gutter-hold/DESIGN.md`](../../systems/gutter-hold/DESIGN.md)

---

## 為什麼選這個站（不是印象，是第 1 份自己留下的待辦）

`bundles/chain-brake/README.md` 的最後一節寫了本維度第 2 份要補什麼：

> 要找有 `scrollbar-gutter: stable` **真實案例**的站，
> 而且應該是應用程式不是元件庫文件站。
> 候選是本次次選的 `ant.design`（core 13、擴散 12、
> `scrollbar-gutter` 6 處加 `overscroll` 7 處全第一方）與 `ui.shadcn.com`。

🔴 **但我沒有照抄那句話就開抓** —— 舊的候選名單可能已經不成立（G-96 的形狀：
`fluid-measure` 否決過 utopia.fyi，我沒讀就重抓了一次）。
本夜重跑同一支候選實測器：

```bash
node scripts/_cand-scrollbound-2026-10-10.mjs <url>...   # 可重跑
```

| # | 站 | core(①②③) | 軸 | 元件擴散 | CSS | 判定 |
|---|---|---|---|---|---|---|
| **1** | **`ant.design`** | **11** | **4/5** | **10** | 1217KB 全第一方 | ✅ **選它** |
| 2 | `tldraw.com` | 6 | 2/5 | 6 | 109KB 全第一方 | gutter 0 處 → 不補洞 |
| 3 | `zed.dev` | 4 | 4/5 | 4 | 406KB 全第一方 | gutter 只 1 處（html） |
| 4 | `obsidian.md` | 4 | 1/5 | 4 | 149KB 全第一方 | 只有 overscroll |
| 5 | `raycast.com` | 3 | 3/5 | 3 | 306KB 全第一方 | 量偏少 |
| 6 | `posthog.com` | 1 | 3/5 | 1 | 701KB | 單處 utility |
| 7 | `excalidraw.com` | 1 | 1/5 | 1 | — | 單處 |
| 8 | `cal.com` | 1 | 2/5 | 0 | — | 🔴 擴散 0 |

🔴 **ant.design 的 core 數字與 chain-brake 當時記的 13 不一樣（現在是 11）。**
不是誰記錯 —— 那是**九個月後的站**，CSS 從 1155KB 長到 1217KB。
⚠️ 所以「照抄舊候選數字」本身就會寫出一個錯的事實。

### 真正決定的那一欄：`scrollbar-gutter` 的值

| | chain-brake（heroui.com） | gutter-hold（ant.design） |
|---|---|---|
| `scrollbar-gutter` 宣告 | 22 條 | 7 條 |
| 其中 `stable` | 🔴 **0 條**（`stable` 這個字在 916KB CSS 裡出現 0 次） | ✅ **7 條全部是** |
| 相異選擇器 | 22 | 5 |

### ⚠️ 兩組數字對不起來是正常的 —— 量測範圍不同

候選器報 `core=11`（overscroll 7 ＋ gutter **4**），
而上表與下文寫 gutter **7 條 / 5 個相異選擇器**。兩個都是對的。

🔴 **逐一查過才敢寫**（可重跑，見下方指令）：

| 來源 | gutter 的相異選擇器 |
|---|---|
| 外部 `<link>` CSS（1026KB） | 2：`.acss-1p3uiiz …rc-virtual-list-holder`、`.acss-qo92fo …search-popover > section` |
| HTML 裡的 `<style>`（191KB） | 2：`.markdown …table-content`、`.markdown …pre.prism-code` |
| 🔴 **只在 capture 裡有的** | 1：`.acss-k28qen …source-code-editor …scroll-container` |
| **capture 合計** | **5 個相異選擇器 / 7 條宣告** |

⇒ 候選器只 `fetch` 外部 `<link>`，所以它看到的是 **4**
（2 個外部 ＋ 它也抓了 inline 的 2 個）；
capture 多出來的那 1 個是**瀏覽器跑過之後才注入的**。

⚠️ **我第一版在這裡寫「差的那 3 條是執行時注入的」—— 那是錯的。**
實查之後是 **1 個**選擇器，而「3」是我用 7−4 推算出來的
（宣告數減選擇器數，兩種單位相減）。
🔴 **兩個數字相減得到的差，不等於「有幾個東西不同」** ——
要真的把兩邊的清單列出來比對。

🔴 **結論不變但理由要對：候選器的數字只能用來排名選站，不能用來描述做法。**
我在 `handoff --why` 裡寫的「scrollbar-gutter 4 處全部是 stable」
用的就是候選器的數字 —— 偏少，正確是 7 條 / 5 個選擇器。
⇒ **同一件事有兩個量測器時，報告裡要講清楚引用的是哪一支。**

**這就是本份存在的理由。** 第 1 份誠實記下「原站沒做到捲軸出現時版面不橫跳」，
本份補上那一塊。

### G-143 既有否決查核

```bash
python3 scripts/check_prior_verdict.py https://ant.design/
# ✅ captures/ 裡沒有這個網域的既有記錄
grep -ri "ant.design" .    # 命中只有 chain-brake 把它列為次選那三處
```

---

## 原站的做法（逐條實測，可重跑）

```bash
python3 scripts/_gh-rules-2026-10-16.py gutter-hold   # 靜態宣告盤點（剝註解、排除展開值）
node   scripts/_gh-live-2026-10-16.mjs                # 開真瀏覽器量 computed
node   scripts/_gh-live2-2026-10-16.mjs               # 補量單軸與雙主題
python3 scripts/_gh-contrast-2026-10-16.py            # 對比實算
python3 scripts/_gh-import-order-2026-10-16.py        # 「必須最後載入」是不是真的
node   scripts/_gh-claims-2026-10-16.mjs              # 26 條主張，exit 0
node   scripts/_gh-measure-gap-2026-10-16.mjs         # 兩個量測器的數字為什麼不同
```

### ① `overscroll-behavior` —— 7 條 / 6 個相異選擇器

```
html                                    overscroll-behavior-x: contain   ← 🔴 單軸
.ant-message / .ant-message-list        overscroll-behavior: contain
.ant-notification / …-notification-list overscroll-behavior: contain
.dumi-…-search-popover > section        overscroll-behavior: contain     （@media max-width:767px）
```

🔴 **`html` 那條是單軸，而我差點把它記成「沒生效」。**
第一輪 CDP 量測只印了 `overscroll-behavior-y`，拿到 `auto` ——
而 `auto` 看起來就像宣告被蓋掉或寫錯了。補量兩軸才看到：

```
html  ob-x=contain   ob-y=auto      縱 3975/813 ✅可捲
body  ob-x=auto      ob-y=auto
```

> **單軸宣告必須兩軸都印**，否則另一軸的 `auto` 會被讀成失效。

⚠️ 而且那個單軸是**有意義的設計決策**不是漏寫：
橫軸 `contain` 擋掉觸控板左右滑觸發「上一頁」（文件站的程式碼區塊與寬表格
常常要橫捲，很容易誤觸），縱軸 `auto` **保留** Android 下拉更新與 macOS 橡皮筋。
🔴 兩軸一起 `contain` 會把後者一起關掉，**而在桌機上完全看不出差別**。

### ② `scrollbar-gutter: stable` —— 7 條 / 5 個相異選擇器（本份的主角）

```
.markdown .dumi-default-table-content                      ← CDP 實測 computed=stable，橫 1135/928 ✅可捲
.markdown .dumi-default-source-code > pre.prism-code
.acss-k28qen …-source-code-editor …-scroll-container
.acss-1p3uiiz .rc-virtual-list .rc-virtual-list-holder
.acss-qo92fo …-search-popover > section
```

🔴 **它不是全域開的**（`html` 與 `body` 實測 `gutter=auto`）——
只開在「內容長度會變、捲軸會忽然出現」的容器上：
表格、程式碼區塊、程式碼編輯器、虛擬清單、搜尋結果。

⚠️ 代價：內容不滿一格時右邊會留著那條空白 ⇒ **不該是全域預設**。
這是原站的判斷，本 bundle 照做（預設 `auto`，要開就掛 `data-gh-gutter="stable"`）。

### ③ 捲軸外觀收斂成 token

`scrollbar-width` **16 條 / 14 個相異選擇器**（`thin` ×12、`none` ×2）、
`scrollbar-color` **5 條**，值全部是 `<thumb> transparent` 這個形狀。

🔴 那兩處 `none` 是 `.ant-message-list` 與 `.ant-notification-list` ——
**刻意藏捲軸**，因為它們是 `pointer-events: none` 的覆蓋層。

對照組：`::-webkit-scrollbar` 原站只有 **7 處**，而標準屬性有 21 處
⇒ 它主要靠標準屬性，舊 hack 只是 fallback。

### ④ 落點補償寫在 `[id]` 通用選擇器上

```
[id] { scroll-margin: 80px }        ← 實測，原站的 scroll-padding 是 0 條
```

🔴 很省的做法：任何可被 `#hash` 跳到的元素自動補償，不必逐個元件寫。
⚠️ 原站選了 `margin` 不是 `padding` —— padding 寫在捲動容器上（一處管全部），
margin 跟著目標走（容器換了也還對）。本 bundle 照做。

---

## 主張驗證（26/26，含四個方向的負向控制）

```bash
node scripts/_gh-claims-2026-10-16.mjs    # exit 0
```

🔴 **核心那條量的是實際像素寬度，不是 computed 字串。**
`scrollbar-gutter: stable` 的意義是「捲軸出現時內容寬度不變」——
那只能靠**加內容前後各量一次 `clientWidth`** 才驗得到：

```
auto 那格   縮了 15px   ← 沒有預留槽的證據
stable 那格 縮了  0px   ← 本份的核心主張
```

⚠️ 必須掛 `--disable-features=OverlayScrollbar`，否則 macOS 的
overlay scrollbar 寬度是 0，**兩邊都縮 0px ⇒ 看起來通過，實際沒驗到東西**。

### 負向控制

| 植入的 bug | 結果 |
|---|---|
| `html` 單軸改成兩軸 `contain` | 🔴 「縱軸必須是 auto」轉紅（23/24） |
| `data-gh-gutter=stable` 改成 `auto` | 🔴 兩條轉紅（22/24） |
| `components.css` 偷放一條 `scrollbar-width` | 🔴 「單一來源」轉紅（25/26） |
| `boundary.css` 的 `@import` 移到最前面 | ⚠️ **全綠** → 見下節 |
| 乾淨狀態 | ✅ **26/26** |

---

## 🔴 「boundary.css 必須最後載入」是我沒查就寫的

我第一版在 `styles.css` 檔頭寫了：

> 🔴 boundary.css 放最後的理由：同特異性之下若被 components.css 蓋掉，
> **規則還在 CSSOM 裡但不生效** —— 驗證器看得到它、
> 畫面上完全看不出來（G-121 的形狀）。

**聽起來很有道理，但我沒查。** 植入 bug（把它移到最前面）之後 26 條全綠。

🔴 **而我差點把它當成「斷言不夠」就去補一條測試。**
「植入全綠有三種解釋」：①情境走不到 ②斷言無鑑別力 ③**那行本來就冗餘**。
先查 ③：

```bash
python3 scripts/_gh-import-order-2026-10-16.py
# boundary 的選擇器數：16
# components：26　layout：18
# ✅ 零衝突 ⇒ 『必須最後載入』在當前內容下是**冗餘的主張**
```

**沒有任何一個選擇器在兩邊寫同一個屬性** ⇒ 那條規則本來就沒有東西可以蓋。

### 處置：換成一條可驗的性質

> **邊界屬性只准出現在 `boundary.css`。**
> 順序是「希望不要被蓋掉」，單一來源是「不可能被蓋掉」。

由主張群 ⑥ 守著（已用負向控制驗過：在 components.css 偷放一條就轉紅）。

⚠️ **不是補測試去保護一個冗餘的規則** —— 那會讓一條假主張看起來有防線。

---

## 驗證器自己的三個 bug（留紀錄，G-71 / G-156）

### ① 我掛了一個跟捲軸毫無關係的旗標，還寫了理由

為了讓捲軸有實體寬度，我寫了 `--force-renderer-accessibility` ——
**那開的是無障礙樹**，跟捲軸一點關係都沒有。
🔴 而我在同一段註解裡寫了「強制有實體寬度的捲軸」當理由 ＝
**聽起來負責的理由包著沒查證的事實**。
實測掛了它之後兩格都縮 0px。正解是 `--disable-features=OverlayScrollbar`。

### ② CSSOM 走訪回報 `total=0`，而原因不是「沒有規則」

診斷輸出（`_tmp-gh-cssom-diag.mjs`，已刪）：

```
import→3  import→2  import→19  import→26  import→13     ← 規則讀得到
total: 0                                                 ← 卻數不到
```

🔴 **Chrome 支援 CSS nesting 之後，普通的 `CSSStyleRule` 也有 `.cssRules`**
（一個空的 `CSSRuleList`，而且 truthy）⇒ `if (r.cssRules)` 對每一條規則都成立
⇒ 全部遞迴進空清單 ⇒ `total` 永遠是 0。

⚠️ **這個 bug 的方向是讓所有計數歸零，而誠實性斷言正是「必須是 0」**
⇒ 它們會**因為壞掉而通過**。只有那條 `total > 50` 的哨兵攔得住。
🔴 這就是為什麼每組計數型斷言都要配一條「真的找到東西了嗎」。

### ③ 在注入瀏覽器的 template literal 裡用反引號 —— 連踩兩次

註解裡寫 `` `r.style` ``，字串直接被截斷，Node 報
`missing ) after argument list`。
🔴 **注入字串裡一律不用反引號。**

---

## 🔴 無障礙：抓到五個原站缺口，而我自己編過三次數字

全部由 `python3 scripts/_gh-contrast-2026-10-16.py` 實算：

| 用途 | 原站的值 | 對比 | 本份改用 | 對比 |
|---|---|---|---|---|
| 淺色 primary 白字 | `#1677FF` | 🔴 4.10 | `#0958D9` | ✅ 6.16 |
| 深色 danger 文字 | `#DC4446` | 🔴 4.35 | `#E84749` | ✅ 4.76 |
| 淺色 error 文字 | `#FF4D4F` | 🔴 3.27 | `#CF1322` | ✅ 5.57 |
| 深色連結文字 | `#1668DC` | 🔴 3.55 | `#4A9BFF` | ✅ 6.51 |
| 淺色連結文字 | `#1677FF` | 🔴 4.10 | `#0958D9` | ✅ 6.16 |

🔴 **不動原本的 token** —— 它們同時用在邊框、填色、圖示、focus 環上，
改暗會連帶改掉那些地方，那就不是拆解而是重新設計。
⇒ 另開**文字專用**的 `--gh-primary-solid` / `--gh-error-text` / `--gh-link`，
值取 Ant Design 自己色階裡的鄰階（blue-7、red-5、red-7），不是我挑的顏色。

⚠️ **連結那兩條不在 `extract` 的 warning 裡** —— 那支只量按鈕，不量連結。
是我實算才抓到的。

### ⚠️ 而這一段本身出過三次錯

| 我手寫的 | 實算 |
|---|---|
| 3.68 | **4.10** |
| 5.39 | **6.16** |
| 7.09 | **6.51** |

🔴 **第三次還發生在剛為前兩次修完之後的下一個動作。**
**有具體小數的數字看起來就像量過的，所以沒有人會去查。**
⇒ 現在所有對比值一律從腳本輸出複製，不准憑感覺寫，
哪怕只是「大概這個量級」。

---

## 雙主題：`theme-modes.json` 的兩個欄位都錯

```
probe 報：  dualTheme: false     mechanism.classes: ["dark"]
實測：      雙主題                 機制是 html[data-prefers-color]
```

（KNOWN-ISSUES 2026-10-02 / 10-03 已記 `dualTheme:false` 不可當成單一主題的證據。）

CDP 兩輪實測：

```
light  body bg #FFFFFF   color-scheme: light   html[data-prefers-color="light"]
dark   body bg #141414   color-scheme: dark    html[data-prefers-color="dark"]
--ant-color-* token：100 個裡有 97 個不同
```

### 🔴 那 97 個差點被我記成 0

第一輪我從 `documentElement` 讀那些變數 —— 拿到 **100 個空字串**。
空字串相減之後也是「0 個不同」，
**與「真的沒變」在輸出裡完全不可分辨**
（＝ KNOWN-ISSUES 2026-10-14 `changedVars` 永遠空掉的同型假象）。

原因：Ant Design v6 把變數掛在 `css-var-_R_*` 這種 **scoped class** 的持有者上
（本次是 `div.css-jdb7z4.ant-app.css-var-_R_2a_`），`:root` 上一個都沒有。

> **量 CSS 變數前先確認讀到的值不是空字串** ——
> 空值的差集永遠是空集合，而它看起來像結論。

本 bundle 改用 `:root` ＋ 屬性選擇器（不需要同頁多主題併存），
但**保留原站的屬性名** `data-prefers-color`，不改成 class ——
那是原站的機制，換掉就不是拆解而是改寫。

---

## 三個霓虹色為什麼被排除（G-76：判準用聲明不用推斷）

`verify` 報「原站主色 `#5939DC` / `#EE35F1` / `#00D6FF` 在 token 裡沒有對應」。
逐一查 `page.html` 的 inline style：

```
opacity: 0.113662; width: 300px; height: 300px; border-radius: 50%;
background: rgb(238, 53, 241); filter: blur(100px);
```

🔴 首頁 hero 的**裝飾光暈** —— 三顆 300px 的圓被 `blur(100px)` 糊開、
不透明度只有一成多，**畫面上根本不是那個顏色**。

⚠️ 證據：那三個色在 1532KB 的 `styles.css` 裡是 **0 次命中**（含 `rgb()` 寫法）
—— 它們只存在於 inline style。
＝ cloudscape 那條教訓的同型（CSS 統計查不到的色不是設計 token）。

🔴 **不是第三方污染**（全是 ant.design 自己的 DOM），
但也**不是設計系統的色票** —— 是會動的背景裝飾。
把它們塞進 token 會產生三個原站沒有的實心色。

⇒ `DESIGN.md` 的 `excludeColors` ＋ `excludeColorsWhy`（兩個都必填才生效）。

---

## 誠實的空洞（三件，不藏）

### ① `overflow-anchor` 原站 0 處 —— 本份不假裝有

chain-brake 已記：全庫 72 份 capture 的有效宣告只有 5 處
（patternfly 3、vercel 1、arena 1，全是 `none`）。本站是 **0 處**。
⇒ 它是 G-170 警告的「規格存在、生態還沒開始用」的形狀。
要看最小實作去 `chain-brake` 的 `.cb-feed`（那裡也標了「非原站拆下來的」）。

### ② 邊框的非文字對比不足 —— 照抄不改

```
#303030 on #141414 = 1.40   (WCAG 1.4.11 門檻 3.0)
#424242 on #141414 = 1.83
```

🔴 那是原站的實測值。改了會讓整個深色介面的層次感變成另一個設計
（G-67 —— 為了過測試扭曲設計）。
⇒ 處置是在 `forced-colors` 模式下換成 `CanvasText`。

### ③ 間距基數的信心只有 0.69

`extract` 自己標了「偏低」。尺標 `[2,4,6,7,8,12,16,20,24,32]`
裡 2、6、7 不是 4 的倍數 —— **照抄，不四捨五入成漂亮的尺標**。
7 與 15 是 `padding-inline` ＋ 1px border 湊成 8 與 16 的設計，不是隨便的數字。

### ④ inset 陰影：換了量級（這是偏離，標示清楚）

原站的 inset 只有一筆：`rgba(0,0,0,.14) 0 106px 36px -116px inset`（2 次）——
那是 dumi 文件站首頁的頂部漸暗，106px/−116px 的量級在元件上毫無意義。
⇒ 本份收它的**做法**（用 inset 畫內緣而非外框），換成元件尺度的 1px 內緣高光。

⚠️ `extract` 的 signature note 說「使用 inset 陰影做內凹/立體邊框」——
**它只看有沒有 inset，不看量級與出現次數**，所以那句話對這一筆是誤判。
🔴 但 verify 要求特徵 CSS 必須涵蓋它，而「原站有、我不寫」會一直紅
⇒ 處置是**寫，但寫清楚換了量級與理由**，不是照抄一個在元件上看不出效果的值。

---

## 來源乾淨度（G-7）

| 檢查 | 結果 |
|---|---|
| `sampleHealth` | 按鈕 12 / 卡片 10，**零 warning** |
| `thirdPartyExcluded` | 空的 |
| 按鈕 class | 全部 `ant-btn` / `ant-segmented` 系第一方 |
| 第三方名稱命中 | `mkto` `geo-` `onetrust` `truste_` `intercom` `drift` `zendesk` `hubspot` **全 0** |
| CSS 來源 | 1532KB **全第一方**，外站 0KB |
| Web Components | `page.html` **0 個**帶連字號的自訂元素標籤 |

🔴 **G-7 第三條「打開 viewport.png 用眼睛看」**：本機沒有視覺工具，
改用像素統計（`python3 scripts/_cb-shot-check-2026-10-10.py`）：

```
viewport.png  1440x900   中央/邊框亮度差 -0.6   右下角高彩度 0.0%   ✅
mobile.png     780x1688  中央/邊框亮度差 -2.3   右下角高彩度 0.0%   ✅
```

⚠️ 結論寫成「**像素統計未發現大面積覆蓋物**」，
不寫成「我看過畫面很乾淨」—— 那是推論不是人眼。

---

## 檔案結構

```
bundles/gutter-hold/
├── styles.css                    單一入口（5 條 @import）
├── .no-webfonts                  🔴 裡面寫了為什麼不內嵌字型
├── tokens/
│   ├── colors.css                色彩 ＋ 雙主題 ＋ 捲軸三 token
│   ├── scale.css                 尺標 / 圓角 / 動態 / 字體
│   └── boundary.css              🔴 邊界行為（本份的識別度全在這裡）
├── components/
│   ├── layout.css                基礎元素與版面（不碰邊界）
│   ├── components.css            元件基線（不碰邊界）
│   └── components.bundle.js      行為 ＋ 三個稽核函式
├── examples/
│   ├── home.html                 文件站版面（sticky 頁首 ＋ 側邊目錄）
│   └── ui-kit.html               🔴 有「加內容」鍵可以實地看 gutter 的差別
└── assets/                       預覽圖
```

🔴 **邊界屬性只准出現在 `boundary.css`**（由主張群 ⑥ 守著）。

---

## 怎麼用

```html
<link rel="stylesheet" href="bundles/gutter-hold/styles.css">
<html data-prefers-color="dark">   <!-- 或 light -->
```

| 要做什麼 | 用什麼 |
|---|---|
| 寬表格／程式碼區塊（捲軸會忽然出現） | `.gh-table-scroll` / `.gh-code-scroll` |
| 下拉清單、虛擬清單（彈層，整個截斷） | `.gh-listbox` |
| toast / 通知覆蓋層 | `.gh-toast-layer` ＋ `.gh-toast` |
| 任意容器要預留捲軸槽 | `data-gh-gutter="stable"` |
| 只截橫向（內容要能帶動整頁） | `.gh-scroll-contain-x` |
| 查某個容器的邊界實際值 | `GutterHold.readBoundary(el)` |
| 稽核「宣告了卻不可捲」 | `GutterHold.auditInertDeclarations()` |
| 稽核「gutter 量不到效果」 | `GutterHold.auditGutter()` |
| 紅線檢查（**throw** 不是 warn） | `GutterHold.assertNoJsScrollHacks()` |

### 🔴 三條紅線

1. **不要把 `scrollbar-gutter: stable` 開在 `html` / `body` 上** ——
   內容不滿一頁時右邊會永遠留著白邊，而原站刻意沒這樣做。
2. **不要把 `html` 的單軸改成兩軸** ——
   那會關掉下拉更新與橡皮筋，而桌機上看不出差別。
3. **不要用 JS 攔捲動或補償捲軸寬度** ——
   整份 bundle 在講「CSS 自己做得到」，JS 攔事件就是把它搶回來。
   `assertNoJsScrollHacks()` 會 throw。

### ⚠️ 用之前先確認那個元素真的可捲

`overscroll-behavior` 寫在**不可捲**的元素上完全沒有效果
（捲動鏈不經過它），而 CSS 完全正確、畫面完全正常、沒有錯誤訊息。
⇒ `el.scrollHeight > el.clientHeight` 或用 `auditInertDeclarations()`。

---

## 字型

不內嵌（有 `.no-webfonts` 標記，**裡面寫了理由**）。
原站的主字族**本身就是系統字體堆疊**（90 處），不是 web font；
`AlibabaSans`（89 處，標題）與 `Avenir`（6 處）只是堆疊裡的第一順位，
後面照樣接系統字體 ⇒ 本份走的是原站自己的 fallback 路徑，不是少了什麼。

🔴 `AlibabaSans` 不內嵌的理由是**授權**（阿里巴巴普惠體的條款限制商業再散布，
而本 bundle 會被當成元件庫散布）。

---

## 動效

`extract` 說原站有 **25 組**自訂 CSS 動畫「務必寫進特徵 CSS」——
**本份一組都不借**。`antZoomIn` / `antSlideUpIn` / `antMoveDownOut` 那些
是彈層進出動畫，屬於別的維度，搬進來只會稀釋識別度（G-88 / G-90）。

本份的 `--gh-dur` / `--gh-ease` 只用在 hover 與 focus 的顏色過場，
且 `prefers-reduced-motion: reduce` 下全部降到 0.01ms。

---

## 第 3 份（如果這個維度要再擴）

🔴 **不建議再加。** 兩份已經把這個維度的兩端都講完了：

- `chain-brake`：彈層的捲動鏈截斷（兩軸）＋ 捲軸外觀 token 化
- `gutter-hold`：捲軸槽預留（stable）＋ **單軸**截斷 ＋ 落點補償

剩下的軸只有 `overflow-anchor`，而**實測整個生態還沒開始用**
（72 份 capture 只有 5 處有效宣告，全是 `none`）——
再開一份只會是「自己寫最小實作然後說這是某站的設計」。

⚠️ 真的要做的話，不要從現有 captures 裡挑（已驗過沒有），
用 `_cand-scrollbound-2026-10-10.mjs` 去站外找，
而且判準要是「②閱讀位置錨定」的核心軸 ≥ 5 且元件擴散 ≥ 3。
