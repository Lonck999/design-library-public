# Part Seam

> **元件的內部是封住的。要改它，只有三條縫：part 開放的部位、宿主上的參數、升級前的佔位。**
> 縫以外的地方，選擇器碰不到 —— 那不是限制，是合約。

拆解自 [www.redhat.com](https://api.example.com/en)（Red Hat Design System「rhds」＋ felt 主題），
擷取 **2026-11-03**。風格分類 `part-exposed` —— **第 1 份（1/2）**，本份開新分類。

| | |
|---|---|
| 主題檔 | `systems/redhat/DESIGN.md` |
| 擷取存檔 | `captures/redhat/`（2,281 元素 / 274KB CSS）|
| 缺口量測 | `bash scripts/_gap-2026-11-03.sh`（AY～BE 七組新軸）|
| 選站 | `node scripts/_cand-wc-2026-11-03.mjs <url>...`（40 站）|
| 原站線上實測 | `node scripts/_wc-live-2026-11-03.mjs`、`node scripts/_wc-parts-2026-11-03.mjs`（`NOJS=1` 量升級前）|
| 主張驗證 | `node scripts/_ps-claims-2026-11-03.mjs` → **17/17** |
| 負向控制 | `bash scripts/_ps-negctl-2026-11-03.sh` → 每個植入紅在預期那一條 |
| 看圖第二意見 | `claude -p --allowedTools Read`（capture 三張、預覽圖一張）|

---

## 用法

```html
<link rel="stylesheet" href="bundles/part-seam/styles.css">
<section data-ps-palette="darkest">
  <ps-cta variant="primary"><a href="/start">Get started</a></ps-cta>
  <ps-card>
    <h3 slot="header">Title</h3>
    <p>Body</p>
    <span slot="footer"><ps-cta><a href="#">Learn more</a></ps-cta></span>
  </ps-card>
</section>
<script src="bundles/part-seam/components/components.bundle.js"></script>
<script>PartSeam.define();</script>
```

| 元件 | 開放的 part | 宿主參數 | 刻意不開 |
|---|---|---|---|
| `ps-cta` | `container` | `--ps-cta-bg／-border／-ink／-padding／-radius／-arrow`（＋ `-hover`）| — |
| `ps-card` | `container`、`header`、`body`、`footer` | `--ps-card-bg／-border／-padding／-radius` | — |
| `ps-tag` | `icon` | `--ps-tag-bg／-border／-ink` | 🔴 外框 `#container`（原站 rh-tag 同）|
| `ps-tab` | `button`、`text` | `--ps-tab-indicator／-active` | — |
| `ps-tabs` | `tabs`、`panels` | — | — |

不跑 JS 的地方：`PartSeam.Cta({variant, text, href})` 等字串函式產出同樣的 light DOM，
`:not(:defined)` 規則會畫出同一個樣子（見下方 ③）。

🔴 **`tokens/seam.css` 必須最後載入** —— 三條縫都只寫在那裡。

---

## 為什麼開這個分類（G-25：缺席維度要拿量得出來的數字）

`status.mjs --quota` 11-02 起全滿。先排除「未定義分類」裡的兩個名字（G-201 的教訓）：

| 名字 | 查證 | 判 |
|---|---|---|
| `neobrutalism` | capture 2026-09-01 建；`bundles/press-block/README.md` 寫「拆解自 neobrutalism.dev」、commit `4dcaae6` 標「brutalism 2/2 滿額」| 已計入 brutalism（press-block），capture 的 style 標籤沒改，**不是漏登記的缺口** |
| `framer-agency` | omnira 四頁，Lonck 2026-09-09 指定詳查（G-30）| 一次性的指定任務，不是配額格 |

然後 `_gap-2026-11-03.sh` 量七組**以前沒量過**的軸（先 `grep '^row "' scripts/_gap*.sh` 比對既有 row）：

| 軸 | bundle | capture | |
|---|---|---|---|
| `::part(` | **1** | **437** | 🔴 |
| `::slotted(` | 0 | 703 | 🔴（ibm 一站 701）|
| `:defined` | 0 | 23 | 🔴 |
| `font-variant-alternates` | 0 | 50 | 🔴（oatly 一站 48）|
| `word-spacing` | 0 | 155 | 🔴（cloudscape 一站 109）|
| `cursor: url(` | 0 | 26 | 🔴 |
| `:host` | 4 | 4,499 | ibm 一站 4,033 |
| 對照 `line-height` | 704 | 12,680 | 尺沒壞 |

`::part`／`:defined`／`::slotted` 三條是同一個形狀：**元件邊界上的樣式介面**。
本庫 80 份 bundle 只有 `carbon-enterprise` 用過一次 `::part`，
而 capture 側 ibm、webawesome、daisy-anchor、infrequently 都有 —— **站在用，庫沒收到**。

⚠ 與既有分類的分界：
- `cascade-layered`（webawesome）問「層的先後」；本份問「元件內外的邊界」
- `render-contained`（bulkhead）的 `<share-button>` 是 Web Component，但那份問「渲染範圍」，而且 bundle 改成了 light DOM

## 選站（`_cand-wc-2026-11-03.mjs`，40 站）

| 站 | core | 軸 [part, defined, 宿主token, host/slotted, 自訂標籤, 宣告式shadow] | part 宿主 | 判 |
|---|---|---|---|---|
| **www.redhat.com** | **130** | **[92, 31, 71, 109, 20, 135]** | **9** | ✅ |
| www.ibm.com | 119 | [601, 7, 177, 1603, 32, 0] | 96 | 🔴 既有 capture（`carbon-enterprise`）|
| webawesome.com | 97 | [73, 1, 43, 0, 27, 0] | 25 | 🔴 既有 capture（`cascade-layered`）|
| ux.redhat.com | 78 | [5, 12, 18, 139, 16, 180] | 1 | 同一套 rhds 的文件站；part 宿主只有 1 |
| web.dev／developer.chrome.com | 67 | [2, 9, 182, 26, …] | 1 | part 只 2 條 |
| lit.dev | 60 | [12, 1, 4, 32, 15, 73] | 2 | `css=0/0`：抓不到外部樣式表（**原因未查**，可能是樣式在 JS 裡）|
| shoelace.style | 54 | [18, 3, 1, 2, 9, 0] | 8 | 次選（量小一截）|
| vaadin.com | 39 | [4, 1, 4, 938, 31, 0] | 3 | `:host` 多但 part 少 |

另 26 站 core < 35 或抓不到 CSS（完整清單在腳本輸出）。
⚠ 儀器盲區（G-200）：這台 fetch 版只讀 `<link>`＋內嵌 `<style>`＋一層 `@import`，**看不到 JS 注入的樣式與 adoptedStyleSheets** ——
lit.dev、carbondesignsystem.com、webcomponents.org 的 0 不代表沒用。

`check_prior_verdict.py redhat.com`／`ux.redhat.com`：無既有記錄；全 repo grep `redhat` 零命中。

## 原站實測（線上 CDP）

`_wc-live-2026-11-03.mjs`：3,425 元素（含 shadow 內）、**251 個自訂元素、240 個 shadow host、105 個用 adoptedStyleSheets**、11 個未升級（頁尾 `rh-footer*` 與第三方 `cs-native-frame-holder`）。
頁面 HTML 裡 **135 個 `<template shadowroot="open" shadowrootmode="open">`**（宣告式 shadow DOM，`curl` 直接看得到）。

`_wc-parts-2026-11-03.mjs`（升級後 vs `NOJS=1`）：

| 元件 | 升級後（shadow 內 part 的 computed）| 關 JS（`:not(:defined)` 規則）|
|---|---|---|
| `rh-cta[variant=primary]` | 宿主透明；**`[part=container]`** `#EE0000`、`1px solid #EE0000`、`16px 32px`、`64px` | **宿主本身** `#EE0000`、`1px solid #EE0000`、`64px`；`<a>` 帶 `16px 24px` |
| `rh-cta[variant=secondary]` | `[part=container]` 透明、`1px solid #151515` | 宿主 `1px solid #151515` |
| `rh-card` | `[part=container]` `#151515`、`1px solid #4D4D4D`、`16px` | 同（`rh-card` 有宣告式 shadow，關 JS 也已附上）|
| `rh-tab[active]` | `[part=button]::after` `#EE0000`、`3px` 寬、整高、貼 inline-start | 未升級：無 shadow |
| `rh-tag` | `#container`（**沒有 part**）`64px` 圓角、`4px 8px` | — |

⚠ 升級前後 primary CTA 的 padding 不同（`16px 32px` vs `<a>` 上的 `16px 24px`），寬度原站實測 192 vs 176 —— **原站自己就有 16px 的升級跳動**。本份照升級後的值，升級前改成跟它一樣（⑬）。

### 🔴 順帶修掉的：`capture.mjs` 在這種站按鈕抽到 0

第一次 capture `按鈕 0 / 線索 51`（G-7 紅線）。`_wc-diag` 量到原因：
shadow 內帶外觀的是 `<span part="container">`，但**文字是 light DOM 的 `<a>` 經 `<slot>` 投影進來** —— span 的 `textContent` 是空字串，
`looksLikeButton` 的 `shortText` 判 false，51 個 `rh-cta` 全滅。

修法（`capture.mjs` `resolveButtonStyleHost` ①）：shadow 分支的文字長度改看宿主，外觀仍看 shadow 內那個元素。
`--update` 重抓後 **4 顆真 CTA**；另 47 個是無外觀的 link 型 `rh-cta`（本來就不該算按鈕）。
回歸：`ibm` `--dry-run` 6 顆（舊 capture 3）、`webawesome` 14 顆（舊 5）—— 兩站都走 shadow 分支，**沒有變少**；
⚠ 變多的部分**沒拆開**是本修正造成還是原站改版（dry-run 抓的是今天的站，舊數字是當時的站），只能說「沒弄壞」。

---

## 三條縫

### ① part —— 只能改元件開放的部位

```css
.ps-compact ps-card::part(container) { padding: var(--ps-space-lg); }
.ps-feature ps-card::part(header)    { font-size: var(--ps-heading-md); }
ps-card:hover::part(container)       { border-color: var(--ps-border-strong); }
```

外部打 `ps-tag #container`、`ps-card [part=body]`、`ps-tag::part(container)` —— 全部無效（⑥）。

### ② 宿主參數 —— variant 是一組值，不是另一份畫法

```css
ps-cta[variant="primary"] { --ps-cta-bg: var(--ps-brand); --ps-cta-radius: var(--ps-radius-pill); … }
```

shadow 裡每個值只寫一次 `var(--ps-cta-bg, …)`。三種 CTA 共用**同一張** adopted 樣式表，表裡沒有任何 `variant`（④）。
深色區塊不是 variant：`data-ps-palette="darkest"` 切 `color-scheme`，`light-dark()` token 繼承進 shadow（③⑦）。

### ③ 升級前佔位 —— `:not(:defined)` 畫出同一個盒子

```css
ps-cta:not(:defined) { padding: var(--ps-cta-padding); border: 1px solid var(--ps-cta-border); background-color: var(--ps-cta-bg); … }
```

同一組宿主參數，升級前由 light DOM 畫、升級後由 shadow 畫。`?nodefine` 停在升級前量：
primary／secondary／卡片升級前後 **Δ 0px**（⑫⑬）。

---

## 主張（`_ps-claims-2026-11-03.mjs`，17/17）

| # | 主張 | 量什麼 |
|---|---|---|
| ① | 元件都升級、CTA 有 `[part=container]`、頁面無未升級元素 | `customElements.get`、`:not(:defined)` 數 |
| ② | primary 的 part＝原站實測值 | computed（#EE0000、1px、64px、16px 32px、700）|
| ③ | secondary 淺區框 #151515、深區框 #FFFFFF，同一元件 | computed |
| ④ | variant 不進 shadow：三種 CTA 共用同一張 adopted 表、表內無 variant | `adoptedStyleSheets[0]` 同一物件 |
| ⑤ | `::part` 只動被點名的部位，量**使用者看到的 h3** | computed |
| ⑥ | 縫以外改不到 | 注入外部樣式後讀 computed |
| ⑦ | 深區卡片＝原站 rh-card 實測 | computed |
| ⑧ | 作用中分頁線＝原站 rh-tab 實測 | `::after` computed |
| ⑨ | ↓ 鍵移動作用中／焦點／面板 | 事件 |
| ⑩ | 焦點在 slot 進來的 `<a>` 時 part 畫焦點環 | `:host(:focus-within)` |
| ⑪ | 內嵌字型 `status = loaded` | `document.fonts`（不用 `check()`，G-151）|
| ⑫ | 升級前畫出同一顆紅藥丸 | `?nodefine` computed |
| ⑬ | 升級前後尺寸差 ≤ 2px | 兩頁 `getBoundingClientRect` |
| ⑭ | 390 寬不溢出、分頁改單欄 | `scrollWidth`、grid 欄數 |
| ⑮ | part 的文字色對比 ≥ 4.5 | WCAG 實算 |
| ⑯ | **slot 進來的 `<a>`** 對它實際所在底色 ≥ 4.5、primary 白字 | WCAG 實算 |
| ⑰ | forced-colors 下 CTA／卡片 part 有實線邊界、分頁線可分辨 | `Emulation.setEmulatedMedia` |

### 🔴 量測器先紅／先綠的紀錄（G-198 形狀）

| # | 現象 | 誰錯 | 處置 |
|---|---|---|---|
| ④ 紅 | `same: false` | **元件錯**：`sheetFor()` 每個實例 `new CSSStyleSheet()`，註解說共用但沒有 | 加快取 |
| ⑥ 紅 | `outlineWidth: 3px` | **斷言錯**：Chrome 156 在 `outline-style: none` 時 computed `outline-width` 不歸零 | 改看 style |
| ⑬ 紅 21px | 升級後卡片變高 | **元件錯**：shadow 裡 `::slotted(*){margin:0}` 擋不住外部 `h3 { margin }` —— 外部文件的一般宣告在層疊上贏過 `::slotted` | 間距寫在 light DOM |
| ⑬ 紅 2.5px | footer 字級 16→18 | **元件錯**：宿主字級只寫在 `:not(:defined)`，升級後 footer 繼承 body | 宿主字級不限升級前 |
| ⑤ 假綠 | 量 `[part=header]` 28px 就綠 | **斷言量錯對象**：使用者看到的是 slot 進來的 h3，它有自己的 font 時 part 的字級傳不到 | 改量 h3 |
| ②⑮ 假綠 | 量 `[part=container]` 的 color 白 | **斷言量錯對象**：slot 進來的 `<a>` 被外部 `a{color}` 蓋成藍 —— **畫面是藍字紅底，對比 1.23** | 補 ⑯；`<a>` 的色寫在 light DOM |

⚠ ②⑮ 假綠那條 **`audit-render` 也報 `lowContrast: none`**：它往 light DOM 祖先找底色，找到 section 白底（藍字白底 5.57 合格），
**看不到字其實疊在 shadow 裡的紅色 part 上**。同 KNOWN-ISSUES 10-30「對比計算讀不到 `::before` 填色」—— 這次是讀不到 shadow 填色。

## 偏離原站

| 原站 | 本份 | 為什麼 |
|---|---|---|
| 元件名 `rh-*`、參數 `--rh-cta-*` | `ps-*`、`--ps-cta-*` | 不冒用原站的元件名（自訂元素名全域唯一）|
| primary 升級前 `16px 24px`、升級後 `16px 32px`（寬差 16px）| 兩邊都 `16px 32px` | 原站有升級跳動，本份紅線 ⑬ 不准 |
| 區塊屬性 `color-palette="darkest"`／`data-rh-theme` | `data-ps-palette="darkest"` | 只收兩種（原站有 lightest/lighter/light/dark/darker/darkest）|
| `rh-cta` 預設型有 `→` 箭頭 icon（SVG）| 文字 `→`，`--ps-cta-arrow` 控制顯示 | 不搬 SVG 資產 |
| 宣告式 shadow DOM（伺服器輸出 `<template shadowrootmode>`）| 只在 JS 裡 `attachShadow`；`attach()` 會沿用已存在的 shadowRoot | 靜態 bundle 沒有伺服器；接得上宣告式（未實測）|
| 卡片有 `image` part | 未做 | 不搬圖片資產 |

## 字型

Red Hat Display／Text 可變字型（latin 子集），**原站送出的那兩個檔，原封不動**（30,672／30,096 bytes）。
name table：`Copyright 2024 The Red Hat Project Authors`、`https://api.example.com`。
授權全文 `assets/fonts/OFL-RedHat.txt`（`github.com/RedHatOfficial/RedHatFont` 的 LICENSE）：SIL OFL 1.1，
🔴 **Reserved Font Name「Red Hat」** ⇒ 修改後不可再叫 Red Hat。本份沒改、沒再子集化。

## 本份沒有的（第 2 份可以補）

- **宣告式 shadow DOM 實測**：原站 135 個 `<template shadowrootmode>`，本份只在 JS 裡附 shadow
- **`:state()`（CustomStateSet）**：capture 側 0、bundle 側 0 —— 生態還沒用
- **`exportparts`**：巢狀元件把內層 part 轉出來（原站 `rh-tabs` 有 `tabs-container`），本份 `ps-tabs` 沒轉出 `ps-tab` 的 part
- **表單元件**（`ElementInternals`／`formAssociated`）：原站首頁沒有
- 次選 `shoelace.style`（core 54、part 宿主 8）

## 同晚發現但沒處理的（不中途換題）

見 `BACKLOG.md` 2026-11-03。
