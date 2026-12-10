# Marginalia

> 手繪／紙本風：歪邊、抖動線、紙紋、手寫字、便利貼。
> 用於個人網誌、筆記工具、獨立品牌、教育與兒童產品、手作與小農。

---

## ⚠️ 先講清楚：這份跟其他 13 份不一樣

**其他 bundle 都是拆解自某個真實網站，這份是合成的。**

`organic-handdrawn` 這個分類找了四個候選站（Jessica Hische、Oh Hello Co、
Oatly、Tony's Chocolonely）**全部不合格**，根本原因寫在 KNOWN-ISSUES：

> 手繪風的載體是**圖片素材、SVG 形狀、自訂字體**，不是 CSS token。
> 這套工具鏈抓的是 CSS，所以「抓得到的部分」剛好是這個風格最不重要的部分。

實例：Oatly 的動畫叫 `slide-in-from-top-squiggle`、`-jagged`，
名字是波浪和鋸齒，**實際只是 `translateY` 位移** —— 手繪感全在 SVG 形狀裡。

所以這份改用另一條路：**先驗證「純 CSS/SVG 能做出多少手繪感」，
再用驗證過的技法組成系統。** 每個技法都經過實測截圖確認，
不是憑感覺寫的。

**沒有抄任何人的美術資產。** 抄的是手法，不是圖。

---

## 快速開始

```html
<link rel="stylesheet" href="styles.css">
<link rel="stylesheet" href="components/components.css">
<script src="components/components.bundle.js"></script>

<script>
  document.body.innerHTML =
    Marginalia.Card({ title: '手繪卡片', body: '歪邊 + 紙張投影', tag: '筆記' });
</script>
```

`examples/ui-kit.html` 是所有元件一覽，`examples/home.html` 是完整頁面。

⚠ **JS 一定要載入。** `components.bundle.js` 會注入一段 SVG `<defs>`
（抖動 filter），沒有它 `.m-btn--primary` 的 `filter: url(#m-wobble)`
會**靜默失效** —— 按鈕還在，只是不抖，很難發現。

---

## 六個技法（全部實測過）

| # | 技法 | 成本 | 用在哪 |
|---|---|---|---|
| 1 | **不對稱 border-radius** | 一行 CSS，零成本 | 所有卡片、按鈕 |
| 2 | **SVG feTurbulence 位移** | 有 GPU 成本 | 只給主要按鈕 |
| 3 | **雙層描邊**（::before + ::after） | 兩個偽元素 | 只給主角面板 |
| 4 | **硬陰影**（模糊 0，偏移大） | 零成本 | 全站 |
| 5 | **SVG path 手繪線** | 零成本 | 底線、分隔線 |
| 6 | **feTurbulence 紙紋** | 零成本，檔案 0 KB | body 全域 |

### 1. 歪邊 —— 最重要的一個

```css
--wob-1: 255px 15px 225px 15px / 15px 225px 15px 255px;
--wob-2: 15px 225px 15px 255px / 255px 15px 225px 15px;
--wob-3: 125px 12px 210px 18px / 18px 200px 14px 130px;
```

`border-radius` 寫四個值加斜線，讓每個角的**水平半徑與垂直半徑不同**，
瀏覽器畫出來的框就會歪。

⚠ **三組值一定要輪流用。** 同一個值套在相鄰卡片上，
「歪」會變成「規律的歪」，那就穿幫了。`.ds-cards > .m-card:nth-child(3n+2)`
已經幫你輪替。

### 2. 真抖動

```css
<filter id="m-wobble">
  <feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="3"
    xChannelSelector="R" yChannelSelector="G"/>
</filter>
```

比歪邊更像手畫，因為邊線是**真的位移**了。
⚠ `scale` 超過 5 文字會開始糊，別套在有小字的元件上。

### 6. 紙紋 —— 檔案大小 0

```css
background-image: url("data:image/svg+xml,...feTurbulence...");
```

SVG **即時生成**的 noise，不是貼圖。可無限縮放、換色不用重出圖。
⚠ 一定要 `pointer-events: none`，否則整頁點不到東西。

---

## ⚠️ 四個容易寫錯的地方

### 1. 不要整頁用手寫字體

手寫字的可讀性天生比無襯線差 30% 以上。這套系統的規則很硬：

```
標題、標籤、旁批  →  Caveat / Zhi Mang Xing（手寫）
內文、表格、表單  →  LXGW WenKai TC（霞鶩文楷）
```

文楷本身就是楷體，有溫度但字面規整 —— 它負責承接「手感」而不犧牲閱讀。
**行書體（Zhi Mang Xing）絕對不能當內文**，17px 會糊成一團。

### 2. 沒有純黑，也沒有純白

```css
--color-bg:  #FDFBF5;   /* 紙，偏暖黃 —— 不是 #FFFFFF */
--color-ink: #2B2622;   /* 墨，偏暖褐 —— 不是 #000000 */
```

真實的紙不是純白，真實的墨不是純黑。用純黑白會讓所有手繪技法
瞬間看起來像「數位模擬手繪」而不是手繪。

### 3. 彩色墨水「當底色」和「當文字色」是兩組值

```css
--color-terracotta: #E07A5F;   /* 當底色。配深墨字對比 5.07 ✓ */
--color-accent-ink: #B84E34;   /* 當文字色。在紙上對比 4.86 ✓ */
```

⚠ 陶土色 `#E07A5F` 當文字放在紙面上，**對比只有 2.85，讀不到**。
旁批、連結、強調文字一律用 `-ink` 版本。

### 4. 底色不反轉的元件，文字色也不能反轉

標籤和便利貼的底色（芥末黃、鼠尾草綠）在深淺兩個模式下**都是亮色**。
文字用 `var(--color-ink)` 的話，深色模式會變成粉筆白配亮底 ——
**對比 1.19，整顆標籤看不見**。

```css
.m-tag, .m-sticky { color: #2B2622; }   /* ⚠ 寫死深墨，不跟主題走 */
```

這個坑在這份 bundle 犯了兩次（標籤一次、便利貼一次）才發現規律。

---

## 深色模式 = 黑板，不是「反轉的紙」

⚠⚠ **這是整套系統最需要想清楚的地方。**

手繪風的深色版如果只是把紙變黑、墨變白，會非常難看 ——
因為「白色的線畫在黑底上」在現實裡對應的不是筆記本，是**黑板與粉筆**。

所以深色版換的是整個隱喻：

| | 淺色 | 深色 |
|---|---|---|
| 隱喻 | 米色紙 + 褐色墨水 | 深綠黑板 + 粉筆 |
| 底色 | `#FDFBF5` | `#2A2E29` |
| 前景 | `#2B2622` 褐墨 | `#F2EDE3` 粉筆白（帶黃） |
| 彩色 | 飽和墨水 | **更淡更粉**的彩色粉筆 |
| 紋理 | `.055` 細紙紋 | `.085` 粗顆粒（黑板較粗糙） |
| 陰影 | 紙的投影 | 更深的黑影 |

切換用 `data-theme="dark"` 或 `Marginalia.applyTheme('dark')`。
沒存過偏好時**不寫 `data-theme`**，交給 `prefers-color-scheme`。

---

## 動效：東西是被「放上去」的，不是「滑進來」的

手繪／紙本的心理模型是**實體物件** —— 一張紙被放到桌上，
會有輕微的落下感和一點點旋轉，不會從螢幕外平滑飛入。

```css
@keyframes m-drop-in {
  0%   { opacity: 0; transform: translateY(-8px) rotate(-1.2deg) scale(.985); }
  100% { opacity: 1; transform: translateY(0) rotate(0) scale(1); }
}
```

卡片 hover 也一樣 —— **上浮要帶一點轉**：

```css
.m-card--interactive:hover { transform: translate(-2px,-3px) rotate(-.6deg); }
```

純垂直位移看起來像 UI，加 `-.6deg` 才像紙被拿起來。

**沒有 slide-in、沒有 fade-up、沒有視差。**

---

## 無障礙實測

深淺兩個模式，全站所有直接文字節點掃描 WCAG AA：**各 0 違規**。

修正過的三處：

| 項目 | 原本 | 改成 |
|---|---|---|
| `--color-ink-3`（淺） | `#8A7F72` 對比 3.79 ✗ | `#766B5D` 對比 5.03 ✓ |
| `--color-ink-3`（深） | `#948D80` 卡片上 3.64 ✗ | `#ABA294` 卡片上 4.75 ✓ |
| 主按鈕文字 | 白字 對比 2.90 ✗ | 深墨字 對比 5.07 ✓ |

⚠ 深色模式算對比要拿**最亮的表面**當基準（卡片），不是頁面底色。
`#948D80` 在黑板上是 4.19 過關，在卡片上只有 3.64 —— 只測底色會漏掉。

---

## 檔案結構

```
styles.css                 統一入口 + 紙紋 + focus
tokens/
  fonts.css                Caveat / Zhi Mang Xing / LXGW WenKai TC
  colors.css               紙張 + 黑板雙主題
  spacing.css              歪邊值、間距、硬陰影
  typography.css           字體分工、旁批、螢光筆
  motion.css               落下動畫、手繪線描繪
components/
  components.css           元件樣式
  components.bundle.js     零相依 vanilla JS，window.Marginalia
examples/
  ui-kit.html              所有元件
  home.html                完整頁面
assets/fonts/              內嵌字型 7.1MB
```

## 元件

`Card` `Panel` `Button` `Tag` `Sticky` `Quote` `Note` `Underline`
`Divider` `Input` `Textarea` `Field` `Topbar` `Footer` `Skeleton` `ThemeToggle`

## 內頁版面規則（probe-pages 實測）

**不適用 —— 沒有來源站可以探測。**

`probe-pages.mjs` 的作法是「從首頁挑代表性內頁，實際連網抓，找跨頁一致的規則」。
這份 bundle 沒有 `captures/marginalia/`，也沒有 `sourceUrl`（見 `synthetic.json`
的 `basis: "synthetic"`），**沒有任何頁面可以被探測**。

⚠ 這不是「跑過但沒東西」（那是 G-9 說的有效結果），
是**這支腳本對合成 bundle 結構上不適用**。兩者要分清楚。

**替代依據**：版面規則來自兩份 spike 的目視驗證
（`spike/handdrawn-techniques.html`、`spike/cjk-handwriting.html`），
以及本 bundle 自己的 `examples/home.html`。

**本 bundle 自己的版面規則**（自訂，不是實測自任何網站）：

| 項目 | 值 | 為什麼 |
|---|---|---|
| 主容器 | `--container-max` + `.ds-container` 左右內距 | —— |
| 行寬 | `--measure` | 手寫感字體的可讀性比無襯線差，行寬要比一般更保守 |
| 區塊上下內距 | `.ds-section { padding-top/bottom }` **分開寫不用簡寫** | KNOWN-ISSUES #17：`padding: X 0` 會把 `.ds-container` 的左右內距歸零 |

---

## 互動元件（probe-interactive 實測）

**不適用 —— 沒有來源站可以點擊。**

`probe-interactive.mjs` 會真的開瀏覽器點擊頁面找下拉／Modal／Tooltip。
沒有 `sourceUrl` 就沒有東西可點。

⚠ 而且就算硬找一個手繪風的站來跑也沒用 —— **這正是這個分類被判定不適用的原因**：

> 手繪風的載體是圖片素材、SVG 形狀、自訂字體，不是 CSS token。
> 這套工具鏈抓的是 CSS，所以「抓得到的部分」剛好是這個風格最不重要的部分。

實例：Oatly 的動畫叫 `slide-in-from-top-squiggle`、`-jagged`，
名字是波浪和鋸齒，**實際只是 `translateY` 位移** —— 手繪感全在 SVG 形狀裡。
`interactive.json` 抓到的會是一堆 `translateY`，完全沒有價值。

**本 bundle 的互動樣式全部是自己設計的**（沒有原站依據，也沒有假裝有）：

| 互動 | 做法 | 判斷依據 |
|---|---|---|
| 卡片 hover | `translate(-2px,-3px) rotate(-.6deg)` | 純垂直位移像 UI，帶旋轉才像紙被拿起來 |
| 進場 | `m-drop-in`：`translateY(-8px) rotate(-1.2deg) scale(.985)` | 實體物是被「放上去」的，不是「滑進來」的 |
| focus | 虛線 + 歪邊 outline（`--color-accent-ink`） | 標準 2px 實線太數位，虛線像用筆圈起來 |
| 骨架屏 | `m-sketch` 明暗呼吸，**不用 shimmer** | shimmer 是玻璃反光的隱喻，紙上沒有 |

---

## 響應式斷點（probe-responsive 實測）

**不適用 —— 沒有來源站的 @media 可以掃描。**

`probe-responsive.mjs` 做兩件事：掃原站 stylesheet 的 `@media` 排序、
再實測前後 1px 的換版差異。兩件都需要 `captures/<slug>/styles.css`，這份沒有。

**本 bundle 自訂的斷點（單一斷點 640px），以及本次的實測結果：**

| 視窗寬 | 橫向溢出 | h1 | body | 卡片寬 |
|---|---|---|---|---|
| 375px | **0%** | 38px | 17px | 339px |
| 390px | **0%** | 38px | 17px | 354px |
| 640px | **0%** | 38px | 17px | 289px |
| 768px | **0%** | **56px** | 17px | 345px |
| 1024px | **0%** | 56px | 17px | 307px |
| 1440px | **0%** | 56px | 17px | 325px |

（headless Chrome 六個寬度逐一量測，2026-08-29）

**讀法：**

- **零橫向溢出**，六個寬度全部通過 —— 沒有貼邊或水平捲軸
- **行動版字級確實有調整**：h1 56 → 38px（`components.css` 的 `max-width: 640px`
  改寫 `--text-h1/h2/h3`），符合「原站用流體排版也要有行動版字級調整」的要求
- ⚠ **內文 17px 跨所有寬度不變**，這是刻意的：
  文楷（LXGW WenKai TC）的字面比無襯線小，17px 已經是這套系統的可讀下限，
  再縮會傷到手寫風的可讀性——手寫感字體可讀性本來就比無襯線差 30% 以上
- ⚠ 640px 時卡片反而比 375px 窄（289 vs 339）：那是格線從 1 欄換成 2 欄的結果，
  不是 bug

---

## 深淺主題（probe-theme 實測）

**不適用 —— 沒有來源站可以切換比對。**

`probe-theme.mjs` 的作法是「三種切換機制依序試，實測比對色值」。
沒有原站就沒有東西可切。因此 **`dualTheme` 不是實測出來的，是本 bundle 自己定的**。

### 但雙主題本身有實測 —— 而且是端到端測的

REBUILD-BRIEF 給合成 bundle 的職責是「確認自身完整」，
所以這裡量的不是原站，是**這份 bundle 的切換到底能不能用**
（pitfall #20：「CSS 有、切換方式沒有」＝ 做半套）。

**測法**：headless Chrome 真的點下切換鈕，量 `document.body` 的 computed 底色。

| 步驟 | `data-theme` | body 底色 | 判定 |
|---|---|---|---|
| 初次載入（無 localStorage，模擬系統深色） | **`null`** | `rgb(42, 46, 41)` 黑板 | ✓ 沒硬寫屬性，`prefers-color-scheme` 生效 |
| 點一次切換鈕 | `light` | `rgb(253, 251, 245)` 紙 | ✓ **真的切得動** |
| 再點一次 | `dark` | `rgb(42, 46, 41)` | ✓ 可來回 |
| 重新載入 | `dark` | `rgb(42, 46, 41)` | ✓ 偏好有被記住 |

`localStorage` 實測內容：`[["marginalia-theme","light"]]`（切到淺色時）。

**四個檢查點逐一確認：**

| pitfall #20 的四種半套寫法 | 本 bundle |
|---|---|
| CSS 有兩套色票但 JS 沒有 theme API | ✓ 有 —— `applyTheme` / `currentTheme` / `initTheme` / `ThemeToggle` 全部掛在 `window.Marginalia` |
| ui-kit 沒有切換鈕 | ✓ 有 —— `ui-kit.html` 與 `home.html` 都掛 `M.ThemeToggle({ className: 'm-theme-toggle--fixed' })` |
| HTML 寫死 `data-theme` 蓋掉系統偏好 | ✓ **沒有寫死**。兩個 HTML 的 `<html>` 只有 `lang`，上方還留著註解說明為什麼刻意不寫 |
| `restore()` 沒存過偏好時硬套預設值 | ✓ **沒有硬套**。`initTheme()` 是 `if (saved === 'light' \|\| saved === 'dark') applyTheme(saved);` —— 不符合就什麼都不做 |

`shoot-themes.mjs` 的獨立驗證（CDP `Emulation.setEmulatedMedia`，
**不是** `--blink-settings=preferredColorScheme`，那個在 headless=new 不生效）：

```
✓ marginalia   淺 rgb(253, 251, 245)   深 rgb(42, 46, 41)
```

### 深色版是「黑板」不是「反轉的紙」

這是這套系統最重要的設計決定，不是色值反轉：

| | 淺色 | 深色 |
|---|---|---|
| 隱喻 | 米色紙 + 褐色墨水 | **深綠黑板 + 粉筆** |
| 底色 | `#FDFBF5` | `#2A2E29` |
| 前景 | `#2B2622` 褐墨 | `#F2EDE3` 粉筆白（帶黃） |
| 彩色 | 飽和墨水 | 更淡更粉的彩色粉筆 |
| 紋理 | `.055` 細紙紋 | `.085` 粗顆粒（黑板較粗糙） |

---

## 舊版與新資料的對照（2026-08-29 重建）

**這份沒有「新資料」可以對照** —— 沒有 capture、沒有四份 probe JSON。
所以這一節做的是**自我一致性稽核**，不是與來源比對。

### 逐項比對後無矛盾（已核對的項目）

| 項目 | 核對方式 | 結果 |
|---|---|---|
| README 宣稱「合成、無來源站」 | 對照 `synthetic.json` 的 `basis: "synthetic"` 與 KNOWN-ISSUES 的 organic-handdrawn 結案條目 | ✓ 三處說法一致 |
| 六個技法清單 | 對照 `synthetic.json` 的 `techniques` 陣列 | ✓ 六項逐字相同 |
| 色票 `#FDFBF5` / `#2B2622` / `#E07A5F` / `#81A684` / `#E9C46A` / `#7A9CC6` | 對照 `synthetic.json` 的 `palette` 與 `tokens/colors.css` | ✓ 一致 |
| 字型 Caveat / Zhi Mang Xing / LXGW WenKai TC | `verify-fonts.mjs` 實際載入清單 | ✓ 三個都真的載入，零外部請求 |
| 「WCAG AA 各 0 違規」 | 本次重跑 `audit-render.mjs` 深淺四趟 | ✓ `lowContrast: none` ×4 |
| 「歪邊三組值輪替」 | `spacing.css` 的 `--wob-1/2/3` + `nth-child(3n+2)` 規則 | ✓ 在 |
| `.m-tag` / `.m-sticky` 寫死 `#2B2622`（#15） | grep components.css | ✓ 在 |
| `--color-terracotta` / `--color-accent-ink` 拆兩組（#16） | grep colors.css | ✓ 在 |
| `.ds-section` 不用 padding 簡寫（#17） | grep spacing.css | ✓ 已用 `padding-top/bottom` |
| `openIssues: 0` | 對照 KNOWN-ISSUES 的 🔴 OPEN 區 | ✓ 兩條 OPEN（ibm probe、carbon-enterprise）都與本 bundle 無關 |

### 本次改正的項目

| # | 問題 | 改成 | 為什麼 |
|---|---|---|---|
| 1 | `enableMotion()` **無條件**加 `.m-motion-ready`，reduced-motion 時也加 | 先讀 `matchMedia('(prefers-reduced-motion: reduce)')`，是 reduce 就直接 return | 原本靠 `motion.css` 的 `animation: none !important` 兜住，實測 reduced-motion 下 `m-motion-ready: true`。**能動但靠 !important 撐著** —— 日後有人拿掉那條 `!important`（很合理的重構）動畫就會回來。這是 conference-vivid pitfall #5c 的同型問題：正確做法是**在來源就不加**，不是靠下游擋 |

⚠ 這一條也是 **G-12「能力不會自己跨檔案傳遞」的實例**：
conference-vivid 的 `initMotion()` 早就有 `if (reduced …) return;`，
但 marginalia 的 `enableMotion()` 沒有。同一個坑在另一個檔案裡還在。

---

## 已知限制

- ⚠ **無來源站、無 probe 資料。** 這份是合成的（`synthetic.json` 的
  `basis: "synthetic"`）。四份 probe 腳本（pages / interactive / responsive / theme）
  **結構上不適用**，因為它們全部需要一個 `sourceUrl` 或 `captures/<slug>/`。
  原因見上方四個 probe 段落與本檔開頭
- **體積 7.8MB**，是其他 bundle 的 1.7 倍 —— 中文手寫字型沒辦法再瘦
  （文楷已經只取 400 一個字重，從 16.4MB 砍下來的）
- 文楷**只有 400 字重**。內文不能用粗體，h4 靠字級與顏色區分
- `filter: url(#m-wobble)` 需要 JS 注入 SVG defs，純 CSS 環境會失效
- 紙紋是 `position: fixed` 的全螢幕層，極長頁面在低階裝置上可能有重繪成本
- 手繪風不適合資訊密集介面（儀表板、資料表格）—— 歪邊與抖動會讓
  對齊感消失，資料看起來不可信
