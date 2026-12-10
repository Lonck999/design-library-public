# Intrinsic Cube

拆解自 **set.studio**（Set Studio — CUBE CSS 作者 Andy Bell 的工作室站），
擷取於 2026-09-11。風格分類 `fluid-intrinsic`。

Library 第 **2** 份 `fluid-intrinsic` 資產，補滿該分類配額（1/2 → 2/2）。

---

## 一句話

**第一份（fluid-measure）證明了尺寸可以連續縮放；
這一份證明了版面可以完全不問視窗有多寬。**

---

## 選站：先量再選（G-17 / G-20）

`status.mjs --quota` 唯一缺口是 `fluid-intrinsic`（1/2）。
依 G-20「grep 到字串只證明它被提到，不證明它被定義」，
選站前先抓服務端 CSS 數**真正的規則**。10 個候選站的實測：

| 站 | clamp | @container | container-type | ch | @media | 結論 |
|---|---|---|---|---|---|---|
| **set.studio** | **33** | **2** | **1** | **27** | 8 | ✓ 選它 |
| buildexcellentwebsit.es | 26 | 0 | 0 | 6 | 0 | ✗ 無容器查詢，CSS 僅 7.8KB |
| smolcss.dev | 5 | 0 | 0 | 16 | 11 | ✗ |
| moderncss.dev | 4 | 0 | 0 | 21 | 9 | ✗ |
| every-layout.dev | 12 | 0 | 0 | 10 | 4 | ✗ |
| open-props.style | 6 | 0 | 0 | 32 | 51 | ✗ 51 條 media query |
| cube.fyi | 0 | 0 | 0 | 0 | 25 | ✗ |
| andy-bell.design | 0 | 0 | 0 | 5 | 1 | ✗ CSS 僅 4.4KB |
| heydonworks.com | 0 | 0 | 0 | 6 | 1 | ✗ |
| 24ways.org | 0 | 0 | 0 | 2 | 146 | ✗ |

可重跑：`python3 scripts/_fi-probe.py <候選清單檔>`

### 🔴 首選被自己的實測否決：utopia.fyi

原本選的是 utopia.fyi —— 它是 Utopia 流體尺標的官方站，
「當然會用 clamp」是非常合理的推測。抓下來實測：

```
clamp( ) = 0        @container = 0        container-type = 0
```

**clamp 是它「產生」給別人用的輸出，不是它自己的版面機制。**

⚠ 更該記住的是：`bundles/fluid-measure/README.md` 在 2026-09-08
選站時**已經否決過同一個站，理由一模一樣**，而我沒讀那份 README 就又抓了一次。
→ 詳見 `AGENT-LESSONS.md` G-93。

該 capture 保留在 `captures/utopia-fyi/`，
`style` 已改為 `unclassified`（不佔配額），`note` 寫明否決理由，
避免第三次重抓。

---

## 這一份跟 fluid-measure 差在哪

同屬 `fluid-intrinsic`，但回答的是不同的問題：

| | fluid-measure（piccalil.li） | **intrinsic-cube（set.studio）** |
|---|---|---|
| 主張 | 尺寸連續縮放，不跳階 | **版面由容器決定，不由視窗決定** |
| 核心機制 | clamp 尺標（12 階字級） | **組合基元 + 容器查詢** |
| 版面語彙 | 一般 grid / sidebar | **flow ×26 / wrapper ×14 / cluster ×10 / region ×9 / switcher / sidebar / repel / breakout** |
| 底色 | 深色 | **淺米白 #f8f3ec**（互補，避免分類往深色傾斜）|
| 招牌色 | — | **紅 #e01616** |
| 斷點數 | 有 media query | **2 條 @media，且版面不依賴它們** |

---

## 識別度來自哪裡（可量測的三件事）

### 1. 組合基元（compositional primitives）

原站 class 出現次數是數出來的，不是我歸納的：

```
flow ×26   wrapper ×14   cluster ×10   region ×9
work-card ×8   team-card ×5   sidebar ×3   grid ×3
switcher ×2   breakout ×1   repel
```

每個基元只做**一件**版面的事，版面靠組合產生。
所以整站只有 2 條 `@media`（`probe-responsive.mjs` 實測：
2 組 @media、**0 個有效斷點**），換版全交給
`flex-wrap` / `auto-fit` / 容器查詢。

最能代表這套思路的兩行（原封不動來自原站）：

```css
.sidebar > :last-child { flex-basis: 0; flex-grow: 999; min-width: 50%; }
.breakout { width: calc(50% + 50cqw); }
```

`flex-grow: 999` ——「主欄非常想要剩下的空間」。
`50cqw` —— 撐出去的量取決於**容器**多寬，不是視窗多寬。

### 2. 容器查詢

原站實測 2 條，都在 `wrapper` 建立的具名容器上：

```css
.wrapper { container: hero-wrapper / inline-size; }
@container hero-wrapper (width <= 35rem) { … }
@container team ((width < 50cqi) and (width > 48cqi)) { … }
```

`examples/ui-kit.html` 有一段專門示範這件事：
**兩張 HTML 完全相同的卡片，放進 18rem 與 30rem 的容器，
窄的自動降階 —— 而視窗寬度從頭到尾沒變。**

### 3. ch 行長尺標

寬度用「一行幾個字」量：

```
--measure: 65ch    --measure-l: 75ch    --measure-m: 50ch
--measure-s: 45ch  --measure-xs: 20ch
--measure-heading-1: 30ch   ← 標題行長比內文短是刻意的
```

換字體、換字級，行長自動維持在可讀區間。px 做不到。

---

## 四條 preflight WARN 的處置（G-3：每條都要有交代）

### ① 間距基數信心 0.1，「尺標可能不規則」

**現象是對的，推論的原因是錯的**（KNOWN-ISSUES 2026-09-10 已記載同型問題）。

`extract.mjs` 在 px 空間找最大公因數，量到
`17.0891 / 25.6843 / 33.7765 / 50.3597` 這種數字。
但本站尺標**全部是 `clamp(rem, rem + vw, rem)`**，
在 1440px 視窗下算出來必然帶浮點尾數，GCD 被雜訊拉低。

本站其實有 **210 個第一方 CSS 變數**，尺標完整到不能再完整。

→ **處置：`tokens/scale.css` 的值一律取自原站的 custom property 定義，
不取瀏覽器算出來的 px。**

⚠ 這條 warning 的殺傷力在於它讀起來像「這個站沒有設計系統」，
會誘導人自己編一組尺標。

### ② 按鈕樣本只有 1 個（<5）

G-7 要求停下來查。查證結果：

```
<button> 標籤        0
role="button"        0
class 含 btn/button  只有 class="button" 一個
第三方污染 (mkto/geo-/onetrust/truste_/intercom)  0
```

原站首頁**真的只有一顆按鈕**（"Get in touch"），
其餘互動都是純超連結。抽到的 `.button` 是第一方 class，資料乾淨。

→ **處置：按鈕 token 取自那唯一一顆的實測值
（border 4px solid、padding 17.09/34.18px = --space-xs、
font-weight 700、statement 字體），
變體（secondary / ghost / disabled）依原站的
`--button-interact-border-color`（紅）與 `--color-disabled` 推導。**

### ③ 1 個按鈕文字對比低於 AA

原站主按鈕 `#e01616` 底 + `#f8f3ec` 字 = **4.43**，未達 4.5。

→ **處置：改用原站自己的 `--color-primary-shade #bc1a1a`，
同色系暗一階，得 5.76。**
不是我另外調的顏色，是**改用原站已經定義好的那一階**
（G-8：不要把真實存在的 token 誤刪，先查它有沒有立足點）。

`--ic-primary #e01616` 仍保留在色票裡，但註明**只能用在大字與圖形**。

### ④ 互動元件 0 個 / 單一主題 / 無有效斷點

三者都是**有效結果，不是失敗**（G-9）：

- 互動元件 0：全頁掃描找不到觸發器（無 aria 標記、無下拉手風琴類 class）。
  這種工作室型網站本來就沒有複雜互動 UI。
- 單一主題：`dualTheme=false`，無 `prefers-color-scheme`、
  無 attr/class/storage 切換機制。
  → **本 bundle 不自行發明深色模式** —— 憑空補一套原站沒有的色票就不是這個站了。
  改為提供 `[data-scheme="invert"]` 反白區塊（原站的 CTA 與頁尾就是這樣做的）。
- 無有效斷點：**這正是本 bundle 的賣點**，不是缺陷。

---

## ⚠ extract 報「主題 dark #E01616」是錯的

`extract.mjs` 把 hero 的紅色當成頁面底色，判定 `dark`。
但 `probe-theme.mjs` 與原站第一方變數都說是淺色：

```
--color-global-bg: #f8f3ec      probe-theme: bg #F8F3EC, isDark false
```

→ 以第一方變數為準，本 bundle 是**淺色主題**。

---

## 字型

🔴 帶 `.no-webfonts` 標記。

原站用 **Saans / HafferMedium / HafferXH**（商業授權，`/fonts/*.woff2`），
不得內嵌散布。已改為等價的系統字體堆疊（幾何無襯線、字腔開闊、x 高偏大）。

`audit-fonts.mjs` 不得補 web font，也不得改寫字體堆疊。

---

## 動效

原站唯一的自訂 keyframes：`hero-punctuation-blink`（hero 標點閃爍），
已複製為 `.ic-blink`，並在 `prefers-reduced-motion` 下關閉。

⚠ `extract.mjs` 另報「使用 gsap」—— JS 動畫拆解器抓不到，
**本 bundle 不臆造**，沒有把猜的東西寫進去。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = IntrinsicCube.Button({ text: '開始', variant: 'secondary' });
```

23 個元件：
`Heading, Lede, Prose, Meta, Eyebrow, Link, Button, Badge, Field, Rule,
Card, WorkCard, Quote, Flow, Wrapper, Region, Cluster, Repel, Switcher,
Sidebar, Grid, Breakout, ScaleSpecimen`

### 版面基元速查

| class | 做什麼 | 可調 token |
|---|---|---|
| `.ic-flow` | 相鄰兄弟間距 | `--ic-flow-space` |
| `.ic-wrapper` | 置中 + 留白 + **建立容器查詢上下文** | `--ic-wrapper-max-width` |
| `.ic-region` | 垂直分段（相鄰時不累加留白） | `--ic-region-space` |
| `.ic-cluster` | 擠在一起、自動換行 | `--ic-cluster-gutter` |
| `.ic-repel` | 兩端對齊 | — |
| `.ic-switcher` | 夠寬並排、不夠寬堆疊 | `--ic-switcher-basis` |
| `.ic-sidebar` | 側欄固定意向寬、主欄吃光剩餘 | `--ic-sidebar-width` |
| `.ic-grid` | auto-fill/auto-fit + minmax | `--ic-grid-min`、`data-cols` |
| `.ic-breakout` | 用 `cqw` 從 wrapper 撐出去 | — |
| `.ic-prose` | 行長 65ch | `--ic-measure` |

---

## 招牌主張的實測證明

🔴 **`verify.mjs` 驗的是 token 內部一致性，驗不到「容器查詢有沒有真的翻轉」。**
內部一致 ≠ 主張成立（G-7 的下游）。所以另寫 `scripts/_ic-cq-verify.mjs`
去量招牌主張本身：

```
視窗固定 1440×900 —— 以下差異全部來自「容器寬度」而非視窗

【容器查詢】
  卡片標題  容器18rem = 32.96px   容器30rem = 36px
  卡片內文  容器18rem = 20.4163px  容器30rem = 24px
  兩張卡片 HTML 相同？ 是
  ✓ 同樣的 HTML、同樣的視窗，只因容器變窄就降階

【流體尺標】h1 在不同視窗寬
  360px → 43.90    480px → 49.60    768px → 63.27
 1024px → 75.43   1440px → 90.40   1920px → 90.40   2560px → 90.40
  ✓ 單調遞增 ・ ✓ 大螢幕觸頂夾住

【斷點依賴】
  @media 3 條 ・ @container 3 條
```

⚠ **這支腳本抓到一個會直接出貨的空轉 bug**（→ G-99）：
原本卡片降階寫 `h4 → h5`，但原站 `--text-size-heading-4/5/6`
**是同一組 clamp 值**，降過去等於沒降（實測 36px → 36px）。
CSS 合法、驗證全綠、畫面沒壞，**只是那條規則什麼都沒做**。
已改為降到 `--ic-text-lede`。

---

## 檔案

```
intrinsic-cube/
├── styles.css                    統一入口（import 順序不可調換）
├── .no-webfonts                  🔴 字型授權標記
├── tokens/colors.css             色票 + 對比實測 + AA 修正說明
├── tokens/scale.css              流體尺標 + ch 行長尺 + 為何不採 draft 值
├── components/components.css     元件
├── components/layout.css         版面基元 + 容器查詢
├── components/components.bundle.js  23 個元件
└── examples/home.html            工作室首頁
    examples/ui-kit.html          全元件樣本 + 容器查詢對照示範
```
