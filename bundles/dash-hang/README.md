# Dash Hang

> 清單的左邊距，就是記號的寬度。一個「– 」、量過一次、放在同一個檔裡。

拆解自 [ia.net/topics/charts-and-tables](https://api.example.com/topics/charts-and-tables)（iA，擷取 2026-12-08）。風格分類 **`marker-glyphed`** —— **新分類，第 1 份（1/2）**。capture／system slug `ia-marker`，設計說明在 `systems/ia-marker/DESIGN.md`。

## 一個檔、一個寬度

```css
/* tokens/marker.css —— 全 bundle 唯一寫 list-style／::marker 的地方（不進 layer）*/
:root {
  --dh-marker-ul: "– ";
  --dh-hang: 1.05em;        /* ＝ "– " 在 iA Writer Quattro 的寬（0.6em ＋ 空白 0.45em）*/
  --dh-hang-ol: 1.65em;     /* ＝ "1. " 的寬 */
  --dh-marker-ink: currentColor;
  --dh-note-hang: 1.25em;
}
.dh-prose ul:not([data-list]) { list-style-type: var(--dh-marker-ul); padding: 0; margin-inline-start: var(--dh-hang); }
.dh-prose ol:not([data-list]) { list-style-type: decimal;              padding: 0; margin-inline-start: var(--dh-hang-ol); }
[data-list="plain"]           { list-style-type: "";                   padding: 0; margin-inline-start: 0; }
.dh-notes ol > li::before     { content: counter(dh-note); float: inline-start; inline-size: var(--dh-note-hang); margin-inline-start: calc(-1 * var(--dh-note-hang)); font-weight: 700; }
```

| 清單 | 記號 | 位置 | 原站 |
|---|---|---|---|
| 正文 ul | 「– 」 | 記號左緣＝段落左緣（像素量，差 0）| 同一個字串，但左邊距手打 1.1em ⇒ 記號往右偏 2.8px（1280）／4.5px（390）|
| 正文 ol | decimal | 數字靠右對齊；一位數懸到段落左緣，「10.」多的一位伸進留白 | 左邊距也是 1.1em |
| 導覽／卡片連結 | 無（`""`）＋ `role="list"` | — | `list-style-type: none`、沒有 role |
| 註腳 | counter ＋ `::before` 粗體 | 浮在左邊、固定 1.25em 欄 | 同做法，counter 名字寫了兩個（`item`／`customlistcounter`）|

## 檔案

| 檔 | 內容 |
|---|---|
| `styles.css` | 入口：fonts → schemes → marker（不分層）→ components（`@layer dh-components`）|
| `tokens/fonts.css` | iA Writer Quattro 400／700／400 italic latin（SIL OFL 1.1，`assets/fonts/ia-writer-quattro/`，取自 Fontsource 5.3.1，原封不動；授權全文 `OFL-iA-Writer-Quattro.txt`）|
| `tokens/schemes.css` | Day／Night 兩套（原站 `--day-*`／`--night-*` 逐字），跟 `prefers-color-scheme`；按鈕不跟主題換（capture 實量）|
| `tokens/marker.css` | 記號：字串、寬度、色、註腳欄寬 |
| `components/site.css` | 版面、標題、按鈕、卡片、註腳、token 表、參考線 |
| `components/components.bundle.js` | 只有「對齊參考線」開關（`data-guide`、`aria-pressed`）|
| `examples/ui-kit.html` | 示範頁：5 項 ul（第 3 項故意寫長）、11 項 ol、正文裡的卡片清單、2 則註腳 |

## 驗證

```bash
node scripts/_dh-claims-2026-12-08.mjs     # 主張（A 原始碼／S computed／H 像素懸掛／C 對比／R 溢出／E 無障礙／G 開關／F 高對比）
node scripts/_dh-negctl-2026-12-08.mjs     # 負向控制（scratch 副本植入，repo md5 前後相同）
```

像素主張（H1／H3／F1）不比 computed，比「記號的墨水」跟「同字型的同一個字串放在段落左緣的墨水」—— 對照組一定要量得到墨水，量不到就判紅（G-235 動作 1）。截圖是整個視窗、不用 clip（KNOWN-ISSUES 11-15）。

## 已知限制

- 🔴 **`--dh-hang` 綁字型**：fallback 字型（字型還沒載入、或被擋）時記號寬度不同，記號會偏離段落左緣幾 px。`font-display: swap` 的那一瞬間會看到。
- **Safari 沒量**：`list-style: none` 在 Safari／VoiceOver 會丟清單語意是業界已知行為，本份沒有 Safari 可以驗；所以「空字串」與 `role="list"` 兩道都做。Chrome AX tree 量過（6 個 ul／ol 全是 list）。
- 註腳內文原站是 iA Serif，本份用系統 serif（`ui-serif, Georgia`）；iA Writer Quattro 有沒有 `onum`（舊式數字）沒查 —— `font-variant-numeric: oldstyle-nums` 照原站寫，字型不支援時就是一般數字。
- 「iA Writer」是 OFL 的 Reserved Font Name：Fontsource 的 latin 子集算不算 Modified Version，本份沒查（照前幾份 bundle 的慣例使用 Fontsource 檔）。
- 深色主題下 Download 按鈕 #1A1A1A 在 #141414 頁面上，按鈕形狀主要靠陰影 —— 照原站。
