# Presence Slot

> **留白、外框、底色、圖示只在有內容時出現 ——
> 「這裡要不要渲染」交給 UA 的 `:empty`，不交給模板條件或 JS。**

拆解自 [sarasoueidan.com](https://api.example.com/speaking/)（`/speaking/` 與 `/newsletter/`），擷取 **2026-10-20**。
風格分類 `presence-driven` —— **第 1 份（1/2）**，維度本日新增。

主題檔：[`systems/sara-speaking/DESIGN.md`](../../systems/sara-speaking/DESIGN.md)
（capture slug 是 `sara-speaking`，bundle 名是 `presence-slot`）

---

## 為什麼開這個維度（資料，不是印象）

`bash scripts/_gap-2026-10-19.sh`（65 bundle / 76 capture）W 組：

| 軸 | bundle | capture |
|---|---|---|
| `:empty` | **0** | **398** |
| 對照 `line-height` | 579 | 11574 |

10-19 那輪把 R／T／X／AA 四個叢集都實測封鎖了，**唯獨 W 沒實測**。今晚補上。

### 它取代了什麼

```html
<!-- 要取代的做法：模板裡的 if -->
{% if event.workshop %}<span class="tag">{{ event.workshop }}</span>{% endif %}

<!-- 原站的做法：一律輸出槽，空不空讓 CSS 判斷 -->
<span data-presentation>{{ event.type }}</span>
<span data-workshop>{{ event.workshop }}</span>
```

### 與既有分類的分界（G-22）

| | 問的是 |
|---|---|
| `form-stateful`（verdant-form）／10-19 R 叢集（`:placeholder-shown`） | **輸入欄位的值**（`input` 永遠沒有子節點） |
| 🔴 **本維度** | **一般容器的子節點** —— 沒內容時連 padding、邊框、間距都不該留 |
| empty-state 插畫 | 內容設計（「這裡還沒有資料」大圖），不是本維度 |

---

## 選站：約 120 站實測，五站過門檻

```bash
node scripts/_cand-empty-2026-10-20.mjs <url>...   # 可重跑；V=1 印出命中的選擇器
```

計分：①`:empty`＋`display:none` ×2、②`:not(:empty)`＋留白屬性 ×3、③`:has(…:empty)` ×3、④`:empty::before` 有 content ×1。
🔴 先分流三種假陽性（G-188）：utility（反斜線轉義 `.empty\:hidden`）、
第三方套件（WordPress `.components-`、woocommerce、swiper…）、建置 hash（`.awsui_`、`.css-xxxxx`）。

| 站 | core | 軸 | 元件 | 判定 |
|---|---|---|---|---|
| `daisyui.com` | 27 | 2/4 | 4 | 🔴 已是既有 capture（`daisyui`／`daisy-anchor`） |
| `gwern.net` | 22 | 3/4 | 6 | 🔴 已是既有 capture（`gwern-net`） |
| `chrisburnell.com` | 18 | 2/4 | 6 | ❌ 16 條命中規則（8 條相異 × 兩支 CSS 各一份）**全部是 `th:not(:empty)`** —— sticky 表頭一個元件。⚠️ 「元件 6」是腳本拿第一個 class 當元件名的高估，`N=20 V=1` 逐條展開才看出來 |
| `zachleat.com` | 14 | 3/4 | 7 | ⏸ **留給第 2 份**（見文末）。🔴 我第一版寫「網域已有否決記錄」—— 那是照抄 BACKLOG 10-04 第 212 行，**讀原文才發現是誤讀**：`systems/webawesome/DESIGN.md` 那張表是 `@layer` 維度「只有 1 個具名層 ⇒ 不是層序架構」，**不是對這個網域的否決**（G-188 附帶二 beercss 的同型）。已在 BACKLOG 原處加校正 |
| **`sarasoueidan.com`** | **14** | **2/4** | **4** | ✅ **選它**：標籤／status／alert／段落四個元件，`check_prior_verdict` 無記錄 |

其餘核心 < 10：`github.blog` 8、`codeberg.org` 8、`getbootstrap` 6、`canada.ca` 6、
`bram.us` 5、`docs.astro.build` 5、`en.wikipedia` 4、`design.gitlab` 4、`docs.github` 4、
`jeremykeith` 4 …；約 70 站是 0（含 MDN、gov.uk 設計系統、every-layout、cube.fyi、
open-props、shoelace、moderncss、ishadeed、joshwcomeau、heydonworks、a11yproject 等）。

⚠️ **量測器自己出過一次錯（G-171 的形狀）**：第一版用 `Promise.all` 一次打 30 站，
**24 站回 `fetch failed`** —— 那是我自己塞爆連線，不是站掛了。
改成併發上限 4 之後同一批只剩 `w3.org` 的真 403。

---

## 原站的做法（線上 CDP 實測 10/10，可重跑）

```bash
node scripts/_ps-origin-2026-10-20.mjs   # → captures/sara-speaking/presence-origin.json
```

| 落點 | 原站選擇器 | 空的時候（實測） | 有內容時（實測） |
|---|---|---|---|
| 活動類型標籤 | `.event__type.event__type span:not(:empty)` | 寬 **0**、無底（50/120 個） | pill：padding 1.792/8.96px、`#DDDDDD`、4px、大寫、300 |
| 成功訊息 | `[role=status]:not(:empty)` | 盒高 **0** | padding 16、`#D4ECD9`、8px（h 64.8） |
| 錯誤訊息 | `[role=alert]:not(:empty)` | 盒高 **0** | 同上 ＋ `#F6D6D7` ＋ `::before` SVG 警示圖示 |
| 空段落 | `p:empty` | `display:none`、margin 0 | — |

🔴 **清空後回到 0**（負向斷言）—— 不是注入一次就永久長出外框。

### 為什麼 live region 特別需要這個

螢幕閱讀器只播報**已存在的** region 內容變動 —— 動態插入整個 region 常常不會被唸。
所以 region **必須**預先放在 DOM 裡，平時一定是空的。
`:not(:empty)` 讓它平時零佔位、訊息一注入就長出外框 ——
**這是無障礙要求逼出來的設計，不是風格偏好。**

### status 的 `::before` 為什麼要明確關掉

原站寫的是 `content: ""; display: none`，不是「不寫」。
因為 `[role=status][aria-live=assertive]` 會同時命中 status 與 alert 兩組規則，
不關掉的話成功訊息會被套上錯誤圖示。

---

## 🔴 本維度唯一的靜默失敗：只有空白字元 ≠ `:empty`

原站實測：在 `role=status` 裡塞 `"\n  "` ⇒ `:empty` **不成立**、長出 **32px 高的空框**。

- Selectors 4 曾想讓 `:empty` 忽略空白字元，**沒有瀏覽器實作**
- 模板縮排、`<span> </span>`、JSX 的換行都會觸發
- 畫面上就是一個空 pill／空外框，**沒有任何錯誤訊息**

原站自己沒踩到（120 個 span 裡 0 個只有空白，實測）——
它的模板輸出的是 `<span data-workshop></span>` 緊貼。

✅ `PresenceSlot.auditWhitespaceSlots(root)` 專抓這個，`ui-kit.html` ⑤ 有活的示範。
✅ `PresenceSlot.Tags()` 等產生器把 null／只有空白一律輸出成**真正的空字串**。

---

## 主張驗證（19/19）＋ 負向控制（5/5）

```bash
node scripts/_ps-claims-2026-10-20.mjs     # 量 bundle 自己的 computed ＋ 盒子尺寸
bash scripts/_ps-negctl-2026-10-20.sh      # 植入 → 跑 → 逐檔還原 → 再跑
```

主張群：① 標籤槽 ② 訊息區（含注入／清空）③ `p:empty` ④ `:has` 分隔符
⑤ 結構（`:empty` 唯一來源）⑥ 空白字元坑與稽核函式 ⑦ 首頁整頁。
🔴 每組都有**分母哨兵**（G-187：先斷言「真的找到那些元素」，否則 0 個元素時「全部寬 0」空洞成立）
與**負向斷言**（只驗「有內容時長出外框」的話，「永遠都有外框」也會通過）。

| 植入 | 落在哪條主張轉紅 |
|---|---|
| 標籤拿掉 `:not(:empty)` | 空槽：寬 0、無底色 |
| status 拿掉 `:not(:empty)` | 注入前：兩個 region 盒高 0 |
| 拿掉 `p:empty` | 3 個 p、空的那個 display:none |
| 拿掉 `:has` 分隔符 | extra 空 → 分隔符 none |
| components.css 偷放 `:empty` | layout／components 的 `:empty` 是 0 |

還原後 `md5` 逐位元相同、回到 19/19。

### 驗證器自己的 bug（留紀錄）

- 紅線稽核 `assertNoJsPresenceHacks()` 第一版**把自己報成違規**：
  它的 regex 陣列每行尾有 `// el.hidden = !text` 這種說明註解，
  我只剝了 `/* */` 沒剝 `//` ⇒ 稽核器命中自己的說明文字。
  修好之後**補一條負向控制**（植入 `el.hidden = !txt` 必須 throw）——
  否則「沒報」可能只是它什麼都抓不到。

---

## 🔴 量測器的錯（extract 把白底報成黑底）

`extract.mjs` 報：**主題 dark、底色 `#000000`、文字 `#EEEEEE`、對比 18.1**。全錯方向。

| 證據 | 值 |
|---|---|
| 原站 `body`／`html` computed `background-color` | 皆 `rgba(0, 0, 0, 0)`（畫布白） |
| `computed.json` `effectiveBackground` | `rgba(0,0,0,0)`，from `body(fallback)` |
| extract fallback 拿的 `backgrounds[0]` | `rgb(0,0,0)` —— 頁面中段 **1 個** `.slice--black` 區塊 |
| `viewport.png` 像素統計 | `#FFFFFF` **90.0%** / `#000000` 6.2% |
| `full.png` 像素統計 | `#FFFFFF` **84.1%** / `#000000` 10.6% |

這是 G-126（`backgrounds[0]` 不是頁面底色）在 extract 端的再發 ——
extract 191 行的註解寫著「fallback 改用 backgrounds 權重第一名」，
**但當整頁沒有任何元素自己畫底色、只有一塊黑色區塊時，第一名就是那塊黑色**。
已記進 `KNOWN-ISSUES.md`（2026-10-20 OPEN）。本 bundle 的色值**不讀 draft.json**，
全部來自線上實測 `presence-origin.json`。

### 原站引用了但從未定義的變數

| 變數 | 引用處 | 實際生效（computed） | 本份怎麼寫 |
|---|---|---|---|
| `--secondary-text-color` | `.event__location` 等 | 繼承 → `#000` | `--ps-ink-secondary: var(--ps-ink)` |
| `--dark-text-color` | status／alert 文字 | 繼承 → `#000` | 直接 `var(--ps-ink)` |
| `--body-background-color` | `.event` 底 | 無效 → transparent | 不畫底 |
| `--step--1` | pill 字級 | 無效 → 繼承 0.875em（17.92px） | `--ps-step--1: 0.875em` |
| `--outline-color` | 有定義、**`var()` 引用 0 處** | 焦點實際是黑色雙線 | 照實際 |

🔴 **寫實際生效的值，不補一個原站沒有的值。**
⚠️ 我第一版把焦點寫成 2px 品牌粉 outline —— 那是從 `--outline-color` 這個**變數名推測**的。
`verify.mjs` 報「特徵 CSS 缺 hover/focus」才回頭查，實際生效的是
`outline: black double 9px; box-shadow: 0 0 0 6px #fff`。
同一輪我還順手寫了一條 `a:hover { text-decoration-thickness: 2px }`，**原站沒有**，已刪。

---

## 誠實的空洞（不藏）

### ① 存在驅動的表面，非文字對比全部不到 3.0

```bash
python3 scripts/_ps-contrast-2026-10-20.py
```

| 表面 vs 畫布 | 對比 | WCAG 1.4.11 |
|---|---|---|
| pill `#DDDDDD` | 1.36 | ✗ |
| status `#D4ECD9` | 1.25 | ✗ |
| alert `#F6D6D7` | 1.35 | ✗ |
| header 分隔線（23% 黑合成 `#C4C4C4`） | 1.74 | ✗ |

文字對比全部過：最低是 skip-link 黑字 on 品牌粉 **6.26**。
這些是**原站的值，照抄不改**（改了就不是拆解）。
⚠️ 這幾個表面的識別只靠底色，**強制色模式下底色會被抹掉** ⇒ 跟內文分不出來。
處置：`@media (forced-colors: active)` 補 `1px solid CanvasText` 邊框（`--ps-presence-edge`）。

### ② 第 4 軸「父層看子層」原站沒有

`:has(> x:empty)` 原站 0 處 —— 它的四個落點全是「元素看自己空不空」。
`presence.css` ④ 與 `ui-kit.html` ④ 放了最小實作（meta 列的分隔符），
**明確標示非原站**。

### ③ 間距與字級是流體的，單點量不準

原站用 Utopia 式流體尺標（`--space-*` 在 320～1140px 之間插值）
與 `calc(.2vw + Nrem)` 字級。extract 報「間距基數 4、信心 0.69」是 1440 寬的切面。
本份照原站寫成 `clamp()`，**不四捨五入成 4 的倍數**。

### ④ h2 有兩個量測值

`draft.json` 報 h2 36.064px，我線上量 39.808px。都對：
本頁可見的 4 個 h2 裡 3 個是 39.808（`2.488rem`），
只有 `.slice__title` 是 36.064（`--step-4`）—— extract 挑到的「代表」剛好是那個例外。
`DESIGN.md` 寫 39.808。h1 在本頁是 `.visually-hidden`，47.776 是它的 computed 值。

---

## 來源乾淨度（G-7）

- 第一方 CSS 2 支（`styles.css`、`lite-yt-embed.css`），40KB；跨域 1 支是 Google Fonts 且**回 400 從未生效**
- 樣本：按鈕 2、卡片 0（`sampleHealth` 兩條 warning）——
  🔴 這站確實是內容站：capture 自己判「原始碼線索 0 個 —— 數量吻合，可能是小站」，
  而**本份的識別度不在按鈕與卡片**，在 `:empty` 規則；那四個落點已逐一在線上量過
- 第三方名稱（mkto／geo-／onetrust／truste_／intercom）在 `computed.json` 0 次命中
- `viewport.png`：交給 Claude（`claude -p` ＋ Read）逐項看圖 —— 無 modal／cookie 橫幅／聊天機器人；
  頂部黑底公告條是版面的一部分。像素統計白 90.0%
- `page.html` 帶連字號的自訂元素標籤 **0 個**（`grep -o '<[a-z]+-'`）⇒ 不是 Web Components 站
- G-143：`check_prior_verdict.py sarasoueidan.com` 無既有記錄；
  `_cand-pref-2026-09-29` 掃過它但那是別的維度（`prefers-*`）量為 0，不是否決

---

## 檔案結構

```
presence-slot/
├── styles.css                    單一入口（@import 五支）
├── tokens/
│   ├── colors.css                單一淺色主題 ＋ forced-colors 邊框
│   ├── scale.css                 流體字級與間距
│   └── presence.css              🔴 :empty 的唯一來源 —— 本份的識別度
├── components/
│   ├── layout.css                基礎元素（不准有 :empty）
│   ├── components.css            元件骨架（不准有 :empty）
│   └── components.bundle.js      產生器 ＋ 空白字元稽核 ＋ announce()
├── examples/
│   ├── home.html                 演講頁（12 個槽 4 個空）＋ 訂閱表單
│   └── ui-kit.html               五個落點逐一示範（含空白字元坑）
└── assets/preview-*.png
```

## 怎麼用

```html
<link rel="stylesheet" href="presence-slot/styles.css">

<!-- 槽一律輸出，空的就留空（不要縮排、不要空格） -->
<p class="ps-tags"><span>talk</span><span></span></p>

<!-- 訊息區預先放好，平時零佔位 -->
<div role="status" id="ok"></div>
<div role="alert"  id="err"></div>
<script>PresenceSlot.announce(document.getElementById('ok'), '已儲存。');</script>
```

### 🔴 三條紅線

1. **不要用 JS 判斷空不空**（`el.hidden = !text`、`cond && '<span>'`）—— 那就是本份要取代的
2. **槽裡不可以有空白字元** —— 用 `auditWhitespaceSlots()` 在開發時掃一次
3. **不要動態建立 live region** —— 預先放好，只改它的內容

---

## 第 2 份要補什麼

本份四個落點全是**「元素看自己空不空」**。第 2 份應該補：

- 🔴 **父層看子層**（`:has(> x:empty)`）的真實案例 —— 本份只有標示非原站的最小實作
- 🔴 **空狀態提示**（`:empty::before { content: "尚無資料" }`）—— 本份 0 處
- 🔴 **首選 `zachleat.com`**（core 14、3/4 軸、`check_prior_verdict` 無記錄）：
  它有本份缺的那一軸 ——
  `.rail-toc table-of-contents:has(.top5:last-child, ol:empty) > * { display:none }`
  （目錄是空的就整塊收掉）、`dl.nextprev dd:empty`（沒有上／下一篇時那格變成停用樣式，
  **空狀態不是藏起來而是換成另一種外觀**，這是本份沒有的第三種處置）。
  ⚠️ 它的 CSS 用 nesting（`&:empty`），`_cand-empty` 的正則拆不出父選擇器 ——
  做之前要用 CDP 走 CSSOM 重量，並確認那些空狀態**在真實頁面上真的出現**
- 候選：`gwern.net`（已是既有 capture，`.TOC:empty`、`#sidenote-column-*:empty` 4 條 ＋
  `:not(:empty)` 條件留白 4 條，但不能重做 —— 只能當對照）；
  `chrisburnell.com` 的 `th:not(:empty)` 是 sticky 表頭的空角落格處理，量太集中但概念獨特
- ⚠️ 不要拿「有 `p:empty { display:none }` 一條」的站來填 —— 那是 reset 不是設計（`css-tricks`、`github.blog` 都是這種）
