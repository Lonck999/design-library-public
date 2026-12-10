# Typeset Flow

> 印刷排版塑形正文流的設計系統。
> token 不是顏色與間距，是**字型的排版行為**。

拆解自 **[gwern.net](https://api.example.com/)**，擷取於 2026-09-20。
風格分類 `typeset-flow` —— Library 第 **1** 份，也是新增這個分類的原因。

---

## 三十秒看懂它跟其他 43 份的差別

| | 其他 bundle | 這一份 |
|---|---|---|
| token 改的是 | 東西**長什麼樣**（色、間距、圓角） | 文字**怎麼被排出來** |
| 識別度來自 | 顏色與形狀 | OpenType 特性與正文流 |
| 拿掉顏色會 | 認不出來 | **完全沒影響**（原站 205 個變數只有 1 個非中性色）|
| 拿掉核心機制會 | 畫面壞掉，看得出來 | 🔴 **看起來完全正常，只是「普通了一點」** |

最後一列就是這份 bundle 最值得講的地方。

---

## 🔴 做這份 bundle 時真的踩到的坑

第一版字型從 Google Fonts 抓，41 個 subset 檔。
檔案有、大小正常、載得進來、`verify-fonts.mjs` 會過。

然後實測字型內部的 GSUB 表：

| 特性 | Google subset | Adobe 上游原版 |
|---|---|---|
| `onum`（舊體數字）| **✗ 沒有** | ✓ |
| `smcp`（小型大寫）| **✗ 沒有** | ✓ |
| `c2sc` | **✗ 沒有** | ✓ |
| `lnum` | **✗ 沒有** | ✓ |

**Google Fonts 的 subset 把這份 bundle 的核心前提整個拿掉了。**

失效方式是最惡劣的那種：

- CSS 照寫 `font-variant-numeric: oldstyle-nums`
- 瀏覽器**不報錯**（那是完全合法的宣告）
- 字型沒有那個 feature，所以**什麼都不會發生**
- 畫面看起來只是「數字長得比較普通」
- `verify.mjs` / `verify-fonts.mjs` / `check-bundles.mjs` **三關全過**
  （字型檔存在、沒有 404、`@font-face` 路徑正確）

這正是 **G-7「驗內部一致性 ≠ 驗來源正確」**的教科書案例 ——
而且比 carbon-enterprise 那次更隱蔽，因為連**畫面**都看不出來。

### 修法

改抓 Adobe / IBM 上游原版，自己 subset，
在 `pyftsubset` 明確傳 `--layout-features` 保留那些特性，
**subset 完再驗一次**（subset 本身也會靜默砍掉 feature）。

```bash
bash scripts/_subset-typeset-fonts.sh                       # 重做字型
~/.hermes/hermes-agent/venv/bin/python \
     scripts/verify-otf-features.py                         # 🔴 驗 GSUB 表
```

### 驗完的結果

| 家族 | 可變軸 | onum | lnum | tnum | smcp | c2sc |
|---|---|---|---|---|---|---|
| **Source Serif 4**（正文）| wght 200-900 + **opsz 8-60** | ✓ | ✓ | ✓ | ✓ | ✓ |
| Source Sans 3（UI）| wght 200-900 | ✓ | ✗ | ✗ | ✓ | ✓ |
| IBM Plex Mono（碼區）| 無（靜態）| ✓ | ✓ | ✗ | ✗ | ✗ |

三個 ✗ 都查過來源，**都不是 subset 弄掉的**：

1. **Plex Mono 沒有 tnum / smcp** —— 上游原版就沒有。
   等寬字型每個字本來就同寬，`tnum` 沒有意義。
2. **Source Sans 3 沒有 lnum / tnum** —— 上游 GSUB 表確實只有 `pnum`。
3. **Source Serif 4 的 ss01 / ss02 被切掉了** ——
   查過內容（`scripts/_inspect-ss.py`）：**ss01 的 26 條規則全是
   西里爾字母的保加利亞在地字形**（И→И.bgr），ss02 是塞爾維亞的 б→б.srb。
   本 bundle 是拉丁範圍，切掉正確。
   ⚠️ 原站 CSS 的 `font-feature-settings: "ss01"` 是給 **code 元素**用的
   （Plex Mono 的 ss01 = 帶斜槓的零），那個**保留著** ✓。

**扛起識別度的 Source Serif 4，六個特性全部都在。**

---

## 怎麼一眼看出特性有沒有生效

打開 `examples/ui-kit.html`，看第一節「OpenType 特性對照」。

> **如果左右兩欄看起來一模一樣，就是失效了。**

正常的話會看到：

- 舊體數字的 `3 4 5 7 9` 有下伸部，高度參差
- 小型大寫的筆畫粗細跟小寫字母一致（對照組的 `text-transform: uppercase` 明顯偏細）

---

## 用法

```html
<link rel="stylesheet" href="styles.css">

<div class="tf-page">
  <main class="tf-prose tf-clear">
    <aside class="tf-sidenote">側註，正文會繞著它流</aside>
    <p class="tf-dropcap tf-intro">首字下沉 + 首行小型大寫…</p>
    <p>後續段落自動首行縮排…</p>
  </main>
</div>
```

### 主要 token（`tokens/fonts.css`）

```css
--tf-numerals-body:    oldstyle-nums proportional-nums;  /* 全站數字型態 */
--tf-numerals-tabular: lining-nums tabular-nums;         /* 表格數字 */
--tf-caps-small:       small-caps;                       /* 全站大寫型態 */
--tf-ligatures-text:   common-ligatures contextual;      /* 正文連字 */
--tf-ligatures-code:   none;                             /* 碼區一定要關 */
--tf-text-indent:      1.75em;                           /* 段落縮排 */
--tf-hyphenation:      auto;                             /* 全站斷字開關 */
--tf-measure:          70ch;                             /* 行長 */
```

改任何一個，全站整批改變，**不必碰選擇器**。

### 主要 class

| class | 用途 |
|---|---|
| `.tf-page` / `.tf-prose` | 版心 / 正文容器（行長 70ch）|
| `.tf-sidenote` / `.tf-sidenote--left` | 側註，float 到版心外，正文繞流 |
| `.tf-toc` | 目錄，float 左側 |
| `.tf-dropcap` | 首字下沉（`initial-letter`，Firefox 自動退回 float）|
| `.tf-intro` | 首行小型大寫 |
| `.tf-hanging` / `.tf-bibliography` | 懸掛縮排 |
| `.tf-verse` | 詩（懸掛 + 不斷字）|
| `.tf-nums-oldstyle` / `-lining` / `-tabular` / `-slashed` / `-frac` | 數字型態 |
| `.tf-smallcaps` | 小型大寫 |
| `.tf-columns` / `.tf-columns--3` / `--rule` | 多欄（**只用於短清單**）|
| `.tf-abstract` / `.tf-asterism` / `.tf-meta` | 摘要 / 星號分隔 / metadata |
| `.tf-btn` / `.tf-btn--primary` / `.tf-input` | UI 元件（無襯線）|

---

## 幾個刻意的設計決定

### 段落之間不空行

改用首行縮排。這是書籍的做法，與網頁常見的「段落空一行」是
**兩套互斥的系統** —— 同時用會變成又空行又縮排，是典型錯誤。

每個區塊的**第一段不縮排**（前面已有標題在分隔），
由相鄰選擇器自動處理，不必加 class。

要空行版本：加 `.tf-prose--spaced`。

### 多欄只用在短清單，不用在正文

正文分欄會強迫讀者上下掃視 —— 紙本可以看到整頁，網頁不行。
原站只把 `column-count` 用在 TOC 與索引，正文從來沒分欄。**照抄。**

### 側註用 float，不用 grid

因為**正文需要繞著它流**，grid 做不到。
這是 float 在 2026 年少數不可替代的用途
（庫裡 43 個 bundle 只有 3 處 float，原站有 699 處）。

### 圓角全 0

`draft.json` 量到 `steps: [0]`、`allZero: true`、樣本加權 1727。
⚠️ 同一份 JSON 的 `base: 8` 是擷取器的**預設回填值不是量到的**。

### 有列印樣式

一個講印刷排版的系統，印出來必須是對的。
原站有 3 處 `@page`，庫裡 0 處。列印時側註回到頁緣、連結印出 URL。

---

## 🔴 主題方向：淺色（與 capture 相反，刻意的）

`theme-modes.json` 報 `dualTheme: false` + `mode: dark`（#161616）。**那是誤判。**

原站用 **JS 注入三組完整的 inline `:root{}`**，不是 `@media (prefers-color-scheme)`，
所以探測器的機制偵測全部落空（`prefersColorScheme: false` / `attrs: []` /
`classes: []` / `storageKeys: []`）。

實際抽出來（`scripts/_gwern-light.py` 可重跑）：

| `:root` 區塊 | 底色 | 變數數量 |
|---|---|---|
| #1 | `#fff` | **205 個（完整）** |
| #2 | `#000` | 205 個（完整，純黑模式）|
| #3 | `#161616` | **只有 8 個** ← 擷取當下 Chrome 帶的是這組 |

第三組**是覆蓋層不是完整主題**。本 bundle 以 205 個變數那組（淺色）為基準 ——
一個講印刷排版的系統，基準必須是紙張。

⚠️ **`verify.mjs` 會報「主題方向與原站 capture 相反」。那是已知且刻意的，不是 bundle 做錯了。**

### 對比校正（G-3）

`scripts/_typeset-contrast.py` 實算（不是估的）：

| 角色 | 原站 | 對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| body text | `#000000` | 21.00 | 原樣 | 21.00 |
| link | `#333333` | 12.63 | 原樣 | 12.63 |
| link:visited | `#666666` | 5.74 | 原樣 | 5.74 |
| link:hover | `#888888` | **3.54 ✗** | `#595959` | **7.00** |
| alert | `#BF1722` | 6.25 | 原樣 | 6.25 |

只有 hover 不合格。⚠️ **原站那個 3.54 在原站是合理的** ——
hover 只在滑鼠停留時出現，且它靠底線變化傳達狀態。
本 bundle 仍校正，因為 bundle 會被用在未必有底線的場景。
原始值存在 `--tf-link-hover-raw`。

🔴 `draft.json` 報「2 個按鈕對比低於 4.5:1」—— 那是**深色主題下**的量測
（擷取器把 toggle 開關的兩態混讀成 `#F1F1F1` on `#F1F1F1`），
不適用本 bundle 的淺色基準，故不沿用。

---

## 已知限制

- **`initial-letter` Firefox 未支援**（2026-09 實況）→ `@supports not()` 退回 float 做法。
- **`font-variant-position` 支援不完整** → `@supports not()` 退回 `vertical-align`。
- **卡片樣本 0 個** —— 原站是純長文站，本來就沒有卡片元件。
  不是擷取失敗，是那個元件在這個設計語言裡不存在。
- **字型只切拉丁範圍**。要中日韓需另外處理（那會讓體積從 704KB 變成數 MB）。
- **`h2`–`h4` 字級是補值**，不是量到的 —— 原站首頁只有 `h1` 30px 與正文 20px 兩級。
  用實測比例 1.5 的開方（≈1.225）往下推，讓階層落在兩個實測端點之間。

---

## 檔案

```
typeset-flow/
├── styles.css                    主入口（@import 五個檔）
├── tokens/
│   ├── colors.css                紙張灰階（最不重要的一層）
│   ├── fonts.css                 🔴 字型 + OpenType 旋鈕（核心）
│   └── scale.css                 尺標（px 版面 / em 正文，嚴格分開）
├── components/
│   ├── layout.css                版面（float 側註、多欄、列印）
│   └── components.css            正文流與元件
├── examples/
│   ├── home.html                 長文頁（側註、下沉、腳註、書目）
│   └── ui-kit.html               元件庫（🔴 含 OpenType 特性對照）
└── assets/fonts/                 7 個 woff2 / 704KB，皆 SIL OFL 1.1
    ├── SourceSerif4/             可變 wght 200-900 + opsz 8-60
    ├── SourceSans3/              可變 wght 200-900
    └── IBMPlexMono/              靜態 Regular / SemiBold / Italic
```

⚠️ **704KB 不是「太大」也不是「太小」** —— 體積差異來自語系與可變軸，
不是健康指標（2026-08-31 已釐清）。這裡刻意**不切多個 unicode-range subset**，
因為可變字型拆檔會讓軸值插值跨檔失效。

---

## 重跑

```bash
# 缺席維度的證據
bash scripts/_gap-2026-09-20.sh

# 抽原站淺色主題變數
python3 scripts/_gwern-light.py

# 抽原站的印刷排版宣告
python3 scripts/_gwern-typo.py

# 對比實算
~/.hermes/hermes-agent/venv/bin/python scripts/_typeset-contrast.py

# 🔴 最重要的一支：驗字型特性真的在
~/.hermes/hermes-agent/venv/bin/python scripts/verify-otf-features.py
```
