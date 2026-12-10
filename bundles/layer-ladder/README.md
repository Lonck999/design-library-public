# Layer Ladder

**語意 × 角色 × 強度 的三軸 token 網格** ——
覆蓋權由八層具名層的先後順序決定，選擇器特異性完全不參與比較。

- 拆解自 **[webawesome.com](https://api.example.com/)**（Web Awesome，
  Shoelace 團隊的 Web Components 元件庫官方站），擷取於 2026-09-19
- 風格分類 `cascade-layered`（Library 第 2 份，配額 2/2 滿）
- 字型：**無內嵌** —— 系統字體堆疊（`ui-sans-serif` / `ui-monospace` / `ui-serif`）
- **預設深色**（與原站 `<html class="wa-dark">` 一致），`.ll-light` 是覆蓋版

---

## 與第 1 份 cascade-layered 的分工

兩份都符合分類判準（**覆蓋權由具名層先後決定**），但手法完全不同 ——
不是重複收藏：

| | layer-cascade（daisyui） | **layer-ladder（本份）** |
|---|---|---|
| 層命名 | 巢狀點號 `daisyui.l1..l4` | 扁平八層 `native → overrides` |
| 顏色 | 每角色 2 個值，其餘 `color-mix()` 推導 | **11 階明度階梯 + 語意指派** |
| 尺度旋鈕 | 控「效果強弱」（0/1） | **控「尺寸倍率」（任意正數）** |
| RWD | 視窗斷點 | **容器查詢為主（36 : 14）** |
| 站別 | 框架文件站 | 元件庫官方站 |

前者的識別度在「推導」，後者在「階梯 + 命名 + 指派」。

---

## 🔴 八層層序

原站 `dist/styles/layers.css` 的原文（已查證）：

```css
@layer wa-native, wa-base, wa-utilities, wa-color-palette,
       wa-color-variant, wa-theme, wa-theme-dimension, wa-theme-overrides;
```

本 bundle 一對一對應：

| 順序 | 層 | 放什麼 |
|---|---|---|
| 1 | `ll.native` | 瀏覽器預設修正 |
| 2 | `ll.base` | 元素預設樣式 |
| 3 | `ll.utilities` | 低階工具（**會被元件蓋掉**）|
| 4 | `ll.color-palette` | 11 階色梯與 key |
| 5 | `ll.color-variant` | 語意轉接變數 |
| 6 | `ll.theme` | 元件本體 |
| 7 | `ll.theme-dimension` | 尺度與容器查詢 |
| 8 | `ll.theme-overrides` | 強度切換與工具類（**最強**）|

⚠️ **反直覺處：`utilities` 排在第 3 層（很前面）。**
所以「工具類能蓋掉元件」**不會因為它叫 utilities 就成立** ——
最終覆蓋權留給最後的 `theme-overrides`。
本 bundle 照這個安排：真正要贏的工具類（`.ll-u-*`）放在最後一層。

### 這件事是量出來的，不是宣稱的

```bash
node scripts/_ll-layer-order-check.mjs
```

真瀏覽器量 computed style，**兩個方向都測**：

```
① 正常層序：工具類在 ll.theme-overrides（最後一層）
  ✓ 🔴 工具類（0-1-0）蓋掉元件（0-2-0）
  ✓ 工具類的結果 = text-quiet  rgb(84, 88, 104)
  ✓ 元件的結果   = text-loud   rgb(16, 18, 25)
② negative control：同樣的宣告放在較前面的層
  ✓ 🔴 宣告在前面的層 → 元件贏（兩者同色）  rgb(16, 18, 25)
③ 旋鈕：space-scale 0.5 讓 padding 24px → 12px
④ 三軸：danger loud 的底色 = danger-fill-loud
9 通過 / 0 失敗
```

⚠️ **②是關鍵**：少了它，一個「工具類永遠贏」的錯誤實作也會全綠。

---

## 🔴 三軸色彩網格

```
語意（brand / neutral / success / warning / danger）
× 角色（fill 底 / border 框 / on 其上文字）
× 強度（quiet 最淡 / normal / loud 最重）
```

任何一格都是三段式命名，所以**不必查色票，用講話的方式就拼得出來**：

> 「品牌色的底、最重那階」＝ `--ll-color-brand-fill-loud`

底層是每色系 **11 階明度階梯**（95 最亮 → 05 最暗，**階名即明度**）。
語意 token 只是指向階梯上的某一階 ——
所以**換主題＝改指派，不動色值**：

```css
/* 深色（預設）*/
--ll-color-brand-fill-quiet: var(--ll-orange-05);
/* 淺色（.ll-light）—— 階梯一個字都沒改，只換指向 */
--ll-color-brand-fill-quiet: var(--ll-orange-95);
```

### 最值得抄走的一招：用 `clamp()` 當布林值

每條色階記著 **key**（最飽和的是第幾階），
據此自動決定疊在上面的文字該黑還是白，**全程純 CSS、零 JS**：

```css
--ll-orange-key: 60;
--ll-orange-gte-60: calc(100% - (clamp(0, 60 - var(--ll-orange-key), 1) * 100%));
--ll-orange-on: color-mix(in oklab, var(--ll-orange-10) var(--ll-orange-gte-60), white);
```

`clamp(0, X, 1)` 把任意數字壓成 0 或 1 —— **一個沒有 if 的 if**：

| key | gte-60 | 結果 |
|---|---|---|
| < 60（深色系） | 0% | 整份都是 `white` |
| ≥ 60（亮色系） | 100% | 整份都是 `{hue}-10` |

實算（`node scripts/_ll-contrast.js`）：6 個色系**全部 ≥ AA**。

---

## 🔴 尺度：每條只有一個旋鈕

```css
--ll-space-scale: 1;
--ll-font-size-scale: 1;
--ll-border-radius-scale: 1;
--ll-border-width-scale: 1;
```

改一個數字整組等比縮放，**不必動任何 rem 值**。附三個預設：

```html
<div class="ll-compact">      <!-- space-scale 0.75 -->
<div class="ll-comfortable">  <!-- space 1.25 + 圓角 1.5 -->
<div class="ll-squared">      <!-- 圓角歸零 -->
```

字級**不是列舉而是連乘**：從 `m` 往兩邊各乘／除 1.125²（約 1.266 倍），
用 CSS `round(…, 1px)` 對齊像素（不支援時有 `@supports` 降級）。

⚠️ 所以「字級尺標」不是一組值，而是一個等比數列的參數 ——
DESIGN.md 的 schema 記不住這件事，要看 `tokens/scale.css`。

---

## RWD：容器查詢為主

原站實測 **`@container` 36 處 vs `@media` 14 處**，
查詢條件用 **range 語法**（`width < 30rem`）而非 `max-width: 30rem`。

**判準：這件事取決於「螢幕」還是「容器」？**

| 情境 | 用什麼 |
|---|---|
| 頁面外邊距 | `@media`（取決於螢幕）|
| 卡片放進側欄要變緊湊 | `@container`（取決於容器）|

`examples/ui-kit.html` 第 ⑦ 節有實地示範：
**兩張 HTML 完全相同的卡片**放進寬度不同的容器，
窄的那張自動變緊湊、標題縮小、`ll-split` 改直排 —— 視窗寬度沒變。

🔴 **這兩件事讓本專案的 probe 一度誤判成「這個站完全沒有 RWD」**
（`probe-responsive.mjs` 原本只掃 `@media`、只認 `min/max-width`）。
已修並補 17 項雙向測試 —— 見 **AGENT-LESSONS G-114**。
修好後同一份 capture：**0 → 22 組斷點**。

---

## 動效是 opt-in 不是 opt-out

原站原文用 `prefers-reduced-motion: **no-preference**`
（使用者沒表態才播），而不是先放動畫再用 `reduce` 關掉。

兩者在已設定 `reduce` 的裝置上結果相同，
但在**無法表達偏好**的環境（舊瀏覽器、某些嵌入式 WebView）
前者靜止、後者會動。本 bundle 照抄這個較保守的立場。

原站只有 3 組自訂 keyframes，全部保留：
`ll-reveal`（進場淡入上移）、`ll-pulse`（box-shadow 擴散）、
`ll-marquee`（無限跑馬燈）。

⚠️ 前兩者原站都**只寫一個關鍵影格**，另一端靠元素現值當隱含起點／終點
—— 刻意寫法，不是漏寫。

**「不載入 motion.css，版面不變」**：`components/motion.css`
只寫 transition / animation / @keyframes，不寫任何影響版面的屬性。

---

## 字型：原站有 web font，本 bundle 刻意不收

⚠️ **理由要講精確，不能只說「原站沒用 web font」。**

- `styles.css` 的 `@font-face` **0 筆**、`.woff2` 引用 **0 筆**
- **但 `page.html` 有一行 preload**：`cera-round-pro-400.woff2`
  （實抓確認：HTTP 200、26,036 bytes、WOFF2/TrueType）
- `draft.json` 顯示 `cera-round-pro` 用了 **27 次**

**Cera Round Pro 是 TypeMates 的商用付費字型，不是 OFL**
→ 不得內嵌、不得轉散布（本 repo 慣例只內嵌 OFL 字型）。

那個字型在原站**只用於行銷頁標題**；設計系統本身四條字族都是系統堆疊，
用 CSS 的 **`ui-*` 泛型家族**（各平台原生 UI 字體）。

→ 不收它**不損失這套系統的識別度**，只少掉官網行銷頁的品牌字。

🔴 已放 `.no-webfonts` ——
`audit-fonts.mjs` 不得補字型，補了會消滅識別特徵。

---

## 樣本為什麼只有 5 個（G-7）

`draft.json` 報「3 個按鈕文字對比低於 AA」。
逐個查證後：**那三個都不是這套設計系統的按鈕。**

| 抽到的「按鈕」 | 實際是什麼 | 對比 |
|---|---|---|
| `Preview`（`wa-radio`） | 首頁元件示範區的分頁切換 | 4.08 |
| `Pro`（`pro`） | 行銷頁的方案徽章 | 3.00 |
| `Preview\nCode`（`components-demo`） | 同上，示範區外框 | 2.07 |

🔴 **真正的按鈕一個都沒抽到** —— 原站 61 個 `<wa-button>` 全在
shadow DOM，而首頁還有一個 `open` 狀態的 cookie-consent `<wa-dialog>`
（已被第三方濾除規則正確擋掉）。

處置照 G-7：**不採用這些樣本**，按鈕 token 改從第一方 CSS 變數推導
（`--wa-form-control-height-*`、`--wa-border-radius-m`、
`--wa-font-weight-action`、語意色三軸），並逐格實算對比。

**結果：本 bundle 17 組自用組合（深淺各半）全部 ≥ AA 4.5。**
唯一不合格的是原站那顆 Pro 徽章（3.00）—— 我們不採用它。

---

## 檔案結構

```
layer-ladder/
├── styles.css                  單一入口（@import 六個檔）
├── .no-webfonts                🔴 禁止 audit-fonts 補字型的標記
├── tokens/
│   ├── colors.css              🔴 第一行是層序宣告，必須第一個匯入
│   ├── fonts.css               四條語意字族（系統堆疊）
│   └── scale.css               五個旋鈕 + 各尺度階
├── components/
│   ├── layout.css              版面 + 容器查詢
│   ├── components.css          元件本體 + 語意轉接 + 工具類
│   ├── motion.css              動作層（可單獨不載入）
│   └── components.bundle.js    零相依 vanilla JS（window.LayerLadder）
└── examples/
    ├── ui-kit.html             九節完整展示（含層序實證）
    └── home.html               真實頁面（首頁 + 文件頁版面）
```

### 匯入順序

🔴 **`tokens/colors.css` 必須第一個** —— 它的第一行是層序宣告。
若先匯入別的檔案，層會按「首次出現順序」自動建立，順序就錯了。

⚠️ 除此之外**順序無所謂**：層序在第一行就定完了，
所以這份 CSS **可以任意順序合併、壓縮、拆檔，覆蓋關係都不會變**。
靠特異性與匯入順序的寫法，換個打包器就可能壞掉。

---

## JS 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
<script>
  document.body.innerHTML = LayerLadder.Card({
    title: '標題',
    body: '內容',
    semantic: 'brand',
  }) + LayerLadder.Button({
    text: '主要動作',
    semantic: 'brand',
    intensity: 'loud',
  });
</script>
```

🔴 **三個設計約定**（`node scripts/_ll-bundle-check.js` 驗，23/23）：

1. **只產出 class，不產出 `style` 屬性** ——
   行內樣式比任何層都強，用了就毀掉整個層系統
2. **語意與強度是兩個獨立參數** ——
   `ll-danger` + `ll-loud` 兩個 class，**不是** `ll-danger-loud`
   （所以新增語意只要在 CSS 加一組轉接變數，JS 完全不必改）
3. **JS 不含任何顏色值** —— 實測原始碼 0 個 hex、0 個 `rgb(`、0 個 `oklch(`

⚠️ 打錯 `semantic` / `intensity` / `preset` 會 `console.warn`，
**不靜默忽略** —— 否則畫面上只會看起來「比較淡」而不知道哪裡錯。

---

## 驗證

```bash
node scripts/verify.mjs webawesome          # 色彩 2/2、排版 6/6、特徵CSS 2/2
node scripts/_ll-layer-order-check.mjs      # 層序主張（含 negative control）9/9
node scripts/_ll-contrast.js                # 18 組對比實算
node scripts/_ll-bundle-check.js            # JS bundle 可用性 23/23
node scripts/_lc-css-lint.js layer-ladder   # 註解結構與裸宣告
node scripts/check-bundles.mjs layer-ladder
node scripts/verify-fonts.mjs layer-ladder
node scripts/audit-render.mjs layer-ladder
```
