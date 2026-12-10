---
name: Typing Mono
description: 極簡打字測試介面——深色底、全等寬字、黃色強調色
version: 1.0.0
colors:
  background: "#323437"
  foreground: "#D1D0C5"
  primary: "#E2B714"
  secondary: "#646669"
  muted: "#2C2E31"
  error: "#CA4754"
typography:
  # ⚠ 本區塊 2026-09-09 由「分類式」改為「階層式」。
  # 原本寫成 fontFamily/fontWeight/fontSize/lineHeight 四個分類，
  # 但 verify.mjs 讀的是「每個排版階層一個 key」（28 份裡其餘 27 份都是階層式）。
  # 舊格式導致探針頁產生 [data-typo="fontFamily"] 這種節點，
  # 於是報告的 item 名稱是欄位名而非階層名，四項全部拿去跟原站的 a 比對。
  # ⚠ 舊格式還有一個 YAML 重複鍵：lineHeight 出現兩次，
  #   前者 {body:1.25, heading:1} 被後者 {tight,base,relaxed} 靜默整組覆蓋。
  #
  # 下列數值全部來自 captures/monkeytype/computed.json 的實測，未自行推導。
  h1:
    fontFamily: Lexend Deca
    fontSize: 32px
    fontWeight: "400"
    # ⚠ 原站實測就是 0px（非缺值）——標題靠 margin 控間距，不是 line-height
    lineHeight: "0"
  body:
    fontFamily: Roboto Mono
    fontSize: 16px
    fontWeight: "400"
    lineHeight: "1.25"
  link:
    fontFamily: Lexend Deca
    fontSize: 16px
    fontWeight: "400"
    lineHeight: "1.25"
  ui-label:
    fontFamily: Roboto Mono
    fontSize: 12px
    fontWeight: "400"
    lineHeight: "1.25"

# 尺標與字重的原始清單保留於此，供 bundle 產生 token 用。
# ⚠ 這些不是「排版階層」，不要放回 typography: 底下 —— 見上方說明。
scales:
  fontFamily:
    base: '"Roboto Mono", ui-monospace, monospace'
    display: '"Lexend Deca", system-ui, sans-serif'
  fontWeight:
    normal: "400"
    medium: "500"
  fontSize:
    xs: "12px"
    sm: "14px"
    base: "16px"
    lg: "20px"
    xl: "24px"
    2xl: "32px"
  lineHeight:
    tight: "1"
    base: "1.25"
    relaxed: "1.5"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  base: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
rounded:
  none: "0"
  sm: "2px"
  md: "8px"
  lg: "12px"
components:
  button:
    variants:
      default:
        backgroundColor: transparent
        textColor: secondary
        rounded: md
        padding: "8px 12px"
      active:
        backgroundColor: transparent
        textColor: primary
  panel:
    backgroundColor: muted
    rounded: lg
    padding: base
  input:
    backgroundColor: muted
    textColor: foreground
    rounded: md
    padding: "8px 12px"
---

# Typing Mono

> 極簡打字測試介面——深色底、全等寬字、黃色強調色、游標閃爍動畫。

拆解自 [monkeytype.com](https://api.example.com)（2026-09-03）。

## 設計哲學

Monkeytype 是一個專注於打字體驗的工具，設計語言反映了這一點：

1. **全等寬** — 整個介面都用 monospace，像是在終端機裡打字
2. **極簡導覽** — 按鈕沒有背景、沒有邊框，只靠 hover 變色
3. **暖色調** — 文字不是冷白 `#FFFFFF`，而是帶米黃的暖白 `#D1D0C5`
4. **游標閃爍** — 核心動畫，有平滑和硬切兩種風格

## 特徵 CSS

決定這套系統「味道」的 CSS，無法用標準 token 表達：

```css
/* 游標閃爍 — 平滑漸變 */
@keyframes tm-caret-smooth {
  0%, 100% { opacity: 0; }
  50% { opacity: 1; }
}

/* 游標閃爍 — 硬切 */
@keyframes tm-caret-hard {
  0%, 50% { opacity: 1; }
  51%, 100% { opacity: 0; }
}

/* 錯誤抖動 */
@keyframes tm-shake {
  0% { transform: translateX(2px); }
  50% { transform: translateX(-2px); }
  100% { transform: translateX(2px); }
}

/* 載入條 */
@keyframes tm-loader {
  0% { transform: translateX(-100%) scaleX(0); }
  50% { transform: translateX(0) scaleX(1); }
  100% { transform: translateX(100%) scaleX(0); }
}

/* 游標樣式 */
.tm-caret, [data-comp="caret"] {
  display: inline-block;
  width: 2px;
  height: 1.2em;
  background-color: #E2B714;
  vertical-align: text-bottom;
  animation: tm-caret-smooth 1s ease infinite;
}

/* 打字區域 */
.tm-typing-area, [data-comp="typing-area"] {
  font-family: "Roboto Mono", monospace;
  font-size: 32px;
  line-height: 1.5;
  color: #646669;  /* 待打的字是暗的 */
}

.tm-typing-area .typed { color: #D1D0C5; }  /* 打對變亮 */
.tm-typing-area .error { color: #CA4754; }  /* 打錯變紅 */

/* 按鈕 — 無背景，hover 變色 */
.tm-btn, [data-comp="button"] {
  background: transparent;
  border: none;
  color: #646669;
  padding: 8px 12px;
  border-radius: 8px;
  font-family: "Roboto Mono", monospace;
  font-size: 12px;
  cursor: pointer;
  transition: color 0.125s, background 0.125s;
}

.tm-btn:hover, [data-comp="button"]:hover {
  color: #D1D0C5;
  background: #2C2E31;
}

.tm-btn--active, [data-comp="button"].active {
  color: #E2B714;
}

/* 面板 */
.tm-panel, [data-comp="panel"] {
  background: #2C2E31;
  border-radius: 12px;
  padding: 16px;
}

/* 輸入框 */
.tm-input, [data-comp="input"] {
  background: #2C2E31;
  border: 1px solid #646669;
  border-radius: 8px;
  padding: 8px 12px;
  color: #D1D0C5;
  font-family: "Roboto Mono", monospace;
}

.tm-input:focus, [data-comp="input"]:focus {
  border-color: #E2B714;
  outline: none;
}
```

## Do's and Don'ts

### ✓ Do

- 全站使用等寬字體，包括 body text
- 按鈕用透明背景，只有 hover 時加背景
- 強調色只用在游標、active 態、重要數字
- 錯誤用紅色標記，可加抖動動畫
- 保持高對比：主文字對背景 8.05:1

### ✗ Don't

- 不要混用等寬和比例字體（除了品牌 logo）
- 不要在深底上用低飽和度的強調色
- 不要加過多裝飾——這是極簡風格
- 不要用純黑 `#000000`，用深灰 `#323437`
- 不要忘記 placeholder 要用暗色 `#646669`
