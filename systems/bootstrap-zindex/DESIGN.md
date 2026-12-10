---
version: alpha
name: Seam Rank
themeReinterpretation: false
description: '疊層序是兩段有名字的階梯：元件內的個位數決定「相鄰元件共用的那條框線歸誰」，1000 起的一段決定「誰浮在誰上面」，中間的空檔保證兩段永遠不打架。拆解自 Bootstrap v6 文件站（getbootstrap.com/docs/6.0/forms/input-group/，MIT），擷取 2026-11-13，強制淺色（CAPTURE_SCHEME=light），風格分類 stacking-ordered 第 1 份（新分類）。選站：_gap-2026-11-13.sh 新開 CB～CL 十一組，z-index: var( bundle=2／capture=366（8 站以上）；_zlayer-live-2026-11-13.mjs 真瀏覽器 34 站，層級 token 表存在的 13 站裡真的在頁面上吃 token 的只有少數（patternfly USE 5、linear 3、mantine 7、bootstrap 10～11），其中只有 Bootstrap v6 的文件（layout/z-index 頁）明寫兩段：$zindex-levels menu 1000／sticky 1010／fixed 1020／drawer 1030／dialog 1040／popover 1050／tooltip 1060／toast 1070，以及「input group 與 button group 用 1、2、3 讓 hover／focus／active 那顆的邊框蓋過相鄰」。原站實測（_ss-orig-2026-11-13.mjs）：input-group 按鈕平時 z 2、輸入框 focus 後 z 5，ring 右段在按鈕左框那 1px 上是 ring 色；注入 z-index:auto 反事實後同一點變回按鈕框色；btn-group hover 1／active 2／focus 3、margin-inline-start −1px。主張 14 條（_sr-claims），負向控制 16/16（_sr-negctl，code_freeze_guard 包著跑）。'
colors:
  primary: "#006AC9"
  secondary: "#F1F2F3"
  tertiary: "#0087FE"
  neutral: "#5D666E"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F6F7F8"
  surfaceSunken: "#E2E5E7"
  selected: "#C9EAFF"
  text: "#171A1D"
  ink: "#171A1D"
  heading: "#171A1D"
  muted: "#5D666E"
  border: "#C6CBCF"
  borderStrong: "#ABB2B8"
  focus: "#6FC8FF"
  action: "#006AC9"
  onAction: "#FFFFFF"
  success: "#008C45"
  danger: "#B61E35"
typography:
  h1:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif'
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38.4px
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  small:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
  button:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", "Noto Sans", "Liberation Sans", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
rounded:
  none: 0px
  sm: 6px
  md: 8px
  lg: 12px
  pill: 800px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.md}"
    padding: 6px 12px
    size: 38px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 6px 12px
    size: 38px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 4px
---

# Seam Rank

> **疊層序是兩段有名字的階梯：元件內的個位數決定「共用的那條框線歸誰」，1000 起的一段決定「誰浮在誰上面」。**

拆解自 Bootstrap v6 文件站（getbootstrap.com/docs/6.0，MIT），擷取 2026-11-13。
風格分類 `stacking-ordered` —— **第 1 份（新分類）**。bundle 名 `seam-rank`。

完整選站紀錄、原站實測、偏離：`bundles/seam-rank/README.md`。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `scss/_config.scss $zindex-levels`：menu 1000、sticky 1010、fixed 1020、drawer 1030、dialog 1040、popover 1050、tooltip 1060、toast 1070；`:root --bs-z-*` | `--sr-z-menu`…`--sr-z-toast` 同值 | ① |
| 元件別名 `--bs-menu-zindex: var(--bs-z-menu)` 等（元件可覆寫、預設指回全域）| 不設別名，元件直接吃全域 token（偏離 #3）| ① |
| `.input-group > .input-group-btn { z-index: 2 }`、`.is-valid:not(:focus) 3`、`.is-invalid:not(:focus) 4`、`:focus 5` | `--sr-z-selected/valid/invalid/focus` 2／3／4／5 | ③ ④ ⑦ ⑧ |
| `.btn-group > [class*=btn-]:hover 1`、`:active/.active/:checked 2`、`:focus 3` | hover 1／pressed 2／focus-visible **5**（偏離 #2）| ⑥ |
| `.page-link:hover 2`、`:focus-visible/.active 3` | hover 2／current＋focus 5 | ⑦ |
| 相鄰元件 `margin-inline-start: calc(-1 * var(--bs-border-width))` | 同 | ⑤ |
| 元件容器 `.input-group`／`.btn-group` 只有 `position: relative`，**沒有 isolation**（實測 iso=0）| 同；並量所有容器都沒開堆疊脈絡 | ⑩ |
| `.form-control` focus：`outline: 3px solid primary-focus-ring; outline-offset: -1px` | 同 | ④ |

⚠️ **為什麼是「兩段」而不是一張大表**：段一只在元件裡比大小（共用框線歸誰），段二只在頁面上比大小（誰浮在上面）。中間 6～999 的空檔讓元件內的任何狀態都不可能蓋過任何浮層 —— 所以元件**不需要** `isolation` 來保護浮層；反過來，開了 isolation 的元件會把自己的浮層關在裡面（⑨ 植入 `ddisolate` 紅）。

## 特徵 CSS（探針槽位）

```css
:root {
  --sr-z-hover: 1; --sr-z-selected: 2; --sr-z-valid: 3; --sr-z-invalid: 4; --sr-z-focus: 5;
  --sr-z-menu: 1000; --sr-z-sticky: 1010; --sr-z-fixed: 1020; --sr-z-drawer: 1030;
  --sr-z-dialog: 1040; --sr-z-popover: 1050; --sr-z-tooltip: 1060; --sr-z-toast: 1070;
}
/* 🔴 識別度：相鄰元件共用框線，狀態越重要 z 越高 */
.sr-ig { display: flex; position: relative; }
.sr-ig > :not(:first-child) { margin-inline-start: -1px; }
.sr-ig > .sr-btn { z-index: var(--sr-z-selected); }
.sr-ig > .sr-control:focus { z-index: var(--sr-z-focus); }
/* 按鈕：Bootstrap btn-solid（底改用 primary-fg，見偏離 #1）；6/12 內距、38 高、8 圓角 */
.btn, [data-comp="button"] { position: relative; background-color: #006AC9; color: #FFFFFF; border: 1px solid #006AC9; border-radius: 8px; padding: 6px 12px; min-height: 38px; font: 400 16px/24px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
.btn:hover, [data-comp="button"]:hover { z-index: var(--sr-z-hover); background-color: #0060CA; }
.btn:focus-visible, [data-comp="button"]:focus-visible { z-index: var(--sr-z-focus); outline: 3px solid #6FC8FF; outline-offset: 1px; }
/* 輸入框：原站 .form-control —— 1px gray-200 框、內凹陰影 --bs-box-shadow-inset */
.input, [data-comp="input"] { position: relative; background-color: #FFFFFF; color: #171A1D; border: 1px solid #C6CBCF; border-radius: 8px; padding: 6px 12px; min-height: 38px; box-shadow: inset 0 1px 2px rgb(0 0 0 / .08); }
.input:focus-visible, [data-comp="input"]:focus-visible { z-index: var(--sr-z-focus); outline: 3px solid #6FC8FF; outline-offset: -1px; }
/* 卡片槽位＝選單（段二浮層）*/
.card, [data-comp="card"] { position: relative; z-index: var(--sr-z-menu); background-color: #FFFFFF; color: #171A1D; border: 1px solid #C6CBCF; border-radius: 8px; padding: 4px; box-shadow: 0 .375rem 1rem -.1875rem rgb(0 0 0 / .06), 0 .75rem 2rem -.375rem rgb(0 0 0 / .07); }
.link, [data-comp="link"] { color: #006AC9; text-decoration: underline; text-underline-offset: 2px; }
@media (prefers-reduced-motion: no-preference) {
  .btn, [data-comp="button"], .input, [data-comp="input"] { transition: color .15s ease-in-out, background-color .15s ease-in-out, border-color .15s ease-in-out; }
}
```

## 四條紅線

1. **元件 CSS 不准寫 z-index 數字** —— 一律 `var(--sr-z-*)`（②；植入 `literal` 紅）
2. **段一只排「共用框線歸誰」，順序固定：rest < hover < selected < valid < invalid < focus**（③④⑥⑧；植入 `focustie`／`bgorder`／`invalidlow`）
3. **元件容器不准開堆疊脈絡**（isolation、z-index、opacity < 1、transform、filter、contain: paint）—— 開了浮層就被關進去（⑨⑩；植入 `ddisolate`／`igisolate`）
4. **吃段一 token 的元素一定要 `position` 非 static** —— static 下 z-index 無效而且不報錯（⑪；植入 `staticpos`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `.my-chip:focus-visible { z-index: var(--sr-z-focus) }` | `.my-chip:focus-visible { z-index: 10 }`（數字一出現，下一個人就會寫 11）|
| 新浮層找段二裡最接近的階（`--sr-z-popover`）| 新增 `--sr-z-my-popup: 1055`（階梯會被插爛）|
| 相鄰元件 `margin-inline-start: -1px` 共用一條線 | 各自一條框，中間變 2px（⑤ 植入 `nooverlap`）|
| 元件容器只用 `position: relative` | 為了「保險」給 `.sr-ig { isolation: isolate }` |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 第一輪 capture 是深色 | 本機 OS 深色、`<html data-bs-theme="dark">`、viewport 最大桶 `#080A0C` | `CAPTURE_SCHEME=light` 重抓＋四支 probe 重跑＋extract 重跑；最大桶 `#FFFFFF` |
| 字型 `Geist Mono`／`Geist` | 文件站自己疊的（`.bd-*`），框架 `--bs-body-font-family` 是系統堆疊 | 照框架；`.no-webfonts` |
| accent `#7740FF` | 文件站紫（`--bd-violet`，Bootstrap 品牌色，只用在文件外框）| 不收；本份主色是框架的 `--bs-primary` |
| `#13924C`／`#169D96`／`#BE273A`／`#D2580A` | 文件範例的語意色文字（success／info／danger／warning 示範）| 只收 success／danger 兩個（驗證狀態要用）|
| 按鈕對比 1 個低於 AA | `.btn-solid.theme-primary` 白字壓 `oklch(.6 .24 240)` ＝ 3.56 | **偏離 #1**：實心鈕底改用原站 `--bs-primary-fg`（5.38，本份實測 9.29）|
| 10 組 keyframes | carousel、placeholder、spinner、otp 光標、shake/pop —— 屬於各自元件 | 不收：本份不做那些元件 |
| 間距信心 0.69 | 文件頁雜訊；框架尺寸全是 rem 具名（`--bs-btn-input-*`）| 照收具名值 |
| 第三方 | `#carbonads`（capture 已排除）| 不收 |
| 雙主題 | `theme-modes.json` dualTheme false（框架有 light-dark()，但抓的是淺色）| 只做淺色 |
