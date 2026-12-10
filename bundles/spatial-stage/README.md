# Spatial Stage

> 深度是一套座標系，不是一層陰影。
> 父層開一個視域，子層活在那個視域裡 ——
> 元素真的有第三個軸，而不是被投影在平面上。

拆解自 **[cssbattle.dev](https://api.example.com/)**，擷取於 2026-09-23。
風格分類 `spatial-depth` —— Library **第 22 類**、這個分類的第 **1** 份。

---

## 🔴 先講這份拆的是什麼、不是什麼（G-7 / G-27）

**拆的是**：cssbattle 第一方 CSS module 裡那套 3D 座標系。
**不是**：「這個站上所有會轉的東西」。

線上 hover 後有 96~126 個 `preserve-3d` 元素，**絕大多數是 `.atropos-*`** ——
那是第三方傾斜函式庫 [Atropos](https://api.example.com/)，不是這個站的設計。
本 bundle **一個都不收**。

收的是這 6 條第一方規則（選擇器帶 CSS module 雜湊，可驗證）：

| 選擇器 | 視距 | 角色 |
|---|---|---|
| `.BoxModel-module__fPCMwW__box` | 400px | 盒模型示範，鏡頭最近 |
| `.count` | 500px | 翻牌計數器 |
| `.LeaderboardPodium-module__BX3yja__scene3d` | 600px | 3D 領獎台 |
| `div:has(> .yw-target-wrap)` | 650px | 目標框（＋`preserve-3d`）|
| `.versus-module__F6xs4a__roomTile` | 800px | 對戰磚 hover 傾斜 |
| `.BoxModel-module__fPCMwW__pizzaContainer` | 900px | 盒模型外層，鏡頭最遠 |

**而且它線上真的在跑**（`scripts/_cb-3d-live.mjs` 量 computed 值）：

| 頁面 | perspective 容器 | matrix3d 元素 |
|---|---|---|
| `/` | 靜止 **6** → hover 38 | 靜止 **2** → 34 |
| `/daily` | 靜止 **6** → 6 | 靜止 **1** → 1 |

> 靜止就有，不需要任何互動 —— 這跟 `anchored-overlay` 那份相反
> （Primer 的 CSS 有完整階梯，線上實測 producers = 0）。

---

## 為什麼收這一份（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 21 類中僅 `anchored-overlay` 缺 1。
**但本日實測 44 站找不到誠實的第 2 份** ——
命中的不是已收錄（oddbird、nerdy-dev）、就是 polyfill 測試夾具、
就是 `paste.twilio.design` 那種 302 到 github.com 的 G-7 污染。

> 🔴 與其湊一份來源污染的第 2 份，不如誠實留缺口。

改問「還缺什麼表達手法」（`scripts/_gap-2026-09-23.sh`）：

```
                    bundles   captures(原站)
perspective              0         90
transform-style          0         54
rotateX                  0         63
```

三個乾淨的 0，而 **25 個原站在用**。
bundles 側僅有的 `translate3d` 8 處 / `rotateY` 10 處逐一展開後
**全是 `translate3d(0,0,0)` GPU 加速寫法或 2D 平面旋轉**。

| 一般現代網站 | Spatial Stage |
|---|---|
| 陰影 + z-index 疊圖層 | **父層 `perspective`，子層 `preserve-3d`** |
| hover 放大或變色 | hover **繞 Y 軸轉進畫面深處** |
| 傾角隨手填 deg | **傾角是具名尺標**（3/5/10/12/20/25/45/90）|
| 深色底靠投影分層 | **靠三階底色 + 1px inset 高光**（深色底上投影看不見）|
| 翻頁換圖 | **`rotateX(90deg)` 真的翻面** |

---

## 視覺基礎

### 色彩

`theme-modes.json` 實測 `dualTheme: false` —— **原站只有深色**，本 bundle 不造假淺色。

深度靠**三階底色**拉開，而不是靠投影堆疊：

| token | 值 | 角色 |
|---|---|---|
| `--ss-stage` | `#07080B` | 最遠：頁面底 |
| `--ss-surface` | `#181D23` | 中景：卡片底 |
| `--ss-surface-lift` | `#252E36` | 近景：抬起的卡片 |

對比全部是量到的（底色 `#07080B`）：

| 色 | 對比 | 用途 |
|---|---|---|
| `#FFFFFF` | 20.03 | 標題 ✓AAA |
| `#FEE333` | 15.50 | 強調 ✓AAA／黃底配深字亦 15.50 |
| `#CBD1E1` | 13.11 | 正文 ✓AAA |
| `#91A7BE` | 8.08 | 次要 ✓AA（卡片上 6.84、抬起卡片上 5.57）|
| `#6B7B8E` | 4.62 | 🔴 **只能直接放在頁面底色上** —— 在 `#181D23` 掉到 3.91、`#252E36` 掉到 3.18 |
| `#0060CA` | 3.36 | 🔴 **只能當底色**，配白字 5.96 ✓AA |
| `#323F4A` | 1.86 | 🔴 **只能當底色**，配白字 10.77 ✓AAA |

### 字體

原站主字型是 **ClashGrotesk**（Indian Type Foundry 商業字型），**不內嵌**。
改用系統無襯線堆疊逼近其調性，`.no-webfonts` 標記使 `audit-fonts.mjs`
不會補下載字型（先例：foundry-grid，該檔曾被 `--fix` 補進 112 個 Inter woff2）。

等寬字照抄原站實測堆疊 `"IBM Plex Mono", Menlo, "DejaVu Sans Mono",
"Lucida Console", monospace` —— 末端本來就有系統回退。

⚠ **`h3` 在原站是「分區標籤」而不是第三級標題**：14px / 全大寫 / 字距 1.6px。
照抄這個角色，不要把它改成 h2 與內文之間的連續階梯。

### 尺標

間距基數 **8px**（信心 0.72、樣本 11 / 加權 371）。
🔴 尺標含 `3.2 / 9.6 / 11.2` 三個小數階 —— 那是 `rem × 0.2` 的產物
（0.2rem / 0.6rem / 0.7rem），**保留原值，不四捨五入進 8 的階梯**。

圓角基數 8px（信心 0.97）＋ pill 40px。容器最大寬 1236px。

### 深度尺標（本 bundle 的識別）

```css
--ss-depth-near:  400px;   /* 鏡頭最近，透視最誇張 */
--ss-depth-card:  500px;
--ss-depth-scene: 600px;
--ss-depth-mid:   650px;
--ss-depth-tile:  800px;
--ss-depth-far:   900px;   /* 鏡頭最遠，接近平行投影 */
```

**值越小 = 鏡頭越近 = 透視越強。** 這是尺標，不是隨手填的數字。

### 斷點

`responsive.json` 實測**有效斷點只有 1 個**：600px（h1 32px → 25.6px）。
媒體查詢集中在 max-600（75 條）、max-1340（13 條）、min-600（13 條）。
⚠ 原站 `container: false`，**沒有容器查詢，不要補**。

---

## 元件

| class | 說明 |
|---|---|
| `.ss-stage3d` | 宣告視域，`--near` / `--card` / `--far` 換視距 |
| `.ss-tile` | 對戰磚：hover 繞 Y 軸轉 12deg 並放大；偶數塊往反方向轉 |
| `.ss-portrait` | 肖像：**靜止就是斜的**（25deg、模糊、半透明），hover 才轉正上浮 |
| `.ss-podium` | 領獎台：三個台座站在同一地面，hover 該座轉正並 `translateZ(20px)` |
| `.ss-flip` | 翻牌計數器：`rotateX(90deg)` 真的翻面 |
| `.ss-boxmodel` | 盒模型三層往 Z 軸分開站（60/30/0px）|
| `.ss-btn` | 三型 pill 按鈕，hover 用 `scale` 做按壓感 |
| `.ss-card` | `--glass`（94.5deg 漸層＋blur(20px)）／`--outline`／`--inset` |

## 動作降級

🔴 深度是本 bundle 的識別，**但它不能是無法關掉的**。

`prefers-reduced-motion: reduce` 下，所有 3D `transform` 整個拿掉
（不只是關動畫），版面在零 3D 的情況下仍然讀得懂；
盒模型改用環境陰影表示層次。

---

## 檔案

```
spatial-stage/
├── styles.css              入口（@import 全部）
├── .no-webfonts            🔴 字型刻意零載入的理由
├── tokens/
│   ├── colors.css          三階底色 + 對比實測值
│   ├── scale.css           間距 / 圓角 / 🔴 深度尺標 / 傾角尺標
│   └── fonts.css           系統堆疊（原站商業字型不內嵌）
├── components/
│   ├── depth.css           🔴 本 bundle 的識別所在
│   ├── components.css      按鈕 / 卡片 / 標籤
│   └── layout.css          容器 / 格線 / 600px 斷點
└── examples/
    ├── home.html
    └── ui-kit.html
```
