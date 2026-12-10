# Snap Compass

> **「現在在第幾張」這件事，由每一張自己回答。**

拆解自 [chrome.dev/carousel](https://api.example.com/carousel/horizontal/cards/)
（Chrome 團隊的 CSS carousel 展示庫），擷取 2026-10-05。
風格分類 `ua-generated-ui` —— **第 2 份（2/2）**。

---

## 這一份與第 1 份的分界

`ua-generated-ui` 的第 1 份是 [`agent-reel`](../agent-reel/)（拆自 utilitybend.com），
講的是**控件由溢出長出來** —— 瀏覽器依**容器**的溢出狀態生成方向鍵、
並自己算 `:disabled`。

本份講的是下一層：**容器裡的每一項各自知道自己有沒有被 snap 住。**

```css
.sc-slide { container-type: scroll-state; }

@container not scroll-state(snapped: inline) {
  .sc-card figcaption { transform: translateY(100%); }
}
```

🔴 讀法：**每一張卡片各自是一個容器**，各自回答
「我現在是不是被吸附在位的那一張」。

沒有任何一段程式碼在算「現在是第幾張」——
**連「現在是第幾張」這個概念都不存在**，
只有五張卡片各自知道自己的狀態。

⚠️ 對照第 1 份用的 `scroll-state(stuck: top)`：
那是問容器「黏住了沒」，**一個容器一個答案**。
本份是 `snapped: inline`，**N 個項目 N 個答案**，而且隨捲動連續變化。
→ 是 `scroll-state` 的**另一種用法**，不是同一個機制的第二個樣本。

### 覆蓋面的實測對照

| 機制 | agent-reel | 本份 |
|---|---|---|
| `scroll-button` | 48 | 19 |
| `::scroll-marker` | 9 | 11 |
| `scroll-marker-group` | 11 | 5 |
| `target-current` | 16 | 2 |
| `scroll-state` | 18 | 4 |
| `anchor-name` | 17 | 1 |
| `interpolate-size` | 10 | **0** |
| `::details-content` | 19 | **0** |
| **`scroll-state(snapped)`** | **0** | **4** ← 本份獨有 |

🔴 **第 1 份在多數機制上覆蓋得更廣** —— 本份不是「更完整的版本」。
它值得收的理由只有一個：`snapped` 這個用法第 1 份完全沒有，
而它是「狀態屬於項目而不是屬於容器」的唯一樣本。

---

## 實測證據

全部來自 CDP 開真瀏覽器量，不是讀 CSS 推論的（G-121 / G-27）。

### 控件真的算繪出來了

`scripts/_uc-live-2026-10-05.mjs` ——
偽元素沒有 DOM 節點，只能用
`getComputedStyle(el, '::scroll-button(right)').content !== 'none'` 判斷：

```
::scroll-button(right)  44x44  content="arrow_forward" / "Scroll Right"
::scroll-button(left)   44x44  content="arrow_back" / "Scroll Left"
::scroll-button(up)     44x…   ::scroll-button(down)  44x…
::scroll-marker × 5     14x14  content="" / attr(data-label)
                               實測讀出 Cyber Jumper / Jam Strut /
                               Mechanical Love / Waiting Patiently /
                               New Beginnings Are Beautiful
捲動容器  scrollWidth=3549  clientWidth=1138
          scroll-marker-group=before links
          scroll-snap-type=x mandatory
```

🔴 **DOM 裡一顆輪播按鈕都沒有**（37 個按鈕候選全是導覽連結與 logo）。

### `:disabled` 真的由 UA 算 —— 兩個方向都量到端點

`scripts/_uc-end-2026-10-05.mjs`：

```
起點         scrollLeft=251/2411
  ::scroll-button(left)   opacity .25  cursor not-allowed
  ::scroll-button(right)  opacity 1    cursor pointer

逐步捲到底   scrollLeft=2161/2411
  ::scroll-button(left)   opacity 1    cursor pointer
  ::scroll-button(right)  opacity .25  cursor not-allowed
```

✅ 完全對調 ⇒ `disabled` 真的由
「還能不能往那個方向捲」算出來。

⚠️ **第一次量錯了，記下來避免重犯**：
用 `el.scrollLeft = el.scrollWidth` 想跳到底，
被 `scroll-snap-type: x mandatory` 拉回 2144/2411 ——
**沒有真的到底**，所以 right 鍵還是 pointer。
🔴 只量那一次會以為機制不成立；
而只量起點那一側的話，「left 永遠 disabled」也會通過。
**必須一步一步 `scrollBy` 到真的不能再動。**

### 全站沒有影子狀態

```
IntersectionObserver        0
addEventListener('scroll')  0
```

---

## 🔴 來源誠實度：色票與動畫不是這份的識別度

`scripts/_uc-openprops-2026-10-05.mjs` 拿 unpkg 上的 Open Props 正本逐一比對：

| | 數量 |
|---|---|
| 站上自訂屬性 | 602 |
| 🔴 Open Props 預設 | **555（92%）** |
| ✅ 第一方 | 47（8%） |
| 站上 `@keyframes` | 25 |
| 🔴 借來的 | **23** |
| ✅ 第一方 | 2（`scale-in-and-out`、`offscreen-inert`） |

`#212529` / `#343A40` / `#91A7FF` 都是 Open Props（gray 階承自 Open Color）
的預設值；accent `#663399` 就是 `rebeccapurple`。

> 🔴 **這個比例與被否決的 `valtown` 同型**
> （283 個 `:root` 變數只有 11 個第一方，其餘 272 是 Tailwind v4 預設 → G-7 來源污染）。
>
> **本份沒被否決的理由是：識別度在機制層，而機制層實測 100% 第一方。**
> `scroll-button` / `scroll-marker` / `scroll-marker-group` / `anchor-name` /
> `position-anchor` / `target-current` / `scroll-state`
> 在 Open Props 裡命中數全部是 **0**。

⚠️ **`extract.mjs` 的 signature 欄要求「21 組自訂動畫務必寫進特徵 CSS」——
本份刻意不照做。** 那 21 組有 19 組是 Open Props 的
（`fade-in` / `scale-up` / `shake-x` / `slide-in-*` …），
照抄就是把別人的預設值寫成本站的設計決策。
唯一收進來的是 `scale-in-and-out`，因為它掛在 `::scroll-marker` 上。

---

## 五個容易抄壞的地方

全部是「壞了但不會報錯」的那種。

### ① 前後兩個半屏空白不能省

```css
.sc-reel::before, .sc-reel::after { content: ""; inline-size: 50cqi; }
```

沒有它們，第一張與最後一張**永遠無法被 `center` 對齊** ⇒
永遠不是 `snapped` ⇒ 它們的說明文字永遠收著，而且沒有任何訊號。

### ② `scroll-snap-type` 要 `mandatory` 不能 `proximity`

整個主張建立在「一定有某一張是 snapped」之上。
`proximity` 會讓卡片停在兩張之間 ⇒ 全部 `snapped` 為假 ⇒
所有說明同時縮起來，看起來像壞掉而不像設計。

### ③ `scroll-snap-stop: always` 不能省

少了它，快速滑動會一次掠過好幾張 ——
被跳過的那些**從來沒有 snapped 過**，說明文字沒展開過。

### ④ 🔴 查詢要寫成 `not`，不能寫成正向

```css
/* ✅ 本份的寫法 */
@container not scroll-state(snapped: inline) {
  .sc-card figcaption { transform: translateY(100%); }
}

/* ❌ 看起來等價，實際是無障礙災難 */
@container scroll-state(snapped: inline) {
  .sc-card figcaption { transform: none; }
}
```

差別在**不支援的瀏覽器**：
❌ 那版的查詢不成立 ⇒ `transform: none` 不套用 ⇒
說明文字**永久藏在卡片下緣**。
✅ 這版的預設狀態是展開，降級時拿到完整內容。

🔴 **判準：預設狀態（還沒 snap、或不支援）必須是「資訊看得見」。**

### ⑤ 圓點帶的 44px 高度是點擊區不是裝飾

圓點視覺上只有 14×14，可點區域由
`::scroll-marker-group` 的 `block-size: 44px` ＋ padding 撐出來。
拿掉那行，點擊目標就縮成 14px（WCAG 2.5.5 不過）。

---

## 圖示：3.2MB 的字型換四個箭頭，本份不照抄

原站：

```css
&::scroll-button(right) { content: "arrow_forward" / "Scroll Right"; }
@font-face { font-family: "Material Symbols Outlined";
             font-display: block;
             src: url("/carousel/material-symbols.woff2"); }
```

實測那個 woff2 **3,246,900 bytes**，而只用到六個字符。

🔴 更重要的是它有一個**不報錯的壞法**：
`content` 的值是**字面文字**，靠 ligature 才變成箭頭。
字型沒載到時，44×44 的圓圈裡會出現「arrow_forward」這串英文字。
而 `font-display: block` 讓它先隱形再出現 ——
**本機快網路測不出來**，只在慢速網路或會擋外部資源的匯入環境現形。

✅ 本份用 Unicode 幾何箭頭（`▸ ◂ ▾ ▴`），零字型依賴，
**壞法被移除而不是被容忍**。
🔴 無障礙名稱照樣保留（`content: var(--sc-icon-next) / "下一張"`）——
`▸` 對螢幕閱讀器沒有意義，後半段才是按鈕的名字。

詳見 [`.no-webfonts`](.no-webfonts)。

---

## 不支援時會拿到什麼

🔴 這一段是本份與「規格示範夾具」型來源的分界（G-143）。

| 不支援的東西 | 降級結果 |
|---|---|
| `::scroll-button()` | 可以用手指滑 / 鍵盤捲的容器（`tabindex="0"`） |
| `::scroll-marker` | `@supports not selector(::scroll-marker)` 顯示一排真的連結 |
| `scroll-state` | 說明文字**一律展開** |
| `light-dark()` | 瀏覽器不支援 `color-scheme` 的話落到淺色 |
| `anchor-name` | 圓點帶退回文件流（在容器下方） |

`forced-colors: active` 另外處理：
🔴 作用中的圓點改用系統 `Highlight` ——
否則高對比模式下「現在在第幾張」完全看不出來，
而那是這個分類**唯一不能丟的資訊**。
`:disabled` 也不能只靠 `opacity`（系統會把顏色拉回高對比），
改用 `GrayText`。

---

## 元件庫的紅線

`components/components.bundle.js` 在**載入時**掃描自己的原始碼，
違反主張就 `throw`（不是 warn —— 警告會被忽略，
而這個錯誤在功能正常時看不出來）：

| 禁用 | 因為 CSS 已經在做 |
|---|---|
| `addEventListener('scroll')` | `::scroll-button:disabled` |
| 讀 `scrollLeft` / `scrollWidth` / `clientWidth` | 同上 |
| `IntersectionObserver` | `:target-current` / `scroll-state(snapped)` |
| `currentIndex` / `activeIndex` | 「第幾張」不該存在於 JS |
| `.is-active` / `.is-current` | `:target-current` |

✅ JS 只剩三件 CSS 做不到的事：
① 產生帶正確溢出條件的 DOM
② 掛 `data-label`（`::scroll-marker` 的名稱來自 `attr(data-label)`）
③ 開 `<dialog>`（`showModal()` 是**動作**；關閉交給 `closedby="any"`，那才是狀態）

**負向控制**：`scripts/verify-snap-compass-assert.mjs` ——
逐一植入七種違規，每一種都必須 throw；還原後必須靜默。**12/12 通過。**
🔴 兩個方向都測，因為「永遠都 throw」也會讓單向測試全綠。

---

## 用這套系統時

**該做：**
- 項目數不確定時放心用 —— 少於 2 個就沒有控件，那是正確行為
- 每一項都給 `data-label`，那是圓點的無障礙名稱
- 需要「當前項目」的樣式時用 `:target-current` 或 `scroll-state(snapped)`
- 要新的狀態查詢前，先問「瀏覽器是不是已經知道這件事」

**不該做：**
- 🔴 不要補 prev/next 按鈕的 DOM —— 會與 UA 生成的那組同時存在
- 🔴 不要用 JS 算 `currentIndex` 去同步圓點
- 🔴 不要把 `@container not scroll-state(...)` 改成正向寫法（見上面④）
- 🔴 不要內嵌 Material Symbols「讓它更像原站」—— 會帶回 3.2MB 與靜默壞法
- 不要把色票當成這份的識別度（92% 是 Open Props 預設）

---

## 檔案

```
snap-compass/
├── styles.css                    基底 ＋ 五個 @import
├── .no-webfonts                  為什麼不內嵌字型（含原站 3.2MB 圖示字型的分析）
├── tokens/
│   ├── colors.css                🔴 每個值都標 [繼承] / [第一方]
│   ├── scale.css                 44px / 14px 的理由（無障礙不是美感）
│   └── fonts.css                 零 web font ＋ Unicode 箭頭
├── components/
│   ├── components.css            🔴 六個機制的實作，整份的核心
│   ├── layout.css                1024px 斷點 ＋ dialog 側欄 ＋ :target-current 目錄
│   └── components.bundle.js      10 個元件 ＋ 載入時自我稽核
├── examples/
│   ├── home.html                 首頁示範
│   └── ui-kit.html               全元件 ＋ 機制對照表
└── assets/
    ├── preview-home.png
    └── preview-ui-kit.png
```

## 驗證腳本

| 腳本 | 驗什麼 |
|---|---|
| `_uc-live-2026-10-05.mjs` | 偽元素真的算繪 ＋ unsupported banner 是否隱藏 |
| `_uc-end-2026-10-05.mjs` | 🔴 `:disabled` 兩個方向都量到端點 |
| `_uc-openprops-2026-10-05.mjs` | 🔴 G-7：Open Props 污染比例 |
| `_uc-fixture-2026-10-05.mjs` | 是「可取用的 UI 語言」還是規格示範夾具（G-143） |
| `_uc-warn-2026-10-05.mjs` | preflight 兩條 WARN 的根因 |
| `verify-snap-compass-assert.mjs` | 元件庫自我稽核的負向控制（12/12） |
