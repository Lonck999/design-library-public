# Stroke Ink

> **圖示沒有顏色、沒有粗細、沒有尺寸 —— 三樣都是祖先告訴它的。**

拆解自 [lucide.dev](https://api.example.com/)（Lucide 圖示庫官網，VitePress＋自訂元件），首頁＋`/icons/`，
擷取 **2026-11-07**。風格分類 `css-painted-icon` —— **第 1 份（新分類）**。

| | |
|---|---|
| 主題檔 | `systems/stroke-ink/DESIGN.md` |
| 擷取存檔 | `captures/stroke-ink/`（1177 元素／2441KB CSS／按鈕 6／卡片 10／四支 probe 齊，dualTheme true）|
| 找缺席維度 | `bash scripts/_gap-2026-11-07.sh`（BM～BS 七組新軸）|
| 選站（真瀏覽器）| `node scripts/_svgpaint-live-2026-11-07.mjs <url>...`（21 站）|
| 原站線上實測 | `node scripts/_si-live-2026-11-07.mjs https://api.example.com/icons/`（customizer 四旋鈕、light／dark 兩輪）|
| 例頁產生 | `node scripts/_si-build-kit-2026-11-07.mjs`（用 `components.bundle.js` 產靜態 `examples/ui-kit.html`）|
| 主張驗證 | `node scripts/_si-claims-2026-11-07.mjs` → **17/17**（連跑 2 次穩定）|
| 負向控制 | `bash scripts/_si-negctl-2026-11-07.sh` → **16/16**（15 個植入各紅在預期那條＋baseline 全綠）|
| 預覽圖 | `node scripts/shoot-bundle.mjs stroke-ink --force` → `assets/preview-ui-kit.png` |
| 看圖第二意見 | `claude -p --allowedTools Read`（capture 兩張、預覽圖三輪）|

---

## 用法

```html
<link rel="stylesheet" href="bundles/stroke-ink/styles.css">
<script src="bundles/stroke-ink/components/components.bundle.js"></script>

<!-- 圖示只有退路屬性，外觀全由祖先決定 -->
<p>Inline ${StrokeInk.Icon('zap')} follows the sentence colour.</p>

<!-- 整塊區域一起變粗、變大、改成固定線寬 —— 圖示本身不碰 -->
<section style="--si-stroke: 1.5; --si-icon-px: 32" class="si-fixed-stroke">…</section>

<!-- hover 只改 color -->
<style>.my-row:hover { color: var(--si-accent-ink); }</style>
```

| 旋鈕 | 型別 | 預設 | 作用 |
|---|---|---|---|
| `--si-icon-px` | 🔴 **純數字** | 24 | 圖示寬高（`× 1px`），也是固定線寬的分母 |
| `--si-stroke` | 數字（viewBox 單位）| 2 | 線寬，CSS 內 `clamp(.5, …, 3)`（原站 customizer 範圍）|
| `.si-fixed-stroke` | class，掛任何祖先 | — | 線寬改成 `sw × 24 ÷ size` ⇒ 螢幕上一樣粗 |
| `color` | 任何顏色 | inherit | 圖示 `stroke: currentColor` |
| `--si-viewbox` | 數字 | 24 | 換一套 viewBox 不同的圖示時改這個 |

元件（`window.StrokeInk`）：`Icon`、`IconButton`、`Button`、`Card`、`Search`、`Inline`、`Callout`。
圖示路徑收 29 個 Lucide 圖示（`StrokeInk.icons`），ISC 授權，全文 `assets/LUCIDE-LICENSE.txt`。

---

## 選站紀錄

### 為什麼是這個維度

11-06 之後 `status.mjs --quota` 全滿、「未定義分類」只有刻意不入配額的三個名字（G-201 已查）。
先用 `grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u` 列出已量過的約 290 軸，
再開 `_gap-2026-11-07.sh` 量**沒量過的**七組（83 bundle／94 capture）：

| 軸 | bundle | capture | 判 |
|---|---|---|---|
| `round(`／`mod(` 步進 | 2 | 33（pointer-branch 12、infrequently 8…）| 缺口，但 8 站裡 4 站各 1 條 |
| 三角函數 | 0 | 21（retool 16）| 單站撐起（G-20 型）|
| `pow(`／`hypot(` | 0 | 17（infrequently 17）| 單站 |
| 🔴 **`fill:`** | **0** | 581（innocent-drinks 543）| 單站撐起 |
| 🔴 **`stroke-width`** | **0** | **186（10 站以上：patternfly 29、cloudscape 28、polypane 17、stateofcss 9、oddbird 9、neobrutalism 8、monkeytype 7、supabase 6…）**| ✅ 真缺口 |
| `list-style-type` 字串 | 0 | 8 | 量太少 |
| 其餘（捲動時間軸、字形渲染、`position-area`、view transition）| — | — | 不是缺口 |

⇒ **83 份 bundle 沒有一份用 CSS 決定 SVG 的線寬或填色**，而原站樣本裡 10 站以上有。

### 為什麼是 lucide.dev（G-203：CSS 文字裡有 ≠ 頁面上有）

`_svgpaint-live` 真瀏覽器掃 21 站（圖示庫官網＋上表 capture 站），量「頁面上可見的筆畫，線寬是不是 CSS 決定的」：

| 站 | 可見 svg | 圖示跟字色 | 🔴 線寬由 CSS 決定 |
|---|---|---|---|
| **lucide.dev**（首頁）| 11 | 5/5 | **247/331**（hero 牆用 `stroke-width="inherit"`）|
| **lucide.dev/icons/** | 369 | **343/343** | 336 顆 `.customizable`，**改變數實測生效**（下表）|
| tabler.io/icons | 177 | 170 | 90/490（多為非整數縮放殘值）|
| polypane.app | 127 | 98 | 16/303 |
| github.com | 58 | 38 | 16/20（皆 0.094px 裝飾）|
| iconoir／heroicons／feather／radix／primer | 57–410 | ≈全部 | 0～13（線寬寫在屬性上）|
| supabase／patternfly／monkeytype | — | — | 0 |

⚠️ 量測器的範圍：只看 `body svg` 的 inline SVG（不含 `mask-image` 的 data URI 圖示 —— VitePress 的 `.vpi-*` 走那條路，不算）；
「CSS 決定」的判法是**元素與祖先 svg 都沒有該屬性、或屬性值與 computed 不同**，所以屬性與 CSS 剛好同值時會漏算。

**圖示庫官網幾乎全部 currentColor，那是常識；只有 lucide.dev 把線寬、尺寸、固定線寬也做成 CSS 旋鈕，且 customizer 就在首頁。**

### 原站實測（`_si-live`，/icons/ 頁第一顆 `.lucide-icon.customizable`）

| 操作 | computed `stroke-width` | 渲染寬 | 螢幕線寬 |
|---|---|---|---|
| 預設（屬性 `stroke-width="2"`）| 2px | 24 | 2 |
| `--customize-size: 48` | 2px | 48 | **4** |
| ＋`html.non-scaling-stroke` | **calc(1px)** | 48 | **2** |
| size 16＋non-scaling | **calc(3px)** | 16 | **2** |
| `--customize-strokeWidth: 1` | 1px | 24 | 1 |
| `--customize-color: #0f0` | — | — | stroke 跟著變綠 |

🔴 **`<svg>` 上的 `stroke-width="2"` 屬性從頭到尾沒變過** —— CSS 壓過它。

### 被否決的候選

| 站 | 理由 |
|---|---|
| tabler.io/icons | 有 overlay（1 個）；線寬「CSS 決定」的 90 條多是 2.07999px 這類縮放殘值，不是旋鈕 |
| iconoir／heroicons／feather | 線寬全寫在屬性上，CSS 只管色 —— 只有 currentColor 這半，不足以撐一個分類 |
| innocent-drinks（fill 543）| 單站撐起 `fill:` 的數字；未實測頁面 |
| stateofcss | 真瀏覽器首頁 svg=0（圖表在內頁）|

---

## 偏離原站

| 項目 | 原站 | 本份 | 理由 |
|---|---|---|---|
| 🔴 實心按鈕底 | `#F56565` 白字 **3.03:1** | `#C45050`（原站 brand-5）**4.55** | 14px／600 不是大字，AA 要 4.5（⑫，植入 `btnorig` 必紅）|
| 🔴 light 強調字／強調圖示 | `#F67373` 對白 **2.76** | `--si-accent-ink: light-dark(#C45050, #F67373)` | 連結是文字要 4.5、圖示要 3（⑪，`accentorig`）；dark 原值 6.23 不動 |
| 線寬 clamp | JS 在寫變數前 clamp | CSS `clamp()` | 變數可以從任何地方寫進來（inline style、別的元件），範圍保證要跟著宣告走 |
| 固定線寬開關 | 只能掛在 `<html>` | 任何祖先 | 一頁裡可以有一區固定、一區縮放 |
| icon-button 高 | 32 | 40 | 與 `.si-btn` 同列混排時底緣對齊（claude -p 看圖抓到）|
| hero 標題 | 無 | `text-wrap: balance` | 「colour.」孤字一行（claude -p 看圖抓到）|
| forced-colors 規則 | — | **不寫** | 見下方「量出來的結論」③ |

---

## 量出來的結論（寫 bundle 前不知道的）

1. **Chrome 對 `var()`／`clamp()` 的 `stroke-width` 回傳 `"calc(2px)"` 而不是 `"2px"`** —— 字串比對 `=== '2px'` 全錯。第一版主張腳本 ②③⑤⑬ 因此紅，改成取數字
2. **`.si-icon` 有 `transition: stroke-width .25s`，改變數後同步讀 computed 會讀到動畫中間值**（實測 2.0503px）—— 量測前要關 transition
3. **forced-colors 下，Chrome 156 把 SVG stroke 一律畫成系統字色，連寫死的 `stroke: #3C3C43` 也一樣**；但 computed `stroke` 仍回作者色 ⇒ ⑨ 只能用截圖量。所以 bundle 原本寫的 `@media (forced-colors) { stroke: currentColor }` 是**冗餘**（植入「改成 #3C3C43」只紅 ⑦ 不紅 ⑨），已拿掉；唯一真會壞的是 `forced-color-adjust: none`
4. **calc 固定線寬與 `vector-effect: non-scaling-stroke` 截圖位元組相同**（⑥，有墨像素 4121），但 vector-effect 側 computed 是 `calc(2px)`、畫出來是 1px —— 量測器會被它騙；calc 側 computed 說真話
5. **`--si-icon-px: 24px`（帶單位）在 24 的時候看不出來** —— calc 失效後 SVG 的 `width="24"` 屬性剛好接手。負向控制第一輪植在 `:root` 的 24 → 全綠；改植在 `.si-icon--48` 才紅
6. **行內圖示用 `inline-flex` 會拆基線**（claude -p 看圖抓到）；但只要圖示已經跟字級走（1.125em），inline-flex 置中只差 0.2px —— 兩者同時存在才壞

---

## 主張（`_si-claims`，17 條）

| # | 主張 | 負向控制 |
|---|---|---|
| ① | 每顆可見圖示 stroke＝自己的 color（light／dark，71 顆）| `iconhex` |
| ② | CSS 旋鈕壓過 `stroke-width="2"` 屬性 | `swfixed` |
| ③ | 線寬 clamp 0.5–3 | `noclamp` |
| ④ | `--si-icon-px` 與 `--16`～`--48` 修飾類 | `pxunit` |
| ⑤ | `.si-fixed-stroke` 五個尺寸螢幕線寬全為 2；縮放組 1.333→4 | `fixednoop`／`fixeddouble` |
| ⑥ | calc ≡ vector-effect（截圖，且非空白）| — |
| ⑦ | 紅線 1：沒有規則替圖示指定非 currentColor 的 stroke；svg 無 inline style | `cardstroke`／`hoverstroke`／`inlinestyle` |
| ⑧ | 樣式表載不到時屬性接手（fill none／字色／24／2）| `noattr` |
| ⑨ | forced-colors 下畫面是系統字色（截圖），且與非 forced 時不同 | `fcnone` |
| ⑩ | 特色卡 hover 只改 color，圖示跟上 | `hoverstroke` |
| ⑪ | 圖示對實際底色 ≥3:1（light／dark）| `accentorig` |
| ⑫ | brand 按鈕白字 ≥4.5（light／dark）| `btnorig` |
| ⑬ | customizer 只寫變數，圖示 computed 跟著變、svg 屬性不動、reset 還原 | `custattr` |
| ⑭ | 行內圖示前後文字底緣相同（±0.5px）| `inlineflex` |

### 負向控制第一輪 5 個全綠，各是哪一種（G-198／記憶：植入全綠三種解釋）

| 植入 | 第一輪 | 解釋 | 處置 |
|---|---|---|---|
| `pxunit`（`:root` 24→24px）| 綠 | ① 情境走不到：屬性剛好也是 24 | 植入點改 48 |
| `noattr`（JS 拿掉退路屬性）| 綠 | ① 走不到：kit 是靜態 HTML，改 JS 沒重建 | negctl 對 `.js` 植入後重建副本的 kit |
| `inlinestyle`（JS 加 inline style）| 綠 | 同上 | 同上 |
| `inlineflex`（只改回 inline-flex）| 綠 | ① 走不到：圖示已跟字級走；第二輪補 24px 規則仍綠 —— 同權重排在前面，輸了（實測仍 18px）| 改成「拿掉跟字級走的兩條＋inline-flex」 |
| `fcnone`（拿掉 forced 區塊的 stroke）| 綠 | ③ **那行本來就冗餘** | bundle 拿掉那行；⑨ 補「與非 forced 時不同」；植入改 `forced-color-adjust: none` |

---

## 交付前檢查

| 工具 | 結果 |
|---|---|
| `verify.mjs` | 色彩 2/2、主色覆蓋 5/5、排版 5/5、圓角通過、**特徵 CSS 3/4**（「互動位移 transform」刻意留紅，見 DESIGN.md 處置表）|
| `design.md lint` | 0 errors、10 warnings（orphaned-tokens，雙層寫法預期）|
| `check-bundles` | 1/1 通過（元件 7 個，命名空間 StrokeInk）|
| `verify-fonts` | Inter 本地載入、生效 |
| `audit-render` | light／dark `lowContrast: none`、dirty none |
| `verify-forced-colors` | 按鈕 9/9、焦點 8/8；**卡片 3/12** —— 3 張 `.si-card` 本體都有邊，其餘 9 個是 `.si-card__icon`／`__title`／`__body`，`[class*="card"]` 子字串誤判（KNOWN-ISSUES 10-10／10-16 OPEN，**第九站**）|
| `verify-no-nested-css-comments` | 1 紅為既有 `radix-input`（10-22 已記），非本份 |

### 「這是選擇還是預設值？」（UX-CHECKLIST 第二問）

⚠️ **深底＋單一暖色強調是開發工具站的高度預設值**（claude -p 第一輪就指出）。
本份的識別度**不在色票** —— 它在「圖示沒有自己的外觀」這條規則，換一套色票規則照樣成立。
色票照原站收，是因為這個庫收的是「某個時間點的設計」，不是因為它有個性。
**好不好看只有 Lonck 能回答** —— 預覽圖已附。
