---
version: alpha
name: Gutter Hold
themeReinterpretation: false
description: '捲軸出現的時候版面不要橫跳、左右滑的時候不要被瀏覽器拿去上一頁——這兩件事由 CSS 宣告而且分軸處理。本份是 scroll-boundary 的第 2 份（維度 2026-10-10 新增），而選它的理由是第 1 份 chain-brake 的 README 最後一節自己記下的空洞：chain-brake 的原站 heroui.com 的 scrollbar-gutter 22 條宣告全部是 auto 而 stable 這個字在它 916KB CSS 裡出現 0 次，所以它做到了把捲軸外觀收斂成 token 但沒有做到捲軸出現時版面不要橫跳。本份補的正是後者：ant.design 的 scrollbar-gutter 有 7 條宣告 5 個相異選擇器而且全部是 stable，CDP 實測 computed 也是 stable 並確認那些元素真的可捲（.dumi-default-table-content 橫向 1135/928）。兩份在同一個維度裡問的是同一件事的兩個相反端：chain-brake 的 overscroll-behavior 寫在 11 個彈層元件上而且兩軸一起 contain，本份則只在 html 上做橫軸（overscroll-behavior-x: contain，縱軸刻意留 auto）加上兩個 toast 容器做兩軸 contain。那個單軸是本份最該記住的一件事而且我差點記錯：第一輪量測我只印了 overscroll-behavior-y 拿到 auto，而 auto 看起來就像宣告被蓋掉或寫錯了，補量兩軸才看到 ob-x=contain / ob-y=auto——所以單軸宣告必須兩軸都印，否則另一軸的 auto 會被讀成失效。而且那個單軸是有意義的設計決策不是漏寫：橫軸 contain 擋掉觸控板左右滑觸發上一頁的手勢（文件站的程式碼區塊與寬表格常常要橫捲很容易誤觸），縱軸 auto 保留 Android 下拉更新與 macOS 橡皮筋，兩軸一起 contain 會把後者一起關掉而在桌機上完全看不出差別。scrollbar-gutter 的另一件事是它不是全域開的（html 與 body 實測都是 auto），只開在內容長度會變捲軸會忽然出現的容器上：寬表格、程式碼區塊、程式碼編輯器、虛擬清單、搜尋結果彈層，代價是內容不滿一格時右邊會留著那條空白所以不該是全域預設，這是原站的判斷本 bundle 照做。捲軸外觀收斂成三個 token（scrollbar-width 原站 16 條宣告 14 個相異選擇器其中 thin 十二處 none 兩處、scrollbar-color 5 條值全部是 thumb 加 transparent 這個形狀），那兩處 none 是 .ant-message-list 與 .ant-notification-list 刻意藏捲軸因為它們是 pointer-events:none 的覆蓋層。雙主題的部分 theme-modes.json 報 dualTheme:false 而且 mechanism.classes 是 dark，兩個都錯：KNOWN-ISSUES 2026-10-02 與 10-03 已記 dualTheme:false 不可當成單一主題的證據一律自己用 CDP 兩輪量，實測 light 側 body bg #FFFFFF dark 側 #141414 且 100 個 --ant-color-* token 有 97 個不同，機制是 html[data-prefers-color] 屬性不是 class。而那 97 個差異差點被我記成 0：第一輪我從 documentElement 讀那些變數拿到 100 個空字串而空字串相減之後也是 0 個不同，與真的沒變在輸出裡完全不可分辨（KNOWN-ISSUES 2026-10-14 changedVars 永遠空掉的同型假象），原因是 Ant Design v6 把變數掛在 css-var-_R_* 這種 scoped class 的持有者上 :root 上一個都沒有，所以量 CSS 變數前必須先確認讀到的值不是空字串因為空值的差集永遠是空集合而它看起來像結論。驗證做了 26 條主張全部量 computed 值加上該元素是否真的可捲而不是量規則存在嗎，而且核心那條量的是實際像素寬度不是 computed 字串：scrollbar-gutter:stable 的意義是捲軸出現時內容寬度不變那只能靠加內容前後各量一次 clientWidth 才驗得到，實測 auto 那格縮 15px 而 stable 那格縮 0px。四個方向的負向控制都跑過：把 html 的單軸改成兩軸則那條縱軸必須是 auto 的斷言轉紅、把 stable 改成 auto 則兩條轉紅、在 components.css 偷放一條 scrollbar-width 則單一來源那條轉紅、而乾淨狀態回到 26/26。流程中有一條植入之後全綠的，而那不是斷言不夠：我第一版在 styles.css 檔頭寫了 boundary.css 必須最後載入否則規則還在 CSSOM 裡但不生效（G-121 的形狀），聽起來很有道理但我沒查——實測 boundary 的 16 個選擇器與 components 的 26 個與 layout 的 18 個零交集，沒有任何一個選擇器在兩邊寫同一個屬性，所以把 boundary.css 移到最前面所有斷言照樣綠而那是因為那條主張本來就沒有東西可以蓋（植入全綠的第三種解釋）。處置不是補一條測試去保護一個冗餘的規則而是換成一條更強且可驗的性質：邊界屬性只准出現在 boundary.css，順序是希望不要被蓋掉而單一來源是不可能被蓋掉，這條由主張群六守著違反時會紅。驗證器自己也修了三個 bug 並留在註解裡：第一個是我為了讓捲軸有實體寬度掛了 --force-renderer-accessibility 而那跟捲軸毫無關係（它開的是無障礙樹），我還在同一段註解裡寫了理由＝聽起來負責的理由包著沒查證的事實，正解是 --disable-features=OverlayScrollbar；第二個是 CSSOM 走訪回報 total=0 而原因不是沒有規則，Chrome 支援 CSS nesting 之後普通的 CSSStyleRule 也有 .cssRules（一個空的 CSSRuleList 而且 truthy）於是 if (r.cssRules) 對每一條規則都成立全部遞迴進空清單，而這個 bug 的方向是讓所有計數歸零而誠實性斷言正是必須是 0 所以它們會因為壞掉而通過，只有那條 total>50 的哨兵攔得住；第三個是我在注入瀏覽器的 template literal 裡用反引號括屬性名，字串直接被截斷 Node 報 missing ) after argument list 而我連踩兩次。無障礙的部分抓到四個原站缺口而且是我自己實算才抓到的不在 extract 的 warning 裡：原站淺色 primary 白字 4.10、深色 danger 當文字 4.35、淺色 error 當文字 3.27、兩個模式的 primary 當連結文字分別是 3.55 與 4.10，全部不到 AA 4.5。處置方式是不動原本的 token（它們同時用在邊框填色圖示 focus 環上，改暗會連帶改掉那些地方就不是拆解而是重新設計）而是另開文字專用的 --gh-primary-solid 與 --gh-error-text 與 --gh-link，值全部取 Ant Design 自己色階裡的鄰階不是我挑的顏色。而這一段本身出過三次錯必須記下來：我手寫的對比值有三個是編的（寫 3.68 實算 4.10、寫 5.39 實算 6.16、寫 7.09 實算 6.51），第三次還發生在剛為前兩次修完之後，而有具體小數的數字看起來就像量過的所以沒有人會去查——現在所有對比值一律從 scripts/_gh-contrast-2026-10-16.py 的輸出複製。誠實留下的空洞三件不藏：第一是 overflow-anchor 原站 0 處本份也不假裝有（chain-brake 已記全庫 72 份 capture 的有效宣告只有 5 處全是 none，它是 G-170 警告的規格存在但生態還沒開始用的形狀，要看最小實作去 chain-brake 的 .cb-feed 那裡也標了非原站拆下來的）；第二是卡片與按鈕邊框的非文字對比只有 1.40 與 1.83 沒有過 WCAG 1.4.11 的 3.0，那是原站的實測值本份照抄不改（改了會讓整個深色介面的層次感變成另一個設計），處置是在 forced-colors 模式下換成 CanvasText；第三是間距基數的信心只有 0.69 extract 自己標了偏低，尺標 [2,4,6,7,8,12,16,20,24,32] 裡 2 與 6 與 7 不是 4 的倍數，本份照抄不四捨五入成漂亮的尺標而 7 與 15 是 Ant Design 的 padding-inline 加 1px border 剛好湊成 8 與 16 的設計不是隨便的數字。字型不內嵌（有 .no-webfonts 標記且裡面寫了理由）：原站的主字族本身就是系統字體堆疊 90 處不是 web font，AlibabaSans 與 Avenir 只是堆疊裡的第一順位後面照樣接系統字體所以本份走的是原站自己的 fallback 路徑不是少了什麼，而 AlibabaSans 不內嵌的理由是授權（阿里巴巴普惠體的條款限制商業再散布而本 bundle 會被當成元件庫散布）。extract 說原站有 25 組自訂 CSS 動畫務必寫進特徵 CSS 但本份一組都不借，antZoomIn 與 antSlideUpIn 那些是彈層進出動畫屬於別的維度搬進來只會稀釋識別度（G-88 與 G-90）。來源乾淨度：capture 抓到 1779 元素 12 按鈕 10 卡片 sampleHealth 零 warning 且 thirdPartyExcluded 是空的，按鈕 class 全部是 ant-btn 與 ant-segmented 系第一方 token，第三方名稱 mkto 與 geo- 與 onetrust 與 truste_ 與 intercom 與 drift 與 zendesk 與 hubspot 在 computed.json 裡全部 0 次命中，1532KB CSS 全第一方零外站，page.html 沒有任何帶連字號的自訂元素標籤所以不是 Web Components（G-7 的 ibm 事故形狀不存在）。G-7 第三條要求打開 viewport.png 用眼睛看而本機沒有視覺工具，改用 _cb-shot-check 做像素統計：viewport 與 mobile 兩張的中央與邊框亮度差只有 -0.6 與 -2.3、右下角高彩度像素 0.0%、最大亮度桶佔 65% 與 68%，結論寫成像素統計未發現大面積覆蓋物而不寫成我看過畫面很乾淨因為那是推論不是人眼。G-143 已查：python3 scripts/check_prior_verdict.py https://ant.design/ 回報 captures 裡沒有這個網域的既有記錄，而全 repo grep ant.design 的命中只有 chain-brake 把它列為次選那三處。選站是實測排名不是印象：node scripts/_cand-scrollbound-2026-10-10.mjs 掃 8 站，ant.design 核心軸 11 擴散 10 排第一，後面是 tldraw 6、zed.dev 4、obsidian.md 4、raycast 3、posthog 1、excalidraw 1、cal.com 1。'
colors:
  # 🔴 實測 captures/gutter-hold/。capture 抓到的是 dark 那一套
  #   （pageBackground #141414 / pageInk #FFFFFF，實測 bodyContrast 13.43）
  #   —— 那不是我挑的，是 headless Chrome 當下的 data-prefers-color 決定的。
  #
  # 🔴 文字專用色（primary-solid / error-text / link）**不是原站的值**，
  #   是從 Ant Design 自己的色階裡換鄰階。原站那四處都不到 AA 4.5。
  #   實算：python3 scripts/_gh-contrast-2026-10-16.py
  primary: "#1668DC"
  secondary: "#4A9BFF"
  tertiary: "#D89614"
  neutral: "#424242"
  background: "#141414"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  surface: "#1D1D1D"
  surfaceLift: "#242424"
  surfaceSink: "#000000"
  border: "#303030"
  borderStrong: "#424242"
  # 深色側 primary 上用白字：#FFFFFF on #1668DC ＝ 5.19 ✅ 過 AA
  onPrimary: "#FFFFFF"
  onSecondary: "#141414"
  heading: "#FFFFFF"
  muted: "#8C8C8C"
  # 🔴 link 不是 primary：#1668DC 當文字只有 3.55。#4A9BFF ＝ 6.51 ✅
  link: "#4A9BFF"
  visited: "#8C8C8C"
  focus: "#1668DC"
  accent: "#1668DC"
  accentStrong: "#4A9BFF"
  accentHover: "#4A9BFF"
  accentActive: "#242424"
  # 🔴 danger 當文字用 #E84749（4.76 ✅）不用原站的 #DC4446（4.35 ✗）
  danger: "#E84749"
# 🔴 三個霓虹色排除（G-76：判準用聲明不用推斷）。
#   verify 報「原站主色 #5939DC / #EE35F1 / #00D6FF 在 token 裡沒有對應」，
#   逐一查 page.html 的 inline style 之後確認那三個**不是色票**：
#     opacity: 0.11~0.20; width/height: 300px; border-radius: 50%;
#     background: rgb(238,53,241); filter: blur(100px)
#   ⇒ 首頁 hero 的裝飾光暈，三顆 300px 的圓被 blur(100px) 糊開、
#     不透明度只有一成多，**畫面上根本不是那個顏色**。
#   ⚠️ 證據：那三個色在 1532KB 的 styles.css 裡是 **0 次命中**
#     （含 rgb() 寫法）—— 它們只存在於 inline style。
#     ＝ cloudscape 那條教訓的同型（CSS 統計查不到的色不是設計 token）。
#   🔴 **不是第三方污染**（全是 ant.design 自己的 DOM），
#     但也**不是設計系統的色票** —— 是會動的背景裝飾。
#     把它們塞進 token 會產生三個原站沒有的實心色。
excludeColors: "#5939DC, #EE35F1, #00D6FF"
excludeColorsWhy: "首頁 hero 的裝飾光暈：300px 圓 + blur(100px) + opacity 0.11~0.20 的 inline style，畫面上不是該色；三者在 1532KB styles.css 裡 0 次命中，只存在於 inline style，不是設計系統的色票"
typography:
  # 🔴 原站的主字族本身就是系統字體堆疊（90 處），不是 web font。
  #   AlibabaSans（89 處，標題）與 Avenir（6 處）只是堆疊裡的第一順位，
  #   後面照樣接系統字體 ⇒ 本 bundle 走的是原站自己的 fallback 路徑。
  #   不內嵌的理由見 bundles/gutter-hold/.no-webfonts。
  h1:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 38px
    fontWeight: 900
    lineHeight: 1.21
  h2:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.4
  h3:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  p:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
  li:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
  button:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
  body:
    fontFamily: '-apple-system, system-ui, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.57
# 🔴 實測基數 4（信心 **0.69**，extract 自己標了偏低），
#   尺標 [2,4,6,7,8,12,16,20,24,32]，樣本 11 / 加權 428。
#   ⚠️ 2 與 6 與 7 不是 4 的倍數 —— 照抄，不四捨五入成「漂亮的尺標」。
#      7 與 15 是 padding-inline 加 1px border 湊成 8 與 16 的設計。
spacing:
  xs: 4px
  sm: 8px
  base: 16px
  md: 20px
  lg: 32px
# 🔴 實測基數 4（信心 0.97，樣本 5 / 加權 993），尺標 [0,4,6,8,12] ＋ pill。
#   ⚠️ pill 實測是 100px 不是 9999px。
rounded:
  none: 0px
  sm: 4px
  base: 6px
  md: 8px
  lg: 12px
  full: 100px
---

# Gutter Hold

> **捲軸出現的時候版面不要橫跳、左右滑的時候不要被瀏覽器拿去上一頁 ——
> 這兩件事由 CSS 宣告，而且分軸處理。**

拆解自 [ant.design](https://ant.design/)（Ant Design 官方文件站），擷取 2026-10-16。
風格分類 `scroll-boundary` —— **第 2 份（2/2）**。

完整的選站紀錄、量測器 bug、刻意偏離：`bundles/gutter-hold/README.md`。

---

## 這個維度在問什麼

全庫已有五份 bundle 碰「捲動」，但問的都不是「邊界」：

| bundle | 問的是 |
|---|---|
| `snap-compass` | 捲動**落在哪個點**（對齊） |
| `agent-reel` | 動畫**進度綁捲動位置** |
| `relay-passage` | 換頁時的**連續性** |
| `transit-sequence` | 多段**時間軸編排** |
| `scroll-cinema` | 捲動當**播放頭** |

🔴 本維度問**捲動容器的邊界行為**：捲到盡頭之後那個手勢交給誰、
捲軸出現時版面要不要讓位。那是「**邊界與守恆**」，不是「位置與進度」。

### 🔴 與第 1 份（`chain-brake`）的分界

同一個維度，兩份是同一件事的**兩個相反端**：

| | `chain-brake`（heroui.com） | `gutter-hold`（ant.design） |
|---|---|---|
| `overscroll-behavior` | **11 個彈層元件**、兩軸一起 contain | 🔴 **html 只做橫軸** ＋ 2 個 toast 容器兩軸 |
| `scrollbar-gutter` | 22 條**全是 `auto`**，`stable` 出現 **0 次** | 🔴 **7 條全是 `stable`**，5 個相異選擇器 |
| 做到了 | 捲軸外觀收斂成 token | ＋ **捲軸出現時版面不橫跳** |
| `overflow-anchor` | 0 處（自己寫最小實作並標示） | 0 處（**不假裝有**） |

🔴 **本份補的正是 chain-brake README 最後一節自己記下的空洞**
（「要找有 `scrollbar-gutter: stable` 真實案例的站」）。
⚠️ 它當時指名的候選就是 ant.design，但本夜**重新實測確認後才用** ——
舊的候選名單可能已經不成立（G-96 的形狀）。

---

## 特徵 CSS

### ① 🔴 單軸截斷（本份最該記住的一件事）

```css
html {
  /* 橫軸截斷：擋掉觸控板左右滑觸發「上一頁」 */
  overscroll-behavior-x: contain;
  /* 🔴 縱軸**不宣告** —— 保留 Android 下拉更新與 macOS 橡皮筋 */
}
```

🔴 **我差點把這條記成「沒生效」。**
第一輪量測只印了 `overscroll-behavior-y`，拿到 `auto` ——
而 `auto` 看起來就像宣告被蓋掉或寫錯了。
補量兩軸才看到 `ob-x=contain / ob-y=auto`。

> **單軸宣告必須兩軸都印**，否則另一軸的 `auto` 會被讀成失效。

⚠️ 而且這個單軸是**有意義的設計決策**，不是漏寫 ——
寫成 `overscroll-behavior: contain` 會把縱軸一起關掉，
**而在桌機上完全看不出差別**。

### ② 🔴 捲軸槽預留（本份的主角）

```css
/* 預設 auto —— 與原站一致（html / body 實測都是 auto） */
:root { --gh-scrollbar-gutter: auto; }

/* 只開在「內容長度會變、捲軸會忽然出現」的容器上 */
[data-gh-gutter="stable"] { scrollbar-gutter: stable; }

.gh-table-scroll,            /* 原站 .dumi-default-table-content */
.gh-code-scroll {            /* 原站 pre.prism-code */
  overflow: auto;
  scrollbar-gutter: stable;
  overscroll-behavior-x: contain;
}
```

原站的五個真實落點：寬表格、程式碼區塊、程式碼編輯器、虛擬清單、搜尋結果彈層。
**共同點是內容長度會變。**

⚠️ 代價：內容不滿一格時右邊會留著那條空白 ⇒ **不該是全域預設**。
🔴 這是原站的判斷（`html`/`body` 實測 `auto`），本 bundle 照做。

### ③ 捲軸外觀收斂成三個 token

```css
:root {
  --gh-scrollbar-width: thin;
  --gh-scrollbar-thumb: rgba(255, 255, 255, 0.3);   /* 淺色 rgb(234,234,234) */
  --gh-scrollbar-track: transparent;
}

.gh-table-scroll, .gh-code-scroll, .gh-listbox {
  scrollbar-width: var(--gh-scrollbar-width);
  scrollbar-color: var(--gh-scrollbar-thumb) var(--gh-scrollbar-track);
}

/* 🔴 toast 覆蓋層是唯一的例外：原站刻意藏捲軸 */
.gh-toast-layer { scrollbar-width: none; }
```

原站實測 `scrollbar-width` 16 條 / 14 個相異選擇器（`thin` ×12、`none` ×2），
`scrollbar-color` 5 條 —— 它確實是系統，不是單處 hack。

### ④ 落點補償：寫在 `[id]` 通用選擇器上

```css
[id] { scroll-margin-block-start: var(--gh-anchor-offset, 80px); }
```

🔴 原站的做法很省：**任何可被 `#hash` 跳到的元素自動補償**，不必逐個元件寫。
⚠️ 原站的 `scroll-padding` 是 **0 條** —— 它選了 `margin` 不是 `padding`。
差別是 padding 寫在捲動容器上（一處管全部），
margin 跟著目標走（容器換了也還對）。原站選後者。

### ⑤ 覆蓋層的 pointer-events 兩段式

```css
.gh-toast-layer   { pointer-events: none; }   /* 容器不吃點擊 */
.gh-toast-layer > * { pointer-events: auto; } /* 但 toast 自己要能點 */
```

🔴 少了第二行，toast 上的按鈕點不到；
少了第一行，**整個畫面被這層不可見的覆蓋層吃掉點擊**。

### ⑥ 陰影：兩階 ＋ 主色投影（原站實測）

```css
:root {
  /* 原站 .ant-btn 實測（12 次）—— 2px 無模糊的「硬投影」是 Ant Design 的簽名 */
  --gh-shadow-1: 0 2px 0 0 rgba(255, 255, 255, 0.04);
  /* 原站彈層實測（8 次）—— 三層疊加 */
  --gh-shadow-2: 0 6px 16px 0 rgba(255, 255, 255, 0.016),
                 0 3px 6px -4px rgba(255, 255, 255, 0.024),
                 0 9px 28px 8px rgba(255, 255, 255, 0.01);
  /* primary 按鈕專屬（6 次）—— 投影帶主色 */
  --gh-shadow-primary: 0 2px 0 0 rgba(23, 117, 249, 0.31);
}
```

🔴 **`0 2px 0 0`（零模糊）是 Ant Design 最好認的一件事** ——
它不是柔和的落影，是往下位移 2px 的硬邊。
⚠️ 寫成 `0 2px 4px` 就不是這個系統了。

```css
/* 🔴 這一段寫實際值不寫 var()（理由同下方⑧：探針頁不載入 tokens）。
      值出自 captures/gutter-hold/computed.json 的 shadows 統計。 */
.gh-btn--default,
.btn, [data-comp="button"] { box-shadow: 0 2px 0 0 rgba(255, 255, 255, 0.04); }

.gh-btn--primary,
.gds-button, [data-comp="button-primary"] { box-shadow: 0 2px 0 0 rgba(23, 117, 249, 0.31); }

.gh-dropdown, .gh-toast,
.panel, [data-comp="panel"],
.dialogue, [data-comp="dialogue"] {
  box-shadow: 0 6px 16px 0 rgba(255, 255, 255, 0.016),
              0 3px 6px -4px rgba(255, 255, 255, 0.024),
              0 9px 28px 8px rgba(255, 255, 255, 0.01);
}
```

⚠️ bundle 自己的檔案用 `var(--gh-shadow-1)` 等 token（見 `tokens/colors.css`），
值與這裡**完全相同** —— 這一段是給探針頁看的版本。

🔴 **選擇器必須雙寫**（G-2 / G-168）：探針頁的槽位是
`.btn` / `.card` / `.panel` ＋ `[data-comp="…"]`，
只寫 `.gh-*` 會「寫了但量不到」—— verify 會報
「有寫但在探針頁沒生效」，而那讀起來像我的 CSS 壞了。

#### 🔴 inset 陰影：原站有一筆，本份用它但換一個量級

```css
/* 探針頁的 card 槽位 ＋ 本份的卡片 */
.gh-card,
.card, [data-comp="card"] {
  /* 原站那筆 inset 是 dumi 文件站首頁的頂部漸暗
     （rgba(0,0,0,.14) 0 106px 36px -116px inset，只 2 次），
     106px/-116px 的量級在元件上毫無意義。
     ⇒ 本份收它的「做法」（用 inset 畫內緣而非外框），
       但換成元件尺度：1px 的內緣高光。
     ⚠️ 這是偏離，不是拆解 —— 標示清楚。 */
  box-shadow: inset 0 1px 0 0 rgba(255, 255, 255, 0.04);
}
```

⚠️ `extract` 的 signature note 寫了「使用 inset 陰影做內凹/立體邊框，
這是 DESIGN.md schema 表達不了的」——
**它只看「有沒有 inset」不看量級與出現次數**，
所以那句話對那一筆（106px/-116px，2 次）是誤判。
🔴 但 verify 要求特徵 CSS 必須涵蓋它，而「原站有、我不寫」會一直紅 ——
⇒ 處置是**寫，但寫清楚我換了量級與理由**，
不是照抄一個在元件上看不出效果的值（那會是為了變綠而抄）。

### ⑦ hover / focus 狀態

```css
/* hover：default 按鈕把邊框與文字一起換成主色（原站的做法） */
.gh-btn--default:hover { border-color: var(--gh-primary); color: var(--gh-primary); }
.gh-btn--primary:hover { background: color-mix(in srgb, var(--gh-primary-solid) 85%, white); }
.gh-option:hover       { background: var(--gh-bg-sunken); }
a:hover                { text-decoration: underline; }

/* 🔴 focus：原站用 box-shadow 0 0 0 3px rgba(22,119,255,0.1) —— alpha 0.1
      在深色底上幾乎看不見。本份改用 outline 並提到 2px。
      ⚠️ 這是增補不是拆解：原站的焦點指示在深色模式下不足。
      outline 的好處：不吃 box-shadow 槽位、forced-colors 下自動換系統色。 */
:focus-visible { outline: 2px solid var(--gh-primary); outline-offset: 2px; }
```

原站的 `interactionStates` 實測 14 組，其中焦點態集中在搜尋框
（`.dumi-default-search-bar-input:focus`）而**不在按鈕上** ——
⚠️ 那是因為 Ant Design 的按鈕焦點環由 React 元件在執行時加，
靜態抓取抓不到。本份補成 CSS。

### ⑧ 元件邊框

```css
/* 🔴 這一段的顏色寫**實際值**不寫 var() ——
      探針頁只注入特徵 CSS，**不載入 tokens/colors.css**，
      所以 `var(--gh-border)` 在那裡解析失敗 ⇒ 整條 border 宣告無效
      ⇒ verify 報「有寫但在探針頁沒生效」，而那讀起來像我的選擇器對不上。
   ⚠️ 我第一版就是寫 var()，紅了之後才查出根因是 **變數不存在**
      而不是選擇器錯 —— 兩種症狀的訊息一模一樣。
   實際值出自 captures 的實測：卡片 rgb(48,48,48)、互動元件 rgb(66,66,66)。 */
.gh-card,
.card, [data-comp="card"],
.panel, [data-comp="panel"],
.figure, [data-comp="figure"] { border: 1px solid #303030; }

.gh-btn--default,
.btn, [data-comp="button"],
.input, [data-comp="input"] { border: 1px solid #424242; }

.gh-table th, .gh-table td { border-block-end: 1px solid #303030; }
.gh-pre { border: 1px solid #303030; }
```

⚠️ bundle 自己的檔案（`components/*.css`）仍然用 `var(--gh-border)` ——
那裡 token 是在的。這一段是**給探針頁看的**版本。
🔴 兩邊的值必須一致，所以實際值就寫 token 的值，不另挑顏色。

🔴 兩個邊框色是**兩個不同的 token**，不是同一個 ——
卡片用較暗的 `#303030`、互動元件用較亮的 `#424242`。
⚠️ 它們的非文字對比只有 1.40 與 1.83，不到 WCAG 1.4.11 的 3.0
（見下方「誠實的空洞 ②」）。

---

## 載入順序與「必須最後載入」那條冗餘主張

```
colors.css → scale.css → layout.css → components.css → boundary.css
```

⚠️ **我第一版在檔頭寫了「boundary.css 必須最後載入，否則規則還在 CSSOM
裡但不生效（G-121 的形狀）」—— 聽起來很有道理，但我沒查。**

實測（`python3 scripts/_gh-import-order-2026-10-16.py`）：
boundary 的 **16 個選擇器**與 components(26) / layout(18) **零交集**。
⇒ 把 boundary.css 移到最前面，26 條主張**照樣全綠** ——
而那不是斷言不夠，**是那條主張本來就沒有東西可以蓋**。

🔴 處置不是「補一條測試去保護一個冗餘的規則」，而是換成可驗的性質：

> **邊界屬性只准出現在 `boundary.css`。**
> 順序是「希望不要被蓋掉」，單一來源是「不可能被蓋掉」。

由主張群 ⑥ 守著，違反時會紅（已用負向控制驗過）。

---

## 主張驗證（26/26，含四個方向的負向控制）

```bash
node scripts/_gh-claims-2026-10-16.mjs      # 26 條，exit 0
```

🔴 **核心那條量的是實際像素寬度，不是 computed 字串。**
`scrollbar-gutter: stable` 的意義是「捲軸出現時內容寬度不變」——
那只能靠**加內容前後各量一次 `clientWidth`** 才驗得到：

```
auto 那格   縮了 15px   ← 沒有預留槽的證據
stable 那格 縮了  0px   ← 本份的核心主張
```

⚠️ 必須掛 `--disable-features=OverlayScrollbar`，
否則 macOS 的 overlay scrollbar 寬度是 0，
**兩邊都縮 0px ⇒ 看起來通過，實際沒驗到東西**。

### 負向控制（四個方向都跑過）

| 植入的 bug | 結果 |
|---|---|
| `html` 單軸改成兩軸 `contain` | 🔴 「縱軸必須是 auto」轉紅（23/24） |
| `stable` 改成 `auto` | 🔴 兩條轉紅（22/24） |
| `components.css` 偷放一條 `scrollbar-width` | 🔴 「單一來源」轉紅（25/26） |
| 乾淨狀態 | ✅ **26/26** |

---

## 誠實的空洞（三件，不藏）

### ① `overflow-anchor` 原站 0 處 —— 本份不假裝有

chain-brake 已記：全庫 72 份 capture 的有效宣告只有 5 處
（patternfly 3、vercel 1、arena 1，全是 `none`）。本站是 **0 處**。
⇒ 它是 G-170 警告的「規格存在、生態還沒開始用」的形狀。
要看最小實作去 `chain-brake` 的 `.cb-feed`（那裡也標了「非原站拆下來的」）。

### ② 邊框的非文字對比不足 —— 照抄不改

```
#303030 on #141414 = 1.40   (WCAG 1.4.11 門檻 3.0)
#424242 on #141414 = 1.83
```

🔴 那是原站的實測值。改了會讓整個深色介面的層次感變成另一個設計
（G-67 —— 為了過測試扭曲設計）。
⇒ 處置是在 `forced-colors` 模式下換成 `CanvasText`。

### ③ 間距基數的信心只有 0.69

extract 自己標了「偏低」。尺標 `[2,4,6,7,8,12,16,20,24,32]`
裡 2、6、7 不是 4 的倍數 —— **照抄，不四捨五入**。
7 與 15 是 `padding-inline` ＋ 1px border 湊成 8 與 16 的設計。

---

## 🔴 無障礙：抓到四個原站缺口（而且我自己編過三次數字）

全部由 `python3 scripts/_gh-contrast-2026-10-16.py` 實算：

| 用途 | 原站的值 | 對比 | 本份改用 | 對比 |
|---|---|---|---|---|
| 淺色 primary 白字 | `#1677FF` | 🔴 4.10 | `#0958D9` | ✅ 6.16 |
| 深色 danger 文字 | `#DC4446` | 🔴 4.35 | `#E84749` | ✅ 4.76 |
| 淺色 error 文字 | `#FF4D4F` | 🔴 3.27 | `#CF1322` | ✅ 5.57 |
| 深色連結文字 | `#1668DC` | 🔴 3.55 | `#4A9BFF` | ✅ 6.51 |
| 淺色連結文字 | `#1677FF` | 🔴 4.10 | `#0958D9` | ✅ 6.16 |

🔴 **不動原本的 token** —— 它們同時用在邊框、填色、圖示、focus 環上，
改暗會連帶改掉那些地方，那就不是拆解而是重新設計。
⇒ 另開**文字專用**的 `--gh-primary-solid` / `--gh-error-text` / `--gh-link`，
值取 Ant Design 自己色階裡的鄰階，不是我挑的顏色。

⚠️ **連結那兩條不在 extract 的 warning 裡** —— 那支只量按鈕，不量連結。
是我實算才抓到的。

### ⚠️ 而這一段本身出過三次錯

我手寫的對比值有三個是編的：

| 我寫的 | 實算 |
|---|---|
| 3.68 | **4.10** |
| 5.39 | **6.16** |
| 7.09 | **6.51** |

🔴 第三次還發生在**剛為前兩次修完之後**。
**有具體小數的數字看起來就像量過的，所以沒有人會去查。**
⇒ 現在所有對比值一律從 `_gh-contrast-2026-10-16.py` 的輸出複製，
不准憑感覺寫，哪怕只是「大概這個量級」。

---

## 雙主題：`theme-modes.json` 的兩個欄位都是錯的

```
probe 報：  dualTheme: false     mechanism.classes: ["dark"]
實測：      雙主題                 機制是 html[data-prefers-color]
```

CDP 兩輪實測（`node scripts/_gh-live2-2026-10-16.mjs`）：

```
light  body bg #FFFFFF   color-scheme: light   html[data-prefers-color="light"]
dark   body bg #141414   color-scheme: dark    html[data-prefers-color="dark"]
--ant-color-* token：100 個裡有 97 個不同
```

### 🔴 那 97 個差點被我記成 0

第一輪我從 `documentElement` 讀那些變數 —— 拿到 **100 個空字串**。
空字串相減之後也是「0 個不同」，
**與「真的沒變」在輸出裡完全不可分辨**
（＝ KNOWN-ISSUES 2026-10-14 `changedVars` 永遠空掉的同型假象）。

原因：Ant Design v6 把變數掛在 `css-var-_R_*` 這種 **scoped class** 的
持有者上（本次是 `div.css-jdb7z4.ant-app.css-var-_R_2a_`），`:root` 上一個都沒有。

> **量 CSS 變數前先確認讀到的值不是空字串** ——
> 空值的差集永遠是空集合，而它看起來像結論。

本 bundle 改用 `:root` ＋ 屬性選擇器（不需要同頁多主題併存），
但**保留原站的屬性名** `data-prefers-color`，不改成 class ——
那是原站的機制，換掉就不是拆解而是改寫。

---

## 怎麼用

```html
<link rel="stylesheet" href="bundles/gutter-hold/styles.css">
<html data-prefers-color="dark">   <!-- 或 light -->
```

| 要做什麼 | 用什麼 |
|---|---|
| 寬表格／程式碼區塊（捲軸會忽然出現） | `.gh-table-scroll` / `.gh-code-scroll` |
| 下拉清單、虛擬清單（彈層，整個截斷） | `.gh-listbox` |
| toast / 通知覆蓋層 | `.gh-toast-layer` ＋ `.gh-toast` |
| 任意容器要預留捲軸槽 | `data-gh-gutter="stable"` |
| 只截橫向（內容要能帶動整頁） | `.gh-scroll-contain-x` |

🔴 **不要把 `scrollbar-gutter: stable` 開在 `html` / `body` 上** ——
內容不滿一頁時右邊會永遠留著白邊，而原站刻意沒這樣做。

⚠️ `overscroll-behavior` 寫在**不可捲**的元素上完全沒有效果
（捲動鏈不經過它），而 CSS 完全正確、畫面完全正常。
⇒ 用之前先確認那個元素真的 `scrollHeight > clientHeight`。

---

## 來源乾淨度（G-7）

| 檢查 | 結果 |
|---|---|
| `sampleHealth` | 按鈕 12 / 卡片 10，**零 warning** |
| `thirdPartyExcluded` | 空的 |
| 按鈕 class | 全部 `ant-btn` / `ant-segmented` 系第一方 |
| 第三方名稱命中 | `mkto` `geo-` `onetrust` `truste_` `intercom` `drift` `zendesk` `hubspot` **全 0** |
| CSS 來源 | 1532KB **全第一方**，外站 0KB |
| Web Components | `page.html` **0 個**帶連字號的自訂元素標籤 |
| 既有否決記錄 | `check_prior_verdict.py` 回報無記錄 |

🔴 **G-7 第三條「打開 viewport.png 用眼睛看」**：本機沒有視覺工具，
改用 `python3 scripts/_cb-shot-check-2026-10-10.py` 做像素統計 ——
兩張圖的中央與邊框亮度差 −0.6 / −2.3、右下角高彩度像素 0.0%。
⚠️ 結論寫成「**像素統計未發現大面積覆蓋物**」，
不寫成「我看過畫面很乾淨」—— 那是推論不是人眼。
