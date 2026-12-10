# Optical Index

**一個字型檔，兩個連續軸，零條 `font-weight`。**

來源：[v-fonts.com](https://api.example.com/) —— 可變字型的索引站，
它自己就是用可變字型排版的（第一方 CSS 有 36 處 `font-variation-settings`，
`font-weight` 一條都沒有）。

風格分類：`variable-type`

---

## 這份 bundle 在講什麼

大部分設計系統的字重是九檔：100、200、…、900。
這一份的字重是**連續的** —— 原站實測用到 **320、360、650** 這些值，
在九檔系統裡根本寫不出來。

最直接的例子是 `h3`：

```css
h3 { font-size: 16px; font-variation-settings: 'wght' 650; }
p  { font-size: 16px; font-variation-settings: 'wght' 320; }
```

**字級一模一樣**，階層完全靠 wght 拉開。
650 卡在一個離散系統到不了的位置 —— 比 600 重、比 700 輕。

### 第二件事：opsz 跟著字級走

`opsz`（光學尺寸）是可變字型特有的軸。它的意思是
「這個字是為多大的字級設計的」：

- 小 opsz → 撐開字腔、加粗筆畫（小字才讀得到）
- 大 opsz → 收緊字距、削細筆畫（大字才不笨重）

| 階 | font-size | opsz |
|---|---|---|
| 角標 | 10px | 8 |
| meta | 12px | 12 |
| 說明 | 14px | 14 |
| 內文 | 16px | `auto` |
| 標題 | 32px | **20** ← 刻意壓住，不是一比一 |

打開 `examples/ui-kit.html` 的第一段就是這個對照 ——
五行同字級同字重，只差 opsz，肉眼就看得出差別。

---

## 用法

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = OpticalIndex.Button({ text: 'Load more' });
el.innerHTML = OpticalIndex.OpszScale();          // opsz 對照表
el.innerHTML = OpticalIndex.AxisPanel();          // 互動軸值面板
```

元件：`Page` `Header` `Nav` `Button` `AxisSlider` `AxisPanel` `Field`
`Tag` `Tags` `Entry` `Note` `Specimen` `OpszScale` `WghtScale` `Footer`

---

## 檔案

```
optical-index/
├── styles.css                     統一入口（順序不可調換）
├── tokens/
│   ├── fonts.css                  🔴 核心：軸值尺標 + 繼承規則
│   ├── colors.css                 合規化後的色票（附實算對比）
│   ├── spacing.css                em / % 為主，不凍結成 px
│   └── typography.css             🔴 識別度所在：每一階的軸值
├── components/
│   ├── components.css
│   └── components.bundle.js
├── examples/
│   ├── home.html                  索引站範例
│   └── ui-kit.html                完整元件與軸值對照
└── assets/fonts/RobotoFlex/       Roboto Flex v30（SIL OFL 1.1）
```

---

## 字型

用 **Roboto Flex v30**（SIL OFL 1.1，`assets/fonts/RobotoFlex/OFL.txt`），
不是原站的 Zeitung Variable。

原因：Zeitung 是 Schick Toikka 的商業字體，站上那份是**試用檔**，
不能重新散布。Roboto Flex 同時具備 `opsz 8–144` 與 `wght 100–1000`，
正是本 bundle 要示範的兩個軸，且授權允許打包。

**軸值尺標照抄原站實測，字型檔換成可散布的。**

⚠ 只打包了 latin / latin-ext 兩個 subset（144KB）。
需要其他語系時從 Google Fonts 補下載，`@font-face` 的
`unicode-range` 照現有格式加。

---

## 顏色的處理（必讀）

原站四個品牌色**全部低於 WCAG 4.5 對比**：

| | 白底對比 |
|---|---|
| `#3397D9` 內文藍 | 3.20 ✗ |
| `#FF0066` 標題粉 | 3.86 ✗ |
| `#999999` 灰 | 2.85 ✗ |
| 白字配 `#FF0066` 底 | 3.86 ✗ |

它是字型試用站，這個代價它自己承擔；但 bundle 是拿來蓋別的東西的。

處理方式：**色相完全保留**（粉／藍／黃的三角關係是這站的識別），
只壓明度到合規。每個值下面都附 `scripts/_oi-contrast.py` 的實算對比。
原始值保留為 `--oi-pink-raw` 等，供對照與大面積裝飾使用。

深色模式是**本 bundle 補的**，原站沒有（`probe-theme.mjs`: `dualTheme: false`，
四項偵測機制全空）。已在 `colors.css` 標明出處。

---

## 核心主張的驗證

repo 裡所有驗證器驗的都是「內部一致」——
沒有任何一關會問**「軸值真的改變了字的長相嗎」**。

所以另寫了 `scripts/_oi-axis-verify.mjs`，量「墨水量」（深色像素數）：

```
wght  200 →  5315        opsz   8 → 8571
wght  320 →  6538        opsz  20 → 7267
wght  500 →  8651        opsz  60 → 5206
wght  650 → 10615        opsz 144 → 4486
wght  800 → 12307
wght 1000 → 14756        差異 91.1%，opsz 越大筆畫越細
單調遞增，+178%
```

⚠ **不要用 advance width 量** —— Roboto Flex 的 opsz 軸不改變前進寬度，
那會得到「軸沒生效」的錯誤結論。

**而且證明過它會抓失敗**：`node scripts/_oi-axis-verify.mjs --selftest`
把量測元素換成沒有可變軸的系統字 → 兩項判定變 ✗、`exit 1`；
還原後 `exit 0`。兩個方向都測過。

---

## 幾個容易做錯的地方

| ✓ | ✗ |
|---|---|
| `font-variation-settings: 'wght' N` | `font-weight: bold`（會觸發合成粗體） |
| 標題的 opsz 壓在 20 | 標題 opsz 跟字級一比一（筆畫會細到失去份量） |
| 空狀態把筆畫變細 | 空狀態只把顏色變灰 |
| 間距用 `em` / `%` | 換算成固定 px 凍結住 |
| 保留 `* { font-variation-settings: inherit }` | 刪掉它（每個元件都要重宣告） |
| 陰影零模糊、藍色、硬邊 | 換成柔和陰影（會變成另一個風格桶） |
| 條目只用留白與細線 | 加卡片框線／圓角／陰影（原站沒有卡片） |

完整說明見 `systems/optical-index/DESIGN.md`。
