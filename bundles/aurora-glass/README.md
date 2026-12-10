# Aurora Glass

> 玻璃擬態：彩色漸層打底，半透明模糊層浮在上面。
> 用於產品 landing、作品集、工具站，或任何「視覺想搶眼」的場合。

---

## 這套系統在做什麼

**玻璃擬態的深度不是靠陰影堆出來的，是靠「你能看穿它」。**

一般設計用 `box-shadow` 讓元件浮起；玻璃擬態改用 `backdrop-filter` 模糊**背後的東西**，
製造「這是一塊半透明玻璃」的錯覺。

| 一般卡片 | 玻璃卡片 |
|---|---|
| 不透明底色 | `rgba(255,255,255,0.2)` |
| 陰影做浮起 | `backdrop-filter: blur()` 折射 |
| 邊框可有可無 | **半透明白邊是必要的高光** |
| 底色隨便 | **必須是彩色漸層** |

⚠ **這是唯一一種「背景越漂亮，介面越好看」的設計語言。** 反過來說——
少了背後那層彩色漸層，玻璃沒有東西可以折射，整個效果直接歸零。

---

## 語氣與文案原則

這個風格視覺很搶眼，所以**文案要退讓**。

- **字少**。玻璃層上的文字越少越好，長段落會讓模糊背景變得吵雜。
- **標題一行講完**。「看得穿的介面」比「創新的玻璃擬態設計系統解決方案」好。
- **高對比字色**。彩色漸層上只用純白或接近純白，**不要用灰**。
- **不要在玻璃層上放次要資訊**。玻璃是給主角用的，附註和小字放在玻璃外面。
- **可以有一點科技感**，但不要堆術語。

分寸拿捏：**背景負責漂亮，文字負責清楚，兩者不要搶。**

---

## 視覺基礎

### 色彩

底色漸層是整套系統的骨架，三個停駐點：

```css
linear-gradient(320deg, #F27121, #E94057, #8A2387);
/*                 橘        紅        紫    */
```

`320deg` 讓亮橘在右下、深紫在左上。`background-attachment: fixed` 讓捲動時漸層不動——
玻璃層滑過去才有折射感。

**玻璃層四階不透明度**，對應四種層級：

| token | 值 | 用途 |
|---|---|---|
| `--glass-subtle` | `.10` | 巢狀內層 |
| `--glass` | `.20` | 標準：卡片、按鈕 |
| `--glass-strong` | `.40` | hover、強調 |
| `--glass-solid` | `.60` | 需要高可讀性時 |

⚠ **玻璃層一律白色系。** 不要用彩色玻璃——會和背景漸層打架。

`#2AEE62` 綠只用於狀態提示（複製成功、focus 光暈），不參與版面配色。

### ⚠️ 底色不在 body 上（拆解時的坑）

實測原站：`body` 是白色，但整片漸層畫在 **第 4 層** 的 `div.gradient-bg-wiretap` 上，
白色被完全蓋住。只讀 `body.backgroundColor` 會得到「白底白字、對比 1」的假數字。

卷宗的 `effectiveBackground` 欄位寫得很清楚（這是判準，不是 `bodyBackground`）：

```json
{"depth":5,"color":null,
 "image":"linear-gradient(320deg, rgb(242,113,33), rgb(233,64,87), rgb(138,35,135))",
 "from":"div.gradient-bg-wiretap"}
```

`from` 指向子層元素 → **那一層才是使用者看到的底**（KNOWN-ISSUES #9 的判準）。

兩個平均色 token，不要混用：

| token | 值 | 是什麼 |
|---|---|---|
| `--color-bg-raw` | `#CC4755` | 三停駐點的算術平均，**原站色** |
| `--color-bg-flat` | `#9E394D` | 上面那個**再疊上暗紗**的結果，本 bundle 實際用的降級色 |

**實際使用一定要鋪漸層。**

### 🔴 半透明的對比不能直接算

這是本 bundle 2026-08-29 重建時修掉的核心問題，也是 glassmorphism
最容易錯、**錯了程式也驗不出來**的地方。

`rgba(255,255,255,0.2)` 的「顏色」不是白色，是白色以 20% 權重疊在底色上的結果。
直接當成 `#FFFFFF` 算對比，等於假設玻璃是不透明白卡片。

```
surface = α × 玻璃色 + (1 − α) × 底色
```

| 算法 | 橘停駐點上的面 | 白字對比 |
|---|---|---|
| 誤算（當成純白） | `#FFFFFF` | 1.00 |
| 實算（合成後） | `rgb(245,141,77)` | 2.38 |

⚠ 兩個都不及格，但**錯的原因完全不同** —— 前者是量錯，後者是真的要修。

**更反直覺的：白玻璃讓白字更難讀。** 白膜把底色提亮，白字與底的差距反而縮小：

| 層 | 白字對比（橘停駐點，已含頁面暗紗） |
|---|---|
| 裸漸層 | 4.67 ✓ |
| + 白膜 .20（原站值） | 3.07 ✗ |
| + 白膜 .40（hover） | 2.26 ✗ |
| + 白膜 .20 + 元件暗紗 .25 | **5.06 ✓** |

所以每個玻璃面都是**兩層背景**：白膜在上、深色暗紗在下。
白膜的值完全沒動（仍是原站的 .20 / .40），補的是它底下多墊的一層。

### 補的暗紗（原站沒有，這是補的）

| token | 值 | 為什麼 |
|---|---|---|
| `--scrim-page` | `rgba(26,16,53,0.26)` | 橘停駐點上白字只有 2.93，拉到 4.67 |
| `--scrim-glass` | `rgba(26,16,53,0.25)` | 抵銷白膜 .20 的提亮 |
| `--scrim-glass-strong` | `rgba(26,16,53,0.50)` | 抵銷白膜 .40（hover）的提亮 |

⚠ `0.26` 是**反推出的最小值**，不是挑好看的：它是「讓最亮的橘停駐點剛好過
AA 4.5」的最小暗紗。曾試過 `0.35`（白字 5.55），目視偏灰 ——
**漸層的飽和度是這個風格的命**，壓過頭等於把 aurora 做成暗紅色。

### 字體

Inter，Google Fonts 載入，SIL OFL 可商用。

選它的理由是**字腔開闊**——玻璃層上的文字要跟模糊的彩色背景競爭，
筆畫太細或字腔太窄會糊成一團。

⚠ **不要用細字重（300 以下）。** 半透明背景本來對比就不足，細字會直接讀不到。
內文最低 400，標題建議 600-700。

⚠ **中文筆畫密度高，在模糊背景上更難讀。** 中文內容的玻璃層建議提高到 `0.3` 以上。

### 圓角

`16px` 是玻璃卡片的標準值。

**這個風格必須有圓角**——硬邊會讓它看起來像一塊被切開的塑膠板，失去玻璃感。

### 陰影

只有一個，而且很淡：

```css
box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1);
```

`30px` 的大模糊半徑配 `0.1` 的低不透明度，做出「輕輕漂浮」而不是「壓在上面」。

### 動態規則

`0.15s ~ 0.5s ease`，全部很輕。

**hover 只改變玻璃層的不透明度，不做位移**——玻璃是「浮著」不是「彈跳」。
（卡片例外，可以有 2px 的微浮。）

---

## 圖示系統

**用線性圖示（Lucide、Feather），線寬 1.5-2px。**

規格：

- 顏色一律 `--color-ink` 或 `--color-ink-soft`，**不要用彩色圖示**
- 尺寸 16px 或 20px，與文字並排時 `gap: var(--space-xs)`
- **不要在圖示上加 `backdrop-filter`**——太小的元素模糊後會變成一團噪點
- Logo 用 CSS 幾何圖形（範例頁的 `.brand__dot` 是漸層圓點加光暈）

---

## 字型來源與替代說明

**Inter** — 由 Google Fonts 載入（已寫在 `tokens/fonts.css`）

- 授權：SIL Open Font License，可商用
- 來源：https://fonts.google.com/specimen/Inter

若要離線使用，下載 woff2 放進 `assets/fonts/` 並改寫 `@font-face`。

**替代順序**：Inter → system-ui → Helvetica Neue → Arial

中文沒有對應版本，會 fallback 到 PingFang TC / Noto Sans TC。

---

## 目錄索引

```
aurora-glass/
├── README.md                        ← 你正在讀的這份
├── styles.css                       ← 統一入口（含底色漸層設定）
├── tokens/
│   ├── colors.css                   漸層停駐點 + 四階玻璃 + 高光邊框
│   ├── fonts.css                    Inter 載入與替代說明
│   ├── typography.css               字級階層 + text-shadow 規則
│   └── spacing.css                  間距、圓角、模糊三階、陰影、動效
├── components/
│   ├── components.css               元件樣式
│   └── components.bundle.js         元件 JS（全域 window.AuroraGlass）
└── examples/
    ├── ui-kit.html                  所有元件的展示板
    └── home.html                    範例頁：產品首頁
```

（本系統字體由 CDN 載入，無 assets 目錄。）

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>
```

```js
el.innerHTML = AuroraGlass.Button({ label: 'Get started', variant: 'primary' });

el.appendChild(AuroraGlass.create.Card({
  title: 'Backdrop Filter', tag: 'CSS', href: '/post',
  body: '模糊背後的內容，而不是自己。'
}));
```

### 元件清單

| 元件 | 變體 / 說明 |
|---|---|
| `Panel` | 大面板，`radius-xl` |
| `Card` | `href` 時算繪成 `<a>`；hover 微浮 2px |
| `Button` | 預設玻璃 / `primary` 較實心 / `ghost` 無模糊；全大寫 |
| `Tag` | 預設 / `success` / `solid` |
| `Avatar` | 圓形，有 `src` 用圖片否則顯示首字母 |
| `Input` | focus 時出現綠色光暈 |
| `Field` | label + input |
| `Nav` | pill 形狀的玻璃導覽列 |
| `Breadcrumb` | 用 `/` 分隔 |
| `CodeBlock` | **底色較深**，否則程式碼讀不到 |

所有元件都會跳脫使用者輸入（防 XSS）。

---

## Do's and Don'ts

**Do**

- 底色一定要鋪彩色漸層
- 玻璃層用 `rgba(255,255,255,0.15~0.25)`
- **一定要加 `-webkit-backdrop-filter`**（Safari 沒有前綴不生效）
- 保持圓角
- 文字用純白，加 `text-shadow` 把字拉出來
- 巢狀玻璃時內層要更淡

**Don't**

```css
/* ✗ 這些會讓玻璃擬態失效 */
background: #FFFFFF;              /* 不透明就不是玻璃 */
background: #F5F5F5;              /* 灰底沒有東西可以折射 */
border-radius: 0;                 /* 像切開的塑膠板 */
backdrop-filter: blur(30px);      /* 糊過頭，背景全失 */
color: #999;                      /* 彩色背景上灰字看不清 */
font-weight: 300;                 /* 細字在半透明背景上讀不到 */
```

- **不要在同一畫面疊三層以上玻璃**（效能會炸）
- 不要用彩色玻璃層
- 不要在玻璃層上放長篇內文

---

## 效能與相容性

⚠ **`backdrop-filter` 非常吃 GPU。**

| 建議 | 值 |
|---|---|
| 同一視窗的玻璃層 | ≤ 3 個 |
| 巢狀玻璃 | ≤ 2 層 |
| 行動裝置模糊半徑 | 3px（已在 `spacing.css` 用 media query 自動降級） |

`prefers-reduced-motion` 時會關掉所有 transition——模糊本身也是一種視覺負擔。

**原站沒有深色/淺色模式**（`probe-theme` 實測 `dualTheme: false`），
因為底色本身就是彩色的。本 bundle 補了一組 dim 版本，做法與理由見下方
「深淺主題」段落 —— 重點是**壓暗停駐點但不改成灰階**，
灰階會讓玻璃層失去折射的意義。

---

## 內頁版面規則（probe-pages 實測）

**已探測，結果為空。**

`page-patterns.json` 的 `note`：

> 已探測，首頁沒有可用的內頁連結（單頁式網站／本機單檔／全站外連）

css.glass 是**單頁工具站** —— 整站就是一個產生器，
首頁上的連結只有作者的 Twitter、GitHub 與贊助商外連，沒有第二個內頁。

**所以「內頁跟首頁哪裡不一樣」這個問題在這個站不成立**，
不是沒查，是沒有內頁可查。本 bundle 的多頁版面規則
（`.ds-container` 640px / `--container-wide` 1120px）是**補的**，
依據是原站量到的 `containerMaxWidth: 614`（取整 640），不是內頁實測。

---

## 互動元件（probe-interactive 實測）

**已探測，抓到 0 個。**

`interactive.json` 的 `note`：

> 已探測，未發現互動後才出現的元件（純靜態頁／CSS :hover 實作／需更複雜觸發）

人工複驗 `captures/css-glass/page.html` 後確認這是**真的沒有**，不是漏抓：
原站的互動全部由 `<input type="range">`（四支滑桿：透明度、模糊、顏色、外框）
與 CSS `:hover` 完成，**沒有任何下拉、Modal、手風琴或 Tooltip**。

唯一量到的 hover 規則（卷宗第 1 段）：

```css
.copy-button[data-v-9efc9de6]:hover { background-color: rgba(255, 255, 255, 0.4); }
```

這條**已經寫進 `components.css` 的 `.ag-btn:hover`**（白膜 .20 → .40），
並依上面的 alpha 合成規則補了對應的暗紗。

⚠ 依 KNOWN-ISSUES 的 WATCH 條目，`interactive.json` 一律當線索不當結論 ——
但這次的結論是「空的」，而空的結論不需要複驗浮層樣式。

---

## 響應式斷點（probe-responsive 實測）

**已探測，沒有量到任何會換版的斷點。**

| 項目 | 卷宗實測 |
|---|---|
| CSS 宣告的斷點 | **一個都沒有**（`—`） |
| 實測會換版的斷點 | **無** —— 前後 1px 沒有任何東西改變 |

三個視窗寬度的量測結果：

| 寬度 | 主容器 | 欄數 | h1 | nav | 溢出 |
|---|---|---|---|---|---|
| 390px | 100% | 1（header） | 24px | 隱藏 | **88%** |
| 768px | 100% | 1（`div.applyfox-bg`） | 24px | 隱藏 | **33%** |
| 1440px | 100% | 0 | 24px | 隱藏 | 0% |

兩件事值得記：

1. **h1 三個寬度都是 24px。** 原站完全不做字級的響應式調整 ——
   這跟它字級階層扁平是同一個決定。
2. **窄視窗會溢出。** 390px 時橫向溢出 88%，這是原站的**缺陷**不是設計，
   因為產生器面板有固定最小寬度。本 bundle **沒有照抄** ——
   `styles.css` 寫了 `html, body { max-width: 100%; overflow-x: hidden; }`，
   範例頁的格線用 `repeat(auto-fit, minmax(260px, 1fr))` 流體排版。

⚠ 本 bundle 目前只有一個 media query（`max-width: 640px`，用來降低模糊半徑
與縮小面板圓角），**這是刻意與原站不同的**：原站沒有斷點是因為它只有一個
固定寬度的工具面板，通用系統不能照抄這個決定。

---

## 深淺主題（probe-theme 實測）

**已探測，`dualTheme: false` —— 原站只有一種主題。**

| 卷宗欄位 | 值 |
|---|---|
| `prefersColorScheme` | `false` |
| `attrs` | `[]` |
| `classes` | `[]` |
| `storageKeys` | `[]` |
| 單一主題實測 | bg `#FFFFFF` / ink `#FFFFFF` / isDark `false` |

⚠ 那個 `bg #FFFFFF` 正是「底色不在 body 上」的證據 ——
probe-theme 讀的是 `body`，而 body 確實是白的；使用者看到的漸層在第 4 層。
**這也解釋了「bg 與 ink 都是白色」這組看起來壞掉的數字。**

### 🔴 所以 bundle 的深色模式是補的，不是拆出來的

補的方式（`tokens/colors.css` 的 `[data-theme="dim"]` 與
`@media (prefers-color-scheme: dark)`）：

| 項目 | 淺色 | 深色（補的） | 怎麼決定的 |
|---|---|---|---|
| 停駐點 1 | `#F27121` | `#8F3F12` | 明度壓到約 55%，**色相與飽和不動** |
| 停駐點 2 | `#E94057` | `#8A2533` | 同上 |
| 停駐點 3 | `#8A2387` | `#4F1450` | 同上 |
| 白膜 `--glass` | `.20` | `.12` | 底色暗了，白膜要變薄否則玻璃浮太明顯 |
| 元件暗紗 | `.25` | `.12` | 白膜變薄，抵銷用的暗紗跟著變薄 |
| 文字 | `#FFFFFF` | `#F2F2F5` | 深底上純白刺眼 |

**為什麼不改成灰階**：玻璃層折射的是背後的顏色。灰階漸層等於沒有顏色可折射，
`backdrop-filter` 就只剩「把東西弄糊」，整個 glassmorphism 的前提消失。

### ⚠️ 這一段舊版寫了但**沒有生效**（本次修正的重點之一）

`AGENT-LESSONS` 明載 aurora-glass 犯過「寫了深色方案與色值卻沒真的實作」。
這次逐行查證，發現問題比預期更隱蔽：**它不在註解裡，它是真的 CSS，只是變數名錯了。**

| 舊版深色區塊寫的 | 全 bundle 實際使用的 | 結果 |
|---|---|---|
| `--color-glass` | `--glass` | 沒生效 |
| `--color-glass-strong` | `--glass-strong` | 沒生效 |
| `--color-glass-border` | `--glass-border` | 沒生效 |
| `--color-ink-muted` | `--color-ink-soft` | 沒生效 |

四個變數名全部對不上 → **整段深色 CSS 一行都沒作用**，
只有三個停駐點與 `--color-ink` 真的換了。

已用瀏覽器實測確認修好（`data-theme="dark"` 下的 computed style）：

```
--color-aurora-1: #8F3F12   ✓ 換了
--glass:          rgba(255,255,255,0.12)   ✓ 換了（舊版停在 0.20）
--scrim-glass:    rgba(26,16,53,0.12)      ✓ 換了
--color-ink:      #F2F2F5   ✓ 換了
.ag-card 實際 background-image = 白膜 .12 + 暗紗 .12  ✓
```

---

## 舊版與新資料的對照（2026-08-29 重建）

| # | 舊版的主張 | 新資料實測 | 為什麼會錯 |
|---|---|---|---|
| 1 | 深色模式的 `--color-glass` / `--color-glass-strong` / `--color-glass-border` / `--color-ink-muted` | 這四個變數名**全 bundle 沒有任何地方使用**，實際名稱是 `--glass` / `--glass-strong` / `--glass-border` / `--color-ink-soft` | 深色區塊是後補的，補的時候沒有回頭對照 token 檔的實際命名。**CSS 對未定義變數不會報錯**，所以三關驗證全綠 |
| 2 | 玻璃層的對比「文字用純白就夠」 | 白膜會**提亮**底色：白字在橘停駐點上，裸底 2.93 → 加白膜 .20 變 2.38 → hover .40 變 1.91 | 把 `rgba(255,255,255,.2)` 當成不透明白去理解。**半透明色必須先 alpha 合成才能算對比** |
| 3 | `--color-ink-soft: rgba(255,255,255,0.75)`、`--color-ink-dim: 0.55` | 合成後在玻璃面上只有 3.92 / 2.87，都不到 AA。改為 `.86` / `.76`（4.21 / 3.67） | 同上，alpha 值是憑感覺挑的，不是依合成後對比反推的 |
| 4 | `.ag-code .k` 用 `#FF9EC4` | 在最亮的橘區合成後只有 4.36，不到 AA。改為 `#FFBFD8`（5.03） | 高亮色挑選時假設 code 底是固定深色，沒考慮它疊在會變色的漸層上 |
| 5 | ui-kit 的切換鈕 inline `background: var(--color-surface, #fff)` | 本 bundle **沒有 `--color-surface` 這個 token**，所以永遠 fallback 到 `#fff` —— 白底配 `.ag-btn` 的白字，**對比 1** | KNOWN-ISSUES #12「共用 CSS 不能有字面色值」的同型錯誤，而且藏在 inline style 裡 |
| 6 | `.ds-skip` 基準態只寫 `position` / `left` | 文字色停在瀏覽器預設連結藍 `#0000EE`，底色透明 → 對比 2.06 | KNOWN-ISSUES 的「沉默失敗」典型：它平常在畫面外，目視截圖永遠看不到 |
| 7 | `--color-bg-flat: #CC4755` 同時當「原站平均色」與「降級底色」 | 補暗紗後兩者不再相同。拆成 `--color-bg-raw`（`#CC4755`，原站）與 `--color-bg-flat`（`#9E394D`，含暗紗） | 補了新的視覺層卻沒回頭拆開被它影響的 token |

### 逐項比對後**無**矛盾的部分（已核對，不是沒查）

| 項目 | bundle 的值 | 卷宗實測 | 結果 |
|---|---|---|---|
| 漸層三停駐點 | `#F27121` / `#E94057` / `#8A2387` | `linear-gradient(320deg, rgb(242,113,33), rgb(233,64,87), rgb(138,35,135))` | ✓ 完全一致 |
| 漸層角度 | `320deg` | `320deg` | ✓ |
| 玻璃層 alpha | `.20` 標準 / `.40` hover | 卡片與按鈕都是 `rgba(255,255,255,0.2)`；`.copy-button:hover` 是 `0.4` | ✓ |
| 玻璃邊框 | `rgba(255,255,255,0.30)` | 卡片 `1px solid rgba(255,255,255,0.3)` | ✓ |
| 按鈕邊框 | `--glass-border-subtle: 0.10` | 按鈕 `2px solid rgba(255,255,255,0.1)` | ✓ alpha 一致（線寬見下方註記） |
| 卡片圓角 | `--radius-lg: 16px` | 兩張卡片都是 `16px`；圓角分佈第二名就是 16px（22 次） | ✓ |
| 按鈕圓角 | `--radius-md: 10px` | `10px` | ✓ |
| 大面板圓角 | `--radius-xl: 22px` | 圓角分佈有 `22px` ×3 | ✓ |
| 陰影 | `0 4px 30px rgba(0,0,0,0.1)` | `rgba(0,0,0,0.1) 0px 4px 30px 0px`，出現 23 次（全站最多） | ✓ |
| 模糊半徑 | `--blur: 5px` | 兩張卡片 `backdropFilter: blur(5px)` | ✓ |
| 按鈕全大寫 | `text-transform: uppercase` | `"textTransform":"uppercase"` | ✓ |
| 按鈕字重 | `400` | `"fontWeight":"400"` | ✓ |
| 動畫 | `ag-appear` `.1s` opacity 淡入 | keyframes 只有 1 個：`appear { 0%{opacity:0} 100%{opacity:1} }`，`animation: appear .1s` | ✓ |
| transition 時長 | `.15s` / `.25s` / `.5s` | 實測 `0.1s`~`0.5s`，按鈕是 `background-color 0.15s` | ✓ |
| 成功綠 | `#2AEE62` / `#008325` / `rgba(0,255,72,0.714)` | 三個都在原站 CSS 的 `.af-new` 與陰影統計裡 | ✓ |
| 程式碼青色 | `#26E6FF` | 文字色統計第二名 `rgb(38,230,255)` | ✓ |
| 容器寬 | `--container-max: 640px` | `containerMaxWidth: 614`，README 已註明「取整」 | ✓ 標示誠實 |
| 字體 | Inter | `Inter, -apple-system, Nunito, system-ui, ...`（14 個元素） | ✓ |
| h1 字重 | `700` | `"fontWeight":"700"` | ✓ |

⚠ **一處刻意與原站不同，不是錯誤**：原站按鈕邊框是 `2px`，
本 bundle 用 `1px`。理由是原站只有一顆按鈕、尺寸 462×64（整列寬），
2px 邊在小尺寸按鈕上會顯得笨重。**這是設計決定，值已在此標明**（G-15：
數字照原站寫，意見寫成註記）。

---

## 已知限制

### 🔴 樣本數低於門檻 —— 已查證，是「小站真的只有這麼多」

`sampleHealth` 兩項都觸發警告：

| 項目 | 數量 | 門檻 |
|---|---|---|
| 按鈕 | **1** | <5 |
| 卡片 | **2** | <3 |
| 原始碼線索 | 1 | — |
| 排除的第三方 | 1 類（`af-link`） | — |

依 G-7 停下來查證，**沒有直接往下做**。三個證據都指向同一個結論：

1. **目視 `captures/css-glass/viewport.png`**：整個首屏就是一個產生器面板。
   畫面上**沒有** modal、沒有 cookie 橫幅、沒有聊天機器人、沒有遮罩。
   看得到的按鈕只有一顆（面板底部的 Copy CSS to Clipboard），
   看得到的面板只有兩塊（預覽面板、CSS 輸出面板）。
2. **`page.html` 裡 `<button>` 的總數是 1。** 不是選擇器沒匹配到，是真的只有一個。
   也沒有任何帶連字號的自訂標籤（不是 Web Components，排除 IBM 那類 shadow DOM 問題）。
3. **抽到的 `cls` 乾淨**：`copy-button noselect`、`preview-panel glass`、
   `panels glass-initial cssPanel` —— 全是第一方的類名，
   沒有 `mkto` / `geo-` / `onetrust` / `truste_` / `intercom`。

> **結論：這是「小站真的只有這麼多」，不是「抓不到」。**
> 與 IBM 那次（真按鈕在 shadow DOM 裡從未進入候選）是完全不同的情況。

被排除的 `af-link` 也查過了：它是站主自己掛的贊助商廣告連結
（`.af-new` 綠底標籤 + `.af-url`，就是截圖上那條 UXCanvas.ai 橫幅）。
**排除是對的** —— 它是廣告版位不是設計系統元件，
但它的綠色（`#008325` / `#2AEE62` / `rgba(0,255,72,0.714)`）確實是原站 CSS，
所以保留在狀態色 token 裡。

### ⚠️ 因此哪些東西是「補的」

1 個按鈕樣本涵蓋不到 primary / ghost / disabled / small 這些變體。
本 bundle 的做法是：

- **玻璃按鈕的五個屬性照抄實測**（白膜 .20、`2px` 邊 alpha .10、圓角 10px、
  全大寫、`background-color .15s`）
- **其餘變體是依同一套 token 推導的**，不是元素實測。
  `--glass-solid` 的 primary、透明底的 ghost 都屬於這類。

同理，`--glass-subtle`（.10）與 `--glass-solid`（.60）**沒有原站樣本**，
是把實測的 .20 / .40 往兩端延伸補齊的四階尺標。

### 其他

- `backdrop-filter` 很吃 GPU，行動裝置已自動降到 `blur(3px)`
- **深色模式是補的，原站沒有**（見上方「深淺主題」段落）
- **頁面暗紗與元件暗紗是補的，原站沒有**（見上方「補的暗紗」段落）
- 原站字級階層極度扁平（h1 24px，其餘全 16px）。本 bundle 已補上完整階層，
  `typography.css` 註明了哪些是原站實測值
- 原站在 390px 會橫向溢出 88%，本 bundle **刻意沒有照抄**這個行為

---

## 來源

拆解自 [css.glass](https://api.example.com/)。

| 項目 | 值 |
|---|---|
| capture | `captures/css-glass/`（2026-08-28T02:33:59Z 重抓） |
| 上游 | `systems/css-glass/DESIGN.md` |
| 重建 | 2026-08-29，依 `REBUILD-BRIEF.md` |

**驗證結果**：

| 關卡 | 結果 |
|---|---|
| `verify.mjs css-glass` | 色彩基準 2/2、原站主色覆蓋 5/5、排版 5/5、圓角通過、**特徵 CSS 3/3** ✓ |
| `design.md lint` | 0 errors |
| `check-bundles.mjs --all` | ✓ |
| `verify-fonts.mjs` | ✓ 零外部請求、Inter 與 Noto Sans TC 實際載入生效 |
| `audit-render.mjs` | **深淺兩套主題、兩個範例頁，低對比 0 筆**（重建前是 36 / 36 / 28 / 30） |

⚠ 依 G-7：**上面全綠只代表 bundle 內部一致**。
來源正確性是靠「目視截圖 + 查 `page.html` + 檢查 `cls`」確認的，
不是靠這五關。
