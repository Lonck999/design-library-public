---
version: alpha
name: Tally Column
themeReinterpretation: false
description: '「至少 N 則」就換排法，不數總數、不靠 class。同一份 <ul class="tc-links">，tokens/count.css 依門檻由小到大疊：預設＝只有 1 則（左文右圖、上下置中、沒有分隔線，原站 .container_standard__item:only-child { align-self: center }）；:has(> :nth-child(2)) 至少 2 則 → 中寬（容器 480～700px）改兩欄 1fr 1fr、寬層圖片跨兩列、次要新聞接在頭條文字下（原站 2 則的樣子）；:has(> :nth-child(3)) 至少 3 則 → 寬層改 6 軌：頭條文字 2 軌、圖 4 軌跨兩列、第 2 則仍在文字下、第 3 則起在圖下方三則一列（原站沒有這一級：3 則以上全部疊在 442px 文字欄，_sc-orig 量到 W=1200 時 7 則高 2219px、圖片下方整片空白）。最後一列用奇偶／餘數補滿：中寬最後一則是第偶數個（:last-child:nth-child(2n)，原站同一條）⇒ 它單獨一列 → 跨滿並改左圖右文；寬層最後一則是第 3n 個 ⇒ 跨滿，第 3n+4 個 ⇒ 最後兩則各半；跨出去的那幾則用 subgrid 接上外層格線，圖永遠不比一般次要新聞大（原站中寬跨滿那則仍上圖下文、高 430px ＝ 其他的 1.5 倍）。頭條是「第一個」不是 class：:first-child 用 display: contents 把文字與圖直接放進外層格線。分支只寫自訂屬性；寬度層只在 count.css 檔尾兩條 @container tc（30rem／43.75rem ＝ 原站 480px／700px），把 -n／-m／-w 接到元件讀的那一組，@container 裡沒有結構偽類。元件 JS 不收 layout／count／columns／lead 參數也不讀 stories.length。視覺沿用 CNN 首頁淺色：白底、#0C0C0C 標題（CNN Sans Display 頭條 20/26 500、次要 14/20 500）、Noto Serif 14/20 #262626 導言、圖片 16:9 4px 圓角、右下 10/12 #6E6E6E 圖說、次要新聞之間 1px #E6E6E6 上框＋16px、#D50000 Live 文字 label、Sign in 白底 1px #E6E6E6 8px 圓角 14/20 700、區塊標題 16/20 700 大寫 0.5px 字距；欄距 24、列距 16、文字欄 442（容器 < 1100px 收成 326）。拆解自 www.cnn.com（擷取 2026-11-29，只做淺色），風格分類 count-adaptive 第 2 份。'
colors:
  primary: "#0C0C0C"
  secondary: "#262626"
  tertiary: "#F8F8F8"
  neutral: "#6E6E6E"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F8F8F8"
  text: "#0C0C0C"
  ink: "#0C0C0C"
  heading: "#0C0C0C"
  muted: "#6E6E6E"
  line: "#E6E6E6"
  focus: "#0C0C0C"
  action: "#FFFFFF"
  onAction: "#0C0C0C"
  link: "#0C0C0C"
  accent: "#D50000"
  brand: "#CC0000"
typography:
  h1:
    fontFamily: '"CNN Sans Display", cnn_sans_display, helveticaneue, Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 20px
  h2:
    fontFamily: '"CNN Sans Display", cnn_sans_display, helveticaneue, Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 20px
  h3:
    fontFamily: '"CNN Sans Display", cnn_sans_display, helveticaneue, Helvetica, Arial, sans-serif'
    fontSize: 20px
    fontWeight: 500
    lineHeight: 26px
  body:
    fontFamily: '"CNN Sans Display", cnn_sans_display, helveticaneue, Helvetica, Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.15
  button:
    fontFamily: '"CNN Sans Display", cnn_sans_display, helveticaneue, Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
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
  md: 8px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.md}"
    padding: 0px 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px 0px 0px
---

# Tally Column

> **「至少 N 則」就換排法。同一份清單，門檻由小到大疊（1 則 → 至少 2 → 至少 3），門檻之間的每個數量都用同一種排法；最後一列用奇偶／餘數補滿。分支只寫 token，寬度層只換「讀哪一組 token」。**

拆解自 [CNN 首頁](https://api.example.com/)的 `.container_standard`，擷取 2026-11-29（淺色）。風格分類 `count-adaptive` —— **第 2 份**。bundle 名 `tally-column`，capture slug `standard-count`。

## 為什麼選這站

`BACKLOG.md` 11-27 第 2 份方向表第一列：🔴「至少 N 個」換排法 —— 第 1 份 `quorum-grid` 的主角是「剛好 N 個」的模板表，至少型只用在麵包屑。候選欄寫著 cnn `container_standard__field-links:has(> …:nth-of-type(2))`（DISC 5，未細查）。

今晚重跑 `node scripts/_qq-live-2026-11-27.mjs https://api.example.com`：`RULES=39 SITES=7 DISC=5 LAYOUT=3 COMP=4 blocked=1`。DISC 的五條：

| 規則 | 頁上選到／基底 |
|---|---|
| `.container_standard__item:only-child .container_standard__link:first-of-type { align-self; margin-bottom }` | 8／14 |
| `.container_standard__item:only-child .container_standard__link:nth-of-type(2), … { align-self; height; margin-bottom }` | 8／11 |
| `.container_standard__field-links:has(> .container_standard__item:nth-of-type(2)) { row-gap; grid-template-columns }` | 3／11 |
| `.container_standard__item:first-of-type:not(:only-child) .container_standard__link:first-o… { margin-bottom }` | 3／11 |
| `body:not(.layout-homepage-mobile.kiln-edit…) { flex-wrap }` | 1／5（不是本元件）|

⇒ 同一頁 11 個 `.container_standard`，8 個 1 則、3 個 2 則（`_sc-orig` S1 逐個印出）—— 頁上真的在依「有幾則」分岔。

## 原站實測（`node scripts/_sc-orig-2026-11-29.mjs` → `captures/standard-count/_sc-orig.json`；self-test 1/1）

壓力：複製第一個 standard 容器、子項換成 N 則（N=1…7）、容器寬強制為 W。

| 視窗／W | N=1 | 2 | 3 | 4 | 5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| 1440／1200 高 | 437 | 476 | 824 | 1173 | 1522 | 1870 | **2219** |
| 1440／1200 欄 | 442 734 | 同 | 同 | 同 | 同 | 同 | 同 |
| 1440／650 高 | 193 | 638 | 489 | 934 | 785 | 1231 | 1081 |
| 1440／650 欄 | **326 300** | 313 313 | 同 | 同 | 同 | 同 | 同 |
| 1440／650 最後一則跨滿 | — | ✓（430 高）| ✗ | ✓ | ✗ | ✓ | ✗ |
| 800／400 | 單欄 | 單欄 | … | | | | |

- 寬層（> 700px）：頭條 `display: contents`，文字在第 1 欄、圖在第 2 欄並用負 margin（`calc(-100%*9/16 - credit)`）讓第 1 欄的次要新聞往上流到圖旁邊；`field-wrapper::after` 是一個 16:9 的空盒，替圖保留高度。**3 則以上全部疊在 442px 的第 1 欄**，高度每則 +349，右欄圖片下方空白
- 中寬（`@container standard (width >= 480px) and (width <= 700px)`）：`:has(> item:nth-of-type(2))` 改 `1fr 1fr`、頭條 `:first-of-type:not(:only-child)` 跨滿、`:last-child:nth-of-type(2n)` 跨滿 —— 但跨滿那則仍是上圖下文，高 430（同區其他 280）
- `@media (width <= 959px)` 裡再套 `@container (width <= 599px)` 改單欄 —— 本份不收這個「視窗 × 容器」的雙條件，只看容器

## 特徵 CSS（探針槽位）

`.btn` 對應 Sign in（白底、1px #E6E6E6、8px）、`.link` 對應新聞標題連結（#0C0C0C、無底線、hover 底線）、`.card` 對應次要新聞（白底、上框 1px #E6E6E6＋16px）、`.panel` 對應自訂 label 底（#F8F8F8、4px）、`.tc-flag` 對應圖上角標（原站 `.card__label`，全頁唯一的陰影 `0 12px 20px rgba(106,115,129,.22)`；原站在 standard 裡藏掉，本份收給頭條用，漸層起點改 #D50000 讓白字到 5.48:1）。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; height: 30px; background-color: #FFFFFF; color: #0C0C0C; border: 1px solid #E6E6E6; border-radius: 8px; padding: 0 12px; font-size: 14px; font-weight: 700; line-height: 20px; letter-spacing: 0.2px; transition: border-color .2s ease; }
.btn:hover, [data-comp="button"]:hover { border-color: #0C0C0C; }
.link, [data-comp="link"] { color: #0C0C0C; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; text-underline-offset: 3px; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #0C0C0C; border-radius: 0; border-top: 1px solid #E6E6E6; padding: 16px 0 0; }
.panel, [data-comp="panel"] { background-color: #F8F8F8; color: #0C0C0C; border-radius: 4px; padding: 0 8px; }
.tc-flag { display: inline-flex; align-items: center; height: 26px; padding: 0 8px; border-radius: 4px 0; background: linear-gradient(90deg, #D50000 0%, #A4001E 100%); color: #FFFFFF; font-size: 14px; font-weight: 700; line-height: 20px; text-transform: capitalize; box-shadow: 0 12px 20px rgba(106, 115, 129, 0.22); }
.tc-links { display: grid; column-gap: 24px; row-gap: 16px; grid-template-columns: var(--tc-cols); }
.tc-links:has(> :nth-child(2)) { --tc-cols-m: minmax(0, 1fr) minmax(0, 1fr); --tc-lead-self-m: start; --tc-lead-self-w: start; }
```

## 五條紅線

1. **結構偽類只在 `tokens/count.css`**（S1）；元件 CSS 只讀 token
2. **分支只寫自訂屬性**（S2）、**@container 裡沒有結構偽類**（S3a）；寬度層只有兩條 `@container tc`，門檻＝原站（S3b）
3. **門檻由小到大疊、只寫「至少」**：沒有任何「剛好 N」的分支；每個數量都有樣子（C1 不重疊、C3 圖下方每一列從 0 排到右緣）
4. **markup 與 JS 不帶數量**：頭條是 `:first-child` 不是 `.is-lead`；`Standard()` 收到 layout／count／columns／lead 直接 throw、不讀 `stories.length`（S4）
5. **跨出去的那則不能變成最大的那則**：subgrid 接外層格線，圖不比一般次要新聞大、左緣落在格線上（C4、C7、C10）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<ul class="tc-links">` 放幾則都行，第一則自動是頭條 | CMS 存 `layout: "standard-grid-3"`、前端 `switch (stories.length)` |
| 新的排法 → 在 count.css 加一級 `:has(> :nth-child(N))`，只寫 token | `.standard--many .item:nth-child(n+3) { … }` 寫在元件旁邊 |
| 最後一列補滿用 `:last-child:nth-child(an + b)` | JS 數完再給最後一則加 `is-orphan` |
| 寬窄差異寫成 -n／-m／-w 三個 token | 在 `@container` 裡再寫一遍同一個 `:has(…)` 選擇器（原站中寬的寫法）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth | **按鈕 3**（<5，G-7 停下來查）：Sign in、兩個圖說連結 | 新聞首頁的 UI 幾乎全是連結 —— 真按鈕只有 Sign in；按鈕樣式從 live computed 量（`_sc-orig --s4`），不用 draft 的圖說樣本 |
| cls 有沒有第三方名稱 | draft 全文 grep：onetrust 1（keyframes 名單裡的 `onetrust-fade-in`）、piano 0、mkto／geo-／truste_／intercom／cookie 0 | 乾淨（keyframes 不收）|
| viewport.png | `claude -p` 逐區描述：頂端 270px 是 CNN Style 自家推廣橫幅（Advertisement），無 modal／cookie／遮罩／聊天 | 不收廣告區 |
| 字型 | `cnn_sans_display` 自有字型；導言 `noto_serif` | 不內嵌（`.no-webfonts`）；堆疊保留原站後備 helveticaneue → Helvetica → Arial、Georgia |
| draft「純中性色」| accent #D50000 只出現在 label、時間戳 | 收成 `--tc-accent`，只給 14px 700 的文字 label（白底 5.48:1）|
| 2 個按鈕文字對比 < 4.5 | 那兩個「按鈕」是圖說（#6E6E6E／#B1B1B1 在 #E6E6E6 圖片佔位底上）| 不是按鈕；圖說在白底上用 #6E6E6E（5.10:1）|
| 24 組 keyframes | 廣告 loader、影片、mapbox、onetrust | 不在本份範圍 |
| theme-modes | dualTheme false | 只做淺色 |
