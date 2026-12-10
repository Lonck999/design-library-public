---
version: alpha
name: Capline Trim
themeReinterpretation: false
description: '留白不是挑出來的數字，是從字型度量算出來的。一行文字在排版引擎裡的高度不等於字母的高度：line-height 2 配 font-size 40px 給你 80px 的行盒，而字母只佔其中約 28px，多出來的被平均分到上下兩邊叫做 half-leading，而它是看不見的——於是每次寫 margin-bottom: 24px 想讓標題和正文差 24px，實際的視覺間距是 24px 加上兩個 half-leading，而那個值會隨行高與字型變，所以那個數字只在當下那個字級、那個行高、那支字型下是對的。glyphsapp.com 的做法是先把它砍掉再用字型自己的度量當單位：*, ::before, ::after { text-box: cap alphabetic } 寫在星號選擇器上，不是某個元件的修飾而是整個站的前提。六條主張全部由 node scripts/_ct-claims-2026-10-04.mjs 開真瀏覽器量 computed 驗過（6/6），並配 bash scripts/_ct-negctl-2026-10-04.sh 的 7/7 負向控制（6 個植入各自只掉在預期那一條，還原後回到 6/6）。①text-box-trim/edge 在首頁 9 個取樣元素（body h1 h2 h3 p a li .Button footer）的 computed 全部是 trim-both|cap alphabetic，相異值只有一種——原站的簡寫 text-box: cap alphabetic 省略了 trim 值，computed 解出來預設是 trim-both。②🔴 它真的改變幾何不只是宣告：同一段文字 font-size 40 / line-height 2，text-box-trim: none 盒高 80px、trim-both cap alphabetic 盒高 27.797px，差 52.203px。③最能說明四種單位差別的一個實測：原站有 html[lang="zh-hans"] { --line-height-scale: 1.15 } 而 line-height 寫成 calc(var(--line-height) * var(--line-height-scale, 1))，所以切 locale 到 zh-Hans 時 1cap 13.891 → 13.891 完全沒變（它問的是字型的大寫字高）而 1lh 25 → 28.75 變了（它問的是作者設的行高）——cap/ex/ch 是純字型度量，lh 是作者乘字型的積，em/rem 只是作者。④🔴 原站的垂直外距有兩層而差別是刻意的：lh 層跟行高走（.Article-main p 的 1lh 全站用 23 次是最常見的一階、.Highlight hgroup p 的 0.66lh），em 層只跟字級走（基底規則 p { margin-block: 0 0.5em }、.PluginCard h3 的 0.4em）；實測首頁 20 個段落 13 個落在 lh 層（倍數 0.66 與 1.00）、7 個落在 em 層（倍數 0.5）、兩者都不是的 0 個。⑤原站唯一用到 cap 單位的 .Footer glyphs-giant-hover-title 寫 margin-block-end: calc(0.5cap + 0.0333em - 0.5lh)，實測 font-size 479.92 / 1cap 333.531 解出 −57.213px 是負值——它把外距往回收不是往外推，因為 trim-both 砍掉 descender 空間後大字的視覺重心比盒底高一截，而那一截正是 0.5cap 與 0.5lh 的差；這個補償量只能算不能挑，換字型就是另一個數字而寫死的 px 一定錯。⑥雙主題是驗過的不是採信的：KNOWN-ISSUES 2026-09-25 與 2026-10-02 各有一條 probe-theme 假陰性，所以另用 CDP 強制 prefers-color-scheme 兩輪量 computed，10 個欄位有 7 個真的變（usedColorScheme light→dark、bodyBg #FFFFFF→#000000、--_tone-page-surface #ffffff→#000000、--_tone-primary-surface #9aff00→#e9f3eb），而沒變的 3 個是品牌亮綠 #9AFF00 兩個主題下都一樣——🔴 不可因為有欄位沒變就判定雙主題不成立，品牌色恆定與主題失效在數據上長得一樣。⚠ 我在這一份踩了一個自己的坑並當場修正：主張④第一版寫成「margin-block-end 等於 1lh」實測 2/27 → 失敗，逐筆看樣本才發現 lh=30/mb=19.8 正好是 0.66lh（1lh 在 CSS 裡出現 23 次是最常見的那個，我拿它做了全稱推論，G-7 下半段同型）；第二版改寫成「落在 lh 倍數或 --space-* rem 階」仍然失敗 1 個，再查才發現那 7 個是 em 層而我誤判成 --space-0-5——因為原站 root font-size 正好 20px 而那些元素字級也是 20px，於是 0.5em 與 0.5rem 都解成 10px，🔴 數字對上不等於來源對上，要去 CSS 裡 grep margin-block.*0.5em 找到真正的宣告才分得出來。🔴 全程沒有把門檻從 0.8 降到 0.6 讓它變綠——那是改尺遷就資料，會把「這個站刻意分兩層」這個結構事實蓋掉；最終版改驗「每一個都落在兩層之一且兩層都非空」，鑑別力更高（若原站其實只有一層，這條會因為另一組為空而紅，負向控制的植入④就是這樣證明的）。⚠ 四件事必須標明不是原站實測值而是本份的補寫，驗證腳本不對它們做任何主張：第一是整組表單控制項（原站首頁只有搜尋框沒有完整表單，.ct-field 的 focus 與尺寸是依「留白由字型算出」的立場延伸寫的，真正要看表單狀態的維度是 form-stateful 不是這裡）；第二是 .ct-btn:disabled（原站 .Button 沒有 disabled 規則，本份補上並用 forced-colors 下的 GrayText，那是從 nhs-forced 與 contrast-yield 兩份學到的不是原站寫的）；第三是 code/kbd/samp 的 font-size-adjust: ex-height from-font（原站 CSS 有 font-size-adjust 但只用了一個 fallback 變數沒用 from-font，本份改成讓瀏覽器依兩支字型的 ex 高度比自動調整而不是我挑一個係數）；第四是 .ct-ruler 與 .ct-trim-demo 兩個教學元件（原站沒有，加它們的理由是 G-6 同型的坑：本份的識別度在一般瀏覽下完全看不見，截圖比對與目視都抓不到，所以必須主動做一個「看得到」的元件，而 trim-demo 的做法是把兩個 font-size 與 line-height 完全相同、只差 text-box-trim 的文字盒塗上底色並排）。⚠ 三處刻意偏離原站並逐條列在 README：html font-size 不照抄原站的 20px（那會讓使用者搬 token 時所有 rem 憑空放大 1.25 倍並覆蓋瀏覽器字級偏好，改為階梯只寫 rem 的相對關係），色彩語意層改用 light-dark() 而原站是 @media (prefers-color-scheme: dark) 重新指派 --_tone-*（原站 light-dark() 用 0 次，🔴 實測的是「兩輪 computed 有 7 個欄位變了」不是「原站用 light-dark()」），焦點環 offset 從 0.25rem 改成 0.25ex 讓它跟著字型走。⚠ extract 報 primaryStack 是 "Symbol Helper", "ABC Arizona Serif", serif 但 Symbol Helper 的 unicode-range 只有 U+2318 U+2325 U+21E7 三個符號字碼（⌘⌥⇧），它不是正文字型只是掛在堆疊首位，真正承載文字的是 ABC Arizona Serif；本份的堆疊把 Symbol Helper 拿掉，因為沒有那三個符號時它完全不生效而留著會誤導使用者以為那是正文字型。⚠ extract 報 h1 與 h2 的實測值相同（都是 80px / lineHeight 92px）不是抓錯，這個站靠位置與上下留白區分層級不靠字級（同 nhs-forced 的 h2/h3 皆 22px），忠實保留沒有硬拉開一階。⚠ extract 報間距基數 4 信心偏低 0.64 樣本 12 並警告尺標可能不規則——查證後警告是對的但原因不是不規則：那組 steps [9,10,18,20,22.77,36,40,49.968,60,80] 混了三種來源（lh 倍數算出的 19.8/22.77、em 倍數算出的 10/12、--space-* 的 20/40/60/80），所以本份不採用 extract 推測的階，改為分三層各自列出並在 tokens 裡標明每一層跟什麼走。⚠ extract 的特徵欄報「使用 inset 陰影做內凹/立體邊框」是誤導：逐一查證後 --_image-shadow-color 與 --_overflow-shadow-color 是捲動容器邊緣的漸層遮罩色不是元件陰影，卡片實測 boxShadow 全部 none，這個站用邊框與底色分層；所以本份不提供元件陰影 token，也不可「補一組陰影讓它看起來現代」。⚠ 圓角實測只有 0/5/10 三階且沒有 pill，不可因為「現代站通常有 pill」就補一階；.Testimonial--regular 的 10px 10px 0px 0px 是只圓上緣，本份保留為獨立 token。⚠ 按鈕樣本 5 顆裡有 3 顆是 .Button--square（圖示鈕，padding 實測 3.5px 四邊均等），所以本份的文字按鈕不照抄 3.5px 改以 secondary 實測的 18px 為基準（G-7 不要拿單一樣本做全稱推論）。🔴 字型零載入且理由有兩層：表層是授權（ABC Arizona Serif 是 ABC Dinamo 的零售字型、Accia 是商用零售、本 repo 有版控會推上 GitHub，內嵌等於再散布；IBM Plex Mono 雖是 OFL-1.1 可內嵌但整組不載以保持一致），深層是本份的主張本身——如果把原站字型打包進來，1cap 與 1lh 會固定成 ABC Arizona 的數字，那就變成「我抄了一組數字」而那恰好是這份 bundle 在反對的事；不載字型時 1cap 由使用者機器上實際命中的系統 serif 決定而版面照樣對齊，那才是這個機制真正要證明的事。⚠ 堆疊完整保留 "ABC Arizona Serif", "Accia", … serif，拿掉會讓有授權的環境也用不到（那是改掉原站資料，G-14 同型）。⚠ 原站 CSS 裡的 ../../fonts/*.woff2 路徑實測全部 404（建置後的實際檔名帶 hash），所以就算要內嵌也抓不到，但這不是本份的理由。⚠ capture 抓到的是 dark 那一套（bodyBg #000000）且 html lang 被 headless 取成 zh-Hans，兩者都不是我挑的也不是原站預設而是 headless Chrome 的系統偏好與 Accept-Language 決定的；YAML token 用 dark 的解析值以對得上 computed.json，而主張實測一律強制 locale=en-US 以避免量到 --line-height-scale: 1.15 之後的行高（🔴 這一點很關鍵：若不強制 locale，1lh 會是 28.75 而不是 25，而那個差異正是主張③要證明的東西，拿被係數改過的值當基準會讓整份 bundle 的 lh 階全部偏大 15%）。選站：status.mjs --quota 顯示 25 類中三格缺 1，三格都不是「還沒找」（anchored-overlay 09-23 實測 44 站判定找不到誠實的第 2 份並已六度維持、form-stateful 的 picocss 用作者手設 aria-invalid 屬性控狀態等於把 class 換成屬性而定義明文排除並記在 BACKLOG、vertical-writing 30 個日文站只有 iwanami 真的渲染直排已收），而 ua-generated-ui 這格 10-02 只取了第 1 名所以本次先掃它：node scripts/_cand-uagen-2026-10-04.mjs 掃 28 站（ryanmulligan kizu ishadeed una css-tip thathtml chriskirknielsen matthiasott mayank browser.style 12daysofweb bram adactio zachleat hidde chrome.dev/blog web.dev open-ui adrianroselli heydonworks htmhell joshwcomeau modernfontstacks corewebvitals master.dev tympanus=403 等），最高的 matthiasott 只命中 3/6 機制而那 3 格全是 light-dark 與 anchor（已分別被 preference-adaptive 與 anchored-overlay 佔掉），核心的①控件由溢出生成/③:target-current/⑤scroll-state 三個全為 0 —— 湊不出誠實的第 2 份，依 G-19/G-25 改問缺席維度。缺席維度實測分兩支：bash scripts/_gap-2026-10-04.sh 對 _gap-2026-10-02.sh 報 bundle=0 的六個維度逐一驗真並印出 capture 側命中處的實際值（🔴 G-20 第四次確認同一個形狀：shape-outside 的 41 處裡 35 處是 unset/initial/inherit、background-blend-mode 45 處裡 35 處同樣、reading-flow/reading-order 的 70 處全部是 all:unset 的展開，那些都不是真的有人在用），並新量 23 個前幾晚沒問過的維度；bash scripts/_gap-metric-2026-10-04.sh 針對勝出的那一族做叢集驗真，56 個 bundle 裡 text-box-trim=0 / text-box-edge=0 / text-box 簡寫=0 / leading-trim=0 / cap 單位=0 / font-size-adjust=0 / margin-trim=0 / font-palette=0，而對照組 line-height=504 與 rem=1329 證明尺沒壞——真空缺。候選實測 node scripts/_cand-metric-2026-10-04.mjs 掃 62 站分四批（字體公司 klim/pangram/dinamo/commercialtype/djr/ohnotype/swisstypefaces/fontshare、設計系統 spectrum/polaris/atlassian/shadcn/radix、CSS 作者站 utopia/every-layout/cube/moderncss/css-irl/sarasoueidan/matuzo/zachleat/lea.verou/michellebarker/nicchan/pqina/jim-nielsen/trysmudford/stephaniestimac/ashleemboyer、字型工具 varfonts/v-fonts/wakamaifondue/fontdrop/glyphsapp/fontra/typography.com），只有 5 站的核心①非零：matuzo 4（但只在 header nav li 一個選擇器上）、zachleat 4（h1~h6 與三處 text-box: normal 的例外）、bell.bz 2、piccalilli 3、glyphsapp 2，而 glyphsapp 以「寫在 * 上」加「同時用 cap/ex/ch/lh 四種度量單位」加「唯一一個把 cap 寫進 calc 做補償的站」勝出，且 217KB CSS 全部第一方。🔴 另外三站的技術訊號雖然也在，但 set.studio（text-box 11 處最多）與 piccalil.li 都已經是既有 capture 的網域（兩者都收在 fluid-intrinsic），nerdy.dev 已收錄為 scroll-linked，linear 已收錄——G-143 的教訓是判準在網域不在 slug，換個 slug 重抓同一個網域四道關卡全部靜默放行。G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/ 無既有記錄、全 repo grep glyphsapp/glyphs.app 零命中（zachleat 在 systems/webawesome/DESIGN.md 有一筆 @layer 的否決記錄，所以它也被排除）。🔴 擷取衛生用 node scripts/_ct-hygiene-2026-10-04.mjs 取代目視：G-7 的交付前檢查第 3 條要求打開 viewport.png 用眼睛看有沒有 modal/遮罩/聊天機器人，而本次是 cron 執行我沒有視覺能力，所以改用 DOM 探測（fixed/sticky 且佔視窗 >25%、z-index >=1000 的絕對定位、dialog[open]、:popover-open、可見 iframe、body 捲動鎖）並捲到底再回頂觸發 lazy 與 cookie banner，兩輪（預設與強制 en-US）結果都是遮罩 0 / top layer 0 / iframe 0 / body overflow visible——這是探測不是目視，依 G-7 下半段「推論就寫推論、量到的才寫實測」標明。⚠ capture 報 cards=10 但其中 7 個是 .Testimonials-face（頭像圖不是卡片），真卡片只有 3 個剛好踩在 G-7「卡片 <3 要停下來查」的邊界上；衛生檢查確認強制 en-US 後 .Testimonial 有 24 個、.Highlight-* 有 66 個，所以樣本偏少是 headless 取到的 zh-Hans 本地化版內容較短不是抽取器壞掉。⚠ 本份與既有 bundle 的分界：typeset-flow 與 latex-manuscript 也在講排版，但它們的主題是分頁媒體與基線網格（@page / counter / break-*），那是「把文字放進固定的格子」；fluid-intrinsic（utopia-fyi / piccalilli / set-studio）講的是水平方向的流體縮放（clamp + @container）；optical-index 與 variable-type 講的是字型軸與視覺校正。本份講的是垂直留白的來源——它既不是格子也不是流體，是「問字型要數字」。🔴 一個踩在腳本自己身上的坑也記下來：_ct-negctl 第一版因為把變數寫成 $score， 而 bash 把全形逗號當成變數名的一部分，set -u 下噴 unbound variable 讓腳本跑到一半就死，而前面已經印出的 ✅ 看起來像一切正常——中文訊息裡的每個變數都要寫成 ${score}。'
colors:
  primary: "#9AFF00"
  secondary: "#F66A06"
  tertiary: "#42242E"
  neutral: "#BFBFBF"
  background: "#000000"
  text: "#FFFFFF"
  ink: "#FFFFFF"
  surface: "#1A1A1A"
  surfaceLift: "#262626"
  surfaceSink: "#0D0D0D"
  border: "#303030"
  borderStrong: "#BFBFBF"
  onPrimary: "#1E3219"
  onSecondary: "#42242E"
  heading: "#FFFFFF"
  muted: "#BFBFBF"
  link: "#E9F3EB"
  visited: "#DDD0E4"
  focus: "#FFFFFF"
  accent: "#9AFF00"
  accentStrong: "#1E3219"
  accentHover: "#1E3219"
  accentActive: "#604900"
  # 原站的色相階（--_tone-<色相>-<強弱>，實測讀出的字面值）。
  # 🔴 每個色相有 subtle（深）與 strong（淺）兩端，
  #    而「哪一端當底、哪一端當字」由主題決定 ——
  #    這是原站不需要兩組色票、只需要兩種指派的原因。
  greenSubtle: "#1E3219"
  greenStrong: "#E9F3EB"
  yellowSubtle: "#604900"
  yellowStrong: "#F9F5EC"
  orangeSubtle: "#4D2F1A"
  orangeStrong: "#F5F0ED"
  cyanSubtle: "#243F42"
  cyanStrong: "#EEF5F6"
  cherrySubtle: "#442222"
  cherryStrong: "#F7EEF1"
  neutralMuted: "#BFBFBF"
  neutralStrong: "#EEEEEE"
  divider: "#262626"
  headerBg: "#000000"
  footerBg: "#000000"
  selection: "#E9318D"
  success: "#E9F3EB"
  warning: "#F9F5EC"
  error: "#E9318D"
  disabled: "#303030"
typography:
  # ⚠ extract 報 primaryStack 是 '"Symbol Helper", "ABC Arizona Serif", serif'，
  #   但 Symbol Helper 的 unicode-range 只有 U+2318 U+2325 U+21E7 三個符號字碼
  #   （⌘⌥⇧）—— 它不是正文字型，只是掛在堆疊首位。
  #   本份把它拿掉：沒有那三個符號時它完全不生效，留著會讓使用者
  #   以為那是正文字型。真正承載文字的是 ABC Arizona Serif。
  #
  # ⚠ h1 與 h2 的實測值相同（都是 80px / lineHeight 92px）不是抓錯 ——
  #   這個站靠位置與上下留白區分層級，不靠字級。忠實保留，不硬拉開一階。
  #
  # 🔴 lineHeight 一律寫比值不寫 px：原站的行高是
  #   calc(var(--line-height) * var(--line-height-scale, 1))，
  #   而那個係數在 zh-Hans 下是 1.15。寫 px 等於把某個語系的結果寫死。
  h1:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 80px
    fontWeight: 800
    lineHeight: 1.15
  h2:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 80px
    fontWeight: 800
    lineHeight: 1.15
  h3:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 20px
    fontWeight: 800
    lineHeight: 1.44
  p:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.15
  a:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.44
  li:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.44
  button:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 14px
    fontWeight: 800
    lineHeight: 1.64
  blockquote:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 50px
    fontWeight: 300
    lineHeight: 1.27
  small:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.64
  body:
    fontFamily: '"ABC Arizona Serif", "Accia", Georgia, serif'
    fontSize: 20px
    fontWeight: 400
    lineHeight: 1.44
# 實測只有三階，且**沒有 pill** —— 這個站刻意不用膠囊形。
# 不可因為「現代站通常有 pill」就補一階。
# ⚠ .Testimonial--regular 的 `10px 10px 0px 0px`（只圓上緣）
#   是獨立的形狀語言，寫在特徵 CSS 裡，這裡只收單值階供 verify 比對。
rounded:
  none: 0px
  sm: 5px
  base: 10px
# 🔴 這一區是本份最容易被誤讀的一格。
#   extract 報 base=4 信心 0.64 樣本 12，尺標 [9,10,18,20,22.77,36,40,49.968,60,80]
#   並警告「尺標可能不規則」。警告是對的，但原因不是不規則 ——
#   那組數字**混了三種來源**：
#     lh 倍數算出來的   19.8（0.66lh @ lh30）、22.77、25
#     em 倍數算出來的   10（0.5em @ 20px）、12（0.5em @ 24px）
#     --space-* 的 rem  20、40、60、80
#   所以這裡**不採用 extract 推測的階**，只收 --space-* 那一層
#   （它才是「版面網格」，verify 比對間距時該用的基準）。
#   lh 層與 em 層列在特徵 CSS 與 tokens/fonts.css，因為它們不是固定的 px。
spacing:
  3xs: 5px
  2xs: 10px
  xs: 20px
  s: 30px
  m: 40px
  l: 45px
  xl: 50px
  2xl: 60px
  3xl: 80px
  4xl: 100px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.sm}"
    padding: 18px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.sm}"
    padding: 18px
    typography: "{typography.button}"
  button-secondary:
    backgroundColor: "{colors.secondary}"
    textColor: "{colors.onSecondary}"
    rounded: "{rounded.sm}"
    padding: 18px
    typography: "{typography.button}"
  button-outline:
    backgroundColor: "{colors.background}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: 18px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 30px
  panel:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 30px
  figure:
    backgroundColor: "{colors.surfaceSink}"
    textColor: "{colors.muted}"
    rounded: "{rounded.base}"
    padding: 10px
  alert:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 20px
  input:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.sm}"
    padding: 10px
  dialogue:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 30px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Capline Trim

## Overview

拆解自 **[glyphsapp.com](https://api.example.com/)**（Glyphs，字體編輯軟體官方站），
擷取於 2026-10-04。
風格分類 `metric-derived-spacing` —— **新分類第 1 份（1/2）**。

> **留白不是挑出來的數字，是從字型度量算出來的。**

---

## 問題：half-leading 是看不見的

一行文字在排版引擎裡的高度，不等於字母的高度。

```
line-height: 2 · font-size: 40px  ⇒  行盒 80px
                                      字母約佔 28px
                                      多出的 52px 平均分到上下兩邊 ← half-leading
```

於是每次你寫：

```css
h2 { margin-bottom: 24px; }
```

想讓標題和正文差 24px，**實際的視覺間距是 24px 加上兩個 half-leading** ——
而那個值會隨 `line-height` 和字型變。

🔴 **所以那個數字只在當下那個字級、那個行高、那支字型下是對的。**

---

## 做法：先砍掉，再問字型要數字

原站把它寫在 `*` 上 —— 不是某個元件的修飾，是整個站的前提：

```css
*, ::before, ::after {
  line-height: calc(var(--line-height) * var(--line-height-scale, 1));
  text-box: cap alphabetic;   /* ← computed 解出 trim-both cap alphabetic */
}
```

**實測（主張①）**：首頁 9 個取樣元素（`body` / `h1` / `h2` / `h3` / `p` /
`a` / `li` / `.Button` / `footer`）的 computed 值
**全部是 `trim-both | cap alphabetic`**，相異值只有一種。

**實測（主張②）—— 它真的改變幾何，不只是宣告**：

| | 盒高 |
|---|---|
| `text-box-trim: none` | **80px** |
| `text-box-trim: trim-both; text-box-edge: cap alphabetic` | **27.797px** |

差 52.203px（font-size 40 / line-height 2）。

---

## 六種單位，四種歸字型管

| 單位 | 等於什麼 | 誰決定 |
|---|---|---|
| `cap` | **大寫字母的高度** | 🔴 字型 |
| `ex` | **小寫 x 的高度** | 🔴 字型 |
| `ch` | **「0」的寬度** | 🔴 字型 |
| `lh` | 自己的行高 | 作者 **×** 字型 |
| `em` | 自己的字級 | 作者 |
| `rem` | 根元素字級 | 作者 |

**實測原站 body（font-size 20px）**：
`1cap` 13.891px · `1ex` 9.5px · `1ch` 11.969px · `1lh` 25px · `1rem` 20px

### 🔴 最能說明差別的一個實測（主張③）

原站有 `html[lang="zh-hans"] { --line-height-scale: 1.15 }`。
切 locale 到 `zh-Hans` 後：

| | en-US | zh-Hans | |
|---|---|---|---|
| `1cap` | 13.891 | **13.891** | 沒變 —— 它問的是字型 |
| `1lh` | 25 | **28.75** | 變了 —— 它問的是作者設的行高 |

所以 `0.5cap` 寫的是「半個大寫字高」，換字型它自己會對；
`0.5rem` 寫的是「8px」，換字型它還是 8px。

⚠️ **這也是為什麼主張實測一律強制 `locale=en-US`。**
不強制的話 `1lh` 會是 28.75 而不是 25 ——
而那個差異正是主張③要證明的東西。
🔴 拿被係數改過的值當基準，會讓整份 bundle 的 lh 階全部偏大 15%。

---

## 兩層垂直節奏（主張④）

原站的垂直外距有兩層，而差別是刻意的：

| 層 | 寫法 | 跟什麼走 | 語系係數改了會怎樣 |
|---|---|---|---|
| **lh** | `.Article-main p { 1lh }`（全站 23 次）<br>`.Highlight hgroup p { 0.66lh }` | 行高 | 🔴 **跟著變寬** |
| **em** | `p { margin-block: 0 0.5em }`（基底）<br>`.PluginCard h3 { 0.4em }` | 字級 | 不動 |
| **rem** | 卡片 padding、格線 gap、容器 gutter | 版面網格 | 不動 |

**實測**：首頁 20 個段落 —— lh 層 13 個（倍數 0.66 與 1.00）、
em 層 7 個（倍數 0.5）、**兩者都不是的 0 個**。

🔴 **rem 那一層不該被「統一」成 lh** —— 那會讓按鈕的 padding 隨行高跳動。

---

## 最反直覺的一處：負的外距（主張⑤）

原站唯一用到 `cap` 單位的地方：

```css
.Footer glyphs-giant-hover-title {
  margin-block-end: calc(0.5cap + 0.0333em - 0.5lh);
}
```

實測 font-size 479.92 / `1cap` 333.531 ⇒ **−57.213px**。

**它把外距往回收，不是往外推。**
`trim-both` 砍掉 descender 的空間後，大字的視覺重心比盒底高一截 ——
那一截正是 `0.5cap` 與 `0.5lh` 的差。

🔴 **這個補償量只能算不能挑。** 換字型就是另一個數字，寫死的 px 一定錯。

---

## 🔴 我在這一份踩的坑（當場修正，寫在這裡防下一次）

### 主張④改寫兩次，全程沒有降門檻

| 版本 | 斷言 | 結果 | 真因 |
|---|---|---|---|
| v1 | `mb == 1lh` | **2/27 ❌** | `1lh` 在 CSS 裡出現 23 次是**最常見**的那個，我拿它做了全稱推論（G-7 下半段同型）。實際還有 0.33/0.5/0.66/0.75/1.125/1.33/1.75 |
| v2 | 落在 lh 倍數 **或 `--space-*` rem 階** | **19/20 ❌** | 那 7 個是 **em 層**，我誤判成 `--space-0-5` |
| v3 | 落在 lh 倍數 **或 em 倍數**，且**兩層都非空** | **✅** | — |

🔴 **v2 的誤判特別值得記**：原站 root font-size 正好 20px，
而那些元素的字級**也是** 20px ⇒ `0.5em` 與 `0.5rem` 都解成 **10px**。
**數字對上不等於來源對上** —— 要去 CSS 裡 `grep 'margin-block.*0.5em'`
找到真正的宣告才分得出來。

🔴 **全程沒有把門檻從 0.8 降到 0.6 讓它變綠。**
那是改尺遷就資料，會把「這個站刻意分兩層」這個結構事實蓋掉。
最終版的鑑別力反而更高：若原站其實只有一層，這條會因為另一組為空而紅 ——
負向控制的植入④（清空 `EM_MULT`）就是這樣證明的。

### 腳本自己的坑：bash 把全形逗號吃進變數名

`_ct-negctl` 第一版寫 `echo "→ $score，變紅的是 $red（…）"`，
bash 把全形逗號當成變數名的一部分 ⇒ `set -u` 下噴
`score，: unbound variable`，**腳本跑到一半就死，
而前面已經印出的 ✅ 看起來像一切正常。**
🔴 中文訊息裡的每個變數都要寫成 `${score}`。

---

## 驗證

| 腳本 | 內容 |
|---|---|
| `node scripts/_ct-claims-2026-10-04.mjs` | **6/6** 主張成立（開真瀏覽器量 computed，強制 locale 與 color-scheme） |
| `bash scripts/_ct-negctl-2026-10-04.sh` | **7/7** 負向控制（6 個植入**各自只掉在預期那一條**，還原後回到 6/6） |
| `node scripts/_ct-hygiene-2026-10-04.mjs` | 擷取衛生：遮罩 0 / top layer 0 / iframe 0 / body overflow visible |
| `node scripts/_ct-mb-why-2026-10-04.mjs` | 主張④的分組證據（按比值分組並印出 DOM 路徑） |
| `bash scripts/_gap-metric-2026-10-04.sh` | 真空缺：56 bundle 的 `text-box*` / `cap` / `font-size-adjust` / `margin-trim` 全為 0 |
| `bash scripts/_gap-2026-10-04.sh` | 六個舊維度驗真（G-20 第四次確認同形假陽性）＋ 23 個新維度 |
| `node scripts/_cand-metric-2026-10-04.mjs` | 候選站實測（62 站，四批） |
| `node scripts/_cand-uagen-2026-10-04.mjs` | `ua-generated-ui` 第 2 份的 28 站實測（判定湊不出誠實的第 2 份） |

### 🔴 擷取衛生是「探測」不是「目視」

G-7 的交付前檢查第 3 條要求**打開 `viewport.png` 用眼睛看**。
本次是 cron 執行、我沒有視覺能力，所以改用 DOM 探測取代：
`fixed`/`sticky` 且佔視窗 >25%、`z-index >= 1000` 的絕對定位、
`dialog[open]`、`:popover-open`、可見 `iframe`、`body` 捲動鎖，
並捲到底再回頂以觸發 lazy 與 cookie banner。

依 G-7 下半段「**推論就寫推論，量到的才寫實測**」——
這一項是探測結果，不是目視結果。

---

## ⚠️ 不是原站實測值的四件事（驗證腳本不對它們做任何主張）

| # | 項目 | 原站狀況 | 本份為什麼加 |
|---|---|---|---|
| ① | 整組表單控制項 | 首頁只有搜尋框 | bundle 使用者一定需要；依「留白由字型算出」的立場延伸 |
| ② | `.ct-btn:disabled` | `.Button` 沒有 disabled 規則 | 同上；`forced-colors` 下用 `GrayText` 是從 nhs-forced／contrast-yield 學的 |
| ③ | `font-size-adjust: ex-height from-font` | 原站有 `font-size-adjust` 但只用 fallback 變數 | 讓瀏覽器**依兩支字型的 ex 高度比**自動調整，而不是我挑一個係數 |
| ④ | `.ct-ruler` / `.ct-trim-demo` | 原站沒有 | 🔴 **G-6 同型**：本份識別度在一般瀏覽下完全看不見，必須主動做一個「看得到」的元件 |

🔴 **④ 是這份 bundle 的交付風險所在。**
`text-box-trim` 在單獨一段文字上看不出來 —— 截圖比對、目視瀏覽、
`check-bundles` 全部抓不到。`.ct-trim-demo` 的做法是把兩個
`font-size` 與 `line-height` **完全相同、只差 `text-box-trim`** 的文字盒
塗上底色並排 —— 高度差就是 half-leading。

---

## ⚠️ 三處刻意偏離原站

| 項目 | 原站 | 本份 | 理由 |
|---|---|---|---|
| `html { font-size }` | `20px` | **不設** | 照抄會讓使用者搬 token 時所有 `rem` 憑空放大 1.25 倍，並覆蓋瀏覽器字級偏好 |
| 色彩語意層 | `@media (prefers-color-scheme: dark)` 重新指派 `--_tone-*` | `light-dark()` | 兩個值同時存在，看 CSS 就知道兩個主題各是什麼。🔴 **原站 `light-dark()` 用 0 次** —— 實測的是「兩輪 computed 有 7 個欄位變了」，不是「原站用 light-dark()」 |
| 焦點環 offset | `0.25rem` | `0.25ex` | 讓它跟著字型走 |

---

## ⚠️ extract 的四個誤導，逐一查證後的結論

| extract 報什麼 | 查證結果 |
|---|---|
| `primaryStack` = `"Symbol Helper", "ABC Arizona Serif", serif` | **Symbol Helper 的 `unicode-range` 只有 U+2318 U+2325 U+21E7**（⌘⌥⇧）—— 它不是正文字型。本份把它從堆疊拿掉，留著會誤導 |
| h1 與 h2 同為 80px / 92px | **不是抓錯** —— 這個站靠位置與上下留白區分層級。忠實保留（同 nhs-forced 的 h2/h3 皆 22px） |
| 間距基數 4、信心 0.64、「尺標可能不規則」 | **警告對、原因錯**：那組 steps 混了三種來源（lh 倍數算出的 19.8/22.77、em 倍數算出的 10/12、`--space-*` 的 20/40/60/80）。本份只把 `--space-*` 收進 YAML，另兩層寫在 tokens |
| 「使用 inset 陰影做內凹/立體邊框」 | `--_image-shadow-color` / `--_overflow-shadow-color` 是**捲動容器邊緣的漸層遮罩色**，不是元件陰影。卡片實測 `boxShadow` 全部 `none` —— 本份不提供元件陰影 token，也不補 |

另外兩個樣本層的注意事項：

- ⚠️ **按鈕 5 顆樣本裡 3 顆是 `.Button--square`**（圖示鈕，padding 實測 3.5px 四邊均等）
  → 本份的文字按鈕**不照抄 3.5px**，改以 secondary 實測的 18px 為基準（G-7）
- ⚠️ **卡片 10 個裡 7 個是 `.Testimonials-face`**（頭像圖），真卡片只有 3 個
  → 剛好踩在 G-7「卡片 <3 要停下來查」的邊界。衛生檢查確認強制 en-US 後
  `.Testimonial` 有 24 個、`.Highlight-*` 有 66 個 ——
  **樣本偏少是 headless 取到 zh-Hans 本地化版內容較短，不是抽取器壞掉**

---

## 🔴 字型零載入：兩層理由

**表層（授權）**：ABC Arizona Serif 是 ABC Dinamo 的零售字型、Accia 是商用零售。
本 repo 有版控會推上 GitHub，內嵌等於再散布。
（IBM Plex Mono 雖是 OFL-1.1 可內嵌，但整組不載以保持一致。）

**深層（主張本身）**：
如果把原站字型打包進來，`1cap` 與 `1lh` 會固定成 ABC Arizona 的數字 ——
**那就變成「我抄了一組數字」，而那恰好是這份 bundle 在反對的事。**

不載字型時，`1cap` 由使用者機器上實際命中的系統 serif 決定，
而版面**照樣對齊** —— 那才是這個機制真正要證明的事。

⚠️ 堆疊完整保留 `"ABC Arizona Serif", "Accia", …, serif`。
拿掉會讓有授權的環境也用不到（**改掉原站資料，G-14 同型**）。
⚠️ 原站 CSS 的 `../../fonts/*.woff2` 實測全部 404（建置後檔名帶 hash），
所以就算要內嵌也抓不到 —— **但這不是本份的理由**。

---

## ⚠️ capture 抓到的是哪一套

| | 抓到什麼 | 為什麼 |
|---|---|---|
| 主題 | **dark**（bodyBg `#000000`） | headless Chrome 的系統偏好 |
| 語言 | **zh-Hans** | headless 的 `Accept-Language` |

兩者**都不是我挑的，也不是原站預設**。
YAML token 用 dark 的解析值以對得上 `computed.json`，
而主張實測一律強制 `locale=en-US`（理由見上面主張③那一節）。

---

## 選站：為什麼是這個站

`status.mjs --quota` 顯示 25 類中三格缺 1，**三格都不是「還沒找」**：

| 缺口 | 既有判定 |
|---|---|
| `anchored-overlay (1/2)` | 09-23 實測 44 站，G-124 判定找不到誠實的第 2 份，已**六度維持** |
| `form-stateful (1/2)` | 09-28 實測 8 個 classless 框架，picocss 用作者手設 `aria-invalid` ＝把 class 換成屬性，**定義明文排除**（BACKLOG 有條目） |
| `vertical-writing (1/2)` | 09-28 實測 30 個日文站，只有 iwanami 真的渲染直排（已收） |

而 `ua-generated-ui` 這格 10-02 只取了第 1 名，所以**本次先掃它**：

`node scripts/_cand-uagen-2026-10-04.mjs` 掃 **28 站**，
最高的 `matthiasott.com` 只命中 **3/6** 機制，
而那 3 格全是 `light-dark` 與 `anchor` ——
**已分別被 `preference-adaptive` 與 `anchored-overlay` 佔掉**。
核心的①控件由溢出生成／③`:target-current`／⑤`scroll-state` **三個全為 0**。

🔴 **湊不出誠實的第 2 份**，依 G-19/G-25 改問缺席維度。

### 缺席維度：真空缺

`bash scripts/_gap-metric-2026-10-04.sh` —— **56 個 bundle**：

| 維度 | bundle | capture（排除 `unset` 後） |
|---|---|---|
| `text-box-trim` | **0** | 1（piccalilli） |
| `text-box` 簡寫 | **0** | 29（set-studio 11 / piccalilli 8 / nerdy-dev 4 / linear 3） |
| `cap` 單位 | **0** | 14 |
| `font-size-adjust` | **0** | 59 |
| `margin-trim` | **0** | 11 |
| `font-palette` | **0** | 2 |
| **對照組** `line-height` | **504** | 10,176 |
| **對照組** `rem` | **1,329** | 39,470 |

對照組證明尺沒壞。

🔴 **G-20 第四次確認同一個形狀**（`_gap-2026-10-04.sh` 逐一印出命中處的實際值）：
`shape-outside` 的 41 處裡 35 處是 `unset`/`initial`/`inherit`、
`background-blend-mode` 45 處裡 35 處同樣、
`reading-flow`/`reading-order` 的 70 處**全部**是 `all: unset` 的展開。
**那些都不是真的有人在用。**

### 候選站：62 站，只有 5 站核心非零

`node scripts/_cand-metric-2026-10-04.mjs` 分四批
（字體公司／設計系統／CSS 作者站／字型工具）：

| 站 | `text-box` | 判定 |
|---|---|---|
| `glyphsapp.com` | 2（寫在 `*` 上） | ✅ **選它** —— 同時用 cap/ex/ch/lh 四種度量單位，且是唯一把 `cap` 寫進 `calc` 做補償的站；217KB 全第一方 |
| `matuzo.at` | 4 | ❌ 只在 `header nav li` 一個選擇器上 |
| `zachleat.com` | 4 | ❌ **網域已有否決記錄**（`systems/webawesome/DESIGN.md` 的 `@layer` 那批） |
| `set.studio` | 11（最多） | ❌ **已是既有 capture 網域**（收在 `fluid-intrinsic`） |
| `piccalil.li` | 3 | ❌ 同上 |
| `bell.bz` | 2 | ❌ 核心較弱，且 `text-box` 只在 `.navigation a` 與 `kbd` |

🔴 **G-143 的教訓是判準在網域不在 slug** ——
換個 slug 重抓同一個網域，四道關卡會全部靜默放行。

**G-143 已查**：`python3 scripts/check_prior_verdict.py https://api.example.com/`
無既有記錄、全 repo `grep -ri 'glyphsapp\|glyphs.app'` **零命中**。

---

## ⚠️ 與既有 bundle 的分界

| 既有 | 它的主題 | 差在哪 |
|---|---|---|
| `typeset-flow` / `latex-manuscript` | 分頁媒體與基線網格（`@page` / `counter` / `break-*`） | 那是**把文字放進固定的格子** |
| `fluid-intrinsic`（utopia / piccalilli / set-studio） | 水平方向的流體縮放（`clamp` + `@container`） | **水平**，而本份是垂直 |
| `optical-index` / `variable-type` | 字型軸與視覺校正 | 調的是**字形**，不是字形之外的留白 |

本份講的是**垂直留白的來源** —— 既不是格子也不是流體，
是「**問字型要數字**」。

---

## 特徵 CSS

這一段是識別度所在。**每一條都在回答同一個問題：
這個留白是從什麼算出來的？**

🔴 三層分工（違反它就不是這份 bundle 了）：

| 層 | 單位 | 用在哪 |
|---|---|---|
| 文字之間 | `lh` / `em` | 段距、標題到正文、列高、列表縮排 |
| 字型度量 | `cap` / `ex` / `ch` | 補償量、焦點環 offset、行寬、輸入框寬 |
| 版面網格 | `rem` | 元件 padding、格線 gap、容器 gutter |

```css
:root {
  /* 🔴 全站砍 half-leading —— 原站寫在 * 上，不是元件的修飾 */
  --ct-trim-edge: cap alphabetic;

  /* lh 倍數階（原站宣告過的，不是我挑的）*/
  --ct-flow-tight: 0.33lh;
  --ct-flow-prose: 0.66lh;   /* 原站 .Highlight hgroup p */
  --ct-flow-base: 1lh;       /* 原站 .Article-main p，全站 23 次 */
  --ct-flow-section: 1.75lh;
  --ct-gap-em: 0.5em;        /* 原站基底 p 規則 */

  /* 🔴 cap 補償：trim 之後大字的視覺重心比盒底高一截，把它扣掉。
     實測 font-size 479.92 / 1cap 333.531 ⇒ -57.213px（負值）。
     只能算不能挑 —— 換字型就是另一個數字。 */
  --ct-cap-correction: calc(0.5cap + 0.0333em - 0.5lh);

  /* 玻璃層（原站 glyphs-header 的實測值）*/
  --ct-glass-blur: 8px;
  --ct-glass-saturation: 180%;
  --ct-glass-highlight: rgba(255, 255, 255, 0.4);
  --ct-glass-inner-glow: rgba(255, 255, 255, 0.15);
  --ct-glass-border: rgba(255, 255, 255, 0.5);

  --ct-dur: 0.35s;           /* 原站 --nav-underline-duration */
  --ct-ease: cubic-bezier(0.2, 0, 0.1, 1);
}

/* ══ ① 全站砍 half-leading（本份的前提）══════════════════════ */
*, *::before, *::after { box-sizing: border-box; }

@supports (text-box-trim: trim-both) {
  *, *::before, *::after {
    text-box-trim: trim-both;
    text-box-edge: var(--ct-trim-edge);
  }
}

/* 退路：不支援時把大標行高收緊，讓它別比 trim 版鬆太多。
   🔴 這不能取代 trim —— 行高 1 會切 descender，trim 只拿掉空白。
   所以只套大標，不套正文。 */
@supports not (text-box-trim: trim-both) {
  h1, h2 { line-height: 1; }
}

/* ══ ② 玻璃黏頭：原站唯一的 box-shadow，而且是 inset ════════
   實測 glyphs-header：
     · box-shadow: inset 0 2px 0 0 var(--glass-highlight),
                   inset 0 0 20px 0 var(--glass-inner-glow);
     · backdrop-filter: blur(8px) saturate(180%);
     · border-block-end: .5px solid var(--glass-border);

   🔴 inset 的第一條是「上緣一道 2px 的亮線」—— 那不是陰影，
      是模擬玻璃邊緣的反光。用 inset 而非 border 的理由：
      border 會參與版面計算（撐高 2px），inset 陰影不會。
   ⚠ 原站用 `hsl(from var(--page-surface) h s l / 0.4)`（相對色語法）；
      本份改寫成具體的 rgba，因為相對色在 token 層會讓
      「這個值是什麼顏色」無法靜態讀出。 */
.panel, [data-comp="panel"] {
  position: sticky;
  inset-block-start: -1px;
  z-index: 100;
  /* 🔴 padding-block 用 rem（元件層），不用 lh */
  padding-block: 0.5rem;
  background-color: color-mix(in srgb, var(--ct-page) 50%, transparent);
  backdrop-filter: blur(var(--ct-glass-blur)) saturate(var(--ct-glass-saturation));
  border-block-end: 0.5px solid var(--ct-glass-border);
  box-shadow:
    inset 0 2px 0 0 var(--ct-glass-highlight),
    inset 0 0 20px 0 var(--ct-glass-inner-glow);
  transition: padding-block var(--ct-dur) var(--ct-ease);
}

/* ══ ③ 按鈕：垂直內距 = 網格的半個 rem + 四分之一行 ══════════
   原站 .Apps-links a 的手法：
     · padding-block-start: calc(var(--space-1) - .25lh);
     · padding-block-end: 0.25lh;

   🔴 為什麼不是「上下都給 0.5rem」：
      trim 之後文字上緣已經貼齊了，給滿一個 rem 會上鬆下緊。
      那個 `- .25lh` 就是在補這件事。
   ⚠ 原站 5 顆按鈕樣本裡 3 顆是 .Button--square（圖示鈕，3.5px 均等），
      所以文字按鈕不照抄 3.5px，以 secondary 實測的 18px 為基準（G-7）。 */
.btn, [data-comp="button"],
.gds-button, [data-comp="button-primary"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5ch;                                      /* ch：跟字寬走 */
  padding-block: calc(0.5rem + 0.25lh);
  padding-inline: 1rem;
  border: 2px solid transparent;                   /* 元件邊框 */
  border-radius: 5px;
  line-height: 1;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
  background: var(--ct-page);
  color: var(--ct-ink);
  transition: background var(--ct-dur) var(--ct-ease),
              color var(--ct-dur) var(--ct-ease);
}

.gds-button, [data-comp="button-primary"] {
  background: #9AFF00;
  color: #1E3219;
  border-color: #9AFF00;
}

/* 🔴 hover 把前後景互換，不是把底色調暗
   —— 原站 --button-hover-color / --button-hover-background 就是互換的。 */
.btn:hover, [data-comp="button"]:hover,
.gds-button:hover, [data-comp="button-primary"]:hover {
  background: #1E3219;
  color: #9AFF00;
  border-color: #1E3219;
}

/* 🔴 焦點環用 outline 不用 box-shadow
   （box-shadow 在 forced-colors: active 下會被整個移除）。
   ⚠ offset 用 ex 而非 rem —— 本份的偏離，讓它跟著字型走。 */
.btn:focus-visible, [data-comp="button"]:focus-visible,
.gds-button:focus-visible, [data-comp="button-primary"]:focus-visible,
.input:focus-visible, [data-comp="input"]:focus-visible,
.link:focus-visible, [data-comp="link"]:focus-visible {
  outline: 2px solid currentColor;
  outline-offset: 0.25ex;
}

/* ══ ④ 卡片：padding 用 rem，內文節奏用 lh ═══════════════════
   🔴 兩種單位同時出現在一個元件上是刻意的：
      外框是版面的事（rem），內文是文字節奏的事（lh）。
      統一成一種會讓其中一邊錯。
   ⚠ 卡片實測 boxShadow 全部 none —— 用邊框與底色分層，不補陰影。 */
.card, [data-comp="card"] {
  display: flex;
  flex-direction: column;
  padding: 1.5rem;                                 /* rem：元件層 */
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);              /* 元件邊框 */
  border-radius: 10px;
}

.card > * + *, [data-comp="card"] > * + * {
  margin-block-start: var(--ct-flow-prose);        /* lh：文字層 */
}

/* 原站 .Testimonial--regular：只圓上緣（形狀語言，不是「圓角多大」）*/
.card--top-rounded { border-radius: 10px 10px 0 0; }

/* ══ ⑤ 圖說：距離用 lh 的分數 ════════════════════════════════ */
.figure, [data-comp="figure"] {
  margin-block: var(--ct-flow-section);
  padding: 0.5rem;
  background: var(--ct-surface-sink);
  border: 1px solid var(--ct-border);
  border-radius: 10px;
}

.figure > figcaption, [data-comp="figure"] figcaption {
  margin-block-start: var(--ct-flow-tight);
  font-size: 0.8rem;
  color: var(--ct-muted);
}

/* ══ ⑥ 輸入框：寬度用 ch —— 「預期輸入幾個字」而非「幾像素」═══ */
.input, [data-comp="input"] {
  padding-block: calc(0.5rem + 0.25lh);
  padding-inline: 0.5rem;
  inline-size: 100%;
  max-inline-size: 34ch;                           /* ch：跟字寬走 */
  background: var(--ct-surface-lift);
  color: var(--ct-ink);
  border: 1px solid var(--ct-border);              /* 元件邊框 */
  border-radius: 5px;
  font: inherit;
}

/* ══ ⑦ 對話框 ═══════════════════════════════════════════════ */
.dialogue, [data-comp="dialogue"] {
  padding: 1.5rem;
  background: var(--ct-surface);
  border: 1px solid var(--ct-border);
  border-radius: 10px;
  box-shadow:
    inset 0 2px 0 0 var(--ct-glass-highlight),
    inset 0 0 20px 0 var(--ct-glass-inner-glow);
}

.dialogue > * + *, [data-comp="dialogue"] > * + * {
  margin-block-start: var(--ct-flow-base);
}

/* ══ ⑧ 連結：底線粗細與距離都用 em ══════════════════════════
   🔴 粗細用 em 配 max(…, 1px) 保底（原站的寫法）：
      純 em 在小字下會算出不到 1px，某些引擎四捨五入成 0 ⇒ 底線消失。
   ⚠ --underline-offset-scale 在原站的 zh-Hans 下是 2
      （中文的底線要離得更遠）—— 這一條本份保留。 */
.link, [data-comp="link"] {
  color: var(--ct-link);
  text-decoration-line: underline;
  text-decoration-color: currentColor;
  text-decoration-thickness: max(0.05em, 1px);
  text-underline-offset: calc(0.15em * var(--ct-underline-offset-scale, 1));
  transition: text-decoration-color var(--ct-dur) var(--ct-ease);
}

.link:hover, [data-comp="link"]:hover {
  text-decoration-thickness: max(0.08em, 2px);
}

/* ══ ⑨ 語系係數：原站真的有這一段 ═══════════════════════════
   實測切 locale 後 1lh 25 → 28.75，而 1cap 不變。
   🔴 這是整份 bundle 最重要的一條證據：
      lh 層的外距會跟著變，em 層的不會。 */
:root:lang(zh-Hans), :root:lang(zh-Hant),
:root:lang(ja), :root:lang(ko),
html[lang="zh-hans"] {
  --ct-leading-scale: 1.15;
  --ct-underline-offset-scale: 2;
}

/* ══ ⑩ prefers-reduced-motion ═══════════════════════════════ */
@media (prefers-reduced-motion: reduce) {
  :root { --ct-dur: 0.01ms; }
}

/* ══ 🔴 forced-colors：停用態改靠 GrayText ═════════════════════
   ⚠ 這一段**原站沒有**，是從 nhs-forced／contrast-yield 兩份學的。
      GrayText 是系統色盤唯一保證「弱但看得到」的值。 */
@media (forced-colors: active) {
  .btn:disabled, [data-comp="button"]:disabled {
    color: GrayText;
    border-color: GrayText;
  }
}
```

### 🔴 不要做的事

```css
/* ❌ 把三層統一成一種單位 */
.card { padding: 1lh; }        /* 按鈕與卡片的內距會隨行高跳動 */
.ct-flow > * + * { margin-block-start: 1rem; }  /* 段距不再跟著語系係數走 */

/* ❌ 把 cap 補償寫成固定 px */
.ct-display { margin-block-end: -57px; }
/* 那個數字只在 ABC Arizona Serif、font-size 479.92px 下是對的 */

/* ❌ 用 line-height: 1 取代 text-box-trim */
h1 { line-height: 1; }
/* 那會切掉 descender（g / y / p 的尾巴），trim 只拿掉空白不動字形 */

/* ❌ 照抄原站的 html { font-size: 20px } */
/* 會讓使用者搬 token 時所有 rem 憑空放大 1.25 倍，
   並覆蓋瀏覽器的字級偏好 */

/* ❌ 補一組元件陰影「讓它看起來現代」 */
.card { box-shadow: 0 2px 8px rgba(0,0,0,.1); }
/* 卡片實測 boxShadow 全部 none —— 這個站用邊框與底色分層。
   原站唯一的 box-shadow 是玻璃黏頭的兩道 inset，語意完全不同 */

/* ❌ 把 Symbol Helper 當正文字型留在堆疊首位 */
font-family: "Symbol Helper", "ABC Arizona Serif", serif;
/* 它的 unicode-range 只有 U+2318 U+2325 U+21E7（⌘⌥⇧），
   留著會讓使用者以為那是正文字型 */
```
