---
version: alpha
name: Device Rule
themeReinterpretation: false
description: '線寬的單位是裝置像素：一個 token（--dr-hairline）在 1 倍螢幕是 1px、2 倍 .5px、3 倍 1/3px —— 任何螢幕上都剛好點亮一排實體像素；另一種線重 --dr-rule 固定 1 CSS px（DPR 越高越粗），只給頁首與區塊分界。原站 linear.app：:root --border-hairline 1px，@media (min-device-pixel-ratio:2) or (min-resolution:192dpi) 改 .5px，var() 被引用 92 次；DPR2 下 398 條可見邊框 294 條是 1 裝置像素、104 條是 2。🔴 Chrome 157 實測 border-width 本來就會進位到整數裝置像素（字面 .5px 在 DPR1 也是 1px），token 真正保護的是 inset／padding／box-shadow 這些不進位的用法：內層面板 ::before inset、漸層環 padding、頭像 box-shadow 環。本份多加 3dppx 一階（原站在 3 倍螢幕 inset .5px ＝ 1.5 裝置像素，框線內側會露出一排頁底）。線色全半透明（白／黑 5～15%）；控制項外框另給 ≥3:1 的實色；焦點永遠 2px 不用髮絲線；forced-colors 下髮絲線回到 1px。拆解自 linear.app，擷取 2026-11-17（原站預設深色，capture 為深色；淺色走 [data-theme="light"]），風格分類 device-hairline 第 1 份。'
colors:
  primary: "#E5E5E6"
  secondary: "#7170FF"
  tertiary: "#5E6AD2"
  neutral: "#8A8F98"
  background: "#08090A"
  surface: "#0F1011"
  surfaceAlt: "#161718"
  text: "#F7F8F8"
  ink: "#F7F8F8"
  heading: "#F7F8F8"
  muted: "#8A8F98"
  line: "#FFFFFF14"
  focus: "#7170FF"
  action: "#E5E5E6"
  onAction: "#08090A"
  accent: "#7170FF"
typography:
  h1:
    fontFamily: '"Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 64px
    fontWeight: 510
    lineHeight: 64px
    letterSpacing: -1.408px
  h2:
    fontFamily: '"Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 48px
    fontWeight: 510
    lineHeight: 48px
    letterSpacing: -1.056px
  h3:
    fontFamily: '"Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 20px
    fontWeight: 590
    lineHeight: 26.6px
    letterSpacing: -0.24px
  body:
    fontFamily: '"Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: '"Inter Variable", "SF Pro Display", -apple-system, system-ui, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 510
    lineHeight: 24px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
rounded:
  none: 0px
  xs: 2px
  sm: 4px
  md: 6px
  lg: 9px
  xl: 12px
  pill: 9999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.pill}"
    padding: 0px 20px 0px 20px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 12px 16px 16px 16px
---

# Device Rule

> **線寬的單位是裝置像素：`--dr-hairline` 在 1 倍螢幕是 1px、2 倍 .5px、3 倍 1/3px —— 任何螢幕上都剛好點亮一排實體像素。**

拆解自 linear.app（Linear），擷取 2026-11-17。風格分類 `device-hairline` —— **第 1 份**。bundle 名 `device-rule`。

## 機制（原站 → 本份）

| 原站（static.linear.app 樣式表）| 本份 | 實測 |
|---|---|---|
| `:root { --border-hairline: 1px }`；`@media … (min-device-pixel-ratio:2) or (min-resolution:192dpi) { --border-hairline: .5px }` | `--dr-hairline: 1px`；`(min-resolution: 2dppx)` `.5px`；🔴 **多一階** `(min-resolution: 3dppx)` `calc(1px / 3)` | ① |
| `border: var(--border-hairline) solid var(--color-border-translucent*)`（30＋處）| 卡片、清單分隔、按鈕、輸入框全吃 `--dr-hairline` | ② |
| 頁首 `border-bottom: 1px solid …`（DPR2 下 104 條 2 裝置像素的邊）| `--dr-rule: 1px`，只給 Header 與 `Rule({weight:'rule'})` | ③ |
| `initiativesBox::before { inset: var(--border-hairline) }`＋`::after { border: var(--border-hairline) … }` | `.dr-frame`：`::before` 內縮一條髮絲線、`::after` 框線 inset 0 | ④⑤ |
| `.avatar { box-shadow: inset 0 0 0 .5px … }` | `box-shadow: inset 0 0 0 var(--dr-hairline) …`（原站這處是字面值）| ⑥ |
| `badge[data-shimmer]::after { inset: calc(var(--border-hairline) * -1); padding: var(--border-hairline); mask-composite: exclude }` | `.dr-badge--ring::after` 同法，漸層靜態（不收 shimmer 動畫）| ⑦ |
| 線色 `#ffffff0d／14／26`、淺色 `#0000000d／14` | 同（`--dr-line-faint／line／line-strong`）＋ 控制項 `--dr-line-control` | ⑨ |

## 特徵 CSS（探針槽位）

探針頁的固定槽位沒有 avatar／frame（G-83）⇒ 頭像環放 `.figure`、Frame 放 `.panel`（Frame 本來就是面板；探針頁是單一元素，所以漸層與框線寫在元素本身，bundle 裡則分在 `::before`／`::after` 兩層）。

```css
:root { --dr-hairline: 1px; --dr-rule: 1px; }
@media (min-resolution: 2dppx) { :root { --dr-hairline: .5px; } }
@media (min-resolution: 3dppx) { :root { --dr-hairline: calc(1px / 3); } }
.card, [data-comp="card"] { background-color: #0F1011; color: #F7F8F8; border: var(--dr-hairline) solid #ffffff14; border-radius: 9px; padding: 12px 16px 16px; }
.btn, [data-comp="button"] { background-color: #E5E5E6; color: #08090A; border: var(--dr-hairline) solid #E5E5E6; border-radius: 9999px; padding: 0 20px; font: 510 16px/24px "Inter Variable", system-ui, sans-serif; }
.btn, [data-comp="button"] { box-shadow: 0 8px 2px 0 rgb(0 0 0 / 0), 0 5px 2px 0 rgb(0 0 0 / .01), 0 3px 2px 0 rgb(0 0 0 / .04), 0 1px 1px 0 rgb(0 0 0 / .07), 0 0 1px 0 rgb(0 0 0 / .08); transition: background-color .16s cubic-bezier(.25,.46,.45,.94), transform .16s cubic-bezier(.25,.46,.45,.94); }
.btn:active, [data-comp="button"]:active { transform: scale(.97); }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px solid #7170FF; outline-offset: 2px; }
.figure, [data-comp="figure"] { width: 24px; height: 24px; border-radius: 50%; background: #141516; box-shadow: inset 0 0 0 var(--dr-hairline) #ffffff26; }
.panel, [data-comp="panel"] { background: linear-gradient(0deg, #ffffff05 0%, #ffffff05 100%), #161718; border: var(--dr-hairline) solid #ffffff26; border-radius: 12px; }
.link, [data-comp="link"] { color: #7170FF; }
@media (forced-colors: active) { :root { --dr-hairline: 1px; } }
```

## 五條紅線

1. **凡是拿線寬去算位置的地方（inset／padding／box-shadow spread）只准吃 `var(--dr-hairline)`** —— 這些不像 border-width 會進位：DPR1 底色滑進框線、DPR3 框線內側露出一排頁底、box-shadow .5px 在 DPR1 糊成半透明（⑤⑥，`_dr-snap`）
2. **線重只有兩種**：`--dr-hairline`（1 裝置像素）與 `--dr-rule`（1 CSS px）。元件不收自訂線寬（⑬）
3. **Frame 的框線畫在頁底上、不畫在面板底上**：`::after` inset 0，`::before` 內縮剛好一條髮絲線（④；植入 `afterinset` 是原站 2dppx 的寫法）
4. **焦點永遠 2px 實線**，不用髮絲線（⑪）
5. **forced-colors 下髮絲線回到 1px**（⑧）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 裝飾分界用半透明線色（同一個 token 疊在任何一層都亮一階）| 每一層各配一個不透明灰線色 |
| 控制項外框用 `--dr-line-control`（≥3:1）| 輸入框用 5% 透明的裝飾線（1 裝置像素＋5%＝幾乎看不見）|
| 頁首、區塊分界用 `--dr-rule` | 全站一律髮絲線（2 倍以上螢幕失去層級）|
| 新元件的線寬寫 `var(--dr-hairline)` | 寫字面 `.5px`、`0.5px`、`1px / 3`（⑩ 靜態擋）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 4（線索 24）| 與 2026-09 frozen 的 `captures/linear` 完全同值；4 個是去重後的變體（invert small／large、secondary、labelButton）| 照收；本分類量的是線，不是按鈕 |
| 🔴 capture 的 computed 全部記成 `1px` | capture 用 CDP Emulation（DPR1），而 **CDP 的 deviceScaleFactor 不影響邊框進位**（`_hair-live` 檔頭實測）| 線寬一律以 `_dr-orig-{1,2,3}.json`（啟動旗標 `--force-device-scale-factor`）為準；見 KNOWN-ISSUES 11-17 |
| 主題 dark | 原站預設深色、`[data-theme="light"]` 淺色（theme-modes dualTheme true）| 預設深色，例頁兩主題並排 |
| 間距基數 4（信心 0.69）| 原站間距混用 2／5／10／11px | spacing 只填具名代表值 |
| 30 組 keyframes（tooltip／dialog／shimmer…）| 與線寬無關 | 不收 |
| 字型 Inter Variable／Berkeley Mono | Berkeley Mono 商用 | 不內嵌；`.no-webfonts`，堆疊第一順位留 Inter Variable |
