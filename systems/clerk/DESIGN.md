---
version: alpha
name: Settle Curve
themeReinterpretation: false
description: '曲線不是挑出來的，是彈簧算出來的。拆解自 clerk.com 首頁，擷取 2026-11-11，風格分類 spring-eased 第 1 份（新分類）。缺口：_gap-2026-11-09.sh BT 組 linear( 多停點 bundle=0／capture=34，多半是 Open Props 帶進來的 --ease-spring-* 宣告。選站：_spring-live-2026-11-11.mjs 掃 50 站，只數「可見元素 computed transition/animation-timing-function 含 ≥3 停點 linear()」：open-props 10（曲線展示夾具，非 UI）、nerdy.dev 17（既有 capture 網域）、clerk.com 20、deno 9（單一 CTA）、todoist 2；raycast／vercel／joshwcomeau／notion／motion.dev 只有宣告、頁面上 0 個元素在用（G-203）。clerk 的曲線有兩批：樣式表裡 11 條 Tailwind 任意值工具類（選擇器留著原始參數，例 .motion-safe:[transition:opacity_spring(0.08,0)]，_spring-fit 以 spring(visualDuration,bounce) 解析解重算 11/11 誤差 ≤ 0.0021）；首頁真的在動的 20 個元素用的是 page.html inline style（8 條，參數未寫，格點反推誤差 ≤ 0.004）。原站 reduce 下 20 個 inline 元素 transition 全關（_se-orig 實測）。主張 12 條（_se-claims），負向控制 15/15（_se-negctl，code_freeze_guard 包著跑）。'
colors:
  primary: "#131316"
  secondary: "#42434D"
  neutral: "#5E5F6E"
  background: "#F7F7F8"
  surface: "#FFFFFF"
  surfaceAlt: "#EEEEF0"
  surfaceInverse: "#131316"
  text: "#131316"
  ink: "#131316"
  heading: "#131316"
  muted: "#5E5F6E"
  border: "#D9D9DE"
  borderStrong: "#2F3037"
  focus: "#131316"
  action: "#2F3037"
  onAction: "#FFFFFF"
  gray300: "#B7B8C2"
  gray400: "#9394A1"
  gray500: "#747686"
  gray900: "#212126"
typography:
  h1:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 56px
    fontWeight: 700
    lineHeight: 64px
    letterSpacing: -1.96px
  h2:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 32px
    fontWeight: 600
    lineHeight: 35.84px
    letterSpacing: -0.48px
  h3:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 13px
    fontWeight: 500
    lineHeight: 24px
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  small:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
  button:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", "Helvetica Neue", Arial, "PingFang TC", sans-serif'
    fontSize: 13px
    fontWeight: 500
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  2xl: 24px
  3xl: 32px
rounded:
  sm: 6px
  md: 8px
  lg: 12px
  xl: 16px
  pill: 9999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.pill}"
    padding: 0px 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 20px
---

# Settle Curve

> **曲線不是挑出來的，是彈簧算出來的。**

拆解自 clerk.com 首頁，擷取 2026-11-11。
風格分類 `spring-eased` —— **第 1 份**（新分類）。bundle 名 `settle-curve`。

完整選站紀錄、原站實測、偏離：`bundles/settle-curve/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| Tailwind 任意值 `[transition:opacity_spring(0.08,0)]` 建置期展開成 `transition: opacity .2s linear(0 0%, 0.6409 16.6667%, …)`（11 條，選擇器保留參數）| 7 條有名字的 token `--se-ease-{quick,quick-bounce,fade,press,std,std-bounce,slow}`，停點**逐字抄** | ① ② |
| 參數是 `spring(visualDuration, bounce)`：ω0 = 2π ÷ (1.2 × vd)、ζ = 1 − bounce；transition 時長比 vd 長（多出的是收尾）| 每條 token 配一個 `--se-dur-*`，元件必須成對用 | ② ⑤ |
| 首頁 hero：按鈕按壓 `--prompt-press`（`@property <number>`），`300ms linear(…1.0098…)` | `.se-prompt__action { scale: var(--se-press) }`＋`@property --se-press`，`press` 曲線 | ⑥ |
| 頭像泡泡疊 `translate: calc(i × --bubble-step)`，`350ms` 回彈 1.0222 | `.se-bubbles > span`，hover 散開，`std-bounce` | ⑦ |
| 標籤交換：opacity／filter／scale 共用一條**不回彈**曲線（峰值 1.0000）| `.se-prompt__idle／__done`，`fade` | ④ |
| 手風琴 `group-data-[expanded=true]/disc:[transition:grid-template-rows_spring(0.3,0)…]` | `.se-disc__body` `0fr → 1fr`，`slow` | ⑩ |
| 卡片 `group-hover:[transition:…scale_spring(0.12,0.3)_80ms]` | `.se-card:hover .se-card__icon`，`quick-bounce`，延遲 80ms | ③ |
| 樣式表那批包在 `motion-safe:`＝`@media (prefers-reduced-motion: no-preference)`；inline 那批由祖先的 `motion-reduce:transition-none!`／`motion-reduce:**:transition-none!`（`!important` 蓋掉 inline）關掉 | 全部包在同一個 media query 裡，reduce 下**沒有 transition** | ⑧ |

⚠️ **為什麼不能用 cubic-bezier 近似**：cubic-bezier 最多過衝一次、而且形狀跟時長無關 —— 改時長就要重調控制點。彈簧取樣的 `linear()` 是「同一組物理參數在這個時長下的位置」，`quick-bounce` 的 1.046 → 1.0232 → 1.0025 那種越過再落回，cubic-bezier 畫不出來。

## 特徵 CSS（探針槽位）

```css
:root {
  --se-dur-press: .3s;
  --se-ease-press: linear(0, 0.3763, 0.782, 0.9614, 1.0079, 1.0098, 1.0045, 1.0012, 1.0001, 1);
  --se-dur-std: .35s;
  --se-ease-std: linear(0, .2466, .5674, .7783, .8933, .9507, .9778, .9902, .9958, .9982, .9992, 1);
  --se-dur-quick-bounce: .2s;
  --se-ease-quick-bounce: linear(0 0%, 0.5115 16.6667%, 0.9515 33.3333%, 1.046 50%, 1.0232 66.6667%, 1.0025 83.3333%, 1 100%);
}
@property --se-press { syntax: "<number>"; inherits: true; initial-value: 1; }
/* 按鈕：原站 hero 的動作鈕（gray-800 膠囊、白字 13/500）；按壓縮到 .94、放開回彈 */
.btn, [data-comp="button"] { background-color: #2F3037; color: #FFFFFF; border-radius: 9999px; padding: 0 12px; font: 500 13px/30px ui-sans-serif, system-ui, sans-serif; border: 0; scale: var(--se-press); }
.btn:active, [data-comp="button"]:active { --se-press: .94; }
.btn:hover, [data-comp="button"]:hover { translate: 0 -1px; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid #131316; outline-offset: 2px; }
/* 卡片：白底、0.5px 描邊陰影、圓角 12 */
.card, [data-comp="card"] { background-color: #FFFFFF; color: #131316; border-radius: 12px; padding: 20px; box-shadow: 0 0 0 .5px #D9D9DE, 0 1px 2px rgb(0 0 0 / .06); }
/* panel：原站產品格的框架選擇磚（「Next.js」那排）—— gray-950 底、1px gray-800 邊框、無圓角（computed buttons[2]）*/
.panel, [data-comp="panel"] { background-color: #131316; color: #FFFFFF; border: 1px solid #2F3037; border-radius: 0; padding: 32px 0; }
/* figure：原站 32px 圖示格 —— bg-gray-900/10 ＋ inset-ring-1 gray-900/10（class 逐字 `inset-ring-1 inset-ring-gray-900/10`）*/
.figure, [data-comp="figure"] { background-color: rgb(33 33 38 / .1); border-radius: 12px; box-shadow: inset 0 0 0 1px rgb(33 33 38 / .1); }
.link, [data-comp="link"] { color: #131316; text-decoration: underline; text-underline-offset: 3px; }
@media (prefers-reduced-motion: no-preference) {
  .btn, [data-comp="button"] { transition: --se-press var(--se-dur-press) var(--se-ease-press), translate var(--se-dur-std) var(--se-ease-std); }
  .card, [data-comp="card"] { transition: box-shadow var(--se-dur-std) var(--se-ease-std); }
}
```

## 四條紅線

1. **曲線只能是 `--se-ease-*`** —— 元件 CSS 不准寫 `cubic-bezier(`、`linear(` 數字、`ease` 關鍵字（⑪，植入 `handease` 紅 ⑪；JS 輸出 inline transition 植入 `inlinejs` 紅 ③）
2. **回彈只給位移／縮放；opacity、filter 用不回彈的** —— opacity 過衝會被夾成 1，看起來是「停住再動」（④，植入 `fadebounce`／`movenobnc`）
3. **時長與曲線成對** —— 曲線是在那個時長下取樣的（⑤，植入 `durmix`）
4. **全部包在 `prefers-reduced-motion: no-preference`** —— reduce 下沒有 transition，不是換成短動畫（⑧，植入 `nomotiongate`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `transition: translate var(--se-dur-std-bounce) var(--se-ease-std-bounce)` | `transition: translate .35s cubic-bezier(.34,1.56,.64,1)`（手調假回彈）|
| 按壓走 `@property` 註冊的 `--se-press`，`scale: var(--se-press)` | 沒註冊就 transition 自訂屬性（離散切換，曲線不會被用到 —— 植入 `noprop` 紅 ⑥）|
| 淡入淡出用 `fade`／`quick` | 淡入淡出用 `press`（回彈）|
| 換時長 ⇒ 換一條在那個時長下取樣的曲線 | 只改 `--se-dur-*`、曲線不動 |
| 不支援 `linear()` 的瀏覽器退回 `--se-ease-fallback` | 讓整條 transition 宣告失效 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 找不到彩色 accent | 屬實：首頁 computed 全是冷灰；`--color-purple-500 #6C47FF` 在 CSS 19 處、computed 0 處 | 不捏造 accent；`primary` 用 gray-950 |
| 2 個按鈕對比 < 4.5（「Prompt copied…」1.00、「Support」1.31）| 前者是 hero 動作鈕兩個標籤**疊在同一格**，隱藏那個 opacity 0；後者是 pill 內的圖示按鈕，字是 SVG | 量測取到不可見的那層；本份 ⑥ 量的是可見的那顆 |
| 間距尺標含 17（computed spacing 出現 56 次）| 不是 `--spacing .25rem` 的倍數；**來源元素未查** | 不收進尺標 |
| 7 組自訂動畫（fade-in／letter-reveal／blink／float／marquee／tabs-fade-*）| keyframes 動畫，曲線是預設 ease；與本分類（transition 的彈簧曲線）無關 | 不收 |
| canvas 1 | `<canvas class="absolute inset-0" width=400 height=566 aria-hidden>`，**畫什麼未查** | 程式繪圖，不屬於設計系統 |
| inset 陰影 | 玻璃膠囊的 `0 .5px 0 0 rgb(255 255 255/.7) inset` 高光 | 本份膠囊收了外陰影 `--glass-shadow-light`（逐字），內高光只在暗色加 |
| 雙主題 | `theme-modes.json`：`.dark` class 切換，不讀 `prefers-color-scheme` | 同機制：祖先掛 `.dark` |
| 字型 suisse／geistNumbers／soehneMono | 商用 | `.no-webfonts`，用原站 Tailwind 退路堆疊 |
| 卡片 borderRadius `2.22222% / 2.03046%` | `computed.json` 前幾張卡片 `cls: w-full`、352×385、底色透明、6 層 .024 疊陰影；百分比圓角＝固定 px 除以各自尺寸的結果（橫向都是 2.22222%），**對應的 px 值未查** | 卡片用 draft radius 12 |
