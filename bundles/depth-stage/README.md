# Depth Stage

> 深度是入場的那一下，不是持續的座標系。
> 平常畫面是平的，遠近由三階底色撐住 ——
> 只有切換的瞬間，元素才從 Z 軸外飛進來，就位後立刻回到平面。

拆解自 **[animista.net](https://api.example.com/)**，擷取於 2026-09-24。
風格分類 `spatial-depth` —— 這個分類的第 **2** 份（配額 1/2 → 2/2）。

---

## 🔴 它跟 spatial-stage 差在哪（同分類第 1 份）

同一個分類收兩份，**主張恰好相反**，這是刻意的：

| | spatial-stage（cssbattle） | **depth-stage（animista）** |
|---|---|---|
| 深度的角色 | **持續存在的座標系** | **入場的那一下** |
| 靜止時 matrix3d | 2（首頁）／1（/daily） | **0** |
| perspective 容器 | 6 個，各對應一種觀看距離 | **3~4 個，只開在會切換的容器上** |
| 平常的遠近靠什麼 | 三階底色 ＋ 持續透視 | **三階底色（透視不參與）** |
| 元素終點姿態 | 帶傾角（rotateY 12deg 等） | **一律 translateZ(0)，平的** |
| 底色 | 深色 #07080B | **淺色 #FFFFFF** |

> 「深度」有兩種用法，庫裡現在兩種都有，而且各自有實測數字撐著。

---

## 線上實測：它真的是「平常是平的」

`scripts/_anim-3d-live.mjs`（量線上 computed 值，不看原始碼）：

| 狀態 | perspective 容器 | preserve-3d | matrix3d | 跑動畫 |
|---|---|---|---|---|
| 首頁 靜止 | 3 | 6 | **0** | 43 |
| 首頁 開選單 | **4** | 6 | **0** | 43 |
| /play/basic 靜止 | 3 | 6 | **0** | 43 |
| /play/basic 點 3D 分類 | 3 | 6 | **1** | 65 |

- `matrix3d` 幾乎恆為 0 → **平常是平的**
- 開選單時 perspective 容器 3→4 → **視域是為了切換才開的**
- 43 個動畫一直在跑，但沒有一個是 3D → **動作多 ≠ 立體**

---

## 🔴 選站的鑑別判準（本次新增，補 G-14 的漏洞）

G-14 說「風格前提要先量」，但**量到了也可能是別人的東西**。
本次 22 站實測後發現，原始計數會把三種東西混成一群：

1. 站**自己的介面**在用 3D ← 要的
2. 站是**教學／示範**，3D 全在示範內容裡 ← 不要
3. 站是**產生器**，3D 在使用者產出的畫布裡 ← 不要

鑑別方式：**3D 有沒有落在 nav / menu / header / layout 上？**

```
animista      body.main-nav-visible .main-nav-wrapper { perspective: 300px }  ← 命中
              .intro-wrapper .intro                   { perspective: 500px }  ← 命中
tridiv        外殼命中 0（全在 #tridiv 畫布內）
3dtransforms  外殼命中 0（全是 .scene--* 教學示範）
```

證據腳本：`scripts/_cand3d-2026-09-24.sh`（可重跑）

---

## 🔴 我沒有收什麼（G-7）

### 671 個 @keyframes 裡，只有 27 個是這個站自己的

`extract.mjs` 的報告寫「原站有 30 組自訂動畫……**務必寫進特徵 CSS**」。
**照做就錯了** —— animista **是動畫產生器**，
那些 keyframes 是它的**產品目錄**，不是它的設計語言。

```
@keyframes 總數（去重）: 671
被站內規則實際引用的:    27
出現在 HTML class 屬性的: 0
```

被引用的 27 個角色很清楚：`slide-in-left-alt` ← `.showing-code #code-wrapper`、
`scale-in-center-alt` ← `.intro-wrapper a#try-me:active::after`、`animlogo` ← `.logo path`……
**全是介面切換與回饋。** 本 bundle 只收這組角色。

### `.cc-*` 是第三方 cookieconsent

被打包進原站的 `style.*.css`，所以看起來像第一方。
`interactionStates` 40 條裡有 4 條是它的，**一條都沒收**。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
```

```html
<body class="ds-shell">
  <!-- 視域只開在會切換的容器上 -->
  <main class="ds-intro ds-stage-far">
    <section class="ds-frame ds-panel" id="a">…</section>
    <section class="ds-frame ds-panel" id="b" hidden>…</section>
  </main>
</body>
```

```js
DepthStage.showFrame(document.getElementById('b'), { depth: 'near' });
```

### 類別一覽

| 類別 | 作用 |
|---|---|
| `.ds-shell` | 頁面外殼（白底 ＋ 內文字體）|
| `.ds-stage-near` / `.ds-stage-far` | 視域容器（300px／500px）|
| `.ds-frame` | 整片畫面，同時只有一片可見 |
| `.ds-enter-near` / `.ds-enter-far` / `.ds-exit-back` | 入場／退場 |
| `.ds-layer-far` … `.ds-layer-near-2` | 底色階（深度的主要載體）|
| `.ds-btn`（`--secondary` / `--round` / `--round-lg`）| 按鈕三種角色 |
| `.ds-panel`（`--alt` / `--deep`）| 面板（**本系統沒有卡片**）|
| `.ds-label` / `.ds-legend` | 全大寫 ＋ 字距的分層主力 |
| `.ds-input` | 輸入框（inset 陰影做內縮邊）|
| `.ds-grid` / `.ds-grid-item` | 物件網格（3/4/5 欄）|

---

## 已知取捨

| 項目 | 原站 | 本 bundle | 為什麼 |
|---|---|---|---|
| `a` 的 outline | `outline-width: 0` 且無替代 | **提供 `:focus-visible` 外框** | 那是無障礙缺陷，不是設計特徵 |
| 主按鈕文字對比 | 白字 on #FF6060 = **2.96** ✗AA | 沿用 ＋ hover 切 #C62828（5.62 ✓AA） | 保留識別色，但給達標的出口 |
| 連結色 | — | on 白 `#C62828`、**on #DFDFDF 換 `#B71C1C`** | #C62828 在 #DFDFDF 上只有 4.22 ✗ |
| `body` 字重 | `100` | **300** | 原站搭 HelveticaNeue-**Light**；沒該字型時 100 會回退成更細 |
| `p` 的大小寫 | uppercase ＋ ls 1px | **一般大小寫** | 原站的 p 是介面說明文字；要那角色請用 `.ds-label` |
| 671 個 keyframes | 產品目錄 | **只收 27 個裡的切換角色** | 那是它賣的東西，不是它的設計語言 |
| 間距基數 | 【未測得】整除率 0.45 | **保留原站觀測值不歸整** | G-3：不填推測值 |
| 卡片 | 樣本 **0 個** | **提供 panel 不提供 card** | 不補原站沒有的東西 |
| 深色主題 | `dualTheme: false` | **不提供** | 不造假原站沒有的主題 |

---

## ⚠ 本次自己踩到並修掉的錯

**把「面積最大的顏色」當成頁面底色。**
`computed.json` 的 `backgrounds[0]` 是 `#DFDFDF`，我直接拿它當 `--ds-stage`，
`verify.mjs` 當場報 `色彩「頁面底色」ΔE=6.72`。

線上實量（`scripts/_ds-bg-probe.mjs`）才看清楚：

```
body 的 computed backgroundColor = rgb(255, 255, 255)
依面積：#FFFFFF 4665724 > #DFDFDF 777600 > #EEEEEE 441600 > #3E3E3E 383977
```

`backgrounds` 陣列的權重算的是**元素底色的出現量**，不是「頁面底」——
`#DFDFDF` 是區塊底色。🔴 **底色的角色要線上量 body，不能讀陣列排序。**

---

## 對比數字（`scripts/_ds-contrast.mjs`，可重跑）

| 組合 | 值 | |
|---|---|---|
| ink #3E3E3E / 白 | 10.70 | ✓AAA |
| ink / surface #DFDFDF | 8.03 | ✓AAA |
| ink-mute #585858 / 白 | 7.11 | ✓AAA |
| on-deep 白 / deep #3E3E3E | 10.70 | ✓AAA |
| link #C62828 / 白 | 5.62 | ✓AA |
| link-on-surface #B71C1C / #DFDFDF | 4.93 | ✓AA |
| **白字 / accent #FF6060** | **2.96** | ✗ 僅限大字，見取捨 |
| **ink-faint #7E7E7E / 白** | **4.06** | ✗ 僅限 disabled |

> 🔴 這些數字第一版我是手寫的，6 個裡錯了 4 個。
> 現在全部由腳本算出來 —— **註解裡的數字不可手寫**。

---

## 字型授權

**TeX Gyre Adventor** 為 **GUST Font License（GFL）**，
法律上等同 LPPL 1.3c，是自由授權、允許再散布。
授權原文隨附於 `assets/fonts/TeXGyreAdventor/GUST-FONT-LICENSE.txt`
（2026-09-24 自 gust.org.pl 取得，http 200 / 1417 bytes）。
GFL 只「請求但非法律要求」衍生作品改名 —— 本 bundle 未修改字型檔，故沿用原名。

⚠ 內文的 HelveticaNeue-Light 是**系統字型堆疊**，原站本來就沒內嵌，照抄即可。
