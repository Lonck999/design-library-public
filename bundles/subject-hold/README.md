# Subject Hold

> **取景 ＝ 框的比例 × 這張圖的焦點。** 框比例是版面的 token（`--sh-ar-card` 2/3、`--sh-ar-resource` 4/5、`--sh-ar-square`、`--sh-ar-banner` 21/9），元件只挑「用哪一個」，沒挑就退回素材自己的 `--ratio`；焦點是每張圖自己帶的 `--focal`（百分比座標），全 bundle **只有一條規則**把它交給 `object-position`。同一張圖放進直式卡片、方形、21:9 橫幅、會伸縮的層疊輪播，主體都在框內 —— 只換框、不換檔、不靠 JS。

拆解自 [theme-ritual-demo.myshopify.com](https://api.example.com/)（Shopify Horizon 家族，Ritual 預設），擷取 2026-11-30（只做淺色）。
風格分類 `focal-framed` —— **新分類第 1 份**。capture slug `ritual-focal`，DESIGN.md 在 `systems/ritual-focal/`。

## 看圖

| 檔 | 視窗 | 看什麼 |
|---|---|---|
| `assets/preview-ui-kit.png` | 1280 寬整頁（2 倍）| 分割 hero、2:3 商品卡、同一張圖三種框、層疊輪播、4:5 讀物卡、影片槽 |
| `assets/preview-phone-390.png` | 390 寬整頁（2 倍）| 窄層：hero 退回圖自己的 3:4、輪播改直排 |
| `assets/preview-layered-1～3.png` | 1280×585 | 層疊輪播三個狀態 —— 第 3 張焦點 (64.9%, 0.5%) 貼著框頂 |

⚠ 示範「照片」是合成 SVG（`assets/scenes/`，`scripts/_sh-scenes-2026-11-30.py` 產生）：主體是黃圓盤，圓心＝焦點；焦點貼著圖邊（L3）時圓盤外框貼齊那條邊。不搬原站商品照。

## 一條規則為什麼夠

`object-position: X% Y%` 的定義是「圖上的 X% 對齊框上的 X%」，不是「把圖移 X%」。所以焦點在任何框比例下都落在框上同一個百分比位置 —— **永遠在框內**，元件不必知道框現在長怎樣。

原站量到的反例（`scripts/_rf-orig-2026-11-30.mjs`）：layered-slideshow 第 3 張焦點 (64.9%, 0.54%)，若改成置中，焦點在框裡的 y：

| 1440×900 | 1024×800 | 750×900 | 749×900（窄層）| 390×844 |
|---|---|---|---|---|
| **−1.00** | −0.66 | −0.35 | −1.04 | −0.30 |

五個寬度都在框外（主體整個被裁掉）。用焦點時五個都是 0.005。

## 原站 → 本份

| 原站 | 本份 | 為什麼 |
|---|---|---|
| 焦點三條通道：inline `object-position`（hero、layered、resource card）、inline `--focal-point` ＋ `.product-media__image { object-position: var(--focal-point, center center) }`、swatch `background-position: var(--swatch-focal-point)` | 一個 `--focal`、一條規則（`tokens/frame.css`）| 三條通道各管一部分元件 |
| 12 條元件規則寫死 `object-position: center center`，靠 inline 特異度蓋掉 | 元件 CSS 0 處 `object-position`（主張 F3 從原始碼數）| 沒拿到 inline 的元件（`media-block__media`）安靜地退回置中、沒有訊號 |
| `.product-media { aspect-ratio: var(--gallery-aspect-ratio, var(--ratio)) }` | `.sh-frame { aspect-ratio: var(--sh-frame, var(--ratio, auto)) }` | 同一個做法：設定了框就用框，沒設定（adapt）就用素材自己的比例 |
| `img` 在文件流裡、寬高屬性給比例 | 圖一律絕對定位填滿框 | 框大小只由比例 token 或外面給的高決定 ⇒ `--ratio` 退路對影片（metadata 回來前沒有固有比例）真的有作用（植入 `no-ratio-fallback` 讓影片槽與窄層 hero 的框高變 0）|
| layered：`grid-template-columns: var(--active-tab)`，點 tab 後元件改寫成 `56px 1328px 56px` | flex：作用中 `1 1 0`、其他 `0 0 56px` | JS 不必知道有幾張、不寫尺寸；只換 `aria-current`／`inert` |
| 收起的面板 tab 是 `opacity: 0`（只有 focus 時出現）| 收起的條頂端一個白底直書標籤（01 Linen …）| `claude -p` 看 1280 預覽，把兩條收起的面板講成「圖沒鋪滿、底層露出」|
| （原站窄層選單本份沒查）| 窄層導覽換到第二列 | 第一版 `display: none` 沒有替代入口（`claude -p` 第一輪抓到）|

## 主張（`scripts/_sh-claims-2026-11-30.mjs`，17/17）與負向控制（`scripts/_sh-negctl-2026-11-30.mjs`，12/12）

視窗矩陣 1440×900、1024×800、750×900、749×900、390×844（＝原站量測的五個）＋ 1440×600、1920×1080；層疊輪播每個狀態都量。
預期值不寫死：框比例從 `tokens/frame.css` 原文解析、焦點從 markup 的 `--focal` 讀、tab 寬高從 computed 讀、張數從 DOM 數。

| 主張 | 量什麼 |
|---|---|
| F1 | 每個框的焦點落點＝`--focal`（±0.002）、在框內、`object-fit: cover`（147 次）|
| F2／F2c | 截圖上焦點 ±3px 內有主體色（105 格）／同一批框離焦點最遠的角都判成「不是主體」（判準的鑑別力）|
| F2b | 反事實：改成置中時至少一張的焦點出框（38 次）|
| F3／F4 | 原始碼：唯一一條 `object-position`；元件 0 條 `aspect-ratio`、`--sh-frame` 只指派 token／auto／initial |
| F5 | 框比例＝元件挑的 token；沒挑的（影片槽、窄層 hero）＝素材的 `--ratio` |
| F6 | 三框示範同檔、同焦點、三個比例 |
| F7／F8 | 層疊輪播：寬層作用中＝容器 −(n−1)×56、內容寬恆＝作用中寬、非作用中 inert；窄層 320／44 |
| F9 | JS 沒有 naturalWidth／getBoundingClientRect／objectPosition／--focal／--ratio／.style |
| F10 | 7 種視窗沒有橫向溢出（document 與每個 auto/scroll 容器）|
| F11a／b | reduced-motion 條件逐字、實際 transition ≤ 0.01ms；不要求時 0.6s |
| F12～F14 | 沒焦點＝50% 50%；Chivo／Geist 載到；文字對比（首屏白字 4.21 是 72px 大字）|

| 植入（scratch 副本，repo md5 前後相同）| → 紅 |
|---|---|
| `var(--focal, …)` 改成 `50% 50%` | F1 F2 F3 |
| 卡片元件另寫 `object-position: center` | F1 F3 |
| 卡片 `--sh-frame: 3 / 4`（數字）| F4 F5 |
| 拿掉 `var(--ratio)` 退路 | F1 F4 F5 |
| `cover` → `contain` | F1 |
| JS 讀 `naturalWidth` | F9 |
| 輪播內容寬改 `100%`（跟著面板變）| F7 |
| reduced-motion 條件改壞 | F11a F11b |
| 窄層收起高度寫死 60px | F8 |
| 說明字 #A0A0A0 | F14 |
| 窄層卡片 `repeat(2, 260px)` | F2 F10 |
| markup 拿掉第 3 張的 `--focal` | F2（F1 照綠 —— 只有截圖抓得到）|

## 載入順序

`tokens/fonts.css`（Chivo 700＋Geist 400/500 內嵌）→ `tokens/colors.css` → `tokens/scale.css` → **`tokens/frame.css`** → `components/layout.css`；`components/components.bundle.js` 只管層疊輪播。

## 用法

```html
<figure class="sh-frame" style="--focal: 64.9% 0.5%; --ratio: 3 / 4">
  <img src="hat.jpg" alt="Hat brim, close up" width="1500" height="2000">
</figure>
```
```css
.my-card > .sh-frame { --sh-frame: var(--sh-ar-card); }   /* 元件只挑框 */
```

## 已知限制

- 原站是 app shell（捲動在 `.page-wrapper`），capture 的 full.png 只有一屏、按鈕樣本 3 個（KNOWN-ISSUES 11-30 OPEN）。原站量測用 `_rf-orig` 另捲容器
- 原站 demo 的商品卡焦點全是 50% 50%（商家沒設）；本份商品卡的焦點是自訂示範值。逐字照抄原站的只有層疊輪播三張
- 焦點不跟斷點換（窄層想看另一塊要另一個焦點）、`background-image` 的焦點、`image-set()` —— 都留給第 2 份（BACKLOG 11-30）
