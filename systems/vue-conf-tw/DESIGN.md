---
version: alpha
name: Conference Vivid
description: 活潑的研討會／活動站：Vue 綠配電光紫的三色漸層、pill 按鈕、大字標題、SVG 路徑描繪動畫。
colors:
  primary: "#41B983"
  secondary: "#35475A"
  tertiary: "#FF7800"
  accentViolet: "#873DFF"
  neutral: "#F1F1F1"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F1F1F1"
  ink: "#171717"
  inkMuted: "#575757"
  inkDim: "#C9C9C9"
  border: "#F1F1F1"
  onPrimary: "#FFFFFF"
typography:
  h1:
    fontFamily: Noto Sans TC
    fontSize: 64px
    fontWeight: 700
    lineHeight: 1.2
  h2:
    fontFamily: Noto Sans TC
    fontSize: 40px
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: Noto Sans TC
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: Noto Sans TC
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body-sm:
    fontFamily: Noto Sans TC
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: Noto Sans TC
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  lg: 24px
  pill: 9999px
spacing:
  xs: 10px
  sm: 14px
  md: 19px
  lg: 24px
  xl: 37px
  xxl: 75px
  xxxl: 100px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: lg
    padding: lg
  button-primary:
    backgroundColor: primary
    textColor: onPrimary
    rounded: pill
    padding: md
    typography: ui-label
  button:
    backgroundColor: surface
    textColor: primary
    rounded: pill
    padding: md
    typography: ui-label
---

# Conference Vivid

拆解自 [v-conf.vue.tw](https://api.example.com/)（2026-08-21 擷取）。

## 這套系統在做什麼

**它用「一個彩色漸層」當整個活動的視覺主張，其餘全部留白。**

活動站的難題是：既要有記憶點（讓人記得這場研討會），又不能吵到看不清資訊（時間、地點、講者）。
這套系統的解法是把所有視覺能量集中在**一條斜向三色漸層**上，其他地方一律純白配深灰。

| 一般企業站 | Conference Vivid |
|---|---|
| 主色鋪滿大面積 | 主色只在**漸層**與 pill 按鈕上 |
| 卡片有陰影分層 | 純白底、細線分隔、無陰影 |
| 標題 32-40px | **h2 64px**，字級落差極大 |
| 圓角統一 8px | **只有三種**：0 / 24px / pill |

## 動畫可完整複製 ✅

實測判定：**`full — 動畫皆為純 CSS，可完整複製`**

- 自訂 CSS keyframes：**2 組**（`airplane-draw` / `airplane-float`）
- JS 動畫函式庫：**0 個**
- 觸發方式：JS 只負責加一個 `.airplane--started` class，**動畫本身 100% 在 CSS 裡**

這是最理想的情況。相對地，如果原站用了 GSAP / Lottie / Framer Motion，
拆解器只能抓到終點樣式，動畫過程要靠人工重現。

⚠ **但首屏那個碎片構成的 logo 是美術資產（14 個 `<svg>`），不是設計系統。**
可以抄動畫手法，不要抄那張圖。

## 語氣與文案原則

活動站的文案有明確的功能性：**讓人知道什麼時候、在哪裡、有誰、多少錢。**

- **中英混排是特色不是問題**。「早鳥優惠」「All Speakers」並置很自然，這類活動的受眾就是這樣說話。
- **時間地點永遠放最前面**，而且要大。使用者來這裡第一件事就是確認能不能參加。
- **講者用全名 + 一句話頭銜**，不要寫成長篇簡介。
- **CTA 動詞要具體**：「早鳥優惠」「立即報名」，不要「了解更多」。
- **不要用驚嘆號堆熱情**。版面已經夠活潑了，文字保持冷靜反而更可信。

分寸拿捏：**視覺很嗨，資訊很冷靜。**

## 視覺基礎

### 色彩

**三色漸層是整套系統的主角：**

```css
linear-gradient(160deg, #873DFF 0px, #000000, #41B983);
/*                電光紫        →  黑  →     Vue 綠   */
```

中間穿過黑色是關鍵——它讓紫和綠不會直接混成濁色，而是形成兩段清楚的色域。

| token | 值 | 用途 |
|---|---|---|
| `primary` | `#41B983` | Vue 綠，按鈕文字、邊框、強調 |
| `secondary` | `#35475A` | 深藍灰，次要標題 |
| `tertiary` | `#FF7800` | 橘，卡片標記、警示 |
| `accentViolet` | `#873DFF` | 電光紫，**只出現在漸層裡** |
| `ink` | `#171717` | 主文（對比 17.93） |

⚠ 電光紫 `#873DFF` 在色票統計裡抓不到——它只存在於 `linear-gradient` 中。
這是「漸層色不會進 palette」的典型案例，必須從 `signature.css.gradients` 挖出來。

### 字體

Noto Sans TC，繁中站的標準選擇。**這個系統的重點不在字體，在字級落差。**

```
h2  64px / 700   ← 主視覺
h3  24px / 700
p   14px / 400   ← 內文比一般網站小
```

`64px` 對 `14px` 是 4.5 倍的落差。標題負責喊，內文負責交代細節，中間沒有模糊地帶。

### 圓角

**只有三種：`0` / `24px` / `pill`。**

圓角分佈實測：**`0px` ×297 / `pill` ×3 / `24px` ×1**。

⚠ 那唯一的 `24px` 是**早鳥按鈕**（`24px 0 0 24px`，只有左邊圓，
右邊接著另一個元素，形成票根形狀）。這是活動站常見的巧思。

⚠ **不要把 24px 套到卡片上。** 5 張卡片實測全部是 `borderRadius: 0px` ——
原站卡片是方角 + 1px `#F1F1F1` 細線。要用 24px 卡片是設計選擇，
必須標明「不是原站行為」。

### 陰影

**沒有陰影。** 卡片靠 `#F1F1F1` 的細線和留白分隔。

活潑的配色配上陰影會變得很俗，這是刻意的克制。

### 動態規則

⚠ **要分清楚兩種過場（2026-08-29 更正，舊版把兩者混為一談）：**

**(a) 元件的互動過場 —— 實測值只有一種：**

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
/* computed.json 的 transition 統計：4 筆全部是 0.15s */
transition: color, background-color, border-color, text-decoration-color,
            fill, stroke 0.15s cubic-bezier(0.4, 0, 0.2, 1);   /* ×3 */
transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);         /* ×1 */
```

這是 Tailwind `transition-colors` 的預設值。

**(b) Nuxt 的換頁過場 —— 不是元件的互動過場：**

```css
.page-enter-active   { transition: transform 0.5s; }        /* styles.css:2485 */
.page-leave-active   { transition: opacity 0.4s, filter 0.4s; }  /* :2487 */
.layout-enter-active { transition: opacity 0.35s; }         /* :2489 */
```

舊版寫「過場都在 `0.35s ~ 0.5s`，比工具類網站慢」並標成實測 ——
**那三個值全部來自 (b)**，元件本身跑的是 0.15s。

想做出「輕快」的感覺可以刻意放慢到 0.25~0.5s，
但那是**設計判斷，要寫成註記，不能寫成「原站實測」**。

---

## 特徵 CSS

### 三色漸層 —— 整套系統的主張

```css
.cv-gradient, [data-comp="button-primary"], [data-comp="card"] {
  background-image: linear-gradient(160deg, #873DFF 0px, #000000, #41B983);
}

/* 漸層文字：標題的高光用法 */
.cv-gradient-text {
  background-image: linear-gradient(160deg, #873DFF, #000000, #41B983);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}
```

### 票根按鈕 —— 只有一邊圓角

```css
.cv-ticket, [data-comp="button-primary"] {
  background-image: linear-gradient(160deg, #873DFF 0px, #000000, #41B983);
  color: #FFFFFF;
  border: none;
  border-radius: 24px 0 0 24px;   /* 只有左邊圓，形成票根 */
  padding: 19px 13px 19px 24px;   /* 實測（右內距 13px，不是 14px） */
  font-size: 16px;
  letter-spacing: 0.32px;
  /* ⚠ 這顆按鈕的 transition 實測是 `all`（沒有指定時間，
       所以走 Tailwind 的 0.15s）。`transform 0.5s` 是 Nuxt 換頁過場。 */
  transition: all .15s cubic-bezier(0.4, 0, 0.2, 1);
}
.cv-ticket:hover { transform: translateX(-2px); }
```

### Pill 按鈕 —— 白底綠字綠框

```css
.cv-btn, [data-comp="button"] {
  background: #FFFFFF;
  color: #41B983;
  border: 1px solid #41B983;
  border-radius: 9999px;
  padding: 12px 48px;          /* 實測 */
  font-size: 21px;             /* 實測（不是 16px，16px 是票根按鈕的） */
  font-weight: 700;            /* 實測 */
  letter-spacing: 0.42px;      /* 實測 */
  transition: color .15s cubic-bezier(0.4,0,0.2,1),
              background-color .15s cubic-bezier(0.4,0,0.2,1),
              border-color .15s cubic-bezier(0.4,0,0.2,1);
}
.cv-btn:hover { background: #41B983; color: #FFFFFF; }
```

⚠ `transition: opacity 0.35s` 是 Nuxt 的 `.layout-enter-active`，**不是這顆按鈕的**。
按鈕實測是 `0.15s cubic-bezier(0.4, 0, 0.2, 1)`。

### SVG 路徑描繪 —— 純 CSS，可完整複製

```css
/* 1. 路徑逐漸畫出來 */
@keyframes cv-draw {
  0%   { opacity: 0.2; stroke-dashoffset: 700; }
  65%  { opacity: 1; }
  100% { opacity: 1; stroke-dashoffset: 0; }
}

/* 2. 畫完後持續漂浮 */
@keyframes cv-float {
  0%   { transform: translate3d(-4px,  2px, 0) rotate(-6deg); }
  25%  { transform: translate3d( 6px, -3px, 0) rotate( 3deg); }
  50%  { transform: translate3d(-2px, -8px, 0) rotate(-2deg); }
  75%  { transform: translate3d( 5px, -2px, 0) rotate( 4deg); }
  100% { transform: translate3d(-4px,  2px, 0) rotate(-6deg); }
}

.cv-draw path, [data-comp="figure"] path {
  stroke-dasharray: 700;
  animation: 2.2s ease-out 0s 1 normal forwards running cv-draw;
}
.cv-float, [data-comp="figure"] {
  animation: 4.8s ease-in-out 0s infinite normal none running cv-float;
}
```

**兩段式動畫是這個手法的精髓：**

| 階段 | 設定 | 效果 |
|---|---|---|
| 描繪 | `2.2s` `forwards` **播一次** | 路徑畫出來後停在終點 |
| 漂浮 | `4.8s` `infinite` | 畫完後永久輕微擺動 |

`stroke-dasharray: 700` 必須**大於或等於路徑實際長度**，否則會出現虛線。
用 `path.getTotalLength()` 取得精確值。

`translate3d` 而非 `translate` 是為了觸發 GPU 加速。

### 觸發：JS 只加一個 class

```css
/* 動畫預設不跑，加上 .is-started 才開始 */
.cv-float { animation-play-state: paused; }
.is-started .cv-float { animation-play-state: running; }
```

```js
// 進入視窗才啟動，避免使用者沒看到就播完了
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) e.target.classList.add('is-started');
}, { threshold: 0.3 }).observe(document.querySelector('.cv-scene'));
```

**動畫本身 100% 在 CSS，JS 只負責「什麼時候開始」**——這是最好複製的架構。

### 尊重動態偏好設定

```css
@media (prefers-reduced-motion: reduce) {
  .cv-float, .cv-draw path { animation: none; }
  .cv-draw path { stroke-dashoffset: 0; opacity: 1; }   /* 直接顯示終點狀態 */
}
```

原站有做這個，複製時務必一併保留。

---

## Do's and Don'ts

**Do**

- 漸層只用在一到兩個地方，其餘留白
- 標題和內文的字級落差拉大（64 vs 14）
- 圓角只用 0 / 24 / pill 三種
- 動畫分兩段：描繪播一次 + 漂浮無限循環
- `stroke-dasharray` 用 `getTotalLength()` 算精確值
- 保留 `prefers-reduced-motion`

**Don't**

```text
/* ✗ 這些會讓它變俗 */
box-shadow: 0 4px 12px rgba(0,0,0,.15);   /* 活潑配色加陰影會很俗 */
background: #41B983;                       /* 主色鋪大面積，變成廉價企業站 */
border-radius: 8px;                        /* 中間值圓角，兩邊不討好 */
animation: bounce 1s infinite;             /* 彈跳太吵，這站的動態是「輕柔漂浮」 */
transition: all 0.15s;                     /* 太快，活動站要的是輕快不是即時 */
```

- 不要在同一頁用超過兩處漸層
- 不要把電光紫拿出來當獨立色用——它只屬於漸層
- **不要抄原站的碎片 logo**，那是為那場活動畫的美術資產

## 已知限制

- **內容集中在首頁的多頁活動站**（`/`、`/about`、`/agenda`、`/speakers`）。
  元件數量少（**2 按鈕 / 5 卡片**）。做多頁應用時需要自行擴充表單、表格等元件
  - ⚠ `sampleHealth` 按鈕 2 個 < 5，**已查證是「站本身就沒按鈕」**：
    `page.html` 的 `<button>` 數量是 **0**，全站只用 `<a>`（23 個）。
    抽到的兩個 `cls` 都是原站 Tailwind class，無第三方污染；
    不是 Web Components，DOM 是一般 HTML（Nuxt SSR）。
    **所以那 2 個是全部樣本，不是抽樣。**
- 電光紫只存在於漸層中，色票統計抓不到——已在 YAML 補上 `accentViolet`
- 間距尺標信心低（0.53），原站用 Tailwind 的預設尺標但沒有嚴格遵守。
  ⚠ **按鈕內距不要用尺標湊**，用實測值：pill `12px 48px`、票根 `19px 13px 19px 24px`
- h1 實測 16px（原站把 h1 用在非視覺標題上），本 DESIGN.md 依實際視覺階層改寫成 64px
  —— 這在四個內頁都一樣，h2 才是視覺標題
- **卡片是方角**（實測 `0px`）。任何 24px 卡片圓角都是設計選擇，不是原站行為
---

## 深色模式

原站**有雙主題**，切換方式：`加上 .dark`

| | 底色 | 文字 |
|---|---|---|
| 淺色 | `#FFFFFF` | `#171717` |
| 深色 | `#020517` | `#FAFAFA` |

```css
:root {
  --color-bg:  #FFFFFF;
  --color-ink: #171717;
}

.dark {
  --color-bg:  #020517;
  --color-ink: #FAFAFA;
}
```

⚠ 上面只列了底色與文字色。**原站沒有更多可對照的值** ——
`changedVars` 是空的（唯一被記錄的 `--gradient-gold` 兩套主題完全相同），
代表深色模式是靠 Tailwind 的 `dark:` 前綴逐條寫死在 utility class 上，
**不是靠 CSS 變數換值**。

其餘 token（邊框、次要文字、卡片底）需要在兩種模式下各自檢查對比後自行推導，
**不要直接反轉色值** —— 深色模式的邊框通常要比淺色模式更亮一階才看得見。

**其他實測欄位：**

| 欄位 | 值 |
|---|---|
| `mechanism.classes` | `["dark", "light"]` |
| `mechanism.attrs` | `[]` —— 不用 data 屬性 |
| `mechanism.prefersColorScheme` | **`false`** —— 原站沒有媒體查詢 |
| `mechanism.storageKeys` | `[]` |

⚠ 產出 bundle 時要**補上** `@media (prefers-color-scheme: dark)`
與 `[data-theme]` 選擇器（原站兩者都沒有），並標明「這是補的」。

---

## 內頁版面（probe-pages 實測）

四個頁面，origin `https://api.example.com/`：

| 頁面 | 主容器 | measure | 標題 | 二欄 | 文字量 | header/nav/footer |
|---|---|---|---|---|---|---|
| `/` | 1440px(100%) | null | h1:16×1、h2:64×4、h3:24×14 | 無 | 664 | 101 / 101(relative) / 1210 |
| `/about` | 1440px(100%) | **1464** | h1:16×1、h2:64×3 | 無 | 807 | 101 / 101 / 1210 |
| `/agenda` | 1440px(100%) | null | （無） | 無 | **13** | 無 / 無 / 無 |
| `/speakers` | 1440px(100%) | null | h1:16×1、h2:64×1 | 無 | 497 | 101 / 101 / 1210 |

**跨頁一致的規則**（這是 probe-pages 的產出重點）：

- 主容器一律 1440px 佔 100%，**沒有任何內頁收窄**
- h1 一律 16px、h2 一律 64px —— 四頁都相同，**沒有 GOV.UK 那種內頁標題降級**
- header 101px / footer 1210px 跨頁固定
- 差別只在標題密度：首頁 h3×14（議程列）vs 內頁 h2×1~3

⚠ `/about` 量到 measure **1464px** —— 原站內文**沒有行寬上限**。
一行超過 80 個中文字，長文不可讀。複製時建議自行設 `max-width`，
並標明「這不是原站行為」。

⚠ `/agenda` 是空殼（文字量 13、無 header/nav/footer），
**推測**是純 client-side render 且探測當下未載入。
議程頁的版面規則**沒有可用資料**。

---

## 互動元件（probe-interactive 實測）

**已探測，結果為空 —— 0 個。**

`note`：「已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）」

旁證讓這個結論站得住：hover/focus 擷取 **0 筆**、陰影統計 **空陣列**、
`<button>` **0 個**、無 modal 層 z-index。

**推論（不是實測）**：內容集中在首頁的活動站，資訊全部攤開，本來就不需要下拉／Modal。

⚠ 因此任何 hover / focus / 浮層樣式**都沒有原站依據**，是自己設計的，
產出時必須標明。


---

## 響應式斷點

**CSS 宣告的斷點**（依規則數）：`min-768px`(390 條) / `min-1024px`(68) /
`min-480px`(26) / `min-1280px`(20) —— Tailwind 的 md / lg / sm / xl。

⚠ **實測會換版的斷點：0 個。** 原站用流體排版（`clamp()` / flex），
不靠 media query 換版 —— 這本身就是個設計決定。

| 寬度 | 主容器佔比 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 3（`div.flex`） | 16px | 顯示 | **11%** |
| 768px | 100% | 3 | 16px | 顯示 | 1% |
| 1440px | 100% | 3 | 16px | 顯示 | 0% |

⚠ **390px 的 11% 橫向溢出是原站的實際缺陷**（窄螢幕會有水平捲軸），
複製時不要跟著抄。

⚠ 若要自己設一個行動版斷點，用 **768px**（原站規則數最多的那個），
不要用 640px —— 原站沒有這個斷點。
