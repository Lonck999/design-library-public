# Radix Input

> **介面知道使用者用什麼在操作它 —— 而那不是偏好，是裝置能力。**

拆解自 [www.radix-ui.com](https://api.example.com/)（Radix UI 官方站），擷取 2026-10-08。
風格分類 `input-capability` —— **新分類第 1 份（1/2）**。

---

## 問題：有三種「情境查詢」，常被混成一種

| 查詢 | 它在問什麼 | 誰決定答案 |
|---|---|---|
| `@media (max-width: 768px)` | 視窗多寬 | 視窗大小 |
| `@media (prefers-reduced-motion)` | 使用者選了什麼 | **使用者** |
| 🔴 `@media (hover: hover)` / `(pointer: coarse)` | **使用者手上有什麼** | **硬體** |

前兩種本庫已經有了（`fluid-intrinsic`、`grid-composed` 處理第一種，
`preference-adaptive` 的 `contrast-yield` / `nhs-forced` 處理第二種）。

**第三種在 59 份 bundle 裡是 0 處。**

### 為什麼用 max-width 猜輸入方式一定錯

```css
/* ✗ 常見做法：用視窗寬度推論「這是手機，所以是手指」 */
@media (max-width: 768px) {
  .btn { min-height: 44px; }   /* 手指命中區 */
}
```

反例兩個方向都成立：

- **iPad 橫放 1024px 寬**，但只有手指 → 命中區沒放大
- **筆電 1440px 寬但有觸控螢幕** → 同上
- **手機接藍牙滑鼠**，380px 寬但指標是細的 → 命中區被不必要地撐大

🔴 **視窗寬度與輸入方式之間沒有任何必然關係。**
而這件事在本份的驗證腳本裡被意外證實了（見下方「工具限制」一節）：
CDP 的 `mobile` 旗標與視窗尺寸對 `hover` / `pointer` 的答案**毫無影響**，
只有觸控模擬會改變它們。

### 另一個錯誤：:hover 在觸控裝置上會黏住

```css
/* ✗ 不分裝置都給 hover */
.card:hover { transform: translateY(-4px); }
```

觸控裝置上沒有「移開」這個動作 —— 使用者點一下，
`:hover` 狀態會**留在那裡直到他點別的地方**。
於是卡片浮起來不下去，看起來像壞掉。

---

## 做法：把能力解析成 token，元件只讀 token

原站的做法是**元件各自寫 `@media`**。實測 `captures/radix-input/styles.css`
共 **58 個能力查詢區塊**：

| 條件 | 區塊 | 宣告 | 它在管什麼 |
|---|---|---|---|
| `(hover: hover)` | 49 | 153 | **視覺回饋** —— `background-color` 31、`box-shadow` 15 |
| `(pointer: coarse)` | 6 | 23 | **命中與按壓** —— `:active` outline 8、tap-highlight 1 |
| `(hover: none)` | 2 | 2 | **存在與否** —— `display: none` |
| `(hover: none) and (pointer: coarse)` | 1 | 1 | 同上，但要求兩個條件都成立 |

🔴 **這個分佈本身就是結論**：三個條件各管一件不同的事，不是同一件事的三種寫法。

### 原站最精彩的一手：往內長的按壓光暈

```css
@media (pointer: coarse) {
  .rt-Link:where(:any-link, button):where(:active:not(:focus-visible, [data-state="open"])) {
    outline: .75em solid var(--accent-a4);
    outline-offset: -0.6em;     /* ← 負值：往元件內部長 */
  }
}
```

🔴 **三個設計決定疊在一起**：

1. **用 `outline` 不用 `box-shadow`** —— outline 不參與版面計算，不會把旁邊的東西推開
2. **`outline-offset` 是負的** —— 光暈長在元件**內側**，所以在密集列表裡不會蓋到鄰居
3. **顏色是 alpha（`--accent-a4`）不是實色** —— 要能透出底下的文字

⚠️ 第 3 點是本 bundle 的 `tokens/colors.css` 必須保留 alpha 的原因。
G-16／G-59 的教訓是 alpha 在工具鏈裡最容易被靜默丟掉，
所以本份把 alpha 階寫進 token 名字（`--ri-gray-a4`），讓它在 grep 時就看得出來。

### 本 bundle 的偏離：收斂成 token

```css
/* tokens/input.css —— 預設假設最保守的情況 */
:root {
  --ri-hit-min: 44px;
  --ri-hover-lift: 0px;        /* 🔴 0 ＝「沒有 hover 這個狀態」 */
  --ri-hover-tint: transparent;
  --ri-press-halo-width: 0.5em;
}

@media (hover: hover)   { :root { --ri-hover-lift: 1px; --ri-hover-tint: var(--ri-gray-a3); } }
@media (pointer: fine)  { :root { --ri-hit-min: 28px; } }
@media (pointer: coarse){ :root { --ri-hit-min: 44px; } }
```

元件端於是可以直接寫 `:hover`，**不必包 `@media`**：

```css
.ri-btn:hover { translate: 0 calc(-1 * var(--ri-hover-lift)); }
```

值為 `0px` 時整個效果自動不存在。

🔴 **這是對原站的刻意偏離**（原站是 58 個區塊散在各元件裡）：

| | 原站 | 本 bundle |
|---|---|---|
| 身分 | **元件庫** —— 每個元件要能單獨拿走 | **主題** —— 整站一套尺 |
| 做法 | 元件各自寫 `@media` | 收斂成 token，元件只讀 |
| 代價 | 每加一個元件要再想一次 | 多一層間接，要先懂 token 的意思 |

兩種都對，**取決於交付物是什麼**。
本份選後者的理由：使用者拿到 bundle 之後會加自己的元件，
只要掛上 `.ri-hit` 就有正確的行為，不必重新判斷一次裝置能力。

---

## 預設值的順序：先假設最保守，再往上加

```css
/* ✓ 本份 */
:root { --ri-hit-min: 44px; --ri-hover-lift: 0px; }   /* 假設：手指、不能 hover */
@media (hover: hover)  { :root { --ri-hover-lift: 1px; } }
@media (pointer: fine) { :root { --ri-hit-min: 28px; } }
```

```css
/* ✗ 反過來寫 */
:root { --ri-hit-min: 28px; --ri-hover-lift: 1px; }   /* 假設：滑鼠 */
@media (hover: none)     { :root { --ri-hover-lift: 0px; } }
@media (pointer: coarse) { :root { --ri-hit-min: 44px; } }
```

🔴 兩者在**查詢命中的裝置上**行為一樣，差別在**查詢都沒命中**的時候：
舊瀏覽器、不回報能力的嵌入式裝置、`pointer` 值超出已知關鍵字的新裝置 ——
第二種寫法會給它們一套「只有滑鼠能用」的介面，而且沒有任何訊號。

---

## 六條驗證主張

`node scripts/_ri-claims-2026-10-08.mjs` —— **6/6 成立**，
開真瀏覽器 ＋ CDP 切換觸控模擬，量 computed 值。

| # | 主張 | 實測 |
|---|---|---|
| 1 | hover 樣式只存在於真的能 hover 的裝置 | `(hover:hover)` → lift **1px** / tint `rgb(255 255 255/.06)`；`(hover:none)` → lift **0px** / tint `transparent` |
| 2 | 命中區由指標精度決定，不是視窗寬度 | `--ri-hit-min` **28px → 44px**，按鈕**實際高度** 28px → 44px，**視窗兩輪皆 1440px** |
| 3 | `any-pointer` 與 `pointer` 問不同的事 | ⚠️ **規則存在性驗證**（非行為驗證，見下）：走訪 7 張表，3 條 `any-pointer`×`pointer` 複合條件 |
| 4 | 手勢攔截交給 CSS 不是 JS | `pan-area` 的 `touch-action=pan-y`、`overscroll-behavior-y=contain`，而 **body 仍是 `auto`** |
| 5 | 捲軸用標準屬性算進版面 | 容器與 `html` 的 `scrollbar-gutter` 皆 `stable`；`::-webkit-scrollbar` **0 處**（原站 10 處） |
| 6 | 能力層與偏好層互不干擾 | `prefers-reduced-motion:reduce` 關掉 transition（`0s`），而 `--ri-hit-min` **仍是 44px** |

### 🔴 主張 2 的關鍵斷言：視窗寬度兩輪必須相同

如果不斷言這一點，「按鈕變高了」可能只是 RWD 造成的，
而本份的主張是「**跟視窗無關**」—— 那就會變成拿錯的證據支持對的結論。

### 🔴 主張 4／5 都有反向斷言

- 主張 4 不只檢查 `pan-area` 有設 `touch-action`，**還檢查 `body` 沒有被設** ——
  因為「整頁攔手勢」正是本份要反對的做法，只驗正面會讓它溜過去
- 主張 5 不只檢查 `scrollbar-gutter` 有值，**還數 bundle 自己有沒有用
  `::-webkit-scrollbar`** —— 用了就與主張矛盾

### ⚠️ 工具限制：主張 3 無法做行為驗證（G-68）

headless 的觸控模擬是**整組切換**的。實測四組組合：

| 組合 | `hover` | `pointer` | `any-pointer` |
|---|---|---|---|
| A 預設（桌機） | hover | fine | fine |
| B 觸控 ＋ `mobile:false` | none | coarse | coarse |
| C 觸控 ＋ `mobile:true` | none | coarse | coarse |
| D 無觸控 ＋ `mobile:true` | hover | fine | fine |

🔴 **做不出 `pointer: fine` ＋ `any-pointer: coarse`**（混合裝置）這個組合 ——
B 列顯示開觸控時兩者同時變 coarse。

所以主張 3 改驗三件能驗的事：① 規則真的在 CSSOM 裡
② 條件是**複合**的（單獨 `any-pointer` 無法區分混合裝置）③ 規則不是空殼。
**輸出裡明確標注「規則存在性驗證（非行為驗證）」** ——
不可以寫成「實測混合裝置下 XXX」，那會是假的實測。

⚠️ 另一個附帶發現：**A 與 D 相同、B 與 C 相同** ⇒
`mobile` 旗標與視窗尺寸對能力查詢毫無影響。
那正好是本 bundle 主張的獨立佐證。

### 負向控制

`bash scripts/_ri-negctl-2026-10-08.sh` —— 八個植入，每個都必須被抓到，
**且還原後必須回到 6/6**（只測一個方向等於沒測）。

植入清單：① hover 位移預設就有值 ② 粗指標命中區降到 28px
③ 複合條件拿掉 `pointer:fine` ④ `body` 設 `touch-action: none`
⑤ `html` 的 `scrollbar-gutter` 改回 `auto` ⑥ 加一處 `::-webkit-scrollbar`
⑦ `prefers-reduced-motion` 下把命中區一起縮小 ⑧ 拿掉量測標記

🔴 每個植入前都先 `grep -c` 確認**植入真的進去了** ——
否則「植入後仍全綠」會被誤讀成「斷言沒鑑別力」，實際上是植入沒生效（G-61 同形）。

---

## 怎麼看到它

🔴 **本 bundle 的識別度在一般瀏覽下完全看不見** ——
桌機看到一套樣式、觸控裝置看到另一套，而截圖只能拍其中一套。

所以 `examples/home.html` 做了一個原站沒有的**能力顯示器**：

```css
/* 純 CSS，沒有 JavaScript —— 因為本份的主張就是「這件事 CSS 自己知道」 */
.ri-cap-hover .ri-capability__val::after { content: "none（不能 hover）"; }
@media (hover: hover) {
  .ri-cap-hover .ri-capability__val::after { content: "hover（可以 hover）"; }
}
```

它把當下偵測到的四個值直接寫在畫面上。
**用桌機與觸控裝置分別打開同一頁，四個值都會變。**

⚠️ 用 JS 顯示會削弱主張（那就變成「JS 偵測得到」而不是「CSS 自己知道」），
所以刻意用 `content` ＋ 能力查詢做。

### 在 Chrome DevTools 裡自己試

1. 開 `examples/home.html`
2. 按 **Toggle device toolbar**（⌘⇧M）—— 它會同時開啟觸控模擬
3. 四個值會立刻變，按鈕高度 28px ↔ 44px

---

## 刻意偏離原站的四處

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 58 個 `@media` 散在各元件 | 收斂成 token | 交付物是主題不是元件庫（詳見上方對照表） |
| 2 | `::-webkit-scrollbar` 10 處 | **0 處**，改用 `scrollbar-gutter` / `-width` / `-color` | 非標準屬性只有 Blink 認；而且主張 5 的立場就是「用標準的」 |
| 3 | `"Segoe UI (Custom)"` / `"Open Sans (Custom)"` | 去掉 `(Custom)` 後綴 | 那是 Vercel 字體子集化工具的命名，**在使用者機器上永遠不會命中任何字型** |
| 4 | 30 組 `rt-*` keyframes | 只留 1 組（按壓光暈浮現） | 其餘是 Radix Themes 元件庫的進出場動畫，與本主題無關（G-88：無關元件的樣式會冒充成設計特徵） |

---

## 刻意補寫的三處（原站沒有）

| # | 元件 | 為什麼加 |
|---|---|---|
| 1 | **能力顯示器** `.ri-capability` | G-6 同型的坑：識別度看不見就無法交付 |
| 2 | **Tooltip 的替代路徑** `.ri-tooltip-fallback` | 原站在 `(hover: none)` 下把 tooltip 觸發器 `display: none` —— 🔴 **只藏不補等於那個資訊在觸控裝置上消失了**。本份同時顯示常駐文字 |
| 3 | **`(pointer: none)` 分支** | 原站沒有處理「完全沒有指標裝置」（遙控器、語音、純鍵盤電視介面）。此時 hover 與按壓都沒有意義，**焦點環是唯一的狀態訊號**，所以本份把它加粗到 3px |

⚠️ 這三處在 `_ri-claims` 裡**不做任何主張** —— 它們是延伸，不是原站實測值。

---

## 不要做的事

| ✗ | 為什麼 |
|---|---|
| `@media (max-width: 768px) { .btn { min-height: 44px } }` | 視窗寬度與輸入方式無關（見開頭的三個反例） |
| `:focus { outline: none }` | `(pointer: none)` 的裝置會完全失去回饋。用 `:focus-visible` 讓瀏覽器決定 |
| `body { touch-action: none }` | 連帶卡住整頁捲動。只設在真的需要的容器上，並用 `pan-y` 這類分軸值 |
| `-webkit-tap-highlight-color: transparent` 之後不補回饋 | 那是「拿掉系統回饋卻沒給自己的」。原站在 label 上設 transparent 時**同時**給了 outline 光暈 |
| 用 JS 的 `'ontouchstart' in window` 判斷 | 「有觸控能力」不等於「現在正在用觸控」—— 混合裝置上這個判斷永遠是錯的一半 |
| 把 `any-pointer` 當 `pointer` 的別名 | 它們問的是不同的問題（主張 3） |

---

## 檔案

```
bundles/radix-input/
├── styles.css                  單一入口（五條 @import，順序有意義）
├── .no-webfonts                零載入的理由（🔴 原站正文本來就是系統字體）
├── tokens/
│   ├── colors.css              色彩（含 🔴 必須保留 alpha 的光暈色）
│   ├── input.css               🔴 **識別度在這裡** —— 能力 → 數值
│   └── scale.css               尺標 / 圓角 / 動態 / 字體
├── components/
│   ├── layout.css              基礎元素 ＋ 三個能力 utility
│   └── components.css          元件（只讀 token，兩個註明的例外）
└── examples/
    └── home.html               含能力顯示器與六個 data-ri-claim 量測點
```

### 載入順序不可調換

`colors.css` → `input.css` → `scale.css` → `layout.css` → `components.css`

- `input.css` 的按壓光暈引用 `colors.css` 的 alpha 色
- `layout.css` 的 `.ri-hit` 直接用 `input.css` 定的 token

---

## 選站紀錄

`status.mjs --quota` 四格缺 1，但**四格全部已被實測封鎖並寫進 BACKLOG**：
`form-stateful`（09-28，8 個 classless 框架，picocss 用 `aria-invalid` ＝ 定義排除）、
`vertical-writing`（09-28，30 個日文站只有 iwanami 真的直排）、
`metric-derived-spacing`（10-04＋10-06，100+ 站，補空洞軸最高只到「試用」）、
`cjk-line-breaking`（10-06，30 站，核心軸非零 5 站除 ics.media 全不合格）。
10-07 的 `@scope`（34 站全 0）與 `shape-outside`（25 站僅 1 站且是試用）亦已封鎖。

所以依 G-19／G-25 改問缺席維度。

### 🔴 本輪學到的一課：憑印象挑「很新的規格」會系統性落空

今晚第一輪我憑印象列了四個叢集，**59 站實測全部落空**：

| 叢集 | 結果 |
|---|---|
| H `reading-flow` / `reading-order` | 22 站核心軸全 **0**（`_cand-flow-2026-10-08.mjs`）|
| I `@counter-style` / `target-counter` | 16 站最高 core=2 且 CSS 全 offsite（`_cand-counter-2026-10-08.mjs`）|
| J `contrast-color()` / 相對色 | 21 站最高是 `lea.verou.me` 的 10 處，但 🔴 **9 個選擇器裡 8 個是 Prism 語法高亮的 token 色 ＝ 第三方套件適配**（G-7／G-88 來源污染）|
| K `@function` / `if()` | `kizu.dev` 真的在用 `if(style())` 7 處，但全在單一 `@layer mixins.preview` ＝ 試用 |

⚠️ **共同形狀：我挑的都是「規格很新但生態還沒開始用」** ——
與 `form-stateful` 的 `:user-invalid`、`@scope` 完全同形。

✅ **第二輪改變提問方式**（`_gap2-2026-10-08.sh`）：
不問「哪個新規格很酷」，改問「**capture 側有真實訊號、而 bundle 側是 0** 的軸」。

- capture 側非零 ＝ 真實網站確實在用（不是規格文件上的能力）
- bundle 側 0 ＝ 這個庫沒有任何一份在講它

一跑就量到一整叢（59 bundle / 70 capture）：

| 軸 | bundle | capture |
|---|---|---|
| `@media (hover:` | **0** | **702** |
| `@media (pointer:` | **0** | 231 |
| `any-hover` / `any-pointer` | **0** | 214 |
| `touch-action` | **0** | 110 |
| `overscroll-behavior` | **0** | 53 |
| `scrollbar-gutter` | **0** | 12 |

對照組 `line-height` 520 / `border-radius` 565 證明尺沒壞。

### 候選實測

`node scripts/_cand-input-2026-10-08.mjs`（可重跑）掃 16 站：

| 站 | core | 軸 | CSS | 判定 |
|---|---|---|---|---|
| **`www.radix-ui.com`** | **59** | 4/5 | 749KB 全第一方 | ✅ **選它** —— hover 49+3、pointer:coarse 7，有 `(hover:none) and (pointer:coarse)` 複合條件 |
| `base-ui.com` | 17 | **5/5** | 159KB 全第一方 | 次選（五軸全中，但量少三倍）→ 第 2 份的首選候選 |
| `www.figma.com` | 44 | 3/5 | 141KB | 量夠但缺 ④⑤ 兩軸 |
| `obsidian.md` | 40 | 3/5 | 149KB | 同上 |
| `www.tldraw.com` | 12 | 4/5 | 109KB | 量偏少 |
| `www.notion.com` | 11 | 4/5 | 1564KB | 同上 |
| `miro.com` | 4 | 3/5 | ⚠ offsite | 量太少 |
| `m3.material.io` / `developer.apple.com/design` | **0** | 0/5 | — | ⚠️ 最該講這件事的兩個官方設計系統，核心軸是 **0** |
| `excalidraw.com` | 0 | 2/5 | 205KB | 只有 ④⑤ 配套軸，沒有能力查詢 |

🔴 G-143 已查：`python3 scripts/check_prior_verdict.py https://api.example.com/` 無既有記錄。
全 repo grep `radix` 只命中 `bundles/anchor-follow/README.md` 的一行
「m3 / spectrum / … / radix / … 0~2 全部不足」—— 那是**別的維度**（anchor positioning）
量為 0 的紀錄，不是否決。

### ⚠️ 量測器自己的 bug（修在流程中，記下來）

`_cand-input` 第一版對 `obsidian.md` / `tldraw.com` / `base-ui.com` 三站
回報 `✗ Cannot read properties of undefined (reading 'trim')`。

🔴 **那看起來像抓取失敗**（而且「CSS 第一方 149KB」那行已經先印出來了），
若照字面記進 BACKLOG，就會把三個站永久記成「抓不到」——
而修好之後它們分別跑出 **core=40 / 12 / 17**，其中 `base-ui.com` 是唯一的 5/5。

根因：`declValues(t, prop)` 用 `(${prop})` 當捕獲組，而軸④傳的 pattern
自己帶括號（`overscroll-behavior(-[xyi]\w*)?`）⇒ 那個括號變成第 2 個捕獲組
⇒ `m[2]` 拿到後綴而不是值，沒後綴時是 `undefined`。
修法：兩層都改成非捕獲組 `(?:...)`。

⚠️ **附帶記一筆流程錯誤**：第一次我**猜**是另一個函式（`capQueries` 的 `m[1]`）
的問題就直接動手改，改完照樣炸。
正確做法（G-11）是先把 stack 印出來觀察 —— 而 `catch` 只印 `e.message`
把 stack 吞掉了（G-98 同形）。
✅ 同源的脆弱寫法在 `_cand-flow` / `_cand-counter` 也有（G-12：能力不會自己跨檔案傳遞），
已一併改成非捕獲組，並**重跑確認那兩輪的數字沒變**（kizu K=13、infra core=2）。

### ⚠️ verify 注入的三個陷阱（DESIGN.md 的註解踩了三次）

`verify.mjs` 會把 DESIGN.md 裡所有 CSS 圍欄區塊抽出來注入探針頁，
但抽取與過濾各有陷阱，**三個都會讓特徵 CSS 靜默消失**：

| 陷阱 | 機制 | 後果 |
|---|---|---|
| 區塊內含 `✗` | `cssBlocks` 把它當反例示範 | 整塊不注入 |
| 區塊內含「不要做的事」五個字 | 同上（同一條過濾） | 整塊不注入 |
| 註解裡寫出三個反引號 ＋ `css` | 被抽取 regex 當成**區塊結束符** | 後半段整個消失 |

🔴 **三者的錯誤訊息完全一樣**：
`✗ 特徵 CSS「inset 陰影」有寫但在探針頁沒生效——選擇器可能對不上`

⚠️ 那個訊息把人往「選擇器寫錯」帶，而三次的根因都不是選擇器。
更糟的是**修掉第一個之後錯誤數不會變少**（因為第二個接著生效），
容易讓人以為第一個沒修對（G-15／G-21 同形）。

✅ **判準：報「沒生效」時，先讀 `systems/<slug>/probe.html` 確認
那個區塊到底有沒有被注入**，再去看選擇器。
一行就能查：

```bash
grep -c '\-\-ri-ring-inset' systems/radix-input/probe.html
```

⚠️ 同時記住 G-2：選擇器必須**雙寫** —— bundle 的 `.ri-*` class
加上探針頁的 `[data-comp="card"]` 屬性，而且屬性選擇器
**不可加元素限定**（探針頁用 `<span>`、真實 bundle 用 `<div>`／`<a>`，
寫死標籤必然有一邊不中，G-44）。

### ⚠️ 順手修的 verify.mjs 漏洞（第三層）

本份驗證時 verify 報「排版『li』字級差 0%、行高差 0.23」。
查下去：**原站的 `li` 樣本是 `null`**（首頁沒有清單元素），
而 `report.json` 的 `matchedAgainst` 寫的是 **`h4`** ——
它拿標題的行高來比內文的行高，那 0.23 是兩個不同語意的東西相減。

🔴 根因是 `familyOfToken()` 認不出 `li` / `blockquote` / `small` / `pre`
這些**直接用 HTML 標籤名當 token 鍵**的情形 ⇒ 回 `'other'`
⇒ `'other'` 的候選池是**全域**（而非同語意族）
⇒ `crossFamily` 的判定因為「token 族是 other」而整條被跳過。

KNOWN-ISSUES 的「verify.mjs：模糊比對到原站根本沒有的標籤」條目
已經修過兩層（跨族判 unverifiable、模糊比對只在同族內找），
**這是第三層**。已修：`familyOfToken` 最後退回 `familyOf` 的標籤規則。

⚠️ 誤報方向是「把對的報成錯的」（同 G-16）——
照它「修」會讓 `li` 變成 700 粗體的 1.38 行高，列表糊進標題。

---

## 第 2 份要補什麼（給下一輪）

G-153：第 2 份要**補第一份的空洞**，不是「同樣好的另一個」。

本份的解法是「**能力解析成 token，元件只讀 token**」。
所以第 2 份該是**同一個問題的另一種解法**，例如：

- 🔴 **`base-ui.com`** —— 本次實測 **5/5 全軸命中**（本份只有 4/5，缺 `scrollbar-gutter`），
  而且它是**元件各自寫 `@media`** 的路線，正好與本份的 token 路線成對照。
  它還有 `@media not (hover:hover)` 這種否定語法（本份沒有）
- **`(pointer: none)` 真的當主場景的站** —— 電視／車機介面。本份只是補寫了一個分支，
  沒有任何原站實測值
- ⚠️ **不要**拿「有用 `@media (hover: hover)` 的站」來填 ——
  capture 側 702 處意味著幾乎每個站都有，那是 reset 不是設計系統（同 `form-stateful`
  的教訓：46 份 bundle 每份都有 `input` 樣式，但那不是狀態設計）

判準沿用本次：核心軸出現在**多個元件**上，且能說出
「它取代了什麼本來要手寫的做法」。
