# Agent Reel

> **控件不是寫出來的，是溢出的東西長出來的。**

拆解自 [utilitybend.com](https://api.example.com/)（Brecht De Ruyte 的個人站），擷取 2026-10-02。
風格分類 `ua-generated-ui` —— **新分類第 1 份（1/2）**。

---

## 這一份在講什麼

一般輪播的做法：

```html
<button class="prev">‹</button>
<div class="reel">…</div>
<button class="next">›</button>
```

```js
reel.addEventListener('scroll', () => {
  prev.disabled = reel.scrollLeft <= 0;
  next.disabled = reel.scrollLeft >= reel.scrollWidth - reel.clientWidth;
});
```

🔴 **「現在能不能往左捲」這個事實被複製了一份到 JS 的狀態裡。**

真實狀態在 `scrollLeft`，而 `disabled` 是它的副本。
兩邊靠程式碼保持同步 —— 而**同步失敗不會有錯誤訊息**，
只會有一顆看起來可以按、按了沒反應的按鈕。

utilitybend 的做法：**按鈕不存在於 HTML。**

```css
@supports (scroll-marker-group: after) {
  .reel {
    overflow-x: auto;
    scroll-snap-type: x mandatory;

    &::scroll-button(inline-start) { content: "" / "slide previous"; }
    &::scroll-button(inline-end)   { content: "" / "slide next"; }

    /* 🔴 這個 :disabled 不是作者寫的，是 UA 從 scrollWidth 與
       scrollLeft 算出來的 —— 它不可能跟真實狀態不一致 */
    &::scroll-button(inline-start):disabled { opacity: .35; cursor: default; }
  }
}
```

---

## 同一個想法出現六次

每一次都是把一個本來要在 JS 裡追蹤的事實交還給瀏覽器：

| # | 要追蹤的事實 | 一般做法 | 本份做法 |
|---|---|---|---|
| ① | 能不能往左／右捲 | `scroll` 事件算 `scrollLeft` | `::scroll-button:disabled` |
| ② | 導覽哪一項是作用中 | JS 量寬度搬 `transform` | `anchor-name` ＋ `anchor()` |
| ③ | 現在讀到哪一節 | `IntersectionObserver` | `:target-current` |
| ④ | 展開後的高度是多少 | JS 量 `scrollHeight` | `interpolate-size: allow-keywords` |
| ⑤ | 黏頭黏住了沒 | `scroll` 事件比 `offsetTop` | `@container scroll-state(stuck: top)` |
| ⑥ | 使用者要淺色還深色 | JS 讀 `matchMedia` ＋ `localStorage` | `color-scheme` ＋ `light-dark()` |

⚠️ **六個機制全部包在 `@supports` 裡。**
不支援時拿到的是**一個可用的捲動容器**，不是壞掉的版面 ——
這一點是本份與「規格示範頁」型來源的分界。

### ② 錨定膠囊為什麼比搬 transform 好

```css
.nav-link:not(:has(.nav-link:hover)).is-current,
.nav-link:is(:hover, :focus-visible) { anchor-name: --ar-pill; }

.ar-nav::before {
  position-anchor: --ar-pill;
  inset: anchor(top) anchor(right) anchor(bottom) anchor(left);
}
```

膠囊**不知道有幾個項目、也不知道它們多寬**。
JS 版本要量 `offsetLeft` 與 `offsetWidth`，而那份量測在
**字型載入前、視窗縮放時、項目增減時都會過期**。

⚠️ `:not(:has(.nav-link:hover))` 那段是原站的寫法，不是多餘的：
滑到別的項目時，作用中那個要**讓出**錨點。
🔴 少了它，hover 與 active 會同時宣告 `anchor-name` ——
**兩個元素掛同一個 anchor-name 時後面那個贏**，
於是膠囊的位置變成 DOM 順序決定的，看起來像隨機跳。

### ④ `auto` 可以內插了

```css
.ar-disclosure { interpolate-size: allow-keywords; }
.ar-disclosure::details-content {
  block-size: 0;
  transition: block-size .35s ease,
              content-visibility .35s ease allow-discrete;
}
.ar-disclosure[open]::details-content { block-size: auto; }
@starting-style {
  .ar-disclosure[open]::details-content { block-size: 0; }
}
```

那個 `auto` 的實際值是瀏覽器量的 —— 內容變化後它自動是對的。

⚠️ 兩個容易漏的細節：
- 少了 `allow-discrete`，內容會在動畫開始那一瞬間整塊出現
- 少了 `@starting-style`，**第一次**展開沒有動畫、之後才有
  （那種不一致很難 debug，因為重現它要先重新整理頁面）

### ⑥ 深色主題：`prefers-color-scheme` 用 0 次

```css
:root { color-scheme: light dark; }
.ar-themed {
  background: light-dark(#F8F2EB, #161420);
  color: light-dark(#4B443D, #E8E4DF);
}
```

🔴 **CSS 裡兩個值永遠同時存在，挑哪一個是 UA 的事。**
原站實測：`prefers-color-scheme` **0 處**、`light-dark()` **109 處**。

要加手動切換時改 `color-scheme` 而不是覆寫每個 token：

```css
:root[data-theme="dark"] { color-scheme: dark only; }
```

⚠️ 用 `dark only` 不是 `dark` —— 後者 UA 仍可能依系統偏好挑另一個。

✅ 附帶好處：`color-scheme` 連**捲軸、焦點環、表單預設樣式**都換掉。
那是 `.dark` class 那套做法拿不到的 ——
class 只能改你寫到的元素，`color-scheme` 改的是 UA 自己畫的部分。

---

## 形狀語言：缺一角

🔴 **這是最容易做錯的一格，而做錯了不會有錯誤訊息** ——
只會得到一個「配色對但完全沒有那個味道」的東西。

```
--s-radius-btn:         100vw 100vw 100vw 0     ← 三圓一方，缺左下
--s-radius-card:        22px  22px  22px  4px   ← 缺左下
--s-radius-card-mirror: 4px   22px  22px  22px  ← 缺左上
--s-radius-badge:       14px  14px  14px  4px   ← 缺左下
--s-radius-code:        14px  14px  14px  3px   ← 缺左下
```

**它不是「圓角多大」，是「缺哪一角」。**
四個值永遠有一個特別小，而且位置會換 ——
卡片缺左下、鏡像卡缺左上，成對出現時看起來像一組。

⚠️ **`border-radius` 的四個值順序是 `TL TR BR BL`。**
🔴 我第一版把卡片寫成「缺右下」—— **那是錯的**，第四個值是 BL（左下）。
抓到它的是 `_ar-claims` 的形狀斷言（本來只是要確認視覺，結果糾正了我的描述）。
**那一條斷言現在逐角比對最小值的位置，不是只比「四角有沒有不同」。**

⚠️ `extract.mjs` 把它攤平成 `steps: [0,6,10,12,16,28,40]` 並報 `hasPill: true`。
🔴 照那組數字做會得到**四角都圓**的按鈕。
單值半徑是對的（22 確實是 2xl），但**四角不同**這件事在攤平時丟掉了。

所以 `tokens/scale.css` 把兩層分開：
`--ar-radius-*` 是單值階（`verify.mjs` 比對用），
`--ar-shape-*` 是四角寫法（識別度所在，元件實際用的是這組）。

---

## 實測數字

### `node scripts/_ub-live-2026-10-02.mjs https://api.example.com/`

| 項目 | 量到的 |
|---|---|
| `::scroll-button` 真的渲染 | **8 個**（兩容器 × 4 個方向別名） |
| 容器真的有溢出 | `.bluesky-feed` **3616 / 1312**、`.photo-reel-carousel` **3729 / 1312** |
| `content` 的替代文字 | `"" / "slide next"`、`"" / "slide previous"` |
| snap | `x mandatory`、`overflow-x: auto`、各 3 個子項 |
| `anchor-name` 真的掛上 | `.nav-link.active` → `--nav-pill`、`a:target-current` → `--toc-active` |
| 抽到的元件是**產品 UI** | `.article-preview` / `.bluesky-post` / `.btn` / `.switch-theme` / `.badge` |
| `<code>` 元素（示範頁指紋） | 首頁 **0** |

### `node scripts/_ub-theme-2026-10-02.mjs` —— 8/13 欄位真的改變

```
usedColorScheme   light dark                  → dark only
bodyBg            oklch(0.965 0.012 75)       → oklch(0.1996 0.0239 291.72)
bodyColor         oklch(0.3914 0.015 67.37)   → oklch(0.9206 0.008 73.74)
cardBg            rgba(250,247,242,0.6)       → rgba(22,20,32,0.7)
linkColor         oklch(0.4186 0.1293 330.26) → oklch(0.7258 0.1395 329.28)
--s-color-text    light-dark(…)               → light-dark(…)   ⚠ 字面值相同
```

🔴 **最後那一行才是主張本身**：token 的*文字*兩輪完全一樣，
變的是 UA 解析的結果。作者沒有寫兩套規則。

⚠️ `probe-theme.mjs` 報 `dualTheme: false` 是**驗證器誤判**，不是來源問題 ——
它只找 `prefers-color-scheme`，而本站 0 處使用。已記 KNOWN-ISSUES。

### `bash scripts/_ar-shadow-negative-2026-10-02.sh` —— 10/10

`components.bundle.js` 載入時會掃描**自己的原始碼**，
出現任何一種「複製瀏覽器狀態」的寫法就直接 `throw`（不是 warn）。

| 植入的寫法 | 結果 |
|---|---|
| 監聽 `scroll` 事件 | ✅ 被抓到 |
| 讀 `scrollLeft` | ✅ 被抓到 |
| 讀 `scrollWidth` | ✅ 被抓到 |
| 讀 `scrollHeight` | ✅ 被抓到 |
| 用 `IntersectionObserver` | ✅ 被抓到 |
| 用 `matchMedia` 讀主題偏好 | ✅ 被抓到 |
| 用 JS 設 `disabled` | ✅ 被抓到 |
| 用 `max-height` 做展開 | ✅ 被抓到 |
| **基準（未植入）** | ✅ 綠（證明不是「永遠都紅」） |
| **還原後** | ✅ 綠 |

🔴 **為什麼 throw 而不 warn：**
複製一份狀態的版本**跑起來是對的** —— 只有在邊界條件
（快速連續捲動、容器寬度中途改變、內容非同步載入）才會分岔。
那種 bug 不會在示範頁上出現，所以警告一定會被忽略。

⚠️ 第一版的負向控制有兩個植入被**跳過**（原字串在檔案裡出現 3 次，
無法確定植入到哪一處）—— 那表示 `scroll` 事件與 `scrollWidth`
兩條規則**其實沒被測到**，而腳本當時印的是 8/8 看起來很綠。
改成唯一的錨點字串後才真的是 10/10。
（G-144 同型：**斷言可能根本沒量到你以為的那個目標。**）

### `bash scripts/_gap-2026-10-02.sh` —— 缺席維度的證據

54 個 bundle / 65 份 capture：

```
::scroll-marker          bundle=0   capture=4    （4 處全在 nerdy-dev 一站）
::scroll-button          bundle=0   capture=0
scroll-marker-group      bundle=0   capture=37   🔴 37 處全是 all:unset 展開
::details-content        bundle=0   capture=20   （全是 Tailwind utility 名稱）
background-blend-mode    bundle=0   capture=45   🔴 29 unset ＋ 2 initial ＋ 2 inherit
@scope                   bundle=0   capture=1
masonry                  bundle=0   capture=6
對照組 prefers-reduced-motion  bundle=119       （尺沒壞）
對照組 display:grid            bundle=99
```

⚠️ **G-20 第三次踩到同一個坑**：capture 側看起來有 37 處 `scroll-marker-group`，
逐一展開後全部是 `all: unset` 的重置指紋
（`scroll-margin: unset; scroll-margin-inline: unset; scroll-marker-group: unset`）。
🔴 所以 `_cand-2026-10-02.mjs` 的計數排除 `unset / initial / revert / inherit`。

---

## 這一份「不做」的事

- **`::scroll-marker` 圓點指示器** —— 原站 CSS **0 處**、實測渲染 **0 個**。
  它只用了 `::scroll-button` 的那一半。
  本份補上（`.ar-reel--dots`）是因為那是同一個機制的另一半，
  🔴 **但驗證腳本不對它做任何主張**（沒有原站的數字可以對）。
- **表單狀態色（`.ar-field`）** —— 原站首頁沒有表單控制項（只有搜尋框）。
  `:user-invalid` / `:focus-visible` 那組是依本份立場延伸寫的，**不是實測值**。
  真正要拆表單狀態的維度是 `form-stateful`，不是這裡。
- **`.ar-btn:disabled`** —— 原站只有 `::scroll-button:disabled` 有規則。延伸過來的。
- **`forced-colors` 區塊** —— 原站沒有。本份補，理由不是「順手加無障礙」，
  是①的控件是偽元素、箭頭是 SVG 背景圖，在該模式下顏色不受系統色控制，
  會變成一個**看不見的深灰箭頭**。那是本份**特有的**風險。
- **`prefers-reduced-motion` 的覆蓋範圍** —— 原站有寫但只蓋 view-transition
  與 atmosphere 動畫。本份擴及六個機制的全部 transition（立場延伸）。
- **焦點環改用 `outline`** —— 原站用雙層 `box-shadow`，
  而 `box-shadow` 在 `forced-colors: active` 下會被整個移除 →
  鍵盤使用者完全看不到焦點，**而且一般模式下看不出來**。
  🔴 這個坑 `contrast-yield` 與 `nhs-forced` 兩份都踩過（已寫進 AGENT-LESSONS）。
  **這是刻意偏離原站，不是實測值。**
- **MPA view transitions** —— 原站有（18 組 keyframes 裡 7 組是 `vt-*`），
  但那是 `view-transitioned` 分類的題目（已 2/2 滿額）。
- **窄螢幕的 popover 抽屜** —— 原站用 `<nav popover="auto">`，
  也是「原生元件取代 JS」的一例，但屬於 `anchored-overlay` 分類。
  本份只保留 nav 的隱藏／顯示。
- **Bluesky feed 與照片牆的內容** —— 他的個人資料，不搬。只保留承載它們的 reel 機制。
- **中文字型** —— 原站是純 latin subset 的英文站。
  補一套 CJK 會讓 bundle 從 ~340KB 變成 ~8MB，
  而原站根本沒有這個設計決策可以拆。示範頁的中文 fallback 到系統字體。

---

## 字型

| 字型 | 用在 | 授權 |
|---|---|---|
| Inter | 正文、按鈕、導覽（44 次） | **OFL** |
| Young Serif | h1 / h2 / h3（13 次） | **OFL** |
| Source Code Pro | 程式碼 | **OFL** |

✅ 三者都已內嵌到 `assets/fonts/`（341KB，用 `embed-fonts.mjs`）。

🔴 **授權是查證的不是印象**：直接讀 Google Fonts repo 的 METADATA.pb ——
`curl .../ofl/<family>/METADATA.pb | grep license`。
**不是**「Google Fonts 上的應該都是開源」（Google Fonts 也收 Apache-2.0 與 UFL）。

⚠️ 標題用字重 **400**。Young Serif 只有一個字重，
對它用 `700` 會觸發合成粗體 —— 筆畫邊緣會糊，而且不會報錯。

---

## 怎麼用

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```js
document.querySelector('#x').innerHTML = AgentReel.Reel({
  label: '相簿',
  items: [{ title: '一', body: '…' }, { title: '二', body: '…' }, …]
});
```

🔴 **使用時唯一要記住的一條規則：**
不要在 JS 裡重做那六件事。
`AgentReel` 本身會自我檢查（`assertNoShadowState()`），
但它只管得到 bundle 自己的程式碼 —— 你的那一段要靠這條規則。

⚠️ `items` 少於 2 個時不會有控件，**那不是 bug**：
沒有溢出就不該有「下一張」。

---

## 示範頁

| 檔案 | 看什麼 |
|---|---|
| `examples/home.html` | 一個真實感的首頁：黏頭陰影、卡片缺角交替、相簿控件 |
| `examples/ui-kit.html` | 六個機制逐一拆開＋`CSS.supports()` 支援度表＋全部元件 |

⚠️ 支援度表讀的是 `CSS.supports()` 的**實際回答**。
「不支援」與「支援但這頁沒用到」是兩件事，所以表裡印偵測式而不是「有沒有看到效果」。
