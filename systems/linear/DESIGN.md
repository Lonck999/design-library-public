---
version: alpha
name: Midnight Precision
description: 暗黑科技：近黑底、1px inset 描邊分層、超緊字距的巨大標題、克制到幾乎無色。
colors:
  primary: "#F7F8F8"
  secondary: "#E5E5E6"
  tertiary: "#D0D6E0"
  neutral: "#0F1011"
  background: "#08090A"
  surface: "#0F1011"
  surfaceHi: "#101112"
  surfaceTop: "#121314"
  ink: "#F7F8F8"
  inkMuted: "#8A8F98"
  inkDim: "#62666D"
  border: "#23252A"
  onPrimary: "#08090A"
  accentPink: "#F79CE0"
  accentAmber: "#F7BF8B"
  accentLime: "#E4F222"
  accentBlue: "#1C85E8"
  green: "#27A644"
  red: "#EB5757"
  yellow: "#F0BF00"
  blue: "#4EA7FC"
  indigo: "#5E6AD2"
  teal: "#00B8CC"
typography:
  h1:
    fontFamily: Inter Variable
    fontSize: 64px
    fontWeight: 510
    lineHeight: 1
  h2:
    fontFamily: Inter Variable
    fontSize: 48px
    fontWeight: 510
    lineHeight: 1
  h3:
    fontFamily: Inter Variable
    fontSize: 20px
    fontWeight: 590
    lineHeight: 1.33
  h4:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 590
    lineHeight: 1.75
  body-lg:
    fontFamily: Inter Variable
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.33
  body:
    fontFamily: Inter Variable
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: Inter Variable
    fontSize: 13px
    fontWeight: 510
    lineHeight: 1.4
  code:
    fontFamily: Berkeley Mono
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.71
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 6px
  lg: 8px
  card: 9px
  xl: 12px
  xxl: 22px
spacing:
  xxs: 2px
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: card
    padding: lg
  button-primary:
    backgroundColor: primary
    textColor: onPrimary
    rounded: lg
    padding: md
    typography: ui-label
  button:
    backgroundColor: surface
    textColor: ink
    rounded: lg
    padding: md
    typography: ui-label
---

# Midnight Precision

拆解自 [linear.app](https://api.example.com)（**2026-08-29 重抓並依四份 probe 更正**；
初版擷取日 2026-08-21）。更正清單見文末〈2026-08-29 重建的更正紀錄〉。

## 這套系統在做什麼

**它用 1px 的線把畫面切開，而不是用顏色。**

深色介面最常見的失敗是「所有東西都糊在一起」。這套系統的解法不是加陰影或提高色差，
而是用**極低對比的 1px 描邊**（`#23252A`，只比底色亮一點點）畫出每個區塊的邊界。

| 一般深色介面 | Midnight Precision |
|---|---|
| 用色差分層（#111 / #222 / #333） | **四階近黑**（08 / 0F / 10 / 12），幾乎看不出差別 |
| 陰影做浮起 | `inset 0 0 0 1px` 描邊 |
| 品牌色當主視覺 | 幾乎無色，強調色只用於插圖 |
| 標題 `font-weight: 700` | **510 / 590**（可變字重的中間值） |

⚠ **`510` 和 `590` 不是打錯。** 這是可變字體（Inter Variable）才做得到的字重——
比 500 重一點但不到 600 的那個微妙位置。用 `600` 會顯得太粗太商業。

## 語氣與文案原則

**寫給知道自己在做什麼的人看。**

- **標題是完整陳述句**。「The product development system for teams and agents」——
  不是「強大的專案管理工具」。
- **不要解釋基本概念**。使用者是工程師和 PM，不需要告訴他們什麼是 issue。
- **具體的動詞**。「Plan」「Build」「Ship」比「提升效率」有力。
- **副標一行講完價值**，不要鋪陳。
- **產品名詞用原文**：issue、cycle、triage、roadmap，硬翻成中文反而難懂。

分寸拿捏：**冷靜、精確、不推銷。像產品文件的第一段。**

## 視覺基礎

### 色彩

**四階近黑，肉眼幾乎分不出差別：**

```
#08090A  頁面底
#0F1011  卡片
#101112  面板
#121314  最上層
```

**這四個色差不到 3%。** 分層真正靠的是描邊，色差只是輔助。

文字三階：`#F7F8F8`（主文，不是純白）→ `#8A8F98`（次要）→ `#62666D`（更次要）。

🔴 **強調色的角色本次更正（2026-08-29）。** 舊版寫這三個色「只用在插圖與圖表，
不參與介面配色」—— 回原站 grep 後查出真實角色：

| 色 | 真實角色 | 佐證 |
|---|---|---|
| `#F79CE0` 粉 | **`--token-keyword`**：程式碼關鍵字 | `page.html` 的內聯 `--token-*` 變數組 |
| `#F7BF8B` 琥珀 | **`--token-variable`**：程式碼變數 | 同上 |
| `#E4F222` 萊姆 | ✓ **成立**：客戶推薦卡的內聯底色 | `.Dc5tqa_mobileCard style="background:#e4f222"`（同組另有 `#1C85E8`） |

**只有萊姆綠的「不進介面」成立**，粉與琥珀本來就是介面的一部分（程式碼區塊）。
通則仍然成立：這三個色不進按鈕、連結、標籤的配色。

### 語法高亮 —— 原站的 `--token-*` 一整組

🔴 **舊版用的是 Material Palenight 的預設色**
（`#C792EA` / `#C3E88D` / `#F78C6C` / `#82AAFF`），
**這四個在 `page.html` 與 `styles.css` 的命中數都是 0**，跟 Linear 無關。

原站是掛在 `.stage` 元素上的一組內聯變數：

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
--token-comment:     #8B93A1;
--token-string:      #FFDF9F;
--token-constant:    #8FA6FF;
--token-variable:    #F7BF8B;
--token-keyword:     #F79CE0;
--token-entity:      #83DCDC;
--token-punctuation: #D2D7DE;
--token-text:        #E2E4E7;
--diff-old-color:    #F34E52;   --diff-old-bg: rgba(243, 78, 82, 0.1);
--diff-new-color:    #27A644;   --diff-new-bg: rgba(39, 166, 68, 0.07);
```

深色底 `#0F1011` 上的對比全部過 AA（最低是 comment 6.15）。

### 狀態色

原站 `theme-modes.json` 的 19 個具名變數（深淺兩套**完全相同**）：

```
--color-blue #4EA7FC   --color-red    #EB5757   --color-green  #27A644
--color-orange #FC7840 --color-yellow #F0BF00   --color-indigo #5E6AD2
--color-teal #00B8CC   --color-linear-plan #68CC58
--color-linear-build #D4B144   --color-linear-security #7A7FAD
```

⚠ 舊版的成功綠 `#4CB782` **在原站命中 0 次**，已改為 `#27A644`。
但錯誤紅 `#EB5757` 與原站 `--color-red` **完全一致**，
警告黃 `#F2C94C` 雖與原站 `#F0BF00` 差一階但在深底對比更好 ——
**這兩個查證後保留**（G-8：不要因為一個錯就刪掉整組）。

### 字體

Inter Variable，可變字重。

**最具識別度的是字距與字重的組合：**

```css
h1 { font-size: 64px; font-weight: 510; letter-spacing: -1.408px; line-height: 1; }
h2 { font-size: 48px; font-weight: 510; letter-spacing: -1.056px; line-height: 1; }
```

`-1.408px` 是 `-0.022em`——**字級越大，字距收得越緊**。這是專業排版的做法，
大字不收字距會顯得鬆散業餘。

`line-height: 1` 讓大標題成為一個緊密的視覺塊體。

程式碼用 Berkeley Mono（商業字型），替代用 JetBrains Mono 或 SF Mono。

### 圓角

**用途分明，且大多對得上原站的具名 token（2026-08-29 從 `styles.css` 查證）：**

| 值 | 用途 | 原站對照 / 實測次數 |
|---|---|---|
| `4px` | 標籤、小徽章 | `--radius-4`，21 次 |
| `6px` | 小元件 | `--radius-6`，13 次 |
| `8px` | 按鈕、輸入框 | `--radius-8`，**30 次** |
| **`9px`** | **卡片** | ⬅ **18 次。7 個卡片樣本全是 9px** |
| `12px` | 面板、產品 UI 外框 | `--radius-12` / `--app-radius`，26 次 |
| `22px` | 大面板／截圖容器 | ⚠ **不在圓角分佈裡**（分佈只有 0/pill/8/12/4/9/6/2） |
| `pill` | 主要 CTA（首頁 Sign up） | `--radius-rounded`，**111 次** |

🔴 **兩處更正：**

1. **卡片是 9px 不是 12px。** 舊版讓卡片與面板共用 `xl: 12px`，
   但原站分得很清楚：`_5k-xcq_card`、`KFZpfa_commentCard`、
   `KFZpfa_connectedCard` 全部 `border-radius: 9px`。
2. **`22px` 降級。** 圓角分佈實測**沒有 22px 這一階**；
   `styles.css` 裡的 13 個 `22px` 有 12 個是尺寸／行高／間距，
   只有 1 個是 `border-radius`（一個遮罩容器）。
   ⚠ **值本身存在，所以保留不刪**（G-8：不要把真實存在的值誤刪），
   但不能當成通用尺標的一階。

原站的完整具名尺標還有 `--radius-16` / `--radius-24` / `--radius-32`，
首頁上量不到，未納入。

### 陰影 —— 描邊才是主角

實測原站的 shadow 值：

<!-- ⚠ 這裡刻意用 ```text 不用 ```css：
     這是一份「值的清單」不是合法的 CSS 規則。
     verify.mjs 會把 DESIGN.md 裡所有 ```css 區塊接起來注入探針頁，
     而 CSS 剖析器碰到頂層的裸宣告時，會把它後面的整條規則
     一起當成 prelude 吞掉 —— 導致「下一條規則靜默失效」。
     2026-08-29 就是這樣讓卡片的漸層規則整條被吃掉的。 -->

```text
inset 0 0 0 1px #23252A;              /* 分層描邊，最常用 */
0 0 0 1px rgba(0, 0, 0, 0.2);         /* 外描邊 */
0 1.2px 0 rgba(0, 0, 0, 0.03);        /* 極淡的下緣線 */
0 2px 4px rgba(0, 0, 0, 0.4);         /* 唯一的真陰影，用於浮層 */
inset 0 0 12px rgba(0, 0, 0, 0.2);    /* 內部暗角 */
```

**`inset 0 0 0 1px` 是這套系統的核心手法。** 它不佔 box model，
所以 hover 切換時不會造成位移抖動。

### 動態規則

<!-- ⚠ 同上，用 ```text 不用 ```css：這是值的清單，不是合法規則。 -->

```text
transition: color .1s ease;
transition: filter, transform .16s cubic-bezier(0.25, 0.46, 0.45, 0.94);
transition: background .4s ease-out;
```

`cubic-bezier(0.25, 0.46, 0.45, 0.94)` 是 easeOutQuad——起步快、收尾慢，
**沒有回彈**。時間 `.1s ~ .16s`，快到幾乎察覺不到。

---

## 特徵 CSS

### 分層描邊 —— 整套系統的核心

```css
.mp-panel, .mp-card, .panel, .card,
[data-comp="panel"], [data-comp="card"] {
  background: #0F1011;
  /* ⚠ 原站的卡片底不是純實色，是實色 + 一層極淡的白色平塗漸層。
     7 個卡片樣本裡 6 個有這層（0.02 ~ 0.03）：
       background-image: linear-gradient(rgba(255,255,255,.03), rgba(255,255,255,.03))
     作用是在近黑底上把卡片提亮半階而不改變色相。
     直接調亮 #0F1011 做不到 —— 那會影響所有吃這個色的地方。
     2026-08-29 補上（verify.mjs 報「漸層有寫但沒生效」才發現漏了）。 */
  background-image: linear-gradient(rgba(255,255,255,.03), rgba(255,255,255,.03));
  border: 1px solid #23252A;              /* 實體邊框：確保任何情境都畫得出來 */
  border-radius: 9px;                     /* ⚠ 卡片是 9px（實測），面板才是 12px */
  box-shadow: inset 0 0 0 1px #23252A;    /* 疊一層 inset，hover 切換時不位移 */
}
[data-comp="panel"] { border-radius: 12px; }   /* 面板：原站 --app-radius */
```

**`inset 0 0 0 1px` 是這套系統的核心手法**——它不佔 box model，所以 hover 切換描邊顏色時
不會造成 1px 的版面位移。上面同時寫了 `border` 和 inset shadow：
border 保證邊界在任何情境都畫得出來，inset 負責 hover 時的無痛切換。

若你的元件不需要 hover 變色，只留 `border` 也可以。

### 巨大標題：字距與字重

```css
.mp-h1, [data-comp="heading"] {
  font-size: 64px;
  font-weight: 510;              /* 可變字體才有的中間值 */
  letter-spacing: -0.022em;      /* = -1.408px @ 64px */
  line-height: 1;
  color: #F7F8F8;
}
.mp-h2 {
  font-size: 48px;
  font-weight: 510;
  letter-spacing: -0.022em;
  line-height: 1;
}
```

### 主要按鈕：白底黑字 pill

```css
.mp-btn--primary, [data-comp="button-primary"] {
  background: #E5E5E6;
  color: #08090A;
  border: none;
  border-radius: 9999px;
  padding: 8px 16px;
  font-size: 13px;
  font-weight: 510;
  transition: background .4s ease-out;
}
.mp-btn--primary:hover { background: #FFFFFF; }
```

深色介面裡**最亮的東西就是最重要的動作**——不需要品牌色。

### 次要按鈕：描邊 + 微亮底

```css
.mp-btn, .btn, [data-comp="button"] {
  background: #0F1011;
  color: #F7F8F8;
  border: 1px solid #23252A;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 13px;
  font-weight: 510;
  box-shadow: inset 0 0 0 1px #23252A;
  transition: color .1s ease, box-shadow .16s cubic-bezier(0.25,0.46,0.45,0.94);
}
.mp-btn:hover, .btn:hover, [data-comp="button"]:hover {
  border-color: #3A3D43;
  box-shadow: inset 0 0 0 1px #3A3D43;
}
```

### 產品截圖容器：外描邊 + 內暗角

```css
[data-comp="figure"] {
  border-radius: 22px;
  overflow: hidden;
  box-shadow: 0 0 0 1px rgba(0, 0, 0, 0.2),
              inset 0 0 12px rgba(0, 0, 0, 0.2);
}
```

內暗角讓截圖邊緣往內收，避免亮色截圖在深底上「浮出來」太多。

### 動畫：clip-path 揭露 + steps(1) 點陣

原站有 **140 組 keyframes**，但絕大多數是框架產生的 hash 前綴進出場
（`fadeIn` / `slideFrom*` / `scaleIn`）。真正屬於這套設計語言的是這幾組：

```css
/* 1. 逐段揭露 —— 這套系統的招牌手法
      用 clip-path 而非 opacity，內容像「被擦出來」而不是浮現 */
@keyframes mp-highlight-reveal {
  0%   { clip-path: inset(0 100% 0 0); }
  100% { clip-path: inset(0); }
}

/* 2. 分段揭露：四階跳動，做出「打字機掃過」的節奏 */
@keyframes mp-reveal-dots {
  0%       { clip-path: inset(0 100%  0 0); }
  15%      { clip-path: inset(0 66.6% 0 0); }
  30%      { clip-path: inset(0 33.3% 0 0); }
  45%      { clip-path: inset(0); }
  65%, 100%{ clip-path: inset(0 100%  0 0); }
}

/* 3. 微位移進場 —— 只有 4px，比 Vercel 的 8px 更克制 */
@keyframes mp-stagger-in {
  0% { opacity: 0; transform: translateY(4px); }
}
.stagger > * { animation: mp-stagger-in .4s var(--easing) backwards; }
.stagger > *:nth-child(2) { animation-delay: .05s; }
.stagger > *:nth-child(3) { animation-delay: .1s; }

/* 4. 光澤掃過 —— 移動 background-position，不用偽元素 */
@keyframes mp-shimmer {
  0%   { background-position: 150% 0; }
  100% { background-position: -50% 0; }
}
.shimmer {
  background: linear-gradient(90deg,
    var(--color-surface) 0%, var(--color-surface-top) 50%, var(--color-surface) 100%);
  background-size: 200% 100%;
  animation: mp-shimmer 1.8s linear infinite;
}

/* 5. 對話框確認回饋 —— 只縮 2%，幾乎察覺不到 */
@keyframes mp-dialog-bounce {
  50% { transform: translate(-50%) scale(.98); }
}
```

### 點陣網格 —— `steps(1)` 的用法

原站首屏的背景點陣是**程序化生成的 100+ 組 keyframes**，
每個點一組，靠 `steps(1)` 做出硬切的明暗跳動：

```css
@keyframes mp-dot-blink {
  0%, 35%  { opacity: .3; }
  35%, 70% { opacity: 1; }
  70%,100% { opacity: .3; }
}
.grid-dot { animation: mp-dot-blink 2800ms steps(1) infinite; }
.grid-dot:nth-child(3n)   { animation-duration: 1600ms; }
.grid-dot:nth-child(5n+2) { animation-delay: -900ms; }   /* 負延遲 = 錯開起點 */
```

**`steps(1)` 讓透明度硬切而非漸變**——點陣才有「LED 面板」的感覺，
不是「呼吸燈」。負的 `animation-delay` 是讓大量元素錯開的標準做法，
比逐一寫 delay 乾淨得多。

⚠ **不要真的產生 100 組 keyframes。** 原站是建置時程序化生成的，
手寫的話用 `:nth-child()` 加不同 duration/delay 就能達到類似效果。

### ⚠ 這站有 JS 動畫（motion-v）

實測判定 **`partial`**：CSS 動畫可完整複製，但原站另外用了
**motion-v**（Motion 的 Vue 版）做捲動觸發與元素編排。

拆解器抓得到終點樣式，**抓不到觸發時機與編排邏輯**。
上面的 `mp-stagger-in` 是用純 CSS 重現的近似版本——
真正的原站是 JS 逐一計算延遲。

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; transition: none !important; }
  .reveal { clip-path: inset(0); }   /* 直接顯示終點狀態 */
}
```

### 輸入框

```css
[data-comp="input"] {
  background: #08090A;
  color: #F7F8F8;
  border: none;
  border-radius: 8px;
  padding: 8px 12px;
  box-shadow: inset 0 0 0 1px #23252A;
}
[data-comp="input"]:focus {
  outline: none;
  box-shadow: inset 0 0 0 1px #4A4E57;
}
```

---

## Do's and Don'ts

**Do**

- 用 `inset 0 0 0 1px` 做分層，不用 border
- 底色四階都在 `#08` ~ `#12` 之間
- 標題字重 510/590，字距 `-0.022em`
- 主要 CTA 用最亮的白，不用品牌色
- 動效控制在 `.1s ~ .16s`

**Don't**

```text
/* ✗ 這些會讓它變成一般的深色網站 */
background: #1A1A1A;                      /* 底色太亮 */
border: 2px solid #444;                   /* 描邊太粗太亮，這個風格只用 1px 極低對比 */
font-weight: 700;                         /* 太粗太商業 */
letter-spacing: normal;                   /* 大標題不收字距 */
box-shadow: 0 4px 20px rgba(0,0,0,.5);    /* 深色介面用大陰影看不出來 */
color: #7C3AED;                           /* 品牌色當主視覺 */
```

- 不要用發光（glow）效果——那是 cyberpunk，不是這個
- 不要讓強調色進入按鈕／連結／標籤的配色。⚠ 但它們**不是「只屬於插圖」**：
  `#F79CE0` 與 `#F7BF8B` 是程式碼區塊的 token，`#E4F222` 是推薦卡底色
- 不要用純白 `#FFF` 當內文色，太刺眼

## 已知限制

- **需要可變字體**才能用 510/590 字重。退回靜態字體時用 500/600，但質感會差一截
- 四階近黑在校色不準的螢幕上可能完全看不出差別，分層會全靠描邊
- 極低對比的描邊（`#23252A` vs `#08090A`）在亮環境下幾乎不可見
- Berkeley Mono 是商業字型，替代用 JetBrains Mono
---

## 深淺主題（probe-theme 實測）

原站**有雙主題**（`dualTheme: true`），切換方式：`[data-theme="light"]`，
且 `prefersColorScheme: true`（也吃系統偏好）。`storageKeys` 為空。

| | 底色 | 文字 | isDark |
|---|---|---|---|
| 淺色 | **`#FFFFFF`** | **`#282A30`** | false |
| 深色 | **`#08090A`** | **`#F7F8F8`** | true |

> 🔴 **`bundles/midnight-precision` 的舊 README 白紙黑字寫 Linear
> 「沒有淺色模式」，那是錯的。** 而且同一份 README 的「已知限制」
> 又同時在描述「原站的淺色模式看起來比深色平」——
> **一份文件裡兩句話互相矛盾，代表兩句都不是量出來的。**
> 2026-08-29 以 probe 實測為準更正。

```css
:root,
[data-theme="light"] {
  --color-bg:  #FFFFFF;
  --color-ink: #282A30;
}

[data-theme="dark"] {
  --color-bg:  #08090A;
  --color-ink: #F7F8F8;
}
```

> 🟡 **probe 只量到 bg 與 ink 這 4 個值。**
> 其餘 token（邊框、次要文字、卡片底、強調色、語法高亮）
> **原站的淺色版沒有被量到**，bundle 裡那些淺色值**全部是補的**。
> 需要在兩種模式下各自檢查對比，**不要直接反轉色值** ——
> 深色模式的邊框通常要比淺色模式更亮一階才看得見。

---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **640px**
  - 一行欄數 2 → 4 (div.Jmh1Wq_inner)
  - h1 字級 38px → 56px
- **768px**
  - nav 方向 column → row
- **1024px**
  - 一行欄數 4 → 6 (div.Jmh1Wq_inner)
  - h1 字級 56px → 64px

一行欄數：390px = 2　768px = 4　1440px = 6

---

## 互動元件

**已人工複驗（2026-08-22）。** 探測器原本回報的兩筆有一筆是假的。

### ❌ 原本記錄的「Modal 1440×900 無特殊樣式」是誤判

那是一個 `transparent` 的全螢幕定位殼，不是 Modal。已刪除。

### ✅ 導覽下拉（觸發：Product / Resources）

真正的面板是 `.TZTsQG_viewport`，人工點開後量到：

```css
.nav-dropdown-viewport {
  background: rgba(8, 9, 10, 0.9);        /* 頁面底色 90% 不透明 */
  -webkit-backdrop-filter: blur(32px);
  backdrop-filter: blur(32px);            /* ⚠ 這是關鍵，不是普通半透明 */
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 14px;                    /* 比卡片的 12px 大一階 */
  box-shadow: 0 8px 32px rgb(8, 9, 10);   /* 陰影用純底色，不是黑 */

  /* 面板尺寸會隨內容變化，而且是動畫過渡的 */
  transition: height .22s, width .22s;
  animation: scaleIn;                     /* 進場：縮放淡入 */
}
```

內容區 839×263，`padding: 8px`，本身透明（底色畫在 viewport 那層）。

**三個值得抄的細節：**

1. **陰影顏色用 `rgb(8,9,10)` 而不是 `rgba(0,0,0,.5)`** —— 深色介面上
   純黑陰影看不出來，用比底色再深一點的實色才有層次
2. **`transition: height, width`** —— 切換 Product / Resources 時面板
   尺寸平滑變形，不是瞬間跳換
3. **圓角 14px 比卡片 12px 大** —— 浮層比內容層更圓，是刻意的層級語彙

⚠ 量測時要等進場動畫跑完。剛點開時 `opacity: 0`、尺寸 18×18，
太早量會拿到動畫中間值。

⚠ 數值是 1440×900 視窗量到的，行動版不同。

---

## 內頁版面（probe-pages 實測）

走訪 4 個路徑：`/`、`/homepage`、`/customers`、`/pricing`。
**骨架完全一樣、內容尺度不一樣：**

| 項目 | `/` | `/customers` | `/pricing` |
|---|---|---|---|
| 主容器 | 1440px (100%) | 同左 | 同左 |
| header / nav / footer | 73px / 72px `static` / 494px | **完全相同** | **完全相同** |
| **h1** | **64px** | **48px** | **48px** |
| **h2** | 48px × 8 | **72px × 1** ⬅ 比 h1 大 | **72px × 1** |
| h3 | 20px × 6 | 13px × 5 | 24px × 9 |
| 行寬 measure | 557 | **1282** | `null` |
| 文字量 | 8073 | 4217 | 2649 |

**三條規則：**

1. **只有首頁 h1 是 64px**，內頁一律 48px。
2. **內頁的 h2（72px）比 h1（48px）大。** 內頁 h1 是頁面標題，
   h2 才是視覺主角（大數字／大引言）。**不要照抄「h1 一定最大」。**
3. **`<nav>` 是 `static` 不是 sticky**，四頁一致。

⚠ `/homepage` 與 `/` 是同一頁的兩個網址（文字量 8073 vs 8075），
所以內頁樣本數是 **2** 不是 3。

---

## 互動元件（補充：probe-interactive 2026-08-29 的兩個新發現）

上一節的導覽下拉是 2026-08-22 人工複驗的結果，仍然有效。
新版 probe 另外抓到 10 個候選，**8 個 `looksReal: false`**，
2 個為 true 且**回查 `styles.css` 確認是第一方樣式**：

### 1. Grain 顆粒疊層

```css
/* 原站：.SPbJba_grain + .SPbJba_grainSubtle + .WS84WW_grainOverlay */
.grain {
  position: absolute; inset: 0;
  pointer-events: none;
  border-radius: inherit;
  opacity: .6;                    /* .SPbJba_grainSubtle（基底 .grain 是 .9） */
  z-index: 2;                     /* .WS84WW_grainOverlay */
  mix-blend-mode: overlay;        /* ⬅ 關鍵：不是普通半透明疊圖 */
  background-size: 256px 256px;
  background-image: url(…/grain-default.png);
}
.grain::after { content: ""; position: absolute; inset: 0;
  border-radius: inherit; background: #ffffff0f; }
```

⚠ 原站的顆粒是外部 PNG。`bundles/midnight-precision` 改用 SVG
`feTurbulence` 就地產生，避免外部資源依賴（KNOWN-ISSUES #1）。

### 2. Shine 游標邊框高光

```css
/* 原站：.Fzcv4W_shine + .WS84WW_shine */
.shine {
  --shine-beam-length: 200px;
  position: absolute; inset: 0;
  pointer-events: none;
  border: 1px solid rgba(255, 255, 255, .08);   /* --color-border-translucent-strong */
  border-radius: 12px;                           /* --app-radius */
  mask-image: radial-gradient(
    ellipse var(--shine-beam-length) var(--shine-beam-length)
    at var(--mask-x) var(--mask-y),
    #000 0%, #0009 30%, #0003 50%, #0000 70%);
}
```

**整圈 1px 白 8% 描邊被 radial-gradient 遮罩切掉，只有游標附近亮起來。**
`--mask-x` / `--mask-y` 由 JS 在 `pointermove` 時更新。

⚠ **probe 只量得到 border 與 radius，量不到 `mask-image`。**
這一段是回原站 CSS 才補上的 —— probe 資料是線索不是結論。

### ❌ 八個誤判的共同特徵

`div[role=presentation]` 1440×900 `fixed`（尺寸等於視窗的定位殼）、
產品 demo 內部的 `textarea` 與 `span`、按鈕本身而非它打開的面板。

> ⚠️ **這站首頁嵌了一整個產品 UI 的互動 demo**，
> 所以 probe 點到的多半是 demo 內部的元素，不是網站的浮層元件。

---

## 已知的來源資料限制

- **`sampleHealth`：按鈕只抽到 4 個，原始碼有 24 個線索。**
  依 G-7 停下來查證的結果：抽到的 4 個 `cls` 全是 Linear 自己的
  CSS Modules hash（`S36ykG_root`、`_1uFtza_labelButton`），
  第三方名稱（`mkto`/`geo-`/`onetrust`/`intercom`）**0 命中**；
  `viewport.png` 目視無 modal / 遮罩 / 外部聊天機器人。
  → **抽到的 4 個乾淨可信，但「按鈕變體只有 4 種」這個推論不成立。**
- **擷取器排除了 3 類「第三方」：`qM9FAa_chatInput`、`KFZpfa_chatBox`、
  `GkoSzG_chat` —— 但這三個其實是 Linear 產品 demo 裡的聊天介面**
  （class 名是 Linear 自己的 hash），**擷取器誤殺了第一方元件**。
  Linear 的「訊息／聊天」類元件因此在本規格裡是缺的。
- **淺色模式只量到 bg (`#FFFFFF`) 與 ink (`#282A30`)**，
  其餘（surface / border / 次要文字 / 強調色 / 語法高亮）**全部是補的**。
- **內頁版面樣本數是 2**（`/customers`、`/pricing`）。

---

## 2026-08-29 重建的更正紀錄

| # | 初版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 語法高亮 `#C792EA` / `#C3E88D` / `#F78C6C` / `#82AAFF` | **四個在原站命中數都是 0**。原站是 `--token-*` 一整組（keyword `#F79CE0`、string `#FFDF9F`、constant `#8FA6FF`、variable `#F7BF8B`、entity `#83DCDC`、punctuation `#D2D7DE`、text `#E2E4E7`、comment `#8B93A1`） | 那四個是 **Material Palenight 的預設色**，憑印象填的。深色底上「看起來像那麼回事」所以沒被發現 |
| 2 | 成功綠 `#4CB782` | 原站命中 **0** 次；原站 `--color-green` 是 **`#27A644`** | 同上，是「深色 UI 常見的綠」不是這個站的。⚠ 但紅 `#EB5757` 與原站完全一致、黃 `#F2C94C` 查證後保留 —— **不要因為一個錯就刪整組**（G-8） |
| 3 | 強調色三色「只用在插圖與圖表，不參與介面配色」 | `#F79CE0` = `--token-keyword`、`#F7BF8B` = `--token-variable`，**兩個都在程式碼區塊裡**。只有 `#E4F222` 成立（推薦卡內聯底色，同組另有 `#1C85E8`） | 拿「看起來很跳」推論「一定不在介面裡」，**沒有查它們掛在哪個選擇器上** |
| 4 | 卡片圓角 `12px`（與面板共用 `xl`） | 7 個卡片樣本**全部 9px**，圓角分佈 9px 出現 **18 次**。12px 是**面板**的圓角（`--app-radius`） | 卡片與面板共用同一個 token。原站分得很清楚 |
| 5 | `22px` 列為正式的一階圓角 | **圓角分佈裡沒有 22px**；`styles.css` 的 13 個 `22px` 只有 1 個是 `border-radius` | **單一樣本的全稱推論**（G-7 同型）。⚠ 值真的存在，所以保留但降級標註 |
| 6 | （bundle 端）h1 用 `clamp(2.25rem, 6vw, 4rem)` | 實測是**階梯式**：<640px 38px、640~1024 56px、≥1024 64px。舊 clamp 在 768px 算出 46px，差 10px | 「大標題該用 clamp」是通則，但沒有量原站是不是流體 |
| 7 | （bundle 端）`.mp-nav` 無響應式規則 | 實測 **768px 時 nav 方向 `column` → `row`** | 沒跑 probe-responsive |

**已核對後確認無矛盾**（查過沒問題，不是沒查）：

底色 `#08090A` = 原站 `--color-bg-primary` **完全一致**；
描邊 `#23252A` = `--color-border-primary` **完全一致**；
文字四階 `#F7F8F8` / `#D0D6E0` / `#8A8F98` / `#62666D`
= `--color-text-primary/secondary/tertiary/quaternary` **四個全對**；
主要行動色 `#E5E5E6` = 兩個 invert 按鈕實測底色 `rgb(229,229,230)`；
按鈕 pill（4 個樣本中 3 個，分佈 111 次）；字重 510/590；
字距 `-1.408px @64px` = 精確的 `-0.022em`；`line-height: 1`；
字體 Inter Variable(361) + Berkeley Mono(105)；
動效曲線 `cubic-bezier(.25,.46,.45,.94)`（transition top8 有 6 名用它，
`.1s` 187 次、`.16s` 26 次）；
inset 描邊系列（`rgb(35,37,42) inset` 3 次、`rgba(255,255,255,.05) inset` 4 次、
`rgba(255,255,255,.08) .5px inset` 5 次）；
間距基數 4px（8:233 / 4:180 / 6:140 / 12:63）；
容器 `containerMaxWidth: 1439`；
雙主題 `dualTheme: true` 與四個色值 —— **全部成立**。
