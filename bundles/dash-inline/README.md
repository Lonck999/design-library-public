# Dash Inline

> **只有夾在句子裡的連結畫底線：`dashed`、1px、底線色比字色低一階、偏移 `max(5px, .28em)` 隨字級長；hover／focus 底線色接上字色、往下退到 `max(6px, .33em)`。導覽、麵包屑、卡片連結清單、帶箭頭的 CTA 不畫。**

拆解自 Red Hat Design System（[ux.redhat.com/foundations/interactions/links](https://api.example.com/foundations/interactions/links/)），擷取 2026-11-19。
風格分類 `underline-coded` —— **第 1 份**（新分類）。capture slug `rhds-links`，DESIGN.md 在 `systems/rhds-links/`。

## 為什麼開這個分類（G-19／G-25：配額全滿 ⇒ 量缺席維度）

```bash
bash scripts/_gap-2026-11-19.sh      # 95 bundle / 106 capture
```

| 軸 | bundle | capture | 判定 |
|---|---|---|---|
| 🔴 `text-decoration` 帶 wavy／dotted／dashed／double | **2** | **111**（redhat 22、supabase 8、monocle 7、chain-brake 5、va 4…）| 缺口，多站分散 |
| font-variant-emoji | 0 | 54 | oatly 單站 48（G-20）⇒ 不開 |
| `:fullscreen`／`:modal` | 0 | 46 | aeon 23；全螢幕狀態截不到 ⇒ 不開 |
| zoom | 0 | 18 | 量太小 |
| color(display-p3／`:user-invalid`／border 線型／系統色／outline 線型／decoration 走 var() | 5～184 | — | 不是缺口 |

capture 那 111 筆多是 normalize 的 `abbr[title]{underline dotted}` 與 Tailwind 工具類 —— **CSS 裡有 ≠ 頁面上有**（G-203）。
真瀏覽器量可見元素的 computed 線型：

```bash
node scripts/_deco-live-2026-11-19.mjs --self-test <url…>   # self-test 是正向控制（G-216②）：預期 DEC=4 NONSOL=3 DISTINCT=4 HOVSTY=1
```

| 站 | 有底線的元素 | 非 solid | 備註 |
|---|---|---|---|
| **ux.redhat.com** links 頁 | 15 | **15 dashed** | 文件把規則寫成表格 ← 選它 |
| redhat.com topics 文章 | 29 | 28 dashed | 同一套規則在正式站 |
| redhat.com blog | 24 | 23 dashed | 同上 |
| tailwindcss.com 文件 | 7 | 4（5 種）| 只是 `text-decoration-style` 的示範 |
| ft.com／w3.org | 3／745 | 1／6 | 只有 `abbr` dotted |
| gov.uk／smashing／css-tricks／MDN／every-layout／a11yproject | 78／91／32／40／33／12 | 0 | 全 solid |
| monocle | 2 | 0 | 樣式表有 6 條 hover 改 dashed，首頁沒有元素 |

## 原站實測（`node scripts/_rl-orig-2026-11-19.mjs` → `captures/rhds-links/_rl-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 正文行內連結 13 顆 | 全部 `underline｜dashed｜1px`，offset 11 顆 5.04px（18px 字）、2 顆 5px |
| 預設 | 字 #0066cc、底線 #707070（gray-50）；深色 #92c5f9／#a3a3a3 |
| hover | 字 #003366、**底線＝字色**、offset 6px；🔴 **線型仍 dashed** |
| focus | 規則寫在 `:focus-within`；`forcePseudoState('focus')` 量不到，改真的 `.focus()`：同 hover |
| offset × 字級 | 12／16→5px、17.86→5.0008、20→5.6、24→6.72、32→8.96、48→13.44 ＝ `max(5px, .28em)` |
| forced-colors | 字 → 0/0/159（LinkText），線型仍 dashed |
| 導覽／On this page | 21 顆 `none` |

## 跟原站不一樣的地方（都有理由）

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 文件寫「dashed underlines that **solidify** on hover」| hover 線型不變，只換底線色 | **照實作不照文件**：`_rl-orig` 量到 hover／focus 仍 dashed。「solidify」實際發生的是底線從灰變成字色 |
| 2 | focus 規則掛 `:focus-within` | `:focus-visible` | 滑鼠點擊不會留下焦點樣式；鍵盤 Tab 進來才有（C3 用真的 Tab 鍵量）|
| 3 | 焦點環實作未量（computed outline-style none／3px）| `outline: 3px solid` ＋ offset 2px | 文件說「show the standard focus indicator」；3px 取自原站 outline-width，offset 是本份定的 |
| 4 | reduced-motion `transition-duration: .001ms` | `0s` | 同效果，少一個魔術數字 |
| 5 | 字型內嵌 Red Hat 三套 | `.no-webfonts`，字族名留第一順位 | 識別度不在字型 |
| 6 | 只有 dashed 一種角色 | 同（`Link({ role })` 只認 `inline`）| 不替原站發明 dotted／wavy 角色；那是第 2 份要補的（見下）|

## 主張（`node scripts/_di-claims-2026-11-19.mjs` —— 14/14）

| # | 量什麼 |
|---|---|
| C1 | 11 顆 `.di-link`：underline／dashed／1px、底線色 ≠ 字色 |
| C2 | 16／24／32px → 5／6.72／8.96px |
| C3 | hover：字＝hover 色、底線＝字色、offset `max(6px,.33em)`、仍 dashed；**真的 Tab 鍵**進入：同上＋3px 外框 |
| C4 | 21 顆例外連結全 none，各有指示條／› 分隔／可見箭頭 |
| C5 | 🔴 **像素（1 倍、16px）**：底線那一排 on 段 25、on 比例 .60；反事實 solid 1 段、1.00。底線排用「有／無底線兩張截圖的差」定位，不推算 |
| C6 | 像素：預設底線均色 112/112/112（灰）、對頁底 4.95:1；hover 後 0/51/102（藍）|
| C7 | forced-colors 像素（24px）：底線 on 段 39、比例 .76；畫面與非 forced 不同 |
| C8 | 字色 token 6 個（從 layout.css 的 `color: var(--di-*)` 產生，G-217②）× 兩主題 ≥ 4.5（最低 5.57）；底線色 ≥ 3（4.95）|
| C9 | transition-property 恰為三項、.3s；reduced-motion 0s |
| C10 | 靜態：無 `text-decoration` 簡寫；layout.css 無字面線型／offset |
| C11 | 主題：淺 #0066cc／#707070、深 #92c5f9／#a3a3a3 |
| C12 | 無水平溢出、連結都有尺寸 |
| C13 | `Link({ role: 'dotted'｜'solid'｜'wavy' })` throw |
| C14 | forced-colors 像素：導覽只有目前頁有指示條（非目前頁左緣＝底色）|

負向控制 **23/23**（`_di-negctl-2026-11-19.sh`，code_freeze_guard 包著；每個植入都重產例頁、目標字串恰好 1 次、讀 ASCII `REDS=` 行）。

### 這一份被抓到的錯（都已修）

- `claude -p` 看 forced-colors 截圖：**三個導覽項目全長出左側指示條**，目前頁分不出來。transparent 邊框在 forced-colors 下被畫成 LinkText（C14 反事實 0/0/159）⇒ forced 區塊補 `border-inline-start-color: Canvas`，並加 C14
- 第一版 forced 區塊寫了 `.di-link { text-decoration-color: LinkText }` —— 拿掉前後 C7 像素完全相同（G-206④ 冗餘）⇒ 刪掉
- verify 報「缺 box-shadow」：原站唯一一組陰影是鍵盤操作表的 `<kbd>` 鍵帽 ⇒ 補 `.di-kbd`。探針頁沒有 kbd 槽位，verify 仍報「有寫但沒生效」（見 DESIGN.md G-3 表）

## 用法

```html
<link rel="stylesheet" href="styles.css">
<script src="components/components.bundle.js"></script>
<script>
  const S = window.DashInline;
  el.innerHTML = S.Prose({ blocks: [{ p: ['先讀', { link: '連結規範', href: '/links' }, '再動手。'] }] })
    + S.LinkCard({ title: '相關資源', items: ['顏色 token', '焦點指示'] })
    + S.Cta({ text: '開始使用', href: '/start' });
</script>
```

- 深色：任何容器掛 `data-scheme="dark"`（token 是 `light-dark()`，在用到的元素上依它的 color-scheme 解析）
- 🔴 新的連結位置先問「它旁邊有沒有非連結文字」：有 → `Link()`；沒有 → 用不畫底線的元件，並給它一個非顏色線索

## 檔案

| 檔 | 內容 |
|---|---|
| `tokens/underline.css` | 🔴 線型／粗細／兩階偏移／過場；檔頭是原站實測 |
| `tokens/colors.css` | `light-dark()` 色票；`--di-ul-quiet`（底線）與 `--di-link`（字）分開 |
| `tokens/scale.css` | 字型、字級、圓角、間距 |
| `components/layout.css` | `.di-link` ＋ Nav／Breadcrumb／LinkCard／Cta／Kbd ＋ forced-colors |
| `components/components.bundle.js` | 純字串元件（例頁由 `scripts/_di-kit-2026-11-19.mjs` 產）|
| `assets/preview-ui-kit.png` | 2 倍截圖（`shoot-bundle.mjs`）|

## 第 2 份要補什麼（G-153）

| 方向 | 為什麼是空洞 | 候選 |
|---|---|---|
| 🔴 **多種線型各有角色**（dotted＝說明／縮寫、wavy＝錯誤、double＝…）| 本份只有 dashed 一種 | supabase（`.ch-code-link` dotted＝程式碼內連結）、VA（`.status-label` dotted＝狀態說明）、Wikipedia `a.new` wavy（hard-copy capture）—— 都要先用 `_deco-live` 量頁面上有沒有實例 |
| hover 改變**線型**（不只改色）| 本份 hover 線型不變 | monocle（樣式表 6 條 `:hover { text-decoration-style: dashed }`，但首頁 0 元素 ⇒ 要量內頁）|
| 底線色走半透明 currentColor（`color-mix`）而非獨立灰 | 本份是獨立 token | 未量 |

## 沒做／沒量的

- 🔴 **16px 虛線的可見度**：C5 量到 1 倍螢幕上 124px 寬有 25 段（約 3px 亮／2px 暗）—— 像素上確實是虛線；但 `claude -p` 看同一張 1 倍截圖說「讀起來近乎連續的灰色髮絲線，分辨不出斷點」，24／32px 才清楚。**「虛線＝行內連結」在正文字級上主要靠底線色與偏移被看出來，線型差異在小字上很弱** —— 這是原站的取捨，本份照收，沒有改粗或改週期（`text-decoration-style` 的 dash 週期不能用 CSS 調）
- Safari／Firefox 的 dash 週期與 `max()` offset —— 沒量（只量 Chrome 157）
- `:visited` 色只寫了，沒有主張（Chrome 對 `:visited` 的 computed 有隱私限制，`forcePseudoState('visited')` 量不到變化）
- forced-colors 下「底線比字色低一階」不成立（系統把兩者都換成 LinkText）—— 這是預期行為，C7 只要求虛線還在
- 原站 footer 連結（`rh-footer-block a`）也是 dashed、同一套 offset —— 本份沒做 footer
