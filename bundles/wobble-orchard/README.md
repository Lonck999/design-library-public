# Wobble Orchard

手繪 SVG 外框配水果色票：**按鈕的形狀是畫出來的，不是 `border-radius`。**

拆解自 [innocentdrinks.co.uk](https://api.example.com/)（2026-08-30 擷取）。
風格分類：`organic-handdrawn`。

---

## 這套系統在做什麼

**它把「手畫的線」當成介面的基本元素，而不是裝飾。**

一般「有機風／手繪風」網站的做法是：圓角加大、配色調暖、放幾張插圖。
骨架仍然是規則的矩形，只是柔化。

innocent 不是。它的按鈕、區塊邊界、分隔線**全部是真的畫出來的曲線** ——
左右兩端的弧度不一樣、上下邊線微微起伏、四個角不對稱。

| 一般有機風網站 | Wobble Orchard |
|---|---|
| `border-radius: 24px` | **SVG path 畫的歪斜膠囊** |
| 主色 / 次色 / 危險色 | **35 個水果命名的色 token** |
| `transition: ease` | **`cubic-bezier(.63,-.01,.26,1.49)`（會過衝）** |
| 內文 400、標題 700 | **內文 300、標題 600**（原站是換字型檔） |
| 按鈕 14px、內文 16px | **按鈕 19px 比內文大** |

---

## 🔴 最重要的一件事：形狀不在 CSS 裡

原站的按鈕長這樣：

```html
<a class="cmp-button">
  <span class="cmp-button__text">the full story</span>
  <svg class="button-background" preserveAspectRatio="none">
    <path d="M132.92 1.5q5.36 0 11.41.11a19.5 19.5 0 0119.17 19.5…"/>
  </svg>
</a>
```

`<a>` 本身：`background` 透明、`border: 0`、`border-radius: 0`。
**視覺全部在那個 path 的 `fill` / `stroke` 上。**

### 為什麼不能用 border-radius 代替

`border-radius` 在數學上只能畫**規則的橢圓角**。
就算用八值語法 `border-radius: 30% 70% 60% 40% / 50% 40% 60% 50%`，
得到的仍是「平滑的變形橢圓」，不是「筆畫的抖動」。

差別在於：手繪線條的**每一段弧度都不一樣**，而且不對稱。

### 這件事害擷取器漏掉 33 個按鈕

`capture.mjs` 判斷「像不像按鈕」看的是
`backgroundColor` / `borderTopWidth` / `boxShadow` ——
這三個在 innocent 的按鈕上**全是空的**。

**33 個真按鈕全滅，只抽到 footer 一顆社群 icon（`buttons: 1`）。**

已修（新增 SVG `fill`/`stroke` 偵測，1 → 5 個變體），
但教訓寫進了 `AGENT-LESSONS.md`：

> **「CSS 畫不出來的形狀」一定會走 SVG，
> 而所有基於 computed style 的檢查對它結構性失明。**
> 手繪風、有機風幾乎必然中招 —— 那正是 organic-handdrawn 的定義特徵。

---

## 色彩：顏色是「水果」，不是「語意」

原站的 CSS **沒有** `--color-primary` / `--color-danger` 這種東西。
它有 35 個以水果與自然物命名的 token：

```
grass  apple  lime  bud  broccoli  spinach  algae  spirulina
water  glacier  sky  ocean  berry  red  guava  peach  grape
blackcurrant  mango  orange  burnt  rust  banana  oat  magnolia
almond  wood  cloud  daisy  …
```

用法是 `.btn-grass`、`.txt-color-berry` 這種**組合式**類別，不是階層。
這是刻意的：每支產品有自己的顏色，**同一顆按鈕在不同頁面是不同顏色**。

本 bundle 保留水果命名，另外加一層**語意別名**指向其中幾個 ——
想換整站色調改別名即可，不必動色票。

### 🔴 深色水果 / 淺色水果必須分開

這是這份 bundle 最容易做錯的地方。實測（對白字 / 對墨字 / 當文字畫在奶油底上）：

| 水果 | 值 | 配白字 | 配墨字 | 當文字（奶油底） |
|---|---|---|---|---|
| grass | `#527525` | **5.34 ✓** | 2.85 ✗ | **5.23 ✓** |
| berry | `#E03E52` | 4.22 ✗ | 3.62 ✗ | 4.13 ✗ |
| banana | `#FFC845` | 1.54 ✗ | **9.88 ✓** | 1.51 ✗ |
| bud | `#CBF4A6` | 1.23 ✗ | **12.37 ✓** | 1.21 ✗ |

- **深色水果**（grass / ocean / grape / red / spinach…）→ 當底配**白字**
- **淺色水果**（banana / bud / sky / peach…）→ 當底只能配**墨字**，
  **當文字完全不能用**（對比 1.2~2.1）

⚠ **berry `#E03E52` 是兩邊都不過的那種色**（白字 4.22、墨字 3.62）。
原站拿它當大色塊配白字 —— **那是原站的無障礙缺陷，不是可抄的做法**。
本 bundle 另備壓暗版 `#C32439`（白字 5.93 ✓）。

> 這正是 `KNOWN-ISSUES.md` 反覆記載的「彩色 token 要拆底色用／文字用」。
> innocent 的色票剛好把這件事完整攤開來。

---

## 深色模式：換水果，不是調亮

⚠ **原站沒有深色模式**（`probe-theme` 實測：`dualTheme: false`、
無 `prefers-color-scheme`、無切換 class）。這是本 bundle 加的。

直接把奶油白換成黑會出事，原因跟這套系統的本質有關：
**它的顏色是水果，水果在暗處不會變成螢光色。**

所以做法是：

| | 淺色 | 深色 |
|---|---|---|
| 紙 | `#FFFDF1` 奶油白 | `#1A1F17` 深橄欖黑（帶綠） |
| 墨 | `#212721` | `#FFFDF1` |
| primary | **grass** `#527525`（深綠） | **lime** `#A1D884`（淺綠） |

🔴 **換的是色票裡的另一個成員，不是同一個色調亮。**
這樣才維持「顏色來自真實水果」的前提。

⚠ 隨之而來：深色時 primary 當底必須配**墨字**（淺綠底配白字只有 1.7），
所以 `--color-on-primary` 在深色區塊要跟著翻。

---

## 動態：那條會過衝的曲線

```css
--ease-wobble: cubic-bezier(.63, -.01, .26, 1.49);
```

注意 **-0.01** 和 **1.49** —— 兩個都超出 `[0,1]`，
代表這條曲線會**先往回縮一點點，再衝過頭，然後彈回來**。就是果凍感。

原站實測出現 5 次（`all .75s`），是這套系統的動態簽名。

⚠ **換成 `ease` 之後所有互動會變得「正確但無聊」**：
顏色對、尺寸對、時間對，但生命力沒了。

⚠ 時長偏長（`.5s ~ .8s`）。一般 UI 是 `.15s ~ .25s`，
這裡刻意慢，因為要看得見那個彈跳。壓到 `.2s` 會變成「閃一下」，反而像 bug。

⚠ 已加 `prefers-reduced-motion` 保護 ——
彈跳幅度大，對前庭障礙使用者是實際的不適來源。

---

## 排版

原站實測（computed style）：

| 元素 | 字級 / 行高 | 家族 |
|---|---|---|
| h1 | 64px / 64px（**ratio 1.0**） | InnocentSans Bold |
| h3 | 40px / 48px | InnocentSans Bold |
| p | 16px / 24px | InnocentSans **Light** |
| 按鈕 | **19px** | InnocentSans Bold |

三個要注意的：

1. **h1 行高是 1.0** —— 大標題完全不留行距，這是「字塞滿」的觀感來源
2. **按鈕字比內文大**（19 vs 16）—— 按鈕是頁面主角，不是附屬控制項
3. **原站用「換字型檔」切換粗細，不是 font-weight** ——
   全站 `font-weight: 400`，粗細差異來自載入 Bold 還是 Light 檔

本 bundle 改成標準的 font-weight 切換，但保留落差：內文 **300**、標題 **600**。

### 字體

原站用 **InnocentSans**（Bold / Light / Super 三個 `.otf`，商業字體無法散布）。

替代方案 **Fredoka**（標題）+ **Nunito**（內文）——
兩個都是圓端無襯線，字腔開、末端圓，配手繪外框才不會打架。

⚠ 字型已內嵌至 `assets/fonts/`（176KB），不依賴 CDN。

---

## ⚠ 誠實標示：哪些是實測，哪些是設計的

依 `AGENT-LESSONS.md` G-7（不要拿推論冒充實測）：

| 項目 | 來源 |
|---|---|
| 按鈕 SVG path、三種變體、19px、padding | **原站實測** |
| 35 個水果色票 | **原站 CSS 實測** |
| 字級 / 行高 / 家族分工 | **原站 computed style 實測** |
| `cubic-bezier(.63,-.01,.26,1.49)` | **原站實測** |
| 奶油白 `#FFFDF1` 頁面底 | **整頁截圖像素統計實測**（見下） |
| **Card / Panel / Input / Figure / Dialogue** | 🔴 **本 bundle 設計的** |
| **深色主題整套** | 🔴 **本 bundle 設計的**（原站沒有） |
| 壓暗版 berry `#C32439` | 🔴 **本 bundle 修正的**（原站不達 AA） |
| 間距尺標 | 半實測（原站信心僅 0.41，見下） |

### 卡片為什麼是設計的不是實測的

原站首頁**沒有抓到卡片樣本**（`cards: 0`）——
它的內容區塊是整片的手繪色塊，不是「卡片」。
本 bundle 的 Card 依據原站真的有的東西（手繪外框、雙層底色、3px 描邊）設計。

### 間距的信心只有 0.41

原站尺標實測 `[8, 10, 16, 19, 19.2, 20, 25, 32, 33.744, 50]`。
`19.2` 與 `33.744` 這種值是 rem 換算或百分比撐出來的，不是設計師選的。

**信心 0.41 代表這個站沒有嚴格的間距系統。**
照抄那些小數點只會把「沒有系統」複製過來 ——
本 bundle 取 4 的倍數重建規則尺標，並保留原站的關鍵值（16/20/32/50）。

---

## 🔴 底色差點被判成純黑（這一段是防線）

原站 `body` / `html` **都沒有 `background-color`**
（AEM 把底色畫在 `.cmp-container` 上，而且是一張張手繪 SVG）。

`extract.mjs` 第一次跑的時候 fallback 成 `#000000`，宣告：

```
主題: dark  底色 #000000 / 文字 #FFFFFF (對比 21)
```

**完全錯誤。** 整頁截圖像素統計：

```
#FFFDF1  19.80%   ← 真正的頁面底（奶油白）
#FFFFFF  18.59%
#CBE0A6   6.44%
近黑合計  0.11%   ← 「dark 主題」的實際佔比
```

`pageBg` 是**所有對比計算的基準**，一旦是假的，
`contrastOnPageBg` 全錯、accent 挑選全錯、深淺配色決策全錯 ——
而且**每個數字看起來都很正常**。

已修 `extract.mjs`（fallback 時改用實測 `backgrounds[0]`），
但這裡再寫一次，因為**下一個 AEM 站還會遇到**。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = WobbleOrchard.Button({ label: 'the full story', variant: 'primary' });
```

元件：`Card` `Panel` `Button` `Tag` `Input` `Textarea` `Field`
`Topbar` `Footer` `Figure` `Dialogue` `Skeleton` `ThemeToggle`

按鈕變體：`primary`（grass 實心）、`accent`（壓暗 berry 實心）、
`light`（白底，用在彩色區塊上）、`outline`（透明底 grass 描邊）

### 範例頁

- `examples/ui-kit.html` —— 全部元件與色票
- `examples/home.html` —— 首頁版面示範

---

## 語氣

innocent 的文案是品牌的一半，這套系統的語氣規則跟視覺一樣重要：

- **全小寫。** 包括 h1（"a bit about us"、"things we make"）——
  這不是排版疏漏，是語氣。大寫會讓它變嚴肅
- ⚠ 但**不要用 `text-transform: lowercase` 強制**，
  那會把專有名詞（B Corp）也弄小寫。交給文案
- **自嘲、講人話。** 不寫「嚴選頂級果物」，寫「裡面有菠菜。真的有。」
- **句子可以很短。** 也可以突然轉折
- **不要用驚嘆號堆熱情** —— 俏皮不等於吵

---

## 驗證狀態

| 檢查 | 結果 |
|---|---|
| `verify.mjs` | 見 `systems/innocent-drinks/report.md` |
| `check-bundles.mjs` | 13 個元件，命名空間 `WobbleOrchard` |
| `verify-fonts.mjs` | 零外部字型請求 |
| `audit-render.mjs` | 深淺兩套 × 兩個範例頁 |

⚠ **但這些只驗「內部一致性」，不驗「來源正確性」**（G-7）。
來源正確性靠的是上面那幾段「誠實標示」與逐項回原站取證。

### sampleHealth

```
buttons: 5   cards: 0
```

按鈕 5 個低於 <5 的門檻邊緣，但**逐一查證過全部是第一方 AEM 元件**
（`cmp-button` / `cmp-teaser__action-link`），
沒有任何 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom` 名稱。
OneTrust cookie 橫幅已被擷取器正確排除（`已排除 1 類第三方元件`）。

卡片 0 個是**真實結果**，不是擷取失敗 —— 原站首頁的版面單位不是卡片。
