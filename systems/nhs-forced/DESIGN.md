---
version: alpha
name: NHS Forced
themeReinterpretation: false
description: '同一個形狀，換一支筆畫。NHS 的按鈕有一條 4px 的厚度，一般模式用 box-shadow 畫，而 box-shadow 在 forced-colors: active 下會被整個移除（規格要求，陰影屬裝飾性顏色）——厚度消失、按鈕塌成一塊平面，且不會有任何錯誤訊息。多數系統的做法是「高對比模式下改用另一套視覺語言」，那需要維護兩套規則而第二套沒有人在看（沒有人在高對比模式下開發）；NHS 的做法相反：一般模式下就先把幾何建好、只是不上色 —— 每顆按鈕預先有 ::before 與 ::after，邊框寬 2px 但顏色 transparent，高對比一開那條邊框變成 ButtonBorder，幾何完全沒動只是換了一支筆。實測（node scripts/_nf-claims-2026-09-30.mjs，6/6 成立）：::before 幾何 normal 與 forced 皆為 -2px/-2px/-6px/-2px、border 由 2px a=0.00 變 2px a=1.00、box-shadow 由 rgb(0,64,30) 0px 4px 0px 0px 變 none、focus 由黃底 #FFEB3B 變 4px solid Highlight；負向控制 lightningdesignsystem 的 ::before content=none border=0px。🔴 這份 bundle 的識別度在一般模式下完全看不見 —— 截圖比對、目視瀏覽、check-bundles 全部抓不到（G-6 同型），唯一驗得到的方式是開真瀏覽器強制 forced-colors 量 computed。與第 1 份 contrast-yield 的分工是刻意的：兩份都在講「顏色的決定權交給使用者」但解法完全相反，contrast-yield 把靠顏色表達的意思搬到別的通道（形狀粗細位置文字）＝顏色沒了我用別的說，本份把同一個形狀改用另一種畫法畫出來＝顏色沒了我還是畫那個形狀。🔴 今晚踩到三個坑全部寫進 AGENT-LESSONS：①第一版選站判準是「forced-colors 下 computed 有沒有變」，四個候選站全部通過而那個綠是假的 —— forced-colors 是瀏覽器強制接管顏色，網站一行 CSS 都沒寫也會整組變，量到的是瀏覽器行為不是作者設計，改用 CDP getMatchedStylesForNode 直接問「這個元素命中了哪些 @media forced-colors 規則」那是觀察不是推論（實測 nhsuk 命中 36/48 節點 19 條規則、控制站 0/25）；②canvas 正規化顏色時沒有 clearRect，主張②一度被誤判成失敗報出 normal ::before border = rgb(255,255,255) a=1.00，那個白色是前一顆按鈕殘留的像素（canvas 預設 source-over，用 transparent 去 fillRect 不會覆蓋前一次內容），加上 clearRect 後主張②立刻成立 —— 尺壞掉時錯的數字看起來跟真的一模一樣；③iframe 不是 shadow DOM，初選的 service-manual/components/buttons 按鈕樣本抽到 0 顆而原始碼有 47 個線索（G-7 紅線當場觸發），不猜原因改寫 _pa-btn-why 開真瀏覽器逐關印出卡在哪，發現頂層唯一可見的按鈕是 cookie banner（正確被排除）真元件全在 iframe 裡，改用官方預覽站 nhsuk.github.io/nhsuk-frontend（iframe=0）後樣本變成 10 按鈕 10 卡片 76 變數零警告且規則命中數比原頁還高。選站：status.mjs --quota 顯示 4 格缺 1 但其中三格都不是「還沒找」（anchored-overlay 09-23 實測 44 站判定找不到誠實的第 2 份並四度維持、form-stateful 的 picocss 用作者手設 aria-invalid 屬性控狀態等於把 class 換成屬性、vertical-writing 30 個日文站只有 iwanami 真的渲染），preference-adaptive 昨晚只取了第 1 名而第 2 名 carbondesignsystem 因為就是已收錄的 ibm 被排除，所以這格是真的還沒找完；本次掃第二批 30 站政府與企業設計系統（bash scripts/_cand-pref3-2026-09-30.sh），NHS forced=198 sysColor=190 fca=38 居首。🔴 G-121 教訓：那 198 個區塊先用括號配對重數一次確認不是 regex 重複計數，再逐區塊看改了什麼屬性 —— 22 個有結構性改變（border-color: ButtonBorder、outline-color: Highlight、forced-color-adjust），不是只改 color/background 那種寫了等於沒寫的。🔴 三件事是原站沒有而本份加的不可講成實測值：prefers-contrast: more 區塊（原站 CSS 0 處、線上實測 0 欄位改變，寫它的理由是立場延伸而驗證腳本不對它做任何主張）、.nf-alert 的四種邊框線型（原站警示元件不在本次擷取頁上，線型分角色是依「顏色被拿走後意思還在嗎」推導的）、.nf-skip 未聚焦狀態的顏色（原站有這元件但本份把未聚焦色明確寫出來，因為 G-6 的 .ce-skip 對比 1 與 .ds-skip 復發是同一個坑踩過兩次）。字型刻意零載入：Frutiger 是 Monotype 商用授權字型，NHS 與 Monotype 的授權合約公開在 UK Contracts Finder，Monotype 官方實作指引明文禁止把字型檔放上公開 CDN 或讓未授權第三方取用，本 repo 有版控會推上 GitHub 內嵌等於再散布；但堆疊完整保留 "Frutiger W01", arial, helvetica, sans-serif，拿掉會讓有授權的環境也用不到（那是改掉原站資料，G-14 同型）。⚠ extract 報 primaryStack 是 monospace 但那是誤導 —— 擷取頁是元件文件頁滿頁程式碼範例所以 monospace 出現 1855 次壓過 Frutiger 的 378 次，逐元素查證後 h1/h2/p/button/li 的 fontFamily 全部是 Frutiger，這裡以逐元素的值為準不採用 allStacks 第一名。⚠ 間距 extract 報信心 0.63 並警告尺標可能不規則，查證後確認警告是對的但原因不是不規則：實測階裡的 6/14/15 不是間距階而是按鈕 padding 與邊框補償（CSS 寫 0.625rem 1rem 即 10px 16px，computed 是 14px 16px），NHS 自己的尺標是 8 的倍數，所以這裡收 4 的倍數那幾階並排除 6/14/15 不假裝它們是尺標的一階。⚠ h2 與 h3 實測同為 22px 不是抓錯，NHS 靠 margin 與位置區分層級不是靠字級，忠實保留沒有硬拉開一階。dualTheme false 是驗過的不是採信的 —— 另用 CDP 強制 prefers-color-scheme 兩輪比對欄位 0 個不同，不是 KNOWN-ISSUES 2026-09-25 那型假陰性。'
colors:
  primary: "#005EB8"
  secondary: "#007F3B"
  tertiary: "#D5281B"
  neutral: "#4C6272"
  background: "#F0F4F5"
  text: "#212B32"
  ink: "#212B32"
  surface: "#FFFFFF"
  surfaceLift: "#F0F4F5"
  surfaceSink: "#D8DDE0"
  border: "#D8DDE0"
  borderStrong: "#4C6272"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#212B32"
  muted: "#4C6272"
  link: "#005EB8"
  visited: "#330072"
  focus: "#FFEB3B"
  accent: "#007F3B"
  accentStrong: "#005EB8"
  accentHover: "#00662F"
  accentActive: "#00401E"
  # 登入按鈕（NHS Blue）的互動階 —— 與主按鈕（green）是兩套獨立的尺標，
  # ⚠ 不可用「把 accent 調暗」代替：實測 #004B93 / #002F5C 是原站自己的值。
  loginHover: "#004B93"
  loginActive: "#002F5C"
  band: "#005EB8"
  bandDeep: "#003087"
  bandInk: "#FFFFFF"
  success: "#007F3B"
  warning: "#FFB81C"
  error: "#D5281B"
  disabled: "#AEB7BD"
typography:
  h1:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 26px
    fontWeight: 600
    lineHeight: 1.23
  h2:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.36
  h3:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.36
  p:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.47
  a:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 19px
    fontWeight: 400
    lineHeight: 1.47
  li:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.26
  body:
    fontFamily: '"Frutiger W01", arial, helvetica, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  base: 4px
spacing:
  3xs: 4px
  2xs: 8px
  xs: 16px
  s: 24px
  m: 32px
  l: 40px
  xl: 48px
  2xl: 64px
components:
  button:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 10px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 10px
    typography: "{typography.button}"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.accentStrong}"
    rounded: "{rounded.base}"
    padding: 10px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px
  alert:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 8px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# NHS Forced

## Overview

拆解自 **[nhsuk.github.io/nhsuk-frontend](https://api.example.com/nhsuk-frontend/components/button/)**（NHS.UK frontend），
擷取於 2026-09-30。
風格分類 `preference-adaptive` —— **第 2 份（2/2，補滿）**。

bundle 在 `bundles/nhs-forced/`，完整說明見該目錄的 `README.md`。

---

## 主張

> **同一個形狀，換一支筆畫。**

NHS 的按鈕有一條 4px 的厚度，一般模式用 `box-shadow` 畫。

🔴 **`box-shadow` 在 `forced-colors: active` 下會被整個移除**
（規格要求，陰影屬裝飾性顏色）——
厚度消失、按鈕塌成一塊平面，**而且不會有任何錯誤訊息**。

多數系統的做法是「高對比模式下改用另一套視覺語言」。
那需要維護兩套規則，而**第二套沒有人在看**。

NHS 的做法相反：**一般模式下就先把幾何建好，只是不上色。**

|  | 一般模式 | `forced-colors: active` |
|---|---|---|
| 厚度 | `box-shadow` 4px | `::before` 的 border（同一個位置） |
| 邊界 | 背景色的落差 | `border-color: ButtonBorder` |
| 焦點 | 黃底 `#FFEB3B` | `outline-color: Highlight` |
| hover | 底色加深 | `border-color: Highlight` |

---

## 特徵 CSS

這一段是識別度所在。**每一條都在做同一件事：
先把幾何建好、只是不上色，讓 `forced-colors` 有東西可以接管。**

```css
:root {
  --nf-lift: 4px;   /* 厚度：一般模式由陰影畫，高對比由邊框畫 */
  --nf-edge: 2px;   /* 透明邊框寬 —— 一般模式下隱形 */
  --nf-btn-shadow: #00401E;
  --nf-border: #D8DDE0;
  --nf-ink: #212B32;
  --nf-focus: #FFEB3B;
}

/* 按鈕：厚度用陰影，但同時預留一條透明邊框 */
.btn, [data-comp="button"],
.btn-primary, [data-comp="button-primary"] {
  position: relative;
  border: var(--nf-edge) solid transparent;
  box-shadow: 0 var(--nf-lift) 0 0 var(--nf-btn-shadow);
}

/* 🔴 預先建好的幾何 —— 一般模式下完全看不見。
   ::after 蓋住本體，::before 多出 4px 下緣（厚度所在的位置）。 */
.btn::after, .btn::before,
[data-comp="button"]::after, [data-comp="button"]::before {
  content: "";
  display: block;
  position: absolute;
  inset: -2px;
  border-radius: 4px;
}
.btn::before,
[data-comp="button"]::before {
  bottom: -6px;
  border: var(--nf-edge) solid transparent;
  background-color: transparent;
}

/* :active 是真位移，不是換顏色 —— 幾何在任何偏好模式下都成立 */
.btn:active, [data-comp="button"]:active {
  top: var(--nf-lift);
  box-shadow: none;
}

/* 卡片／面板：邊界一般模式由背景落差畫，所以預留一條隱形邊框 */
.card, [data-comp="card"],
.panel, [data-comp="panel"] {
  border: 1px solid transparent;
  box-shadow: 0 var(--nf-lift) 0 0 var(--nf-border);
}

/* 輸入框：邊框是實的，2px —— NHS 的輸入框本來就靠邊框而非底色 */
.input, [data-comp="input"] {
  border: var(--nf-edge) solid var(--nf-ink);
}

/* 連結：底線是形狀不是顏色，所以它在任何模式下都活著 */
.link, [data-comp="link"] {
  text-decoration: underline;
  text-decoration-thickness: max(3px, 0.1875rem, 0.12em);
  text-underline-offset: 0.1578em;
  text-decoration-skip-ink: none;
}
```

上面那段**在一般模式下的視覺效果**只有「按鈕與卡片有一條 4px 的厚度」。
透明邊框完全看不出來 —— 它存在的唯一理由是下面這段：

```css
@media (forced-colors: active) {
  /* 厚度換一支筆：陰影沒了，改由上面預留的邊框畫 */
  .btn, .btn::before,
  [data-comp="button"], [data-comp="button"]::before {
    border-color: ButtonBorder;
  }
  .btn, [data-comp="button"] { box-shadow: none; }

  /* hover 改用系統 Highlight 畫在偽元素的框上 */
  .btn:hover::after, .btn:hover::before,
  [data-comp="button"]:hover::after, [data-comp="button"]:hover::before {
    border-color: Highlight;
  }

  /* 🔴 焦點環必須是 outline 不是 box-shadow。
     box-shadow 在這個模式下會被整個移除 → 鍵盤使用者完全看不到焦點，
     而且一般模式下看不出來（沉默失敗）。 */
  .btn:focus-visible, .link:focus-visible, .input:focus-visible,
  [data-comp="button"]:focus-visible,
  [data-comp="link"]:focus-visible,
  [data-comp="input"]:focus-visible {
    outline: 4px solid Highlight;
    outline-offset: 4px;
    box-shadow: none;
  }

  /* 卡片／面板：背景落差塌掉了，改由邊框承載界線 */
  .card, .panel,
  [data-comp="card"], [data-comp="panel"] {
    border-color: CanvasText;
    box-shadow: none;
  }
}
```

---

## 實測數字

`node scripts/_nf-claims-2026-09-30.mjs` —— **6/6 成立**

| # | 主張 | 量到的數字 |
|---|---|---|
| ① | 厚度是 box-shadow，forced-colors 會移除它 | normal `rgb(0,64,30) 0px 4px 0px 0px` → forced `none` |
| ② | 偽元素預先存在，一般模式 border 透明 | `content=""` `border=2px` `a=0.00` |
| ③ | forced-colors 下偽元素 border 被上色 | `border=2px` `a=1.00` |
| ④ | 兩模式幾何完全相同 | 皆為 `-2px / -2px / -6px / -2px` |
| ⑤ | focus 從黃底換成系統 Highlight 的 outline | `#FFEB3B` → `4px solid rgb(0,230,255)` |
| ⑥ | **負向控制**：控制站沒有這個做法 | `::before content=none` `border=0px` |

`node scripts/_pa-matched-2026-09-30.mjs`（CDP `getMatchedStylesForNode`）：

```
nhsuk-frontend/components/button/   命中 36/48 節點、19 條規則
                                    ButtonText×66 ButtonFace×42
                                    ButtonBorder×24 LinkText×40
lightningdesignsystem（負向控制）    命中  0/25 節點、 0 條規則
```

---

## 不要做的事

下面這段是**反例**，寫成這樣會讓它立刻不像這個系統 ——
而且錯誤在一般模式下完全看不出來：

```css
/* ✗ 拿掉透明邊框：一般模式毫無變化，高對比下按鈕失去外框且沒有訊號 */
.btn { border: none; }

/* ✗ 用 box-shadow 畫焦點環：高對比下焦點完全消失 */
.btn:focus-visible { box-shadow: 0 0 0 4px #FFEB3B; outline: none; }

/* ✗ 卡片只靠背景色分界：高對比下兩個背景塌成同一個 Canvas，卡片消失 */
.card { background: #FFFFFF; border: none; }

/* ✗ 在 forced-colors 區塊裡新增版面規則：
      代表上面的幾何沒建好，應該回去修上面 */
```

---

## 該做什麼

- ✅ 每個靠**背景色落差**畫出邊界的東西，都加一條同色的隱形邊框。
- ✅ 語意角色至少要有**兩個通道**：顏色 + 形狀，外加 `role` / `aria-live`。
- ✅ 互動盡量用**幾何**表達（`:active` 的真位移）。
- ✅ 停用態用 `GrayText`，不要只靠 `opacity`。
- ✅ 按鈕文字寫完整動作（「儲存並繼續」），不要寫「確定／取消」——
  五種變體在 forced-colors 下長得一樣，角色只剩文字承擔。
