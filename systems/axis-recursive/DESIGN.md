---
name: Axis Recursive
description: 五軸可變字型驅動的排版系統——階層由連續軸值表達，不是離散字重名
version: 1.0.0
bgOverride: "#FFFFFF"
bgOverrideWhy: "capture 的 effectiveBackground 取到 div.container-fluid 的 #000000（depth 2, persistence 6/7）——那是滿版黑底字樣展示區，整趟捲動都佔住取樣點。但 computed.json 的 bodyBackground 是 rgb(255,255,255)，probe-theme.mjs 也獨立判定 bg #FFFFFF / isDark false / from body。滿版展示區不等於頁面底色。"
inkOverride: "#212529"
inkOverrideWhy: "自動判定取到 #0050FF（主色）——那是 hero 巨型藍字的面積權重結果，不是內文色。probe-theme.mjs 獨立量到 body 繼承色 #212529，內文與連結的實測 color 也都是 rgb(33,37,41)。"
colors:
  background: "#FFFFFF"
  foreground: "#212529"
  primary: "#0050FF"
  secondary: "hsl(220, 5%, 40%)"
  muted: "hsl(220, 5%, 95%)"
  border: "hsl(220, 5%, 80%)"
  # 反轉區塊的底色 —— 原站滿版黑底字樣展示區（div.container-fluid）。
  # ⚠ 這不是 dark mode，原站 dualTheme: false。
  invert: "#000000"
typography:
  # 下列數值全部來自 captures/axis-recursive/computed.json 的實測。
  # ⚠ fontWeight 記的是「wght 軸值」，不是字重名稱。
  #   830 與 425 是原站實際用過的非整數刻度 —— 連續軸才有的檔位。
  h1:
    fontFamily: Recursive
    fontSize: 168px
    fontWeight: "830"
    lineHeight: "1.05"
  h2:
    fontFamily: Recursive
    fontSize: 48px
    fontWeight: "800"
    lineHeight: "1.2"
  h3:
    fontFamily: Recursive
    fontSize: 20px
    fontWeight: "700"
    lineHeight: "1.2"
  h4:
    fontFamily: Recursive
    fontSize: 15px
    fontWeight: "500"
    lineHeight: "1.5"
  body:
    fontFamily: Recursive
    fontSize: 15px
    fontWeight: "400"
    lineHeight: "1.6"
  link:
    fontFamily: Recursive
    fontSize: 15px
    fontWeight: "400"
    lineHeight: "1.6"
  code:
    # 同一個字型檔，MONO 軸推到 1。不是換 family。
    # 實測 11.2px / lh 24px（= 2.14）—— 原站 code 行高很鬆，照實記。
    fontFamily: Recursive
    fontSize: 11.2px
    fontWeight: "400"
    lineHeight: "2.14"
  ui-label:
    # ⚠ verify 把 ui-label 比對到原站的 button（15px / wght 700 / lh 1.6）。
    # 照實記按鈕的值，不要另編一組小字級 —— 原站沒有那個樣本。
    fontFamily: Recursive
    fontSize: 15px
    fontWeight: "700"
    lineHeight: "1.6"

scales:
  fontFamily:
    base: "'Recursive', ui-sans-serif, system-ui, sans-serif"
    # ⚠ 沒有第二個 family。等寬由 MONO 軸達成，不是另一個字型。
    mono: "'Recursive', ui-sans-serif, system-ui, sans-serif"
  # 🔴 這不是字重表，是 wght 軸上的取樣刻度。中間值一樣合法。
  fontWeight:
    light: "300"
    book: "400"
    nudge: "425"
    medium: "500"
    semi: "600"
    bold: "700"
    heavy: "800"
    display: "830"
    black: "900"
    max: "1000"
  # 五個軸的區間 —— 本系統的真正尺標
  axes:
    MONO: "0 – 1"
    CASL: "0 – 1"
    wght: "300 – 1000"
    slnt: "0 – -15"
    CRSV: "0 / 0.5 / 1"
  fontSize:
    xs: "11px"
    sm: "13px"
    base: "15px"
    lg: "20px"
    xl: "48px"
    2xl: "120px"
    3xl: "168px"
  lineHeight:
    tight: "1.05"
    snug: "1.2"
    base: "1.6"
    loose: "1.75"
spacing:
  3xs: "2px"
  2xs: "4px"
  xs: "8px"
  sm: "12px"
  base: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "72px"
  4xl: "112px"
rounded:
  none: "0"
  sm: "3px"
  md: "5px"
  lg: "16px"
  pill: "999px"
components:
  button:
    variants:
      default:
        backgroundColor: primary
        textColor: "#FFFFFF"
        rounded: pill
        padding: "4px 16px"
      ghost:
        backgroundColor: transparent
        textColor: primary
        rounded: pill
        padding: "4px 16px"
  input:
    backgroundColor: background
    textColor: foreground
    rounded: sm
    padding: "8px 12px"
  slider:
    trackColor: "#BDBDBD"
    thumbColor: "#666666"
    trackHeight: "1px"
    thumbHeight: "12px"
---

# Axis Recursive

## 設計哲學

**一個字型檔，五個連續軸，零個字重名。**

原站是 Recursive Sans & Mono 的官方樣本站，整個視覺語言就建立在
「字體個性是連續變數」這件事上。頁面正中央放著五支滑桿，拖動任何一支，
全頁的字立刻連續變形 —— 不是切換到另一個字型檔，而是同一個輪廓在軸上移動。

這份主題把那個機制抽成可複用的 token 層。全站唯一的字體出口是：

```css
* {
  font-variation-settings:
    'MONO' var(--ar-mono),
    'CASL' var(--ar-casl),
    'wght' var(--ar-wght),
    'slnt' var(--ar-slnt),
    'CRSV' var(--ar-crsv);
}
```

元件只改這五個變數，永遠不碰 `font-family`、不寫 `font-weight`。

### 三條規則

1. **字級 → 軸值反向補償。** `h1` 用 `wght 830`（原站實測，不是 800 也不是 900），
   `small` 反而加重到 `450` 才與 `400` 的內文視覺等重。大字不需要那麼重就夠顯眼，
   小字反而要加重才站得住 —— 靜態字型只有 400/700 兩個選擇，做不到這件事。
2. **角色 → MONO / CASL 軸。** `code` 把 MONO 推到 1，`blockquote` 把 CASL 推到 1
   並帶 slnt −5。換的是身分，不是字型檔。
3. **狀態 → 軸值過渡。** `a:hover` 是 `wght 400 → 600` 的連續補間；
   `[aria-current="page"]` 切 `MONO 1`，讓目前頁的字寬固定、位置不跳動。

## 特徵 CSS

```css
/* 🔴 沒有 @property 的話，軸值動畫會階梯式跳動而不是連續補間。
   這是「連續軸」能否成立的關鍵，不是可選的最佳化。 */
@property --ar-wght { syntax: '<number>'; inherits: true; initial-value: 400; }
@property --ar-casl { syntax: '<number>'; inherits: true; initial-value: 0; }
@property --ar-slnt { syntax: '<number>'; inherits: true; initial-value: 0; }
@property --ar-mono { syntax: '<number>'; inherits: true; initial-value: 0; }
@property --ar-crsv { syntax: '<number>'; inherits: true; initial-value: 0.5; }

@keyframes ar-axis-shift {
  0%   { --ar-wght: 380; --ar-casl: 0; --ar-slnt: 0;  }
  50%  { --ar-wght: 820; --ar-casl: 1; --ar-slnt: -8; }
  100% { --ar-wght: 380; --ar-casl: 0; --ar-slnt: 0;  }
}

/* 連結：hover 不換色階也不換字重名，是軸值滑過去 */
a { transition: font-variation-settings 160ms ease, color 160ms ease; }
a:hover { --ar-wght: 600; }

/* 數字用等寬軸 —— 滑桿讀數跳動時寬度不變 */
.ar-slider__value { --ar-mono: 1; font-variant-numeric: tabular-nums; }

/* 半等寬：0.5 —— 靜態字型不存在的中間狀態 */
.ar-semi { --ar-mono: 0.5; }

/* 🔴 按鈕的 2px 透明邊框不是裝飾，是佈局承諾（原站實測
   border: 2px solid rgba(0,0,0,0)）：實心與外框兩種變體共用同一個
   外框尺寸，切換時不會位移一像素。 */
.ar-btn, .btn, button {
  border: 2px solid transparent;
  border-radius: 999px;
}
.ar-btn--ghost {
  border: 2px solid var(--ar-accent);
  background: transparent;
}

/* 面板、欄位、標籤的 1px 分隔線（第一方 --gray3 hsl(220,5%,80%)）*/
.ar-axis-panel, .ar-input, .ar-tag, .ar-card,
.panel, .card, .input, .figure, .dialogue {
  border: 1px solid hsl(220, 5%, 80%);
}
```

## Warning 處置（G-3：每一條都要交代）

| Warning | 處置 |
|---|---|
| 按鈕樣本只有 1 個（<5）| **查證後接受。** `grep` 確認 page.html 有 0 個帶連字號自訂標籤、0 個 `attachShadow` —— 不是 Web Components 藏起來。這是字型樣本站：15 個 range 滑桿、32 個 input、3 個 button、37 個連結。唯一樣本 `.get-rec-button` 一比一沿用，未自行擴充變體造型 |
| 卡片樣本 0 個 | **查證後接受。** `grep -c "<article"` = 0，原站真的沒有卡片。`.ar-card` 標記為**推導非量測**，README 與 ui-kit 都明寫 |
| 間距基數 8px 信心 0.55 | **已知問題，走繞過。** KNOWN-ISSUES 2026-09-10 OPEN：`extract.mjs` 在 px 空間找 GCD，rem-based 系統必然失準。改讀第一方變數 `--padding-unit: 1rem`、`--nav_height: 3rem`，尺標本身是規則的 |
| probe「舊格式無 probedAt」| 資料欄位齊全可用（多頁面 2 頁、互動 1 元件），本輪四支 probe 皆重跑過 |
| 雙主題：單一主題 | 原站 `dualTheme: false`。`[data-scheme="invert"]` 是**反轉區塊**不是 dark mode，已在 colors.css 與 README 標註 |
| 14 組自訂動畫「務必寫進特徵 CSS」| **拒絕照做。** 其中 `blink-181`/`blink-182`/`progress-bar-stripes`/`fadein` 等屬 Bootstrap 與樣板殘留，與字體語言無關（G-7 來源污染）。只重製軸值位移 `ar-axis-shift` |
| 使用 three.js | JS 動畫抓不到，本 bundle 不重現 3D 部分，改用純 CSS 的軸值補間表達同一個「連續變形」概念 |

## Do's and Don'ts

### ✓ Do

- 要改字體個性時**改那五個變數**，用 `.ar-mono` / `.ar-casual` / `.ar-slant` 等工具類組合
- 需要「比 400 重一點但不到 500」時直接寫 `--ar-wght: 425` —— 連續軸就是為此存在
- 數字、代號、目前頁導覽用 `--ar-mono: 1`，讓寬度不隨內容跳動
- 一定要保留 `@supports not (font-variation-settings: ...)` 的回退區塊

### ✗ Don't

- **不要寫 `font-weight: 700`。** 那會繞過整個軸系統，而且瀏覽器可能再合成一次假粗體
- **不要為了等寬換 `font-family: monospace`。** MONO 軸就是做這件事的
- **不要用 `font-style: italic`。** 用 `--ar-slnt: -12`，那是字型設計師畫出來的真傾斜
- **不要刪 `@property` 宣告。** 刪了軸值動畫會變成階梯跳動
- **不要把 `[data-scheme="invert"]` 當深色模式用** —— 原站沒有深色模式
- **不要拿 `.ar-card` 當卡片語言的參考** —— 它是推導出來的，原站沒有卡片
