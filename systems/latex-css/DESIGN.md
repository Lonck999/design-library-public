---
version: alpha
name: LaTeX Manuscript
description: LaTeX 文稿排版慣例的設計語言。核心不是顏色也不是間距，是四個控制「文字怎麼被排出來」的旋鈕：--lx-justify（兩端對齊）、--lx-hyphens（自動斷字）、--lx-indent（首行縮排 1.463rem，LaTeX article 12pt 的 \parindent 原值）、--lx-measure（80ch 行長）。前兩個是一組的，只開一個會比兩個都關更糟——只對齊不斷字會出現河流，只斷字不對齊則徒增閱讀成本。第二個特徵是段落之間沒有 margin，區隔靠首行縮排，且每個區塊的第一段由相鄰選擇器自動不縮排。第三個特徵是側註用 float 浮到版心外（margin-right -20vw），正文繞著它流，窄螢幕（1050px）折成純 CSS 的可展開行內註。第四個特徵是只有文稿才有的元件：定理/引理/定義/證明環境（編號由 CSS counter 產生）、booktabs 表格（只有三條橫線，沒有任何直線）、懸掛縮排書目、完整列印樣式。顏色刻意最小化：版面只用紙 #F9FAFB、墨 #1B1818、線三個值，拿掉全部顏色識別度一點都不會掉。字級用 rem、正文流用 em，嚴格不混用；間距基數信心 0.68 偏低是對的，因為這套系統的間距是 rem 分數而非 8 的倍數。
colors:
  primary: "#1B1818"
  secondary: "#525252"
  tertiary: "#737373"
  neutral: "#AFB3B6"
  background: "#F9FAFB"
  text: "#1B1818"
  ink: "#1B1818"
  surface: "#EAEFF4"
  surfaceAlt: "#FFFFFF"
  border: "#000000"
  borderFaint: "#636363"
  onPrimary: "#F9FAFB"
  onSecondary: "#F9FAFB"
  accent: "#A80000"
  onAccent: "#FFFFFF"
  link: "#1B1818"
  linkVisited: "#A80000"
  linkHover: "#000000"
  focus: "#1B62E8"
  selectionBg: "#E4DE8C"
  selectionInk: "#1B1818"
  codeBg: "#EAEFF4"
  codeInk: "#1B1818"
  kbdBg: "#FFFFFF"
  kbdBorder: "#AFB3B6"
  sidenoteInk: "#525252"
typography:
  h1:
    fontFamily: Libertinus Serif
    fontSize: 2.5rem
    fontWeight: 600
    lineHeight: 1.2
  h2:
    fontFamily: Libertinus Serif
    fontSize: 1.7rem
    fontWeight: 600
    lineHeight: 1.2
  h3:
    fontFamily: Libertinus Serif
    fontSize: 1.4rem
    fontWeight: 600
    lineHeight: 1.2
  h4:
    fontFamily: Libertinus Serif
    fontSize: 1.2rem
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: Libertinus Serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.8
  p:
    fontFamily: Libertinus Serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.8
  a:
    fontFamily: Libertinus Serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.8
  li:
    fontFamily: Libertinus Serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.8
  blockquote:
    fontFamily: Libertinus Serif
    fontSize: 1rem
    fontWeight: 400
    lineHeight: 1.8
  code:
    fontFamily: Libertinus Mono
    fontSize: 0.8075rem
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: Libertinus Serif
    fontSize: 0.85rem
    fontWeight: 400
    lineHeight: 1.5
  sidenote:
    fontFamily: Libertinus Serif
    fontSize: 0.8rem
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  default: 0px
  kbd: 2px
  code: 4px
spacing:
  3xs: 4px
  2xs: 8px
  xs: 12px
  s: 16px
  m: 20px
  l: 32px
  xl: 36px
  2xl: 56px
components:
  button:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 8px
    typography: "{typography.body}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 8px
    typography: "{typography.body}"
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 4px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 16px
  blockquote:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 20px
  table:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: 4px
  code:
    backgroundColor: "{colors.codeBg}"
    textColor: "{colors.codeInk}"
    rounded: "{rounded.code}"
    padding: 12px
  sidenote:
    backgroundColor: "{colors.background}"
    textColor: "{colors.sidenoteInk}"
    rounded: "{rounded.none}"
    padding: 0px
    typography: "{typography.sidenote}"
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# LaTeX Manuscript

## Overview

拆解自 **[LaTeX.css](https://latex.vercel.app/)**（讓網頁長得像 LaTeX 文件的樣式庫），
擷取於 2026-09-21。風格分類 `typeset-flow`。

這是 Library 第 **2** 份 `typeset-flow` 資產。
bundle 在 `bundles/latex-manuscript/`，完整說明見該目錄的 `README.md`。

---

## 為什麼選它：分類裡缺的是「另外一半」

`status.mjs --quota` 顯示 19 類中只有 `typeset-flow` 缺 1（1/2）。
但「補一份同類的」不等於「補對」—— 依 G-25，
要拿量得出來的數字證明補的是缺席的那一半。

第 1 份（`typeset-flow`，拆自 gwern.net）抓的是**字形特性**：
`onum` / `smcp` / `ss01` 的 token 化。
量全庫 44 個 bundle，這套系統真正的另一半完全不存在：

| 機制 | 全庫 bundle | 本次來源 |
|---|---|---|
| `text-align: justify` | **0 個** | 3 處 |
| `hyphens: auto` | **0 個** | 1 處（body，全站生效）|
| `text-indent` 有數值 | 1 個（gwern）| 5 處 |
| 80ch 行長 | 1 個（gwern 70ch）| 1 處 |
| `font-variant-caps: small-caps` | 1 個（gwern）| 1 處 |
| booktabs 型表格（無直線）| **0 個** | 6 條規則 |
| 定理/定義/證明環境 | **0 個** | 10 條規則 |
| 列印樣式 | 少數 | 完整 |

```bash
grep -rl "text-align: *justify" bundles --include='*.css'   # → 0
grep -rl "hyphens: *auto"       bundles --include='*.css'   # → 0
```

> 🔴 **兩個 0 是這次選站的全部理由。**
> 「排版行為 token 化」這個維度已經有人代表了，
> 但**斷行與對齊的規則**一份都沒有。

### 與既有相近分類的分界

| 分類 | 它問的問題 | 這一份不同在 |
|---|---|---|
| `typeset-flow`（gwern）| 字形**特性**能不能 token 化？| 這份問**斷行與對齊的規則** |
| `editorial` | 看起來像不像雜誌？ | 這份是文稿不是雜誌：單欄、無圖版、為列印而設計 |
| `longform-editorial` | 長文的閱讀節奏？ | 那問節奏，這問**一行怎麼結束** |
| `press-ledger` | 表格密度？ | 那問資訊密度，這問**表格該不該有直線**（booktabs）|

---

## 選站的前提驗證（G-14 / G-20）

動手前 `curl` 了五個候選站的**服務端 CSS**，逐屬性數真正有值的宣告。

🔴 **第一輪的判準是錯的，而且錯得很像對的**：
我沿用既有腳本把 `auto` 一律當重設值排除 ——
但 `hyphens: auto` 正是「開啟斷字」（`none` 才是關閉），
`text-wrap: balance/pretty` 也不是 auto。
於是第一輪的 `hyphens` 全部是 0，差點把唯一的正解排除掉。

> **判準要逐屬性定義「什麼值才算有意義」，不能共用一張排除表。**

修正後的結果：

| 站 | `hyphens` | `text-indent` | `ch` 行長 | `small-caps` | `float` | 結論 |
|---|---|---|---|---|---|---|
| **latex.vercel.app** | **1** | **5** | **1** | **1** | **3** | ✅ 選用 |
| practicaltypography.com | 0 | 1 | 0 | 0 | 2 | CSS 1.2MB 但 **CSS 變數 = 0**，2016 年手寫樣式，無 token 可拆 |
| rsms.me/inter | 0 | 0 | 0 | 0 | 0 | `@font-face` 44 個但那是字型展示，排版行為全 0 |
| tonsky.me | 0 | 0 | 0 | 0 | 1 | 只有 `text-wrap: balance` ×2，樣本太薄 |
| klim.co.nz | 0 | 0 | 0 | 0 | 0 | 純行銷站，排版屬性全 0 |
| edwardtufte.github.io/tufte-css | 0 | 0 | 0 | 0 | 3 | 只有 `font-variant` ×1 |

**並且逐條查了命中的位置**（G-20：命中 ≠ 那個站在用）：
`latex.vercel.app` 的 5 處 `text-indent` 全部落在
`style.css` 行 217–233 的 `.indent-pars p` 規則群，
`hyphens: auto` 在行 206 的 `body`，`max-width: 80ch` 在行 192 ——
**都是這個站自己的版面規則，不是示範片段也不是第三方。**

---

## 🔴 最重要的一課：字型特性會靜默消失（同一個坑的第二次）

原站 `style.css` 第 557 行：

```
.author { font-variant-caps: small-caps; }
```

但實測**原站自己的** `Libertinus-regular.woff2`（2731 glyphs）
的 GSUB/GPOS feature 只有四個：

```
cpsp  kern  mark  mkmk
```

**`smcp` 不在裡面。**

於是瀏覽器用「縮小的大寫字母」合成假小型大寫 ——
筆畫比周圍正文細、字腔比例不對。失效方式是最惡劣的那種：

- 宣告完全合法 → 瀏覽器**不報錯**
- 字型載入成功 → `verify-fonts.mjs` **會過**
- 畫面上**真的有變化**（只是變化是錯的）→ **截圖也看不出來**

| 來源 | glyphs | `smcp` | `onum` | `tnum` |
|---|---|---|---|---|
| 原站 woff2 | 2731 | **✗** | **✗** | **✗** |
| 上游 Libertinus 7.051 OTF | 2793 | ✓ | ✓ | ✓ |
| 本 bundle（自行 subset）| 1781 | ✓ | ✓ | ✓ |

> 🔴 **這是第二次。** gwern 那份是 Google Fonts 的 subset 砍掉
> `onum`/`smcp`；這次是**網站自己的 subset** 砍掉 `smcp`。
> 來源不同，失效方式完全相同：**宣告對、字型缺、全程無感。**
>
> 判準已固化：**凡是宣告 `font-variant-*` 或 `font-feature-settings`
> 的 bundle，字型檔都要讀 GSUB 表驗過** —— 看檔案存不存在不算驗。

```bash
bash scripts/_subset-latex-fonts.sh        # 從上游 OTF 重 subset
~/.hermes/hermes-agent/venv/bin/python \
  scripts/_lx-font-features.py "bundles/latex-manuscript/assets/fonts/*/*.woff2"
```

⚠️ `LibertinusMono-Regular.woff2` 顯示 `smcp✗ kern✗ liga✗` —— **那是對的**，
等寬字型本來就沒有這些特性。不要看到 ✗ 就去「修」。

---

## 主題方向：淺色（與 capture 一致）

`probe-theme.mjs` 回報 `dualTheme: false`、`theme: light`（lum 0.955）。

**`dualTheme: false` 是偵測器的限制，不是原站沒有深色。**
原站用兩個 class 並存：

```
.latex-dark       { --body-color: hsl(0 0% 86%); … }   ← 強制深色
@media (prefers-color-scheme: dark) {
  .latex-dark-auto { … }                                ← 跟隨系統
}
```

共 11 個變數的完整覆蓋。`probe-theme` 找的是 `data-theme` 屬性與
storage key，抓不到純 class 切換（KNOWN-ISSUES 已有同型條目）。

本 bundle 照搬兩個 class 的設計（`.lx-dark` / `.lx-dark-auto`），
理由寫在 `tokens/colors.css`：
若直接用 `@media (prefers-color-scheme: dark) :root`，
使用者就**無法選擇淺色**了 —— 而文稿常常是長時間閱讀或要列印，
系統偏好未必等於閱讀偏好。

---

## 對比校正（G-3）

| 配對 | 對比 | 等級 |
|---|---|---|
| 墨 `#1B1818` on 紙 `#F9FAFB` | **16.88** | AAA |
| 側註 `#525252` on 紙 | 7.46 | AAA |
| 頁碼 `#737373` on 紙 | 4.84 | AA |
| 已造訪連結 `#A80000` on 紙 | 7.54 | AAA |
| 深色：`#DBDBDB` on `#292929` | 10.40 | AAA |

🔴 **語法高亮色在深色底必須改，不能照抄原站**：
原站 `--token-green: #007F00` 在深色底 `#292929` 上只有 **2.10:1**。
`tokens/colors.css` 的 `.lx-dark` 區段把七個 token 色全部提亮。

⚠️ draft 的 `accentCandidates`（`#A80000` / `#BA2121` / `#7D8F29`）
**有兩個是 Prism 語法高亮色**（`--token-red` / `--token-lime`），
不是版面色。照抄當主色會做出一個原站沒有的紅色系統 —— 那是 G-7 的形狀：
數字是真的，但它量的不是版面。
本 bundle 的 `accent` 取原站真正的版面用色 `--link-visited`（`#A80000`），
並在 `tokens/colors.css` 明確標成「功能色不是裝飾色」。

---

## 實測數據來源

| 項目 | 值 | 出處 |
|---|---|---|
| 版心 | `80ch` → 實測 **635px** | `body max-width`／`_lx-layout-check.mjs` |
| 首行縮排 | `1.463rem` → 實測 **23.408px** | `--text-indent-size`（原站註解：LaTeX article 12pt）|
| 行高 | **1.8** | `body line-height` |
| 細線 / 粗線 | **1.36px / 2.27px** | `--border-width-thin/thick`（`\midrule` / `\toprule`）|
| 側註斷點 | **1050px** | 原站唯一的 `@media` |
| 側註偏移 | `-20vw`／引文內 `-24vw` | `.sidenote` / `blockquote .sidenote` |
| 側註凸出量 | 實測 **+288px** | `_lx-layout-check.mjs` |
| 間距基數 | 8px，**信心 0.68** | `extract.mjs`（低是對的，見下）|
| 圓角 | `[0, 2, 4]`，加權 2189 中 2160 是 0 | `extract.mjs` |

### 🔴 `code` 的字級有兩級，而 capture 抽到的是下面那一級

`verify.mjs` 第一次報「排版『code』字級差 5.3%」（原站 12.92px vs 本份 13.6px）。
**查出來而不是調數字去湊**：

```
body            16px
  pre     85%   13.6px      ← 行內 code / pre 本身
    pre code   95%   12.92px ← 碼區「裡面」的 code，再縮一級
```

原站有 `code, pre, kbd { font-size: 85% }` 與 `pre code { font-size: 95% }`
兩條規則，而 capture 的取樣落在巢狀的那一個。

→ 本 bundle 補上缺的第二層（`.lx-pre .lx-code { font-size: 95% }`），
`typography.code` 記 `0.8075rem`（= 12.92px，capture 實際量到的值）。
⚠️ **行內 code（不在 `<pre>` 裡）仍是 `--lx-size-code: 0.85rem` = 13.6px**，
與原站一致 —— 這是兩個不同的值，不是同一個值訂錯。

🔴 **間距信心 0.68 偏低不是量壞了。**
steps 是 `[2.61, 3.00, 3.69, 8, 12, 12.8, 13.6, 15.6]` ——
那些小數是 rem/em 換算的殘值（`0.85rem = 13.6px`、`0.8rem = 12.8px`），
這套系統的間距根本不是 8 的倍數。
硬套一個 8px 尺標會做出原站沒有的東西，所以 bundle 的間距全部用 rem/em。

---

## 驗證：31 項實測排版 + 14 個植入缺陷

```bash
cd scripts && node _lx-layout-check.mjs        # → 31/31
bash scripts/_lx-layout-selftest.sh            # → 16/16（14 個植入全抓）
node scripts/_lc-css-lint.js latex-manuscript  # → FATAL 0 / WARN 0
cd scripts && node _lx-smcp-selftest.mjs       # → 5/5（smcp 偵測的鑑別力）
```

### 🔴 量測抓到一個截圖看不見的真 bug

第一版寫 `.lx-indent-pars p:first-child`。
但側註是**三件一組**（`label` + `input` + `aside`），排在第一段前面 ——
**第一段永遠不是 `:first-child`**，於是文稿開頭多了不該有的 23px 縮排。

在 635px 的版心裡，23px 縮排**肉眼看不出來**。已改用 `> p:first-of-type`。

### 🔴 自我測試也抓到我自己的兩個測試缺陷

1. **植到一條檢查沒在看的規則上**：原本植入 `h1 + p`，
   但檢查量的是 `h2 + p` → 植入後全綠。
   **那不是檢查漏了，是植入植錯地方** —— 若沒有「植入必須變紅」這道關，
   我會以為那項測過了。
2. **`laterP` 取樣取到第一段**：修好 `:first-of-type` 之後，
   探針挑「後續段落」時挑到了容器的第一個 p，報出假失敗。
   假失敗比漏測更糟 —— 它會訓練人忽略這支腳本的輸出。

### 🔴 寫 bundle 時真的踩到 G-112，而且「修法」也踩了一次

`styles.css` 檔頭的說明區塊裡我寫了：

```
       --lx-justify: justify;   /* 兩端對齊 */
```

CSS 註解在**第一個** `*/` 就結束 —— 後面的中文全部變成裸宣告，
錯誤回復一路吞到下一個 `{`。已改成不含 `/* */` 的寫法。

🔴 **但真正該記的是第二個錯：我的第一反應是另寫一支偵測腳本。**
`scripts/_lc-css-lint.js` 早就存在（G-112 當天的產出），
而我寫的那支用的正是 G-112 **明文記載為錯誤**的判準 ——
「註解內文出現 `/*`」。
跑 `quiet-editorial` 立刻複製出 G-112 記過的同一個誤報：
它的說明表格裡有網址路徑 `| /product/* | 1440px |`，完全無害。

> **踩到一個已經有教訓的坑，然後用那條教訓已經否決過的方法去修。**
> 根因是動手前沒有 `ls scripts/` —— 我假設「這個偵測應該還沒有人寫」，
> 而那正是「拿推測代替查得到的事實」。
> 已刪除重複的腳本，改用既有的那支（FATAL 0 / WARN 0）。

---

## 特徵 CSS

`extract.mjs` 量到原站的 signature 只有**一項**：

```json
{"selector": "a:focus", "declarations": {"outline-offset": "2px"}}
```

`animationCopyability` 是 `cssKeyframes: 0 / frameworkKeyframes: 0 /
jsLibs: [] / svgCount: 0`，verdict `none — 未偵測到自訂動畫`。

> 🔴 **這個站真的沒有動畫，所以本 bundle 也不加。**
> 硬補會做出一個原站沒有的特徵（G-7）。
> `components/motion.css` 裡只有狀態回饋與捲動定位，
> 並明確寫出「紙不會動」的理由。

本系統真正的識別度不在 signature CSS，而在**排版行為**本身。
以下是探針頁對應層 —— `verify.mjs` 的探針頁用通用 class
（`.btn` / `.link` / `[data-comp="…"]`），不是本 bundle 的 `.lx-*` 命名。
這一段把同樣的特徵套到那些選擇器上，**值與 bundle 內的定義完全相同**，
不是為了過關另寫一套。

⚠️ 選擇器只用 class 與屬性，**不加元素限定**（G-44）——
探針頁一律用 `<span>` 渲染元件，`button[data-comp="button"]` 永遠不匹配。

```css
/* ① 連結：與正文同色，只靠底線區分（LaTeX hyperref 的預設） */
.link, [data-comp="link"], a {
  color: #1B1818;
  text-decoration: underline;
  text-decoration-thickness: 0.06em;
  text-underline-offset: 0.16em;
  text-decoration-skip-ink: auto;
}

/* ② 已造訪連結：唯一的非中性色，且是功能色不是裝飾色 */
.link:visited, [data-comp="link"]:visited, a:visited {
  color: #A80000;
}

/* ③ 元件邊框：細實線直角，與表格的線同一套語言 */
.btn, .panel, .card, .figure, .input, .dialogue,
[data-comp="button"], [data-comp="button-primary"], [data-comp="panel"],
[data-comp="card"], [data-comp="figure"], [data-comp="input"],
[data-comp="dialogue"] {
  border: 1.36px solid #000000;
  border-radius: 0;
  background-color: #F9FAFB;
  color: #1B1818;
  font-family: "Libertinus Serif", Georgia, serif;
}

/* ④ 主要按鈕：實心反白 */
[data-comp="button-primary"] {
  background-color: #1B1818;
  color: #F9FAFB;
}

/* ⑤ hover：整塊反白（不用陰影，紙上沒有陰影） */
.btn:hover, [data-comp="button"]:hover {
  background-color: #1B1818;
  color: #F9FAFB;
}

.link:hover, [data-comp="link"]:hover, a:hover {
  text-decoration-thickness: 0.12em;
}

/* ⑥ focus：原站量到的唯一 signature（outline-offset: 2px） */
.btn:focus-visible, .input:focus-visible, .link:focus-visible,
[data-comp="button"]:focus-visible, [data-comp="input"]:focus-visible,
[data-comp="link"]:focus-visible, a:focus {
  outline: 2px solid #1B62E8;
  outline-offset: 2px;
}

/* ⑦ 輸入：只有底線，像手稿上的填寫欄 */
.input, [data-comp="input"] {
  border: 0;
  border-bottom: 1.36px solid #000000;
  border-radius: 0;
  background-color: transparent;
}

/* ⑧ 表格：booktabs —— 只有橫線，沒有任何直線 */
.table, [data-comp="table"], table {
  border-collapse: collapse;
  border-radius: 0;
  border-top: 2.27px solid #000000;
  border-bottom: 2.27px solid #000000;
  font-variant-numeric: lining-nums tabular-nums;
}

/* ⑨ 碼區 */
.code, [data-comp="code"], code, pre {
  background-color: #EAEFF4;
  color: #1B1818;
  border-radius: 4px;
  font-family: "Libertinus Mono", Menlo, monospace;
  hyphens: none;
}

/* ⑩ 面板／引文：無底色無陰影，只有一條左邊線 */
.panel, .dialogue, [data-comp="panel"], [data-comp="blockquote"], blockquote {
  background-color: #F9FAFB;
  border: 0;
  border-left: 2.27px solid #636363;
  border-radius: 0;
}
```

---

## 這套系統刻意不做的事

| 不做 | 為什麼 |
|---|---|
| 進場動畫、視差、滾動觸發 | 實測原站零自訂動畫。加了就是捏造 |
| 品牌色、裝飾色 | 版面只用紙／墨／線。顏色全拿掉仍一眼認得出是文稿 |
| 8 倍數間距尺標 | 信心 0.68 是**對的**，這套系統的間距是 rem 分數 |
| 用 JS 算編號 | 插入新定理時後面要全部往後移，CSS counter 天生會 |
| 用 JS 折疊側註 | 純 CSS（hidden checkbox + `:checked`）就夠了 |
| 段距 **和** 縮排都做 | 那是 web 的習慣不是文稿的習慣，兩者擇一 |
| 表格直線與斑馬紋 | booktabs 規則：讓眼睛沿著資料走，不是沿著格線走 |

---

## 已知限制

| 項目 | 說明 |
|---|---|
| `smcp` 依賴字型 | 換字型要重驗 GSUB。換成沒有 `smcp` 的 → 靜默變成合成版 |
| 側註用 `vw` | 視窗極寬（>2560px）時側註過寬。原站也有此性質，未改 |
| 斷字品質依瀏覽器 | `hyphens: auto` 的字典由瀏覽器提供，各家結果略有差異 |
| 僅拉丁字集 | subset 為拉丁 + 標點 + 數學符號。中文須另配字型，且 `hyphens` 對中文無意義（要改用 `line-break`）|
| 無語法高亮 | 原站 Prism 的主題色已保留為 `--lx-code-*`，但未附 Prism 本身 |
| `probe-interactive` 空結果 | 原站確實沒有互動元件（`found: []`，已寫檔並註明原因，G-9）|
| `probe-responsive` 無有效斷點 | 原站唯一的 `@media` 是 1050px 的側註折疊，首屏量不到變化。**這是有效結果不是失敗** |
