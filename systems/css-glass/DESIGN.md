---
version: alpha
name: Aurora Glass
description: 玻璃擬態：彩色漸層打底，半透明模糊層浮在上面，靠光線折射而非陰影建立深度。
colors:
  primary: "#FFFFFF"
  secondary: "#E94057"
  tertiary: "#8A2387"
  neutral: "#F27121"
  background: "#CC4755"
  surface: "#FFFFFF"
  ink: "#FFFFFF"
  inkMuted: "#26E6FF"
  border: "#FFFFFF"
  success: "#2AEE62"
  successDark: "#008325"
typography:
  h1:
    fontFamily: Inter
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.3
  h2:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  ui-label:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.2
  code:
    fontFamily: monospace
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1.5
rounded:
  sm: 4px
  md: 10px
  lg: 16px
  xl: 22px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 20px
  xxl: 24px
components:
  card:
    backgroundColor: surface
    textColor: ink
    rounded: lg
    padding: xl
  button-primary:
    backgroundColor: surface
    textColor: ink
    rounded: md
    padding: xl
    typography: ui-label
---

# Aurora Glass

拆解自 [css.glass](https://api.example.com/)（2026-08-21 擷取）。

## 這套系統在做什麼

**玻璃擬態的深度不是靠陰影堆出來的，是靠「你能看穿它」。**

一般設計用 `box-shadow` 讓元件浮起；玻璃擬態改用 `backdrop-filter` 模糊背後的東西，
製造「這是一塊半透明玻璃」的錯覺。少了背後那層彩色漸層，整個效果會直接消失。

| 一般卡片 | 玻璃卡片 |
|---|---|
| 不透明底色 | `rgba(255,255,255,0.2)` |
| 陰影做浮起 | `backdrop-filter: blur()` 折射 |
| 邊框可有可無 | 半透明白邊是必要的高光 |
| 底色隨便 | **必須是彩色漸層** |

## ⚠️ 底色不在 body 上

實測 `css.glass`：`body` 是白色，但整片漸層畫在 **第 4 層** 的
`div.gradient-bg-wiretap` 上，白色被完全蓋住。

```css
/* 這才是使用者實際看到的底色 */
linear-gradient(320deg, #F27121, #E94057, #8A2387);
```

拆解時只讀 `body.backgroundColor` 會得到「白底白字、對比 1」的假數字。
YAML 的 `background: #CC4755` 是這三個停駐點的平均色，僅供對比計算，
**實際使用一定要鋪漸層**。

## ⚠️ token 層的顏色失去了 alpha

YAML 裡 `surface: #FFFFFF`，但玻璃層真正的值是 `rgba(255,255,255,0.2)`。
**對這個風格來說 alpha 就是設計本身**，不透明的白色卡片不是玻璃，只是白卡片。

→ 一律以下方「特徵 CSS」為準，不要直接拿 YAML 的 hex 當背景色。

## 🔴 半透明的對比不能直接算（2026-08-29 重建時補上）

這是 glassmorphism 拆解時最容易錯、而且**錯了也不會有人發現**的一件事。

`rgba(255,255,255,0.2)` 的「顏色」不是白色 —— 它是白色以 20% 的權重
**疊在底色上之後**的結果。把它當成 `#FFFFFF` 去算對比，
等於假設玻璃是不透明的白卡片。

正確算法：**先 alpha 合成到底色，再算對比。**

```
surface = α × 玻璃色 + (1 − α) × 底色
```

以原站的橘停駐點 `#F27121` 為例：

| 算法 | 得到的面 | 白字對比 |
|---|---|---|
| 誤算（當成純白底） | `#FFFFFF` | **1.00** |
| 實算（合成後） | `rgb(245,141,77)` | **2.38** |

⚠️ 兩個數字都不及格，但**錯的原因完全不同**：前者是量錯了，後者是真的要修。
拿錯的數字去修，會把真正的問題修錯地方。

### 更反直覺的一條：白玻璃會讓白字**更難讀**

直覺上「加一層玻璃 = 加一層底」應該讓文字更清楚。實際相反 ——
白膜把底色**提亮**，白字與底的差距反而縮小：

| 層 | 白字對比（橘停駐點） |
|---|---|
| 裸漸層 | 2.93 |
| + 白膜 .20（原站值） | **2.38** ⬇ |
| + 白膜 .40（hover 值） | **1.91** ⬇⬇ |

**所以 hover 態比靜止態更難讀** —— 這在原站不成問題（它是工具站，
玻璃層上幾乎沒有文字），但拿它當通用系統就會踩到。

解法見 `bundles/aurora-glass/`：在白膜**底下**再墊一層深色暗紗，
抵銷白膜的提亮，**白膜的值不動**（仍是原站的 .20 / .40），
玻璃的視覺特徵完全保留。

## 語氣與文案原則

這個風格常用在產品 landing、作品集、工具站，視覺很搶眼，所以文案要退讓。

- **字少**。玻璃層上的文字越少越好，長段落會讓模糊背景變得吵雜。
- **高對比字色**。彩色漸層上只用純白或接近純白，不要用灰。
- **標題短，一行講完**。
- **不要在玻璃層上放次要資訊**。玻璃是給主角用的。

分寸拿捏：**背景負責漂亮，文字負責清楚，兩者不要搶。**

## 視覺基礎

### 色彩

底色漸層是整套系統的骨架，三個停駐點：

```
#F27121  橘   →   #E94057  紅   →   #8A2387  紫
```

`320deg` 的角度讓亮橘在右下、深紫在左上。

玻璃層一律白色系半透明，**不要用彩色玻璃**——會和背景漸層打架。

`#2AEE62` / `#008325` 綠只用於狀態提示（複製成功），不參與版面配色。

### 圓角

`16px` 是玻璃卡片的標準值。這個風格**必須有圓角**——硬邊會讓它看起來像一塊被切開的塑膠板，失去玻璃感。

### 陰影

只有一個，而且很淡：

<!-- ⚠ 這裡刻意用 ```text 而非 ```css：verify.mjs 會把所有 ```css 區塊接起來
     注入探針頁，而頂層裸宣告會讓 CSS 剖析器把「後面整條規則」當 prelude 吞掉，
     造成該規則整條失效、報成「特徵 CSS 有寫但沒生效」。見 KNOWN-ISSUES。 -->
```text
box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
```

`30px` 的大模糊半徑配 `0.1` 的低不透明度，做出「輕輕漂浮」而不是「壓在上面」。

### 動態規則

`0.1s ~ 0.5s ease`，全部很輕。hover 只改變玻璃層的不透明度，不做位移。

---

## 特徵 CSS

### 底色漸層 —— 沒有它整套系統不成立

```css
body, [data-comp="page"] {
  min-height: 100vh;
  background: linear-gradient(320deg, #F27121, #E94057, #8A2387);
  background-attachment: fixed;
}
```

`background-attachment: fixed` 讓捲動時漸層不動，玻璃層滑過去才有折射感。

### 玻璃卡片 —— 五個屬性缺一不可

```css
.glass, [data-comp="card"], [data-comp="panel"] {
  background: rgba(255, 255, 255, 0.2);          /* 半透明，不是白色 */
  border: 1px solid rgba(255, 255, 255, 0.3);    /* 高光邊 */
  border-radius: 16px;
  box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);            /* Safari 必須 */
}
```

**五個屬性是一組，拿掉任何一個都不再是玻璃：**

| 拿掉 | 結果 |
|---|---|
| `backdrop-filter` | 變成一片半透明白，沒有玻璃感 |
| `background` 的 alpha | 變成實心白卡片 |
| 半透明白邊 | 玻璃邊緣消失，像貼紙 |
| 圓角 | 像切開的塑膠板 |
| 底色漸層 | **整個效果歸零** |

### 玻璃按鈕

```css
.glass-btn, [data-comp="button"], [data-comp="button-primary"] {
  background: rgba(255, 255, 255, 0.2);
  border: 2px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 20px;
  color: #FFFFFF;
  text-transform: uppercase;
  backdrop-filter: blur(5px);
  -webkit-backdrop-filter: blur(5px);
  transition: background-color 0.15s;
}
.glass-btn:hover, [data-comp="button"]:hover, [data-comp="button-primary"]:hover {
  background: rgba(255, 255, 255, 0.4);   /* 只加不透明度，不位移 */
}
```

### 狀態光暈（成功提示）

```css
[data-comp="input"]:focus, .is-success {
  box-shadow: 0 0 10px rgba(0, 255, 72, 0.714);
  border-color: #2AEE62;
}
```

### 動畫：極簡到只有一組

原站唯一的自訂動畫就是這個：

```css
@keyframes ag-appear {
  0%   { opacity: 0; }
  100% { opacity: 1; }
}
.appear, [data-comp="card"] { animation: ag-appear .1s ease; }
```

**`0.1s` 快到幾乎不算動畫**——這是刻意的。

玻璃擬態的視覺已經很重（模糊、透明、光暈），再加動態會變得吵雜。
這個風格的動態語彙只有兩件事：

| 情境 | 做法 |
|---|---|
| 元素出現 | `opacity` 淡入，`.1s` |
| hover | 只改玻璃層不透明度，**不位移** |

⚠ **不要對 `backdrop-filter` 做動畫。**

```text
/* ✗ 每一幀都要重算模糊，會直接掉到個位數 FPS */
transition: backdrop-filter .3s;
animation: blur-in .5s;
```

需要「玻璃逐漸浮現」的效果時，改用 `opacity` 淡入整個元素，
`backdrop-filter` 的值從頭到尾固定。

```css
@media (prefers-reduced-motion: reduce) {
  .appear { animation: none; }
}
```

---

## Do's and Don'ts

**Do**

- 底色一定要鋪彩色漸層
- 玻璃層用 `rgba(255,255,255,0.15~0.25)`
- 一定要加 `-webkit-backdrop-filter`（Safari）
- 保持圓角
- 文字用純白，維持對比

**Don't**

```text
/* ✗ 這些會讓玻璃擬態失效 */
background: #FFFFFF;              /* 不透明就不是玻璃 */
background: #F5F5F5;              /* 灰底沒有東西可以折射 */
border-radius: 0;
backdrop-filter: blur(30px);      /* 糊過頭，背景全失 */
color: #999;                      /* 彩色背景上灰字看不清 */
```

- **不要在同一頁疊三層以上玻璃**，效能會炸（`backdrop-filter` 很貴）
- 不要用彩色玻璃層
- 不要在玻璃層上放長篇內文

## 已知限制

- `backdrop-filter` 在低階裝置上很吃 GPU，行動裝置建議降到 `blur(3px)` 或提供關閉選項
- 這套系統原站沒有淺色/深色模式概念——**它只有一種模式**，因為底色本身就是彩色的。
  `probe-theme` 實測 `dualTheme: false`：沒有 `prefers-color-scheme`、
  沒有 `data-theme`、沒有 localStorage key。
  bundle 裡的深色版是**補的**，不是拆出來的
- 原站沒有完整的文字階層（h1 24px、其餘全 16px），實際使用時需要自行擴充
- **樣本數很少，而且是真的少。** `sampleHealth` 按鈕 1 / 卡片 2，
  兩項都低於門檻。目視 `captures/css-glass/viewport.png` 確認：
  css.glass 是單頁工具站，整個首頁只有一顆按鈕（Copy CSS to Clipboard）
  與兩塊面板（預覽面板、CSS 面板）。**這是「小站真的只有這麼多」，不是「抓不到」。**
  另排除 1 類第三方（`af-link`，站主自己的廣告連結）
- **`interactive.json` 抓到 0 個。** 已探測，原站的互動全部是
  `<input type=range>` 與 CSS `:hover`，沒有點擊後才出現的浮層
- **`page-patterns.json` 是空的。** 已探測，css.glass 是單頁站，沒有內頁連結

---

## 響應式斷點

⚠ **沒有量測到有效斷點。** 原站用流體排版（`clamp()` / `auto-fit`），
不靠 media query 換版 —— 這本身就是個設計決定。

一行欄數：390px = 1　768px = 1　1440px = 0
