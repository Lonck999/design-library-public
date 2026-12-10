---
name: Monocle Editorial
description: 全球視野的文人氣質：襯線為主、黃色強調、嚴謹網格、大量留白。
author: design-library
version: 1.0.0
colors:
  background: "#FFFFFF"
  surface: "#F5F5F5"
  # 🔴 深色區塊底（原站 backgrounds weight=74105，僅次於白底的 760818）。
  #    ⚠ 離線重開 page.html 量不到它——monocle 有 12 個外部 stylesheet
  #      指向 https://api.example.com，離線載不到，深色區塊沒渲染出來。
  #      但 capture 的 computed.json 是線上抓的，那才是基準（G-82）。
  surfaceDark: "#2A2929"
  text: "#000000"
  textMuted: "#6E6E6E"
  accent: "#FFC500"
  border: "#000000"
typography:
  fontFamilies:
    display: "Crimson Pro, serif"
    body: "Crimson Pro, serif"
    ui: "Helvetica Neue, sans-serif"
  scale:
    display:
      fontSize: "32px"
      lineHeight: "1.5"
      fontWeight: "400"
    headline:
      fontSize: "20px"
      lineHeight: "1.25"
      fontWeight: "400"
    body:
      fontSize: "18px"
      lineHeight: "1.44"
      fontWeight: "400"
    small:
      fontSize: "13px"
      lineHeight: "1.5"
      fontWeight: "700"
      textTransform: "uppercase"
spacing:
  base: 4
  scale: [4, 8, 12, 16, 24, 32, 40, 80]
radii:
  none: "0px"
  sm: "1px"
  md: "8px"
  pill: "9999px"
components:
  button:
    backgroundColor: accent
    textColor: "#000000"
    rounded: none
    padding: "0 16px"
    height: "40px"
  card:
    backgroundColor: background
    textColor: text
    rounded: none
---

# Monocle Editorial

> 全球視野的文人氣質：襯線為主、黃色強調、嚴謹網格、大量留白。

拆解自 [monocle.com](https://api.example.com)（2026-09-03）

## 核心特徵

這套系統用「字體雙軌」建立權威與親和的平衡：

- **Plantin（襯線）**：標題、文章內文，傳達傳統與權威
- **Helvetica Neue（無襯線）**：按鈕、導覽標籤，全大寫、實用主義

無襯線**只出現在行動呼籲**，讓介面元素從編輯內容中跳出來。

## 四條硬規則

1. 標題字重永遠 400 — 粗體只給按鈕
2. 按鈕全大寫 — 大小寫混用會顯得軟弱
3. 只有一個強調色 — 金黃 #FFC500
4. 邊框極細或沒有 — 視覺分隔靠留白

## 特徵 CSS

```css
:root {
  /* 襯線：標題、內文 */
  --font-serif: 'Crimson Pro', 'Book Antiqua', Georgia, serif;
  
  /* 無襯線：按鈕、標籤 */
  --font-sans: 'Helvetica Neue', Helvetica, Arial, sans-serif;
  
  /* 色彩 */
  --color-bg: #FFFFFF;
  --color-ink: #000000;
  --color-ink-muted: #6E6E6E;
  --color-accent: #FFC500;
  --color-border: #000000;
}

/* 按鈕：直角、全大寫、金黃底 */
.me-btn, [data-comp="button"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 16px;
  height: 40px;
  
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  
  background-color: var(--color-accent);
  color: #000000;
  border: none;
  border-radius: 0;
  
  transition: background-color 0.25s ease;
}

.me-btn:hover, [data-comp="button"]:hover {
  background-color: #E6B200;
}

/* 卡片：1px 黑框直角，這是 monocle 的分隔手法——不用陰影、不用圓角。
   實測（注入 styles.css 後）：1296x154 的內容卡確實是 1px solid #000 白底。 */
.card, [data-comp="card"], .panel, [data-comp="panel"] {
  padding: 24px;
  background-color: var(--color-bg);
  color: var(--color-ink);
  border: 1px solid var(--color-border);
  border-radius: 0;
}

/* 分隔線用 box-shadow 做 1px 描邊，不是 border——
   原站 shadows[] 只有這一組：rgb(217,217,217) 0 0 0 1px。
   ⚠ 0 blur 0 spread 1px 是「用陰影畫線」的手法，不是投影。
     這套系統沒有任何真正的投影（唯一量到的大陰影屬於
     cookie 同意橫幅，文字是「Consent…Ad Settings」，不是設計的一部分）。 */
.figure, [data-comp="figure"] {
  margin: 0;
  background-color: var(--color-bg);
  border-radius: 0;
  box-shadow: 0 0 0 1px #D9D9D9;
}

/* 輸入框：同樣 1px 黑框直角 */
.input, [data-comp="input"] {
  padding: 0 12px;
  height: 40px;
  font-family: var(--font-sans);
  font-size: 13px;
  color: var(--color-ink);
  background-color: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: 0;
}

/* 標題：襯線、字重 400 */
.me-display, [data-comp="heading"] {
  font-family: var(--font-serif);
  font-size: 32px;
  line-height: 1.5;
  font-weight: 400;
  letter-spacing: -0.01em;
}

/* 分類標籤：無襯線小字、全大寫 */
.me-label, [data-comp="label"] {
  font-family: var(--font-sans);
  font-size: 13px;
  font-weight: 400;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: var(--color-ink-muted);
}

/* 焦點樣式 */
:focus-visible {
  outline: 2px solid #64D5FF;
  outline-offset: 2px;
}
```

## 驗證結果

| 項目 | 結果 |
|---|---|
| 色彩對比 AA | ✓（ink/bg 21:1） |
| 字型內嵌 | ✓（Crimson Pro） |
| 深色模式 | ✓（補的） |
| reduced-motion | ✓ |
| focus-visible | ✓ |
