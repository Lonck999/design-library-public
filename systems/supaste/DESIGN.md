---
version: alpha
name: Cobalt Vellum
description: 高飽和藍紫漸層開場、中段轉為近白灰的長頁；標題以 Inter Display 無襯線與 Instrument Serif 襯線同字級混排製造層次。
colors:
  primary: "#0080FF"
  primaryDeep: "#190096"
  primaryLight: "#78D2FF"
  accent: "#0080FF"
  background: "#F7F7F7"
  surface: "#FFFFFF"
  surfaceDark: "#000000"
  text: "#000000"
  textMuted: "#121212"
  onGradient: "#FFFFFF"
  onDark: "#FFFFFF"
  onPrimary: "#FFFFFF"
  border: "#E5E5E5"
  # ⚠ 原站量到的 #0000EE 已排除 —— 那是未套樣式的 Framer 徽章連結
  #   （瀏覽器預設連結藍，全站僅 2 次，對照黑色 167 次）。
  #   同源也污染了 typography.a（12px sans-serif），一併作廢。
gradients:
  # 🔴 漸層不會進 capture 的 colors.backgrounds 統計（README 第 250 行，
  #    SNES 那次踩過）。這組是全站最大的視覺元素，必須獨立記錄。
  hero: "linear-gradient(#190096 0%, #0080FF 21.09%, #78D2FF 52.67%)"
  fadeDown: "linear-gradient(#FFFFFF 0%, rgba(255,255,255,0) 100%)"
  fadeUp: "linear-gradient(rgba(255,255,255,0) 0%, #FFFFFF 100%)"
  chip: "linear-gradient(90deg, #0080FF 0%, #78D2FF 100%)"
typography:
  # 🔴 數值來自 scripts/_sup-probe.mjs 對凍結版 page.html 的實測，
  #    不是 capture 的 typography.elements —— 那份把按鈕全報成 12px、
  #    h1 報成 16px，與 CSS 統計矛盾（16px 出現 5 次、12px 只有 2 次）。
  #    根因：Framer 文字在 <p class="framer-text"> 且不帶自己的 font-size。
  display:
    fontFamily: Inter Display
    fontSize: 80px
    fontWeight: 700
    lineHeight: 1
  displaySerif:
    # 主標第二行改用襯線體斜體 —— 本系統的識別度所在
    fontFamily: Instrument Serif
    fontSize: 80px
    fontWeight: 400
    lineHeight: 1
  h2:
    fontFamily: Inter Display
    fontSize: 60px
    fontWeight: 700
    lineHeight: 1
  h3:
    fontFamily: Inter Display
    fontSize: 50px
    fontWeight: 700
    lineHeight: 1
  h4:
    fontFamily: Inter Display
    fontSize: 30px
    fontWeight: 700
    lineHeight: 1
  sectionLabel:
    fontFamily: Inter Display
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: Inter Display
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
  ui-label:
    fontFamily: Inter Display
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.2
  ui-small:
    fontFamily: Inter Display
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: 0px
  sm: 8px
  md: 20px
  pill: 30px
spacing:
  # 尺標基數 5（信心 0.78），階梯 5/6/10/15/20/24/28/40/60/100
  xs: 5px
  sm: 10px
  md: 15px
  lg: 20px
  xl: 40px
  xxl: 60px
  huge: 100px
  containerMaxWidth: 1200px
components:
  button:
    backgroundColor: "{colors.surfaceDark}"
    textColor: "{colors.onDark}"
    rounded: "{rounded.md}"
    padding: 15px 30px
    typography: "{typography.body}"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 8px 16px
    typography: "{typography.ui-small}"
  button-icon:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: 10px
    typography: "{typography.ui-small}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 20px
---

# Cobalt Vellum

拆解自 [supaste.app](https://api.example.com)（capture 凍結於 2026-09-03）。

> 🔴 **排版與底色數值都不是來自 `computed.json`。**
> capture 對這站失準三處（見下），數值改用 `scripts/_sup-probe.mjs`、
> `_sup-sig.mjs`、`_sup-rhythm.mjs` 對**凍結版 page.html** 實測取得。

## 這套系統在做什麼

**一個高飽和開場，接一段幾乎沒有顏色的長內文。**

全頁 17,016px 的底色節奏（每 400px 取樣，`_sup-rhythm.mjs`）：

```
y=0        漸層 #190096 → #0080FF → #78D2FF    首屏，白字
y=400      黑                                   導覽膠囊浮在漸層上
y=1200     白 → #F7F7F7                         內容區開始
y=5200     #F7F7F7   5600px（32.9%）            主功能區
y=10800    白        2000px
y=12800    漸層      800px                      定價區（第二次出現）
y=16000    黑        1016px                     頁尾
```

合計：`#F7F7F7` 54.1%｜白 28.2%｜漸層 9.4%｜黑 8.3%

**漸層只佔 9.4%，但它是使用者第一眼看到的全部。**
中段那 54% 的近白灰刻意不搶戲，把注意力交還給產品截圖與文字。

⚠️ 這也是為什麼定價區要把漸層**再拿出來用一次** ——
整頁只有兩處要求你做決定（下載、購買），兩處都用同一組漸層標記。

## 識別度：同字級的雙字族混排

首屏主標兩行，都是 80px、都是白色：

```
Copy once.        Inter Display 700    無襯線，直立，重
Reuse anytime.    Instrument Serif 400 襯線，斜體，輕
```

字級相同、顏色相同，靠**字族與字重的反差**讓第二行變成回應而不是延續。

⚠️ **把襯線行做小、改色、或換成同一個字族，這套系統就只剩一個漸層模板。**

## 字級階梯

```
80 → 60 → 50 → 30 → 20 → 16 → 14 → 12
```

30px 到 20px 斷得特別開，因為 20px 那級不是標題而是**區塊小標**
（原站也用 `<h1>`，語意上是 eyebrow）。獨立成 `sectionLabel`，
不要跟 `h4` 混用。

## 按鈕三種，差別在圓角不在顏色

| 用途 | 底色 | 圓角 | 內距 | 字級 |
|---|---|---|---|---|
| 主要 CTA | 黑 | 20px | 15px 30px | 16px |
| 次要 | 白 | 8px | 8px 16px | 12px |
| 圖示鈕 | 白 / 半透明白 | 30px | 10px | 12px |

**三種圓角在同一頁並存**（8 / 20 / 30）。這不是不一致，是尺寸訊號：
越圓＝越次要。

## 擷取器在這站失準（三處，均已查證）

Framer 的文字節點是 `<p class="framer-text">`，樣式由 CSS 變數與繼承決定，
節點本身多半不帶 `font-size`。加上漸層底是**絕對定位的兄弟層**，
不在內容的祖先鏈上：

| 欄位 | capture 說 | 實測 | 根因 |
|---|---|---|---|
| `h1` | 16px | 20px 與 80px 兩種 | 只取第一個實例，抓到區塊小標 |
| 按鈕 | 全部 12px | 12px 與 16px | 量到外層容器的繼承值 |
| `a` | 12px `#0000EE` | 不存在 | Framer 徽章，非本站設計 |
| 底色 | 白 | 首屏是漸層 | 漸層層是兄弟節點，沿 parent 爬不到 |

> ⚠️ **最後一項是本份最貴的教訓。**
> `colors.backgrounds` 的面積統計把 `#0080FF` 排在第五（13,267），
> 於是第一版 DESIGN.md 寫成「整站只有黑與白」——
> 但**漸層根本不進那份統計**。
> 我甚至在寫這份的同時引用了 `signature.css.gradients`，
> 卻沒把兩者對起來。詳見 AGENT-LESSONS G-79。

## 五項特徵 CSS 的處置（G-3）

`verify` 報缺 inset 陰影／box-shadow／hover／transform／漸層。
逐一實測（`_sup-sig.mjs`）後分成三類：

**真實設計 → 已寫進 token**
- 漸層 ×4：首屏 1560×1403、定價 1560×680、上下淡出遮罩、`5 spots left` 小標籤

**產品截圖內部 → 不複製**
- inset 陰影 `rgba(255,255,255,.2)`：在 1000×562 的模擬 macOS 視窗裡
  （附近文字「Supaste 09:41」），不是原站元件
- 兩處低對比按鈕（draft warning）：同一個模擬介面裡的
  `rgba(255,255,255,0.1)` 配白字

**Framer 建置器樣板 → 排除**
- `interactionStates` 全是 `a.framer-text:hover`
- `keyframes` 的 `__framer-loading-spin`
- 233 個 transform 絕大多數是 0.5px 級的排版微調

**「沒抓到卡片樣本」** —— 原站確實沒有傳統卡片。內容是滿版分段，
靠留白與底色切換分隔。`components.card` 依 20px 圓角補上供下游使用，
但原站沒有這個元件。

## 特徵 CSS

> ⚠️ 選擇器必須用探針頁的固定名稱（`.btn` / `.card` / `.panel` ＋
> `[data-comp=...]`）。第一版我用了 `.cv-hero`、`.cv-display` 這種自訂名，
> verify 報「有寫但在探針頁沒生效」—— **寫了但選不中，等於沒寫**。

```css
/* 主要 CTA：黑底白字，20px 圓角。
   原站的 hover 是整顆上浮，不是變色 —— 這套系統沒有 hover 色。 */
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 15px 30px;
  font-family: "Inter Display", sans-serif;
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: #FFFFFF;
  background: #000000;
  border: none;
  border-radius: 20px;
  cursor: pointer;
  transition: transform .25s ease, color .25s ease;
}
.btn:hover, [data-comp="button"]:hover,
.gds-button:hover, [data-comp="button-primary"]:hover {
  transform: translateY(-2px);
}

/* 面板＝開場漸層區。三個停駐點，21.09% 與 52.67% 不是均分 —— 
   藍紫在上緣壓得很緊，淺藍佔掉下半，所以視覺重心在頂部。 */
.panel, [data-comp="panel"] {
  padding: 60px 40px;
  color: #FFFFFF;
  border-radius: 20px;
  background: linear-gradient(#190096 0%, #0080FF 21.09%, #78D2FF 52.67%);
}

/* 首屏主標的雙字族混排 —— 本系統的識別度，不可省略。
   ⚠ 兩行字級完全相同，差別只在字族、字重、傾斜。 */
.panel h1, [data-comp="panel"] h1 {
  margin: 0;
  font-family: "Inter Display", sans-serif;
  font-size: 80px;
  font-weight: 700;
  line-height: 1;
  letter-spacing: -0.02em;
}
.panel h1 em, [data-comp="panel"] h1 em {
  font-family: "Instrument Serif", serif;
  font-weight: 400;
  font-style: italic;
  letter-spacing: 0;
}

/* 卡片：白底微陰影，靠在 #F7F7F7 的中段區上浮起來 */
.card, [data-comp="card"] {
  display: block;
  padding: 20px;
  color: #000000;
  background: #FFFFFF;
  border: 1px solid #E5E5E5;
  border-radius: 20px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, .04);
  transition: transform .25s ease, box-shadow .25s ease;
}
.card:hover, [data-comp="card"]:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(0, 0, 0, .08);
}

/* 產品截圖外框：模擬 macOS 視窗，內緣白色 inset 打亮 */
.figure, [data-comp="figure"] {
  margin: 0;
  padding: 0;
  border-radius: 20px;
  overflow: hidden;
  box-shadow:
    rgba(255, 255, 255, .2) 0 2px 4px 0 inset,
    rgba(255, 255, 255, .25) 0 4px 8px 0 inset,
    rgba(0, 0, 0, .12) 0 12px 32px 0;
}

/* 次要按鈕與圖示鈕：三段圓角制，越圓越次要 */
.input, [data-comp="input"] {
  padding: 8px 16px;
  font-family: "Inter Display", sans-serif;
  font-size: 12px;
  color: #000000;
  background: #FFFFFF;
  border: 1px solid #E5E5E5;
  border-radius: 8px;
}
.dialogue, [data-comp="dialogue"] {
  padding: 10px;
  color: #000000;
  background: #FFFFFF;
  border-radius: 30px;
}

/* 區塊之間用白色淡出遮罩銜接，不是硬切 */
.cv-fade-down { background: linear-gradient(#fff 0%, rgba(255,255,255,0) 100%); }
.cv-fade-up   { background: linear-gradient(rgba(255,255,255,0) 0%, #fff 100%); }
```

## 不要做的事

```css
/* ✗ 讓漸層佔滿全頁 —— 它只佔 9.4%，靠稀缺性標記「要做決定」的地方 */
body { background: linear-gradient(#190096, #78D2FF); }

/* ✗ 把中段的 #F7F7F7 改成純白 —— 那 54% 的微灰是讓截圖浮起來的底 */
.cv-section { background: #FFFFFF; }

/* ✗ 給襯線行上色或做小 —— 兩行必須同字級同色才成立 */
.cv-display--serif { font-size: 48px; color: #0080FF; }

/* ✗ 統一圓角 —— 三段圓角是刻意的層級訊號 */
.cv-btn, .cv-btn--minor, .cv-btn--icon { border-radius: 12px; }
```
