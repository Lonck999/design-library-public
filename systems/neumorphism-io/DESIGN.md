---
version: alpha
name: Soft Relief
description: 新擬態：元件與底色同一個顏色，靠光源方向相反的雙向陰影從平面「擠」出來。
colors:
  primary: "#001F3F"
  secondary: "#3B843C"
  tertiary: "#96CBFE"
  neutral: "#E0E0E0"
  background: "#E0E0E0"
  surface: "#E8E8E8"
  surfaceAlt: "#EFEFEF"
  ink: "#001F3F"
  inkMuted: "#C5C8C6"
  border: "#BEBEBE"
  highlight: "#FFFFFF"
  codeBg: "#111827"
  warning: "#FFFF00"
typography:
  h1:
    fontFamily: Noto Sans JP
    fontSize: 35px
    fontWeight: 700
    lineHeight: 1.5
  h2:
    fontFamily: Noto Sans JP
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  h3:
    fontFamily: Noto Sans JP
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.71
  body:
    fontFamily: Noto Sans JP
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.63
  ui-label:
    fontFamily: Noto Sans JP
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  ui-small:
    fontFamily: Noto Sans JP
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.33
  code:
    fontFamily: monospace
    fontSize: 10px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  sm: 3px
  md: 6px
  lg: 8px
  xl: 24px
  xxl: 50px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 20px
  xl: 24px
  xxl: 32px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: lg
    padding: lg
  button-primary:
    backgroundColor: primary
    textColor: neutral
    rounded: md
    padding: md
    typography: ui-label
  button:
    backgroundColor: background
    textColor: ink
    rounded: md
    padding: md
    typography: ui-label
---

# Soft Relief

拆解自 [neumorphism.io](https://api.example.com/)（2026-08-21 擷取）。

## 這套系統在做什麼

**元件和背景是同一個顏色。深度完全來自陰影。**

這是新擬態唯一的規則，也是它跟所有其他風格的根本差異：不用色差、不用邊框、不用分隔線
來區分元件與背景，而是假設有一道固定的光源，讓元件像從一塊軟塑膠上「擠」出來。

| 一般卡片 | 新擬態卡片 |
|---|---|
| 卡片比背景亮/暗 | **卡片 = 背景，同色** |
| 單向陰影 | 亮暗兩道，方向相反 |
| 邊框分隔 | 沒有邊框 |
| 陰影模糊 10-20px | **60px，非常柔** |

原站首頁那塊大方塊就是活教材，它自己顯示了公式：

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
border-radius: 50px;
background: #e0e0e0;
box-shadow:  20px  20px 60px #bebebe,
            -20px -20px 60px #ffffff;
```

## 光源必須一致

**假設光從左上來**，所以：

- 左上是**亮**陰影 `#FFFFFF`（偏移 `-20px -20px`）
- 右下是**暗**陰影 `#BEBEBE`（偏移 `20px 20px`）

整頁所有元件都必須遵守同一個光源方向。**只要有一個元件反過來，整體的立體錯覺會瞬間崩掉**，
使用者說不出哪裡怪，但就是覺得不對。

暗色 `#BEBEBE` 和亮色 `#FFFFFF` 是從底色 `#E0E0E0` 各往下/往上推導的，
換底色時這兩個值要跟著換：

```
暗 = 底色亮度 × 0.85
亮 = 底色亮度 × 1.12（上限 #FFFFFF）
```

## ⚠️ 這個風格有可及性問題，要正面處理

同色 + 柔陰影 = **對比極低**。

### 🔴 2026-08-29 更正：1.07 這個數字指錯了對象

舊版寫「原站的按鈕就有一個對比 1.07，遠低於 WCAG AA 的 4.5:1」。
**值是真的，但它不是按鈕文字的對比**（跟 G-8 的 `#393939` 是同一型錯誤：
值對、指的對象錯）。

重抓後的 7 個按鈕樣本，文字對比逐一實測：

| 元件 | 文字色 | 底色 | 對比 |
|---|---|---|---|
| `.neu-button`「Press me」 | `rgb(77,77,77)` | `#E0E0E0` | **6.40** ✓ |
| `.button`「Click me」 | `rgb(9,9,9)` | `#E8E8E8` | **16.25** ✓ |
| `.button`「Like」 | `rgb(134,124,124)` | `#E8E8E8` | 3.30 ✗ |

**新擬態按鈕的文字其實讀得到。** 1.07 是**元件邊界**的對比 ——
卡片 `#E8E8E8` 對頁面底 `#E0E0E0` = 1.0774。

這個區分很重要，因為它們適用不同的 WCAG 條款：

| 對比類型 | 條款 | 門檻 | 新擬態的實況 |
|---|---|---|---|
| 文字 vs 自身底色 | 1.4.3 | 4.5 | **可以達標**（文字色自由選） |
| 元件邊界 vs 頁面底 | **1.4.11 非文字對比** | **3.0** | **1.07，且無解** |

⚠️ 「無解」不是誇飾：新擬態的**定義**就是元件與背景同色。
連最強的亮陰影 `#FFFFFF` 對底色 `#E0E0E0` 也只有 **1.32**，
離 3.0 還很遠。**這是風格本身的天花板，不是實作沒做好。**

→ 所以重要操作要跳出新擬態，**不是因為字讀不到，
是因為使用者看不出那裡有一個可以按的東西。**

實務上的解法（原站自己也這樣做）：

- **文字不要用新擬態**。內文用高對比的深藍 `#001F3F`（對比 12.55）
- **重要按鈕改用實心色**。原站的主要 CTA 是深藍實心 `#001F3F` 底 + 淺色字，不是新擬態
- **新擬態只用在裝飾性容器**：卡片外框、面板、滑桿軌道
- 表單元素一定要有 focus 樣式

**把新擬態當成「容器的質感」，不要當成「按鈕的樣式」。**

## 語氣與文案原則

這個風格柔和、無稜角，適合工具站、儀表板、設定頁。

- **語氣平實**。視覺已經很柔，文案不需要再賣萌。
- **標籤用名詞**。「Size」「Radius」「Distance」——原站的滑桿標籤就是這樣，一個詞講完。
- **數值要看得見**。這種介面通常在調參數，把當前值顯示出來比什麼都重要。
- **不要用低對比的灰字**，這個風格已經夠低對比了。

分寸拿捏：**介面很柔，資訊要硬。**

## 視覺基礎

### 色彩

**單色系是必要條件。** 整頁只有一個底色 `#E0E0E0`，所有容器共用它。

- `#E0E0E0` — 底色與元件底色（同一個）
- `#BEBEBE` — 暗陰影（推導值）
- `#FFFFFF` — 亮陰影（推導值）
- `#001F3F` — 文字與實心按鈕，深藍不是純黑，柔和一點
- `#E8E8E8` / `#EFEFEF` — 需要微層次時的替代面板色

`#3B843C` 綠（複製按鈕）、`#FFFF00` 黃（裝飾）只是點綴，不參與系統。

### 圓角

**圓角要大。** `24px` 起跳，大方塊用到 `50px`。

小圓角配柔陰影會顯得髒——邊角的陰影漸層擠在一起，看起來像沒對齊。
小元件（標籤、程式碼區塊）才用 `3~8px`。

### 陰影 —— 整套系統的全部

```text
box-shadow: 20px 20px 60px #BEBEBE, -20px -20px 60px #FFFFFF;
```

三個數字的意義：

| 值 | 作用 | 調整範圍 |
|---|---|---|
| `20px` 偏移 | 光源角度與凸起高度 | 元件越大偏移越大 |
| `60px` 模糊 | 柔軟度 | **不要低於偏移的 2 倍**，否則變成硬陰影 |
| 色差 | 立體強度 | 太強會像浮雕貼紙 |

小元件要等比縮小：`5px 5px 15px` 而不是直接沿用 `20px 20px 60px`。

### 動態規則

`0.2s cubic-bezier(0.4, 0, 0.2, 1)` — Material 標準曲線，平順沒有彈跳。

按下時陰影**改成 inset**，做出「壓進去」的效果。這是新擬態唯一的互動語彙。

---

## 特徵 CSS

### 凸起 —— 核心公式

```css
.neu, [data-comp="card"], [data-comp="panel"] {
  background: #E0E0E0;                    /* 和頁面底色完全相同 */
  border: none;                           /* 絕對不要邊框 */
  border-radius: 24px;
  box-shadow:  20px  20px 60px #BEBEBE,   /* 右下暗 */
              -20px -20px 60px #FFFFFF;   /* 左上亮 */
}
```

### 凹陷（按下 / 選中）

```css
.neu-pressed,
[data-comp="button"]:active,
[data-comp="card"].is-active {
  box-shadow: inset  20px  20px 60px #BEBEBE,
              inset -20px -20px 60px #FFFFFF;
}
```

**只加 `inset`，方向和顏色都不變。** 光源沒有移動，只是表面凹下去了。

### 按鈕（小尺寸要縮小陰影）

```css
.neu-btn, [data-comp="button"] {
  background: #E0E0E0;
  border: none;
  border-radius: 12px;
  padding: 12px 24px;
  color: #001F3F;
  font-weight: 600;
  box-shadow:  5px  5px 15px #BEBEBE,
              -5px -5px 15px #FFFFFF;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.neu-btn:active, [data-comp="button"]:active {
  box-shadow: inset 5px 5px 15px #BEBEBE,
              inset -5px -5px 15px #FFFFFF;
}
.neu-btn:focus-visible, [data-comp="button"]:focus-visible {
  outline: 2px solid #001F3F;   /* 低對比風格更需要明確焦點 */
  outline-offset: 3px;
}
```

### 主要行動 —— 刻意跳出新擬態

```css
[data-comp="button-primary"] {
  background: #001F3F;          /* 實心深藍，不是新擬態 */
  color: #E0E0E0;
  border: none;
  border-radius: 6px;
  padding: 12px 24px;
  font-weight: 600;
  box-shadow: none;             /* 沒有雙向陰影 */
  transition: opacity 0.15s cubic-bezier(0.4, 0, 0.2, 1);
}
[data-comp="button-primary"]:hover { opacity: 0.85; }
```

**這是刻意的例外。** 主要 CTA 用實心色是為了可及性 ——
實心深藍的**文字**對比 12.55、**邊界**對比也是 12.55，
而新擬態容器的邊界對比只有 1.07（見上方更正說明）。

### 輸入框（凹陷）

```css
[data-comp="input"] {
  background: #E0E0E0;
  border: 1px solid #D5D5D5;   /* 極淡邊框，只為了讓輸入區域可被辨識 */
  border-radius: 8px;
  padding: 12px 16px;
  color: #001F3F;
  box-shadow: inset 4px 4px 8px #BEBEBE,
              inset -4px -4px 8px #FFFFFF;
}
```

輸入框天生就該是凹的——它是「接收東西的容器」。

⚠ 這是全系統唯一允許出現邊框的地方。純靠 inset 陰影時，
輸入框的可點擊範圍在視覺上非常模糊，加一道極淡的邊框是可及性的妥協。

### 互動位移 —— 卡片 hover 微浮

```css
.neu-card, [data-comp="card"], [data-comp="panel"] {
  transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1),
              box-shadow 0.2s cubic-bezier(0.4, 0, 0.2, 1);
}
.neu-card:hover, [data-comp="card"]:hover, [data-comp="panel"]:hover {
  transform: translateY(-2px);
  box-shadow:  24px  24px 70px #BEBEBE,
              -24px -24px 70px #FFFFFF;   /* 浮起 = 陰影變大 */
}
[data-comp="button"]:active {
  transform: translateY(1px);   /* 按下時輕微下沉，配合 inset 陰影 */
}
```

**位移幅度要很小（1~2px）。** 這個風格的物理隱喻是「軟塑膠表面」，
不是懸浮卡片——動太大會失去材質感。浮起時陰影同步放大，光源邏輯才一致。

---

## Do's and Don'ts

**Do**

- 元件底色和頁面底色**完全相同**
- 全站光源方向一致（左上亮、右下暗）
- 圓角 24px 起跳
- 模糊半徑至少是偏移的 2 倍
- 小元件等比縮小陰影
- 重要按鈕改用實心色，確保對比

**Don't**

```text
/* ✗ 這些會破壞新擬態 */
background: #FFFFFF;                             /* 元件和底色不同 */
border: 1px solid #CCC;                          /* 容器有邊框就不需要陰影了（輸入框除外） */
box-shadow: 20px 20px 60px #BEBEBE;              /* 只有單向，變普通陰影 */
box-shadow: -20px -20px 60px #BEBEBE, 20px 20px 60px #FFF;  /* 光源反了 */
border-radius: 4px;                              /* 小圓角配柔陰影很髒 */
color: #AAA;                                     /* 低對比風格禁止低對比文字 */
transform: translateY(-8px);                     /* 位移太大，失去軟塑膠材質感 */
```

- 不要把新擬態用在**所有**元件上，會變成一片糊
- 不要用深色底（深色下亮陰影幾乎看不見，效果會消失）
- 不要在同一頁混用兩種光源方向

## 已知限制

- **對比先天不足**，不適合可及性要求高的專案（政府、醫療、金融）
  （精確地說是**元件邊界**對比先天不足，WCAG 1.4.11；文字對比是可以做到的）
- 深色模式幾乎做不出來——亮陰影在深底上不可見。
  `probe-theme` 實測原站 `dualTheme: false`：沒有 `prefers-color-scheme`、
  沒有 `data-theme`、沒有 localStorage key。
  `theme-modes.json` 的 `classes` 欄位只抓到 `--darkColor` / `--lightColor`
  兩個字串，那是**產生器的陰影變數，不是主題切換機制** ——
  容易誤判成「有雙主題」，實際沒有
- 陰影範圍大（60px 模糊），元件之間要留足夠間距，否則陰影會互相干擾
- 原站字體是 `Noto Sans JP`，中文環境建議換 `Noto Sans TC` 或 system-ui
- **`interactive.json` 抓到 0 個。** 已探測，原站互動全部是
  `<input type=range>` 滑桿與 CSS `:hover`（唯一的 hover 規則是
  `.card:hover .get-code { opacity: 1 }`），沒有點擊後才出現的浮層
- **`page-patterns.json` 是空的。** 已探測，首頁沒有可用的內頁連結
- **`sampleHealth` 無警告**（按鈕 7 / 卡片 10），但要注意**樣本來源混合**：
  7 顆按鈕裡只有 3 顆是新擬態（`.neu-button`、兩顆 `.button`），
  另外 4 顆是站點本身的 UI（GitHub 星星、Copy、Browse all、Visit Uiverse），
  用的是 Tailwind 實心樣式。**不要把後面 4 顆當成新擬態的按鈕規格。**

---

## 響應式斷點

實測有效斷點（改變視窗寬度前後 1px，量到真的有變化的）：

- **680px**
  - 一行欄數 2 → 3 (div.preview)

一行欄數：390px = 2　768px = 2　1440px = 3
