---
version: alpha
name: Paint Budget
themeReinterpretation: false
description: '一塊還沒被看到的內容，瀏覽器該不該先算它？這件事由 CSS 宣告，不是用 JS 做虛擬捲動。本份是 render-contained 的第 1 份，維度為 2026-10-13 新增。全庫有 38 份 bundle 碰 @container，但那是尺寸查詢（這個元件依容器多寬換版），本維度問的是渲染隔離（瀏覽器可以不要算哪一塊）—— 兩者共用 contain 這個字但方向正好相反：@container 建立 containment 是為了「能問」容器的尺寸，contain 與 content-visibility 建立 containment 是為了「不算」這塊的內容。container-type: size 確實會順便建立 containment 但那是副作用不是目的，這條分界必須寫清楚否則下一個人看到 contain 就以為撞題。缺口是資料找出來的不是憑印象挑的，承 G-170 的提問方式：bash scripts/_gap-2026-10-13.sh 量 62 bundle / 73 capture 並剝註解排除 unset 等展開值，得到 contain: layout|paint|size 是 bundle=0 capture=33、content-visibility 是 bundle=0 capture=22、contain-intrinsic-size 是 bundle=0 capture=21，而對照組 line-height 554/11098 與 border-radius 594/5208 證明尺沒壞；will-change 刻意不算進本維度因為它是合成層提示（告訴瀏覽器這個會動先開一層）不是 containment（告訴瀏覽器這塊不必算），而且 capture 側 245 處也不是缺口 —— 把兩者混成「效能相關的 CSS」一類會讓本維度變成雜物抽屜而雜物抽屜沒有識別度。候選實測 node scripts/_cand-contain-2026-10-13.mjs 掃 25 站，csswizardry.com 以核心軸合計 18（content-visibility 11 / contain-intrinsic 6 / contain 1）與 8 個相異 content-visibility 選擇器與 43KB 全第一方勝出，次選 infrequently.org core=14 與 github.com core=14 但後者 offsite；最該有這個的兩個官方效能文件站 web.dev 與 developer.chrome.com 核心的 content-visibility 都是 0（它們只有 contain: layout 在 devsite 框架的側欄上），而 MDN 與 11ty 與 patterns.dev 與 perfplanet 是全 0。G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/ 無既有記錄且全 repo grep csswizardry 零命中。原站的做法逐條實測（node scripts/_pb-hygiene-2026-10-13.mjs，8/8 斷言）在線上量到 12 個元素真的帶著 containment 而且分成兩種完全不同的用法：第一種是六個元件各自「跳過加佔位」成對出現 —— .band 配 1px 1000px、.c-sub-content 配 1px 1500px、.s-post > h2:nth-of-type(2) ~ p 配 1px 250px、.c-carousel__pane + .c-carousel__pane 配 1px 240px、.page-micro 配 1px 100px，🔴 每一個 auto 都配一個佔位值這是本份最值得抄的一件事，因為 content-visibility: auto 單獨用會讓那塊的高度塌成 0（內容沒算所以沒人知道它多高）於是捲軸長度在捲動時一直變，而它不報錯不進 console 只表現為「捲軸會抽動」；五個量級對應五種內容的量級不是隨便填的，而 1px 是行內方向的佔位值不是打錯（那些都是 block 元素寬度由版面決定所以只有高度需要猜）。第二種是一個元件用 hidden 與 visible 當開關而且意義完全不同：.site-nav__list 寫 content-visibility: hidden 配 contain: layout，hidden 不是「延後算」而是「現在不要算而且不可被找到」，它取代的是 display: none 與 visibility: hidden 的老問題 —— display: none 把子樹整個丟掉所以再打開時要重算而且無法 transition、visibility: hidden 仍佔版面仍會被算、而 content-visibility: hidden 保留算過的狀態下次打開不必重算並且可以搭 transform transition（原站真的這樣用：transform: translateX(100%) 配 transition: .2s）。第三是兩處「關掉」的宣告證明這是有條件的系統而不是全站開關：@media (min-width: 64em) 時 .c-sub-content 改成 content-visibility: visible 並把 contain-intrinsic-size 一起設成 none，因為大螢幕上側欄內容一開始就在視窗裡而延後算一塊馬上要畫的東西只會多一次重排；關的時候佔位值必須一起 none 否則佔位值還在而內容已經在算，兩個高度會打架。🔴 三件實測出來的事都與直覺相反而且我在第一版的 CSS 註解裡把其中一件寫錯了，留著當教訓：原本寫「computed 解出的 auto 1px auto 1000px 前面那兩個 auto 是記憶語意」那是推測而且是錯的 —— node scripts/_pb-cis-2026-10-13.mjs 用最小夾具量出 ① Chrome 的 computed 值一律補 auto 前綴所以 1px 250px 與 auto 1px auto 250px 解出完全相同的字串，因此不能用 computed 值判斷作者有沒有寫記憶關鍵字（要知道只能讀原始 CSS）；② 佔位值管的是 content box 不含 padding，同一個 1px 250px 加上 padding: 48px 0 之後盒高是 346px，所以「佔位 1000px」不等於「這塊會是 1000px 高」而本份的 .pb-band 有 padding-block: 48px 所以實際是 1096px；③ 被算過一次之後佔位值就不再生效，同一元素捲過去再回來盒高從 250px 變成真實的 500px 而且四種寫法都一樣包含沒寫 auto 關鍵字的那個。因為③，.pb-defer--remember 這個 class 在 Chrome 154 上與不加它量不出差別，所以它留在 bundle 裡的理由是「語意上明確宣告意圖」不是「實測有效」，驗證腳本對它不做任何主張 —— 🔴 不可因為加了它數字變好看就宣稱它有效，數字沒有變。二十條主張由 node scripts/_pb-claims-2026-10-13.mjs 開真瀏覽器量 computed 加實際幾何驗過 20/20，並配 bash scripts/_pb-negctl-2026-10-13.sh 的十個植入負向控制（每個植入都先斷言它真的被寫進檔案且只命中一次，再要求驗證器轉紅且掉在預期的那一條主張，還原後逐檔與快照比對）。🔴 本輪抓到一個真 bug 而且它不是斷言寫錯是 bundle 真的壞了，經過必須記下來：我第一版把「大螢幕攤平抽屜」的 content-visibility: visible 寫在 components.css 的 @media (min-width: 45em) 裡，主張 13/14 當場報紅說桌機寬度下 cv 仍是 hidden；根因用 CDP 的 CSS.getMatchedStylesForNode 問出來不是猜的 —— 命中四條規則而贏的是 .pb-stash 那條，因為 media query 不增加特異性（兩條都是 0,1,0）而 budget.css 是最後 @import 的所以它後載入所以它贏。連鎖後果比單一屬性失效更糟而且三層都不報錯：cv hidden 導致內容不算導致 width: auto 的盒子收成 0px 導致 translateX(100%) 解出 0 導致 transform 變成單位矩陣，實測 computed 是 {cv:"hidden", width:"0px", rectW:0, transform:"matrix(1,0,0,1,0,0)"}，畫面上的症狀是桌機版整組導覽連結消失而 CSS 完全合法 console 零訊息 verify.mjs 也不會說話。🔴 所以規則不是「budget.css 放最後」而是「containment 的開與關都必須住在同一個檔案裡」，而且不可用提高特異性去解那只是把同一個陷阱推給下一個加規則的人。⚠️ 最陰險的一點是 transform 的 computed 值是單位矩陣讀起來跟「沒有 transform」一模一樣，所以若驗證器只斷言 transform !== "none" 它會通過 —— 那條斷言在第一版就是這樣寫的，已改成斷言矩陣的 tx 真的非 0。主張 5 的判準改過三次而三次都是判準錯不是 bundle 錯，也記下來：第一版斷言「.pb-defer--band 高度大於 500」量到 295px 紅，根因是那塊沒被跳過（auto 有一圈 relevance 區域）而 295 是內容算出來的真高；第二版斷言「被跳過的區塊高度等於佔位值」0/4 全紅，根因是上述的②與③（沒扣 padding 且在捲動後量）；第三版先用 data-pb-state === skipped 篩結果回「0 塊」，因為那個屬性的初值是 rendered 而事件要等瀏覽器改變決定才發 —— 🔴 拿 JS 寫的屬性當「瀏覽器現在的狀態」是錯的來源；接著改用幾何代理「top 大於 1.5 倍視窗高必然被跳過」得到 3/6 仍紅，而這次失敗救了一個更糟的錯：.pb-defer--group 量到 contentH 252 而佔位值是 250，如果我當時把判準放寬成「差 5px 內算過」它會通過而通過的理由是真實內容剛好 252px 跟佔位值一點關係都沒有（G-75 用錯的理由通過測試）；最終版改用一個決定性夾具把五個 modifier 放在 8000px 的 spacer 之後並 link 本 bundle 自己的 styles.css，五個全部精確相等。🔴 四個顏色不是原站的值是我調的而原站的對比 warning 是真的不是誤報：本 repo 既有兩條 KNOWN-ISSUES 的對比誤報記錄（2026-10-03 與 10-05）所以「這大概也是誤報」會自動冒出來，那正是 2026-10-06 ics-media 那一條的教訓（形式上的嚴謹讓沒查證的前提看起來查過了），所以逐筆實算：logo 的 #F43059 疊 #FFFFFF 是 3.88、Older articles 疊 #F9F9F9 是 3.68、Book a Free Call 的白字疊 #3F990F 是 3.64、Start a Conversation 是 3.68，四筆與 draft 報的數字完全相符，而字級分別 16/16/16/12px 字重 600 全部不符 WCAG 大字豁免（需 18.66px bold 或 24px 才用 3:1）所以門檻是 4.5:1 四筆都不過。調法是保持色相與飽和度只壓明度到剛好過 4.5:1，並以三個淺色表面裡最暗的 --pb-tint #F2F2F2 當判準 —— 只拿 page 當判準的話同一個顏色放到 tint 區塊上就會掉到 4.38；品牌紅 #F43059 改 #DB0C37（tint 4.55 / page 4.84 / white 5.10）、正向綠 #3F990F 改 #347D0C（tint 4.59、白字疊它 5.14）、程式碼綠 #859900 改 #5C6B00（原站疊白只有 3.20）、弱文字從原站拿來當 border 的 #767676（4.31）改 #666666（5.45）。⚠️ --pb-brand 的原值 #F43059 保留且仍在用，依 G-8 的「A 是錯的不等於 A 的值是錯的」：它在原站是真實存在的品牌色而錯的是它被當成小字文字色，所以本份保留它但限定用途為非文字（邊框、底線、裝飾線、分隔）那些只需 3:1 而它有 3.68；🔴 不可把它刪掉只留 brand-ink 那會讓原站「同一個紅同時當邊框與文字」這個事實消失。焦點環用 brand-ink 不用 brand 的理由也在這裡：焦點環是 UI 元件邊界需 3:1 但它常疊在 tint 上而 brand 在 tint 上只有 3.43，差額很小所以「用 brand 就好」看起來完全合理而失敗方式是「某些區塊的焦點環剛好不合格」且沒有任何訊號。🔴 sampleHealth 報 buttons=4（小於 5）與 cards=0（小於 3）兩條 G-7 紅線，已停下來查且兩者都是有效結果不是抓取失敗：按鈕側選擇器匹配 8 個可見 6 個全部是第一方 .btn 與 .btn--positive 與 .btn--secondary（2px solid 邊框），抽到的 cls 零個第三方名稱（無 mkto / onetrust / intercom / geo-），customTags 0 個 shadowHosts 0 個所以不是 G-7 的 ibm 事故那型（Web Components 把真按鈕藏在 shadow DOM）；卡片側的根因是 KNOWN-ISSUES 2026-10-06 那條 —— 候選階段命中 li.client-list__item 45 個與 li.list-ui__item 10 個與 li.c-carousel__pane 5 個與 div.wrapper 4 個，但它們 painted 全部 false（background-color 是 rgba(0,0,0,0)、border 0px、box-shadow none）所以被塗裝濾網擋掉，而濾網的判斷是正確的（這個站的列表刻意零塗裝靠排版與間距成立），與 G-7 的 ibm 事故不同的是這裡沒有抓到錯的東西只是沒抓到。所以本份的卡片忠實做成零塗裝靠一條上邊框與間距成立不補底色與陰影，⚠️ 不可因為「卡片通常有底色」就補一個那會是我發明的設計。擷取衛生用 DOM 探測取代目視（本輪是 cron 執行我沒有視覺能力，依 G-7 下半段標明這是探測不是目視）：遮罩 0、top-layer 0、dialog 0、popover 0、可見 iframe 0、body overflow visible。⚠️ 四件事必須標明不是原站實測值而是本份的補寫而驗證腳本不對它們做主張：第一是整組表單控制項（原站首頁只有一個搜尋框與一個電子報 input，.pb-input 的 focus 與尺寸是依本份立場延伸寫的，真正要看表單狀態的維度是 form-stateful 不是這裡）；第二是 .pb-btn:disabled（原站 .btn 沒有 disabled 規則，本份補上並在 forced-colors 下用 GrayText，那是從 contrast-yield 與 nhs-forced 兩份學到的）；第三是 .pb-defer--remember（理由見上述③）；第四是預算顯示器 .pb-budget-readout（原站沒有，加它的理由是 G-6 同型的坑：本份的識別度在一般瀏覽下完全看不見，content-visibility 做對做錯畫面上長得一模一樣而截圖比對與目視與 check-bundles 全部抓不到，所以必須做一個把狀態直接寫在畫面上的元件，而它用瀏覽器發出的 contentvisibilityautostatechange 事件寫 data 屬性再由 CSS 的 content: attr() 顯示 —— 刻意不用 JS 直接寫文字因為那會削弱主張變成「JS 偵測得到」而不是「瀏覽器自己在做」）。⚠️ 三處刻意偏離原站：html 不設 font-size（照抄會讓使用者搬 token 時所有 rem 憑空縮放並覆蓋瀏覽器字級偏好，capline-trim 與 contrast-yield 的同一條教訓）；只做兩個斷點不做四個（原站 CSS 有 720/1024/1380/max-479 四個 media query 但 responsive.json 的 effectiveBreakpoints 只量到兩個真的造成版面改變，多做的那兩個會是我憑 CSS 推的不是量到的）；只借原站三組 keyframes 裡的 0 組（progress 與 carousel 與 happy-harry 都屬於別的維度，搬進來會稀釋識別度 G-88/G-90，而 extract 的特徵欄說「務必寫進特徵 CSS」本份未照辦並在此說明理由）。⚠️ 間距不採用 extract 推的 base: 4 而用原站的四個具名變數 6/12/24/48：extract 報信心 0.94 但那是因為 12/24/48 都能被 4 整除 —— 能被整除不等於尺標的基數是它，原站自己寫的是 6 的倍數而且 24 同時是行高（間距與行高同格是刻意的）。⚠️ h2 實測 22px 比 h3 的 24px 小不是抓錯：原站 h2 是區塊小標 h3 是文章標題，層級由位置與上下留白決定，忠實保留不硬拉開一階（同 nhs-forced 的 h2/h3 皆 22px）。⚠️ 所有標題字重實測 300 不是漏填，這個站的標題靠字級與留白建立層級不靠粗體，改成 600 會讓整個版面變成另一個站而 token 數字仍然「正確」（G-7 的形狀）。⚠️ 圓角實測只有 0 與 3px 兩階且 hasPill false，不可因為「現代站通常有 pill」就補一階；陰影實測全站只有一組而且是 inset（rgba(0,0,0,.1) 0 0 10px inset 用在 highlight 盒子上），extract 的特徵欄說「使用 inset 陰影做內凹/立體邊框」這條是對的，🔴 不要補一組外陰影讓它看起來現代 —— 這個站用邊框與三階底色分層。dualTheme false 是驗過的不是採信的：theme-modes.json 報 false 而 KNOWN-ISSUES 2026-09-25 與 10-02 與 10-03 共三條記錄說那個旗標不可當證據（對 OS 驅動的雙主題會假陰性），所以用 CDP 強制 prefers-color-scheme 兩輪量 computed，btn 的 color 與 card 的 background 兩輪完全相同所以確定是單一淺色主題，而本份忠實還原不做深色模式；⚠️ 原站 --color-band-dark: #fff 這類命名會誤導 —— 那是深色帶裡面的文字色不是深色主題的底色，深色帶的底 #2E2620 是區塊色不是主題色，兩者混淆會做出一個原站不存在的深色模式。字型零載入（有 .no-webfonts 標記）而這一份的理由與其他 bundle 不同：原站主字族實測就是 system-ui（allStacks 第一名 102 處）所以零載入在這一份不是妥協而是忠實還原；mono 原站寫 "Operator Mono" 是 Hoefler&Co 的商用零售字型不內嵌（本 repo 有版控會推上 GitHub，內嵌等於再散布）但堆疊完整保留讓有授權的環境用得到（拿掉是改原站資料，G-14 同型）。🔴 本維度的三種失敗模式全部是靜默的所以驗證必須量 computed 加實際幾何而不是量「規則存在嗎」：① auto 沒配佔位值導致捲軸抽動而 CSS 完全合法不報錯；② 佔位值猜太小或太大導致捲動時版面跳而只在長頁面看得出來；③ hidden 當成 display: none 用導致元素還佔著版面空間（hidden 只是不算內容盒子還在）而兩者在「看不到」這件事上表現一樣。另外本輪在自己的工具上踩了一個坑也記下來：_pb-hygiene 第一版把 uncaughtException 放進 for 迴圈的訊號清單裡於是錯誤被吞掉只剩 exit 1 而 stdout 完全空白，看起來像「抓不到東西」而真相是 require("ws") 失敗（本機沒裝那個模組，Node 22+ 有全域 WebSocket 而既有的 _cb-fc-probe 與 _ri-claims 都用它）—— 🔴 catch 只印 e.message 或完全不印都是同一個病（G-98），錯誤必須印 stack 否則「腳本壞了」與「沒抓到」長得一模一樣。'
colors:
  # 🔴 實測 captures/paint-budget/（58 個 CSS 變數）。
  #   原站是單一淺色主題（已用 CDP 強制 dark 兩輪量 computed 確認，
  #   不是採信 theme-modes.json 的 dualTheme: false）。
  #
  # 🔴 四個顏色不是原站的值，是我調的（理由見 description 與 tokens/colors.css）：
  #   原站四顆按鈕的文字對比實算 3.88 / 3.68 / 3.64 / 3.68 全部不過 AA，
  #   而且那不是誤報 —— 字級 16/16/16/12px、字重 600，不符大字豁免。
  #   調法：保持色相與飽和度，只壓明度，並以三階表面裡最暗的 tint 當判準。
  primary: "#DB0C37"
  secondary: "#347D0C"
  tertiary: "#9F102E"
  neutral: "#666666"
  background: "#F9F9F9"
  text: "#333333"
  ink: "#333333"
  # 🔴 三階表面不是深淺裝飾，是「這塊內容的層級」。
  #   任何文字色都必須在最暗的 tint 上達標，否則元件搬進 band--tint 就不合格。
  surface: "#FFFFFF"
  surfaceSink: "#F2F2F2"
  surfaceInverse: "#2E2620"
  onInverse: "#FFFFFF"
  border: "#DDDDDD"
  borderStrong: "#767676"
  onPrimary: "#FFFFFF"
  onSecondary: "#FFFFFF"
  heading: "#DB0C37"
  muted: "#666666"
  link: "#DB0C37"
  focus: "#DB0C37"
  accent: "#DB0C37"
  # ⚠️ brandDecor 是原站的原值，**限定非文字用途**（邊框／底線／分隔線）。
  #   它只有 3.68 ⇒ 達 UI 元件的 3:1 但不達文字的 4.5:1。
  #   🔴 保留它的理由是 G-8：它在原站是真實存在的品牌色，
  #      錯的是「它被當成小字文字色」，不是這個值本身。
  brandDecor: "#F43059"
  code: "#5C6B00"
  codeBackground: "#333333"
  onCodeBackground: "#FFFFFF"
  mark: "#FFFFCC"
typography:
  # 🔴 主字族實測就是 system-ui（allStacks 第一名 102 處）——
  #   所以零 web font 在這一份是忠實還原，不是妥協。
  h1:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 72px
    fontWeight: 300
    lineHeight: 1
  # ⚠️ h2（22px）比 h3（24px）小，是實測值不是抓錯。
  #   原站 h2 是區塊小標、h3 是文章標題，層級由位置與留白決定。
  #   🔴 忠實保留，不硬拉開一階。
  h2:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 22px
    fontWeight: 300
    lineHeight: 1.09
  h3:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 24px
    fontWeight: 300
    lineHeight: 1
  h4:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 20px
    fontWeight: 300
    lineHeight: 1.2
  p:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
  blockquote:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 32px
    fontWeight: 300
    lineHeight: 1.4
  small:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 2
  # ⚠️ "Operator Mono" 是 Hoefler&Co 商用零售字型，不內嵌但堆疊保留
  #   （拿掉會讓有授權的環境也用不到，G-14 同型）。
  code:
    fontFamily: '"Operator Mono", ui-monospace, SFMono-Regular, Menlo, monospace'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  button:
    fontFamily: 'system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
# 🔴 採用原站的四個具名變數，**不用 extract 推的 base: 4**。
#   extract 報信心 0.94，但那是因為 12/24/48 都能被 4 整除 ——
#   **能被整除不等於尺標的基數是它**。原站自己寫的是 6 的倍數。
#   ⚠️ 24 同時是全站行高 —— 間距與行高同格是刻意的。
spacing:
  tiny: 6px
  small: 12px
  base: 24px
  large: 48px
# 🔴 實測只有 0 與 3px 兩階，hasPill: false。
#   不可因為「現代站通常有 pill」就補一階。
rounded:
  none: 0px
  base: 3px
---

# Paint Budget

> **一塊還沒被看到的內容，瀏覽器該不該先算它？
> 這件事由 CSS 宣告，不是用 JS 做虛擬捲動。**

拆解自 [csswizardry.com](https://api.example.com/)（CSS Wizardry / Harry Roberts），
擷取 2026-10-13。風格分類 `render-contained` —— **第 1 份（1/2）**，維度本次新增。

完整的選站紀錄、踩到的 bug、刻意偏離：`bundles/paint-budget/README.md`。

---

## 這個維度在問什麼

🔴 全庫有 **38 份** bundle 碰 `@container`，但那是**尺寸查詢**。

| | 建立 containment 是為了 | 已有 |
|---|---|---|
| `@container` / `container-type` | **能問**容器的尺寸 | 38 份 |
| `contain` / `content-visibility` | **不算**這塊的內容 | **0 份** |

兩者共用 `contain` 這個字，方向正好相反。
⚠️ `container-type: size` 確實會順便建立 containment，
但那是**副作用**，它的目的是「讓子層能查詢我的尺寸」。

🔴 **這條分界必須寫清楚**，否則下一個人看到 `contain` 就以為撞題。

### 缺口是量出來的

`bash scripts/_gap-2026-10-13.sh`（62 bundle / 73 capture，
剝註解 ＋ 排除 `unset`/`initial`/`inherit`/`revert` 展開值）：

```
contain: layout|paint|size      bundle=0    capture=33   ← 🔴 真空缺
content-visibility              bundle=0    capture=22   ← 🔴 真空缺
contain-intrinsic-size          bundle=0    capture=21   ← 🔴 真空缺
will-change                     bundle=3    capture=245  ← 不是缺口
@container                      bundle=38   capture=298  ← 已滿額
line-height（對照組）            bundle=554  capture=11098
```

🔴 **`will-change` 刻意不算進本維度**：它是**合成層提示**
（「這個會動，先開一層」），不是 containment（「這塊不必算」）。
⚠️ 兩者很容易混成「效能相關的 CSS」一類 ——
那會讓本維度變成雜物抽屜，而雜物抽屜沒有識別度。

⚠️ 既有 `scroll-cinema` 有 `contain` 1 處，是它 scroll-linked
動畫容器的配套宣告。🔴 **所以立足點是「在那 1 處裡它是配角，在這裡是主題」**，
不是「沒人用過」。寫弱的真話，不寫強的假話。

---

## 特徵 CSS

### ① 🔴 跳過 ＋ 佔位（成對，不可只寫一半）

```css
/* 🔴 這個 class 的唯一職責是「這塊可以晚點算」。
      每一個用它的地方都**必須**同時給佔位值 ——
      所以本份不提供「不帶佔位值的 .pb-defer」。 */
.pb-defer,
[data-comp="defer"] {
  content-visibility: auto;
  contain-intrinsic-size: 1px var(--pb-budget-band);
}

/* 五種量級對應原站的五種內容，不是隨便填的 */
.pb-defer--band    { contain-intrinsic-size: 1px var(--pb-budget-band); }    /* 1000px 整個區塊帶 */
.pb-defer--article { contain-intrinsic-size: 1px var(--pb-budget-article); } /* 1500px 文章下半 */
.pb-defer--group   { contain-intrinsic-size: 1px var(--pb-budget-group); }   /*  250px 一段段落群 */
.pb-defer--pane    { contain-intrinsic-size: 1px var(--pb-budget-pane); }    /*  240px 輪播一頁 */
.pb-defer--micro   { contain-intrinsic-size: 1px var(--pb-budget-micro); }   /*  100px 頁尾小字 */

/* 🔴 「關掉」也要是一等公民 —— 原站在大螢幕關掉側欄的延後。
      只提供「開」的話，使用者只能靠覆蓋 `auto`，
      那會漏掉 `contain-intrinsic-size: none` 這一半。 */
.pb-defer--off,
[data-comp="defer-off"] {
  content-visibility: visible;
  contain-intrinsic-size: none;
}
```

🔴 **選擇器必須雙寫**（G-2 / G-168）：探針頁的元素同時帶
`class` 與 `data-comp`，只寫一種會「寫了但量不到」。

🔴 **`1px` 不是打錯** —— 那是行內方向的佔位值。
這些都是 block 元素，寬度由版面決定，所以只有高度需要猜。

### ② 隔離範圍

```css
.pb-isolate,         [data-comp="isolate"] { contain: layout; }
.pb-isolate--paint                         { contain: paint; }
.pb-isolate--content                       { contain: content; }
.pb-isolate--strict                        { contain: strict; }
```

⚠️ `contain: layout` **不建立新的 containing block**（那是 transform／filter
的事），所以裡面的 `position: fixed` 仍相對視窗 —— 這點常被搞混。

🔴 `contain: paint` 與 `overflow: hidden` 的差別是它**不建立捲動容器** ——
`overflow: hidden` 會，於是那塊變成可捲（而且可以用鍵盤捲）。

⚠️ 預設給 `content` 不給 `strict`：`strict` 多含 `size`，
盒子尺寸完全不看內容，沒給明確高度就會塌成 0。

### ③ 🔴 「不算，而且不可被找到」

```css
.pb-stash,
[data-comp="stash"] {
  content-visibility: hidden;
  contain: layout;
  transform: translateX(100%);          /* ⚠️ 這行是必要的，見下方 */
  transition: transform var(--pb-dur) var(--pb-ease);
  will-change: transform;
}
.pb-stash.is-open { content-visibility: visible; transform: none; }

/* 🔴 「關」必須寫在**同一個檔案**裡，不可寫在 components.css ——
      media query 不增加特異性，而 budget.css 後載入 ⇒ 它會贏。
      本輪真的踩過這個 bug，桌機版整組導覽消失且三層都不報錯。 */
@media (min-width: 45em) {
  .pb-drawer.pb-stash {
    content-visibility: visible;
    contain: none;
    transform: none;
  }
}
```

`hidden` 與另外兩種「看不到」的差別：

| | 子樹保留？ | 佔版面？ | 可 transition？ |
|---|---|---|---|
| `display: none` | ❌ 丟掉，再開要重算 | ❌ | ❌ |
| `visibility: hidden` | ✅ | ✅ 而且**仍會被算** | ✅ |
| **`content-visibility: hidden`** | ✅ **保留算過的狀態** | ✅ **盒子還在** | ✅ |

🔴 **最容易踩的坑在最後一欄的第二格**：`hidden` 只是不算內容，
**盒子還佔著版面**。所以它必須配一個把盒子移出畫面的手段 ——
只寫 `content-visibility: hidden` 會留下一塊看不見但佔位的空白。

---

## 🔴 不要做的事

```js
// ❌ 不要自己做虛擬捲動
const top = container.scrollTop;
const first = Math.floor(top / ITEM_H);
spacer.style.height = (total - visible) * ITEM_H + 'px';
new IntersectionObserver(render).observe(sentinel);
```
這四行是本維度在取代的東西。它們要維護「哪些在視窗內」這份狀態，
而那份狀態**必須靠程式碼跟真實捲動位置保持同步**。
`PaintBudget.assertNoManualVirtualisation()` 會 **throw 不是 warn**
（警告會被忽略，而這個錯誤在正常瀏覽下完全沒有訊號）。

```css
/* ❌ 不要只寫 auto 不給佔位值 */
.card-list { content-visibility: auto; }
```
高度會塌成 0，捲軸在捲動時一直變。**不報錯、不進 console。**

```css
/* ❌ 不要在 reduced-motion 下關掉 content-visibility */
@media (prefers-reduced-motion: reduce) {
  .pb-defer { content-visibility: visible; }
}
```
它不是動畫。關掉它不會減少動態，只會讓整頁一次算完（反而更卡）。
🔴 `reduced-motion` 要關的是「會動的東西」，不是「延後算的東西」。

```css
/* ❌ 不要把 containment 的「開」與「關」寫在不同檔案 */
/* components.css */  @media (min-width: 45em) { .drawer { content-visibility: visible } }
/* budget.css     */  .stash { content-visibility: hidden }
```
🔴 **media query 不增加特異性**，後載入的那個會贏。
本輪真的踩到：桌機版導覽整組消失，而 CSS 完全合法、console 零訊息、
`verify.mjs` 也不會說話。**連鎖後果**是
`cv:hidden → 內容不算 → width:auto 收成 0 → translateX(100%) 解出 0`。

```css
/* ❌ 不要補一組外陰影讓它「看起來現代」 */
.pb-card { box-shadow: 0 2px 8px rgba(0,0,0,.08); }
```
原站實測全站只有**一組**陰影，而且是 `inset` 的。
這個站用邊框與三階底色分層。卡片**刻意零塗裝**。
