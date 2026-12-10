# Scale Seam

> **髮絲線是覆蓋在元件上的偽元素，不是邊框。** 1px 的 border 乘上 `--ss-hair-scale`（1 倍螢幕 1、2 倍 .5、3 倍 1/3），縮放原點釘在線所在的那一邊 ——
> 任何螢幕都剛好一排實體像素、分隔線可以從文字起點開始畫、元件高度不隨 DPR 改變。

拆解自 **TDesign Mobile**（`tdesign.tencent.com/mobile-vue` 表單頁），擷取 2026-11-18。風格分類 `device-hairline` —— **第 2 份**。
capture `captures/tdesign-hairline`、system `systems/tdesign-hairline`。原站預設淺色、`:root[theme-mode="dark"]` 深色；本份同（`theme-mode` 可掛在任何容器上），例頁兩主題並排。

## 跟第 1 份 `device-rule` 的分工（G-22／G-153）

| | `device-rule`（linear.app）| **`scale-seam`（TDesign Mobile）** |
|---|---|---|
| 線怎麼畫 | 元件自己的 `border-width: var(--dr-hairline)` | 🔴 **偽元素**：1px border ＋ `transform: scale…(var(--ss-hair-scale))` |
| token 是什麼 | 線寬（1／.5／.333 px）| 縮放係數（1／.5／.333）|
| 原站的 DPR 處理 | 有 2dppx media query（本份補 3dppx）| 🔴 **沒有** —— `.5` 寫死，且原點在中心 |
| 能做什麼 border 做不到的 | inset／padding／box-shadow 吃 token | 縮排的分隔線、不佔版面、一個元件上下各一條不同縮排 |
| 預設主題 | 深色 | 淺色 |

BACKLOG 11-17 第一列「舊式偽元素 hack：哪個瀏覽器不畫 .5px 未查」—— **本份補的是「這個 hack 在 Chrome 上畫出來是什麼」，不是它的歷史理由**（那個仍然沒查）。

## 選站（可重跑）

| 量法 | 結果 |
|---|---|
| `node scripts/_hair-live-2026-11-17.mjs <url…>`（🔴 啟動旗標 DPR2）| TDesign Mobile cell 頁 **SCL 17**、首頁 69、form 9（＋ 2 個 `.button-group` 是真的 .5px 邊框）；weui.io 23；Vant 7；Ant Design Mobile 0（只有 RULE05）；NutUI、Ionic iOS 0 |
| `node scripts/_tdh-dump-2026-11-18.mjs <url…>` | TDesign 有 **兩種形狀**：單邊 `::after 1px ＋ scaleY(.5)`（cell／form／collapse／tabs…30＋條規則）與 `200% 盒 ＋ scale(.5) ＋ radius×2`（button、navbar capsule、grid surround `inset: -50%`）；weui 只有單邊型 |

`check_prior_verdict.py tdesign.tencent.com`：無記錄。

## 原站實測（`DSF=1|2|3 node scripts/_ss-orig-2026-11-18.mjs` → `captures/tdesign-hairline/_ss-orig-{1,2,3}.json`）

表單頁第一條 `.t-form__item::after`（`#e8e8e8` 1px border，`scaleY(.5)`，`transform-origin` 預設 `50% 50%` ＝ 0.5px）。逐排讀裝置像素：

| DPR | 原站那條線 | 同頁注入 b2：`border-bottom: .5px` | 同頁注入 b3：`1px ＋ scaleY(1/DPR) ＋ 原點下緣`（本份）|
|---|---|---|---|
| 1 | 1 排 **243**（半深）| 1 排 231 | 1 排 231 |
| 2 | 🔴 **2 排各 243**（跨在兩排中間）| 1 排 231 | 1 排 231 |
| 3 | 3 排 249／232／249（1.5 排）| 1 排 231 | 1 排 231 |

b1（原站寫法複製一份）跟原站同值 ⇒ 量測區沒量錯。b1／b2／b3 都放了 +0／.25／.5／.75 四個小數起點，結果與上表相同。
⇒ **原站的分隔線在 1／2／3 倍螢幕上沒有一種畫成 1 排全深**。2 倍螢幕（大多數手機）是最糟的：兩排各一半深，看起來是一條糊掉的灰線。
⚠ 只量了 Chrome 157（macOS headless）。Safari／Firefox、實機 Android WebView 怎麼畫，**沒有量**。
⚠ outline 按鈕的 `::after` 是 `2px × .5 ＝ 1 CSS px`（DPR1/2/3 為 1/2/3 排）—— 那不是髮絲線，是「用 200% 盒畫 1px 圓角框」；為什麼不直接寫 1px border，**未查**。

## 跟原站不一樣的地方（都有理由）

| 原站 | 本份 | 理由 |
|---|---|---|
| `scaleY(.5)` 寫死 | `scaleY(var(--ss-hair-scale))`，1／.5／1/3 由 resolution media query 切 | DPR1 半深、DPR3 1.5 排（⑤ 反事實）；植入 `fixedhalf`／`no2x`／`no3x` 紅在 ① |
| `transform-origin` 預設中心 | 釘在線所在的那一邊 | DPR2 兩排各半深（⑤ 反事實 4/4 不合）；植入 `centerorig` 紅在 ②、③⑤⑥ DPR2 |
| 線色 `#e8e8e8` 不透明 | `rgba(0,0,0,.09)`（白底上＝#e8e8e8）| 同一個 token 疊在白底與頁底上各深一階 |
| 控制項沒有實色外框（輸入框無框，靠分隔線）| 表單列照原站無框；搜尋框與 outline 按鈕用 `--ss-line-control`（≥3:1）環 | WCAG 1.4.11；植入 `faintctrl` 紅在 ⑨ |
| 沒有處理 forced-colors | 縫線回到 1px、換 CanvasText；線畫在 border 上 | 高對比使用者需要看得見的線；植入 `noforced` 紅在 ⑧ |
| 只有 hairline 一種 | 加 rule（1 CSS px）給頁首 | 分類定義的兩種線重；植入 `ruleashair` 紅在 ① DPR2 |
| 有圖示的列也從 16px 畫起 | 從標題起點（16＋24＋12＝52px）| 圖示欄下方的線沒有分隔任何東西 |
| 錯誤字 error-6（淺 #d54941／深 #c64751）| 淺 error-7 #ad352f、深 error-8 #ec888e | 原值在 container 上 4.32／3.27:1（audit-render 第一輪）；⑨ 補量後 6.31／6.27 |
| 深色確定鈕、目前分頁用 brand-7 #2667d4 當字色 | `--ss-brand-text`（深色 #699ef5）| 原值在 #242424 上 2.94:1（audit-render 第一輪）|
| 按鈕無邊框，只靠底色 | forced-colors 下補 `1px solid ButtonText` | forced-colors 會換掉底色，按鈕只剩字（verify-forced-colors 第一輪 9/12 沒邊界）|

## 主張（`node scripts/_ss-claims-2026-11-18.mjs` —— 1／2／3 倍各開一次 Chrome）

| # | 主張 | 結果 |
|---|---|---|
| ① | 實際套在 cell `::after` 上的 scaleY × DPR ＝ 1；`--ss-rule-scale` ＝ 1 | 3/3 |
| ② | 49 條可見縫線：縮放 × 邊框寬 × DPR ＝ 1（hairline）／DPR（rule），原點釘在該邊 | 3/3 |
| ③ | 24 條真元件縫線（兩主題 × cell／組上下／form／grid 直橫／tabbar 上與直／dialog 上與直／navbar ＋ Rule 兩種）：元件內側恰 1 排（rule 恰 DPR 排）＝線色疊底 | 3/3 |
| ④ | 53 個縫線／環元素的寬高在 1／2／3 倍螢幕上完全相同 | ✓ |
| ⑤ | 小數位置 +0／.25／.5／.75 各 1 排 232；反事實（原站寫法）DPR1 `243`、DPR2 `243 243`、DPR3 `249 232 249` | 3/3 |
| ⑥ | 縮排 16px／52px；末列只有組下緣一層（單層 232，不是兩層 211）| 3/3 |
| ⑦ | outline 按鈕、搜尋框的環：頂、底、右內側恰 1 排＝環色 | 3/3 |
| ⑧ | forced-colors（DPR2）：scaleY 1、下緣 2 排系統色、第 3 排＝底、跟非 forced 同點不同色 | ✓ |
| ⑨ | 兩主題：控制項外框 ≥3:1（最小：淺色 control/page 3.33）、文字／連結／品牌字／錯誤字 ≥4.5（最小：深色 on-brand 5.29）| ✓ |
| ⑩ | tokens／components 去註解後無字面 `scale(.5)`／`.5px`／`1 / 3`（hairline.css 除外）| ✓ |
| ⑪ | Tab 鍵進入按鈕：`outline 2px solid` | ✓ |
| ⑫ | 版面健全（代替看圖）：無溢出、`.inline` 不重疊、53 個縫線元素都有尺寸 | ✓ |
| ⑬ | `Rule()` 只收 hairline／rule，`'0.5'`／`'.5px'`／`'thin'` throw | ✓ |

🔴 主張腳本第一版 9 條假紅：元件邊緣在小數 CSS 位置時，我用 `floor/ceil` 取邊緣那排，量到元件**外面**那一排（序列 `243 232 255` —— 243 是頁底、232 才是線）。Chrome 是把邊緣四捨五入到裝置像素格；改 `Math.round` 後 25/25。**改的是量法，bundle 沒動**。

負向控制 `python3 ~/.hermes/scripts/code_freeze_guard.py --watch . -- bash scripts/_ss-negctl-2026-11-18.sh`：**17/17**（16 個植入各紅在預期那條 ＋ baseline 全綠；guard：程式碼全程未變）。
⚠ 植入 `ringsize`（環寬改回原站的 `200%`）**只紅在 DPR1、DPR3** —— DPR2 時 `100% / .5` 正好等於 200%。這就是原站寫法只在 2 倍螢幕成立的反面證據。
⚠ 植入 `centerorig` 在 **DPR1 的 ③ 是綠的**（scale 1 時原點在哪都一樣）—— 擋它的是 ②（computed origin）與 DPR2 的像素主張。
⚠ 本晚 `claude -p` OAuth 仍過期（11-17 同），**預覽圖沒有經過看圖的第二意見**；⑫ 的幾何檢查只能抓重疊／溢出／沒尺寸。

## 用法

```html
<link rel="stylesheet" href="styles.css">
<body class="ss-page">              <!-- 淺色；深色在任何容器加 theme-mode="dark" -->
<script src="components/components.bundle.js"></script>
<script>
  ScaleSeam.CellGroup({ title: '帳號', cells: [{ title: '暱稱', note: '小笨狗', arrow: true }, { title: '通知', icon: '鈴' }] });
  ScaleSeam.Form({ items: [{ id: 'name', label: '收件人', placeholder: '請輸入姓名' }] });
  ScaleSeam.Rule({ weight: 'rule' });   // 只收 'hairline'（預設）／'rule'
</script>
<!-- 自訂元件：加 data-seam="bottom"（top／start／end 任意組合），縮排用 --ss-seam-from -->
<div class="my-row" data-seam="bottom" style="--ss-seam-from: 16px">…</div>
```

## 檔案

| 檔 | 內容 |
|---|---|
| `tokens/hairline.css` | 🔴 `--ss-hair-scale`（1／.5／.333）、`--ss-rule-scale`、`--ss-seam-indent`；檔頭是全部實測 |
| `tokens/colors.css` | 淺色預設＋`[theme-mode="dark"]`；線色半透明＋控制項實色 |
| `tokens/scale.css` | 字型、字級、圓角、間距 |
| `components/layout.css` | `data-seam`／`data-ring` 機制 ＋ Navbar／Cell group／Form／Search／Grid／TabBar／Dialog／Button／focus／forced-colors |
| `components/components.bundle.js` | 純字串元件（例頁由 `scripts/_ss-kit-2026-11-18.mjs` 產）|
| `assets/preview-ui-kit.png` | 2 倍截圖（`shoot-bundle.mjs`）|

## 沒做／沒量的

- 原站寫偽元素 hack 的歷史理由（哪些舊瀏覽器不畫 < 1px 的 border）—— 沒查
- Safari／Firefox／實機 —— 沒量
- `data-ring` 的圓角 `/ scale` 沒有像素主張（⑦ 只量頂、底、右緣的直線段；植入 `ringscale` 打的是整個環的縮放）
- 原站 `--td-shadow-inset-top: inset 0 .5px 0 #dcdcdc`（box-shadow 型髮絲線 token）—— 本份不收（box-shadow 型 device-rule 已有）
