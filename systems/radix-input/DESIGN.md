---
version: alpha
name: Radix Input
themeReinterpretation: false
description: '介面知道使用者用什麼在操作它，而那不是偏好是裝置能力。網頁上有三種情境查詢常被混成一種：@media (max-width) 問視窗多寬、@media (prefers-*) 問使用者選了什麼、而 @media (hover:) 與 (pointer:) 問的是第三件事——使用者手上真的有什麼。前兩種本庫已有（fluid-intrinsic 與 grid-composed 管視窗、preference-adaptive 的 contrast-yield 與 nhs-forced 管偏好），第三種在 59 份 bundle 裡是 0 處，而 capture 側 702 處，所以這是一個真實網站大量在用而本庫完全缺席的維度。用視窗寬度猜輸入方式必然錯，兩個方向都有反例：iPad 橫放 1024px 只有手指而命中區沒放大、筆電 1440px 卻可能有觸控螢幕、手機接藍牙滑鼠 380px 寬但指標是細的；而這件事在本份的驗證腳本裡被意外證實——CDP 實測四組組合顯示 mobile 旗標與視窗尺寸對 hover/pointer 的答案毫無影響，只有觸控模擬會改變它們。另一個錯誤是不分裝置都給 :hover，觸控裝置上沒有移開這個動作，於是 hover 狀態會留在那裡直到使用者點別的地方，卡片浮起來不下去看起來像壞掉。radix-ui.com 的做法是元件各自寫 @media，實測 58 個能力查詢區塊且三個條件各管一件不同的事：(hover: hover) 49 區塊 153 宣告管視覺回饋（background-color 31、box-shadow 15）、(pointer: coarse) 6 區塊 23 宣告管命中與按壓（:active outline 8、tap-highlight 1）、(hover: none) 2 區塊管某些元件該不該存在（display: none）、(hover: none) and (pointer: coarse) 1 區塊要求兩個條件都成立。原站最精彩的一手是 .rt-Link 在 (pointer: coarse) 下的 outline: .75em solid var(--accent-a4) 配 outline-offset: -0.6em，三個設計決定疊在一起：用 outline 不用 box-shadow 因為 outline 不參與版面計算不會把旁邊的東西推開、offset 是負的所以光暈長在元件內側在密集列表裡不會蓋到鄰居、顏色是 alpha 不是實色才能透出底下的文字（這是本份 tokens/colors.css 必須保留 alpha 階並把它寫進 token 名字 --ri-gray-a4 的原因，G-16 與 G-59 的教訓是 alpha 在工具鏈裡最容易被靜默丟掉）。本 bundle 對原站的刻意偏離是把能力收斂成 token：預設假設最保守的情況（--ri-hit-min 44px、--ri-hover-lift 0px、--ri-hover-tint transparent）再由能力查詢往上加，於是元件端可以直接寫 .ri-btn:hover { translate: 0 calc(-1 * var(--ri-hover-lift)) } 而不必包 @media——值為 0px 時整個效果自動不存在。預設值的順序是關鍵而不是風格選擇：反過來寫（先假設滑鼠再用 (hover: none) 拿掉）在查詢命中的裝置上行為一樣，差別在查詢都沒命中的時候——舊瀏覽器、不回報能力的嵌入式裝置、pointer 值超出已知關鍵字的新裝置會拿到一套只有滑鼠能用的介面而且沒有任何訊號。六條主張全部由 node scripts/_ri-claims-2026-10-08.mjs 開真瀏覽器量 computed 驗過（6/6），並配 bash scripts/_ri-negctl-2026-10-08.sh 的八個植入負向控制（8/8 全部抓到、每個都掉在預期的主張、還原後每次回到 6/6）。①hover 樣式只存在於真的能 hover 的裝置：(hover:hover) 下 --ri-hover-lift 是 1px 且 tint 是 rgb(255 255 255/.06)，(hover:none) 下 lift 歸 0 且 tint 是 transparent，視窗寬度兩輪皆 1440px。②命中區由指標精度決定不是視窗寬度：--ri-hit-min 28px 到 44px、按鈕實際高度也真的 28px 到 44px，而視窗寬度兩輪相同——🔴 這條斷言是本主張的命脈，若不斷言視窗相同，按鈕變高可能只是 RWD 造成的，那就會變成拿錯的證據支持對的結論。③any-pointer 與 pointer 問不同的事：⚠️ 這條是規則存在性驗證不是行為驗證，因為 headless 的觸控模擬是整組切換的——實測開觸控時 pointer 與 any-pointer 同時變 coarse，做不出 pointer:fine 配 any-pointer:coarse 這個混合裝置組合（工具限制，G-68），所以改驗三件能驗的事：規則真的在 CSSOM 裡、條件是複合的、規則不是空殼，而輸出裡明確標注它是哪一種驗證，不可以寫成「實測混合裝置下 XXX」那會是假的實測。④手勢攔截交給 CSS 不是 JS：pan-area 的 touch-action 是 pan-y（縱向平移留給瀏覽器所以使用者在圖表上往下滑仍能捲動整頁，JS preventDefault 做不到這種分軸授權）、overscroll-behavior-y 是 contain，而 🔴 反向斷言是 body 的 touch-action 仍是 auto——因為整頁攔手勢正是本份要反對的做法，只驗正面會讓它溜過去。⑤捲軸用標準屬性算進版面：容器與 html 的 scrollbar-gutter 皆 stable，而 🔴 反向斷言是數 bundle 自己有沒有用 ::-webkit-scrollbar（原站 10 處，本份 0 處）——用了就與主張矛盾。⑥能力層與偏好層互不取代也互不干擾：prefers-reduced-motion:reduce 關掉 transition 成 0s，而 --ri-hit-min 仍是 44px——偏好層不可把能力層蓋掉。🔴 本份在流程中修了三個自己的 bug 並全部留在註解裡：第一個是量測器的 declValues 用 (${prop}) 當捕獲組而軸④傳的 pattern 自己帶括號，於是 m[2] 拿到後綴而不是值、沒後綴時是 undefined，導致 obsidian.md 與 tldraw.com 與 base-ui.com 三站回報「Cannot read properties of undefined」——那看起來像抓取失敗（而且「CSS 第一方 149KB」那行已經先印出來了），若照字面記進 BACKLOG 就會把三個站永久記成抓不到，而修好之後它們分別跑出 core=40/12/17 且 base-ui.com 是唯一的五軸全中；⚠️ 附帶記一筆流程錯誤是我第一次猜另一個函式的問題就直接動手改、改完照樣炸，正確做法（G-11）是先把 stack 印出來觀察而 catch 只印 e.message 把 stack 吞掉了（G-98 同形），同源的脆弱寫法在 _cand-flow 與 _cand-counter 也有（G-12）已一併改成非捕獲組並重跑確認那兩輪的數字沒變。第二個是主張 5 的 ::-webkit-scrollbar 計數器沒遞迴進 @import 的子表（G-47），而本 bundle 的 styles.css 只有五條 @import 真正的規則全在子表裡，於是永遠數到 0、負向控制的植入⑥全綠通過、那個反向斷言等於不存在——同一支腳本的主張 3 已經為 @import 寫了遞迴這裡卻漏了，修好後加了「走訪表數 < 5 就判不可信」的前置斷言讓它下次壞掉時會說話而不是靜默回 0。第三個是主張 3 只驗「至少存在一條複合條件」，而複合條件在 input.css 與 layout.css 與 components.css 各有一份，所以把其中一處退化成單獨 any-pointer 不會被抓到——而那個退化會讓該檔案的規則在純觸控裝置上也誤命中（純觸控的 any-pointer 也是 coarse）使手指使用者的命中區從 44px 縮到 40px，已改成斷言「全部 any-pointer 規則都必須是複合條件」。🔴 選站紀錄與本輪最重要的一課：status.mjs --quota 四格缺 1 但四格全部已被實測封鎖並寫進 BACKLOG（form-stateful 09-28 實測 8 個 classless 框架而 picocss 用作者手設的 aria-invalid 屬性等於把 class 換成屬性是定義明文排除的、vertical-writing 09-28 實測 30 個日文站只有 iwanami 真的渲染直排、metric-derived-spacing 10-04 與 10-06 兩度掃 100 站以上而補空洞軸最高只到試用、cjk-line-breaking 10-06 掃 30 站核心軸非零 5 站除 ics.media 全不合格），10-07 的 @scope（34 站全 0）與 shape-outside（25 站僅 1 站且是單一裝飾的試用）亦已封鎖，而 10-07 的 scroll-state 與「尺寸端點由內容決定」經本次複量 bundle 側已有 9 到 13 處不是缺席維度（已被 agent-reel 與 relay-passage 與 snap-compass 與 transit-sequence 涵蓋），所以依 G-19 與 G-25 改問缺席維度。第一輪我憑印象列了四個叢集而 59 站實測全部落空：reading-flow 與 reading-order 22 站核心軸全 0、@counter-style 與 target-counter 16 站最高 core=2 且 CSS 全 offsite、contrast-color 與相對色 21 站最高是 lea.verou.me 的 10 處但 9 個選擇器裡 8 個是 Prism 語法高亮的 token 色等於第三方套件適配（G-7 與 G-88 的來源污染）、@function 與 if() 則是 kizu.dev 真的在用 if(style()) 7 處但全在單一 @layer mixins.preview 等於試用。⚠️ 共同形狀是我挑的都是「規格很新但生態還沒開始用」，與 form-stateful 的 :user-invalid 和 @scope 完全同形。✅ 第二輪改變提問方式（bash scripts/_gap2-2026-10-08.sh）：不問哪個新規格很酷，改問「capture 側有真實訊號而 bundle 側是 0」的軸——capture 側非零代表真實網站確實在用不是規格文件上的能力、bundle 側 0 代表這個庫沒有任何一份在講它，兩個條件同時成立才是可以做得出來的缺口，一跑就量到一整叢（@media (hover: 0 比 702、(pointer: 0 比 231、any-* 0 比 214、touch-action 0 比 110、overscroll-behavior 0 比 53、scrollbar-gutter 0 比 12，而對照組 line-height 520 與 border-radius 565 證明尺沒壞）。候選實測 node scripts/_cand-input-2026-10-08.mjs 掃 16 站，radix-ui.com 以 core=59（hover 能力 49 加 3、pointer:coarse 7）與四軸命中與 749KB 全第一方勝出且有 (hover:none) and (pointer:coarse) 複合條件，次選 base-ui.com 是唯一的五軸全中但量少三倍且走元件各自寫 @media 的路線正好留給第 2 份當對照；⚠️ 最該講這件事的兩個官方設計系統 m3.material.io 與 developer.apple.com/design 核心軸是 0。G-143 已查：check_prior_verdict 無既有記錄，全 repo grep radix 只命中 bundles/anchor-follow/README.md 的「m3 / spectrum / … / radix / … 0~2 全部不足」而那是 anchor positioning 這個別的維度量為 0 的紀錄不是否決。⚠️ 四處刻意偏離原站逐條列在 README：把 58 個散在元件的 @media 收斂成 token（原站是元件庫每個元件要能單獨拿走、本份是主題要讓使用者加新元件時不必重想，兩種都對取決於交付物是什麼）、::-webkit-scrollbar 從 10 處改成 0 處並用 scrollbar-gutter 與 -width 與 -color 取代、字型堆疊去掉 "Segoe UI (Custom)" 與 "Open Sans (Custom)" 的 (Custom) 後綴（那是 Vercel 字體子集化工具的命名在使用者機器上永遠不會命中任何字型，照抄會讓堆疊多兩個無效項目傳遞錯誤訊號）、30 組 rt-* keyframes 只留 1 組按壓光暈浮現（其餘是 Radix Themes 元件庫的進出場動畫與本主題無關，搬進來會讓識別度被稀釋，G-88）。⚠️ 三處刻意補寫原站沒有的東西且在主張裡不做任何主張：能力顯示器（G-6 同型的坑——本份的識別度在一般瀏覽下完全看不見，桌機看到一套觸控看到另一套而截圖只能拍其中一套，所以必須做一個把當下偵測到的四個值直接寫在畫面上的元件，而它用純 CSS 的 content 加能力查詢做不用 JS，因為用 JS 顯示會削弱主張——那就變成「JS 偵測得到」而不是「CSS 自己知道」）、Tooltip 的替代路徑（原站在 (hover: none) 下把 tooltip 觸發器 display: none，🔴 只藏不補等於那個資訊在觸控裝置上消失了，本份同時顯示常駐文字）、(pointer: none) 分支（原站沒有處理完全沒有指標裝置的情況如遙控器與語音與純鍵盤電視介面，此時 hover 與按壓都沒有意義而焦點環是唯一的狀態訊號所以加粗到 3px）。🔴 字型零載入且理由與其他 bundle 不同：原站的正文堆疊本來就是系統字體（實測 allStacks 最常見的那組出現 153 次是 -apple-system 與 system-ui 系列），所以零載入在這一份不是妥協而是忠實還原；另有 soehneMono 與 untitledSans 是 Klim Type Foundry 的商用零售字型不內嵌（本 repo 有版控會推上 GitHub，內嵌等於再散布），替代是 --ri-font-mono 用 ui-monospace 與 SFMono-Regular 與 Menlo 的堆疊讓它命中系統 UI 等寬字，而這一份的識別度完全不在字型上所以零載入對主張沒有任何影響，audit-fonts.mjs 不得補 web font。⚠️ extract 報「使用 inset 陰影做內凹/立體邊框」與 30 組動畫「可完整複製務必寫進特徵 CSS」兩條都未照辦且理由寫在 README：前者查證後是 Radix Themes 元件的內部實作細節（rt-* 前綴）不是本主題的語言、後者如上述是元件庫的進出場動畫。⚠️ 預覽圖拍三張而不是一張（node scripts/_ri-shoot-2026-10-08.mjs）：桌機、觸控、桌機加淺色，而且每一張拍之前都斷言「能力真的切過去了」與「按鈕的實際高度真的跟著變了」（28px 對 44px）——否則三張圖會是同一個狀態而那些圖看起來完全正常沒有人會發現拍錯了（G-110 的形狀，同 _ao-shoot 的教訓）。'
colors:
  # 🔴 實測 captures/radix-input/computed.json（936 個 CSS 變數）。
  #   capture 抓到的是 dark 那一套（pageBackground #111113 / pageInk #EEEEEE，
  #   實測 bodyContrast 16.26）—— 那不是我挑的，是 headless Chrome 的
  #   系統偏好決定的（probe-theme 實測 dualTheme: true，兩套各 819 個變數）。
  primary: "#2F62FF"
  secondary: "#3E63DD"
  tertiary: "#9EB1FF"
  neutral: "#B0B4BA"
  background: "#111113"
  text: "#EEEEEE"
  ink: "#EEEEEE"
  surface: "#18191B"
  surfaceLift: "#212225"
  surfaceSink: "#111113"
  border: "#35373A"
  borderStrong: "#4F5255"
  # 🔴 onPrimary 寫 #FFFFFF 而不是 extract 抓到的 #9EB1FF。
  #   理由：extract 的按鈕樣本②（"Read about Radix Themes 3.0"）報
  #   backgroundColor #2F62FF 配 textColor #9EB1FF，對比 7.33 ——
  #   但那顆是**原站首頁的宣傳橫幅**，底色是半透明疊在深底上的合成結果
  #   （contrastBasis 寫的就是「own-background(合成後)」）。
  #   ⚠️ 真正的 solid 按鈕（樣本③ "Get started"）是白字。
  #   拿宣傳橫幅的配色當 solid 按鈕的 token 會讓使用者的按鈕字變淺藍。
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#EEEEEE"
  muted: "#B0B4BA"
  link: "#9EB1FF"
  visited: "#D6E1FF"
  focus: "#9EB1FF"
  accent: "#2F62FF"
  accentStrong: "#9EB1FF"
  accentHover: "#3E63DD"
  accentActive: "#3E63DD"
  danger: "#FF9592"
  # ── 🔴 alpha 階：本份的按壓光暈專用，不可換成實色 ──────────────
  #   原站 (pointer: coarse) 的 :active 回饋用的是 --gray-a4 / --accent-a4
  #   這類 alpha 色，而那不是美觀選擇是機制：
  #   outline 畫在元件自己的邊界內側（offset 為負或 0），會疊在元件底色上面，
  #   用實色會把底下的文字蓋掉，用 alpha 才能透出下層形成光暈。
  #   ⚠️ G-16／G-59：alpha 在工具鏈裡最容易被靜默丟掉，
  #      所以把 alpha 階寫進 token 名字（a3/a4/a6），讓它在 grep 時就看得出來。
  grayA3: "rgb(255 255 255 / 0.06)"
  grayA4: "rgb(255 255 255 / 0.09)"
  grayA6: "rgb(255 255 255 / 0.15)"
  accentA3: "rgb(47 98 255 / 0.18)"
  accentA4: "rgb(47 98 255 / 0.26)"
  accentA6: "rgb(47 98 255 / 0.38)"
typography:
  # ⚠ extract 報 h1 的 fontFamily 是 'adobeTextPro, … serif' ——
  #   那是原站首頁大標用的一支 Adobe 字型（商用），不是正文字型。
  #   實測 allStacks 最常見的那組（153 次）才是正文：
  #   -apple-system / system-ui 系列 ⇒ 🔴 原站正文本來就是系統字體。
  #   本份的 fontFamily 一律寫系統堆疊，理由見 .no-webfonts。
  #
  # ⚠ 堆疊裡的 "Segoe UI (Custom)" / "Open Sans (Custom)" 已拿掉 (Custom) 後綴：
  #   那是 Vercel 字體子集化工具產生的命名，在使用者機器上**永遠不會命中**。
  #   留著等於讓堆疊多兩個無效項目（刻意偏離原站，已列在 README）。
  #
  # 🔴 h1 的 lineHeight 實測是 70.2px 配 fontSize 78px ＝ 比值 0.9（小於 1）。
  #   那不是抓錯：原站的大標刻意壓行高讓兩行標題咬在一起。
  #   這裡寫比值不寫 px —— 寫 px 等於把某個字級下的結果寫死。
  #
  # 🔴 h1 的 letterSpacing 實測 -3.9px。本份在 tokens 裡換算成 -0.059em
  #   （-3.9 ÷ 66）：寫死 -3.9px 的話，小字級下會把字擠在一起。
  h1:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 78px
    fontWeight: 700
    lineHeight: 0.9
  h2:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.25
  h3:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
  h4:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 700
    lineHeight: 1.38
  p:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.4
  a:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  # 🔴 原站的 `li` 實測是 null —— 首頁沒有任何清單元素可供取樣。
  #   第一版我憑「看起來合理」填了 16px / 1.6，verify 當場報
  #   「行高差 0.23」—— 那是我自己編的數字與探針頁實際算繪結果的差，
  #   不是原站與本份的差（G-29：寫死的預期值本身就是未驗證的假設）。
  #   ✅ 改成與 body 同值並註明理由：沒有樣本時就不要發明一個，
  #      讓 li 繼承 body 是「不做主張」，填一個數字是「做了沒根據的主張」。
  li:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1.43
  blockquote:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.5
  small:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  pre:
    # ⚠ 原站用 soehneMono（Klim 商用零售，不內嵌）。
    #   改用 ui-monospace 系統堆疊 —— 視覺上同一個類型，不必載任何東西。
    fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace'
    fontSize: 13.3px
    fontWeight: 400
    lineHeight: 1.65
  body:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", Roboto, "Helvetica Neue", system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
# 🔴 實測基數 4（信心 0.85，樣本 10），尺標 [2,4,6,8,12,16,24,32,40,64]。
#   這裡只收 4 的倍數那一層（版面網格）；2 與 6 是元件內部的微調不是階。
#   ⚠️ 本份的元件內距**不走這個階** —— 它們是 --ri-hit-pad-* 的函數，
#      而那些值由裝置能力決定（這正是本份的主題）。
#      所以這一區只供 verify 比對版面間距用，不是元件的尺標。
spacing:
  xs: 4px
  sm: 8px
  base: 16px
  md: 24px
  lg: 32px
  xl: 40px
  xxl: 64px
# 🔴 實測基數 8（信心 0.89，樣本 6），尺標 [0,3,4,6,8,12] ＋ pill。
#   pill 是真的有（extract 報 hasPill: true，按鈕樣本①②都是 pill/full）。
rounded:
  none: 0px
  xs: 3px
  sm: 4px
  base: 6px
  md: 8px
  lg: 12px
  full: 9999px
---

# Radix Input

> **介面知道使用者用什麼在操作它 —— 而那不是偏好，是裝置能力。**

拆解自 [www.radix-ui.com](https://api.example.com/)，擷取 2026-10-08。
風格分類 `input-capability` —— 新分類第 1 份（1/2）。

完整的選站紀錄、刻意偏離、不要做的事：`bundles/radix-input/README.md`。

---

## 三種情境查詢，常被混成一種

| 查詢 | 它在問什麼 | 誰決定答案 | 本庫現況 |
|---|---|---|---|
| `@media (max-width:)` | 視窗多寬 | 視窗大小 | `fluid-intrinsic` / `grid-composed` |
| `@media (prefers-*)` | 使用者選了什麼 | **使用者** | `preference-adaptive` |
| 🔴 `@media (hover:)` / `(pointer:)` | **使用者手上有什麼** | **硬體** | **0 處** ← 本份 |

實測（`bash scripts/_gap2-2026-10-08.sh`，59 bundle / 70 capture）：

| 軸 | bundle | capture |
|---|---|---|
| `@media (hover:` | **0** | **702** |
| `@media (pointer:` | **0** | 231 |
| `any-hover` / `any-pointer` | **0** | 214 |
| `touch-action` | **0** | 110 |
| `overscroll-behavior` | **0** | 53 |
| `scrollbar-gutter` | **0** | 12 |

對照組 `line-height` 520 / `border-radius` 565 證明尺沒壞。

---

## 特徵 CSS

### ① 能力 → 數值：預設假設最保守的情況

🔴 **順序是關鍵，不是風格選擇。**
先假設「不能 hover、手指操作」，再由能力查詢往上加。

```css
:root {
  /* 命中區最小高度。44px 是 WCAG 2.5.5 的 AAA 目標尺寸 */
  --ri-hit-min: 44px;
  --ri-hit-pad-block: 0.75rem;
  --ri-hit-pad-inline: 1rem;

  /* 🔴 0px ＝「這個裝置上沒有 hover 這個狀態」，不是「位移是 0」 */
  --ri-hover-lift: 0px;
  --ri-hover-tint: transparent;

  /* 按壓光暈：粗指標下用 outline 畫在元件內側 */
  --ri-press-halo-width: 0.5em;
  --ri-press-halo-offset: 0px;

  --ri-mixed-input: 0;
  --ri-hover-only-display: none;
  --ri-transition: 120ms;
}

@media (hover: hover) {
  :root {
    --ri-hover-lift: 1px;
    --ri-hover-tint: var(--ri-gray-a3);
    /* 🔴 revert 不是 block —— 讓元件保留自己的 display */
    --ri-hover-only-display: revert;
  }
}

@media (pointer: fine) {
  :root {
    --ri-hit-min: 28px;
    --ri-hit-pad-block: 0.375rem;
    --ri-hit-pad-inline: 0.75rem;
  }
}

@media (pointer: coarse) {
  :root {
    --ri-hit-min: 44px;
    --ri-press-halo-width: 0.5em;
    --ri-press-halo-offset: 0px;
  }
}
```

⚠️ `(hover: hover)` 與 `(pointer: fine)` **刻意分開寫**，它們不是同一件事：
觸控筆能 hover（懸浮）但指標精度是 fine；某些搖桿／遙控器是 coarse 卻能 hover。

### ② 混合裝置：pointer 查不到的那個情境

```css
/* 主要是滑鼠，但「也有」觸控螢幕（筆電接觸控螢幕、二合一平板） */
@media (any-pointer: coarse) and (pointer: fine) {
  :root {
    --ri-mixed-input: 1;
    --ri-hit-min: 40px;            /* 折衷：比純滑鼠大、比純手指略小 */
    --ri-hit-pad-block: 0.625rem;
    --ri-hit-pad-inline: 0.875rem;
    --ri-press-halo-width: 0.5em;  /* 兩種輸入都給按壓回饋 */
  }
}
```

🔴 **複合條件不可拆**：單獨 `(any-pointer: coarse)` 在**純觸控裝置上也會命中**
（純觸控的 any-pointer 也是 coarse），於是手指使用者的命中區會從 44px 掉到 40px。
負向控制的植入③測的就是這件事。

### ③ 沒有指標裝置（遙控器、語音、純鍵盤電視介面）

```css
@media (pointer: none) {
  :root {
    --ri-hit-min: 44px;            /* 焦點框要夠大才看得清 */
    --ri-press-halo-width: 0px;    /* 沒有「按壓」這個動作 */
    --ri-hover-lift: 0px;
    --ri-focus-ring-width: 3px;    /* 🔴 焦點環現在是唯一的回饋 */
  }
}
```

⚠️ 原站**沒有**這一段，是本份補寫的（在主張裡不做任何主張）。

### ④ 三個 utility：元件靠它們取得能力感知

```css
/* 命中區 */
.ri-hit {
  min-height: var(--ri-hit-min);
  padding-block: var(--ri-hit-pad-block);
  padding-inline: var(--ri-hit-pad-inline);
  /* 🔴 outline 的位置先定好，讓按壓光暈不需要改變幾何 */
  outline-color: transparent;
  outline-style: solid;
  outline-width: 0;
  transition: outline-color var(--ri-transition) ease-out,
              background-color var(--ri-transition) ease-out,
              translate var(--ri-transition) ease-out;
}

/* hover 回饋：值為 0 時效果自動不存在，不必在元件裡再寫一次 @media */
.ri-liftable:hover {
  translate: 0 calc(-1 * var(--ri-hover-lift));
  background-color: var(--ri-hover-tint);
}

/* 🔴 按壓光暈：outline 畫在元件內側（offset 為負或 0），所以不佔版面 */
.ri-hit:active {
  outline-width: var(--ri-press-halo-width);
  outline-offset: var(--ri-press-halo-offset);
  outline-color: var(--ri-press-halo);
}

/* 只有能 hover 的裝置才顯示的元件 */
.ri-hover-only { display: var(--ri-hover-only-display); }
```

### ⑤ 手勢交給 CSS，不是 JS preventDefault

```css
/* 水平拖曳區（圖表、時間軸）：允許縱向捲動穿透，只攔橫向。
   🔴 pan-y ＝「縱向的平移留給瀏覽器」—— 使用者在這個區塊上往下滑
      仍然能捲動整頁，而橫向手勢給元件自己用。
      JS preventDefault 做不到這種分軸授權，它只能全攔或全不攔。 */
.ri-pan-area {
  touch-action: pan-y;
  overflow-x: auto;
  overscroll-behavior-x: contain;
}

/* 內部捲動區：捲到底不要把外層一起帶走 */
.ri-scroll-area {
  overflow-y: auto;
  overscroll-behavior-y: contain;
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ri-gray-8) transparent;
}
```

🔴 **`body` 絕不可設 `touch-action`** —— 那會連帶卡住整頁捲動。
主張 4 有一條反向斷言專門檢查這件事。

### ⑥ 捲軸算進版面：用標準屬性

```css
html {
  /* 空間先留好，內容變長時版面不會左右跳動 */
  scrollbar-gutter: stable;
  scrollbar-width: thin;
  scrollbar-color: var(--ri-gray-8) transparent;
}
```

⚠️ 原站用 `::-webkit-scrollbar`（實測 10 處）。本份 **0 處** ——
那是非標準屬性，只有 Blink 認。主張 5 會數 bundle 自己有沒有用它。

### ⑦ 焦點環：唯一在所有輸入方式下都有意義的訊號

```css
/* ⚠️ 絕不可寫 :focus { outline: none } ——
   (pointer: none) 的裝置（遙控器、純鍵盤）會完全失去回饋。 */
:focus-visible {
  outline: var(--ri-focus-ring-width) solid var(--ri-focus-ring);
  outline-offset: var(--ri-focus-ring-offset);
}

@media (forced-colors: active) {
  /* 強制色彩下 alpha 光暈會被系統色取代 —— 用 Highlight 當替代訊號 */
  .ri-hit:active { outline-color: Highlight; }
  :focus-visible { outline-color: Highlight; }
}
```

### ⑧ 能力顯示器：讓看不見的東西看得見

🔴 本份的識別度在一般瀏覽下**完全看不見**（桌機一套、觸控一套，
截圖只能拍其中一套），所以必須做一個把當下能力寫在畫面上的元件。

```css
/* 預設寫「否」，能力查詢命中才改寫 —— 純 CSS，沒有 JavaScript */
.ri-cap-hover .ri-capability__val::after { content: "none（不能 hover）"; }
.ri-cap-point .ri-capability__val::after { content: "coarse（粗指標）"; }
.ri-cap-hit   .ri-capability__val::after { content: "44px"; }

@media (hover: hover) {
  .ri-cap-hover .ri-capability__val::after { content: "hover（可以 hover）"; }
}
@media (pointer: fine) {
  .ri-cap-point .ri-capability__val::after { content: "fine（細指標）"; }
  .ri-cap-hit   .ri-capability__val::after { content: "28px"; }
}
@media (pointer: none) {
  .ri-cap-point .ri-capability__val::after { content: "none（無指標裝置）"; }
}
@media (any-pointer: coarse) and (pointer: fine) {
  .ri-cap-any .ri-capability__val::after { content: "混合（滑鼠＋觸控）"; }
  .ri-cap-hit .ri-capability__val::after { content: "40px（折衷）"; }
}
```

⚠️ 用 JS 顯示會削弱主張 —— 那就變成「JS 偵測得到」而不是「CSS 自己知道」。

### ⑨ 🔴 邊框用 inset 陰影，不用 border

原站**不用 `border` 畫卡片邊框**。實測 `.rt-Card.rt-variant-surface` 的
`border` 是 `0px none`，而 `box-shadow` 的第一層是 inset 1px：

```css
:root {
  /* 原站實測（count=10，全站最常見的那一組）：
     oklab(0.55714 -0.00704223 -0.0170579 / 0.391176) 0px 0px 0px 1px inset
     本份改寫成 rgb() 讓下游工具都讀得懂（視覺上 sRGB 下是同一個灰）。 */
  --ri-ring-inset: inset 0 0 0 1px rgb(128 131 135 / 0.39);
  --ri-ring-inset-accent: inset 0 0 0 1px rgb(91 129 254 / 0.675);
  --ri-ring-inset-subtle: inset 0 0 0 1px rgb(217 237 255 / 0.25);

  /* 外陰影：實測卡片是三層疊（inset 邊框 ＋ 兩層散射） */
  --ri-shadow-1: 0 1px 3px rgb(0 0 0 / 0.1),
                 0 2px 4px -1px rgb(0 0 0 / 0.05);
  --ri-shadow-2: var(--ri-ring-inset),
                 0 8px 40px rgb(0 0 0 / 0.15),
                 0 12px 32px -16px rgb(0 0 0 / 0.3);
  --ri-shadow-3: var(--ri-ring-inset),
                 0 12px 48px rgb(0 0 0 / 0.22),
                 0 16px 40px -16px rgb(0 0 0 / 0.38);
}

/* 🔴 G-2：選擇器**雙寫** —— bundle 的 class ＋ 探針頁的 data-comp 屬性。
   verify.mjs 的探針頁用 `<span class="card chip" data-comp="card">` 渲染元件，
   只寫 `.ri-card` 的話它會報「特徵 CSS 有寫但在探針頁沒生效」（G-44 同形）。

   ⚠️ 屬性選擇器不可加元素限定（不可寫成 span[data-comp="card"]）：
      探針頁用 span、真實 bundle 用 div/a，寫死標籤必然有一邊不中。

   🔴 本區塊的註解必須避開 scripts/verify.mjs 的 cssBlocks 三個過濾字串
      （它們的作用是把反例示範排除在注入之外）。詳細清單寫在
      bundles/radix-input/README.md 的「verify 注入的三個陷阱」一節 ——
      刻意不寫在這裡，因為光是「提到」那些字串就會觸發過濾。

      第一版我連踩三次，而**三次的錯誤訊息完全一樣**：
      「有寫但在探針頁沒生效——選擇器可能對不上」。
      ⚠️ 那個訊息三次都指向錯的方向（G-15／G-21：同一則訊息可能疊著多個原因，
         而且修掉第一個之後錯誤數不會變少，容易讓人以為沒修對）。
      🔴 判準：報「沒生效」時先讀 probe.html 確認區塊有沒有被注入，
         再去看選擇器。 */
.ri-card,
[data-comp="card"],
[data-comp="panel"],
[data-comp="figure"],
[data-comp="dialogue"] {
  background: var(--ri-surface-bg);
  border: 0;                          /* 🔴 不是 1px solid transparent */
  box-shadow: var(--ri-ring-inset);
  border-radius: var(--ri-radius-5);
}

.ri-btn--outline,
[data-comp="button"] {
  background: transparent;
  border: 0;
  box-shadow: var(--ri-ring-inset);
}

[data-comp="button-primary"] {
  background: var(--ri-solid-bg);
  color: var(--ri-solid-text);
  border: 0;
  box-shadow: var(--ri-ring-inset-accent), var(--ri-shadow-1);
}

.ri-input, .ri-select, .ri-textarea,
[data-comp="input"] {
  border: 0;
  box-shadow: var(--ri-ring-inset);
}

[data-comp="link"] {
  color: var(--ri-link);
  text-underline-offset: 0.18em;
}
```

| | `border: 1px` | `inset 0 0 0 1px` |
|---|---|---|
| 佔版面 | ✅ 會把內容往內推 1px（上下共 2px） | ❌ 不佔，畫在既有邊界上 |
| 與圓角 | 要自己對齊 | 自動跟著 `border-radius` |
| 疊加 | 只能一層 | 可與外陰影寫在同一個屬性裡 |

🔴 **對本 bundle 特別重要的是第一欄**：元件的內距是 `var(--ri-hit-pad-*)`
的函數（由裝置能力決定），用 `border` 會讓實際命中區比 token 說的多 2px ——
「44px」變成「46px」。而主張 2 量的是 `getBoundingClientRect()`，
那 2px 會混進幾何證據裡。

⚠️ **`1px solid transparent` 也不行** —— 透明 border 照樣佔 2px 版面。
本份的按鈕一律 `border: 0`，變體的邊框用 inset 環表達。

⚠️ **唯一的例外是 `forced-colors: active`**：強制色彩模式會把 `box-shadow`
整個丟掉，所以那個 `@media` 內**必須用真 border**（加 2px 是可接受的代價 ——
那個模式的使用者需要的是「看得見」而不是「幾何精確」）。

---

## 驗證

```bash
node scripts/_ri-claims-2026-10-08.mjs     # 6/6 主張成立（真瀏覽器量 computed）
bash scripts/_ri-negctl-2026-10-08.sh      # 8/8 植入被抓到，還原後回到 6/6
node scripts/_ri-shoot-2026-10-08.mjs      # 三張預覽圖（含能力切換斷言）
```

| # | 主張 | 實測 |
|---|---|---|
| 1 | hover 樣式只存在於真的能 hover 的裝置 | lift `1px`→`0px`、tint 有色→`transparent`，視窗兩輪皆 1440px |
| 2 | 命中區由指標精度決定，不是視窗寬度 | `--ri-hit-min` 28px→44px，**按鈕實高** 28px→44px |
| 3 | `any-pointer` 與 `pointer` 問不同的事 | ⚠️ **規則存在性驗證**：7 張表、3 條複合條件、全部都是複合的 |
| 4 | 手勢攔截交給 CSS | `pan-y` ＋ `contain`，而 **body 仍是 `auto`** |
| 5 | 捲軸用標準屬性 | 容器與 `html` 皆 `stable`；`::-webkit-scrollbar` **0 處** |
| 6 | 能力層與偏好層互不干擾 | transition `0s` 而 `--ri-hit-min` 仍 44px |

### ⚠️ 工具限制：主張 3 無法做行為驗證（G-68）

headless 的觸控模擬是**整組切換**的，做不出 `pointer: fine` ＋
`any-pointer: coarse` 這個組合。實測四組：

| 組合 | `hover` | `pointer` | `any-pointer` |
|---|---|---|---|
| A 預設（桌機） | hover | fine | fine |
| B 觸控 ＋ `mobile:false` | none | coarse | coarse |
| C 觸控 ＋ `mobile:true` | none | coarse | coarse |
| D 無觸控 ＋ `mobile:true` | hover | fine | fine |

🔴 **A 與 D 相同、B 與 C 相同** ⇒ `mobile` 旗標與視窗尺寸對能力查詢毫無影響。
那正好是本 bundle 主張的獨立佐證。

❌ 附帶一條用錯的 API 要記住：
`Emulation.setEmulatedMedia({features:[{name:'hover',…}]})` 對 hover/pointer
**完全無效**（不報錯、不擲出，值一點都沒變）。它只吃 `prefers-*`。
✅ 要切換裝置能力用 `Emulation.setTouchEmulationEnabled`。
