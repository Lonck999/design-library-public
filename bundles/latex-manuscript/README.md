# LaTeX Manuscript

> LaTeX 文稿排版慣例的設計系統。
> 兩端對齊、自動斷字、首行縮排取代段距、80ch 行長，
> 外加一套只有文稿才有的元件：定理環境、booktabs 表格、頁邊側註。

拆解自 **[LaTeX.css](https://latex.vercel.app/)**，擷取於 2026-09-21。
風格分類 `typeset-flow` —— Library 第 **2** 份。

---

## 三十秒看懂它跟第 1 份（typeset-flow / gwern）的差別

兩份同屬 `typeset-flow`，但抓的是這個分類的**不同半邊**。

| | `typeset-flow`（gwern.net）| **本份**（LaTeX.css）|
|---|---|---|
| 這一份在問 | 字形**特性**能不能 token 化？ | 斷行與對齊的**規則**是什麼？ |
| 核心機制 | `onum` / `smcp` / `ss01` 全站切換 | 🔴 **`justify` + `hyphens` 成對開關** |
| 版面錨點 | `--tf-measure` 70ch | `--lx-measure` 80ch |
| 側註 | float，凸出正文右緣 | float 到**版心外** −20vw，窄螢幕折疊 |
| 段落區隔 | 首行縮排 1.75em | 首行縮排 **1.463rem**（LaTeX 12pt 原值）|
| 特有元件 | 舊體數字整批換 | **定理/引理/定義/證明**、booktabs 表格、列印樣式 |

**互補性不是我覺得，是量出來的**（全庫 44 個 bundle）：

```bash
grep -rl "text-align: *justify" bundles --include='*.css'   # → 0 個
grep -rl "hyphens: *auto"       bundles --include='*.css'   # → 0 個
```

兩個都是 0。這套系統最核心的兩個機制，Library 裡一份都沒有。

---

## 🔴 兩個旋鈕是一組的，不要只開一個

```css
:root {
  --lx-justify: justify;   /* 兩端對齊 */
  --lx-hyphens: auto;      /* 自動斷字 */
}
```

| 開哪個 | 結果 |
|---|---|
| 兩個都開（預設）| ✅ 字距均勻、右緣整齊 —— LaTeX 看起來的樣子 |
| 只開 `justify` | ❌ 長單字撐開字距，出現**河流**（白色縫隙往下流）|
| 只開 `hyphens` | ❌ 右緣本來就參差，斷字只是徒增閱讀成本 |
| 兩個都關 | ✅ 一般的左對齊文章（要關就兩個一起關）|

**為什麼**：兩端對齊是把一行的餘裕平均分配到字間空隙。
遇到不能斷的長單字時，餘裕全部擠進少數幾個空隙 → 河流。
斷字給斷行演算法更多落點，餘裕就分得細、分得勻。

> 這是同一個決定的兩半，不是兩個獨立開關。

---

## 🔴 做這份 bundle 時踩到的坑（同一個坑的第二次）

原站 `style.css` 第 557 行：

```css
.author { font-variant-caps: small-caps; }
```

但**原站自己的 Libertinus woff2 沒有 `smcp`**。
實測它的 GSUB/GPOS feature 只有四個：

```
cpsp  kern  mark  mkmk
```

於是瀏覽器用「縮小的大寫字母」**合成**假小型大寫 ——
筆畫比周圍正文細、字腔比例不對，而且：

- 宣告完全合法 → **瀏覽器不報錯**
- 字型載入成功 → `verify-fonts.mjs` **會過**
- 畫面上真的有變化（只是變化是錯的）→ **截圖看不出來**

| 來源 | glyphs | `smcp` | `onum` | `tnum` |
|---|---|---|---|---|
| 原站 woff2 | 2731 | **✗** | **✗** | **✗** |
| 上游 Libertinus 7.051 OTF | 2793 | ✓ | ✓ | ✓ |
| **本 bundle（自行 subset）** | 1781 | ✓ | ✓ | ✓ |

> 🔴 **這是第二次。** 第一次是 gwern 那份，Google Fonts 的 subset
> 砍掉 `onum`/`smcp`。兩次的失效方式一模一樣：
> **宣告對、字型缺、全程無感。**

### 修法與重跑

```bash
# 從上游 OTF 重新 subset（--layout-features 明確保留）
bash scripts/_subset-latex-fonts.sh

# 🔴 subset 完一定要再驗一次 —— subset 本身也會靜默砍掉 feature
~/.hermes/hermes-agent/venv/bin/python \
  scripts/_lx-font-features.py "bundles/latex-manuscript/assets/fonts/*/*.woff2"
```

⚠️ `LibertinusMono-Regular.woff2` 顯示 `smcp✗ kern✗ liga✗` —— **那是對的**。
等寬字型本來就沒有這些特性（每個字同寬，小型大寫也不合適），
不要看到 ✗ 就去「修」它。

---

## 驗證：31 項實測，不是看截圖覺得對

```bash
cd scripts && node _lx-layout-check.mjs      # → 31/31 通過
```

它量的是 `getComputedStyle` 的實際值，對應 README 每一個宣稱：

| 宣稱 | 實測 |
|---|---|
| 正文兩端對齊 | `text-align: justify` |
| 正文自動斷字 | `hyphens: auto` |
| 版心由 ch 決定 | `.lx-page` = **635px**（80ch @16px + padding）|
| 後續段落縮排 | `text-indent: 23.408px`（1.463rem）|
| h2 之後不縮排 | `text-indent: 0px`（相鄰選擇器自動處理）|
| 側註浮到版心外 | 側註右緣 − 正文右緣 = **+288px** |
| 表格沒有直線 | `td border-left/right = 0px` |
| 碼區絕不斷字 | `hyphens: none` |
| 定理編號由 counter 產生 | `::before content = "Theorem " counter(lx-theorem) ". "` |
| 懸掛縮排 | `text-indent: -20px` + `padding-left: 20px`（兩者相加為 0）|

### 🔴 它抓到過一個截圖看不見的真 bug

第一版寫的是 `.lx-indent-pars p:first-child`。
但側註是**三件一組**（`label` + `input` + `aside`），
排在第一段前面 —— **第一段永遠不是 `:first-child`**，
於是文稿的開頭多了一個不該有的 23px 縮排。

在 635px 的版心裡，23px 的縮排**肉眼看不出來**。
是量出來才知道的。已改用 `> p:first-of-type`。

### 負向對照：證明這支檢查真的會抓

```bash
bash scripts/_lx-layout-selftest.sh
```

往 bundle 植入 **14 個真實缺陷**（關掉 justify、拿掉縮排、
表格加直線、側註不 float、碼區開斷字、counter 拿掉、
版心改成 `100%`…），每一個都必須讓檢查變紅；
還原後必須回到全綠。

> 🔴 只測「該綠時綠」等於沒測 —— 那正是它壞掉時在做的事。

另有 CSS 註解結構的偵測（G-112 型靜默失效）——
**用 repo 既有的那支，不要自己再寫一個**：

```bash
node scripts/_lc-css-lint.js latex-manuscript   # → FATAL 0 / WARN 0
```

⚠️ 寫這份 bundle 時**真的踩到**：`styles.css` 檔頭的說明區塊裡
放了 `/* 兩端對齊 */` 註解 —— CSS 註解在**第一個** `*/` 就結束，
後面的中文全變成裸宣告。

🔴 **而我第一反應是另寫一支偵測腳本，那是錯的** ——
`_lc-css-lint.js` 早就存在（G-112 的產出）。
更糟的是我寫的那支用的正是 G-112 **明文記載為錯誤**的判準
（「註解內出現 `/*`」），跑 `quiet-editorial` 立刻複製出同一個誤報
（它的說明表格裡有網址路徑 `/product/*`，完全無害）。
已刪除，改用既有的那支。
**動手寫工具前先 `ls scripts/`。**

---

## 檔案結構

```
latex-manuscript/
├── styles.css                主入口（@import 六個檔）
├── tokens/
│   ├── colors.css            紙、墨、線（+ 深色 + 列印）
│   ├── fonts.css             🔴 字型 + 四個排版行為旋鈕（核心）
│   └── scale.css             尺標（rem 版面 / em 正文，嚴格分開）
├── components/
│   ├── layout.css            版心、float 側註、折疊、列印
│   ├── components.css        正文流、文稿環境、booktabs 表格、UI
│   ├── motion.css            特徵層（只有狀態回饋）
│   └── components.bundle.js  37 個元件，零相依
├── examples/
│   ├── home.html             一篇完整的文稿
│   └── ui-kit.html           元件總覽 + 旋鈕對照
└── assets/fonts/             Libertinus Serif ×4 + Mono ×1（436KB）
```

---

## 怎麼用

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>

<div class="lx-page">
  <h1 class="lx-title">標題</h1>
  <p class="lx-author">作者名</p>

  <main class="lx-prose lx-indent-pars">
    <p>第一段不縮排。</p>
    <p>第二段自動縮排。</p>
  </main>
</div>
```

| class | 作用 |
|---|---|
| `.lx-page` | 版心 80ch，計數器歸零 |
| `.lx-prose` | 🔴 justify + hyphens + 舊體數字在這一層生效 |
| `.lx-indent-pars` | 開啟首行縮排模式（不加就是段距模式）|
| `.lx-sidenote` | 頁邊側註（float 到版心外）|
| `.lx-theorem` / `.lx-definition` / `.lx-proof` | 文稿環境，編號自動 |
| `.lx-table` | booktabs 表格（只有橫線）|
| `.lx-bibliography` | 懸掛縮排的書目 |
| `.lx-dark` / `.lx-dark-auto` | 強制深色 / 跟隨系統 |

### 深色

原站是 `.latex-dark`（強制）與 `.latex-dark-auto`（跟隨系統）
**兩個 class 並存**，本 bundle 照搬。

⚠️ 為什麼不直接用 `@media (prefers-color-scheme: dark) :root`：
那樣使用者就**無法選擇淺色**了。文稿常常是長時間閱讀或要列印，
系統偏好未必等於閱讀偏好。

⚠️ `probe-theme.mjs` 回報 `dualTheme: false` —— 那是偵測器的已知限制
（它找 `data-theme` 屬性與 storage key，抓不到純 class 切換）。
實際證據是 `styles.css` 裡 `.latex-dark { … }` 共 11 個變數的完整覆蓋。

---

## 這套系統刻意不做的事

| 不做 | 為什麼 |
|---|---|
| 進場動畫、視差、滾動觸發 | 實測原站 `cssKeyframes: 0`、`jsLibs: []` —— 加了就是捏造來源沒有的特徵 |
| 品牌色、裝飾色 | 版面只用紙／墨／線三個值。顏色全拿掉，它還是一眼認得出的文稿 |
| 八倍數間距尺標 | 量到 `baseConfidence: 0.68` 是**對的** —— 這套系統的間距是 rem/em 的分數，不是 8 的倍數。硬套會做出原站沒有的東西 |
| 用 JS 算編號 | 插入新定理時後面要全部往後移。CSS counter 天生會，JS 要重算而且伺服器端算不了 |
| 用 JS 折疊側註 | 純 CSS（hidden checkbox + `:checked` + 相鄰選擇器）就夠了 |
| 段距 **和** 縮排都做 | 那是 web 的習慣不是文稿的習慣。兩者擇一 |

---

## 已知限制

| 項目 | 說明 |
|---|---|
| `smcp` 依賴字型 | 換掉 Libertinus 就要重驗 GSUB（見上面）。換成沒有 `smcp` 的字型 → 小型大寫靜默變成合成版 |
| 側註用 `vw` | 視窗極寬（>2560px）時側註會過寬。原站也有這個性質，未改 |
| 斷字品質依瀏覽器 | `hyphens: auto` 的斷字字典由瀏覽器提供，Chrome / Safari / Firefox 的結果會有細微差異 |
| 僅拉丁字集 | subset 範圍是拉丁 + 標點 + 數學符號。中文需另配字型，且 `hyphens` 對中文無意義（要改用 `line-break`）|
| 無語法高亮 | 原站的 Prism 主題色已保留為 `--lx-code-*`，但沒有附 Prism 本身 |

---

## 重跑全部驗證

```bash
cd ~/AIAgent/design-library

node scripts/verify.mjs latex-css                      # 對照原站
node scripts/check-bundles.mjs latex-manuscript        # 結構與元件
node scripts/verify-fonts.mjs latex-manuscript         # 字型有沒有內嵌
node scripts/audit-render.mjs                          # 對比度（從 scripts/ 執行）
python3 scripts/_css-comment-lint.py bundles/latex-manuscript
cd scripts && node _lx-layout-check.mjs                # 31 項實測排版
```

⚠️ **前四支驗的都是「內部一致性」，不驗來源正確性**（G-7）。
真正驗來源的是 `_lx-layout-check.mjs` 與 `_lx-font-features.py` ——
前者量實際渲染結果，後者讀字型檔內部的 GSUB 表。
