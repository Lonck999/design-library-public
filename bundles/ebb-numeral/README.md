# Ebb Numeral

> 越舊的那篇，編號越安靜 —— 但永遠讀得到。

拆解自 [lea.verou.me](https://api.example.com/)（Lea Verou 個人網站首頁「最新文章」，擷取 2026-12-09）。風格分類 **`marker-glyphed`** —— **第 2 份（2/2 滿額）**。capture／system slug `verou-marker`，設計說明在 `systems/verou-marker/DESIGN.md`。

## 跟第 1 份 dash-hang 的分工

| | dash-hang（ia.net）| ebb-numeral（lea.verou.me）|
|---|---|---|
| 記號是什麼 | 字串字符「– 」| 倒數的文章序號（`<ol reversed start="246">`）|
| 記號色 | ＝字色（token 有但值是 `currentColor`）| **自己的角色色**，而且隨位置變（近端 → 遠端混色，有地板）|
| 位置 | 左邊距＝記號字串寬（懸到段落左緣）| 寬視窗懸進留白；窄視窗左邊距＝「246. 」寬 |
| 註腳 | counter ＋ float | counter ＋ grid/subgrid 靠右 |

## 一個檔、一個地板

```css
/* tokens/marker.css —— 全 bundle 唯一寫 list-style／::marker／counter／sibling-index 的地方（不進 layer）*/
@property --en-i { syntax: "<integer>"; inherits: true; initial-value: 1; }
:root {
  --en-marker-near: light-dark(hsl(var(--en-gray) 30%), hsl(var(--en-gray) 80%));
  --en-marker-far:  light-dark(hsl(var(--en-gray) 45%), hsl(var(--en-gray) 55%));   /* 地板：≥ 4.5:1 */
  --en-marker-ink:  var(--en-marker-far);
  --en-fade-steps: 10;
}
[data-markers~="subtle"] > li::marker { color: var(--en-marker-ink); font-variant-numeric: tabular-nums; }
@supports (order: sibling-index()) {
  [data-markers~="fade"] > li { --en-i: sibling-index(); }
  [data-markers~="fade"] > li::marker {
    color: color-mix(in oklab, var(--en-marker-far) calc(min(var(--en-i) - 1, var(--en-fade-steps)) / var(--en-fade-steps) * 100%), var(--en-marker-near));
  }
}
```

| 清單 | 標記 | 記號 |
|---|---|---|
| 最新文章 | `data-markers="subtle fade hang"` ＋ `reversed start="246"` | 近端 → 遠端，第 11 項起停在地板；寬視窗懸進留白 |
| Talks | `data-markers="subtle"` | 靜態安靜色（＝地板）|
| 正文 ul／ol | 不標 | ＝字色（`--en-marker-prose: currentColor`）|
| 導覽 | `data-markers="none"` ＋ `role="list"` | 無 |
| 註腳 | `.en-notes ol` | counter，自己一欄、靠右、75%、安靜色 |

原站：`.subtle-markers[reversed] li::marker { color: hsl(var(--gray) 50% / calc(1 - var(--index) * .05)) }`，`--index` 由 20 條全域 `:nth-child(N)` 給、封頂 20 ⇒ **30 篇裡第 19～30 篇的編號畫不出來**（像素 0 點），第 1 篇也只有 3.82:1。

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 入口：fonts → schemes → marker（不分層）→ components（`@layer en-components`）|
| `tokens/fonts.css` | Vollkorn（內文、記號）＋ Inter（標題、按鈕、meta），都是 SIL OFL 1.1，Fontsource 5.3.1 latin 可變字重，原封不動；授權全文在 `assets/fonts/*/OFL-*.txt` |
| `tokens/schemes.css` | 原站兩層 token（`--gray: 220 10%` 明度層、`light-dark()`）；meta、文字用 magenta、按鈕底三處改對比 |
| `tokens/marker.css` | 記號：近端／遠端／靜態色、步數、`--en-i`、編號欄寬、註腳 |
| `components/site.css` | 版面、標題、文章清單、CTA（`cta-hover` 漸層流動）、token 表、頁尾 |
| `components/components.bundle.js` | 只有「淡出」開關：在 `data-markers` 加／拿掉 `fade`（＝不支援 sibling-index() 的樣子）|
| `examples/ui-kit.html` | 示範頁：14 篇倒數清單（> 步數 10）、Talks、正文清單（含巢狀）、2 則註腳、token 表 |

## 驗證

```bash
node scripts/_en-claims-2026-12-09.mjs     # 主張（A 原始碼／S computed 對比與色序／P 像素／H 懸掛／C 對比／R 溢出／E 無障礙／G 開關／F 高對比）
node scripts/_en-negctl-2026-12-09.mjs     # 負向控制（scratch 副本植入，repo md5 前後相同）
node scripts/_lo-orig-2026-12-09.mjs       # 原站實測
```

- 主張 39/39；負向控制 12/12（含原站的錯 `orig-alpha`／`far-fails`、對照組 `control-li-gap`）
- 第一輪負向控制 9/12，三條都不是 bundle 錯：`no-floor` 全綠 ⇒ Chrome 在計算值把 color-mix 的 calc() 百分比夾到 0～100%，`min()` 在 Chrome 是冗餘（保留當明文，該條改成「冗餘紀錄」）；`hang-zero` 預期寫了 P0／P1（「233.」只伸出一部分，視窗內仍有墨水）；`no-sibling` 多紅 P1（同一個機制，已寫理由）
- 顏色一律交給瀏覽器（canvas）轉 sRGB 再算對比；像素不用 clip（KNOWN-ISSUES 11-15）

## 預覽圖

`assets/preview-ui-kit.png`（整頁）、`preview-latest-light.png`／`preview-latest-dark.png`（最新文章那一屏）、`preview-fade-off.png`（淡出關）、`preview-phone-390.png`、`preview-forced-colors.png`。

## 已知限制

- 🔴 **`--en-num-hang` 綁字型**：fallback 字型時三位數寬度不同；`font-display: swap` 那一瞬間窄視窗可能差幾 px。
- **只量了 Chrome 158**：`sibling-index()` 在 Safari／Firefox 的支援沒量；不支援時整串退回靜態安靜色（設計上就是這樣，但沒在那些瀏覽器驗過）。
- **`min()` 封頂在 Chrome 是冗餘**（見上）；其他瀏覽器夾不夾值沒量。
- 原站閱讀時間只在 hover／focus-within 顯示（`opacity: 0`，螢幕閱讀器仍念得到）—— 照做，沒評估觸控裝置看不到的取捨。
- 原站 `/blog/2025/` 那頁 `start=""`（空字串）—— 本份沒收那頁，沒查瀏覽器怎麼處理。
- 看圖的第二意見沒做（沒跑 `claude -p`）；版面只靠像素主張與溢出量過 —— 「好不好看」沒驗。
