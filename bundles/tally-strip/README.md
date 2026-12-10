# Tally Strip

> **一列是一張選票的分佈。
> 每一段只帶自己的數字；起點、縫、顏色都不必寫進資料。**

拆解自 [2024.stateofcss.com/en-US/features/](https://api.example.com/en-US/features/)（State of CSS 2024，Devographics；monorepo `LICENSE.md` 程式碼 MIT —— 但同檔註明圖片、Markdown、YAML 不在授權內，本份只移植 CSS 做法與調查數字，不帶走任何圖片／文案檔），擷取 **2026-10-30**。
風格分類 `value-drawn` —— **第 2 份（2/2），分類滿額**。

主題檔：[`systems/stateofcss/DESIGN.md`](../../systems/stateofcss/DESIGN.md)（capture slug `stateofcss`，bundle 名 `tally-strip`）

| 預覽 | 檔案 |
|---|---|
| Features（原站 10 列真資料，86 段）| `assets/preview-features.png`（1280）、`assets/preview-features-390.png` |
| 繁中團隊調查（5 列，可換資料）| `assets/preview-survey.png`、`assets/preview-survey-390.png` |
| 強制色彩 | `assets/preview-features-forced.png` |

⚠ **預覽圖沒有人看過**：本機沒有看圖工具，`claude -p` 今晚回 `Failed to authenticate: OAuth session expired`（只有 Lonck 能重新登入）。
我能驗的只有像素統計：1280 寬 features 圖第一列沿水平掃描，得到 `#129DC0`（568→767）、2px 縫、`#129DC0`…、**4px 組縫**、`#AEEFFF`…、`#9A9095` —— 段序、縫寬與 token 一致。**好不好看仍要他看圖回答。**

---

## 這一份補的是 plot-cell 的哪個洞

`plot-cell`（第 1 份）README 的「第 2 份要補什麼」列了三個方向，本份做的是第三個：

| 方向 | 本份 |
|---|---|
| 值從 DOM 屬性讀 `attr()` | ❌ 沒做（候選站全 0，見下） |
| 原生 `<meter>`／`<progress>` | ❌ 沒做（bulma 有 5 條但是單一元件） |
| 🔴 **堆疊／多資料集，每段起點要上游給** | ✅ **本份主題** |

### 原站怎麼做堆疊（實測，不是推測）

```css
.multiexp-cell { position: absolute; left: calc(var(--offset)*1%); width: calc(var(--width)*1%); }
```
```html
<div class="multiexp-cell" style="--percentageValue:34.83; --experienceColor1:#129DC0; --experienceColor2:#129DC0;
     --sentimentColor1:#5ce593; --sentimentColor2:#5ce593; --width:33; --offset:0.3;">
```

`node scripts/_sc-origin-2026-10-30.mjs`（線上，1440 寬）：

| 主張 | 結果 |
|---|---|
| 段長 ＝ 包含塊 × `--width`/100 | 偏差 >1.5px **0/96** |
| 段起點 ＝ 包含塊 × `--offset`/100 | 偏差 >1.5px **0/96** |
| 刻度／格線位置 ＝ 包含塊 × `--xOffset` | 72 個，偏差 0 |
| 負向控制：拿掉行內 `--width` | 長度種類 **67 → 3** |
| 相鄰段不重疊 | 0 處 |
| 段間縫只有兩種 | 段內 ≤0.5：**56**、組間 1.5～2.5：**20**、其他 0 |
| 記錄：段內有文字 | **0/96**（值只在段內 `<span role="img" aria-label="35%">` 的 svg 數字圖） |
| 記錄：`--percentageValue` 被 CSS 讀取 | 內嵌 `<style>` 全文 **0 處**（只給 tooltip JS）|

🔴 **第一版斷言寫錯了一條**：我寫「`offset[i] = offset[i-1] + width[i-1]`（首尾相接）」，紅了 20 處。
回去讀 HTML 才知道：**縫是上游 JS 算進 offset 的**（段內 0.3、組間約 2），`--width` 也已經扣掉縫（`--percentageValue 34.83` → `--width 33`）。
⇒ 改成驗「不重疊、縫只有兩種」，並把「縫寫在資料裡」記成原站特徵 —— 這正是本份要推進的地方。

## 本份的推進

| | 原站 | 本份 |
|---|---|---|
| 每段起點 | 上游算 `--offset`（同列 7～9 個）| **0 個** —— `display:flex`，前一段終點就是下一段起點 |
| 段間縫 | 算進 `--offset`／`--width` | `box-shadow: inset 2px 0 0 0 底色` 畫在段頭，**不佔幾何** |
| 段寬 | `--width`（已扣縫的百分比）| `--value`（原始百分比）／組 `--part`（上游加總）|
| 經驗色 | 每段行內寫 `--experienceColor1/2` | 組的 class（`.ts-group--used` 等）|
| 段內數值 | 無文字 | 段自己是容器，≥3.25rem 才畫字；放不下就只給螢幕閱讀器（不截斷數字）|
| 資料結構 | `div` 絕對定位 | `<ol>` 列 → `<ol>` 組 → `<li>` 段，每段有「用過 · 正面」這類名稱 |

兩層百分比：`.ts-group { flex-basis: calc(var(--part) / var(--total) * 100%) }` × `.ts-seg { flex-basis: calc(var(--value) / var(--part) * 100%) }` ⇒ 段在整條上 ＝ `value / total`。
**`--total` 是軸的刻度（預設 100），不是各段加總** —— 原站有些列加總只有 95.4（有人沒作答），尾端那段空白就是資料。

### 偏離原站

| # | 原站 | 本份 | 理由（python WCAG 實算）|
|---|---|---|---|
| ① | 「沒聽過」`#8B8085` | `#9A9095` | 段內放 `#272325` 字：4.08 → **5.02** |
| ② | 段內無文字 | 有（深色字＋字自己帶段色當底）| 值看得到；`audit-render` 也讀得到字的有效底色 |
| ③ | 情緒中性／負面 `#8B8085`／`#E45959` | `#9A9095`／`#E86464` | 「依評價分組」時整段改填情緒色並放字：4.08／4.34 → **5.02／4.76** |
| ④ | 依分組切換用 JS 換 class | `:has(input[value="sentiment"]:checked)` | 狀態在 radio 上，不在 class 上 |

---

## 驗證

```bash
node scripts/_sc-origin-2026-10-30.mjs      # 原站 9/9
node scripts/_ts-build-2026-10-30.mjs       # 例頁由 components.bundle.js 產生（原站資料直接從 captures/stateofcss/page.html 解析，不手打）
node scripts/_ts-claims-2026-10-30.mjs      # bundle 81/81（features 10 列／survey 5 列 × 1280／768／390）
bash scripts/_ts-negctl-2026-10-30.sh       # 負向控制 16/16（只改 /tmp 副本）
node scripts/_ts-shoot-2026-10-30.mjs       # 預覽圖（viewport 固定 900、captureBeyondViewport，G-196）
```

`_ts-claims` 的斷言：① 段長＝軌道×value/total（≤1px）② 首尾相接 ③ 行內無 `--offset`／`left`／`width` ④ 縫設 0 段寬不變 ⑤a 顯示的字不溢出 ⑤b 字對段色 ≥4.5 ⑤c 字底色＝段填色 ⑥ 格線位置 ⑦ 換資料長度變、DOM 節點數不變 ⑧ 依評價分組細條撐滿 ⑧b 該模式下字對比 ⑨ 每段有名稱 ⑩ 無水平溢出。

### 量測器自己踩到的

| 第一版 | 實際 | 怎麼發現 |
|---|---|---|
| 原站「首尾相接」斷言 | 縫寫在資料裡 ⇒ 20 處假紅 | 斷言紅了才讀 HTML |
| `--total` 寫成各段加總 | 刻度與長條不同尺（768 寬格線偏 2.4px）| ⑥ 紅 |
| 段沒 `overflow: clip` | 藏起來的數值字仍佔排版寬度，390 寬撐出 4～6px | ⑩ 紅 |
| 組是 `display:grid` 預設 `auto` 欄 | 合計文字的 min-content 撐開組 ⇒ 段的 `%` 參照物變大（3.6% 段畫成 32.9px，應 20.4px）| ① 紅 |
| 負向控制植入 JS 卻沒重產例頁 | 量到的是舊 HTML ⇒ ③ 沒紅 | 負向控制自己紅 |
| survey 四列負評都 ≤7% | 負評段的字全被隱藏 ⇒「負面色對字對比」走不到，植入原站 `#E45959` 也綠 | 負向控制 ⑧b 沒紅 → 加一列負評 16% 的資料 |
| `audit-render` 報 ratio 1 | 它讀不到 `::before` 的填色，把字底當成頁面底 | 讓字自己帶段色底，加 ⑤c 保證兩者一致 |

---

## 選站紀錄

承 10-29 `BACKLOG`：候選器 `_cand-valuedraw-2026-10-29.mjs` 兩個已知錯（CDN 樣式表當第三方、F 軸用名字濾掉 `--size`）。
本晚複製成 `_cand-valuedraw-2026-10-30.mjs` 修這兩條，另加 G 軸（`progress`/`meter` 偽元素）與 H 軸（行內百分比寬度），掃 **39 站**（35 站回應、4 站 403/404/429；另 archive.org／imdb 兩站量測器標「抓不到 CSS」，不算 0）。
修完後重跑 chartscss：core 16、F 軸 296（10-29 版記錄是 6 分）—— 修正方向對。

| 站 | core | 判定 |
|---|---|---|
| **`2024.stateofcss.com`** | 12 | ✅ F=93（`--percentageValue`、`--xOffset`）；**同網域 CSS 0/2**（styled-components 全部內嵌 `<style>`，候選器不讀內嵌以外）—— 又是「分數低的才是答案」（G-197 ④）|
| `bulma.io` progress | 12 | ❌ G=5 但只有 `progress` 一個元件 |
| `open-props.style` | 8 | ❌ `--track-fill` 1 處 |
| `nodejs.org`／`metacritic.com` | 7／6 | ❌ 只有 `@property`（C 軸），沒有值變幾何 |
| `github.com` | 4 | ❌ 語言比例條 1 處 |
| `survey.stackoverflow.co` | 1 | ❌ util=431（Tailwind 系 utility）|
| 其餘 28 站 | 0～3 | ❌ |

`check_prior_verdict.py 2024.stateofcss.com`／`stateofcss.com`：**無既有記錄**；全庫 grep `stateofcss|devographics` 0 處。

## 誠實的空洞

1. **原站的「依評價分組」我沒點開看**：本份的 `:has()` 版是依 CSS 規則名（`multiexp-groupedBy-sentiment`）推的形狀，原站切換後實際長什麼樣沒量
2. **原站 tooltip（Radix）沒收**：每段 hover 會出 tooltip，本份只有 `::after` 的 soft-light 亮化沒做
3. **`attr()` 型、`<meter>` 型仍是全庫 0** —— 本分類兩份都沒做（候選站全 0）
4. 段太窄時（< 3.25rem）數值字只給螢幕閱讀器 —— 看圖的人要靠合計列；原站靠 hover tooltip
5. `verify.mjs` 特徵 CSS 2/3：原站唯一一組陰影是 `rgba(0,0,0,0) 0 0 0 0`（全透明零尺寸），KNOWN-ISSUES 10-14 OPEN 的第三站。**讓它紅著**，不為了變綠加假陰影
6. `verify-fonts.mjs` 對本份印「略過」（沒有 `ui-kit.html`，KNOWN-ISSUES 10-28 OPEN 第七份）—— **本份有內嵌字型，那支從沒驗過它**。`audit-render` 有載入兩頁並驗過

## 授權

- 程式碼做法：Devographics monorepo `LICENSE.md` = MIT（`gh api` 回 `NOASSERTION`，原文讀過：MIT 本文＋「圖片、Markdown、YAML 不適用」）
- 字型：IBM Plex Mono、Bebas Neue —— Google Fonts，OFL-1.1，已內嵌 `assets/fonts/`
- `examples/features.html` 的數字是 State of CSS 2024 公開調查結果（來源寫在頁尾）
