# Carbon Enterprise

> 企業中性（`corporate-neutral`）。拆解自 [ibm.com](https://api.example.com/)，**2026-08-28 重抓重建**。
> **這是實際企業產品站，不是設計獎站。**

純白畫布、骨架直角、單一電光藍。層次靠 1px 髮絲線與底色分階，
**整套系統沒有一個 `box-shadow`**。

> ⚠️ **本份已於 2026-08-28 依重抓的乾淨樣本重建，2026-08-29 再依四份 probe 補齊。**
> 初版（08-27）建立在污染的擷取樣本上 —— IBM 的按鈕是 Web Components
> （`<c4d-button>`，樣式在 shadow DOM），舊擷取器抓不到，於是把地區切換 modal
> 與 Marketo 表單的樣式當成 IBM 的設計寫了進去。三處已更正，
> 見文末〈初版的三處錯誤與更正〉。
>
> **08-29 這一輪補的是四份 probe**（page-patterns / interactive / responsive /
> theme-modes）—— 08-28 重建時這四份資料**完全不存在**。
> 深色色票因此重新對上原站的 228 個 `--cds-*` 變數，修正 8 處無出處的值；
> 見文末〈舊版與新資料的對照（2026-08-29 重建）〉。

---

## 這套系統在做什麼

它跟 Library 裡的 **GDS Civic** 同屬「企業中性」，但可信賴感的來源完全不同：

| | GDS Civic | Carbon Enterprise |
|---|---|---|
| 可信賴感來自 | 高對比、大字、拒絕裝飾 | 網格紀律、單一強調色、克制的輕量字 |
| 標題字重 | **700** 粗體 | **300** 細體 |
| 層次手法 | 邊框 + 留白 | 底色分階（白 → `#F4F4F4`）+ 髮絲線 |
| 強調色 | 藍（連結）＋綠（按鈕）**分工** | **只有一個藍**，連結與按鈕共用 |
| 焦點狀態 | 黃底黑字（撞上去就看到） | 雙層 inset 環（安靜但精確） |
| 網格 | 單欄 990px | **16 欄** 1408px |
| 內文字級 | 19px（為視力較弱者放大） | 16px |

**兩者的世界觀差異**：GDS 假設使用者是「來辦一件事就走的陌生人」，
所以每個決定都往「不可能看不見」推。Carbon 假設使用者是「每天用八小時的專業人員」，
所以每個決定都往「不打擾、可預測、密度高」推。

**適用**：B2B SaaS、企業內部系統、雲端主控台、身分／稽核／監控類介面 ——
任何需要「大而穩」而非「新而炫」的場合。

**不適用**：需要情緒感染力的行銷頁、消費性產品、個人品牌。這套系統刻意沒有情緒。

---

## 三個關鍵手法

### 1. 只有一個彩色

實測 10 色色票裡 **8 色是中性灰階**，唯一的彩色是 `#0F62FE`。
連結、主要 CTA、焦點環、h3 標題全用它。

次級按鈕不是「淡一點的藍」。ibm.com 首頁上實際量到的次級按鈕是
**tertiary：透明底 + 1px `#0F62FE` 邊框 + `#0F62FE` 文字**
（`<c4d-button-group-item>`），hover 時整顆填滿藍底白字。

另有一個 **secondary：深灰 `#393939`** 底白字，用在 masthead 與
密集的產品 UI（原站 `.cds--masthead` 的 `--cds-button-secondary` 實測值）。

兩者共通的原則：**Carbon 拒絕用第二個藍做次級**，那會稀釋品牌唯一色的力道。
要嘛抽掉底色只留框（tertiary），要嘛換成中性灰（secondary）。

```css
/* ✗ 這是最常見的破壞方式 */
--color-accent-secondary: #4589FF;   /* 第二個藍 */
```

### 2. 層次靠底色分階，不靠陰影

```
白 #FFFFFF  →  灰 #F4F4F4  →  灰 #E0E0E0
   card          panel         table header
```

每疊一階就是往上浮一層。這是整套系統做深度的**唯一**手法。
`styles.css` 全域把元件的 `box-shadow` 設成 `none`，避免外部樣式偷偷加回來。

### 3. 焦點是雙層 inset 環

```css
.ce-btn:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 1px var(--color-focus),
              inset 0 0 0 2px var(--color-bg);
}
```

兩層的用意：**元件底色跟焦點色接近時也描得出來** ——
藍色按鈕上的藍色焦點環，靠中間白色那層分開。

畫在元素**內部**（`inset` / `outline-offset: -2px`），
所以 Tab 過去時版面不會跳。這是資訊密集介面的必要條件。

---

## 最容易做錯的三件事

### h1 是 `font-weight: 300`

53px 的巨大標題配細體，是 Carbon 的排版簽名。
**改成 600 會立刻變成另一家公司**，比配色錯還明顯。

### 按鈕 padding 左右不對稱

```css
padding: 12px 63px 12px 15px;   /* 不是筆誤 */
```

Carbon 的按鈕文字**靠左對齊**，右側留 63px 給尾隨圖示。
沒有圖示時那塊空間也留著 —— 這讓一排按鈕的文字起點對齊，而不是各自置中。

原站的算式（`.cds--btn`）：

```css
padding-inline-end:   calc(var(--density-inline-normal) * 3 + 0.9375rem);  /* 63px */
padding-inline-start: calc(var(--density-inline-normal) - 0.0625rem);      /* 15px */
```

需要真的置中時用 `.ce-btn--compact`（例如純圖示按鈕）。

### 介面小字的字距是「正的」

```css
letter-spacing: 0.16px;   /* 14px 介面字 */
letter-spacing: 0.32px;   /* 12px caption */
```

不是負字距。這是 Carbon 為小字可讀性做的精密調整。
越小的字，字距越開 —— 拿掉的話按鈕文字會擠在一起。

---

## 檔案結構

```
carbon-enterprise/
├── README.md                    本檔
├── styles.css                   統一入口（@import 各 tokens）
├── tokens/
│   ├── fonts.css                IBM Plex Sans/Mono + Noto Sans TC（已內嵌）
│   ├── colors.css               色彩階梯 + 語意角色 + 深淺主題
│   ├── spacing.css              4px 尺標、16 欄網格、元件高度尺標
│   ├── typography.css           字級與語意排版類別
│   └── motion.css               Carbon 動效曲線、骨架動畫、進場
├── components/
│   ├── components.css           15 個元件的樣式
│   └── components.bundle.js     零相依 vanilla JS，window.CarbonEnterprise
├── examples/
│   ├── home.html                首頁範例
│   └── ui-kit.html              全元件與 token 展示（含深淺切換）
└── assets/fonts/
    ├── ibm-plex-sans/           6 檔 / 134KB
    ├── ibm-plex-mono/           10 檔 / 64KB
    └── noto-sans-tc/            105 檔 / 4.0MB
```

**IBM Plex Sans 是 OFL 授權**（Google Fonts 有），所以不需要找替代品 ——
這在 Library 裡很少見，大部分企業站的字體都是專有的。

字型已內嵌為本地 `@font-face`，零外部請求。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<script>
  CarbonEnterprise.theme.restore();   // 沒存過偏好就跟隨系統
  el.innerHTML = CarbonEnterprise.Button({ label: '開始使用', variant: 'primary' });
  CarbonEnterprise.initMotion();
</script>
```

### 元件（15 個）

| 元件 | 用途 |
|---|---|
| `Button` / `ButtonSet` | 五種 variant，四種尺寸；ButtonSet 自動加髮絲分隔線 |
| `Card` / `Panel` / `Tile` | 三個層級：平放 / 疊一階 / 可點 |
| `Input` / `Field` | 只有底線的輸入框；Field 含標籤、輔助文字、錯誤訊息 |
| `Tag` | 五色，深淺主題各自定義（底色不反轉） |
| `Nav` / `Header` | 64px 導覽列 + 底部髮絲線 |
| `Breadcrumb` | 斜線分隔 |
| `DataTable` | **企業中性的主場**：固定列高 + 髮絲線 + hover |
| `Notification` | 左側 3px 語意色條，底色維持中性 |
| `Swatch` | UI Kit 用色票格 |
| `Skeleton` | Carbon 的來回抹動骨架 |

`CarbonEnterprise.create.<元件>()` 回傳 DOM 節點而非字串。

---

## Token 對照表

### 色彩

| Token | 值 | 用途 | 白底對比 |
|---|---|---|---|
| `--color-accent` | `#0F62FE` | 唯一品牌色 | 5.0 ✓AA |
| `--color-accent-hover` | `#0050E6` | hover | — |
| `--color-accent-active` | `#002D9C` | active | — |
| `--color-ink` | `#161616` | 主文字 | 18.1 ✓AAA |
| `--color-ink-muted` | `#525252` | 次要文字 | 7.81 ✓AAA |
| `--color-layer` | `#F4F4F4` | 疊一階 | — |
| `--color-border` | `#E0E0E0` | 髮絲線 | — |
| `--color-border-strong` | `#8D8D8D` | 輸入框底線 | 3.32 ⚠ 不可當內文 |
| `--color-btn-secondary` | `#393939` | secondary 按鈕底（產品 UI） | 11.55 ✓AAA |

### 尺寸

| Token | 值 | 用途 |
|---|---|---|
| `--size-height-sm` | 32px | 小型輸入 |
| `--size-height-md` | 40px | 預設輸入 |
| `--size-height-lg` | 48px | 標準 CTA |
| `--size-height-xl` | 64px | 導覽列 |
| `--space-*` | 4/8/16/24/32/48/64/96 | 4px 基數 |
| `--grid-columns` | 16 → 8 → 4 | 桌機 / 平板 / 手機 |
| `--container-max` | 1408px | 內容最大寬 |
| `--radius-none` | 0 | 骨架層：區塊、導覽、表格、輸入框（實測 403 個，93%）|
| `--radius-sm` | 4px | 內容層：按鈕、圖磚、案例卡（實測 13 個，全是 IBM 自己的元件）|

### 動效

| Token | 值 | 用途 |
|---|---|---|
| `--ease-productive` | `cubic-bezier(0.2,0,0.38,0.9)` | 介面操作、狀態切換 |
| `--ease-expressive` | `cubic-bezier(0.4,0.14,0.3,1)` | 進場、離場 |
| `--dur-fast-01` | **70ms** | 最常用。快到幾乎沒感覺，這是刻意的 |
| `--dur-mod-02` | 240ms | 展開、面板 |

企業工具的動效不該讓人等。它只負責告訴你「狀態換了」，不負責表演。

---

## Do's and Don'ts

**Do**

- 大標題一律 `font-weight: 300`
- 用底色分階與 1px 髮絲線做層次
- 按鈕文字靠左，右側留圖示空間
- 介面小字加 `letter-spacing: 0.16px`
- 轉場用 70ms + productive easing

**Don't**

- ✗ 在骨架層（區塊、導覽、表格、輸入框）加圓角
- ✗ 用 `box-shadow` 做卡片浮起
- ✗ 加第二個藍色
- ✗ 用暖色做版面配色（橘/黃/紅只能是語意狀態）
- ✗ 標題加粗到 600 以上
- ✗ 負字距
- ✗ 按鈕文字置中

---

## 內頁版面規則（probe-pages 實測）

`captures/ibm/page-patterns.json`，2026-08-29，視窗寬 1440px，取樣 5 頁
（`/`、`/us-en`、`/sa-ar`、`/de-de`、`/ca-en`）。

| 頁面 | 主容器 | 佔視窗 | 行寬中位數 | h1 | h2 | aside | footer 高 | 內文字數 |
|---|---|---|---|---|---|---|---|---|
| `/` | 1440px | 100% | 268px | 54px ×1 | 54px ×4 | 無 | 633px | 3248 |
| `/us-en` | 1440px | 100% | 276px | 54px ×1 | 54px ×4 | 325px | 633px | 3724 |
| `/sa-ar` | 1440px | 100% | 268px | 54px ×1 | 54px ×4（另 h3 32px ×1）| 325px | 661px | 4126 |
| `/de-de` | 1440px | 100% | 268px | 54px ×1 | 54px ×5 | 325px | 757px | 6249 |
| `/ca-en` | 1440px | 100% | 268px | 54px ×1 | 54px ×4 | 325px | 689px | 3679 |

**內頁跟首頁哪裡不一樣 —— 答案是「幾乎沒有不一樣」，這本身就是結論。**

1. **標題級距在所有頁面完全一致**：h1 一律 54px 且**每頁只有一顆**，
   h2 一律 54px。不像 GOV.UK 那種「首頁 h1 64px、內頁一律 48px」的雙套規則。
   Carbon 的市場頁是**同一個區塊模板換內容**，不是每頁重新排版。
2. **主容器一律 100% 視窗寬（1440px），沒有置中的 max-width 收束。**
   ⚠ 這跟 `--container-max: 1408px` 不矛盾：1408px 是**區塊內部**的網格容器寬，
   外層區塊仍然滿版。本 bundle 的 `.ce-container` 就是後者。
3. **唯一的頁面差異是 `<aside>`**：`/` 沒有，其餘四個地區首頁都有一條
   **325px 寬 × 28px 高**的窄欄（推測是地區／語言提示列，probe 只量到尺寸，
   沒有量它的內容）。
4. **footer 高度隨語言變動 633 → 757px**（德文最高，`/de-de` 內文字數也最多 6249）。
   ⚠ 這是**多語系的長度膨脹**，不是版面規則的差異。Carbon 的頁尾是流動高度，
   不能寫死。

⚠ **`measure` 是 px 不是字元數。** 268px 是「內文超過 80 字的 `<p>` 元素寬度的
**中位數**」。ibm.com 首頁沒有長篇文章，這 268px 反映的是卡片／頁尾裡的短段落，
**不代表 Carbon 的建議行寬**。本 bundle 沒有依它設任何 token。

| h2 的量測要注意 | |
|---|---|
| probe-pages | 首頁第一顆 h2 = **54px** |
| capture（computed.json） | 抽樣到的 h2 = **32px** |

兩邊都對：probe 取的是 **DOM 裡第一顆** h2（hero 區的巨大標題），
capture 取的是**代表性樣本**。所以 `typography.css` 的 h2 = 32px 維持不變，
54px 那顆屬於 hero 的展示字級。**這是「同一個標籤有兩種用途」，不是資料衝突。**

---

## 互動元件（probe-interactive 實測）

**已探測，可用結果為空。而且已知這是工具的限制，不是 ibm.com 上沒有這些元件。**

`captures/ibm/interactive.json`，2026-08-29。19 個候選觸發器全部點過，
回傳 2 筆，**兩筆都被自動判定標為 `looksReal: false`，人工複驗後也都不採用**：

| # | 宣稱的類型 | 抓到的東西 | `rejectReasons` | 判定 |
|---|---|---|---|---|
| 1 | 展開內容（手風琴） | `div.tc-content`，1440×167 @(0,733)，`position: relative`、z-index 9999999、白底、`shadow rgba(0,0,0,.25) 0 2px 12px 2px`、padding 32px | `position: relative` 且與觸發器**無 `aria-controls` 關聯**，可能是頁面既有區塊 | ❌ 不採用 |
| 2 | Tooltip | `<c4d-card-heading>`，276×22 @(32,164)，`background: transparent`、無邊框、無陰影、radius 0、padding 0 | **沒有任何可見樣式** | ❌ 不採用 |

第 2 筆是 KNOWN-ISSUES #14 記載的招牌症狀 ——
**「無特殊樣式」的浮層不可能是真的浮層**，真面板必有底色、邊框或陰影其中之一。

第 1 筆的 `tc-content` 是頁面本來就在文件流裡的區塊（`position: relative`
不是浮層該有的定位），probe 把「點擊後版面高度改變」誤判成新浮層。

### ⚠ 這不是「IBM 沒有互動元件」

`KNOWN-ISSUES.md` 的 🔴 OPEN 有一條專門記這件事：

> `probe-interactive` 在 ibm 上退步：舊版抓到 1 個、新版 0 個（2026-08-29）
> **狀態：未解。已投入四輪排查（排序／`--max` 截斷／可見性邊界／sticky 捲動）
> 全部無效，先擱置。**

舊版成功抓到的那顆手風琴（`[aria-haspopup] div 1366×24 sticky`）在新版的候選
清單裡**排第 1 位、沒被截掉**，但點下去沒有任何面板出現。
後續在 G-11 找到的線索是 `truste_overlay`（TrustArc cookie 遮罩）會擋住點擊，
但那一輪修正**還沒回頭套用到 ibm 這一站**。

**所以正確的敘述是：ibm.com 站上有 masthead 下拉選單（`cds--header__menu-item`
是實測抓到的按鈕之一，它就是下拉觸發器），只是本次探測拿不到它的浮層樣式。**

**本 bundle 因此不含任何互動浮層的樣式**（Dropdown / Modal / Popover 都沒有），
這是刻意留白，不是遺漏。要補的話請人工複驗後再寫，別拿上表那兩筆去做。

---

## 響應式斷點（probe-responsive 實測）

`captures/ibm/responsive.json`，2026-08-29。

### CSS 宣告的斷點（依規則數）

| 斷點 | 規則數 | 是不是 Carbon 官方網格斷點 |
|---|---|---|
| `min-width: 672px` | **489** | ✅ md |
| `min-width: 1056px` | **465** | ✅ lg |
| `max-width: 672px` | 254 | ✅ md 的下界 |
| `min-width: 1584px` | 225 | ✅ max |
| `min-width: 1312px` | 214 | ✅ xlg |
| `max-width: 1056px` | 120 | ✅ lg 的下界 |
| `min-width: 800px` | 14 | ❌ 單一區塊的自訂值 |
| `min-width: 320px` | 11 | ✅ sm |

### 實測「前後 1px 真的換版」的斷點只有兩個

| 斷點 | 改變了什麼 |
|---|---|
| **800px** | `ul.new-basic-links__list` 一行 1 欄 → **2 欄** |
| **1312px** | 同一個清單 2 欄 → **3 欄** |

⚠ **兩個都發生在同一個元素上。** 首頁的版面骨架在整段寬度區間裡幾乎不動，
真正在換版的只有那一個連結清單。**不要把它讀成「Carbon 只有兩個斷點」。**

### 三個寬度的快照

| 視窗 | 主容器 | 該清單欄數 | h1 | nav | 橫向溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 1 | **42px** | 隱藏 | 0% |
| 768px | 100% | 1 | **42px** | 隱藏 | 0% |
| 1440px | 100% | 3 | **42px** | 隱藏 | 0% |

**h1 三個寬度都是 42px，完全不縮。** 這跟桌機 capture 量到的 53.65px 不同 ——
probe-responsive 抓的是**另一顆** h1（首屏那顆 53.65px 是 hero 的展示標題）。
兩者都是實測值，量的不是同一個元素。

**`nav` 在三個寬度全部 `visible: false`**：ibm.com 的導覽是 Web Component
（`<c4d-masthead>`），`<nav>` 標籤本身尺寸 0×0，probe 因此判為隱藏。
⚠ **這是量測的偽陰性，不是「手機版沒有導覽列」。**

**橫向溢出三個寬度都是 0%** —— 這是這份資料裡最乾淨的一項，代表 Carbon 的網格
在 390px 也不會爆版。

### 本 bundle 的取捨

`.ce-grid` 的 16 → 8 → 4 欄換點用 **1056px / 672px**（規則數最多、也是 Carbon
官方定義換欄的地方），**刻意不採用實測到的 800px** —— 那是首頁某個清單的
區塊自訂值（只有 14 條規則），不是設計系統的斷點。
五個官方斷點已寫成 `--bp-sm/md/lg/xlg/max` 放進 `spacing.css`。

---

## 深淺主題（probe-theme 實測）

`captures/ibm/theme-modes.json`，2026-08-29。

### 原站：`dualTheme: false`

| 探測項 | 結果 |
|---|---|
| `prefersColorScheme` | **false**（沒有 `@media (prefers-color-scheme)` 分支） |
| `classes` | `[]` |
| `storageKeys` | `[]` |
| `attrs` | `["data-theme=\"dark\"]"` ← 只是屬性存在於 CSS 選擇器裡，**沒有任何切換器去寫它** |
| 實測單一主題 | bg `#FFFFFF`（來自 `body`）／ ink `#161616` ／ `isDark: false` |
| 主要背景色 | `#FFFFFF`、`#161616`、`#0F62FE`、`#393939` |

**ibm.com 沒有深淺主題切換功能。** 使用者在原站看到的永遠是淺色。

### 但深色色票的「值」不是猜的 —— 228 個實測變數

probe-theme 從原站載入的 stylesheet 裡讀到 **228 個 `--cds-*` 變數**，
其中就是 Carbon 完整的 **Gray 100 深色色票**。本次據此把 bundle 的深色 token
**逐一對上原站變數名並校正**（`tokens/colors.css` 每行都標了出處）：

| bundle token | 舊值 | 新值 | 出處變數 | `#161616` 上對比 |
|---|---|---|---|---|
| `--color-ink` | `#FFFFFF`（純白） | **`#F4F4F4`** | `--cds-text-primary` | 16.45 ✓AAA |
| `--color-ink-muted` | `#C6C6C6` | `#C6C6C6`（不變） | `--cds-text-secondary` | 10.59 ✓AAA |
| `--color-ink-disabled` | `#6F6F6F` | **`#A8A8A8`** | `--cds-text-helper` | — |
| `--color-accent` | `#4589FF` | **`#78A9FF`** | `--cds-link-primary` | **7.68** ✓AAA（舊值只有 5.41）|
| `--color-accent-hover` | `#5E8FFF`（無出處） | **`#A6C8FF`** | `--cds-link-primary-hover` | 10.62 ✓AAA |
| `--color-accent-active` | `#0F62FE` | **`#4589FF`** | `--cds-border-interactive` | 5.41 |
| `--color-border-tile` | `#4C4C4C`（無出處） | **`#525252`** | `--cds-border-tile-01` | — |
| `--color-btn-secondary-hover` | `#606060`（無出處） | **`#5E5E5E`** | `--cds-button-secondary-hover` | — |
| `--color-danger` | `#DA1E28` | `#DA1E28`（**不變**，見下） | `--cds-button-danger-primary` | — |
| `--color-success` | `#24A148`（沿用淺色） | **`#42BE65`** | `--cds-support-success` | — |
| `--color-info` | `#0F62FE`（沿用淺色） | **`#4589FF`** | `--cds-support-info` | — |

⚠ **`--color-danger` 是唯一「查到新值但刻意不採用」的一項。**
原站深色的 `--cds-support-error` 確實是 `#FA4D56`，但那是**訊號色**；
**底色用**的 `--cds-button-danger-primary` 在深色主題仍然是 `#DA1E28`。
本次一度整組換成 `#FA4D56`，`audit-render` 立刻抓到
`.ce-btn--danger` 的白字對比從 4.55 掉到 **3.35**。
已改成兩路：訊號用 `--cds-support-*`、底色用 `--cds-button-danger-*`
（`--color-danger-surface-hover: #B81921` / `-active: #750E13`）。
**這是 KNOWN-ISSUES #16 的第三次復發，而且是被程式抓到的，不是眼睛看到的。**

**三個舊值（`#4C4C4C`、`#5E8FFF`、`#606060`）在 228 個變數裡一個都找不到**，
是初版自己調出來的。已全部換成有出處的值。

### 底色用的藍仍然維持 Blue 60

深色主題把**文字用**的藍調亮到 `#78A9FF` 之後，那個色**不能拿去當按鈕底色**：
白字放在 `#78A9FF` 上對比只有 **2.35**。
原站的 `--cds-button-primary` 在深色主題**也還是 `#0f62fe`** ——
和本 bundle `--color-accent-surface` 的作法一致（KNOWN-ISSUES #16 / WATCH 條目）。
**這次是拿原站資料反過來驗證了那條規則。**

### 誠實標示

- **「可切換深淺主題」是本 bundle 補的，原站沒有。**
  為什麼要補：這套系統的目標場景是 B2B 主控台，深色是該場景的基本需求；
  而 Carbon 官方本來就出 Gray 100 主題，補它不會偏離設計系統。
- **深色的每一個色值都有原站變數出處**（見上表），不是設計者的偏好。
- **深色的版面規則（間距、圓角、字級）沒有第二套** —— 原站沒有可比對的資料，
  本 bundle 兩套主題共用同一組非色彩 token。

---

## 已知範圍與誠實標示

- **深色主題不是從 ibm.com 拆出來的。** IBM 市場頁本身維持淺色（`dualTheme: false`），
  唯一的深色面是 `#161616` 頁尾。`colors.css` 的深色組**值**取自原站
  stylesheet 裡實測到的 228 個 `--cds-*` 變數（Carbon Gray 100 主題），
  已逐行標註出處；但「可切換」這個功能是本 bundle 補的。詳見〈深淺主題〉段。
- **互動元件（下拉、Modal、手風琴）未收錄。** 已探測，可用結果為空，
  **且已知是工具限制而非站上沒有** —— `KNOWN-ISSUES.md` 的 🔴 OPEN
  有專門條目，四輪排查未解。詳見〈互動元件〉段。
- **首屏的 `three` 3D 動畫抓不到。** 拆解器只拿得到終點樣式。
- **按鈕樣本只有 3 個（`sampleHealth` 未達 5 的門檻），已查證。**
  `captures/ibm/meta.json` → `sampleHealth: { buttons: 3, cards: 10 }`，
  擷取器對此**大聲警告過**。查證結論如下：

  | 抓到的 3 個 | 是什麼 | 是不是真貨 |
  |---|---|---|
  | `c4d-button` | hero 的主要 CTA（藍底白字，352×48） | ✅ |
  | `c4d-button-group-item` | hero 的次級 CTA（透明底藍框，232×70） | ✅ |
  | `cds--header__menu-item` | masthead 導覽項（白底灰字，124×48） | ✅ |

  **三個都是 IBM 自己的元件，沒有一個是第三方。**
  同一次擷取**排除掉 7 類第三方元件**（`thirdPartyExcluded`）：
  `mktoHtmlText mktoHasWidth`、`mktoButton`（Marketo 表單）、
  `geo-modal-close-icon`、`geo-btn geo-btn-secondary-cancel`、
  `geo-btn geo-btn-primary-update`（地區切換 modal）等。
  **初版那三顆「按鈕」正是被這批規則排掉的東西** —— 樣本數從 6 掉到 3
  不是退步，是把髒的清掉了。

  **所以 3 個是「真的只有這麼多可量」，不是「抓不到」。** 但它涵蓋不到
  danger / ghost / disabled —— 那幾個 variant 是依原站 CSS 規則
  （`.cds--btn--*`、`--cds-button-danger-*`）補的，**不是元素實測**。
  卡片樣本 10 個（≥3），健康。
- **`captures/ibm/viewport.png` 裡的地區 modal 尚未清掉。** 擷取器已能正確
  排除第三方元件（`thirdPartyExcluded` 有 7 筆），token 不受影響，
  但截圖與 `colors.backgrounds` 裡的 `rgba(22,22,22,0.5)` 遮罩色仍是髒的，
  **該色刻意未進色票**。

---

## 初版的三處錯誤與更正（2026-08-28）

| # | 初版的主張 | 實際 | 污染源 |
|---|---|---|---|
| 1 | 次級按鈕用深灰 `#393939` | 首頁的次級按鈕是 **tertiary：透明底藍框**。`#393939` 是 masthead/產品 UI 用的 secondary，值本身沒錯但**指錯了對象** | 地區 modal 的 Cancel 鍵 |
| 2 | `padding: 14px 63px 14px 15px` | **`12px` 63px 12px 15px** | Marketo 表單按鈕（字型 Helvetica、圓角 4px，兩項都非 IBM）|
| 3 | 「4px 圓角**全部**來自第三方嵌入」 | 13 個 4px **全是 IBM 自己的**：`c4d-button`、`ibmcom-tile__wrapper`、`cmp-case-study-card-section__card`。對應規則是 `c4d-*::part(container)` 與 `cmp-*`，**沒有一條是第三方的** | 只有 1 個 4px 樣本（Marketo），據此做了全稱推論 |

> ⚠️ 第 3 列最值得記：**不是抄錯數字，是拿單一污染樣本做全稱推論，
> 再用「實測」兩個字把推論包裝成事實。**
> `verify.mjs` / `audit-render.mjs` / `check-bundles.mjs` 三關當時全綠 ——
> 因為它們驗的是「bundle 有沒有自相矛盾」，
> **沒有任何一關問「這些值真的來自原站嗎」**。來源污染只能在擷取階段擋。

---

## 舊版與新資料的對照（2026-08-29 重建）

上一張表是 **08-28 重建**時修掉的「來源污染」三處。
這一張是 **08-29 補進四份 probe 後**才浮出來的矛盾 ——
08-28 重建時**完全沒有 probe 資料**，所以這些是當時查不到的。

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 深色 `--color-accent: #4589FF`，理由「Blue 50，深底上要更亮才過 AA」 | 原站深色的 `--cds-link-primary` 是 **`#78A9FF`**（`#161616` 上 7.68），`#4589FF` 在原站是 `--cds-border-interactive` / `--cds-support-info` | 沒有原站深色資料可查，只好自己挑一階 Blue。**值挑得太保守**（5.41 只到 AA，原站給的是 AAA） |
| 2 | 深色 `--color-accent-hover: #5E8FFF` | `--cds-link-primary-hover: **#A6C8FF**` | `#5E8FFF` **在 228 個 `--cds-*` 變數裡完全不存在**，是自己算出來的中間色 |
| 3 | 深色 `--color-border-tile: #4C4C4C` | `--cds-border-tile-01: **#525252**` | 同上，無出處 |
| 4 | 深色 `--color-btn-secondary-hover: #606060` | `--cds-button-secondary-hover: **#5E5E5E**` | 同上，無出處。差 2 階但方向是對的 |
| 5 | 深色 `--color-ink: #FFFFFF`（純白） | `--cds-text-primary: **#F4F4F4**` | Carbon 深色主題**刻意不用純白**（降低眩光），這是設計決定不是誤差 |
| 6 | 深色 `--color-ink-disabled: #6F6F6F` | `--cds-text-helper: **#A8A8A8**` | 直接沿用了淺色主題的相對關係，方向錯了 —— 深底上的 disabled 要**更亮**不是更暗 |
| 7 | 語意狀態色 danger/success/info 深淺共用一組（`#DA1E28` / `#24A148` / `#0F62FE`） | 深色有獨立的 `--cds-support-*`：**`#FA4D56` / `#42BE65` / `#4589FF`**；但**底色用**的 `--cds-button-danger-primary` 在深色主題**仍是 `#DA1E28`** | 只拆了 `--color-danger-ink` / `--color-success-ink`（文字用），**底色用的那組漏拆**。KNOWN-ISSUES #16 的補強條說「深淺兩套都要拆」，這次沒做滿。⚠ 修正過程中一度整組換成 `--cds-support-*`，`.ce-btn--danger` 的白字對比立刻從 4.55 掉到 **3.35**（audit-render 當場抓到）—— 已改成訊號色走 `support-*`、底色走 `button-danger-*` 兩路 |
| 8 | 沒有任何斷點 token；`.ce-grid` 用 1056 / 672 但沒說出處 | 原站宣告 8 個斷點，`320/672/1056/1312/1584` 是 Carbon 官方值（規則數 11/489/465/214/225） | 值本來就是對的，**但沒有寫下佐證**，下次會被當成隨手挑的數字 |

### 逐項比對後**沒有**矛盾的項目（已核對，不需改）

| 項目 | bundle 的值 | probe / capture 佐證 |
|---|---|---|
| 按鈕 padding | `12px 63px 12px 15px` | 按鈕實測 ×2（`c4d-button`、`c4d-button-group-item`）完全吻合 |
| 按鈕圓角 | `--radius-sm: 4px` | 兩顆按鈕都是 `borderRadius: 4px` |
| 骨架圓角 | `--radius-none: 0` | 圓角分佈 0px × 403（93%） |
| 品牌唯一色 | `#0F62FE` | 背景色統計第 3（`rgb(15,98,254)`）、`--cds-button-primary`、連結色 |
| tertiary 透明底藍框 | 透明底 + 1px `#0F62FE` | `c4d-button-group-item` 實測 `rgba(0,0,0,0)` + `1px solid rgb(15,98,254)` |
| h1 `font-weight: 300` | 300 | 字級實測 h1 `fontWeight: "300"`、53.65px |
| 介面字距 `0.16px` | 0.16px | 按鈕實測 `letterSpacing: 0.16px`；原站 CSS 出現 639 次 |
| 容器最大寬 1408px | 1408px | `spacing.containerMaxWidth: 1408` |
| 16 欄網格 | 16 | `--cds-grid-columns: 16`、`--cds-grid-gutter: 2rem` |
| 動效 70ms / 240ms | `--dur-fast-01: 70ms`、`--dur-mod-02: 240ms` | transition 實測：`0.24s` ×12+8+8、`0.07s` ×4+3+1 |
| productive easing | `cubic-bezier(0.2,0,0.38,0.9)` | transition 實測最高頻曲線 |
| 全系統無陰影 | `box-shadow: none` | 陰影統計只有 1 種且是 `0 0 0 1440px` 白色**填色技巧**，不是陰影 |
| 底色分階 白→`#F4F4F4`→`#E0E0E0` | 同 | `--cds-layer: #f4f4f4`、`--cds-layer-accent: #e0e0e0`、`--cds-border-subtle: #e0e0e0` |
| 骨架動畫 `cds--skeleton` | 已實作 | keyframes 實測（16 個）含 `cds--skeleton` |
| `--color-btn-secondary: #393939` | 保留（產品 UI 用） | 背景色統計第 4（`rgb(57,57,57)`）—— **它在原站真的有立足點，不能刪**（G-8） |

---

## 出處

- 原站：https://api.example.com/
- 設計系統：[Carbon Design System](https://api.example.com/)（Apache 2.0）
- 字體：IBM Plex Sans / Mono（SIL OFL）、Noto Sans TC（SIL OFL）
- 拆解檔：`systems/ibm/DESIGN.md`、`captures/ibm/`

⚠ 本 bundle 為設計手法的學習與重用，**不含任何 IBM 商標或美術資產**。
