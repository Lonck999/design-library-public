# Neon Notebook

捲動驅動動畫用在**內容網站**的設計語言。
動態由「捲到哪裡」決定，不由「過了多久」決定 —— 而且**全部可以不存在**。

拆解自 [nerdy.dev](https://api.example.com)（Adam Argyle 的個人站），
擷取於 2026-09-17 CST（`meta.json` 的 `capturedAt` 是 UTC `2026-09-16T19:03:17Z`）。
風格分類 `scroll-linked` —— Library 第 **2** 份。

---

## 跟第 1 份（scroll-cinema）的分工（G-22）

> **同一分類的第二份，價值在「跟第一份的差異」，不在「又一個範例」。**

`scroll-cinema` 收的是**示範站**（scroll-driven-animations.style）——
每個效果一個獨立頁面，目的是展示機制本身。
本份收的是**內容網站怎麼用它** —— 同一頁裡十幾個小動作各自綁不同時間軸。

差異全部是量出來的（`node scripts/_nd-diff-probe.mjs`，可重跑）：

| 量的東西 | nerdy.dev（本份）| sda 站 | scroll-cinema（第 1 份成品）|
|---|---|---|---|
| `animation-timeline` 宣告 | **58** | 3 | 19 |
| `view-timeline` 宣告 | **30** | 1 | 1 |
| `animation-range` 宣告 | **16** | 3 | 8 |
| `view-transition-name` | **10** | 0 | 0 |
| `scroll-target-group` | **3** | 0 | 0 |
| **range-name keyframe 選擇器**（`entry 0% {`）| **7** | 0 | 0 |
| `timeline-scope` 單次掛的軸數 | **30 個** | — | 1 個 |
| `prefers-reduced-motion: no-preference` 包裹 | **42** | 0 | 0 |
| `animation: none !important`（事後中和）| **0** | 0 | 1 |

### 🔴 三個結構性差異（不是「又一組效果」）

**① 降級方向相反：opt-in vs opt-out**

scroll-cinema 是動畫先寫、再用 `@media (reduce)` 覆寫關掉。
本份（沿用原站）是**整段動畫包在 `@media (no-preference)` 裡面**。

偏好 reduce 的人**從來沒有拿到過那些 CSS**，
所以本份一條 `animation: none !important` 都不需要。

> ⚠️ 這不只是風格偏好。G-109 踩過的坑正是「事後中和」的風險：
> 覆寫只寫了 `opacity`，位移與縮放照樣在跑，
> 而**只檢查 opacity 的驗證器會全綠**。
> opt-in 架構在結構上沒有這個漏洞 —— 不是「記得覆寫全部維度」，
> 而是**根本沒有東西需要覆寫**。

**② range-name keyframe 選擇器（本份獨有，另外兩邊都是 0）**

區間直接寫在 `@keyframes` 的選擇器上，而不是用 `animation-range` 屬性：

```css
@keyframes nn-scroll-spy {
  entry 0%   { transform: scaleY(0); transform-origin: center top; }
  entry 100% { transform: scaleY(1); transform-origin: center top; }
  exit 0%    { transform: scaleY(1); transform-origin: center bottom; }
  exit 100%  { transform: scaleY(0); transform-origin: center bottom; }
}
```

差別在於：**同一組 keyframes 可以對 entry 與 exit 定義完全不同的行為**。
上面這段讓目錄游標「進場時從上緣長出來、離場時從下緣收回去」，
看起來像跟著閱讀位置往下走，而不是原地閃一下。
`animation-range` 屬性做不到 —— 它只能給整段一個區間。

**③ `timeline-scope` 的規模不同（30 個 vs 1 個）**

第 1 份用它讓輪播的標記點看得到兄弟元素（1 個軸）。
本份用它做**純 CSS 的捲動追蹤目錄**：12 個標題各自具名，目錄 12 項各自引用。
這是這份 bundle 最有價值的一段，也是「內容網站」才會有的需求。

---

## 選站的前提驗證（G-20 / G-27 / G-78）

動手前 curl 服務端 CSS 數真正的宣告數，不靠印象：

| 候選站 | 結果 |
|---|---|
| **nerdy.dev** | ✅ animation-timeline 58 / view-timeline 30 / range 16 |
| una.im | animation-timeline 2 —— 太少 |
| open-props.style | 只有 scroll-snap，沒有時間軸 |
| lenis.darkroom.engineering | ❌ **JS 驅動**（Lenis），不是原生 CSS |
| 12daysofweb.dev / codrops | ❌ 0 個 |

全部是**第一方、純 CSS**的實作：`thirdPartyExcluded` 為空、`libs: []`、
第三方污染標記（mkto / geo- / onetrust / truste_ / intercom）**全部 0 次**。

---

## 兩個 sampleHealth warning 的實測結案（G-7）

### ①「按鈕只抽到 3 個，但原始碼有 489 個線索」→ 部分假警報，但樣本確實髒

```
class="like-button"              474 次
class="icon-button share-button" 474 次
class="PostItem note h-entry"    383 次
```

489 是 **474 個 like/icon button 散在 383 篇貼文上的重複**。
原站真的沒有實心 CTA 按鈕 —— 它只有圓形圖示鈕與文字連結。

**但抽到的 3 個樣本裡有 2 個是 Shiki 程式碼高亮的 token**
（`.shiki css-variables`、`.a`）—— 那是髒資料。
所以本份的按鈕 token **一律取自 `styles.css` 的第一方 `.icon-button` /
`.like-button` 規則**，不用 `computed.json` 的按鈕樣本。

### ②「首屏有沒有遮罩」→ 改成可量的，不宣稱「用眼睛看了」

G-107：沒有視覺工具時不要宣稱「打開截圖用眼睛看了」。
所以寫成 `scripts/_nerdy_overlay_check.mjs`：

```
elementFromPoint 7 個點 → 全部打到真內容（body / img / article.PostItem）
position:fixed 覆蓋 >80%×60% 的遮罩候選 → 0 個
iframe（聊天機器人候選）→ 0 個
<dialog id="lightbox"> → open=false
```

---

## 🔴 兩個坑，症狀都是「安靜地什麼都不做」

這兩個都是**驗證器抓出來的**，不是我看出來的 —— 兩者都不報錯。

### 坑① fixed 元素引用具名軸，要先 `timeline-scope` 提升

進度條是 `position: fixed`，它**不是內容容器的子孫**。
具名時間軸預設只有「宣告者的子孫」看得到，所以它引用 `--nn-article` 會找不到。

```css
.nn-page, .nn-doc { timeline-scope: --nn-article; }   /* ← 少了這行就靜默失效 */
.nn-progress-host { view-timeline-name: --nn-article; }
.nn-progress--article { animation-timeline: --nn-article; }
```

⚠️ **對照：匿名的 `scroll()` 在 fixed 元素上是會動的**（實測 0.35 / 0.65
精準對應捲動比例）—— 因為 root scroller 仍在祖先鏈上。
所以「fixed 一定要具名軸」這句話是錯的，**要看你問的是哪個問題**。

### 坑② `scroll-timeline-name` 只對真的會捲的容器有意義

第一版把 `.nn-progress-host` 宣告成 `scroll-timeline-name`，
但實測 `scrollHeight === clientHeight`（4921 === 4921）——
**它根本不是捲動容器**，等於宣告了一個永遠不動的軸。

改用 `view-timeline`：問的是「這個區塊在視窗裡的哪」，不需要它是捲動容器。

### 附帶：`:nth-of-type` 會讓具名軸撞號

```css
.nn-anchor:nth-of-type(3)              /* ✗ 按標籤名數：h3#s3 拿到 --nn-h-1，跟 h2#s1 撞 */
.nn-anchor:nth-child(3 of .nn-anchor)  /* ✓ */
```

12 個標題裡的 H3 全部撞號。畫面上只是「游標怪怪的」，不報錯。

---

## 核心：range 尺標取代 duration 尺標

```css
--nn-range-enter:      entry 0% entry 80%;
--nn-range-enter-late: entry 25% cover 50%;
--nn-range-exit:       exit -25%;
--nn-range-tail:       90% 95%;
--nn-range-head:       0 200px;   /* 唯一用絕對長度的 */
```

`easing` 在捲動層一律 `linear` —— 節奏由使用者的捲動速度決定，
再疊 easing 會讓動作跟手指對不上。

> ⚠️ **但互動層仍然用 easing。** hover / focus 是瞬間觸發、
> 沒有捲動位置可以綁，全改 linear 會讓互動變得很死。
> 本份的主張是「捲動用 linear、互動用 easing」，不是「全部 linear」。

`--nn-range-head` 用絕對長度的理由：頁首收合要在「捲了一小段」就完成，
跟頁面總長無關。用百分比的話，長文章要捲很久頁首才收完。

---

## 🔴 刻意不照抄原站的一件事：按鈕對比

| 元件 | 原站 | 對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| like 按鈕文字 | `#CED4DA` on `#FF1493` | **2.43** 🔴 | `#030507` on `#FF1493` | **5.61** ✅ |
| 淺色模式強調文字 | `#FF1493` on `#F8F9FA` | **3.45** ⚠ | `#B3006B` | **6.37** ✅ |

色相完全保留（328°），只換明度。原始值以 `--nn-neon-pink` 留存。
數字由 `scripts/_nn-contrast.mjs` 實算，**含一個預期不合格的反例**
（深色的 `gray-6` 搬到淺色只有 3.15:1），證明「深淺不能共用同一階」不是空話。

⚠️ 原站其餘的霓虹色在深底上**全部合格**（5.24 ~ 16.28），沒有動。

---

## 沒有 webfont，也沒有 media query

- **`@font-face`：0 個。** 原站只用兩種堆疊：`system-ui, sans-serif`（1021 次）
  與付費 mono 堆疊（36 次，沒裝就往下掉到 `ui-monospace`）。
  因此附 `.no-webfonts` 標記 —— 這是**刻意的，不是漏做的**。
- **`@media (width)`：0 條。** 原站 `probe-responsive` 回報
  `no-effective-breakpoint`，實測 390 / 768 / 1440 的 main 都是 100% 寬、overflow 0%。
  ⚠️ 這不是「沒做 RWD」，是**用容器查詢做的**：
  原站換欄條件是 `@container (inline-size >= 1280px)`，不是視窗寬度。
  **量視窗斷點量不到它，那是量錯了東西。**

字重對比是這個站用 `system-ui` 還能有識別度的關鍵：
**內文 200（極細）、標題 900（極粗），中間幾乎不用**，內文再加 1px 字距。

---

## 🔴 支援度：這一整組都是 Chromium-only

`node scripts/css-support-check.mjs`（本次補進 9 個之前沒列的屬性）：

```
animation-timeline (scroll() / view() / 具名)  僅Chromium
view-timeline-name / scroll-timeline-name      僅Chromium
timeline-scope / animation-range               僅Chromium
scroll-target-group                            草案
scroll-snap-type / scroll-behavior             ✅ 安心
```

**CSS 不支援的屬性是靜默忽略** —— 不報錯、不 fallback、不進 console。
所以每一段都有 `@supports` 守門，**反面分支給的是靜態的最終樣態，不是空白**：

| 元件 | 不支援時 |
|---|---|
| 進度條 | 一條完整的細線（`scaleX(1)`，半透明）|
| 目錄游標 | 永遠展開（失去「你在第幾節」，但目錄完整可用）|
| 進場 / 離場 | 直接是最終樣態 |

在 Safari 打開 `examples/article.html` 會是一篇完全正常的文章，只是不會動。

---

## 驗證

```bash
node scripts/_nn-motion-verify.mjs        # 15 項，驗核心主張
node scripts/_nn_verify_selftest.mjs      # 6 個注入案例 × 2 個方向
node scripts/_nn-contrast.mjs             # 對比實算（含反例）
node scripts/_nd-diff-probe.mjs           # 與第 1 份的差異數字
node scripts/_nerdy_overlay_check.mjs     # 原站首屏乾淨度
```

`_nn-motion-verify.mjs` 驗的是五支通用驗證器**驗不到**的東西（G-7 / G-23）：

| 組 | 驗什麼 |
|---|---|
| **A** | 停住 1.5 秒進度不變、捲深會變、捲回去精準回到同一格（可倒帶）|
| **B** | 目錄游標有展有收、隨捲動改變、**頁內零 scroll/IO/rAF** |
| **C** | reduce 時 `animation-name` 是 `none`（規則未套用，不是被覆寫）|
| **D** | 移除 `motion.css` 後版面幾何**完全不變**（選配承諾）|

實測數字（可重跑）：

```
[A1] 35% 停留 1.5 秒：matrix(0.390365,…) → matrix(0.390365,…)   完全不變
[A2] 35% = 0.390365｜65% = 0.612469                             會變
[A3] 捲回 35% = 0.390365                                        精準回到同一格
[B1] 20% 位置的 12 個游標 scaleY：[0,1,1,0,0,0,0,0,0,0,0,0]
[B2] 70% 位置：              [0,0,0,0,0,0,0,1,1,0,0,0]          追蹤成功
[B3] scroll監聽=false IntersectionObserver=false rAF=false      純 CSS
```

> 🔴 **綠燈本身不是證據。** 所以另外寫了自檢：
> 植入 bug → 驗證器必須報 → 還原 → 必須靜默。
>
> ⚠️ **第一版的 6 個注入案例裡有 3 個是錯的** ——
> 它們沒有製造出自己宣稱的情境，於是「驗證器沒抓到」
> 到底是驗證器瞎了還是注入沒生效，分不出來。三個都已改掉：
>
> | # | 錯的注入 | 為什麼無效 | 改成 |
> |---|---|---|---|
> | 1 | 具名軸換成 `scroll()` | **`scroll()` 在 fixed 上其實會動** | 拿掉 `timeline-scope` |
> | 2 | 只換 1 條 `nth-child` | 12 分之 1，畫面幾乎沒差 | 全部 12 條一起換 |
> | 3 | 把選擇器改名停用 | reduce 下本來就該不生效，斷言仍成立 | 改成「reduce 時才播」|

另外，`C6` 這一項的第一版也是錯的：它在原始 CSS 文字上數
`animation: none !important`，結果數到了**我自己寫在註解裡那兩句
「本份沒有一條 `animation: none !important`」** ——
於是「宣稱沒有」被當成了「有」。
🔴 **任何在 CSS 文字上做的計數，都必須先剝掉註解。**

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```js
NeonNotebook.PostItem({ title: '標題', dek: '摘要', meta: '2026-09-17', href: '#' })
NeonNotebook.TocList([{ text: '章節一', href: '#s1' }])
NeonNotebook.Progress({ variant: 'article' })
```

捲動效果是 CSS 類別（`.nn-reveal` / `.nn-exit` / `.nn-tail`）加上去的，
**不是元件的前提** —— 元件產出的一律是靜態可用的 HTML。

### 範例頁

| 檔案 | 看什麼 |
|---|---|
| `examples/index.html` | 首頁列表、進場揭露、橫向時間軸（scroll-snap）|
| `examples/article.html` | 🔴 **目錄游標追蹤**、閱讀進度條、頁首收合 |
| `examples/ui-kit.html` | 全部元件、色票（切主題會整組跟著變）、range token 表 |
