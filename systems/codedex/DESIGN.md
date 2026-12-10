---
version: alpha
name: Pixel Quest
description: 像素字只給標題，內文交給無襯線：遊戲感與可讀性並存的深底介面。
colors:
  primary: "#157DD0"
  secondary: "#FACC15"
  tertiary: "#CA8A04"
  neutral: "#475569"
  background: "#020617"
  surface: "#1E293B"
  text: "#FFFFFF"
  textMuted: "#CBD5E1"
  border: "#334155"
  onPrimary: "#020617"
typography:
  fontFamilies:
    display: "'Press Start 2P', 'Courier New', monospace"
    body: "Mulish, -apple-system, 'Segoe UI', sans-serif"
    ui: "Mulish, -apple-system, 'Segoe UI', sans-serif"
  scale:
    display: { size: "40px", lineHeight: "1.4", weight: 400 }
    h1: { size: "32px", lineHeight: "1.4", weight: 700 }
    h2: { size: "24px", lineHeight: "1.4", weight: 700 }
    h3: { size: "18px", lineHeight: "1.5", weight: 500 }
    body: { size: "16px", lineHeight: "1.5", weight: 600 }
    small: { size: "14px", lineHeight: "1.5", weight: 400 }
    body-xs: { size: "12px", lineHeight: "1.4", weight: 700 }
spacing:
  base: 4
  scale: [4, 8, 12, 16, 24, 32, 48, 64, 96]
rounded:
  none: "0px"
  sm: "4px"
  md: "8px"
  lg: "8px"
  full: "9999px"
---

# Pixel Quest

拆解自 [codedex.io](https://api.example.com/)。

## 這套系統在做什麼

**它解決了像素風網站最常見的失敗：字看不清楚。**

多數像素風網站把 8-bit 字體用在所有地方，結果內文完全不能讀——
`Press Start 2P` 這類字體在 16px 以下會糊成一團，而且沒有小寫的視覺差異。

這套系統的做法是**兩套字分工**：

| 用途 | 字體 | 為什麼 |
|---|---|---|
| 大標、CTA、章節標題 | **Press Start 2P** | 建立遊戲感，只出現在「一眼看過去」的地方 |
| 內文、卡片說明、導覽 | **Mulish** | 圓潤無襯線，長時間閱讀不累 |

⚠ **這是整套系統最重要的決定。** 抄它的配色很容易，
抄錯字體分工就會做出一個「看起來很酷但沒人想讀」的網站。

### 跟 SFC Console 的差別

Library 裡已有一份 retro-game（SFC Console），兩者路線完全不同：

| | SFC Console | Pixel Quest |
|---|---|---|
| 隱喻 | **主機介面**（整幅畫面切換） | **網頁應用**（正常捲動） |
| 字體 | 全站像素字 | **只有標題是像素字** |
| 底色 | 深紫 `#16102B` | 深藍黑 `#020617` |
| 邊框 | 三層 inset 立體邊 | 1px 細框 + 硬影 |
| 動效 | `steps()` 格數學問 | **發光呼吸 + 背景捲動** |
| 適用 | 遊戲、作品集、玩票專案 | **正經產品**（教學平台、SaaS） |

**要做真的能用的產品，選這份。**

---

## 語氣與文案原則

- **用遊戲詞彙但不裝可愛**：「Start Your Coding Adventure」可以，
  「勇者啊，快來冒險吧！」不行
- **難度標籤用單字**：`BEGINNER` / `INTERMEDIATE`，全大寫小字
- **標題可以長，但要能斷行**——像素字很寬，一行放不了幾個字，
  設計時就要假設它會折成兩三行
- **中文警告**：`Press Start 2P` 沒有中文字符。
  中文標題會 fallback 成系統字，遊戲感消失。見下方「中文情境」
- **分寸拿捏**：外框可以很遊戲，內容必須很清楚。
  使用者是來學東西的，不是來玩的

---

## 視覺基礎

### 色彩：深藍黑 + 電光藍

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#020617` | 頁面底，**深藍黑不是純黑** |
| `--color-surface` | `#1E293B` | 卡片、面板 |
| `--color-primary` | `#157DD0` | 大面積底、hero 天空（背景統計全站第一）|
| `--color-primary-bright` | `#14ADFF` | **CTA 按鈕的亮面**（實測 5 顆中 2 顆）|
| `--color-primary-deep` | `#0065AB` | 按鈕暗面（實測 `.after` 層）|
| `--color-link` | `#007BFF` | 連結（實測文字色第三名，23 筆）|
| `--color-gold` | `#FACC15` | 註冊鈕亮面、金幣、獎勵 |
| `--color-gold-deep` | `#CA8A04` | 金色按鈕的暗面（實測 `.after` 層）|
| `--color-gold-edge` | `#A16207` | 金色按鈕的點陣描邊（實測）|
| `--color-ink` | `#FFFFFF` | 主要文字 |
| `--color-ink-muted` | `#CBD5E1` | 說明文字 |
| `--color-border` | `#334155` | 卡片描邊 |

⚠ **底色是 `#020617`（藍調近黑）不是 `#000000`。**
純黑配上明亮的像素插畫會顯得刺眼，藍調讓整體像「夜空」而不是「關機的螢幕」。

⚠ **兩個藍各有位置**（2026-08-29 依 5 顆實測按鈕更正）。
初版寫「`#14ADFF` 只用在 hover，是狀態色不是主色」—— **值沒錯，指的對象錯了**：

| | 用在哪 | 證據 |
|---|---|---|
| `#157DD0` | 大面積底、hero 天空 | 背景色統計 weight 1008000，全站第一 |
| `#14ADFF` | **CTA 按鈕的亮面** | Explore All Courses、Start Learning for Free 實測 |
| `#007BFF` | 連結文字 | 文字色統計 23 筆；`--swiper-theme-color` 同色 |

當時擷取器抓到 **0 個按鈕**（像素風按鈕用三層 span，外殼永遠透明），
只能從背景色統計反推 —— 這是 KNOWN-ISSUES 的「第二種根因」。

⚠ **黃色只用在最高優先的行動上**（註冊、獲得獎勵）。
它在深底上的存在感遠強於藍色，濫用會失去指引效果。

### 字體

| 角色 | 字體 | 授權 | 用在哪 |
|---|---|---|---|
| display | **Press Start 2P** | OFL | 大標、章節標題、CTA 文字 |
| body | **Mulish** | OFL | 其餘全部 |

原站另有自製的 `PixelGridM` / `PixelGridS`（無公開授權），
用途與 Press Start 2P 重疊，這裡統一用後者。

**像素字的三個必要設定**：

```css
.pq-display {
  font-family: 'Press Start 2P', monospace;
  font-weight: 400;              /* ⚠ 絕不加粗，會糊掉 */
  line-height: 1.4;              /* 像素字要更鬆，1.2 會擠 */
  letter-spacing: 0;             /* 本身已經很寬，不要再加 */
  -webkit-font-smoothing: none;  /* ⚠ 關閉抗鋸齒，保留硬邊 */
}
```

⚠ **`-webkit-font-smoothing: none` 是關鍵。** 沒關掉抗鋸齒，
像素字的邊緣會被瀏覽器磨圓，看起來像壞掉的字型而不是像素風。

### 中文情境

`Press Start 2P` 沒有中文字符。三種處理方式：

1. **標題保留英文**（原站做法）——中文放在內文，用 Mulish + 思源黑體
2. **改用中文點陣字**——`Cubic 11`（OFL，繁中像素字），
   Library 的 `sfc-console` bundle 已內嵌，可直接取用
3. **中文標題不用像素字**——改用粗黑體，靠色彩與邊框維持風格

⚠ 不要讓 `Press Start 2P` 直接 fallback，那會變成系統預設字，
中英標題並列時會非常突兀。

### 圓角：0 / 4 / 8，加 pill

```
0     像素風元件（按鈕外框、標籤）
4     卡片
8     圖片、大區塊
pill  篩選籤、難度徽章
```

⚠ **像素風元件用 0，一般 UI 元件用 4-8。**
這跟字體分工是同一個邏輯：**遊戲感給外框，可用性給內容**。

### 間距：基數 4

```
4 / 8 / 12 / 16 / 24 / 32 / 48 / 64 / 96
```

基數 4 而非 8，因為像素字的字級跳動大，需要更細的調節。

---

## 特徵 CSS

### 按鈕：三層疊出的像素立體鍵

⚠ **2026-08-29 依 5 顆實測按鈕重寫。初版的 `box-shadow` 落影版本是猜的。**

原站的真正做法是**三層 span**：

```
<button>                     ← 外殼永遠 transparent、無邊框
  <span class="before">        ← 亮面，height calc(100% - 4px)，top 0
  <span class="btn-content">   ← 文字，z-index 2，text-shadow 0 2px 0
  <span class="after">         ← 暗面，height calc(100% - 6px)，top 6px
```

外殼透明正是舊擷取器抓到 0 個按鈕的原因。
`box-shadow` 畫不出點陣缺角的硬邊階梯，所以像素風一律用疊層。

**5 顆按鈕的實測值（全部一致）**：

| 項目 | 值 |
|---|---|
| `boxShadow` | **`none`** —— 全站 `shadows` 統計是空陣列 |
| `borderRadius` | `0px`（5/5）|
| padding | 外殼 `8px 16px 12px`／亮面層 `10px 16px` |
| fontSize / weight | `16px` / `400` |
| letterSpacing | `0.48px` |
| transition | `transform .1s, background .1s`（初版寫 `.08s`，錯）|
| size | 50px 高（Sign up 為 42px 小尺寸）|

```css
/* 點陣缺角：四角各兩階（4px→2px→0），不是 45 度斜邊。
   點陣繪圖沒有斜線 —— 原站 clip-path 有 21 個點。 */
:root {
  --pq-pixel-corner: polygon(
    4px 0, 4px 2px, 2px 2px, 2px 4px, 0 4px,
    0 calc(100% - 4px), 2px calc(100% - 4px), 2px calc(100% - 2px),
    4px calc(100% - 2px), 4px 100%,
    calc(100% - 4px) 100%, calc(100% - 4px) calc(100% - 2px),
    calc(100% - 2px) calc(100% - 2px), calc(100% - 2px) calc(100% - 4px),
    100% calc(100% - 4px), 100% 4px,
    calc(100% - 2px) 4px, calc(100% - 2px) 2px,
    calc(100% - 4px) 2px, calc(100% - 4px) 0
  );
}

.pq-btn, [data-comp="button"] {
  --pq-btn-face:   var(--color-primary-bright);   /* #14ADFF 實測 */
  --pq-btn-active: #0080D4;                       /* 實測 :active */
  --pq-btn-deep:   var(--color-primary-deep);     /* #0065AB 實測 */

  position: relative;
  display: inline-flex;
  align-items: center; justify-content: center;
  box-sizing: border-box;
  height: 50px;
  padding: 8px 16px 12px;
  border: 0;
  border-radius: 0;
  color: #020617;
  font-family: 'Press Start 2P', monospace;
  font-size: 14px;
  font-weight: 400;
  letter-spacing: 0.48px;
  text-shadow: 0 2px 0 var(--pq-btn-active);   /* 文字自己也有厚度 */
  cursor: pointer;

  /* 亮面 + 底部 4px 暗面條，共用同一個 clip-path */
  background-color: var(--pq-btn-face);
  background-image: linear-gradient(var(--pq-btn-deep), var(--pq-btn-deep));
  background-repeat: no-repeat;
  background-position: 0 100%;
  background-size: 100% 4px;
  clip-path: var(--pq-pixel-corner);
  transition: transform .1s ease, background-color .1s ease, background-size .1s ease;
}

.pq-btn:hover { background-color: #2CBAFF; }     /* 實測 */

/* 按下去：整顆沉 4px、厚度收掉、文字投影一起消失 */
.pq-btn:active {
  transform: translateY(4px);
  background-color: var(--pq-btn-active);
  background-size: 100% 0;
  text-shadow: none;
}

/* 金色版：實測「Sign up」「Join Club now」*/
.pq-btn--gold {
  --pq-btn-face:   var(--color-gold);        /* #FACC15 */
  --pq-btn-hover:  #FDE047;                  /* 實測 */
  --pq-btn-active: #EAB308;                  /* 實測 */
  --pq-btn-deep:   var(--color-gold-deep);   /* #CA8A04 */
  color: #1A1204;
}

/* 深色版：實測「Read Alan's story」。
   ⚠ 不是透明描邊 —— 亮面是頁面底色 #020617，暗面是石板灰 #475569。 */
.pq-btn--ghost {
  --pq-btn-face:   #020617;
  --pq-btn-active: #334155;
  --pq-btn-deep:   #475569;
  color: var(--color-ink);
}
```

⚠ **`--color-on-primary` 的取捨**：原站是 `color: #FFFFFF` 配 `#14ADFF`，
對比只有 **2.19**（靠 `text-shadow` 撐，不算數）。
上面改用深墨字 `#020617`（對比 8.90）——
**底色照原站，文字色刻意不照，理由寫在這裡**。

### 按鈕：NES.css 的按壓體系（原站的第二套）

原站載入了 NES.css。DOM 裡實際使用中的是 `.nes-icon` / `.nes-pointer`，
`.nes-btn` 的規則在 stylesheet 完整存在但首頁沒有元素套用
（`grep page.html 'nes-btn'` = 0 筆）。

⚠ 它跟三層 span 是**兩套不同的立體做法**，不要混用。
下列 inset 值是像素風按壓感的核心，逐字取自原站：

```css
.pq-nes-btn {
  position: relative;
  display: inline-block;
  padding: 6px 8px;
  margin: 4px;
  border: 4px solid transparent;
  border-radius: 0;
  background-color: #FFFFFF;
  color: #212529;
  font-family: 'Press Start 2P', monospace;
  user-select: none;
  cursor: pointer;
}
/* 靜止：右下內縮 4px 的暗階 */
.pq-nes-btn::after {
  content: ""; position: absolute; inset: -4px;
  box-shadow: inset -4px -4px #ADAFBC;
}
/* hover：階梯加深到 6px（看起來凸得更高）*/
.pq-nes-btn:hover { background-color: #E7E7E7; }
.pq-nes-btn:hover::after { box-shadow: inset -6px -6px #ADAFBC; }

/* ⚠ focus 不是描邊 outline，是 6px 的實心光暈 —— 原站把 outline 設成 0 */
.pq-nes-btn:focus { outline: 0; box-shadow: 0 0 0 6px rgba(173,175,188,.3); }

/* active：階梯**翻到左上** —— 這一步就是「被按進去」的視覺來源 */
.pq-nes-btn:active:not(.is-disabled)::after { box-shadow: inset 4px 4px #ADAFBC; }

.pq-nes-btn.is-disabled {
  background-color: #D3D3D3; opacity: .6; cursor: not-allowed;
}
.pq-nes-btn.is-disabled::after { box-shadow: inset -4px -4px #ADAFBC; }

/* primary（原站 .nes-btn.is-primary）
   ⚠ 原站是白字配 #209CEE，對比 2.98 不到 AA —— 那是 NES.css 上游的問題。
      這裡保留底色，文字改深墨（8.32）。 */
.pq-nes-btn--primary {
  background-color: #209CEE;
  color: #212529;
}
.pq-nes-btn--primary::after { box-shadow: inset -4px -4px #006BB3; }
.pq-nes-btn--primary:hover  { background-color: #108CE0; }
.pq-nes-btn--primary:hover::after  { box-shadow: inset -6px -6px #006BB3; }
.pq-nes-btn--primary:focus  { box-shadow: 0 0 0 6px rgba(0,107,179,.3); }
.pq-nes-btn--primary:active:not(.is-disabled)::after { box-shadow: inset 4px 4px #006BB3; }
```

### 卡片：縮圖在上，說明在下

⚠ **2026-08-29 依 10 個實測卡片校對。初版的「1px 描邊 + 4px 圓角」是猜的。**

| 實測項 | 值 |
|---|---|
| `backgroundColor` | `#1E293B`（bottom-card）／`#020617`（top-card）|
| `borderRadius` | **`0px`，10/10 全部** |
| `boxShadow` | **`none`**，10/10 |
| border-width | `0px`（borderColor 有值但寬度是 0）|
| padding | `0px`（內距在 `__body` 上）|
| size | 368×310（bottom）／368×305（top）|

→ 卡片是**兩張錯位的實色矩形**疊出深度，跟按鈕的疊層是同一個手法。
全站圓角統計：`0px` 595 個、`4px` 只有 7 個 —— **像素風的圓角就是沒有圓角**。

```css
.pq-card, [data-comp="card"] {
  position: relative;
  background: var(--color-surface);   /* #1E293B 實測 */
  border: 0;
  border-radius: 0;                   /* ⚠ 實測 0px，不是 4px */
  box-shadow: none;                   /* ⚠ 實測 none —— 深度靠疊層不靠陰影 */
  overflow: hidden;
  transition: transform .2s;
}
.pq-card:hover { transform: translateY(-2px); }

/* 疊層變體：實測首頁課程卡的做法 ——
   深色 top-card 蓋在淺一階的 bottom-card 上，露出下緣 5px */
.pq-card--stacked {
  background: var(--color-bg);        /* #020617 實測 */
  box-shadow: 0 5px 0 0 var(--color-surface);
}

/* 描邊版：⚠ 原站沒有，這是為淺色模式補的。
   淺色底上實色疊層看不出深度（兩層都很亮），只能改用描邊。 */
.pq-card--outline { border: 1px solid var(--color-border); }
/* ⚠ 縮圖用 16:9，且必須是像素插畫 ——
   放攝影照片會讓整套系統的一致性瞬間瓦解 */
.pq-card__img {
  width: 100%;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  image-rendering: pixelated;   /* ⚠ 放大時保持硬邊，不要模糊 */
  display: block;
}
.pq-card__body { padding: 16px; }
.pq-card__kicker {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
  color: var(--color-ink-muted);
  margin-bottom: 4px;
}
.pq-card__title {
  font-family: var(--font-body);   /* ⚠ 卡片標題用 Mulish 不用像素字 */
  font-size: 20px;
  font-weight: 700;
  color: var(--color-ink);
  margin: 0 0 8px;
}
```

⚠ **`image-rendering: pixelated` 不能漏。** 少了它，
像素插畫在 Retina 螢幕上會被平滑處理，變成一團模糊的色塊。

### 篩選籤：pill 描邊

```css
.pq-chip {
  display: inline-block;
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  border-radius: 9999px;
  background: transparent;
  color: var(--color-ink);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: border-color .15s, color .15s;
}
.pq-chip[aria-selected="true"] {
  border-color: var(--color-primary);
  color: var(--color-primary);
}
```

### 難度徽章

```css
.pq-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 9999px;
  background: var(--color-surface);
  color: var(--color-ink-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .08em;
  text-transform: uppercase;
}
```

---

## 動效

原站 **13** 組 keyframes（初版寫 12，數錯一個），屬於這套設計的有八組：
blink / wave / glowing / glowing-white / rainbow / spin / oscillate / skyMove。
其餘五組是框架與 styled-components 產物
（react-loading-skeleton、react-spinners-BeatLoader-beat、dWTQVU、hvDblM、kKikvh）。

**transition 實測**：

```
all .2s ease                    55 筆  ← 站內最常見
transform .1s, background .1s    8 筆  ← 按鈕按壓（初版寫 .08s，錯）
transform .2s ease-in-out        8 筆
```

下面是五組主要動畫：

```css
/* 1. 背景橫向捲動 —— hero 的雲層／草地無限捲動
      ⚠ 位移量要等於背景圖的寬度，否則接縫會跳 */
@keyframes pq-sky-move {
  0%   { background-position: 0 center; }
  100% { background-position: 1050px center; }
}
.pq-sky {
  background-repeat: repeat-x;
  animation: pq-sky-move 60s linear infinite;   /* 很慢，60 秒一輪 */
}

/* 2. 發光呼吸 —— 用在提示點、線上狀態、可互動元素 */
@keyframes pq-glow {
  0%, 100% { background-color: #209CEE; box-shadow: 0 0 5px #209CEE; }
  50%      { background-color: #057AC7; box-shadow: 0 0 5px #057AC7; }
}
@keyframes pq-glow-white {
  0%, 100% { background-color: rgba(255,255,255,.7); box-shadow: 0 0 5px  rgba(255,255,255,.7); }
  50%      { background-color: #FFFFFF;              box-shadow: 0 0 20px #FFFFFF; }
}
.pq-dot { width: 8px; height: 8px; animation: pq-glow 2s ease-in-out infinite; }

/* 3. 上下漂浮 —— 只有 10px，用在可拾取的物件、提示箭頭 */
@keyframes pq-oscillate {
  0%   { transform: translateY(5px); }
  100% { transform: translateY(-5px); }
}
.pq-float { animation: pq-oscillate 1.6s ease-in-out infinite alternate; }

/* 4. 游標閃爍 */
@keyframes pq-blink { 0%, 100% { opacity: 1; } 50% { opacity: 0; } }
.pq-caret { animation: pq-blink 1s step-end infinite; }

/* 5. 彩虹漸層流動 —— 用在特殊獎勵、限定徽章 */
@keyframes pq-rainbow {
  0%, 50%, 100% { background-position: 100% 50%; }
  25%           { background-position: 0%   20%; }
  75%           { background-position: 0%   60%; }
}
.pq-rainbow {
  background: linear-gradient(90deg, #FF6B6B, #FFD43B, #51CF66, #14ADFF, #CC5DE8);
  background-size: 300% 300%;
  animation: pq-rainbow 6s ease infinite;
}

@media (prefers-reduced-motion: reduce) {
  .pq-sky, .pq-dot, .pq-float, .pq-caret, .pq-rainbow { animation: none; }
}
```

### ⚠ 一個抄不得的技法：box-shadow 點陣圖

原站有一組 `wave` keyframe，用**幾十個 `box-shadow` 偏移值**
在一個 6px 的元素上畫出像素小人，再逐格改變偏移做出動畫。

```css
/* 手法示意 —— 每個 box-shadow 就是一個像素 */
.sprite {
  width: 6px; height: 6px;
  box-shadow:
    24px  6px currentColor,
    30px 12px currentColor,
    36px 18px #FFDEC4,
    /* ...數十筆... */;
}
```

**手法可以學，那張圖不要抄**——那是他們畫的角色。
自己要用的話，用同樣的方式畫自己的圖案。

⚠ 這個技法的代價很高：一個 sprite 動輒數百行 CSS，
而且改一個像素就要重算所有偏移量。
**只有在「絕對不能用圖片」的情境才值得**（例如 email 樣板）。
一般情況用 SVG 或 PNG + `image-rendering: pixelated` 就好。

---

## Do's and Don'ts

**Do**

- 像素字只給標題與 CTA，內文一律 Mulish
- 像素字關閉抗鋸齒、字重 400、行高 1.4
- 像素圖片一律加 `image-rendering: pixelated`
- 底色用 `#020617`，不要純黑
- 黃色只留給最高優先的行動

**Don't**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✗ 這些會毀掉這套系統 */
font-family: 'Press Start 2P';   /* 用在內文 → 沒人讀得下去 */
font-weight: 700;                /* 像素字加粗 → 糊成一團 */
-webkit-font-smoothing: antialiased;  /* 抗鋸齒 → 邊緣被磨圓 */
letter-spacing: .05em;           /* 像素字本來就寬，再加會散掉 */
background: #000000;             /* 純黑配亮插畫太刺眼 */
border-radius: 16px;             /* 圓角太大，遊戲感消失 */
```

---

## 什麼時候不該用這個風格

- **企業／金融產品**——遊戲感會削弱信賴度
- **純中文介面**——像素字沒有中文，得改用 Cubic 11 或放棄像素標題
- **資訊密集的後台**——這套系統的縮圖與間距吃掉太多空間

它適合：**要讓人願意留下來的學習型產品。**

---

## 已知限制

- `PixelGridM` / `PixelGridS` 是原站自製字型，無公開授權，已用 Press Start 2P 統一
- 原站的像素插畫是美術資產，**不在拆解範圍**——bundle 用色塊佔位
- 原站用 `aos` 做捲動進場，拆解器只抓得到終點樣式
- 首屏底色偵測抓到 hero 天空 `#157DD0`，真正的頁面底是 `#020617`（依權重與截圖判定）

---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **1024px**
  - 一行欄數 2 → 3 (div.course-list)

一行欄數：390px = 3　768px = 3　1440px = 3
