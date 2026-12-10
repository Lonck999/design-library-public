# Chain Brake

> **捲到底之後那個手勢給誰、捲軸出現時版面會不會跳 ——
> 這兩件事由 CSS 宣告，不是用 JS 攔事件。**

拆解自 [heroui.com](https://api.example.com/)（HeroUI v3 官方文件站），擷取 2026-10-10。
風格分類 `scroll-boundary` —— **第 1 份（1/2）**，本維度為本次新增。

---

## 這個維度在問什麼

全庫已有五份 bundle 碰「捲動」，但問的都不是「邊界」：

| bundle | 風格分類 | 問的是 |
|---|---|---|
| `snap-compass` | `scroll-snap` | 捲動**落在哪個點**（對齊） |
| `agent-reel` | `scroll-driven` | 動畫**進度綁捲動位置** |
| `relay-passage` | `view-transitioned` | 換頁時的**連續性** |
| `transit-sequence` | `scroll-linked` | 多段**時間軸編排** |
| `scroll-cinema` | `scroll-linked` | 捲動當**播放頭** |

🔴 **本維度問的是捲動容器的邊界行為**：
捲到盡頭之後那個手勢交給誰、內容在上方插入時閱讀位置會不會跳、
捲軸出現時版面要不要讓位。那是「**邊界與守恆**」，不是「位置與進度」。

### 五個軸

| | 軸 | 取代了什麼手寫做法 | 原站用量 |
|---|---|---|---|
| ① | 捲動鏈截斷 `overscroll-behavior` | `wheel`/`touchmove` 上 `preventDefault()` | **11 處** |
| ② | 閱讀位置錨定 `overflow-anchor` | 存還原 `scrollTop` 的補償 | 🔴 **0 處** |
| ③ | 捲軸算進版面 `scrollbar-gutter` | 量 `innerWidth - clientWidth` 補 padding | **22 處** |
| ④ | 落點補償 `scroll-padding` / `scroll-margin` | 手算 sticky header 高度 | 4 / 4 處 |
| ⑤ | 裁切邊界 `overflow: clip` | `overflow: hidden` | 12 處 |

核心是①②③；④⑤是配套，單獨有它不構成本維度。
🔴 數字全部出自 `python3 scripts/_cb-truecount-2026-10-10.py`
（剝 CSS 註解 ＋ 排除 `unset` 等展開值），不是 grep 的原始命中數。

---

## 為什麼選這個維度（資料找出來的，而且修正過一次）

🔴 **提問方式照 G-170 的教訓**：不問「哪個新規格很酷」，
改問「**capture 側有真實訊號、而 bundle 側是 0**」的軸。

### ⚠️ 但我第一版的數字是錯的，修正過程記在這裡

`_gap2-2026-10-08.sh` 報 `overscroll-behavior` **bundle=0 / capture=56**，
我據此寫下「真空缺」。**兩個地方都不對**：

| 問題 | 我的數字 | 真實 | 根因 |
|---|---|---|---|
| 漏算長手形式 | bundle=0 | **bundle=7** | `_gap2` 的 pattern 沒含 `-x`/`-y`/`-inline` |
| 沒排除展開值 | `overflow-anchor` capture=61 | **有效 5** | 我手打的 for 迴圈漏了 `grep -vcE unset\|initial\|...`（G-20 紅線） |
| 數到註解裡的字 | bundle 側虛高 | — | grep 不懂 CSS 註解，把我**解釋**屬性的說明文字也數成宣告 |

✅ 重算工具：`python3 scripts/_cb-truecount-2026-10-10.py`
（剝 CSS 註解 ＋ 排除展開值 ＋ **把本 bundle 自己扣掉**，
否則是拿今晚的產出證明今晚的選題）：

| 軸 | 其他 bundle | 其他 capture | heroui | 判讀 |
|---|---|---|---|---|
| ① `overscroll-behavior` | **7** | 88 | 11 | ⚠️ **不是真空缺** |
| ② `overflow-anchor` | 0 | **5** | **0** | ⚠️ 連真實網站都罕用 |
| ③ `scrollbar-gutter` | 2 | 12 | **22** | 🔴 幾乎真空，而原站最密集 |
| ④ `scroll-padding` / `scroll-margin` | 9 / 3 | 52 / 94 | 4 / 4 | 配套軸，已有人用 |
| ⑤ `overflow-clip-margin` | 0 | **0** | 0 | ⚠️ 全庫無人用 |

對照組 `line-height` 522 / `border-radius` 561（證明尺沒壞）。

### 🔴 所以這個維度的真正立足點是什麼

**不是「沒人用過這些屬性」** —— 那句話被上表否證了。
那 7 處散落在 `agent-reel` 1、`pointer-branch` 3、`radix-input` 2、
`snap-compass` 2，而且 **`pointer-branch` 的軸④本來就包含
`touch-action` / `overscroll-behavior`**。

🔴 **立足點是「它在那些 bundle 裡是配角，在這裡是主題」：**

| | 既有的 7 處 | 本份 |
|---|---|---|
| 角色 | 某個別的維度的**配套軸**（手勢交給瀏覽器、對齊的副作用） | **主題本身** |
| 分布 | 每份 1~3 處，單點 | **11 個元件選擇器，同一個值** |
| 搭配 | 單獨出現 | ＋ `scrollbar-gutter` 22 處 ＋ token 收斂 |
| 問的問題 | 「這個容器別把手勢漏出去」 | 「**邊界與守恆**由誰負責」 |

⚠️ 這個區別是真的，但它比「bundle=0」弱 ——
**所以寫在這裡，而不是繼續用那個已經被我自己否證的數字。**

### 候選實測

`node scripts/_cand-scrollbound-2026-10-10.mjs <url>...`（可重跑）掃 **14 站**：

| 站 | core | 軸 | 元件擴散 | CSS | 判定 |
|---|---|---|---|---|---|
| **`heroui.com`** | **35** | 4/5 | **37** | 849KB 全第一方 | ✅ **選它** |
| `ant.design` | 13 | 4/5 | 12 | 1155KB 全第一方 | 次選 → 第 2 份候選 |
| `ui.shadcn.com` | 7 | 4/5 | 7 | 全第一方 | 量偏少 |
| `mantine.dev` | 4 | 2/5 | 4 | ⚠ offsite | 量太少 |
| `mui.com/material-ui` | 3 | 3/5 | **0** | 404KB | 🔴 擴散 0 ＝ 不在元件上 |
| `web.telegram.org/k/` | 3 | 2/5 | 3 | 全第一方 | 量太少 |
| `ark-ui.com` / `chakra-ui.com` | 2 | 1~2/5 | 1~2 | — | 試用級 |
| `discord.com` / `bsky.app` | 1 | 1~2/5 | 1 | ⚠ offsite | 單處 hack |
| `headlessui.com` / `news.ycombinator.com` / `reddit.com` | **0** | 0/5 | 0 | — | 完全沒有 |

🔴 **判準是「元件擴散」不是總數** —— 要分辨「系統」與「單處 hack」。
`mui.com` 的 core=3 全部不在元件選擇器上（擴散 0）；
`heroui.com` 的 37 個相異選擇器才是一整套。

🔴 G-143 已查：`python3 scripts/check_prior_verdict.py https://api.example.com/`
無既有記錄；全 repo `grep -ri heroui` 零命中。

---

## 原站的做法（實測，可重跑）

靜態：`python3 scripts/_cb-rules-2026-10-10.py chain-brake`
活體：`node scripts/_cb-src-2026-10-10.mjs --url <頁面>`

### ① `overscroll-behavior: contain` —— 11 個元件，全部同一個值

```
.dropdown__popover          .color-picker__popover
.date-picker__popover       .date-range-picker__popover
.alert-dialog__body         .drawer__body
.modal__body--scroll-inside .combo-box__popover
.select__popover            .autocomplete__popover
.overscroll-contain（utility）
```

🔴 **11 處全部是 `contain`，一處 `none` 都沒有。**

`contain` 截斷捲動鏈但**保留**瀏覽器的 overscroll 效果（Android 下拉更新、
macOS 橡皮筋）；`none` 連那些一起關掉。
⚠️ 兩者在桌機看起來一模一樣，差別只在觸控裝置上 ——
**選錯了在開發機上完全看不出來。**

🔴 **而且它真的有效**，不是裝飾性宣告：
在 `/en/docs/react/components/drawer` 開真瀏覽器量 computed，
`.drawer__body` 的 `overscroll-behavior: contain` 且
`scrollHeight/clientHeight = 2856/665` ⇒ **確實是可捲容器**。

> ⚠️ 這個區分是必要的：`overscroll-behavior` 寫在**不可捲**的元素上
> **完全沒有效果**（捲動鏈根本不經過它），而靜態 grep 看不出差別。

### ③ 捲軸收斂成四個 token —— 22 個元件只讀 token

```css
:root, .light, [data-theme="light"], :host(.light) {
  --scrollbar-thumb: color-mix(in oklch, var(--foreground) 15%, transparent);
  --scrollbar-track: transparent;
  --scrollbar-gutter: auto;
  --scrollbar-width: thin;
  --scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track);
}
```

22 個元件只寫 `scrollbar-gutter: var(--scrollbar-gutter)`，不各自挑值。
切主題時換這四個，全站跟著換。
另有三個 utility 變體：`[data-scrollbar="thin|default|none"]`。

⚠️ 對照組：`::-webkit-scrollbar` 原站只有 **4 處**
（非標準、只有 Blink）—— 它主要靠標準屬性，不是舊 hack。

### 雙主題：`theme-modes.json` 說 `dualTheme: false`，那是錯的

🔴 KNOWN-ISSUES 2026-10-02／10-03 已記：**`dualTheme:false` 不可當成
「這站是單一主題」的證據，一律自己用 CDP 兩輪量 computed。**

同一個檔案裡自己就矛盾：`mechanism.classes` 是 `["light","dark"]`、
`prefersColorScheme: true`，而 `isDark: false` 卻配底色 `lab(1.54…)`（近黑）。

兩輪實測：

| `prefers-color-scheme` | `html.class` | body bg | `--color-fd-card` |
|---|---|---|---|
| `dark` | `…dark` | `lab(1.54…)` ＝ `#050607` | `#28282866` |
| `light` | `…light` | `lab(96.54…)` ＝ `#F5F5F5` | `#f9f9f9` |

⇒ **確定是雙主題**。機制是 class 與屬性雙寫 ＋ `:host()`（它是元件庫，
樣式要穿進 shadow DOM）。本 bundle 保留 class ＋ 屬性，`:host()` 不保留。

---

## 🔴 誠實的空洞與調整（三件，不藏）

### ① 軸② `overflow-anchor` 原站是 0 處

`overflow-anchor` 在原站 916KB CSS 裡出現 **0 次**。

⚠️ 🔴 **而且它在全庫也幾乎沒人用**：剝註解、排除 `unset` 之後，
其他 72 份 capture 的有效宣告只有 **5 處**
（`patternfly` 3、`vercel` 1、`arena` 1，**全部是 `none`**）。

> 我第一版寫「capture 側 61 處、是最大的缺口」—— 那是錯的。
> 61 是**含 `unset` 的原始命中數**，而 `unset` 幾乎全來自 reset 樣式表。
> 排除後只剩 5 處，而 G-20 明訂展開值一律排除。

⇒ 🔴 **這條軸其實是 G-170 警告的那個形狀**：
「規格存在、瀏覽器支援、但整個生態還沒開始用」。

🔴 **所以本 bundle 不假裝有軸②。**
`tokens/boundary.css` 的 `.cb-feed` / `.cb-feed__sentinel` 是
**本 bundle 自己寫的最小實作**，並在程式碼與 examples 裡都明確標示
「不是從原站拆下來的」。

⚠️ 它保留在維度定義裡是因為**它問的問題屬於本維度**（邊界與守恆），
而不是因為有人在用它 —— 這兩件事不可混為一談。

### ② `scrollbar-gutter: stable` 原站也沒做

原站 22 條 `scrollbar-gutter` 宣告**全部是 `auto`**，
`stable` 這個字在原站 CSS 裡出現 **0 次**。

⇒ 原站只做到「把捲軸外觀收斂成 token」，沒有做到
「捲軸出現時版面不要橫跳」。本 bundle 把後者做成
`[data-cb-scrollbar-gutter="stable"]`（**預設不開**，與原站一致），
這樣「原站的做法」與「本 bundle 的延伸」在程式碼裡分得開。

⚠️ 它的代價是**內容不滿一頁時右邊也留著那條空白**，
所以不該是全域預設，只開在「內容長度會變」的容器上。

### ③ 淺色模式的主色是我調的，不是原站的值

原站淺色模式的主色仍是 `#0088F6`，但**白字在它上面只有 3.59**（不到 AA）。
本 bundle 淺色模式改用 `#0063C4`（白字 5.86、底 `#F5F5F5` 上 5.38）。
深色模式保留原站的 `#0088F6`（在 `#050607` 上 5.65，過 AA）。

🔴 深色模式的按鈕用**深字壓亮藍**（5.65），淺色用**白字壓深藍**（5.86）——
方向相反不是疏漏，是因為兩個模式的主色明度不同。

---

## 主張驗證（20/20，含負向控制）

`node scripts/_cb-claims-2026-10-10.mjs`
退出碼 0 ＝ 全部成立，1 ＝ 有主張不成立。

🔴 **本維度的失敗模式特別陰險，三種都是靜默的：**

| 失敗模式 | 症狀 |
|---|---|
| 宣告寫在**不可捲**的元素上 | 捲動鏈不經過它 ⇒ 完全沒效果，但 CSS 完全正確 |
| `@import` 順序錯 | 規則還在 CSSOM 裡、驗證器看得到，但 computed 是 `auto`（G-121） |
| grid 項目沒有 `min-height: 0` | 被內容撐開 ⇒ 永遠不捲 ⇒ 宣告失效 |

⇒ **所以每一條都量 computed 值 ＋ 該元素是否真的可捲**，
不是「規則存在嗎」。

🔴 **而且每一條都有負向斷言** —— 只驗一個方向的話，
「全站都是 `auto`」或「全站都是 `contain`」會整組通過：

- 負向：`overscroll-behavior` **不可以**是 `none`（原站 0 處用 none）
- 負向：單軸容器的 `overscroll-behavior-y` **仍須是 `auto`**（否則「單軸」是假的）
- 負向：`auto` 側與 `stable` 側**必須不同**（相同代表 token 沒生效）
- 負向：稽核**不可以**把可捲的容器也報成 inert
- 負向：紅線稽核在乾淨頁面上**必須靜默**，植入後**必須響**，還原後**回到靜默**

### 驗證器自己的負向控制（實跑過）

把 `.cb-scroll-contain` 的 `contain` 改成 `auto`：
→ **exit 1**，3 條斷言轉紅（含「稽核抓到反例」那條，因為容器變成不受管）。
還原 → **exit 0，20/20**。

> ⚠️ **這一步不能省**：修完偵測腳本只看它變綠，
> 那正是它壞掉時在做的事。

---

## 這份 bundle 的紅線

🔴 **JS 不准攔捲動、不准補償版面。**

整份在講「這兩件事 CSS 自己做得到」，JS 攔事件就是把它搶回來。
而且那兩個做法都是**靜默壞掉**的典型：

| 舊做法 | 為什麼靜默壞掉 |
|---|---|
| `el.addEventListener('wheel', e => e.preventDefault())` | passive listener 下無效（iOS Safari）⇒ 開發機正常、手機完全沒用 |
| `body.style.paddingRight = innerWidth - clientWidth` | overlay scrollbar 平台量到 **0** ⇒ macOS／行動裝置上永遠是 0，但程式碼看起來很合理 |
| `body.style.overflow = 'hidden'`（鎖背景捲動） | 讓 body 的 scrollTop 歸零 ⇒ 關掉 modal 後閱讀位置整個丟失 |

`cb.assertNoJsScrollHacks()` 掃描 DOM 並 **throw 不是 warn** ——
警告會被忽略，而這三個錯誤在開發機上都看不出來。

另有 `cb.auditInertDeclarations()`：找出「宣告了邊界卻不可捲」的元素。
⚠️ 它**回報而不是 throw**，因為容器可能在內容變多時才變成可捲
（本 bundle 的 `.cb-feed` 就是）。🔴 但它必須被看得見，
不然「寫了但沒效果」會永遠靜默。

⚠️ 該函式的判準**刻意不含 `overflow-anchor`**：
`overflow-anchor: none` 的正確用法就是放在**不可捲的 sentinel** 上
（它是在說「我不可以當錨」），拿同一把尺量會把正確用法報成錯。

---

## 檔案結構與載入順序

```
chain-brake/
├─ styles.css                  單一入口（@import 順序有意義）
├─ tokens/
│  ├─ colors.css               色彩 ＋ 捲軸的四個 token ＋ 雙主題
│  ├─ scale.css                尺標 / 圓角 / 動態 / 字體
│  └─ boundary.css             🔴 識別度在這裡，必須最後載入
├─ components/
│  ├─ layout.css               基礎元素與版面（不碰邊界）
│  ├─ components.css           元件基線（不碰邊界）
│  └─ components.bundle.js     10 個元件 ＋ 2 支稽核
├─ examples/
│  ├─ home.html                五個軸逐一示範
│  └─ ui-kit.html              全部元件 ＋ 四種捲動容器 ＋ 主題切換
└─ assets/                     預覽圖
```

🔴 **`boundary.css` 放最後的理由**：它寫的是元件選擇器上的邊界規則
（`.cb-drawer__body` 的 overscroll、`.cb-listbox` 的 scroll-padding），
同特異性之下若被 `components.css` 蓋掉，
**規則還在 CSSOM 裡但不生效** —— 驗證器看得到它、畫面上完全看不出來。

⚠️ 這與 `pointer-branch` 的 `input.css` 同一個形狀（G-121），
而且兩者都是**後載入**，因為兩者寫的都是分支／覆寫規則而非 token 定義。

---

## 怎麼用

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```html
<!-- 浮層／抽屜內文：截斷捲動鏈 -->
<div class="cb-scroll-contain cb-scrollbar">…</div>

<!-- 橫向輪播：只截橫向，縱向仍帶動整頁 -->
<div class="cb-scroll-contain-x cb-scrollbar">…</div>

<!-- 內容長度會變的容器：預留捲軸槽（本 bundle 延伸，原站沒做） -->
<div class="cb-scroll-contain cb-scrollbar" data-cb-scrollbar-gutter="stable">…</div>

<!-- 捲軸粗細三態（照原站） -->
<div class="cb-scrollbar" data-cb-scrollbar="thin|default|none">…</div>
```

```js
cb.assertNoJsScrollHacks(document);        // 紅線：throw
cb.auditInertDeclarations(document);       // 宣告了但不可捲：回報
cb.readBoundary(el);                       // 唯讀：computed ＋ 是否真的可捲
```

🔴 **grid 容器裡的捲動區要給 `min-height: 0`** ——
不歸零會被內容撐開、永遠不捲，於是 `overscroll-behavior` 寫了也沒效果。
⚠️ 這個坑完全靜默：CSS 都對、宣告都在，就是不捲。

---

## 字型

本 bundle **不內嵌字型**（有 `.no-webfonts` 標記），用系統 UI 字體。

原站唯一字族是 Inter（83 處，無 mono stack），授權是 OFL、可以內嵌 ——
但 200+ 個 subset 會讓 bundle 從 ~90KB 漲到數 MB，
而本份的識別度完全不在字型上。⚠️ 這是刻意的取捨，不是漏做。

---

## 量測器自己的 bug（記一筆，G-71／G-156）

`_cb-src` 第一版把 `overflow-clip-margin` 的預設值寫成 `0px`，
但對 replaced element（`<svg>` / `<img>`）**UA 樣式表就是 `content-box`**
⇒ 121 個 svg/img 全被判成「非預設」⇒ 輸出「**121 個命中、0 個可捲**」。

🔴 那是一個**關於原站的錯誤結論**（「宣告一堆但全沒效果」），
而且數字很具體所以很有說服力。

另一支 `_cb-rules` 的存在理由也是量測器問題：
`grep -oE '…{0,400}…'` 在這個站的長選擇器上報
`maximum repetition exceeds 255` ⇒ **0 筆輸出，看起來像「沒有」** ——
G-71「量測沒跑會偽裝成判準不成立」的典型形狀。

### G-7 第 3 條「用眼睛看截圖」怎麼補

本機沒有視覺工具，但「沒工具」不等於「不能驗」：

- `python3 scripts/_cb-shot-check-2026-10-10.py <png>` —— 像素統計
  （中央/邊框亮度差、右下角彩度、亮度直方圖尖峰）
- 🔴 **先確認它有鑑別力**：對 `radix-input`/`vercel`/`primer`/`gov-uk`
  四張已知乾淨的圖全部放行，而對 `chain-brake/mobile.png` 報兩個旗標
- 那兩個旗標查明是什麼：`_cb-region-2026-10-10.py` 列出主色 ⇒
  右下角 `#0080f0`（HeroUI 品牌藍）、中央是淺色元件預覽面板 ⇒ 第一方內容
- 最終由 `_cb-src` 的覆蓋物盤點確認：fixed/sticky 且 >2% 的只有 3 個
  （iframe 定位殼、HeroUI Pro 促銷卡、sticky header），**沒有 modal／遮罩／聊天機器人**

⚠️ 結論一律寫成「像素統計未發現覆蓋物 ＋ CDP 盤點確認」，
**不寫成「我看過畫面很乾淨」** —— 那是推論不是人眼。

---

## 第 2 份要補什麼（G-153）

🔴 本份的空洞很明確，第 2 份應該**反過來**：

| | `chain-brake`（1/2） | 第 2 份應該是 |
|---|---|---|
| 軸③ `scrollbar-gutter` | 22 處但**全是 `auto`** | 🔴 有 `stable` 的真實案例 |
| 解法 | 收斂成 **token**，元件讀 token | 期待：**各元件自己宣告** |
| 站的類型 | 元件庫文件站 | 期待：**應用程式**（真的有 modal 開關造成橫跳） |

### 候選（已實測，不是印象）

| 站 | core | 擴散 | 備註 |
|---|---|---|---|
| `ant.design` | 13 | 12 | 本次次選。`scrollbar-gutter` 6 處 ＋ `overscroll` 7 處，全第一方 |
| `ui.shadcn.com` | 7 | 7 | 量偏少但全第一方 |

🔴 **軸②不要再指望它**：全庫 72 份 capture 的有效宣告只有 5 處
（`patternfly` 3 / `vercel` 1 / `arena` 1，全是 `none`）。
⚠️ 我第一版在這裡寫了 `primer.style`、`gwern.net`、`daisy-anchor`
三個候選 —— **全部是錯的**：
`primer` 的 2 處是 `overflow-anchor: unset`（G-20 要排除），
`gwern-net` 與 `daisy-anchor` 是 **0 處**。
那三個站名是我從 `_gap2` 輸出裡**看錯欄位**抄來的
（那一行是 `scroll-padding`/`scroll-margin` 的集中處）。

> 🔴 已逐站覆查並留下工具：
> `bash scripts/_cb-anchor-recheck-2026-10-10.sh`

⇒ 第 2 份若要補軸②，**必須先用 `_cand-scrollbound` 去站外找**，
不能從現有 captures 裡挑。
