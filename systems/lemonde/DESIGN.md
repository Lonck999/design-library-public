---
version: alpha
name: Understudy
themeReinterpretation: false
description: '網頁字型還沒到的那一秒，版面不該跳。替身（understudy）不是「堆疊裡的下一支系統字」，而是另外宣告一個 @font-face：src 只寫 local(Georgia)／local(Arial)，再用 size-adjust、ascent-override、descent-override、line-gap-override 四個描述子把系統字的平均字寬與行盒改成跟正式字型一樣——於是字型下載期間排出來的版面，跟下載完之後佔一樣的空間。它取代的是兩種舊做法：JS 監聽 document.fonts.ready 再加 class（fontfaceobserver 型，跳照樣跳只是延後）與 font-display: optional（不跳，但慢網路的人永遠看不到品牌字型）。拆解自 lemonde.fr 首頁（擷取 2026-10-22），metric-matched-fallback 新分類第 1 份（1/2）。原站 28 個替身 FontFace（document.fonts 計數；styles.css 去重後是 14 條相異宣告、13 個 family，同一批被兩支 stylesheet 各載一次）、每個字重一組獨立數字（The Antiqua B 七個 family 八條、Marr Sans 與 Condensed 六條），堆疊一律「正式 → 替身 → 系統字」（--font-antiqua-b-bold: "The Antiqua B Bold","The Antiqua B Bold Fallback","Georgia","Times Roman",serif），全站 161 處引用。原站線上 CDP 實測 node scripts/_lm-origin-2026-10-22.mjs 23/23：首頁 24 個標題與導言把正式字型從堆疊拿掉，只剩替身總高 2072→2102（跳 30px），連替身都拿掉 2072→2249（跳 177px）；四組代表堆疊的 line-height:normal 行盒高替身與正式差 0～1px、裸系統字差 2～3px。⚠ 單行寬「只記錄不斷言」：Marr Sans 400 那組替身的整句寬反而比裸 Arial 遠（11.36 vs 7.33），追查後小寫與數字替身較近、含空格的整句與大寫較遠——size-adjust 是平均字寬的單一係數，不可能每種字串都對齊；版面會不會跳看的是折行後的段高（替身差 6 vs 裸 Arial 差 12），所以斷言放在段高。🔴 原站字型（The Antiqua B、Marr Sans）是 Le Monde 委製的商用字型不可內嵌，本份換成兩支 OFL-1.1：Libertinus Serif 與 Source Sans 3；而換了正式字型，原站那四個百分比就全部不能用（那是 Antiqua 對 Georgia 的比），所以本份的數字由 scripts/_us-metrics-2026-10-22.py 從字型檔直接算（法文字頻加權平均字寬比 ＋ hhea 度量 ÷ size-adjust），不是挑的也不是抄的。bundle 實測 node scripts/_us-claims-2026-10-22.mjs 33/33：四個字重的段高差全部 0、行盒高差全部 0；例頁 390／768／1280 三寬加總，只剩替身 0px、沒替身 149px。負向控制 bash scripts/_us-negctl-2026-10-22.sh 5/5，其中第③條逼出一條新主張：把 Serif 600 換成 400 的那組數字，段高差 58px 仍「比沒替身（99）近」——「比沒有好」不是本份的主張，所以加了 ②b「段高差 ≤ 一行」。'
colors:
  # 淺色那套（capture 時原站是淺色：data-color-mode 未設、:root 值）；深色見 bundles/understudy/tokens/colors.css
  primary: "#2A303C"
  secondary: "#FFC700"
  tertiary: "#016ED3"
  neutral: "#565E70"
  background: "#FFFFFF"
  text: "#2A303C"
  ink: "#2A303C"
  muted: "#565E70"
  surface: "#F5F6F8"
  surfaceDark: "#181A1E"
  infoSurface: "#E9F3FB"
  border: "#BDC1C8"
  onSecondary: "#140F00"
  focus: "#016ED3"
  live: "#C72929"
  carouselButton: "#2E2E2E"
typography:
  # 原站堆疊逐字（正式 → 替身 → 系統字）。bundle 換成 OFL 字型，但堆疊的「形狀」相同。
  # 🔴 行高一律是原站的固定長度（21px／22px），不是比值 —— 行高固定時版面跳不跳只看折行數。
  h2:
    fontFamily: '"The Antiqua B Bold", "The Antiqua B Bold Fallback", Georgia, "Times Roman", serif'
    fontSize: 18px
    fontWeight: 700
    lineHeight: 21px
  h3:
    fontFamily: '"The Antiqua B Bold", "The Antiqua B Bold Fallback", Georgia, "Times Roman", serif'
    fontSize: 18px
    fontWeight: 700
    lineHeight: 21px
  h4:
    fontFamily: '"Marr Sans Condensed Semibold", "Marr Sans Condensed Semibold Fallback", "Roboto Condensed", sans-serif'
    fontSize: 17px
    fontWeight: 700
    lineHeight: 22px
    letterSpacing: 0.2px
  p:
    fontFamily: '"Marr Sans", "Marr Sans Fallback", Roboto, sans-serif'
    fontSize: 15px
    fontWeight: 400
    lineHeight: 21px
  a:
    fontFamily: '"Marr Sans", "Marr Sans Fallback", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 16px
  li:
    fontFamily: '"Marr Sans", "Marr Sans Fallback", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 16px
  body:
    fontFamily: '"Marr Sans", "Marr Sans Fallback", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 16px
spacing:
  # 原站 --space1…--space6（html 62.5% 下 .4rem…2.4rem）＝ 4px 一階
  base: 4px
  s1: 4px
  s2: 8px
  s3: 12px
  s4: 16px
  s5: 20px
  s6: 24px
  card-bottom: 40px
rounded:
  # 原站 --br-s .3rem / --br-m .6rem / --br-l .9rem；輪播箭頭 pill
  none: 0px
  s: 3px
  m: 6px
  l: 9px
  full: 9999px
components:
  button-subscribe:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.s}"
    padding: 8px 16px
  card-info:
    backgroundColor: "{colors.infoSurface}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 16px
---

> **網頁字型還沒到的那一秒，版面不該跳。**
> 替身不是「下一支系統字」，是被改成跟正式字型一樣大、一樣高的系統字。

拆解自 [lemonde.fr](https://api.example.com/)，擷取 2026-10-22。
風格分類 `metric-matched-fallback` —— **新分類第 1 份（1/2）**。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/understudy/README.md`。

## 機制（原站逐字）

```css
/* 正式字型：照常下載，font-display: swap */
@font-face { font-display: swap; font-family: "The Antiqua B Bold"; font-weight: 700;
  src: url("/bucket/…/TheAntiquaB-LeMonde.woff2") format("woff2-variations"); }

/* 替身：只准 local()，四個描述子把 Georgia 改成 Antiqua 的大小 */
@font-face { font-family: The Antiqua B Bold Fallback; src: local(Georgia), local("Georgia");
  size-adjust: 104%; ascent-override: 94%; descent-override: 21%; line-gap-override: 9%; }

/* 堆疊：替身緊接在正式字型後面 */
:root { --font-antiqua-b-bold: "The Antiqua B Bold","The Antiqua B Bold Fallback","Georgia","Times Roman",serif; }
```

| 原站實測（`_lm-origin`） | 正式 | 替身 | 裸系統字 |
|---|---|---|---|
| Antiqua B Bold 26px 段高（300px 寬） | 330 | **330** | 360 |
| Marr Sans Medium 16px 段高 | 120 | **120** | 108 |
| 首頁 24 元素總高 | 2072 | 2102（+30） | 2249（**+177**） |

## 特徵 CSS（bundle 版，數字由 `_us-metrics-2026-10-22.py` 算出）

```css
@font-face { font-family: "Understudy Serif Fallback"; font-weight: 600;
  src: local("Georgia Bold"), local("Georgia-Bold");
  size-adjust: 82.19%; ascent-override: 108.77%; descent-override: 29.93%; line-gap-override: 0%; }
@font-face { font-family: "Understudy Sans Fallback"; font-weight: 400;
  src: local("Arial"), local("ArialMT");
  size-adjust: 94.04%; ascent-override: 106.34%; descent-override: 34.67%; line-gap-override: 0%; }

/* 探針槽位：訂閱鈕（原站 .ds-btn--yellow.ds-btn--primary）*/
.us-btn--subscribe, .btn, [data-comp="button"] {
  background: var(--us-sub-bg, #ffc700); color: var(--us-sub-ink, #140f00);
  border: 0; border-radius: 3px; padding: 8px 16px; transition: background-color .15s ease-in-out; }
.us-btn--subscribe:hover, .btn:hover, [data-comp="button"]:hover { background: var(--us-sub-bg-hover, #eab002); }
/* 探針槽位：資訊卡（原站卡片底 #E9F3FB、9px）*/
.us-card--info, .card, [data-comp="card"] { background: var(--us-info-bg, #e9f3fb); border-radius: 9px; padding: 16px; }
/* 探針槽位：新聞卡（原站卡片實測 border 1px solid rgb(232,234,238)、padding 24px 0 40px —— 只有上框線）*/
.us-card, .panel, [data-comp="panel"] { border-top: 1px solid var(--us-line-soft, #e8eaee); padding: 24px 0 40px; }
/* 焦點：原站 outline .2rem solid blue-bg-cta、offset 往內 */
:focus-visible { outline: 2px solid var(--us-focus, #016ed3); outline-offset: -2px; }
```

## 兩條紅線

1. **替身的 `src` 只准 `local()`** —— 寫 `url()` 就變成另一支要等的字
2. **每個字重一組數字** —— 粗體比常規寬，共用一組會在標題對不上（負向控制③：段高差 58px）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 從字型檔算四個數字（`_us-metrics`），換字型就重算 | 拿別的站的百分比來用（那是別支字型對別支系統字的比）|
| 堆疊寫「正式 → 替身 → 系統字」 | 堆疊只寫「正式 → 系統字」（`auditStacks()` 會抓）|
| 行高寫固定長度 | 用 `document.fonts.ready.then()` 加 class 等字型 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| draft warnings | 空陣列 | — |
| extract 特徵「7 組 keyframes／stroke-dashoffset」 | 全是 `ds-loader-*`、`short-video-*` 載入轉圈與影片播放器 | 不是本份識別度，不收（G-90） |
| extract 特徵「存在 pill 元件」 | 22 處，實測是輪播前後箭頭（#2E2E2E 底） | 收成 `rounded.full`，不做成按鈕主樣式 |
| theme-modes `changedVars: []` | 🔴 KNOWN-ISSUES 2026-10-14 OPEN **再發**（第三站） | 深色值全部從 CSS 直接讀（`_lm-theme-vars`）|
| page-patterns 內頁 `Client Challenge` | `/recherche`、`/mobilisations-sociales` 被 bot 擋頁 | 只採首頁與 `/en`，擋頁不當成版面資料 |
| interactive 2 筆 | 第 2 筆的 `backgroundImage` 是 googlesyndication 廣告 | 依 G-4 不寫入 |
