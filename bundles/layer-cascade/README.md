# Layer Cascade

**具名層決定覆蓋權的設計系統** —— 誰蓋掉誰由「在第幾層」決定，
不由「選擇器寫得多精確」決定。

- 拆解自 **[daisyui.com](https://api.example.com/)**，擷取於 2026-09-18
- 風格分類 `cascade-layered`（Library 第 1 份，也是新增這個分類的原因）
- 字型 Outfit（SIL Open Font License 1.1，已內嵌）

![UI Kit](assets/preview-ui-kit.png)

---

## 為什麼新增一個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **18 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（41 個既有 bundle vs 47 份既有 capture）：

| 機制 | bundle 覆蓋 | 原站在用 |
|---|---|---|
| `@layer` | **0** | 13 站 |
| `light-dark()` | **0** | 2 站 |
| `@property` | 1 | 11 站 |
| `:has()` | 1 | 30 站 |
| `oklch()` | 3 | 7 站 |
| 對照：class 排列組合變體 | 174 處 | — |

可重跑：

```bash
bash scripts/_gap-2026-09-18.sh
```

**全庫的覆蓋關係清一色靠選擇器特異性競爭**，
沒有任何一份把覆蓋權交給層序 —— 這不是缺一格，是整個維度是空的，
而且**原站早就在用了，庫沒收到**，正是 G-19 說的那種洞。

⚠️ 分類 `desc` 寫的是判準不是外觀（G-25 附帶）：
**覆蓋權是否由具名層的先後順序決定** ——
只是把整份 CSS 包進一個 `@layer` 的不算這一類
（那是加了個容器，層級關係仍由特異性決定）。

---

## 選站的前提驗證（G-20）

「這個站是 X 風格的代表」必須先查證再動手。實測四個候選的服務端 CSS：

| 站 | `@layer` | `oklch` | `color-mix` | `@property` | 選用 |
|---|---|---|---|---|---|
| **daisyui.com** | **17**（含巢狀 `daisyui.l1.l2.l3.l4`） | 843 | 176 | 73 | ✅ |
| tailwindcss.com | 5 | 0 | 1113 | 123 | 次選 |
| open-props.style | **0** | 17 | 0 | 0 | ❌ |
| picocss.com | 0 | 0 | 0 | 0 | ❌ |
| smolcss.dev | 0 | 0 | 0 | 0 | ❌ |

🔴 **`open-props.style` 看起來最像這一類，實測 `@layer` 是 0。**
它用 `light-dark()` 但完全沒有分層 —— 若憑「它是 CSS 變數的代表站」
就選它，會做出一份沒有層序的 bundle。
**G-20 的教訓在這裡又救了一次：grep 到概念不代表它被實作。**

---

## 三個識別特徵

### ① 層序取代特異性競爭

```css
@layer lc.reset, lc.tokens, lc.base, lc.layout,
       lc.components, lc.variants, lc.states, lc.utilities;
```

這一行在 `tokens/colors.css` 的**第一行**，整個系統的覆蓋規則就這一句。

| 層 | 內容 | 能蓋掉誰 |
|---|---|---|
| `lc.reset` | 瀏覽器預設歸零 | 無 |
| `lc.tokens` | 變數與主題 | reset |
| `lc.base` | 元素預設樣式 | 以上全部 |
| `lc.layout` | 版面工具 | 以上全部 |
| `lc.components` | 元件本體 | 以上全部 |
| `lc.variants` | 角色與尺寸 | 以上全部 |
| `lc.states` | hover / focus / disabled | 以上全部 |
| `lc.utilities` | 單一用途工具類 | **全部** |

**實測驗證**（`scripts/_lc-render-check.mjs`）：
`.lc-u-mono`（特異性 0-1-0）確實蓋掉了 `.lc-card-title`
在 `lc.components` 層的 `font-family`。

⚠️ **這帶來一個實務上很重要的性質：**
**這份 CSS 可以任意順序合併、壓縮、拆檔，覆蓋關係都不會變。**
靠特異性的寫法換個打包順序就可能壞掉。

🔴 **但有一個前提：層序宣告那一行必須最先執行。**
所以 `styles.css` 裡 `tokens/colors.css` 一定要第一個 `@import`。
若先匯入別的檔案，層會按「首次出現順序」自動建立，順序就錯了。

### ② 顏色只定義兩個值，其餘全部推導

每個語意角色只有「基色 + 其上的文字色」：

```css
--lc-primary: oklch(45% 0.24 277.023);
--lc-primary-content: oklch(93% 0.034 272.788);
```

邊框、陰影、hover、active、disabled 全部用 `color-mix()` 從基色算出來，
所以新增一個角色只要兩行：

```css
@layer lc.variants {
  .lc-btn-brand {
    --lc-btn-bg: oklch(55% 0.2 300);
    --lc-btn-fg: oklch(97% 0.02 300);
  }
}
```

不必為它寫 border / shadow / hover / active / disabled。

⚠️ **這也是為什麼本 bundle 刻意不列舉 hover 色**：
列舉就違背了這套系統的識別度。

### ③ `--depth` 與 `--noise` 是「數字旋鈕」不是顏色

```css
--lc-depth: 1;   /* 無單位數字 */
--lc-noise: 0;
```

它們被**乘進**陰影的 alpha 與邊框加深的百分比：

```css
--lc-btn-border: color-mix(in oklab, var(--lc-btn-bg),
  #000 calc(var(--lc-depth) * 5%));
--lc-btn-inset: inset 0 0.5px 0 0.5px
  oklch(100% 0 0 / calc(var(--lc-depth) * 0.06));
```

所以 `[data-depth="flat"]` 只改一個數字，整組立體效果一起消失，
**不必碰任何顏色值**。實測 `depth: 0` 時所有陰影色都是全透明。

🔴 **這是 DESIGN.md 的 schema 表達不了的東西** ——
schema 只能記「陰影是什麼值」，記不了「陰影由一個旋鈕算出來」。
看 DESIGN.md 會覺得這份系統的陰影很單薄，要看 CSS 才知道它怎麼生出來。

---

## 主題

**兩條路都支援，且都不需要 JavaScript：**

```html
<!-- ① 屬性切換 -->
<html data-theme="dark">

<!-- ② 純 CSS：靠 :has() 回頭看子樹裡的 radio -->
<input type="checkbox" class="lc-theme-controller" value="dark">
```

⚠️ **原站沒有用 `light-dark()`**（實測 0 處），它用的是
「兩組完整 token 值 + 選擇器切換」。本 bundle 照原站做法 ——
因為 `light-dark()` 無法表達原站的 35 個具名主題。

🔴 **淺色也必須能「明確指定」，不能只靠「沒指定就是淺色」。**
初版只寫了 dark 那一路，於是在**作業系統偏好深色**的環境下
（headless Chrome 預設就是），使用者沒有任何辦法切回淺色 ——
深色來自 `prefers-color-scheme`，而沒有任何選擇器蓋得掉它。
⚠️ 症狀是「切換無效」，很容易誤判成 `:has()` 不支援。

---

## 對比校正（G-3：原站不合格的不照抄）

下表由 `scripts/_lc-render-check.mjs` **從真實渲染畫素**實算
（不是從 CSS 值推算），兩個主題都測：

| 角色 | 主題 | 原站對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| primary | light | 6.75 | 原樣保留 | 6.75 |
| **primary** | **dark** | **4.13 ✗** | `58%` → `55%` 明度 | **4.68** |
| **secondary** | 兩者 | **3.05 ✗** | content `94%` → `24%` | **4.52** |
| accent | 兩者 | 5.09 | 原樣保留 | 5.09 |
| neutral | 兩者 | 15.68 | 原樣保留 | 15.68 |
| info | 兩者 | 6.34 | 原樣保留 | 6.34 |
| success | 兩者 | 5.12 | 原樣保留 | 5.12 |
| warning | 兩者 | 5.24 | 原樣保留 | 5.24 |
| error | 兩者 | 5.48 | 原樣保留 | 5.48 |

兩處修正都**只動明度，色相與彩度完全不動** ——
粉紅與藍紫的識別度來自色相。
原始值以 `--lc-secondary-content-raw` / `--lc-primary-raw` 留存。

⚠️ **draft.json 只報了 1 個不合格**（secondary），
dark 主題那個是**渲染驗證才抓到的** ——
因為 extract 只看 capture 當時的 light 主題。

---

## 動態

原站定義 18 組 keyframes，但實測 `animationRules` 只有 16 條真的掛上
`animation`。本 bundle 只複製**真的被使用**的：

| keyframes | 掛在哪 | 時長 / easing |
|---|---|---|
| `dropdown` | `.dropdown[popover]` | 0.2s ease |
| `toast` | `.toast > *` | 0.25s ease-out |
| `radio` | `.radio:checked` | 0.2s ease-out |
| `skeleton` | `.skeleton` | 1.8s ease-in-out infinite |
| `progress` | `.progress:indeterminate` | 5s ease-in-out infinite |
| `reveal` | 進場（3 個 delay 變體） | 0.5s ease-out |

⚠️ **G-9 式的誠實標註：** `aura` / `aura-glow` / `aura-glow-after` /
`rating` / `menu` / `set-page-has-scroll` 這 6 組在原站有定義但
**掛載數為 0** —— 不是漏抄，是原站沒在用，它們依賴首頁特有的 DOM
（光暈背景、星級評分）。搬進通用 bundle 會變成沒有出處的裝飾。

🔴 **這個 bundle 的動態全部是時間驅動。**
識別度在層序，不在動態 —— 與 `scroll-cinema`（捲動驅動）刻意區分。

---

## 字型策略：混合

原站實測：

| 元素 | 字體 | 字重 |
|---|---|---|
| h1 / h2 / a | **Outfit**（webfont） | 400 / 900 / 300 |
| h3 / p / li / body | `ui-sans-serif`（系統字） | 400 |
| button / code / pre | `ui-monospace`（系統字） | 300–400 |

🔴 **只有展示層用 webfont，正文與 UI 一律系統字。**
這不是疏漏 —— 元件庫的示範頁要跑在任何專案裡，
正文綁死一個 webfont 會跟使用者的專案字型打架。

因此本 bundle **沒有** `.no-webfonts` 標記（它真的內嵌字型），
但正文 stack 刻意保持系統字。
單一可變字型檔涵蓋 100–900，所以只有兩個檔案
（latin 32KB + latin-ext 15KB），不是 9 個字重各一檔。

---

## 檔案

```
styles.css                  入口（@import 順序有意義）
tokens/colors.css           🔴 第一行宣告層序 + 語意角色 + 雙主題 + depth 旋鈕
tokens/fonts.css            Outfit @font-face + 三組 stack
tokens/scale.css            間距（4px 基數）/ 字級 / 行高
components/layout.css       reset（lc.reset）+ 版面（lc.layout）
components/components.css   元件 / 變體 / 狀態 / 工具，四層
components/motion.css       6 組 keyframes 與對應元件
examples/ui-kit.html        全元件展示 + 層序說明
examples/home.html          首頁版面
assets/fonts/Outfit/        可變字型 + OFL.txt
```

## 驗證

```bash
node scripts/verify.mjs daisyui          # token 還原度
node scripts/check-bundles.mjs layer-cascade
node scripts/verify-fonts.mjs layer-cascade
node scripts/audit-render.mjs layer-cascade
node scripts/_lc-css-lint.js layer-cascade      # 註解結構 / 括號 / G-15
node scripts/_lc-render-check.mjs               # 🔴 49 項行為驗證
```

🔴 **最後那支是這個 bundle 最重要的驗證**，因為這份系統的賣點是
**行為**（層序決定覆蓋權）而不是值 ——
`verify.mjs` 只比對 token 數字，驗不出「層序有沒有生效」。

它驗七件事，每件都有明確預期值：
① `@layer` 真的被解析成 `CSSLayerStatementRule`
② 工具類（0-1-0）真的蓋掉元件層巢狀選擇器（0-2-0）
③ 狀態層層序真的在變體層之後
④ `--depth` 旋鈕真的讓陰影歸零
⑤ 雙主題兩條路（屬性 + `:has()` radio）都真的生效
⑥ Outfit 真的從本地載入（不是無聲 fallback）
⑦ 16 顆語意按鈕（8 角色 × 2 主題）對比全部 ≥ 4.5

**自我驗證**（證明它會抓，不只是會變綠）：

```bash
bash scripts/_lc-render-selftest.sh     # 六種植入，每種都必須讓對應項目變紅
bash scripts/_lc-lint-selftest.sh       # 四種真 bug + 兩種無害寫法
```

---

## 量測陷阱（寫給下一個驗證這份 bundle 的人）

這三個都實際踩過，而且**每一個都會產出「看起來合理的數字」**：

1. 🔴 **不要自己解析 computed style 字串算對比。**
   顏色是 `oklch()`，`getComputedStyle` 回傳 `oklch(0.45 0.24 277)`。
   用 regex 抓數字會把 L/C/H 當成 R/G/B，每顆都算出 1.0x ——
   失敗訊息長得像「bundle 對比全不合格」。
   正解：丟給 canvas `fillStyle`，讀回真實 sRGB bytes。

2. 🔴 **不要在同一個頁面實例上切主題後立刻量。**
   頁面在 OS 偏好深色下載入時 `:root` 已套用深色值，
   事後 `setAttribute` 讀到的仍是舊值（primary 讀成 `#605DFF`
   而 token 明明是 `#422AD5`）→ 誤判成 bundle 有 bug。
   正解：**每個主題各自重新載入頁面**。

3. 🔴 **不要在迴圈裡 `scrollIntoView` 再統一截圖。**
   每次捲動都會讓先前量到的座標全部失效，
   取樣點落在別的按鈕上（primary 取到 `#08D493`，那是 success 的綠）。
   正解：捲到頂 + `captureBeyondViewport` 拍整頁，用文件座標。
   **並且加「取樣自檢」**：畫素必須等於該元素 computed 的
   `background-color`，不等於就代表座標對錯了元素。

⚠️ **第 3 點最危險** —— 它產出的是數字而不是錯誤，
跟真的對比值長得一模一樣。現在 `_lc-render-check.mjs`
會先驗「取樣命中」再驗「對比夠不夠」，取樣錯就不拿來判定。
