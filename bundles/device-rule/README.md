# Device Rule

> **線寬的單位是裝置像素。** `--dr-hairline` 在 1 倍螢幕是 1px、2 倍 .5px、3 倍 1/3px —— 任何螢幕上都剛好點亮一排實體像素。
> 邊框 Chrome 本來就會幫你進位；**inset／padding／box-shadow 不會**，所以凡是「拿線寬去算位置」的地方都只准吃 token。

拆解自 **linear.app**（Linear），擷取 2026-11-17。風格分類 `device-hairline` —— **第 1 份**（新分類）。
capture `captures/linear-hairline`、system `systems/linear-hairline`。原站預設深色、`[data-theme="light"]` 淺色；本份同，例頁兩主題並排。

## 為什麼開這個分類（G-19／G-25：配額全滿 ⇒ 量缺席維度）

| 量法（可重跑）| 結果 |
|---|---|
| `bash scripts/_gap-2026-11-13.sh` CE 組（93 bundle／104 capture）| `0.5px 邊框` bundle **0**／capture 62；`@media resolution/dpr` bundle **0**／capture 93 |
| `node scripts/_hair-live-2026-11-17.mjs <url…>`（🔴 `--force-device-scale-factor=2`）| linear **HIT 75**、clerk 4、raycast 3、glyphs 1、apple／vercel／mobile.ant.design 0；weui 23 是舊式 `scaleY(.5)` hack |

只有 linear 是「有規則」：`:root { --border-hairline: 1px }` ＋ `@media (min-device-pixel-ratio:2) or (min-resolution:192dpi) { .5px }`，`var(--border-hairline)` 被引用 **92 次**，字面 `.5px` 只剩 3 處漏網（其中一處是頭像的 box-shadow 環 —— 正好是最需要 token 的那種用法）。
`check_prior_verdict.py linear.app`：抓過未否決（2026-09 `midnight-precision`，dark-tech，量的是別的面向）。

## 🔴 量測環境：CDP 的 deviceScaleFactor 不影響邊框進位

第一輪 `_hair-live` 用 `Emulation.setDeviceMetricsOverride({deviceScaleFactor: 2})`，**每一站都是 HIT 0**，連 linear 也是。
最小重現（`.5px` 邊框）：emulation DPR2 下 `devicePixelRatio` 是 2，但 computed `border-width` 仍是 `1px`、盒高多 1px；
改用 Chrome 啟動旗標 `--force-device-scale-factor=2` 才是 `0.5px`。⇒ **本份所有量測都用啟動旗標**，而 `capture.mjs`（emulation）記到的線寬全是 1px（KNOWN-ISSUES 11-17）。

## 原站實測（`DSF=1|2|3 node scripts/_dr-orig-2026-11-17.mjs` → `captures/linear-hairline/_dr-orig-{1,2,3}.json`）

| DPR | token | 可見邊框（裝置像素寬：條數）| initiativesBox `::before` inset |
|---|---|---|---|
| 1 | `1px` | 1：398 | 1px |
| 2 | `.5px` | **1：294**、2：104 | .5px |
| 3 | `.5px` | **1：286**、3：104 | 🔴 .5px ＝ **1.5 裝置像素** |

兩種線重是原站本來就有的：294 條髮絲線（卡片、面板、按鈕）＋ 104 條 1 CSS px（頁首底線等）。

## Chrome 到底在哪裡進位（`DSF=1|3 node scripts/_dr-snap-2026-11-17.mjs`）

| 用法 | DPR1 字面 .5px | DPR3 字面 .5px |
|---|---|---|
| `border-width` | 進位成 1px ✅ | 進位成 .333px（1 裝置像素）✅ |
| `inset`（內層底色）| 🔴 看盒子落在哪個小數位置：有時底色滑進框線那排 | 🔴 有時框線內側露出一排頁底（看起來像雙線）|
| `box-shadow` spread | 🔴 半透明糊邊（白環 176，1px 是 255）| — |

⇒ 原站寫字面 `.5px` 的邊框在 Chrome 裡其實沒事；**token 真正保護的是 inset／padding／box-shadow**。
⚠ 只量了 Chrome 157。Safari／Firefox 怎麼畫 < 1 裝置像素的邊框，**本份沒有量**，不宣稱。

## 跟原站不一樣的地方（都有理由）

| 原站 | 本份 | 理由 |
|---|---|---|
| 只有 2dppx 一階 | **加 3dppx 一階** `calc(1px / 3)` | DPR3 下 inset .5px ＝ 1.5 裝置像素 ⇒ 框線內側露出頁底（⑤ 反事實 +0／+.25 兩位置中）|
| 2dppx 時 `::after` 也內縮一條髮絲線 | `::after` 永遠 inset 0 | 原站寫法讓 1 倍與 2 倍螢幕的框線疊在不同的底上（同一元件兩種顏色）；植入 `afterinset` 紅在 ④ |
| 頭像環 `box-shadow: inset 0 0 0 .5px` 字面值 | 吃 token | DPR1 糊邊（_dr-snap）；植入 `shadowlit` 紅在 ⑥ |
| 沒有控制項線色（輸入框也用 5～8% 透明線）| `--dr-line-control`（深 #6c7079、淺 #8a8f98，對底 ≥3:1）| 1 裝置像素 ＋ 5% 透明＝控制項邊界幾乎看不見（WCAG 1.4.11）|
| forced-colors 沒處理 | 髮絲線回到 1px、漸層環換 CanvasText | 高對比使用者需要看得見的線 |
| shimmer 環有 2s 無限動畫 | 靜態漸層 | 識別度在線寬，不在動畫 |

## 主張（`node scripts/_dr-claims-2026-11-17.mjs` —— 1／2／3 倍各開一次 Chrome）

| # | 主張 | 結果 |
|---|---|---|
| ① | `--dr-hairline` × DPR ＝ 1；`--dr-rule` × DPR ＝ DPR | 3/3 |
| ② | 15 個 hairline 元素每個非 0 邊 × DPR ＝ 1；清單末列無分隔線 | 3/3 |
| ③ | Header 與 `Rule({weight:'rule'})` 邊 × DPR ＝ DPR | 3/3 |
| ④ | Frame `::before` 內縮 × DPR ＝ 1，且 ＝ `::after` inset ＋ 框線寬 | 3/3 |
| ⑤ | （DPR1、DPR3，框起點 +0／.25／.5／.75）頂邊第一排 ＝ 頁底疊線色、下一排 ＝ 面板底；反事實 inset .5px 至少一位置不合 | 2/2 |
| ⑥ | 頭像 box-shadow spread × DPR ＝ 1，盒子仍 24×24 | 3/3 |
| ⑦ | 漸層環 padding × DPR ＝ 1，環貼外緣 | 3/3 |
| ⑧ | forced-colors（DPR2）：髮絲線 1px、卡片頂邊與內部亮度差 255、畫面 ≠ 非 forced | ✓ |
| ⑨ | 兩主題：控制項外框 vs 底／面板 ≥3:1、內文 ≥4.5、muted vs 面板 ≥4.5 | ✓（淺色控制項/面板 3.06 —— 餘裕最小的一格）|
| ⑩ | tokens／components 去註解後無字面 `.5px／0.5px／1px / 3`（hairline.css 除外）| ✓ |
| ⑪ | `:focus-visible` 外框 2px 實線 | 3/3 |
| ⑫ | 版面健全（代替看圖）：`.inline` 子元素不重疊、無溢出、30 個 data-line 元素都有尺寸 | ✓ |
| ⑬ | `Rule()` 只收 hairline／rule，`'0.5px'`／`'1px'`／`'thin'` throw | ✓ |

負向控制 `bash scripts/_dr-negctl-2026-11-17.sh`（code_freeze_guard 包著）：**17/17**（16 個植入各紅在預期那條 ＋ baseline 全綠）。
⚠ 植入 `literal`（輸入框邊框改字面 `0.5px`）**只有 ⑩ 紅** —— 因為 Chrome 會把邊框進位，畫面與 computed 都跟 token 一樣；這正是「邊框寫字面值在 Chrome 其實沒事」的反面證據，擋它的只剩靜態檢查。
⚠ 本晚 `claude -p` OAuth 過期，**預覽圖沒有經過看圖的第二意見**；⑫ 的幾何檢查只能抓重疊／溢出／沒尺寸，抓不到「看起來不對」。

## 用法

```html
<link rel="stylesheet" href="styles.css">
<body class="dr-page">            <!-- 深色；淺色加 data-theme="light"（可掛在任何容器上）-->
<script src="components/components.bundle.js"></script>
<script>
  DeviceRule.Card({ title: 'Cycles', text: '…' });
  DeviceRule.Frame({ title: 'Initiatives', body: DeviceRule.List([['ENG-1', 'Title', 'Todo', 'KL']]) });
  DeviceRule.Rule({ weight: 'rule' });   // 只收 'hairline'（預設）／'rule'
</script>
```

## 檔案

| 檔 | 內容 |
|---|---|
| `tokens/hairline.css` | 🔴 `--dr-hairline`（1／.5／.333px）、`--dr-rule`；檔頭是全部實測與理由 |
| `tokens/colors.css` | 深色預設＋`[data-theme="light"]`；線色半透明＋控制項實色 |
| `tokens/scale.css` | 字型、字級、圓角、間距 |
| `components/layout.css` | Header／Card／Frame／List／Avatar／Badge ring／Button／Input／focus／forced-colors |
| `components/components.bundle.js` | 純字串元件（例頁由 `scripts/_dr-kit-2026-11-17.mjs` 產）|
| `assets/preview-ui-kit.png` | 2 倍截圖（`shoot-bundle.mjs`）|

## 第 2 份要補的空洞

見 `BACKLOG.md` 2026-11-17。
