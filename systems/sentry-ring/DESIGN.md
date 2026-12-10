---
version: alpha
name: Sweep Rim
themeReinterpretation: false
description: '環與掃入讀同一組顏料 token，顏料是語意角色：表面（data-surface）指派 near／far，環讀 near、主按鈕掃入讀 near、次按鈕掃入讀 far。hover 時環淡出、另一個角色從左掃入。全 bundle 一條挖空遮罩，漸層在讀取端組（不在根上組好）。原站 sentry.io 首頁：環 8 種變體 × 2 份樣式表 ＝ 16 條規則，每條把漸層寫死；掃入的漸層在宿主規則再寫一次；同一選擇器寫兩次、顏料相反。'
colors:
  primary: "#FFFFFF"
  secondary: "#FA7FAA"
  tertiary: "#C83852"
  neutral: "#ECECF1"
  background: "#1F1633"
  surface: "#150F23"
  surfaceAlt: "#181225"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  heading: "#FFFFFF"
  muted: "#ECECF1"
  line: "#362D59"
  focus: "#FA7FAA"
  action: "#FFFFFF"
  onAction: "#1F1633"
  link: "#FFFFFF"
  accent: "#6A5FC1"
  switchTrack: "#79628C"
  switchEdge: "#584674"
typography:
  h1:
    fontFamily: 'Rubik, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 88px
    fontWeight: 700
    lineHeight: 105.6px
  h2:
    fontFamily: 'Rubik, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 60px
    fontWeight: 500
    lineHeight: 66px
  h3:
    fontFamily: 'Rubik, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 24px
    fontWeight: 500
    lineHeight: 30px
  body:
    fontFamily: 'Rubik, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: 'Rubik, -apple-system, system-ui, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 500
    letterSpacing: 0.2px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
rounded:
  sm: 8px
  card: 10.6px
  lg: 12px
  full: 9999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.sm}"
    padding: 12px 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.card}"
    padding: 24px
---

# Sweep Rim

> **一組顏料、兩份工作：環與掃入。** 環是遮罩挖空的漸層（`::before`），掃入是同色系的另一半從左打開（`::after`）。哪一組顏料當環、哪一組當掃入，由按鈕所在的**表面**決定，不由按鈕的 class 決定。

拆解自 [sentry.io](https://api.example.com/)（Sentry 首頁，重新導向 `/welcome/`），擷取 2026-12-05（深色；`theme-modes.json` dualTheme false —— 淺色表面來自原站的下拉面板與 `*-light`／`top-navigation` 變體）。風格分類 `mask-ringed` —— **第 2 份（滿額 2/2）**。capture slug `sentry-ring`，bundle `bundles/sweep-rim/`。

## 為什麼選它（G-153：補第一份的空洞）

`rim-cut`（raycast）的 4 組顏料全是白色透明度漸層、跟元件外觀綁，**沒有語意**；環只會淡入淡出。BACKLOG 12-04 列的第 2 份方向第一條就是「環色是語意 token（按鈕變體各一組顏料）」，候選 sentry.io。

12-05 重跑 `_mr-live-2026-12-04.mjs`：

| 站 | RING | GRAD／RAD | RULES／TOKR |
|---|---|---|---|
| **sentry.io** | **4** | 4／4 | 16／**16** |
| inngest.com | 7 | 7／7 | 0（blocked 1）|
| stripe.com／modal.com | 4／4 | 4／4 | 0（stripe blocked 9）／4／0 |
| prisma.io | 3 | 3／3 | 1／0 |

⚠ TOKR 16 的意思**比名字窄**：16 條規則全讀 `var(--b)` 當環寬，**顏料仍是每條寫死**（見下）。sentry 真正的語意在「變體」—— 環與掃入成對、深淺表面對調 —— 不在 token。本份把那個成對關係做成 token。

## 原站實測

### 真瀏覽器（`scripts/_sr-live-2026-12-05.mjs`，1280×900）

| 宿主 | 環（::before） | 掃入（宿主 background） | hover 後 |
|---|---|---|---|
| 頁首、hero、內文、頁尾 4 顆 `.btn-new.secondary-dark`（Get Demo／Contact Us／Get a Demo） | `linear-gradient(11deg, #FA7FAA, #FF9691 50%, #FFB287)`、padding 2px（`--b: .125rem`）、圓角 8px、z-index -1 | `linear-gradient(120deg, #C83852, #B44092 25%, #6A5FC1 50%, 透明 55%…)` 寬 250%、position 98% | 環 opacity 0、position 2%（.2s）|
| 4 顆 `.btn-new.primary-dark`（Get Started／Sign Up／Try Sentry for Free） | 無 | `linear-gradient(120deg, #FA7FAA, #FF9691 25%, #FFB287 50%, #FFF 55%…)` | position 2% |

⇒ **深色表面：環＝暖（粉→桃）、次按鈕掃入＝冷（緋→紫）、主按鈕掃入＝暖。** 原站 `.secondary-light`（淺色表面用）反過來：環冷、掃入暖。

### 樣式表文字（`captures/sentry-ring/styles.css`）

- 環規則 8 個選擇器（secondary-dark、secondary-light、top-navigation、top-navigation.dark-mode ×2、gold、melon-sunset、secondary-honeydew）**× 2 份樣式表** ＝ 16 條，`mask: … content-box exclude, …` 每條都寫一次
- 顏料每條寫死；掃入的漸層在宿主規則又寫一次，角度（11deg vs 120deg）與停點不同
- `.top-navigation.dark-mode::before` 同一份樣式表裡寫兩次、顏料相反（後寫的贏）
- `.secondary-dark::before` 兩份樣式表的顏料不同（11deg 暖 vs 120deg 冷）；**頁上實際生效的是暖色**（live 量測）—— 為什麼要兩份、哪份是舊的，原站沒寫，不推測
- 原站 `:root` 有 `--background-image-gradient-gold: linear-gradient(45deg, #ffb287 0%, #ffc36a 50%, #fedb4b 100%)`，`.btn-new.gold::before` 卻把同一條漸層逐字再寫一次（沒讀 token）
- forced-colors：0 條；reduced-motion：全域 `* { transition-duration: .01ms !important }` —— 宿主的掃入（background-position）有涵蓋，但 `*` 不匹配偽元素 ⇒ 環的 opacity 過場沒涵蓋

## 本份改了什麼

| | 原站 | sweep-rim |
|---|---|---|
| 挖空遮罩 | 16 條（8 選擇器 × 2 份）| **1 條**（`tokens/rim.css`）|
| 顏料 | 每條規則寫死、環與掃入各寫一次 | 三組**色標** token（`--sw-sunrise`／`--sw-dusk`／`--sw-gold`，逐字）＋兩個角色（`--sw-near`／`--sw-far`）|
| 誰當環、誰當掃入 | 每個變體 class 寫死（secondary-dark／secondary-light／top-navigation…）| **表面** `[data-surface]` 指派角色；按鈕只有 primary／secondary 兩種 |
| 漸層在哪裡組 | 規則裡 | **讀取端**（`::before`／`::after` 自己寫 `linear-gradient(角度, var(--sw-near))`）—— 不在根上組好 |
| 環寬 | `--b: .125rem`，但宿主 `border: none` | `--sw-rim-w`；宿主保留同寬透明框（原站 `.btn-new` 基底就是 `border: .125rem solid transparent`），環 inset 到框外緣 |
| 掃入 | `background-size: 250%` ＋ `background-position` 98%→2% | `::after` `clip-path: inset(0 100% 0 0)` → `inset(0)`（不拉伸漸層、色標位置固定）|
| 鍵盤 | `:focus` 換成實心底 | `:focus-visible` 跟 hover 同一個動作 ＋ 2px outline |
| forced-colors | 無 | 環與掃入關掉、宿主透明框改 `ButtonText` |
| reduced-motion | 全域 `*` 規則，環（偽元素）沒涵蓋 | 環與掃入（兩個偽元素）的過場關掉 |

## 特徵 CSS（探針槽位）

`.btn` 是 hero 的主按鈕（原站 `.btn-new.primary-dark`：白底、深紫字、8px、40px 高、14px／500 大寫）；`.card` 是原站 `.rounded-[0.6625rem]` 卡片（#150F23、10.6px）；`.panel` 是原站下拉面板（白底、12px、兩層陰影）；`.link` 照原站頁首連結（大寫 14px／700）；`.input` 是換表面的開關軌道（原站 Marketing Mode 開關 `.toggle-track`：#79628C、1px #584674 框、13px、內陰影 —— 原站唯一的 inset 陰影與 #79628C 都在這裡）；`.figure` 是角色表的色條（`.sw-chip-near`，深色表面的 near ＝ sunrise）。環本身與掃入見 `tokens/rim.css`（偽元素，探針只量宿主本體）。

```css
.btn, [data-comp="button"] { position: relative; isolation: isolate; display: inline-flex; align-items: center; justify-content: center; height: 40px; padding: 12px 16px; border: 2px solid transparent; border-radius: 8px; background-color: #FFFFFF; color: #1F1633; font-family: Rubik, -apple-system, system-ui, sans-serif; font-size: 14px; font-weight: 500; letter-spacing: .2px; text-transform: uppercase; }
.btn::after, [data-comp="button"]::after { content: ""; position: absolute; inset: -2px; z-index: -1; border-radius: inherit; background: linear-gradient(120deg, rgb(250, 127, 170) 0%, rgb(255, 150, 145) 50%, rgb(255, 178, 135) 100%); clip-path: inset(0 100% 0 0); transition: clip-path .2s ease-out; }
.btn:hover::after, [data-comp="button"]:hover::after { clip-path: inset(0); }
.card, [data-comp="card"] { padding: 24px; border-radius: 10.6px; background-color: #150F23; color: #FFFFFF; }
.panel, [data-comp="panel"] { padding: 16px; border-radius: 12px; background-color: #FFFFFF; color: #1F1633; box-shadow: rgba(0, 0, 0, .1) 0 10px 15px -3px, rgba(0, 0, 0, .1) 0 4px 6px -4px; }
.input, [data-comp="input"] { position: relative; display: block; width: 52px; height: 26px; border: 1px solid #584674; border-radius: 13px; background-color: #79628C; box-shadow: inset 0 1px 3px #0000001a; }
.figure, [data-comp="figure"] { display: block; height: 14px; border-radius: 7px; background: linear-gradient(90deg, rgb(250, 127, 170) 0%, rgb(255, 150, 145) 50%, rgb(255, 178, 135) 100%); }
.link, [data-comp="link"] { color: #FFFFFF; font-size: 14px; font-weight: 700; letter-spacing: .2px; text-transform: uppercase; }
```

## 五條紅線

1. **全 bundle 一條挖空遮罩**：`mask: … content-box exclude, …` 只在 `tokens/rim.css`；`components/` 0 處寫 mask、0 個顏色字面值寫在漸層裡；JS 只寫 `data-surface` 與 `aria-pressed`
2. **角色由表面給**：按鈕不知道自己是暖還是冷；`[data-surface="light"]` 把 near／far 對調
3. **漸層在讀取端組**：任何自訂屬性的值都不准先組好 `gradient(… var(--sw-near) …)` —— var() 在宣告處解析，根上組好的漸層會把最外層表面的角色固定給所有巢狀表面（負向控制 `root-paint`、`root-paint-lit`）
4. **環寬只有一個來源**：環的 padding、inset、宿主透明框都讀 `--sw-rim-w`
5. **環讓位給掃入**：hover／focus-visible 時環 opacity 0、掃入 `inset(0)`；forced-colors 下兩層都關、宿主框變系統色

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<div data-surface="light">…<a class="sw-btn sw-btn--secondary sw-rim sw-sweep">` | `.sw-btn--secondary-light`（每個表面一個變體 class，原站的做法）|
| 新顏料 ⇒ 加一組色標 token ＋ 在表面指派 | 在元件裡寫 `linear-gradient(11deg, #fa7faa, …)` |
| 不隨表面換的顏料（金）⇒ `.sw-pigment--gold`，只用在深色表面的主按鈕 | 金色用在次按鈕：深色表面白字配金色掃入對比 < 4.5（負向控制 `gold-secondary`）|
| 宿主的 `::before` 留給環、`::after` 留給掃入 | 在 `.sw-rim`／`.sw-sweep` 宿主上另寫偽元素內容 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 4／線索 19 | 其餘 15 個線索是頁首導覽的 `.btn-new.silent`／`.subnav`（`xl:hidden` 的手機版副本 ＋ 桌機導覽連結），不是缺的按鈕；4 個樣本含 primary-dark、secondary-dark 兩種主角 ＋ `.btn-new.default`（隱私權連結）＋ Marketing Mode 開關 | 樣本足以代表主按鈕；環的實況另用 `_sr-live` 量 4 顆 secondary-dark |
| 第三方 | capture 已排除 Marketo 表單（`mkto_`、`_marketoForm_`）；`claude -p` 看 viewport／mobile：無 modal、無 cookie 橫幅，右上「Marketing Mode」開關與手機版聊天圖示不遮內容 | 乾淨 |
| draft 主字型 Monaco | 643 處是首頁程式碼片段；正文 Rubik 127 處、標題 "Dammit Sans" 9 處 | 正文 Rubik（OFL，取自本庫 bulkhead）；Dammit Sans 是原站自有字，授權不明不收，標題改 Rubik 700 |
| draft 色票前幾名 #E1E4E8／#F97583／#9ECBFF／#B392F0 | 程式碼片段的語法色（GitHub dark）| 只用在 `.sw-code`，不進角色 |
| draft「inset 陰影」「位移／縮放」「10 組動畫」 | 屬於 Marketo 表單、logo 輪播、展示動畫 | 不收（不是本分類的維度）|
| draft「1 個按鈕文字對比 < 4.5」 | `.btn-new.default` 的樣本 | 本份 S9 量 14 顆按鈕平時與掃入三個色標，最低 5.07 |
| body 行高 | 原站 p 16px／32px | 本份 1.6（示範頁段落短）|
