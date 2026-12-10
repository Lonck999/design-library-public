# Omnira Tactical HUD

> 軍武抬頭顯示器的語彙套在作品集上：**純黑底、單一橘色、全站零圓角，
> 而且沒有任何一個矩形是真的矩形** —— 按鈕與面板的外框都是四角斜切的八邊形。

拆解自 [omnira.framer.website](https://api.example.com)，`capturedAt: 2026-09-09T03:10Z`。
**四頁全抓**：`/`、`/about`、`/works`、`/contact`，四支 probe 全數跑過。
風格分類：`dark-tech`。

---

## 這套系統在做什麼

它的說服力不來自配色或字級 —— 黑底加橘色到處都是。**識別度全在切角上。**

原站九顆按鈕的 `borderRadius` 實測是 `svg-shape`，不是任何 px 值：
外框是一條 SVG `<path>` 疊在元件上。讀出 path 的幾何，是四角各斜切 6px
（小尺寸元件切 4px），推得比例約 `height / 7.3`。

**把切角換回直角或圓角，它立刻變成一個普通的深色作品集。**

本 bundle 用 `clip-path: polygon()` 重現，零 JS、零額外 DOM。

| 適合 | 不適合 |
|---|---|
| 技術產品、遊戲、資安、航太、硬體、開發工具的行銷頁 | 長文閱讀、後台表格、需要親和感的消費性產品 |

Orbitron 全大寫超過三行時可讀性會急速下降，這不是缺點，是它的用途邊界。

---

## 快速上手

```html
<!-- 必要 -->
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">

<!-- 選配：動作層。不載入照樣完整，只是不會動 -->
<link rel="stylesheet" href="motion/motion.tokens.css">
<link rel="stylesheet" href="motion/motion.css">

<!-- 選配：元件產生器 -->
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = OmniraHUD.Button({ label: 'VIEW WORKS' });
el.appendChild(OmniraHUD.create.Panel({ title: 'STATUS', body: '…', scan: true }));
OmniraHUD.motion.observe();   // 捲到才進場
```

範例頁：`examples/ui-kit.html`（全元件）、`examples/home.html`（實際版面）

---

## 🔴 識別度在哪

### 1. 切角八邊形

`--om-chamfer: 6px` / `--om-chamfer-sm: 4px`，套 `.om-chamfer` 或直接用元件 class。

⚠ **描邊版本不能加 `border`** —— `clip-path` 會把邊框一起削掉。
外框鈕用雙層偽元素做假描邊：`::before` 是切角橘塊、`::after` 是 `inset: 1px` 的黑塊，兩者相減。

`.om-chamfer--notched` 是頂邊帶凹槽的版本，原站只用在最大級 CTA（339×48）上。

### 2. 全站零圓角

實測 `border-radius: 0px` 出現 **3792 次**（四頁：2835 / 1222 / 717 / 3792），
非零值只有 15 個 pill，全部是頭像與狀態圓點。

**在這套系統裡加圓角等於破壞識別，哪怕 2px。**

### 3. 一個彩色，四階透明白

| token | 值 | 用途 |
|---|---|---|
| `--om-accent` | `#FF9800` | 唯一彩色。對黑底 9.74，橘底黑字 9.74，**兩向皆過 AAA** |
| `--om-ink` | 白 100% | 標題 |
| `--om-ink-muted` | 白 70% | 內文 |
| `--om-ink-faint` | 白 30% | 裝飾、停用態。**對比 2.46，禁用於正文** |
| `--om-border` | 白 10% | 分隔線、面板描邊 |
| `--om-surface` | 白 5% | 面板底、輸入框底 |

`--om-status` `#80B82C` 只代表「線上／可接案」，**不是第二強調色**，全站僅一處。

⚠ 因為底色是純黑，強調色不必拆成「當底色」與「當文字色」兩組
（一般深色系統的規則在這裡剛好不適用）。

### 4. 兩支字體，分工零重疊

| stack | home | about | works | contact | 用途 |
|---|---|---|---|---|---|
| Chakra Petch | 178 | 179 | 81 | 52 | 內文、按鈕、標籤 |
| Orbitron | 46 | 37 | 31 | 13 | **只給標題**，一律 uppercase |

🔴 **字距實測全部是 `0em`。** 科技風的慣例是給大寫標題加寬字距，
但 Orbitron 字身本來就寬，再加會讓標題散掉。**不要自作主張加 letter-spacing。**

兩支皆 OFL 授權，已內嵌於 `assets/fonts/`（70KB，9 檔），零外部請求。

### 5. 沒有卡片

四頁的卡片樣本都是 0，**已查證屬實**：`<article>` 0 個、`shadow-*` 工具類 0 個。
作品項目是「滿版圖 ＋ 圖下一行字」，沒有卡片容器。

**所以 `Card` 與 `Panel` 在本 bundle 是同一個東西** —— 忠於原站，不是漏做。

---

## 動作語言

> 動作的語彙是**儀器**，不是有機體。判準一句話：**儀表板上的東西不會 Q 彈。**

| token | 值 | 用途 |
|---|---|---|
| `--om-dur-ui` | `0.18s ease` | hover / 尺寸 / 底色變化 |
| `--om-dur-enter` | `0.14s ease-out` | 進場，位移僅 8px（浮現，不是飛入）|
| `--om-dur-travel` | `0.65s cubic-bezier(.76,0,.24,1)` | 版面級轉場，前後極慢中段極快 |
| `--om-dur-draw` | `1.2s ease-in-out` | SVG 路徑描繪 |

⚠ **`0.18` / `0.14` 這種非整數是原站實際值。** 四捨五入成 `0.2` / `0.15`
會讓互動手感變鈍 —— 這套系統的「銳利」有一半來自它比慣例快一點。

⚠ **不要改成 `transition: all`** —— 那會連 `clip-path` 一起補間，切角在動畫中會抖動變形。

### 可用的 class

| class | 效果 |
|---|---|
| `.om-enter` ＋ `.is-in` | 進場浮現。用 `OmniraHUD.motion.observe()` 自動加 `is-in` |
| `.om-stagger` | 子元素交錯進場（上限 6 個）|
| `.om-draw` | SVG 路徑描繪。`<path pathLength="1">` 免 JS 量長度 |
| `.om-scan` | 掃描線由上而下掃過面板 |
| `.om-travel` | 大位移轉場 |

### 三層降級

```
motion.tokens.css   只宣告變數，零副作用
motion.css          純 CSS 動效，不載入照樣有完整版面
components.bundle.js 的 motion.*  只負責加 class，不持有任何動畫參數
```

**移除動作層，版面／配色／字體／切角全部正常，只是不會動。**

### ✓ 與 ✗

**✓** 直線、等速、瞬間到位、掃描線、路徑描繪
**✗** 彈跳、回彈、緩慢淡入、放大縮小、旋轉

---

## 版面

- 容器 `max-width: 1400px`（四頁一致）
- 間距基數 **4**（信心 0.73–0.77），尺標 `4/6/8/10/12/16/20/24/32/64/96`
- 作品網格 `repeat(3, minmax(50px, 1fr))`

**RWD 實測**（四支 probe 之一，非推測）：

| 斷點 | 變化 |
|---|---|
| `1199.98px` | 一行欄數 2 → 3 |
| `809.98px` | 37 條規則，但首屏無可量測變化 |

欄數 390/768/1440：home `2/2/3`、works `3/2/3`、about 與 contact 皆 `2/2/2`。
**三個尺寸全部零橫向溢出。**

⚠ `.om-container` 只管左右內距、`.om-section` 只管上下 ——
若把 section 寫成 `padding: X 0`，會把 container 的左右內距蓋成 0，內容貼到視窗邊緣。

---

## ⚠ 不提供淺色模式

原站實測 `dualTheme: false`、`prefersColorScheme: false`、無主題 class、無 storageKey ——
**它根本沒有切換機制**。

更重要的是：這套系統的識別建立在純黑底上。翻成白底後四階透明白層次全部失效
（透明白疊在白底等於不存在），整套就散了。

需要淺色的專案請選別的 bundle，**不要改這個**。

---

## 已知偏離原站之處

| 項目 | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| 切角實作 | SVG `<path>` 疊層 | `clip-path` ＋ 雙層假描邊 | 零 JS、零額外 DOM |
| hover 樣式 | JS 驅動，CSS 抓不到 | 自行設計 | 無來源可忠實複製，已標示 |
| 掃描線、狀態點脈動 | JS 驅動 | 純 CSS 自訂 | 同上 |
| 連結樣式 | 抓到的是 Framer 徽章 | 自行設計 | 見下方污染說明 |
| 焦點框 | 未實測到 | 2px 橘框 ＋ 2px offset | 可及性 |
| Framer 浮水印徽章 | 有 | 移除 | 第三方，非設計系統 |
| 淺色模式 | 無 | **不做** | 見上 |

---

## ⚠ 擷取器對本站的四處誤判（已人工推翻）

這四筆若照抄進系統會直接污染，**而且它們都「看起來很合理」**。

**1. `__framer-loading-spin`** —— draft 寫「務必寫進特徵 CSS」。
查 `animationRules` 的選擇器是 `#__framer-editorbar-loading-spinner` ——
**Framer 編輯器工具列的載入轉圈**，不是這個站的動畫。這個站沒有任何自訂 keyframes。

**2. accent 候選 `#0000EE`** —— 瀏覽器預設連結藍。
來自「Create a free website with Framer」浮水印徽章，
連帶讓 `typography.elements.a` 整組（`sans-serif` / 12px）作廢。

**3. 「hover/active 有位移或縮放」** —— `interactionStates` 抓到的十幾條規則
全是 `--framer-link-hover-*` 變數樣板，層層 fallback 最後解析回原值，**等於沒有樣式**。

**4. 「使用 JS 動畫函式庫（gsap, three）」** —— 那兩個字來自 About 頁的**技能清單文字**
（`Figma, Framer, GSAP, SPLINE, THREE.JS, WEBFLOW`）。
這是 `capture.mjs` 的偵測 bug，已於 2026-09-09 修正為「只認 `<script src>` 與全域變數」。

> 這四筆全部記進 `AGENT-LESSONS.md`（G-34）與 skill
> `design-system-extraction` 的「站台建置器的樣式污染」章節。

---

## 驗證狀態

```
verify.mjs        色彩 2/2 ΔE=0　排版 4/4　圓角通過　特徵CSS 3/5（2 筆誤判已查證）
design.md lint    errors 0 / warnings 7（orphaned-tokens，雙層寫法的預期行為）
verify-fonts      ✓ 零外部字型請求　✓ 無 404　✓ 兩支字型確實生效
preflight         ✓ 四支 probe 到齊
motion（CDP 實測） token 六值正確　button 六屬性 0.18s　enter translateY(8px)
                  reduced-motion：token 歸零、循環動畫 animation: none
```

⚠ **`verify.mjs` 的兩筆「特徵 CSS 沒生效」是誤判**：
一筆是原站不存在的 inset 陰影（來源同誤判 1），
一筆是 `.status-dot` 的光暈 —— 探針頁沒有這個元件，不是選擇器錯。

---

## Do's and Don'ts

**Do**
- 標題全大寫、Orbitron、**不加字距**
- 所有互動元件套切角，尺寸 = `height / 7.3`
- 層次一律用透明白疊在純黑上，**不要調新的灰色 hex**
- 大寫小標搭 12px `.om-label`，這是「這是資料」的訊號
- 橘色克制使用：**一頁最多兩處實心橘**

**Don't**
- ✗ 加圓角（哪怕 2px）
- ✗ 用陰影做層次（原站 `shadows` 只有兩筆，且都是 Framer 內部元件的）
- ✗ 給大寫標題加 `letter-spacing`
- ✗ 用 `--om-ink-faint` 排正文（對比 2.46）
- ✗ 把綠色當第二強調色
- ✗ Orbitron 用於內文

---

## 授權

- **Orbitron**、**Chakra Petch**：SIL Open Font License 1.1，可自由嵌入散布
- **切角、括號框、透明白層次等技法**：手法無版權，可自由使用
- ⚠ **原站是 Framer 模板**。技法可以學，但不要複製它的版面編排與文案。
