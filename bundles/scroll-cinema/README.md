# Scroll Cinema

捲動驅動動畫的設計系統。**動態由「捲到哪裡」決定，不由「過了多久」決定。**

拆解自 [scroll-driven-animations.style](https://api.example.com/)
（Bramus Van Damme 的 CSS 捲動驅動動畫示範站），擷取於 2026-09-16。
風格分類 `scroll-linked` —— Library 第 1 份。

---

## 為什麼新增這個分類（G-19 / G-25）

`status.mjs --quota` 顯示 **17 類全部滿額**。依 G-19，配額表滿額時要問的
不是「還缺哪一格」，而是「這張表有沒有漏掉一整個維度」；
依 G-25，提缺席維度必須拿**量得出來的數字**當證據。

量的結果（39 個既有 bundle vs 47 份既有 capture）：

| 機制 | bundle 覆蓋 | 原站在用 |
|---|---|---|
| `animation-timeline` | **0** | 7 份 |
| `animation-range` | **0** | 6 份 |
| `timeline-scope` | **0** | 14 份 |
| `view-transition-name` | **0** | 14 份 |
| `scroll-snap` | **0** | 25 份 |
| 對照：`transition:` | 86 份 | — |
| 對照：`@keyframes` | 34 份 | — |

```bash
# 可重跑
grep -rl "animation-timeline" bundles --include=*.css | wc -l   # → 0
grep -rl "animation-timeline" captures/*/styles.css | wc -l     # → 7
```

**全庫的動態清一色由「時間」驅動**（duration + easing），
沒有任何一份由「捲動位置」驅動。這不是缺一格，是整個維度是空的 ——
而且**原站早就在用了，庫沒收到**，正是 G-19 說的那種洞。

⚠️ 分類判準寫的是機制不是外觀：
**動畫進度是否綁定捲動位置（往回捲會倒著播）** ——
不是「有捲動時會動的東西」。用 IntersectionObserver 觸發 CSS transition 的，
不算這一類（那是時間驅動，只是被捲動觸發）。

---

## 選站的前提驗證（G-20 / G-27 / G-78）

G-78：「這個站是 X 風格的代表」有保存期限，動手前要驗它**現在**還是不是。
所以先 curl 服務端 CSS 與 14 個示範頁，數真正的宣告數：

| 示範頁 | `animation-timeline` | `animation-range` | `view-timeline` | `scroll-timeline` | `timeline-scope` |
|---|---|---|---|---|---|
| progress-bar | 3 | 0 | 0 | 6 | 0 |
| horizontal-carousel | 3 | 0 | 0 | 4 | 1 |
| stacking-cards | 3 | 2 | 2 | 1 | 0 |
| cover-flow | 3 | 1 | 4 | 2 | 0 |
| image-reveal | 2 | 3 | 6 | 0 | 0 |
| scroll-shadows | 5 | 5 | 0 | 7 | 0 |
| cover-to-fixed-header | 2 | 4 | 0 | 1 | 0 |
| horizontal-section | 3 | 2 | 8 | 1 | 0 |
| shrinking-header-shadow | 4 | 3 | 1 | 1 | 0 |
| 3d-shoe-explorer | 6 | 4 | 2 | 0 | 0 |
| carousel-with-markers | 4 | 3 | 1 | 3 | 3 |
| （另 3 頁略） | | | | | |

全部是**第一方、純 CSS、寫在頁內 style 區塊**的實作，
`thirdPartyExcluded` 為空、`libs: []` —— 不是某個動畫函式庫的產物
（對照 G-88／G-90：第三方套件的動畫會冒充成設計特徵）。

---

## 兩個 sampleHealth warning 的實測結案（G-7）

capture 後 `meta.json` 報了兩個 warning。G-7 說這時要停下來查，不能往下做。
兩個都用探針實測結案，**而且第一個假設被證偽了**：

### ① 「按鈕只抽到 4 個，但原始碼有 39 個線索」→ 假警報

`scripts/_sda-btn-dedupe-probe.mjs` 用 capture.mjs 的**同一組樣式簽章**
（bg｜radius｜borderWidth｜color｜paddingLeft｜fontSize）在線上頁面重算：

```
a/button/.button 元素總數 : 78
其中可見                  : 73
有底色或邊框（像按鈕）    : 36
去重後的樣式簽章數        : 4   ← 四種變體全數收齊
```

36 個按鈕確實只有 4 種樣式：粗框藍、粗框金、細框藍、細框灰。
**warning 量的是「元素數量」，capture 收的是「樣式變體」** —— 兩者本來就不該相等。

### ② 「卡片樣本 0 個」→ 原站真實性質，不是抓取失敗

`scripts/_sda-sample-probe.mjs` 對兩個假設兩個方向都測：

| 假設 | 結果 |
|---|---|
| H1 `.card` 的 `animation: appear` 起始 `opacity:0`，捲動前被濾掉 | **❌ 證偽** —— 捲動前後都是 18/18 可見 |
| H2 `.card` 預設態無底色無邊框無陰影，過不了上色濾網 | **✅ 成立** —— 強制 `animation:none; opacity:1` 後仍 0 張通過 |

```
【捲動前】 .card 18 / 可見 18 / 通過上色濾網 0
【捲到底】 .card 18 / 可見 18 / 通過上色濾網 0
【強制可見】.card 18 / 可見 18 / 通過上色濾網 0
   card[0] opacity=1 bg=rgba(0, 0, 0, 0) border=0px none shadow=none
```

> 🔴 **H1 聽起來非常合理**（捲動動畫站 + 卡片抓不到 = 動畫擋住了取樣），
> 但實測完全不成立。如果照著「合理的推測」寫進 README，
> 會產生一段讀起來很專業、完全錯誤的說明。

所以本 bundle 的 `.sc-card` **刻意保持預設無容器**：
邊界只在 `:hover` / `:focus-within` / `:target` 時以點狀外框浮現。
捲動時畫面上不該有一堆方框在跑。

---

## 四種時間軸機制

| 機制 | 語法 | 回答的問題 | 本 bundle 用在 |
|---|---|---|---|
| 匿名 scroll timeline | `scroll()` | 最近的可捲祖先捲到哪了？ | 頁首收合 |
| 具名 scroll timeline | `scroll-timeline: --x` | **某個特定容器**捲到哪了？ | 進度條、捲動陰影 |
| 匿名 view timeline | `view()` | 我自己在視窗裡的哪個位置？ | 進場揭露 |
| 具名 view timeline | `view-timeline: --x` | **某個特定元素**在視窗的哪？ | 堆疊卡片、橫向區段 |
| `timeline-scope` | `timeline-scope: --x` | 讓**兄弟元素**也能引用 | 輪播標記點 |

⚠️ **進度條為什麼一定要用具名軸**：它是 `position: fixed`，
沒有可捲的祖先，`scroll()` 會找不到東西（匿名軸找的是**祖先鏈**）。
這是最常見的第一個坑。

---

## 核心：range 尺標取代 duration 尺標

一般設計系統用時間描述動態：

```css
--duration-fast: 150ms;
--easing-standard: cubic-bezier(0.4, 0, 0.2, 1);
```

這套系統用**捲動範圍**描述動態：

```css
--sc-range-enter-early: entry 0% entry 60%;
--sc-range-exit-cross:  exit-crossing 0% exit-crossing 100%;
--sc-range-head:        0 150px;
```

`easing` 幾乎一律是 `linear` —— 因為節奏由**使用者的捲動速度**決定，
再疊一層 easing 只會讓動作跟手指對不上。

⚠️ `--sc-range-head` 是唯一用絕對長度的區間。理由：頁首收合要在
「捲了一小段」就完成，跟頁面總長無關。用百分比的話，長頁面要捲很久才收完。

---

## 🔴 刻意不照抄原站的三件事

### ① `prefers-reduced-motion` —— 原站 14 個示範頁全部沒有

```bash
for f in demos/*/css/index.html; do grep -c "prefers-reduced-motion" $f; done
# → 全部 0
```

一套完全靠位移、縮放、旋轉表達的系統，對前庭敏感的人正是最容易誘發不適的那種。
本 bundle 每一段都有 reduce 分支，**而且關掉動畫時會把元素放回「動畫跑完」的樣子**：

```css
@media (prefers-reduced-motion: reduce) {
  :where(.sc-reveal, .sc-stack__item, …) {
    animation: none !important;   /* 🔴 這行才是關鍵：它同時停掉位移、縮放、裁切 */
    opacity: 1 !important;        /* 保險層，見下方實測 */
    transform: none !important;
    clip-path: none !important;
  }
}
```

> ⚠️ **這裡有一個我原本寫錯、被自檢腳本抓出來的說法。**
> 初版 README 寫「沒有 `opacity: 1` 那行，`from{opacity:0}` 會讓內容永遠看不見」。
> `_sc_verify_selftest.py` 把那一行拿掉後，驗證器**仍然全綠** ——
> 因為 `animation: none` 一旦生效，元素就回到未套用動畫的基礎樣式，
> opacity 本來就是 1。那行是保險，不是承重牆。
>
> 🔴 真正的承重牆是 `animation: none`。把它拿掉、只留 `opacity: 1`，
> 位移與縮放會照樣跑 —— 而**只檢查 opacity 的驗證器會全綠**。
> 這個漏洞也是自檢腳本抓到的，Check C 因此擴充成同時驗
> `transform` / `translate` / `scale` / `clip-path` 四個維度。

兩個例外**刻意保留動態**，因為它們傳達的是位置資訊不是裝飾：
- 進度條（改成不隨捲動縮放的靜態細線）
- 輪播標記點（不涉及位移，且拿掉會失去「你在第幾張」的導覽線索）
- 捲動陰影（它是「下面還有內容」的線索，移除會讓人以為到底了）

### ② 按鈕對比 —— 原站三個變體有兩個不合格

| 按鈕 | 原站 | 對比 | 本 bundle | 對比 |
|---|---|---|---|---|
| primary | `#3398DA` on `#F0F8FF` | **2.95** | `#1B6B9E` | **5.37** |
| special | `#DAA520` on `#FFFFE0` | **2.20** | `#7A5B00` | **6.21** |
| neutral | `#333333` on `#CCCCCC` | 7.87 | 原樣保留 | 7.87 |

色相完全保留（204° 藍 / 43° 金），只降明度。
原始值以 `--sc-blue-raw` / `--sc-gold-raw` 留存。
數字由 `scripts/_sc-contrast.py` 實算，可重跑。

### ③ `@supports` 的反面分支

原站多數示範頁有寫 `@supports`，但少數沒有。本 bundle 每一段都有，
且反面分支給的是**靜態的最終樣態**，不是空白。

---

## 沒有 media query，也沒有 webfont

- **`@media (width)`：0 條。** 原站 `probe-responsive.mjs` 回報 `no-media-query`，
  實測 390px 2 欄 / 768px 2 欄 / 1440px 3 欄、overflow 0% ——
  版面全靠 `auto-fill` + `minmax()` 自己換行。加斷點反而會破壞它。
- **webfont：0 個**（見 `.no-webfonts`）。捲動驅動動畫每一幀都在重算版面，
  字型還在下載途中的話，前幾百毫秒的量測全是錯的，動畫會從錯的起點開始跑。

---

## 檔案

```
scroll-cinema/
├── styles.css                    單一進入點
├── .no-webfonts                  刻意用系統字的理由
├── tokens/
│   ├── colors.css                含對比校正對照表
│   ├── fonts.css                 四組系統字堆疊
│   └── scale.css                 字級／間距／圓角 + 🔴 range 尺標
├── components/
│   ├── layout.css                容器、格線（無 media query）
│   ├── components.css            靜態元件（無捲動動畫）
│   └── motion.css                🔴 捲動驅動動態層（識別度所在）
├── examples/
│   ├── home.html                 六種機制的實地示範
│   └── ui-kit.html               刻意全靜態的元件表
└── assets/
    ├── preview-home.png
    └── preview-ui-kit.png
```

驗證腳本（在 repo 的 `scripts/`）：

| 腳本 | 驗什麼 |
|---|---|
| `_sc-timeline-verify.mjs` | 四項核心主張（見下） |
| `_sc_verify_selftest.py` | **證明上面那支真的會抓錯** |
| `_sc-contrast.py` | 每組前景/背景的實際對比 |
| `_sda-sample-probe.mjs` | 卡片樣本為何是 0（一次性，已結案） |
| `_sda-btn-dedupe-probe.mjs` | 按鈕樣本為何是 4（一次性，已結案） |

---

## 驗證（G-23：沒有現成工具驗這個，所以自己寫）

`verify.mjs` 只比對靜態 token，**完全看不到捲動驅動這一層** ——
一份 motion.css 全壞掉的 bundle 也能通過它。所以自己寫了
`scripts/_sc-timeline-verify.mjs`，驗四件事：

```
A. 動畫進度由捲動位置決定，不由時間決定
   ✓ 停在原地 1.5 秒，transform 不變      matrix(0.382713,…) → 同值
   ✓ 捲到 65% 後跟著變                     0.382713 → 0.710783

B. 往回捲，動畫倒著播（與觸發式動畫的根本差異）
   ✓ 捲回同一位置回到同一個值              去程 0.382713 / 回程 0.382713

C. prefers-reduced-motion 時內容不會消失
   ✓ .sc-reveal 8 個 / .sc-stack__item 4 個 / .sc-card 8 個 全部 opacity=1

D. 不支援時間軸時仍是可讀的最終樣態
   ✓ 20 個內容元素全可見、1759 字元完整、橫向區段退回 overflow-x: auto
```

🔴 **但「驗證器回報全綠」本身不構成證據** ——
那正是它壞掉時會做的事。所以 `_sc_verify_selftest.py` 對三個維度
**兩個方向都測**：植入 bug → 必須報錯；還原 → 必須靜默。

---

## Do's

- **先讓它靜止時就能用。** 元件的預設樣態必須完整可讀，動態才加上去。
- **`easing` 用 `linear`。** 節奏由使用者的捲動速度決定。
- **range 用具名區間**（`entry` / `exit` / `cover` / `contain`），
  不要一律用 `0% 100%` —— 那等於放棄了這套語法最有價值的部分。
- **每一段都寫 `@supports` 與 reduce 分支**，且反面給最終樣態。

## Don'ts

- **不要把資訊藏在只有動畫才看得到的地方。** 關掉動畫就讀不到 = 那是內容不是動態。
- **不要對 `position: fixed` 的元素用 `scroll()`** —— 它沒有可捲祖先，抓不到軸。
- **不要讓 `--sc-count` 和實際子項數不一致**（Stack / Carousel 由元件自己算，
  就是為了擋這件事）：切太細會全部擠在前段跑完，切太粗會有元素永遠不動。
- **不要疊 easing 曲線**。捲動已經是使用者控制的量，再加曲線會跟手指對不上。
- **橫向區段要省著用。** 捲 5 個視窗高度只前進一個區段 ——
  先確認那段內容值得這個代價。
