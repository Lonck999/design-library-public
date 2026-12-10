---
version: alpha
name: Oat Punk
description: 手繪粗體字配方格紙：全站零圓角、硬邊落影、米白底。
colors:
  primary: "#000000"
  secondary: "#FBCCCC"
  tertiary: "#FDCF85"
  neutral: "#C6C6C6"
  background: "#FFFEF6"
  surface: "#FFFFFF"
  text: "#000000"
  textMuted: "#4A4A4A"
  border: "#000000"
  onPrimary: "#FFFEF6"
typography:
  fontFamilies:
    display: "'Archivo Black', 'Arial Black', Impact, sans-serif"
    body: "'Archivo', 'Helvetica Neue', Arial, sans-serif"
    ui: "'Archivo', 'Helvetica Neue', Arial, sans-serif"
  scale:
    display: { size: "48px", lineHeight: "1", weight: 400 }
    h1: { size: "30px", lineHeight: "1", weight: 400 }
    h2: { size: "24px", lineHeight: "1.1", weight: 400 }
    h3: { size: "20px", lineHeight: "1.2", weight: 400 }
    body: { size: "16px", lineHeight: "1.4", weight: 400 }
    small: { size: "14px", lineHeight: "1.4", weight: 400 }
    body-xs: { size: "12px", lineHeight: "1.3", weight: 400 }
spacing:
  base: 8
  scale: [6, 8, 12, 16, 24, 32, 48, 64, 96]
rounded:
  none: "0px"
  sm: "0px"
  md: "0px"
  lg: "0px"
  full: "9999px"
---

# Oat Punk

拆解自 [oatly.com](https://api.example.com)。

## 這套系統在做什麼

**它把「包裝盒上的手寫字」搬到網頁上，而且拒絕任何柔化。**

一般食品品牌網站走溫暖路線：圓角、柔和陰影、大圖、留白。
這套系統反過來——**全站圓角 0、陰影是硬邊黑塊、背景是方格紙**，
看起來像有人拿麥克筆在筆記本上直接寫。

| 一般食品品牌站 | Oat Punk |
|---|---|
| 圓角 8-16px | **全部 0** |
| 柔和陰影 `0 4px 12px rgba(0,0,0,.1)` | **硬邊 `2px 2px 0 0 #000`** |
| 純白或漸層底 | **米白 `#FFFEF6` + 方格紙 SVG** |
| 主色鋪滿 | **黑白為主，粉/橘只點綴** |
| 字重 700 做強調 | **字重永遠 400**，靠字體本身的粗 |

⚠ **這裡的「手繪感」不來自 CSS，來自兩個地方**：

1. **字體本身**（Margo Pro，商業授權）
2. **SVG 邊界形狀**（波浪線、鋸齒邊）

CSS 只負責「不要把它變得太乾淨」——零圓角、硬陰影、不用漸層。

---

## 語氣與文案原則

Oatly 的文案是它品牌的一半，這套系統的語氣規則比視覺還嚴格：

- **自嘲、不推銷。** 不寫「最好的燕麥奶」，寫「我們也不知道為什麼你會讀到這裡」
- **句子可以不完整。** 破折號、括號、突然轉折都可以
- **標籤用全大寫**：`PRODUCTS`、`SUSTAINABILITY`——像商品標籤而非導覽
- **不要用驚嘆號堆熱情**，那會變成一般的行銷網站
- **分寸拿捏**：可以很吵、不能很假。所有玩笑都建立在「產品資訊講得清楚」之上

---

## 視覺基礎

### 色彩：黑白為主，粉橘只點綴

| token | 值 | 用途 |
|---|---|---|
| `--color-bg` | `#FFFEF6` | **米白**，不是純白（帶一點黃，像紙） |
| `--color-surface` | `#FFFFFF` | 卡片、彈出層 |
| `--color-ink` | `#000000` | 全部文字與邊框（對比 21） |
| `--color-pink` | `#FBCCCC` | 標籤、區塊底 |
| `--color-peach` | `#FDCF85` | 標籤、區塊底 |
| `--color-grey` | `#C6C6C6` | 停用狀態 |

⚠ **粉色與橘色只用在小面積色塊**（標籤、卡片底）。
拿它們當頁面主色會變成兒童網站——這套系統的骨架是黑白。

⚠ **底色是 `#FFFEF6` 不是 `#FFFFFF`。** 差別只有一點點黃，
但那一點點是「紙」和「螢幕」的差別。

### 方格紙背景

原站的頁面底是一張 SVG 方格紙。純 CSS 可以重現：

```css
body {
  background-color: #FFFEF6;
  background-image:
    linear-gradient(#00000012 1px, transparent 1px),
    linear-gradient(90deg, #00000012 1px, transparent 1px);
  background-size: 24px 24px;
}
```

⚠ 線的透明度只有 `12/255 ≈ 4.7%`——**要淡到幾乎看不見**。
一旦加深就變成試算表。

### 字體

原站用 **Margo Pro**（商業授權，無法散布）。替代方案：

| 原站 | 替代 | 為什麼 |
|---|---|---|
| Margo Pro Bold | **Archivo Black** | 同樣的超粗無襯線、字腔緊、有手感 |
| Margo Pro Regular | **Archivo** | 同家族，字重銜接自然 |

兩者都是 OFL 授權。

⚠ **字重永遠 400。** Archivo Black 本身就已經很粗，
再加 `font-weight: 700` 會被瀏覽器合成成模糊的假粗體。

### 圓角：全部 0

```
0     卡片、按鈕、輸入框、圖片、標籤
pill  只有極少數的狀態徽章
```

**沒有 2px、沒有 4px。** 硬邊是這套系統的骨架。

### 陰影：硬邊黑塊

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* ✓ 對：像貼紙疊在紙上 */
box-shadow: 2px 2px 0 0 #000000;

/* ✗ 錯：柔和陰影會讓它變成一般網站 */
box-shadow: 0 4px 12px rgba(0,0,0,.1);
```

**沒有 blur、沒有透明度、沒有位移以外的變化。**

另一種是**內描邊**——用 `inset` 陰影而不是 `border`，
好處是不佔版面空間（`border` 會撐開盒模型，`inset` 不會）：

```css
/* 輸入框、被選中的卡片：用 inset 當內框 */
.op-input, [data-comp="input"] {
  box-shadow: inset 0 0 0 1px #000000;
  border: 0;
  border-radius: 0;
  background: #FFFFFF;
  padding: 10px 12px;
}
/* focus 時加粗成 2px，位置不會跳 */
.op-input:focus {
  outline: none;
  box-shadow: inset 0 0 0 2px #000000;
}

/* 選中狀態：外硬影 + 內描邊同時用 */
.op-card--selected, [data-comp="panel"] {
  box-shadow: inset 0 0 0 1px #000000, 2px 2px 0 0 #000000;
}
```

⚠ **`border` 和 `inset` 不要混用在同一個元件上**，
兩條 1px 黑線疊在一起會變成 2px，看起來像壞掉。

---

## 特徵 CSS

### 卡片：黑框 + 硬邊落影

```css
.op-card, [data-comp="card"] {
  background: #FFFFFF;
  border: 1px solid #000000;
  border-radius: 0;
  box-shadow: 2px 2px 0 0 #000000;
  padding: 16px;
}
/* hover 時「壓下去」—— 陰影縮短、卡片位移 */
.op-card:hover {
  transform: translate(1px, 1px);
  box-shadow: 1px 1px 0 0 #000000;
}
```

### 按鈕：粗白邊，不是背景色

```css
/* ⚠ 原站導覽的按鈕用 8px 白邊而非背景色 ——
   在方格紙上「挖出」一塊乾淨區域，這是很特別的手法 */
.op-btn--nav {
  border: 8px solid #FFFFFF;
  background: transparent;
  color: #000000;
  border-radius: 0;
  padding: 6px 0;
  text-transform: uppercase;
  font-size: 16px;
}

/* 一般按鈕：白底黑框硬陰影 */
.op-btn, .btn, [data-comp="button"] {
  background: #FFFFFF;
  color: #000000;
  border: 1px solid #000000;
  border-radius: 0;
  box-shadow: 2px 2px 0 0 #000000;
  padding: 12px 16px;
  font-size: 19px;
  font-weight: 400;
  cursor: pointer;
  transition: transform .1s, box-shadow .1s;
}
.op-btn:active {
  transform: translate(2px, 2px);
  box-shadow: 0 0 0 0 #000000;   /* 完全按進去 */
}
```

### 標籤：實心色塊，零圓角

```css
.op-tag {
  display: inline-block;
  background: #FBCCCC;
  color: #000000;
  border: 1px solid #000000;
  border-radius: 0;
  padding: 2px 8px;
  font-size: 12px;
  text-transform: uppercase;
}
.op-tag--peach { background: #FDCF85; }
```

### 🔴 手撕紙波浪邊 —— 這才是原站的手繪感來源

原站的手繪識別度**不在動畫裡，也不在 border-radius 裡**，
而在 `mask-image`（全站 35 條宣告）。這是本系統最容易被漏掉的特徵 CSS。

```css
/* 上下都咬成波浪。三層遮罩：上緣平鋪 + 中段實心 + 下緣平鋪 */
.op-torn, [data-comp="figure"] {
  mask-image: var(--op-torn-edge),
              linear-gradient(0deg, #000, #000),
              var(--op-torn-edge);
  mask-position: center top, center center, center bottom;
  mask-repeat: repeat-x;          /* ⚠ 平鋪，不拉伸 —— 多寬都不變形 */
  mask-size: auto .5rem, 100% calc(100% - .9rem), auto .5rem;
}
/* ⚠ 補回被咬掉的高度，否則元素之間會出現 0.6rem 的縫 */
.op-torn--compensate { margin-top: -.3rem; margin-bottom: -.3rem; }
```

`--op-torn-edge` 是一段可平鋪的波浪 SVG（一個週期 20×8）。
原站用四支獨立的邊框圖（`image-border-top/bottom/left/right.svg`），
本系統改用單一 data-URI，因為**只抄手法不抄美術資產**。

⚠ **`mask` 會把 `box-shadow` 一起裁掉。**
波浪邊與硬邊落影**不能掛在同一個元素上** —— 需要層次時包一層外框。
這是 mask 的規格行為，不是 bug。

### 動效：位移為主，沒有淡入

原站實測 **9 組 keyframes**（2026-08-29 重抓）：

```
VideoPlayer-fadeOut   fadeIn   fadeOut
Counter-maxed-value   BarChart-barBounce   ci-bounce
PageTransition-darken   PageTransition-fillScreen   PageTransition-shrink
```

#### 🔴 更正：squiggle / jagged 不是動畫，是 mask-image

舊版寫「原站 11 組 keyframes……名字叫 squiggle/jagged，但實際只是位移」。

**用新資料複驗後，這個說法有兩處要改：**

1. keyframes 是 **9 組**，不是 11 組。
2. **`slide-in-from-top-squiggle` / `-jagged` 這兩個動畫名根本不存在** ——
   keyframes 清單裡沒有，`styles.css` 與 `page.html` 全文搜尋也是 0 次。

`Squiggle` 這個字在原站 CSS 出現 **16 次，全部在 `mask-image` 規則上**：

```css
/* 原站真正的「手繪邊」機制（captures/oatly/styles.css 實測） */
.frames-module_maskTopAndBottomSquiggle1 {
  mask-image: url("…/image-border-top.svg"),
              linear-gradient(0deg, #fff, #fff),
              url("…/image-border-bottom.svg");
  mask-position: center top, center center, center bottom;
  mask-repeat: repeat-x;          /* ⚠ 關鍵：一小段波浪平鋪，不拉伸 */
  mask-size: auto 0.5rem, 100% calc(100% - 0.9rem), auto 0.5rem;
}
.frames-module_compensateMaskTopAndBottomSquiggle1 {
  margin-top: -0.3rem; margin-bottom: -0.3rem;   /* 補回被咬掉的高度 */
}
```

三層遮罩（上緣平鋪 + 中段實心 + 下緣平鋪），四支邊框 SVG
（`image-border-top/bottom/left/right`），**全站 35 條 `mask-image` 宣告**。

> 🔴 **舊版的結論方向對，但理由建立在一組不存在的動畫名上。**
> 手繪感不只「不在動畫裡」—— 它根本不是動畫的一部分，
> 它是 `mask-image` 的遮罩形狀。
> `bundles/oat-punk/` 已把這個手法實作成 `.op-torn`（自製波浪，不抄原站 SVG）。

#### 真的能照抄的兩組

```css
/* 1. 彈跳 —— 原站 ci-bounce，逐格對得上。
      ⚠ 原站的 0/20/50/80/100% 是空規則，這裡補上 translateY(0)
        讓 fill-mode 行為在各瀏覽器一致。 */
@keyframes op-bounce {
  0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
  40% { transform: translateY(-30px); }
  60% { transform: translateY(-20px); }
}

/* 2. 長條圖呼吸 —— 原站 BarChart-module_barBounce，逐格對得上。
      ⚠ 原站計時是 .4s cubic-bezier(.34,1.56,.64,1) .2s **1 次**，
        不是 infinite —— 它是「長條長出來之後彈一下」的收尾。 */
@keyframes op-bar-bounce {
  0%   { transform: scaleY(1); }
  40%  { transform: scaleY(1.03); }
  70%  { transform: scaleY(0.97); }
  100% { transform: scaleY(1); }
}

/* 3. 換頁：色塊填滿螢幕再收起（原站 PageTransition_*） */
@keyframes op-fill-screen {
  100% { width: 100vw; height: 100vh; top: 0; left: 0; }
}
@keyframes op-shrink {
  0%   { transform: scale(1); }
  100% { transform: scaleY(0); }
}
```

⚠ `op-slide-in-squiggle` / `-jagged` **是 bundle 自己設計的位移進場**，
名字沿用舊版識別，**不代表原站有同名動畫**。

#### 原站的 transition 節奏

```
translate | 0.3s | ease         ×3
color     | 0.4s | ease-in-out  ×1
```

原站 CSS 變數：`--transition-duration: 0.3s`、
`--transition-timing-function: ease-in-out`。

⚠ **這套系統幾乎不用 `opacity` 淡入。** 東西是「滑進來」「彈進來」「蓋過來」的，
不是「浮現」——淡入太溫柔，不符合這個調性。

---

## Do's and Don'ts

**Do**

- 圓角維持 0
- 陰影用 `2px 2px 0 0 #000`，沒有 blur
- 底色用 `#FFFEF6`，方格線透明度 5% 以下
- 字重永遠 400
- 粉橘只用在小面積

**Don't**

```text
/* ✗ 這些會讓它變成一般食品品牌站 */
border-radius: 8px;                    /* 一有圓角就軟掉 */
box-shadow: 0 4px 12px rgba(0,0,0,.1); /* 柔和陰影 */
font-weight: 700;                      /* Archivo Black 已經很粗 */
background: linear-gradient(...);      /* 這套系統沒有漸層 */
background: #FBCCCC;                   /* 粉色鋪滿版面 */
transition: all .3s ease;              /* 太慢，失去俐落感 */
```

---

## 什麼時候不該用這個風格

- **需要信賴感的介面**（金融、醫療）——硬邊與塗鴉感會顯得不夠嚴肅
- **資訊密集的表格**——零圓角加黑框會讓畫面像監獄鐵窗
- **內容量大的閱讀頁**——方格紙背景會干擾長文閱讀

它適合：**有話要說、而且不怕被討厭的品牌。**

---

## 已知限制

- Margo Pro 是商業字型，已用 Archivo Black / Archivo 替代
- 方格紙原本是一張 SVG（`browser-desktop-grid.4b0c2fee.svg`），
  這裡用 CSS 雙 `linear-gradient` 重現
- 原站沒有深色模式（`probe-theme` 實測 `dualTheme: false`，
  `attrs`/`classes`/`storageKeys` 全空）
- ⚠ **舊版寫的「首屏被 Cookie 同意條擋住一部分」已不成立** ——
  擷取器 2026-08-28 加了覆蓋層移除，2026-08-29 重抓的
  `thirdPartyExcluded` 是 `[]`，`sampleHealth` 是
  **按鈕 5 / 卡片 10 / 原始碼線索 17，無警告**，
  10 個卡片樣本全是第一方的 `BaseCard_BaseCard__z1egA`
- ⚠ **但 `interactionStates` 裡混了第三方**：`.flickity-button:*`
  是輪播套件 Flickity 的預設樣式（含 `rgb(17,153,255)` 藍色 focus 環），
  **不是 Oatly 的設計，未採用**。
  > `thirdPartyExcluded: []` 只保證按鈕／卡片樣本乾淨，
  > **不保證 `interactionStates` 也乾淨。**

---

## 內頁版面規則（probe-pages 實測）

五個頁面全部量到相同骨架：**主容器 1440px(100%)、h1 32px ×2、
header 900px、nav 126px `sticky`、`aside` 無**。

| 頁面 | 標題 | 文字量 | footer |
|---|---|---|---|
| `/` | h1 32px ×2、h2 27px ×19 | 1825 | 202px |
| `/da-dk` | h1 32px ×2、h2 27px ×13 | 1570 | 202px |
| `/de-de` | h1 32px ×2、h2 27px ×13 | 1646 | 202px |
| `/en-au` | h1 32px ×2、h2 27px ×14 | 1643 | 202px |
| `/en-gb` | h1 32px ×2、h2 27px ×20 | 1892 | 254px |

⚠ **這五頁全部是地區版首頁**（`/da-dk`、`/de-de`、`/en-au`、`/en-gb`），
不是真正的內頁 —— probe 抓到的內頁連結全部指向語系切換。
**所以「內頁與首頁的差異」這一站等於沒測到。**
資料只證明了地區版之間高度一致，沒有證明產品頁／文章頁長什麼樣。

⚠ **h2 的兩種尺寸**：capture 量到 16px（文件裡第一個 h2），
probe-pages 量到 27px（頁面主要區塊的 h2）。**兩者都對，量的對象不同。**

⚠ **nav 是 `sticky`**（126px）。`bundles/oat-punk/` 的 topbar 預設不黏，
需要對齊原站時用 `.op-topbar--sticky`。

---

## 互動元件（probe-interactive 實測）

**抓到 1 個，人工複驗判定為誤判，實際可用資料是 0。**

那筆資料：`div` / `BrowserDesktop_DesktopBar__FIwUz` / 1399×45 @(21,834) /
`position: static` / z-index `auto` / **shadow `null`** / transform `null` /
**`looksReal: false`**。

probe 自己的保留理由是「position: static 且與觸發器無 aria-controls 關聯」。
依 KNOWN-ISSUES #14 的判準（「無特殊樣式」是誤判的招牌症狀）——
這是**頁面本來就有的一條裝飾工具列**（模擬瀏覽器視窗的假網址列），
剛好跟「Close browser page」按鈕視覺相鄰而被誤配對。

> **本系統不收錄任何浮層元件（下拉、Modal、Tooltip）。**
> 需要時人工複驗後補上，不要從這筆資料推。

### 真正有出處的互動資料：hover/focus 狀態（40 筆）

| 原站選擇器 | 宣告 |
|---|---|
| `.u-richText a:not(.Button):hover` | `opacity: 0.5` |
| `.u-richText .Button.is-customColor:hover` | `filter: brightness(0.85)` |
| `.u-richText a.Button--primary:hover` | `color: rgb(198,198,198)` |
| `.u-richText .Button--primary:active` | `color: rgb(136,136,136)` |
| `.u-richText a.Button--secondary:hover` | `color: rgb(136,136,136)` |

⚠ **原站的 hover 全部是「變灰／變透明」。**
`bundles/oat-punk/` 刻意不照抄 —— 那套系統只有黑白兩個結構色，
變灰等於引入第三個色階，改用「位移 + 陰影縮短」表達 hover。

⚠ **`.u-richText a:not(.Button)` 值得記**：原站自己就在容器級連結規則裡
排除了按鈕元件，跟 KNOWN-ISSUES #13 的修法完全一樣。

---

## 響應式斷點（probe-responsive 實測）

CSS 宣告 8 個斷點（依規則數）：
`min-768px`(250)、`max-767px`(60)、`min-992px`(33)、`max-576px`(31)、
`max-1199px`(12)、`max-768px`(12)、`max-1439px`(9)、`min-1200px`(7)

**實測真的會換版的只有 768px 一個交界：**

- **767px** → h1 字級 28px → 32px
- **768px** → h1 字級 28px → 32px（同一交界的兩側）

| 視窗 | 主容器 | h1 | nav | 溢出 |
|---|---|---|---|---|
| 390px | 100% | 28px | 隱藏 | 0% |
| 768px | 100% | 32px | 隱藏 | 0% |
| 1440px | 100% | 32px | 隱藏 | 0% |

### 🔴 更正：「一行欄數三個尺寸都是 3」的取樣對象是頁尾

舊版寫「一行欄數：390px = 3　768px = 3　1440px = 3」。

那個 3 欄的選擇器是 **`ul.BrowserFooter_LinkList__yugME` —— 頁尾的連結清單**，
不是內容區的格線。probe 挑「欄數最多的容器」剛好挑到頁尾。

**實測只證明了頁尾連結清單三個尺寸都是 3 欄，沒有證明內容格線也是。**
⚠ 不要拿它做全稱推論（G-7）。

真正有依據的格線線索是**卡片尺寸**：10 個樣本量到 `303` 與 `643` 兩種寬度
（643 ≈ 303×2 + 37）—— 這是 **2 欄基準、大卡佔雙欄**的格線。

### nav 隱藏的兩個面向

三個尺寸的 nav **都是隱藏的，連 1440px 也是**（主導覽收在漢堡選單裡）。
但 page-patterns 又量到 nav 126px `sticky` ——
**存在且佔位，但視覺上收起來**，兩份資料不衝突。

---

## 深淺主題（probe-theme 實測）

**`dualTheme: false`。** `prefersColorScheme: false`，
`attrs` / `classes` / `storageKeys` 全部是空陣列。
單一主題：bg `#FFFFFF` / ink `#000000` / `isDark: false`。
capture 的 `colorScheme` 是 `normal`。

⚠ **`theme-modes` 的 bg 是 `#FFFFFF`，但 capture 的背景色第 1 名是
`#FFFEF6`**（權重 1200943 vs 257965）。**兩者都對，量的東西不同**：
前者取 `body` 的背景，後者取「畫面上覆蓋面積最大的背景色」。
本系統的 `background: #FFFEF6` 用的是後者 —— 那才是使用者看到的紙色。

⚠ `effectiveBackground` 量到的是
`url(".../browser-desktop-grid.4b0c2fee.svg")`（depth 4，來源 `div.Brow`）——
**原站的方格紙是一張 SVG**。

> 🔴 **原站沒有深色模式。** `bundles/oat-punk/` 的負片版是補的，
> 補法是換隱喻（紙 → 影印機負片，陰影跟著前景走改成米白硬塊），
> 不是黑白對調。理由見該 bundle 的 README。

---

## 原站 CSS 變數（110 個）

原站定義了 110 個 CSS 變數，其中 15 個是色彩 token：

```
--color-primary-black  #000000    --color-primary-white   #ffffff
--color-primary-blue   #98c5d3    --color-primary-pink    #f8c8d8
--color-primary-yellow #fdcf85    --color-primary-purple  #a67eb1
--color-primary-gray   #c6c6c6    --color-primary-brown   #a0632d
--color-secondary-medium-gray #888888
--color-secondary-dark-gray   #444444
--color-secondary-light-gray  #eeeeee
--color-secondary-green       #68c74e
--color-secondary-red         #e43e39
--color-secondary-pink        #fbcccc
--color-secondary-dark-blue   #24356a
```

⚠ **有兩個粉，不要拿錯**：
`--color-primary-pink #f8c8d8`（偏紫）與
`--color-secondary-pink #fbcccc`（偏珊瑚）是**兩個不同的顏色**。
實測按鈕樣本 `MetaInfo_secondaryPink` 用的是 **`#fbcccc`**，
本系統的點綴粉取的是這一個。

⚠ **`--color-secondary-green` 與 `--color-secondary-red` 在米白底上不到 AA**
（綠 2.10 / 紅 4.11，門檻 4.5）。要當狀態色用時必須壓暗，
但**不要把原值刪掉** —— 它們在原站是真實存在的 token（G-8）。

其餘 95 個是排版與格線系統：`--gutter`（`clamp()` 流體）、
`--grid-col` / `--grid-col-6`（14 欄與 6 欄）、`--spacer-1~4`（vw 單位）、
以及五個字族 × 六級的 `--font-heading-*` / `--font-paragraph-*`
（Margo Pro Regular/Bold、Tinny Serif Pro、Girdo Black/Rounded Pro、
Petra Antikva Pro、Bjorn Serif Pro、Toni Noveau Pro —— **全部是商業字型**）。

---

## 2026-08-29 重建時改正的（G-8：上游同步）

| # | 舊版 | 新資料 | 依據 |
|---|---|---|---|
| 1 | 「11 組 keyframes，squiggle/jagged 實際只是位移」 | **9 組**，且那兩個動畫名**不存在**。`Squiggle` 出現 16 次全在 `mask-image` 上 | `computed.json` 的 keyframes、`styles.css` 全文搜尋 |
| 2 | 「一行欄數 390/768/1440 都是 3」 | 3 欄的選擇器是**頁尾連結清單**，不是內容格線 | `responsive.json` 的 `colsSel` |
| 3 | 「首屏被 Cookie 同意條擋住」 | 已不成立：`thirdPartyExcluded: []`，sampleHealth 無警告 | `computed.json`、`meta.json` |
| 4 | 四支 probe 的資料從未寫進本檔 | 補上四個段落 + 110 個 CSS 變數 | 四份 probe JSON |
