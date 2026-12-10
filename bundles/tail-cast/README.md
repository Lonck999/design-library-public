# Tail Cast

> **影子包住的是「盒子＋尖角」這個形狀，不是盒子。**

拆解自 [Spectrum CSS](https://opensource.adobe.com/spectrum-css/)（Adobe 設計系統的 CSS 實作，Apache-2.0）的
Popover 文件頁（Storybook docs iframe），擷取 **2026-11-09**。
風格分類 `silhouette-shadow` —— **第 1 份（新分類）**。

| | |
|---|---|
| 主題檔 | `systems/spectrum-popover/DESIGN.md` |
| 擷取存檔 | `captures/spectrum-popover/`（6400 元素／1766KB CSS／按鈕 4／卡片 10／四支 probe 齊，dualTheme false）|
| 找缺席維度 | `bash scripts/_gap-2026-11-09.sh`（BT～CA 八組新軸）|
| 選站（真瀏覽器）| `node scripts/_ds-live-2026-11-09.mjs <url>...`（31 站，依輪廓分 SVG／IMG／CLIP／TAIL／TEXT／BOX）|
| 原站線上實測 | `node scripts/_ds-ant-2026-11-09.mjs <url>`（`SEL=` 指定浮層、`SHOT=1` 截 drop-shadow／box-shadow／none 三張）|
| 例頁產生 | `node scripts/_tc-build-kit-2026-11-09.mjs`（用 `components.bundle.js` 產靜態 `examples/ui-kit.html`，**改 JS 後要重跑**）|
| 主張驗證 | `node scripts/_tc-claims-2026-11-09.mjs` → **11/11**（連跑 2 次穩定）|
| 負向控制 | `bash scripts/_tc-negctl-2026-11-09.sh` → **12/12**（11 個植入各紅在預期那條＋baseline 全綠；`code_freeze_guard` 包著跑）|
| 預覽圖 | `node scripts/shoot-bundle.mjs tail-cast --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/tail-cast/styles.css">
<script src="bundles/tail-cast/components/components.bundle.js"></script>

<!-- 浮層＋尖角：尖角只有形狀，顏色全由浮層 token 決定 -->
${TailCast.Popover({ place: 'bottom', content: TailCast.Menu({}) })}

<!-- 換配色：改祖先的 token，盒子與尖角一起換 -->
<div style="--tc-pop-bg:#FFF6E5; --tc-pop-border:#B26B00">…</div>

<!-- 加深影子：改祖先的影子參數，影子仍沿尖角走 -->
<div style="--tc-shadow-y:6px; --tc-shadow-blur:14px; --tc-shadow-color:rgb(0 0 0/.22)">…</div>
```

| 旋鈕 | 預設 | 作用 |
|---|---|---|
| `--tc-pop-bg` | `--tc-bg-layer-2`（#FFF）| 浮層底＋尖角 fill。🔴 **掛在祖先**，不在 `.tc-pop` 上宣告 |
| `--tc-pop-border` | `--tc-border`（#C6C6C6）| 浮層邊框＋尖角 stroke |
| `--tc-shadow-x/y/blur/color` | 0 / 1px / 4px / rgb(0 0 0/.12) | 合成成 `--tc-pop-filter` |
| `--tc-tip-w` / `--tc-tip-h` | 16px / 8px | 尖角尺寸 |
| `--tc-pop-border-w` | 1px | 邊框寬＝尖角線寬＝尖角與盒子的重疊量 |
| `data-place` | `bottom` | `top`／`bottom`／`start`／`end`（尖角指回觸發點）|
| `data-align` | 置中 | `start`／`end`：尖角距角＝圓角（`--tc-tip-edge`）|
| `data-anim` ＋ `.is-open` | — | opacity＋往外推 8px（.13s）；reduced-motion 關掉 |

元件（`window.TailCast`）：`Popover`、`Tip`、`Menu`、`Note`、`Action`、`Anchor`、`Glyph`。
選單小圖示是自繪幾何（不是 Spectrum Workflow Icons —— 那套另有授權條款）。

---

## 選站紀錄

### 為什麼是這個維度

11-08 之後 `status.mjs --quota` 全滿。用 `grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u`
列出已量過的約 300 軸，再開 `_gap-2026-11-09.sh` 量**沒量過的**八組（85 bundle／96 capture）：

| 軸 | bundle | capture | 判 |
|---|---|---|---|
| `linear(` 多停點（彈簧緩動）| 0 | 34（ua-carousel 10、daisy-anchor 9…）| 缺口，但多為框架預設 |
| 🔴 **`drop-shadow(`** | **0** | **235（ant.design 69、polypane 40、gwern 14、vercel 12、valtown 8、supabase 8…）**| ✅ 量最大的真空缺 |
| `filter: url(` | 1 | 24 | 量少 |
| `mask-composite` | 0 | 77（linear 59）| 單站撐起（G-20 型）|
| `backface-visibility` | 2 | 75 | 多為 3D 翻卡（spatial-stage 已涵蓋）|
| 媒體查詢範圍語法、`:nth-child(of S)`、font-weight 範圍、動畫控制 | — | — | 不是缺口 |

⇒ **85 份 bundle 沒有一份用 `drop-shadow()`**，而原站樣本 8 站以上有。

### 為什麼是 Spectrum Popover（G-203：CSS 文字裡有 ≠ 頁面上有）

`drop-shadow` 的價值只在「影子跟著非矩形輪廓走」—— 套在矩形盒上，它跟 box-shadow 畫出來一樣（只是不能 inset、不能 spread）。
`_ds-live` 真瀏覽器掃 31 站，把頁面上每個 computed `filter` 含 drop-shadow 的可見元素依輪廓分類：

| 站 | 非矩形輪廓 | 矩形盒 | 說明 |
|---|---|---|---|
| **Spectrum CSS Popover docs** | **25（TAIL）**| 3 | 每個 `--withTip` 浮層：盒子＋SVG 尖角共用一道影子 |
| ant.design tooltip／popover | 1～2（TAIL）| 0 | clip-path `path()` 箭頭；🔴 **ant.design 已是 gutter-hold 的來源**（同網域不重收）|
| linear.app | 8（SVG）| 4 | 裝飾性發光，不是 UI 元件 |
| vercel | 3 | 0 | 2 個 SVG logo、1 個裝飾 |
| supabase | 0 | **30** | Tailwind `.drop-shadow` 套在推文卡片（矩形）|
| mmm.page | 0 | **12** | `drop-shadow(4px 4px 0 #000)` 套在卡片（矩形，等同 neobrutalism 的 box-shadow）|
| polypane、gwern、valtown、joshwcomeau、stripe、figma、raycast、arco、semi、tdesign、element-plus、primer… | 0 | 0～1 | — |

⚠️ 量測器範圍：只看 light DOM 的可見元素（**shadow DOM 內看不到** —— G-207；Spectrum Web Components 版因此量到 0，改量 CSS 版）、1280 寬、捲 4 屏。
「TAIL」判法是浮層內有 class 含 `arrow|tail|caret|tip` 且寬 < 40 的元素、或 `::before/::after` 是三角形／clip-path／45° 旋轉方塊；第一版只看直接子元素，Spectrum 的尖角被誤判成 BOX，改成看全部後代後才 25。

**同一句話說：Tailwind 讓 `drop-shadow` 在 CSS 文字裡很常見，但在頁面上真的發揮「沿輪廓走」的，只有浮層尖角這個用途，而 Spectrum 把它做成了一整套規則（四方位 × 三對齊 × RTL × 巢狀歸零 × 高對比）。**

### 選站前查過的既有判定（README「判準是網域不是 slug」）

`opensource.adobe.com` 在 `captures/*/meta.json`、`_gap*`／`_cand*`、BACKLOG、KNOWN-ISSUES 全部零命中 —— 沒被評估或否決過。
⚠️ 抓的是**元件文件頁（Storybook docs）**，不是行銷首頁：README 384 行提過「規格示範夾具」被否決的前例（oddbird-anchor）。
本份的判斷是：那次否決的是「規格的測試頁」，這次是**一個在產品中大量使用的設計系統的正式元件**，Popover 是 Adobe 全線產品的浮層 —— 是可取用的 UI 語言。**這個判斷由 Lonck 看圖決定，見文末。**

---

## 原站實測

### 規則（線上 `cssRules`，逐條）

```css
.spectrum-Popover {
  --spectrum-popover-filter: drop-shadow(var(--mod-popover-shadow-horizontal, …) … var(--mod-popover-shadow-color, …));
  border: var(--spectrum-popover-border-width) solid var(--highcontrast-popover-border-color, var(--mod-popover-border-color, var(--spectrum-popover-border-color)));
  border-radius: var(--spectrum-popover-corner-radius);
  background-color: var(--mod-popover-background-color, var(--spectrum-popover-background-color));
  filter: var(--mod-popover-filter, var(--spectrum-popover-filter));
}
.spectrum-Popover * { --mod-popover-filter: none; }
.spectrum-Popover.spectrum-Popover--withTip { overflow: visible; }
.spectrum-Popover--withTip .spectrum-Popover-tip .spectrum-Popover-tip-triangle {
  stroke-linecap: square; stroke-linejoin: miter;
  fill: var(--mod-popover-background-color, var(--spectrum-popover-background-color));
  stroke: var(--highcontrast-popover-border-color, var(--mod-popover-border-color, …));
  stroke-width: var(--mod-popover-border-width, …);
}
.spectrum-Popover--withTip.spectrum-Popover .spectrum-Popover-tip { inline-size: tip-width; block-size: tip-height; position: absolute; inset-block-start: 100%; inset-inline: 0; margin: auto; }
.spectrum-Popover--withTip.spectrum-Popover--bottom .spectrum-Popover-tip { inset-block: auto 100%; transform: scaleY(-1); }
.spectrum-Popover--bottom.spectrum-Popover--withTip { margin-block-start: calc(pointer-height - border-width); }
@media (forced-colors: active) { .spectrum-Popover { --highcontrast-popover-border-color: CanvasText; } }
```

### 量到的值（`.spectrum--light`，computed）

| 變數 | 值 |
|---|---|
| `--spectrum-popover-shadow-*` | 0px / 1px / 4px / `rgb(0,0,0,.12)` |
| `--spectrum-popover-border-color` | `rgb(198,198,198)`（gray-400）|
| `--spectrum-popover-corner-radius` | 8px |
| `--spectrum-popover-pointer-width/height` | 16px / 8px |
| `--spectrum-popover-pointer-edge-spacing` | `calc(8px + 16px/2) − 16px/2` ＝ 8px（＝圓角）|
| 尖角 svg（上下）| `viewBox="0 -0.5 16 9"`，`d="M-1,-1 8,8 17,-1"` |
| 尖角 svg（左右）| `viewBox="0 -0.5 9 16"`，`d="M-1,-1 8,8 -1,17"` |
| 尖角相對盒子 | 上下方位 `dy=-7`（bottom）／`dy=43`（top，盒高 44）⇒ 與盒子重疊 1px |
| 選單 item | 14px/18.2px、`padding 6px 12px 9px`、min-height 32、8px、hover `rgb(0,0,0,.12)` |
| ActionButton | gray-100 底、gray-800 字、8px、32 高；選中反白 gray-800 底 |

### drop-shadow vs box-shadow（截圖，`_ds-ant SHOT=1`，DPR 2，314×460 區）

| 對照 | 與原樣不同的像素 |
|---|---|
| 換成同參數 box-shadow | 10,132 |
| 拿掉影子 | 12,041 |

本份的主張 ② 用更嚴格的量法：**尖角頂點正外側 12×4 區**（box-shadow 最遠只到盒底 +5px、頂點在 +7px）——
drop-shadow 暗度 **826**、同參數 box-shadow **0**、filter none **0**。

---

## 偏離原站

| 項目 | 原站 | 本份 | 理由 |
|---|---|---|---|
| 字型 | adobe-clean（Typekit）| **Source Sans 3**（OFL）| adobe-clean 不可再散布；原站堆疊自己寫的下一個退路就是 Source Sans Pro，3 是同設計師的後繼開源版 |
| 高對比 | 只換邊框色 `CanvasText` | 邊框 `CanvasText` ＋ 底 `Canvas` | 尖角 fill 吃底色變數；只換邊框時尖角底仍是作者白，Chrome 156 forced-colors 下 SVG fill 會被強制成系統色，盒子底也是 —— 明寫成同一個系統色，⑩ 驗「盒子底＝尖角內部」|
| 開合位移 | `.is-open` 一律位移 | `data-anim` 選用；`prefers-reduced-motion` 關掉位移與 transition | 原站沒有 reduced-motion 規則 |
| 方位命名 | top/bottom/left/right/start/end 六種 + 對齊三種 | `data-place` 四種（top/bottom/start/end）＋ `data-align` 三種 | left/right 是 start/end 的物理版，本份只收邏輯版；RTL 規則照收 |
| 選單圖示 | Spectrum Workflow Icons | 自繪 4 個幾何圖示 | 圖示集授權與 CSS 分開，未查證不收 |

---

## 驗證

| 工具 | 結果 |
|---|---|
| `_tc-claims` | **11/11**（連跑 2 次）|
| `_tc-negctl` | **12/12**（baseline 全綠＋11 植入：boxshadow 紅 1/2/7/8、tipfill 紅 3/6/10、popdefault 紅 6/10、tipgap 4、seam 5、nestreset 7、tipattr 8、subdued 9、fcadjust 10、rmspec 11）|
| `verify.mjs spectrum-popover` | 色彩 2/2、主色覆蓋 4/4（#079355 聲明排除）、排版 3/3、圓角通過、**特徵 CSS 2/3**（box-shadow 刻意留紅，見 DESIGN.md G-3 表）|
| `design.md lint` | 0 errors／9 warnings（orphaned-tokens，雙層寫法的預期）|
| `check-bundles` | 見收工時輸出 |
| `verify-fonts` | Source Sans 3 實際載入、寬度與 fallback 不同 |

### 這一晚在主張／負向控制上踩到的（G-206 同族，詳見 AGENT-LESSONS G-208）

| # | 現象 | 實查 |
|---|---|---|
| ① | ② 第一版量「尖角外圍一圈」：drop 637 vs box-shadow 561 | 深影子的 box-shadow 模糊也漫進那一區 ⇒ 無鑑別力。改量頂點正外側（box-shadow 物理上到不了）|
| ② | ② 第二版 drop 39858 vs none 39744 | 頂點下方正好是**觸發按鈕**（深色），量到的是按鈕。量測時藏起按鈕 |
| ③ | ⑥ 紅：tint 組尖角仍白 | `.tc-pop` 上宣告了 `--tc-pop-bg` 預設 ⇒ 蓋掉祖先的旋鈕。改 `var(x, 預設)` 退路（＝原站 `--mod-*` 的寫法）|
| ④ | ⑪ 紅：reduced-motion 下仍位移 8px | 關位移的規則 (0,3,0) 輸給方位規則 (0,4,0)。補 `[data-place]` |
| ⑤ | 負向控制 9/12 的 ✓ 全是假的 | `sed` 抽 ①～⑪ 逐位元組切成亂碼、`$reds（` 被 bash 當成變數名的一部分 ⇒ 改 ASCII 序號 `REDS=,1,5,` |
| ⑥ | seam／tipattr 植入「綠」| 植入目標字串第一次出現在 **JS 檔頭的註解**，`replace(…,1)` 換掉的是註解。植入腳本改成「必須恰好出現 1 次」|
| ⑦ | fcadjust 植入綠 | ⑩ 比整個尖角區，周圍舞台底在 forced 下本來就會變 ⇒ 無鑑別力。改比「尖角內部那一點」forced 前後 |

---

## 待 Lonck 決定

🔴 **請先看 `assets/preview-ui-kit.png` 決定要不要收**（CLAUDE.md 第 3 條：風格桶是客觀的、好不好看是他的）。
特別要他判的：來源是**元件文件頁**而不是產品首頁 —— 我判斷是可取用的 UI 語言（見「選站前查過的既有判定」），但這個界線過去否決過一次。

## 第 2 份（G-153：補第一份的空洞）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **clip-path 箭頭**（不是 SVG）| 本份尖角是 SVG；`clip-path: path()` 也能讓 drop-shadow 沿形狀走，且不用額外 DOM | ant.design 已收過（gutter-hold），要找別站 |
| **透明 PNG／去背圖**的影子 | 本份只有 UI 浮層；產品去背圖是 drop-shadow 最常見的「沿輪廓」用途 | element-plus logo（1 個，量少）、電商產品圖 —— 未掃 |
| **SVG 圖示／插畫**的影子 | 本份影子不碰圖示 | linear（8 個裝飾 SVG）、vercel |
| 文字 `drop-shadow` 代替 `text-shadow` | 未見 | 未掃 |
