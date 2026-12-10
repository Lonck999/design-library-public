# Campus Bulletin

> 公佈欄的邏輯：**顏色負責分類，不負責美化；層級靠大寫與字距，不靠加粗。**
> 用於資訊密集的機構網站、活動列表、校內／社群公告、任何「一則一則的條目」為主的頁面。

來源：[Yale School of Art](https://api.example.com)
擷取於 2026-09-10，`captures/yale-art/`。

---

## 這套系統在做什麼

| 一般現代網站 | Campus Bulletin |
|---|---|
| 卡片 + 陰影 + 圓角 | **零陰影、零圓角**，靠 `#F0F0F0` 色塊分區 |
| 標題越上層越大 | **h3（24px）比 h1／h2（18px）大** |
| 標題用粗體拉層級 | **字重全部 400**，靠大寫 + 0.15em 寬字距 |
| 品牌色 + 強調色 | 三個 100% 飽和平塗色，**各自是分類標記** |
| 小螢幕縮小字級 | 小螢幕不動，**大螢幕（1536／1920／2400px）放大根字級** |
| hover 有位移或縮放 | **只換顏色**，0.25s，版面完全不動 |
| 下載 web font | 系統字體，零載入（見 `.no-webfonts`） |

**這是「功能型 brutalism」，不是 neo-brutalism。**
沒有硬邊位移陰影、沒有粗黑框、沒有 press-down 互動 ——
它拒絕的是裝飾本身，不是用裝飾去表演粗糙。

> ⚠ 想要「粗黑框 + 4px 硬陰影」那一路的，這份不是你要的。
> 那是 neo-brutalism，庫裡對應的是 `bundles/neobrutalism`。

---

## 與 `brutalist-raw` 的差別

兩份都在 `brutalism` 分類，但解決完全不同的問題：

| | Brutalist Raw | Campus Bulletin |
|---|---|---|
| 來源 | brutalist-web.design（宣言） | Yale School of Art（機構實際站） |
| 版面 | 單欄長文，行寬 672px | **主欄 65% + 側欄**，行寬 626px |
| 內容形態 | 一篇長文章 | **一則一則的條目**（h3 首頁 9 個、內頁最多 14 個） |
| 字級落差 | h1 105px → 內文 21px（5 倍） | 18／24／48／96px，**標題不比內文大多少** |
| 顏色 | 黑白 + 一個連結藍 | 黑白灰 + **紅／黃／藍三個分類色** |
| 按鈕 | 原站根本沒有 | 灰色平塗方塊 |
| 深色模式 | 有（原站 `prefers-color-scheme`） | **沒有**（原站實測 `dualTheme: false`） |

寫長文用 Brutalist Raw，做資訊列表用這份。

---

## 語氣與文案原則

**這個風格用在「有很多事要通知」的場合，所以文案要像公告不像行銷。**

- **一則一句話講完**。條目標題就是全部資訊，不要寫「點進來看更多」。
- **時間地點寫死**。「11/19 17:30・Green Hall」勝過「近期於本校舉辦」。
- **分類靠顏色，不靠形容詞**。緊急的東西給紅底，不要寫「⚠️重要！！」。
- **不要行銷腔**。沒有「精彩可期」「不容錯過」。
- **大寫只用在標籤**。h3 條目標題與內文保持一般大小寫，
  全站都大寫會讓閱讀速度掉一半。

---

## 視覺基礎

### 色彩

🔴 **色票直接來自原站的第一方 CSS 變數，不是統計推估。**

`captures/yale-art/styles.css` 裡有完整的 8 色語意變數
（`--color-black` / `--color-blue` / `--color-red` / `--color-yellow` …），
比 capture 的面積統計可靠 —— 統計只抓到 5 色，
漏掉 `#FEF212`、`#D9D9D9`、`#676767`（首屏面積小但是系統色）。

> ⚠ **量測沒找到不代表不存在**（G-60）。
> 這是 G-7 的反向應用：那次是抽到第三方髒資料，這次是量測抓得比實際少。

| | 值 | 角色 | 白底對比 |
|---|---|---|---|
| 頁面底 | `#FFFFFF` | — | — |
| 內文 | `#000000` | — | 21 |
| 區塊底 | `#F0F0F0` | 首屏面積第一名 | — |
| 巢狀底 | `#D9D9D9` | — | — |
| 次要文字 | `#676767` | 原站 `--color-gray` | **5.66 ✓** |
| 連結 | `#0051E8` | 32 個元素在用 | **6.28 ✓** |
| 緊急 | `#FF1B18` | **只當底色** | 3.87 ✗ |
| 公告 | `#FEF212` | **只當底色** | 1.17 ✗ |

🔴 **紅與黃當文字色都不達標，這是它們的用法限制不是缺陷。**

- 紅底**配黑字**：5.42 ✓（⚠ 紅底白字只有 3.87，直覺會想配白字但不行）
- 黃底**配黑字**：17.92 ✓（黃底白字 1.17，完全不可讀）
- 真要紅色文字 → 用 `--color-red-text` `#D40D0A`（白底 5.44 ✓，**這是本 bundle 補的值，原站沒有**）

⚠ 次要文字 `#676767` 放在 `#F0F0F0` 區塊底上是 **4.96** —— 仍過 AA，但別再往更深的底放。

### 沒有深色模式

`probe-theme` 實測 `dualTheme: false`：
`prefersColorScheme`、`attrs`、`classes`、`storageKeys` **全空**。

**原站沒有，本 bundle 也不補。**
理由：三個分類色是 100% 飽和平塗，搬到深底要全部重新校色
（黃會刺眼、紅會浮起），那等於重新設計一套配色，不再是還原 Yale。
其他 bundle（如 `foundry-grid`）補深色是因為它們無彩，翻明度不破壞語意，這裡會。

要深色請改用 `brutalist-raw` 或 `umbra-ladder`。

### 字體

原站兩個 web font **都不內嵌**，因為都是授權字型：

- `Univers` — Linotype/Monotype 商業字型（標題與 UI）
- `Yale New` — Matthew Carter 為耶魯委製的機構專用字型（內文）

改用系統字堆疊逼近：`Helvetica Neue / Arial` 對 Univers（同為瑞士新式無襯線，直接同源），
`Georgia` 對 Yale New（x 高度與對比最接近）。

> ⚠ **不要用 Inter／Roboto 代替 Univers。**
> 它們字腔閉、末端斜切，會讓整體從「瑞士公文」變成「現代 SaaS」。

`.no-webfonts` 標記使 `verify-fonts.mjs` 不會補下載字型 ——
前例：`foundry-grid` 曾被自動補進 112 個 Inter woff2（4.4MB）並改寫堆疊。

### 排版階層 — 🔴 反直覺的地方

`probe-pages` 五頁實測：

```
h1  18px   ← 與內文同大
h2  18px
h3  24px   ← 比 h1／h2 大
h4  18px
```

**這不是資料錯誤。** 原站的邏輯是：

| | 字體 | 大小 | 處理 | 角色 |
|---|---|---|---|---|
| h1 / h2 / h4 | Yale New 襯線 | 18px | 全大寫 + **0.15em 字距** | 欄位標籤 |
| h3 | Univers 無襯線 | 24px | 全大寫 + 0.02em | 條目標題（要能掃讀） |

capture 也對得上：`h2` 是 `"Yale New", serif` + `letterSpacing 2.7px`
（2.7 ÷ 18 = 0.15em ✓），`h3` 是 `Univers, sans-serif` 24px。

> 🔴 **所以「標題越上層越大」在這套系統裡不成立。**
> 照搬 h1>h2>h3 遞減，會做出一個很像但完全沒有公佈欄感的東西。

**字重全部 400。** capture 實測所有排版元素（h2/h3/p/a/li/button/body）
的 `fontWeight` 一律 400 —— 整站沒有粗體標題。
層級靠三件事：**大寫、字距、襯線／無襯線的切換**。
⚠ 把標題加粗看起來會「比較有層次」，但那會讓它退回成一般網站。

### 根字級隨視窗放大

```
body, html { font-size: 18px; line-height: 24px; }   ← 預設
@media (min-width: 1536px) { 21px / 28px }
@media (min-width: 1920px) { 24px / 32px }
@media (min-width: 2400px) { 27px / 36px }
```

全站尺寸都是 `rem`，根字級一動整個版面等比長大。

⚠ 這與一般 RWD 相反：多數網站在**小**螢幕縮字，這裡在小螢幕維持 18px 不動，
改在**大**螢幕放大。理由是資訊密集的版面在 24 吋螢幕上 18px 太小，
但手機上 18px 已經舒服。

> 🔴 **`probe-responsive` 沒有量到這三個斷點** ——
> 它取樣 390／768／1440，而第一個斷點在 1536px，**全部落在取樣範圍外**。
> 這條規則是從原站 CSS 直接讀出來的，不是量出來的。
> probe 回報的唯一有效斷點是 768（容器佔比 96%→63%、欄數 2→1）。

### 間距 — 處理掉 draft 的 warning

`extract.mjs` 報「間距基數 5px，信心 0.28，尺標可能不規則」。
**現象對，原因推錯了。**

實測尺標 `4.5 / 5.4 / 9 / 13.5 / 14.994 / 18 / 23.994 / 31.984 / 120.006`
看起來雜亂，除以根字級 18px 後全部歸位：

```
4.5    = 0.25rem   ← 原站 --spacing
9      = 0.5rem
13.5   = 0.75rem     （實測 22 次，最高頻）
14.994 = 0.833rem  ← 原站 --spacing-gutter 🔴 版面骨幹
18     = 1rem
23.994 = 1.333rem  ← --spacing-leading
31.984 = 1.777rem
120.006= 6.667rem
```

**基數是 0.25rem 不是 5px**，那些小數是 rem→px 的浮點誤差。
🔴 `extract.mjs` 用 px 找最大公因數，遇到 rem-based 系統必然失準 —— 已回報 KNOWN-ISSUES。

`--gutter: 0.833rem` 是骨幹：所有卡片、通知列、日曆格、導覽項目的左右內距都是它。

### 圓角與陰影

```
radii:   0px × 603，18px × 1
shadows: []           ← 零筆
borders: []           ← 空陣列
```

那唯一的 18px 是 **swiper 輪播套件的內建樣式**，不是 Yale 的選擇。

> **603 個 0 不會被 1 個例外推翻**（G-7 的反向：單一樣本不能做全稱推論，
> 單一例外也不能推翻多數）。

⚠ **不要下意識幫卡片加框。** 原站 `colors.borders` 是空的 ——
區塊靠 `#F0F0F0` 色塊區分，就這樣。框線只用在表格與輸入框。

---

## 元件

**刻意很少。** `probe-interactive` 實測 `found: []`，
note 寫「全頁掃描找不到任何互動觸發器」——
原站的互動只有連結、日曆換月、輪播左右鍵，**沒有任何「點開後出現新 UI」的東西**。

> 這是有效結果不是失敗（G-9）。所以本 bundle **不提供 Dropdown／Accordion**，
> `Dialogue` 只為元件表完整而存在 ——
> 🔴 用它之前先想想需不需要，這套系統的主張是「所有內容都攤在頁面上」。

| 元件 | 說明 |
|---|---|
| `Link` | 藍色 + 底線。不提供「拿掉底線」的選項 |
| `Button` | 灰色平塗方塊，`default` / `primary` |
| `Tag` | `notice`（黃）/ `urgent`（紅）/ `link`（藍）|
| `Card` | `default` / `strong` / `notice` / `urgent` |
| `BulletinList` | 條目列表，這個站的主要內容形態 |
| `Figure` | 圖 + 圖說 |
| `Field` | 標籤 + 輸入框 |
| **`Marquee`** | 🔴 招牌元件，見下 |

### 按鈕樣本只有 2 個 —— 已查證

capture 只抽到 2 個按鈕，**兩個都來自通知橫幅** —— 依 G-7 這種樣本不可直接採信。

查原站 CSS 後確認：

```css
.calendar-control-button { background-color: var(--color-gray-light); … }
```

**日曆控制鈕與通知鈕的樣式完全一致**（`#F0F0F0` 平塗、0 圓角、無邊框、無陰影、hover 換色）。
兩個獨立部位得到同一組值 → 這是全站按鈕語彙，不是通知列特例。

而且 `page.html` 沒有任何帶連字號的自訂標籤（不是 Web Components），
`thirdPartyExcluded` 是空陣列（無第三方污染）。

**結論：樣本少是因為這個站真的很少按鈕**（資訊型網站，互動集中在連結），不是抓不到。

### 🔴 Marquee — 招牌元件

原站 `@keyframes marquee` 實測：

```css
0%   { transform: translate(0) }
100% { transform: translate(-50%) }
```

`-50%` 而不是 `-100%`：**內容要複製一份接在後面**，捲到一半剛好接回原點，無縫循環。
（寫成 `-100%` 會出現空白斷點，這是很常見的錯。）

⚠ 可及性：
- 複製的那份加 `aria-hidden="true"`，否則螢幕閱讀器念兩次
- `prefers-reduced-motion` 下**完全停住**並改為可捲動，文字仍完整可讀
- 🔴 **重要資訊不要只放在跑馬燈裡** —— 停住後只看得到前半段

---

## 動作

```
×44  color, background-color, border-color… | 0.25s | cubic-bezier(.4,0,.2,1)
少數 opacity 0.6s ease
```

🔴 **只有顏色會動，版面不會動。**
沒有位移、沒有縮放、沒有捲動觸發的淡入。hover 就是換個顏色，0.25s，結束。

⚠ 原站 `--default-transition-duration: .15s` 有定義，但**實際生效的是 .25s**
（Tailwind `transition-colors` 的預設）。兩個數字都在 CSS 裡，別抄錯那個。

---

## 用法

```html
<link rel="stylesheet" href="bundles/campus-bulletin/styles.css">
<link rel="stylesheet" href="bundles/campus-bulletin/components/components.css">
<script src="bundles/campus-bulletin/components/components.bundle.js"></script>
```

```js
const CB = window.CampusBulletin;
el.innerHTML = CB.BulletinList({ items: [
  { title: 'Open Studios', meta: 'Sculpture Building・11/14 18:00', href: '/events/1' }
]});
```

範例：`examples/home.html`（首頁版面）、`examples/ui-kit.html`（元件總覽）

---

## Do's and Don'ts

**✓ Do**

- 用 `#F0F0F0` 色塊分區，不要加框線
- 標題保持字重 400，靠大寫與 0.15em 字距建立層級
- 黃底黑字、紅底黑字
- 條目標題（h3）用無襯線，欄位標籤（h1/h2/h4）用襯線
- 卡片 padding 保持上 0.75rem／下 0.3rem 的不對稱
- 焦點框用 `currentColor`（原站做法，在任何底色上都自動正確）

**✗ Don't**

- ✗ 加圓角、加陰影、加漸層（原站三者皆為 0）
- ✗ 把標題加粗
- ✗ 讓 h1 比 h3 大
- ✗ 紅底配白字（3.87，未達 AA）
- ✗ 紅／黃／藍同時出現在一個元件上 —— 它們是互斥的分類標記
- ✗ 用 Inter／Roboto 代替 Univers
- ✗ 補深色模式
- ✗ 為了湊數而發明 Modal／Dropdown

---

## 驗證紀錄

- `verify.mjs` — 見 `systems/yale-art/report.md`
- `check-bundles.mjs` / `verify-fonts.mjs` / `audit-render.mjs` — 見交接檔
- ⚠ 那些只驗**內部一致性**，不驗來源正確性（G-7）。
  來源查證的部分寫在上面各段的「實測」與「已查證」註記裡。
