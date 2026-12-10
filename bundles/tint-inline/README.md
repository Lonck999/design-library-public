# Tint Inline

> **底線色不是另一個顏色，是字色的淡版：`color-mix(in oklch, currentColor 45%, transparent)`、1px、偏移 `.16em`；hover／focus 時顏色從字移到線 —— 字退回正文色，底線變實心 currentColor 並加粗到 2px。致謝行是唯一借外來色相的角色（正文色的字 ＋ 品牌紅 50% 的底線）。站頭、tag、文章卡標題、按鈕不畫底線。**

拆解自 blog.master.dev（Frontend Masters 部落格）文章頁（[my-interop-2027-picks](https://api.example.com/my-interop-2027-picks/)），擷取 2026-11-20。
風格分類 `underline-coded` —— **第 2 份**（2/2 滿額）。capture slug `masterdev-links`，DESIGN.md 在 `systems/masterdev-links/`。

## 跟第 1 份 dash-inline 的分工（G-153）

| | dash-inline（Red Hat）| **tint-inline（本份）** |
|---|---|---|
| 底線色 | 獨立灰 token `--di-ul-quiet` | 🔴 **沒有底線色 token**：從字色混（currentColor 45%）|
| 線型 | dashed | solid |
| 偏移 | `max(5px, .28em)`（有下限）| `.16em`（純 em）|
| 作用中 | 字變深、底線跟上字色、往下退 | 🔴 **字退回正文色**、底線實心加粗 1→2px（顏色從字移到線）|
| 第二角色 | 無 | 致謝：正文色的字＋品牌色底線 |

## 為什麼選這站

```bash
node scripts/_ulcol-live-2026-11-20.mjs --self-test <url…>   # self-test 正向控制：預期 UL=3 DIFF=2 ALPHA=1 SAMEHUE=1 RULES=2 HOVRULE=1
```

| 站 | 有底線的 a | 底線 alpha<1 | 同字色 RGB | 備註 |
|---|---|---|---|---|
| **blog.master.dev** 文章頁 | 28 | **28** | **23** | 另 5 顆是致謝行（灰字＋品牌紅 50%）← 選它 |
| kottke.org | 83 | 2 | 2 | `color-mix(currentcolor 35%)` 只在留言區 |
| atlassian.design link | 39 | 22 | 0 | 全是 `transparent`（subtle link 不畫線）|
| tailwindcss.com | 11 | — | — | `decoration-*/30` 只是文件示範 |
| lea.verou.me | 0 | — | — | 樣式表有 `color-mix(currentcolor 30%)`，首頁沒有底線元素 |
| w3.org TR | 739 | 0 | 0 | 固定灰 #707070（dash-inline 同型）|
| gov.uk 系、MDN、every-layout、ciechanow.ski… | — | 0 | 0 | 底線＝字色 |

⚠ 第一版量測器用 regex 解析色值，self-test ALPHA=0（computed 回 `color(srgb … / .4)`）—— 改 canvas 才對（G-219②）。

BACKLOG 第一列「多種線型各有角色」：`_deco-live` 再量 28 個網址仍只有 `abbr` dotted ⇒ 今晚沒有來源，不硬做。

## 原站實測（`node scripts/_md-orig-2026-11-20.mjs` → `captures/masterdev-links/_md-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 正文行內連結 | underline／solid／1px；字 oklch(.64 .172 24) #E15856、底線同 RGB alpha .45 |
| hover（forcePseudoState）／focus（真的 `.focus()` ＋ focus emulation）| 字 → #323232（正文色）、底線＝字色、thickness 2px；offset 不動 |
| offset × 字級 | 12→1.92、16→2.56、19.2→3.072、24→3.84、32→5.12、48→7.68px ＝ `.16em` |
| 致謝 `.contributions a` | 字 #323232（繼承）、底線 #FF3B34 alpha .5、offset 4px（16px 字 ＝ .25em）；hover alpha 1 |
| 其他位置 | 站頭 6、頁尾 21、tag 雲 11 顆 none；站頭 hover → underline |
| 深色 | 字 #FA6F6B、底線同 RGB .45；hover 字 #E4E4E4 |
| transition | `color, text-decoration-color` .15s ease |

## 跟原站不一樣的地方（都有理由）

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 淺色連結 oklch(64% .172 24) 對 #F8F8F8 **3.45:1** | 56%（#C53E3F）**4.78:1** | AA 4.5；色相與色度不動，深色照原站（6.19）|
| 2 | focus 沒有外框（只有 hover 同款的字色＋加粗）| `:focus-visible` 同 hover ＋ 2px currentColor 外框 | 鍵盤焦點要能從整頁裡找到；滑鼠點擊不留外框 |
| 3 | 次要字 oklch(63% 0 68)（RSS 鈕）對淺底 3.1 | `--ti-text-2` 45%（#555555）| AA |
| 4 | 混色對象寫 `var(--link-color)` | 寫 `currentColor` | 結果相同（字色就是 --link-color），但 currentColor 在任何改了 color 的容器裡都對 —— T5 反事實：寫死對象時 4 顆改色連結有 3 顆底線留在紅色相 |
| 5 | 致謝底線 thickness `auto` | 1px | 跟行內同一個 token（原站 `auto` 實際畫幾排**未量**） |
| 6 | 3 組 @keyframes（促銷鈕光澤、首圖捲動縮小、金額逐位進場）| 不收 | 不是底線規則 |

## 主張（`node scripts/_ti-claims-2026-11-20.mjs` —— 15/15）

| # | 量什麼 |
|---|---|
| T1 | 10 顆 `.ti-link`（兩主題）：underline／solid／1px、底線＝字色 RGB × alpha .45 |
| T2 | 16／24／32px → 2.56／3.84／5.12px（.16em，無下限）|
| T3 | hover：字＝正文色、底線＝字色、2px、offset 不變；**真的 Tab**：同上＋2px 外框 |
| T4 | 4 顆致謝：字＝父層、底線＝品牌色 × .5、offset .25em；hover alpha 1 |
| T5 | 🔴 「只改 color」4 顆：底線各自跟字色；反事實「混 var(--ti-link)」3/4 不符 |
| T6 | 像素（1 倍 16px）：預設 1 排、均色＝45% 疊色（距 0）；hover 2 排、均色＝正文色 |
| T7 | 像素：致謝底線紅（R−G 102）、字中性灰 |
| T8 | 13 顆例外連結預設 none，各有深色條／框／粗體；hover：站頭與卡片標題才出底線 |
| T9 | transition 恰為 color、text-decoration-color .15s（致謝只有 decoration-color）；reduced-motion 0s |
| T10 | 深色：字 250/111/107、底線同 RGB .45；hover 字 228/228/228 |
| T11 | `Link({ role })` 只收 inline／credit |
| T12 | 靜態：無 `text-decoration` 簡寫；底線色無字面色、不寫死 `var(--ti-link)`；offset 只用 var() |
| T13 | 字色 token（從 layout.css 產生，G-217②）× 兩主題 ≥ 4.5（最低 4.78）|
| T14 | forced-colors 像素：行內與致謝底線仍在（LinkText）、畫面與非 forced 不同；tag 雲外圍不長出框 |
| T15 | 1280／390 寬無水平溢出 |

負向控制 **29/29**（`_ti-negctl-2026-11-20.sh`，code_freeze_guard 包著；每個植入都重產例頁、目標字串恰好 1 次、讀 ASCII `REDS=` 行）。

### 這一份被抓到的錯（都已修）

- `probe-theme` 對 oklch 站判「單一主題」（KNOWN-ISSUES 11-20）—— 修了工具，回歸 22 站另有 8 份 capture 翻成雙主題
- capture `os-default` 在凌晨拿到深色 ⇒ verify 底色 ΔE 84.85 ⇒ `CAPTURE_SCHEME=light` 重抓
- T5 反事實第一輪 0/4：transition 讓注入後讀到舊值（G-219③）
- T2 第一輪 17.6px：`.ti-prose > p:first-of-type` 導言段 1.1em 套到字級示範列 ⇒ 例頁覆寫
- `audit-render` dark 輪：示範列三個寫死的字色在深底 2.15～3.06 ⇒ 改成 `light-dark()` class
- `claude -p` 看預覽圖：四顆改色連結的底線各自同色相 ✅；致謝底線在縮圖上「判不準是不是紅」⇒ 用 T7 像素確認（R−G 102）
- `claude -p` 看最終預覽圖：程式碼框「漸層細框只剩下緣看得出來」—— 原站同式（`linear-gradient(20deg, bg 20%, brand-red, bg 80%)`，兩端就是頁底色），照收不改；綠色那顆的 45% 底線最淡但可見

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
<script>
  const S = window.TintInline;
  el.innerHTML = S.Prose({ blocks: [{ p: ['先讀', { link: '連結規範', href: '/links' }, '再動手。'] }] })
    + S.Credits({ parts: ['感謝 ', { link: '贊助者', href: '/sponsors' }, '。'] })
    + S.Tags({ items: ['CSS', 'Interop'] });
</script>
```

- 深色：任何容器掛 `data-scheme="dark"`（token 是 `light-dark()`）
- 🔴 想讓某段連結換色：**只改 `color`**，底線會自己跟上；不要另寫 `text-decoration-color`

## 檔案

| 檔 | 內容 |
|---|---|
| `tokens/underline.css` | 🔴 混色比例、兩階粗細、純 em 偏移、過場；檔頭是原站實測 |
| `tokens/colors.css` | `light-dark()` 色票；🔴 沒有底線色 token |
| `tokens/scale.css` | 系統字堆疊、字級、字距、行長 |
| `components/layout.css` | `.ti-link`／`.ti-link--credit` ＋ Header／Tags／Cards／Button／Code |
| `components/components.bundle.js` | 純字串元件（例頁由 `scripts/_ti-kit-2026-11-20.mjs` 產）|
| `assets/preview-ui-kit.png` | 2 倍截圖（`shoot-bundle.mjs`）|

## 沒做／沒量的

- Safari／Firefox 的 `color-mix(currentColor …)` 與 `text-decoration-color` 過場 —— 沒量（只量 Chrome 157）
- `:visited`：原站沒有規則，本份也沒做；Chrome 對 `:visited` 的 currentColor 混色怎麼算未量
- forced-colors 下底線被換成 LinkText，「45% 淡版」與「致謝的品牌色」都消失 —— 預期行為，T14 只要求底線還在
- 原站 sidebar shoutout（`.sidebar-shoutout a` hover 3px）文章頁沒有實例，沒做
- `verify-forced-colors` 報「7/9 卡片沒邊界」是 `[class*="card"]` 子字串誤判（`ti-cards`、`ti-card__title`…）；真卡片 2/2 有框
