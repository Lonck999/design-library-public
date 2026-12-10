# Emerald Terminal

> 帶綠味的近黑介面：雙色分行標題、1px 漸層外框卡片、翡翠綠 CTA。
> 用於開發者平台、開源專案官網、API 文件、技術產品首頁。

拆解自 [supabase.com](https://api.example.com)（**2026-08-29 重抓**並依四份 probe 重建；
初版擷取日 2026-08-22）。

> ⚠️ **先讀這一段再往下看：原站是淺色站，本 bundle 的深色是補的。**
> `probe-theme` 實測 `dualTheme: false`，supabase.com 只有一套主題而且是**淺色**
> （bg `#FDFDFD` / ink `#030303`）。本 bundle 預設的「綠味近黑」深色模式
> **不是原站實測值**，是依原站的綠味邏輯外推出來的。詳見下方
> 〈深淺主題（probe-theme 實測）〉。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<script>
  document.body.innerHTML = EmeraldTerminal.Headline({
    level: 1, lead: 'Build in a weekend', main: 'Scale to millions', variant: 'brand'
  });
</script>
```

`examples/home.html` 是完整首頁，`examples/ui-kit.html` 是所有元件一覽。

---

## 這套系統在做什麼

**它把「黑」調成綠的，然後幾乎不用顏色。**

介面色全部落在 `hsl(120~155, 1~6%, x%)` —— 飽和度只有 1% 到 6%，
肉眼看是黑白灰，但跟真正的中性灰並排就會發現它偏綠。
這一點點綠味讓翡翠綠 CTA 出現時**像是從底色長出來的**，而不是貼上去的。

| 一般深色 SaaS | Emerald Terminal |
|---|---|
| 純中性灰 `#111 / #222` | **帶綠味近黑** `#131413 / #181A19` |
| 標題一整行同一個顏色 | **雙色分行**：第一行 muted、第二行亮 |
| 標題內文同一套字體 | **Manrope 標題 + Inter 內文** |
| `border: 1px solid` | **1px 漸層外框**（頂亮底暗） |
| 品牌色滿版當背景 | 品牌綠只出現在 CTA、圖示、程式碼 |

### 跟 Midnight Precision（Linear）怎麼選

兩套都是深色科技風，但**不能互換**：

| | Midnight Precision | Emerald Terminal |
|---|---|---|
| 底色 | 純無彩 `#08090A` | 帶綠 `#131413` |
| 分層 | `inset 1px` 極低對比描邊 | **漸層外框** |
| 標題 | 單一字體 510/590 | **雙字體** Manrope + Inter |
| 品牌色 | 幾乎不進介面 | 綠色 CTA 是主角 |
| 氣質 | 冷、精密、克制 | 溫、開放、開發者友善 |

要「昂貴的產品工具」選前者，要「開源開發者平台」選後者。

---

## ⚠️ 四個容易寫錯的地方

### 1. 底色不能換成純中性灰

```css
background: #131413;   /* ✓ hsl(120, 2.6%, 7.6%)，帶綠味 */
background: #121212;   /* ✗ 純中性，綠色 CTA 會變外來貼紙 */
```

差別很小，但整套系統的和諧感就靠這 2~4%。

### 2. 兩顆綠不能互換

```
#3ECF8E  亮翡翠  →  圖示、連結、程式碼、focus 環（深底對比 9.25）
#006239  深翡翠  →  主按鈕底色（配 #EDEFEE 文字，對比 6.48）
```

亮綠當按鈕底會刺眼，深綠當文字色對比只有 2.47 讀不到。

### 3. 主按鈕的邊框是「亮綠 30% 透明」，不是深綠實色

```css
border: 1px solid rgba(62, 207, 142, .3);   /* ✓ */
border: 1px solid #006239;                  /* ✗ 跟底色同色，等於沒有邊框 */
```

深綠按鈕在深底上沒有輪廓會糊掉。**這是全站最容易被漏掉的細節。**

### 4. 淺色模式不是反轉，是換一套綠色策略

```
淺色（原站實測）  按鈕底 #72E3AD（淺）  ←  前景 #097C4F（深）
深色（本 bundle 補）按鈕底 #006239（深）  ←  前景 #3ECF8E（亮）
```

⚠ **方向要記對**：`#72E3AD` 是原站量到的（`rgb(114,227,173)`），
`#006239` 是補的（原站 grep 0 命中）。
把深色的 `#006239` 搬到白底會過重（對比 8.9，像個黑洞），
把淺色的 `#72E3AD` 搬到深底則刺眼。**這顆按鈕必須兩套色值。**

亮綠 `#3ECF8E` 在白底對比只有 2.0 ——
淺色模式只能拿它當大標題（≥24px），絕不能當內文。

`tokens/colors.css` 兩套都寫好了，切換用 `data-theme="light"`
或 `EmeraldTerminal.applyTheme('light')`。

---

## 招牌手法：1px 漸層外框

卡片不是 `border`，是**外層漸層 + 內層實色**。
本 bundle 用單元素寫法（雙 background + `background-clip`），不用多包 DOM：

```css
.et-card {
  border: 1px solid transparent;
  border-radius: 12px;
  background:
    linear-gradient(#181A19, #181A19) padding-box,
    linear-gradient(rgba(237,239,238,.075) 0%, #181A19 100%) border-box;
}
```

原站是兩層 DOM（外層 `padding: 1px`，內層實色 `border-radius: 11px`）。
兩層寫法**內圓角一定要比外圓角小 1px**，不然四個角會露出比直邊粗的一圈。
單元素寫法沒有這個問題，需要內層獨立捲動時才用兩層。

---

## 動效：只做顏色，不做位移

原站抓到 14 組 keyframes，逐一比對 `captures/supabase/styles.css` 後確認
**14 組全部來自第三方元件庫**，沒有一組是 Supabase 自己的設計語言：

| 來源 | 組數 | 名稱 |
|---|---|---|
| sonner（toast） | 4 | `swipe-out`、`sonner-fade-in`、`sonner-fade-out`、`sonner-spin` |
| vaul（drawer） | 10 | `fadeIn`、`fadeOut`、`slideFrom/To × Bottom/Top/Left/Right` |

> ⚠ 初版寫「其中 12 組來自第三方」是低估，已更正為 14 組。

真正屬於這個風格的只有轉場曲線（實測 transition，出現 87 次的第一名）：

```css
--et-ease: cubic-bezier(0, 0, .2, 1);   /* 顏色變化，原站量到 .2s */
--et-fast: .15s;  --et-base: .2s;       /* .15s 版本用 cubic-bezier(.4,0,.2,1) */
```

**沒有滑入、沒有彈跳、沒有視差、沒有卡片浮起。** 加了就變成一般行銷站。

原站 `animationTech`：`libs: ["three"]`、`svgCount: 133`、`canvasCount: 0`、
`videoCount: 1`、`prefersReducedMotion: true`（原站有做減量支援，本 bundle 同樣有做）。

---

## 響應式

原站實測斷點：

- **768px** — 一行欄數 4 → 5
- **1024px** — 一行欄數 5 → 6

不是常見的 2→3→4，這套系統的網格比較密（`.ds-grid` 已實作）。
內容卡片用 `.ds-cards`（auto-fit 260px），不受這個密網格影響。

h1 字級依頁面變動：首頁 46px、內頁 34px。**不要每頁都用最大的。**

（完整量測與 CSS 宣告斷點 vs 實測斷點的差異，見下方
〈響應式斷點（probe-responsive 實測）〉。）

---

## 內頁版面規則（probe-pages 實測）

`probe-pages` 走訪 5 個路徑（`/`、`/homepage.md`、`/pricing`、`/docs`、`/blog`），
origin `https://api.example.com/`。**內頁跟首頁最大的差別有三個：**

| 項目 | 首頁 `/` | 內頁 |
|---|---|---|
| **h1 字級** | **46px**（全站唯一） | `/pricing` 34px、`/docs` 34px、`/blog` **16px** |
| **行寬（measure）** | 238 字元 | `/pricing` 495、`/blog` 472、`/docs` 368 |
| **二欄版面** | 無 | **只有 `/pricing` 是 `grid` 二欄**，其餘皆無 |
| **`<header>`** | 386px | **其餘四頁一律沒有 `<header>`** |
| **footer** | 1097px | `/pricing`、`/blog` 同為 1097px；`/docs` 只有 **129px** |
| **nav** | 65px `relative` | `/docs` 是 **51px `static`**，`/pricing`、`/blog` 同首頁 65px `relative` |

主容器寬五頁一致：**1440px（佔視窗 100%）**（`/homepage.md` 1424px / 99%，
該路徑是純 markdown 檔，沒有 header/nav/footer、沒有標題結構，
**不是版面樣本**，只是同 origin 被走到的資源）。

文字量：`/pricing` **12972** 最多、`/blog` 5098、`/docs` 3289、`/` 7906。

**可直接套用的三條規則：**

1. **h1 只有首頁用 46px。** 內容頁降到 34px，列表頁（`/blog`）甚至降到 16px
   ——那頁的視覺重心在卡片標題（h3 14px × 49 個），不在頁面大標。
2. **`<header>` 是首頁專屬**。內頁靠 nav 撐版面，不要每頁都塞 hero header。
3. **文件頁（`/docs`）的 nav 與 footer 都縮小**（51px / 129px），
   把垂直空間留給內容 —— 這跟行銷頁的 1097px 巨型 footer 是兩種節奏。

---

## 互動元件（probe-interactive 實測）

`probe-interactive` 在 `https://api.example.com/` 抓到 **15 個**候選互動元件
（觸發器包含「Toggle theme」、「Product」、「Developers」、「Solutions」、
「Privacy Settings」以及第二層的 tab）。

> 🔴 **15 個裡有 14 個的 `looksReal` 是 `false`，只有下面這一個帶著真實樣式。**
> 依 KNOWN-ISSUES 的規則，`interactive.json` 一律只能當線索。
> 本次**沒有**做人工瀏覽器複驗，所以以下全部標為「未複驗」。

**唯一帶完整可見樣式的一筆**（觸發器「Toggle theme」，`aria-haspopup`）：

| 欄位 | 實測值 |
|---|---|
| tag / role | `div` / **`role="menu"`** |
| cls | `z-50 min-w-32 overflow-hidden` |
| box | 240 × 94 @(1024, 678) |
| background | `oklch(1 0 34)` = **`#FFFFFF`** |
| border | `1px solid oklch(0.1 0 34 / 0.144163)` |
| radius | **6px** |
| shadow | `0 4px 6px -1px rgba(0,0,0,.1), 0 2px 4px -2px rgba(0,0,0,.1)` |
| padding | **4px** |
| z-index | **50** |
| animation | **`enter .15s ease`** |
| `looksReal` | **`false`** ／ 駁回理由：`position: static` 且與觸發器無 `aria-controls` 關聯 |

**本 bundle 怎麼處理**：新增 `.et-menu` / `[data-comp="menu"]`
（`components/components.css`），**只採用它的幾何量測值**
（min-width 128px、radius 6px、padding 4px、z-index 50、上面那組雙層陰影、
`.15s ease` 淡入進場），**顏色改吃 bundle token**。
理由：`#FFFFFF` 是**淺色站**的底色，直接搬進本 bundle 的深色預設會變成白塊。

**其餘 14 筆為什麼不寫進 bundle**（`rejectReasons` 原文摘要）：

| 觸發器 | 抓到的東西 | 駁回理由 |
|---|---|---|
| Privacy Settings | `div.w-full py-0!` 1440×101 | 沒有任何可見樣式；`static`、無 `aria-controls` |
| Solutions | `span` 135×40，子元素 0 | 沒有任何可見樣式 |
| Product ×3 | `div.border-y border-border` 1440×202、`img` 1070×603 | `static`／`relative`、無 `aria-controls`，像是頁面既有區塊 |
| Developers ×2 | `section.border-b border-border` 1440×862 / 1440×898 | **尺寸剛好等於視窗**，像定位殼不是面板 |
| L2 tab ×4（Table Editor / React / Next.js / Flutter） | `li`、`section`、`div.block dark:hidden` | 沒有任何可見樣式；`static`、無 `aria-controls` |
| Product（`a.group flex flex-col` 538×375） | 底 `#FFFFFF`、邊框 1px、radius **8px** | 有樣式但 `static`、無 `aria-controls` —— **這其實是頁面上的卡片，不是浮層** |

> ⚠️ 「尺寸剛好等於視窗」「沒有任何可見樣式」是誤判的招牌症狀
> （KNOWN-ISSUES #14）。看到這兩句就不要當成面板樣式抄。

---

## 響應式斷點（probe-responsive 實測）

**CSS 裡宣告的斷點**（依規則數排序，共 8 個）：

```
min-1024px(363)  min-768px(342)  min-640px(194)  min-1280px(188)
min-1536px(34)   min-480px(15)   max-600px(6)    max-769px(3)
```

**實測會換版的只有 3 個**（前後 1px 真的改了東西）：

| 斷點 | 實測變化 |
|---|---|
| **640px** | h1 字級 **34px → 46px** |
| **768px** | 一行欄數 **4 → 5**（`ul.grid`） |
| **1024px** | 一行欄數 **5 → 6**（`ul.grid`） |

> ⚠️ 宣告了 8 個、實際換版只有 3 個 —— 其餘 5 個（1280 / 1536 / 480 / 600 / 769）
> **量不到版面變化**。這是「宣告數量」與「有效數量」的典型落差，
> 不要照抄 CSS 裡的斷點清單當設計規則。

三個尺寸的完整量測（**三者皆無橫向溢出，溢出率 0%**）：

| 視窗 | 主容器 | 一行欄數 | h1 | nav |
|---|---|---|---|---|
| 390px | 100% | 4（`div.grid`） | **34px** | 顯示 |
| 768px | 100% | 5（`ul.grid`） | **46px** | 顯示 |
| 1440px | 100% | 6（`div.grid`） | **46px** | 顯示 |

**bundle 的對齊狀況**：

- `.ds-grid` 的 768px / 1024px 兩個斷點與實測一致 ✓
- **640px 的 h1 換級本次才補上**：`components.css` 的行動版 h1 從
  憑感覺挑的 `32px` 改成實測的 **`34px`**（同檔案的 h2 26px / h3 20px
  原站沒有量到，**是補的**，已在註解標明）
- nav 在 390px 仍顯示（原站不收成漢堡選單），本 bundle 的 `.et-nav`
  用 `flex-wrap` 折行，同樣不收 —— 一致

---

## 深淺主題（probe-theme 實測）

```
dualTheme: false
mechanism: { prefersColorScheme: false,
             attrs:   ["data-theme=\"dark\"" ],
             classes: ["dark", "light"],
             storageKeys: [] }
單一主題實測: bg oklch(0.995 0 34) / ink oklch(0.1 0 34) / isDark false
```

### 🔴 「宣告了」不等於「切得動」

原站的 DOM 上**確實掛著** `.dark` / `.light` class 與 `data-theme="dark"` 屬性，
`captures/supabase/theme-modes.json` 裡也有 253 個 CSS 變數，
其中一整組是 `--colors-gray-dark-alpha-*` / `--colors-slate-dark-alpha-*`
這種明顯是為深色準備的 token。

**但 probe 實測 `dualTheme: false`：**

- `prefersColorScheme: false` —— 沒有 `@media (prefers-color-scheme)` 生效
- `storageKeys: []` —— 沒有任何主題偏好被寫進 storage
- 切換前後量到的色票**沒有變化**，`isDark` 始終是 `false`

換句話說：**框架（Tailwind + Radix 色階）把雙主題的線都拉好了，
但抓取當下這個頁面切不動。**

> ⚠️ **不要因為在 class 清單裡看到 `dark` 就寫「原站有雙主題」。**
> 這是 G-7「拿推論冒充實測」的同型陷阱：
> 看到 `dark` class 是**觀察**，「原站可以切換深色」是**推論**，
> 而實測結果**否定**了這個推論。

### 原站唯一實測到的那一套（= 本 bundle 的淺色模式）

| 角色 | 原站實測 | 轉為 sRGB |
|---|---|---|
| 頁面底 | `oklch(0.995 0 34)` | **`#FDFDFD`** |
| 卡片底 | `oklch(1 0 34)` | **`#FFFFFF`** |
| 主要文字 | `oklch(0.1 0 34)` | **`#030303`** |
| 次要文字 | `oklch(0.52065 0 34)` | `#696969` |
| 主 CTA 底 | `rgb(114, 227, 173)` | **`#72E3AD`** |
| 主 CTA 文字 | `oklch(0.1 0 34)` | **`#030303`** |
| 主 CTA 邊框 | `oklab(0.685565 -0.144466 0.057858 / .75)` | **`rgba(22,182,116,.75)`** |
| 品牌綠（logo / 前景） | `#3ECF8E`（page.html 出現 87 次）、設計 token `--color-brand-900: #3fcf8e` | — |

`tokens/colors.css` 的 `[data-theme="light"]` 區塊已逐項對齊上表。

### 深色模式是補的 —— 補了什麼、為什麼這樣補

| 補的 token | 值 | 依據 |
|---|---|---|
| `--color-bg` / `--color-surface` | `#131413` / `#181A19` | **推測**：把原站 `#FDFDFD`/`#FFFFFF` 的中性明度反轉，並保留 2~4% 綠味飽和度，讓綠 CTA 仍像「從底色長出來」 |
| `--color-ink` | `#EDEFEE` | **推測**：`#030303` 的鏡像，深底對比 15.99 |
| `--color-brand-deep` | `#006239` | **推測，原站沒有這個值**（`grep 006239` 在 `page.html` / `styles.css` 皆 0 命中）。原站最接近的深綠是設計 token `--color-brand-1100: #2b825b` 與 `--color-green-1100: #18794e`。選 `#006239` 是為了配 `#EDEFEE` 文字達到對比 6.48 |
| `--color-brand-edge` | `rgba(62,207,142,.3)` | **推測**：對應原站淺色版「亮綠帶透明當邊框」的手法（原站淺色是 `rgba(22,182,116,.75)`），深底上把透明度降到 .3 才不會過亮 |
| `--code-bg` | `var(--color-bg)` | **推測**：原站程式碼區塊在淺色下比卡片暗一階，深色沿用同一個「凹槽」邏輯 |

> ⚠️ 這些值**都不是原站量到的**。要 100% 忠於 supabase.com，
> 請用 `[data-theme="light"]`（`EmeraldTerminal.applyTheme('light')`）。
> 深色模式的價值在於「這套綠味邏輯延伸到深色會長什麼樣」，
> 而不是「supabase.com 的深色版」。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「原站**有雙主題**，切換方式 `html[data-theme="light"]` / `html.light`」（`systems/supabase/DESIGN.md` 舊 465-468 行） | `probe-theme` 實測 **`dualTheme: false`**。`.dark`/`.light` class 與 `data-theme="dark"` 屬性**確實存在**，但 `prefersColorScheme: false`、`storageKeys: []`、切換前後色票不變 | **看到 class 就下結論**。「DOM 上有 dark class」是觀察，「原站可切深色」是推論 —— 而實測否定了推論（G-7 同型） |
| 2 | 「淺色模式（**原站實測值**）」，深色是主角、淺色是附屬（`tokens/colors.css` 舊註解） | 反過來：**淺色才是原站唯一實測到的主題**，`isDark: false`；深色整套是補的 | 初版把 bundle 的預設模式（深色）誤當成原站的模式 |
| 3 | 「14 組 keyframes 其中 **12 組**來自第三方」 | **14 組全部**是第三方（sonner 4 + vaul 10），逐一對照 `styles.css` 的 `@keyframes` 位置確認 | 沒有逐條核對就給了一個約略數字 |
| 4 | 行動版 h1 用 `32px`（`components.css` `@media (max-width:640px)`） | `probe-responsive` 實測 **390px 時 h1 = 34px**，640px 是真的換版斷點 | 憑感覺挑了一個「看起來合理」的數字，沒有量 |
| 5 | 主按鈕邊框 `rgba(21, 182, 116, .75)`（淺色） | 原站 `oklab(0.685565 -0.144466 0.057858 / .75)` 換算 = **`rgba(22, 182, 116, .75)`** | 換算誤差 1（R 通道），已對齊 |
| 6 | 「這站**沒抓到可用的互動元件資料**，本規格不含下拉選單樣式」（`systems/supabase/DESIGN.md` 舊 544 行） | 新版 probe 抓到 **15 個**候選，其中「Toggle theme」那筆帶完整幾何（radius 6px / padding 4px / z-index 50 / 雙層陰影 / `enter .15s ease`） | 舊資料是強化前的 probe 跑出來的；能力升級後結論要重跑，不能沿用 |
| 7 | 「漸層外框**需要多一層 DOM**，純 CSS 無法在單一元素上同時做漸層邊框與實色底」（`systems/supabase/DESIGN.md` 舊「已知限制」） | bundle **早就用單元素寫法實作**（雙 background + `background-clip`），同一份 DESIGN.md 的第 250 行也寫了這個寫法 | 上游 DESIGN.md 的「已知限制」沒跟著特徵 CSS 一起更新，**自己跟自己矛盾** |
| 8 | 淺色模式的語法高亮 `--syntax-func: #B05A16`、`--syntax-comment: #6E7270` | 在 **`--code-bg` `#F1F3F2`** 上對比只有 **4.36 / 4.38**，不到 AA。改為 `#9A4E13`（5.43）／`#5F6361`（5.47） | 這兩個色是**在頁面底 `#FDFDFD` 上**挑的（那裡是 5.94 / 5.48，過關），但它們實際畫在**比頁面暗一階的 code block 底**上。`--code-bg` 是後來為了修「白底白 code」才新增的 token，**新增了底色卻沒回頭重算畫在它上面的文字色** |

> 🔴 **第 8 列是這次 emerald-terminal 唯一的功能性 bug，而且之前「全綠」過。**
> 原因是 `REBUILD-BRIEF.md` 寫的 `node scripts/audit-render.mjs <bundle>`
> 從 repo 根目錄跑會解析到不存在的路徑（腳本用 `path.resolve('..', …)`，
> 假設 cwd 是 `scripts/`），Chrome 開到錯誤頁後**照樣印 `lowContrast: none` 並 exit 0**。
> 正確跑法（`cd scripts` 之後）才抓到這 2 個節點。已記進 KNOWN-ISSUES 的 🔴 OPEN。
>
> **通則：新增或變更任何底色 token 之後，要重算所有會出現在該底色上的文字色。**
> 差距只有 0.14（4.36 vs 4.5），目視完全看不出來。

**已核對後確認無矛盾的項目**（查過沒問題，不是沒查）：

- 品牌綠 `#3ECF8E` —— `page.html` 命中 87 次（logo SVG `fill`）、`styles.css` 7 次
  （Tailwind 任意值 class）。設計 token 另有 `--color-brand-900: #3fcf8e`（差 1）。**成立**
- 按鈕圓角 6px —— 8 個按鈕樣本中 5 個是 `6px`、2 個 `pill/full`、1 個 16px。**成立**
- 按鈕 padding `8px 16px` —— 樣本中 `Start your project`（大）與 `Request a demo` 都是
  `8px 16px 8px 16px`。**成立**
- 卡片圓角 12px + 內卡 11px —— 卡片樣本明確成對出現
  （外 `rounded-lg md:rounded-xl` radius 12px / padding 1px，
  內 `rounded-[7px] md:rounded-[11px]` radius 11px）。**外 12 內 11 的 −1px 規則成立**
- 容器最大寬 1280px —— `computed.json` 的 `spacing.containerMaxWidth: 1280`。**成立**
- 間距基數 4px —— 出現次數 top：8(251)、16(69)、24(54)、4(43)、32(32)、12(27)。**成立**
- 字體堆疊 Manrope（標題 34 次）/ Inter（內文 154 次）/ Source Code Pro（44 次）。**成立**
- h1 46px / w500 / lh 1.0、h2 34px / w600 —— 與 `typography.css` 一致。**成立**
- `sampleHealth` 按鈕 8 / 卡片 10，`thirdPartyExcluded` 為**空陣列**，
  抽到的 `cls` 沒有 `mkto` / `geo-` / `onetrust` / `intercom` 任何一個。
  `viewport.png` 目視：頂部只有 Supabase 自家的活動橫幅，**無 modal、無遮罩、無聊天機器人**。
  **來源乾淨**

---

## 檔案結構

```
styles.css                 統一入口
tokens/
  fonts.css                Manrope / Inter / Source Code Pro / Noto Sans TC
  colors.css               深淺雙主題
  spacing.css              間距、圓角、版面
  typography.css           字級與雙色標題
  motion.css               轉場曲線
components/
  components.css           元件樣式
  components.bundle.js     零相依 vanilla JS，window.EmeraldTerminal
examples/
  home.html                完整首頁
  ui-kit.html              元件一覽
assets/fonts/              內嵌字型（embed-fonts.mjs 產生）
```

## 已知限制

- **三套字體**都要載入，比單字體系統重
- 帶綠味的近黑在色偏藍的螢幕上會被抵銷，看起來就是普通灰
- 深綠按鈕 `#006239` 對比 6.48，過 AA 但**沒過 AAA**（需 7.0）
- 原站首屏有 three.js WebGL 粒子背景，**不在本 bundle 內**
  （識別度在漸層外框與雙色標題，不在背景動畫）
- 🔴 **深色模式沒有原站佐證。** `probe-theme` 實測 `dualTheme: false`，
  原站只有淺色。深色整套是依綠味邏輯外推的（`--color-bg` `#131413`、
  `--color-brand-deep` `#006239` 等在原站 grep 0 命中）。
- 🟡 **`.et-menu` 的樣式來源未經人工複驗。** 它的幾何值來自
  `interactive.json` 中 `looksReal: false` 的一筆（駁回理由：`static`、
  無 `aria-controls`）。**只採用幾何、不採用顏色**已降低風險，
  但「原站的下拉真的長這樣嗎」尚未用瀏覽器實際點過確認。
- 🟡 **原站 `sampleHealth` 的 `rawButtonHints` 只有 5，實際抽到 8 個按鈕**
  ——樣本數高於線索數，`thirdPartyExcluded` 為空，判定為**來源乾淨**。
  但 8 個樣本裡有 1 個是 `Skip to content`（跳過連結）、
  1 個是推文卡片（`block group/tweet-card`，其實是卡片不是按鈕），
  真正的 CTA 樣本只有 6 個。**「8 個按鈕」不要當成 8 個按鈕變體。**
- 🟡 **`/homepage.md` 這個 probe-pages 樣本不是版面樣本**（純 markdown 檔，
  無 header/nav/footer、無標題結構）。內頁規則的結論只建立在
  `/pricing`、`/docs`、`/blog` 三頁上，**樣本數是 3 不是 4**。
