# Doodle Frame

> 手繪／紙本風的元件系統：**2px 墨色框、四個角弧度各不相同的橢圓歪邊、
> hover 時紙被按進桌面**。歪邊六組交替，相鄰元件不會歪成同一個樣子。

拆解自 [getpapercss.com](https://api.example.com)（PaperCSS），`capturedAt: 2026-09-03T19:03Z`。
風格分類：`organic-handdrawn`。

---

## 這套系統在做什麼

**它把「手畫的線」完全編碼進 CSS，一張圖片、一個 SVG 都沒用。**

`organic-handdrawn` 這個分類過去一直卡在同一個問題（見 KNOWN-ISSUES）：

> 手繪風的載體是圖片素材、SVG 形狀、自訂字體，不是 CSS token。
> 這套工具鏈抓的是 CSS，所以「抓得到的部分」剛好是這個風格最不重要的部分。

PaperCSS 是這個分類裡**唯一的例外** —— 它的手繪感 100% 來自 `border-radius`
與 `linear-gradient`，所以可以完整拆解、也可以完整重現。

| | wobble-orchard | **doodle-frame** | marginalia |
|---|---|---|---|
| 手繪感的載體 | SVG path 畫的形狀 | **CSS 橢圓圓角** | 合成（紙紋＋手寫字）|
| 來源 | 品牌行銷站 | **CSS 框架文件站** | 無（合成）|
| 純 CSS 可重現 | ✗ 要 SVG 素材 | **✓** | — |
| 色票 | 35 個水果色 | **6 語意色 × 3 明度階** | — |
| 適用 | 品牌／活動頁 | **表單、文件、後台工具** | 網誌／筆記 |

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = DoodleFrame.Button({ label: 'Get started', tone: 'secondary' });
```

元件：`Button` `Card` `Paper` `Field` `Check` `Badge` `Alert` `Nav`
`Collapsible` `Table` `Quote` `Progress` `Row`

---

## 🔴 三個不能改的地方

### 1. 歪邊必須六組交替

```css
--df-wobble-1: 255px 15px 225px 15px / 15px 225px 15px 255px;
/*             └── 四角的水平半徑 ──┘  └── 四角的垂直半徑 ──┘ */
```

水平 255px 配垂直 15px = 被拉扁的大弧，也就是「筆帶過去的那一筆」。

**只用一組的話，畫面上每個元件都歪成完全相同的樣子** ——
那立刻變回機器產生的規則圖形，只是圓角比較怪而已。
手繪感來自**不重複**，不來自「歪」。

用容器類 `.df-hand-drawn` 讓子元素自動輪替（原站 `.child-borders` 的做法）：

```html
<div class="df-row df-hand-drawn">
  <div class="df-card">…</div>  <!-- wobble-1 -->
  <div class="df-card">…</div>  <!-- wobble-2 -->
  <div class="df-card">…</div>  <!-- wobble-3 -->
</div>
```

⚠️ 半徑值遠大於元件尺寸是**刻意的**。CSS 會等比縮放，
縮放後仍保留四角的比例差異，所以同一組數值套在 36px 按鈕與 400px 卡片上都成立。
**但小元件（checkbox 1rem）要改用 `--df-wobble-sm`** ——
255px 縮放到 1rem 會變成接近正圓，四角差異全被抹平。

### 2. hover 是「按進桌面」，不是「浮起來」

```css
靜止：  box-shadow: rgba(0,0,0,.2) 15px 28px 25px -18px;
hover： transform: translate3d(0, 2px, 0);
        box-shadow: rgba(0,0,0,.3) 2px 8px 8px -5px;
```

位移**往下**，陰影從「大位移大模糊」收成「小位移小模糊但更濃」。
物理隱喻：紙浮在桌面上，手指按下去讓它貼近桌面。

靜止陰影的 `-18px` 負擴散把陰影縮回去，所以它只出現在**右下緣**、
上緣完全沒有。拿掉它，紙感立刻變成一般的 material 卡片。

`:active` 還要 `transition: none` —— 有過場就變成滑順的 UI 動畫，失去手繪的頓挫。

### 3. 連結底線是畫出來的

**這是最容易漏掉、影響面最大的一條**，因為連結出現的次數遠多於按鈕。

四道不同角度的 `linear-gradient`（5° / 165° / 165° / 15°）疊在一起，
`background-size: 4px 3px` + `repeat-x` 平鋪 —— 每 4px 重複一次抖動，
得到一條上下起伏、粗細不均的手畫線。

換成 `text-decoration: underline` 會得到一條**完美的直線**：
按鈕的歪邊做得再好，只要內文裡每個連結都是直線，整頁就會「一半手繪一半機器」。

---

## 其他該知道的

| 決定 | 為什麼 |
|---|---|
| **標題不加粗**（400） | 手寫字體本身有筆壓，再加粗會糊成一團。層級靠字級拉開（80/60/40/30）|
| **行高 1.15** | 手寫字體的字身小、上下留白已內建，套 1.5 會鬆散得像投影片 |
| **兩支字體** | 標題 Patrick Hand SC（簽字筆）、內文 Neucha（原子筆）。合併成一支會變成「字體展示頁」|
| **彩色按鈕不用飽和底** | 一律「-light 底 + -text 字 + 主階框」。warning `#DDCD45` 配白字對比只有 1.6 |
| **`.df-paper` 是直角** | 紙的邊是裁出來的直邊，歪的是畫在紙上的東西。連紙都歪的話畫面沒有任何參考線，整體會散掉 |
| **斜紋進度條不會動** | 那是「色鉛筆來回塗滿」的筆觸，不是流動的光澤 |
| **沒有深色模式** | 原站 `dualTheme: false`。手繪風的隱喻是「墨畫在紙上」，深色底＝紙是黑的，隱喻不成立 |

---

## ⚠️ 刻意偏離原站的地方

不是拆解失誤，是有理由的取捨：

| 項目 | 原站 | 本 bundle | 理由 |
|---|---|---|---|
| 紙紋 | 外部圖檔 `img/geometry2.png` | 兩道 alpha .02 的斜向漸層 | bundle 不打包來源站的圖片資產（授權不明、且會依賴外部檔案）|
| `:focus` | 只換 border-color 成藍 | 保留藍框 **並補上 outline** | 框色變化在歪邊上很難察覺，對鍵盤使用者太弱 |
| 內文行寬 | `measure: 838px`（約 90 字元）| 容器仍 960px，但範例頁長文收窄到 46ch | 838px 超出可讀性建議的 45–75 |

---

## 驗證紀錄

| 檢查 | 結果 |
|---|---|
| `verify.mjs` | 色彩 2/2、主色覆蓋 1/1、排版 6/6、圓角通過、**特徵 CSS 6/6** ✓ |
| `check-bundles.mjs` | ✓ |
| `verify-fonts.mjs` | ✓ 字型已內嵌（Neucha 2 檔 + Patrick Hand SC 3 檔，49KB）|
| `audit-render.mjs` | 見下 |
| 四支 probe | 全跑（page-patterns / responsive / theme-modes / interactive）|
| 來源污染（G-7）| 按鈕樣本 6 個，`cls` 全是第一方 `paper-btn`；`page.html` grep 第三方名稱 **0 筆**；`viewport.png` 目視無 modal／遮罩／聊天機器人 |

⚠️ `draft.json` 唯一的 warning 是「沒抓到卡片樣本（0 個）」。
**已查明不是資料污染**：原站首頁的 markup 確實沒用到 `.card`，
但 `styles.css` 完整定義了 `.card` / `-header` / `-body` / `-footer` / `-title` 等 8 條規則，
本 bundle 的卡片依那些 CSS 規則還原，不是憑空設計。
