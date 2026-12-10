# Clay Kit

> 新擬態風格：元件與背景同色，像從軟黏土上「擠」出來的質感。
> 用於設定頁、儀表板、工具介面，或任何使用者會長時間停留調整參數的場合。

---

## 這套系統在做什麼

**元件和背景是同一個顏色。深度完全來自陰影。**

這是新擬態（Neumorphism）的核心規則。不用色差、不用邊框、不用分隔線
來區分元件與背景，而是假設有一道固定的光源（左上角），
讓元件像從一塊軟塑膠或黏土上「擠」出來。

| 一般卡片 | 新擬態卡片 |
|---|---|
| 卡片比背景亮/暗 | **卡片 = 背景，同色** |
| 單向陰影 | 亮暗兩道，方向相反 |
| 邊框分隔 | 沒有邊框 |
| 陰影模糊 4-8px | **6-12px，更柔** |

核心公式（原站實測，出現 166 次）：

```css
border-radius: 30px;
background: #E6E7EE;
box-shadow:  3px  3px 6px #B8B9BE,
            -3px -3px 6px #FFFFFF;
```

### 與 Soft Relief 的差異

同樣是新擬態，但風格傾向不同：

| 維度 | Soft Relief | Clay Kit |
|---|---|---|
| 來源 | neumorphism.io | Themesberg |
| 底色 | 純灰 #E0E0E0 | 藍灰 #E6E7EE |
| 陰影強度 | 強（20-60px） | 輕（3-6px） |
| 圓角 | 50px | 30px |
| 色調 | 暖灰 | 冷藍 |
| 適合場景 | 視覺主導的工具 | 資訊密集的面板 |

---

## ⚠️ 可及性：這個風格的天花板

新擬態的識別來自「同色 + 柔陰影」，但這正是它的問題來源：
**對比極低**。

本 bundle 的解法：

1. **主要行動按鈕用實心底**（`.ck-btn--primary`），不用新擬態
   - 新擬態按鈕的文字對比約 7，但視覺層次弱
   - 實心藍底白字對比 5.32，而且一眼就看到
   
2. **文字色用深藍灰**（#31344B / #44476A），不用純黑
   - 在 #E6E7EE 上對比 9.88 / 7.23，遠超 WCAG AA

3. **深色模式的立體感會變弱**
   - 亮陰影在深色底上幾乎不可見
   - 這是這個風格的物理限制，不是 bug
   - 如果你的產品必須支援深色模式，這套風格可能不是最好選擇

---

## 語氣與文案原則

新擬態是「安靜的科技感」，不是「冷冰冰的工業風」：

- **用溫和的動詞**。「存檔」不是「提交」，「調整」不是「設定」
- **按鈕文字要短**。視覺已經柔和了，文字不要再長
- **錯誤訊息要建設性**。「請輸入有效的電子郵件」不是「格式錯誤」

分寸拿捏：**質感可以很軟，語氣不能軟弱**。
「稍後再試」比「系統繁忙請諒解」好。

---

## 視覺基礎

### 色彩

主色調是帶藍調的淺灰 #E6E7EE，比純灰更現代。

| 用途 | 變數 | 值 |
|---|---|---|
| 背景 / 元件 | `--color-bg` | #E6E7EE |
| 陰影深色 | `--color-shadow-dark` | #B8B9BE |
| 陰影亮色 | `--color-shadow-light` | #FFFFFF |
| 標題文字 | `--color-ink` | #31344B |
| 內文文字 | `--color-ink-soft` | #44476A |
| 品牌藍 | `--color-primary` | #2D4CC8 |

### 陰影（核心）

三組預設陰影變數，**不要自己寫 box-shadow**：

```css
/* 凸起（預設） */
box-shadow: var(--shadow-raised);

/* 強凸起（卡片） */
box-shadow: var(--shadow-raised-lg);

/* 內陷（按下狀態） */
box-shadow: var(--shadow-inset);
```

### 圓角

新擬態偏好大圓角，但 Themesberg 提供更多選項：

| 用途 | 變數 | 值 |
|---|---|---|
| 小元素 | `--radius-sm` | 4px |
| 一般 | `--radius-md` | 8px |
| 卡片 | `--radius-lg` | 16px |
| **新擬態標準** | `--radius-xl` | 30px |
| 膠囊 | `--radius-pill` | 9999px |

### 字體

Nunito Sans — 幾何無襯線，圓潤的字母形狀配合新擬態的柔和感。

```css
font-family: 'Nunito Sans', system-ui, -apple-system, sans-serif;
```

---

## 圖示系統

不綁定任何圖示庫。用 emoji、SVG、或任何圖示字體都可以。

圖示容器：

```html
<div class="ck-icon-circle">🎨</div>
<div class="ck-icon-circle ck-icon-circle--lg">🚀</div>
```

---

## 字型來源與替代

| 字體 | 來源 | 說明 |
|---|---|---|
| 系統字體 | 本機 | 使用 system-ui 堆疊，零載入 |

⚠ **原站使用 Nunito Sans**，本 bundle 改用系統字體以避免外部依賴。
system-ui 在各平台會解析到：

- macOS/iOS: SF Pro / SF UI
- Windows: Segoe UI
- Android: Roboto

這些都是圓潤的無襯線字體，視覺效果與 Nunito Sans 接近。

---

## 目錄索引

```
clay-kit/
├── README.md             ← 你在這裡
├── styles.css            ← 主入口，import 這個就好
├── tokens/
│   ├── fonts.css         @font-face 宣告
│   ├── colors.css        色彩（含深淺主題）
│   ├── typography.css    字級階梯
│   ├── spacing.css       間距與圓角
│   └── motion.css        動畫與 transition
├── components/
│   ├── components.css    元件樣式
│   └── components.bundle.js   元件 JS（UMD）
├── examples/
│   └── ui-kit.html       元件展示板
└── assets/fonts/         內嵌字型
```

---

## 快速開始

```html
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
  <link rel="stylesheet" href="styles.css">
</head>
<body>
  <button class="ck-btn">預設按鈕</button>
  <button class="ck-btn ck-btn--primary">主要行動</button>
  
  <script src="components/components.bundle.js"></script>
  <script>
    // 用 JS 產生元件
    document.body.innerHTML += ClayKit.Button({ 
      text: '動態按鈕', 
      variant: 'primary' 
    });
    
    // 切換主題
    ClayKit.theme.toggle();
  </script>
</body>
</html>
```

---

## 元件清單

| 元件 | 變體 | 說明 |
|---|---|---|
| Button | default, primary, success, danger, sm, lg, pill | 主要用新擬態，重要行動用實心 |
| Card | — | 凸起卡片，含 header / body / footer |
| Input | — | 內陷輸入框 |
| Toggle | on, off | 開關 |
| Avatar | sm, lg | 圓形頭像 |
| Badge | primary, success, danger | 標籤 |
| Progress | — | 進度條（內陷軌道 + 實心條） |
| IconCircle | sm, lg | 圖示容器 |

### JS API

```javascript
// 回傳 HTML 字串
ClayKit.Button({ text: '按鈕', variant: 'primary' });
ClayKit.Card({ title: '標題', body: '<p>內容</p>' });
ClayKit.Input({ label: '姓名', placeholder: '請輸入' });

// 回傳 DOM 節點
ClayKit.create.Button({ text: '按鈕' });

// 主題
ClayKit.theme.current();   // 'light' | 'dark'
ClayKit.theme.set('dark'); // 設定
ClayKit.theme.toggle();    // 切換
ClayKit.theme.restore();   // 從 localStorage 還原
```

---

## Do's and Don'ts

### ✓ Do

```css
/* 用陰影變數，不要自己寫 */
.my-element {
  box-shadow: var(--shadow-raised);
}

/* 元件用 --color-surface（同底色） */
.my-card {
  background: var(--color-surface);
}

/* 主要行動用實心按鈕 */
<button class="ck-btn ck-btn--primary">立即購買</button>
```

### ✗ Don't

```css
/* ✗ 不要自己寫陰影值 */
.my-element {
  box-shadow: 3px 3px 6px gray, -3px -3px 6px white;
}

/* ✗ 不要給元件加背景色差 */
.my-card {
  background: white; /* 破壞新擬態 */
}

/* ✗ 不要用邊框區分元件 */
.my-card {
  border: 1px solid #ccc; /* 破壞新擬態 */
}

/* ✗ 次要行動不要用實心 */
<button class="ck-btn ck-btn--primary">取消</button> <!-- 主次不分 -->
```

---

## 來源

- **原站**：https://api.example.com/neumorphism-ui/
- **擷取日期**：2026-09-03
- **授權**：MIT License
- **風格分類**：neumorphism

### 擷取數據

| 項目 | 值 |
|---|---|
| 元素數 | 2793 |
| 按鈕樣本 | 14 |
| 卡片樣本 | 10 |
| CSS 變數 | 46 |
| 陰影模式 | 5 種 |

---

## 補充說明

### 深色模式

⚠ **原站 (probe-theme) 實測 dualTheme: false。**
深色模式是本 bundle 補的，不是從原站拆出來的。

深色版的設計考量：

1. **底色用 #2F3542**（較亮的深灰），不是純黑
   - 純黑沒有空間讓亮陰影浮出來
   
2. **亮陰影用 #3D4452**（稍亮灰），不是白色
   - 白色在深色底上太刺眼
   
3. **立體感會比淺色版弱**
   - 這是物理限制，不是 bug
   - 建議優先使用淺色模式

### 與 neumorphism.io 的關係

neumorphism.io 是一個 CSS 產生器，讓你調參數產出陰影。
Themesberg Neumorphism UI 是基於它做的完整 UI Kit。

本 bundle 從 Themesberg 拆解，所以有更完整的元件系統，
但核心陰影公式是一樣的。

---

*Clay Kit — 新擬態風格 UI Kit*
*從 Themesberg Neumorphism UI 拆解並擴充*
