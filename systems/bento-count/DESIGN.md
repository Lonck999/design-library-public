---
version: alpha
name: Quorum Grid
themeReinterpretation: false
description: '版面看「有幾個」決定，不看 class。bento 容器用 :has(> :nth-child(N):last-child) 認出剛好 N 張（1～5），每一支只換 token：模板 --qg-areas、列高 --qg-rows、每一格的位置 --qg-pk 與比例 --qg-rk；格子的位置由它是第幾個決定（:nth-child(k) → --qg-pk），markup 不帶任何數量 class，元件 JS 不收 layout／count／columns 參數也不讀 tiles.length。數量分支不進 @media：寬度層只有一條 screen and (width >= 56.25em)（原站同一個門檻），只把 -n（窄，2 欄）／-w（寬，4 欄）兩組 token 接到元件讀的那一組 —— 原站把 5 個數量 × 2 個寬度各寫一條規則（同一個 :has 選擇器出現兩次）。2～5 張的模板逐字沿用原站（寬層 "a a b b" "a a c d"、"a a b c" "a a d c" "a a d e"；窄層 "a a" "b c"…），窄層 1～5 張與寬層 2／4／5 張的盒高與原站同視窗逐點相同（350／712／559／921／740；777）；改了三處：寬層 1 張原站高 1568（＝其他張數的兩倍）→ 12:7（784）、寬層 3 張原站 1164 → 跟 2／4／5 張同一個 777（高度只由領頭格 6:7 決定）、6 張以上原站沒有模板（第 6 格沒有 grid-area ⇒ _bc-orig 量到 10 組格子重疊）→ 預設就是「領頭 2×2、其餘方格」，最後一列用經典數量查詢（:nth-child(4n + 6):nth-last-child(2) 這類）補滿，不留空格。同一套寫法用在兩個小元件：輪播只有一張（:has(.track > :only-child)）就佔滿整列並收掉捲動條與上一張下一張（原站 :only-child { visibility: hidden }、:has(> :only-child) { grid-auto-columns: 100% }）；麵包屑窄層只留上一層（:nth-last-child(2)）當「‹ 返回」，寬層全列、5 層以上中間收成「…」（原站窄層靠 server 在中間項目加 --expandable class）。視覺沿用 IKEA Skapa 淺色：白底 #FFFFFF、#111111 標題與 primary 膠囊按鈕（hover #333333、press #000000）、#484848 正文 14/22、#F5F5F5 磚底、#007CC1 藍色文字磚（白字只放 ≥24px 粗體）、#0058A3 藍按鈕（hover #004F93）、#FFDB00 Family 價格膠囊、64px 膠囊圓角、0.75rem 格距、secondary 按鈕的框是 inset 1px #111 陰影（hover 2px）。拆解自 www.ikea.com/us/en/（擷取 2026-11-27，只做淺色），風格分類 count-adaptive 第 1 份。'
colors:
  primary: "#111111"
  secondary: "#484848"
  tertiary: "#F5F5F5"
  neutral: "#484848"
  background: "#FFFFFF"
  surface: "#F5F5F5"
  surfaceAlt: "#FFFFFF"
  text: "#484848"
  ink: "#111111"
  heading: "#111111"
  muted: "#767676"
  line: "#DFDFDF"
  controlLine: "#929292"
  focus: "#111111"
  action: "#111111"
  actionHover: "#333333"
  onAction: "#FFFFFF"
  link: "#111111"
  accent: "#FFDB00"
  promo: "#007CC1"
  emphasised: "#0058A3"
typography:
  h1:
    fontFamily: '"Noto IKEA", "Noto Sans", "Noto Sans TC", Roboto, "Open Sans", system-ui, sans-serif'
    fontSize: 28px
    fontWeight: 700
    lineHeight: 42px
  h2:
    fontFamily: '"Noto IKEA", "Noto Sans", "Noto Sans TC", Roboto, "Open Sans", system-ui, sans-serif'
    fontSize: 28px
    fontWeight: 700
    lineHeight: 42px
  h3:
    fontFamily: '"Noto IKEA", "Noto Sans", "Noto Sans TC", Roboto, "Open Sans", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 700
    lineHeight: 17.5px
  body:
    fontFamily: '"Noto IKEA", "Noto Sans", "Noto Sans TC", Roboto, "Open Sans", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  button:
    fontFamily: '"Noto IKEA", "Noto Sans", "Noto Sans TC", Roboto, "Open Sans", system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 700
    lineHeight: 12px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  xxl: 32px
rounded:
  none: 0px
  sm: 4px
  full: 64px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.full}"
    padding: 0px 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
---

# Quorum Grid

> **版面看「有幾個」決定，不看 class。bento 容器自己認出剛好 N 張（`:has(> :nth-child(N):last-child)`），分支只換模板與每一格位置的 token；6 張以上也有預先設計的樣子。數量分支不進 @media，寬度層只換「讀哪一組 token」。**

拆解自 [IKEA us/en 首頁](https://api.example.com/us/en/)，擷取 2026-11-27（淺色）。風格分類 `count-adaptive` —— **第 1 份**（新分類）。bundle 名 `quorum-grid`，capture slug `bento-count`。

## 為什麼選這站

11-26 `height-gated` 2/2 後配額全滿 ⇒ `bash scripts/_gap-2026-11-27.sh`（114 capture）：`:nth-last-child(` bundle 0／capture 172、`:nth-last-child(n+K)` 0／26、`:first-child:nth-last-child(` 0／20、`:only-child` 2／292 —— 多站分散，不是單站假象。

`node scripts/_qq-live-2026-11-27.mjs`（真瀏覽器 70 站，self-test 2/2）。主指標 **DISC**：把數量偽類換成 `:is(*)` 後，同一個基底選得到更多可見元素 ⇒ 這條規則在頁上**真的依數量挑人**（同一種元件，有的被選、有的沒有）。

| 站 | RULES | SITES | DISC | 有版面屬性 | 判 |
|---|---|---|---|---|---|
| **www.ikea.com/us/en/** | 21 | 6 | **4** | 5 | ← 選它：bento 依 2／3／4／5 張換 `grid-template-areas`，另有麵包屑、輪播點點、選單輪播的數量規則 |
| www.cnn.com | 39 | 7 | 5 | 3 | 次選：`container_standard` 依項數換欄；⚠ 未讀細節 |
| mantine.dev | 30 | 1 | 1 | 0 | 只換 `cursor` |
| www.ikea.com/gb/en/ | 25 | 4 | 0 | 3 | 同一套樣式，這頁 bento 張數都一樣 ⇒ DISC 0（量的是頁，不是樣式表） |
| www.nhs.uk | 22 | 4 | 0 | 1 | `.nhsuk-icon:not(:only-child)` 圖示邊距；且與既有 `nhs-forced` 同設計系統 |
| todoist（既有 capture，對照組）| 1 | 0 | 0 | 0 | capture 有 12 條 switcher 數量規則，live 首頁 0 用 |

其餘 60 站 SITES 0（RULES 0～31）。⚠ 盲區：跨網域樣式表讀不到（stripe 6、substack 21、booking 36、carbon 14、polaris 31 張 blocked）；hm／zara／nytimes 等 RULES=0 且 blocked=0，可能是反爬蟲頁沒載入，**未查**。

## 原站實測（`node scripts/_bc-orig-2026-11-27.mjs` → `captures/bento-count/_bc-orig.json`；self-test 2/2）

首頁 3 個 bento（4／5／5 張）。壓力：把第一個 bento 複製到頁上、子項換成 N 張（N=1…7）。

| 視窗 | N=1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 1440（盒寬 1344）盒高 | **1568** | 777 | **1164** | 777 | 777 | 1164 | 1566 |
| 1440 重疊組數 | 0 | 0 | 0 | 0 | 0 | **10** | **10** |
| 390（盒寬 350）盒高 | 350 | 712 | 559 | 921 | 740 | 378 | 406 |
| 390 重疊組數 | 0 | 0 | 0 | 0 | 0 | **10** | **10** |

- 模板：每格 `> :nth-child(k) { grid-area: a…e }`；容器 `:has(> :nth-child(N):last-child)` 換 `grid-template-areas`；寬模板在 `screen and (width >= 56.25em)` 裡**再寫一次同一個選擇器**
- 6 張以上沒有模板 ⇒ `grid-template-areas: none`、第 6 格沒有 area ⇒ 前 5 格的具名區不存在、全疊在隱式格線上
- 麵包屑：`.hnf-breadcrumb__list-item:nth-last-child(2)` 的 `::after` 只在 ≥56.25em 顯示；窄層中間項目是 server 加的 `--expandable` class 藏起來
- 輪播：`.listing-dot-indicator__dot-container:only-child { visibility: hidden }`、`.hnf-overflow-carousel__content:has(> :only-child) { grid-auto-columns: 100% }`

## 特徵 CSS（探針槽位）

`.btn` 對應 primary 膠囊、`.link` 對應正文連結（#111 底線）、`.card` 對應 bento 磚（#F5F5F5、0 圓角）、`.panel` 對應 secondary 按鈕（框是 inset 1px 陰影）、`.input` 對應 Skapa 輸入框。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; min-height: 40px; background-color: #111111; color: #FFFFFF; border: 1px solid transparent; border-radius: 64px; padding: 0 24px; font-size: 12px; font-weight: 700; line-height: 1; transition: background-color .1s cubic-bezier(.4, 0, .4, 1), transform .1s cubic-bezier(.4, 0, .4, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #333333; }
.btn:active, [data-comp="button"]:active { background-color: #000000; transform: scale(.97); }
.link, [data-comp="link"] { color: #111111; text-decoration: underline; }
.card, [data-comp="card"] { background-color: #F5F5F5; color: #111111; border-radius: 0; padding: 16px; }
.panel, [data-comp="panel"] { background-color: transparent; color: #111111; border-radius: 64px; padding: 0 24px; box-shadow: inset 0 0 0 1px #111111; }
.panel:hover, [data-comp="panel"]:hover { box-shadow: inset 0 0 0 2px #111111; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #111111; border: 1px solid #929292; border-radius: 4px; padding: 8px 16px; }
.qg-bento { display: grid; gap: 12px; grid-template-columns: repeat(var(--qg-cols), minmax(0, 1fr)); grid-template-areas: var(--qg-areas); }
.qg-bento:has(> :nth-child(4):last-child) { --qg-areas-n: "a a" "b b" "c d"; --qg-areas-w: "a a b b" "a a c d"; }
```

## 五條紅線

1. **數量偽類只在 `tokens/count.css`**（Q1）；元件 CSS 只讀 token
2. **數量分支只寫自訂屬性**（Q10）、**不進 @media**（Q10）；寬度只在一條 @media 裡把 -n／-w 接上
3. **剛好 N 只命中一條**（Q11）；沒有命中的張數也有樣子（Q3、Q6：6～11 張不重疊、最後一列補滿）
4. **markup 與 JS 不帶數量**：沒有 `items-3`／`bento--5`、`Bento()` 收到 layout／count／columns 直接 throw、程式不讀 `tiles.length`（Q14）
5. **張數改變不改每一格的 markup**：位置由「第幾個」決定（`:nth-child(k) → --qg-pk`），不靠 class

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<div class="qg-bento">` 放幾張都行 | CMS 欄位存 `layout: "bento-5"`、前端 `switch (items.length)` |
| 新的張數 → 在 count.css 加一支 `:has(> :nth-child(N):last-child)`，只寫 token | 在元件旁邊寫 `.bento--6 .tile:nth-child(6) { … }` |
| 只有一張就收掉導航（`:has(> :only-child)`）| JS 判斷 `slides.length === 1` 再加 `is-single` |
| 寬窄差異寫成 -n／-w 兩個 token | 在 `@media` 裡再寫一遍同一個 `:has(…)` 選擇器 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | 按鈕 11、卡片 10、warnings 空 | 乾淨 |
| cls 有沒有第三方名稱 | draft 全文 grep mkto／geo-／onetrust／truste_／intercom／cookie／ot-sdk 皆 0 | 乾淨 |
| viewport.png | `claude -p` 逐區描述：無 modal／遮罩／cookie／聊天；頂端黑色 utility bar 是常駐導覽（Black Friday 文案）| 不收 utility bar |
| 字型 | `"Saudi Riyal", "Noto IKEA", …` —— Saudi Riyal 是貨幣符號字、Noto IKEA 授權不明 | 不內嵌（`.no-webfonts`），堆疊保留 Noto IKEA 在前、去掉 Saudi Riyal |
| draft「inset 陰影做內凹邊框」| computed 只有 2 處（`*-typography-label-s`）；樣式表是 `.hnf-btn--secondary --box-shadow: inset 0 0 0 1px #111`（hover 2px）| 收成 secondary 按鈕（`.qg-btn--ghost`）|
| draft「hover/active 位移縮放」| primary 按鈕 `:active` 縮放 | 收 `scale(.97)` |
| 30 組 keyframes | modal、loader、menu 滑入 | 不在本份範圍 |
| theme-modes「加 .theme-dark 有變化」| probe 自己加 class 測到的 Skapa 暗色 token；首頁沒有切換 | 只做淺色 |
| draft accent `#FFDB00`／`#007CC1` | Family 價格標與首頁藍色文字磚 | 收；藍磚白字 4.51 只用於 ≥24px 粗體 |
