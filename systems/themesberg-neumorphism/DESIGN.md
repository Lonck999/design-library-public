---
version: alpha
name: Soft Relief
description: 單一底色的擬物軟浮雕：亮面往左上、暗面往右下，凸起與凹陷只靠 inset 切換，邊框淡到只是收邊。
colors:
  primary: "#2D4CC8"
  background: "#E6E7EE"
  surface: "#E6E7EE"
  # 🔴 text 是「內文色」不是標題色。原站 texts 統計 #31344B 290 次、
  #    #44476A 262 次，但頁面實際的內文（p/li/body）是後者。
  #    第一版我把 text 設成 #31344B，verify 報 ΔE=7.66。
  text: "#44476A"
  heading: "#31344B"
  textMuted: "#525480"
  shadowDark: "#B8B9BE"
  shadowLight: "#FFFFFF"
  # 🔴 這套系統「有」邊框：1px solid #D1D9E6，按鈕與卡片都套。
  #    第一版我寫「沒有邊框、全靠陰影」——那是我看到浮雕效果就下的
  #    結論，實際 capture 的 buttons[]／cards[] 每一筆都帶著它。
  #    它不是分隔用的線，是貼著底色的極淡描邊（與 #E6E7EE 只差一點），
  #    作用是在陰影之外再把邊緣收乾淨。
  border: "#D1D9E6"
  success: "#18634B"
  danger: "#A91E2C"
  onPrimary: "#FFFFFF"
  #   底色只有一個（#E6E7EE，面積 1,095,544，全站唯一），
  #   卡片、按鈕、輸入框的底色都跟頁面相同。
shadows:
  # 🔴 這是本系統的全部識別度。三段深度 × 亮暗雙向，
  #    數值來自 scripts/_neu-probe.mjs 對凍結版 page.html 的實測。
  #    ⚠ capture 的 colors 統計完全表達不了這組值 —— 陰影不是背景色。
  soft: "3px 3px 6px 0 #B8B9BE, -3px -3px 6px 0 #FFFFFF"
  softLg: "6px 6px 12px 0 #B8B9BE, -6px -6px 12px 0 #FFFFFF"
  softSm: "2px 2px 4px 0 #B8B9BE, -2px -2px 4px 0 #FFFFFF"
  inset: "2px 2px 5px 0 #B8B9BE inset, -3px -3px 7px 0 #FFFFFF inset"
typography:
  h1:
    fontFamily: Nunito Sans
    fontSize: 40px
    fontWeight: 400
    lineHeight: 1.3
  h2:
    fontFamily: Nunito Sans
    fontSize: 32px
    fontWeight: 400
    lineHeight: 1.3
  h3:
    fontFamily: Nunito Sans
    fontSize: 28px
    fontWeight: 400
    lineHeight: 1.3
  h4:
    fontFamily: Nunito Sans
    fontSize: 24px
    fontWeight: 400
    lineHeight: 1.3
  body:
    fontFamily: Nunito Sans
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1.6
  quote:
    fontFamily: Nunito Sans
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  link:
    fontFamily: Nunito Sans
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  ui-label:
    fontFamily: Nunito Sans
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.5
  small:
    fontFamily: Nunito Sans
    fontSize: 12.8px
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: SFMono-Regular
    fontSize: 17.5px
    fontWeight: 300
    lineHeight: 1.6
rounded:
  # 8.8px 出現 308 次 —— 這是 Bootstrap 0.55rem 的實算值，不是設計師挑的整數
  sm: 4.8px
  base: 8.8px
  lg: 32px
  pill: 30px
  circle: 50%
spacing:
  xs: 4.4px
  sm: 8.8px
  md: 15.2px
  lg: 24px
  xl: 48px
  containerMaxWidth: 1140px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.primary}"
    rounded: "{rounded.base}"
    padding: 8.8px 15.2px
    typography: "{typography.body}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 24px
    typography: "{typography.body}"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 14px 16px
    typography: "{typography.body}"
  badge:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 4.4px 6.8px
    typography: "{typography.small}"
---

# Soft Relief

拆解自 [themesberg neumorphism-ui](https://api.example.com/neumorphism-ui/)
（capture 凍結於 2026-08-29，MIT 授權）。

## 這套系統在做什麼

**它用一個底色做完所有事。**

整站只有 `#E6E7EE` 一種背景（面積 1,095,544，`colors.backgrounds` 裡
**只有這一筆**）。卡片、按鈕、輸入框、導覽列的底色跟頁面完全相同，
沒有色塊分隔。

那麼元件的邊界從哪來？**從光。**

> 🔴 **更正：這套系統確實有邊框**，`1px solid #D1D9E6`，按鈕與卡片
> 每一筆都帶著。我第一版寫「沒有邊框、全靠陰影」——那是看到浮雕效果
> 就下的結論，而 `capture` 的 `buttons[]` 裡明明白白寫著。
>
> 但它跟底色 `#E6E7EE` 只差一點（ΔE 很小），作用是**收邊不是分隔**：
> 陰影負責立體感，這道極淡的線負責讓邊緣不糊掉。
> 兩者是搭配的，不是二選一。

```
凸起   #B8B9BE 往右下  ＋  #FFFFFF 往左上
凹陷   同樣兩道，加 inset
```

固定光源在左上方，所以每個元件的右下有暗面、左上有亮面。
使用者感知到的不是「一個有邊框的方塊」，而是**一塊被推起來或壓下去的表面**。

## 三段深度（實測次數）

| token | 值 | 出現 | 用在 |
|---|---|---|---|
| `softSm` | 2px 模糊 4px | 7 | 滑桿把手 |
| `soft` | 3px 模糊 6px | **166** | 按鈕（主力） |
| `softLg` | 6px 模糊 12px | 92 | 卡片、導覽列 |
| `inset` | 2px/3px inset | **135** | 輸入框、徽章、按下狀態 |

⚠️ **深度即層級**：越浮起代表越大的容器，不是越重要。
卡片用 6px 不是因為卡片比按鈕重要，是因為它比較大 ——
大表面需要更長的陰影才顯得自然。

## 凹陷佔了三分之一

`inset` 出現 135 次，是第二高。這代表這套系統**不是只會做浮起**：

- 輸入框天生凹陷（它是被「壓」進表面的凹槽）
- 徽章也凹陷（它是嵌在表面上的標記，不是浮起的按鈕）
- 按鈕按下時從 `soft` 切成 `inset`

**凸起與凹陷用的是同一組顏色與偏移，只差 `inset` 關鍵字。**
這是整套系統最經濟的地方 —— 一組數值做出兩種狀態。

## 圓角 8.8px 是算出來的不是挑的

```
8.8px  ×308     0.55rem @ 16px
50%    ×43      頭像
32px   ×25      大卡片
30px  ×8        pill 按鈕
```

8.8px 這種數字不會有設計師手動輸入，它來自 Bootstrap 的 rem 換算。
重現時**直接寫 8.8px**，不要「順手」改成 8px 或 10px ——
那會讓整套元件跟原站差一個像素，在陰影這麼淺的系統裡看得出來。

## 字型：Nunito Sans，內文特別細

```
h1  40px / 400        內文 16px / 300  ← 注意字重
h2  32px / 400        引文 20px / 400
h3  28px / 400        連結 14px / 400
h4  24px / 400        小字 12.8px / 400
```

⚠️ **標題只用 400，內文用 300。** 整套系統沒有粗體標題 ——
因為視覺重量由陰影負責，字重再加下去會太吵。

顏色三階：`#31344B`（標題）→ `#44476A`（內文）→ `#525480`（次要）。
三者都是低飽和的藍灰，跟底色 `#E6E7EE` 同一個色相家族。

## 特徵 CSS

> ⚠️ 選擇器必須用探針頁的固定名稱（`.btn` / `.card` / `.panel` / `.input` ＋
> `[data-comp=...]`），自訂類名在探針頁選不中，verify 會報「有寫但沒生效」。

```css
/* 凸起：亮面左上、暗面右下。這是本系統的全部識別度。 */
.btn, [data-comp="button"], .gds-button, [data-comp="button-primary"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8.8px 15.2px;
  font-family: "Nunito Sans", sans-serif;
  font-size: 16px;
  font-weight: 400;
  color: #2D4CC8;
  background: #E6E7EE;
  border: 1px solid #D1D9E6;
  border-radius: 8.8px;
  cursor: pointer;
  box-shadow: 3px 3px 6px 0 #B8B9BE, -3px -3px 6px 0 #FFFFFF;
  transition: box-shadow .2s ease, transform .2s ease;
}
/* 按下＝從凸起切成凹陷。同一組顏色與偏移，只加 inset。 */
.btn:hover, [data-comp="button"]:hover {
  box-shadow: 2px 2px 4px 0 #B8B9BE, -2px -2px 4px 0 #FFFFFF;
}
.btn:active, [data-comp="button"]:active {
  box-shadow: 2px 2px 5px 0 #B8B9BE inset, -3px -3px 7px 0 #FFFFFF inset;
}

/* 大表面用更長的陰影 —— 深度對應尺寸，不是對應重要性 */
.card, [data-comp="card"], .panel, [data-comp="panel"] {
  padding: 24px;
  color: #44476A;
  background: #E6E7EE;
  border: 1px solid #D1D9E6;
  border-radius: 8.8px;
  box-shadow: 6px 6px 12px 0 #B8B9BE, -6px -6px 12px 0 #FFFFFF;
}

/* 輸入框天生凹陷：它是被壓進表面的凹槽 */
.input, [data-comp="input"] {
  padding: 14px 16px;
  font-family: "Nunito Sans", sans-serif;
  font-size: 16px;
  font-weight: 300;
  color: #44476A;
  background: #E6E7EE;
  border: 1px solid #D1D9E6;
  border-radius: 4.8px;
  box-shadow: 2px 2px 5px 0 #B8B9BE inset, -3px -3px 7px 0 #FFFFFF inset;
}

/* 徽章也凹陷 —— 它是嵌在表面上的標記，不是浮起的按鈕 */
.dialogue, [data-comp="dialogue"] {
  padding: 4.4px 6.8px;
  font-size: 12.8px;
  font-weight: 600;
  color: #31344B;
  background: #E6E7EE;
  border-radius: 8.8px;
  box-shadow: 2px 2px 5px 0 #B8B9BE inset, -3px -3px 7px 0 #FFFFFF inset;
}

/* 圖片框：凸起，但用最小的深度免得搶過內容 */
.figure, [data-comp="figure"] {
  margin: 0;
  padding: 8.8px;
  background: #E6E7EE;
  border-radius: 8.8px;
  box-shadow: 2px 2px 4px 0 #B8B9BE, -2px -2px 4px 0 #FFFFFF;
}
```

## 不要做的事

```css
/* ✗ 用「看得見」的邊框 —— 原站確實有 1px solid #D1D9E6，
      但它跟底色 #E6E7EE 只差一點，是收邊不是分隔。
      換成對比明顯的灰就會蓋掉浮雕感。 */
.card { border: 1px solid #999; }

/* ✗ 把元件底色改成跟頁面不同 —— 浮雕效果建立在「同一塊表面」上，
      底色一變就從浮雕變成貼上去的色塊 */
.btn { background: #FFFFFF; }

/* ✗ 只留暗面陰影 —— 少了白色亮面就只是普通投影，不是浮雕 */
.card { box-shadow: 6px 6px 12px #B8B9BE; }

/* ✗ 反轉光源方向（暗面在左上）—— 全站光源必須一致，
      混用會讓某些元件看起來是凹的 */
.btn { box-shadow: -3px -3px 6px #B8B9BE, 3px 3px 6px #FFFFFF; }

/* ✗ 標題加粗 —— 視覺重量由陰影負責，字重加下去會太吵 */
h1, h2 { font-weight: 700; }

/* ✗ 把 8.8px 圓角「整理」成 8px —— 那是 0.55rem 的實算值，
      在陰影這麼淺的系統裡差一像素看得出來 */
.card, .btn { border-radius: 8px; }
```

## 擷取器在這站的限制

`page.html` 用外部 CSS（`./css/neumorphism.css`），但 capture 只存了
合併後的 `styles.css`，沒存 `css/` 目錄 —— **離線重開頁面時 `<link>` 全部
斷掉，整頁沒有任何樣式**。

`_neu-probe.mjs` 第一版沒注入 CSS 就跑，三個區段全空。
當下先懷疑量測而不是頁面，才沒把「這站沒有陰影」寫進來。

> ⚠️ 這不影響 `verify.mjs`（它讀 `computed.json`），只影響需要重開
> 凍結頁的探針。寫這類探針時要先確認樣式有載進去。
> 判斷方式：`document.styleSheets.length` 或隨手量一個已知有陰影的元素。
