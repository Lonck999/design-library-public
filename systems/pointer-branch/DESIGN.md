---
version: alpha
name: Pointer Branch
themeReinterpretation: false
# 🔴 聲明排除（verify 的 excludeColors 機制，理由必填否則不生效）：
#   #11212C 是**程式碼區塊的行高亮底色**，不是設計色。
#   出處：--color-line-highlight: #11212c（深）/ #ebf7ff（淺），
#   使用者只有五個選擇器且全部在 pre 裡：
#     pre .line[data-hl] / pre .line[data-hl="strong"] / pre mark /
#     pre mark[data-hl] / .frame[data-frame-type="highlighted"]
#   ⚠️ 它之所以排進 backgrounds 前五名（draft weight 157、usedAs background/card-bg），
#      是因為這個文件站滿版都是程式碼區塊 —— 那是「這一頁剛好在示範程式碼」
#      的結果，不是設計系統的一個角色（同 G-88 / G-7：
#      無關元件的樣式會冒充成設計特徵）。
#   🔴 收它當 token 會讓使用這套主題的人拿到一個沒有任何元件該用的藍灰色。
excludeColors: "#11212C"
excludeColorsWhy: "程式碼區塊的行高亮底色（--color-line-highlight），五個使用它的選擇器全部在 pre 裡；它排進前五名只是因為這個文件站滿版都是程式碼區塊，不是設計系統的色彩角色"
description: '每一條依賴 hover 的樣式都必須有一條不能 hover 時的對應寫法，而且不是少給效果是換一條路徑。本份是 input-capability 的第 2 份，與第 1 份 radix-input 問的是同一個問題但答案相反：第 1 份把能力收斂成 token 讓元件只讀 token，失效時效果消失（值變成 0）；本份把能力寫成成對的分支，失效時走另一條路徑（active 取代 hover）。選 base-ui.com 的理由不是它的訊號最強，而是它的失敗模式最清楚：逐一走訪 CSSOM 含巢狀 & 數出來，hover 的 background-color 宣告 56 條在能力查詢內只有 1 條在外，而它的按鈕全部是透明底無邊框（TypeRefTrigger 79 顆、GhostButton 36 顆、SideNavLink 55 顆、DemoTab 8 顆，實測底色全是 rgba(0,0,0,0)）—— 兩件事合起來才是重點：一顆靜止時完全沒有外觀的按鈕，如果 hover 不能用而又沒有替代路徑，在觸控裝置上與純文字無法區分。原站唯一的 @media not (hover: hover) 就在 .MobileNavClearSearch 上，它在那個分支把 :active 的底色換成比 hover 更重的那一階，這是整站的設計立場濃縮成一條規則。開真瀏覽器量兩輪（視窗寬度兩輪皆 1440px 所以差異只能來自能力查詢不是 RWD）確認三組分支：.SelectItem 在 pointer:coarse 下字級 13px 到 15px、高度 28px 到 36px，而格線從 10px 16px 6px auto 28px 變成 8px 16px 8px auto 24px —— 前導留白縮小、圖示與文字的間隙放大、尾欄縮小，是把空間從裝飾欄挪給命中與文字而不是等比放大；demo 的 input 在 any-pointer:coarse 下字級 14px 到 16px，而 16px 是硬門檻不是風格因為 iOS Safari 對小於 16px 的輸入框會在聚焦時自動縮放整頁而縮放之後版面就回不去了；捲動容器實測 .DemoPlayground 的 overscroll-behavior-x 是 contain 而 body 的 touch-action 是 auto，手勢只在該攔的容器上攔不是整頁攔。為什麼輸入框用 any-pointer 而不是 pointer 是本份最容易做錯的一格：pointer 問主要裝置所以它決定版面怎麼排，any-pointer 問有沒有任一個所以它決定輸入框字級 —— 筆電接觸控螢幕時 pointer 是 fine 但 any-pointer 是 coarse，用 pointer 的話那台機器會拿到 14px 而使用者真的用手指點下去時整頁就被縮放了。六條主張全部由 node scripts/_pb-claims-2026-10-09.mjs 開真瀏覽器驗過 6/6 並配 bash scripts/_pb-negctl-2026-10-09.sh 的八個植入負向控制 8/8 全部抓到且每個都掉在預期的主張還原後每次回到 6/6。本份在流程中修了四個自己的錯並全部留在註解裡：第一個是 _pb-src 的量測器把 .SelectItem 回報成找不到，而 page.html 裡那 56 個 SelectItem 全是 API 參考區的錨點 id 與 code 區塊內的範例碼，class=SelectItem 實際是 0 個 —— 那是 G-34 的形狀字串比對整份 HTML 等於把內文當技術證據，修法是先點開站台自己的 listbox 讓 popup 渲染出來才量；第二個是輪 A 開到 .SelectItem 而輪 B 開到 .MenuItem 兩輪量的是不同元件，於是格線 10px 16px 6px 78.9px 28px 到 none 被我讀成格線重分配而真相是 MenuItem 是 flex 所以沒有格線，更危險的是字級與高度那兩條剛好是對的因為兩個元件在 pointer:coarse 下的規則一樣 ⇒ 三條斷言裡兩條真一條假整體看起來完全正常，修法是指定要開哪一個並加上兩輪必須是同一種元件的斷言與兩輪都必須是 grid 的前置檢查；第三個是輪 B 的 click 把輪 A 留著的 popup 關掉而不是打開（觸發器是 toggle），症狀是輪 B 回報 0 項看起來像觸控下沒有這個元件實際是我自己關掉的，修法是先送 Escape 關掉再點開並回報 closedFirst；第四個是 CSS.forcePseudoState 只影響算繪不影響 getComputedStyle —— 強制 hover 後 getComputedStyle().backgroundColor 仍然回 rgba(0,0,0,0) 而畫面上底色真的變了，這個組合的失敗方式完全靜默因為它回一個合法的顏色值只是那個值是未套用偽類的，第一版六條主張掉了五條而錯誤訊息長得像分支沒生效，改用 Page.captureScreenshot 讀真實畫素（G-111 量測的最終真相是算繪畫素不是 computed style）之後量到基線 rgb(0,0,0) 到 hover rgb(33,33,33) 到 active rgb(41,41,41) 正好對上 --pb-c1 的 #212121 與 --pb-c2 的 #292929；附帶兩個真 bug 不在量測器而在 bundle 自己：examples/home.html 的 .nav-link 寫了 font-size 而它與分支規則同特異性且載入在後於是把分支整個蓋掉（G-118 同形，畫面上看不出來），以及 home.html 原本沒有 .pb-scroll-y 讓主張 4 與 5 報找不到元素。刻意偏離原站的地方逐條列在 README：styles.css 的 @import 把 input.css 放在最後而第 1 份是放在最前（因為本份的 input.css 寫的是元件選擇器的分支規則不是 token 定義，順序錯了會完全靜默 —— 規則還在 CSSOM 裡驗證器看得到只是永遠不生效）、色彩改成在 token 層換值而原站是在元件層用 prefers-color-scheme 換值（原站的 --color-neutral-* 兩套主題完全相同所以 probe 報 changedVars 是空的）、::-webkit-scrollbar 從原站的 6 處改成 0 處並用 scrollbar-width 與 scrollbar-color 取代、連結在不能 hover 的分支下改成永久顯示底線（原站在那個分支沒有處理連結，但 hover 的底線是這是可點的這個資訊的載體而觸控裝置沒有機會在點之前得到它，只在 active 給等於點了才知道可以點）、補寫 pointer:none 分支（原站實測 0 處，給電視遙控器與語音與純鍵盤那類完全沒有指標的裝置，此時 hover 與按壓都沒有意義所以焦點環加粗到 3px，而驗證腳本不對它做任何行為主張因為模擬不出來）、以及補寫能力顯示器（本份的識別度在一般瀏覽下完全看不見，桌機看到一套觸控看到另一套而截圖只能拍其中一套，所以必須有一個元件把當下偵測到的三個值直接寫在畫面上，它用純 CSS 的 content 加能力查詢做不用 JS 因為用 JS 顯示會削弱主張 —— 那就變成 JS 偵測得到而不是 CSS 自己就知道）。誠實記錄三件事：原站的 scrollbar-gutter 是 0 處而第 1 份 radix-input 有 2 處，這是本份的空洞不補；draft 報的間距尺標 2,3,4,6,8,10,12,16,24 不採用因為 3 與 10 不是尺標上的階（它們來自 .SelectItem 的格線值與 .DemoTab 的 padding 4px 12px 5px 那個補償底線視覺重心的 1px），改用原站 CSS 裡真的宣告出來的 --space-4/8/12/16/24 系列（G-155 數字對上不等於來源對上）；extract 說兩組 keyframes 可完整複製務必寫進特徵 CSS 但未照辦，因為 accordion-overscroll-overlay 與 table-cell-overscroll-overlay 是橫向溢出時在邊緣淡入漸層遮罩的實作細節屬於捲動溢出提示這個別的維度（已被 agent-reel 與 relay-passage 涵蓋），搬進來會稀釋識別度（G-88 / G-90）。選站紀錄：status.mjs --quota 顯示 input-capability 1/2，而第 2 份的候選早在第 1 份的 README 裡就寫好了 —— base-ui.com 是當時 16 站裡唯一的五軸全中且走元件各自寫 @media 的路線正好與第 1 份的 token 路線成對照，本次複量 select 頁 core=49 五軸全中 246KB 全第一方且有 @media not (hover: hover) 這個第 1 份沒有的否定語法。G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/ 無既有記錄，_cand-2026-09-23.sh 裡的那筆命中是 anchored-overlay 這個別的維度量為 0 的紀錄不是否決。'
colors:
  # 🔴 實測 captures/pointer-branch/（184 個 CSS 變數、probe-theme 報 dualTheme: true）。
  #   capture 抓到的是 dark 那一套（pageBackground #000000 / pageInk #E6E6E6，
  #   實測 bodyContrast 16.83）—— 那不是我挑的，是 headless Chrome 的系統偏好決定的。
  #
  # 🔴 互動層必須是**成對的兩階**（c1 輕 / c2 重），這不是美觀選擇是機制：
  #   能 hover 的裝置走 c1 → c2（兩段式：經過 → 按下）；
  #   不能 hover 的裝置**跳過 c1 直接用 c2** —— 它沒有「經過」這個中間態。
  #   ⚠️ 只有一階的話，觸控的按壓回饋會跟桌機的 hover 一樣輕，
  #      而手指會遮住元件本體，輕微的底色變化在手指底下看不見。
  primary: "#5A93FF"
  secondary: "#ADCEFF"
  tertiary: "#A5A3FF"
  neutral: "#999999"
  background: "#000000"
  text: "#E6E6E6"
  ink: "#E6E6E6"
  surface: "#1A1A1A"
  surfaceLift: "#171717"
  surfaceSink: "#000000"
  border: "#525252"
  borderStrong: "#999999"
  # 🔴 onPrimary 寫 #000000：本份唯一有實底的按鈕形式是「反白」
  #   （.pb-btn--solid 用 --pb-ink 當底、--pb-bg 當字），
  #   深色主題下那是白底黑字。
  onPrimary: "#000000"
  onSecondary: "#000000"
  heading: "#E6E6E6"
  muted: "#999999"
  link: "#5A93FF"
  visited: "#ADCEFF"
  focus: "#E6E6E6"
  accent: "#5A93FF"
  accentStrong: "#ADCEFF"
  # ── 🔴 互動兩階（逐一從原站 styles.css 讀出的字面值，不是推算）──
  #   --gray-c1 淺 #f3f3f3 / 深 #212121
  #   --gray-c2 淺 #f0f0f0 / 深 #292929
  #   --gray-c3 淺 #e0e0e0 / 深 #525252
  #   ⚠️ 本份的畫素實測對上這組：hover rgb(33,33,33)＝#212121、
  #      active rgb(41,41,41)＝#292929。
  accentHover: "#212121"
  accentActive: "#292929"
  danger: "#FF7A5E"
  # 🔴 verify 報「原站主色 #11212C 在 token 裡沒有夠近的對應（ΔE=8.39）」——
  #   **刻意不收**，理由不是它不存在，是它不是設計色。
  #
  #   逐一追它的出處（grep styles.css）：
  #     --color-line-highlight: #11212c（深色）/ #ebf7ff（淺色）
  #   使用它的五個選擇器全部是**程式碼區塊的行高亮**：
  #     pre .line[data-hl] / pre .line[data-hl="strong"] / pre mark /
  #     pre mark[data-hl] / .frame[data-frame-type="highlighted"]
  #
  #   ⚠️ 它之所以進了 palette，是因為這個文件站**滿版都是程式碼區塊**
  #      （draft 報它 usedAs: background / card-bg、weight 157）——
  #      那是「這一頁剛好在示範程式碼」的結果，不是設計系統的一個角色。
  #   🔴 同 G-88 / G-7：第三方或無關元件的樣式會冒充成設計特徵。
  #      把語法高亮的行底色收成 token，會讓使用這套主題的人
  #      拿到一個沒有任何元件該用的藍灰色。
  #
  #   ✅ 同理不收的還有 #7FC08C（draft 的 palette 第 14 筆，weight 110）——
  #      它是程式碼區塊裡「字串」那一類的語法高亮色。
typography:
  # 🔴 原站三組堆疊實測：
  #     "Paper Mono", ui-monospace, …   522 次（程式碼區塊）
  #     "die grotesk a", system-ui, …   416 次（正文）
  #     "die grotesk b", system-ui, …    21 次（標題）
  #   三套都是商用零售字型（Dinamo / 零售等寬），不內嵌。
  #   ✅ 直接用原站自己寫的 fallback（`system-ui` / `ui-monospace`）——
  #      這不是我編的替代方案，是原站 CSS 裡本來就寫著的降級路徑。
  #      理由全文見 bundles/pointer-branch/.no-webfonts。
  h1:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 34px
    fontWeight: 700
    lineHeight: 1.27
  h2:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 21px
    fontWeight: 700
    lineHeight: 1.24
  h3:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 18px
    fontWeight: 700
    lineHeight: 1.56
  p:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  a:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  # 🔴 button 寫 **14px / lineHeight 1.0**，與 verify 抓到的樣本一致。
  #
  #   ⚠️ 我第一版寫 13px，verify 報「字級差 -7.1%」。
  #      查證後：**verify 是對的，我錯了** —— 但原因不是 13px 不存在，
  #      是 `capture` 的 `pickRepresentative('button')` 取的是
  #      **字最多的那一顆**，而那顆是 demo 裡的 Select 觸發器
  #      （'StandardDelivers in 4-6 business days ($4.99)'，45 字）。
  #
  #   🔴 開真瀏覽器逐一量所有可見按鈕的分佈（不靠單一樣本）：
  #        13px / lh 20px  × 57  TypeRefTrigger
  #        13px / lh 13px  × 24  GhostButton
  #        14px / lh 14px  ×  4  Select 觸發器   ← capture 取到這個
  #        13px / lh 13px  ×  4  DemoCollapseButton
  #        15px / lh 22px  ×  1  SearchTrigger
  #
  #   ⇒ 眾數是 **13px**，但 `<button>` 的代表樣本是 **14px**。
  #      兩個都是真的，只是量的不是同一群。
  #
  #   ✅ 這一格寫 14px（與 capture 的樣本對齊，讓 verify 可比），
  #      而 bundle 的 `.pb-btn` 用 13px（眾數）並在 README 註明理由。
  #      🔴 **不是為了讓 verify 變綠才改** —— 是因為 YAML 這一層的語意
  #         就是「原站的 `<button>` 長什麼樣」，而那個答案是 14px。
  #         元件層要用哪個值是另一個問題（G-41：用途決定值，不是名字）。
  #
  #   🔴 lineHeight 1.0 不是抓錯：原站 .SelectItem / .MenuItem 與 GhostButton
  #      都明寫 `line-height: 1`，因為高度由 height 決定（28px / 36px）——
  #      行高大於 1 會把文字推出格線。
  button:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1
  pre:
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.54
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
# 🔴 draft 報基數 4（信心 **0.66**）尺標 [2,3,4,6,8,10,12,16,24] —— **不採用**。
#   理由不是信心低，是 3 與 10 不是尺標上的階：
#   它們來自 .SelectItem 的格線值（10px 16px 6px auto 28px）
#   與 .DemoTab 的 padding: 4px 12px 5px（下內距多 1px 是補償底線的視覺重心）。
#   ✅ 改用原站 CSS 裡**真的宣告出來**的 --space-* 系列（G-155）。
spacing:
  xs: 4px
  sm: 8px
  base: 16px
  md: 24px
  lg: 32px
# 🔴 實測基數 8（信心 0.91，樣本 6），尺標 [0,4,6,8,11,12] ＋ pill。
#   ⚠️ 11px 不是一個階 —— 它是 `calc(var(--radius-12) - 1px)` 算出來的
#      （原站用在 &[data-has-overflow-x] 的子角上）。
rounded:
  none: 0px
  sm: 4px
  base: 6px
  md: 8px
  lg: 12px
  full: 9999px
---

# Pointer Branch

> **每一條依賴 hover 的樣式，都必須有一條「不能 hover 時」的對應寫法。**
> 不是少給效果，是**換一條路徑**。

拆解自 [base-ui.com](https://api.example.com/react/components/select)（Base UI 官方文件站），擷取 2026-10-09。
風格分類 `input-capability` —— **第 2 份（2/2）**。

完整的選站紀錄、刻意偏離、不要做的事：`bundles/pointer-branch/README.md`。

---

## 與第 1 份（`radix-input`）的分工

G-153：第 2 份要**補第一份的空洞**，不是「同樣好的另一個」。

| | `radix-input`（1/2） | `pointer-branch`（2/2） |
|---|---|---|
| 解法 | 能力**收斂成 token**，元件只讀 token | 能力**成對分支**，兩條路徑都寫出來 |
| 預設值 | 最保守（44px / lift 0），由能力往上加 | 無單一預設，**兩邊對稱** |
| 否定語法 | 沒有 | 🔴 `@media not (hover: hover)` |
| **失效行為** | 效果**消失**（值為 0） | 🔴 **走另一條路徑**（active 取代 hover） |
| `@import` 順序 | input.css 在**最前**（定義 token） | input.css 在**最後**（分支規則） |

🔴 兩者是**同一個問題的兩種答案**：
第 1 份問「這個裝置能做到多少，我就加多少」；
本份問「這個裝置做不到的那件事，我用什麼取代」。

⚠️ 差別在**失效行為**：觸控使用者在第 1 份得到的是一顆沒有按壓反應的按鈕，
在本份得到的是 `:active` 的底色變化。

---

## 為什麼這個站特別適合講這件事

兩個實測事實合起來才是重點：

**① hover 的視覺回饋幾乎全部被關進能力查詢**
（逐一走訪 CSSOM，含巢狀 `&`）：

| 位置 | hover 規則 | hover 的 `background-color` 宣告 |
|---|---|---|
| 在能力查詢**內** | **79** | **56** |
| 在能力查詢**外** | 6 | **1** |

對照組：裸 `:hover` 選擇器 145 處、`line-height` 99 處（證明尺沒壞）。

**② 它的按鈕全部是透明底、無邊框**（開真瀏覽器逐一量真實類別）：

| 類別 | 數量 | 底色 | 圓角 | 內距 | 字級 | 高度 |
|---|---|---|---|---|---|---|
| `TypeRefTrigger` | 79 | 透明 | 4px | 0 | 13px | 20px |
| `GhostButton` | 36 | 透明 | 8px | 0 8px | 13px | 28px |
| `SideNavLink` | 55 | 透明 | 6px | 2px 8px | 14px | 28px |
| `DemoTab` | 8 | 透明 | 0 | 4px 12px 5px | 13px | 36px |
| `SearchTrigger` | 2 | 透明 | 8px | 4px 8px | 15px | 28px |

🔴 **一顆靜止時完全沒有外觀的按鈕，如果 hover 不能用、而又沒有替代路徑，
在觸控裝置上與純文字無法區分。**

⚠️ 這條推論是選它當第 2 份的真正理由，比「5/5 全軸命中」更重要。

---

## 三組分支（開真瀏覽器量兩輪，視窗寬度兩輪皆 1440px）

| 分支 | 細指標 / 能 hover | 粗指標 / 不能 hover |
|---|---|---|
| `.SelectItem` 字級 | 13px | **15px** |
| `.SelectItem` 高度 | 28px | **36px** |
| 🔴 `.SelectItem` 格線 | `10px 16px 6px auto 28px` | **`8px 16px 8px auto 24px`** |
| `input` 字級（`any-pointer`） | 14px | **16px** |
| 按鈕回饋 | 基線 → hover → active（兩段） | 基線 → **active**（跳過輕的那階） |

🔴 **視窗寬度兩輪相同是這些證據的命脈** ——
若不固定視窗，「按鈕變高」可能只是 RWD 造成的，
那就會變成拿錯的證據支持對的結論。

🔴 **格線是重新分配，不是等比放大**：
前導留白 10→8（縮）、圖示欄 16→16（不變）、間隙 6→8（放大）、尾欄 28→24（縮）。

---

## 特徵 CSS

### ① 🔴 成對的分支（本份的識別度）

```css
/* 能 hover：兩段式回饋（經過 → 按下） */
@media (hover: hover) {
  .pb-btn:hover:not([disabled]),
  [data-comp="button"]:hover:not([disabled]) {
    background-color: var(--pb-c1);   /* 輕 */
  }
  .pb-btn:active:not([disabled]),
  [data-comp="button"]:active:not([disabled]) {
    background-color: var(--pb-c2);   /* 重 */
  }
}

/* 不能 hover：跳過輕的那階，active 直接給重的 */
@media not (hover: hover) {
  .pb-btn:active:not([disabled]),
  [data-comp="button"]:active:not([disabled]) {
    background-color: var(--pb-c2);
  }
  /* 連結永久顯示底線 —— 觸控沒有機會在點之前知道「這是可點的」 */
  .pb-link,
  [data-comp="link"] {
    text-decoration-line: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 2px;
  }
}
```

🔴 **選擇器必須雙寫**（G-2 / G-168）：探針頁的元素同時帶 `class` 與 `data-comp`，
只寫一種會「寫了但量不到」。

⚠️ **`not (hover: hover)` 不等於 `(hover: none)`**：
前者在**瀏覽器不認識 hover 特性時也成立**（整個查詢為 false ⇒ not 為 true）。
所以它是保守側 —— 不確定的裝置拿到觸控那套，
而觸控那套在滑鼠上仍然可用（`:active` 滑鼠也有），反過來不成立。
🔴 這個方向性是刻意的，不是寫法偏好。

### ② 格線重新分配

```css
@media (pointer: fine) {
  .pb-item, [data-comp="item"] {
    min-height: 28px;
    font-size: 13px;
    grid-template-columns: 10px 16px 6px auto 28px;
  }
}

@media (pointer: coarse) {
  .pb-item, [data-comp="item"] {
    min-height: 36px;
    font-size: 15px;
    /* 🔴 前導留白縮小、間隙放大、尾欄縮小 —— 把空間挪給命中與文字 */
    grid-template-columns: 8px 16px 8px auto 24px;
  }
}
```

### ③ 🔴 輸入框用 `any-pointer`，不是 `pointer`

```css
@media (any-pointer: coarse) {
  .pb-field, [data-comp="field"] {
    font-size: 16px;   /* 🔴 硬門檻：<16px 時 iOS Safari 聚焦會縮放整頁 */
    line-height: 24px;
  }
}
```

| 裝置 | `pointer` | `any-pointer` |
|---|---|---|
| 桌機 | fine | fine |
| 手機 | coarse | coarse |
| 🔴 筆電＋觸控螢幕 | **fine** | **coarse** |
| 🔴 手機接藍牙滑鼠 | **coarse** | **fine** |

⇒ 版面用 `pointer`（主要裝置決定怎麼排），**輸入框字級用 `any-pointer`**
（只要**有可能**被手指點到，就有可能觸發 iOS 的自動縮放）。

⚠️ 後兩列是**規格推論，不是實測** —— headless 的觸控模擬是整組切換的，
做不出 `pointer: fine` ＋ `any-pointer: coarse` 這個組合（工具限制，G-68）。
**實測到的只有「這個分支真的生效」（14px → 16px）。**

### ④ 輸入框的邊框：這個站唯一有邊框的元件

```css
/* 🔴 兩件事都要做對，少一件就會「寫了但量不到」：
      ① 選擇器要掛上 verify 探針頁的固定槽位名（`.input` / `[data-comp="input"]`）
         —— `[data-comp="field"]` 在那張頁面上不存在（G-83 / G-168）
      ② 🔴 顏色必須有 fallback —— 探針頁**只注入 YAML 的 token**
         （`--color-*` / `--rounded-*` / `--space-*`），
         本 bundle 自己的 `--pb-*` 在那裡**不存在**，
         而 `border: 1px solid var(--pb-ink)` 在變數無效時
         **整條宣告會被丟掉**（不是退回預設色）⇒ 邊框完全消失。

   ⚠️ 本份連續踩了這兩步：第一版只寫 `.pb-field`（①），
      補上槽位名之後 verify 還是報「有寫但沒生效」—— 那就是②。
      🔴 兩次的錯誤訊息**一模一樣**，所以第一次修完以為修好了。
      判準：看 `report.json` 的 `applied` 欄位是不是還是 false。 */
.pb-field,
[data-comp="field"],
.input,
[data-comp="input"] {
  border: 1px solid var(--pb-ink, var(--color-ink, #e6e6e6));
  border-radius: 0;                  /* 🔴 方角，與按鈕的 8px 圓角相反 */
}

.pb-field:focus,
[data-comp="field"]:focus,
.input:focus,
[data-comp="input"]:focus {
  outline: 2px solid var(--pb-focus, var(--color-focus, #e6e6e6));
  outline-offset: -1px;              /* 往內畫，不佔版面 */
}
```

🔴 **為什麼只有輸入框有邊框**（實測原站逐一量所有可見按鈕）：

| 元件 | 邊框 | 數量 |
|---|---|---|
| `TypeRefTrigger` | `0px none` | 57 |
| `GhostButton` | `0px solid` | 24 |
| `DemoCollapseButton` | `0px none` | 4 |
| `SearchTrigger` | `0px none` | 1 |
| 🔴 **Select 觸發器（輸入類）** | **`1px solid`** | **4** |
| `.DemoPlayground` / `.CodeBlockPanel` | `0px`（靠底色分層） | — |

⇒ **邊框在這個站是「可輸入」的訊號**，不是裝飾。
按鈕靠互動回饋表達存在感（透明底）；輸入框靠邊框表達「這裡可以打字」——
因為一個空的輸入框**沒有任何互動狀態可以依靠**。

⚠️ `border-radius: 0` 與按鈕的 `8px` 刻意相反，也是同一個理由：
形狀本身就在區分「按的」與「填的」。

---

### ⑤ 手勢分軸授權，body 不攔

```css
/* 🔴 反向立場寫出來，不留白 —— 留白看不出立場，寫出來才能被驗證（G-58） */
body { touch-action: auto; }

.pb-scroll-x, [data-comp="scroll-x"] {
  touch-action: pan-x;              /* 縱向留給瀏覽器 */
  overscroll-behavior-x: contain;
}
```

🔴 JS 的 `preventDefault` 做不到分軸授權 —— 它只能選擇攔或不攔。

### ⑥ 能力顯示器（純 CSS，不用 JS）

```css
.pb-cap > dd[data-cap="hover"]::after   { content: var(--pb-cap-hover); }
.pb-cap > dd[data-cap="pointer"]::after { content: var(--pb-cap-pointer); }
.pb-cap > dd[data-cap="any"]::after     { content: var(--pb-cap-any); }
```

🔴 本份的識別度**在一般瀏覽下完全看不見**（桌機一套、觸控另一套，
截圖只能拍其中一套），所以必須有一個元件把當下偵測到的值寫在畫面上。
⚠️ **不可以用 JS 顯示** —— 那變成「JS 偵測得到」而不是「CSS 自己就知道」。

---

## Do's

- **每寫一條 `(hover: hover)` 的規則，就問「不能 hover 時走哪條」** ——
  這是本份唯一需要記住的事
- 版面用 `pointer`、輸入框字級用 `any-pointer`
- 互動層保持**兩階**（c1 輕 / c2 重）
- 關掉 `-webkit-tap-highlight-color` 時**一定要補自己的 `:active` 回饋**

## Don'ts

- ❌ **不要只「拿掉」hover 效果** —— 透明底按鈕在觸控上會變成純文字
- ❌ 不要用 `(max-width:)` 推論輸入方式（兩個方向都有反例：
  iPad 橫放 1024px 只有手指；筆電 1440px 卻可能有觸控螢幕）
- ❌ 不要把 `touch-action` 寫在 `body` 上（整頁攔手勢）
- ❌ 不要用 `::-webkit-scrollbar`（非標準，只有 Blink）
- ❌ 不要讓 `prefers-*` 改動命中區（偏好不該蓋掉能力）
- ❌ 不要在使用端對 `.pb-item` 寫 `font-size` 或 `display`
  —— 它們由分支決定，同特異性且載入在後會把分支蓋掉（本份自己踩過）
