---
version: alpha
name: Spring Ladder
themeReinterpretation: false
description: '速度一根軸、回彈一根軸；曲線和時長是同一組彈簧參數算出來的一對 token。拆解自 airbnb.com 首頁（＋台北搜尋結果頁的地圖標記），擷取 2026-11-12，風格分類 spring-eased 第 2 份。補第 1 份 settle-curve 自己寫下的空洞①「曲線以 CSS 變數散佈、且頁面真的在用」（settle-curve 的 token 是我從工具類與 inline 收斂的）。選站：_spring-live-2026-11-11.mjs 再掃 85 站（只數可見元素 computed timing 含 ≥3 停點 linear()），airbnb.com DECL=69 VARS=33 USE=2，:root 有完整 --motion-springs-{snappy,fast,standard,slow,gentle}×{無,small,medium,large}-bounce 矩陣（20 條，缺 3 格），每條配 -duration；其他站只有宣告（atlassian、pinterest、discord、frontend.horse）或 USE 極少（rombo 3、todoist 2）。_matrix-fit-2026-11-12.py：20 條阻尼彈簧擬合最大誤差 0.0040，時長是非整數毫秒（355.263…ms）＝收尾到靜止時間。真瀏覽器實測：首頁可見元素只用無回彈的 springs-fast（header transform）；有回彈的在搜尋結果頁地圖標記 ProminentMarkerPill（width slow-bounce 762.28ms 峰值 1.0442）。主張 12 條（_sl-claims），負向控制 17/17（_sl-negctl，code_freeze_guard 包著跑）。'
colors:
  primary: "#222222"
  secondary: "#6A6A6A"
  tertiary: "#DA1249"
  neutral: "#6A6A6A"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F7F7F7"
  surfaceSunken: "#EBEBEB"
  text: "#222222"
  ink: "#222222"
  heading: "#222222"
  muted: "#6A6A6A"
  border: "#DDDDDD"
  focus: "#222222"
  action: "#DA1249"
  onAction: "#FFFFFF"
  brand: "#FF385C"
  disabled: "#B0B0B0"
typography:
  h2:
    fontFamily: 'Circular, -apple-system, system-ui, Roboto, "Helvetica Neue", "PingFang TC", sans-serif'
    fontSize: 22px
    fontWeight: 500
    lineHeight: 26px
  h3:
    fontFamily: 'Circular, -apple-system, system-ui, Roboto, "Helvetica Neue", "PingFang TC", sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
  body:
    fontFamily: 'Circular, -apple-system, system-ui, Roboto, "Helvetica Neue", "PingFang TC", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20.02px
  small:
    fontFamily: 'Circular, -apple-system, system-ui, Roboto, "Helvetica Neue", "PingFang TC", sans-serif'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
  button:
    fontFamily: 'Circular, -apple-system, system-ui, Roboto, "Helvetica Neue", "PingFang TC", sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 18px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
rounded:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 32px
  pill: 100px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.pill}"
    size: 48px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 16px
---

# Spring Ladder

> **速度一根軸、回彈一根軸；曲線和時長是同一組彈簧參數算出來的一對。**

拆解自 airbnb.com 首頁（地圖標記取自 `/s/Taipei/homes`），擷取 2026-11-12。
風格分類 `spring-eased` —— **第 2 份**。bundle 名 `spring-ladder`。

完整選站紀錄、原站實測、偏離：`bundles/spring-ladder/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `:root` 上 `--motion-springs-<速度>[-<回彈>]-easing: linear(…)` ＋ `-duration: 355.2631578947368ms`，5 速度 × 4 回彈缺 3 格＋3 條舊名＝20 條 | `--sl-ease-*`／`--sl-dur-*` 同名 20 對，**由腳本從 capture 逐字產生**，洞照留 | ① ⑫ |
| 停點是阻尼彈簧取樣：同一列 ζ 0.97→0.82→0.70→0.49，同一欄剛度 ω0 由 snappy 27 降到 gentle 7；時長 × ω0 在同一個 ζ 下幾乎是常數 | 同 | ② |
| 元件引用：151 處 transition 用 spring token，110 處時長也用成對 token、41 處寫死 | 全部成對 | ③ |
| 回彈 token 只出現在 transform／left／right／width／padding／margin／clip-path；opacity **0 處**（opacity 用 `--motion-linear-curve`）| 回彈只給幾何；opacity 用 `--sl-ease-linear` | ④ |
| 伸縮指示塊：`right .5s fast-bounce, left .6s slow-bounce 50ms`（`.dir-ltr`／`.dir-rtl` 各一組、往回走時兩條邊對調）| 搜尋膠囊的選取塊：`inset-inline-end`／`-start` 分走兩條曲線、後緣延遲 50ms，`data-dir="back"` 對調 | ⑤ |
| 地圖標記 `ProminentMarkerPill` 的 width：`slow-bounce` 762.28ms（**真瀏覽器實測**）| `.sl-marker__price` 的 inline-size | ⑥ |
| 開關 `[aria-checked="true"] > thumb`：`transform 700ms medium-bounce`，`opacity 175ms linear` | 圓鈕 translate `medium-bounce`（成對時長 574ms）、勾勾 opacity 175ms linear | ⑦ |
| 頁首 font-size／line-height／gap／padding-block 共用 `springs-fast` | `.sl-head[data-compact]` | ③ |
| 降級：`@media (prefers-reduced-motion: reduce), (update: slow), (update: none)` 下逐元件 `transition: none`（37 條）| 動作全包在 `no-preference` 裡；另寫 `(update: slow), (update: none)` 關掉 | ⑧ ⑨ |

⚠️ **為什麼要「階梯」而不是幾條挑過的曲線**：挑出來的曲線會隨需求長出第 8、第 9 條，而且沒人知道新的那條跟舊的什麼關係。兩根軸的格子讓新需求只能回答兩個問題 ——「多快？」「彈不彈？」—— 答案是格子的名字。

## 特徵 CSS（探針槽位）

```css
:root {
  --sl-dur-snappy: 293.85964912280724ms;
  --sl-ease-snappy: linear(0,0.19348263062893817,0.47953154589641966,0.6966762324338508,0.8336826641712872,0.9127942619853845,0.9561517605146069,0.9791092180678767,0.9909713367904046,0.9969895771178233,1);
  --sl-dur-standard: 583.7719298245607ms;
  --sl-ease-standard: linear(0,0.15794349142280711,0.4146686698630492,0.6303103850844771,0.7802275692100804,0.8751011408890221,0.9317564666924485,0.9642434451985746,0.9823049252758026,0.992097579596505,0.9972943925635941,1);
}
/* 按鈕：原站搜尋鈕 —— #DA1249 正圓 48px、白色放大鏡（computed rgb(218,18,73)、r 50px）；按壓 snappy 縮到 .95 */
.btn, [data-comp="button"] { background-color: #DA1249; color: #FFFFFF; border-radius: 100px; padding: 0 16px; min-height: 48px; font: 500 14px/18px Circular, -apple-system, system-ui, sans-serif; border: 0; }
/* 按壓：原站 `.atm_tr_idn7q2_jyciwb:active:enabled { transform: scale(0.95) }`（逐字）*/
.btn:active, [data-comp="button"]:active { transform: scale(0.95); }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: none; box-shadow: 0 0 0 2px #FFFFFF, 0 0 0 4px #222222; }
/* 卡片：白底、1px deco 描邊、--elevation-secondary 陰影 */
.card, [data-comp="card"] { background-color: #FFFFFF; color: #222222; border-radius: 12px; padding: 16px; border: 1px solid #DDDDDD; box-shadow: 0 6px 16px rgb(0 0 0 / .12); }
/* panel：搜尋膠囊 —— 1px deco 邊、elevation3 陰影、100px 圓角 */
.panel, [data-comp="panel"] { background-color: #FFFFFF; color: #222222; border: 1px solid #DDDDDD; border-radius: 100px; box-shadow: 0 0 0 1px rgb(0 0 0 / .02), 0 8px 24px rgb(0 0 0 / .1); padding: 0 8px; }
.link, [data-comp="link"] { color: #222222; text-decoration: underline; text-underline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .btn, [data-comp="button"] { transition: transform var(--sl-dur-snappy) var(--sl-ease-snappy); }
  .card, [data-comp="card"] { transition: box-shadow var(--sl-dur-standard) var(--sl-ease-standard); }
}
```

## 四條紅線

1. **曲線只能是 `--sl-ease-*`，而且時長與曲線成對**（`--sl-dur-X` 配 `--sl-ease-X`）—— 元件不准寫 `cubic-bezier(`、`linear(` 數字（⑪；植入 `handease` 紅 ⑪、`durmix` 紅 ③、`inlinejs` 紅 ③）
2. **回彈只給幾何**（位置、寬度、translate、scale）；opacity／color／background 用不回彈的（④；植入 `fadebounce`）
3. **不補原站沒有的格子** —— 補了就是我算的、不是原站的，而且會讓人以為「中速中彈」這格經過設計（⑫；植入 `fillhole`）
4. **雙閘門**：`prefers-reduced-motion: no-preference` 才有動作；`(update: slow)`／`(update: none)` 再關一次（⑧ ⑨；植入 `nomotiongate`／`noupdate`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `transition: translate var(--sl-dur-medium-bounce) var(--sl-ease-medium-bounce)` | `transition: translate 700ms var(--sl-ease-medium-bounce)`（原站有 41 處這樣寫 —— 時長換了，彈簧就不是那個彈簧）|
| 要「快一點、彈一點」⇒ 換格子：`fast-small-bounce` | 只改 `--sl-dur-*`，曲線不動 |
| 前緣／後緣兩條邊分走快慢兩條、後緣延遲 50ms | 整塊 `translate` 平移（看起來是滑過去，不是被拉過去）|
| 版面屬性（font-size、padding、gap）用無回彈那排 | 版面屬性用 bounce（一過衝，下面整頁跟著抖）|
| 時長保留原站的非整數毫秒 | 「整理」成 450ms（植入 `durround` 紅 ①）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 按鈕樣本 0、卡片樣本 0（rawButtonHints 7）| Claude 看 `viewport.png`：無 modal／cookie／遮罩；按鈕實際存在（粉紅正圓搜尋鈕、膠囊搜尋列）；首頁未登入路徑**沒有房源圖卡**，只有文字城市清單。atomic class（`atm_*`）讓抽樣器對不上 | 搜尋鈕用 `_sl-measure` 真瀏覽器量（48×48、`rgb(218,18,73)`、r 50px）|
| accent `#DA1249` | 屬實：搜尋鈕 computed 底色，`--palette-bg-tertiary-core`；品牌 `--palette-rausch #FF385C` 白字只有 3.52 | 有字的粉紅用 `#DA1249`（5.04）；`#FF385C` 只給圖示 |
| 間距信心 0.55 | atomic CSS 樣本 12 個 | 用 4 的倍數；只取元件實測值（膠囊 66 高、鈕 48）|
| 30 組 keyframes（kf-*）| 原站 keyframes 名都是雜湊；其中 1 組 `animation-timing-function` 也用彈簧 linear()，但本分類收的是 transition | 不收 |
| canvas 4 | 首頁分類圖示（72×72 canvas，在搜尋表單裡）| 不屬於設計系統 |
| 雙主題 | `theme-modes.json` dualTheme false；CSS 有 `data-color-scheme="dark"` 選擇器但首頁沒切 | 只做亮色，不捏造暗色 |
| 字型 Airbnb Cereal VF | 自有字型 | `.no-webfonts`，用原站堆疊後段 |
