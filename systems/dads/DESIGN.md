---
version: alpha
name: Yakumono Trim
themeReinterpretation: false
description: '全角括號只畫半邊；行首那半格、兩個標點之間那一整格，該擠多少交給字型的 halt 資料，作者只說「在哪個容器裡擠」。拆解自 design.digital.go.jp/dads/（デジタル庁デザインシステム β 版，Astro）：.prose 一條規則 text-spacing-trim: trim-start ＋ line-break: strict ＋ text-autospace: normal ＋ overflow-wrap: anywhere，靠繼承落到首頁 141/141、元件頁 19/19 個文字元素；body 另開 text-autospace: normal（Chrome 初始值是 no-autospace，所以是真宣告）。補 cjk-measure（ics.media，管「斷在哪」）沒碰到的「行內標點各佔多寬」：原站實測行首「 trim-start 0.52em vs space-all 1.02em、行中「 兩者皆 1.021em（只砍行首）、庁→A 交界多 0.125em、strict 下ァ不落行首（node scripts/_dads-origin-2026-10-31.mjs 17/17）。bundle 用系統字（.no-webfonts），所以字型堆疊第一順位必須帶 halt：Hiragino Sans／PingFang TC 有、Heiti TC 沒有（fontTools 讀 GPOS）；繁中用 PingFang TC 時置中的「。」不擠（2em）、日文 Hiragino 擠成 1.5em —— 能擠哪些字由字型決定，不由作者決定。bundle 實測 node scripts/_ym-claims-2026-10-31.mjs 6/6（3 頁 × 2 寬）、負向控制 bash scripts/_ym-negctl-2026-10-31.sh 11/11。cjk-line-breaking 第 2 份（2/2）。'
colors:
  # 原站 :root primitive／neutral token 逐字
  primary: "#0017C1"
  secondary: "#00118F"
  neutral: "#666666"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F2F2F2"
  text: "#333333"
  ink: "#333333"
  muted: "#666666"
  border: "#949494"
  borderSoft: "#CCCCCC"
  link: "#00118F"
  tint: "#E8F1FE"
  onPrimary: "#FFFFFF"
  focus: "#000000"
  focusHalo: "#FFD43D"
typography:
  # 原站 Noto Sans JP（外站 Google Fonts，不收）⇒ 系統字堆疊、.no-webfonts
  h1:
    fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "BIZ UDPGothic", "Yu Gothic", Meiryo, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 30px
  h2:
    fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "BIZ UDPGothic", "Yu Gothic", Meiryo, sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 48px
  h3:
    fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "BIZ UDPGothic", "Yu Gothic", Meiryo, sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 36px
  p:
    fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "BIZ UDPGothic", "Yu Gothic", Meiryo, sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 32px
  body:
    fontFamily: '"Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", "BIZ UDPGothic", "Yu Gothic", Meiryo, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 28.9px
spacing:
  base: 8px
  s4: 4px
  s8: 8px
  s16: 16px
  s24: 24px
  s32: 32px
  s40: 40px
  s64: 64px
rounded:
  s: 4px
  m: 8px
  l: 16px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.m}"
    padding: 8px 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
---

> **全角括號只畫半邊。**
> 行首那半格、兩個標點之間那一整格，該擠多少交給字型的 halt 資料，作者只說「在哪個容器裡擠」。

拆解自 [design.digital.go.jp/dads/](https://api.example.com/dads/)（デジタル庁デザインシステム β 版），擷取 2026-10-31（`CAPTURE_SCHEME=light`）。
風格分類 `cjk-line-breaking` —— **第 2 份（2/2）**。bundle 名 `yakumono-trim`（約物 ＝ 日文排版對標點符號的總稱）。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/yakumono-trim/README.md`。

## 機制（原站逐字，captures/dads/styles.css）

```css
body   { letter-spacing: .02em; overflow-wrap: anywhere; text-autospace: normal; }
.prose { color: var(--color-neutral-solid-gray-800); font-size: 1rem; line-height: 1.7;
         letter-spacing: .02em; overflow-wrap: anywhere;
         line-break: strict; text-autospace: normal; text-spacing-trim: trim-start; }
:where(.prose) > h1, :where(.prose) > h2, :where(.prose) > h3 { text-wrap: pretty; }
.dads-disclosure__back-link:any-link { text-spacing-trim: trim-start; }
```

## 特徵 CSS（bundle 版）

```css
body { text-autospace: normal; letter-spacing: .02em; overflow-wrap: anywhere; }
.ym-prose, [data-comp="prose"] { line-break: strict; text-autospace: normal; text-spacing-trim: trim-start; overflow-wrap: anywhere; }
.ym-card, .ym-note { line-break: strict; text-spacing-trim: trim-start; }
code, kbd, samp, pre, input, textarea { text-autospace: no-autospace; text-spacing-trim: space-all; }
[lang]:lang(ja)      { font-family: "Hiragino Sans", "Hiragino Kaku Gothic ProN", "Noto Sans JP", sans-serif; }
[lang]:lang(zh-Hant) { font-family: "PingFang TC", "Noto Sans TC", "Microsoft JhengHei", sans-serif; }

/* 探針槽位 */
.ym-btn, [data-comp="button"] { background-color: #0017c1; color: #fff; border: 4px double transparent; border-radius: 8px; font-weight: 700; line-height: 1; }
.ym-card, .card, [data-comp="card"] { background-color: #fff; border: 1px solid #949494; border-radius: 16px; padding: 24px; }
:focus-visible { outline: 4px solid #000; outline-offset: 2px; box-shadow: 0 0 0 2px #ffd43d; }
```

## 三條紅線

1. **trim 寫在容器上靠繼承，不寫在每個元件上** —— 原站一條 `.prose` 規則蓋 141 個元素。新加的 `<li>`、`<dd>` 自動吃到。例外是**常被放到容器外**的元件（卡片、註記）要自帶。`_ym-claims` ①②、負向控制 `inherit`
2. **字型堆疊第一順位必須帶 halt** —— trim 問字型要資料，字型沒有就**靜默不擠**。Heiti TC 沒有 ⇒ 不放進堆疊。`_ym-claims` ⑥、負向控制 `heiti`
3. **繁中不拿日文字型排** —— 台灣句號置中，日文字型的 halt 會把它擠掉半格。`_ym-claims` ⑤、負向控制 `jafont`

## Do / Don't

| ✅ | ❌ |
|---|---|
| `text-spacing-trim: trim-start` 寫在長文容器 | 行首手動 `margin-inline-start: -.5em`（括號一換位置就錯）|
| 輸入欄、程式碼明設 `space-all` ＋ `no-autospace` | 全站 `* { text-spacing-trim }` —— 使用者打的字被改寬 |
| 漢字與英數之間交給 `text-autospace` | 手打半形空白（＋ autospace ＝ 兩份空隙；`_ym-claims` ⑮）|
| `space-all` 只用在 before/after 對照框 | `space-first` —— 段落第一行不砍，而段落開頭正是括號最多的地方 |
| | `trim-both`／`trim-all` —— Chrome 156 `CSS.supports` 為 false，宣告被丟掉 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| preflight △ 按鈕樣本 1 個 | `page.html` 無任何帶連字號的自訂標籤（非 Web Components）；`<button>` 共 3 個：漢堡選單開／關 ＋ `.dads-button[data-type=solid-fill]`「検索」。capture 只收到「検索」是因為漢堡在桌機寬隱藏。`thirdPartyExcluded` 空 | 數量是真的。按鈕照原站 `.dads-button` 逐字（含 `4px double transparent` 邊框 —— forced-colors 下才看得到的雙框），本份主題不靠按鈕 |
| `theme-modes.json` `bg: transparent`、`isDark: true` | body 透明 ⇒ probe 拿不到底色時把亮度當 0（KNOWN-ISSUES 10-20 同族）。viewport 像素最大桶 `#FFFFFF` 92.6%、`full.png` 96.1%；`dualTheme: false`、`mechanism` 全空 | 以像素為準：淺色單主題。draft `mode: light` 正確 |
| draft `pageBackgroundFrom: measured:backgrounds[0]` | 同上 fallback 路徑，這次方向剛好對（`#FFFFFF`）| 不改 |
| 字型 `Noto Sans JP` | 外站 `fonts.googleapis.com` 115KB（G-7 不收外站）| 系統字堆疊、`.no-webfonts`；第一順位挑**有 halt 的**（見紅線 2）|
| 5 組 `@keyframes`（spinner）| 載入指示器，與本份主題無關 | 不收 —— 本份不提供 spinner 元件，收了沒有消費者 |
| interactive.json 0 個 | probe 跑過、note 寫明 | 主題不靠互動 |
| `h1` 20px 而 `h2` 32px | 首頁 h1 是頁首 logo 文字（「デジタル庁デザインシステム」），不是內容標題 | token 照實測寫；例頁的文章標題用 `--ym-text-32/45`（原站 `.prose > h1` 1.75rem → ≥48rem 2.8125rem）|
