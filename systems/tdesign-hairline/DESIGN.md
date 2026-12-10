---
version: alpha
name: Scale Seam
themeReinterpretation: false
description: '髮絲線是覆蓋在元件上的偽元素，不是邊框：1px 的 border 乘上裝置像素 token --ss-hair-scale（1 倍螢幕 1、2 倍 .5、3 倍 1/3），transform-origin 釘在線所在的那一邊 —— 任何螢幕都剛好點亮一排實體像素、可以從文字起點開始畫（縮排 16px，有圖示時 52px）、元件高度不隨 DPR 改變。另一種線重 --ss-rule-scale 固定 1（1 CSS px）只給頁首。原站 TDesign Mobile：.t-cell::after／.t-form__item::after 是 1px border＋寫死 scaleY(.5)、預設中心原點、樣式表沒有任何 resolution media query；Chrome 157 實測（啟動旗標 DPR）那條線在 1 倍螢幕畫成 1 排半深（243）、🔴 2 倍螢幕畫成 2 排各半深（中心原點讓 .5px 跨在兩排裝置像素中間）、3 倍 1.5 排 —— 沒有任何一種 DPR 是 1 排全深。本份把 .5 換成 token、原點釘邊，1／2／3 倍、四個小數位置都是 1 排 232。四邊圓角框用原站 navbar capsule 的「放大 1/scale 倍再縮回」法（data-ring）。線色半透明（黑 9%＝白底上 #e8e8e8）；控制項外框另給 ≥3:1 實色；焦點 2px；forced-colors 下縫線回到 1px 並換系統色（線畫在 border 上所以不會被 Canvas 蓋掉）。拆解自 tdesign.tencent.com/mobile-vue 表單頁，擷取 2026-11-18（原站預設淺色，:root[theme-mode="dark"] 深色），風格分類 device-hairline 第 2 份。'
colors:
  primary: "#0052D9"
  secondary: "#F2F3FF"
  tertiary: "#003CAB"
  neutral: "#E8E8E8"
  background: "#F3F3F3"
  surface: "#FFFFFF"
  surfaceAlt: "#F3F3F3"
  text: "#000000E6"
  ink: "#000000E6"
  heading: "#000000E6"
  muted: "#00000099"
  line: "#00000017"
  focus: "#0052D9"
  action: "#0052D9"
  onAction: "#FFFFFF"
  accent: "#0052D9"
typography:
  h1:
    fontFamily: '"PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans TC", "Helvetica Neue", Arial, sans-serif'
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
  h2:
    fontFamily: '"PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans TC", "Helvetica Neue", Arial, sans-serif'
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
  h3:
    fontFamily: '"PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans TC", "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  body:
    fontFamily: '"PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans TC", "Helvetica Neue", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 22px
  button:
    fontFamily: '"PingFang TC", "PingFang SC", "Microsoft JhengHei", "Microsoft YaHei", "Noto Sans TC", "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
rounded:
  none: 0px
  xs: 3px
  sm: 6px
  md: 14px
  lg: 20px
  pill: 999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.sm}"
    padding: 1px 20px 1px 20px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 16px 16px 16px 16px
---

# Scale Seam

> **髮絲線是覆蓋在元件上的偽元素，不是邊框：1px 的 border 乘上 `--ss-hair-scale`（1／.5／.333），縮放原點釘在線所在的那一邊。**

拆解自 TDesign Mobile（tdesign.tencent.com/mobile-vue，表單頁），擷取 2026-11-18。風格分類 `device-hairline` —— **第 2 份**。bundle 名 `scale-seam`。

## 機制（原站 → 本份）

| 原站（captures/tdesign-hairline/styles.css）| 本份 | 實測 |
|---|---|---|
| `.t-cell::after { border-bottom: 1px solid …; transform: scaleY(.5); left: 16px }`，transform-origin 預設中心 | `[data-seam~="bottom"]::after { border-bottom-width: 1px; transform: scaleY(var(--ss-seam-scale)); transform-origin: 0 100% }` | ②③⑤ |
| 樣式表 **0 條** resolution／pixel-ratio media query（.5 寫死）| `--ss-hair-scale` 1 → `(min-resolution: 2dppx)` .5 → `(min-resolution: 3dppx)` `calc(1 / 3)` | ① |
| 縮排 `left: 16px`（`--td-border-left-space`）| `--ss-seam-from: var(--ss-seam-indent)`；有圖示的列從標題起點（52px）| ⑥ |
| `.t-cell-group--bordered::before/::after` 組的上下緣整寬 | `.ss-group__body[data-seam="top bottom"]` | ③ |
| `.t-grid-item--bordered::before { scaleX(.5) }`、`.t-tab-bar-item--split::before { top: 8px; bottom: 8px }` | `data-seam="top end"`／`"start"` ＋ `--ss-seam-from/to` | ③ |
| `.t-navbar__capsule::before { width: 200%; height: 200%; scale(.5); radius × 2 }` | `[data-ring]::after { width: calc(100% / scale); radius / scale; scale(scale) }` | ⑦ |
| `--td-component-stroke: #e8e8e8`（不透明）| `--ss-line: rgba(0,0,0,.09)`（白底上＝#e8e8e8）| ③ |

## 特徵 CSS（探針槽位）

探針頁是單一元素、沒有偽元素槽位 ⇒ 縫線以 `.card` 的 `::after` 表示（cell 列本來就是白底無圓角的區塊）。

```css
:root { --ss-hair-scale: 1; --ss-rule-scale: 1; }
@media (min-resolution: 2dppx) { :root { --ss-hair-scale: .5; } }
@media (min-resolution: 3dppx) { :root { --ss-hair-scale: calc(1 / 3); } }
.card, [data-comp="card"] { position: relative; background-color: #FFFFFF; color: rgba(0, 0, 0, .9); border-radius: 0; padding: 16px; }
.card::after, [data-comp="card"]::after { content: ""; position: absolute; left: 16px; right: 0; bottom: 0; height: 1px; border-bottom: 1px solid rgba(0, 0, 0, .09); transform: scaleY(var(--ss-hair-scale)); transform-origin: 0 100%; pointer-events: none; }
.btn, [data-comp="button"] { background-color: #0052D9; color: #FFFFFF; border: 0; border-radius: 6px; padding: 1px 20px; font: 600 16px/24px "PingFang TC", "PingFang SC", sans-serif; transition: background-color .2s cubic-bezier(.38, 0, .24, 1); }
.btn:active, [data-comp="button"]:active { background-color: #003CAB; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid #0052D9; outline-offset: 2px; }
.panel, [data-comp="panel"] { background-color: #FFFFFF; border-radius: 12px; box-shadow: 0 1px 10px rgba(0, 0, 0, .05), 0 4px 5px rgba(0, 0, 0, .08), 0 2px 4px -1px rgba(0, 0, 0, .12); }
.link, [data-comp="link"] { color: #0052D9; }
@media (forced-colors: active) { :root { --ss-hair-scale: 1; } }
```

## 五條紅線

1. **縮放係數只吃 token**：`scaleY(var(--ss-seam-scale))`，不寫字面 `.5`（⑩ 靜態擋）—— 寫死 .5 在 1 倍螢幕畫成半深的淡線、3 倍螢幕 1.5 排（⑤ 反事實）
2. 🔴 **transform-origin 釘在線所在的那一邊**（下緣 `0 100%`、上緣 `0 0`、右緣 `100% 0`、左緣 `0 0`）—— 預設中心原點在 2 倍螢幕畫成 2 排各半深（`_ss-orig-2`：243 243）
3. **線畫在 border 上，不畫在 background 上** —— forced-colors 會把 background 換成 Canvas，線就消失（⑧）
4. **線重只有兩種**：hairline（1 裝置像素）與 rule（1 CSS px，只給頁首）。元件不收自訂線寬（⑬）
5. **焦點永遠 2px 實線**；控制項外框用 `--ss-line-control`（≥3:1），不用裝飾線色（⑨⑪）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 分隔線從文字起點開始（`--ss-seam-from`）| 用 `border-bottom` 畫整條寬的分隔線（border 不能縮排）|
| 末列不畫、組的上下緣畫整寬 | 末列也畫 ⇒ 跟組的下緣疊成兩層（⑥：單層 232、兩層 211）|
| 四邊圓角框用 `data-ring`（放大 1/scale 倍、圓角也放大、再縮回）| 拿 `outline: .5px` 或 `box-shadow .5px` 畫框（後者在 1 倍螢幕糊邊，見 device-rule）|
| 新元件的縫線寫 `data-seam="bottom"` | 自己寫 `::after { transform: scaleY(.5) }` |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 第一次 capture（cell 頁）按鈕 0 | cell 示範頁本來就沒有按鈕 | 改收 form 頁（`--update` 理由記在 meta.updateLog）：同時有 cell 分隔線、按鈕、0.5px 邊框 |
| sampleHealth 按鈕 4（線索 4）、卡片 0 | 4 顆都是第一方 `t-button`（水平排布／竖直排布／提交／重置）；示範頁沒有卡片元件 | 照收；本分類量的是線 |
| page.html 有 `t-overlay`／`t-popup`／`t-picker__mask` | 三者 inline `display: none`（picker 未開）| 不是遮罩 |
| interactive.json 空、page-patterns 空 | 示範頁是單頁、picker 觸發器沒有 aria 標記 | G-9 有效結果，照收 |
| responsive `no-media-query` | 行動元件庫示範頁，純流體 | 本份無斷點 |
| 🔴 capture 的 computed 線寬 | capture 走 CDP emulation（KNOWN-ISSUES 11-17）| 線一律以 `_ss-orig-{1,2,3}.json`（啟動旗標）為準 |
| 23 組 keyframes（toast／popup／skeleton…）| 與線無關 | 不收 |
| 字型 PingFang SC 系統字 | 原站沒有 @font-face | `.no-webfonts`；台灣用字把 PingFang TC 放前面 |
