# GDS Civic

> 英國政府數位服務的資訊優先設計語言：硬邊、高對比、可及性凌駕美感。
> 用於政府/金融/醫療等公共服務、後台管理介面、任何「使用者是來辦事不是來欣賞」的場合。

---

## 這套系統在做什麼

**它不是為了好看，是為了讓任何人在任何裝置上都能完成一件事。**

它的每個決定幾乎都能回推到一條可及性原則：

| 決定 | 原因 |
|---|---|
| 內文 19px（一般網站 16px） | 視力較弱的使用者 |
| 連結用顏色 + 粗體 + 底線 | 色盲使用者只靠顏色看不出來 |
| 焦點狀態黃底黑字 | `#FFDD00` 配 `#0B0C0C` 對比 **14.55**，任何背景上都醒目 |
| 圓角 0、無陰影 | 減少視覺雜訊，降低認知負擔 |
| 容器 990px、**行寬 630px** | 行寬才是控制閱讀的那個數字（probe-pages 四頁實測一致） |

**這不是「醜設計」。** 它的排版其實非常講究，只是拒絕裝飾。

---

## 語氣與文案原則

**GDS 有一份著名的內容準則，核心是：把使用者當成很忙、很累、可能有壓力的人。**

- **用簡單的字**。「申請」不寫「提出申請程序」，「繳費」不寫「進行費用繳納」。
- **主動語態、第二人稱**。「您需要準備…」不是「申請人應備妥…」。
- **句子短**。一句話講一件事，超過 25 字就該斷。
- **標題用動詞開頭**。「申請護照」不是「護照申請服務」。
- **不要行話**。如果非用專有名詞不可，第一次出現時解釋。
- **具體的數字和期限**。「約需 3 週」不是「請耐心等候」。
- **錯誤訊息要說怎麼修**。「請輸入有效的日期，例如 27 3 2026」不是「格式錯誤」。

分寸拿捏：**假設使用者是第一次來，而且正在趕時間。**

---

## 視覺基礎

### 色彩

**⚠ 品牌藍與連結藍是兩個不同的顏色。** 這是最容易抄錯的一組。

| Token | 值 | 出處 | 用途 |
|---|---|---|---|
| `--color-primary` | `#1D70B8` | `--govuk-brand-colour` | **面積**：頁首色帶、粗色條、Banner 標題列 |
| `--color-link` | `#1A65A6` | `--govuk-link-colour` | **連結文字**（白底對比 6.08） |
| `--color-link-hover` | `#0F385C` | `--govuk-link-hover-colour` | 連結 hover（對比 12.07） |
| `--color-visited` | `#54319F` | `--govuk-link-visited-colour` | 已造訪連結（對比 9.06） |
| `--color-action-surface` | `#0F7A52` | `.govuk-button` computed | 主要按鈕底色（白字對比 5.35） |
| `--color-focus` | `#FFDD00` | `--govuk-focus-colour` | 焦點（配黑字對比 14.55） |
| `--color-ink` | `#0B0C0C` | `--govuk-text-colour` | 主文，不是純黑 |
| `--color-border` | `#CECECE` | `--govuk-border-colour` | 邊框 |

連結藍比品牌藍深一階，是為了對比（6.08 vs 5.17）。把 `#1D70B8` 拿去當連結色是能過 AA，但那不是原站的做法。

**主要按鈕是綠色的，不是藍色。** 藍色留給連結，兩者職責分離：**藍色帶你去別的地方，綠色讓事情發生**。

**Visited 紫色的區分對長流程很重要**，使用者要知道自己看過哪些了。

實測色票裡**沒有任何柔和的中間色調**——不是疏忽，是拒絕。

### 字體

GDS Transport 是英國政府專有字體，有授權限制。**原站自己的 fallback 就是 `arial, sans-serif`**——這不是我另外挑的。

為什麼是 Arial：幾乎所有裝置都有（零載入延遲）、字身寬字腔開（小字級辨識度高）、沒有裝飾細節（不干擾閱讀）。

字級階層很陡：h1 64px → h2 36px → 內文 19px。

⚠ **但那是首頁的數字。** 內頁一律 h1 48px / h2 24px，
而且 h1 會隨視窗寬度分四段變化。詳見下方「內頁版面規則」與「響應式斷點」。

行高 1.11–1.32，比一般內容網站緊——因為 GOV.UK 的段落都很短，緊行高讓一屏塞進更多可掃描的資訊。

⚠ **不要用細字重的幾何無襯線**（Poppins Light、Montserrat Light 那類）。19px 配細字重會讓對比不足，直接違背核心原則。

### 圓角

**一律 0。** 實測 GOV.UK 全站 radii 只有一個值。

### 陰影

**不用陰影做層次，只用邊框和留白。** box-shadow 只有硬邊實色，沒有任何模糊值：

```css
--shadow-button:         0 2px 0 var(--color-action-shadow);   /* 主要按鈕厚度 */
--shadow-button-outline: 0 3px 0 var(--color-ink);             /* 外框式按鈕 */
--shadow-focus: 0 -2px var(--color-focus), 0 4px var(--color-on-focus);
```

⚠ **主要按鈕的厚度是 2px，不是 3px。** 3px 是頁尾 feedback 那組外框式按鈕的值——舊版把它當成全站規則了（見下方對照表第 3 列）。

### 動態規則

**GDS 幾乎不做動畫。** 可及性優先的系統不該有分散注意力的東西。

實測 `captures/gov-uk`：**keyframes 0 個、transition 實測結果是空陣列**。原站首頁沒有任何被量到的過場。

bundle 保留的 `--motion-button: background-color .15s ease-in-out` 是**補的**（讓 hover 不硬跳），不是原站的值。要完全忠於原站就設成 `none`。

---

## 圖示系統

**GOV.UK 幾乎不用圖示。**

原因很直接：圖示的語意因文化而異，而政府服務的使用者涵蓋所有年齡層和文化背景。**文字標籤永遠比圖示明確。**

如果非用不可：

- 只用於**輔助**文字標籤，不能取代文字
- 用簡單的幾何形狀（箭頭 `›`、勾號 `✓`、警示三角）
- 尺寸至少 24px，線寬至少 2px
- 一律加 `aria-hidden="true"`（因為旁邊已經有文字）

範例頁的步驟編號用 CSS `counter()` 畫方塊，不用圖示。

---

## 字型來源與替代說明

**GDS Transport** — 專有字體，一般專案不能用。

`tokens/fonts.css` 直接用原站的 fallback 堆疊：

```css
--font-sans: "GDS Transport", arial, "Helvetica Neue", Helvetica,
             "PingFang TC", "Noto Sans TC", sans-serif;
```

若你有授權，把 GDS Transport 加在最前面即可（已預留位置）。

**替代順序**：Arial → Helvetica → system-ui → Inter

選字型的標準是**辨識度**不是好看。

---

## 目錄索引

```
gds-civic/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口
├── tokens/
│   ├── colors.css                   GDS 官方色板（含深色模式，但見下方警告）
│   ├── fonts.css                    字體堆疊與替代說明
│   ├── typography.css               字級階層 + 連結三重標示
│   └── spacing.css                  間距、圓角、陰影、觸控目標
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.GDSCivic）
├── examples/
│   ├── ui-kit.html                  所有元件的展示板
│   └── service-page.html            範例頁：政府服務說明頁
└── assets/                          （本系統不含字體檔）
```

⚠ **關於深色模式**：GOV.UK 本身**沒有**深色模式（probe-theme 實測 `dualTheme: false`）。bundle 這組深色是**補的**，補法與理由見下方「深淺主題（probe-theme 實測）」。若要忠於原系統，移除 `[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 兩段即可。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = GDSCivic.Button({ label: '開始申請' });

// 表單三件組（label + hint + input）
el.innerHTML = GDSCivic.Field({
  label: '國民保險號碼',
  hint: '例如 QQ 12 34 56 C，可在薪資單上找到',
  name: 'nino'
});
```

### 元件清單

| 元件 | 變體 / 說明 |
|---|---|
| `Button` | 預設綠 / `secondary` 淺灰 / `warning` 紅 / `outline` 外框式；按下會沉 **2px** |
| `Tag` | 藍 / `green` / `red` / `grey`，全大寫 |
| `Avatar` | 方形無圓角，有 `src` 用圖片否則顯示首字母 |
| `Card` | `bar: true` 加頂部粗色條 |
| `Breadcrumb` | 語意化 `<ol>`，末項帶 `aria-current="page"` |
| `Field` | **label + hint + input 三件組**，自動處理 `aria-describedby` |
| `Banner` | 重要訊息，`error` 變體帶 `role="alert"` |
| `InsetText` | 左側粗灰邊的補充說明 |
| `Details` | 用原生 `<details>`，不用 JS 控制 |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 焦點狀態一律黃底黑字，不要用細細的藍色 outline
- 內文維持 19px 以上
- 連結同時用顏色 + 粗體 + 底線
- 表單一定要有 `<label>`
- 用邊框和間距做層次
- 觸控目標至少 44×44px

**Don't**

```css
/* ✗ 這些會立刻讓它不像 GOV.UK */
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.1);
transition: all .3s ease;
background: linear-gradient(...);
```

- 不要用 placeholder 取代 label
- 不要把主要按鈕改成藍色（會和連結混淆）
- 不要為了視覺平衡犧牲對比度
- 不要用圖示取代文字標籤

---

## 內頁版面規則（probe-pages 實測）

> 資料來源：`captures/gov-uk/page-patterns.json`，四個頁面。
> **這一段是「只抓首頁不夠」的教科書案例** —— 下面每一條，看首頁截圖都看不出來。

| 頁面 | 主容器 | 行寬 measure | h1 | h2 | 二欄 | 文字量 |
|---|---|---|---|---|---|---|
| `/`（首頁） | 1440px (100%) | **630** | **64px** ×1 | 24px ×11 | 無 | 4011 |
| `/help/*` | 960px (67%) | **630** | **48px** ×1 | 24px ×11 | 無 | 3578 |
| `/browse` | 1440px (100%) | **630** | **48px** ×1 | 24px ×22 | 無 | 2737 |
| `/browse/*` | 1440px (100%) | **640** | **48px** ×1 | 24px ×8（另 h3 19px ×8） | 無 | 2896 |

四個頁面的 header 都是 62px、nav 61px（`static`，不是 sticky）、footer 843px。

### 三條只有跑內頁才量得到的規則

**1. 行寬 630px 跨頁一致，主容器寬度卻不是。**

主容器在 `/help/*` 只佔視窗 67%（960px），其餘三頁都是 100%（1440px）——**但四頁的行寬都是 630px 左右**（630/630/630/640）。

→ 意思是 GOV.UK 控制閱讀寬度靠的是**行寬**，不是容器寬。想還原它的閱讀節奏，該調的是 `--measure`（已設為 630px），不是 `--container-max`。舊版把 `--measure` 寫成 38rem（608px），是估的。

**2. 首頁 h1 是 64px，但所有內頁一律 48px。**

三個內頁（`/help/*`、`/browse`、`/browse/*`）在同一個 1440px 視窗下量到的 h1 全部是 48px，只有首頁是 64px。64px 是**首頁專屬的展示尺寸**，不是標題階層的通則。

→ bundle 提供 `.ds-h1--page`（48px 固定，不隨斷點放大）。`examples/service-page.html` 用的就是它。只看首頁做的話，每一個內頁的標題都會大 33%。

**3. 內頁的 h2 主力是 24px，不是 36px。**

四個頁面加起來量到 52 個 24px 的 h2，**一個 36px 的都沒有**。capture 在首頁抽到的那個 36px 只是「h2 這個標籤的單一代表樣本」。

→ bundle 提供 `.ds-h2--section`（24px）。`--text-h2`（36px）保留給首頁那種區塊大標。

⚠ **四個頁面全部沒有二欄版面**（`twoCol` 皆為「無」），aside 只有首頁有。bundle 的 `.ds-layout` 兩欄版面是**補的**，原站在受測範圍內沒有對應樣本。

---

## 互動元件（probe-interactive 實測）

> 資料來源：`captures/gov-uk/interactive.json`，抓到 2 個，**其中只有 1 個可用**。

兩個都由頁首的 `aria-expanded` 按鈕觸發，且**都不是浮層**：

| 觸發器 | 面板 class | 尺寸 | position | 背景 | 陰影 | `looksReal` |
|---|---|---|---|---|---|---|
| Show search menu | `…header__navigation-dropdown-menu` | 960×195 @(240,221) | `static` | `#F4F8FB` | 無 | **true** |
| Show navigation menu | 同上 | 960×562 @(240,221) | `static` | `#F4F8FB` | 無 | **false** |

**導覽選單那筆被標為 `looksReal: false`**，卷宗記的保留理由是「`position: static` 且與觸發器無 `aria-controls` 關聯，可能是頁面既有區塊」。依 KNOWN-ISSUES「interactive.json 一律人工複驗」的規則，**這一筆不寫進 token，只當線索**。

可用的那一筆揭露了一個真正的設計決定：

```css
/* GOV.UK 的展開面板是「文件流內展開」，不是蓋在上面的浮層 */
.gds-nav-panel {
  position: static;        /* ⚠ 不是 absolute —— 它把下方內容往下推 */
  background: #F4F8FB;     /* = --govuk-template-background-colour，極淡藍灰 */
  padding: 50px 0 0;
  box-shadow: none;        /* 沒有陰影：它不是「浮起來」的東西 */
  border-radius: 0;
}
```

這個 `#F4F8FB` 已寫進 `--color-surface`（舊版寫成 `#F3F2F1`，是另一個變數的值）。

⚠ **不要把它改成 `position: absolute`。** 這套系統的可信賴感有一部分來自「介面行為可預測」——選單推開內容，而不是蓋住內容。

⚠ 數值是 1440×900 視窗量到的，行動版不同。z-index 實測是 `auto`，opacity `1`，無 transform / animation。

---

## 響應式斷點（probe-responsive 實測）

> 資料來源：`captures/gov-uk/responsive.json`。
> 「實測」的定義是：把視窗調到該寬度前後各 1px，量到真的有東西改變。

CSS 裡宣告的斷點有 8 個（依規則數）：`min-641px`(328 條)、`min-769px`(90)、`max-641px`(42)、`min-360px`(9)、`max-320px`(8)、`max-769px`(7)、`min-320px`(5)、`min-1281px`(4)。

**但真的會換版的只有 3 個：**

| 斷點 | 實際改變 |
|---|---|
| **641px** | h1 40px → 50px |
| **769px** | `ul.homepage-most-viewed-list` 一行欄數 1 → 2；h1 50px → 55px |
| **1281px** | h1 55px → 64px |

三個視窗寬度的實測快照：

| | 主容器 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| @390px | 100% | 1 | 40px | 顯示 | 0% |
| @768px | 100% | 1 | 50px | 顯示 | 0% |
| @1440px | 100% | 2 | 64px | 顯示 | 0% |

### 兩件值得記的事

**1. `1281px` 這一段很少見。** 一般設計系統的斷點止於 1024 或 1280，GOV.UK 多了一段——所以在 1280px 的筆電上，首頁 h1 是 **55px 不是 64px**。只看 1440px 截圖會抄錯這個值。

**2. h1 的四段變化已寫成真的 CSS**（`tokens/typography.css`），預設值是行動版的 40px，往上逐段放大。

```css
:root { --text-h1: 2.5rem; }                              /* 40px */
@media (min-width: 641px)  { :root { --text-h1: 3.125rem; } }   /* 50px */
@media (min-width: 769px)  { :root { --text-h1: 3.4375rem; } }  /* 55px */
@media (min-width: 1281px) { :root { --text-h1: 4rem; } }       /* 64px */
```

bundle 的 `.ds-layout` 收合點設在 `max-width: 768px`，對齊原站的 769px 換版點。

---

## 深淺主題（probe-theme 實測）

> 資料來源：`captures/gov-uk/theme-modes.json`。

```
dualTheme: false
切換機制: { prefersColorScheme: false, attrs: [], classes: [], storageKeys: [] }
單一主題: bg #FFFFFF / ink #000000 / isDark false
```

**已探測，結果是「原站只有一套主題」。** 沒有切換器、沒有 `data-theme` 屬性、沒有 class 切換、沒有 localStorage 鍵，連 `prefers-color-scheme` 的分支都沒有。

這跟 GDS 的可及性策略一致：**一種高對比配色，在所有環境都能讀**，而不是讓使用者在兩套裡挑一套。

### 🔴 所以 bundle 的深色模式是「補的」，原站沒有

補的理由：bundle 的定位是「可以拿去做專案的設計系統」，而現代專案幾乎都被要求支援深色。不補的話使用者只能自己猜一組，猜出來的通常更糟。

**補的原則（刻意保守，只做必要的反轉）：**

| 反轉的 | 不反轉的 |
|---|---|
| 頁面底色、文字色、邊框 | 焦點黃 `#FFDD00` |
| 連結／品牌藍等**文字用**彩色（調亮） | 按鈕綠、警示紅等**底色用**彩色 |
| 次要按鈕底色 | 標籤色、頁首色帶、頭像底 |

三條判準：

**1. 彩色 token 拆成「底色用 / 文字用」兩組。** `--color-link` 在深色調亮到 `#8FC4EC`（深底對比 10.52），但 `--color-action-surface` 維持 `#0F7A52` 不動——同一個值不可能同時滿足「深底上的文字」與「白字的底」。調亮後配白字會掉到 3.2 左右。

**2. 「貼在介面上的實體物」不隨主題變色。** 標籤、焦點黃、頁首色帶、頭像底——現實中的貼紙不會因為房間燈光變暗就變色。這些用 `--color-on-focus` / `--color-on-brand` 這類固定值，不吃會反轉的 token。

**3. 焦點黃絕對不動。** 它是這套系統的可及性支柱。

**要忠於原系統就移除** `tokens/colors.css` 的 `[data-theme="dark"]` 與 `@media (prefers-color-scheme: dark)` 兩個區塊，淺色那一套本身就是完整可用的。

---

## 已知限制

### 🔴 按鈕樣本只有 3 個（原始碼有 10 個線索）—— 已查證，結論是「抓不到」

`sampleHealth` 警告「按鈕只抽到 3 個，但原始碼裡有 10 個線索：**很可能抓不到**」。依 REBUILD-BRIEF 的規定停下來查了，**用 `captures/gov-uk/page.html` + `styles.css` 離線重播一次擷取器的判定邏輯**，結果如下。

`page.html` 裡實際有 **13 個 `<button>`**，13 個逐一過擷取器的三道關卡：

| # | 按鈕 | 被擋在哪一關 | 為什麼 |
|---|---|---|---|
| 0,1,2 | cookie 橫幅的接受／拒絕／隱藏 | **不可見**（0×0） | 祖先帶 `hidden`。**這是對的**——cookie 橫幅本來就不該進設計系統 |
| 3 | Show navigation menu | `looksLikeButton` | 透明底、無邊框（純圖示切換鈕） |
| 4 | Show search menu | `looksLikeButton` | 同上 |
| 5 | 搜尋送出（行動版） | **不可見**（0×0） | 桌面視窗下不顯示 |
| 6 | 搜尋送出（桌面版） | ✅ **抓到** | |
| 7 | Yes this page is useful | ✅ **抓到** | |
| 8,9 | 另外兩顆 feedback 按鈕 | **去重** | 樣式與 #7 完全相同，同一個 dedupe key |
| 10,11,12 | feedback 表單內的送出／取消 | **不可見**（0×0） | 表單摺疊時 `display` 被關掉 |

**結論：10 個「線索」裡沒有一個是被錯誤排除的第一方按鈕。**

- 6 個是**真的不可見**（cookie 橫幅 3 + 行動版搜尋 1 + 摺疊表單 3，共 7 個）
- 2 個是**正確去重**（樣式完全相同）
- 2 個是**透明圖示鈕**（`looksLikeButton` 依設計就不收，它們也確實沒有按鈕外觀）

⚠ **但這代表 bundle 的按鈕 token 不能只靠 capture。** 抓到的 2 個裡，第 3 個（`govuk-header__homepage-link`，頁首 logo）根本不是按鈕，而**最重要的那顆——綠色主要按鈕 `.govuk-button`——從頭到尾沒有出現在畫面上**（它只存在於摺疊的 feedback 表單裡）。

所以主要按鈕的所有值都是**從 `captures/gov-uk/styles.css` 的 CSS 規則直接讀出來的**，不是從畫面元素量的：

```
.govuk-button { background-color: rgb(15,122,82); box-shadow: rgb(8,61,41) 0 2px 0;
                padding: 8px 10px 7px; border: 2px solid transparent; border-radius: 0; }
.govuk-button:hover  { background-color: rgb(11,92,62); }
.govuk-button:active { top: 2px; }
```

這是這次重建改正最多錯誤的來源——舊版拿唯一抽到的完整樣本（feedback 那顆**外框式**按鈕）當成主要按鈕的規格。

### 標籤（Tag）在原站沒有樣本

`captures/gov-uk/styles.css` 裡 `govuk-tag` 出現 **0 次**——首頁不含這個元件。`tokens/colors.css` 的 8 個標籤色是**依 GDS 官方色板慣例補的**，不是實測值，檔案裡已逐一標註。

### 其他

- **GDS Transport 有授權限制**，不能散布。bundle 用原站自己的 fallback（見「字型來源與替代說明」）。
- **`.ds-layout` 兩欄版面是補的**，probe-pages 的四個頁面都不是二欄。
- **`--motion-button` 是補的**，原站 transition 實測為空。
- probe 資料都是 **1440×900 桌面視窗**量的，行動版數值不同。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 主要按鈕底色 `#00703C`、hover `#005A30`、厚度色 `#002D18` | `.govuk-button` 實測 **`#0F7A52`** / hover **`#0B5C3E`** / 厚度 **`#083D29`** | GOV.UK Frontend 升到 6.0.0 換過綠色。`#00703C` 在原站**仍有立足點**（地圖元件那組 `:root` 的 `--primary-button-color`），所以保留成 `--color-action-legacy` 而不是刪掉——**值是真的，但它不是 `.govuk-button` 的底色** |
| 2 | 連結色 `#1D70B8`、hover `#1A65A6` | 連結色 **`#1A65A6`**（`--govuk-link-colour`）、hover **`#0F385C`**、`#1D70B8` 是 `--govuk-brand-colour` | 把「品牌面積用色」與「連結文字用色」當成同一個。兩者在原站是分開的變數，後者深一階是為了對比 |
| 3 | 按鈕厚度 `0 3px 0`、`:active { top: 3px }` | `.govuk-button` 是 **`0 2px 0`**、`:active { top: 2px }` | 3px 的來源是 `.gem-c-feedback__prompt-link`（頁尾**外框式**按鈕）——它是 capture 唯一抽到的完整按鈕樣本，於是它的值被當成全站規則。**這是 G-7「單一樣本做全稱推論」的同型錯誤。** 現已拆成 `--shadow-button`(2px) 與 `--shadow-button-outline`(3px) |
| 4 | Visited `#4C2C92` | **`#54319F`**（`--govuk-link-visited-colour`） | 舊版色板的值，原站現行 CSS 裡 `4c2c92` 出現 0 次 |
| 5 | 邊框 `#B1B4B6` | **`#CECECE`**（`--govuk-border-colour`，全站出現 67 次） | 同上，`b1b4b6` 在原站只出現 2 次且非邊框用途 |
| 6 | 錯誤色 `#D4351C` | **`#CA3535`**（`--govuk-error-colour`） | 同上，`d4351c` 出現 0 次 |
| 7 | 次要文字 `#505A5F` | **`#484949`**（`--govuk-secondary-text-colour`） | `#505A5F` 在原站是 `--secondary-text-color`（地圖元件那組），不是 `--govuk-secondary-text-colour`。**又一個「值對、對象錯」** |
| 8 | `--color-warning: #F47738`（橘） | 原站**沒有橘色警示色**，警示按鈕用紅 `#CA3535` | 舊色板遺留。已移除，不另補值——補一個原站沒有的顏色就是憑空發明 |
| 9 | 次要區塊底 `#F3F2F1` | **`#F4F8FB`**（`--govuk-template-background-colour`，也是導覽面板的底色） | `#F3F2F1` 在原站是 `--button-hover-color`（按鈕 hover），不是區塊底色 |
| 10 | 次要按鈕底 `--color-surface` + 厚度 `--color-border` | `.govuk-button--secondary`：底 **`#F3F3F3`**、厚度 **`#858686`**、hover **`#CECECE`** | 舊版沒查 `.govuk-button--secondary`，直接借用了通用 token |
| 11 | 焦點對比「接近 19:1」 | `#FFDD00` 配 `#0B0C0C` 實算 **14.55** | 19.59 是純黑白的對比值。誇大但方向正確——14.55 仍遠高於 AAA |
| 12 | `--measure: 38rem`（608px） | probe-pages 四頁實測 **630 / 630 / 630 / 640** | 舊版是估的（「約 65-75 字元」反推），沒有量過 |
| 13 | 「唯一的 transition 是按鈕底色 `.15s ease-in-out`」 | capture 的 **transition 實測是空陣列、keyframes 0 個** | 把 bundle 自己補的值寫成了原站的實測值。**這正是 G-7 說的「拿推論冒充實測」**。現已改標為「補的」 |
| 14 | h1 = 64px（單一值） | 隨斷點 **40 / 50 / 55 / 64**，且**內頁一律 48px** | 只看首頁 1440px 截圖。四支 probe 的產出從未被用進 bundle |
| 15 | h3 = 24px | capture 實測 **h3 = 19px**；24px 是**內頁 h2** 的字級 | 階層被整個往上錯了一格 |

**已核對且無矛盾的項目：** 圓角全 0（實測 417/417）、間距基數 5px（20×62 / 5×32 / 10×27）、容器最大寬 990px、內文 19px、行高 1.11–1.32、字體堆疊 `"GDS Transport", arial, sans-serif`（115 次）、焦點色 `#FFDD00`、焦點文字色 `#0B0C0C`、ink `#0B0C0C`、卡片邊框 1px 且無陰影、`text-decoration-thickness: max(3px, 0.1875rem, 0.12em)` 與 `text-decoration-skip-ink: none`（hover 狀態實測 40 條裡確認）。

### 上游同步

以上 15 項凡是同時出現在 `systems/gov-uk/DESIGN.md` 的，**都已一併改正**（G-8）。否則下次從 DESIGN.md 重建，錯誤會原封不動回來且沒有任何訊號。

---

## 來源

拆解自 https://api.example.com。

- **capture**：2026-08-28（修正 shadow DOM 穿透與第三方排除後重抓）
- **四支 probe**：page-patterns / interactive / responsive / theme-modes，同批擷取
- **bundle 重建**：2026-08-29，依上述資料全面校正

還原度已驗證：色彩 2/2、原站主色覆蓋 3/3、排版 4/4、圓角通過、特徵 CSS 3/3。

⚠ **驗證全綠不代表來源正確**（G-7）。上面那張對照表的 15 項改正，在舊版**三關全綠**的狀態下就已經是錯的——因為那三關驗的都是「bundle 有沒有自相矛盾」，沒有任何一關問「這些值真的來自原站嗎」。
