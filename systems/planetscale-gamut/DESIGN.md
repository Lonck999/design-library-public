---
version: alpha
name: Hex Floor
themeReinterpretation: false
description: '色盤只有 hex（地板）；分級發生在色盤上面那一層「色階別名」：--blue-600: var(--color-blue-600)，P3 螢幕再把 --blue-600 換成 oklch()。只換 sRGB 畫不出來的那幾階（20／79），灰與黃一階都不換；元件只讀角色、角色只讀色階，沒有人讀色盤。原站 planetscale.com 1 個 @media (color-gamut: p3)、24 個自訂屬性、0 個非自訂屬性、外層 0 個 @supports；其中 4 個升級 sRGB 本來就畫得出來（purple-600 ΔE 6.72、purple-700 10.14）—— 本份不收；另補 @supports (color: oklch(0% 0 0))。'
colors:
  primary: "#F35815"
  secondary: "#47B7F8"
  tertiary: "#FBCA00"
  neutral: "#A1A1A1"
  background: "#111111"
  surface: "#111111"
  surfaceAlt: "#1A1A1A"
  text: "#E1E1E1"
  ink: "#E1E1E1"
  heading: "#FFFFFF"
  muted: "#A1A1A1"
  line: "#C1C1C1"
  focus: "#1E9DE7"
  action: "#F35815"
  onAction: "#111111"
  link: "#47B7F8"
  accent: "#F35815"
typography:
  h1:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
  h2:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 24px
  h3:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
  body:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 16px
    fontWeight: 600
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 48px
rounded:
  none: 0px
  full: 9999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "#111111"
    rounded: "{rounded.none}"
    padding: 0px 16px
    height: 40px
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px
---

# Hex Floor

> **色盤只有 hex（地板）；分級發生在色盤上面那一層「色階別名」。P3 螢幕只換 sRGB 畫不出來的那幾階，灰與黃一階都不換；元件只讀角色、角色只讀色階，沒有人直接讀色盤。**

拆解自 [planetscale.com](https://api.example.com/)（PlanetScale 首頁），擷取 2026-12-03（深色截圖；淺色走原站 `:root` 那一組角色）。風格分類 `gamut-graded` —— **第 2 份（滿額 2/2）**。bundle 名 `hex-floor`，capture slug `planetscale-gamut`。

## 跟第 1 份 `gamut-lift`（resend.com）的分工（G-22／G-153）

| | gamut-lift | hex-floor（本份）|
|---|---|---|
| 分級的是什麼 | Radix **透明度階** `-a1`～`-a12`（168 個，alpha 跟著換）| **實心色階** `-50`～`-950`（20 個，沒有 alpha）—— BACKLOG 12-02 第 2 份表的第一列 |
| 地板寫在哪 | 每個 token 自己的 hex | **別名層**：`--blue-600: var(--color-blue-600)`，hex 在下面的色盤層；分級只換別名、色盤不動 |
| 升級的寫法 | `color(display-p3 r g b / a)` | `oklch(L C h)`（原站逐字）|
| 誰分級 | 每一組都分 | **只分 sRGB 畫不出來的**：灰 0/12、黃 0/11、綠 7/11、藍 5/11… |
| 讀取端的漏洞 | 無 | 原站 113 處直接讀色盤（h1 橘線、焦點框…）⇒ P3 螢幕上 h1 的橘與按鈕的橘不是同一個色；本份把色盤變私有 |

## 為什麼是這站（G-19／G-25）

`node scripts/_gm2-live-2026-12-03.mjs`（複製自 `_gm-live`，GVARS 多分 a＝透明度階、s＝實心階、o＝其他；分類用 data: 頁驗過 a1/s1/o1）真瀏覽器 40 站：

| 站 | FLIP | GATE | GVARS（a/s/o）| 備註 |
|---|---|---|---|---|
| **planetscale.com** | **119**／721 | 1 | 24（0/**24**/0）| 頁上的藍連結與橘按鈕真的在換；網域未用過 |
| vercel.com | 111* | 4 | 154（0/140/14）| *兩次掃描之間主題變了（DIFF 看到深淺互換）；網域已被 `geist-precision` 用過 |
| nextjs.org／v0.app | 3／0 | 2／4 | 152／304（實心 140／280）| 同一套 Geist，頁上幾乎沒讀 |
| clerk.com | 0 | 1 | 24（0/24/0）| 宣告了，首頁與 /docs 都沒讀 |
| open-props.style／linear.app | 124／4 | 4／1 | 4／2（o）| 條件是 `(dynamic-range: high) or (color-gamut: p3)` |
| workos、liveblocks、cal、dub、plain、zed、supabase、prisma… | 0 | 0 | 0 | 直接寫 oklch 不分級，或根本沒有 |

## 原站實測（`node scripts/_ps-orig-2026-12-03.mjs`，讀 capture 的 styles.css／page.html）

- **A** `@media (color-gamut: p3)` **1 個**，條件內自訂屬性 **24**、非自訂 **0**，外層 `@supports` **0**；條件外 oklch／display-p3 字面值 0
- **B** 色盤 79 個 `--color-*`（全 hex）；別名 79 個（`--red-50` 指向色盤沒有的階 ⇒ 解析不到，本份不收）。24 個升級裡 **20 個換回 sRGB 超出 [0,1]**、0 個超出 P3；4 個沒超出：`purple-600`（ΔE 6.72）、`purple-700`（10.14）、`blue-900`（3.58）、`green-200`（1.18）—— sRGB 畫得出來卻跟地板差這麼多，那不是同一個色的兩種表示。升級與地板 |ΔL| 最大 0.002、|Δh| 最大 0.1° —— 只動彩度
- 未分級的有彩階 41 個，C ≥ .15 的 7 個（red-400 .174、red-700 .202、orange-400、yellow-200/300、blue-700…）：彩度高不等於要分級 —— 原站只分「有更飽和版本的那幾階」
- **C** 扣掉別名區塊，**直接讀色盤** `var(--color-<hue>-N)` **113 處**，其中該階有分級、因此拿不到升級的 **64 處**（h1 `border-color: var(--color-orange-500)`、`.btn:focus` 的 `--color-blue-500`…）；讀別名層只有 **12 處**。按鈕底 `var(--color-orange)` → `--text-orange` → `--orange-500` 有升級 ⇒ **P3 螢幕上按鈕是 oklch 橘、h1 左線是 hex 橘**
- **D** 地板選擇器 `:root, .invert-color-mode`、升級 `:root, .light, .dark .invert-color-mode` —— 不一致（首頁 0 個 `.invert-color-mode`，量不到後果）

## 特徵 CSS（探針槽位）

`.btn` 對應「Get in touch」橘底直角鈕（本份字改近黑，見下表）；`.card` 對應客戶牆 1px 灰格；`.link` 是正文藍連結；`.panel` 是分頁面板的實線框。分級本身寫在最後三條：色盤、別名地板、升級 —— 只碰 token。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 0 16px; border: 2px solid #F35815; border-radius: 0; background-color: #F35815; color: #111111; font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace; font-size: 16px; font-weight: 600; transition: background-color .15s cubic-bezier(.4, 0, .2, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #111111; color: #FFFFFF; }
.link, [data-comp="link"] { color: #47B7F8; text-decoration: underline; text-decoration-thickness: 1px; text-underline-offset: 3px; }
.card, [data-comp="card"] { color: #A1A1A1; border: 1px solid #C1C1C1; border-radius: 0; padding: 16px; background-color: #111111; }
.panel, [data-comp="panel"] { background-color: #111111; color: #E1E1E1; border: 1px solid #C1C1C1; border-radius: 0; }
.input, [data-comp="input"] { padding: 8px 16px; border: 1px solid #C1C1C1; border-radius: 0; background-color: transparent; color: #E1E1E1; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 16px; }
:root { --color-orange-500: #f35815; }
:root { --orange-500: var(--color-orange-500); }
@supports (color: oklch(0% 0 0)) { @media (color-gamut: p3) { :root { --orange-500: oklch(66.22% .2377 39.25); } } }
```

## 五條紅線

1. **地板永遠在、而且只在色盤**：每個別名的地板是 `var(--color-*)`，色盤 79 個全是 hex；sRGB 模擬下頁上 0 個元素拿到 `oklch(`
2. **升級只換別名層**：條件內 0 個非自訂屬性；元件＋角色層 0 個顏色字面值、0 個 `color-gamut`／`oklch`
3. **色盤是私有的**：角色與元件 0 處讀 `var(--color-<hue>-N)` —— 原站 64 處繞過別名，P3 螢幕上同一個「橘」出現兩種值
4. **只分級 sRGB 畫不出來的階**：每個升級換回 sRGB 都超出 [0,1]；sRGB 畫得出來的「升級」（原站 4 個）不收 —— 否則 sRGB 螢幕與 P3 螢幕看到的是兩個不同的色，而不是同一個色的兩種精度
5. **兩層條件**：`@supports (color: oklch(0% 0 0))` 包 `@media (color-gamut: p3)`（原站沒有 `@supports`）—— 自訂屬性不在解析時驗值，認得 color-gamut、不認得 oklch 的瀏覽器會拿到算不出來的值，退成繼承值、不是地板

## Do / Don't

| ✅ | ❌ |
|---|---|
| `border-color: var(--hf-accent)`（→ `--orange-500` 別名，會升級）| `border-color: var(--color-orange-500)`（色盤，永遠 hex —— 原站 h1 就是這樣）|
| 新增一階：色盤加 hex、別名加 `var()`；sRGB 畫不出來才在條件裡加 oklch | 每一階都補一個 oklch「比較一致」—— 灰階補了也是同一個點 |
| 升級值換回 sRGB 必須超出 [0,1]，否則把它當成新的地板 hex | 升級值在 sRGB 內、卻跟地板差 ΔE 10（原站 purple-700）|
| 角色在 `:root, .light` 與 `.dark`（含 prefers-color-scheme）各宣告一次 | 角色只寫 `:root` |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | 按鈕 5（剛好過 G-7 門檻）／卡片 10，warnings 空 | 停下來看了 5 顆：真按鈕 3 顆（Get in touch、View sandbox、公告條 Learn more），另 2 顆是客戶牆格子與分頁籤（KNOWN-ISSUES 11-22 WATCH 同形）。三顆真按鈕樣式一致（直角、2px 橘框或橘底），夠用 |
| cls 有沒有第三方名稱 | computed.json 按鈕樣本是 Tailwind utility／`btn`、`logo-wall-cell`；無 mkto／geo-／onetrust／truste_／intercom | 乾淨 |
| viewport.png | `claude -p` 讀 viewport＋mobile：無 modal、cookie 橫幅、遮罩、聊天機器人；唯一浮在頂端的是原站自己的黃色公告條 | 乾淨 |
| full.png 高度 | 8124 ≠ 視窗高 900 ⇒ 不是 app shell（KNOWN-ISSUES 11-30）| 底色與按鈕樣本代表整頁 |
| extract「1 個按鈕文字對比低於 4.5」| 「Get in touch」白字 on `#F35815` ＝ 3.3 | 本份改 `--gray-900` 字（≈5.6，主張量）|
| 字型 | 原站全站系統等寬 `ui-monospace, SFMono-Regular, …`，不載字型檔 | 照用，bundle 根目錄 `.no-webfonts` |
| 截圖看不到升級 | headless 截圖是 sRGB | 在 P3 螢幕開 `examples/ui-kit.html`，色域面板會寫拿到的是 oklch 還是 hex |
