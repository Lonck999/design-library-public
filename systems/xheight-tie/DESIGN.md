---
version: alpha
name: Xheight Tie
themeReinterpretation: false
bgOverride: "#DDDAD5"
bgOverrideWhy: "computed.json 沒有 effectiveBackground，colors.backgrounds[0] 是左側紅色書脊 main.home rgb(221,68,60)（weight 1,200,308，因為 main 本身整塊是紅的、只露出左邊 padding）；實際紙色是 .page 的 #DDDAD5。viewport.png 像素最大桶 #DDDAD5 81.8%、#DD443C 只有 4.8%；probe-theme 也獨立判 light bg #DDDAD5 from body。"
description: '小寫字母多高，問字型，不問作者。拆解自 clagnut.com（Richard Rutter，《Web Typography》作者、Clearleft 共同創辦人的個人站）：/css/all.css 33KB 全第一方，font-size-adjust 依字重角色分三檔（body 0.507／h2 h3 strong b 0.514／h1 0.521）—— 字重越重比例越高，讓粗細混排時小寫字母看起來一樣高；段距 --textgrid-body-flow 先寫 0.75em 又被 0.5lh 蓋掉；icon 尺寸 1.25cap、垂直位移 calc(0.5ex − 0.5cap)，放大鏡反號 calc(0.5cap − 0.5ex)；全站唯一的按鈕（程式碼 Copy）想用 text-box-trim 砍到 cap／alphabetic —— 但寫成無效值 both，瀏覽器整條丟掉（原站實測 ⑧）。本份補 capline-trim（glyphsapp，text-box-trim 型）沒碰到的那一半：capline-trim 管「行盒上下那段 half-leading」，這份管「字形本身的 x-height」。原站實測 node scripts/_xt-origin-2026-10-28.mjs 20/20：有 adjust 時 Georgia／Times／Arial／Courier／Literata 的 ex÷字級全是 0.5065，拿掉後 0.423～0.518（極差 0.0955）；而且 @font-face 的 size-adjust 95.2% 在繼承了 font-size-adjust 的元素上被完全抵銷（寬度比 1.0000 vs 沒 adjust 時 0.9520）。bundle 實測 node scripts/_xt-claims-2026-10-28.mjs、負向控制 bash scripts/_xt-negctl-2026-10-28.sh。metric-derived-spacing 第 2 份（2/2）。'
colors:
  # 原站 --color-l-* 淺色組；連結 hover 降一階過 AA（scripts/_xt-contrast-2026-10-28.py）
  primary: "#DD443C"
  secondary: "#444240"
  neutral: "#545454"
  background: "#DDDAD5"
  surface: "#DDDAD5"
  section: "#444240"
  text: "#000000"
  ink: "#000000"
  muted: "#545454"
  linkHover: "#AD0901"
  onPrimary: "#FFFFFF"
  onSection: "#FFFFFF"
  buttonBg: "#FFFFFF"
typography:
  # 原站 Literata 可變字型（本 bundle 不內嵌 ⇒ .no-webfonts）；字級是 1440 寬的實測值（Utopia 流體）
  h1:
    fontFamily: 'Literata, "Hoefler Text", Cambria, "Roboto Slab", Georgia, "Times New Roman", serif'
    fontSize: 61.53px
    fontWeight: 900
    lineHeight: 63.99px
  h2:
    fontFamily: 'Literata, Cambria, "Roboto Slab", Georgia, "Times New Roman", serif'
    fontSize: 29.77px
    fontWeight: 700
    lineHeight: 37.21px
  h3:
    fontFamily: 'Literata, Cambria, "Roboto Slab", Georgia, "Times New Roman", serif'
    fontSize: 24.07px
    fontWeight: 650
    lineHeight: 30.09px
  p:
    fontFamily: 'Literata, Cambria, "Roboto Slab", Georgia, "Times New Roman", serif'
    fontSize: 19.5px
    fontWeight: 450
    lineHeight: 29.25px
  body:
    fontFamily: 'Literata, Cambria, "Roboto Slab", Georgia, "Times New Roman", serif'
    fontSize: 19.5px
    fontWeight: 450
    lineHeight: 29.25px
rounded:
  none: 0px
  code: 14.625px
components:
  button-primary:
    backgroundColor: "{colors.buttonBg}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.none}"
    padding: 0.25em 1em
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 0px
---

> **小寫字母多高，問字型，不問作者。**
> 字型換了、字重換了、使用者自己覆寫了，x-height 都還是同一個高度。

拆解自 [clagnut.com](https://api.example.com/)，擷取 2026-10-28（`CAPTURE_SCHEME=light`）。
風格分類 `metric-derived-spacing` —— **第 2 份（2/2）**。bundle 名 `xheight-tie`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/xheight-tie/README.md`。

🔴 spacing 沒寫 `base`：extract 報「間距基數【未測得】」（整除率 0.33）—— 原站留白全部是 `lh`／`em`／Utopia 流體，本來就不是等差尺標。

## 機制（原站逐字，captures/xheight-tie/source-all.css —— 原始檔；styles.css 是 CSSOM 序列化，會丟無效宣告）

```css
body              { font-size-adjust: 0.507; font-weight: calc(var(--weight-body) * var(--weight-factor)); }
h1                { font-size-adjust: 0.521; }
h2, h3, strong, b { font-size-adjust: 0.514; }

:root { --textgrid-body-flow: 0.75em; --textgrid-body-flow: 0.5lh; }   /* 新值蓋舊值 */
.stack > * + * { margin-block-start: var(--textgrid-body-flow); }

.icon { --iconsize: 1.25cap; }
.icon img, .icon svg { translate: 0 calc(0.5ex - 0.5cap); }
.searchlink svg { translate: 0 calc(0.5cap - 0.5ex); }

.code-block__header button { line-height: 1; text-box-trim: both; /* 🔴 無效值，被丟掉 */ text-box-edge: cap alphabetic; padding: .25em 1em; }

@media (prefers-color-scheme: dark) { :root { --weight-factor: var(--weight-darkmodefactor); } }  /* 0.85 */
```

## 特徵 CSS（bundle 版）

```css
:root { --xt-xh-body: 0.507; --xt-xh-strong: 0.514; --xt-xh-display: 0.521; --xt-flow: 0.5lh; --xt-icon-size: 1.25cap; --xt-icon-nudge: calc(0.5ex - 0.5cap); }
body { font-size-adjust: var(--xt-xh-body); }
h1 { font-size-adjust: var(--xt-xh-display); }
h2, h3, strong, b { font-size-adjust: var(--xt-xh-strong); }
.xt-stack > * + * { margin-block-start: var(--xt-flow); }
.xt-icon svg { inline-size: var(--xt-icon-size); block-size: var(--xt-icon-size); translate: 0 var(--xt-icon-nudge); }
.xt-searchlink svg { translate: 0 calc(0.5cap - 0.5ex); }

/* 探針槽位 */
.btn, [data-comp="button"] { background: #fff; color: #545454; border: 0; border-radius: 0 .5em; padding: .25em 1em; line-height: 1; text-box-trim: trim-both; text-box-edge: cap alphabetic; text-transform: uppercase; }
/* 原站沒有卡片（capture cards 0）⇒ 卡片槽位對應「文章列的一筆」：無底無框、只有上分隔線 */
.card, [data-comp="card"] { background: transparent; border-top: 1px solid rgba(0,0,0,.13); }
a { text-decoration: underline; text-underline-offset: .15em; text-decoration-color: rgba(0,0,0,.3); transition: color .25s ease, text-decoration-color .25s ease; }
a:hover, a:focus-visible { color: #ad0901; text-decoration-color: rgba(0,0,0,.6); }
.btn:hover, [data-comp="button"]:hover { color: #fff; background: #545454; }
```

## 三條紅線

1. **x-height 交給 `font-size-adjust`，不交給 `font-size`** —— 換字型時調字級等於每個字型各寫一套數字。`_xt-claims` ②、負向控制 `fsa`
2. **段距寫 `0.5lh`，不寫 `0.75em`** —— 後者只在行高剛好 1.5em 時是半行；原站自己留著被蓋掉的舊值當證據。`_xt-claims` ③、負向控制 `em`
3. **icon 對齊小寫字母中線，不對齊行盒中線** —— `0.5ex − 0.5cap`；`1em` 尺寸與 0 位移都會讓 icon 浮在字母上方。`_xt-claims` ④、負向控制 `nudge`／`sizeem`

## Do / Don't

| ✅ | ❌ |
|---|---|
| 依字重角色給三個比例（重的高一點）| 全站一個 `font-size-adjust` —— 粗體看起來比內文大 |
| `font-size-adjust` 寫在元素上，所有命中的字型都被拉齊 | 只在 `@font-face` 給替身寫 `size-adjust`（那只救載入前一瞬間，且被 font-size-adjust 抵銷）|
| 段距 `0.5lh`，標題用自己的行高、下方 ¼ | 段距 `0.75em` —— 換行高就錯 |
| 深色下字重 ×0.85 | 深色下只換顏色 —— 亮字在暗底看起來變粗 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| extract 報 **dark** `#DD443C`／對比 4.97 | viewport.png 像素最大桶 `#DDDAD5` **81.8%**；`#DD443C` 4.8%（左側書脊）。`computed.json` 沒有 `effectiveBackground`，`colors.backgrounds[0]` 是書脊 `rgb(221,68,60)` weight 1,200,308（比紙色 1,137,596 多）| 方向錯（KNOWN-ISSUES 10-20 同族：`backgrounds[0]` 不是頁面底色）。色值改讀 styles.css 的 `--color-l-*`，不讀 draft |
| 本機 macOS 深色外觀 | `defaults read -g AppleInterfaceStyle` → Dark | capture 用 `CAPTURE_SCHEME=light`，meta `colorScheme: forced:light` |
| 按鈕 0／卡片 0 | capture 自己說「原始碼裡也找不到按鈕標記」；首頁 page.html 無 `<button>`。唯一按鈕在文章頁程式碼區塊（JS 產生）| 按鈕 token 取自 styles.css 1382～1405 行；卡片槽位對應文章列 |
| 間距基數未測得 | 原站留白全是 `var(--textgrid-*)`（em／lh）與 Utopia 流體 | spacing 不寫 base |
| 淺色連結 hover `hsl(3 99% 46%)` | 頁底上 3.31 | 降到 34%（5.35），色相不動 |
| 原站 `text-box-trim: both` | `CSS.supports` false、CSSOM 空值 | bundle 寫 `trim-both` |
| 淺色 h1 span `hsla(0 0% 0% / .4)` | 頁底上 2.72（大字門檻 3.0）| alpha 改 .45（3.16）|
| `theme-modes.json` `changedVars: []`、`varCount: 0` | KNOWN-ISSUES 10-14 OPEN 第五站 | 色票改讀 styles.css 193～283 行 |
