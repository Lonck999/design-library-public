# Sticker Halo

> **粗描邊不是用來「描」字，是用來長出一圈跟字同形的光暈：底層字的描邊色＝填色（字洞與字縫全被撐滿），上面再疊一層 0 描邊的同一串字當墨色 —— 兩層對齊後只剩外圈。外描邊，不靠 `paint-order`。**

拆解自 [charm.land](https://api.example.com)（Charm），擷取 **2026-11-15**（`CAPTURE_SCHEME=light`；原站本身只有紫底一套主題）。
風格分類 `glyph-stroked` —— **新分類第 1 份**。

| | |
|---|---|
| 主題檔 | `systems/charm-puffy/DESIGN.md` |
| 擷取存檔 | `captures/charm-puffy/`（539 元素／66KB CSS／按鈕 2（線索 1，數量吻合）／卡片 8／四支 probe 齊，dualTheme false）|
| 選站（真瀏覽器）| `node scripts/_stroke-live-2026-11-15.mjs <url>...`（42 站）|
| 原站實測 | `node scripts/_gs-orig-2026-11-15.mjs` → `captures/charm-puffy/_gs-orig.json`（390／768／1280 三寬的字級、描邊寬、::before／::after）＋ `_gs-orig-*.png` 每個標題的裁圖 |
| 例頁產生 | `node scripts/_sh-kit-2026-11-15.mjs`（元件 markup 由 `components.bundle.js` 產；標記重複 exit 1）|
| 主張驗證 | `node scripts/_sh-claims-2026-11-15.mjs` → **8/8**（`SH_DUMP=1` 會把每塊像素量測區存成 `/tmp/_tmp-sh-*.png`）|
| 負向控制 | `code_freeze_guard.py --watch . -- bash scripts/_sh-negctl-2026-11-15.sh` → **14/14**（13 個植入各紅在預期那條＋baseline 全綠）|
| forced-colors 卡片 | `node scripts/_sh-forced-2026-11-15.mjs`（只留最外層，KNOWN-ISSUES 10-16 的修法）→ 最外層 3／沒邊界 0；植入 `border: 0` → 3 張全紅、還原 → 綠 |
| 通用驗證 | verify 無問題（色彩 2/2、主色 5/5、排版 3/3、圓角、特徵 CSS 3/3；`bgOverride` 附理由）／verify-fonts（`.no-webfonts`）／check-bundles／design.md lint／audit-render 見下方「已知的誤報」|
| 預覽圖 | `node scripts/shoot-bundle.mjs sticker-halo --force` → `assets/preview-ui-kit.png` |

---

## 為什麼選這個站（新分類怎麼來的）

`KNOWN-ISSUES` 11-13 OPEN 揭露：`_gap-*.sh` 的 grep 把 `-` 開頭的樣式當成選項，`-webkit-text-stroke` 在 10-29 被報 0／0、判「不是缺口」。正確值 **bundle 0／capture 106**。

但 capture 那 106 筆**大多是 `all: unset` 展開的 reset**（`-webkit-text-stroke: unset`，radix-input 18、beercss 8…），不是設計。G-203：CSS 文字裡有 ≠ 頁面上有 ⇒ 寫 `_stroke-live` 量**可見元素上 computed 描邊寬 > 0**：

| 站 | 可見描邊元素 | 說明 |
|---|---|---|
| **charm.land** | **14** | 膨膨字：8 個 `h3.puffy` ＋ 5 個 `h3[data-puff]`，比值固定 |
| astro.build | 1 | 背景大數字 `2px rgba(255,255,255,.06)`，6% 透明的裝飾 |
| cssshowcase.com | 4 | 教學夾具（「這是描邊字的四種寫法」），不是設計系統 |
| vercel.com | 0 | 4 條 Tailwind 任意值規則，首頁沒有元素在用 |
| recursive.design | 0 | 規則在文章頁 h1，首頁沒有 |
| 其餘 37 站 | 0 | formula1、nba、mschf、theverge、poolsuite、redbull、supercell、duolingo、lego… |

`check_prior_verdict.py charm.sh`：**抓過（未否決）** `charm-cli`，`lifecycle: rejected`，理由「原計畫當 terminal-mono，實測是紫粉漸層行銷站，不符風格要求」—— **否決的是風格桶，不是這個站的描邊做法**，本份是不同分類。⚠️ 原站已從 charm.sh 轉到 charm.land，本份用新網域重抓。

---

## 用法

```html
<link rel="stylesheet" href="bundles/sticker-halo/styles.css">
<body class="sh-page">
<script src="bundles/sticker-halo/components/components.bundle.js"></script>
<script>document.body.insertAdjacentHTML('beforeend', StickerHalo.Puffy({ text: 'Bubble Tea' }))</script>
```

```css
/* 自己的光暈字：底色是什麼，光暈就設成什麼 */
.my-banner { --sh-halo: #FFFDF5; }
```

| token | 值 | 原站 | 用途 |
|---|---|---|---|
| `--sh-halo-w` | `0.21em` | `.65625rem ÷ 3.125rem` | 🔴 光暈寬（可見外圈＝一半）|
| `--sh-halo-w-puff` | `0.1833em` | `.6875rem ÷ 3.75rem` | 大一號標題，光暈相對細一點 |
| `--sh-halo` | `#FFFDF5` | 奶油 | 光暈色＝底層字的描邊色＝填色 |
| `--sh-ink` | `#6B50FF` | 頁面紫 | 墨色（`::before`），預設＝頁面底色 |

元件（`window.StickerHalo`）：`Puffy({ text, level, size: 'puff', ink: 'violet'|'deep'|'night' })`、`Card`、`Badges`、`Button`。
`data-text` 由元件從同一字串產生，**不接受外部另給**（差一個字墨色層就錯位）。

---

## 主張（`_sh-claims` 8 條，每條都有植入讓它變紅）

| # | 主張 | 反事實／植入 |
|---|---|---|
| ① | 光暈寬＝字級 × 0.21／× 0.1833，390 與 1280 兩寬的 px **對原站 ±0.15px**（53.125/11.16 vs 原站 53.125/11.1562）| `pxwidth`（寫死 11.8125px：1280 對、390 歪）、`onewidth` |
| ② | 元件 CSS 描邊只走 token | `literal` |
| ③ | 像素：兩層版墨色像素是無光暈版的 **0.98 倍**（字形沒被吃），naive（描邊直接壓在墨色字上）**0.00 倍**；外框每邊寬出 0.098em | `nolayer`、`beforestroke`、`misalign` |
| ④ | 像素：卡片標題壓進圖的那段，奶油像素 **28.4%**；反事實卡（光暈關掉）**0.0%** | `cardhalo`（光暈改紫） |
| ⑤ | 朗讀文字恰好一次（`content: attr(data-text) / ""`）| `altmissing`（照原站不帶替代文字）|
| ⑥ | forced-colors 下描邊歸 0、墨色層關掉 | `noforced` |
| ⑦ | 三種墨色對光暈 ≥ 4.5（4.89／7.59／16.04）、按鈕 6.91 | `btncream`、`pinkink` |
| ⑧ | data-text 恆等於可見文字；非法 ink throw | `inkany`、`dtextfree` |

---

## 跟原站不同的地方（刻意）

| 原站 | 本份 | 理由 |
|---|---|---|
| `::before { content: attr(data-text) }` | `attr(data-text) / ""` | 🔴 原站實測 AX 名稱「**Bubble Tea Bubble Tea**」、「gum gum」——念兩次 |
| forced-colors 無處理 | 描邊歸 0、墨色層關掉 | 原站在 forced-colors 下的截圖（`_gs-orig-forced.png`）Claude 讀圖：全黑、字不可讀 |
| 按鈕奶油字 on `#FF6DFF` | 深字 `#201F26` | 2.32:1 → 6.91:1 |
| data-puff 版墨色 `#FF7BF5` on 奶油光暈 | 不收；墨色只開放 violet／deep／night | 2.19:1 |
| `h3[data-puff="gum"]::after` 15×40 奶油補丁 | 不收 | 逐字逐字型手補「g 的下方光暈缺口」，換字型就錯位 |
| 字型 Anchor Web 700 | `ui-rounded` → system-ui 800 | 商用字型不散布（`.no-webfonts`）|
| badges `margin-top: -.3em` | `.45rem` | 原站負值是配 Anchor 的字身；系統字堆疊下光暈壓到藥丸（Claude 讀預覽圖抓到）|

---

## 已知的誤報（工具盲區，不是 bundle 缺陷）

- **audit-render `lowContrast: 3`**（卡片上的三個 `H3.sh-puffy`，ratio 1）：它讀元素本身的 `color`（奶油光暈）對卡片底（奶油）＝ 1:1。但**使用者看到的字是 `::before` 畫的墨色**（紫 on 奶油 4.89:1，⑦ 量的就是這個）。audit-render 不看偽元素 —— 同型 KNOWN-ISSUES 11-05（`background-clip: text`）。已記 KNOWN-ISSUES 11-15 OPEN。
- **verify-forced-colors 卡片 3/10**：`[class*="card"]` 命中 `sh-card__art`／`sh-card__info`（KNOWN-ISSUES 10-10／10-16 OPEN 的子字串誤判）。用 `_sh-forced` 量最外層：3/3 有邊界。

---

## 這個分類第 2 份要補的空洞（G-153）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **`paint-order: stroke fill`** 單元素外描邊 | 本份用兩層疊法，沒有 paint-order（Chrome 123+ 才支援 HTML 文字）| 42 站裡 PO=0；cssshowcase 有但是夾具 |
| **空心字**（`-webkit-text-fill-color: transparent` ＋ 細描邊）| 本份是實心光暈 | astro.build（只有 1 個 6% 透明裝飾，太薄）|
| 描邊寬走 token／CSS 變數 | 本份原站是字面 rem | vercel `1.25px var(--ds-gray-500)`（首頁 0 元素在用）、theverge `var(--_1tsb0ye13b)`（0 元素）|
