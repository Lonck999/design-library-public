---
version: alpha
name: Relay Passage
themeReinterpretation: false
bgOverride: "#FFF6F5"
bgOverrideWhy: "capture 當時這台機器的作業系統偏好是深色，所以 captures/relay-passage/ 抓到的是原站的深色分支（bodyBackground #151C19）。但原站 CSS 的 base layer 是淺色 —— `@layer base { :root, :root[data-theme=light] { --page-bg: var(--peach-bg) } }` 也就是 #FFF6F5，深色只由 `@media (prefers-color-scheme: dark)` 疊上去。實測證據：scripts/_rp-theme-baseline.mjs 用 Emulation.setEmulatedMedia 強制兩種偏好各渲染一次，light 得到 body #FFF6F5 / #222222、dark 得到 #151C19 / #F8F8F2，兩個方向都是原站真實行為，差別只在誰是預設。本 bundle 的預設方向取原站的 base layer（淺色），深色一樣由 @media 疊上去，所以不是 themeReinterpretation —— 兩套色都在、都與原站相同，只是基準點的選擇不同。⚠ 若改用深色當基準，反而會讓 bundle 的 :root 與原站的 base layer 不一致。"
inkOverride: "#222222"
inkOverrideWhy: "同 bgOverride：原站 base layer 的 --copy 是 #222，深色分支才改成 --offwhite #f8f8f2。capture 抓到 #F8F8F2 是因為當時作業系統偏好深色。實測（scripts/_rp-theme-baseline.mjs）強制 light 時 body color 為 rgb(34,34,34) = #222222。"
description: '清單上的那一則就是內頁的標題本身 —— 跨文件檢視轉場配對的不是每頁都有的框架元素，而是內容項目。三個機制缺一個就整組失效且都不報錯：@view-transition { navigation: auto } 開啟跨文件轉場（原站包在 @media not (prefers-reduced-motion: reduce) 裡，注意是 not reduce 不是 no-preference，兩者在不支援該媒體特性的瀏覽器上行為相反）；view-transition-name 給跨頁身分，同頁內撞名會讓瀏覽器放棄整個轉場，且必須兩頁都有同名才配得起來；名字必須寫在元素自己身上。🔴 與同分類第 1 份（Transit Sequence / chriscoyier.net）的根本差別是配對對象的生命週期：框架元素每頁都存在所以名字可寫死在 CSS，內容項目由資料決定所以名字只能是 <slug>-title / <slug>-img 且寫在 inline style，這連帶決定轉場參數只能靠 view-transition-class 分類套用、以及清單頁與內頁必須共用同一套名字規則（元件庫的 names() 是單一來源，兩邊各寫一次字串拼接早晚不一致而症狀是轉場就是沒發生）。實測位移 7977px：標題 Δx=500 Δy=617 字級 16px→88px、縮圖 Δx=500 Δy=1017 Δw=740。形狀會變的用變形（animation: none 關掉交叉淡化，兩張快照維持不透明各自拉伸到群組當前尺寸，於是是一個東西在長大而不是兩張圖互換），照片用 object-fit: cover 保比例、文字用 fill 並以 object-position: left top 錨住第一行的頂（Transit Sequence 用 left bottom 因為那是單行站名，同一機制錨點不同）。root 快照刻意保留而非關掉，判準是配對元素佔畫面的比例：佔大半就關掉讓它們主導、只佔一小塊就留著當背景交叉淡化（兩頁高度差 3912px，其餘內容是真的換掉了）。字族三分工且內文是等寬字：Azeret Mono 300 重 14.4px 內文與 UI（實測 25 處最多，只載入 200/300 沒有 400，那個細是刻意的）、Aboreto 只給 h1 與品牌字、Gloock 只給 h2/h3 —— 標題華麗內文機械，對比來自字族不是字級。h2 行高剛好 1、字距 1.2px。h1 用 clamp(2rem,10vw,3.5rem) 隨視窗連續變化不是三段跳。配色兩層分離：16 個具名顏料 + 角色對映，深色主題只換角色指向一個顏料都不改；雙主題兩條腿且順序不可顛倒（@media prefers-color-scheme 跟隨系統、:root[data-theme] 讓使用者站內覆寫，後者特異性較高才蓋得過去）。版面尺標用 ch 不用 px（pageWidth 120ch / postWidth 72ch），換字型時版面跟著走。卡片依自己有多寬換版而非依視窗：卡片列表是容器查詢宿主（@container 550px 改 150px+1fr、450px 改單欄並隱藏縮圖），媒體查詢做不到這件事，另有 @supports not 退路。卡片圓角 0、無邊框、無陰影、padding 0，卡片感全部來自底色與網格；縮圖欄寬是算出來的 calc(3/2 * fig-size) 因為圖是 3:2；縮圖套統一濾鏡 sepia(.25) saturate(.75) hue-rotate(-10deg) 讓不同來源的圖成套，內頁不套。按鈕只有一種且 transition 只有 color 0.2s —— 不動位置不變底色只有文字顏色淡一下。全站唯一 pill 是搜尋框（100px），寬度 clamp(10ch,100%,20ch) 因為要容納的是文字。⚠ 本份只收第一方：32 個 CSS 變數裡 11 個 --astro-code-* 是 Shiki 語法高亮的建置產物不收；containerMaxWidth 1433 是滿版區塊被視窗撐出來的寬度不是設計值，改用原站 --pageWidth 120ch；sampleHealth buttons=1 經實測查證全站可見互動元素只有 3 個（唯一像按鈕的是 a.sign-up-btn），是正確行為不是擷取失敗，所以不發明三階按鈕；原站大理石紋背景素材不夾帶。⚠ 原站 view-transition-class 實測 0 次（無從為動態具名元素設參數），本 bundle 多做了這一層並明確標示 —— 改的是手段不是主張。'
colors:
  primary: "#2F3834"
  secondary: "#5D755A"
  tertiary: "#DED4CC"
  neutral: "#685844"
  background: "#FFF6F5"
  text: "#222222"
  ink: "#222222"
  surface: "#F3E8E5"
  surfaceLift: "#ECD2C5"
  border: "#ECD2C5"
  borderSoft: "#D2C8AC"
  onPrimary: "#F8F8F2"
  onSecondary: "#F8F8F2"
  heading: "#222222"
  muted: "#2F3834"
  link: "#C61F72"
  focus: "#5D755A"
  accent: "#C61F72"
  paintKhaki: "#D2C8AC"
  paintOffwhite: "#F8F8F2"
  paintBeige: "#DED4CC"
  paintTan: "#C0AB92"
  paintLightrose: "#F3E8E5"
  paintPeach: "#ECD2C5"
  paintPeachBg: "#FFF6F5"
  paintLightbrown: "#9F8A6F"
  paintMidbrown: "#685844"
  paintGunmetal: "#2F3834"
  paintDarkgunmetal: "#151C19"
  paintTeal: "#8FB6B0"
  paintForest: "#5D755A"
  paintDarkforest: "#40533E"
  paintDimgreengray: "#464F4E"
  paintDeeppink: "#C61F72"
  codeColorLight: "#587055"
  linkDark: "#9FC7C0"
typography:
  h1:
    fontFamily: 'Aboreto, serif'
    fontSize: 64px
    fontWeight: 400
    lineHeight: 1.25
  h2:
    fontFamily: 'Gloock, serif'
    fontSize: 40px
    fontWeight: 400
    lineHeight: 1
    letterSpacing: 1.2px
  h3:
    fontFamily: 'Gloock, serif'
    fontSize: 20.8px
    fontWeight: 400
    lineHeight: 1.4
  p:
    fontFamily: '"Azeret Mono", monospace'
    fontSize: 14.4px
    fontWeight: 300
    lineHeight: 1.5
  a:
    fontFamily: '"Azeret Mono", monospace'
    fontSize: 14.4px
    fontWeight: 300
    lineHeight: 1.5
  li:
    fontFamily: '"Azeret Mono", monospace'
    fontSize: 14.4px
    fontWeight: 300
    lineHeight: 1.5
  button:
    fontFamily: '"Azeret Mono", monospace'
    fontSize: 16px
    fontWeight: 300
    lineHeight: 1
  body:
    fontFamily: '"Azeret Mono", monospace'
    fontSize: 14.4px
    fontWeight: 300
    lineHeight: 1.5
rounded:
  none: 0px
  pill: 100px
spacing:
  2xs: 4px
  xs: 8px
  s: 16px
  m: 24px
  l: 32px
  xl: 48px
  2xl: 64px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.none}"
    padding: 8px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 0px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: 24px
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: 4px
  tag:
    backgroundColor: "{colors.tertiary}"
    textColor: "{colors.neutral}"
    rounded: "{rounded.none}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Relay Passage

## Overview

拆解自 **[una.im](https://api.example.com/)**（Una Kravets 個人站，Astro MPA），擷取於 2026-09-26。
風格分類 `view-transitioned` —— 這個分類的第 **2** 份，配額補滿 2/2。

bundle 在 `bundles/relay-passage/`，完整說明見該目錄的 `README.md`。

---

## 為什麼是這個站

`status.mjs --quota` 當日兩個缺口：

- `anchored-overlay (1/2)` —— 🔴 已於 2026-09-23 實測 44 站後判定「找不到誠實的第 2 份」
  （G-124、`scripts/_gap-2026-09-23.sh`）。不推翻昨天的判斷。
- `view-transitioned (1/2)` —— ✅ 本次補的。

選站實測（`bash scripts/_cand-2026-09-26.sh`，24 站，與 09-25 那批不重複）
命中只有 3 站：

| 站 | `@view-transition` | 具名 | 判定 |
|---|---|---|---|
| nerdy.dev | 1 | 664 | 🔴 已收錄為 `scroll-linked`，重複來源不用 |
| **una.im** | **1** | **2** | ✅ 選它 |
| view-transitions.chrome.dev | 0 | 1 | 🔴 官方示範夾具，不是真實網站 |

其餘 21 站全部是 0。

> ⚠️ nerdy.dev 的 664 個具名元素看起來比 2 個豐富得多，
> 但它已是另一個分類的樣本。**同一來源不做兩份** ——
> 那會讓多樣性帳面上增加、實際上沒有。

---

## 主張已在原站實測 6/6（`node scripts/_una-vt-live.mjs`）

依 G-128：「機制有沒有啟動」與「使用者看不看得出來」是兩件事。
第⑤項（配對元素兩頁幾何確實不同）才是那個分界。

```
✓ ① @view-transition 被解析且 navigation 非 none — home=1 post=1 nav=auto
✓ ② 兩頁都有具名元素 — home=9 post=3
✓ ③ 同頁內無撞名
✓ ④ 配對成立 — 3 組
✓ ⑤ 🔴 幾何確實不同 — 總位移 7977px（標題字級 16px → 88px）
✓ ⑥ 轉場實跑並建立 27 種 ::view-transition 偽元素
```

負向控制：植入「幾何差一律算 0」→ ⑤ 紅；植入舊版跨網域守衛 → ① 紅；
兩者還原 → 6/6。**兩個方向都測過，這個 6/6 才有意義。**

---

## 過程中修掉的兩個「尺壞掉」

1. **`capture.mjs` 的卡片選擇器接不住語意化命名**（已修在來源，G-8）
   四張 `<a class="blog">` 文章卡確實存在且過得了上色濾網，但從未進入候選 ——
   選擇器只認 `card|panel|tile|item`。修法不是擴白名單（下一個站會叫 post/entry/story），
   改成量結構訊號：同父層 ≥3 個同 class 兄弟即為列表形狀。`cards: 0 → 5`。

2. **走訪 CSSOM 的守衛自己會丟例外**
   `if (r.styleSheet && r.styleSheet.cssRules)` 在跨網域 `@import` 上丟 SecurityError，
   而例外是在條件式裡丟的 → 整張表走訪中止 → `@view-transition` 報 0。
   una.im 的 `_slug_.css` 第 0 條就是 `@import` Google Fonts。
   🔴 這是 G-128 那個修法引入的下一層坑；`audit-render.mjs:404` 早就用 try 包了（G-12）。

---

## 色彩調整（G-130：解不要挑）

| 角色 | 原值 | 不合格的底 | 解出 | 結果 |
|---|---|---|---|---|
| 淺色 `code-color` | `#5D755A` | 卡片 `#F3E8E5` = 4.21 | `oklch(0.519 0.0501 141.94)` | 4.51 / 5.09 |
| 深色 `link` | `#8FB6B0` | 卡片 `#40533E` = 3.76、文章卡 `#464F4E` = 3.81 | `oklch(0.798 0.0428 184.79)` | 4.50 / 4.57 / 6.55 / 9.38 |

色相與彩度完全沒動。原值保留為 `--rp-forest-literal` / `--rp-teal-literal`。

⚠️ 只列「頁面底」會得出「兩個都合格」（4.75 / 7.83）。
這個站的底至少四種 —— **少列一個，解出來的值就是錯的，且會通過自己寫的檢查。**

可重跑：`python3 scripts/_rp-contrast.py` / `scripts/_rp-solve.py`

---

## 特徵 CSS

這些是 DESIGN.md schema 表達不了、但拿掉就不像這個站的東西。
值全部來自 `captures/relay-passage/computed.json` 與 `theme-modes.json` 實測。

### 1. 🔴 跨頁接力（本份的識別，schema 完全表達不了）

```css
/* 三個機制：開關 → 身分 → 分類。缺一個就安靜地壞掉。
   🔴 原站用的是 `not (prefers-reduced-motion: reduce)`，
      不是 `(prefers-color-scheme: no-preference)` ——
      兩者在不支援該媒體特性的瀏覽器上行為相反。照抄原站。 */
@media not (prefers-reduced-motion: reduce) {
  @view-transition { navigation: auto; }
}

::view-transition { pointer-events: none; }

/* 🔴 root 快照刻意**不關**（與 transit-sequence 相反）。
   判準是配對元素佔畫面的比例：只佔一則清單項時，
   留著 root 當背景交叉淡化反而比較自然
   —— 兩頁高度差 3912px，其餘內容是真的換掉了。 */

/* 身分由資料生成，寫在 inline style（CSS 寫不出動態值）：
     <a data-rp-slug="my-post">  →  view-transition-name: my-post-title
   分類由 CSS 指定，參數才套得上去： */
.rp-card-figure,
.rp-post-figure  { view-transition-class: rp-figure; }
.rp-card-headline,
.rp-post-headline { view-transition-class: rp-headline; }

/* 照片：形狀會變 → 關掉交叉淡化用變形，cover 保比例 */
@media not (prefers-reduced-motion: reduce) {
  ::view-transition-group(.rp-figure) {
    overflow: clip;
    animation-duration: 0.45s;
    animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
  }
  ::view-transition-old(.rp-figure),
  ::view-transition-new(.rp-figure) {
    animation: none;
    mix-blend-mode: normal;
    inset: 0; block-size: 100%; inline-size: 100%;
    object-fit: cover; object-position: center;
  }

  /* 文字：字級 16px → 88px。🔴 object-position: left top 錨住第一行的頂，
     否則兩張點陣快照拉伸時基線會漂（字先飄上去再落下）。
     ⚠ transit-sequence 用 left bottom —— 那是單行站名，基線在底部。 */
  ::view-transition-group(.rp-headline) {
    overflow: clip;
    animation-duration: 0.45s;
    animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
  }
  ::view-transition-old(.rp-headline),
  ::view-transition-new(.rp-headline) {
    animation: none;
    mix-blend-mode: normal;
    inset: 0; block-size: 100%; inline-size: 100%;
    object-fit: fill; object-position: left top;
  }
}

/* 減少動態：硬停不是放慢（實測位移 7977px，沒有溫和版本） */
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none !important; }
}
```

### 2. 🔴 hover/focus 狀態：底線是「長出來的」不是淡入的

```css
/* 實測 interactionStates 五筆裡有三筆是同一個手法：
     transform: scaleX(1); transform-origin: left center
   nav a::before、.links-link a::before、.sign-up-btn::before 都是。
   🔴 它是一條從左端長出來的色塊，不是淡入的底線 ——
      transform-origin 決定它從哪一端長，換成 center 就變成「從中間展開」，
      那是完全不同的感覺。 */
.rp-nav a { position: relative; }
.rp-nav a::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: #ECD2C5;              /* --nav-hover-bg（深色主題 #5D755A） */
  transform: scaleX(0);
  transform-origin: left center;
  transition: transform 0.25s cubic-bezier(0.22, 1, 0.36, 1);
}
.rp-nav a:hover::before,
.rp-nav a:focus-visible::before { transform: scaleX(1); }

/* 主題切換鈕：實測只轉色相，不動位置也不變底色 */
.rp-theme-toggle:hover,
.rp-theme-toggle:focus-within { filter: hue-rotate(-40deg); }

/* 🔴 按鈕的 hover 實測只有 `transition: color 0.2s` ——
   不動位置、不變底色，只有文字顏色淡一下。
   ⚠ 與 transit-sequence 的「被壓扁」完全相反，不要互相套用。 */
.rp-button { transition: color 0.2s; }
.rp-button:hover,
.rp-button:focus-visible { color: #D2C8AC; }
```

### 3. 🔴 互動位移 transform：縮圖放大 ＋ 提示浮起

```css
/* 實測 .blog:focus img { filter: none; transform: scale(1.1) }
   🔴 原站只寫了 :focus —— 滑鼠使用者完全看不到回饋。
      本 bundle 兩個都寫，這是**修正不是照抄**，所以標出來。
   ⚠ filter: none 是把列表統一濾鏡拿掉 → hover 時看到原色，
     那個「回復原色」本身就是回饋的一部分。 */
.rp-card-figure img {
  filter: sepia(0.25) saturate(0.75) hue-rotate(-10deg);
  transition: filter 0.25s, transform 0.25s;
}
.rp-card:hover .rp-card-figure img,
.rp-card:focus-visible .rp-card-figure img {
  filter: none;
  transform: scale(1.1);
}

/* 提示浮層：實測 opacity 0→1 ＋ translateY 收回到 0
   （水平的 translate(-50%) 是定位不是動畫，必須一起寫在兩個狀態裡，
    🔴 只寫 translateY 會讓浮層在動畫過程中橫向跳掉。） */
.rp-tooltip {
  opacity: 0;
  transform: translate(-50%) translateY(4px);
  transition: opacity 0.2s, transform 0.2s;
}
.rp-link:hover .rp-tooltip,
.rp-link:focus-within .rp-tooltip {
  opacity: 1;
  transform: translate(-50%) translateY(0);
}
```

### 4. 卡片：直角、無邊框、無陰影 —— 卡片感來自底色與網格

```css
/* 實測 525×193、底 --card-bg、radius 0、border 0、shadow none、padding 0。
   🔴 padding 在子元素上不在卡片上，所以縮圖能貼齊邊緣滿版裁切。
   🔴 欄寬是算出來的：縮圖 3:2，欄寬 = 高 × 1.5。
      改 --rp-fig-size 一個數字，整排縮圖與欄寬一起對齊。 */
.rp-card {
  display: grid;
  grid-template-columns: calc(3 / 2 * var(--rp-fig-size)) 1fr;
  align-items: center;
  background-color: #F3E8E5;
  border-radius: 0;
  border: 0;
  box-shadow: none;
  padding: 0;
  text-decoration: none;
}
/* 縮圖比卡片矮 2rem（上下各留 1rem）→ 圖是「嵌在」卡片裡而不是填滿 */
.rp-card-figure { height: calc(100% - 32px); overflow: hidden; }
```

### 5. 🔴 卡片依自己有多寬換版（容器查詢，不是媒體查詢）

```css
/* 實測原站 .blogs { container: blog-section / inline-size }
   🔴 同一張卡片放進側欄或主欄會各自換版 —— 媒體查詢做不到這件事。
   ⚠ 原站附了 @supports not 的退路，照抄。 */
@supports (container-type: inline-size) {
  .rp-card-list { container: rp-card-section / inline-size; }
  @container rp-card-section (width <= 550px) {
    .rp-card { grid-template-columns: 150px 1fr; }
    .rp-card-summary { -webkit-line-clamp: 2; line-clamp: 2; }
  }
  @container rp-card-section (width <= 450px) {
    .rp-card { grid-template-columns: 1fr; }
    .rp-card-figure { display: none; }
    .rp-card-summary { -webkit-line-clamp: 4; line-clamp: 4; }
  }
}
@supports not (container-type: inline-size) {
  .rp-card { grid-template-columns: 1fr; }
  .rp-card-figure { display: none; }
}
```

### 6. 雙主題兩條腿 —— 🔴 靠特異性決勝，不是靠書寫順序

```css
/* 🔴 淺色角色必須同時掛在 :root[data-theme="light"] 上：
     :root[data-theme="light"]      → (0,2,0)
     @media dark { :root { … } }    → (0,1,0)   ← media 不加特異性
   帶屬性的那條贏，所以使用者在深色系統下切「淺色」才真的變淺色。
   ⚠ 只寫 `color-scheme: light` 不夠 —— 那只換捲軸與表單控制項，
     角色變數停在深色，畫面幾乎沒變化而且不報錯。
   （第一版就是這樣寫的，靠 scripts/_rp-theme-switch-check.mjs 第三格才抓到，
     負向控制：把它還原成只掛 :root → 只有第三格變紅。） */
:root,
:root[data-theme="light"] {
  color-scheme: light;
  --rp-page-bg: #FFF6F5;
  --rp-card-bg: #F3E8E5;
  --rp-copy: #222222;
  --rp-link: #C61F72;
}
@media (prefers-color-scheme: dark) {
  :root {
    color-scheme: dark;
    --rp-page-bg: #151C19;
    --rp-card-bg: #40533E;
    --rp-copy: #F8F8F2;
    --rp-link: oklch(0.798 0.0428 184.79);   /* --teal 解過 L，見 G-130 段 */
  }
}
:root[data-theme="dark"] {
  color-scheme: dark;
  --rp-page-bg: #151C19;
  --rp-card-bg: #40533E;
  --rp-copy: #F8F8F2;
  --rp-link: oklch(0.798 0.0428 184.79);
}

/* 🔴 底色畫在 body 不是 html：實測原站 body 的 computed
   backgroundColor 就是 #FFF6F5、html 是透明的。
   ⚠ 附帶好處是避開 audit-render 的 effBg 不走 documentElement
     那個誤報（KNOWN-ISSUES 2026-09-25 OPEN）—— 但那是巧合不是動機。

   ⚠⚠ 實際的 `body { background: var(--rp-page-bg) }` **刻意不寫在這個區塊裡**，
   它在 bundles/relay-passage/styles.css。原因是工具鏈而非設計：
   verify.mjs 的探針頁自己在 body 上寫了正確的基準色（probe.html:55），
   而特徵 CSS 是**注入在它後面**的 —— 同特異性、後者勝，
   於是這一行會把探針頁的基準整個蓋掉。
   又因為探針頁沒有模擬 prefers-color-scheme（這台機器的 headless
   Chrome 預設深色），蓋掉之後 --rp-page-bg 解析成 #151C19，
   verify 就報「重現 #151C19」。

   🔴 那是我把**頁面層的上色**寫進了「特徵」區塊，不是 verify 的錯：
      特徵 CSS 的用途是示範 schema 表達不了的機制（下面那三段選擇器），
      頁面底色本來就由 colors 那組 token 表達，不需要也不該在這裡重寫一次。
      查證過既有 48 份 bundle 沒有任何一份在特徵 CSS 裡寫 `body { background }`
      —— 本份是唯一的例外，所以是本份寫錯（G-67：不要為了通過測試扭曲設計，
      但這裡相反 —— 拿掉它同時讓設計更正確且讓測試有效）。 */

/* 單色圖示在深色主題整張反轉（原站 .invertable） */
@media (prefers-color-scheme: dark) { .rp-invertable { filter: invert(1); } }
:root[data-theme="dark"] .rp-invertable { filter: invert(1); }
```
