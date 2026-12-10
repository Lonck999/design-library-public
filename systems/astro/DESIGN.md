---
version: alpha
name: Body Double
themeReinterpretation: false
description: '替身只改「跟正式字型不一樣」的那幾項。astro.build 首頁三支正式字型各配一個 local() 替身，但三個替身寫的描述子數量不同：inter-fallback（Arial）四個全寫、obviously-fallback（Verdana）只寫 size-adjust 112% 與 line-gap-override 19%、md-io-fallback（Courier New）只寫 line-gap-override 7%——等寬對等寬，兩支字的 advance 都是 0.6em，size-adjust 寫了也是 100%。本份把這個寫法變成規則：描述子跟「系統字自己的度量」比，差不到 0.5 個百分點就不寫；比的不是 0，因為描述子沒寫時瀏覽器用的是系統字自己的 hhea（所以 Arial 的 lineGap 3.27% 要寫 line-gap-override: 0% 才壓得掉）。metric-matched-fallback 第 2 份（2/2），補第 1 份 understudy（lemonde.fr，報紙、每個字重四項全寫）沒碰到的三件事：產品站、等寬字的替身、同一支可變字型兩個寬度要兩組替身。原站實測 node scripts/_as-origin-2026-10-23.mjs 14/14：全頁 285 個文字元素 line-height: normal 是 0 個；三寬（390／768／1440）整頁 scrollHeight 拿掉正式字型只剩替身跳 0px、連替身都拿掉跳 33px（全部在 390 寬）。⚠ 原站的 obviously-fallback 不完美：line-height: normal 下行盒 57 vs 正式 44（line-gap 19% 加太多）、300px 寬段高差 172——被原站「行高一律寫明」吸收掉了，所以首頁看不出來。原站字型 Obviously（OH no Type）與 MD IO（Mass-Driver）是商用字型不可內嵌，本份換成 OFL-1.1 的 Mona Sans（可變 wdth 75–125，展示字用 125、內文用 100）與 IBM Plex Mono；換了字型原站數字全部失效，本份的數字由 scripts/_bd-metrics-2026-10-23.py 從字型檔算（英文字頻加權平均字寬比 ＋ hhea ÷ size-adjust，可變字型用 instancer 釘在實際字級的 opsz），並由同一支腳本判定哪幾項可省：Display 省 line-gap、Mono 省 size-adjust 與 line-gap、Sans 四項全寫。bundle 實測 node scripts/_bd-claims-2026-10-23.mjs 43/43：四組 normal 行盒高差全部 0（含 48／96px）、例頁三寬只剩替身跳 0px、沒替身跳 73px；負向控制 bash scripts/_bd-negctl-2026-10-23.sh 6/6，其中第②條逼出一條新主張：拿掉 Sans 的 line-gap-override: 0%，16px 行盒只差 1px、被 ≤1px 門檻吃掉，只有宣告層的斷言紅——加了 ③c 在 48／96px 要求 0 差。'
colors:
  # 原站只有深色（theme-modes dualTheme:false；html.dark ＋ bg-astro-dark-900）
  primary: "#3245FF"
  secondary: "#AD29EA"
  tertiary: "#4AF2C8"
  neutral: "#858B98"
  background: "#060913"
  text: "#F2F6FA"
  ink: "#F2F6FA"
  muted: "#BFC1C9"
  surface: "#0C0F19"
  surfaceSunk: "#17191E"
  border: "#545864"
  onPrimary: "#FFFFFF"
  focus: "#00DAEF"
typography:
  # 原站堆疊逐字（正式 → 替身 → 系統字）。bundle 換成 OFL 字型，堆疊形狀相同。
  # 🔴 原站全頁 line-height: normal 0 處 —— 行高一律寫明。
  h1:
    fontFamily: 'Obviously, obviously-fallback, system-ui, sans-serif'
    fontSize: 48px
    fontWeight: 700
    lineHeight: 52.8px
  h2:
    fontFamily: 'Obviously, obviously-fallback, system-ui, sans-serif'
    fontSize: 36px
    fontWeight: 300
    lineHeight: 40px
  p:
    fontFamily: 'Inter, inter-fallback, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 300
    lineHeight: 24px
  body:
    fontFamily: 'Inter, inter-fallback, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 300
    lineHeight: 24px
  code:
    fontFamily: 'MDIO, md-io-fallback, monospace'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
spacing:
  # 原站 Tailwind 4px 一階（extract 間距基數 4，信心 0.96）
  base: 4px
  s1: 4px
  s2: 8px
  s3: 12px
  s4: 16px
  s6: 24px
  s8: 32px
  s12: 48px
  s16: 64px
rounded:
  # 下拉面板實測 12px；卡片 rounded-2xl 16px；按鈕一律 pill
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  full: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 0 24px
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 0 24px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
---

> **替身只改「跟正式字型不一樣」的那幾項。**
> 等寬對等寬，字寬本來就一樣 —— size-adjust 寫了也是 100%。

拆解自 [astro.build](https://api.example.com/)，擷取 2026-10-23。
風格分類 `metric-matched-fallback` —— **第 2 份（2/2）**，第 1 份是 `understudy`（lemonde.fr）。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/body-double/README.md`。

## 機制（原站逐字）

```css
@font-face { font-family: inter-fallback; src: local(Arial);
  ascent-override: 90.2%; descent-override: 22.48%; line-gap-override: 0%; size-adjust: 107.4%; }
@font-face { font-family: obviously-fallback; src: local(Verdana);
  size-adjust: 112%; line-gap-override: 19%; }
@font-face { font-family: md-io-fallback; src: local(Courier New);
  line-gap-override: 7%; }

.font-sans    { font-family: Inter, inter-fallback, system-ui, sans-serif; }
.font-heading { font-family: Obviously, obviously-fallback, system-ui, sans-serif; }
.font-mono    { font-family: MDIO, md-io-fallback, monospace; }
```

| 原站實測（`_as-origin`，300px 寬）| 正式 | 替身 | 裸系統字 |
|---|---|---|---|
| Inter 300 16px：normal 行盒 | 20 | **19** | 18 |
| Obviously 36px：normal 行盒 | 44 | 🔴 57 | 44 |
| MD IO 14px：normal 行盒 | 17 | **17** | 16 |
| MD IO 14px：單行寬 | 848.41 | 848.55 | 848.55（替身＝裸字：size-adjust 沒寫）|
| 整頁 scrollHeight 三寬加總跳動 | — | **0** | 33 |

## 特徵 CSS（bundle 版，數字由 `_bd-metrics-2026-10-23.py` 算出）

```css
@font-face { font-family: "Body Double Display Fallback"; font-weight: 700;
  src: local("Verdana Bold"), local("Verdana-Bold");
  size-adjust: 93.5%; ascent-override: 116.57%; descent-override: 34.22%; }     /* 省 line-gap */
@font-face { font-family: "Body Double Sans Fallback"; font-weight: 400;
  src: local("Arial"), local("ArialMT");
  size-adjust: 101.85%; ascent-override: 107.02%; descent-override: 31.42%; line-gap-override: 0%; }
@font-face { font-family: "Body Double Mono Fallback"; font-weight: 400;
  src: local("Courier New"), local("CourierNewPSMT");
  ascent-override: 102.52%; descent-override: 27.5%; }                            /* 省 size-adjust、line-gap */

:root {
  --bd-font-display: "Body Double Sans", "Body Double Display Fallback", Verdana, system-ui, sans-serif;
  --bd-font-sans:    "Body Double Sans", "Body Double Sans Fallback", Arial, system-ui, sans-serif;
  --bd-font-mono:    "Body Double Mono", "Body Double Mono Fallback", "Courier New", monospace;
}
h1, h2, h3 { font-family: var(--bd-font-display); font-stretch: 125%; font-weight: 700; }

/* 探針槽位 */
.bd-btn, .btn, [data-comp="button"] { border: 1px solid #f2f6fa; border-radius: 9999px; height: 3.5rem;
  padding: 0 1.5rem; letter-spacing: .025em; background: transparent; color: #fff; }
.bd-btn--primary { border-color: transparent; background-image: linear-gradient(83.21deg, #3245ff 0%, #b845ed 100%); }
.bd-card, .card, [data-comp="card"] { background: #0c0f19; border: 1px solid rgba(133, 139, 152, .2); border-radius: 16px; padding: 24px; }
:focus-visible { outline: 2px solid var(--bd-focus, #00daef); outline-offset: 2px; }
/* 原站 .shadow-lg（下拉面板 Resources／Community）：6 層 #18181b 由淡到濃。探針槽位 panel ＝ 它本來的角色 */
.bd-menu, .panel, [data-comp="panel"] { background: #0d0f14; border: 1px solid rgba(133, 139, 152, .1); border-radius: 12px;
  box-shadow: 0 25px 7px #18181b03, 0 16px 6px #18181b0a, 0 9px 5px #18181b26, 0 4px 4px #18181b42, 0 1px 2px #18181b4a, 0 0 0 #18181b4d; }
/* 原站 [data-copy-button] .hover:scale-110 .active:scale-100；.skip-link translateY(-200%) → focus 0 */
.bd-cmd__copy:hover { transform: scale(1.1); }
.bd-cmd__copy:active { transform: scale(1); }
.bd-skip { transform: translateY(-200%); }
.bd-skip:focus { transform: translateY(0); }
```

## 三條紅線

1. **省略要比「系統字自己的值」，不是比 0** —— Arial 的 lineGap 3.27%，`line-gap-override: 0%` 不寫就壓不掉（負向控制②：48px 行盒 +2、96px +3）
2. **同一個正式字型兩個寬度 ＝ 兩條堆疊** —— 只寫 `font-stretch: 125%` 不換替身，字型到之前用的是內文那組（`auditStretch()` 會抓）
3. **替身的 `src` 只准 `local()`；不准用 JS 等字型**（`assertNoFontLoadingHacks()` 會 throw）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 跑 `_bd-metrics` 算數字並讓它判哪幾項可省 | 「四項都寫比較保險」—— Mono 抄 Sans 的 size-adjust 會讓本來對齊的寬度偏掉 2%（負向控制③）|
| 可變字型釘在實際字級的 opsz 再量 | 釘在軸預設值（Mona Sans opsz 0 vs 16px 實際 16：內文字寬差 2.1%）|
| 行高寫明 | 依賴 `line-height: normal`（原站 obviously-fallback 在 normal 下差 13px）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| draft warning「4 個按鈕文字對比低於 AA」 | 🔴 初版寫「4 個都是 logo 圓點」**沒查就寫，錯了一半**。實查：React／Vue 兩個是框架 logo 圓點（`textColor`＝底色、內容是 SVG）；**Get Started／Trending 兩個是 `color: transparent` 的漸層字**（`bg-clip-text bg-blue-purple-gradient`，extract 量不到 clip 出來的字色）| 漸層字收成 `.bd-btn--light`；算漸層兩端對比：紫端 `#b845ed` 對白 4.11 不到 AA ⇒ 換 `#ad29ea`（4.90）|
| 主按鈕有兩種 | `.primary`（白底漸層字）首頁 2 處、`.button-primary`（漸層底白字）1 處 | 兩種都做：`.bd-btn--light`、`.bd-btn--primary` |
| extract「hover 有位移」 | 🔴 初版寫成「框架 logo 跑馬燈」**沒查就寫**；實查是指令列複製鈕 `[data-copy-button]` 的 `hover:scale-110 active:scale-100`（2 處）＋ `.skip-link` 的 `translateY(-200%)→0` | 兩者都收（`.bd-cmd__copy`、`.bd-skip`），reduced-motion 時關掉縮放 |
| extract「float／marquee 動畫」「IntersectionObserver」 | 首頁框架 logo 跑馬燈與捲動進場 | 不是本份識別度，不收（G-90）|
| theme-modes `dualTheme:false` | 原站真的只有深色（無 prefers-color-scheme、無切換屬性）| 本份只做一套 |
| interactive 下拉面板 | `#0D0F14` 底、`rgba(133,139,152,.1)` 框、12px、5 層陰影 | 收圓角 12px 為 `rounded.m` |
| extract 字體報 `ui-sans-serif, system-ui…` | 全頁 177／285 個文字元素第一順位是 Tailwind 預設 `ui-sans-serif`（導覽、頁尾）—— 原站只有標題、內文段落、程式碼用自己的字 | 本份只拆有替身的三條堆疊 |
