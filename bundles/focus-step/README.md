# Focus Step

> 焦點是兩個 class，不是一段 style：`<img class="fs-crop fs-fx-70 fs-fy-10">`。每一軸 21 格（5% 一格）、兩軸各自獨立；同一對變數同時餵 `<img>` 的 `object-position` 與背景圖的 `background-position`。變數用 `@property` 註冊成不繼承 —— class 放錯在外框時，錯得看得見。

風格分類 `focal-framed` —— **第 2 份**（第 1 份 `subject-hold`）。拆解自 [ashgrove.bdgr-demo.co.uk](https://api.example.com/)（Badger Commerce 時裝 demo，Atelier on Nova），擷取 2026-12-01，只做淺色。capture slug `ashgrove-focal`，DESIGN.md 在 `systems/ashgrove-focal/`。

## 看圖

| 檔案 | 內容 |
|---|---|
| `assets/preview-ui-kit.png` | 1280 寬整頁（lazy 圖改 eager、等 decode 完才拍）|
| `assets/preview-phone-390.png` | 390 寬整頁 |
| `assets/preview-hero-1280.png`／`-390.png` | 首屏視窗內截圖（整頁截圖會讓 `svh` 跟著頁高變，KNOWN-ISSUES 10-28 WATCH）|
| `assets/preview-carousel-1280-1～3.png`／`-390-1～3.png` | 輪播三個狀態 × 兩個寬度 |

示範照片是合成 SVG（`scripts/_fs-scenes-2026-12-01.py`），不搬原站照片。**有黑點的黃圓盤＝這張圖的焦點主體**，沒有黑點的是陪襯（可以被裁）。焦點座標＝原站值（hero 50/15、band 50/30、輪播 70/10、70/10、75/10、journal 75/10、75/15）。

## 用法

```html
<!-- 圖：class 放在 <img> 自己身上 -->
<figure class="fs-story__media"><img class="fs-crop fs-fx-75 fs-fy-10" src="…" alt="…"></figure>
<!-- 背景圖：網址也是 class，焦點是另外兩個 class -->
<section class="fs-hero fs-backdrop fs-photo-h1 fs-fx-50 fs-fy-15">…</section>
<!-- 只有一軸會被裁就只寫那一軸（16:9 框裝 3:2 圖只裁上下）-->
<img class="fs-crop fs-fy-10" src="…" alt="…">
<!-- 沒設焦點：什麼都不寫 ⇒ 50% 50% -->
<img class="fs-crop" src="…" alt="…">
```

新增一張背景照片：在 `components/scenes.css` 加一條 `.fs-photo-<名字> { background-image: url(…) }`。新增一種框：在元件 CSS 給框高或 `aspect-ratio`，**不要**在旁邊寫 `object-position`。

## 為什麼這樣做

| 決定 | 原站 | 本份 |
|---|---|---|
| 焦點是 class | `nova-focal-x-NN nova-focal-y-NN`，bdgr.css 42 條（docs：店面模板不准寫 `style=""`）| `fs-fx-NN fs-fy-NN`，42 條；ui-kit 0 個 style 屬性 |
| 5% 一格 | docs：「5% of a tall photo is a few dozen pixels」| 同 |
| 讀取端 | 6 條元件規則各寫一次 `var(--focal-x,50%) var(--focal-y,50%)` | 2 條：`.fs-crop`、`.fs-backdrop` |
| 放錯位置 | docs：「class 要放在畫圖的元素上，since custom properties inherit」—— 約定 | `@property … inherits: false` —— 機制；子元素要讀就自己 `inherit` |
| 背景圖網址 | inline `style="--hero-bg-image: url(…)"`（跟自己的規則衝突）| `.fs-photo-*` class |
| 輪播自動播放 | 6 秒、沒有暫停鈕 | 不自動播放（WCAG 2.2.2）|

## 這個做法的極限（量過的）

`object-position: 70% 10%` 保證的是**焦點那一點**落在框的 (70%, 10%)，不是整個主體都在框內。主體離邊緣多遠、框比原圖扁多少，決定主體會不會被切：

- 第一版示範照片的頭半徑是圖高 9%（頭頂在 1%）：1280×620 的輪播（2.06:1）與 32:5 的條，頭頂都被切 —— `claude -p` 看圖抓到。改成 4.5%（全身照的頭大小）之後，到 3:1 都整顆在框內（主張 Q5，7 個視窗 × 輪播 3 狀態 336 個框）
- 同一批框改成 50% 50%：231 個有設焦點的框裡 123 個主體被切（Q5b）—— 焦點 class 的作用量得出來
- 原站 hero 在 390 寬是 0.505:1 的直式框，焦點 x 50 ⇒ 四個人只剩中間兩個（`claude -p` 看原站 mobile.png）—— 一張圖一個焦點，在極端比例下只能保一個主體，這是 art direction（換一張裁好的圖）才解得了的事

## 驗證

| 指令 | 結果 |
|---|---|
| `node scripts/_fs-claims-2026-12-01.mjs` | 主張 19/19（7 種視窗 × 輪播 3 狀態，含截圖像素與對照）|
| `node scripts/_fs-negctl-2026-12-01.mjs` | 負向控制 12/12，scratch 副本、repo md5 前後相同、code_freeze_guard 全程未變 |
| `node scripts/_fs-orig-2026-12-01.mjs` | 原站量測 → `captures/ashgrove-focal/_fs-orig.json` |

主張 Q6（截圖上焦點那一格是主體）的判準改過三版：只認黑點 → 390 寬 square 框黑點只剩 1.65px 半徑、7×7 只有 3 格暗（真主體）；加「黑—黃線段」→ band 的對照格（底色 #B7A58F 壓在遮罩下）也落在線段附近、Q6c 紅 4 格；最後依「黑點在螢幕上的半徑」二選一（≥3px 只認黑點、<3px 才用線段），焦點格與對照格用同一種（G-229）。
