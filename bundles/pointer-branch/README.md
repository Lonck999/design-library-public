# Pointer Branch

> **每一條依賴 hover 的樣式，都必須有一條「不能 hover 時」的對應寫法。**
> 不是少給效果，是**換一條路徑**。

拆解自 [base-ui.com](https://api.example.com/react/components/select)（Base UI 官方文件站），擷取 2026-10-09。
風格分類 `input-capability` —— **第 2 份（2/2）**。

---

## 與第 1 份（`radix-input`）的分工

G-153：第 2 份要**補第一份的空洞**，不是「同樣好的另一個」。

| | `radix-input`（1/2） | `pointer-branch`（2/2） |
|---|---|---|
| 解法 | 能力**收斂成 token**，元件只讀 token | 能力**成對分支**，兩條路徑都寫出來 |
| 預設值 | 最保守（44px / lift 0），由能力往上加 | 無單一預設，**兩邊對稱** |
| 否定語法 | 沒有 | 🔴 `@media not (hover: hover)` |
| **失效行為** | 效果**消失**（值變成 0） | 🔴 **走另一條路徑**（active 取代 hover） |
| `@import` 順序 | input.css 在**最前**（定義 token） | input.css 在**最後**（分支規則） |
| `scrollbar-gutter` | 2 處 | **0 處**（原站沒有，誠實留空洞） |

🔴 兩者是**同一個問題的兩種答案**：
第 1 份問「這個裝置能做到多少，我就加多少」；
本份問「這個裝置做不到的那件事，我用什麼取代」。

⚠️ 差別在**失效行為** —— 觸控使用者在第 1 份得到的是一顆沒有按壓反應的按鈕，
在本份得到的是 `:active` 的底色變化。

---

## 為什麼選這個站（兩個事實合起來才是理由）

### ① hover 的視覺回饋幾乎全部被關進能力查詢

逐一走訪 CSSOM（含巢狀 `&`，不是字串比對）：

| 位置 | hover 規則 | hover 的 `background-color` 宣告 |
|---|---|---|
| 在能力查詢**內** | **79** | **56** |
| 在能力查詢**外** | 6 | **1** |

對照組：裸 `:hover` 選擇器 145 處、`line-height` 99 處（證明尺沒壞）。

### ② 它的按鈕全部是透明底、無邊框

開真瀏覽器逐一量**真實類別**（不是 capture 的去重樣本）：

| 類別 | 數量 | 底色 | 圓角 | 內距 | 字級 | 高度 |
|---|---|---|---|---|---|---|
| `TypeRefTrigger` | 79 | 透明 | 4px | 0 | 13px | 20px |
| `GhostButton` | 36 | 透明 | 8px | 0 8px | 13px | 28px |
| `SideNavLink` | 55 | 透明 | 6px | 2px 8px | 14px | 28px |
| `DemoTab` | 8 | 透明 | 0 | 4px 12px 5px | 13px | 36px |
| `SearchTrigger` | 2 | 透明 | 8px | 4px 8px | 15px | 28px |
| 🔴 **Select 觸發器（輸入類）** | 4 | 透明 | — | — | 14px | **邊框 1px** |

🔴 **一顆靜止時完全沒有外觀的按鈕，如果 hover 不能用、而又沒有替代路徑，
在觸控裝置上與純文字無法區分。**

⚠️ 這條推論才是選它的真正理由，比「5/5 全軸命中」更重要。
而原站**唯一**的 `@media not (hover: hover)`（在 `.MobileNavClearSearch` 上）
正是這個立場濃縮成一條規則 —— 它在那個分支把 `:active` 換成比 hover 更重的那階。

⚠️ 附帶發現：**邊框在這個站是「可輸入」的訊號**，不是裝飾。
按鈕靠互動回饋表達存在感；輸入框靠邊框，因為一個空的輸入框
**沒有任何互動狀態可以依靠**。`border-radius: 0` 與按鈕的 `8px` 刻意相反，同理。

---

## 選站紀錄

`node scripts/status.mjs --quota` 顯示 `input-capability (1/2)` 缺 1。

🔴 **第 2 份的候選早就寫好了** —— 在第 1 份的 `bundles/radix-input/README.md`
「第 2 份要補什麼（給下一輪）」那一節：

> 🔴 **`base-ui.com`** —— 本次實測 **5/5 全軸命中**（本份只有 4/5，缺 `scrollbar-gutter`），
> 而且它是**元件各自寫 `@media`** 的路線，正好與本份的 token 路線成對照。
> 它還有 `@media not (hover:hover)` 這種否定語法（本份沒有）

⚠️ **這正是 G-96 在講的事**（既有 bundle 的 README 就是選站紀錄，動手前要讀）——
不讀的話，我會從 `_gap2` 的表格重新挑一個軸，然後走完一輪才發現答案早就在檔案裡。

### 本次複量（`node scripts/_cand-input-2026-10-08.mjs`，可重跑）

| 站 | core | 軸 | CSS | 判定 |
|---|---|---|---|---|
| **`base-ui.com/react/components/select`** | **49** | **5/5** | 246KB 全第一方 | ✅ **選它** |
| `base-ui.com`（首頁） | 17 | 5/5 | 159KB 全第一方 | 同站，量少三倍 ⇒ 改抓 select 頁 |

⚠️ **刻意抓內頁不抓首頁**：首頁 core=17，而 select 頁 core=49
（`(hover:hover)` 43 / `(pointer:coarse)` 3 / `(any-pointer:coarse)` 3）——
因為元件文件頁才真的在示範元件。這與 README 的「為什麼只抓首頁不夠」同一個理由。

### 🔴 G-143 已查（判準是網域不是 slug）

```
python3 scripts/check_prior_verdict.py https://api.example.com/
  → ✅ captures/ 裡沒有這個網域的既有記錄
  → 候選評估腳本裡也提到這個網域：scripts/_cand-2026-09-23.sh
```

讀了 `_cand-2026-09-23.sh`：那是 **2026-09-23 補 `anchored-overlay` 第 2 份**
的候選掃描，`base-ui` 在那一輪量 `anchor-name` / `popover` 全是 0。
⚠️ **那是「別的維度量為 0」，不是否決** —— 跟本維度無關。

---

## 🔴 `@import` 順序與第 1 份相反，這是刻意的

```css
@import url("tokens/colors.css");
@import url("tokens/scale.css");
@import url("components/layout.css");
@import url("components/components.css");
@import url("tokens/input.css");     /* 🔴 最後 */
```

| | 第 1 份 | 本份 |
|---|---|---|
| input.css 的內容 | **token 定義**（`--ri-hit-min: 44px`） | **元件選擇器的分支規則**（`.pb-btn:hover { … }`） |
| 必須載入於 | **最前**（元件要用到那些值） | **最後**（否則同特異性下被基線蓋掉） |

⚠️ **這個順序錯了會完全靜默** —— 分支規則還在 CSSOM 裡、驗證器看得到，
只是永遠不生效（G-121 的形狀）。
🔴 所以 `_pb-claims` 的斷言一律**量 computed 值或真實畫素**，不是「規則存在」。

---

## 刻意偏離原站（逐條）

| # | 偏離 | 理由 |
|---|---|---|
| 1 | `@import` 順序把 input.css 放最後 | 見上一節 |
| 2 | 色彩改在 **token 層**換值 | 原站是在**元件層**用 `prefers-color-scheme` 換值（`--color-neutral-*` 兩套主題完全相同，`probe-theme` 報 `changedVars: []`）。改成換 token 讓元件只讀一個名字 |
| 3 | `::-webkit-scrollbar` **6 處 → 0 處** | 非標準、只有 Blink。改用 `scrollbar-width` / `scrollbar-color` |
| 4 | 🔴 連結在 `not (hover:hover)` 下**永久顯示底線** | 原站在那個分支**沒有處理連結**。但 hover 的底線是「這是可點的」這個資訊的載體，而觸控裝置沒有機會在點之前得到它 —— 只在 `:active` 給等於「點了才知道可以點」 |
| 5 | 補寫 `(pointer: none)` 分支 | 原站實測 **0 處**。給電視遙控器／語音／純鍵盤那類完全沒有指標的裝置：此時 hover 與按壓都沒有意義，焦點環是唯一的狀態訊號（加粗到 3px）。⚠️ 驗證腳本**不對它做任何行為主張**（模擬不出來） |
| 6 | 補寫**能力顯示器** | 見下一節 |
| 7 | `--pb-ink-muted` 用 `--gray-t1` 不是 `--gray-p1` | 見下方「audit-render 抓到的真問題」 |
| 8 | 字型零載入 | 見 `.no-webfonts` |
| 9 | `.pb-btn` 用 13px（眾數），YAML 的 `button` 寫 14px（capture 的代表樣本） | 兩個都是真的，只是量的不是同一群 —— 詳見 `systems/pointer-branch/DESIGN.md` 的註解 |

### 🔴 為什麼一定要有「能力顯示器」

本份的識別度**在一般瀏覽下完全看不見**：桌機看到一套、觸控看到另一套，
而**截圖只能拍其中一套**。所以必須有一個元件把當下偵測到的三個值
直接寫在畫面上（`--pb-cap-hover` / `--pb-cap-pointer` / `--pb-cap-any`）。

🔴 **它用純 CSS 的 `content` 做，不用 JS** ——
用 JS 顯示會削弱主張：那變成「JS 偵測得到」而不是「CSS 自己就知道」。

⚠️ 同理，預覽圖拍**五張**不是一張（`node scripts/_pb-shoot-2026-10-09.mjs`）：
桌機／觸控／淺色 × 兩頁，而且**每一張拍之前都斷言能力真的切過去了、
列表項的高度與格線真的跟著變了** —— 否則五張圖會是同一個狀態，
而那些圖看起來完全正常，沒有人會發現拍錯了（G-110）。

---

## 驗證

| 關卡 | 結果 |
|---|---|
| `verify.mjs` | 色彩 2/2、原站主色 4/4（1 項聲明排除）、排版 9/9、圓角通過、特徵 CSS 2/2 ✓ |
| `design.md lint` | 0 errors / 0 warnings |
| `check-bundles.mjs` | 元件 9 個，命名空間 `pb` ✓ |
| `verify-fonts.mjs` | 無外部字型請求、無 404 ✓（零載入） |
| `audit-render.mjs` | 6 個頁面×主題組合全部 `lowContrast: none` ✓ |
| `_pb-claims-2026-10-09.mjs` | **6/6 條主張成立**（開真瀏覽器量兩輪） |
| `_pb-negctl-2026-10-09.sh` | **8/8 植入全部抓到**，每個都掉在預期的主張，還原後每次回到 6/6 |
| `_pb-src-2026-10-09.mjs` | 原站三組分支實測成立（設計依據，與 bundle 分開量） |

### 六條主張

1. hover 的視覺回饋只存在於能 hover 的裝置，而且不能 hover 時**換成 active**
   —— 桌機 `rgb(0,0,0)` → hover `rgb(33,33,33)` → active `rgb(41,41,41)`；
   觸控**強制 `:hover` 無作用**、active 直接給 `rgb(41,41,41)`
2. 命中區與列表格線由指標精度決定，而且格線是**重新分配**不是等比放大
   —— `10px 16px 6px auto 28px` → `8px 16px 8px auto 24px`（**2 欄變小、1 欄變大**）
3. 輸入框字級用 `any-pointer`（不是 `pointer`），而且觸控側**必須 ≥16px**
4. 手勢分軸授權，而且 `body` 不攔手勢（反向斷言）
5. 捲軸用標準屬性，bundle 自己 **0 處** `::-webkit-scrollbar`（反向斷言）
6. 能力層與偏好層互不取代也互不干擾

🔴 **每一條都有兩個方向的斷言。** 只驗一邊的話「永遠走 hover 那條」會整組通過
—— 而那正是本份要防的失敗模式。

---

## ⚠️ 流程中修掉的四個量測器錯誤（全部留在註解裡）

### ① `.SelectItem` 回報「找不到」—— 把內文當技術證據（G-34）

`page.html` 裡有 **56 個 `SelectItem`**，但 `class="SelectItem"` 實際是 **0 個** ——
那 56 個全是 API 參考區的錨點 id（`id="SelectItem-label"`）與 `<code>` 內的範例碼。
真正的 `.SelectItem` 是**彈出層內的項目**，`aria-expanded="false"` 時不在 DOM 裡。

✅ 修法：先點開站台自己的 listbox，popup 渲染出來才量。

### ② 🔴 兩輪量到不同元件 —— 三條斷言裡兩條真、一條假

輪 A 開到 `.SelectItem`（grid），輪 B 開到 `.MenuItem`（flex），
於是「格線 `10px 16px 6px 78.9px 28px` → `none`」被我讀成**格線重分配**，
而真相是 **MenuItem 是 flex 所以沒有格線**。

⚠️ **更危險的是字級與高度那兩條剛好是對的**（13→15px / 28→36px，
因為兩個元件在 `(pointer:coarse)` 下的規則一樣）
⇒ **整體看起來完全正常**。

✅ 修法：指定要開哪一個 ＋ 斷言「兩輪是同一種元件」＋ 斷言「兩輪都是 grid」。

### ③ 輪 B 的 click 把 popup **關掉**而不是打開

觸發器是 toggle，不先關就點等於關掉。症狀是輪 B 回報 0 項，
**看起來像「觸控下沒有這個元件」，實際是我自己關掉的**（G-171）。

✅ 修法：先送 Escape 關掉再點開，並回報 `closedFirst`。

### ④ 🔴 `CSS.forcePseudoState` 只影響算繪，**不影響 `getComputedStyle`**

強制 `:hover` 後 `getComputedStyle().backgroundColor` 仍然回 `rgba(0,0,0,0)`，
而畫面上底色真的變了。

⚠️ **這個組合的失敗方式完全靜默**：它回一個合法的顏色值，
只是那個值是未套用偽類的。第一版六條主張掉了五條，
而錯誤訊息長得像「分支沒生效」。

✅ 修法：改用 `Page.captureScreenshot` 讀真實畫素
（G-111：量測的最終真相是**算繪畫素**，不是 computed style）。
⚠️ 第一次改的時候我**只比對 base64 的前 24 個字元**（PNG 檔頭）
—— 三態全部「相同」，那是假的通過。要比就解 PNG 讀 RGB。

⚠️ 另一個發現：`CSS.getMatchedStylesForNode` 回報「含 hover 的規則 0 條」——
那也不可當證據，它不列 `@media` 內巢狀 `&:hover` 的規則。

---

## ⚠️ 兩個真 bug 在 bundle 自己（不是量測器）

### ① `examples/home.html` 的 `.nav-link` 把分支蓋掉了

它寫了 `font-size: var(--pb-text-sm)`，與分支規則**同特異性且載入在後**
⇒ `.pb-item` 的 13px/15px 分支整個失效（量到兩輪都是 14px）。
`display: flex` 同理把 grid 蓋掉。

🔴 **畫面上完全看不出來**（G-118 同形）。
✅ 已改成不寫 `font-size`、並用 `grid-auto-flow: column` 達到同樣視覺效果。
⚠️ 這也是為什麼 `Don'ts` 多了一條「不要在使用端對 `.pb-item` 寫 font-size / display」。

### ② `home.html` 原本沒有 `.pb-scroll-y`

主張 4 與 5 報「找不到元素」。✅ 已補上縱向捲動容器的示範區塊。

---

## ⚠️ `audit-render` 抓到的真問題：token 角色放錯（G-148）

淺色模式 **87 個低對比節點**（白底 3.36、`#f9f9f9` 底 3.19，都不到 AA 4.5）。

🔴 **根因不是「顏色不夠深」，是我把 token 的角色放錯了**：

我用了原站的 `--gray-p1` (#8c8c8c)，但逐一追它的用途 ——
`text-decoration-color`（底線色）／`::placeholder`／`.SearchInputIcon`（圖示）／
`.MethodParamSep`（分隔符號）—— **全部是裝飾與佔位**，
那些用途 WCAG 本來就不要求 4.5:1。

原站真正的「次要文字色」是 `--gray-t1`：淺 **#767676** / 深 **#b3b3b3**，
用在 `.QuickNavList` / `.MobileNavHeading` 這些**真的在閱讀的文字**上。

✅ 本份取 **#6b6b6b**（白底 5.33、`#f9f9f9` 底 5.06）——
因為 muted 也用在 `.pb-cap` 的 `<dt>`，而那塊的底是 `--pb-bg-subtle` (#f9f9f9)，
用 #767676 只有 4.31 **仍然不到 AA**。
🔴 **要算在真正會出現的底色上，不是算在頁面底色上**（G-174）。

⚠️ 深色側原本的 #999999 其實已經過 AA（黑底 7.37），`dark` 輪也是 `lowContrast: none`
—— **但仍然改成 #b3b3b3**，因為兩個主題的 token 必須是**同一個角色**，
否則「muted 是什麼」在淺色是裝飾色、在深色是文字色，
下一個人加元件時無從判斷該不該用它（G-41）。

---

## ⚠️ 誠實記錄（不補的空洞與未照辦的建議）

### ① `scrollbar-gutter` 原站 0 處 —— 不補

第 1 份（`radix-input`）有 2 處。本份的原站**一處都沒有**
（實測四個捲動容器的 `scrollbar-gutter` 全是 `auto`），所以不補。
🔴 補一個原站沒有的東西，等於把「我的設計」寫成「原站的設計」。

### ② draft 的間距尺標不採用

`draft.json` 報基數 4（信心 **0.66**）尺標 `[2,3,4,6,8,10,12,16,24]`。
🔴 **3 與 10 不是尺標上的階**：它們來自 `.SelectItem` 的格線值
（`10px 16px 6px auto 28px`）與 `.DemoTab` 的 `padding: 4px 12px 5px`
（下內距多 1px 是補償底線的視覺重心）。

✅ 改用原站 CSS 裡**真的宣告出來**的 `--space-4 / 8 / 12 / 16 / 24` 系列
（G-155：數字對上不等於來源對上）。

### ③ extract 說「2 組 keyframes 可完整複製，務必寫進特徵 CSS」—— 未照辦

`accordion-overscroll-overlay` 與 `table-cell-overscroll-overlay` 是
**橫向溢出時在邊緣淡入漸層遮罩**的實作細節，屬於「捲動溢出提示」這個
**別的維度**（已被 `agent-reel` / `relay-passage` 涵蓋）。
搬進來會稀釋識別度（G-88 / G-90）。

### ④ `#11212C` 聲明排除（`excludeColors`）

它是 `--color-line-highlight`（程式碼區塊的行高亮底色），
五個使用它的選擇器**全部在 `pre` 裡**。
它排進 backgrounds 前五名只是因為這個文件站滿版都是程式碼區塊 ——
那不是設計系統的色彩角色。

### ⑤ 主張 3 的「混合裝置」是規格推論，不是實測

headless 的觸控模擬是整組切換的，做不出
`pointer: fine` ＋ `any-pointer: coarse` 這個組合（工具限制，G-68）。
🔴 **實測到的只有「這個分支真的生效」（14px → 16px）**，
以及**從 CSSOM 讀到 `.pb-field` 落在 2 個 `any-pointer` 區塊、0 個純 `pointer` 區塊**。

---

## 檔案

```
bundles/pointer-branch/
├── styles.css                     單一入口（🔴 @import 順序有意義）
├── .no-webfonts                   零載入的理由（原站三套字型都是商用零售）
├── tokens/
│   ├── colors.css                 色彩（🔴 互動層必須成對兩階 c1/c2）
│   ├── scale.css                  尺標 / 圓角 / 動態 / 字體
│   └── input.css                  🔴 **本份的識別度：六個能力分支**
├── components/
│   ├── layout.css                 基礎元素與版面（不碰能力）
│   ├── components.css             元件基線（不碰能力）
│   └── components.bundle.js       9 個元件 ＋ 兩支稽核
└── examples/
    ├── home.html                  文件站版面
    └── ui-kit.html                九區示範（含能力顯示器）
```

### `components.bundle.js` 的兩支稽核

| 函式 | 行為 | 為什麼 |
|---|---|---|
| `assertNoJsInputDetection()` | 🔴 **throw** | 用 JS 判斷裝置能力與本主題矛盾，而且在混合裝置上永遠錯一半（「有觸控能力」≠「現在正在用觸控」）。**這一條沒有合理例外** |
| `auditPairedBranches()` | 回報不 throw | 找出「只有 hover 分支、沒有替代路徑」的選擇器。使用者可能刻意只給 hover（純裝飾的游標效果），所以不 throw |

🔴 `auditPairedBranches` 認**兩種**替代路徑：`:active` 取代（按鈕走這條）
與**無偽類的基礎規則**（連結走這條，永久顯示底線）。
⚠️ 第一版只認 `:active`，於是把 `.pb-link` **誤報成缺口** ——
照它「修」會讓連結在觸控上失去可點性的訊號，正好與本份的立場相反（G-16 的方向）。

✅ 兩個方向都實測過：植入「拿掉按鈕的 active 分支」→ 它報
`hoverOnlySelectors: ['.pb-btn,[data-comp="button"]']`；還原 → 回到 `[]`。
⚠️ 它另有 `trustworthy` 欄位（走訪 ≥5 張表且無 SecurityError）——
走訪不到樣式表時 `hoverOnlySelectors: []` 是「沒數到」不是「沒問題」（G-71）。

---

## 第 3 份要補什麼（如果以後擴配額）

本維度的兩份已經各自回答了「加多少」與「換什麼」。還沒碰到的：

- 🔴 **`(pointer: none)` 真的當主場景的站** —— 電視／車機介面。
  本份只補寫了一個分支，**沒有任何原站實測值**
- **`scrollbar-gutter` 當系統在用的站** —— 兩份合計只有 2 處（都在第 1 份）
- ⚠️ **不要**拿「有用 `@media (hover: hover)` 的站」來填 ——
  capture 側 754 處意味著幾乎每個站都有，那是 reset 不是設計系統
