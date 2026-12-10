# Contrast Yield

> **顏色是借來的，不是自己的。**

拆解自 **[designsystem.digital.gov](https://api.example.com/)**（USWDS，
美國政府網頁設計系統），擷取於 2026-09-29。
風格分類 `preference-adaptive` —— **新增的第 25 類**，這是第 1 份（1/2）。

---

## 主張

`forced-colors: active` 一開，作者設的每一個顏色都會被作業系統的色盤接管。
不是變暗、不是套濾鏡 —— 是**整組換掉，而且不會有任何錯誤訊息**。

實測原站（`node scripts/_cy-live-2026-09-29.mjs`，CDP 強制模擬）：
**19 個取樣欄位裡 16 個被換掉。**

| 欄位 | 一般 | forced-colors |
|---|---|---|
| `body` 底色 | `#FCFCFC` | 純黑 |
| `body` 文字 | `#333333` | 純白 |
| 主按鈕底 | `#2672DE` | 純黑 |
| 連結文字 | 白 | 黃（`LinkText`） |
| banner 邊框 | `#010101` | 純白 |

所以這一份的每一條規則都要能回答一個問題：

> **「當我的顏色被拿走時，這個意思還在嗎？」**

答案不在顏色裡，在系統色盤拿不走的四種通道 —— **形狀、粗細、位置、文字**。

### 🔴 這不是「高對比版的配色」

在 `forced-colors` 下瀏覽器**已經**把顏色換掉了，
我們再指定一組顏色是沒有用的（會被一起換掉）。
該做的是相反的事：**把靠顏色表達的意思，搬到別的通道上。**

具體做法（每一項都由 `_cy-verify.mjs` 實測驗過）：

| 元件 | 一般模式靠什麼區分 | forced-colors 下改靠什麼 |
|---|---|---|
| Alert 四角色 | 底色 + 旗標色 | **圖示字形**（`i` `✓` `!` `✕`）+ error 旗標厚一階 + 字重 |
| Tag 四角色 | 底色 + 文字色 | **邊框線型**（solid / double / dashed / dotted） |
| 按鈕實心 vs 外框 | 實心底 vs inset 陰影 | **邊框線型**（solid vs dashed） |
| 按鈕停用態 | 顏色較淡 | **`GrayText`**（系統色盤唯一保證「弱但看得到」的值） |
| 深色帶 | 深底色 | **邊框**（一般模式與底色同色＝隱形，高對比下變 `CanvasText`） |
| 表格斑馬紋 | 交替底色 | **每列下邊框**，表頭邊框厚一階 |
| 連結 | 藍色 | **底線**（不提供 `text-decoration: none` 變體） |
| 卡片次要文字 | 較淡的灰 | **小一階字級** |

---

## 🔴 兩個一般模式完全看不出來的坑

### 一、用 `box-shadow` 做焦點環

`box-shadow` 在 `forced-colors` 下**會被整個移除**（規格要求，
因為陰影屬於裝飾性顏色）。用它做焦點環的設計，在高對比模式下
**會完全沒有焦點指示** —— 而那是鍵盤使用者唯一的定位訊號。

`outline` 則會被換成系統色並保留。所以這一份的焦點環一律是 outline。

實測（`_cy-verify.mjs` 第 ⑥ 組）：
一般模式 `solid 4px`，forced-colors 下 `5px`（加粗，因為系統色盤裡
`Highlight` 與 `CanvasText` 可能很接近，粗細是那時唯一穩定的差異）。

### 二、JS 設行內顏色

`forced-colors` 只接管 **CSS 決定的**顏色。
JS 用 `element.style.background` 設的顏色**不會**被換 ——
於是高對比模式下出現一塊完全不隨系統色變化的區域，
**而且不報錯，在正常模式下也看不出來**。

所以 `components.bundle.js` 有一條紅線：任何函式都不得設定顏色。
`assertNoInlineColor()` 實際掃描 DOM 並 **throw**（不是 `console.warn` ——
警告會被忽略，而這個錯誤的症狀在正常模式下完全看不出來）。

---

## 原站最值得抄的一招：`mask-image` + `background: buttontext`

原站有 **36 處 `mask-image`**，全部是為了同一件事：
**讓圖示在 forced-colors 下不消失。**

```css
/* ❌ 背景圖在 forced-colors 下不會被換色
      → 深色圖示畫在被換成黑的底上 → 圖示消失 */
.usa-accordion__button::before {
  background-image: url("../img/usa-icons/add.svg");
}

/* ✅ mask 把圖形當成「形狀」，顏色來自 background
      → 圖形跟著系統色走 */
@supports ((-webkit-mask: url()) or (mask: url())) {
  .usa-accordion__button::before {
    background: buttontext;
    mask-image: url("../img/usa-icons/add.svg");
    mask-position: center;
    mask-repeat: no-repeat;
  }
}
```

本 bundle 的圖示用純 CSS 的 `::before` 文字符號畫（不依賴 SVG 檔），
達到同樣效果且零資產依賴 —— 但**做法的來源是原站這一招**。

---

## 為什麼是這個站

### 配額表剩三格，但三格都不是「還沒找」

`status.mjs --quota` 當日顯示三個 `(1/2)`：

| 配額格 | 處理 |
|---|---|
| `anchored-overlay` | 2026-09-23 實測 44 站判定「找不到誠實的第 2 份」（G-124），09-25 / 09-27 / 09-28 三度維持 → **本次第五次維持，不推翻** |
| `form-stateful` | 2026-09-28 實測 8 個 classless CSS 框架，最接近的 picocss 用作者手設的 `aria-invalid` 屬性控狀態 —— **那等於把 class 換成屬性，正是該分類定義明文排除的做法**。已在 BACKLOG |
| `vertical-writing` | 2026-09-28 實測 30 個日文站，只有 iwanami 真的渲染直排（已收為 `tategaki-column`）。直排只出現在閱讀器內頁，而那些多半擋抓取 |

**與其湊一份來源污染／定義不符的第 2 份，不如誠實留缺口** ——
那正是 `carbon-enterprise` 的形狀：數字全對，來源全錯（G-7）。

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

兩批共 **9 大類 / 41 個能力**，46 bundle + 59 capture，兩支腳本都可重跑：

```bash
bash scripts/_gap-2026-09-29.sh    # 計算色彩 / 紙張版面 / 具型別變數 / 非矩形版面 / CSS 輪播
bash scripts/_gap2-2026-09-29.sh   # 微排版 / subgrid / 使用者偏好 / 容器查詢 / 動態範圍
```

第一批的五類**全部不是真空缺**：

| 軸 | bundles | 判定 |
|---|---|---|
| 計算色彩 | `color-mix` 72 / `oklch` 109 | 已飽和 |
| 紙張版面 | `@page` 2 / `widows` 4 | `latex-manuscript` 與 `typeset-flow` 已涵蓋 |
| 具型別變數 | `@property` 5 | 已有 |
| 非矩形版面 | `shape-outside` **0** | 🔴 **但 captures 的 40 處裡 35 處是 `all: unset` 的展開**（G-20 同型），真值只有 5 處 polygon，分佈在 3 站而其中 2 站已收錄 → 來源太薄 |
| CSS 輪播 | `::scroll-marker` **0** | 🔴 captures 的 5 處全是 **nerdy.dev 文件裡的 `<code>` 文字**，不是樣式，且該站已收錄 |

第二批找到真空缺：

| 能力 | bundles | captures | 判定 |
|---|---|---|---|
| `prefers-reduced-motion` | **121** | 670 | 全庫都有 → **證明尺沒壞** |
| `prefers-contrast` | **0** | 84 | 🔴 真空缺 |
| `prefers-reduced-data` | **0** | 26 | 🔴 真空缺 |
| `forced-colors` | 2 | 178 | ⚠ 那 2 份是我自己在 `verdant-form` / `tategaki-column` 附帶補的，不是主張 |
| 系統色關鍵字 | 4 | 36 | 同上 |

🔴 **`prefers-reduced-motion` 的 121 處是關鍵的對照組**：
它證明「偏好查詢」這件事全庫都在做，缺的不是能力而是**把顏色也交出去**那一步。

### 選站：30 站實測，前兩名有一名要排除

```bash
node scripts/_cand-pref-scan-2026-09-29.mjs   # 30 站，已過濾 all:unset
node scripts/_cy-live-2026-09-29.mjs          # 開真瀏覽器量 computed（G-27）
```

| 站 | forced-colors | 系統色 | 結論 |
|---|---|---|---|
| **designsystem.digital.gov** | **103** | 107 | ✅ 選這個 |
| carbondesignsystem.com | 70 | 156 | 🔴 **排除** —— 就是 `ibm`，已收為 `carbon-enterprise`，且是 G-7 事故現場 |
| spectrum.adobe.com | 8 | 83 | 數量差一個級距 |
| web.dev | 14 | 7 | 同上 |
| tetralogical.com | 0 | 6 | 唯一有 `prefers-contrast`（4 次）但整體太薄 |

也量過但全 0 的（擇要）：`sarasoueidan` / `a11yproject` / `MDN` / `polaris.shopify` /
`W3C APG` / `inclusive-components` / `smashingmagazine` / `css-tricks` / `scottohara` /
`hidde.blog` / `tpgi` / `m3.material.io` / `design.va.gov` / `deque` / `cauldron` /
`ericwbailey` / `matuzo`。

🔴 **直覺上最該有的無障礙專家部落格幾乎全是 0** ——
他們寫文章講這件事，但自己的網站沒有實作。
`forced-colors` 的實作集中在**政府與企業的設計系統**，
因為那是法規要求（Section 508 / EN 301 549）而不是自發選擇。

---

## 資料健康

| 項目 | 值 |
|---|---|
| `sampleHealth` | 按鈕 5 / 卡片 6 / warnings **0** |
| 卡片陰影 | 6/6 **有**（`shadow-1`，第一方五階尺標，套在圖片縮圖）—— 🔴 我初版寫成「全部 none」，已更正，見下方「關於陰影」 |
| 第三方污染（mkto / geo- / onetrust / truste / intercom…） | **0 命中** |
| CSS 來源 | 1251KB，**單一第一方檔** `/assets/css/styles.css` |
| 外部腳本 | 僅 `dap.digitalgov.gov`（政府分析）與 GTM —— **不影響樣式** |
| 畫面遮罩 / modal / 聊天機器人 | **0**（`viewport.png` 目視確認 + HTML 掃描 0 命中） |
| `dualTheme` | `false` —— 🔴 **且有實際驗證**，非採信探針（見下） |
| 間距基數 | **4px**，`baseConfidence: 1`（樣本 8） |
| 互動元件探測 | 已探測，0 個真元件（唯一候選被 `looksReal: false` 正確拒絕，已寫檔，G-9） |
| 內頁探測 | 5 頁 |

### 🔴 `dualTheme: false` 這次是驗過的，不是採信的

KNOWN-ISSUES 2026-09-25 有一條 OPEN：`probe-theme.mjs` 對
「無切換器的 OS 驅動雙主題」會報假陰性（chriscoyier 那次）。

所以這次**沒有採信探針**，而是用 `Emulation.setEmulatedMedia`
強制 `prefers-color-scheme` 兩輪各渲染一次：

```
prefers light vs prefers dark：0/19 個欄位不同
```

**19 個欄位一個都沒變 → 真的單一主題。**
（對照 chriscoyier 那次是 10 個欄位裡 5 個不同。）

---

## 不照抄原站的四處（全部是修正，逐條列出）

### ① `html { font-size: 106.25% }` 不照抄

USWDS 用 17px 基準。照抄會讓使用者把 token 搬進自己專案時
`1rem` 突然變成 17px 而不是 16px。
→ `tokens/scale.css` 的字級一律存**換算後的 px**，並註明原站寫的是幾 rem。

### ② h1 字重 200 只用在英雄區

實測原站首頁 h1 是 `font-weight: 200`。但細字重在 `forced-colors` 下
**會被系統字重接管而失去「這是大標」的訊號**。
→ 收成 `--cy-weight-hero` 只用於 `.cy-hero__title`，
且該 class 在 `forced-colors` 與 `prefers-contrast: more` 下改回 700。

### ③ 漢堡選單不做

原站 1024px 以下把 nav 整個 `display: none` 交給 JS 開關。
**隱藏一個沒有替代入口的導覽在任何偏好模式下都是壞的**
（JS 失敗 / 減少動態 / 高對比都可能讓開關不明顯）。
→ 改成小螢幕直排顯示。

### ④ h3 不用實測的 14.08px

實測原站 h3 是 14.08px，**比 p（16px）還小** ——
那是首頁卡片標題的特例，不是通用階梯。
→ 用 20px，並在 `scale.css` 註明差異（不假裝 14.08 是階梯的一階）。

---

## 🔴 兩件事是原站沒有、本份加的（不可講成實測值）

| 加的東西 | 原站實測 | 依據 |
|---|---|---|
| `prefers-contrast: more / less` | CSS **0 處**，實測 19 欄位 **0 個改變** | **推導**：原站已證明「把顏色的決定權讓給使用者」這個立場，`forced-colors` 是極端版（全部讓出），`prefers-contrast` 是中間版 |
| `prefers-reduced-data` | **0 處**（全庫 captures 26 處全在 nerdy.dev） | **漸進增強**，不是識別度 |

⚠ `prefers-reduced-data` 的支援度是所有偏好查詢裡最差的（Chrome 需開旗標），
所以**沒有任何驗證項目宣稱它「生效」**。

> 🔴 這是 `tategaki-column` 犯過的錯的直接修正：
> 那次我把 `hanging-punctuation` 當成生效的特徵並讓驗證器去驗它，
> 但 Chrome 根本不支援 —— **那是沒查支援度就宣告成立**。
> 這次 `components.bundle.js` 的 `querySupported()` 用
> 「`q` 與 `not q` 同時為 false ⇒ 不支援」這個不靠版本號的判準，
> 並在 UI Kit 上把「不支援」與「沒有偏好」分開顯示。

---

## 關於陰影 —— 🔴 我第一版寫錯了

初版我寫「實測原站卡片 6 個樣本 `boxShadow` 全部 `none`」。
**那句話是錯的，而且我沒查 `draft.json` 就寫了。**

實際上 6 個卡片樣本**每一個都有** `rgba(0,0,0,0.1) 0 1px 4px`。
逐一回原站 CSS 查證後，那是 USWDS 的**第一方五階陰影尺標**：

| utility | 實測值 |
|---|---|
| `.shadow-1` | `rgba(0,0,0,.1) 0 1px 0.25rem` |
| `.shadow-2` | `rgba(0,0,0,.1) 0 0.25rem 0.5rem` |
| `.shadow-3` | `rgba(0,0,0,.1) 0 0.5rem 1rem` |
| `.shadow-4` | `rgba(0,0,0,.1) 0 0.75rem 1.5rem` |
| `.shadow-5` | `rgba(0,0,0,.1) 0 1rem 2rem` |

🔴 而套用對象是 `.showcase img` / `.preview img` ——
**政府網站的截圖縮圖**，不是內容卡片。
語意是「這是一張圖、它有厚度」，跟 `tategaki-column` 的書影同型，
不是通用的 elevation 系統。

⚠ 這是 G-8 的「A 是錯的 ≠ A 的值是錯的」，但這次我站在反面：
「這一份的內容卡片不用陰影」為真（那是設計選擇），
「原站沒有陰影」為**假**。

### 🔴 但查證過程發現一件更有價值的事

```bash
grep -c 'forced-colors[^}]*shadow' captures/contrast-yield/styles.css   # → 0
```

**原站對陰影完全沒有做 `forced-colors` 後備。**
那五階在高對比模式下會全部靜默消失，而 USWDS 沒有準備任何替代。

→ 這才是本 bundle 的卡片改用**邊框**承載界線的真正理由：
不是因為原站沒陰影，而是**陰影撐不過那個模式**。

所以 `tokens/scale.css` 收了那五階（忠實記錄原站），
但 `.cy-card` 用邊框 —— 兩者不衝突，陰影給圖片，邊框給結構。

### 按鈕的 inset 陰影是另一回事

按鈕外框用 `inset` 陰影（`rgb(0,94,162) 0 0 0 2px inset`）——
那是**用來畫框的**，不是製造浮起感。

🔴 原站為什麼用 inset shadow 而不是 border：
border 會撐大盒子，inset shadow 不會，所以實心與外框變體尺寸完全一致。

🔴 但它在 `forced-colors` 下同樣會被整個移除。
→ 本 bundle 兩個都給：一般模式用陰影保尺寸，
高對比模式改用 border **並同步扣掉 padding**。
實測尺寸 `96×43` vs `96×43`，兩種模式完全一致。

---

## 驗證

| 腳本 | 項數 | 判準 |
|---|---|---|
| `scripts/_cy-contrast.mjs` | **34** | 每個對比數字**實算**，不接受註解裡的數字 |
| `scripts/_cy-negative-control.sh` | **8** | 植入 7 個真的會犯的配色 bug，全部必須變紅 |
| `scripts/_cy-verify.mjs` | **41** | 🔴 **開真瀏覽器 × 5 種偏好模式 × 3 個頁面量 computed** |
| `scripts/_cy-verify-negative.sh` | **8** | 植入 7 個「一般模式看不出來」的 bug，全部必須變紅 |

```bash
node scripts/_cy-contrast.mjs          # 34/34
bash scripts/_cy-negative-control.sh   # 8/8
node scripts/_cy-verify.mjs            # 41/41
bash scripts/_cy-verify-negative.sh    # 8/8
```

### 🔴 為什麼要自己寫四支

`verify.mjs` / `audit-render.mjs` / `check-bundles.mjs` / `verify-fonts.mjs`
驗的都是「bundle 有沒有自相矛盾」。**沒有任何一關會去問**：

- 我在註解裡寫的對比數字是不是真的（G-7 —— `tategaki-column` 那次我編了三個）
- `forced-colors` 下那四個 alert 還分不分得出來
- 焦點環在高對比模式下還在不在

而這些**在一般模式下全部看起來完全正常**。

### 負向控制抓到的 7 個 bug（都是真的會犯的）

| # | 植入 | 一般模式 | 高對比模式 |
|---|---|---|---|
| ① | success 與 warning 用同一個圖示 | 看不出來（顏色還在） | 兩個角色完全無法區分 |
| ② | 焦點環改用 `box-shadow` | 看起來一樣 | **完全沒有焦點指示** |
| ③ | 連結拿掉底線 | 看起來更乾淨 | 連結與內文無法區分 |
| ④ | `forced-colors` 下不補 border | 沒差 | 外框按鈕整個消失 |
| ⑤ | 補了 border 但沒扣 padding | 沒差 | 版面位移 4px |
| ⑥ | 標籤不換線型 | 沒差 | 四個標籤變成一樣 |
| ⑦ | `less` 模式把文字變灰 | — | **降對比做成了變難讀** |

### ⚠ 做負向控制時自己踩到的兩個坑

**一、植入無效卻差點以為是驗證器失職。**
第一版我把 success 的圖示 `✓` 改成 `•`，預期四個圖示撞成一樣 ——
但基底 `.cy-alert::before` 本來就是 `•`，改完仍是 `{i, •, !, ✕}` 四種。
驗證器報綠是**對的**，是我的植入沒有製造出碰撞。
→ 改成撞 `warning` 的 `!` 才真的碰撞。
🔴 **植入前要先確認植入真的會造成我預期的那個狀態。**

**二、寫了一條永遠為真的空斷言。**
初版第 ⑨ 組有一項是 `K.less.bodyColor !== null` ——
那**在任何情況下都綠**，包括我真的把文字改成灰色的時候。
發現後改成實算對比（`less` 模式文字對紙面必須仍達 AA 4.5:1），
才抓得到植入 ⑦。
🔴 **「不會失敗的斷言」與「通過的斷言」在報表上長得一模一樣。**

---

## 檔案

```
bundles/contrast-yield/
├─ styles.css                    基底 + 這一份「不做」的事
├─ tokens/
│  ├─ colors.css                 🔴 核心：三種模式的色彩 token
│  ├─ scale.css                  間距 4px 基數 / 字級 / 邊框寬度（語意載體）
│  └─ fonts.css                  Public Sans + Merriweather（已內嵌 646KB）
├─ components/
│  ├─ layout.css                 版面 / 深色帶 / 焦點環 / 表格
│  ├─ components.css             按鈕 / Alert / Tag / Card / 表單 / 偏好面板
│  └─ components.bundle.js       偏好偵測 + aria 角色 + 🔴 行內顏色紅線自檢
├─ examples/
│  ├─ ui-kit.html                全元件 + 即時偏好狀態面板
│  ├─ article.html               長文排版
│  └─ dashboard.html             表單錯誤態 / 案件狀態表
└─ assets/
   ├─ fonts/                     16 檔 woff2
   └─ preview-*.png              三張預覽圖
```

## 怎麼親眼看到差別

1. **DevTools**：Rendering 面板 → `Emulate CSS media feature forced-colors`
2. **macOS**：系統設定 → 輔助使用 → 顯示器 → 增加對比
3. **Windows**：設定 → 協助工具 → 對比佈景主題

開 `examples/ui-kit.html`，切換前後對照最上方的「此刻生效的偏好」面板 ——
它會直接告訴你哪一個查詢正在生效、哪一個瀏覽器不支援。
