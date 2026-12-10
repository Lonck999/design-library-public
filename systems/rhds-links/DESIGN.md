---
version: alpha
name: Dash Inline
themeReinterpretation: false
description: '底線是有規則的語意通道，不是「連結的預設樣式」：只有夾在句子裡、旁邊有非連結文字的連結畫底線 —— 線型 dashed、粗 1px、底線色是比字色低一階的灰（淺 #707070／深 #A3A3A3）、偏移 max(5px, .28em)（16px 字停在下限 5px，24px → 6.72px，32px → 8.96px）；hover／focus 時字色換 hover 色、底線色改成 currentColor 跟上字色、偏移往下退到 max(6px, .33em)，只 transition 這三個屬性 .3s，reduced-motion 關掉。導覽、麵包屑、卡片裡的連結清單、帶箭頭的 CTA 不畫底線，各自用不靠顏色的線索（目前頁指示條、› 分隔、箭頭）。底線一律寫長寫屬性。forced-colors 下字色被換成 LinkText，虛線本身留著 —— 線型是唯一不被系統色抹掉的區分。原站 Red Hat Design System 文件寫「dashed underlines that solidify on hover」，_rl-orig 實測 hover／focus 線型仍是 dashed，「solidify」實際是底線色從灰變成字色；本份照實作。拆解自 ux.redhat.com/foundations/interactions/links，擷取 2026-11-19（light-dark() ＋ color-scheme 雙主題），風格分類 underline-coded 第 1 份。'
colors:
  primary: "#0066CC"
  secondary: "#F2F2F2"
  tertiary: "#003366"
  neutral: "#C7C7C7"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F2F2F2"
  text: "#151515"
  ink: "#151515"
  heading: "#151515"
  muted: "#4D4D4D"
  line: "#C7C7C7"
  focus: "#0066CC"
  action: "#0066CC"
  onAction: "#FFFFFF"
  accent: "#0066CC"
  underline: "#707070"
typography:
  h1:
    fontFamily: 'RedHatDisplay, "Red Hat Display", "PingFang TC", "Microsoft JhengHei", Helvetica, Arial, sans-serif'
    fontSize: 48px
    fontWeight: 400
    lineHeight: 62.4px
  h2:
    fontFamily: 'RedHatDisplay, "Red Hat Display", "PingFang TC", "Microsoft JhengHei", Helvetica, Arial, sans-serif'
    fontSize: 28px
    fontWeight: 500
    lineHeight: 36.4px
  h3:
    fontFamily: 'RedHatDisplay, "Red Hat Display", "PingFang TC", "Microsoft JhengHei", Helvetica, Arial, sans-serif'
    fontSize: 24px
    fontWeight: 500
    lineHeight: 31.2px
  body:
    fontFamily: 'RedHatText, "Red Hat Text", "PingFang TC", "Microsoft JhengHei", Helvetica, Arial, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
rounded:
  none: 0px
  sm: 3px
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 24px 24px 24px 24px
---

# Dash Inline

> **只有夾在句子裡的連結畫底線：dashed、1px、底線色比字色低一階、偏移 `max(5px, .28em)`；hover／focus 底線色接上字色、往下退一步。**

拆解自 Red Hat Design System（ux.redhat.com/foundations/interactions/links），擷取 2026-11-19。風格分類 `underline-coded` —— **第 1 份**。bundle 名 `dash-inline`。

## 為什麼選這站（G-19／G-25／G-203）

- 配額全滿 ⇒ `bash scripts/_gap-2026-11-19.sh`（95 bundle／106 capture）：`text-decoration 帶 wavy|dotted|dashed|double` **bundle=2／capture=111**，分散在 redhat 22、supabase 8、monocle 7、chain-brake 5…（不是單站撐起，G-20）
- capture 那 111 筆多是 normalize 的 `abbr[title]{underline dotted}` 與 Tailwind 工具類 ⇒ `node scripts/_deco-live-2026-11-19.mjs` 真瀏覽器 26 站量「可見元素的 computed 線型」：**只有 Red Hat 系把非 solid 底線當規則在用**（ux.redhat.com 15／15 dashed、redhat.com topics 28／29、blog 23／24）；gov.uk 78、smashing 91、css-tricks 32、MDN 40 全 solid；tailwind 5 種只在文件示範；FT／W3C 只有 `abbr` dotted
- 而且 RHDS 文件頁把規則寫成表格（Default／Hover／Focus 每個屬性的值、三條「不畫底線」的例外）

## 機制（原站 → 本份）

| 原站（_rl-orig.json 實測 computed）| 本份 | 主張 |
|---|---|---|
| `text-decoration-style: dashed`、thickness `1px` | `--di-ul-style: dashed`、`--di-ul-thickness: 1px`（tokens/underline.css）| C1 C5 |
| 底線色 `light-dark(gray-50 #707070, gray-40 #a3a3a3)`，字色 #0066cc／#92c5f9 | `--di-ul-quiet` 與 `--di-link` 分開 | C1 C6 C11 |
| `text-underline-offset: max(5px, .28em)`：12／16px→5px、20→5.6、24→6.72、32→8.96、48→13.44 | `--di-ul-offset` 同式（em 在連結自己身上解析）| C2 |
| hover：字 #003366、底線色 inherit、offset max(6px, .33em)；🔴 **線型仍 dashed**（文件寫 solidify）| `:is(:hover, :focus-visible)` 同三項，線型不動 | C3 C6 |
| focus 規則寫在 `:focus-within`（forcePseudoState focus 量不到，改真的 `.focus()`）| `:focus-visible` ＋ 3px 外框 | C3 |
| `transition-property: text-underline-offset, color, text-decoration-color; .3s ease`；reduced-motion `.001ms` | 同三屬性；reduced-motion `0s` | C9 |
| 導覽／On this page 21 顆 `none` | Nav／Breadcrumb／LinkCard／Cta 一律 none ＋ 非顏色線索 | C4 |
| forced-colors：字色 → 系統 LinkText，線型仍 dashed | 同；底線色明寫 LinkText | C7 |
| 文件：舊版 Safari 對 `text-decoration` 簡寫支援不全 ⇒ 拆成長寫 | 全 bundle 無簡寫 | C10 |

## 特徵 CSS（探針槽位）

探針頁的 `.link` 就是行內連結的位置，底線規則全部放在它身上。

```css
:root { --di-ul-quiet: #707070; --di-ul-offset: max(5px, .28em); --di-ul-offset-active: max(6px, .33em); }
.link, [data-comp="link"] { color: #0066CC; text-decoration-line: underline; text-decoration-style: dashed; text-decoration-thickness: 1px; text-decoration-color: var(--di-ul-quiet); text-decoration-skip-ink: auto; text-underline-offset: var(--di-ul-offset); transition-property: text-underline-offset, color, text-decoration-color; transition-duration: .3s; transition-timing-function: ease; }
.link:hover, [data-comp="link"]:hover { color: #003366; text-decoration-color: currentColor; text-underline-offset: var(--di-ul-offset-active); }
.link:focus-visible, [data-comp="link"]:focus-visible { color: #003366; text-decoration-color: currentColor; text-underline-offset: var(--di-ul-offset-active); outline: 3px solid #0066CC; outline-offset: 2px; border-radius: 3px; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #151515; border: 1px solid #C7C7C7; border-radius: 3px; padding: 24px; }
kbd { display: inline-block; padding: 0 .4em; border: 1px solid #C7C7C7; border-radius: 3px; box-shadow: 0 2px 0 1px #C7C7C7; background-color: #FFFFFF; color: #151515; }
@media (prefers-reduced-motion: reduce) { .link, [data-comp="link"] { transition-duration: 0s; } }
```

## 五條紅線

1. **底線只給行內連結**：句子裡、旁邊有非連結文字的才畫；導覽、麵包屑、卡片連結清單、CTA 不畫，且各自要有不靠顏色的線索（C4）
2. **底線色與字色是兩個 token**：預設灰（低一階），hover／focus 才改 currentColor —— 預設就 currentColor 等於底線和字一樣重（C6 反事實）
3. **偏移用 `max(固定下限, em)`**：寫死 5px 在 32px 字上底線擠在字腳（C2）
4. **只寫長寫屬性**：`text-decoration` 簡寫會把沒寫到的長寫重設回初始值，舊版 Safari 也吃不全（C10）
5. **線型不交給元件參數**：`Link({ role })` 只認 `inline`（C13）；線型由位置決定

## Do / Don't

| ✅ | ❌ |
|---|---|
| 段落裡的連結用 `Link()`（`.di-link`）| 全站 `a { text-decoration: underline }` 一刀切 |
| 卡片裡一列一個連結 → `LinkCard`（箭頭）| 卡片連結清單也畫虛線 —— 沒有非連結文字在旁邊，底線只剩噪音 |
| hover 讓底線色跟上字色、往下退 1px | hover 只換字色、底線停在灰 |
| forced-colors 靠虛線本身區分 | 只靠顏色區分連結（forced-colors 下全變系統色）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 0、卡片 0 | 原站文件頁本來就沒有按鈕元件（原始碼也無按鈕標記）；本分類量的是連結 | 照收；不寫 button component |
| cssVarCount 4 | 變數幾乎都在 Lit 元件樣式的 `var(--rh-*, 退路)` 裡、不在 `:root`（KNOWN-ISSUES 11-09）| 色值取 var() 退路值 ＋ `_rl-orig` computed |
| `_rl-orig` 第一輪連結色全是深色變體 | `--force-prefers-color-scheme=light` 旗標下 light-dark() 仍解析成深色（未直接量 matchMedia）；改 `Emulation.setEmulatedMedia` 後 `prefersDark: false`、字 #0066cc | 以第二輪為準 |
| 字型 Red Hat Display／Text／Mono | OFL，可內嵌 | 本份不內嵌（`.no-webfonts`），字族名留第一順位 |
| 正文段落字級 | draft `p` 14px 是側欄／介面字；正文連結 computed 18px | DESIGN 的 body 記 14px（原站最多的段落樣本），bundle 正文 `--di-prose` 18px |
| 🔴 verify「特徵 CSS 缺少 box-shadow」| 原站 shadows[] 唯一一組 `0 2px 0 1px #c7c7c7` ×4 是**鍵盤操作表的 `<kbd>` 鍵帽**（`:where(kbd)`，hover 壓成 `0 1px 0 .5px`、top 1px）—— 是真的設計，不是雜訊 | bundle 補 `.di-kbd`（例頁正文有一顆）、上面特徵 CSS 寫 `kbd`。⚠ 探針頁沒有 kbd 槽位 ⇒ verify 只能報「有寫但沒生效」；不把鍵帽陰影塞到 `.card`／`.panel` 冒充（那會讓探針說謊）|
