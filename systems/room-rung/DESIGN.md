---
version: alpha
name: Headroom Rung
themeReinterpretation: false
description: '夠高才釘。高度斷點是一組跟寬度斷點分開的設計系統尺標 —— sm 0rem／md 40rem／lg 48rem／xl 60rem／2xl 80rem（PatternFly --pf-t--global--breakpoint--height--*；寬度那組是 576／768／992／1200／1450，同名不同數）—— 元件用修飾類宣告自己要多少高度：.hd-m-sticky-top-on-md-height＝視窗至少 40rem 高才以 position: sticky 釘在捲動容器頂，更矮就是一般區塊、跟著捲走；.hd-m-sticky-bottom-on-lg-height＝至少 48rem 才釘在容器底；.hd-m-visible-on-lg-height／.hd-m-hidden-on-lg-height＝至少 48rem 才出現／就收起（toolbar 展開的篩選 vs 一顆 Filters 鈕）。門檻是 mobile-first 的 min-height（夠高才獲得，不必另寫放棄分支），只在 tokens/height.css 寫一次：每層一條 @media，裡面只換 :root 的開關 token（--hd-room-* 0／1、--hd-pin-* static／sticky、--hd-vis-*／--hd-hid-* none／flex）；修飾類只挑「讀哪一層」、元件只讀開關，兩者都沒有 @media（原站把 position／inset／z-index／背景／邊框／陰影 6 條宣告 × 6 種區塊 × 5 層 × 上下兩側全部展開重寫）。釘住才有的裝飾跟同一個開關：breadcrumb 的下方內距 16px、陰影 rgba(41,41,41,.2) 0 4px 6px -4px、z-index 300 都寫成「數值 × --hd-room」，不釘時 0。中介 token 用 @property 註冊成不繼承，釘住區塊裡的巢狀區塊不會跟著釘。sm＝0 永遠成立，直接寫在 :root 預設。@media 不能讀 var()，所以門檻數字寫兩次（--hd-h-* 與 @media）、用腳本互相比對。元件 JS 不收高度參數、不讀 innerHeight（原站 React Page 另用 resize observer 寫 pf-m-height-breakpoint-*，同一組門檻算兩次、而樣式表 0 條規則吃它）。門檻看的是視窗高，sticky 分到的是捲動容器（1440×640 時 .hd-main 只剩 539px）。視覺沿用 PatternFly v6 淺色：#F2F2F2 外框（masthead、側欄）、#FFFFFF 主容器（16px 圓角、4px 白框）、#151515 字、#4D4D4D 次要字、#0066CC 連結（breadcrumb 有底線）與 primary 膠囊按鈕（8px 24px、hover #004D99、active #003366）、#E0E0E0 卡片 ::before 1px 邊、16px 卡片圓角、6px 側欄連結／圖示按鈕圓角、側欄目前項白底＋3px #0066CC 直條、14/21 Red Hat Text、24/31.2 600 Red Hat Display 標題、auto-fill minmax(250px, 1fr) 卡片網格 16px 間距。拆解自 patternfly.org page react-demo「Sticky section breadcrumb (with breakpoints)」（擷取 2026-11-26，只做淺色），風格分類 height-gated 第 2 份。'
colors:
  primary: "#0066CC"
  secondary: "#4D4D4D"
  tertiary: "#F2F2F2"
  neutral: "#4D4D4D"
  background: "#F2F2F2"
  surface: "#FFFFFF"
  surfaceAlt: "#F2F2F2"
  text: "#151515"
  ink: "#151515"
  heading: "#151515"
  muted: "#4D4D4D"
  line: "#E0E0E0"
  controlLine: "#8C8C8C"
  focus: "#0066CC"
  action: "#0066CC"
  actionHover: "#004D99"
  onAction: "#FFFFFF"
  link: "#0066CC"
typography:
  h1:
    fontFamily: '"Red Hat Display", RedHatDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 24px
    fontWeight: 600
    lineHeight: 31.2px
  h2:
    fontFamily: '"Red Hat Display", RedHatDisplay, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 600
    lineHeight: 27px
  h3:
    fontFamily: '"Red Hat Text", RedHatText, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 21px
  body:
    fontFamily: '"Red Hat Text", RedHatText, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  button:
    fontFamily: '"Red Hat Text", RedHatText, -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
rounded:
  none: 0px
  sm: 6px
  lg: 16px
  full: 999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.full}"
    padding: 8px 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 24px
---

# Headroom Rung

> **夠高才釘。高度斷點是一組設計系統尺標（sm 0／md 40rem／lg 48rem／xl 60rem／2xl 80rem），元件用修飾類宣告「我要至少多高才釘」；門檻只在 tokens/height.css 寫一次、只換開關 token，修飾類與元件都沒有 @media。**

拆解自 [patternfly.org page react-demo「Sticky section breadcrumb (with breakpoints)」](https://api.example.com/components/page/react-demos/sticky-section-breadcrumb-with-breakpoints)，擷取 2026-11-26（淺色）。風格分類 `height-gated` —— **第 2 份**（滿額 2/2）。bundle 名 `headroom-rung`，capture slug `room-rung`。

## 為什麼選這站（G-22：跟第 1 份的分工）

11-25 `pin-yield`（apple.com/apple-vision-pro）開分類時，BACKLOG 列了第 2 份的四個空洞，第一列 🔴 是「高度斷點做成設計系統 token＋修飾類」—— pin-yield 是**單一頁面的地板**（max-height ≤ 地板就放棄），不是一組可重用的高度斷點。

當時的卡點：`_hq-live-2026-11-25.mjs` 量 patternfly.org 首頁與 page html-demos 兩頁，`pf-m-sticky-top-on-*-height` 規則都在樣式表裡、頁上 **0 個元素用**（SITES=0）。

1. 讀 patternfly.org `/components/page/react-demos` 的 HTML，找到三個全頁 demo 連結，其中一個名字就叫 `sticky-section-breadcrumb-with-breakpoints`
2. `node scripts/_hq-live-2026-11-25.mjs --self-test`（2/2）後量三頁：

| 頁 | RULES | SITES | LIVE_T／S | FLIPS | 判 |
|---|---|---|---|---|---|
| **react-demos/sticky-section-breadcrumb-with-breakpoints** | 46 | **2** | **1／0** | **1** | ← 選它：`.pf-v6-c-page__main-breadcrumb.pf-m-sticky-top-on-md-height` @ `(min-height: 40rem)` |
| react-demos/sticky-section-group | 46 | 0 | 0／0 | 0 | 沒用高度修飾類 |
| html-demos/sticky-section-breadcrumb-with-breakpoints | 0 | — | — | — | 載不到樣式（未查原因）|

⚠ 頁上**只有 1 個元素**真的吃高度修飾類（G-20 型：單一實例）。本份收它的理由是**識別度在系統，不在頁面**：樣式表裡有完整的尺標（5 層 token）＋ 4 種修飾類（sticky-top／sticky-bottom／visible／hidden × 5 層 × 10 種區塊／toolbar 元件）；頁面那一個實例證明它是活的、門檻真的是 40rem。sticky-bottom 與 visible／hidden 在這頁**沒有實例**，本份的例頁用到它們是**依樣式表**寫的，不是依頁面量的（README「沒量的」）。

## 原站實測（`node scripts/_rr-orig-2026-11-26.mjs` → `captures/room-rung/_rr-orig.json`；self-test 1/1）

捲動祖先（`.pf-v6-c-page__main`）捲 400 後 breadcrumb `rect.top − 容器 top ＝ computed top（0）` 才算釘住（G-224⑤）。

| 視窗 | 釘住 | 容器高 | breadcrumb 高 | padding-block-end | box-shadow | z | `.pf-v6-c-page` 的 JS class |
|---|---|---|---|---|---|---|---|
| 1440×900 | ✓ | 799 | 53 | 16px | rgba(41,41,41,.2) 0 4px 6px -4px | 300 | `pf-m-height-breakpoint-lg` |
| 1440×768 | ✓ | 667 | 53 | 16 | 同 | 300 | lg |
| 1440×767 | ✓ | 666 | 53 | 16 | 同 | 300 | **md** |
| 1440×640 | ✓ | **539** | 53 | 16 | 同 | 300 | md |
| **1440×639** | **✗** | 538 | 37 | **0** | **none** | auto | **sm** |
| 1440×560 | ✗ | 459 | 37 | 0 | none | auto | sm |
| 1024×640／639 | ✓／✗ | 539／538 | 53／37 | | | | md／sm |
| 390×844／639 | ✓／✗ | 718／513 | 74／58（換兩行）| 16／0 | | | lg／sm |
| 844×390 | ✗ | 289 | 37 | 0 | | | sm |

- 門檻 40rem＝640px，**跟寬度無關**（390／1024／1440 同一條）
- JS class 的門檻跟 CSS 一致（767→md、768→lg、639→sm），但 styles.css 裡 **0 條規則**用 `pf-m-height-breakpoint-*` —— 同一組門檻算兩次
- 視窗高 640 時，sticky 真正分到的容器高只有 539（640 − masthead 69 − 外距 24 − 框 8）

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| 每層一條 `@media (min-height: Xrem)`，裡面對 6 種區塊各寫一條完整的 sticky 規則（position／inset／z-index／背景／邊框／陰影），上下兩側各一份（styles.css 4219–4238）| 每層一條 @media，**只換 `:root` 的 4 個開關 token**；修飾類 `--hd-room: var(--hd-room-md)` 挑層；元件 `position: var(--hd-pin)` | 高度 @media 只在一個檔、只有自訂屬性（H1、H3）；修飾類 18 條全不在 @media 裡（H4）|
| breadcrumb 的 sticky 下方內距：再一組 5 層 @media 改 `--pf-v6-c-page__main-breadcrumb--PaddingBlockEnd` | `padding-block-end: calc(16px × --hd-room)` | 裝飾跟同一個開關（H6）|
| `@media (min-height: 0)` | sm 直接寫在 `:root` 預設 | 永遠成立的條件不必 @media |
| toolbar `pf-m-visible-on-*-height` 換 `--pf-v6-hidden-visible--Display` | `display: var(--hd-vis-lg)`（none／flex）| 原站這一支本來就是 token 型 —— 本份把 sticky 也改成同一種寫法 |
| React resize observer 寫 `pf-m-height-breakpoint-*` | 不寫；元件 JS 0 處讀高度（H8）| 門檻只有一個來源 |
| PF 的元件變數是一般繼承 | `@property --hd-room { inherits: false }` | 釘住區塊裡的巢狀區塊不會跟著釘（H9）|

## 特徵 CSS（探針槽位）

`.btn` 對應 primary 膠囊、`.link` 對應 breadcrumb 連結（有底線）、`.card` 對應卡片（邊框原站畫在 `::before`，探針頁直接寫在 border）、`.panel` 對應釘住的 breadcrumb 區塊（釘住狀態的陰影）。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; background-color: #0066CC; background-image: radial-gradient(circle, transparent 1%, color-mix(in srgb, currentColor 15%, transparent) 2%); background-position: center; background-size: 15000% 15000%; background-repeat: no-repeat; color: #FFFFFF; border: 0; border-radius: 999px; padding: 8px 24px; font-size: 14px; line-height: 21px; transition: background-color .2s cubic-bezier(.4, 0, .7, .2), background-size .2s cubic-bezier(.4, 0, .7, .2); }
.btn:hover, [data-comp="button"]:hover { background-color: #004D99; }
.btn:active, [data-comp="button"]:active { background-color: #003366; background-size: 100% 100%; transition-duration: 0s; }
.link, [data-comp="link"] { color: #0066CC; text-decoration: underline; }
.link:hover, [data-comp="link"]:hover { color: #004D99; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #151515; border: 1px solid #E0E0E0; border-radius: 16px; padding: 24px; }
.panel, [data-comp="panel"] { background-color: #FFFFFF; color: #151515; border-radius: 0; padding: 16px 20px 16px; box-shadow: rgba(41, 41, 41, .2) 0 4px 6px -4px; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #151515; border: 1px solid #8C8C8C; border-radius: 6px; padding: 8px 16px; }
:root { --hd-room-md: 0; --hd-pin-md: static; }
@media (min-height: 40rem) { :root { --hd-room-md: 1; --hd-pin-md: sticky; } }
.hd-m-sticky-top-on-md-height { --hd-room: var(--hd-room-md); --hd-pin: var(--hd-pin-md); }
```

## 六條紅線

1. **尺標寫一次、門檻＝尺標**：`--hd-h-md: 40rem` 與 `@media (min-height: 40rem)` 同數（H2）；高度尺標跟寬度尺標同名不同數，不可互相推導
2. **mobile-first**：門檻一律 `min-height`；比門檻矮就是預設的一般區塊，不寫放棄分支（H2 擋 max-height）
3. **分支只換開關、只在 :root**（H3）；**修飾類沒有 @media**（H4）；元件只讀開關
4. **裝飾跟開關走**：陰影 alpha、下方內距、z-index 都乘 `--hd-room`（H6）—— 只換 position 會留下「沒釘卻有陰影」
5. **中介 token 不繼承**（H9）
6. **JS 不算高度層**（H8）；元件只收尺標名（sm／md／lg／xl／2xl），尺標外的字串 throw

## Do / Don't

| ✅ | ❌ |
|---|---|
| `<section class="hd-section hd-m-sticky-top-on-md-height">` | 在元件旁邊寫 `@media (min-height: 640px) { .breadcrumb { position: sticky } }` |
| 新的門檻 → 先在尺標加一層 | 臨時寫 `@media (min-height: 650px)` 只給一個元件用 |
| 陰影 `rgba(41,41,41, calc(.2 * var(--hd-room)))` | 只把 position 換掉，陰影留著 |
| 門檻用「視窗 − 外框」去想預算（640 → 容器 539）| 把 40rem 當成 sticky 區塊分到的高度 |
| React／JS 端只傳 `stickyTop: "md"` | JS 讀 `innerHeight` 自己判斷要不要加 sticky class |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth：按鈕 2（<5）| 原始碼線索 1 —— 本頁是 demo 骨架，按鈕只有 skip link（primary）與 masthead 的 menu toggle；`viewport.png` 經 `claude -p` 逐區描述：沒有 modal／遮罩／cookie 橫幅；左下角有 PF 文件站的全頁 demo 浮動工具列 | 主按鈕取 skip link 的 `pf-v6-c-button pf-m-primary`（#0066CC、pill、8px 24px）；浮動工具列不收 |
| cls 有沒有第三方名稱 | 抽到的 cls 全是 `pf-v6-c-*` | 乾淨 |
| 卡片 border 0 | PF6 卡片邊框畫在 `::before`（`_rr-dump` cardBefore：1px solid #E0E0E0、16px）| card token 寫 1px #E0E0E0 |
| 字型 | Red Hat Text／Display（press-ledger 同一個設計系統，當時不內嵌）| 不內嵌（`.no-webfonts`），堆疊保留 Red Hat 在前 |
| 20 組 keyframes | skeleton／spinner／chatbot／按鈕通知動畫 | 不在本份範圍 |
| theme-modes 判單一主題、但取到深色值 | 主題由 `<head>` 內聯 script 讀 `localStorage`＋`matchMedia` 後加 `.pf-v6-theme-dark` class —— probe-theme 的 `prefersColorScheme: false` 是因為切換在 JS 不在 CSS（KNOWN-ISSUES 11-22 class 型暗色同族）| 只做淺色；暗色未收 |
| draft「元件使用漸層背景」→ verify 特徵 CSS 第一輪 2/3 缺漸層 | 不是裝飾漸層：`--pf-v6-c-button--Background--click: radial-gradient(circle, transparent 1%, color-mix(in srgb, currentcolor 15%, transparent) 2%) center/15000% 15000%`，`:active` 時 `background-size: 100% 100%; transition-duration: 0s` ＝ 點擊漣漪 | 收進 `.hd-btn`（背景色改寫成 `background-color`，不再用 `background` 簡寫蓋掉圖層）|
| 原站還有 `@media screen and (max-height: 518px)`（chatbot 內捲）| `.pf-chatbot*` 在矮視窗改 `overflow: auto` | 不在本份範圍（本頁沒有 chatbot）|
