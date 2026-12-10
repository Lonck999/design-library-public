# Understudy

> **網頁字型還沒到的那一秒，版面不該跳。
> 替身不是「下一支系統字」，是被改成跟正式字型一樣大、一樣高的系統字。**

拆解自 [lemonde.fr](https://api.example.com/)（Le Monde 首頁），擷取 **2026-10-22**。
風格分類 `metric-matched-fallback` —— **新分類第 1 份（1/2）**。

主題檔：[`systems/lemonde/DESIGN.md`](../../systems/lemonde/DESIGN.md)
（capture slug 是 `lemonde`，bundle 名是 `understudy`）

---

## 這個機制在解什麼

網頁字型要下載。下載完之前，瀏覽器先拿堆疊裡的下一支字排；下載完再換回來 ——
字寬不同、行盒高不同，**整頁跳一次**（CLS）。舊的兩種解法都要放棄東西：

| 舊做法 | 放棄了什麼 |
|---|---|
| JS 監聽 `document.fonts.ready` 再加 class（fontfaceobserver 型）| 跳照樣跳，只是延後 |
| `font-display: optional` | 慢網路的人**永遠**看不到品牌字型 |

Le Monde 的做法：另外宣告一個 `@font-face`，`src` 只寫 `local(Georgia)`，再用四個描述子
把 Georgia 的度量**改成跟正式字型一樣**：

| 描述子 | 改的是 | 對上的是 |
|---|---|---|
| `size-adjust` | 整支字放大縮小 | 平均字寬 ⇒ 折行位置 |
| `ascent-override` | 基線以上留多高 | 行盒上半 |
| `descent-override` | 基線以下留多深 | 行盒下半 |
| `line-gap-override` | 額外行距 | `line-height: normal` 時的行高 |

---

## 為什麼是這站（選站紀錄）

`status.mjs --quota` 的四格缺口（vertical-writing／metric-derived-spacing／cjk-line-breaking 與上週的 presence-driven 已補滿）
前三格 BACKLOG 09-28／10-04／10-06 都已實測封鎖 ⇒ 依 G-19／G-25／G-170 改問缺席維度。

```bash
bash scripts/_gap-2026-10-22.sh                      # 新開八組軸 AC～AJ
node scripts/_cand-fallback-2026-10-22.mjs <url>...   # 候選器（約 60 站）
```

| 軸（AD 組）| bundle | capture |
|---|---|---|
| `ascent-override` | **0** | 55 |
| `descent-override` | **0** | 61 |
| `line-gap-override` | **0** | 41 |
| `size-adjust` | 28 —— 🔴 **其中 26 筆是 `100%`（預設值，G-20 不算）** | 199 |
| 對照：`line-height` / `border-radius` | 587 / 646 | 11627 / 5831 |

⚠️ capture 側那 55 處大多是**產生器輸出**：next/font 的 `__X_Fallback_hash`、Framer 的 `"Inter Placeholder"`、
Nuxt fontaine 的 `"X Fallback: Arial"`（G-188 假陽性一 —— 工具預設行為，作者沒有做決定）。
候選器把它們分流到 `gen` 欄。

| 站 | core | 軸 | 判定 |
|---|---|---|---|
| **lemonde.fr** | **78**（⚠ 初版未去重報 214） | 4/4 | ✅ 替身 **14 條相異宣告／13 個 family**（Antiqua 7 個 family／8 條，Italic 有兩組；Marr Sans 系 6 個 family／6 條）、**每個字重一組**、堆疊引用 161 處、`gen=0` |

⚠️ **數字校正**：開工時 handoff 的 `why` 寫「42 個替身 @font-face」，那是候選器把**三支 stylesheet 裡重複的同一批宣告**全數相加；
capture 的 `styles.css` 是 28 條（重複兩次）、**去重後 14 條**，`document.fonts` 裡也是 28 個 FontFace（同一批載兩次）。
本 README 與 DESIGN.md 的「28 個替身 face」指 `document.fonts` 計數，**相異的設計決定是 14 組**。
| bbc.com | 24 | 4/4 | 第 2 份候選（只有 Reith Sans／Serif 兩組） |
| polygon.com | 20 | 4/4 | 第 2 份候選（Montserrat 2 字重） |
| figma.com | 20 | 4/4 | 第 2 份候選（命名 `figmaSans Fallback`） |
| washingtonpost.com | 18 | 4/4 | 🔴 `Postoni-fallback` 兩條是 `size-adjust:100%; *-override: normal` ＝ 宣告了但沒做事 |
| latimes.com | 16 | 3/4 | 只有 `size-adjust` 沒有 override |
| developer.mozilla.org | 13 | 3/4 | 🔴 `size-adjust:95%` 寫在**正式字型**上不是替身 —— 不同機制 |
| mozilla.org | 10 | 3/4 | 兩組，量小 |

`check_prior_verdict.py lemonde` ⇒ captures/ 無既有記錄；全 repo grep `lemonde` 零命中。

---

## 原站實測（`node scripts/_lm-origin-2026-10-22.mjs`，23/23）

同一串法文、同字級、同寬（300px），排三次：**real**（正式字型）／**fb**（原站替身）／**raw**（替身指向的同一支系統字，不加 override）。

| 堆疊 | 行盒高 real / fb / raw | 段高 real / fb / raw |
|---|---|---|
| The Antiqua B Bold 700 26px | 33 / **33** / 30 | 330 / **330** / 360 |
| Marr Sans Medium 500 16px | 20 / **20** / 18 | 120 / **120** / 108 |
| Marr Sans 400 16px | 20 / 21 / 18 | 120 / 126 / 108 |
| Marr Sans Condensed Semibold 600 14px | 16 / 16 / 16 | 64 / 64 / 64 |

**首頁 24 個標題與導言**（`.ds-card__title`、`.ds-title`、`.ds-chapo`…），把正式字型從堆疊拿掉：

| | 總高 | 跳 |
|---|---|---|
| 正式字型 | 2072 | — |
| 只剩替身 | 2102 | **30px** |
| 沒有替身（直接 Georgia／Roboto）| 2249 | 🔴 **177px** |

### ⚠️ 誠實的空洞

1. **單行寬「只記錄、不斷言」**。第一版斷言「替身的寬比裸系統字更接近」—— Marr Sans 400 紅了
   （替身差 11.36、裸 Arial 差 7.33）。追查：小寫 a–z 與數字替身較近，含空格的整句與大寫反而較遠。
   ⇒ `size-adjust` 是**平均字寬的單一係數**，不可能每種字串都對齊。
   版面跳不跳看的是**折行後的段高**（這組替身差 6、裸 Arial 差 12），所以斷言改放段高。
   🔴 這不是降門檻：段高才是這個機制宣稱要解的東西（G-154）。
2. **Condensed 那組量不到差異**：14px 的 Arial Narrow 本來就跟 Marr Sans Condensed 同行高、同折行數
   ⇒ 那組的 override 在這個字級下沒有可見效果（負向斷言改用「寬差 10.1%」成立，但段高 0 = 0）。
3. **原站的 Marr Sans 400 那組不完美**：段高差 6px（替身 126 vs 正式 120）—— 原站自己的數字也不是零誤差。

---

## 本份的數字是算出來的（不是抄原站的）

原站正式字型 **The Antiqua B** 與 **Marr Sans** 是 Le Monde 委製的商用字型，不可內嵌
（本 repo 會推上 GitHub ＝ 再散布）。所以換成兩支 OFL-1.1：

| 原站 | 本份 | 授權 | 來源 |
|---|---|---|---|
| The Antiqua B（襯線，標題）| **Libertinus Serif** 400／600／italic | OFL-1.1 | 沿用 `latex-manuscript` 已內嵌的檔 |
| Marr Sans（無襯線，內文）| **Source Sans 3**（可變 wght 200–900）| OFL-1.1 | 沿用 `typeset-flow` 已內嵌的檔 |

🔴 **換了正式字型，原站那四個百分比就全部不能用**（那是 Antiqua 對 Georgia 的比）。所以：

```bash
~/.hermes/hermes-agent/venv/bin/python scripts/_us-metrics-2026-10-22.py
```

```
size-adjust       = 正式字型平均字寬 ÷ 系統字平均字寬   （法文字頻加權，含空格）
ascent-override   = 正式字型 hhea.ascent   ÷ upm ÷ size-adjust
descent-override  = |正式字型 hhea.descent| ÷ upm ÷ size-adjust
line-gap-override = 正式字型 hhea.lineGap  ÷ upm ÷ size-adjust
```

- ⚠️ **除以 size-adjust**：override 的百分比是相對**縮放後**的替身字身，不除的話改 size 行盒就漂
- ⚠️ 可變字型先用 fontTools `instancer` 釘在 400／600 再量 —— 字重越粗字越寬，**這就是每個字重一組的原因**
- 🔴 **換正式字型時：改 `PAIRS` → 重跑 → 把印出來的四行貼回 `tokens/fonts.css`。不要用手調。**

---

## bundle 實測（`node scripts/_us-claims-2026-10-22.mjs`，33/33）

| 字重 | 行盒高 real / fb / raw | 段高 real / fb / raw |
|---|---|---|
| Serif 400 18px | 20 / **20** / 21 | 120 / **120** / 126 |
| Serif 600 26px | 29 / **29** / 30 | 261 / **261** / 🔴 360 |
| Sans 400 15px | 20 / **20** / 17 | 100 / **100** / 85 |
| Sans 600 16px | 21 / **21** / 18 | 126 / **126** / 108 |

例頁 `home.html` 13 個元素、三個寬度加總：**只剩替身跳 0px、沒有替身跳 149px**
（390：563→649、768：606→669、1280：427→427）。

⚠️ 1280 寬三個值都是 427 —— 不是替身沒作用，是那個寬度下例頁沒有任何一行剛好卡在折行邊界
（行高固定，只有折行數會改變元素高度）。第一版只量 1280 寬所以兩條紅，改成三寬加總。

### 負向控制（`bash scripts/_us-negctl-2026-10-22.sh`，5/5）

| 植入 | 必須掉的主張 |
|---|---|
| Serif 600 的四個 override 全拿掉 | Serif 600 ② 段高 |
| Sans 400 拿掉 ascent／descent | Sans 400 ③ 行盒高 |
| 🔴 Serif 600 改用 400 那組數字 | Serif 600 **②b 段高差 ≤ 一行** |
| 堆疊刪掉替身 | `auditStacks()` 例頁 0 筆違規 |
| bundle.js 植入 `fonts.ready.then` | 紅線 |

🔴 **第三條逼出一條新主張**：第一版只有「② 替身段高比裸系統字近」——
把 600 換成 400 的數字後段高差 **58px**，仍然比沒替身（99px）近，② 照樣綠。
「比沒有好」不是本份的主張；主張是「**佔一樣的空間**」⇒ 加了 ②b「段高差 ≤ 一行」。

還原：快照逐檔 `cp` 回去、md5 逐位元相同、還原後全綠。

---

## 檔案

```
styles.css                   單一入口（@import 五支）
tokens/fonts.css             🔴 本份識別度全在這支：正式字型、4 個替身、堆疊
tokens/colors.css            雙主題（html[data-color-mode]，原站逐字）
tokens/scale.css             間距／圓角／字級（行高固定長度）
components/layout.css        基礎元素
components/components.css    卡片、大標、按鈕、直播流、三欄對照（教學元件）
components/components.bundle.js
examples/home.html           頭版：大標、導言、三張新聞卡、資訊卡、直播流
examples/ui-kit.html         🔴 三欄對照（正式／替身／沒有替身）＋按鈕＋卡片
assets/fonts/                Libertinus Serif、Source Sans 3（各附 OFL.txt）
```

### 用法

```html
<link rel="stylesheet" href="styles.css">
<h1 class="us-title">…</h1>
<!-- 自己的字型：先算四個數字 -->
<!-- python scripts/_us-metrics-2026-10-22.py（改 PAIRS） -->
<script src="components/components.bundle.js"></script>
<script>console.table(Understudy.auditStacks());  // 應為空陣列</script>
```

### 🔴 三條紅線

1. **替身的 `src` 只准 `local()`** —— 寫 `url()` 就變成另一支要等的字
2. **每個字重一組數字** —— 負向控制③：共用一組，600 的段高差 58px
3. **不要用 JS 等字型**（`fonts.ready.then` 加 class）—— `assertNoFontLoadingHacks()` 會 throw

---

## 偏離原站（逐條）

| 偏離 | 理由 |
|---|---|
| 正式字型換成 Libertinus Serif／Source Sans 3 | 原站字型是委製商用字型，不可再散布 |
| 四個百分比全部重算 | 換了正式字型，原站數字失效 |
| 只做 2 支 × 2 字重（原站 28 個替身）| 例頁只用到這四個；機制相同 |
| `html { font-size: 62.5% }` 不照抄 | 會覆蓋使用者字級偏好；數值換成 16px 基準的 rem，像素相同 |
| 堆疊第三順位寫 `Arial, Roboto`（原站只有 `Roboto`）| `local("Arial")` 找不到的機器才會往下掉，那時 Arial 仍比 UA 預設接近 |
| `.us-btn:disabled` | 補：原站 `.ds-btn` 沒有 disabled 規則 |
| 🔴 深色訂閱鈕字色 `#140f00`（原站 `#fffae5`）| 原站深色那組在 `#b28600` 上 **3.18**、hover `#eab002` 上 **1.87**（`audit-render` 報出、python WCAG 公式複算）—— 原站自己不及格。G-148：角色放錯不是黃不夠深；改用深字後 5.74／9.75 |
| `.us-swap` 三欄對照 | 補：本份的識別度在一般瀏覽下**看不見**（字型載入後替身就退場），必須做一個看得見的元件（同 capline-trim 的 G-6 理由）|

## 量測器的錯（已記 KNOWN-ISSUES）

- `theme-modes.json` 報 `changedVars: []` —— 🔴 **KNOWN-ISSUES 2026-10-14 OPEN 第三站再發**
  （vacant-cell 10-21 是第二站）。深色值全部從 CSS 直接讀（`scripts/_lm-theme-vars-2026-10-22.cjs`）
- `verify-fonts.mjs` 報「Understudy Serif 已載入但無法算繪 ASCII —— 字型檔可能損毀」：
  🔴 **不是損毀**。例頁只用到 Serif 600，400 那個 face 一直是 `unloaded`，
  而 `document.fonts.check('32px "Understudy Serif"')` 問的是 400 ⇒ false（G-151 同源）。
  訊息的推論方向錯了；同一支工具下一行「寬度與 fallback 不同」才是真證據
- `page-patterns.json` 兩個內頁是 `Client Challenge`（bot 擋頁），只採首頁與 `/en`
- 擷取衛生（cron 無目視，以 DOM 探測代替）：`interactive.json` 第 2 筆的背景是 googlesyndication 廣告，依 G-4 不採
