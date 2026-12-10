---
version: alpha
name: Contrast Yield
themeReinterpretation: false
description: '顏色是借來的不是自己的 —— forced-colors: active 一開，作者設的每一個顏色都會被作業系統的色盤接管，不是變暗不是套濾鏡，是整組換掉而且不會有任何錯誤訊息。實測原站（node scripts/_cy-live-2026-09-29.mjs，CDP 強制模擬）19 個取樣欄位裡 16 個被換掉：body 底 #FCFCFC 變純黑、body 文字 #333333 變純白、主按鈕底 #2672DE 變純黑、連結白色變 LinkText 黃、banner 邊框 #010101 變純白。所以這一份的每一條規則都要能回答「當我的顏色被拿走時這個意思還在嗎」，而答案不在顏色裡，在系統色盤拿不走的四種通道：形狀、粗細、位置、文字。🔴 這不是高對比版的配色 —— 在該模式下瀏覽器已經把顏色換掉了，再指定一組顏色是沒有用的（會被一起換掉），該做的是相反的事：把靠顏色表達的意思搬到別的通道上。具體做法八項全部由 _cy-verify.mjs 開真瀏覽器實測驗過：Alert 四角色改靠圖示字形（i ✓ ! ✕）加 error 旗標厚一階加字重、Tag 四角色改靠邊框線型（solid double dashed dotted）、按鈕實心與外框改靠線型（solid vs dashed）、停用態用 GrayText（系統色盤唯一保證「弱但看得到」的值，原站 graytext 用了 48 次是所有系統色關鍵字裡最多的，因為停用原本靠顏色比較淡表達而淡是相對的，色盤一換就完全沒了）、深色帶用邊框（一般模式與底色同色＝隱形，高對比下變 CanvasText＝看得見）、表格斑馬紋改靠每列下邊框、連結靠底線（所以不提供 text-decoration: none 變體）、卡片次要文字改靠小一階字級。🔴 兩個一般模式完全看不出來的坑：①焦點環用 box-shadow 在 forced-colors 下會被整個移除（規格要求，陰影屬裝飾性顏色），高對比模式下會完全沒有焦點指示而那是鍵盤使用者唯一的定位訊號，outline 則會被換成系統色並保留，實測一般模式 solid 4px 高對比 5px；②JS 設行內顏色不會被 forced-colors 接管，於是高對比下出現一塊完全不隨系統色變化的區域而且不報錯，所以 components.bundle.js 的紅線是任何函式都不得設定顏色，assertNoInlineColor() 實際掃描 DOM 並 throw 不是 warn（警告會被忽略而這個錯誤在正常模式下看不出來）。原站最值得抄的一招是 mask-image 加 background: buttontext（36 處），因為背景圖在 forced-colors 下不會被換色，深色圖示畫在被換成黑的底上就消失了，mask 把圖形當成形狀讓顏色跟著系統色走。選站：25 類中三格缺 1 但三格都不是還沒找（anchored-overlay 09-23 實測 44 站判定找不到誠實的第 2 份並三度維持、form-stateful 的 picocss 用作者手設 aria-invalid 屬性控狀態等於把 class 換成屬性、vertical-writing 30 個日文站只有 iwanami 真的渲染），依 G-19/G-25 改問缺席維度，兩批共 9 大類 41 個能力（bash scripts/_gap-2026-09-29.sh 與 _gap2-2026-09-29.sh）；第一批五軸全部不是真空缺 —— shape-outside 的 capture 40 處裡 35 處是 all: unset 的展開（G-20 同型），::scroll-marker 的 5 處全是 nerdy.dev 文件裡的 <code> 文字而非樣式；第二批找到真空缺 prefers-contrast 0/84 與 prefers-reduced-data 0/26，而 prefers-reduced-motion 的 121 份是關鍵對照組證明尺沒壞、缺的不是能力而是把顏色也交出去那一步。🔴 G-20 教訓：實測 30 站，直覺上最該有的無障礙專家部落格（sarasoueidan a11yproject scottohara matuzo ericwbailey deque MDN css-tricks smashingmagazine）forced-colors 全部是 0，他們寫文章講這件事但自己的站沒實作，實作集中在政府與企業設計系統因為那是法規要求（Section 508 / EN 301 549）不是自發選擇；第 2 名 carbondesignsystem（forced-colors 70 系統色 156）排除因為那就是已收錄的 ibm 而且是 G-7 來源污染事故的現場。🔴 dualTheme: false 這次是驗過的不是採信的 —— KNOWN-ISSUES 2026-09-25 有一條 probe-theme 對無切換器的 OS 驅動雙主題會報假陰性（chriscoyier），所以用 Emulation.setEmulatedMedia 強制 prefers-color-scheme 兩輪各渲染一次，19 個欄位 0 個不同（對照 chriscoyier 那次是 10 個裡 5 個不同）。不照抄原站的四處都是修正並逐條列在 README：html font-size 106.25% 不照抄因為那會讓使用者搬 token 時 1rem 變 17px；h1 字重 200 只用在英雄區且在 forced-colors 與 prefers-contrast: more 下改回 700，因為細字重會被系統字重接管而失去「這是大標」的訊號；漢堡選單不做因為隱藏一個沒有替代入口的導覽在任何偏好模式下都是壞的；h3 不用實測的 14.08px 因為那比 p 的 16px 還小，是首頁卡片標題的特例不是通用階梯。🔴 兩件事是原站沒有而本份加的，不可講成實測值：prefers-contrast more/less 是推導（原站 CSS 0 處、實測 19 欄位 0 改變，但原站已證明「把顏色決定權讓給使用者」這個立場，forced-colors 是極端版 prefers-contrast 是中間版），prefers-reduced-data 是漸進增強不是識別度（支援度最差，Chrome 需開旗標），所以沒有任何驗證項目宣稱它生效 —— 這是 tategaki-column 把 hanging-punctuation 當成生效特徵那個錯的直接修正，這次用「q 與 not q 同時為 false 即不支援」這個不靠版本號的判準並在 UI Kit 把「不支援」與「沒有偏好」分開顯示。🔴 關於陰影我第一版寫錯了：初版寫「卡片 6 個樣本 boxShadow 全部 none」但實際 6 個全部有 rgba(0,0,0,0.1) 0 1px 4px，那是 USWDS 的第一方五階陰影尺標套在 .showcase img 與 .preview img（政府網站的截圖縮圖）不是內容卡片，語意是「這是一張圖它有厚度」跟 tategaki-column 的書影同型；而查證過程發現更有價值的事 —— 原站對陰影完全沒做 forced-colors 後備（grep -c 得 0），那五階在高對比下會全部靜默消失，這才是本 bundle 的卡片改用邊框承載界線的真正理由：不是因為原站沒陰影而是陰影撐不過那個模式。驗證四支共 91 項：_cy-contrast.mjs 34 項每個對比數字實算（G-7，tategaki 那次我在註解裡編了三個數字五支通用驗證器一支都沒抓到）、_cy-verify.mjs 41 項開真瀏覽器 ×5 種偏好模式 ×3 個頁面量 computed、兩支各配一個負向控制共植入 14 個真的會犯的 bug 證明有鑑別力。⚠ 做負向控制時自己踩到兩個坑並寫進 README：①第一版把 success 圖示 ✓ 改成 • 預期四個撞成一樣，但基底 ::before 本來就是 • 所以改完仍是四種，驗證器報綠是對的是我的植入沒製造出碰撞 —— 植入前要先確認植入真的會造成我預期的那個狀態；②初版第 ⑨ 組寫了 K.less.bodyColor !== null 那是永遠為真的空斷言，在任何情況下都綠包括我真的把文字改成灰色的時候，改成實算對比後才抓得到植入⑦ —— 「不會失敗的斷言」與「通過的斷言」在報表上長得一模一樣。'
colors:
  primary: "#005EA2"
  secondary: "#0050D8"
  tertiary: "#D83933"
  neutral: "#565C65"
  background: "#FCFCFC"
  text: "#1B1B1B"
  ink: "#1B1B1B"
  surface: "#FFFFFF"
  surfaceLift: "#F0F0F0"
  surfaceSink: "#E6E6E6"
  border: "#C9C9C9"
  borderStrong: "#5C5C5C"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#1B1B1B"
  muted: "#565C65"
  link: "#005EA2"
  visited: "#54278F"
  focus: "#2491FF"
  accent: "#005EA2"
  accentStrong: "#0050D8"
  accentHover: "#1A4480"
  accentActive: "#162E51"
  band: "#1B1B1B"
  bandAlt: "#252F3E"
  bandDeep: "#13171F"
  bandInk: "#FFFFFF"
  info: "#00BDE3"
  infoBg: "#E7F6F8"
  success: "#00A91C"
  successBg: "#ECF3EC"
  warning: "#FFBE2E"
  warningBg: "#FAF3D1"
  error: "#D83933"
  errorBg: "#F4E3DB"
  emergency: "#9C3D10"
  disabled: "#ADADAD"
typography:
  h1:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.3
  h2:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.2
  p:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  a:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 1.4
  button:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.2
  body:
    fontFamily: '"Public Sans", -apple-system, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: 0px
  base: 4px
  pill: 99rem
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 32px
  l: 40px
  xl: 48px
  2xl: 64px
components:
  button:
    backgroundColor: "{colors.accentStrong}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 12px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accentStrong}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 12px
    typography: "{typography.button}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accent}"
    rounded: "{rounded.base}"
    padding: 12px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 32px
  alert:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 8px
  tag:
    backgroundColor: "{colors.infoBg}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 2px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Contrast Yield

## Overview

拆解自 **[designsystem.digital.gov](https://api.example.com/)**（USWDS），
擷取於 2026-09-29。
風格分類 `preference-adaptive` —— **新增的第 25 類**，這是第 1 份（1/2）。

bundle 在 `bundles/contrast-yield/`，完整說明見該目錄的 `README.md`。

---

## 主張

> **顏色是借來的，不是自己的。**

`forced-colors: active` 一開，作者設的每一個顏色都會被作業系統的色盤接管 ——
不是變暗、不是套濾鏡，是**整組換掉，而且不會有任何錯誤訊息**。

實測（`node scripts/_cy-live-2026-09-29.mjs`）：
**19 個取樣欄位裡 16 個被換掉。**

所以每一條規則都要能回答：**「當我的顏色被拿走時，這個意思還在嗎？」**
答案在系統色盤拿不走的四種通道 —— **形狀、粗細、位置、文字**。

---

## 為什麼是這個站

### 配額表剩三格，但三格都不是「還沒找」

| 配額格 | 處理 |
|---|---|
| `anchored-overlay (1/2)` | 2026-09-23 實測 44 站判定「找不到誠實的第 2 份」（G-124），三度維持 → **本次第五次維持** |
| `form-stateful (1/2)` | 2026-09-28 實測 8 個 classless 框架，picocss 用作者手設的 `aria-invalid` 控狀態 ＝ 把 class 換成屬性，**定義明文排除** |
| `vertical-writing (1/2)` | 2026-09-28 實測 30 個日文站，只有 iwanami 真的渲染直排（已收） |

**與其湊一份來源污染／定義不符的第 2 份，不如誠實留缺口**（G-124 的形狀）。

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

```bash
bash scripts/_gap-2026-09-29.sh                  # 第一批 5 軸 / 20 個能力
bash scripts/_gap2-2026-09-29.sh                 # 第二批 5 軸 / 21 個能力
node scripts/_cand-pref-scan-2026-09-29.mjs      # 30 個候選站（已過濾 all:unset）
node scripts/_cy-live-2026-09-29.mjs             # 開真瀏覽器量 computed（G-27）
```

🔴 **第一批五軸全部不是真空缺**，而且兩個「看起來是 0」的都踩到 G-20：

| 軸 | 表面數字 | 真相 |
|---|---|---|
| 非矩形版面 | `shape-outside` bundles 0 / captures 40 | **35/40 是 `all: unset` 的展開**，真值只有 5 處 polygon，3 站裡 2 站已收錄 |
| CSS 輪播 | `::scroll-marker` bundles 0 / captures 5 | **5 處全是 nerdy.dev 文件裡的 `<code>` 文字**，不是樣式，且該站已收錄 |

第二批找到真空缺：

| 能力 | bundles | captures |
|---|---|---|
| `prefers-reduced-motion` | **121** | 670 |
| `prefers-contrast` | **0** | 84 |
| `prefers-reduced-data` | **0** | 26 |
| `forced-colors` | 2（皆我自己附帶補的） | 178 |

🔴 **121 那一列是關鍵的對照組** —— 它證明「偏好查詢」全庫都在做，
缺的不是能力，而是**把顏色也交出去**那一步。

### 選站：30 站，第 2 名要排除

| 站 | forced-colors | 系統色 | 結論 |
|---|---|---|---|
| **designsystem.digital.gov** | **103** | 107 | ✅ |
| carbondesignsystem.com | 70 | 156 | 🔴 **就是已收錄的 ibm**，且是 G-7 事故現場 |
| spectrum.adobe.com | 8 | 83 | 差一個級距 |
| tetralogical.com | 0 | 6 | 唯一有 `prefers-contrast` 但太薄 |

🔴 **直覺上最該有的無障礙專家部落格幾乎全是 0**
（`sarasoueidan` / `a11yproject` / `scottohara` / `matuzo` / `ericwbailey` / `deque`）——
他們寫文章講這件事，但自己的網站沒有實作。
實作集中在**政府與企業設計系統**，因為那是法規要求而非自發選擇。

---

## 資料健康

| 項目 | 值 |
|---|---|
| `sampleHealth` | 按鈕 5 / 卡片 6 / warnings **0** |
| 第三方污染 | **0 命中** |
| CSS 來源 | 1251KB，**單一第一方檔** |
| 遮罩 / modal / 聊天機器人 | **0** |
| `dualTheme` | `false` —— 🔴 **實際驗過**（強制 light/dark 兩輪，19 欄位 0 個不同） |
| 間距基數 | **4px**，`baseConfidence: 1` |
| 互動元件 | 已探測，0 個真元件（唯一候選被 `looksReal: false` 正確拒絕，已寫檔） |

### 🔴 `verify.mjs` 的最後一項紅燈是它自己的 bug，不是這份的

```
✗ 色彩「頁面文字色」ΔE=5.84：原 #000000 → 重現 #1B1B1B
```

**那個 `#000000` 畫面上不存在。** 原站 `body` 的 computed color 是
`rgba(0, 0, 0, 0.8)`，`extract.mjs` 的 `toHex()` 把 alpha 丟掉了。

| 值 | 對 `#FCFCFC` 對比 |
|---|---|
| `rgba(0,0,0,.8)` 合成後 = `#323232` | **12.50** ← 畫面上真正看到的 |
| `#000000`（`pageInk` 存的） | 20.47 ← 不存在 |
| `#1B1B1B`（本份採用） | 16.79 ← USWDS `gray-90`，`texts[]` 第一名（15 元素） |

🔴 **同一個 `draft.json` 裡 `bodyContrast: 12.5` 是對的**（那個欄位有 flatten）——
兩個欄位互相矛盾，矛盾本身就是尺壞掉的訊號。

已寫進 `KNOWN-ISSUES.md`（2026-09-29 OPEN）。
⚠ 影響範圍不只這份：任何 `body { color: rgba(...) }` 的站都會踩到。

**本份沿用 `#1B1B1B` 不改成 `#000000`** ——
`#1B1B1B` 是原站 CSS 真的寫的 token（`gray-90`）且是統計第一名，
改成一個畫面上不存在的值只是為了讓驗證器變綠，那是本末倒置。

---

## 特徵 CSS

> 🔴 `verify.mjs` 會把下面的 `css` 區塊**注入探針頁實測**，
> 不是文件裝飾。token 只給顏色尺寸，識別度在這裡。

### 按鈕：inset 陰影畫框，高對比改 border 並補償 padding

原站用 `inset` 陰影而不是 `border` 畫外框 ——
border 會撐大盒子，inset shadow 不會，所以實心與外框變體尺寸完全一致。
但**它在 `forced-colors` 下會被整個移除**，所以要兩套。

```css
/* 主按鈕 */
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] {
  border: 0;
  border-radius: 4px;
  font-weight: 700;
  line-height: 1.2;
  transition: background 200ms ease;
}

/* 外框變體：inset 陰影當框，不撐大盒子 */
[data-sig="btn"], .btn {
  box-shadow: inset 0 0 0 2px #005EA2;
  background: transparent;
  color: #005EA2;
}

.btn:hover, [data-comp="button"]:hover {
  color: #1A4480;
  box-shadow: inset 0 0 0 2px #1A4480;
}
.btn:active, [data-comp="button"]:active { color: #162E51; }

/* 🔴 高對比模式：陰影被移除 → 改用 border 並扣掉 padding 維持尺寸 */
@media (forced-colors: active) {
  .btn, [data-comp="button"] {
    border: 2px dashed ButtonText;
    padding: calc(12px - 2px) calc(16px - 2px);
  }
  .gds-button, [data-comp="button-primary"] {
    border: 2px solid ButtonText;
    padding: calc(12px - 2px) calc(16px - 2px);
  }
}
```

### 焦點環：用 `outline` 不用 `box-shadow`

🔴 `box-shadow` 在 `forced-colors` 下會被**整個移除**，
用它做焦點環的設計在高對比模式下會完全沒有焦點指示。

```css
:where(a, button, input, select, textarea, summary, [tabindex]):focus-visible,
[data-comp="link"]:focus-visible,
[data-comp="input"]:focus-visible {
  outline: 0.25rem solid #2491FF;
  outline-offset: 0;
}

@media (forced-colors: active) {
  :where(a, button, input, select, textarea, summary, [tabindex]):focus-visible {
    outline: 0.3125rem solid Highlight;
    outline-offset: 2px;
  }
}
```

### 連結：底線不是裝飾

顏色失效後，底線是唯一不依賴色盤的連結訊號。
所以**不提供 `text-decoration: none` 的變體**。

```css
.link, [data-comp="link"], a {
  color: #005EA2;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.link:visited, a:visited { color: #54278F; }
.link:hover, a:hover { color: #1A4480; text-decoration-thickness: 2px; }

@media (forced-colors: active) {
  .link, [data-comp="link"], a { color: LinkText; }
  .link:visited, a:visited { color: VisitedText; }
}
```

### 卡片與面板：邊框承載界線，陰影只給圖片

實測原站有第一方五階陰影尺標，但**套用對象是圖片縮圖**，
而且原站對陰影**沒有做任何 `forced-colors` 後備**（實測 0 處）——
那五階在高對比下會全部靜默消失。

```css
.card, [data-comp="card"] {
  background: #FFFFFF;
  border: 1px solid #C9C9C9;
  border-radius: 4px;
  padding: 16px;
}

.panel, [data-comp="panel"] {
  background: #F0F0F0;
  border: 1px solid #C9C9C9;
  padding: 32px;
}

/* 原站的五階陰影：只給圖片用，且必須同時有邊框 */
.figure, [data-sig="figure"] {
  box-shadow: 0 1px 0.25rem rgba(0, 0, 0, 0.1);
  border: 1px solid #C9C9C9;
}

@media (forced-colors: active) {
  .card, [data-comp="card"],
  .panel, [data-comp="panel"],
  .figure, [data-sig="figure"] { border-color: CanvasText; }
}
```

### 對話／Alert：四個角色，四種形狀

🔴 這是整份的核心。`forced-colors` 下四個角色的顏色**刻意塌成同一個** ——
系統高對比色盤只有兩三個顏色，硬要區分只會得到假區分。
語意改由**圖示字形**與**旗標粗細**承擔。

```css
.dialogue, [data-sig="dialogue"] {
  position: relative;
  padding: 16px;
  background: #F0F0F0;
  border-inline-start: 8px solid #5C5C5C;
}
.dialogue::before {
  content: "•";
  display: inline-grid;
  place-items: center;
  inline-size: 1.75rem;
  block-size: 1.75rem;
  border: 2px solid currentColor;
  border-radius: 99rem;
  font-weight: 700;
  margin-inline-end: 12px;
}

@media (forced-colors: active) {
  .dialogue, [data-sig="dialogue"] {
    border: 1px solid CanvasText;
    border-inline-start-width: 8px;
  }
}
```

### 輸入框：錯誤態三通道

```css
.input, [data-comp="input"] {
  background: #FFFFFF;
  color: #1B1B1B;
  border: 1px solid #5C5C5C;
  border-radius: 4px;
  padding: 8px;
}
.input:disabled, [data-comp="input"]:disabled {
  background: #E6E6E6;
  color: #ADADAD;
}

@media (forced-colors: active) {
  .input, [data-comp="input"] { border-color: CanvasText; }
  .input:disabled, [data-comp="input"]:disabled {
    color: GrayText;
    border-color: GrayText;
  }
}
```

### ✗ 不要做的事（會立刻讓它不像這個設計）

```css
/* ✗ 焦點環用 box-shadow —— forced-colors 下整個消失，
      鍵盤使用者完全失去定位訊號 */
a:focus { box-shadow: 0 0 0 4px #2491FF; }

/* ✗ 連結拿掉底線 —— 顏色失效後連結與內文無法區分 */
a { text-decoration: none; }

/* ✗ 四個 alert 用同一個圖示只換顏色 —— 顏色一塌就完全分不出來 */
.dialogue--info::before,
.dialogue--error::before { content: "•"; }

/* ✗ 用 JS 設行內顏色 —— 那不會被 forced-colors 接管，
      會變成畫面上唯一不隨系統色變化的區域，而且不報錯 */
/* el.style.background = '#005EA2'; */

/* ✗ forced-colors 下補了 border 卻沒扣 padding —— 版面位移 4px */
@media (forced-colors: active) {
  .btn { border: 2px solid ButtonText; padding: 12px 16px; }
}
```

---

## 驗證（四支，91 項）

| 腳本 | 項數 |
|---|---|
| `scripts/_cy-contrast.mjs` | 34 |
| `scripts/_cy-negative-control.sh` | 8 |
| `scripts/_cy-verify.mjs` | 41 |
| `scripts/_cy-verify-negative.sh` | 8 |

🔴 判準不是「CSS 裡有沒有 `forced-colors`」（那只證明我寫了那幾個字），
而是**開真瀏覽器 × 5 種偏好模式 × 3 個頁面量 computed，
確認意思在顏色被拿走之後還在**。

完整的踩雷紀錄（包括我寫錯的陰影敘述、無效的植入、永遠為真的空斷言）
見 `bundles/contrast-yield/README.md`。
