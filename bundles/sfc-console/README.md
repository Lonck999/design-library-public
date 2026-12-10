# SFC Console

> 超任（SFC/SNES）16-bit 主機介面的設計系統。
> 用於技術部落格、開發者個人站，或任何想要「有實體感的介面」而非扁平設計的場合。

---

## 這套系統在做什麼

**核心不是「像素風」，而是用多階色堆疊模擬實體塑膠按鍵的光影。**

8-bit 是平的、原色的；16-bit 有漸層、有厚度、有明暗兩側的邊。這個差別決定了整套系統的所有選擇：

| 現代扁平設計 | SFC Console |
|---|---|
| 用模糊陰影做浮起 | 用亮暗雙 inset 邊框「畫」出立體 |
| `border-radius: 8px` | 一律 `0` |
| `transition: ease` | `steps()`，有顆粒感 |
| hover 改變顏色 | hover 只改亮度，按下才變形 |

如果你只抄了色票和字級，做出來會是「配色對但完全沒有味道」的東西。**真正的識別度在 `tokens/spacing.css` 的那組 shadow 變數裡。**

---

## 語氣與文案原則

視覺是遊戲主機，**文字不是**。

- **不要用遊戲用語裝可愛**。不寫「冒險開始！」「獲得成就！」這種東西，除非那個位置本來就是裝飾（例如 HP 條、寶箱）。
- **介面文字要短**。像素字在小字級下辨識度不如一般字體，一個按鈕最多 6 個中文字。
- **內文用正常的寫作語氣**。文章本身該怎麼寫就怎麼寫，不要因為外框是遊戲風就改變寫作方式。
- **裝飾性元素可以玩**。狀態列的「LV.7 前端工程師」、寶箱的「取得道具」這類純裝飾的地方，玩梗是加分的——因為讀者知道那不是真的功能。

分寸拿捏：**框架可以很遊戲，內容必須很專業。**

---

## 視覺基礎

### 色彩

深色是「夜晚城堡」的紫金調，淺色是「白天羊皮紙」的暖棕調。

**最重要的規則：面板三階色必須成組使用。**

```css
--color-surface:      #3B2F63;   /* 亮面 */
--color-neutral:      #2B2150;   /* 主色 */
--color-surface-low:  #211A41;   /* 暗面 */
```

單獨拿一階當純色背景，立體感會整個消失。它們是一個漸層的三個停駐點，不是三個獨立的顏色。

邊框同理，三色一組：

```css
--color-edge:        #0A0716;   /* 外框黑 */
--color-edge-light:  #6D5AA8;   /* 內亮邊（左上） */
--color-edge-dark:   #14102A;   /* 內暗邊（右下） */
```

主色 `#F5C542` 金色用於標題、選中狀態、主要按鈕——SNES 選單的「當前選項」幾乎都是金色。

完整色票見 `tokens/colors.css`。

### 字體 — 這套系統最關鍵的決定

**字體分兩層，這是它能同時成立的原因：**

| 層 | 字體 | 用在哪 |
|---|---|---|
| 介面層 | Cubic 11（像素字） | 導覽、標題、按鈕、標籤、目錄、頁尾 |
| 內文層 | system-ui | 文章段落、卡片摘要 |
| 程式碼 | ui-monospace | code block |

全站套像素字會讓長文完全不能讀。**SNES 氣氛放在「框架」上，可讀性放在「內容」上。**

像素字必須關閉抗鋸齒，這一步不能省：

```css
-webkit-font-smoothing: none;
font-smooth: never;
image-rendering: pixelated;
```

少了它，瀏覽器會把像素字平滑化，邊緣糊掉就完全失去意義。用 `.px` class 套用。

字級刻意用固定 px 不用 rem——像素字在非整數倍縮放下會糊掉。

### 圓角

**一律 `0`。沒有例外。**

像素風加圓角會立刻穿幫，因為圓角在低解析度下必然產生反鋸齒的灰邊。

### 陰影

**全部是硬邊，blur radius 一律為 0。**

```css
box-shadow:
  inset  2px  2px 0 0 var(--color-edge-light),  /* 左上亮邊 */
  inset -2px -2px 0 0 var(--color-edge-dark),   /* 右下暗邊 */
  0 4px 0 0 var(--color-drop);                  /* 硬邊落影 */
```

注意 `0 4px 0` 第三個值是 `0`——沒有模糊半徑。差這一個值，質感就從 16-bit 掉到現代扁平。

深度是「畫出來的」，不是「暈出來的」。

### 動態規則

**一律用 `steps()`，不用平滑曲線。**

```css
/* ✓ 對：有顆粒感，像主機在跑 */
transition: transform .06s steps(2);
animation: blink 1.1s steps(2, jump-none) infinite;

/* ✗ 錯：太滑順，變成現代網頁 */
transition: all .3s cubic-bezier(.4,0,.2,1);
```

**16-bit 主機沒有補間動畫（tweening）**——所有動態都是一格一格切換的。
這是這個風格最容易破功的地方之一。

#### steps() 的格數決定顆粒粗細

| 用途 | 格數 | 理由 |
|---|---|---|
| 按鈕按壓 | `steps(2)` | 只有「上」和「下」兩態 |
| 游標閃爍 | `steps(2, jump-none)` | 明暗各半，**無中間態** |
| 星光 | `steps(3)` | 三階亮度，像調色盤動畫 |
| 畫面切換 | `steps(4)` | 四格刷新，模擬主機掃描 |

⚠ **格數超過 6 就看不出顆粒感了**，跟 `ease` 沒兩樣。

#### 四組動畫（見 `tokens/motion.css`）

```css
.sfc-caret       /* 對話框游標閃爍，1.1s steps(2, jump-none) */
.sfc-screen      /* 畫面切換，.18s steps(4)，加 .is-active 觸發 */
.sfc-sparkle     /* 星光閃爍，1.6s steps(3) */
.sfc-menu-cursor /* 選單箭頭跳動，.7s steps(2) */
.sfc-shake       /* 錯誤震動，.24s steps(4) */
```

多顆星星錯開用**負延遲**，不要逐一寫正延遲：

```css
.sfc-sparkle:nth-child(2n) { animation-delay: -.5s; }
.sfc-sparkle:nth-child(3n) { animation-delay: -1s; }
```

#### ⚠ 這套系統沒有捲動進場動畫

16-bit 主機的畫面是**整幅切換**的，不是元素一個個飄進來。
加 fade-in-on-scroll 會立刻失去主機感。

需要切換效果時用 `.sfc-screen.is-active` 的 4 格淡入，
而且是「整個畫面」一起，不是逐一元素。

系統會自動尊重 `prefers-reduced-motion`。

按鈕的按壓行為是招牌動作：

1. 預設有 `0 4px 0` 的底部厚度
2. 按下時 `translateY(4px)`
3. **同時亮邊與暗邊對調** — 模擬光線從凸起變成凹陷
4. 厚度歸零

只做位移而不換邊，看起來會像整顆按鈕在滑動而不是被按下。

---

## 圖示系統

**這套系統不用 icon font，也不用 SVG icon set。**

原因：一般的圖示（Lucide、Feather 那種細線風格）跟像素風完全不搭，線寬和圓角都會打架。

替代做法：

1. **用 CSS 畫幾何圖形** — 菱形寶石（Avatar）、三角形提示（Dialogue）、方塊（列表項目符號）都是純 CSS
2. **用文字符號** — `▶`（選中）、`♪`（音效）、`☾ ☀`（主題）、`♥`（愛心）。像素字本身就有這些字符，風格自動一致
3. **真的需要圖示時** — 用 16×16 或 32×32 的點陣圖，`image-rendering: pixelated`，不要用向量圖

已內建的 CSS 圖形見 `components/components.css` 的 `.sfc-avatar`、`.sfc-dialogue::after`、`.sfc-code__dots`。

---

## 字型來源與替代說明

**Cubic 11** — 已附在 `assets/fonts/Cubic_11.ttf`

- 授權：OFL-1.1，可商用
- 來源：https://github.com/ACh-K/Cubic-11
- 特點：**少數有完整繁體中文字符的免費像素字型**，這是選它的主因

檔案約 2.7MB，如果在意載入速度，建議用 `font-display: swap`（已內建）或做 subset。

**替代方案**（若無法使用 Cubic 11）：

| 字型 | 中文 | 備註 |
|---|---|---|
| Zpix | ✓ | 另一套支援中文的像素字型 |
| Silver / Pixelify Sans | ✗ | Google Fonts，純英文 |
| Press Start 2P | ✗ | Google Fonts，字身較寬 |

⚠ 換字型後務必重新檢查字級：像素字的實際字高差異很大，`h1`/`h2` 的 `font-size` 可能要跟著調，否則版面會跑掉。

---

## 目錄索引

```
sfc-console/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口，只要 import 這支
├── tokens/
│   ├── colors.css                   色彩（含淺色模式）
│   ├── fonts.css                    字體宣告與 .px 工具類
│   ├── typography.css               字級階層與 .ds-prose 內文樣式
│   ├── spacing.css                  間距、圓角、陰影、漸層、transition
│   └── motion.css                   ★ steps() 動畫：游標、星光、切換、震動
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.SFCConsole）
├── examples/
│   ├── ui-kit.html                  所有元件的展示板
│   ├── home.html                    範例頁：部落格首頁
│   └── article.html                 範例頁：文章頁
└── assets/
    └── fonts/Cubic_11.ttf
```

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
// 產生 HTML 字串
el.innerHTML = SFCConsole.Button({ label: '開始', variant: 'gold' });

// 或建立 DOM 節點
el.appendChild(SFCConsole.create.Card({
  title: '文章標題', tag: '技術', date: '2026-08-20', excerpt: '摘要…'
}));

// 綁定 hover/click 音效與鍵盤按壓感（整頁事件委派，呼叫一次即可）
SFCConsole.bindInteractions();

// 主題
SFCConsole.theme.restore();   // 讀 localStorage
SFCConsole.theme.toggle();

// 音效（預設關閉，瀏覽器政策要求使用者互動後才能啟用）
SFCConsole.sfx.enable();
```

### 元件清單

| 元件 | 用途 |
|---|---|
| `Panel` | 一切的基礎，其他元件都是它的變體 |
| `Button` | 有厚度、按下會沉，`variant: 'gold'` 為主要行動 |
| `Tag` | 分類標籤，4 種配色 |
| `Avatar` | 菱形像素寶石，或帶 `src` 用圖片 |
| `Card` | 文章卡片，hover 上浮 |
| `Breadcrumb` | 麵包屑 |
| `Dialogue` | RPG 文字視窗，右下有閃爍三角 |
| `Meter` | HP/MP 狀態條（裝飾用） |
| `CodeBlock` | 程式碼區塊，含檔名列與語法高亮 |

所有元件都會跳脫使用者輸入（防 XSS）。`CodeBlock` 若要保留語法高亮的 `<span>`，傳 `raw: true`。

---

## 音效

Web Audio API 即時合成，沒有音檔。

16-bit 音色的關鍵是**三角波打底 + 方波泛音 + 低通濾波**——比純方波的 8-bit 嗶聲柔和飽滿。

- `sfx.hover()` — 輕短一聲，內建 60ms 節流（避免游標掃過去炸掉）
- `sfx.click()` — 兩段上行確認音（E5 → B5）
- `sfx.swoosh()` — 切換畫面的滑音

**預設關閉**，且必須由使用者互動觸發（瀏覽器自動播放政策）。務必提供開關。

---

## Do's and Don'ts

**Do**

- 面板一律用三階色漸層 + 亮暗雙 inset 邊框
- 像素字關閉抗鋸齒
- 動畫用 `steps()`
- 內文改用一般字體
- 用 CSS 幾何圖形或文字符號當圖示

**Don't**

```css
/* ✗ 這些會立刻讓它不像 SNES */
border-radius: 8px;
box-shadow: 0 4px 12px rgba(0,0,0,.15);   /* 有 blur 的陰影 */
backdrop-filter: blur(10px);
transition: all .3s ease;
-webkit-font-smoothing: antialiased;       /* 像素字被糊掉 */
```

- 不要全站套像素字
- 不要把三階面板色單獨拿一階當純色背景
- 不要用細線風格的 icon set

---

## 內頁版面規則（probe-pages 實測）

**已探測，結果為空 —— 抓到 0 個內頁。**

卷宗 `note` 原文：

> 已探測，首頁沒有可用的內頁連結（單頁式網站／本機單檔／全站外連）

原因很單純且可查證：來源是**本機單一 HTML 檔**（`sources/variant-B-snes.html`，1130 行、
內嵌完整 `<style>`、0 個外部連結），首頁與文章頁寫在同一份文件裡，
沒有任何可以走過去的內頁 URL。probe-pages 需要真的能導航的連結才會產出資料。

因此 **「內頁跟首頁哪裡不一樣」這題在本 bundle 沒有實測答案**。
`examples/home.html` 與 `examples/article.html` 的版面差異
（文章頁走二欄 + sticky 側欄、首頁走單欄列表）是**照原始樣本的 DOM 結構做的**，
不是 probe-pages 量到的 —— 這裡標明是為了不讓下次的人把它當實測。

⚠ 「跑過但沒東西」是有效結果（G-9）。記在這裡是為了讓下次的人知道
**這件事查過了**，不用再查一遍。

## 互動元件（probe-interactive 實測）

**抓到 1 個，但它 `looksReal: false` —— 判定為誤報，不採用。**

| 欄位 | 實測值 |
|---|---|
| 觸發器 | 「文章」（header/nav button）|
| 抓到的元素 | `header.article-head.panel`，8 個子元素 |
| box | 854×175 @(146,181) |
| position / z-index / opacity | `relative` / `auto` / `1` |
| 背景 | `transparent` + `linear-gradient(#3B2F63 0%, #2B2150 42%, #211A41 100%)` |
| 邊框 / 圓角 | `2px solid #0A0716` / `0px` |
| 陰影 | `inset 2px 2px 0 #6D5AA8, inset -2px -2px 0 #14102A, 0 4px 0 rgba(0,0,0,.55)` |
| padding / transition | `20px 22px` / `all` |

卷宗的保留理由存疑寫得很清楚：**`position: relative`、z-index `auto`、
與觸發器之間沒有 `aria-controls` 關聯** —— 它不是點了才浮出來的層，
是頁面本來就在那裡的文章頁標頭區塊，只是剛好在點擊後進入視野。

所以本 bundle **沒有 Modal / Dropdown / Popover 元件，這不是漏做**：
原始樣本的互動全部是 CSS `:hover` / `:active` 與 `[data-theme]` 切換，
沒有任何「點了才出現的浮層」。

不過這筆誤報的數值本身是真的，而且**佐證了面板骨架**：
它的漸層停駐點（0% / 42% / 100%）、2px 外框、
inset 亮暗雙邊 + `0 4px 0` 硬邊落影，
與 `--gradient-panel` / `--shadow-panel` 逐字吻合。

另外三份實測資料支持「互動全在 CSS」這個結論：
hover/focus 狀態抓到 **11 條**（`.btn:hover` 只改 `filter: brightness(1.12)`、
`.btn:active` 是 `translateY(4px)` + 亮暗邊對調、`.post-card:hover` 是
`translateY(-3px)` + `brightness(1.08)`）、keyframes **3 組**
（`blink` / `fadein` / `twinkle`）、`prefersReducedMotion: true`、
`scrollDrivenCSS` 與 `scrollDrivenJS` 都是 `false`。
**沒有捲動進場動畫這件事是實測的**，不是風格主張。

## 響應式斷點（probe-responsive 實測）

**宣告的斷點與實際會換版的斷點完全吻合 —— 這在 Library 裡少見。**

| | 斷點 | 內容 |
|---|---|---|
| **CSS 宣告** | `max-560px`（12 條規則）、`max-900px`（5 條）| 只有這兩個 |
| **實測會換版** | `560px` | 一行欄數 1 → 3（`div.statusbar`）|
| | `900px` | h1 字級 24px → 33px |

兩個宣告的斷點**都真的會換版**，沒有無效的 media query ——
因為這是自製樣本，沒有框架殘留。
（對照組：codedex 宣告 5 個斷點，實測只有 1 個真的換版。）

三個寬度的實測快照：

| 寬度 | 主容器 | 欄數（選擇器）| h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 390px（100%）| 3（`div.statusbar`）| 24px | 顯示 | 0% |
| 768px | 768px（100%）| 1（`div.topbar-inner`）| 24px | 顯示 | 0% |
| 1440px | **1180px（82%）** | 1（`div.topbar-inner`）| 33px | 顯示 | 0% |

- **1440px 只佔 82%** 是因為 `--container-max: 1180px` 生效 ——
  1180 正是實測的 `containerMaxWidth`，兩者一致，不是巧合。
- **三個寬度溢出都是 0%**，橫向捲動在所有尺寸都沒問題
  （原始樣本有 `html, body { max-width: 100%; overflow-x: hidden }` 的溢出防護）。
- **nav 在三個寬度都顯示**，沒有漢堡選單 —— 導覽是會換行的 flex（`gap` 5-6px）。
- ⚠ 快照裡 h1 的 `visible` 是 `false`、寬高都是 0：
  首頁區塊沒有可見的 `<h1>`，量到的字級來自文章頁標頭的樣式規則。
  **字級數字是真的，「首頁有 h1」則不成立**——這是推測與實測的分界。

**已寫成 CSS**（`components/components.css` 響應式段）：
900px 收成一欄 + 側欄取消 sticky + `--text-h1` 降到 24px；
560px 縮按鈕、卡片內距、程式碼字級與 `.sfc-statusbar`。

## 深淺主題（probe-theme 實測）

| 項目 | 實測結果 |
|---|---|
| `dualTheme` | **true** |
| 切換機制 | `[data-theme="light"]` |
| `prefers-color-scheme` | **原站未使用**（`prefersColorScheme: false`）|
| 偵測到的 attr / class / storage key | `data-theme="dark"` / `dark` / **`snes-theme`** |
| 深色 | bg `#16102B` / ink `#F2ECDD`（`isDark: true`，lum 0.007）|
| 淺色 | bg `#EFE1C1` / ink `#3C2C14`（`isDark: false`，lum 0.761）|
| 兩套各自的變數數 | 23 / 23 |

**兩套主題都是原站真的有的**，本 bundle 的淺色模式不是補的 ——
這點與 pixel-quest（原站只有深色）相反，不要互相套用。

⚠ **一個 probe 的限制要誠實標明**：`theme-modes.json` 的 `dark.vars`
與 `light.vars` 內容**完全相同**（都是淺色那 23 個值），`changedVars` 是空陣列。
`bg` / `ink` / `lum` 三項確實量到了差異，但變數快照顯然是在切換後才 dump 的。
所以**深色那 23 個值不是取自 theme probe，而是取自 capture 的 28 個 `:root` CSS 變數**
（見下方對照表）。這是資料來源的分工，不是矛盾。

兩處 bundle 與原站**刻意不同**的地方（不是誤差，理由寫在 `tokens/colors.css`）：

1. **本 bundle 額外支援 `prefers-color-scheme: light` 自動跟隨**，原站沒有。
   用 `:not([data-theme="dark"])` 包住，手動設定仍能覆蓋自動判斷。
2. **淺色的金色拆成兩支**（文字用 `#86590A` / 底色用 `#C98A12`），原站只有一支。
   原因是對比修正，見對照表第 2 列。

---

## 舊版與新資料的對照（2026-08-29 重建）

snes-devlog 是這次重建裡**唯一來源檔曾經消失又救回來**的 bundle
（見下方「來源」段）。還原後重抓的資料與 8/20 一致
（335 元素 / 5 按鈕 / 10 卡片），**`sampleHealth` 按鈕 5、卡片 10 兩項都達標**，
且抽到的 `cls` 全部是自製樣本自己的類名
（`btn` / `post-card panel` / `skip btn px`…），
**沒有任何 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom` 污染**——
本來就是本機單檔，沒有第三方 widget 的空間。

因此這張表**沒有「來源污染」型的錯誤**，全部是**對比與主題化**的問題：

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 淺色 `--color-ink-dim` 直接沿用原站的 `#93805C` | `#93805C` 在羊皮紙底（`#EFE1C1`）上只有 **2.96**，連 AA 大字都不到。已壓暗到 **`#6E5D3C`**（bg 4.92 / panel 5.31）| **原站自己就沒過 AA**。逐字照抄原站不等於正確 —— 原站的值有立足點（G-8，所以記錄而非默默刪除），但拿來當次要文字色不安全 |
| 2 | 淺色金色只有一支 `--color-primary: #C98A12`，同時當文字與底色 | `#C98A12` 當**文字**用在羊皮紙底上只有 **2.27**。已拆成 `--color-primary: #86590A`（文字用，bg 4.70 / panel 5.07）+ `--color-primary-surface: #C98A12`（底色用，按鈕維持原亮度）| 金色在深淺兩套裡**都是亮色**，所以淺色模式必須把「文字用的金」再壓暗一階。這正是 KNOWN-ISSUES #16 記載的「淺色要拆、深色不用拆」的不對稱 —— 深色底上金色兩種角色都夠亮（文字 10.3 / 當底配深墨字 10.2），**不需要拆** |
| 3 | 標籤底色吃 `--color-secondary` / `--color-accent` / `--color-success` | 那三支在淺色模式會被壓暗（`#1F7FA6` / `#7B4FB5` / `#3F8B34`）以便當文字用，結果標籤變成**深藍底配深墨字**，實測對比只有 **3.2～4.37**。已改成一組獨立貼紙色 `--color-tag-cyan/green/violet/gold` + 寫死的 `--color-tag-ink: #1A1206`，深淺兩套都一樣亮，配深墨字全部 **7 以上** | KNOWN-ISSUES #15：**底色不隨主題反轉的元件，文字色也不能反轉**。標籤是「貼在介面上的實體物」，它在現實裡有自己的固定顏色，不會因為房間燈光變暗就變色 |
| 4 | 註解色 `--color-syntax-comment: #7D7499` | 在 `--color-code-bg`（`#140F28`）上只有 **4.28**。已提亮到 **`#8B82A8`**（5.19）| 語法高亮的註解色習慣「刻意壓暗」，但壓過頭就變成不可讀。⚠ 程式碼區塊在**兩套主題下都是深底**（原站 `--code-bg` 淺色是 `#2A2140`），所以這支不需要拆兩套 |
| 5 | bundle 沒有二欄骨架，`.layout` 只寫在 `examples/article.html` 的 `<style>` 裡 | probe-responsive 實測 **900px 是兩個真實換版點之一**。已提升成正式元件 `.sfc-layout` / `.sfc-layout__side`（`minmax(0,1fr) 268px`，900px 收一欄並取消 sticky）| 不是數字錯，是**能用的東西留在範例裡沒進 bundle** —— 使用者拿 bundle 做文章頁必須自己重寫一次二欄與斷點 |
| 6 | bundle 只有 `Meter` 元件，沒有裝它的那條狀態列 | `.statusbar` 是 **560px 斷點唯一實測到的換版元素**（欄數 1 → 3），原始樣本本來就有。已新增 `.sfc-statusbar`，值逐字取自原始樣本 | 同上：probe 指出這條列在版面規則裡有結構性角色，漏掉它等於漏掉 560px 斷點的意義 |
| 7 | 來源寫「拆解自自製樣本 `variant-B-snes.html`（2026-08-20）」，沒有路徑 | 原始檔 `~/AIAgent/blog-mockup/variant-B-snes.html` **已被刪除**；現行來源是 `sources/variant-B-snes.html`（2026-08-29 從 `captures/snes-devlog/page.html` 還原）| 敘述當時沒錯，但**只寫檔名不寫路徑**，來源消失後沒有任何線索指向備份。已改寫（見「來源」段，G-13）|

### 逐項比對後**沒有**矛盾的項目（已核對，不需改）

| 項目 | bundle 的值 | capture / probe 佐證 |
|---|---|---|
| 頁面底色 | `--color-bg: #16102B` | 原站 `--bg: #16102b`；`effectiveBackground` `rgb(22,16,43)`（來自 `body`）|
| 底色上緣 | `--color-bg-alt: #1E1738` | 原站 `--bg-2: #1e1738` |
| 像素格線 | `rgba(255,255,255,0.028)` | 原站 `--bg-grid` 同值 |
| 面板三階 | `#3B2F63` / `#2B2150` / `#211A41` | 原站 `--panel-hi` / `--panel` / `--panel-lo`；10/10 卡片實測漸層 `0% / 42% / 100%` 完全吻合 |
| 邊框三色 | `#0A0716` / `#6D5AA8` / `#14102A` | 原站 `--edge-out` / `--edge-lite` / `--edge-dark`；卡片實測 `2px solid rgb(10,7,22)` + inset `rgb(109,90,168)` / `rgb(20,16,42)` |
| 文字三階 | `#F2ECDD` / `#BFB3D6` / `#8A7FA8` | 原站 `--ink` / `--ink-soft` / `--ink-dim`；文字色統計第 1（14 筆）、第 3（11 筆）、第 2（13 筆）|
| 深色金色三階 | `#F5C542` / `#FFE27A` / `#A3761A` | 原站 `--gold` / `--gold-hi` / `--gold-lo`；金色按鈕實測漸層 `rgb(255,226,122) → rgb(245,197,66) 55% → rgb(163,118,26)` |
| 金底文字色 | `--color-on-primary: #2A1C04` | 金色按鈕實測 `color: rgb(42,28,4)` |
| 輔色四支 | `#59C9E8` / `#1F6F96` / `#B98AF0` / `#7FD06A` / `#E8637A` | 原站 `--accent` / `--accent-lo` / `--violet` / `--green` / `--red` 逐字一致 |
| 程式碼區塊 | `#140F28` / `#3A2F66` | 原站 `--code-bg` / `--code-edge` |
| 落影色 | `rgba(0,0,0,0.55)` | 原站 `--drop`；卡片陰影實測 `rgba(0,0,0,0.55) 0px 4px 0px`（11 筆，統計第一）|
| **圓角一律 0** | `--radius-none: 0px` | 圓角分佈**只有一個值**：`0px` × 113（100%）|
| 陰影無 blur | `--shadow-panel` / `--shadow-button` | 陰影統計前 6 種 **blur radius 全部是 0** |
| 按鈕按下亮暗邊對調 | `--shadow-button-active` | `.btn:active` 實測 `translateY(4px)` + `inset 2px 2px var(--edge-dark), inset -2px -2px var(--edge-lite), 0 0 0 var(--edge-out)` |
| 金色按鈕陰影 | `inset 2px 2px rgba(255,255,255,.6)` 等 | 金色按鈕實測 `rgba(255,255,255,0.6) 2px 2px 0 inset, rgba(0,0,0,0.3) -2px -2px 0 inset, rgb(10,7,22) 0 4px 0` |
| 標籤陰影 | `--shadow-chip`（1px 雙 inset）| 陰影統計 `rgba(255,255,255,0.35) 1px 1px 0 inset, rgba(0,0,0,0.3) -1px -1px 0 inset` × 8 |
| `steps()` 動效 | `.06s steps(2)` / `.08s steps(2)` | transition 實測：`transform,box-shadow,filter \| .06s,.06s,.1s \| steps(2),steps(2),ease` × 9；`transform,filter \| .08s,.12s \| steps(2),ease` × 8 |
| hover 只改亮度 | `--motion-hover: filter .1s` | `.btn:hover { filter: brightness(1.12) }`、`.post-card:hover { brightness(1.08) }` |
| 三組動畫名稱 | `blink` / `fadein` / `twinkle` | keyframes 實測 3 組，名稱完全一致 |
| 尊重減少動態 | `@media (prefers-reduced-motion: reduce)` | `animationTech.prefersReducedMotion: true` |
| 無捲動進場 | README 明文禁止 | `scrollDrivenCSS: false`、`scrollDrivenJS: false`、`svg/canvas/video` 皆 0、`libs: []` |
| 容器最大寬 | `--container-max: 1180px` | `spacing.containerMaxWidth: 1180`；1440px 快照主容器 1180px（82%）|
| 導覽高 | `--nav-height: 64px` | 原站 `--nav-h: 64px` |
| 格線單位 | `--grid-unit: 16px` | 間距統計 `16` × 18（第 3 高）|
| 內文欄寬 | `--measure: 40em` | 原站 `--measure: 40em` |
| 邊框寬 2px / h2 底線 3px | `--border-width` / `--border-width-thick` | 按鈕與卡片實測 `2px solid`；原站 `article.prose h2 { border-bottom: 3px solid }` |
| 字體分工 | Cubic 11（介面）+ system-ui（內文）+ ui-monospace（程式碼）| 字體堆疊統計：`"Cubic 11", monospace` × 36、`"Cubic 11","Courier New",monospace` × 10、`system-ui,…` × 9；原站 `--font-body` / `--font-code` 逐字一致 |
| 內文 17px / 行高 1.8 | `--text-body` / `--text-body-lh` | 原站 `article.prose { font-size: 17px; line-height: 1.8 }` |
| h1 33px / h2 26px / h3 22px | `--text-h1` / `--text-h2` / `--text-h3` | 原站 `.article-head h1: 33px`、`article.prose h2: 26px`、`.post-card h3: 22px`（字級實測 h3 22px 佐證）|
| 介面層字重一律 400 | `--weight-ui: 400` | 字級實測 `a` / `button` `fontWeight: "400"` |
| 按鈕 padding | `10px 14px` | 5/5 按鈕實測 `10px 14px 10px 14px` |
| 卡片 padding | `16px 18px` | 10/10 卡片實測 `16px 18px 16px 18px` |
| 淺色六支（未改動的）| `#EFE1C1` / `#F7ECD4` / `#FFFAEE` / `#F6E9CF` / `#E6D3AE` / `#4A3419` / `#FFFDF6` / `#B39463` / `#3C2C14` / `#6D5734` | `theme-modes.json` 淺色 23 個變數逐字一致 |
| `dualTheme: true` | bundle 有完整兩套 | 原站確實有 `[data-theme="light"]`，**淺色不是補的** |

### 28 個新抓到的 CSS 變數：有沒有揭露漏掉的色階？

**沒有。逐一比對後 28 個變數全部已經在 bundle 裡有對應 token，零缺漏。**

這一項是特地查的，因為 **SNES 面板的三階骨架色曾因為「值只出現在漸層裡」而被漏掉**。
這次用程式把 28 個變數的每個色值拿去比對 `tokens/*.css` 與 `components/components.css`
的全文，結果是 28/28 命中：

- 三階面板 `--panel-hi` / `--panel` / `--panel-lo` → `--color-surface` / `--color-neutral` / `--color-surface-low` ✓
- 三色邊框 `--edge-out` / `--edge-lite` / `--edge-dark` → `--color-edge` / `--color-edge-light` / `--color-edge-dark` ✓
- 三階文字、三階金、輔色五支、程式碼兩支、底色三支、`--drop` ✓
- 非色彩的 5 支 `--font-body` / `--font-code` / `--measure` / `--unit` / `--nav-h` 也都有對應 ✓

換句話說，**28 個變數是「補齊了佐證」而不是「補齊了色階」**：
舊 bundle 的色值原本靠 computed 樣本反推，現在每一支都能指到原站的變數名。
唯一 bundle 有、原站沒有的是 `--color-code-text: #D8D2E8` 與 8 支
`--color-syntax-*`（原站的程式碼區塊沒有用變數做語法高亮），
這些**是 bundle 補的**，已在對照表第 4 列標明。

---

## 來源

**現行來源檔：`sources/variant-B-snes.html`**
（capture：`captures/snes-devlog/`，重抓於 2026-08-29T04:05:11Z）

拆解自自製樣本 `variant-B-snes.html`（原始版本 2026-08-20）。

### ⚠ 來源檔曾經消失，2026-08-29 從離線存檔還原

原始檔在 `~/AIAgent/blog-mockup/variant-B-snes.html`，
**該資料夾已被刪除**（部落格專案決定不沿用那三個 UI 變體）。

救回來的方式是 `captures/snes-devlog/page.html` ——
8/20 擷取時存下的完整 DOM 快照，50KB、1130 行、內嵌完整 `<style>`、
**0 個外部連結**，它本身就是那個檔案。

```bash
cp captures/snes-devlog/page.html sources/variant-B-snes.html
# 更新 meta 的 sourceUrl 指向 sources/，重抓即可
```

還原後重抓的結果與原資料一致：**335 元素 / 5 按鈕 / 10 卡片**，
**CSS 變數還多抓到 28 個**（新版擷取器的功勞，見上一節）。

> **這證明 `captures/` 存整份 DOM＋CSS 的設計是對的**（AGENT-LESSONS G-13）。
> 只存 `computed.json` 這種「拆解結果」的話，來源一消失就永遠回不去了。

順帶釐清：一度以為本 bundle 是「來源不明的孤兒」，
實際上它就是 `snes-devlog` 拆出來的，兩個孤兒其實是同一個。
**查來源前先讀該 bundle 自己的 README，它多半寫了。**

### 還原度

色彩 2/2、原站主色覆蓋 2/2、排版 4/4、圓角通過、
**特徵 CSS 8/8**（實測注入後生效，非文字比對）。
