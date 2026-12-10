# Hydrate Gate

> **元件升級前不畫替身：整批藏起來、位置先留好、畫完才放行。**

拆解自 [www.va.gov](https://api.example.com/)（VA Design System，Stencil 編譯的 `va-*` Web Components），
擷取 **2026-11-04**。風格分類 `part-exposed` —— **第 2 份（2/2），分類滿額**。

| | |
|---|---|
| 主題檔 | `systems/va/DESIGN.md` |
| 擷取存檔 | `captures/va/`（583 元素／620KB CSS／四支 probe 齊）|
| 選站 | `node scripts/_cand-wc-2026-11-03.mjs <url>...`（今晚再掃 68 站）|
| 原站線上實測 | `node scripts/_wc-live-2026-11-03.mjs https://api.example.com/`、`node scripts/_hg-live-2026-11-04.mjs https://api.example.com/`（`NOJS=1` 量關 JS）|
| 主張驗證 | `node scripts/_hg-claims-2026-11-04.mjs` → **14/14** |
| 負向控制 | `bash scripts/_hg-negctl-2026-11-04.sh` → **18/18**，每個植入紅在預期那一條 |
| 預覽圖 | `node scripts/_hg-shoot-2026-11-04.mjs` → `assets/preview-ui-kit.png` |
| 看圖第二意見 | `claude -p --allowedTools Read`（capture 三張、預覽圖兩輪）|

---

## 用法

```html
<head>
  <!-- 🔴 閘門：只有 JS 會跑時才關；3 秒後元件仍未註冊就自己打開 -->
  <script>
    document.documentElement.classList.add('hg-gate');
    setTimeout(function () { if (!customElements.get('hg-button')) document.documentElement.classList.remove('hg-gate'); }, 3000);
  </script>
  <link rel="stylesheet" href="bundles/hydrate-gate/styles.css">
</head>
<body>
  <hg-button text="Create account"></hg-button>
  <hg-button secondary text="Feedback"></hg-button>
  <hg-link href="/claims" text="Check your claim status"></hg-link>
  <hg-link-action type="secondary" href="/find" text="Find a location"></hg-link-action>
  <hg-icon tone="health"></hg-icon>
  <hg-text-input label="Email address" form-heading="Sign up" type="email" required></hg-text-input>
  <script src="bundles/hydrate-gate/components/components.bundle.js"></script>
  <script>HydrateGate.define();</script>
</body>
```

🔴 **文字寫在屬性裡**（`text=` / `label=` / `form-heading=`），不是子節點 —— 這是原站 `va-button`／`va-link` 的寫法，也是本份識別度的來源。

| 元件 | 開放的 part | 宿主參數 | 刻意不開 |
|---|---|---|---|
| `hg-button` | `button` | `--hg-button-bg／-ink／-ring`（＋ `-hover`／`-active`）、`--hg-button-padding` | — |
| `hg-link` | `anchor` | `--hg-link-ink／-visited／-weight／-bg-hover` | — |
| `hg-link-action` | `anchor`、`icon` | `--hg-action-ink／-icon-bg／-icon-ink`（＋ `-hover`）| 🔴 文字 `.text`（原站 va-link-action 的 `.link-text` 也沒開）|
| `hg-icon` | — | `--hg-icon-bg／-size`、`tone=` | — |
| `hg-text-input` | `form-header`、`label`、`input` | `--hg-heading-form`、`--hg-input-max` | — |

不跑 JS 的地方：`HydrateGate.Button({text})` 等字串函式產出同樣的宿主標記（`check-bundles` 用這組）。

🔴 **`tokens/gate.css` 必須最後載入**。

---

## 選站

`part-exposed` 缺 1。第 1 份 `part-seam` 的 README 寫了次選 `shoelace.style`，但它與既有 `cascade-layered`（webawesome）**同一家**（Shoelace → Web Awesome），所以今晚用同一支 `_cand-wc-2026-11-03.mjs` 再掃 68 站（設計系統站＋企業／政府首頁三批）：

| 站 | core | 軸 [part, defined, 宿主token, host/slotted, 自訂標籤, 宣告式shadow] | 線上 shadow host（`_wc-live`）| 判 |
|---|---|---|---|---|
| **www.va.gov** | 66 | [31, 1, 0, 0, 4, 0] | **57**（56 用 adoptedStyleSheets）| ✅ |
| www.salesforce.com | 85 | [24, 0, 9, 95, 13, 142] | 🔴 **0**（`capture --dry-run` 元素 7、按鈕 0）| CSS 寫了但首頁實際沒用 —— fetch 版量測器只讀 CSS 文字（G-200 的反方向：**看得到 ≠ 有在用**）|
| fontawesome.com | 68 | [34, 0, 7, 1, 0, 0] | — | 自訂標籤 0，`::part` 是給嵌入 icon 的 |
| shoelace.style | 54 | [18, 3, 1, 2, 9, 0] | 48 | 與 webawesome 同源 |
| www.sbb.ch | 54 | [0, 2, 88, 266, 23, 70] | 🔴 0 | part 0 |
| www.pega.com | 53 | [0, 4, 137, 44, 22, 0] | — | part 0 |
| material-web.dev | 43 | [1, 1, 9, 68, 19, 164] | 163 | 首頁 part 1 條；`angular-material` 已收 M3 |

另 49 站 core < 40、403 或抓不到 CSS（ebay／oracle／lego／hilton…；ibm.com 今天 css 讀到 1 檔 core 0，與 11-03 的 119 差很大 —— **未查**是否改版或被擋）。

`va.gov` 既有記錄：`bundles/contrast-yield/README.md` 9/29 量過 **`design.va.gov`**（文件站）forced-colors 為 0 —— 那是不同子網域、不同維度，**不是否決**。全 repo 無 `www.va.gov` capture。

## 原站實測（線上 CDP）

`_hg-live-2026-11-04.mjs`（升級後 vs `NOJS=1`）：

| 元件 | 升級後（shadow 內）| 關 JS |
|---|---|---|
| `va-button` | `<button class="usa-button" part="button">`：#005EA2、白字 700、`9.6px 20px`、4px 圓角、高 38 | **宿主 0×0**（`text` 屬性沒有任何東西畫）|
| `va-button[secondary]` | 白底、`box-shadow: inset 0 0 0 2px #005EA2`、藍字 | 0×0 |
| `va-link` | `<a part="anchor">`：#005EA2 底線，字重繼承宿主 | 0×0 |
| `va-link-action[type=secondary]` | `<a>` 粗體藍字 ＋ 24px 圓形 `va-icon`（#005EA2 底白箭頭）| 0×0 |
| `va-link-action[type=reverse]` | 白字底線 | 0×0 |
| `va-text-input` | parts `form-header`（h2，首頁被 `::part` 改成 22.08px）／`label`／`input`（1px #565C65、8px、0 圓角）| 不存在 |
| `va-icon.…hub-health-care` | 40px 圓、#3F57A6 | **40×40**（尺寸與底色在 light DOM utility class 上）|

`page.html` 的 `<style data-styles>`（Stencil 執行期插入）：

```css
va-accordion, va-accordion-item, …（共 60+ 個標籤）, va-textarea { visibility: hidden }
.hydrated { visibility: inherit }
```

🔴 **放行訊號是 `.hydrated`，不是 `:defined`** —— `:defined` 在 `customElements.define()` 那一刻就成立，那時 shadow 可能還沒畫；Stencil 畫完才加 `.hydrated`。
原站 styles.css 裡 `:defined` 只出現 1 次（`va-header-navigation:not(:defined), va-header-navigation:not(.hydrated)` 兩個一起寫）。

## 與第 1 份 `part-seam` 的分界

| | `part-seam`（redhat，Lit）| `hydrate-gate`（va.gov，Stencil）|
|---|---|---|
| 文字在哪 | light DOM，經 `<slot>` 投影 | **屬性**，畫在 shadow 裡 |
| 升級前 | `:not(:defined)` 用 light DOM 規則畫出**同一顆**紅藥丸 | 沒東西可畫 ⇒ **藏起來**（`visibility:hidden`）|
| 放行訊號 | `:defined` | `.hydrated` |
| 全域 `a { color }` | 🔴 會蓋過 `::slotted()`（G-202，那晚踩過）| **碰不到**（字在 shadow 裡）—— ④ 實測含 `!important` |
| `::part` 能改尺寸嗎 | 能（升級前有 light DOM 規則撐）| 🔴 **不該** —— 閘門關著時 shadow 不存在，`::part` 的值留不了位 |

## 本份補上原站沒做的：位置先留好

原站關著閘門時**元件是 0×0 的 inline 元素**，放行那一刻版面跳。本份在宿主 `::before` 用 `content: attr(text)` 撐出同尺寸的隱形盒子：

```css
hg-button:not(.hydrated)::before {
  content: attr(text);
  display: inline-flex;
  padding: var(--hg-button-padding, .6em 1.25em);
  font: 700 var(--hg-text-md)/1.2 var(--hg-font-sans);
}
```

每一條的盒子模型都對齊 shadow 樣式的**同一組 token** ⇒ `?nodefine`（閘門關著）vs 升級後，24 個宿主**寬／高／y 全部 Δ 0px**（⑦）。

而 JS 被關掉（沒有 `hg-gate`）時，同一組 `::before` 就是可見的降級版：藍底白字按鈕、藍色底線連結（⑧）。

### 🔴 今晚踩到的（⑦ 先紅）

| 現象 | 實查 | 處置 |
|---|---|---|
| ⑦ 紅 7.3px：h3 裡的 6 個 `hg-link` 升級後寬度縮 2～8px | shadow 裡寫死 `font-weight: 400`，而原站 `va-link` 的 `[part=anchor]` **沒寫字重、繼承宿主** —— 放在 h3 裡就是 700。佔位繼承 700、升級後被壓成 400 ⇒ 字變細、盒子變窄 | 改 `var(--hg-link-weight, inherit)`；負向控制 `linkweight` 確認改回去會紅在 ⑦ |
| 寫 `::part(form-header) { font-size }` 照搬原站首頁 | 那條在閘門關著時沒有對象（shadow 還不存在），佔位讀不到 ⇒ 放行時標題 17→22px | 改成宿主參數 `--hg-heading-form`；`partsize` 植入回 `::part` 會紅在 ⑦ |

## 主張（`_hg-claims-2026-11-04.mjs`，14/14）

| # | 主張 | 量什麼 |
|---|---|---|
| ① | 閘門開著：24 個 hg-* 都有 shadow、帶 `.hydrated`、visible | computed |
| ② | primary＝原站實測（#005EA2、700、4px、高 38、9.6px 20px）| shadow 內 `[part=button]` computed |
| ③ | secondary 只換宿主值：白底、inset 2px、藍字 | computed |
| ④ | 外部 `a{}`／`button{}`（含 `!important`）碰不到元件的字；同頁 light DOM 連結有被改到 | 注入後讀 computed |
| ⑤ | variant 不進 shadow：hg-button 共用同一張 adopted 表、表內無 secondary | `adoptedStyleSheets[0]` 同一物件 |
| ⑥ | link-action 24px 圓形 icon、reverse 白字白圓、hub 徽章 40px #3F57A6 | computed |
| ⑦ | **閘門關著時每個宿主 hidden，且盒子與升級後 Δ ≤ 2px** | 兩頁 `getBoundingClientRect` |
| ⑧ | 元件沒註冊 ⇒ 閘門逾時打開；沒閘門的頁面佔位直接可見並帶屬性文字 | `?failfast`、`?nogate&nodefine` |
| ⑨ | `.text` 沒開 part，外部 `.text`／`::part(text)` 都無效；`::part(button)` 有效 | 注入後讀 computed |
| ⑩ | 鍵盤焦點在 shadow 內 button，`#FACE00` 2px 外框 | `:focus-visible` |
| ⑪ | 內嵌 Public Sans `status = loaded` | `document.fonts` |
| ⑫ | 390 寬不溢出 | `scrollWidth` |
| ⑬ | **shadow 內的字**對它實際所在底色 ≥ 4.5（底色沿 shadow → 宿主 → light DOM 找，G-202 的修法）| WCAG 實算，17 個，最低 6.72 |
| ⑭ | forced-colors 下按鈕 part 有實線邊界 | `Emulation.setEmulatedMedia` |

## 偏離原站

| 原站 | 本份 | 為什麼 |
|---|---|---|
| 元件名 `va-*`、token `--vads-*` | `hg-*`、`--hg-*` | 自訂元素名全域唯一，不冒用 |
| 閘門 CSS 由 Stencil 執行期插入 | head 的 inline script 加 `html.hg-gate` ＋ 3 秒逾時 | 靜態 bundle 沒有執行期；效果同樣是「JS 不跑就沒有閘門」，並加原站沒有的逾時 |
| 閘門關著時元件 0×0（放行會跳）| `::before { content: attr(text) }` 留位，Δ 0px | 原站有 CLS，本份紅線 ⑦ 不准 |
| secondary 是 shadow 內 `.usa-button--outline` 一組 class | 宿主上的 `--hg-button-ring` 等值 | variant 不進 shadow（⑤）|
| hub 圖示是 USWDS SVG sprite | 6 個自繪幾何形（`tone=` 選）| 不搬 sprite 資產；第一版 6 個用同一個圖形，`claude -p` 看預覽圖指出「看起來像 fallback 沒載到」|
| 首頁 `::part(form-header){font-size}` | 宿主參數 `--hg-heading-form` | 見上「今晚踩到的」|
| va-search-input、va-header-navigation、accordion | 未做 | 首頁的 header 導覽元件線上量不到（`_hg-live` nav = null，**原因未查**）|

## 字型

Public Sans 可變字型（normal／italic，latin／latin-ext／vietnamese 共 6 檔），與 `contrast-yield` 同一組檔逐檔複製、未修改。
原站自架 `PublicSans-*.woff2`，本份沒有直接抓原站那兩檔（`captures/va/styles.css` 的 `url("./PublicSans-2KU2GKNQ.woff2")` 是相對 S3 的路徑，未下載）。
授權 `assets/fonts/OFL-PublicSans.txt`（`github.com/uswds/public-sans` 的 LICENSE.md 原文）：
Libre Franklin 原版 **SIL OFL 1.1** ＋ GSA 修改部分 **CC0**。

## UX-CHECKLIST 第二問：選擇還是預設值？

換一個完全不同的題目，本份會不會做出一樣的東西？—— 版面骨架（窄欄＋滿版色塊、直角、藍底 hero）是原站的政府站樣式，換題目會換；
**閘門＋留位**這個機制換任何題目都一樣，但那正是這個分類要收的東西（元件邊界的行為），不是視覺預設。
五種 AI 生成感落點：無暖奶油、無近黑酸綠、非 broadsheet、非 SaaS 卡片組（hub 是清單不是卡片）。⚠ 六色 hub 徽章 `claude -p` 第一輪說「偏消費性 App 調性」—— 那是原站的 `--vads-color-hub-*` 原值，照抄不改。

## 本份沒有的

- **宣告式 shadow DOM**：原站 0 個（`part-seam` 那份的 redhat 有 135 個），兩份都沒實作
- **`exportparts`**、**`:state()`**、**`ElementInternals`**：首頁都沒用
- `va-text-input` 的錯誤狀態、`va-search-input` 的建議清單

## 通用驗證器的結果要怎麼讀

| 工具 | 本份結果 | 實際量到什麼 |
|---|---|---|
| `verify.mjs va` | 色彩 2/2、主色 4/4、排版 5/5、圓角通過、特徵 CSS 4/4 | 探針頁（不是本 bundle）|
| `check-bundles` | 1/1 | 字串函式輸出、檔案齊全、預覽圖 |
| `verify-fonts` | 通過 | Public Sans 從本地載入且生效 |
| `verify-forced-colors` | 1/1，但 **按鈕 0/0** | 🔴 選擇器不認自訂元素（KNOWN-ISSUES 11-03 OPEN）—— 按鈕由 ⑭ 量；卡片 1/1 那顆（hero 白卡）是它抓到的真問題，已補 transparent 邊框 |
| `audit-render` | `lowContrast: none` | 🔴 不進 shadow root ⇒ **元件的字一個都沒量**；對比由 ⑬ 實算（17 個，最低 6.72）|
| `design.md lint` | 0 errors、9 warnings（orphaned-tokens，雙層寫法的預期）| — |
