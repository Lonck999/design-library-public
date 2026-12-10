---
version: alpha
name: Kinsoku Clamp
themeReinterpretation: false
description: '中文、日文沒有空白可以斷；截在哪由行盒和禁則決定，作者要管的是行數、行高、跟夾在中間的那串英文。拆解自 zenn.dev（Classmethod 的技術分享社群，Next.js ＋ CSS Modules）：styles.css 第一方 25 條 -webkit-line-clamp 規則全部是同一個形狀（ellipsis ＋ line-clamp 2 或 3 ＋ max-height 寫死 3.05em／4.55em ＋ line-height 1.5），一條 @media (max-width:400px) 把窄卡標題從 3 行加到 4 行，body 上 line-break: strict（JIS 禁則），卡片標題兩種斷字並存（.Wnq6kW_small word-break: break-all 與 .Wnq6kW_breakWord overflow-wrap: break-word）。本份補 clamp-shelf（todoist，全英文）沒碰到的三件事：① max-height: 4.55em 是「3 × 1.5em」—— 把行高寫死在截斷高度的退路裡，繁中行高 1.7 時只剩 2.68 行、第三行被切掉下半，而且 line-clamp 生效的瀏覽器上看不出來；改成 N × 1lh（負向控制 em 實測轉紅）② 標題夾不能斷的英文（識別字、雜湊）用 overflow-wrap: anywhere 而不是 break-all —— 放得下的英文字不切（負向控制 breakall 轉紅），放不下才切，且在 flex 子項裡能讓元素縮 ③ 行數看卡片寬（容器查詢）不看視窗，窄的時候加行數。同一套元件放 ja 與 zh-Hant 兩張例頁，行高、字型、text-autospace 用 :lang() 分派。原站實測 node scripts/_zn-origin-2026-10-27.mjs：4 頁 × 2 寬，多行被截 16/248、拿掉 line-clamp 後 5/5 變高、被截元素帶 title 0 個。bundle 實測 node scripts/_kc-claims-2026-10-27.mjs 24/24、負向控制 bash scripts/_kc-negctl-2026-10-27.sh 8/8。overflow-truncated 第 2 份（2/2）。'
colors:
  # 原站 :root 淺色 token；文字用的藍改 --c-blue-700 過 AA
  primary: "#0868CE"
  secondary: "#3EA8FF"
  neutral: "#65717B"
  background: "#FFFFFF"
  section: "#ECF5FF"
  surface: "#FFFFFF"
  surfaceAlt: "#F1F5F9"
  text: "#2E2E2E"
  ink: "#2E2E2E"
  muted: "#65717B"
  border: "#D6E3ED"
  decor: "#8F9FAA"
  onPrimary: "#FFFFFF"
  focus: "#0656AC"
typography:
  # 原站 --font-base 堆疊（系統字，不內嵌 ⇒ .no-webfonts）
  h2:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif'
    fontSize: 16.8px
    fontWeight: 700
    lineHeight: 25.2px
  h3:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif'
    fontSize: 13.5px
    fontWeight: 700
    lineHeight: 20.25px
  p:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif'
    fontSize: 14.4px
    fontWeight: 400
    lineHeight: 24.48px
  body:
    fontFamily: '-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", Meiryo, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 28.8px
spacing:
  base: 4px
  s4: 4px
  s8: 8px
  s12: 12px
  s16: 16px
  s24: 24px
  s32: 32px
rounded:
  xxs: 2px
  xs: 4px
  s: 7px
  m: 10px
  l: 14px
  cover: 5px
  full: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.full}"
    padding: 8px 16px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.cover}"
    padding: 0px
---

> **中文、日文沒有空白可以斷。**
> 截在哪由行盒和禁則決定；作者要管的是行數、行高、跟夾在中間的那串英文。

拆解自 [zenn.dev](https://api.example.com/)，擷取 2026-10-27（`CAPTURE_SCHEME=light`，見下方處置表）。
風格分類 `overflow-truncated` —— **第 2 份（2/2）**。bundle 名 `kinsoku-clamp`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/kinsoku-clamp/README.md`。

## 機制（原站逐字，captures/zenn/styles.css）

```css
/* 25 條第一方多行規則全部是這個形狀 —— 行高 1.5 寫死在 max-height 裡 */
._0jl3Vq_title { text-overflow: ellipsis; -webkit-line-clamp: 3; -webkit-box-orient: vertical;
  max-height: 4.55em; font-size: 1.05rem; font-weight: 700; line-height: 1.5; overflow: hidden; display: -webkit-box !important; }
.TJKRFq_bookTitle { … -webkit-line-clamp: 2; max-height: 3.05em; line-height: 1.5; … }

/* 窄的時候「加」行數（看的是視窗）*/
@media screen and (max-width: 400px) { .iiLVnq_title { -webkit-line-clamp: 4; max-height: 6.05em; } }

/* 標題夾英文：兩種處置並存 */
.Wnq6kW_small .Wnq6kW_title { word-break: break-all; … }
.Wnq6kW_small.Wnq6kW_breakWord .Wnq6kW_title { word-break: normal; overflow-wrap: break-word; }

/* 禁則與英數間距 */
body { line-break: strict; overflow-wrap: break-word; }
.znc { text-autospace: normal; }
.znc code, .znc pre { text-autospace: no-autospace; }
```

## 特徵 CSS（bundle 版）

```css
:root { --kc-lines-title: 3; --kc-lines-book: 2; --kc-lines-summary: 2; --kc-lines-title-narrow: 4; --kc-lines-excerpt: 4; }
.kc-clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines, 3); line-clamp: var(--lines, 3);
  overflow: hidden; max-block-size: calc(var(--lines, 3) * 1lh); }
.kc-title { overflow-wrap: anywhere; }
.kc-card { container: kc-card / inline-size; }
@container kc-card (inline-size < 15rem) { .kc-card .kc-card__title { --lines: var(--kc-lines-title-narrow); } }
body { line-break: strict; }
:lang(ja)      { font-family: var(--kc-font-ja);      line-height: 1.5; }
:lang(zh-Hant) { font-family: var(--kc-font-zh-hant); line-height: 1.7; }
:lang(ja), :lang(zh-Hant) { text-autospace: normal; }
code, pre, kbd { text-autospace: no-autospace; }
.kc-card__body, .kc-user__info, .kc-book__main { flex: 1; min-inline-size: 0; }
.kc-user__meta, .kc-book__price { flex: none; white-space: nowrap; }

/* 探針槽位 */
.kc-btn, [data-comp="button"] { background: #0868ce; color: #fff; border: 1px solid transparent; border-radius: 99rem; padding: .5rem 1rem; font-weight: 700; }
/* 次要按鈕：原站 .K3wmia_secondary（白底、1px #d6e3ed 框）*/
.kc-btn--ghost, .btn { background: #fff; color: #2e2e2e; border: 1px solid #d6e3ed; border-radius: 99rem; padding: .5rem 1rem; }
.kc-book { background: #fff; border: 1px solid #d6e3ed; border-radius: 10px; }
/* capture 的 cards[] 10 筆全是書封（radius 5px＋.TmrkHG_shadow）⇒ 探針卡片槽位對應書封，不是外框 */
.kc-book__cover-img, .card, [data-comp="card"] { background: #fff; border-radius: 5px; box-shadow: -6px 6px 10px -2px #001b4440, 0 0 3px #8f9aaf1a; }
:focus-visible { outline: 2px solid #0656ac; outline-offset: 2px; }
```

## 三條紅線

1. **截斷高度不寫死 em** —— `max-height: 4.55em` 等於宣告「行高永遠是 1.5」；換語言、換字級就切掉半行。用 `N × 1lh`。`_kc-claims` ③＋⑧、負向控制 `em`
2. **標題夾英文用 `overflow-wrap: anywhere`，不用 `word-break: break-all`** —— 後者連放得下的英文字都切（「Prom／ise」）。`_kc-claims` ②、負向控制 `breakall`
3. **不准 JS 截字**（沿用第 1 份）—— CJK 下字數與寬度無關：全形、半形、emoji 混排寬度可差一倍。`_kc-claims` ⑦⑧

## Do / Don't

| ✅ | ❌ |
|---|---|
| 行高、字型跟著 `:lang()` 走；截斷高度用 `1lh` 自動跟上 | 全站一個 `line-height: 1.5`，繁中擠成一團 |
| 欄窄就加行數（容器查詢看卡片寬）| 欄窄就減行數 —— 窄卡一行才 8 個字，2 行講不完一句話 |
| 名字讓步、日期與讚數 `flex: none` | 用 `max-width: 200px` 硬限名字 —— 中文 14 字、英文 30 字，不是同一個限制 |
| `line-break: strict` 寫在 body，截斷最後一行也照禁則 | 省略號前孤零零一個「。」 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| 🔴 第一次 capture：extract 報 **dark** `#081D35` | 不是 10-20 那條 fallback bug：viewport.png 像素最大桶**真的是** `#081D35` 71.8%。page.html 裡 `getSystemTheme()` 讀 `matchMedia('(prefers-color-scheme: dark)')`，而本機 macOS 是深色外觀（`defaults read -g AppleInterfaceStyle` → Dark）⇒ headless Chrome 回報 dark ⇒ zenn 套 `data-theme="dark-blue"` | capture.mjs 加 `CAPTURE_SCHEME=light|dark`（不設＝舊行為），重抓；meta 記 `colorScheme: forced:light`。重抓後 viewport 最大桶 `#ECF5FF` 63.4%、extract 報 light。KNOWN-ISSUES 2026-10-27 |
| extract「2 個按鈕對比低於 AA」| `#3EA8FF` 白字 2.55（「Log in」）| 按鈕底換 `--c-blue-700` `#0868CE`（5.41）；`#3EA8FF` 只留給裝飾 |
| 連結 `--c-text-link-primary` `#0F83FD` | 白底 3.69 | 連結同換 `#0868CE` |
| `--c-text-lower-priority` `#8F9FAA` | 白底 2.72 | 不收，併入 `#65717B`（5.00）|
| `--c-text-body: #000000d1`（82% 透明）| 疊白 ≈ `#2E2E2E`（13.58）| 改不透明 —— 被截的字不要再疊透明度 |
| `sampleHealth` 按鈕 7、卡片 10 | 按鈕含 emoji 方塊與主題 tag（draft components.buttons），真 CTA 只有「Log in」一種 | 按鈕收主 CTA 一種 |
| 間距基數 4px 信心 0.59 | 原站用 rem 與零散 px（.4rem、.8em、7px）—— KNOWN-ISSUES 09-10「rem-based 必然失準」| 照原站的 rem 值收，不硬套 4px 網格 |
| 原站字型 | `--font-base` 純系統字堆疊（Hiragino／Meiryo）| `.no-webfonts`；繁中頁另給 PingFang TC 堆疊（不用 Hiragino 畫漢字）|
| verify「頁面底色」`#FFFFFF`→ 初版 token 寫 `#ECF5FF` | 原站 body 是 `--c-bg-base` `#fff`；`#ECF5FF` 是 section 自己塗的（`.HrpTkG_articlesTechContainer { background: var(--c-bg-primary-lighter) }`）—— 像素最大桶是 section 不是頁面（G-126）| `background` 改 `#FFFFFF`、`section` 另立；bundle 的 body 白、`main` 塗淺藍 |
| verify「頁面文字色」`#000000` vs `#2E2E2E` 紅 | computed.json `texts[0]` 是 `rgba(0, 0, 0, 0.82)`，draft 丟掉 alpha 存成 `#000000`（KNOWN-ISSUES 09-29 OPEN `pageInk` 丟 alpha，**第 N 站再發**）。畫面上的實際顏色疊白 ≈ `#2E2E2E` | 不改，讓它紅（比對基準是錯的值）|
| verify「原站主色 `#8F9FAA` 無對應」| `--c-gray-700`，原站用作 `--c-text-lower-priority`（文字，白底 2.72 不過 AA）與 computed backgrounds 第 5 名（weight 289，裝飾底）| 收成 `decor`，只給不承載文字的裝飾；文字仍用 `#65717B` |
| verify「p 字級差 11%」| 原站 `p` computed 14.4px／1.7（draft typography.elements.p）；我初版抄了 h2 下方的 16px | 改成實測值 |
| verify「元件邊框沒生效」| computed buttons 第 5 筆 `1px solid rgb(214, 227, 237)` = `.K3wmia_secondary`（次要按鈕「PHP をもっとみる→」）；我初版 ghost 按鈕用 inset box-shadow 畫框 | 改成真的 `border`，並接上 `.btn` 槽位 |
| verify「box-shadow 沒生效」| capture `cards[]` 10 筆全是書封（radius 5px、`.TmrkHG_shadow`），我初版把探針卡片槽位接到書卡外框（無陰影）| 槽位改接書封 |
| interactive.json 0 個元件 | probe 跑過、note 寫明「未發現互動後才出現的元件」| 本份主題不靠互動元件，不補 |
