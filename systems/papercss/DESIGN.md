---
version: alpha
name: Doodle Frame
description: 手繪／紙本風的元件系統：2px 墨色框、四個角弧度各不相同的橢圓歪邊、hover 時紙被按進桌面（下沉 2px、陰影收緊變濃）。歪邊六組交替，相鄰元件不會歪成同一個樣子。
colors:
  primary: "#41403E"
  secondary: "#0B74D5"
  tertiary: "#86A361"
  neutral: "#FFFFFF"
  background: "#FFFFFF"
  text: "#41403E"
  ink: "#41403E"
  surface: "#FFFFFF"
  border: "#41403E"
  borderSoft: "#E6E7E9"
  paperEdge: "#CDCCCB"
  focus: "#0B74D5"
  primaryLight: "#CDCCCB"
  primaryText: "#272625"
  secondaryLight: "#D8EBFD"
  secondaryText: "#085AA5"
  success: "#86A361"
  successLight: "#D5DFC8"
  successText: "#4A5A35"
  warning: "#DDCD45"
  warningLight: "#F5F0C6"
  warningText: "#746A15"
  danger: "#A7342D"
  dangerLight: "#F0CBC9"
  dangerText: "#7F2722"
  muted: "#868E96"
  mutedLight: "#E6E7E9"
  mutedText: "#6C757D"
typography:
  h1:
    fontFamily: Patrick Hand SC
    fontSize: 5rem
    fontWeight: 400
    lineHeight: 1.15
  h2:
    fontFamily: Patrick Hand SC
    fontSize: 3.75rem
    fontWeight: 400
    lineHeight: 1.15
  h3:
    fontFamily: Patrick Hand SC
    fontSize: 2.5rem
    fontWeight: 400
    lineHeight: 1.15
  h4:
    fontFamily: Patrick Hand SC
    fontSize: 1.875rem
    fontWeight: 400
    lineHeight: 1.15
  body-md:
    fontFamily: Neucha
    fontSize: 1.25rem
    fontWeight: 400
    lineHeight: 1.15
  ui-label:
    fontFamily: Neucha
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1
  code:
    fontFamily: monospace
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  wobble1: 255px 15px 225px 15px / 15px 225px 15px 255px
  wobble2: 125px 10px 20px 185px / 25px 205px 205px 25px
  wobble3: 15px 255px 15px 225px / 225px 15px 255px 15px
  wobble4: 15px 25px 155px 25px / 225px 150px 25px 115px
  wobble5: 250px 25px 15px 20px / 15px 80px 105px 115px
  wobble6: 28px 100px 20px 15px / 125px 30px 205px 225px
  small: 1rem 1rem 1rem 0.7rem / 1rem 0.6rem 0.9rem 1rem
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px
  xxxl: 32px
  xxxxl: 40px
components:
  button:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
    rounded: "{rounded.wobble1}"
    padding: 16px
    typography: "{typography.ui-label}"
  button-primary:
    backgroundColor: "{colors.secondaryLight}"
    textColor: "{colors.secondaryText}"
    rounded: "{rounded.wobble1}"
    padding: 16px
    typography: "{typography.ui-label}"
  button-hover:
    backgroundColor: "{colors.neutral}"
    textColor: "{colors.primary}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.wobble1}"
    padding: 20px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 32px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.wobble1}"
    padding: 8px
  tag:
    backgroundColor: "{colors.mutedLight}"
    textColor: "{colors.mutedText}"
    rounded: "{rounded.wobble1}"
    padding: 4px
  link:
    textColor: "{colors.secondary}"
    typography: "{typography.body-md}"
  link-hover:
    textColor: "{colors.secondaryText}"
---

## Overview

getpapercss.com 是 **PaperCSS** 這套 CSS 框架的官網，本身就是這套風格的參考實作。
它自稱 *the less formal CSS framework* —— 目標不是「好看」，
而是**讓介面看起來像是在紙上手畫出來的草稿**。

拆解自 https://api.example.com，`capturedAt: 2026-09-03T19:03Z`。
這份是 Library 裡 `organic-handdrawn` 分類的第二份**真實擷取**
（第一份是 `wobble-orchard` / innocentdrinks.co.uk；`marginalia` 是合成款）。

三者的分工：

| | wobble-orchard | **doodle-frame** | marginalia |
|---|---|---|---|
| 手繪感的載體 | **SVG path 畫的形狀** | **CSS 橢圓圓角** | 合成（紙紋＋手寫字） |
| 來源 | 品牌行銷站 | **CSS 框架文件站** | 無（合成） |
| 能不能只用 CSS 重現 | 不能（要 SVG 素材） | **能，純 CSS** | — |
| 色票 | 35 個水果色 | **6 語意色 × 3 明度階** | — |
| 適用 | 品牌／活動頁 | **表單、文件、後台工具** | 網誌／筆記 |

> 🔴 **doodle-frame 的價值在「純 CSS 可重現」。**
> `organic-handdrawn` 這個分類過去一直卡在
> 「手繪感的載體是圖片素材與自訂字體，不是 CSS token」（見 KNOWN-ISSUES）。
> PaperCSS 是這個分類裡**唯一把手繪感完全編碼進 CSS 的**實作 ——
> 沒有一張圖片、沒有一個 SVG，全部靠 `border-radius`。

---

## 🔴 這個系統的識別度在哪

### 1. 歪邊：四個角的水平半徑與垂直半徑都不一樣

原站 `.paper-btn` 實測（`captures/papercss/styles.css`）：

```
border-radius: 255px 15px 225px / 15px 225px 15px 255px;
               └── 四角的水平半徑 ──┘  └── 四角的垂直半徑 ──┘
```

水平 255px 配垂直 15px，得到的是**被拉扁的大弧** ——
那正是筆從左上落下、快速帶過去的那一筆。
四個角用四組不同數值，就沒有任何兩個角長得一樣。

⚠️ **半徑值遠大於元件尺寸是刻意的，不是筆誤。**
CSS 會等比縮放超出的半徑，縮放後**仍保留四角的比例差異**，
所以同一組數值套在 36px 的小按鈕與 400px 的大卡片上都成立。

### 2. 六組交替 —— 「手畫的每一筆都不一樣」

原站定義了 `.border-1` ~ `.border-6` 六組不同的歪邊，
並用 `.child-borders > :nth-child(6n+N)` 讓**同一組元件自動輪替**。

> 🔴 這是整套風格能不能成立的關鍵。
> 只用一組歪邊的話，畫面上每個元件都歪成**完全相同的樣子** ——
> 那立刻變回「機器產生的規則圖形」，只是圓角比較怪而已。
> 手繪感來自**不重複**，不來自「歪」。

### 3. hover 是「按進桌面」，不是「浮起來」

```
靜止： box-shadow: rgba(0,0,0,.2) 15px 28px 25px -18px;
hover： transform: translate3d(0, 2px, 0);
        box-shadow: rgba(0,0,0,.3) 2px 8px 8px -5px;
```

位移**往下** 2px，同時陰影從「大位移大模糊」收成「小位移小模糊但更濃」。
物理隱喻是：紙原本浮在桌面上，手指按下去讓它貼近桌面。

⚠️ 靜止陰影那組數字讀起來很怪 —— `15px 28px 25px -18px`：
大位移 ＋ 大模糊 ＋ **大負擴散**。負 spread 把陰影縮回去，
所以陰影幾乎只出現在元件的**右下緣**，上緣完全沒有。
拿掉負 spread，紙感立刻變成一般的 material 卡片。

### 4. `:active` 關掉 transition

```
.paper-btn:active { border-color: rgba(0,0,0,.2); transition: none; }
```

框線變半透明（模擬筆壓到底時線條被壓淡），而且**沒有過場**。
有過場就變成滑順的 UI 動畫，失去手繪的頓挫感。

### 5. 兩種筆跡，分工明確

| 角色 | 字體 | 為什麼 |
|---|---|---|
| 標題 h1~h6 | **Patrick Hand SC** | Small Caps，筆畫粗、字身寬，撐得住 80px |
| 內文／按鈕／表單 | **Neucha** | 字腔開，20px 長時間讀不吃力 |

> 🔴 不要合併成一支。原站刻意用兩種筆跡 ——
> 標題是「簽字筆寫的大字」、內文是「原子筆寫的小字」，
> 兩者混在同一頁才有真的手寫筆記感。
> 統一成一支會立刻變成「某個手寫字體的展示頁」。

### 6. 標題不加粗、行高 1.15

實測 h1 `80px/92px`、body `20px/23px`，**全部是 1.15**，
而且所有標題 `font-weight: 400`。

- **不加粗**：手寫字體本身就有筆壓，再加粗會糊成一團。層級靠**字級**拉開（80/60/40/30）。
- **行高緊**：手寫字體的字身比一般字體小（上下留白已內建在字身裡），套 1.5 會鬆散得像投影片。

### 7. 🔴 連結底線是「畫」出來的，不是 `text-decoration`

這是整份拆解裡**最容易被漏掉、但影響面最大**的一條 ——
因為連結在頁面上出現的次數遠多於按鈕。

原站實測 `a` 的規則：

```
text-decoration: none;
background-image:
  linear-gradient(5deg,   transparent 65%, #0B74D5 80%, transparent 90%),
  linear-gradient(165deg, transparent 5%,  #0B74D5 15%, transparent 25%),
  linear-gradient(165deg, transparent 45%, #0B74D5 55%, transparent 65%),
  linear-gradient(15deg,  transparent 25%, #0B74D5 35%, transparent 50%);
background-position: 0 90%;
background-repeat: repeat-x;
background-size: 4px 3px;
```

**四道不同角度的漸層疊在一起**（5° / 165° / 165° / 15°），
每一道的停駐點也不同，疊起來就是一條「上下抖動、粗細不均」的手畫線。
平鋪單位只有 `4px 3px`，所以每 4px 重複一次抖動 ——
肉眼看到的是連續但不規則的筆跡。

> ⚠️ 換成 `text-decoration: underline` 或 `border-bottom` 會得到一條**完美的直線**。
> 那是這套風格最容易露餡的地方：按鈕的歪邊做得再好，
> 只要內文裡每個連結都是直線，整頁就會「一半手繪一半機器」。

### 8. 斜紋進度條是「色鉛筆塗滿」

`.progress .bar.striped` 用 `repeating-linear-gradient(45deg, …0.25rem…)`，
六個語意色各一組。

> 🔴 它**不會動**（原站沒有任何 animation）。
> 一般進度條的斜紋是流動的光澤，這裡的斜紋是「用色鉛筆來回塗滿一格」的筆觸 ——
> 加上動畫就變回一般的 UI 元件了。

---

## 特徵 CSS

```css
:root {
  --df-primary: #41403E;
  --df-secondary: #0B74D5;
  --df-paper: #FFFFFF;
  --df-paper-edge: #CDCCCB;
  --df-muted-light: #E6E7E9;
  --df-border-width: 2px;

  /* 六組歪邊 —— 這一段就是整套系統的識別度 */
  --df-wobble-1: 255px 15px 225px 15px / 15px 225px 15px 255px;
  --df-wobble-2: 125px 10px 20px 185px / 25px 205px 205px 25px;
  --df-wobble-3: 15px 255px 15px 225px / 225px 15px 255px 15px;
  --df-wobble-4: 15px 25px 155px 25px / 225px 150px 25px 115px;
  --df-wobble-5: 250px 25px 15px 20px / 15px 80px 105px 115px;
  --df-wobble-6: 28px 100px 20px 15px / 125px 30px 205px 225px;
  --df-wobble: var(--df-wobble-1);

  --df-shadow: rgba(0, 0, 0, 0.2) 15px 28px 25px -18px;
  --df-shadow-press: rgba(0, 0, 0, 0.3) 2px 8px 8px -5px;
  --df-shadow-sheet: rgba(0, 0, 0, 0.2) -1px 5px 35px -9px;
  --df-transition: all 235ms ease-in-out;
}

/* 按鈕：2px 墨框 + 歪邊 + 浮起的紙影 */
.btn, [data-comp="button"] {
  color: var(--df-primary);
  background-color: var(--df-paper);
  border: var(--df-border-width) solid var(--df-primary);
  border-radius: var(--df-wobble);
  box-shadow: var(--df-shadow);
  transition: var(--df-transition);
  padding: 16px;
  font-size: 1rem;
  cursor: pointer;
}
.btn:hover, [data-comp="button"]:hover {
  transform: translate3d(0, 2px, 0);
  box-shadow: var(--df-shadow-press);
}
.btn:active, [data-comp="button"]:active {
  border-color: rgba(0, 0, 0, 0.2);
  transition: none;
}

/* 語意按鈕：一律「-light 底 + -text 字 + 主階框」三件套 */
.gds-button, [data-comp="button-primary"] {
  color: #085AA5;
  background-color: #D8EBFD;
  border: var(--df-border-width) solid var(--df-secondary);
  border-radius: var(--df-wobble);
  box-shadow: var(--df-shadow);
  transition: var(--df-transition);
  padding: 16px;
  font-size: 1rem;
}

/* 卡片：框線比按鈕淡，因為它是容器不是動作 */
.card, [data-comp="card"] {
  background-color: var(--df-paper);
  border: var(--df-border-width) solid var(--df-muted-light);
  border-radius: var(--df-wobble);
  box-shadow: var(--df-shadow);
  transition: var(--df-transition);
  padding: 20px;
}
.card:hover, [data-comp="card"]:hover {
  transform: translate3d(0, 2px, 0);
  box-shadow: var(--df-shadow-press);
}

/* 🔴 紙：直角、1px 淡框、大範圍柔影 —— 刻意不套歪邊。
   紙的邊是裁出來的直邊，歪的是畫在紙上的東西。
   ⚠️ 紙紋是替代品：原站用外部圖檔 img/geometry2.png，
      bundle 不打包來源站資產，改用兩道 alpha .02 的斜向漸層交叉出纖維感。 */
.panel, [data-comp="panel"] {
  background-color: var(--df-paper);
  background-image:
    repeating-linear-gradient(45deg,  rgba(0,0,0,.02) 0 1px, transparent 1px 6px),
    repeating-linear-gradient(-45deg, rgba(0,0,0,.02) 0 1px, transparent 1px 7px);
  border: 1px solid var(--df-paper-edge);
  border-radius: 0;
  box-shadow: var(--df-shadow-sheet);
  padding: 32px;
}

/* 🔴 連結底線是畫出來的：四道不同角度的漸層疊起來，
   4px 平鋪一次抖動。換成 text-decoration 會得到完美直線。 */
a, .link, [data-comp="link"] {
  color: var(--df-secondary);
  text-decoration: none;
  background-image:
    linear-gradient(5deg,   transparent 65%, var(--df-secondary) 80%, transparent 90%),
    linear-gradient(165deg, transparent 5%,  var(--df-secondary) 15%, transparent 25%),
    linear-gradient(165deg, transparent 45%, var(--df-secondary) 55%, transparent 65%),
    linear-gradient(15deg,  transparent 25%, var(--df-secondary) 35%, transparent 50%);
  background-position: 0 90%;
  background-repeat: repeat-x;
  background-size: 4px 3px;
}

/* 斜紋進度條：色鉛筆塗滿的筆觸，刻意不加 animation */
.progress-bar-striped {
  background: repeating-linear-gradient(45deg,
    #CDCCCB, #CDCCCB 0.25rem, #B4B3B0 0.25rem, #B4B3B0 0.5rem);
  border-radius: var(--df-wobble-5);
  border: var(--df-border-width) solid var(--df-primary);
}

/* 表單：透明底、墨框、歪邊；focus 換成藍框 */
.input, [data-comp="input"] {
  color: var(--df-primary);
  background: transparent;
  border: var(--df-border-width) solid var(--df-primary);
  border-radius: var(--df-wobble);
  padding: 8px;
  font-size: 1rem;
  outline: none;
  transition: var(--df-transition);
}
.input:focus, [data-comp="input"]:focus {
  border-color: var(--df-secondary);
}

/* 標籤 */
.figure, [data-comp="tag"] {
  color: #6C757D;
  background-color: var(--df-muted-light);
  border: var(--df-border-width) solid #868E96;
  border-radius: var(--df-wobble-1);
  padding: 4px;
  font-size: 75%;
  font-weight: 700;
}

/* 提示框 */
.dialogue, [data-comp="dialogue"] {
  color: #272625;
  background-color: #F2F2F2;
  border: var(--df-border-width) solid var(--df-primary);
  border-radius: var(--df-wobble-3);
  padding: 16px;
}

/* 🔴 讓一組同類元件自動輪替歪邊 —— 相鄰元件不會歪成同一個樣子 */
.hand-drawn > :nth-child(6n+1) { border-radius: var(--df-wobble-1); }
.hand-drawn > :nth-child(6n+2) { border-radius: var(--df-wobble-2); }
.hand-drawn > :nth-child(6n+3) { border-radius: var(--df-wobble-3); }
.hand-drawn > :nth-child(6n+4) { border-radius: var(--df-wobble-4); }
.hand-drawn > :nth-child(6n+5) { border-radius: var(--df-wobble-5); }
.hand-drawn > :nth-child(6n+6) { border-radius: var(--df-wobble-6); }
```

### 會立刻讓它不像的做法

```css
/* ✗ 用單一 border-radius 值 —— 四個角一樣就不是手畫的 */
.btn-wrong-1 { border-radius: 24px; }

/* ✗ 水平半徑等於垂直半徑 —— 得到規則的圓角，沒有「帶過去」的弧 */
.btn-wrong-2 { border-radius: 255px 15px 225px 15px / 255px 15px 225px 15px; }

/* ✗ hover 往上浮 —— 方向錯了，紙應該被按進桌面 */
.btn-wrong-3:hover { transform: translateY(-3px); box-shadow: 0 12px 24px rgba(0,0,0,.25); }

/* ✗ 拿掉負 spread —— 陰影會在四周暈開，變成一般 material 卡片 */
.btn-wrong-4 { box-shadow: rgba(0,0,0,.2) 15px 28px 25px 0; }

/* ✗ 標題加粗 —— 手寫字體再加粗會糊成一團 */
.h1-wrong { font-weight: 700; }

/* ✗ 飽和底配白字 —— 實測原站沒有任何一顆這樣做，
      而且 warning #DDCD45 配白字對比只有 1.6 */
.btn-wrong-5 { background-color: #DDCD45; color: #FFFFFF; }

/* ✗ 小元件用大半徑 —— 255px 套在 1rem 方塊上會被縮放成接近正圓，
      四角差異全被抹平，歪邊消失 */
.checkbox-wrong { width: 1rem; height: 1rem; border-radius: 255px 15px 225px 15px / 15px 225px 15px 255px; }
```

---

## 版面（來自 probe-pages）

`captures/papercss/page-patterns.json` 掃了 `/`、`/docs`、`/about` 三頁，
三頁**版面完全一致**：

- 容器 `max-width: 960px`
- 兩欄 via flex，寬度 `[960, 480]`
- 沒有 `header` / `nav` / `footer` 語意標籤（原站用 `div` 手寫）
- 標題層級一致：h1×1 (80px)、h2×1 (60px)、h3×2 (40px)、h4×4 (30px)
- 內文行寬 `measure: 838px`

> ⚠️ 838px 的行寬對 20px 內文約 **90 個字元**，超出可讀性建議的 45–75。
> 本 bundle 保留原站的 960px 容器，但範例頁把長文段落收窄到 46ch。
> 這是刻意的偏離，不是拆解失誤。

## 斷點（來自 probe-responsive）

`captures/papercss/responsive.json`：宣告了 480/768/992/1200 四個 `min-width`
與 480/768/992 三個 `max-width`，但**實際造成版面變化的只有一個**：

| 斷點 | 變化 |
|---|---|
| **992px** | `.row` 一行欄數 1 → 3 |

390 / 768 / 1440 三個寬度實測 `overflowPct: 0`，沒有橫向溢出。

> 手繪風的站通常內容單純，一個斷點就夠。
> 宣告了七組 media query 但只有一組有效 —— 這是框架為了「提供工具類」而留的，
> 不是版面真的需要那麼多層。

## 主題（來自 probe-theme）

`dualTheme: false`。實測 `prefersColorScheme: false`、
沒有任何 theme class / data 屬性 / localStorage key。

> 🔴 **本 bundle 沒有深色模式，這是照實還原，不是缺漏。**
> 手繪風的核心隱喻是「墨畫在紙上」——
> 深色底等於「紙是黑的」，整個隱喻不成立。
> 硬做深色模式會需要重新定義墨色與紙色的關係，那是另一套設計，不是這一套的變體。

## 互動（來自 probe-interactive）

`found: []`，note 寫明：**全頁掃描找不到任何互動觸發器**
（無 aria 標記、無下拉／手風琴類 class）。

> 這是有效結果，不是失敗（G-9）。
> 原站首頁是一頁式文件，所有內容直接攤開，本來就沒有需要點開的東西。
> 因此本 bundle 的 `Collapsible` 元件**不是從互動觀察來的**，
> 而是照 `styles.css` 裡 `.collapsible` 的規則還原
> （`max-height: 0` → 展開、1px 底線、235ms 過場）。

---

## 拆解時處理掉的 warning

`systems/papercss/draft.json` 只有一條 warning：

| warning | 處理 |
|---|---|
| 沒抓到卡片樣本（0 個 < 3） | **已查明並非資料污染**：原站首頁的 markup 確實沒有用到 `.card`，但 `styles.css` **完整定義了** `.card` / `.card-header` / `.card-body` / `.card-footer` / `.card-title` 等 8 個規則。本 bundle 的卡片元件依這些 CSS 規則還原，不是憑空設計。 |

按鈕樣本 6 個（≥5，通過 G-7 門檻），
且抽到的 `cls` 全部是第一方的 `paper-btn` —— 沒有任何 mkto / onetrust /
truste / intercom / geo- 之類的第三方名稱（已 grep 全 `page.html` 確認為 0 筆）。

`viewport.png` 目視確認：沒有 modal、沒有 cookie 遮罩、沒有聊天機器人。
