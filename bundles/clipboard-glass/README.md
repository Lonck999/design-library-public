# clipboard-glass

> **Glassmorphism 風格**：半透明玻璃面板疊在模糊漸層背景上，使用 `backdrop-filter: blur()` 創造深度與層次感。來源為 Mac 剪貼簿管理軟體 [Supaste](https://api.example.com) 的行銷頁面。

風格分類：`glassmorphism`。

## 特徵辨識

這份 bundle 辨識度來自**四層玻璃效果**：

1. **模糊漸層背景** — `filter: blur(50px)` 搭配藍紫漸層（`#190096` → `#0080FF` → `#78D2FF`），作為整個畫面的視覺底層
2. **半透明白色面板** — `background: rgba(255,255,255,0.2)` + `backdrop-filter: blur(10px)`，是主要的內容載體
3. **內部光澤** — 多層 inset box-shadow 模擬玻璃折射的高光與深度
4. **白色半透明邊框** — `border: 1px solid rgba(255,255,255,0.6)` 增加邊緣清晰度

⚠ **glassmorphism 需要「忙碌」的背景**。純色背景上 `backdrop-filter` 沒有東西可模糊，整個效果消失。

## 技術需求

- **backdrop-filter 支援**：所有現代瀏覽器都支援，但 Safari 需要 `-webkit-backdrop-filter` 前綴
- **效能考量**：`backdrop-filter` 會在每幀重新算繪，避免用在 fixed/sticky + 大面積元素上
- **Fallback**：不支援時可降級為不透明背景 + 外部 drop-shadow

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
```

## 圓角階梯

| Token | 值 | 用途 |
|---|---|---|
| `--radius-sm` | `4px` | 小元件內角 |
| `--radius-md` | `8px` | 按鈕、輸入框 |
| `--radius-lg` | `12px` | 卡片內容區 |
| `--radius-xl` | `20px` | 主按鈕 CTA |
| `--radius-2xl` | `30px` | 大型玻璃面板 |

## 字距調整（關鍵特徵）

原站標題使用**極緊字距**：

| 元素 | letter-spacing |
|---|---|
| h1 | `-0.02em` |
| h2 | `-0.05em` (= `-3px` at 60px) |
| h3 | `-0.05em` |
| h4 | `-0.05em` |

這種極緊字距是 Inter Display 的設計特性，換成一般 Inter 或其他字體時需要調整。

## Do's and Don'ts

✅ **Do**
- 放在漸層或圖片背景上使用
- 使用多層半透明面板創造 z-depth
- 用 inset shadow 增加玻璃厚度感
- 保持內容簡潔，避免密集文字

❌ **Don't**
- 用在純白或純色背景上
- 疊超過 3 層玻璃面板（效能）
- 在 blur 上再放 blur
- 用於資料密集的表格 UI

## 可及性注意

**對比度在 glassmorphism 是真正的挑戰**：背景持續變化，文字對比不穩定。

本 bundle 的解法：
1. 主文字用純黑 `#000000`（對比 21:1 on 白底）
2. 玻璃面板內用白底區塊包住文字
3. 深色區域用純白文字 `#FFFFFF`

## 動畫資源（可複製）

原站的 CSS 動畫全部可複製：

```css
/* 載入旋轉 */
@keyframes __framer-loading-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 圓形文字旋轉（順時針） */
@keyframes circularTextRotateCW {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

/* 圓形文字旋轉（逆時針） */
@keyframes circularTextRotateCCW {
  from { transform: rotate(0deg); }
  to { transform: rotate(-360deg); }
}

/* 徽章光澤掃過 */
@keyframes shine-sweep {
  0%   { transform: translateX(-100%) rotate(45deg); }
  50%  { transform: translateX(0%) rotate(45deg); }
  100% { transform: translateX(100%) rotate(45deg); }
}
```
