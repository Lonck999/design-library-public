# Soft Relief

> 新擬態：元件與底色同一個顏色，靠光源方向相反的雙向陰影從平面「擠」出來。
> 用於設定頁、儀表板、工具介面，或任何使用者會長時間停留調整參數的場合。

---

## 這套系統在做什麼

**元件和背景是同一個顏色。深度完全來自陰影。**

這是新擬態唯一的規則，也是它跟所有其他風格的根本差異：不用色差、不用邊框、不用分隔線
來區分元件與背景，而是假設有一道固定的光源，讓元件像從一塊軟塑膠上「擠」出來。

| 一般卡片 | 新擬態卡片 |
|---|---|
| 卡片比背景亮/暗 | **卡片 = 背景，同色** |
| 單向陰影 | 亮暗兩道，方向相反 |
| 邊框分隔 | 沒有邊框 |
| 陰影模糊 10-20px | **60px，非常柔** |

核心公式（原站首頁那塊大方塊自己就顯示了）：

```css
border-radius: 50px;
background: #E0E0E0;
box-shadow:  20px  20px 60px #BEBEBE,
            -20px -20px 60px #FFFFFF;
```

---

## ⚠️ 這個風格有可及性問題，要正面處理

同色 + 柔陰影 = **對比極低**。但**低在哪裡，舊版說錯了**。

### 🔴 更正：1.07 不是按鈕文字的對比

舊版寫「原站的新擬態按鈕實測對比只有 1.07，遠低於 WCAG AA 的 4.5:1」。
**數字是真的，但它指的不是按鈕文字**（與 G-8 的 `#393939` 同型：
值對、對象錯）。

重抓後 7 個按鈕樣本，文字對比逐一實測：

| 元件 | 文字色 | 自身底色 | 對比 |
|---|---|---|---|
| `.neu-button`「Press me」 | `rgb(77,77,77)` | `#E0E0E0` | **6.40** ✓ |
| `.button`「Click me」 | `rgb(9,9,9)` | `#E8E8E8` | **16.25** ✓ |
| `.button`「Like」 | `rgb(134,124,124)` | `#E8E8E8` | 3.30 ✗ |

**新擬態按鈕的文字其實讀得到**——因為文字色可以自由選，跟陰影無關。

1.07 真正的出處是**元件邊界**：卡片 `#E8E8E8` 對頁面底 `#E0E0E0` = **1.0774**。

兩者適用不同的 WCAG 條款，混為一談會導致修錯地方：

| 對比類型 | 條款 | 門檻 | 新擬態的實況 |
|---|---|---|---|
| 文字 vs 自身底色 | 1.4.3 | 4.5 | **做得到** |
| 元件邊界 vs 頁面底 | **1.4.11 非文字對比** | **3.0** | **1.07，無解** |

⚠ **「無解」是字面意思。** 新擬態的定義就是元件與背景同色；
連最強的亮陰影 `#FFFFFF` 對底色也只有 **1.32**，離 3.0 還很遠。
**這是風格的天花板，不是實作沒做好。**

→ 所以重要操作要跳出新擬態，**不是因為字讀不到，
而是因為使用者看不出那裡有一個可以按的東西。**

實務上的解法（原站自己也這樣做）：

| 做法 | 理由 |
|---|---|
| **文字不用新擬態** | 內文用深藍 `#001F3F`（對比 12.55） |
| **主要按鈕改實心色** | 原站 CTA 是深藍實心，不是新擬態 |
| **新擬態只用在裝飾性容器** | 卡片、面板、滑桿軌道 |
| **焦點用實心外框** | 元件邊界本來就模糊，鍵盤使用者更需要 |

**把新擬態當成「容器的質感」，不要當成「按鈕的樣式」。**

建議使用比例：

```
70%  一般元素（文字、清單、表格）—— 沒有陰影
25%  新擬態容器（卡片、面板、輸入框）
 5%  實心元素（主要按鈕、標籤）—— 確保對比
```

---

## 語氣與文案原則

這個風格柔和、無稜角，適合工具站、儀表板、設定頁。

- **語氣平實**。視覺已經很柔，文案不需要再賣萌。
- **標籤用名詞**。「外觀」「通知」「安全性」——一個詞講完。
- **數值要看得見**。這種介面通常在調參數，把當前值顯示出來比什麼都重要。
- **設定項要有一行說明**。開關本身講不清楚它會做什麼。
- **不要用低對比的灰字**，這個風格已經夠低對比了。

分寸拿捏：**介面很柔，資訊要硬。**

---

## 視覺基礎

### 色彩

**單色系是必要條件。** 整頁只有一個底色 `#E0E0E0`，所有容器共用它。

**亮暗兩個陰影色是從底色推導的**，換底色時必須跟著換：

```
暗 = 底色亮度 × 0.85    →  #BEBEBE
亮 = 底色亮度 × 1.12    →  #FFFFFF（上限）
```

文字用深藍 `#001F3F` 不是純黑——柔和一點，配得上這個風格的質感。

### 光源必須一致

**假設光從左上來**：

- 左上是**亮**陰影 `#FFFFFF`（負偏移 `-20px -20px`）
- 右下是**暗**陰影 `#BEBEBE`（正偏移 `20px 20px`）

整頁所有元件都必須遵守同一個光源方向。**只要有一個元件反過來，整體的立體錯覺會瞬間崩掉**——
使用者說不出哪裡怪，但就是覺得不對。

### 圓角

**圓角要大。** `24px` 起跳，大方塊用到 `50px`。

小圓角配柔陰影會顯得髒——邊角的陰影漸層擠在一起，看起來像沒對齊。
小元件（標籤、程式碼區塊）才用 `3~8px`。

### 陰影 —— 整套系統的全部

```css
box-shadow: 20px 20px 60px #BEBEBE, -20px -20px 60px #FFFFFF;
```

三個數字的意義：

| 值 | 作用 | 調整原則 |
|---|---|---|
| `20px` 偏移 | 光源角度與凸起高度 | 元件越大偏移越大 |
| `60px` 模糊 | 柔軟度 | **不要低於偏移的 2 倍**，否則變硬陰影 |
| 色差 | 立體強度 | 太強會像浮雕貼紙 |

**小元件要等比縮小**：按鈕用 `5px 5px 15px`，不能直接沿用 `20px 20px 60px`。

**凹陷只加 `inset`**，方向和顏色都不變——光源沒有移動，只是表面凹下去了。

### 動態規則

`0.2s cubic-bezier(0.4, 0, 0.2, 1)` — Material 標準曲線，平順沒有彈跳。

**位移幅度要很小（1~2px）**。這個風格的物理隱喻是「軟塑膠表面」，不是懸浮卡片——
動太大會失去材質感。浮起時陰影同步放大，光源邏輯才一致。

---

## 圖示系統

**用文字符號或簡單幾何形狀，不要用細線 icon set。**

原因：新擬態的元件都是柔和的大色塊，細線圖示（Lucide、Feather）放上去會顯得格格不入，
而且 1.5px 的線在柔陰影旁邊幾乎看不見。

建議做法：

- **圓形圖示按鈕**是這個風格最經典的形狀（`.sr-btn--icon`，52px 圓形凸起）
- 圖示本身用文字符號：`◕` `⚙` `⚑` `⚿` `♥`
- 需要真正的圖示時，用**填充式**（filled）而非線性（outline），且尺寸至少 20px
- 不要在圖示上套陰影——太小的元素套 60px 模糊會糊成一團

---

## 字型來源與替代說明

**Noto Sans TC** — 由 Google Fonts 載入（已寫在 `tokens/fonts.css`）

- 授權：SIL Open Font License，可商用
- 原站用 Noto Sans JP，這裡改成繁中版本，字身與筆畫粗細一致

⚠ **不要用細字重（300 以下）。** 新擬態的對比先天不足，細字會讓可讀性雪上加霜。內文最低 400。

⚠ **不要用襯線體。** 襯線的尖銳細節和柔陰影的質感互相衝突。

**替代順序**：Noto Sans TC → PingFang TC → system-ui → Helvetica Neue

純英文專案可用 Inter 或 **Nunito Sans**（圓潤感其實更貼合這個風格，但沒有完整中文）。

---

## 目錄索引

```
soft-relief/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口
├── tokens/
│   ├── colors.css                   底色 + 推導的陰影兩色（含深色模式的警告）
│   ├── fonts.css                    Noto Sans TC 與替代說明
│   ├── typography.css               字級階層（靠字級不靠顏色建立層級）
│   └── spacing.css                  間距、大圓角、六種陰影、動效
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.SoftRelief）
└── examples/
    ├── ui-kit.html                  所有元件 + 凸起/凹陷/單向的三方對照
    └── dashboard.html               範例頁：設定頁
```

（本系統字體由 CDN 載入，無 assets 目錄。）

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = SoftRelief.Button({ label: '儲存變更', variant: 'primary' });

// Toggle 需要綁定點擊行為（整頁事件委派，呼叫一次即可）
SoftRelief.bindInteractions();
```

### 元件清單

| 元件 | 變體 / 說明 |
|---|---|
| `Panel` | 凸起容器，`inset: true` 變凹陷 |
| `Card` | hover 微浮 2px；`inset` 代表已選中 |
| `Button` | 預設新擬態 / **`primary` 實心（可及性）** / `outline`；`icon` 圓形 |
| `Tag` | 凸起 / `inset` / `solid` / `success` |
| `Avatar` | 圓形凸起 |
| `Input` / `Textarea` | **凹陷**（接收東西的容器天生該是凹的） |
| `Field` | label + input |
| `Toggle` | **軌道凹陷 + 旋鈕凸起**，新擬態的招牌元件 |
| `Breadcrumb` | 用 `/` 分隔 |
| `CodeBlock` | 深色底（唯一允許打破同色規則的地方） |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 元件底色和頁面底色**完全相同**
- 全站光源方向一致（左上亮、右下暗）
- 圓角 24px 起跳
- 模糊半徑至少是偏移的 2 倍
- 小元件等比縮小陰影
- **重要按鈕改用實心色**，確保對比
- 元件間距要大（陰影範圍 60px，太擠會互相干擾）

**Don't**

```css
/* ✗ 這些會破壞新擬態 */
background: #FFFFFF;                             /* 元件和底色不同 */
border: 1px solid #CCC;                          /* 容器有邊框就不需要陰影了（輸入框除外） */
box-shadow: 20px 20px 60px #BEBEBE;              /* 只有單向，變普通陰影 */
box-shadow: -20px -20px 60px #BEBEBE, 20px 20px 60px #FFF;  /* 光源反了 */
border-radius: 4px;                              /* 小圓角配柔陰影很髒 */
color: #AAA;                                     /* 低對比風格禁止低對比文字 */
transform: translateY(-8px);                     /* 位移太大，失去軟塑膠材質感 */
```

- 不要把新擬態用在**所有**元件上，會變成一片糊
- 不要用深色底（深色下亮陰影幾乎看不見）
- 不要在同一頁混用兩種光源方向

---

## 什麼時候不該用這個風格

**不適合需要快速引導的流程**——結帳、註冊、精靈式表單。

它的視覺層級太平，指不出「下一步在哪」。也不適合可及性要求高的專案（政府、醫療、金融）。

它適合的是**使用者會長時間停留、反覆調整參數**的介面：設定頁、儀表板、編輯器工具列。

---

## 內頁版面規則（probe-pages 實測）

**已探測，結果為空。**

`page-patterns.json` 的 `note`：

> 已探測，首頁沒有可用的內頁連結（單頁式網站／本機單檔／全站外連）

neumorphism.io 是**單頁工具站**：一個產生器面板 + 一段說明 + 一個投稿元件畫廊，
全部在同一頁（捲動高 4500px）。首頁上的連結是 GitHub 與 Uiverse 外連。

**所以「內頁跟首頁哪裡不一樣」在這個站不成立**，不是沒查，是沒有內頁可查。
本 bundle 的 `--container-max: 1120px` 是**依原站實測的
`containerMaxWidth: 1376` 縮減後的值**，不是內頁量出來的 ——
1376px 太寬，長文行寬會爆掉（`--measure` 另外限制內文欄寬）。

---

## 互動元件（probe-interactive 實測）

**已探測，抓到 0 個。**

`interactive.json` 的 `note`：

> 已探測，未發現互動後才出現的元件（純靜態頁／CSS :hover 實作／需更複雜觸發）

人工複驗確認是**真的沒有**：原站的互動全部由 5 支
`<input type="range">` 滑桿（Size / Radius / Distance / Intensity / Blur）
與 CSS `:hover` 完成，**沒有下拉、Modal、手風琴或 Tooltip**。

但 `interactionStates` 有 4 筆，其中 3 筆是滑桿的 focus 樣式、1 筆是：

```css
.card:hover .get-code { opacity: 1; }
```

這是「hover 卡片才顯示取用按鈕」的模式。**本 bundle 沒有照抄** ——
把主要操作藏在 hover 後面對鍵盤與觸控使用者不友善，
而這個風格的元件邊界對比已經只有 1.07，再藏一層會更難發現。

⚠ 滑桿的 focus 樣式值得記：原站把 `outline` 設成 `none`，
改用 `::before` / `::after` 畫自訂焦點。**本 bundle 用的是實心外框
`:focus-visible { outline: 2px solid var(--color-primary) }`** ——
刻意與原站不同，理由寫在 `styles.css` 裡。

---

## 響應式斷點（probe-responsive 實測）

**已探測，量到 1 個真的會換版的斷點。**

| 項目 | 實測 |
|---|---|
| CSS 宣告的斷點 | 8 個：`max-680`(12 條規則)、`min-768`(6)、`min-1280`(6)、`min-640`(4)、`min-1024`(4)、`max-950`(4)、`min-1700`(3)、`max-410`(3) |
| **前後 1px 真的換版的** | **只有 `680px`** —— 一行欄數 2 → 3（`div.preview`） |

三個視窗寬度：

| 寬度 | 主容器 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 2（`div.preview`） | 35px | 隱藏 | 0% |
| 768px | 100% | 2（`div.grid`） | 35px | 隱藏 | 0% |
| 1440px | 100% | 3（`div.grid`） | 35px | 隱藏 | 0% |

兩個觀察：

1. **宣告 8 個、實際只有 1 個生效。** 這正是 probe-responsive 存在的理由 ——
   照抄 CSS 裡的 media query 會得到 8 個「斷點」，其中 7 個不改變任何版面。
2. **h1 三個寬度都是 35px。** 原站不做字級的響應式調整，且三個寬度都不溢出
   （比 css-glass 那種窄視窗爆版好很多）。

### ✅ 本次已對齊

`spacing.css` 的陰影降級 media query **舊版寫 `640px`，已改為 `680px`**，
對齊唯一的實測換版點。這也剛好是陰影該降級的位置：
20px 偏移 + 60px 模糊在 680px 以下會佔掉太多空間。

---

## 深淺主題（probe-theme 實測）

**已探測，`dualTheme: false` —— 原站只有一種主題。**

| 卷宗欄位 | 值 |
|---|---|
| `prefersColorScheme` | `false` |
| `attrs` | `[]` |
| `classes` | `["--darkColor", "--lightColor"]` |
| `storageKeys` | `[]` |
| 單一主題實測 | bg `#E0E0E0` / ink `#001F3F` / isDark `false` |

⚠ **`classes` 那兩個值是陷阱。** `--darkColor` / `--lightColor` 看起來像
「深色/淺色主題的 class」，實際上是**產生器的兩個陰影色變數**
（暗面 `#bebebe`、亮面 `#ffffff`）。
**把它當成雙主題證據會得到完全錯誤的結論** —— `dualTheme` 欄位是 `false`，以它為準。

### 🔴 所以 bundle 的深色模式是補的，不是拆出來的

而且**這個風格的深色模式先天就比較弱**：新擬態靠「左上亮面 + 右下暗面」
建立凸起感，深色底上亮面幾乎不可見，立體感會消失一半。

補的方式（`tokens/colors.css`）：

| 項目 | 淺色（原站實測） | 深色（補的） | 為什麼這樣補 |
|---|---|---|---|
| 底色 | `#E0E0E0` | `#2E3238` | **不用純黑**，留空間給亮面浮出來 |
| 暗面 | `#BEBEBE` | `#24272C` | 比底色暗一階 |
| 亮面 | `#FFFFFF` | `#383D44` | **不是白色，是稍亮的灰** |
| 文字 | `#001F3F` | `#E4E6EB` | 對比 10.32 |

### ⚠️ 這一段舊版寫了但**幾乎沒生效**（本次修正的重點）

`AGENT-LESSONS` 記載 soft-relief 犯過「深色模式只寫註解沒實作」。
實際查證後發現形狀不同、後果一樣：**它是真的 CSS，但有兩個變數名是憑空捏的。**

| 舊版深色區塊寫的 | 全 bundle 實際使用的 | 結果 |
|---|---|---|
| `--color-ink-muted` | `--color-ink-soft` / `--color-ink-dim` | 沒生效 |
| `--color-border` | `--color-input-border` | 沒生效 |

後果：深色模式下 `--color-ink-soft` 仍然停在淺色版的 `#4A5A6A`，
配 `#2E3238` 的底 → **對比 1.82**。
`audit-render` 在深色模式量到 **42 筆**低對比，幾乎整頁的次要文字都讀不到。

**已修正並實測**：ui-kit 與 dashboard 兩頁、深淺兩套主題，低對比 **0 筆**。

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「新擬態按鈕實測對比只有 1.07」 | 三顆新擬態按鈕的**文字**對比是 6.40 / 16.25 / 3.30。1.07 是**元件邊界**對比（卡片 `#E8E8E8` vs 底 `#E0E0E0` = 1.0774） | **值對、對象錯**（G-8 的 `#393939` 同型）。把 1.4.11 的非文字對比講成 1.4.3 的文字對比 |
| 2 | 深色模式定義 `--color-ink-muted` / `--color-border` | 這兩個變數名**全 bundle 沒有任何地方使用** | CSS 對未定義變數不報錯，三關驗證全綠。深色模式實際低對比 **42 筆** |
| 3 | `--color-ink-dim: #8A96A3` | 在 `#E0E0E0` 上對比 **2.28**，連大字門檻 3 都不到。改為 `#55606B`（4.86） | 「更淡的一階」是憑感覺挑的，沒有回頭量對比 |
| 4 | `.sr-tag--success` 直接吃 `--color-success`（`#3B843C`） | 當文字色在 `#E0E0E0` 上只有 **3.49**。拆出 `--color-success-ink: #2A612B`（5.60） | KNOWN-ISSUES #16「彩色墨水當底色 vs 當文字色必須兩組值」的復發 |
| 5 | `.sr-code .c` 寫死 `#697098` | 在 `--color-code-bg`（`#111827`）上只有 **3.69**。改為 `#8189B0`（5.19），並改吃 token | 高亮色寫死在 components.css 裡，不受 token 管控 |
| 6 | `.ds-skip` 基準態只寫 `position` / `left` | 文字色停在瀏覽器預設連結藍 `#0000EE`，深色模式對比 **1.37** | 「沉默失敗」典型：它平常在畫面外，只有按 Tab 才看得到 |
| 7 | 陰影降級 media query 用 `640px` | probe-responsive 實測**唯一**會換版的斷點是 **`680px`** | 斷點是自己訂的，沒有對照原站實測值 |

### 逐項比對後**無**矛盾的部分（已核對，不是沒查）

| 項目 | bundle 的值 | 卷宗實測 | 結果 |
|---|---|---|---|
| 底色 | `#E0E0E0` | `--baseColor: #e0e0e0`；`effectiveBackground` = `rgb(224,224,224)` from `body` | ✓ |
| 元件底色 = 頁面底色 | `--color-surface` 刻意等於 `--color-bg` | 原站 `--firstGradientColor` = `--secondGradientColor` = `--baseColor` | ✓ 這就是新擬態的定義 |
| 暗面陰影色 | `#BEBEBE` | `--darkColor: #bebebe`；陰影字串 `rgb(190,190,190)` | ✓ |
| 亮面陰影色 | `#FFFFFF` | `--lightColor: #ffffff`；陰影字串 `rgb(255,255,255)` | ✓ |
| `--shadow-raised` | `20px 20px 60px` / `-20px -20px 60px` | `rgb(190,190,190) 20px 20px 60px 0px, rgb(255,255,255) -20px -20px 60px 0px`（出現 4 次，全站唯一陰影） | ✓ 一個數字都沒動 |
| 偏移正負對稱 | 所有 shadow token 都是 `+n` / `-n` 成對 | 原站 `positionX/positionXOpposite`、`positionY/positionYOpposite` | ✓ **這就是新擬態的識別** |
| 大方塊圓角 | `--radius-2xl: 50px` | `--radius: 50px`；圓角分佈有 `50px` ×1 | ✓ |
| 卡片圓角 | `--radius-xl: 24px` | 圓角分佈 `24px` ×2 | ✓ |
| `--radius-md` | `8px` | 圓角分佈第二名 `8px` ×24（10 張卡片都是） | ✓ |
| `--radius-sm` | `3px` | 圓角分佈 `3px` ×3（Copy 按鈕） | ✓ |
| 文字色 | `#001F3F` | `--textColor: #001f3f`；文字色統計第一名 `rgb(0,31,63)` ×58 | ✓ |
| 反轉文字色 | `--color-ink-invert: #E0E0E0` | `--textColorOpposite: #e0e0e0` | ✓ |
| 主按鈕實心底 | `#001F3F` | 「Visit Uiverse」按鈕 `backgroundColor: rgb(0,31,63)` / `color: rgb(224,224,224)` | ✓ 原站真的這樣做 |
| code 底色 | `#111827` | 背景色統計第二名 `rgb(17,24,39)` | ✓ |
| code 文字色 | `#C5C8C6` | code/pre 實測 `rgb(197,200,198)` | ✓ |
| 替代面板色 | `--color-surface-alt: #E8E8E8` | `--lightgray: #e8e8e8`；10 張卡片全部是 `rgb(232,232,232)` | ✓ |
| h1 | 35px / 700 | `"fontSize":"35px","fontWeight":"700","lineHeight":"52.5px"` | ✓ |
| 動效曲線 | `cubic-bezier(0.4, 0, 0.2, 1)` | transition 實測含 `0.15s`/`0.2s` `cubic-bezier(0.4,0,0.2,1)` | ✓ |
| 間距基數 | 4px 尺標 | 間距統計第一名 `4`（32 次）、第二 `8`（17 次） | ✓ |
| `--space-4xl: 70px` | 70px | 間距統計有 `70` ×4 | ✓ |
| 字體 | Noto Sans TC（中文替代） | 原站 `"Noto Sans JP", sans-serif` ×59 | ✓ 替代已在 README 標明 |
| keyframes | 無 | `keyframeCount: 0` | ✓ 原站真的沒有動畫 |

### ✅ 本次補進 bundle 的原站值（原本漏掉的）

新的 7 個按鈕樣本（舊版只有 4 個）帶來兩組先前沒有的陰影：

| 新 token | 值 | 來源 |
|---|---|---|
| `--shadow-raised-md` | `6px 6px 12px` / `-6px -6px 12px` | `.button`「Click me」實測 |
| `--shadow-inset-btn` | `inset 4px 4px 10px` / `inset -4px -4px 10px` | `.neu-button`「Press me」實測 |

並新增 `.sr-btn--pill` 元件實作 `.neu-button`
（圓角 50px、padding 15px 40px、font-size 18px、**預設就是凹的**）。

⚠ **`.button`「Click me」的暗面是 `#C5C5C5` 不是 `#BEBEBE`** ——
因為它的底色是 `#E8E8E8` 而非 `#E0E0E0`。
這印證了「**陰影色永遠跟著自己的底色推導，不是全站共用一組**」，
已寫進 `spacing.css` 的註解。

### ⚠️ 樣本來源要分辨（sampleHealth 無警告 ≠ 樣本都能用）

`sampleHealth` 按鈕 7 / 卡片 10，兩項都過門檻、**沒有任何警告**。
但逐一檢查 `cls` 後發現**樣本是混合的**：

| 按鈕 | `cls` | 是新擬態嗎 |
|---|---|---|
| 「Press me」 | `neu-button` | ✅ 是 |
| 「Click me」 | `button` | ✅ 是（雙向陰影） |
| 「Like」 | `button` | ⚠ 半是（只有單向 inset，`9px` 粉紅邊框） |
| 「6140」 | `z-50 fixed ... h-10 px-4 py-2` | ❌ GitHub 星星，Tailwind |
| 「Copy」 | `flex items-center gap-1.5 text-white copy` | ❌ 站點 UI |
| 「Browse all」 | `px-4 py-2 border ... rounded-md` | ❌ 站點 UI |
| 「Visit Uiverse」 | `inline-flex ... bg-[color:var(--textColo` | ❌ 站點 UI（但正好示範了「主按鈕用實心色」） |

**10 張卡片全部是同一個 `card-content min-h-[420px]`**（畫廊的容器），
`boxShadow: none` —— 它們是**畫廊格線的格子，不是新擬態卡片**。

> 🔴 **這是 G-7 的變形：`sampleHealth` 全綠也可能是髒的。**
> 門檻只數數量，不看樣本是不是同一種東西。
> 這裡沒有第三方污染（`thirdPartyExcluded` 是空的），
> 但**站點自己的 UI 與它展示的風格是兩回事**。

---

## 已知限制

- **對比先天不足**，已在 `components.css` 用實心主按鈕補救，但整體仍不適合高可及性需求
- **深色模式幾乎做不出來**——亮陰影在深底上不可見。`colors.css` 附了一組妥協版本（用較亮的深灰而非純黑），但效果比淺色版弱很多
- 陰影範圍大，元件之間要留足夠間距，否則陰影互相干擾
- 小螢幕上陰影會佔掉太多空間，`spacing.css` 已用 media query 在
  **680px**（原站實測的唯一換版點）以下等比縮小
- **`.sr-btn--pill` 的 `padding` / `font-size` 是寫死的字面值**
  （`15px 40px` / `18px`），不是吃 token —— 這是刻意的，
  因為它們是原站 `.neu-button` 的實測值，套 token 會失真
- **範例頁只有兩個**：`ui-kit.html` 與 `dashboard.html`。
  ⚠ `scripts/audit-render.mjs` 的頁面清單寫死了 `examples/home.html`，
  本 bundle 沒有這個檔案 —— 該腳本會對不存在的檔案回報
  「lowContrast: none」而不是報錯（詳見下方「新發現的問題」）

---

## 來源

拆解自 [neumorphism.io](https://api.example.com/)。

| 項目 | 值 |
|---|---|
| capture | `captures/neumorphism-io/`（2026-08-28T02:34:35Z 重抓） |
| 上游 | `systems/neumorphism-io/DESIGN.md` |
| 重建 | 2026-08-29，依 `REBUILD-BRIEF.md` |

**驗證結果**：

| 關卡 | 結果 |
|---|---|
| `verify.mjs neumorphism-io` | 色彩基準 2/2、原站主色覆蓋 5/5、排版 7/7、圓角通過、**特徵 CSS 4/4** ✓ |
| `design.md lint` | 0 errors |
| `check-bundles.mjs --all` | ✓ 16/16 |
| `verify-fonts.mjs` | ✓ 零外部請求 |
| `audit-render.mjs` | ui-kit 深淺兩套主題低對比 **0 筆**（重建前 6 / 42）。dashboard 需改腳本頁面清單才量得到，實測也是 **0 / 0** |

⚠ 依 G-7：**上面全綠只代表 bundle 內部一致**。
來源正確性是靠「目視 `viewport.png` + 逐一檢查按鈕 `cls` +
對照原站 26 個 CSS 變數」確認的，不是靠這五關 ——
而且這次正是靠人工檢查才發現 `sampleHealth` 無警告但**樣本混合**。

---

## 新發現的問題（已記入 KNOWN-ISSUES）

### `audit-render.mjs` 對不存在的範例頁回報「通過」

腳本第 43 行寫死 `const pages = ['examples/ui-kit.html', 'examples/home.html']`。
soft-relief 的第二個範例頁叫 `dashboard.html`，沒有 `home.html`。

CDP 導向不存在的 `file://` 會得到 Chrome 的錯誤頁，
而錯誤頁上**沒有任何文字節點會低對比** —— 所以腳本印出：

```
=== examples/home.html [light] ===
  lowContrast: none          ← 看起來是通過
  radii: {"0px":20}          ← 只有 20 個元素，這是唯一的線索
  sample: {"bodyBg":"rgb(255, 255, 255)"}   ← 白底，不是 #E0E0E0
```

**這是 G-10「沉默覆蓋」的同型錯誤**：程式沒有 crash ≠ 做對了事。
而且它比 G-10 更難發現，因為輸出裡有一個明確的「通過」訊號。

⚠ **依任務限制未修改 `scripts/`**，改用複製一份腳本、
把頁面清單換成 `dashboard.html` 的方式取得真實結果（0 / 0）。
建議修法：導頁後檢查 `document.title` 或元素數，
過低就報錯而不是往下量。
