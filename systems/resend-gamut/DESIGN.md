---
version: alpha
name: Gamut Lift
themeReinterpretation: false
description: '每個色先有一個 sRGB 值（地板），P3 螢幕再換成同一個色的廣色域版本（升級）。換的只有 token 的值：@supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { :root, .light, .light-theme { --green-a10: color(display-p3 …) } } }；元件 CSS 一條都不進分級、0 個顏色字面值。tokens/gamut.css 由 _gg-tokens 從原站 styles.css 逐字抄（Radix 透明度階 8 組 × 淺深 × 兩個色域，p3 段 168 個宣告，每個都有同選擇器的地板）。原站 resend.com 36 個 color-gamut 條件、432 個 p3 token、條件內非自訂屬性 0；_gm-live 在 p3 模擬下 2,519 個元素裡 521 個上色值改變。'
colors:
  primary: "#FFFFFF"
  secondary: "#3B9EFF"
  tertiary: "#43FEA4"
  neutral: "#A0A0A0"
  background: "#000000"
  surface: "#000000"
  surfaceAlt: "#141517"
  text: "#F0F0F0"
  ink: "#F0F0F0"
  heading: "#F0F0F0"
  muted: "#A0A0A0"
  line: "#D6EBFD30"
  focus: "#3B9EFF"
  action: "#FFFFFF"
  onAction: "#000000"
  link: "#F0F0F0"
  accent: "#43FEA4"
typography:
  h1:
    fontFamily: '"DM Serif Display", "Iowan Old Style", Georgia, serif'
    fontSize: 96px
    fontWeight: 400
    lineHeight: 96px
    letterSpacing: -0.96px
  h2:
    fontFamily: '"DM Serif Display", "Iowan Old Style", Georgia, serif'
    fontSize: 76.8px
    fontWeight: 400
    lineHeight: 76.8px
  h3:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 500
    lineHeight: 20px
  body:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: '"Inter", ui-sans-serif, system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 600
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
rounded:
  none: 0px
  sm: 6px
  md: 8px
  lg: 16px
  xl: 24px
  full: 999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "#000000"
    rounded: "{rounded.lg}"
    padding: 0px 16px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 24px
---

# Gamut Lift

> **每個色先有一個 sRGB 值（地板），P3 螢幕再換成同一個色的廣色域版本（升級）。換的只有 token 的值 —— 元件 CSS 一條都不進分級、一個顏色字面值都沒有。**

拆解自 [resend.com](https://api.example.com/)（Resend 首頁），擷取 2026-12-02（深色為主；淺色走原站 `.light-theme` 那一組值）。風格分類 `gamut-graded` —— **第 1 份（新分類）**。bundle 名 `gamut-lift`，capture slug `resend-gamut`。

## 為什麼開這個分類、為什麼是這站（G-19／G-25）

12-01 `focal-framed` 2/2 之後配額全滿。11-30 那張缺口表剩下的 🔴（caret-color、image-set、tab-size、text-emphasis）BACKLOG 早判過「單站來源」，所以換一批沒量過的列：`bash scripts/_gap-2026-12-02.sh`（30 列＋對照組 line-height）。

| 列 | bundle | capture | 判讀 |
|---|---|---|---|
| `color-gamut`／`display-p3` | 6（snap-compass 5 是附帶、fluid-measure 1）| 1,756 | 量差大，且 bundle 側沒有一份是「為了它」|
| `font-palette` | 0 | 72 | ⚠ 假命中：`all: unset` 展開出來的 `font-palette: unset`（raw 模式不濾 unset）|
| `dynamic-range` | 1 | 79 | ⚠ 同上，`dynamic-range-limit: unset` |
| `field-sizing` | 1 | 12 | 太小 |

CSS 文字裡有 ≠ 頁面上有（G-203）⇒ `node scripts/_gm-live-2026-12-02.mjs` 真瀏覽器 20 站（self-test 3/3），在 CDP `Emulation.setEmulatedMedia` 的 `color-gamut: srgb` 與 `p3` 下各掃一次，主指標 **FLIP**＝上色 computed 值不同的元素數：

| 站 | FLIP | GATE | GVARS | GPROPS | 備註 |
|---|---|---|---|---|---|
| **resend.com** | **521**／2,519 | 36 | 432 | 0 | 分級全在 token 層 |
| radix-ui.com/colors | 1,460 | 4 | 1,575 | 0 | 色票文件頁本身；網域已被 `radix-input` 用過 |
| open-props.style | 124 | 4 | 4 | 2 | 條件是 `(dynamic-range: high) or (color-gamut: p3)` |
| nextjs.org | 3 | 2 | 152 | 0 | 宣告很多、頁上幾乎沒讀 |
| tailwindcss.com／ui.shadcn.com／evilmartians.com | 0／0／294* | 0 | 0 | 0 | 直接寫 oklch、不分級（*evilmartians 的 294 是 DOM 在兩次掃描間變了）|
| webkit.org、stripe、arc、svelte、react.dev… | 0～3 | 0 | 0 | 0 | |

## 原站實測（`node scripts/_rg-orig-2026-12-02.mjs`，讀 capture 的 styles.css）

- `@media (color-gamut: p3)` **36 個**，每個都包在 `@supports (color:color(display-p3 1 1 1))` 裡；條件內 **432 個自訂屬性、0 個非自訂屬性**；條件外寫 `display-p3` 字面值 **0**
- 432 個全是 Radix 的**透明度階**（`--slate-a1`…`--slate-a12` 等 19 組；green、black 各 12、其餘 24＝淺深兩組），每個都有**同選擇器、同名**的 sRGB 地板（配對 432/432）
- p3 值換回 sRGB 會超出 [0,1] 的 **311 個**；432 對裡 **311 對 alpha 也不同**（`--slate-a11` 深色 `#f1f7feb5`＝.71 → `/.708`）
- 把 p3 值壓回 sRGB 再跟地板比（ΔE OK ×100）：中位 1.73、p90 5.85。依地板彩度分：中性（C<.04）59 個、超出 22、ΔE 中位 0.44；中彩 77 個、超出 27、2.46；高彩 296 個、超出 262、1.93
- **原站不是每個色都分級**：Resend 自有的 `--gray-a*`／`--gray-N`（`var(--gray-a2)` 在 page.html 60 次＋styles.css 66 次，是最常讀的一組）只有 sRGB —— 本份照抄、不替它補
- 淺色的 green 是別名：`:root:not(.dark), .light-theme { --green-aN: var(--grass-aN) }`，跟著 grass 分級
- 原站卡片的框是「外層 1px padding ＋ `linear-gradient(in oklab, slate-a6, slate-a4)`」；p3 模擬下 computed 變成 `linear-gradient(color(display-p3 …), …)` —— `in oklab` 不見了，因為非舊式色的預設內插空間就是 oklab

## 特徵 CSS（探針槽位）

`.btn` 對應頁首白底黑字膠囊（`--bg-brand`）；`.card` 對應 24px 圓角的卡片，框是 slate-a6 → slate-a4 的 oklab 漸層（原站用外層 1px padding 做，這裡用 border-box 背景寫成一條規則，畫面等價）；`.link` 是正文裡的白字連結。分級本身寫在最後兩條：地板一條、升級一條，只碰 token。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 16px; border: 2px solid transparent; border-radius: 16px; background-color: #FFFFFF; color: #000000; font-size: 14px; font-weight: 600; box-shadow: 0 1px 3px #0000001a, 0 1px 2px #0000000d; }
.btn:hover, [data-comp="button"]:hover { background-color: #F0F0F0; }
.link, [data-comp="link"] { color: #F0F0F0; text-decoration: underline; text-underline-offset: 3px; }
.card, [data-comp="card"] { color: #F0F0F0; border: 1px solid transparent; border-radius: 24px; padding: 24px; background: linear-gradient(#000000, #000000) padding-box, linear-gradient(in oklab, #D6EBFD30, #D3EDF81D) border-box; }
.panel, [data-comp="panel"] { background-color: #141517; color: #F0F0F0; border-radius: 24px; }
.input, [data-comp="input"] { padding: 8px 12px; border: 1px solid #D6EBFD30; border-radius: 8px; background-color: transparent; color: #F0F0F0; font-size: 14px; }
.dark { --green-a10: #43fea4ab; }
@supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { .dark { --green-a10: color(display-p3 .506 1 .682/.66); } } }
```

⚠ verify 報「特徵 CSS 缺少互動位移 transform」：原站唯一帶 transform 的互動規則是 `.fullHoverCard:hover::before { scale(1.05) }`，而 `fullHoverCard` 在首頁 page.html 出現 **0 次**（全站共用樣式表、別頁的元件）。首頁的按鈕 hover 只換底色與框色 —— 不補位移（G-229④：不留原站沒有的按壓效果）。

## 五條紅線

1. **地板永遠在**：每個 p3 宣告在同一個選擇器都有 sRGB 宣告（G4：168/168）；sRGB 模擬下 0 個元素拿到 `display-p3`／`oklch`（G1）
2. **升級只換 token**：`color-gamut` 條件 14 個、條件內非自訂屬性 0（G7a）；元件＋角色層顏色字面值只有 `--color-white`／`--color-black` 兩個（G3）
3. **兩層條件缺一不可**：`@supports` 擋「認得 media query、不認得 `color()`」的瀏覽器 —— 自訂屬性不在解析時驗值，條件內換成算不出來的值時，computed 是**父層的繼承值，不是地板**（G7b 反事實量到 `rgb(0,0,255)`）
4. **角色 token 宣告在每個主題 class 上**：`:root, .dark, .dark-theme, .light, .light-theme { --gl-text: var(--slate-a12) }`。只寫 `:root` ⇒ 深色頁裡的 `.light-theme` 孤島拿到的是根上解析好的深色值（G8 量孤島 10 對徽章＝淺色頁同色）
5. **漸層寫明內插空間**：`linear-gradient(in oklab, …)`。地板是舊式 `rgb()`，預設在 sRGB 內插；升級是 `color()`，預設 oklab ——不寫的話同一條漸層在兩種螢幕上走不同的中間色（G9）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `color: var(--gl-ok-ink)` | `color: color(display-p3 .4 1 .6)`（sRGB 螢幕由瀏覽器自己壓，壓法不一定是你要的）|
| 新增一組色：地板與升級各一段、同選擇器同名 | 只寫 p3 段、地板靠 `@supports not` 補（順序與特異性很容易反過來）|
| `@supports (color: color(display-p3 1 1 1)) { @media (color-gamut: p3) { … } }` | 只寫 `@media (color-gamut: p3)` |
| 中性灰不分級也可以（原站 `--gray-*` 就沒分）| 為了「一致」把每個灰都補一份 p3 —— 多一份要維護的數字，畫面沒有差 |
| 主題孤島用 `.light-theme`／`.dark-theme` | 只在 `:root` 宣告會 var() 別人的角色 token |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | 按鈕 9／卡片 10／原始碼線索 14，warnings 空 | 夠用 |
| cls 有沒有第三方名稱 | computed.json 按鈕樣本是 Tailwind utility；無 mkto／geo-／onetrust／truste_／intercom | 乾淨 |
| viewport.png | `claude -p` 讀 viewport＋整頁四段：無 modal、cookie 橫幅、聊天機器人 | 乾淨 |
| extract「2 個按鈕文字對比低於 4.5」| 「Get Started」#00A3FF 底白字在產品截圖（React Email 預覽）裡、「Intuitive analytics」是分頁卡 | 不收那兩顆；本份徽章與字的對比由 G11 量（深色最低 9.56、淺色 4.61）|
| 26 組 keyframes、canvas／video | 地球、hero 進場、shimmer —— 不是分級的範圍 | 不收 |
| 字型 | 標題 Domaine（Klim）、小標 ABC Favorit（Dinamo）是商用字；Inter、Commit Mono 是 OFL | 標題換 DM Serif Display、程式碼換 Geist Mono（Commit Mono 不在 Google Fonts）、Inter 照用，`embed-fonts.mjs` 內嵌 |
| 預覽圖看不到升級 | headless 截圖是 sRGB | 要在 P3 螢幕（近年的 Mac、iPhone）開 `examples/ui-kit.html`，色域面板會寫「拿到的是 P3 升級值」|
