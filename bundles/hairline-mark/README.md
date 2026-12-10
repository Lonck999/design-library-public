# Hairline Mark

> **描邊不是裝飾，是一把尺：字越小描邊越細，但細得比字慢。描邊寬綁在「尺寸階」上，不綁在字級上。**

拆解自 [textualist.org](https://api.example.com)（textualist），擷取 **2026-11-16**（`CAPTURE_SCHEME=light`；原站有 `prefers-color-scheme` 暗色，兩組都收）。
風格分類 `glyph-stroked` —— **第 2 份**（第 1 份 `sticker-halo`）。

| | |
|---|---|
| 主題檔 | `systems/textualist-hollow/DESIGN.md` |
| 擷取存檔 | `captures/textualist-hollow/`（61 元素／56KB CSS／按鈕 0（原始碼也無，預期）／卡片 0（原站明文「No cards」）／四支 probe 齊，dualTheme true）|
| 選站（真瀏覽器）| `node scripts/_stroke-live-2026-11-15.mjs <url>...`（本輪再掃 20 站＋textualist 兩頁）|
| 原站實測 | `node scripts/_hm-orig-2026-11-16.mjs` → `captures/textualist-hollow/_hm-orig.json`（首頁＋style-guide × 390／1280 × light／dark 的每個描邊元素）|
| 原站 forced-colors | `node scripts/_hm-forced-2026-11-16.mjs` → `_hm-orig-fc-{none,active}.png` |
| 例頁產生 | `node scripts/_hm-kit-2026-11-16.mjs [bundleDir]`（元件 markup 由 `components.bundle.js` 產；標記重複 exit 1）|
| 主張驗證 | `node scripts/_hm-claims-2026-11-16.mjs` → **9/9**（`HM_DUMP=1` 存量測截圖到 `/tmp/_tmp-hm-*.png`）|
| 負向控制 | `code_freeze_guard.py --watch . -- bash scripts/_hm-negctl-2026-11-16.sh` → **11/11**（10 個植入各紅在預期那條＋baseline 全綠；副本放 `/tmp`）|
| 通用驗證 | verify 無問題（色彩 2/2、主色 1/1、排版 3/3、圓角、特徵 CSS 1/1）／verify-fonts 全部通過（DM Mono／Source Serif 4／Source Sans 3 內嵌，OFL）／check-bundles／design.md lint 0 errors／verify-forced-colors 焦點 8/8／audit-render 見下 |
| 預覽圖 | `node scripts/shoot-bundle.mjs hairline-mark --force` → `assets/preview-ui-kit.png` |

---

## 為什麼選這個站

`sticker-halo` README 列了第 2 份要補的空洞：**空心字**（`color: transparent` ＋細描邊）、**描邊走 token／CSS 變數**。

本輪先用 `_stroke-live` 再掃 20 站有名的「大字行銷站」—— 全部 **HIT=0**：

| 站 | HIT | 說明 |
|---|---|---|
| **textualist.org** | **5**（style-guide 頁 11）| hero 空心字＋三個尺寸的星號；7 條描邊規則**全部 `var()`** |
| nintendo.com | 0 | 2 條規則（1 條 var），首頁沒有元素在用 |
| liquiddeath、coachella、glastonbury、tonyschocolonely、fanta、cuberto、obys、locomotive、oatly、gumroad、lamborghini、ufc、innocentdrinks、ben-jerrys、awwwards、cssdesignawards、adultswim | 0 | — |
| figma.com/config、vans.com | 無效 | 404／Access Denied |

⚠️ **掃描範圍**：只量 1280 寬首頁當下 DOM、不進 shadow DOM／iframe、hover 才出現的描邊量不到（腳本開頭註解）。

textualist 勝出的理由不只是「有用」：它的 `/style-guide/` **把描邊規則寫成文件** —— 「Stroke attenuation scale」一節直接列出三階，並寫明理由「stroke weight attenuates as the asterisk scales down, keeping the outline crisp rather than filling in at small sizes」。這是 42＋20 站裡唯一把描邊當**規則**而非效果的。

`check_prior_verdict.py textualist.org` → captures 裡沒有既有記錄。

---

## 用法

```html
<link rel="stylesheet" href="bundles/hairline-mark/styles.css">
<body class="hm-page">
<script src="bundles/hairline-mark/components/components.bundle.js"></script>
<script>
  document.body.insertAdjacentHTML('beforeend',
    HairlineMark.Nav({}) +
    HairlineMark.Hero({ title: 'textualist', tagline: 'Tools to explore and appreciate literary works' }) +
    HairlineMark.Entry({ title: 'gutenbit', href: '#', tag: 'CLI · Python', desc: '…' }) +
    HairlineMark.Footer({}));
</script>
```

主題：跟著系統 `prefers-color-scheme`；要強制就在任一祖先加 `data-theme="light|dark"`。

| token | 值 | 原站 | 用途 |
|---|---|---|---|
| `--hm-stroke-display` | `1.5px` | `.hero-title`／`.hero-star` | 🔴 配 `--hm-mark-display`（clamp 2.2–3.5rem）|
| `--hm-stroke-entry` | `0.8px` | `.project-mark` | 配 1.4rem |
| `--hm-stroke-ornament` | `0.6px` | `.footer-ornament` | 配 1rem |
| `--hm-outline` | 亮 `#0E0B09`／暗 `#B5A898` | dark 規則改 `--muted` | 空心字描邊色 |
| `--hm-red`／`--hm-red-tint` | `#C41A1A`／25% | 星號 | 星號描邊／填色 |

元件（`window.HairlineMark`）：`Mark({ text, size: 'display'|'entry'|'ornament', level })`、`Brand`、`Nav`、`Hero`、`Entry`、`Footer`。
`size` 以外的值 throw —— **描邊寬只能選階，不能自訂**。

---

## 主張（`_hm-claims` 9 條，每條都有植入讓它變紅）

| # | 主張 | 實測 | 植入 |
|---|---|---|---|
| ① | 描邊寬＝階，390 與 1280 一致；hero 字級隨寬變 | hero 56 → 35.2px，描邊 1.5px 不變（原站同）| `emwidth`（display 寫 0.0268em：1280 對、390 歪）|
| ② | 遞減：stroke/fs 隨字級變小而變大、絕對值嚴格遞減 | 0.0268 < 0.0357 < 0.0375；1.5 > 0.8 > 0.6 | `flat`（ornament 1.5px）|
| ③ | 元件 CSS 描邊寬只走 `var(--hm-stroke-*)` | 5 條宣告、違規 0 | `literal` |
| ④ | 空心：字框內墨像素 ≤ 實心反事實 0.6 倍 | 7.3% vs 18.2% | `solid` |
| ⑤ | 描邊色：亮＝ink、暗＝muted（`data-theme` 與系統 dark 兩路）| 亮 #0E0B09／暗 #B5A898 | `darkink` |
| ⑥ | 星號不念：hero 名稱「textualist」、`*` AX 文字節點 0 | — | `staraloud` |
| ⑦ | forced-colors：描邊歸 0、截圖墨像素 ≥ 1.5 倍 | 7.3% → 16.3% | `noforced` |
| ⑧ | 對比：空心字描邊 ≥ 4.5、星號描邊 ≥ 3、紅色專案名 ≥ 4.5（兩主題）| 描邊 亮 17.29／暗 7.78；星號 5.27／3.95；專案名 5.27／4.94 | `faintline`、`redtext` |
| ⑨ | API：非法 size throw；每顆星號 aria-hidden | 6/6 | `anysize` |

---

## 跟原站不同的地方（刻意）

| 原站 | 本份 | 理由 |
|---|---|---|
| `<h1>textualist<span>*</span></h1>` | 星號 `aria-hidden="true"` | 原站 AX 名稱「textualist*」；條目前每個星號都被念一次 |
| forced-colors 無處理 | 明寫描邊 0、`CanvasText` 實心 | 原站其實**也**被系統色畫成實心（`_hm-orig-fc-active.png`，Claude 讀圖：「實心純黑、對比極強」）—— 本份把這個行為寫成明確規則，不靠瀏覽器碰巧 |
| `:focus` 規則 0 條 | `:focus-visible` 2px 紅框 | 鍵盤使用者在暖紙底上看不清預設 outline |
| 暗色專案名／hover `#D44030` | `--hm-red-text: #E05A48`（星號描邊仍 `#D44030`）| 原站 3.95:1，21.6px 斜體不到 4.5；audit-render 抓到。星號是裝飾大字，維持原站 |
| 紙紋在 forced-colors 下仍疊著 | `display: none` | 系統色模式下噪點只是雜訊 |
| hero `font-size` 在 ≤680px 另有 `clamp(3.2rem, 14vw, 5rem)`（style-guide 文件寫的）| 不收 | **首頁實際 CSS 沒有這條**（`_hm-orig.json` 390 寬實測 35.2px＝原 clamp 下限）—— 文件與實作不一致，以實作為準 |

---

## 已知的誤報／工具盲區

- **audit-render `lowContrast: 3`（每輪）**：三個 `.hm-mark--display`，`color rgba(0,0,0,0)`、ratio 1。空心字的墨在**描邊**上，`color` 是刻意透明 —— audit-render 只讀 `color`。⑧ 量描邊色：亮 17.29、暗 7.78。同族 KNOWN-ISSUES 11-05（漸層字）、11-15（光暈字 ::before）—— 「字的顏色不在 `color` 上」的**第三種形狀**。
- 🔴 **CDP `Page.captureScreenshot` 帶 `captureBeyondViewport: true` 時，截圖不套 `forced-colors` 模擬**（`matchMedia` 回 true、computed 也變了，但像素跟非 forced 逐點相同）。第一版 `_hm-orig` 的 forced 截圖因此跟 light 一模一樣，是 Claude 讀圖時起疑才發現。最小重現在 KNOWN-ISSUES 2026-11-16 OPEN；**舊腳本有 4 支 forced-colors 截圖帶 true**（`_cl-claims`、`_tc-claims`、`_pc-shoot`、`_ts-shoot`），未回頭驗。
- 紙紋讓「最常見色＝底色」失效（feTurbulence 把紙色散成上百個近似色，最常見色只佔 1～2%）—— ④⑦ 改量灰階 < 128 的墨像素。

---

## 這個分類第 3 份可以補的空洞（G-153）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| **`paint-order: stroke fill`** 單元素外描邊 | 兩份都沒有（sticker-halo 用兩層、這份是內外置中的細線）| 62 站 PO=0 |
| 描邊 hover 填色（outline → fill 互動）| 兩份描邊都是靜態 | 範例站多（cssify、effect-labs）但都是教學夾具，非第一方設計系統 |
| 描邊在 SVG `<text>` 上（`stroke` 屬性而非 `-webkit-text-stroke`）| 兩份都是 HTML 文字 | 未找 |
