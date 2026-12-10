---
version: alpha
name: Pixel Glove
themeReinterpretation: false
description: '游標是畫出來的系統 token（cursor-drawn 第 1 份）：一個角色一張像素游標 —— 手套（頁面預設）、指尖（可以按的）、像素 I 字（讀得到、打得了字的）、禁止牌（不能按的），同一套 16×16 邏輯格、黑輪廓白填色；token 是完整的 cursor 值：image-set(1x, 2x 最近鄰放大) ＋ 從像素算出來的熱點 ＋ 同角色的系統關鍵字當退回值；角色只在 tokens/cursor.css 指派一次（依元素與狀態：a[href]、button、:disabled、文字欄位、段落），元件不寫 cursor；使用者可以關掉（html[data-cursor=system]，記在 localStorage）、forced-colors 自動退回系統游標。原站 NES.css：游標是系統的一部分（全站 7 條、帶退回值），但只畫了兩張 —— 文字框是系統 I 字、disabled 鈕是系統 not-allowed（一頁兩套畫風），可讀的字（29 個段落、35 個標題、12 格表格）全是手套（I 字消失），手套沒寫熱點（0 0 落在透明像素），只有 1x 圖。'
colors:
  primary: "#209CEE"
  secondary: "#92CC41"
  tertiary: "#E76E55"
  neutral: "#212529"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  text: "#212529"
  ink: "#212529"
  heading: "#212529"
  line: "#000000"
  warning: "#F7D51D"
  disabled: "#D3D3D3"
  shade: "#ADAFBC"
  hover: "#E7E7E7"
  link: "#006BB3"
  action: "#209CEE"
  onAction: "#212529"
  dark: "#212529"
  onDark: "#FFFFFF"
typography:
  h1:
    fontFamily: '"Press Start 2P", ui-monospace, monospace'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 48px
  h2:
    fontFamily: '"Press Start 2P", ui-monospace, monospace'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 36px
  body:
    fontFamily: '"Press Start 2P", ui-monospace, monospace'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: '"Press Start 2P", ui-monospace, monospace'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
rounded:
  none: 0px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 6px 8px
  button-primary:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.none}"
    padding: 6px 8px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 24px 32px
---

# Pixel Glove

> 游標也是設計系統的一部分 —— 那就每個角色都要畫，而且要讓人關得掉。

拆解自 [NES.css](https://api.example.com/NES.css/)（MIT，github.com/nostalgic-css/NES.css；擷取 2026-12-10）。bundle 在 `bundles/pixel-glove/`。

## 為什麼是它（開新分類 cursor-drawn）

配額 54 類全滿（G-19）。`bash scripts/_gap-2026-12-04.sh` 重跑，還沒開的 🔴 剩三條：

| 維度 | bundle／capture | 判讀 |
|---|---|---|
| `background-blend-mode` | 0／28 | G-20 已三度確認多為 `all:unset` 展開值 |
| `:fullscreen`／`:modal` | 0／48 | aeon 23 條全是 Tailwind `group-[:fullscreen]` 工具類；dads 2 條是 `html:has(:modal)` 捲動鎖 |
| **`cursor: url(`** | **0／28** | codedex 11 條＝它載入的 NES.css；recursive.design 11 條（網域已用）；supabase／salt-zindex 是第三方元件 ← **開它** |

選站 `scripts/_cd-curl-2026-12-10.sh`（文字層 26 站，欄位定義寫在檔頭；正向對照 recursive.design CUR 26 ＝ capture 側有）：

| 站 | CUR | 圖 | 熱點 | 退回 | 判讀 |
|---|---|---|---|---|---|
| www.recursive.design | 26 | 4 | 0 | 26 | 網域已用（axis-recursive）|
| **nostalgic-css.github.io/NES.css** | 7 | 2 | 6 | 7 | 游標是框架的一部分：`html` 一張、所有可按的一張 ← 收 |
| cinni.net | 4 | 3 | 0 | 4 | 個人站，`*{cursor:url(…),pointer}` ＝全頁都是「可按」（沒有角色區分）|
| cameronsworld.net | 1 | 1 | 0 | 1 | 單一實例 |
| poolsuite／windows93／lynnandtonic／sadgrl／neal.fun／sandspiel／spacejam | — | — | — | — | 沒量到（HTML < 5KB 或 CSS < 2KB，多半是 JS 注入，沒查）|
| 其他 14 站（tldraw、figma、framer、stardewvalley…）| 0 | | | | |

## 原站實測（`scripts/_nc-orig-2026-12-10.mjs`，1280、DPR 1）

| 量 | 結果 |
|---|---|
| 游標圖 | 兩張 32×32 RGBA PNG（base64 內嵌）：手套（`html`）、指尖（`a,button`、`.nes-btn`、`.nes-pointer`、radio／checkbox 的 `+span`、`select`）|
| 熱點 | 指尖 `14 0`（最上面一列不透明點是 x 12～15 ⇒ 落在指尖上 ✓）；**手套沒寫 ⇒ `0 0`，那一點是透明像素**（最近的輪廓點是 (2,0)）|
| 退回值 | 7/7 都有（`auto`／`pointer`）✓ —— 沒有退回值的宣告整條無效（實測 `style.cursor = 'url(a.png)'` 讀回空字串）|
| 可讀的字 | 段落 29、標題 35（h2 5＋h3 26＋h4 4）、表格 12 格、`li` 8 ⇒ **全是手套**（沒有任何元素是 I 字）|
| 文字欄位 | 5 個 input、1 個 textarea ⇒ **系統 `text`**（UA 樣式表）—— 跟手套、指尖不是同一套畫風 |
| 不能按的 | `.nes-btn.is-disabled` ⇒ **系統 `not-allowed`**；disabled 的 `option` 仍是指尖 |
| radio／checkbox | 指尖只在 `+span`（48×16 等）；`label` 本身是手套（`label{cursor:inherit}`）；input 本體 1×1 系統 `default` |
| 2x | 沒有（只有 1x）；`CSS.supports('cursor', 'image-set(…1x, …2x) 14 0, pointer')` ✓ ⇒ 能給 |
| 關掉 | 沒有開關；forced-colors 也照樣是畫的游標 |
| 遮罩 | `dialog.nes-dialog` 4 個都沒開；無 cookie／consent／聊天 |

⚠ 沒量到的：游標**畫出來**的樣子（CDP 截圖不含游標）；DPR 2 下 1x 圖被放大成什麼樣子。

## 本份改了什麼

| | 原站 NES.css | pixel-glove |
|---|---|---|
| 角色 | 2 張（預設、可按）| **4 張**：預設（手套，原圖）、可按（指尖，原圖）、文字（像素 I 字，新畫）、不能按（禁止牌，新畫）|
| 可讀的字 | 手套 | I 字（段落、標題、表格格、label、legend…）|
| 文字欄位 | 系統 I 字 | 同一張像素 I 字 |
| 不能按 | 系統 not-allowed（只有 `.is-disabled` class）| 像素禁止牌，看 `:disabled`／`aria-disabled`／含 disabled input 的 label |
| 熱點 | 手寫 `14 0`；手套省略（0 0）| 從像素算（尖端規則，`_pg-cursors-2026-12-10.py`）：手套 `2 0`、指尖 `14 0`（獨立算出來＝原站值）、I 字 `15 16`、禁止 `16 16` |
| 退回值 | `auto`／`pointer` | 同角色的關鍵字：`default`／`pointer`／`text`／`not-allowed` |
| 解析度 | 1x | `image-set(1x, 2x)`，2x＝最近鄰放大（逐點相同）|
| 寫在哪 | 7 條規則散在 7 個元件 | `tokens/cursor.css` 一處（生成檔），元件 0 條 |
| 關掉 | 不行 | `html[data-cursor="system"]`（開關按鈕＋localStorage）；forced-colors 自動 |
| 色鈕字 | 白字（2.0～3.1）| 墨色字（4.97～10.64）；hover 不換底（原站 hover 底配墨字 3.09／4.34 不過）改成陰影加厚 |
| 連結色 | `#007BFF`（bootstrap 殘留，3.98）| `#006BB3`（原站 primary 按下的陰影色，5.59）|

⚠ Chrome 的 UA 樣式表有 `label { cursor: default }` —— 只在 `html` 設游標的話，label 會擋掉繼承、變回系統箭頭（負向控制 `orig-no-text` 量到 4 個 label 變 `default`）。原站靠 `label{cursor:inherit}` 擋；本份把 label 指派成文字角色。

## 特徵 CSS（探針槽位）

`.btn` 是原站 `.nes-btn`（4px 框、右下 4px 內陰影當厚度、按下時陰影換到左上）；`.btn-primary` 是 `.is-primary`（字改墨色）；`.card` 是 `.nes-container`；`.input` 是 `.nes-input`；`.link` 是正文連結；`.panel` 是 `.nes-container.is-dark`；`.figure`／`.dialogue` 照容器寫。

```css
.btn, [data-comp="button"] { position: relative; padding: 6px 8px; border: 4px solid #212529; border-radius: 0; background-color: #FFFFFF; color: #212529; font-family: "Press Start 2P", ui-monospace, monospace; font-size: 16px; box-shadow: inset -4px -4px #ADAFBC; }
.btn:hover, [data-comp="button"]:hover { background-color: #E7E7E7; }
.btn:active, [data-comp="button"]:active { box-shadow: inset 4px 4px #ADAFBC; }
.btn-primary, [data-comp="button-primary"] { padding: 6px 8px; border: 4px solid #000000; border-radius: 0; background-color: #209CEE; color: #212529; box-shadow: inset -4px -4px #006BB3; }
.card, [data-comp="card"] { padding: 24px 32px; border: 4px solid #000000; border-radius: 0; background-color: #FFFFFF; color: #212529; }
.panel, [data-comp="panel"] { padding: 24px 32px; border: 4px solid #FFFFFF; border-radius: 0; background-color: #212529; color: #FFFFFF; box-shadow: 0 0 0 4px #212529; }
.figure, [data-comp="figure"] { padding: 16px; border: 4px solid #000000; background-color: #FFFFFF; image-rendering: pixelated; }
.dialogue, [data-comp="dialogue"] { padding: 16px 24px; border: 4px solid #212529; border-radius: 0; background-color: #FFFFFF; color: #212529; }
.input, [data-comp="input"] { padding: 8px 16px; border: 4px solid #212529; border-radius: 0; background-color: #FFFFFF; color: #212529; }
.link, [data-comp="link"] { color: #006BB3; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px; }
```

## 五條紅線

1. **游標只在 `tokens/cursor.css`**（生成檔）：全 bundle 只有它寫 `cursor:`（A1）；JS 只寫 `data-cursor`（A3）；HTML 0 處 inline（A4）
2. **token 是完整值**：image-set(1x, 2x) ＋ 熱點 ＋ **同角色**的關鍵字（A2；負向控制 `orig-auto-fallback`／`no-fallback` 會紅）
3. **熱點從像素算**：手打或省略都不行（`orig-no-hotspot`、`hotspot-handtyped` 會紅；後者 token 與 json 一致也照紅，因為量的是像素）
4. **四個角色都畫**：可讀的字是 I 字、不能按的是禁止牌（`orig-no-text`、`orig-disabled-hand` 會紅）
5. **關得掉**：`data-cursor="system"` 與 forced-colors 下 token 全是系統關鍵字（`optout-broken`、`forced-broken` 會紅）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 新元件要指尖 ⇒ 用 `<button>`／`<a href>` | `.my-card { cursor: url(hand.png) 14 0, pointer }` |
| 換游標圖 ⇒ 改 `_pg-cursors-2026-12-10.py` 的邏輯格、重跑 | 手改 `tokens/cursor.css` 的 base64 |
| 退回值寫同角色（`, text`）| 一律 `, auto` |
| 不能按 ⇒ `disabled`／`aria-disabled="true"` | 只加 `.is-disabled` class |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 12、卡片 10 | 原始碼線索 61；按鈕 12 裡 5 個是 `nes-badge`（「NES.css is a great framework!」那串徽章，不是按鈕）| 收 `.nes-btn` 7 種狀態 |
| 7 個按鈕對比 < 4.5 | 白字 on #209CEE 2.98／#92CC41 1.92／#E76E55 3.11（＋徽章）| 色鈕一律墨色字（主張 C1）|
| 第三方 | 無 cookie／consent／聊天；`dialog` 4 個都關著 | 乾淨 |
| cssVariables 0 | 原站沒有 CSS 變數 | 色值從 nes.min.css 原文抄 |
| draft「pill 元件」| `border-radius: 50%` 只有 `.member-card .avatar > img`（貢獻者頭像），不是元件 | 不收（rounded 只有 none）|
| 陰影 | `inset -4px -4px`（按鈕厚度）；7.2px 多層＝徽章 `span`（`.nes-badge` 內，14.4px 字）用 box-shadow 畫框；`0 0 0 8px` 沒逐一查是哪個元素 | 按鈕內陰影寫進特徵 CSS；徽章本份不做 |
| probe-theme 單一主題 | 原站沒有深色主題；`.is-dark` 是局部容器 | 做一個深色容器示範（游標黑框白底，兩種底都看得到）|
| probe-interactive 0 個 | 純靜態展示頁 | 開關是本份加的（游標要能關）|
| 字型 | Press Start 2P（OFL），原站 `@import fonts.googleapis.com/css?family=Press+Start+2P` | 與 pixel-quest 同一個 latin woff2 |
