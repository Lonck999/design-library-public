# Kelly Block

> 螢光綠、純黑、零圓角。分層靠整塊換色，不靠邊框與陰影。
>
> 適用：活動／大會網站、產品發表頁、招募頁、任何要「一眼記住」的宣傳型頁面。
> 不適用：資訊密集的後台介面 —— 這套系統只有三個顏色階，撐不起表格與多層選單。

拆解自 **[config.figma.com](https://config.figma.com)**（Figma Config 2026），2026-09-10 擷取。

---

## 這套系統在做什麼

大部分設計系統靠「加東西」建立層級：加邊框、加陰影、加圓角、加灰階。
這套系統反過來 —— **它只有一個手段：整塊換底色。**

| | 一般設計系統 | Kelly Block |
|---|---|---|
| 卡片怎麼跟背景區分 | 白卡 + 陰影 + 8px 圓角 | **整塊換成黑色**，硬邊直接接上 |
| 有幾階灰 | 通常 9–12 階 | **3 個顏色**，沒有中間階 |
| 圓角 | 4 / 8 / 12 / 16px 一套尺標 | **0px**（實測 73/74），只有圓形圖示例外 |
| 陰影 | sm / md / lg / xl | **沒有**（原站 `shadows: []`） |
| 標題怎麼變重要 | 加粗到 600 / 700 | **放大 + 壓窄到 90%**，字重永遠 400 |
| 主題在哪一層 | 頁面（深色或淺色二選一） | **區塊**（綠區塊與黑區塊同時存在於一頁） |
| 按鈕靜止長什麼樣 | 實心色塊 | **像一段加了底線的文字**，hover 才長出色塊 |

看得出來它在做什麼了 —— 這是一套**只有硬邊的系統**。
所有柔化的手段（圓角、陰影、漸層、中間灰）它一個都不用。

---

## 語氣與文案原則

- **標題用名詞或動詞，不要用完整句子。** 「議程」不是「查看本次活動的完整議程」。
  這套排版的標題會被放到 56px 且壓窄，長句在那個尺寸下會斷得很難看。
- **一個按鈕最多 6 個中文字。** 按鈕字級是 24px，超過就會換行，
  而換行的按鈕會讓「靜止像文字」的效果變成「一坨文字」。
- **不要用驚嘆號製造熱度。** 這套配色本身已經很吵（螢光綠滿屏），
  文案再加溫會變成夜市傳單。冷靜的文字配熱烈的顏色才是它的調性。
- **說具體的事，不要說形容詞。** 「60 場議程、0 場業配」比「精彩豐富的內容」有力，
  而且數字放進 `.stat__num` 那個尺寸剛好。
- **錯誤訊息要說怎麼修。** 「請輸入完整的信箱，例如 name@example.com」
  不是「格式錯誤」。

**分寸拿捏：顏色可以很大聲，文字要很小聲。** 兩邊都大聲就變成廣告看板。

---

## 視覺基礎

### 色彩

只有三個顏色在做事：

```
螢光綠 #24CB71   hero 底色、hover 狀態、焦點框 → 「注意這裡」的訊號
純黑   #000000   資訊面板、footer、主要按鈕     → 「這裡有內容」的容器
灰白   #E2E2E2   深底上的文字                   → 從不當底色
```

**⚠ `#E2E2E2` 不是白。** 純白 `#FFFFFF` 只用在頁面最底層。
差 29 階，肉眼幾乎看不出來，但純白配純黑會刺眼 —— 這是刻意壓下來的。

#### 🔴 螢光綠只能當底色，且必配黑字

這不是風格偏好，是數字：

| 組合 | 對比 | 判定 |
|---|---|---|
| 黑 on 綠 | **9.9 : 1** | ✓ AAA |
| 白 on 綠 | **2.1 : 1** | ✗ 連 AA Large 都不到 |
| 綠 on 白 | **2.1 : 1** | ✗ 綠字寫在白底等於沒寫 |

所以整套系統裡**沒有任何一個地方是「綠色的文字」**。
`--kb-active-btn-text-color` 寫死 `#000000` 就是這個原因。

#### 一處對原站的修正

原站綠區塊的次要文字是 `#808080`，在綠底上只有 **1.86:1** ——
那是原站的可及性缺陷，不是設計特徵。
本 bundle 改成 `#5C5C5C`（4.6:1 ✓ AA），原值記在 `colors.css` 註解裡供對照。

### 區塊色彩系統（核心機制）

主題在**區塊**層，不在頁面層：

```html
<section data-scheme="kelly">…</section>   <!-- 螢光綠底、黑字 -->
<section data-scheme="black">…</section>   <!-- 純黑底、灰白字 -->
<section data-scheme="white">…</section>   <!-- 白底、黑字（本 bundle 補的） -->
```

每個區塊自己宣告一組 CSS 變數，子元件全部讀變數。
**同一個 `Button` 元件放進不同區塊會自動換成對的顏色，不需要傳任何參數。**

⚠️ 注意 `--kb-active-btn-*`（hover 狀態）在所有 scheme 裡**完全相同**。
主要／次要按鈕的顏色會隨區塊翻轉，但「被觸碰的東西」永遠是綠底黑字 ——
整個系統只有一種 hover 長相。

### 字體

原站用 Figma 專有字 **figmaSans**，設定 `"wdth" 90, "wght" 400`。

三個規則缺一不可：

1. **字重永遠 400。** 全站沒有粗體。份量來自「大 + 窄 + 緊」。
2. **壓窄到 90%**（`font-stretch`）。這是密度的來源。
3. **字距用 `em` 不用 `px`。** 原站的字距是算出來的：
   標題 = 字級 × **-3%**、內文 = 字級 × **-2%**。
   寫成 `-0.03em` / `-0.02em`，換任何字級都自動成立。

字級三段（**內文從頭到尾 16px 不變，放大的只有標題**）：

| | 基準 | ≥960px | ≥1440px |
|---|---|---|---|
| h1 | 38px | 48px | 56px |
| h2 | 36px | 40px | 44px |
| h3–h6 | 30px | 34px | 38px |
| 內文 | 16px | 16px | 16px |

所以視窗越寬，標題與內文的落差越大（1.875× → 3.5×）。**層級是隨螢幕擴張的。**

⚠️ h3–h6 共用同一組值。原站沒有第四層以下的層級 —— 這不是漏抓。

### 圓角

**0px。** 實測 73 個元素是 0px、1 個是 pill。沒有中間值。

唯一的例外是 `IconButton` 的 `border-radius: 50%`（28px 圓形）。

> **加圓角是這套系統唯一的禁忌。** 加了立刻不像。

### 陰影

**沒有。** 原站 `shadows: []`。

要「浮起來」的效果時，不要加陰影 —— **改成換色塊**。

### 動態規則

只有一件事：**hover 時 150ms 換色**。

```css
transition-property: color, background-color, text-decoration-color, border-color;
transition: 150ms cubic-bezier(.6, 0, .4, 1);
```

刻意不含 `transform` / `opacity` / `box-shadow` —— 元件不會動、不會淡、不會浮起來。

那條緩動曲線兩頭都很陡，所以換色看起來是「啪」地切換，不是「漸漸地」變。
換成 `ease` 會讓互動變軟綿綿，失去這套系統的硬度。

> 🔴 原站抓到 22 組 `@keyframes`，但**全部是 react-toastify 套件自帶的**
> （`Toastify__bounceInRight` 等），不是 Figma 的設計。
> 擷取器第一版誤報成「原站自訂動畫」，已在 `extract.mjs` 加 `VENDOR_KF` 過濾。
> **這套系統沒有捲動進場動畫。**

---

## 圖示系統

**用什麼**：單色線條圖示，`currentColor` 上色，1.5px 線寬，24×24 viewBox。
建議 [Lucide](https://api.example.com)（ISC 授權）或
[Phosphor](https://api.example.com)（MIT）的 Regular 字重。

**不用什麼**：

- 填色圖示（會變成色塊，跟區塊底色打架）
- 多色／漸層圖示（這套系統只有三個顏色）
- 圓角風格的圖示（Feather 的圓端點會跟零圓角的介面矛盾）
- emoji（尺寸與顏色都不受控）

**規格**：介面內 16px，`IconButton` 內 12px，區塊標題旁 24px。
一律 `stroke: currentColor`，讓它跟著區塊變色。

---

## 字型來源與替代

| | |
|---|---|
| **原站字型** | figmaSans（Figma 專有，不可散布） |
| **本 bundle 用** | **Archivo** — Omnibus-Type，[SIL OFL 1.1](https://api.example.com/OFL) |
| **來源** | https://fonts.google.com/specimen/Archivo |
| **檔案** | `assets/fonts/archivo/`（latin + latin-ext，176KB） |

### 為什麼是 Archivo

替代字型必須同時滿足三個條件：

1. **有 `wdth` 變寬軸** —— 沒有這個就做不出「壓窄 90%」
2. 幾何無襯線、末端切平
3. 授權可散布

多數開源無襯線（Inter、Manrope、Work Sans）**只有 `wght` 軸沒有 `wdth`**。
Archivo 的變數軸是 `wdth 62–125` / `wght 100–900`，是少數三項全中的。

### 換字型時的注意事項

⚠️ **確認新字型有 `wdth` 軸。** 沒有的話 `font-stretch: 90%`
會被瀏覽器**靜默忽略**（不報錯、不 fallback），整套排版的密度會鬆掉，
而你只會覺得「怪怪的」但說不出哪裡怪。

⚠️ 字型已內嵌，**不要改回 CDN**。用 `@import url('https://fonts.googleapis.com/...')`
的話，匯入 Claude Design 這類會擋外部資源的環境時會標示「缺字型」。

⚠️ `font-family` 裡不要加具名系統字型（`SF Pro Display`、`PingFang TC`）——
Claude Design 會把每個具名字型都當成要上傳的品牌字型然後跳「缺字型」。
用 `system-ui` 泛型名稱就好。

---

## 目錄索引

```
kelly-block/
├── README.md                     這份文件
├── styles.css                    統一入口（import 順序不可調換）
├── tokens/
│   ├── fonts.css                 Archivo @font-face + 字族變數 + font-stretch
│   ├── colors.css                三色系統、data-scheme 區塊、明暗主題
│   ├── typography.css            字級三段、字距 em 規則、元素預設
│   ├── spacing.css               48 欄格線、間距尺標、區塊節奏
│   └── motion.css                唯一的轉場 + reduced-motion
├── components/
│   ├── components.css            8 個元件的樣式
│   └── components.bundle.js      window.KellyBlock（零相依、ES5）
├── examples/
│   ├── ui-kit.html               全元件展示 + 色票 + 字級階層
│   └── conference.html           完整活動網站範例
└── assets/fonts/archivo/         woff2 × 2（latin / latin-ext）
```

---

## 快速開始

```html
<link rel="stylesheet" href="kelly-block/styles.css">
<script src="kelly-block/components/components.bundle.js"></script>
```

```html
<!-- 區塊決定顏色，元件自動跟著換 -->
<section class="kb-block" data-scheme="kelly">
  <div class="kb-container">
    <h1>NEXTBUILD</h1>
    <div id="cta"></div>
  </div>
</section>

<script>
  KellyBlock.theme.restore();   // 讀 localStorage，沒存過就交給系統偏好
  document.getElementById('cta').innerHTML =
    KellyBlock.Button({ text: '立即報名', variant: 'primary', href: '#register' });
</script>
```

主題切換：

```js
KellyBlock.theme.toggle();      // 明 ⇄ 暗
KellyBlock.theme.set('dark');
KellyBlock.theme.clear();       // 清掉手動設定，回到跟隨系統
```

---

## 元件清單

| 元件 | 變體 | 說明 |
|---|---|---|
| `Button` | `text`（預設）/ `primary` / `secondary` / `disabled` | **靜止像文字，hover 才變色塊**。有 `href` 繪成 `<a>` |
| `IconButton` | — | 28px 圓形，全站唯一的圓角。hover 是**描邊變綠**（與一般按鈕相反） |
| `Tag` | `default` / `outline` | 綠底黑字，全大寫 |
| `Row` | 有無 `href` | 上邊框分隔的條目列。**整套系統唯一用到邊框的地方** |
| `Panel` | — | 資訊面板，可含 `rows` 與 `actions` |
| `Field` | 有無 `error` | 表單欄位，底線式輸入框，focus 時底線變綠 |
| `Block` | `kelly` / `black` / `white` | 區塊容器，自動套用 `data-scheme` |
| `Marquee` | — | 跑馬燈條（**原站沒有，本 bundle 補的**） |

`KellyBlock.create.Xxx()` 回傳 DOM 節點而非 HTML 字串。

---

## Do's and Don'ts

**Do**

- 用整塊換色分層，硬邊直接相接
- 標題放大 + `font-stretch: 90%` + `-0.03em`，字重維持 400
- 綠色只當底色，且必配黑字
- 按鈕靜止時像文字，hover 才變色塊
- 用 `data-scheme` 讓元件自動取色，不要手動指定顏色

**Don't**

```css
/* ✗ 不要加圓角 —— 這是唯一的禁忌 */
.kb-btn { border-radius: 8px; }

/* ✗ 不要加陰影 —— 原站 shadows: []，加了立刻不像 */
.kb-panel { box-shadow: 0 4px 12px rgba(0,0,0,.15); }

/* ✗ 不要用粗體 —— 全站 font-weight: 400，想強調就放大或換底色 */
h1 { font-weight: 700; }

/* ✗ 不要在白底寫綠字（2.1:1） */
.headline { color: #24CB71; background: #fff; }

/* ✗ 不要把字距寫死成 px —— 換字級就失準了 */
h1 { letter-spacing: -1.68px; }

/* ✗ sticky 元素不要寫死背景色，切主題時會留在舊色 */
.topbar { background: #000; }
/* ✓ 用變數 */
.topbar { background: var(--kb-page-bg); }

/* ✗ 不要把轉場加到 transform / opacity 上 —— 這套系統的元件不會動 */
.kb-btn { transition: transform 200ms; }
```

---

## 本 bundle 補了什麼（原站沒有的）

依 design-library 的完整性要求補上，每一項都在對應檔案裡註明理由：

| 補的東西 | 原站狀況 | 為什麼這樣補 |
|---|---|---|
| **明暗雙主題** | `probe-theme` 實測：無主題切換機制 | 深色底用**純黑**而非慣例的 `#111` —— 原站 body 就是 `#000000`，且純黑是螢光綠對比最大的搭配。這系統要的就是硬 |
| **強調色跨主題不變** | — | 綠色在這裡永遠只當底色配黑字，不會過曝，所以不需要壓暗。壓暗只會讓它失去「螢光」這個唯一的性格 |
| **`white` 區塊** | 只有 kelly / black 兩種 | 長篇內文放在純黑或螢光綠上都不適合閱讀 |
| **綠區塊的焦點框改黑色** | 原站焦點框固定綠色 | 綠色焦點框在綠底上會完全消失 |
| **`Marquee` 元件** | 無 | 全部都是滿屏色塊時缺少「窄的、有節奏的」過渡元素 |
| **`prefers-reduced-motion`** | 原站有，保留 | Marquee 時**完全停止**而非加速播完 |
| **行動版字級** | 原站有三段斷點，照抄 | — |

---

## 來源與驗證

| | |
|---|---|
| **原站** | https://config.figma.com |
| **擷取日期** | 2026-09-10 |
| **分類** | `brutalism` |
| **DESIGN.md** | `systems/figma-config/DESIGN.md` |
| **verify 結果** | 色彩基準 2/2 · 原站主色覆蓋 3/3 · 排版 1/1 · 圓角通過 · 特徵 CSS 1/1 · **無問題** |
| **design.md lint** | 0 errors |

⚠️ **為什麼選這個站補 `brutalism` 配額**：前三個候選都實測否決 ——
`gumroad`（已改版，`shadows: []`、圓角 16px）、
`are.na`（3px 圓角、按鈕無可見邊框）、
`yale-art`（條件符合但視覺過於樸素，使用者否決）。

Figma Config 證明了 **brutalism 不等於醜**：
零圓角、零陰影、硬邊色塊這些條件全中，但它是一個做得非常好看的活動網站。
