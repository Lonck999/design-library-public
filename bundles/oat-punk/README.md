# Oat Punk

> 手繪粗體字配方格紙：全站零圓角、硬邊落影、米白底。
> 用於食品飲料品牌、獨立廠牌、有態度的 DTC 商品、活動與週邊。

拆解自 [oatly.com](https://api.example.com)。

- **重抓**：2026-08-29T03:46:58Z（修正 shadow DOM 穿透、子元素疊層、第三方排除後複驗）
- **擷取健康度**：按鈕 5 / 卡片 10 / 原始碼線索 17，**無警告**
- **四支 probe**：`page-patterns` / `interactive` / `responsive` / `theme-modes`，
  資料在 `captures/oatly/`
- **上游拆解檔**：`systems/oatly/DESIGN.md`（已同步本次的更正）

還原度已驗證：色彩基準 1/1、原站主色覆蓋 3/3、圓角通過、**特徵 CSS 5/5**。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<script>
  document.body.innerHTML = OatPunk.Button({ label: 'BUY NOW', variant: 'primary' });
</script>
```

`examples/ui-kit.html` 是所有元件一覽，`examples/home.html` 是完整頁面。

---

## 這套系統在做什麼

**它把「包裝盒上的手寫字」搬到網頁上，而且拒絕任何柔化。**

一般食品品牌網站走溫暖路線：圓角、柔和陰影、大圖、留白。
這套系統反過來 —— 全站圓角 0、陰影是硬邊黑塊、背景是方格紙，
看起來像有人拿麥克筆在筆記本上直接寫。

| 一般食品品牌站 | Oat Punk |
|---|---|
| 圓角 8-16px | **全部 0** |
| 柔和陰影 `0 4px 12px rgba(0,0,0,.1)` | **硬邊 `2px 2px 0 0`** |
| 純白或漸層底 | **米白 `#FFFEF6` + 方格紙** |
| 主色鋪滿 | **黑白為主**，粉／橘只點綴 |
| 字重 700 做強調 | **字重永遠 400**，靠字體本身的粗 |

### 跟 Conference Vivid 怎麼選

同屬 memphis-y2k，但**性格相反**：

| | Conference Vivid | Oat Punk |
|---|---|---|
| 色彩 | 三色漸層、螢光 | **黑白骨架**，粉橘點綴 |
| 圓角 | pill 按鈕 | **全部 0** |
| 陰影 | 柔和發光 | **硬邊黑塊** |
| 動效 | SVG 路徑描繪 | **位移與彈跳**，不用淡入 |
| 氣質 | 熱鬧、歡迎 | **有話要說、不怕被討厭** |

---

## ⚠️ 五個容易寫錯的地方

### 1. 底色是 `#FFFEF6` 不是 `#FFFFFF`

差別只有一點點黃，但那一點點就是「紙」和「螢幕」的差別。
改成純白之後方格紙看起來像試算表，不像筆記本。

### 2. 字重永遠 400

```css
font-family: 'Archivo Black';
font-weight: 400;   /* ✓ */
font-weight: 700;   /* ✗ 瀏覽器會合成假粗體，邊緣糊掉 */
```

Archivo Black 本身就是超粗體。粗細對比靠**換字體**（Archivo Black ↔ Archivo），
不靠字重。

### 3. 方格線透明度要 7% 以下

```css
--grid-line: rgba(0, 0, 0, .07);
```

⚠ 要淡到幾乎看不見。一旦加深就變成試算表。

### 4. `border` 和 `inset` 陰影不要混用在同一個元件

兩條 1px 黑線疊在一起會變成 2px，看起來像壞掉。

- **卡片、按鈕** → 用 `border`（需要外部落影配合）
- **輸入框、面板** → 用 `inset`（focus 加粗時位置不會跳 1px）

### 5. 按鈕當連結用時要拿掉全域底線

```css
a.op-btn, a.op-btn:hover { text-decoration: none; }
```

全域 `a { text-decoration: underline }` 會讓 `<a class="op-btn">` 多一條底線 ——
按鈕已經有邊框了，底線是多餘的噪音。（UI Kit 截圖抓到過。）

---

## 招牌手法

### 硬邊落影 + hover「壓下去」

```css
.op-card {
  border: 1px solid var(--color-line);
  border-radius: 0;
  box-shadow: 2px 2px 0 0 var(--color-ink);   /* 沒有 blur */
}
/* ⚠ hover 是「壓下去」不是浮起來：
   卡片往右下位移，陰影同時縮短，總視覺高度變低。
   這跟一般 UI 相反，是這套系統的個性。 */
.op-card:hover { transform: translate(1px, 1px); box-shadow: 1px 1px 0 0 var(--color-ink); }

/* 按鈕按下去是「完全按進去」—— 位移 2px，陰影歸零 */
.op-btn:active { transform: translate(2px, 2px); box-shadow: 0 0 0 0; }
```

### 導覽的 8px 白邊

```css
.op-btn--nav {
  border: 8px solid var(--color-bg);   /* ⚠ 白邊不是背景色 */
  background: transparent;
  box-shadow: none;
}
```

在方格紙上「挖出」一塊乾淨區域 —— 白邊本身就是視覺分隔，
不需要邊框也不需要陰影。這是原站很特別的手法。

### 方格紙背景（零檔案）

```css
body {
  background-image:
    linear-gradient(var(--grid-line) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid-line) 1px, transparent 1px);
  background-size: 24px 24px;
}
```

原站是一張 SVG，這裡用雙 `linear-gradient` 重現 —— 零檔案、可無限縮放、
換色只要改一個變數。

---

## 深色模式 = 影印機的負片

⚠⚠ **原站沒有深色模式**（實測 `probe-theme` 確認），這是本 bundle 加的。

**直接把黑白對調會出事**：這套系統的陰影是純黑硬塊，用來做「貼紙疊在紙上」
的層次。底色一變黑，黑陰影就消失了 —— 整個立體感歸零。

所以深色版的隱喻換成**影印機的負片／曬圖**：

| | 淺色 | 深色 |
|---|---|---|
| 隱喻 | 米白紙 + 黑墨 | 炭黑 + 米白（負片） |
| 底色 | `#FFFEF6` | `#14140F`（帶暖，對應米白的黃） |
| 前景 | `#000000` | `#FFFEF6` |
| **陰影** | 黑硬塊 | **米白硬塊** |
| 點綴色 | `#FBCCCC` / `#FDCF85` | 壓暗版本，避免過亮刺眼 |

> **陰影顏色跟著前景走，不跟著背景走。**
> 這是硬陰影風格做深色版的關鍵 —— 柔陰影系統不會遇到這個問題。

切換用 `data-theme="dark"` 或 `OatPunk.applyTheme('dark')`。
沒存過偏好時**不寫 `data-theme`**，交給 `prefers-color-scheme`。

---

## 動效：滑進來、彈進來，不淡入

**這套系統幾乎不用 `opacity` 淡入。** 東西是「滑進來」「彈進來」「蓋過來」的，
不是「浮現」—— 淡入太溫柔，不符合這個調性。

### 🔴 更正：squiggle 不是動畫，是 mask-image

舊版寫：「原站的動畫名字叫 `slide-in-from-top-squiggle`、`-jagged`（波浪、鋸齒），
實際上只是 `translateY` 位移」。

**用 2026-08-29 的新資料複驗後，這個說法必須改寫兩處：**

| | 舊版 | 新資料實測 |
|---|---|---|
| keyframes 數量 | 11 組 | **9 組** |
| `slide-in-from-top-squiggle` / `-jagged` | 「是動畫，只是內容是位移」 | **這兩個動畫名不存在** —— keyframes 清單裡沒有，`styles.css` 與 `page.html` 全文搜尋也是 0 |
| `Squiggle` 出現在哪 | （未提） | 原站 CSS 出現 **16 次，全部在 `mask-image` 規則上**，沒有一次在動畫上 |

**九組 keyframes 的完整清單**（`captures/oatly/computed.json`）：

```
VideoPlayer-fadeOut   fadeIn   fadeOut
Counter-maxed-value   BarChart-barBounce   ci-bounce
PageTransition-darken   PageTransition-fillScreen   PageTransition-shrink
```

**手繪感真正的載體是 `mask-image`**，全站 35 條宣告：

```css
.frames-module_maskTopAndBottomSquiggle1 {
  mask-image: url("…/image-border-top.svg"),
              linear-gradient(0deg, #fff, #fff),
              url("…/image-border-bottom.svg");
  mask-position: center top, center center, center bottom;
  mask-repeat: repeat-x;                    /* ← 關鍵：平鋪不拉伸 */
  mask-size: auto 0.5rem, 100% calc(100% - 0.9rem), auto 0.5rem;
}
.frames-module_compensateMaskTopAndBottomSquiggle1 {
  margin-top: -0.3rem; margin-bottom: -0.3rem;   /* 把咬掉的高度補回來 */
}
```

三層遮罩（上緣 SVG 平鋪 + 中段實心 + 下緣 SVG 平鋪）把方形圖片的邊
「咬」成手撕紙的波浪。`repeat-x` 讓一小段波浪橫向平鋪，
**元素多寬都不會把波浪拉變形** —— 這是用單張全尺寸 SVG 做不到的。

> ⚠ **舊版的結論方向是對的**（「照抄動畫不會得到手繪感」），
> **但它的理由建立在一組不存在的動畫名上。**
> 這正是 AGENT-LESSONS 講的「不要被 keyframe 名字騙了」——
> 而且這次連名字本身都要重新查證，不能沿用舊筆記。

**本 bundle 已把這個手法實作出來**：`.op-torn` / `.op-torn--top` /
`.op-torn--bottom` / `.op-torn--compensate`（見 `components/components.css`）。
用 inline data-URI 的等效波浪，不散布原站的 SVG 美術資產。

```html
<div class="op-torn op-torn--compensate">
  <img src="…" alt="">
</div>
```

⚠ **`mask` 會把 `box-shadow` 一起裁掉** —— 硬邊落影在 `.op-torn` 上不會顯示。
要層次的話把 `.op-torn` 包在一個有陰影的外層 div 裡。

⚠ **`--top` / `--bottom` 必須自己重設 `mask-repeat`。**
`.op-torn` 的 `mask-repeat: repeat-x` 是**三層**的值；
`--top` / `--bottom` 只有兩層遮罩，層數對不上時瀏覽器會退回預設的 `repeat`，
波浪在垂直方向也平鋪、糊成一片。
⚠ **這個 bug 是用 CDP 量 computed style 抓到的**（實測到
`mask-repeat: repeat, repeat`）—— 目視截圖只會看到「邊緣有點怪」，
不會意識到是 repeat 模式錯了。修好後複驗為 `repeat-x, repeat-x`。

### 兩個真的照抄原站的動畫

| bundle | 原站來源 | 對得上嗎 |
|---|---|---|
| `op-bounce` | `ci-bounce` | ✓ 逐格相同（40% `-30px`、60% `-20px`）。⚠ 原站的 0/20/50/80/100% 是**空規則**，這裡補上 `translateY(0)` 讓 fill-mode 行為可預期 |
| `op-bar-bounce` | `BarChart-module_barBounce` | ✓ 逐格相同（40% `1.03`、70% `0.97`）。⚠ 原站計時是 `.4s cubic-bezier(.34,1.56,.64,1) .2s **1 次**`，不是 infinite —— 要對齊原站用 `.op-bar--once` |

`op-slide-in-squiggle` / `-jagged` **是本 bundle 自己設計的**，名字沿用舊版識別，
不代表原站有同名動畫。

### 原站的 transition 節奏

原站實測只有兩種 transition：

```
translate | 0.3s | ease         ×3
color     | 0.4s | ease-in-out  ×1
```

原站 CSS 變數也定義了 `--transition-duration: 0.3s` /
`--transition-timing-function: ease-in-out`。

本 bundle 的 `--op-fast: .1s` / `--op-base: .16s` **比原站快很多**，
這是刻意的：硬陰影的「壓下去」需要即時回饋，0.3s 會有黏滯感。
需要原站節奏時用 `--op-site` / `--op-site-ease`（已寫進 `tokens/motion.css`）。

骨架動畫用 `steps(1)` 硬切而不是漸變：

```css
.op-skeleton { animation: op-blink 1s steps(1) infinite; }
```

---

## 語氣與文案原則

Oatly 的文案是它品牌的一半，語氣規則比視覺還嚴格：

- **自嘲、不推銷**。不寫「最好的燕麥奶」，寫「我們也不知道為什麼你會讀到這裡」
- **句子可以不完整**。破折號、括號、突然轉折都可以
- **標籤用全大寫**：`PRODUCTS`、`SUSTAINABILITY` —— 像商品標籤而非導覽
- **不要用驚嘆號堆熱情**，那會變成一般的行銷網站
- **分寸拿捏**：可以很吵、不能很假。所有玩笑都建立在「產品資訊講得清楚」之上

---

## 無障礙實測

深淺兩個模式，全站所有直接文字節點掃描 WCAG AA：**各 0 違規**。

⚠ 點綴色（粉、橘）在深淺模式下**都是亮色**，所以標籤文字用
`--color-on-accent`（深色模式下是炭黑）而不是 `--color-ink`。
底色不隨主題反轉的元件，文字色也不能反轉。

---

## 什麼時候不該用這個風格

- **需要信賴感的介面**（金融、醫療）—— 硬邊與塗鴉感會顯得不夠嚴肅
- **資訊密集的表格** —— 零圓角加黑框會讓畫面像監獄鐵窗
- **內容量大的閱讀頁** —— 方格紙背景會干擾長文閱讀

它適合：**有話要說、而且不怕被討厭的品牌。**

---

## 檔案結構

```
styles.css                 統一入口 + 方格紙 + focus
tokens/
  fonts.css                Archivo Black / Archivo / Noto Sans TC
  colors.css               紙張 + 負片雙主題
  spacing.css              零圓角、間距、硬陰影
  typography.css           字重 400、全大寫標籤
  motion.css               位移、彈跳、steps(1) 骨架
components/
  components.css           元件樣式
  components.bundle.js     零相依 vanilla JS，window.OatPunk
examples/
  ui-kit.html              所有元件
  home.html                完整頁面
assets/fonts/              內嵌字型
```

## 元件

`Card` `Panel` `Button` `Tag` `Badge` `Input` `Textarea` `Field`
`Topbar` `Footer` `Skeleton` `Bar` `ThemeToggle`

**純 CSS 的修飾詞**（沒有對應的 JS 函式，直接掛 class）：

| class | 用途 |
|---|---|
| `.op-torn` | 手撕紙波浪邊（上下都咬）—— 原站真正的 squiggle 機制 |
| `.op-torn--top` / `--bottom` | 只咬上緣 / 只咬下緣 |
| `.op-torn--compensate` | 補回被咬掉的高度（原站是 `-0.3rem`） |
| `.op-topbar--sticky` | 黏頂導覽列（原站 nav 實測 `sticky` 126px） |
| `.op-bar--once` | 長條圖彈跳的原站計時（`.4s` 一次，不是 infinite） |
| `.ds-cards--wide` | 卡片佔雙欄（對應原站 643 = 303×2 的格線） |

## 內頁版面規則（probe-pages 實測）

掃了 5 個頁面（`origin: https://api.example.com/`）。
**這一站的內頁與首頁版面規則幾乎一致 —— 差異在內容，不在骨架。**

| 頁面 | 主容器 | 行寬 measure | 標題 | 文字量 | footer |
|---|---|---|---|---|---|
| `/` | 1440px（100%） | undefined | h1 32px ×2、h2 27px ×**19** | 1825 | 202px |
| `/da-dk` | 1440px（100%） | **520** | h1 32px ×2、h2 27px ×13 | 1570 | 202px |
| `/de-de` | 1440px（100%） | undefined | h1 32px ×2、h2 27px ×13 | 1646 | 202px |
| `/en-au` | 1440px（100%） | undefined | h1 32px ×2、h2 27px ×14 | 1643 | 202px |
| `/en-gb` | 1440px（100%） | undefined | h1 32px ×2、h2 27px ×20 | 1892 | **254px** |

五頁共通：**header 900px、nav 126px `sticky`、`aside` 五頁全部沒有**。

**四件值得記的事：**

1. **五個頁面全部是地區版首頁**（`/da-dk`、`/de-de`、`/en-au`、`/en-gb`），
   不是真正的內頁。probe 抓的內頁連結全部指向語系切換 ——
   ⚠ **所以「內頁跟首頁不一樣」這件事，這一站等於沒測到。**
   這是有效但受限的結果：資料證明了地區版之間高度一致（h1 全部 32px、
   容器全部 100%、header/nav 尺寸完全相同），**沒有**證明產品頁或文章頁長什麼樣。
2. **`h1` 每頁都是 2 個。** 五頁全部 `h1:32px×2` —— 這是 hero 標題 + 某個區塊標題
   的固定組合，不是意外。
3. **`h2` 是 27px，但 capture 量到的 h2 是 16px。** 兩者不衝突：
   capture 取「文件裡第一個 h2」，probe-pages 取頁面主要區塊的 h2。
   **原站的 h2 有兩種用法**（詳見 `tokens/typography.css` 的註解）。
4. **`nav` 是 `sticky` 且高 126px。** 本 bundle 的 `.op-topbar` 預設不黏，
   已補 `.op-topbar--sticky` 供對齊原站使用。
   ⚠ 但 probe-responsive 又量到「nav 隱藏」——
   兩者不衝突：**存在且佔位，但視覺上收在漢堡選單裡**。

> ⚠ **推測（非實測）**：`/en-gb` 的 footer 多 52px，
> 幾乎確定是英國站多一列法規連結，但 probe 沒給 footer 內容，所以這是推論。

---

## 互動元件（probe-interactive 實測）

**已探測，抓到 1 個 —— 但這 1 個判定為不可用，實際可用資料是 0。**

| 欄位 | 值 |
|---|---|
| 類型 | 展開內容（手風琴） |
| 觸發器 | 「Close browser page」（header/nav button） |
| 元素 | `div` / role `null` / cls `BrowserDesktop_DesktopBar__FIwUz` / 子元素 1 |
| box | 1399×45 @(21, 834) |
| position | **`static`** / z-index `auto` / opacity `1` |
| 背景 | `#FFFFFF`，bgImage `null` |
| 邊框 | `1px solid #000000`，radius `0px` |
| 陰影 | **`null`** |
| transform / animation | `null` / `null`，transition `all` |
| **`looksReal`** | **`false`** |

probe 自己留了保留理由：

> position: static 且與觸發器無 aria-controls 關聯，可能是頁面既有區塊

**依 KNOWN-ISSUES 的 WATCH 條目（互動判定一律人工複驗），這一筆判定為誤判**：

- `position: static` —— 真正的浮層不可能是 static，它必須脫離文件流
- **沒有 `aria-controls` 綁定**觸發器與面板
- **沒有陰影、沒有 z-index、沒有 transform** —— KNOWN-ISSUES #14 明載
  「無特殊樣式是這個 bug 的招牌症狀」
- 1399×45 的尺寸 + `BrowserDesktop_DesktopBar` 的命名 ——
  這是**頁面本來就有的一條裝飾工具列**（模擬瀏覽器視窗的假網址列），
  跟「Close browser page」按鈕在視覺上相鄰，所以被誤配對

> **結論：本 bundle 沒有任何浮層元件（下拉、Modal、Tooltip），這是誠實的空缺。**
> 需要時請人工複驗後補上，不要從這筆資料推。

**真正有用的互動資料來自 capture 的 `hover/focus 狀態`（40 筆）**，
這些是有出處的：

| 原站選擇器 | 宣告 | 本 bundle 對應 |
|---|---|---|
| `.u-richText a:not(.Button):hover` | `opacity: 0.5` | ⚠ 未採用 —— 本系統連結 hover 改用加粗底線（見下方說明） |
| `.u-richText .Button.is-customColor:hover` | `filter: brightness(0.85)` | ⚠ 未採用 |
| `.u-richText a.Button--primary:hover` | `color: rgb(198,198,198)` | ⚠ 未採用 |
| `.u-richText .Button--primary:active` | `color: rgb(136,136,136)` | ⚠ 未採用 |
| `.flickity-button:focus` | `box-shadow: rgb(17,153,255) 0 0 0 5px` | ⚠ 未採用 —— 那是輪播套件（Flickity）的預設藍環，**不是 Oatly 的設計** |

> ⚠ **`.u-richText a:not(.Button)` 這個寫法值得記**：原站自己就在容器級連結規則裡
> 排除了按鈕元件 —— 跟 KNOWN-ISSUES #13 的修法完全一樣。
> 本 bundle 的 `.op-nav a:not(.op-btn)` 是同一個手法，這下有原站佐證了。

**為什麼原站的 hover 沒有照抄**：原站的 hover 全部是「變灰／變透明」
（`opacity .5`、`color #C6C6C6`、`brightness(.85)`），
但這套系統只有黑白兩個結構色，變灰等於引入第三個色階。
本 bundle 改用**位移 + 陰影縮短**（「壓下去」）表達 hover ——
這是刻意的替換，理由寫在 `components/components.css`。
`.flickity-button` 那組是第三方輪播套件的樣式，**不是原站設計，一律不採用**。

---

## 響應式斷點（probe-responsive 實測）

**CSS 宣告 8 個斷點，實測真的會換版的只有 768px 一個交界。**

| | 值 |
|---|---|
| CSS 宣告（依規則數） | `min-768px`(250)、`max-767px`(60)、`min-992px`(33)、`max-576px`(31)、`max-1199px`(12)、`max-768px`(12)、`max-1439px`(9)、`min-1200px`(7) |
| **實測會換版** | `767px` → h1 **28px → 32px**<br>`768px` → h1 **28px → 32px** |

（767 與 768 是同一個交界的兩側，前後 1px 都量到變化。）

三個視窗寬度：

| 視窗 | 主容器 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 3（`ul.BrowserFooter_LinkList__yugME`） | **28px** | 隱藏 | 0% |
| 768px | 100% | 3（同上） | **32px** | 隱藏 | 0% |
| 1440px | 100% | 3（同上） | 32px | 隱藏 | 0% |

### 🔴 更正：「三個尺寸都是 3 欄」的取樣對象是頁尾

舊版寫「響應式實測只有一個斷點（767px），欄數三個尺寸都是 3 欄 ——
這符合它『版面像海報』的個性：欄數固定，字級才變」。

**斷點的部分是對的，欄數的部分取樣取錯了對象。**

那個 3 欄的選擇器是 `ul.BrowserFooter_LinkList__yugME` ——
**是頁尾的連結清單，不是內容區的卡片格線**。
probe 挑的是「頁面上欄數最多的容器」，剛好挑到頁尾。

所以實測只證明了**頁尾連結清單**三個尺寸都是 3 欄，
**沒有**證明內容卡片也是。⚠ 不要拿它做全稱推論（G-7）。

**真正有原站依據的格線線索是卡片尺寸**：10 個樣本量到兩種寬度，
`303` 與 `643`（643 ≈ 303×2 + 37）——
這是一個 **2 欄基準、大卡佔雙欄**的格線。已寫進 `tokens/spacing.css` 的註解，
並補了 `.ds-cards--wide` 修飾詞。

### nav 隱藏的兩個面向

三個尺寸的 nav **都是隱藏的，連 1440px 也是** ——
Oatly 桌機版的主導覽藏在漢堡選單後面，不是常駐橫列。
但 probe-pages 又量到 nav 126px `sticky`：
**存在且佔位，但視覺上收起來。** 兩份資料不衝突。

### bundle 的斷點刻意不對齊原站

本 bundle 用 `640px`（縮字級 + 收窄 padding + 減細白邊），原站是 `768px`。
理由：原站 h1 只從 28 變 32px（+14%），
本 bundle 的 `--text-display` 從 48 變 34px（−29%），幅度大得多，要更早開始收。
**原站的 768px 交界已另外補上**（`tokens/typography.css` 檔尾的
`@media (max-width: 767px) { --text-h1: 28px }`）。

⚠ 那條 media query **必須放在 `typography.css` 的最後面**，
放進 `spacing.css` 會被 `typography.css` 的 `:root` 蓋掉
（`styles.css` 的 import 順序是 spacing → typography，同特異性下後載入的贏）。

---

## 深淺主題（probe-theme 實測）

**`dualTheme: false` —— 原站只有一套主題，而且是淺色。**

| 項目 | 實測值 |
|---|---|
| `prefersColorScheme` | `false` |
| `attrs` / `classes` / `storageKeys` | 全部是空陣列 |
| 單一主題 | bg `#FFFFFF` / ink `#000000` / `isDark: false` |
| capture 的 `colorScheme` | `normal` |

**原站完全沒有主題切換機制。** 深色模式（負片版）是本 bundle 加的，
補法與理由見上方「深色模式 = 影印機的負片」。

⚠ 一個小差異值得註明：`theme-modes.json` 量到的單一主題 bg 是 **`#FFFFFF`**，
但 capture 的 `主要背景色 top` 第 1 名是 **`rgb(255,254,246)` = `#FFFEF6`**
（權重 1200943，遠高於第 2 名 `#FFFFFF` 的 257965）。
**兩者都對，量的東西不同**：probe-theme 取 `body` 的背景，
capture 取「畫面上實際覆蓋面積最大的背景色」。
本 bundle 的 `--color-bg: #FFFEF6` 用的是後者 —— 那才是使用者看到的紙色，
`#FFFFFF` 被保留成 `--color-surface`（原站 `--color-primary-white`）。

⚠ 另外 `effectiveBackground` 量到的是
`url(".../browser-desktop-grid.4b0c2fee.svg")`（depth 4，來源 `div.Brow`）——
**原站的方格紙是一張 SVG**，本 bundle 用雙 `linear-gradient` 重現。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「原站動畫叫 `slide-in-from-top-squiggle` / `-jagged`，實際上只是 `translateY` 位移」 | **這兩個動畫名在新擷取資料裡完全不存在**。keyframes 是 9 組（不是 11 組），`styles.css` 與 `page.html` 全文搜尋 `slide-in-from-top` / `jagged` 都是 **0 次**。`Squiggle` 出現 16 次，**全部在 `mask-image` 規則上** | 結論方向對，但**理由建立在一組不存在的動畫名上**。真正的手繪感載體是 35 條 `mask-image` + 四支平鋪邊框 SVG，這是比舊版更強的結論：手繪感不只「不在動畫裡」，它根本不是動畫的一部分 |
| 2 | 「響應式實測只有一個斷點，**欄數三個尺寸都是 3 欄**」 | 斷點的部分正確（768px 交界，h1 28→32px）。但 3 欄的選擇器是 **`ul.BrowserFooter_LinkList__yugME` —— 頁尾的連結清單**，不是內容格線 | probe 挑「欄數最多的容器」剛好挑到頁尾。**拿頁尾的行為推論整站版面** —— G-7 的「不要拿單一樣本做全稱推論」的變形。真正的格線線索是卡片的 303／643 兩種寬度 |
| 3 | 「拆解自 oatly.com（**2026-08-22** 擷取）」 | `capturedAt` 是 **2026-08-29T03:46:58Z**（修正 shadow DOM 穿透、子元素疊層、第三方排除後重抓） | 重抓後 README 的日期沒更新。與 cli-native 的「檔案改了說明沒改」同型 |
| 4 | 「原站首屏被 Cookie 同意條擋住一部分，卡片樣本取自捲動後的區域」 | 新擷取的 `thirdPartyExcluded` 是 **`[]`**，`sampleHealth` 是**按鈕 5 / 卡片 10 / 原始碼線索 17，無警告**。10 個卡片樣本全是 `BaseCard_BaseCard__z1egA`，**沒有一個被 cookie 條影響** | 擷取器 2026-08-28 加了覆蓋層移除，這個限制已經不存在了。留著會讓人以為資料還是髒的 |
| 5 | tokens 完全沒有引用原站的 CSS 變數 | 原站定義了 **110 個 CSS 變數**，其中三個點綴色與本 bundle 完全對得上：`--color-secondary-pink #fbcccc`、`--color-primary-yellow #fdcf85`、`--color-primary-gray #c6c6c6` | 不是錯，是**沒有把出處記下來**。⚠ 而且原站另有一個 `--color-primary-pink: #f8c8d8`（偏紫），跟本 bundle 用的 `#fbcccc`（偏珊瑚）**是兩個不同的粉**。查過按鈕樣本 `MetaInfo_secondaryPink` 用的是 `#fbcccc`，本 bundle 取對了 —— 但這一條差點就變成 G-8 的「值對、指的對象錯」 |

**逐項比對後確認無矛盾的項目**（查過沒問題，不是沒查）：

- **底色 `#FFFEF6`** —— 背景色第 1 名 `rgb(255,254,246)`，權重 1200943，✓
  （與 `theme-modes` 的 `#FFFFFF` 的差異已在上方說明）
- **全站圓角 0** —— `圓角分佈: [{"0px": 350}, {"pill/full": 1}]`。
  350 個 0px、**1 個 pill** —— 那個 pill 是 `Show more` 按鈕
  （`CardGrid_ShowMoreButton`，黑底白字 `borderRadius: pill/full`）。
  ⚠ bundle 的「唯一例外是狀態徽章可以用 pill」剛好對上原站真的有一顆 pill，✓
- **硬邊落影 `2px 2px 0 0`** —— `陰影: [{"rgb(0,0,0) 2px 2px 0px 0px": 18}]`，
  **18 個樣本全是同一個值**，不是單一樣本推論，✓
- **`inset 0 0 0 1px`** —— 第二種陰影 `rgb(0,0,0) 0px 0px 0px 1px inset` ×1，
  來自 tertiary 按鈕（`Read more →`），✓
- **卡片：透明底 + 1px 黑框 + 硬影 + radius 0 + padding 0** ——
  10 個樣本 100% 一致（`BaseCard_BaseCard__z1egA BaseCard_clickEffect__jDbmn`），✓
  ⚠ 卡片的 `backgroundColor` 是 **`rgba(0,0,0,0)` 透明**，bundle 用 `--color-surface`
  是刻意的（透明卡片在方格紙上會讓格線穿過內容）
- **導覽按鈕的 8px 白邊** —— `NavigationLink` 實測
  `border: 8px solid rgb(255,255,255)`、`background: rgba(0,0,0,0)`、
  `boxShadow: none`、`padding: 6px 0px`，✓ 本 bundle 的 `--line-nav: 8px` 完全對上
- **字重 400** —— 五個按鈕樣本 `fontWeight` 全部是 `400`，字級實測六個元素也全部 400，✓
- **全大寫** —— 五個按鈕、h1/h2/a/button/li 的 `textTransform` 全部 `uppercase`；
  **只有 `body` 是 `none`**，✓
- **間距基數 8** —— `間距.common` 第 1 名 `{"value":"8","count":116}`，✓
- **Margo Pro 是商業字型** —— 字體堆疊實測 `"Margo Pro Regular", sans-serif` ×54、
  `"Margo Pro Bold", sans-serif` ×1，確實無法散布，Archivo Black / Archivo 替代成立，✓
- **`animationTech`**：`libs: []`、`scrollDrivenCSS/JS: false`、`canvas 0`、`video 0`、
  `svgCount: 1`、`strokeDashArray: false` —— 與「不用 JS 動畫庫」的主張一致，✓

### 🟡 兩個沒有改、但要說清楚的

1. **`animationTech.prefersReducedMotion` 是 `false`** —— 原站沒做動效降級，
   本 bundle 有做（`tokens/motion.css` 檔尾）。刻意不照抄：無障礙降級是品質底線。
2. **原站 `--color-secondary-green #68c74e` / `--color-secondary-red #e43e39`
   在米白底上不到 AA**（綠 **2.10** / 紅 **4.11**，門檻 4.5）。
   本 bundle 的狀態色用同色相壓暗版本，**原值保留成 `--site-secondary-*`**，
   不刪掉 —— 它們在原站是真實存在的 token（G-8 的教訓：
   「A 是錯的」不等於「A 的值是錯的」）。

---

## 已知限制

### sampleHealth：按鈕 5 / 卡片 10 / 原始碼線索 17 —— 資料健康，無警告

2026-08-29 重抓（修正 shadow DOM 穿透、子元素疊層、第三方排除後）的
`sampleHealth` **沒有任何警告**，這是全庫少數幾份完全乾淨的擷取：

| 檢查項 | 結果 |
|---|---|
| 按鈕樣本 | **5**（門檻 5）✓ |
| 卡片樣本 | **10**（門檻 3）✓ |
| 原始碼線索 | **17** ✓ |
| `thirdPartyExcluded` | **`[]`** —— 沒有第三方被濾掉 |
| 抽到的 `cls` | 全部是 Oatly 自己的 CSS Modules（`BaseCard_`、`Button_`、`NavigationLink_`、`MetaInfo_`、`CardGrid_`），**沒有** `mkto` / `geo-` / `onetrust` / `intercom` |
| 全頁元素數 | 1031 |

⚠ **但有一個第三方樣式混在 `hover/focus 狀態` 裡**：`.flickity-button:*`
（輪播套件 Flickity 的預設樣式，含一個 `rgb(17,153,255)` 的藍色 focus 環）。
`sampleHealth` 沒抓到它是因為它不在按鈕／卡片樣本裡，而在 hover 狀態清單裡。
**本 bundle 沒有採用它**，理由已寫在「互動元件」段落。
> 這是給下次的提醒：**`thirdPartyExcluded: []` 只保證按鈕／卡片樣本乾淨，
> 不保證 `interactionStates` 也乾淨。**

### 其他限制

- **Margo Pro 是商業字型**，已用 Archivo Black / Archivo 替代（都是 OFL）
- 方格紙原本是一張 SVG（`browser-desktop-grid.4b0c2fee.svg`），
  這裡用 CSS 雙 `linear-gradient` 重現 —— 零檔案、可無限縮放
- **原站沒有深色模式**（`dualTheme: false`），負片版是本 bundle 設計的，不是拆解結果
- **`.op-torn` 的波浪 SVG 是本 bundle 自製的**，不是原站的
  `image-border-*.svg`（只抄手法，不抄美術資產）。
  ⚠ `mask` 會裁掉 `box-shadow`，波浪邊與硬邊落影**不能掛在同一個元素上**
- **沒有任何浮層元件（下拉、Modal、Tooltip）。** probe-interactive 抓到的
  唯一一筆 `looksReal: false`，人工複驗判定為誤判（是頁面既有的裝飾工具列）
- **probe-pages 抓到的 5 個「內頁」全部是地區版首頁**（`/da-dk` 等），
  所以「內頁與首頁的差異」這一站等於沒測到。已在該段落標明
- **hover 效果刻意不照抄原站。** 原站用「變灰／變透明」，
  這套系統只有黑白兩色，改用位移 + 陰影縮短
- 響應式：原站實測換版斷點只有 768px 一個（h1 28→32px），
  本 bundle 用 640px，**刻意不對齊**，理由見「響應式斷點」段落
- ⚠ 舊版寫的「原站首屏被 Cookie 同意條擋住」**已不成立** ——
  擷取器 2026-08-28 加了覆蓋層移除，新資料的 `thirdPartyExcluded` 是空的
