---
version: alpha
name: Clamp Shelf
themeReinterpretation: false
description: '內容的長度不是設計師能決定的；設計師能決定的是放不下的時候誰讓步、讓多少、讀者怎麼拿回全文。拆解自 todoist.com（Doist 的 marketing 站，Astro ＋ CSS Modules）：styles.css 裡 9 條帶 -webkit-line-clamp 宣告的規則（行數 1／2／3／4／5，分散在部落格卡、整合卡、功能卡、範本卡、節錄）、7 條第一方單行省略（選單標題、圖示卡說明、相鄰文章標題等；另 2 條是 Osano cookie 框，不算），其中 2 條已經把行數寫成自訂屬性（._highlightedExcerpt { --lines: 5 }、._FeatureCard { --line-clamp-count: 4 } 而 h3 覆寫成 1）。本份把那 2 條的做法推廣成規則：行數是內容角色的 token（label 1／blurb 2／summary 3／feature 4／excerpt 5），元件只宣告角色、機制只寫一次。三種處置各對應一種內容：單行省略給名稱（任務名讓步、日期與計數不讓步）、多行截斷給摘要（N×1lh 預留讓單欄時短卡片也不矮一截）、overflow-wrap: anywhere 給網址雜湊檔名（截掉就失去意義）。flex／grid 子項每一層都要 min-inline-size: 0，否則省略號永遠不出現而是撐破版面（本份例頁初版就這樣把主欄撐到 1573px，被 _cs-claims 抓到）。原站實測 node scripts/_td-origin-2026-10-26.mjs：6 頁 × 2 寬，真實內容下多行只有 3 個真的被截（拿掉 line-clamp 後 3/3 變高）——截斷是內容變長時的保險，用現有內容量不出來，所以另做 6 倍文字壓力測試；⚠ 兩次跑的壓力數字不同（lazy 區塊時序），不拿單次數字當結論。bundle 實測 node scripts/_cs-claims-2026-10-26.mjs 22/22（兩頁 × 1280／768／390）、負向控制 bash scripts/_cs-negctl-2026-10-26.sh 8/8。overflow-truncated 第 1 份（1/2）。'
colors:
  # 原站 --display-onlight-* 與 draft palette；只有淺色
  primary: "#C83A2A"
  secondary: "#0F66AE"
  tertiary: "#E34432"
  neutral: "#5E6A6C"
  background: "#FEFDFC"
  text: "#25221E"
  ink: "#25221E"
  muted: "#5E6A6C"
  surface: "#F9F7F6"
  surfaceAlt: "#F4FBF7"
  border: "#E5E3E1"
  onPrimary: "#FFFFFF"
  focus: "#1F60C2"
typography:
  # 原站 Inter／Graphik 不內嵌（.no-webfonts），用原站堆疊的退路
  h1:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 55px
    fontWeight: 600
    lineHeight: 63.25px
  h2:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 32px
    fontWeight: 600
    lineHeight: 40px
  h3:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 600
    lineHeight: 25.2px
  p:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 31.5px
  body:
    fontFamily: '"Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 31.5px
spacing:
  # 原站 --space-N（N＝px 數）
  base: 4px
  s4: 4px
  s8: 8px
  s12: 12px
  s16: 16px
  s24: 24px
  s32: 32px
  s48: 48px
  s64: 64px
rounded:
  s: 6px
  m: 8px
  l: 15px
  full: 9999px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.m}"
    padding: 9px 14px
  card:
    backgroundColor: "#FFFFFF"
    textColor: "{colors.text}"
    rounded: "{rounded.l}"
    padding: 24px
---

> **內容的長度不是設計師能決定的。**
> 設計師能決定的是：放不下的時候，誰讓步、讓多少、讀者怎麼拿回全文。

拆解自 [todoist.com](https://api.example.com/)，擷取 2026-10-26。
風格分類 `overflow-truncated` —— **新分類，第 1 份（1/2）**。bundle 名 `clamp-shelf`。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/clamp-shelf/README.md`。

## 機制（原站逐字，captures/todoist/styles.css）

```css
/* 行數已經是 token 的兩條 */
._highlightedExcerpt_3jp5z_116 { --lines: 5; -webkit-line-clamp: var(--lines);
  block-size: calc(var(--lines) * var(--font-size) * var(--line-height)); display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; }
._FeatureCard_1nppj_1 { --line-clamp-count: 4; }
._FeatureCard_1nppj_1 h3, ._FeatureCard_1nppj_1 p { -webkit-line-clamp: var(--line-clamp-count); -webkit-box-orient: vertical; display: -webkit-box; overflow: hidden; }
._FeatureCard_1nppj_1 h3 { --line-clamp-count: 1; }

/* 其餘寫死的 7 條（節選） */
.blog-card-paragraph { text-wrap: balance; -webkit-line-clamp: 2; … }
._card_w937s_1 ._text_w937s_43 ._description_w937s_74 { -webkit-line-clamp: 3; … }
.setup-description { text-overflow: ellipsis; -webkit-line-clamp: 3; … }

/* 單行：用 inline-size: 100px ＋ flex: 1 1 0 繞過 flex 子項的 min-width:auto */
._adjacent_171l3_65 ._title_171l3_23 { white-space: nowrap; text-overflow: ellipsis; flex: 1 1 0%; inline-size: 100px; overflow: hidden; }
```

## 特徵 CSS（bundle 版）

```css
:root { --cs-lines-label: 1; --cs-lines-blurb: 2; --cs-lines-summary: 3; --cs-lines-feature: 4; --cs-lines-excerpt: 5; }
.cs-ellipsis { min-inline-size: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.cs-clamp { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: var(--lines, 2); line-clamp: var(--lines, 2); overflow: hidden; }
.cs-clamp--reserve { min-block-size: calc(var(--lines, 2) * 1lh); }
.cs-clamp[data-expanded="true"] { -webkit-line-clamp: unset; line-clamp: none; }
.cs-breakable { overflow-wrap: anywhere; }
.cs-card--blurb .cs-card__body { --lines: var(--cs-lines-blurb); }
.cs-task__body { flex: 1; min-inline-size: 0; }
.cs-task__date { flex: none; }
@media print { .cs-clamp { -webkit-line-clamp: unset; line-clamp: none; display: block; } .cs-ellipsis { white-space: normal; overflow: visible; } }

/* 探針槽位 */
.cs-btn, .btn, [data-comp="button"] { background: #c83a2a; color: #fff; border-radius: 8px; padding: 9px 14px; font-weight: 600; }
.cs-btn:active { transform: scale(.97); }
.cs-card, .card, [data-comp="card"] { background: #fff; border: 1px solid rgba(37, 34, 30, .12); border-radius: 15px; padding: 24px; box-shadow: 0 1px 0 #25221e0a; }
.cs-card:hover { box-shadow: 0 6px 24px 0 #0000003d; }
:focus-visible { outline: 2px solid #1f60c2; outline-offset: 2px; }
```

## 三條紅線

1. **不准用 JS 截字**（`str.slice(0, 40) + "…"`、clamp.js、shave）—— 全文會從 DOM 消失，螢幕閱讀器、Ctrl+F、複製全部拿不到；截點是字數不是寬度，換字型就錯。`_cs-claims` ⑤ 靜態掃描＋②「與原始檔逐字相同」
2. **元件不寫行數數字**，只宣告內容角色（`--lines: var(--cs-lines-*)`）—— `_cs-claims` ⑤ 掃 components.css
3. **flex／grid 子項每一層都 `min-inline-size: 0`** —— 少一層，省略號就變成撐破版面

## Do / Don't

| ✅ | ❌ |
|---|---|
| 三段搶寬時明講誰讓步（任務名 ellipsis、日期 `flex: none`）| 每段都寫 ellipsis —— 日期被截成「Oc…」 |
| 網址、雜湊、檔名用 `overflow-wrap: anywhere` | 對網址用 ellipsis —— 讀者拿到的是不能用的半截字串 |
| 只有真的被截才補 `title`、才顯示「展開」| 每個 `.cs-ellipsis` 都掛 title —— 沒截的也跳提示，重複且吵 |
| 紙上解除截斷 | 印出「…」—— 紙上沒有 hover、沒有展開 |

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| `sampleHealth` 按鈕 5（rawButtonHints 94）| 不是過少；首頁 CTA「免費加入」兩種尺寸 ＋ 播放（draft components.buttons）| 按鈕收主 CTA 一種 |
| extract「3 個按鈕對比低於 AA」| `#e34432` 白字 4.09（python WCAG 公式）| 按鈕底換 `#c83a2a`（5.13）；`#e34432` 只留給不承載文字的裝飾 |
| `--display-onlight-secondary: #1a2d31a3`（64% 透明）| 疊在 `#fefdfc` 用 `#6c787a` 近似算 4.49 | 不透明 `#5e6a6c`（5.51）—— 被截的多半就是次要文字 |
| styles.css 裡 `.osano-cm-*` 的 ellipsis 2 條 | Osano cookie 同意框（第三方）| 不收；上方「7 條第一方單行」已扣 |
| verify 第一次 box-shadow 紅 | computed shadows 第 1 名 `0 1px 0 rgba(37,34,30,.04)` ×5 = `--shadow-card-idle`（`._card_18g3y` 靜止態）—— 我第一版漏收 | 補進 `.cs-card` 與 token `--cs-shadow-idle` |
| verify body 字級 16px／行高 1 | 原站 `body { min-height: 100vh; line-height: 1 }`（reset，styles.css 兩處）；內文樣式寫在 `.text--body-*` class 上（`--body-base-font-size` 17–18px／`--body-base-line-height` 1.75）| 照 `.text--body-base` 做；body 紅燈不補（比對的是 reset 值）|
| extract「18 組自訂動畫」| marquee／fadeIn／osano 等，與截斷無關 | 不收（G-90）|
| 原站 Inter／Graphik 字型 | 自家托管；Graphik 為商用字型 | 不內嵌，`.no-webfonts`，用原站堆疊的 Helvetica Neue 退路 |
| 首頁 page.html 對到的截斷 class 只有 2 種（tile-body／blog-card-paragraph）| 其他卡片在 /integrations、/features、/productivity-methods（curl 逐頁數 class）| 原站實測改跑 6 頁 |
