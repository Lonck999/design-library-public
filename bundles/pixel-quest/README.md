# Pixel Quest

> 像素字只給標題，內文交給無襯線：遊戲感與可讀性並存的深底介面。
> 用於教學平台、社群產品、開發者工具，或任何「想要遊戲感但必須能用」的場合。

拆解自 [codedex.io](https://api.example.com/)

---

## 這套系統在做什麼

**它解決了像素風網站最常見的失敗：字看不清楚。**

多數像素風網站把 8-bit 字體用在所有地方，結果內文完全不能讀——
`Press Start 2P` 在 16px 以下會糊成一團，小寫字母也沒有足夠的視覺差異。

這套系統的做法是**兩套字分工**：

| 用途 | 字體 | 為什麼 |
|---|---|---|
| 大標、CTA、章節標題 | **Press Start 2P** | 建立遊戲感，只出現在「一眼看過去」的地方 |
| 內文、卡片、導覽 | **Mulish** | 圓潤無襯線，長時間閱讀不累 |

圓角也照同一個邏輯：像素元件用 `0`，一般 UI 元件用 `4-8px`。

> **遊戲感給外框，可用性給內容。**

⚠ 這是整套系統最重要的決定。抄配色很容易，抄錯字體分工就會做出
一個「看起來很酷但沒人想讀」的網站。

### 跟 SFC Console 的差別

Library 裡另有一份 retro-game（SFC Console），兩者路線完全不同：

| | SFC Console | **Pixel Quest** |
|---|---|---|
| 隱喻 | 主機介面（整幅畫面切換） | **網頁應用**（正常捲動） |
| 字體 | 全站像素字 | **只有標題是像素字** |
| 底色 | 深紫 `#16102B` | 深藍黑 `#020617` |
| 邊框 | 三層 inset 立體邊 | 1px 細框 + 硬影 |
| 動效 | `steps()` 格數學問 | 發光呼吸 + 背景捲動 |
| 適用 | 遊戲、作品集、玩票專案 | **正經產品**（教學平台、SaaS） |

**要做真的能用的產品，選這份。**

---

## 語氣與文案原則

- **用遊戲詞彙但不裝可愛**：「Start Your Adventure」可以，
  「勇者啊，快來冒險吧！」不行
- **難度標籤用單字**：`BEGINNER` / `INTERMEDIATE`，全大寫小字
- **標題可以長，但要能斷行**——像素字很寬，設計時就要假設它會折成兩三行
- **進度要具體**：「第 7 天 / 共 30 天」，不是「進行中」
- **分寸拿捏**：外框可以很遊戲，內容必須很清楚。
  使用者是來學東西的，不是來玩的

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<div class="pq-container">
  <h1 class="pq-display">START HERE</h1>
  <div class="pq-text"><p>內文用 Mulish，中文正常顯示。</p></div>
</div>

<script>
  PixelQuest.theme.restore();
  PixelQuest.initMotion();
  PixelQuest.initChips();
</script>
```

---

## 視覺基礎

### 色彩：深藍黑 + 電光藍 + 金

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#020617` | 頁面底，**深藍黑不是純黑** |
| `--color-surface` | `#1E293B` | 卡片、面板 |
| `--color-primary` | `#157DD0` | 大面積底、hero 天空（背景統計全站第一）|
| `--color-primary-bright` | `#14ADFF` | **CTA 按鈕的亮面**（5 顆中 2 顆實測）|
| `--color-primary-deep` | `#0065AB` | 按鈕暗面（實測 `.after` 層）|
| `--color-link` | `#007BFF` | 連結（實測文字色第三名，23 筆）|
| `--color-gold` | `#FACC15` | 註冊鈕亮面、金幣、獎勵 |
| `--color-gold-deep` | `#CA8A04` | 金色按鈕的暗面（實測）|
| `--color-ink` | `#FFFFFF` | 主要文字（對比 20.17） |
| `--color-border` | `#334155` | 卡片描邊 |

⚠ **底色是 `#020617`（藍調近黑）不是 `#000000`。**
純黑配上明亮的像素插畫會顯得刺眼，藍調讓整體像「夜空」而不是「關機的螢幕」。

⚠ **兩個藍各有位置，不要合併也不要二選一**（2026-08-29 依 5 顆實測按鈕更正）：

| | 用在哪 | 證據 |
|---|---|---|
| `#157DD0` | 大面積底、hero 天空 | 背景色統計 weight 1008000，全站第一 |
| `#14ADFF` | **CTA 按鈕的亮面** | Explore All Courses、Start Learning for Free 實測 |
| `#007BFF` | 連結文字 | 文字色統計 23 筆；原站 `--swiper-theme-color` 同色 |

初版寫「亮藍只是狀態色不是主色」—— **值沒錯，指的對象錯了**。
當時抓到 0 個按鈕，只能從背景統計反推。

⚠ **金色只用在最高優先的行動上**（註冊、獲得獎勵）。
它在深底上的存在感遠強於藍色，濫用會失去指引效果。

### 字體

| 角色 | 字體 | 授權 | 大小 |
|---|---|---|---|
| display | **Press Start 2P** | OFL | 2.4KB |
| body | **Mulish**（可變） | OFL | 21KB |

原站另有自製的 `PixelGridM` / `PixelGridS`（無公開授權），
用途與 Press Start 2P 重疊，這裡統一用後者。

字型檔已內嵌在 `assets/fonts/`，**共 24KB，不依賴外部 CDN**。

**像素字的三個必要設定**：

```css
.pq-display {
  font-family: 'Press Start 2P', monospace;
  font-weight: 400;              /* ⚠ 絕不加粗，會糊掉 */
  line-height: 1.4;              /* 像素字要更鬆，1.2 會擠 */
  -webkit-font-smoothing: none;  /* ⚠ 關閉抗鋸齒，保留硬邊 */
}
```

⚠ **最後一項最常被忘記。** 沒關掉抗鋸齒，像素字的邊緣會被瀏覽器磨圓，
看起來像壞掉的字型而不是像素風。

### 中文情境

`Press Start 2P` 沒有中文字符。三種處理方式：

1. **標題保留英文**（原站做法）——中文放內文，用 Mulish + 思源黑體
2. **改用中文點陣字 Cubic 11**（OFL，繁中像素字）——
   Library 的 `sfc-console` bundle 已內嵌，可直接取用。
   `tokens/fonts.css` 裡有註解掉的完整範例
3. **中文標題不用像素字**——改用粗黑體，靠色彩與邊框維持風格

⚠ 不要讓它直接 fallback，那會變成系統預設字，中英標題並列時非常突兀。

### 圓角

⚠ **原站實測 595/616 是 `0px`，卡片 10/10 也是 `0px`。**
初版寫「卡片 4px」是憑空補的。

```
0     像素風元件（按鈕、卡片、標籤）← 原站的預設
4     只有 7 個元素（--radius-sm，非像素元件的例外）
8     只有 1 個元素
pill  篩選籤、難度徽章（100px / 200px 共 12 個）
```

**像素風的圓角就是沒有圓角。** 需要「軟一點」的視覺時，
用點陣缺角（`--pq-pixel-corner`）而不是 `border-radius`。

### 像素切角

這套系統做「像素感」的主力手法。
⚠ **不是 45 度斜邊，是兩階的階梯**（4px → 2px → 0）——
點陣繪圖沒有斜線，只有一格一格的方塊。

原站的 clip-path 有 **21 個點**，已存成 `--pq-pixel-corner`：

```css
clip-path: var(--pq-pixel-corner);
/* = polygon(4px 0, 4px 2px, 2px 2px, 2px 4px, 0 4px, … 共 21 點) */
```

初版寫的 8 點斜邊版本是憑空補的，已移除。

### 間距：基數 4

```
4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96
```

基數 4 而非 8，因為像素字的字級跳動大（12 → 18 → 32 → 40），需要更細的調節。

---

## 深色 / 淺色模式

⚠ **原站沒有淺色模式**（實測 `probe-theme`：單一主題）。這是 bundle 補的。

像素風的淺色模式很容易做壞。深色版靠「發光」建立層次，
**白底上沒有東西會發光**——所以換了策略：

| | 深色 | 淺色 |
|---|---|---|
| 分層手段 | 亮度差 + 光暈 | **硬邊描邊 + 落影**（像貼紙貼在紙上） |
| 底色 | `#020617` | `#F8FAFC`（極淡藍灰，不是純白） |
| 主色 | `#157DD0` | `#0A5B9B`（壓暗一階才站得住） |
| 金色 | `#FACC15` | `#CA8A04`（亮黃在白底幾乎看不見） |

```js
PixelQuest.theme.toggle();
PixelQuest.theme.restore();   // 沒存過偏好時交給系統設定
PixelQuest.theme.reset();     // 清除記憶，回到跟隨系統
```

---

## 元件

13 個，全部掛在 `window.PixelQuest`。

| 元件 | 特點 |
|---|---|
| `Topbar` | sticky + 毛玻璃，品牌名用像素字 |
| `Button` | **點陣缺角 + 底部 4px 暗面條**（還原原站三層 span），按下去整顆沉 4px |
| `Card` | 縮圖 16:9，**標題用 Mulish 不用像素字**，實測 0 圓角 0 陰影 |
| `Grid` | `.pq-grid--courses` **1024px** 從 2 欄變 3 欄（實測；初版誤寫 768px）|
| `Badge` | 難度標籤，三個級別各一色 |
| `Chip` / `Chips` | 篩選籤，pill 描邊 |
| `Progress` | **分段方塊**不是連續長條——遊戲的經驗值條 |
| `Stat` | 數值用像素字，標籤用 Mulish |
| `Hero` | 可選 `sky: true` 用 CSS 漸層做像素天空 |
| `Panel` / `Input` / `Dot` | 基本元件 |

每個元件另有回傳 DOM 節點的版本：`PixelQuest.create.Button({...})`。

---

## 動效

原站 12 組 keyframes，屬於這套設計的有五組（其餘是 React 框架產物）。

```
背景捲動  60s   很慢，位移量必須等於背景圖寬度否則接縫會跳
發光呼吸  2s    提示點、線上狀態
上下漂浮  1.6s  幅度只有 10px —— 再大就變成在跳
游標閃爍  1s    step-end，硬切不是漸變
彩虹漸層  6s    整頁最多出現一次，否則從「稀有」變成「吵」
```

⚠ **原站 13 組不是 12 組**（初版數字錯一個）：
blink / wave / glowing / glowing-white / rainbow / spin / oscillate / skyMove
是設計的一部分，react-loading-skeleton / react-spinners-BeatLoader-beat /
dWTQVU / hvDblM / kKikvh 是框架與 styled-components 產物。

**transition 實測**（本 bundle 的 `--dur-*` 依此對齊）：

```
all .2s ease                        55 筆  ← 站內最常見 → --dur-hover
transform .1s, background .1s        8 筆  ← 按鈕按壓 → --dur-press
transform .2s ease-in-out            8 筆
```

初版的 `--dur-press: .08s` 是憑空補的，已改為實測的 `.1s`。

⚠ **這套系統不用淡入。** 東西是「亮起來」「浮起來」「滑過去」的。

### 進場動畫的陷阱

`tokens/motion.css` 用「預設不掛動畫、JS 確認環境後才啟用」的架構。
`initMotion()` 還有 3 秒保險——就算 IntersectionObserver 沒觸發，內容也會顯示。

---

## 一個抄不得的技法

原站有一組 `wave` keyframe，用**幾十個 `box-shadow` 偏移值**
在一個 6px 的元素上畫出像素小人，再逐格改變偏移做出動畫。

**手法可以學，那張圖不要抄**——那是他們畫的角色。

⚠ 這個技法的代價很高：一個 sprite 動輒數百行 CSS，
改一個像素就要重算所有偏移量。
**只有在「絕對不能用圖片」的情境才值得**（例如 email 樣板）。
一般情況用 SVG 或 PNG + `image-rendering: pixelated` 就好。

---

## 目錄

```
pixel-quest/
├── README.md
├── styles.css
├── tokens/
│   ├── fonts.css              兩套字分工 + 中文替代方案
│   ├── colors.css             深色 + 淺色兩套
│   ├── typography.css         像素字三設定
│   ├── spacing.css            基數 4 + 斷點
│   └── motion.css             五組動畫 + 進場架構
├── components/
│   ├── components.css
│   └── components.bundle.js   window.PixelQuest
├── examples/
│   ├── ui-kit.html
│   └── home.html              完整課程首頁
└── assets/fonts/              Press Start 2P + Mulish（24KB）
```

---

## Do's and Don'ts

**Do**

- 像素字只給標題與 CTA，內文一律 Mulish
- 像素字關閉抗鋸齒、字重 400、行高 1.4
- 像素圖片一律加 `image-rendering: pixelated`
- 底色用 `#020617`，不要純黑
- 金色只留給最高優先的行動

**Don't**

```css
/* ✗ 這些會毀掉這套系統 */
font-family: 'Press Start 2P';        /* 用在內文 → 沒人讀得下去 */
font-weight: 700;                     /* 像素字加粗 → 糊成一團 */
-webkit-font-smoothing: antialiased;  /* 抗鋸齒 → 邊緣被磨圓 */
letter-spacing: .05em;                /* 像素字本來就寬 */
background: #000000;                  /* 純黑配亮插畫太刺眼 */
border-radius: 16px;                  /* 圓角太大，遊戲感消失 */
```

---

## 什麼時候不該用這個風格

- **企業／金融產品**——遊戲感會削弱信賴度
- **純中文介面**——像素字沒有中文，得改用 Cubic 11 或放棄像素標題
- **資訊密集的後台**——縮圖與間距吃掉太多空間

它適合：**要讓人願意留下來的學習型產品。**

---

## 內頁版面規則（probe-pages 實測）

走過 5 個頁面（`/`、`/courses`、`/builds`、`/community`、`/pricing`）。
**內頁跟首頁最大的差別是主容器的寬度策略完全不同：**

| 頁面 | 主容器 | 行寬 measure | 標題級距 | 側欄 | 頁尾 |
|---|---|---|---|---|---|
| `/`（首頁）| **160px（佔 11%）** | 341 | h2:24×4 h3:32×3 h4:32×4 | 無 | 654px |
| `/courses` | 1440px（100%）| 332 | h2:24×5 **h3:20×4** | 無 | 654px |
| `/builds` | 1440px（100%）| 377 | h2:24×3 h3:32×5 | 無 | 656px |
| `/community` | 1440px（100%）| 660 | h2:24×3 | **aside 320px** | **無** |
| `/pricing` | **432px（佔 30%）** | 652 | **h1:32×1** h2:24×3 h3:32×3 h4:32×1 | 無 | 654px |

四件實測到的事：

1. **只有 `/pricing` 有 `<h1>`（32px）。** 其餘四頁一個 h1 都沒有 ——
   首頁的大字是圖像化的品牌標題，不是語意標題。
   ⚠ 這是無障礙缺陷，不要照抄。本 bundle 的 `home.html` 有 h1。
2. **`/courses` 的 h3 是 20px，其他頁一律 32px。** 課程列表要塞下 3 欄，
   標題必須縮一階才不會折行 —— 列表頁的標題級距跟內容頁不同。
3. **`/community` 是唯一有 aside（320px）也是唯一沒有 footer 的頁。**
   它是社群動態流，版面規則跟其他頁完全不同。
4. **行寬跨度很大（332 → 660）。** 列表頁窄（332-377），
   閱讀型頁面寬（652-660）。⚠ 不要用一個 `--measure` 打天下。

`/` 與 `/pricing` 的主容器佔比（11% / 30%）看起來異常小，
是因為它們的最外層容器是 `display: contents` 型的包裝，
probe 量到的是實際有寬度的那一層 —— **數字照實記，解讀寫成推測。**

## 互動元件（probe-interactive 實測）

**已探測，結果為空 —— 抓到 0 個互動元件。**

卷宗 `note` 原文：
> 已探測，未發現互動後才出現的元件（純靜態頁／CSS :hover 實作／需更複雜觸發）

複驗過 `captures/codedex/page.html` 支持這個結果：
搜尋 `aria-expanded` / `aria-haspopup` / `role="dialog"` 都是 0 筆。
首頁的互動全部是 **CSS `:hover` 與 React 狀態切換的內容替換**，
沒有「點了才出現的浮層」。

因此本 bundle **沒有 Modal / Dropdown / Accordion 元件** ——
不是漏做，是原站沒有。要加的話沒有原站依據可循。

⚠ 「跑過但沒東西」是有效結果（G-9）。記在這裡是為了讓下次的人
知道**這件事查過了**，不用再查一遍。

## 響應式斷點（probe-responsive 實測）

**CSS 宣告的斷點與實際會換版的斷點不一樣**，這是這份 probe 最重要的產出：

| | 斷點 | 規則數 |
|---|---|---|
| **宣告** | min-768（53）、min-320（52）、min-1024（10）、max-768（3）、min-1200（3）| |
| **實測會換版** | **只有 `1024px`** | `div.course-list` 一行欄數 2 → 3 |

> 🔴 **768px 宣告最多（53 條）但不改變任何版面。**
> 初版 README 與 `tokens/spacing.css` 都寫「768px 從 2 欄變 3 欄（原站實測）」——
> **數字錯了，而且用了「實測」兩個字**。已改正為 1024px，
> 並新增 `.pq-grid--courses` 把它寫成真的 CSS。

三個寬度的實測快照：

| 寬度 | 主容器 | 欄數 | nav | 溢出 |
|---|---|---|---|---|
| 390px | 100% | 3（`div.sc-91112f84-0`）| 隱藏 | 0% |
| 768px | 100% | 3（同上）| 隱藏 | 0% |
| 1440px | 100% | 3（`div.course-list`）| 隱藏 | 0% |

⚠ **三個寬度的 h1 都是 `undefined`** —— 因為首頁沒有 `<h1>`（見上方內頁段落）。
⚠ **nav 在 1440px 也是隱藏的**：原站桌面版導覽不是 `<nav>` 標籤。
三個寬度溢出都是 0%，橫向捲動在所有尺寸都沒問題。

## 深淺主題（probe-theme 實測）

| 項目 | 實測結果 |
|---|---|
| `dualTheme` | **false** |
| `prefers-color-scheme` | 未使用 |
| 切換用的 attr / class / storage key | **全部是空的** |
| 單一主題 | bg `#020617` / ink `#212529` / isDark `true` |

> 🔴 **原站只有深色，沒有淺色模式，也沒有任何切換機制。**
> 本 bundle 的淺色模式**是補的**，不是原站行為。

補的理由與方法寫在 `tokens/colors.css`：深色靠亮度差與光暈分層，
白底上沒有東西會發光，所以淺色改用硬邊描邊 + 落影（像貼紙貼在紙上），
底色用 `#F8FAFC` 而非純白以維持同一個藍調家族。

⚠ 實測 ink 是 `#212529`（NES.css 的預設墨色），
但那是 `body` 上沒被使用的繼承值 —— 頁面上實際的文字色是白（73 筆，統計第一）。
這是 KNOWN-ISSUES #8 那個坑，本 bundle 的 `--color-ink` 用 `#FFFFFF` 是對的。

---

## 舊版與新資料的對照（2026-08-29 重建）

codedex 是這次擷取器修復的直接受益者：
**舊版抓到 0 個按鈕**（像素風按鈕用三層 span，外殼永遠透明，
`looksLikeButton` 必然失敗），新版抓到 **5 個**。
所以舊 bundle 的按鈕相關數值全部沒有實測依據。

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 「主色是 `#157DD0` 不是更亮的 `#14ADFF`。亮藍是**狀態色**不是主色」 | **兩個藍各有位置**。`#14ADFF` 是 CTA 按鈕的亮面底色（5 顆中 2 顆：Explore All Courses、Start Learning for Free）；`#157DD0` 是大面積底（背景統計 weight 1008000 全站第一）| 沒有按鈕樣本可比對，只能從背景色統計反推。**值沒錯，指的對象錯了**（G-8 同型）|
| 2 | 按鈕「硬邊落影 `box-shadow: 0 4px 0`」 | **`boxShadow: none`，5/5 全部**。全站 `shadows` 統計是**空陣列**。厚度是**三層 span 疊出來的**（`.before` 亮面 / `.btn-content` / `.after` 暗面 top:6px）| 舊版看截圖有立體感就假設是 box-shadow —— 那正是抓不到按鈕的原因 |
| 3 | 按鈕 `padding: 14px 24px` | 外殼 **`8px 16px 12px`**、亮面層 **`10px 16px`**，5/5 一致 | 憑空補的 |
| 4 | 按鈕暗面用 `--color-primary-deep: #0A5B9B` | **`#0065AB`**（`.mOyDh .after` 實測）；描邊色是 `#00568D` | 憑空補的 |
| 5 | 次要按鈕 `.pq-btn--ghost` 是「透明底 + inset 描邊，沒有厚度」 | 實測「Read Alan's story」是 **`#020617` 亮面 + `#475569` 暗面**，跟其他按鈕**同一套三層結構**，一樣有厚度 | 憑空補的 |
| 6 | 像素切角 = 四角各切 4px 的斜邊（8 點 polygon）| 原站 clip-path 有 **21 個點**，四角各是**兩階階梯**（4px→2px→0）。點陣繪圖沒有斜線 | 憑空補的。已改成逐字取自原站的 `--pq-pixel-corner` |
| 7 | `--dur-press: .08s` | 實測 5 顆按鈕全部是 **`transform .1s, background .1s`** | 憑空補的 |
| 8 | 「課程列表在 **768px** 從 2 欄變 3 欄（**原站實測**）」 | **1024px**。768px 宣告最多（53 條）卻不改變任何版面 | ⚠ **拿推論冒充實測**（G-7 同型）。已改正並寫成 `.pq-grid--courses` |
| 9 | 卡片「1px 描邊 + `--radius-sm: 4px` 圓角 + hover 換邊框色」 | 10/10 卡片 `borderRadius: 0px`、`border-width: 0`、`boxShadow: none`。深度是**兩張錯位實色矩形**疊的（`top-card` `#020617` 蓋在 `bottom-card` `#1E293B` 上）| 憑空補的。已改成 `.pq-card--stacked`；描邊版保留但標明是 bundle 補的 |
| 10 | 「像素字只給標題與 CTA」 | 方向對，但**原站自己就會依內容換字體**：「Join Club now」「Read Alan's story」兩顆按鈕的 `fontFamily` 實測是 **Mulish**，不是 Press Start 2P | 結論對、證據當時沒有。現已有 5 顆按鈕佐證 |
| 11 | `--container: 1200px` | 原站實測 **1408px** | 刻意的差異（1408 是整頁寬，用在文字內容超過舒適行寬），已在 `spacing.css` 標明「刻意不同」而非默默偏離 |

**逐項比對後確認沒有矛盾的項目**：
底色 `#020617`（實測 `effectiveBackground` 一致）、
`--color-surface: #1E293B`（卡片實測一致）、
文字三階 `#FFFFFF` / `#CBD5E1` / `#94A3B8`（文字色統計前四名，一致）、
金色 `#FACC15` + `#CA8A04`（背景統計第 3、4 名，且是 Sign up / Join Club now 的實測亮面與暗面）、
字體分工 Press Start 2P + Mulish（字體堆疊統計 109 + 23 筆）、
五組動畫的 keyframe 名稱（blink / wave / glowing / glowing-white / rainbow / oscillate / skyMove 都在原站 13 組裡）、
`sampleHealth` 按鈕 5 / 卡片 10（**兩項都達標**，資料乾淨）、
`thirdPartyExcluded` 是**空陣列**（沒有第三方污染，與 IBM 的情況不同）。

### 新增的東西（probe 資料揭露 bundle 缺少的）

1. **`.pq-nes-btn` 整套按壓體系**（`components.css` 第 2b 節）。
   卷宗的 hover 狀態裡有完整的 `.nes-btn:hover` / `:focus` / `:active`
   的 `box-shadow inset` 值 —— 那是像素風按壓感的核心，
   舊 bundle 完全沒有。已逐字寫進 CSS 並在 ui-kit 展示：

   ```
   靜止    inset -4px -4px #ADAFBC
   hover   inset -6px -6px #ADAFBC     ← 階梯加深，看起來凸得更高
   focus   0 0 0 6px rgba(173,175,188,.3)   ← 實心光暈，且 outline: 0
   active  inset  4px  4px #ADAFBC     ← 階梯翻到左上 = 被按進去
   ```

2. **`--color-link: #007BFF`**。實測文字色第三名（23 筆），
   也是原站 `--swiper-theme-color: #007aff` 的同一支藍。
   舊 bundle 的連結錯用 `--color-primary-hover`。

3. **完整的按鈕色階**：亮面 / hover / active / 暗面 / 描邊各一個 token，
   藍、金、深三組共 15 個，全部來自實測。

### 兩處刻意偏離原站（值照原站，角色不照 —— G-15）

| 位置 | 原站 | 本 bundle | 原因 |
|---|---|---|---|
| `--color-on-primary` | `#FFFFFF` 配 `#14ADFF` | `#020617` | 白字對比 **2.19**，不到 AA。原站靠 `text-shadow` 撐，那不算 |
| `.pq-nes-btn--primary` 文字 | `#FFFFFF` 配 `#209CEE` | `#212529` | 對比 **2.98**。這是 NES.css 上游的問題，不是擷取錯誤 |

兩處都**保留原站的底色值**，只換文字色，並在 CSS 註解寫明怎麼改回去。

---

## 已知限制

- `PixelGridM` / `PixelGridS` 是原站自製字型，無公開授權，已用 Press Start 2P 統一
- 原站的像素插畫是美術資產，**不在拆解範圍**——bundle 用 CSS 漸層天空替代
- 原站用 `aos` 做捲動進場，拆解器只抓得到終點樣式，這裡用自寫的 IntersectionObserver
- **淺色模式是補的，原站沒有**（probe-theme `dualTheme: false`，見上方段落）
- **沒有 Modal / Dropdown / Accordion**：probe-interactive 實測 0 個，原站首頁就沒有
- `clip-path` 切角在 IE 完全無效（會變成一般矩形，不影響可用性）
- **原站只有一個 `<h1>`（在 `/pricing`），首頁沒有** —— 這是無障礙缺陷，本 bundle 不照抄
- **原站的 `--color-on-primary` 與 NES primary 按鈕文字對比不足**（2.19 / 2.98），
  本 bundle 換成深墨字，兩處都在 CSS 註解標明如何改回原站值
- `--container` 用 1200px，原站實測是 1408px —— **刻意的差異**，理由寫在 `spacing.css`
- 原站 CSS 變數只有 2 個（`--swiper-theme-color`、`--swiper-navigation-size`，
  兩個都是 Swiper 套件的）—— **原站沒有自己的 CSS 變數系統**，
  本 bundle 的 token 命名全部是重建時定的，不是原站的名字
