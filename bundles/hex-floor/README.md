# Hex Floor

> 色盤只有 hex（地板）；分級發生在色盤上面那一層「色階別名」：`--blue-600: var(--color-blue-600)`，P3 螢幕再把 `--blue-600` 換成 `oklch()`。只換 sRGB 畫不出來的那幾階（20／79），灰與黃一階都不換；元件只讀角色、角色只讀色階，**沒有人直接讀色盤**。

風格分類 `gamut-graded` —— **第 2 份（滿額 2/2）**。拆解自 [planetscale.com](https://api.example.com/)（PlanetScale 首頁），擷取 2026-12-03，深色為主、淺色走原站 `:root` 那一組角色。capture slug `planetscale-gamut`，DESIGN.md 在 `systems/planetscale-gamut/`。

## 看圖

| 檔案 | 內容 |
|---|---|
| `assets/preview-ui-kit.png` | 1280 寬深色整頁 |
| `assets/preview-light-1280.png` | 1280 寬淺色整頁 |
| `assets/preview-phone-390.png` | 390 寬深色整頁 |

⚠ **截圖看不到升級**：headless Chrome 截圖是 sRGB。要看 P3 那一組，在 P3 螢幕（近幾年的 Mac、iPhone）開 `examples/ui-kit.html` —— 「One hex floor, one oklch lift」那區會寫「這台螢幕拿到的是 P3 升級值（oklch）」，分級的 20 格印出 `oklch(…)`、不分級的 6 格照舊 `rgb(…)`。

示範品牌（Shardwell）、客戶名、數字都是虛構的；版面照原站首頁的區塊順序（公告 → 標題 → 客戶牆 → 引述 → 分頁面板＋架構圖 → 指標 → `*` 清單 → 頁尾）。字是系統等寬（原站也是），不載字型檔（`.no-webfonts`）。

## 用法

```html
<html class="dark">                        <!-- 深色；class="light" 或不掛就是淺色（不掛時跟 prefers-color-scheme）-->
<link rel="stylesheet" href="styles.css">
<a class="hf-btn" href="#">Get in touch</a>
<aside class="light">…</aside>              <!-- 主題孤島：裡面拿淺色那一組角色，照樣分級 -->
```

新增一階：`tokens/palette.css` 加 `--color-teal-500: #…`（hex）、`tokens/gamut.css` 地板加 `--teal-500: var(--color-teal-500)`；**只有 sRGB 畫不出來時**才在條件裡加 `--teal-500: oklch(…)`。元件要用就加一個角色 `--hf-x: var(--teal-500)`。⚠ 兩個 token 檔是產生器輸出（`node scripts/_hf-tokens-2026-12-03.mjs`），要改就改產生器。

## 跟第 1 份 `gamut-lift` 的分工

| | gamut-lift（resend.com）| hex-floor（本份）|
|---|---|---|
| 分級的是什麼 | 透明度階 `-a1`～`-a12`，alpha 跟著換 | **實心色階** `-50`～`-950` |
| 地板在哪 | 每個 token 自己的 hex | **別名層** `var(--color-*)`；hex 在下面的色盤層，分級不碰色盤 |
| 升級寫法 | `color(display-p3 …)` | `oklch(…)` |
| 誰分級 | 每組都分（Resend 自有灰除外）| **只分 sRGB 畫不出來的**：灰 0/12、黃 0/11、紅 2/10、橘 3/11、綠 7/11、藍 5/11、紫 3/11 |
| 防的漏洞 | 主題孤島拿到根上的值 | **繞過別名直接讀色盤** ⇒ 那個地方永遠不升級 |

## 為什麼這樣做

| 決定 | 原站 | 本份 |
|---|---|---|
| 三層 | 色盤 `--color-blue-600: #0b6ec5` → 色階 `--blue-600: var(--color-blue-600)` → 角色 `--text-blue: var(--blue-600)`（深色 `--blue-400`）| 同；角色改名 `--hf-*` |
| 分級在哪一層 | 1 個 `@media (color-gamut: p3)`，24 個自訂屬性、0 個一般屬性，**全在色階層** | 1 個，20 個（H7a）|
| 色盤私有 | 🔴 扣掉別名區塊，**113 處直接讀色盤**，其中 64 處讀的那一階有分級 ⇒ 拿不到升級（h1 左側橘線 `var(--color-orange-500)`、按鈕焦點框 `--color-blue-500`…）；按鈕底卻經過別名 ⇒ **P3 螢幕上 h1 的橘與按鈕的橘是兩個值** | 角色＋元件＋示範頁讀 `var(--color-…)` 0 處（H3）；h1 左線＝按鈕底＝圖例橘點，8 種組合都相同（H9）|
| 只分級畫不出來的 | 24 個升級裡 4 個換回 sRGB **沒有超出**：purple-600 ΔE 6.72、purple-700 10.14、blue-900 3.58、green-200 1.18 —— sRGB 畫得出來，卻讓 sRGB 螢幕拿另一個色 | 那 4 個不收，兩種螢幕都拿 hex；收的 20 個每個都超出 sRGB（H6）|
| 升級只動彩度 | 24 對 \|ΔL\| 最大 0.002、\|Δh\| 最大 0.1° | 逐字照抄（H5）|
| 兩層條件 | 只有 `@media`，**沒有 `@supports`** | 補 `@supports (color: oklch(0% 0 0))`：認得 color-gamut、不認得 oklch 的瀏覽器會把 token 換成算不出來的值，computed 退成**父層繼承值**、不是地板（H7b 量到）|
| 地板／升級選擇器 | 地板 `:root, .invert-color-mode`、升級 `:root, .light, .dark .invert-color-mode`（不一致；首頁 0 個 `.invert-color-mode`，量不到後果）| 兩段都只寫 `:root`：色盤不分主題，別名在根上解析一次、往下繼承就是同一個值 |
| 角色選擇器 | `:root`、`.dark, .invert-color-mode`、prefers-color-scheme 各一段 | `:root, .light`／`.dark`／`prefers-color-scheme: dark` 的 `:root:not(.light)` —— 深色頁裡的 `.light` 孤島拿淺色角色（H8）|
| 別名孤兒 | `--red-50: var(--color-red-50)`，色盤沒有 red-50 ⇒ 解析不到 | 不收 |
| 主按鈕字 | 白字 on `#F35815` ＝ 3.3（extract 的低對比警告）| `--gray-900`（H11 量，深淺都過 4.5）|
| 焦點框 | `--color-blue-500`（色盤、淺色底 2.86）| 淺色 blue-600（4.97）、深色 blue-500（6.32），讀色階會升級（H12）|
| 字 | 系統等寬 `ui-monospace, SFMono-Regular, …`；h1～h3 都 16px，層級靠字重、底線、橘線 | 同；不載字型 |

## 這個做法的極限（量過的）

- **只在 P3 螢幕上有差**：sRGB 螢幕上本份與「只寫 hex」一模一樣。差多少：收進來的 20 個升級與地板 ΔE（OK ×100）中位 2.99、最大 4.48（green-600）；只動彩度（`V=1 node scripts/_ps-orig-2026-12-03.mjs` 逐階印）
- **headless 截圖與大部分檢查工具看不到升級**：主張全部用 CDP `Emulation.setEmulatedMedia` 的 `color-gamut` 模擬量
- **「只分級畫不出來的」會讓某些高彩階不分級**：原站未分級的有彩階裡 C ≥ .15 的有 7 個（red-700 .202、orange-400 .176…）—— 它們在 sRGB 內，沒有「更飽和的同一個色」可以換；要更鮮就是換一個色，那是設計決定，不是色域分級
- **色盤私有靠紀律，不是機制**：CSS 沒有私有變數；H3 是在原始碼上數 `var(--color-`，新增元件時要守

## 驗證

| 指令 | 結果 |
|---|---|
| `node scripts/_hf-claims-2026-12-03.mjs` | 主張 19/19（2 寬 × 2 主題 × 2 色域＋原始碼＋反事實）|
| `node scripts/_hf-negctl-2026-12-03.mjs` | 負向控制 17/17（scratch 副本植入、repo md5 前後相同、code_freeze_guard 全程未變） |
| `node scripts/_hf-tokens-2026-12-03.mjs --check` | `tokens/palette.css`、`tokens/gamut.css` ＝ 產生器從原站抄出的值 |
| `node scripts/_ps-orig-2026-12-03.mjs` | 原站統計（上表的數字；`V=1` 逐階）|
| `node scripts/_gm2-live-2026-12-03.mjs <url>` | 選站量測器（GVARS 分 a／s／o）|

主張第一輪紅 1 條：H12l 淺色焦點框 blue-500 對 `#FAFAFA` 2.86（**bundle 錯**，照抄了原站的值）→ 淺色改 blue-600。負向控制第一輪 13/16、第二輪 16/17：`grade-yellow`（把黃加進升級）兩輪都沒讓 H2b 紅 —— H2b／H2 的「哪些該分級」是從受測的 gamut.css 讀的，植入改了它、量的範圍就跟著改（改成從 capture 算，並加 H6b）；`panel-click-only` 綠 —— 本份色票不分主題，observer 對面板冗餘，H13 改成色域與主題兩條路徑分開量；`drop-floor-alias` 植入字串沒打到（G-231）。看圖第二意見（`claude -p`）兩輪：版面只佔左邊（改：格狀元件吃滿容器、文字仍 80ch）、圖例 4 色但長條只有 2 色（改：每個時間點 4 根）、窄寬度 5 格剩 1 格孤零零（改：最後一格跨滿）、淺色頁最淺色票看不出邊界（改框色）、色票「不分級」標記黏在名字後（改成兩組標題）；h2 加底線、h1 偏小、分頁反白、`*` 清單、客戶牆格線 —— 都是原站就這樣，不改。第二輪它說「390 寬指標卡與頁尾最後一格落單、右半空著」「長條 2～3px 分不出顏色」—— 量了（390 寬 CDP）：最後一格寬 356＝跨滿兩欄、長條 48 根各 5.1px，前兩條不成立、不改；第三條是密度取捨，不改。
