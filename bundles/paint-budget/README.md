# Paint Budget

> **一塊還沒被看到的內容，瀏覽器該不該先算它？
> 這件事由 CSS 宣告，不是用 JS 做虛擬捲動。**

拆解自 [csswizardry.com](https://api.example.com/)（CSS Wizardry / Harry Roberts），
擷取 **2026-10-13**。風格分類 `render-contained` —— **第 1 份（1/2）**，維度本次新增。

| | |
|---|---|
| 主題檔 | `systems/paint-budget/DESIGN.md` |
| 擷取存檔 | `captures/paint-budget/`（571 元素 / 47KB CSS，**全第一方**） |
| 主張驗證 | `node scripts/_pb-claims-2026-10-13.mjs` → **20/20** |
| 負向控制 | `bash scripts/_pb-negctl-2026-10-13.sh`（10 個植入） |
| 擷取衛生 | `node scripts/_pb-hygiene-2026-10-13.mjs` → **8/8** |
| 規格行為實測 | `node scripts/_pb-cis-2026-10-13.mjs`（最小夾具） |
| 根因診斷 | `node scripts/_pb-diag-2026-10-13.mjs`（CDP 問命中規則） |
| 缺口量測 | `bash scripts/_gap-2026-10-13.sh` |
| 候選實測 | `node scripts/_cand-contain-2026-10-13.mjs`（25 站） |

---

## 用法

```html
<link rel="stylesheet" href="bundles/paint-budget/styles.css">
<script src="bundles/paint-budget/components/components.bundle.js"></script>
```

```html
<!-- 一塊可以晚點算的內容：class 必須帶一個量級 -->
<section class="pb-band pb-defer pb-defer--band">…</section>

<!-- 不算且不可被找到（抽屜／浮層）-->
<ul class="pb-drawer pb-stash" id="nav">…</ul>
<button data-pb-toggle="nav" aria-expanded="false">選單</button>
```

🔴 **載入順序有意義**：`tokens/budget.css` 必須最後載入，
而且 **containment 的「開」與「關」都要寫在它裡面**（見下方踩雷）。

---

## 這個維度在問什麼

全庫有 **38 份** bundle 碰 `@container`，但那是**尺寸查詢**。

| | 建立 containment 是為了 | 全庫已有 |
|---|---|---|
| `@container` / `container-type` | **能問**容器的尺寸 | 38 份 |
| `contain` / `content-visibility` | **不算**這塊的內容 | **0 份** |

⚠️ `container-type: size` 確實會順便建立 containment，
但那是**副作用** —— 它的目的是讓子層能查詢自己的尺寸。
🔴 這條分界必須寫清楚，否則下一個人看到 `contain` 就以為撞題。

### 缺口是量出來的，不是憑印象挑的

承 G-170 的提問方式：**不問「哪個新規格很酷」，
改問「capture 側有真實訊號、而 bundle 側是 0」的軸**。

`bash scripts/_gap-2026-10-13.sh`（62 bundle / 73 capture，
剝 CSS 註解 ＋ 排除 `unset`/`initial`/`inherit`/`revert` 展開值）：

```
contain: layout|paint|size      bundle=0    capture=33   ← 🔴 真空缺
content-visibility              bundle=0    capture=22   ← 🔴 真空缺
contain-intrinsic-size          bundle=0    capture=21   ← 🔴 真空缺
will-change                     bundle=3    capture=245  ← 不是缺口
@container                      bundle=38   capture=298  ← 已滿額
line-height（對照組）            bundle=554  capture=11098
border-radius（對照組）          bundle=594  capture=5208
```

🔴 **`will-change` 刻意排除**：它是**合成層提示**（「這個會動，先開一層」），
不是 containment（「這塊不必算」）。capture 側 245 處也不是缺口。
⚠️ 把兩者混成「效能相關的 CSS」一類，會讓本維度變成雜物抽屜 ——
**而雜物抽屜沒有識別度**。

⚠️ 既有 `scroll-cinema` 有 `contain` **1 處**，逐一確認過是它
scroll-linked 動畫容器的配套宣告。
🔴 **所以立足點是「在那 1 處裡它是配角，在這裡是主題」，不是「沒人用過」。**
寫弱的真話，不寫強的假話。

---

## 選站

`node scripts/_cand-contain-2026-10-13.mjs` 掃 **25 站**，依核心軸①②③排名：

| 站 | core | 擴散 | CSS | 判定 |
|---|---|---|---|---|
| **csswizardry.com** | **18** | **14** | 43KB 全第一方 | ✅ 採用 |
| infrequently.org | 14 | 14 | 29KB 全第一方 | 次選（`contain` 11 處但 `content-visibility` 僅 2） |
| github.com | 14 | 12 | ⚠️ offsite | 排除 |
| ui.shadcn.com | 7 | 7 | 613KB 全第一方 | 第 2 份的候選 |
| calibreapp.com | 2 | 1 | 159KB | 量太少 |
| smashingmagazine.com | 1 | 1 | 50KB | 單處 hack |

🔴 **最該有這個的兩個官方效能文件站核心軸是 0**：
`web.dev` 與 `developer.chrome.com` 的 `content-visibility` 都是 0 處
（它們只有 `contain: layout` 在 devsite 框架的側欄上），
而 `MDN` / `11ty` / `patterns.dev` / `perfplanet` / `filamentgroup` 全 0。
⚠️ 同 `contrast-yield` 那次的形狀：**寫文章講這件事的站，自己沒實作。**

**G-143 已查**：`python3 scripts/check_prior_verdict.py https://api.example.com/`
無既有記錄、全 repo `grep -ri csswizardry` 零命中。

---

## 原站實測

`node scripts/_pb-hygiene-2026-10-13.mjs`（8/8 斷言）在**線上**量到
**12 個元素**真的帶著 containment，分成兩種完全不同的用法。

### ① 六個元件各自「跳過 ＋ 佔位」成對出現

| 選擇器 | `content-visibility` | 佔位值 |
|---|---|---|
| `.band` | `auto` | `1px 1000px` |
| `.c-sub-content` | `auto` | `1px 1500px` |
| `.s-post > h2:nth-of-type(2) ~ p` | `auto` | `1px 250px` |
| `.c-carousel__pane + .c-carousel__pane` | `auto` | `1px 240px` |
| `.page-micro` | `auto` | `1px 100px` |

🔴 **每一個 `auto` 都配一個佔位值 —— 這是本份最值得抄的一件事。**

`content-visibility: auto` 單獨用會讓那塊的高度塌成 0（內容沒算，
沒人知道它多高），於是捲軸長度在捲動時一直變。
⚠️ **而它不報錯、不進 console**，只表現為「捲軸會抽動」。

⚠️ 五種量級對應五種內容的量級，不是隨便填的。
🔴 `1px` 是**行內方向**的佔位值，不是打錯 —— 那些都是 block 元素，
寬度由版面決定，所以只有高度需要猜。

### ② 一個元件用 `hidden` / `visible` 當開關

```css
.site-nav__list          { content-visibility: hidden;  contain: layout;
                           transform: translateX(100%); transition: .2s; }
.is-open .site-nav__list { content-visibility: visible; transform: none; }
@media (min-width: 45em)
  .site-nav__list        { content-visibility: visible; … }
```

| | 子樹保留？ | 佔版面？ | 可 transition？ |
|---|---|---|---|
| `display: none` | ❌ 丟掉，再開要重算 | ❌ | ❌ |
| `visibility: hidden` | ✅ | ✅ 而且**仍會被算** | ✅ |
| **`content-visibility: hidden`** | ✅ **保留算過的狀態** | ✅ **盒子還在** | ✅ |

🔴 **最容易踩的坑在第二欄最後一格**：`hidden` 只是不算內容，
**盒子還佔著版面**。所以它必須配一個移出畫面的手段。

### ③ 兩處「關掉」，證明這是有條件的系統而不是全站開關

```css
@media (min-width: 64em) .c-sub-content {
  content-visibility: visible;
  contain-intrinsic-size: none;        /* ⚠️ 這一半常被漏掉 */
}
```

🔴 大螢幕上側欄內容一開始就在視窗裡 ——
**延後算一塊馬上要畫的東西只會多一次重排**。
⚠️ 關的時候佔位值必須一起 `none`，否則佔位值還在、內容已經在算，
兩個高度會打架。

---

## 🔴 三件實測出來的事，都與直覺相反

`node scripts/_pb-cis-2026-10-13.mjs`（最小夾具：真實內容 500px，
佔位值刻意寫 250px，放在 8000px 的 spacer 之後）。

⚠️ **我第一版在 CSS 註解裡把其中一件寫錯了，留著當教訓。**
原本寫「computed 解出的 `auto 1px auto 1000px` 前面那兩個 `auto`
是記憶語意」—— **那是推測，而且是錯的。**

### ① Chrome 的 computed 值一律補 `auto` 前綴

```
CSS 寫的                      computed 量到的
1px 250px                →   auto 1px auto 250px
auto 1px auto 250px      →   auto 1px auto 250px   ← 與上一行完全相同
250px                    →   auto 250px
```

🔴 **所以不能用 computed 值判斷「有沒有用記憶關鍵字」。**
要知道只能讀原始 CSS。

### ② 佔位值管的是 content box，不含 padding

```
1px 250px 無 padding              → 盒高 250px
1px 250px ＋ padding: 48px 0      → 盒高 346px
```

🔴 所以「佔位 1000px」**不等於**「這塊會是 1000px 高」——
本份的 `.pb-band` 有 `padding-block: 48px`，所以實際是 1096px。
⚠️ 這會讓「佔位值猜得準不準」的判斷整個偏掉。

### ③ 被算過一次之後，佔位值就不再生效

同一元素捲過去再回來，盒高從 250px（佔位）變成 **500px（真實內容高）**，
**而且四種寫法都一樣**，包含沒寫 `auto` 關鍵字的那個。

🔴 **因為③，`.pb-defer--remember` 在 Chrome 154 上與不加它量不出差別。**
所以它留在 bundle 裡的理由是「語意上明確宣告意圖」，**不是「實測有效」**，
驗證腳本對它不做任何主張。
⚠️ 不可因為加了它數字變好看就宣稱它有效 —— **數字沒有變**。

---

## 🔴 本輪抓到一個真 bug（不是斷言寫錯，是 bundle 真的壞了）

第一版我把「大螢幕攤平抽屜」的 `content-visibility: visible` 寫在
`components.css` 的 `@media (min-width: 45em)` 裡。
主張 13/14 當場報紅：桌機寬度下 `cv` 仍是 `hidden`。

**根因用 CDP 的 `CSS.getMatchedStylesForNode` 問出來，不是猜的**
（`node scripts/_pb-diag-2026-10-13.mjs`）—— 命中四條規則，贏的是第 4 條：

```
[3] .pb-drawer   @media (min-width: 45em)    content-visibility: visible
[4] .pb-stash, [data-comp="stash"]           content-visibility: hidden   ← 贏
```

🔴 **media query 不增加特異性。** 兩條都是 `(0,1,0)`，
而 `budget.css` 是最後 `@import` 的 ⇒ 它後載入 ⇒ 它贏。

⚠️ 這正是 `styles.css` 裡「budget.css 必須最後載入」那條規則的**反面** ——
那條是為了讓 containment 不被元件層蓋掉，
而它同時也讓**元件層想關掉 containment 時關不掉**。

🔴 **所以規則不是「budget 放最後」，而是
「containment 的開與關都必須住在同一個檔案裡」。**
⚠️ 不可用提高特異性去解（`.pb-nav .pb-drawer` 之類）——
那只是把同一個陷阱推給下一個加規則的人。

**連鎖後果比單一屬性失效更糟，而且三層都不報錯：**

```
cv: hidden  →  內容不算  →  width: auto 的盒子收成 0px
            →  translateX(100%) 解出 0  →  transform 變成單位矩陣
```

實測 computed：`{cv:"hidden", width:"0px", rectW:0, transform:"matrix(1,0,0,1,0,0)"}`

🔴 畫面上的症狀是**桌機版整組導覽連結消失**，而 CSS 完全合法、
console 零訊息、`verify.mjs` 也不會說話（它驗 token 與特徵 CSS
有沒有生效，不驗「這個元件還看得見嗎」）。

⚠️ **最陰險的一點**：`transform` 的 computed 值是**單位矩陣**，
讀起來跟「沒有 transform」一模一樣 ——
所以若驗證器只斷言 `transform !== "none"`，**它會通過**。
那條斷言在第一版就是這樣寫的，已改成斷言矩陣的 **tx 真的非 0**。

---

## 🔴 主張 5 的判準改過四次，四次都是判準錯不是 bundle 錯

| 版 | 判準 | 結果 | 根因 |
|---|---|---|---|
| 1 | `.pb-defer--band` 高度 > 500 | 量到 295px 紅 | 那塊沒被跳過（`auto` 有一圈 relevance 區域），295 是**內容算出來的真高** |
| 2 | 被跳過的區塊高度 === 佔位值 | 0/4 全紅 | 上述②③：沒扣 padding、且在捲動**後**量 |
| 3a | 用 `data-pb-state === 'skipped'` 篩 | 回「0 塊」 | 🔴 那個屬性**初值是 `rendered`**（JS 掛事件時設的）—— **拿 JS 寫的屬性當「瀏覽器現在的狀態」是錯的來源** |
| 3b | 幾何代理：`top > 1.5×vh` | 3/6 仍紅 | 代理錯了：實測 `top=1734` 的區塊 contentH=199（真高），relevance 區域比 1.5×vh 大很多 |
| **4** | **決定性夾具**：五個 modifier 放在 8000px 之後 | **5/5** ✅ | 那個位置不可能落在 relevance 區域內 |

🔴 **3b 的失敗救了一個更糟的錯**：`.pb-defer--group` 量到
contentH **252** 而佔位值是 **250** ——
如果我當時把判準放寬成「差 5px 內算過」，它會通過，
而它通過的理由是**真實內容剛好 252px**，跟佔位值一點關係都沒有
（G-75：用錯的理由通過測試）。

---

## 🔴 負向控制抓到兩個我自己的工具 bug

`bash scripts/_pb-negctl-2026-10-13.sh` 第一次跑只有 **2/10** 通過，
而那兩個失敗**都不是 bundle 的問題，是測試工具的問題**：

### ① 植入前置檢查用 `grep -cF`，把多行字串誤判成「命中多次」

`grep -c` 數的是**命中的行數**，而植入字串幾乎都是多行的 ⇒
一個 3 行的字串回「3」⇒ **10 個植入有 4 個被靜默跳過**。
✅ 改用 Python 數子字串出現次數。

⚠️ 這個 bug 的危險在於它**印出的訊息看起來很負責**
（「命中 3 次，必須恰好 1 次 ⇒ 跳過」），
讀起來像一道嚴謹的防線在工作，實際上是防線本身壞了。

### ② 🔴 主張 11 的斷言完全沒有鑑別力，而它一直是綠的

第一版用 `[...document.scripts].map(s => s.textContent)` 掃 JS 原始碼。
**本 bundle 的 JS 是 `<script src="...">`（外部檔），
而外部 script 的 `textContent` 是空字串** ⇒
`jsHasIO` 永遠 false，不管 JS 裡寫了什麼。

植入⑧（真的加一個 `IntersectionObserver`）照樣 **20/20 通過**，
才讓這件事現形。
🔴 **一個永遠為真的斷言，在報表上跟一個通過的斷言長得一模一樣。**

✅ 修法三層：
1. 從**磁碟**讀那支 JS 來掃
2. 🔴 剝掉**註解** —— 本檔註解裡刻意寫了「❌ 不用 IntersectionObserver」
   這類說明文字（⚠️ 同本 repo 既有的教訓：
   **grep 不懂註解，所以註解寫得越詳細的檔案看起來越像在用那個東西**）
3. 🔴 順便驗 bundle 自己的紅線函式**兩個方向都對** ——
   違規碼必須 throw、乾淨碼必須靜默（只測一個方向，「永遠都響」也會全綠）

⚠️ 還多加一個 `stripped` 斷言：**剝除必須真的發生** ——
否則「剝除失效」會偽裝成「程式碼違規」（第一版 regex 寫
`const forbidden` 而檔案裡是 `var forbidden`，就踩了一次）。

---

## 🔴 四個顏色不是原站的值，是我調的

**原站的對比 warning 是真的，不是誤報。**

⚠️ 本 repo 既有兩條 KNOWN-ISSUES 的對比誤報記錄（2026-10-03／10-05），
所以「這大概也是誤報」會自動冒出來 —— 那正是 2026-10-06 `ics-media`
那一條的教訓：**形式上的嚴謹讓一個沒查證的前提看起來查證過了**。

✅ 所以逐筆實算：

| 樣本 | 前景 | 底色 | draft | 實算 | 判定 |
|---|---|---|---|---|---|
| CSS Wizardry logo | `#F43059` | `#FFFFFF` | 3.88 | **3.88** | ✅ draft 正確 |
| Older articles | `#F43059` | `#F9F9F9` | 3.68 | **3.68** | ✅ draft 正確 |
| Book a Free Call | `#FFFFFF` | `#3F990F` | 3.64 | **3.64** | ✅ draft 正確 |
| Start a Conversation | `#F43059` | `#F9F9F9` | 3.68 | **3.68** | ✅ draft 正確 |

四筆字級 16/16/16/12px、字重 600 ⇒ **全部不符 WCAG 大字豁免**
（需 ≥18.66px bold 或 ≥24px 才用 3:1）⇒ 門檻是 4.5:1，四筆都不過。

**調法**：保持色相與飽和度，只壓明度到剛好過 4.5:1，
並以**三個淺色表面裡最暗的** `--pb-tint` (#F2F2F2) 當判準 ——
⚠️ 只拿 page 當判準的話，同一個顏色放到 tint 區塊上就會掉到 4.38。

| token | 原站 | 本份 | 實算 |
|---|---|---|---|
| `--pb-brand-ink` | `#F43059` | **`#DB0C37`** | tint 4.55 / page 4.84 / white 5.10；白字疊它 5.10 |
| `--pb-positive-ink` | `#3F990F` | **`#347D0C`** | tint 4.59；白字疊它 5.14 |
| `--pb-code` | `#859900` | **`#5C6B00`** | 原站疊白 3.20 不過；本份 5.90 |
| `--pb-muted` | `#767676` | **`#666666`** | 原站拿 border 色當弱文字只有 4.31 |

🔴 **`--pb-brand` (#F43059) 原值保留且仍在用** —— 依 G-8 的
「A 是錯的不等於 A 的值是錯的」：它在原站是**真實存在的品牌色**，
錯的是**它被當成小字文字色**。所以本份保留它，限定用途為**非文字**
（邊框、底線、裝飾線）—— 那些只需 3:1，而它有 3.68。
⚠️ 不可刪掉只留 `brand-ink`，那會讓原站「同一個紅同時當邊框與文字」
這個事實消失。

**焦點環用 `brand-ink` 不用 `brand`** 的理由同源：焦點環是 UI 元件邊界
需 3:1，但它常疊在 tint 上，而 `brand` 在 tint 上只有 **3.43**。
⚠️ 差額很小，所以「用 brand 就好」看起來完全合理 ——
而失敗方式是「某些區塊的焦點環剛好不合格」且**沒有任何訊號**。

---

## 🔴 G-7 的兩條紅線都觸發了，兩者都是有效結果

`sampleHealth` 報 `buttons: 4`（<5）與 `cards: 0`（<3），已停下來查
（`node scripts/_pb-hygiene-2026-10-13.mjs`）。

### 按鈕側：不是 ibm 那型事故

選擇器匹配 **8 個**、可見 **6 個**，全部是第一方
`.btn` / `.btn--positive` / `.btn--secondary`（2px solid 邊框、
`rgb(63,153,15)` 綠與 `rgb(244,48,89)` 紅）。
抽到的 `cls` **零個第三方名稱**（無 `mkto` / `onetrust` / `intercom` / `geo-`），
`customTags` 0 個、`shadowHosts` 0 個
⇒ 🔴 **不是 G-7 的 ibm 事故那型**（Web Components 把真按鈕藏在 shadow DOM）。

### 卡片側：濾網的判斷是正確的

| 候選 class | 數量 | bg | border | shadow | painted |
|---|---|---|---|---|---|
| `li.client-list__item` | 45 | `rgba(0,0,0,0)` | 0px | none | ❌ |
| `li.list-ui__item` | 10 | `rgba(0,0,0,0)` | 0px | none | ❌ |
| `li.c-carousel__pane` | 5 | `rgba(0,0,0,0)` | 0px | none | ❌ |
| `div.wrapper` | 4 | `rgba(0,0,0,0)` | 0px | none | ❌ |

🔴 這是 **KNOWN-ISSUES 2026-10-06 那一條的形狀**：候選階段命中了，
被後面的「塗裝」濾網擋掉，**而濾網的判斷是對的** ——
這個站的列表**刻意零塗裝**，靠排版與間距成立。

⚠️ 與 G-7 的 ibm 事故不同：**這裡沒有抓到錯的東西，只是沒抓到。**

✅ 所以本份的卡片**忠實做成零塗裝**（一條上邊框 ＋ 間距），不補底色與陰影。
🔴 不可因為「卡片通常有底色」就補一個 —— 那會是我發明的設計。

### 擷取衛生：探測不是目視

本輪是 cron 執行，我沒有視覺能力，無法照 G-7 第 3 條用眼睛看
`viewport.png`。改用 DOM 探測（`capline-trim` 的先例），
並依 G-7 下半段**標明這是探測不是目視**：
遮罩 0／top-layer 0／`dialog[open]` 0／`:popover-open` 0／
可見 iframe 0／`body` overflow `visible`。

---

## ⚠️ 四件事是本份的補寫，不是原站實測值

驗證腳本對它們**不做任何主張**：

1. **整組表單控制項** —— 原站首頁只有一個搜尋框與一個電子報 input。
   `.pb-input` 的 focus 與尺寸是依本份立場延伸寫的。
   🔴 真正要看表單狀態的維度是 `form-stateful`，不是這裡。
2. **`.pb-btn:disabled`** —— 原站 `.btn` 沒有 disabled 規則。
   本份補上，並在 `forced-colors` 下用 `GrayText`
   （系統色盤唯一保證「弱但看得到」的值，學自 `contrast-yield` 與 `nhs-forced`）。
3. **`.pb-defer--remember`** —— 理由見上方實測③（量不出差別）。
4. **預算顯示器 `.pb-budget-readout`** —— 原站沒有。
   🔴 加它的理由是 **G-6 同型的坑**：本份的識別度在一般瀏覽下
   **完全看不見**（`content-visibility` 做對做錯，畫面上長得一模一樣，
   截圖比對、目視、`check-bundles` 全部抓不到），
   所以必須做一個把狀態直接寫在畫面上的元件。
   ⚠️ 它用瀏覽器發出的 `contentvisibilityautostatechange` 事件寫 data 屬性，
   再由 CSS 的 `content: attr()` 顯示 —— **刻意不用 JS 直接寫文字**，
   因為那會削弱主張（變成「JS 偵測得到」而不是「瀏覽器自己在做」）。

---

## ⚠️ 刻意偏離原站

1. **`html` 不設 `font-size`** —— 照抄會讓使用者搬 token 時所有 `rem`
   憑空縮放，並覆蓋瀏覽器字級偏好（`capline-trim` 與 `contrast-yield`
   的同一條教訓）。
2. **只做兩個斷點，不做四個** —— 原站 CSS 有
   `720 / 1024 / 1380 / max-479` 四個 media query，
   但 `responsive.json` 的 `effectiveBreakpoints` **只量到兩個**
   真的造成版面改變（h1 24→48→72px）。
   🔴 多做的那兩個會是我憑 CSS 推的，不是量到的。
3. **原站三組 keyframes 一組都不借** —— `progress` / `carousel` /
   `happy-harry` 都屬於別的維度，搬進來會稀釋識別度（G-88／G-90）。
   ⚠️ extract 的特徵欄寫「可完整複製，**務必**寫進特徵 CSS」，
   本份**未照辦**，理由在此。
4. **間距不採用 extract 推的 `base: 4`** —— 用原站的四個具名變數
   6／12／24／48。extract 報信心 0.94，但那是因為 12/24/48 都能被 4 整除
   —— 🔴 **能被整除不等於尺標的基數是它**。
   原站自己寫的是 6 的倍數，而且 24 同時是全站行高（間距與行高同格是刻意的）。

### extract 的其他回報與處置

| 回報 | 處置 |
|---|---|
| 「使用 inset 陰影做內凹/立體邊框」 | ✅ **採用**。原站唯一的陰影就是 `rgba(0,0,0,.1) 0 0 10px inset`。🔴 不要補外陰影讓它「看起來現代」 |
| 「hover/active 有位移（實體按壓感）」 | ✅ 採用，`--pb-press: 1px` |
| 「3 組自訂動畫，務必寫進特徵 CSS」 | ❌ 不照辦，理由見上 |
| 「有 `prefers-reduced-motion` 支援」 | ✅ 保留並擴及本份所有 transition |
| `h2` 22px < `h3` 24px | ✅ 忠實保留，不硬拉開一階（原站 h2 是區塊小標、h3 是文章標題，層級由位置與留白決定；同 `nhs-forced` 的 h2/h3 皆 22px） |
| 所有標題字重 300 | ✅ 保留。🔴 改成 600 會讓版面變成另一個站，**而 token 數字仍然「正確」**（G-7 的形狀） |
| 圓角只有 0 與 3px、`hasPill: false` | ✅ 只收兩階。不可因為「現代站通常有 pill」就補 |

---

## 單一主題是驗過的，不是採信的

`theme-modes.json` 報 `dualTheme: false`，但 KNOWN-ISSUES
**2026-09-25／10-02／10-03 共三條**記錄說那個旗標不可當證據
（對 OS 驅動的雙主題會假陰性）。

✅ 所以用 CDP 強制 `prefers-color-scheme` 兩輪量 computed：
`btn` 的 `color` 與 `card` 的 `background` 兩輪**完全相同**
⇒ 確定是單一淺色主題，本份忠實還原不做深色模式。

⚠️ 原站 `--color-band-dark: #fff` 這類命名會誤導 ——
那是**深色帶裡面的文字色**，不是深色主題的底色。
深色帶的底 `#2E2620` 是**區塊色**不是主題色。
🔴 兩者混淆會做出一個原站不存在的深色模式。

---

## 字型零載入

有 `.no-webfonts` 標記。**這一份的理由與其他 bundle 不同**：

- 原站主字族實測**就是** `system-ui`（`allStacks` 第一名 102 處）
  ⇒ 🔴 零載入在這一份**不是妥協而是忠實還原**
- mono 原站寫 `"Operator Mono"`（Hoefler&Co 商用零售字型）不內嵌
  —— 本 repo 有版控會推上 GitHub，內嵌等於再散布
- ⚠️ 但堆疊**完整保留**，拿掉會讓有授權的環境也用不到（改原站資料，G-14 同型）

---

## 🔴 自己的工具上也踩了一個坑

`_pb-hygiene` 第一版把 `uncaughtException` 放進 for 迴圈的訊號清單裡：

```js
for (const s of ["SIGINT","SIGTERM","SIGHUP","uncaughtException"])
  process.on(s, () => { reap(); process.exit(1); });
```

⇒ 錯誤被吞掉，只剩 `exit 1` 而 **stdout 完全空白**。
看起來像「抓不到東西」，而真相是 `require("ws")` 失敗
（本機沒裝那個模組；Node 22+ 有全域 `WebSocket`，
而既有的 `_cb-fc-probe` 與 `_ri-claims` 都用它）。

🔴 **`catch` 只印 `e.message`、或完全不印，都是同一個病**（G-98）——
錯誤必須印 stack，否則**「腳本壞了」與「沒抓到」長得一模一樣**。

---

## 第 2 份的方向（`render-contained` 2/2）

🔴 **要找「把 containment 用在元件庫層」的站**，而不是另一個部落格。

- **首選 `ui.shadcn.com`**（本次次選，core=7、五軸全中、613KB 全第一方）——
  它的 `content-visibility` 用在元件上而非文章區塊，正好與本份對照
- 次選 `infrequently.org`（core=14 但 `contain` 11 / `content-visibility` 僅 2，
  重心在**隔離**不在**跳過** —— 那其實更像另一個軸的第 1 份，可考慮）
- ⚠️ **不要**再找效能文件站：`web.dev` / `developer.chrome.com` /
  `MDN` / `patterns.dev` / `perfplanet` / `filamentgroup` 本次實測核心軸全 0
- 🔴 軸「`contain-intrinsic-size` 的 `auto` 記憶關鍵字」目前**無法驗證**
  （見實測①③）—— 第 2 份若要補，必須先找到一個量得出差別的方法，
  否則一樣只能誠實留空洞
