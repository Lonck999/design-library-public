#!/usr/bin/env node
/**
 * status.mjs — Library 狀態總覽 + 配額稽核（curator 的眼睛）
 *
 * 掃描實際檔案狀態（不信任 catalog 的旗標），回答：
 *   - 每份主題走到哪一步了？（captured → extracted → designed → verified）
 *   - 哪些風格分類還缺？
 *   - 有沒有可能重複的資產？
 *   - 有沒有過期的（超過 N 天沒重抓）？
 *
 * 用法：
 *   node status.mjs              總覽
 *   node status.mjs --quota      只看配額缺口
 *   node status.mjs --stale 180  列出超過 180 天沒更新的
 *   node status.mjs --json       機器可讀
 */

import { readFile, readdir, writeFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const SYSTEMS = path.join(ROOT, 'systems');
const CATALOG = path.join(ROOT, 'catalog', 'index.json');

/* 13 類風格配額，每類目標 2-3 個 */
const QUOTA = {
  'swiss-minimal':      { target: 2, desc: '網格嚴謹、無襯線、大留白' },
  'brutalism':          { target: 2, desc: '粗邊框、原始 HTML 感、高對比' },
  'editorial':          { target: 2, desc: '襯線標題、雜誌感、閱讀優先' },
  'terminal-mono':      { target: 2, desc: '全等寬、CLI 質感' },
  'retro-game':         { target: 2, desc: '像素字、硬邊、多階色' },
  'neumorphism':        { target: 2, desc: '柔和凸起、低對比陰影' },
  'glassmorphism':      { target: 2, desc: '模糊透明層' },
  'memphis-y2k':        { target: 2, desc: '撞色、幾何塗鴉、螢光' },
  'japanese-minimal':   { target: 2, desc: '細線、淡色、大量呼吸感' },
  'corporate-neutral':  { target: 2, desc: '藍灰、資訊密集、可信賴感' },
  'organic-handdrawn':  { target: 2, desc: '不規則邊、插畫、暖色' },
  'dark-tech':          { target: 2, desc: '霓虹光暈、漸層、發光邊' },
  /* 2026-09-05 新增：前 12 類滿額後補的「缺席設計語言」。
     ⚠ 這一類的判準不是「看起來像 Material」，而是
     **層級是否用「表面色調階 + 陰影階」兩個機制同時表達** ——
     只有陰影沒有色調梯的，不算這一類（那是一般卡片式設計）。 */
  'material-tonal':     { target: 2, desc: '色調層級、表面色階梯、形狀尺標、膠囊按鈕' },
  /* 2026-09-07 新增：13 類滿額後依 G-19 再問一次「缺席的設計語言」。
     ⚠ 判準不是「看起來像後台」，而是
     **間距是否由「語意角色」而非「尺寸名」決定，且密度可整批切換** ——
     只是版面緊湊、字級小的，不算這一類（那是一般緊湊排版）。
     量到的缺口：31 份既有 capture 的 table/tr/td 元素全部為 0，
     31 個 bundle 只有 3 個含表格樣式（各 2-3 條規則）。 */
  'data-dense':         { target: 2, desc: '表格優先、語意角色間距、密度可切換、邊框分層' },
  /* 2026-09-09 新增：14 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有沒有用 clamp」，而是
     **版型切換由「元件自身寬度」而非「視窗寬度」決定，且尺寸為連續流體值** ——
     只是加了幾個 clamp、版面仍靠 @media 切的，不算這一類。
     量到的缺口：30 個既有 bundle 的 @container / container-type /
     grid-template-areas 全部為 0，clamp() 只有 4 個 bundle 共 9 處，
     響應式清一色 @media width（每份 1-7 條）。 */
  'fluid-intrinsic':    { target: 2, desc: '容器查詢驅動版型、clamp 流體尺標、內在式格線、ch 行長' },
  /* 2026-09-12 新增：15 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有用 display:grid」（那全庫都有），而是
     **全站共用一組具名格線，元素靠「落在第幾條線／跨幾格」定位，
     且巢狀層用 subgrid 繼承母格線** —— 只是用 auto-fit / 一兩個
     repeat(3,1fr) 各自為政的，不算這一類（那是區塊各自排版）。
     量到的缺口（可重跑）：
       bundles 具名格線 grid-template-columns:[name] → 0 份
       bundles subgrid → 0 份　　grid-auto-rows → 0 份
       bundles 有任何 grid-column/row span 宣告 → 226 個 css 檔中僅 3 份，
         且其中 2 份寫在 tokens/spacing.css 不是版面檔。
     對照：captures 有 15 個原站的 styles.css 出現 subgrid —— 
     **站在用，庫沒收到**，這正是 G-19 說的「整個維度是空的」。 */
  'grid-composed':      { target: 2, desc: '全站單一具名格線、span/具名線落位、subgrid 巢狀對齊、欄寬由文件寬切分' },
  /* 2026-09-14 新增：16 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有沒有載入可變字型」（庫裡 11 份都有），而是
     **字體階層是否由「連續軸值」而非「離散字重名」表達，
     且軸值隨尺寸／角色／狀態連續變化** —— 只是 @font-face 寫了
     權重區間、實際全用 font-weight: 400/700 的，不算這一類
     （那是把可變字型當靜態字型用）。
     量到的缺口（可重跑）：
       bundles @font-face 權重區間 font-weight:N M → 11 份 / 664 條
       bundles 真的用 font-variation-settings     → 1 份 / 1 行
       bundles font-optical-sizing                → 2 份　opsz 軸值 → 0 處
       bundles 離散 font-weight 單值宣告          → 2,956 條
     對照：captures 有 31 個原站用 font-variation-settings 共 231 行 ——
     **站在用，庫沒收到**，這正是 G-19 說的「整個維度是空的」。 */
  'variable-type':      { target: 2, desc: '連續軸值取代離散字重、opsz 隨字級變、軸值參與狀態與動作、單檔多軸排版' },
  /* 2026-09-16 新增：17 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「捲動時會動的東西」（那全庫都有），而是
     **動畫進度是否綁定捲動位置 —— 往回捲會倒著播、停住會停在那一格** ——
     用 IntersectionObserver 觸發 CSS transition 的不算這一類
     （那是時間驅動，只是被捲動觸發）。
     量到的缺口（可重跑）：
       bundles animation-timeline → 0 份　　原站 captures → 7 份
       bundles animation-range    → 0 份　　原站 → 6 份
       bundles timeline-scope     → 0 份　　原站 → 14 份
       bundles scroll-snap        → 0 份　　原站 → 25 份
     對照：bundles 有 transition: 的 86 份、有 @keyframes 的 34 份 ——
     **全庫動態清一色由時間驅動**，沒有一份由捲動位置驅動。
     這是 G-19 說的「整個維度是空的」，且原站早就在用、庫沒收到。 */
  'scroll-linked':      { target: 2, desc: '動畫進度綁定捲動位置、range 尺標取代 duration、可倒帶、時間軸具名與作用域' },
  /* 2026-09-18 新增：18 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有沒有寫 @layer」（單寫一行不算），而是
     **覆蓋權是否由「具名層的先後順序」決定，而非靠選擇器特異性
     或 !important 相互壓制，且主題切換用 light-dark() / color-mix()
     從單一組來源色推導** —— 只是把整份 CSS 包進一個 @layer 的，
     不算這一類（那是加了個容器，層級關係仍由特異性決定）。
     量到的缺口（可重跑：scripts/_gap-2026-09-18.sh）：
       bundles 總數 41
       bundles @layer       → 0 份　　bundles light-dark() → 0 份
       bundles @property    → 1 份　　bundles :has()       → 1 份
       bundles oklch()      → 3 份
     對照：captures 有 13 個原站真的寫了 @layer 宣告 ——
     **站在用，庫沒收到**，這正是 G-19 說的「整個維度是空的」。
     且庫目前的替代手法是 class 排列組合變體 174 處（靠特異性硬壓）。
     ⚠ G-20 教訓：選站時 open-props.style 看起來最像，實測 @layer = 0
     （它用 light-dark 但沒有分層），必須 curl 原站 CSS 實測再選。 */
  'cascade-layered':    { target: 2, desc: '具名層決定覆蓋權、層序取代特異性競爭、light-dark() 單源推導雙主題、@property 定型自訂屬性' },
  /* 2026-09-20 新增：19 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有沒有用襯線字型」（editorial 那一類就是），而是
     **排版行為本身是否被 token 化 —— 數字型態、大寫型態、連字、
     斷字、縮排由變數整批控制，且版面由行長（ch）而非視窗寬決定** ——
     只是選了襯線字、加大行高的，不算這一類（那是 editorial）。
     量到的缺口（可重跑：scripts/_gap-2026-09-20.sh）：
       bundles 總數 43
       bundles font-variant       → 0 處　　原站 captures → 25 處
       bundles initial-letter     → 0 處　　原站 → 4 處
       bundles hanging-punctuation→ 0 處　　原站 → 2 處
       bundles column-count       → 0 處　　原站 → 47 處
       bundles hyphens            → 0 處　　原站 → 2 處
       bundles text-indent        → 1 處　　原站 → 210 處
       bundles font-feature-settings → 2 處　原站 → 189 處
       bundles float（正文繞流）  → 3 處　　原站 → 699 處
     對照：庫裡 43 份沒有一份把「排版行為」當成 token。
     這是 G-19 說的「整個維度是空的」，且原站早就在用、庫沒收到。
     🔴 G-20 教訓：量原站數字時必須排除 `all: unset` 展開的重設值 ——
     未排除時 view-transition-name/anchor-name 各「命中 16~17 站」，
     實際全部是 unset；且 developer.chrome.com 的 1209 處命中來自它
     連出去的 CSS 規格書原文（drafts.csswg.org），不是網站樣式。 */
  'typeset-flow':       { target: 2, desc: '排版行為 token 化（數字/大寫/連字/斷字型態）、行長 ch 驅動版面、float 側註正文繞流、首行縮排取代段距' },
  /* 2026-09-22 新增：20 類滿額後依 G-19/G-25 再問一次「缺席的設計語言」。
     ⚠ 判準不是「有沒有下拉選單」（那全庫都有），而是
     **浮層位置是否由「與錨點的關係」算出，且退路以有序清單宣告** ——
     用 position:absolute + z-index + JS 算座標的，不算這一類
     （那是自己算位置，只是結果看起來一樣）。
     量到的缺口（可重跑：scripts/_gap-2026-09-20.sh 的 A 段）：
       bundles 總數 45
       anchor-name     → 0 份　　position-anchor → 0 份
       position-area   → 0 份　　anchor()        → 0 份
       @position-try   → 0 份　　:popover-open   → 0 份
       @starting-style → 0 份
     庫目前的替代手法：position:absolute 58 處 / position:fixed 22 處 /
       z-index 64 處 —— 全部靠數字硬排。
     ⚠ G-20 教訓：captures 側「17 站有 anchor-name」**大部分是假陽性**
       （all: unset 展開成 anchor-name: unset），實際只有 3 站寫了具名錨。
       但 bundles 側的 0 是乾淨的 0，結論不變。
     🔴 G-27 教訓：選站必須驗「線上有沒有真的渲染」而不只是「CSS 裡有沒有」——
       primer.style 出貨 CSS 有完整階梯，但 5 個元件頁實測
       computed anchor-name producers = 0（見 scripts/_pr-find-anchor-page.mjs）。 */
  'anchored-overlay':   { target: 2, desc: '浮層位置由錨定關係算出、position-try 有序退路、top layer 取代 z-index、浮層尺寸具名尺標' },
  /* 2026-09-23 新增：21 類中僅 anchored-overlay 缺 1，但本日實測 44 站
     找不到誠實的第 2 份（可重跑：scripts/_cand-2026-09-23.sh 及三批延伸）——
     命中錨定軸的 4 站全部不可用：
       anchor-positioning.oddbird.net  polyfill 測試夾具（--my-anchor / fake.css /
                                       invalid-anchor.css），且 oddbird 已收錄
       nerdy.dev                       已收錄（scroll-linked）
       paste.twilio.design             🔴 302 到 github.com，CSS 全是
                                       github.githubassets Primer ＝ G-7 污染
       anchor-tool.com                 僅 6.5KB CSS（2026-09-22 已判定過）
     🔴 與其湊一份來源污染的第 2 份，不如誠實留缺口 —— 那正是
        carbon-enterprise 的形狀：數字全對，來源全錯。
     → 依 G-19/G-25 改問「下一個整個空掉的表達維度」。
     ⚠ 判準不是「有沒有立體感」（陰影全庫都有），而是
     **深度是否為一套座標系 —— 父層宣告 perspective 開視域，
     子層 transform-style: preserve-3d 繼承它，元素有真實 X/Y/Z 姿態** ——
     用 box-shadow + z-index 疊圖層的不算（那是平面疊起來），
     translate3d(0,0,0) 這類 GPU 加速 hack 也不算。
     量到的缺口（可重跑：scripts/_gap-2026-09-23.sh，46 bundle / 55 capture）：
       perspective        → 0 份　　原站 captures → 90 處（25 站）
       transform-style    → 0 份　　原站 → 54 處
       rotateX            → 0 份　　原站 → 63 處
       rotate3d           → 0 份　　原站 → 3 處
     bundles 側僅有的 translate3d 8 處 / rotateY 10 處逐一展開後
     **全是 GPU 加速寫法或 2D 平面旋轉**（cli-native / conference-vivid /
     doodle-frame / tty-code），沒有一份建立過 3D 座標系。
     🔴 G-20 教訓：rauno.me、spline.design、framer.com 是直覺上最「立體」
       的站，curl 實測 perspective 全 0；3dtransforms.desandro.com 數字最高
       但 0 個 CSS 變數、0 個 box-shadow，是教學 demo 不是設計系統。
     🔴 G-27 教訓：選定後仍用 scripts/_cb-3d-live.mjs 開真瀏覽器量 computed，
       確認第一方 3D **靜止時就在渲染**（/ 與 /daily 各 6 個 perspective 容器、
       1~2 個 matrix3d），而非只存在於 CSS 裡。 */
  'spatial-depth':      { target: 2, desc: '深度為座標系（父層 perspective ＋子層 preserve-3d）、傾角具名尺標、三階底色取代投影分層、真實翻面而非換圖' },
  /* 2026-09-25 新增：22 類中僅 anchored-overlay 缺 1，但那個缺口已於
     2026-09-23 實測 44 站後判定「找不到誠實的第 2 份」（G-124，見
     scripts/_gap-2026-09-23.sh 檔頭）——不推翻昨天的判斷，
     依 G-19/G-25 改問「下一個整個空掉的表達維度」。
     ⚠ 判準不是「有沒有換頁動畫」（用 JS 做淡入淡出的站很多），而是
     **位移是否由瀏覽器從「元素身分」推導出來 ——
     宣告 view-transition-name 配對、用 view-transition-class 分群，
     CSS 裡沒有任何一行在寫位移的起迄值** ——
     用 FLIP 函式庫或 JS 插值算位置的不算（那是自己算，不是推導），
     只做 opacity 淡入淡出的也不算（那沒有「同一個東西」的概念）。
     量到的缺口（可重跑：scripts/_gap-2026-09-23.sh，48 bundle / 58 capture）：
       view-transition-name   → 0 份　　原站 captures → 8 處
       @view-transition       → 0 份　　原站 → 0 處
       ::view-transition-*    → 0 份　　原站 → 8 處
       view-transition-class  → 0 份　　原站 → 0 處
     🔴 G-20 教訓：選站實測 24 站（scripts/_cand-2026-09-25.sh），
       直覺上最該有的 polaris.shopify / carbondesignsystem / css-tricks /
       smashingmagazine / astro.build / developer.chrome.com 全部是 0。
       命中的只有 3 站，而三層機制（開關＋具名＋群組）都齊的只有 1 站。
     🔴 G-121 教訓：選定後仍用 scripts/_vt-live.mjs 開真瀏覽器量 computed，
       確認具名元素在三個頁面上都非 none、偽元素真的建得出來，
       且轉場落在站自己的外殼（site-title / copy-split）而非示範內容（G-125）。
     🔴 主張驗證另見 scripts/_ts-vt-verify.mjs（8 項，含「兩頁幾何真的不同」——
       那一項專門抓「宣告都對但畫面上看不出來」的假成立）。 */
  'view-transitioned':  { target: 2, desc: '跨文件轉場由 @view-transition 開啟、元素以 view-transition-name 配對出跨頁身分、群組用 view-transition-class、時間長短對應位移距離而非重要性' },
  /* 2026-09-27 新增：23 類中仍只有 anchored-overlay 缺 1，而那個缺口已於
     2026-09-23 實測 44 站判定「找不到誠實的第 2 份」（G-124）、09-25 重新
     檢視維持結論 —— 連續第三次不推翻，依 G-19/G-25 改問缺席維度。
     ⚠ 判準不是「表單有沒有樣式」（45 份 bundle 每一份都有 input 的樣式，
     那是 reset），而是 **元件的狀態是誰決定的**：
       ✅ 算：狀態來自瀏覽器的驗證／互動偽類（:user-invalid / :user-valid /
          :placeholder-shown / :indeterminate / :read-only），
          父層用 :has() 讀子元素的狀態來換自己的樣子，
          原生元件（meter / progress / range / file）用自己的偽元素上色
       ❌ 不算：用 JS 加 .error / .is-valid class 再套色
          （那是把狀態搬到 class 上，CSS 只是被動接收）
     量到的缺口（可重跑：bash scripts/_gap3-2026-09-27.sh，48 bundle / 59 capture）：
       :user-valid            → 0 份　　原站 → 0 處（整個生態都罕用）
       :placeholder-shown     → 0 份　　原站 → 83 處
       :read-only             → 0 份　　原站 → 11 處
       [aria-invalid]         → 0 份　　原站 → 84 處
       ::file-selector-button → 0 份　　原站 → 87 處
       progress / meter       → 0 份　　原站 → 18 處
       :user-invalid          → 3 次（僅 layer-cascade 附帶）原站 → 16 處
     🔴 G-20 教訓：選站實測 10 站（scripts/_cand-form-2026-09-27.mjs），
       直覺上最該有的 designsystem.digital.gov / spectrum.adobe.com /
       atlassian.design / open-ui.org 的 :user-invalid 全部是 0
       （它們用 JS 控 class，正是本分類要排除的做法）。 */
  'form-stateful':      { target: 2, desc: '狀態由瀏覽器的驗證／互動偽類決定而非 JS class、父層用 :has() 讀子元素狀態、原生元件以自身偽元素上色、語意角色各有一個色而非同一色的深淺' },
  /* 2026-09-28 新增：24 類中有兩格缺 1，但兩格都不是「還沒找」——
       anchored-overlay  09-23 實測 44 站判定找不到誠實的第 2 份（G-124），
                         09-25、09-27 兩度維持 → 本次第四次維持，不推翻
       form-stateful     本次實測 8 個 classless CSS 框架
                         （scripts/_cand-form-2026-09-27.mjs：simplecss /
                         picocss / watercss / missing.style / newcss /
                         open-props 等）—— 最接近的 picocss 的
                         :user-invalid 與 :user-valid 仍是 0，它用作者手設的
                         aria-invalid 屬性（53 處）控狀態，
                         🔴 那等於把 class 換成屬性，正是本分類定義明文排除的做法。
                         → 記入 BACKLOG，不硬湊。
     依 G-19/G-25 改問缺席維度。
     ⚠ 判準不是「有沒有轉 90 度的裝飾標題」（那是視覺效果），而是
     **直排是否為一套座標系** —— writing-mode 改變後「行」與「段落」
     的推進方向都換軸，所以版面規則必須用 logical 屬性寫；
     並且具備直排專屬的排版語言：縦中横（text-combine-upright）、
     傍点（text-emphasis，日文沒有斜體傳統）、ルビ（ruby-position 在兩種
     書寫方向各自正確）、JIS 禁則（line-break: strict）。
     只把標題轉 90 度、內文仍照橫排規則寫的不算。
     量到的缺口（可重跑：bash scripts/_gap-2026-09-28.sh，46 bundle / 59 capture）：
       text-orientation        → 0 份　　原站 captures → 0 處
       text-combine-upright    → 0 份　　原站 → 0 處
       ruby-position/align     → 0 份　　原站 → 0 處
       text-emphasis*          → 0 份　　原站 → 0 處
     🔴 G-20 教訓（本次最關鍵）：capture 側原本顯示 text-orientation 71 /
       text-combine-upright 35 / ruby 105 / text-emphasis 70，
       逐一展開後**全部是 all: unset 的展開**（比例固定在
       1:1:0.5:1.5:1 就是重置樣式的指紋）。所以
       scripts/_cand-vertical-2026-09-28.mjs 的計數只算有真正值的宣告，
       排除 unset / initial / revert / inherit。
     🔴 G-27 教訓：實測 30 個日文站，writing-mode 真值最高的三站再開真
       瀏覽器量 computed（scripts/_vw-live-2026-09-28.mjs）——
       kotoba.ninjal 0 個、kakuyomu 0 個（CSS 寫了但首頁沒渲染）、
       novelup 內頁 CloudFront 403，只有 iwanami 實際渲染 6 個直排文字元素
       且 box 全為窄高。直覺上最該有的日本出版社官網幾乎全是 0 ——
       直排只出現在閱讀器內頁，而那些多半擋抓取。
     🔴 2026-11-01 更正：上面「30 站只有 iwanami」是**儀器盲區**（G-200）——
       那支候選器是 fetch 版，只讀 <link>；bunshun 的直排規則在兩層 @import 裡，
       被判 0。真瀏覽器量到 21 個直排元素（含本文段落）→ 收為第 2 份 genko-cell。
       下面 291／335／625 行那幾段是當時的歷史紀錄，不是現況。
     🔴 主張驗證另見 scripts/_tc-vertical-verify.mjs（32 項，判準是
       「computed 真的換了座標系 **且幾何真的反過來**」而非「CSS 裡有
       writing-mode」）與 scripts/_tc-negative-control.sh（7 個植入）。
       軸向映射是實測的：vertical-rl 下 padding-inline-start 才算繪成
       padding-top，padding-block-start 算繪成 padding-right。 */
  'vertical-writing':   { target: 2, desc: '直排為一套座標系（logical 屬性強制）、縦中横合成半角數字、傍点取代斜體、ルビ在兩種書寫方向各自正確、JIS 禁則與字距撐開方塊字' },
  /* 2026-09-29 新增：25 類中有三格缺 1，三格都不是「還沒找」——
       anchored-overlay  09-23 實測 44 站判定找不到誠實的第 2 份（G-124），
                         09-25 / 09-27 / 09-28 三度維持 → 本次第五次維持
       form-stateful     09-28 實測 8 個 classless 框架，picocss 用作者手設的
                         aria-invalid 控狀態＝把 class 換成屬性，定義明文排除
       vertical-writing  09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
     依 G-19/G-25 改問缺席維度。
     ⚠ 判準不是「有沒有做無障礙」（prefers-reduced-motion 全庫 121 處人人都有），
     而是 **顏色的決定權有沒有交出去** ——
       ✅ 算：forced-colors: active 下把 token 指向系統色關鍵字，
          並把原本靠顏色區分的語意搬到形狀／粗細／位置／文字上；
          焦點環用 outline 不用 box-shadow（後者在該模式下被整個移除）；
          prefers-contrast 各有一套 token
       ❌ 不算：只加深顏色、只做 prefers-reduced-motion、
          用 JS 設行內顏色（那不會被 forced-colors 接管，是最常見的破洞）
     量到的缺口（可重跑：bash scripts/_gap-2026-09-29.sh 與 _gap2-2026-09-29.sh，
     46 bundle / 59 capture）：
       prefers-contrast       → 0 份　　原站 captures → 84 處
       prefers-reduced-data   → 0 份　　原站 → 26 處
       forced-colors          → 2 份（皆為我自己附帶補的）原站 → 178 處
       系統色關鍵字            → 4 份　　原站 → 36 處
       對照組 prefers-reduced-motion → 121 份（證明尺沒壞，缺的是顏色那一步）
     🔴 第一批五軸全部不是真空缺：shape-outside 的 capture 40 處裡 35 處是
       all: unset 的展開（G-20 同型），::scroll-marker 的 5 處全是 nerdy.dev
       文件裡的 <code> 文字而非樣式。
     🔴 G-20 教訓：選站實測 30 站（scripts/_cand-pref-scan-2026-09-29.mjs），
       直覺上最該有的無障礙專家部落格（sarasoueidan / a11yproject /
       scottohara / matuzo / ericwbailey / deque）forced-colors 全部是 0 ——
       他們寫文章講這件事但自己的站沒實作。實作集中在政府與企業設計系統，
       因為那是法規要求（Section 508 / EN 301 549）不是自發選擇。
     🔴 G-27 教訓：選定後用 scripts/_cy-live-2026-09-29.mjs 開真瀏覽器，
       CDP 強制 forced-colors 實測 19 個欄位有 16 個真的被系統色接管；
       同一支也驗掉了 dualTheme 假陰性的可能（prefers light/dark 兩輪
       19 欄位 0 個不同 → 真的單一主題，非 chriscoyier 那型）。
     🔴 第 2 名 carbondesignsystem（forced-colors 70 / 系統色 156）**排除** ——
       那就是已收錄的 ibm，而且是 G-7 來源污染事故的現場。
     🔴 主張驗證另見 scripts/_cy-verify.mjs（41 項，開真瀏覽器 ×5 種偏好模式
       ×3 個頁面量 computed，判準是「顏色被拿走後意思還在」而非
       「CSS 裡有 forced-colors」）與 _cy-contrast.mjs（34 項全部實算對比）；
       兩支各配一個負向控制（_cy-verify-negative.sh / _cy-negative-control.sh），
       共植入 14 個真的會犯的 bug 證明有鑑別力。 */
  'preference-adaptive': { target: 2, desc: '顏色的決定權交給使用者（forced-colors 下 token 指向系統色關鍵字）、語意改由形狀／粗細／位置／文字承擔、焦點環用 outline 不用 box-shadow、prefers-contrast 各有一套 token' },
  /* 2026-10-02 新增：26 類中有三格缺 1，三格都不是「還沒找」——
       anchored-overlay  09-23 實測 44 站判定找不到誠實的第 2 份（G-124），
                         09-25/27/28/29 四度維持；10-01 還踩了 G-143
                         （anchor-positioning.oddbird.net 已兩度被否決，
                         我換 slug 重抓，四道關卡全部靜默放行）
       form-stateful     09-28 實測 8 個 classless 框架，picocss 用作者手設的
                         aria-invalid 控狀態＝把 class 換成屬性，定義明文排除
       vertical-writing  09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
     依 G-19/G-25 改問缺席維度。

     ⚠ 判準不是「有沒有用新的 CSS 功能」，而是
     **一個事實的唯一真相在誰手上** ——
       ✅ 算：控件由瀏覽器依「容器真的有溢出」生成（::scroll-button），
          其 :disabled 由 UA 從 scrollWidth/scrollLeft 算出；
          浮層位置由錨定關係算出而非 JS 量 offsetLeft；
          「現在讀到哪一節」由 :target-current 判定而非 IntersectionObserver；
          展開高度由 interpolate-size 讓 auto 可內插而非 JS 量 scrollHeight；
          「黏住了沒／還能往哪捲」由 @container scroll-state 回答而非 scroll 事件；
          淺／深由 color-scheme + light-dark() 交給 UA 解析
       ❌ 不算：只是用了新語法但狀態仍由 JS 追蹤並寫進 class／屬性
          （那是「換個寫法做同一件事」，與 form-stateful 排除 aria-invalid 同理）；
          只有單一機制而其餘仍靠 JS 的（那是試用不是設計語言）

     量到的缺口（可重跑：bash scripts/_gap-2026-10-02.sh，54 bundle / 65 capture）：
       ::scroll-button        → 0 份　　原站 captures → 0 處
       ::scroll-marker        → 0 份　　原站 → 4 處（全在 nerdy-dev 一站）
       ::details-content      → 0 份　　原站 → 20 處（全是 Tailwind utility 名稱）
       scroll-marker-group    → 0 份　　原站 → 37 處
       background-blend-mode  → 0 份　　原站 → 45 處
       @scope                 → 0 份　　原站 → 1 處
       masonry                → 0 份　　原站 → 6 處
       對照組 prefers-reduced-motion → 119 份（證明尺沒壞）
       對照組 display:grid           → 99 份

     🔴 G-20 第三次踩到同型：capture 側的 scroll-marker-group 37 處與
       background-blend-mode 45 處裡的 33 處，逐一展開後全部是
       `all: unset` 的重置指紋（`scroll-margin: unset; scroll-marker-group: unset`
       成固定比例出現）。所以 scripts/_cand-2026-10-02.mjs 的計數
       排除 unset / initial / revert / inherit。
     🔴 G-121/G-27：選站實測 26 站（node scripts/_cand-2026-10-02.mjs）——
       chrome.dev/carousel-configurator 技術訊號最高（::scroll-button 12 /
       ::scroll-marker 7）但它是**設定產生器**不是網站，沒有可取用的 UI 語言；
       nerdy.dev 已收錄為 scroll-linked；css.oddbird.net 與 oddbird 同站且
       該網域有兩筆否決記錄；open-props / shoelace / moderncss / 11ty /
       base-ui / ariakit / webkit.org / MDN 的 ::scroll-button 全部是 0。
       utilitybend.com 勝出後再開真瀏覽器量 computed
       （scripts/_ub-live-2026-10-02.mjs）：8 個偽元素真的渲染、
       兩個容器實測溢出 3616/1312 與 3729/1312。
     🔴 G-143 已查：python3 scripts/check_prior_verdict.py utilitybend.com
       無既有記錄，且全 repo grep 零命中。
     🔴 主張驗證另見 scripts/_ar-claims-2026-10-02.mjs（48 項，起本地 http
       server 開真瀏覽器量 computed，判準全部寫死預期：reel 容器數=2、
       偽元素=4、scroll-state 查詢=5、@supports 區塊=12）
       與 scripts/_ar_claims_negative_2026_10_02.py（15 個植入 + 基準 + 還原，
       16/16 且每一個都掉在**預期的那一條**）。 */
  'ua-generated-ui':     { target: 2, desc: '控件由瀏覽器依溢出生成且其 disabled 由 UA 算、浮層位置由錨定關係算出、作用中章節由 :target-current 判定、展開高度由 interpolate-size 內插、捲動狀態由 @container scroll-state 回答、淺深由 color-scheme 交給 UA 解析' },

  /* metric-derived-spacing（2026-10-04 新增，第 1 份 capline-trim / glyphsapp.com）

     ── 定義 ───────────────────────────────────────────────────
     ✅ 算：垂直方向的留白**從字型度量算出來**，而不是作者挑的數字。
        - text-box-trim / text-box-edge 先把 half-leading 從行盒裡拿掉
        - 留白的單位是 lh / cap / ex / ch（問字型要數字）
        - 補償量寫成 calc(…cap … lh)，換字型會自己對

     ❌ 不算：
        - 只是「有一套 spacing scale」（每一份 bundle 都有，那是 rem 階）
        - 只是「用了 clamp 做流體縮放」（那是 fluid-intrinsic，而且是**水平**的）
        - 只是「調字型軸或做視覺校正」（那是 variable-type / optical-index）
        - 🔴 只在**一個選擇器**上試用 text-box
          （matuzo.at 只在 header nav li、bell.bz 只在 .navigation a 與 kbd
           —— 那是「試用」不是「設計系統」）

     ── 為什麼這個維度值得獨立 ────────────────────────────────
     既有三份排版類 bundle 都在講「文字怎麼擺」，但都不問留白的來源：
       typeset-flow / latex-manuscript  分頁媒體與基線網格 ＝ 把文字放進固定格子
       fluid-intrinsic                  水平流體縮放（clamp + @container）
       optical-index / variable-type     字型軸與視覺校正（調的是字形本身）
     本維度問的是**字形之外那段空白是誰算的**。

     ── 真空缺已驗（bash scripts/_gap-metric-2026-10-04.sh）────
     56 個 bundle 裡 text-box-trim / text-box-edge / text-box 簡寫 /
     leading-trim / cap 單位 / font-size-adjust / margin-trim / font-palette
     **全部為 0**；對照組 line-height 504 與 rem 1329 證明尺沒壞。
     🔴 G-20 第四次確認同形假陽性：_gap-2026-10-04.sh 逐一印出 capture 側
       命中處的實際值 —— shape-outside 41 處裡 35 處、background-blend-mode
       45 處裡 35 處、reading-flow/reading-order 70 處**全部**是 all:unset 的展開。

     ── 候選實測（node scripts/_cand-metric-2026-10-04.mjs，62 站四批）──
     核心軸非零只有 5 站，glyphsapp.com 以「寫在 * 上」＋「同時用
     cap/ex/ch/lh 四種度量單位」＋「唯一把 cap 寫進 calc 做補償」勝出，
     且 217KB CSS 全部第一方。set.studio（11 處，最多）與 piccalil.li
     已是既有 capture 網域、zachleat.com 網域已有否決記錄（G-143 判準在網域不在 slug）。
     🔴 G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/
       無既有記錄，且全 repo grep glyphsapp/glyphs.app 零命中。
     🔴 主張驗證見 scripts/_ct-claims-2026-10-04.mjs（6/6，開真瀏覽器量 computed，
       強制 locale 與 prefers-color-scheme）＋ scripts/_ct-negctl-2026-10-04.sh
       （7/7，6 個植入**各自只掉在預期那一條**，還原後回到 6/6）。
     🔴 第 2 份的方向已記進 BACKLOG（margin-trim 型或 font-size-adjust 型，
       兩者在全庫 bundle 皆為 0）。

     ── 第 2 份 xheight-tie / clagnut.com（2026-10-28，滿額 2/2）──────
     font-size-adjust 型：依字重角色分三檔（body .507／h2 h3 strong b .514／h1 .521），
     段距 0.5lh、icon 1.25cap ＋ translate calc(0.5ex − 0.5cap)。
     選站：_cand-metric2 再掃 40 個新站，補空洞軸 ≥2 選擇器且全第一方的只有 clagnut。
     🔴 原站實測 _xt-origin-2026-10-28.mjs 20/20：有 adjust 時五個字型 ex÷字級全 0.5065、
       拿掉後極差 0.0955；@font-face size-adjust 95.2% 在繼承 adjust 的元素上被完全抵銷；
       原站 text-box-trim: both 是無效值（瀏覽器丟掉）。
     主張 _xt-claims-2026-10-28.mjs 29/29、負向控制 _xt-negctl-2026-10-28.sh 9/9。
     ⚠ BACKLOG 10-04「font-size-adjust 全庫 bundle 0 處」實為 1 處（capline-trim code/kbd 的
       ex-height from-font，單一選擇器）。 */
  'metric-derived-spacing': { target: 2, desc: '垂直留白由字型度量算出而非作者挑數字：text-box-trim 先砍掉 half-leading、留白單位用 lh/cap/ex/ch、補償量寫成 calc(0.5cap − 0.5lh) 這種換字型會自己對的式子，而 rem 只留給元件外框與版面網格' },

  /* cjk-line-breaking（2026-10-06 新增，第 1 份 cjk-measure / ics.media）

     ── 定義 ───────────────────────────────────────────────────
     ✅ 算：**斷行的位置交給 UA 的語言知識**，作者不插手。
        - word-break: auto-phrase（UA 做形態素解析，依詞組斷）
        - line-break: strict（JIS 禁則表決定行首行末不能放什麼）
        - text-wrap: pretty（UA 的演算避免末行孤字）
        - font-feature-settings "palt" / font-variant-east-asian（字間問字型要）
        - 🔴 而且**規則依語言分派**（:lang(ja) 與 :lang(en) 各一套），
          不是全站套同一個新屬性

     ❌ 不算：
        - 用 <br> / <wbr> / &thinsp; / 零寬字元手動排斷行（那正是本維度要取代的）
        - 用 JS 量寬度再切字（同上，而且內容一改就失效）
        - 只有 text-wrap: balance（42 份 bundle 都有，那是標題平衡的常識）
        - word-break: break-all 當防溢出（那是補救不是排版決定）
        - 🔴 只有 font-feature "palt" 而**斷行一條都沒有**
          （nintendo.com/jp 28 處 palt、hatenastaff 24 處，兩站 auto-phrase 皆 0
           —— 那是「字間調整」不是「斷行交出去」，不同的維度）

     ── 為什麼這個維度值得獨立 ────────────────────────────────
     既有的排版類 bundle 問的都不是這件事：
       typeset-flow / latex-manuscript   分頁媒體與基線網格 ＝ 文字放進固定格子
       fluid-intrinsic                   水平流體縮放（容器多寬）
       metric-derived-spacing            垂直留白由字型度量算（空白是誰算的）
       vertical-writing                  書寫方向換座標系
     本維度問的是**一行在哪裡結束，是誰決定的**。

     ── 真空缺已驗（bash scripts/_gap-2026-10-06.sh，58 bundle / 69 capture）──
       text-spacing-trim   bundle 0 / capture 0
       text-autospace      bundle 0 / capture 0（ics.media 那 1 處是 normal ＝ 預設值）
       text-wrap-style     bundle 0 / capture 5
       word-break: auto-phrase  bundle 0（capture 2 處皆 Tailwind utility 名稱）
     對照組 line-height 513 / border-radius 559 / prefers-reduced-motion 129 證明尺沒壞。

     🔴 另外兩個候選叢集都**不是**真空缺，已逐一排除：
       A 顏色是算出來的 —— bundle 側已有 oklch(from 5 處、color-mix 75 處
       B 圓角形狀是獨立變數 —— core 非零的三站全被排除：
         framer.com（選擇器全是 .framer-np6Tf 編輯器 hash，且既有 capture
         已有 4 份 omnira.framer.website 同一個產生器）、
         utilitybend（已收 ua-generated-ui）、nerdy.dev（已收 scroll-linked）。
         ⚠ agent-reel 那 4 處 corner-shape 是我自己補的 @supports 漸進增強，
           與 2026-09-29 forced-colors 同形，不算原站的設計語言。

     ── 候選實測（三批去重 140 站，bash scripts/_count-scanned-2026-10-06.sh）──
     A 46（_cand-metric2）／B 70（_cand-corner）／C 30（_cand-textspace）。
     C 叢集核心軸非零只有 5 站，ics.media 以「四條軸都有且依語言分派」勝出，
     CSS 39KB 全第一方。
     🔴 G-20 同型假陽性（第五次）：_cand-textspace 的 palt pattern 沒有
       word boundary 會命中 palette/asphalt，_fp-palt-2026-10-06.mjs 逐一展開後
       note.jp 的 8 處實際只有 2 處是真宣告（ture-settings-palt / font-palt）。
       ⚠ 那是**我自己剛寫的腳本**產生的數字，而它看起來跟真的量過一模一樣。
     🔴 G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/
       exit 0 無記錄，全 repo grep 零命中。
     🔴 主張驗證見 scripts/_ics-claims-2026-10-06.mjs（13/13，開真瀏覽器量
       computed，首頁與文章內頁兩個頁面，判準是「computed 真的是那個值
       **且換掉那個值後幾何真的不一樣**」）
       ＋ scripts/_ics-negctl-2026-10-06.sh（8/8，6 個植入各自只掉在預期那一條）
       ＋ scripts/_cm-contrast-2026-10-06.py（27/27，每個註解裡的對比數字都實算）
       ＋ scripts/_cm-js-live-2026-10-06.mjs（15/15，元件庫在真瀏覽器上逐函式實跑）。
     🔴 我差點宣告「auto-phrase 沒生效」：初版只量一句日文 × 一個寬度，
       結果與 normal 完全相同；_ics-autophrase-2026-10-06.mjs 掃格點後才知道
       27/36 組真的不同，而我那組剛好落在無差異的 9 組 ——
       **單一樣本量不出差異 ≠ 沒有差異**（G-7 的反向形式，而且更危險：
       它會讓人放棄一個其實可用的機制）。
     🔴 第 2 份的方向已記進 BACKLOG（text-spacing-trim 型或 hanging-punctuation
       型，兩者在全庫 bundle 皆為 0；或中文 clreq 方向）。

     ── 第 2 份 yakumono-trim / design.digital.go.jp/dads（2026-10-31，滿額 2/2）──
     text-spacing-trim 型：.prose 一條規則 trim-start ＋ strict ＋ autospace，繼承到 141/141 元素；
     body text-autospace: normal（Chrome 初始 no-autospace）。
     選站：_cand-cjkspace-2026-10-31.mjs（CDP 版，補 10-27 記的「JS 注入 CSS 抓不到」）掃 15 站，
       core=5 只有 dads，次名 smarthr／sspai 皆 1（單一處＝試用）。
     🔴 原站實測 _dads-origin-2026-10-31.mjs 17/17：行首「 0.52em vs space-all 1.02em、
       行中「 兩者 1.021em（只砍行首）、庁→A +0.125em。
     🔴 bundle 系統字前提：trim 問字型要 halt —— Heiti TC 沒有（靜默不擠）⇒ 不放進堆疊；
       繁中 PingFang 置中句號不擠、日文 Hiragino 擠 ⇒ 字型跟著 :lang 走。
     主張 _ym-claims-2026-10-31.mjs 6/6（15 條 × 3 頁 × 2 寬）、負向控制 _ym-negctl-2026-10-31.sh 11/11。 */
  'cjk-line-breaking': { target: 2, desc: '斷行的位置交給 UA 的語言知識而非作者排：word-break:auto-phrase 做日文詞組斷行、line-break:strict 套 JIS 禁則、text-wrap:pretty 避免末行孤字、palt 與 proportional-width 把字間交給字型度量，而且規則用 :lang() 依語言分派而不是全站一套' },

  /* input-capability（2026-10-08 新增，第 1 份 radix-input / www.radix-ui.com）

     ── 定義 ───────────────────────────────────────────────────
     ✅ 算：介面的尺寸與回饋**由輸入裝置的能力決定**，而那是硬體事實。
        - @media (hover: hover | none)    有沒有「滑過」這個動作可用
        - @media (pointer: fine | coarse | none)  指標精度是細、粗、還是沒有
        - any-hover / any-pointer         混合裝置（主要滑鼠但也有觸控螢幕）
        - touch-action / overscroll-behavior  手勢的攔截交給 CSS 分軸授權
        - scrollbar-gutter / -width / -color  捲軸算進版面（標準屬性）
        - 🔴 而且這些答案要收斂成 token，讓新元件自動繼承同一套判斷

     ❌ 不算：
        - 用 @media (max-width:) 推論輸入方式
          🔴 那正是本維度要取代的做法。反例兩個方向都成立：
             iPad 橫放 1024px 只有手指、筆電 1440px 卻可能有觸控螢幕、
             手機接藍牙滑鼠 380px 寬但指標是細的
        - 只有 prefers-* 偏好查詢（那是 preference-adaptive，問的是
          「使用者選了什麼」不是「使用者手上有什麼」）
        - 用 JS 的 'ontouchstart' in window 判斷
          🔴 「有觸控能力」不等於「現在正在用觸控」——
             混合裝置上這個判斷永遠是錯的一半
        - 只有 ::-webkit-scrollbar 而沒有標準屬性
          （那是「裝飾捲軸」不是「把捲軸算進版面」，而且非標準只有 Blink 認）
        - 🔴 只有 @media (hover: hover) 包著一兩個 hover 效果
          （capture 側 702 處意味著幾乎每個站都有 —— 那是 reset 不是設計系統，
           同 form-stateful 的教訓：每份 bundle 都有 input 樣式但那不是狀態設計）

     ── 為什麼這個維度值得獨立 ────────────────────────────────
     網頁有三種「情境查詢」常被混成一種：
       @media (max-width:)      問視窗多寬      → fluid-intrinsic / grid-composed
       @media (prefers-*)       問使用者選什麼  → preference-adaptive
       @media (hover:)/(pointer:) 問使用者手上有什麼 → 🔴 本維度
     前兩種本庫已有，第三種在 59 份 bundle 裡是 **0 處**。

     ── 真空缺已驗（bash scripts/_gap2-2026-10-08.sh）──────────
     59 bundle / 70 capture：
       @media (hover:        bundle 0  / capture 702
       @media (pointer:      bundle 0  / capture 231
       any-hover|any-pointer bundle 0  / capture 214
       touch-action          bundle 0  / capture 110
       overscroll-behavior   bundle 0  / capture 53
       scrollbar-gutter      bundle 0  / capture 12
     對照組 line-height 520 / border-radius 565 證明尺沒壞。
     🔴 這一輪改變了提問方式（G-170）：不憑印象挑「很新的規格」，
       改問「capture 側有真實訊號而 bundle 側是 0」的軸 ——
       前一輪憑印象列的四個叢集（reading-flow / @counter-style /
       contrast-color / @function）59 站實測全部落空，
       因為它們都是「規格存在但生態還沒開始用」。

     ── 候選實測（node scripts/_cand-input-2026-10-08.mjs，16 站）──
     radix-ui.com 以 core=59（hover 49+3、pointer:coarse 7）、四軸命中、
     749KB 全第一方、且有 (hover:none) and (pointer:coarse) 複合條件勝出。
     次選 base-ui.com 是唯一的五軸全中（但量少三倍）→ 留給第 2 份當對照，
     因為它走「元件各自寫 @media」的路線，與本份的 token 路線成對比。
     ⚠️ 最該講這件事的兩個官方設計系統 m3.material.io 與
       developer.apple.com/design **核心軸是 0**。
     🔴 G-143 已查：check_prior_verdict 無既有記錄；全 repo grep radix 只命中
       bundles/anchor-follow/README.md 的「radix … 0~2 全部不足」，
       那是 anchor positioning 這個別的維度量為 0 的紀錄不是否決。
     🔴 主張驗證 scripts/_ri-claims-2026-10-08.mjs（6/6，開真瀏覽器
       切換觸控模擬量 computed，按鈕實高 28px→44px 且**斷言視窗兩輪相同**）
       ＋ scripts/_ri-negctl-2026-10-08.sh（8/8，每個植入都掉在預期的主張，
       還原後每次回到 6/6）。
     ⚠️ 工具限制（G-68）：headless 的觸控模擬是整組切換的，做不出
       pointer:fine + any-pointer:coarse 的混合裝置 ⇒ 主張 3 改為
       「規則存在性驗證」並在輸出明確標注它不是行為驗證。
     🔴 第 2 份的方向已記進 bundles/radix-input/README.md 最後一節。 */
  'input-capability': { target: 2, desc: '介面的尺寸與回饋由輸入裝置能力決定而非視窗寬度：@media (hover:)/(pointer:) 的答案收斂成 --hit-min / --hover-lift 等 token 讓元件只讀不自己查、粗指標用 outline 加負 offset 做不佔版面的按壓光暈、any-pointer 處理 pointer 查不到的混合裝置、手勢用 touch-action 分軸授權而非 JS preventDefault、捲軸用 scrollbar-gutter 算進版面' },

  /* 2026-10-10 新增：scroll-boundary —— 捲動容器的邊界行為
   *
   * 🔴 與 input-capability 的分界（兩者都提到 touch-action / scrollbar-gutter，
   *    所以這條界線必須寫清楚，否則下一個人會把兩者混為一談）：
   *      input-capability 問「**使用者拿什麼在操作**」⇒ 能力查詢是核心，
   *                       touch-action / overscroll 只是它的配套軸④
   *      scroll-boundary  問「**捲到邊界之後誰負責**」⇒ 與輸入裝置無關，
   *                       滑鼠滾輪、觸控、鍵盤 PageDown 走的是同一套邊界
   *
   * 🔴 與五份既有「捲動」bundle 的分界（G-22）：
   *      snap-compass     捲動落在哪個點（對齊）
   *      agent-reel       動畫進度綁捲動位置
   *      relay-passage    換頁的連續性
   *      transit-sequence 多段時間軸編排
   *      scroll-cinema    捲動當播放頭
   *    ⇒ 那五份問的都是「位置與進度」，本維度問「邊界與守恆」。
   *
   * ⚠️ 選題的數字修正過一次，記下來免得下次又用錯的：
   *    _gap2-2026-10-08.sh 報 overscroll-behavior bundle=0，**那是錯的**
   *    （它的 pattern 沒含 -x/-y/-inline 長手形式）。
   *    python3 scripts/_cb-truecount-2026-10-10.py 剝註解＋排除展開值重算：
   *      ① overscroll-behavior  其他bundle 7  / 其他capture 88 / heroui 11
   *      ② overflow-anchor      其他bundle 0  / 其他capture  5 / heroui  0
   *      ③ scrollbar-gutter     其他bundle 2  / 其他capture 12 / heroui 22
   *    🔴 所以立足點不是「沒人用過」，是「在那 7 處裡它是別的維度的配角，
   *       在這裡是主題」：本份是 11 個元件選擇器同一個值 ＋ 22 處 gutter ＋ token 收斂。
   *    ⚠️ 軸② overflow-anchor 全庫有效宣告只有 5 處（全是 none）
   *       ⇒ 它是 G-170 警告的「規格存在、生態還沒用」形狀，
   *         第 1 份誠實留空洞，第 2 份若要補必須去站外找。
   */
  'scroll-boundary':    { target: 2, desc: '捲動容器的邊界行為由 CSS 宣告而非 JS 攔事件：overscroll-behavior 截斷捲動鏈取代 wheel/touchmove 的 preventDefault（後者在 iOS passive listener 下無效且會卡住鍵盤捲動）、scrollbar-gutter 把捲軸算進版面取代量 innerWidth-clientWidth 補 padding（後者在 overlay scrollbar 平台量到 0）、overflow-anchor 指定誰不可當錨取代存還原 scrollTop、overflow:clip 不建立捲動容器而 hidden 會、捲軸外觀收斂成 token 讓元件只讀不自己挑' },

  /* 2026-10-07：26 類中四格缺 1，四格全部已被實測封鎖並寫進 BACKLOG ——
       form-stateful           09-28 實測 8 個 classless 框架，picocss 用作者手設
                               aria-invalid 控狀態＝把 class 換成屬性，定義明文排除
       vertical-writing        09-28 實測 30 個日文站，只有 iwanami 真的渲染直排
       metric-derived-spacing  10-04＋10-06 兩度掃 100+ 站，補空洞軸
                               （margin-trim / font-size-adjust）最高只到「試用」
       cjk-line-breaking       10-06 掃 30 站，核心軸非零 5 站除 ics.media 全不合格
     依 G-19/G-25 改問缺席維度：bash scripts/_gap-2026-10-07.sh（59 bundle / 70 capture）
     量了四個叢集，🔴 其中兩個**不是**真空缺，當場排除：
       E 元件自己感知捲動狀態  container-type:scroll-state bundle=9 / @starting-style 11
                               → 10-02 的 agent-reel 與 10-06 的 snap-compass 已收
       F 尺寸端點由內容決定    interpolate-size bundle=3 / text-box 6 / field-sizing 1
                               → capline-trim 與 transit-sequence 已收
     剩兩個是真空缺，但**候選池實測後兩個都不合格**（本次無新 bundle，誠實留缺口）：

     D @scope 作用範圍  bundle=0 / capture=2（daisyui+daisy-anchor 同網域）
                        donut（@scope..to）bundle=0 capture=0 ← 無 CSS 以外等價做法
       🔴 node scripts/_cand-scope-2026-10-07.mjs 實測 34 站核心軸全 0，
          其中 12 個設計系統／元件庫（USWDS / Polaris / Atlassian / Radix /
          Vanilla / Pico / beercss / missing.style / Shoelace / Open UI /
          open-props / baseweb）—— **最該用它做元件隔離的那批一個都沒用**，
          仍走 BEM（Radix 雙底線 59 處、Vanilla 47 處）或編譯期 hash。
       ⚠ 與 form-stateful 的 :user-invalid 完全同形：機制存在、支援到位，
          但生態還沒開始用。連講 @scope 的教學站自己都沒在用
          —— **寫文章介紹它 ≠ 拿它當設計系統**。

     G shape-outside 正文繞形狀流  bundle=0 / capture=5
       🔴 node scripts/_cand-shape-2026-10-07.mjs 實測 25 站，核心軸非零只有
          24ways.org 的 1 處 polygon() ＋ 1 處 shape-margin ＝ 試用不是系統。
       ⚠ 選站邏輯本身的收穫：我挑雜誌型／實驗排版型站（繞流是平面設計的語言），
          結果那些站用的是 grid ＋ 絕對定位 ——
          **網頁的雜誌感是靠版面切割做的，不是靠文字繞圖**。
       ⚠ initial-letter 的 3 處全在 typeset-flow 一份，capture 側 2 處在 nerdy-dev。
     🔴 兩個叢集的重開條件都已寫進 BACKLOG（含「不要拿什麼來填」）。 */

  /* 2026-10-20 新增：presence-driven —— 留白跟著內容有無出現
   *
   * 選題依據：_gap-2026-10-19.sh W 組 `:empty` bundle=0 / capture=398（真空缺）；
   *   10-19 那輪實測了 R/T/X/AA 四叢集，唯獨 W 沒實測。
   *   node scripts/_cand-empty-2026-10-20.mjs 掃約 120 站（含 utility／第三方／
   *   建置 hash 分流），核心 ≥10 且 ≥2 軸且 ≥3 元件的只有 5 站：
   *     gwern.net 22 / daisyui 27 → 🔴 皆已是既有 capture
   *     zachleat.com 14          → ⏸ 留給第 2 份（有本份缺的 :has 軸）。
   *                                 ⚠ BACKLOG 10-04 說它「網域已有否決記錄」是誤讀
   *                                   （那是 webawesome 的 @layer 表，不是網域否決）
   *     chrisburnell.com 18      → 16 條命中全是 th:not(:empty)（sticky 表頭一個元件）
   *     sarasoueidan.com 14      → ✅ 選中：live region／alert／活動標籤／空段落四個元件
   *
   * 🔴 與既有分類的分界（G-22）：
   *     form-stateful / R 叢集 問「輸入欄位的**值**」（input 永遠沒有子節點）
   *     本分類 問「一般容器的**子節點**」—— 沒內容時連 padding、邊框、間距都不該留
   *   ⚠ 不是 empty-state 插畫（「這裡還沒有資料」大圖）—— 那是內容設計。 */
  'presence-driven':    { target: 2, desc: '留白與裝飾跟著內容有無出現而非由 JS／模板條件渲染：容器 :empty 時 display:none 取代 {list.length && …}、padding／邊框／底色只掛在 :not(:empty) 上讓預先放好的 live region 平時零佔位而訊息一注入就長出外框、:has(> x:empty) 讓父層看子層空不空、:empty::before 給空狀態提示；🔴 必須處理「空白字元節點不算 :empty」這個坑（模板縮排會讓規則靜默失效）' },

  /* 2026-10-22 新增：metric-matched-fallback —— 替身字型的度量被對齊到正式字型
   *
   * 選題依據：bash scripts/_gap-2026-10-22.sh（67 bundle / 78 capture）AD 組：
   *     ascent-override b=0 c=55 / descent-override b=0 c=61 / line-gap-override b=0 c=41
   *     size-adjust b=28 —— 🔴 但其中 26 筆是 `size-adjust: 100%`（＝預設值，G-20 不算）
   *   對照組 line-height 587 / border-radius 646 證明尺沒壞。
   *   ⚠ capture 側 55 處大多是產生器輸出（next/font `__X_Fallback_hash`、Framer `"X Placeholder"`、
   *     Nuxt fontaine `"X Fallback: Arial"`）——候選器 `gen` 欄單獨分流（G-188 假陽性一）。
   *   node scripts/_cand-fallback-2026-10-22.mjs 掃約 60 站（新聞／出版／產品／政府），
   *   過門檻（core ≥10、≥3 軸）：lemonde 78（⚠ 初版未去重報 214）/ bbc.com 24 / polygon 20 / figma 20 / washingtonpost 18 /
   *   latimes 16 / mdn 13 / mozilla.org 10 → 選 lemonde（28 替身 face、每字重一組、161 處引用、gen=0）。
   *
   * 🔴 與既有分類的分界（G-22）：
   *     metric-derived-spacing（capline-trim）問「**留白**從字型度量算」——字型已經載入，度量用來定間距
   *     本分類問「**字型還沒載入時**替身佔多少空間」——度量用來讓兩支字型互相冒充
   *     ⚠ capline-trim 的 code/kbd 用了 font-size-adjust: ex-height from-font，那是「混排時 x 高對齊」，
   *       不是本分類（沒有 @font-face override、沒有 local() 替身）。 */
  'metric-matched-fallback': { target: 2, desc: '字型下載期間版面不跳：另宣告只含 local() 的替身 @font-face，用 size-adjust／ascent-override／descent-override／line-gap-override 把系統字的平均字寬與行盒改成正式字型的大小，堆疊寫「正式 → 替身 → 系統字」；每個字重一組數字（粗體較寬）；數字從字型檔算（平均字寬比 ＋ hhea ÷ size-adjust）而不是挑；取代 JS 等 document.fonts.ready 加 class 與 font-display: optional' },

  /* 2026-10-24 新增：print-adaptive —— 同一份 DOM 換到紙上時重新排版
   *
   * 選題依據：bash scripts/_gap-2026-10-22.sh（69 bundle / 80 capture）AH 組：
   *     @media print  bundle=3 / capture=779（差 260 倍）——
   *     _gap 標「不是缺口」只因門檻是 bundle<=2；那 3 處全在 typeset-flow(1)／latex-manuscript(2)，
   *     是「排版 bundle 附帶一段列印」，沒有任何一份把列印當主題。
   *     KNOWN-ISSUES 09-30（forced-colors 那條）也點名「print 沒有任何關卡在看」。
   *   node scripts/_cand-print-2026-10-24.mjs 掃約 60 站（政府／醫療資訊／食譜／學術）。
   *   🔴 兩種假陽性（候選器已分流）：
   *     ① H5BP／Bootstrap 3 列印樣板：canada.ca／nice／plato 的 a[href]:after attr(href)、
   *        orphans:3、thead table-header-group 逐字相同 ⇒ boiler 欄扣掉（G-20）
   *     ② media="print" onload="this.media='all'" 非同步載 CSS：nature.com 因此報 own=2136 ⇒ 不算列印
   *   選 vic.gov.au（Ripple 設計系統）：48 條相異規則全在元件類名上（.rpl-*），
   *   有本維度三個核心動作且每個都綁元件（screen-only／print-only 工具類、
   *   連結印網址只掛在 .rpl-text-link／.rpl-document__link／a.rpl-button、
   *   摺疊 .rpl-expandable 在紙上強制展開、表格捲動容器在紙上取消 overflow）。
   *   ⚠ 其中 9 條 .ol-ext-print-* 是 OpenLayers 擴充（第三方，不收）。
   *
   * 🔴 與既有分類的分界（G-22）：
   *     typeset-flow／latex-manuscript 的列印段 問「長文排版在紙上怎麼維持」（@page、側註回頁緣）
   *     本分類 問「**互動 UI 在沒有互動的媒體上要變成什麼**」——摺疊要展開、捲動容器要攤平、
   *       按鈕要變成可讀的網址、螢幕專屬的東西要消失；那些在 typeset-flow 裡根本不存在
   *     preference-adaptive 問「使用者偏好」（深淺色／減少動態），列印不是偏好而是媒體 */
  'print-adaptive':     { target: 2, desc: '同一份 DOM 換到紙上時重新排版而非另做列印版頁面：@media print 裡互動元件改成靜態等價物（摺疊 display:block 強制展開、tab 面板全攤開、overflow-x 捲動容器取消捲動）、連結與按鈕用 ::after content: attr(href) 把目的地印出來（只掛在需要的元件上，錨點與 javascript: 排除）、螢幕專屬／列印專屬由一對工具類收斂、底色與陰影拿掉省墨、break-inside: avoid 不讓卡片被分頁切斷；取代 ?print=1 路由與 window.print() 前的 JS 隱藏' },

  /* 2026-10-26 新增：overflow-truncated —— 文字放不下時，由 CSS 決定怎麼收
   *
   * 選題依據：bash scripts/_gap-2026-10-26.sh（71 bundle / 82 capture）AK 組：
   *     text-overflow  bundle=4  / capture=376（差 94 倍）
   *     line-clamp     bundle=11 / capture=130 —— bundle 那 11 處有 9 處在 relay-passage 一張卡片
   *   沒有任何 bundle 以截斷為主題；_gap 標「不是缺口」只因門檻 bundle<=2（10-24 BACKLOG 已指出這個門檻會藏軸）。
   *   node scripts/_cand-truncate-2026-10-26.mjs 掃 40 站，🔴（單行≥3、多行≥2、元件≥5）：
   *   notion 49 / todoist 36 / atlassian=bitbucket 34（同一支 CSS）/ ikea 32。
   *   選 todoist.com：9 條多行截斷分散在 7 種卡片、行數用 token（--lines / --line-clamp-count）、
   *   截斷容器有 block-size: calc(var(--lines) * …) 的高度保底（不支援 line-clamp 時仍不撐高）。
   *
   * 🔴 與既有分類的分界（G-22）：
   *     data-dense 問「資訊密度與表格」——欄寬固定是密度手段，不是截斷規則
   *     relay-passage（view-transitioned）的 line-clamp 是卡片裝飾，主題是轉場
   *     本分類 問「**內容長度不可控時，元件的外框誰說了算**」：單行／多行／不截而斷三種處置
   *       各對應一種內容（標籤名稱／摘要／網址雜湊），而且 flex/grid 子項要 min-inline-size:0 才會生效 */
  /* 2026-10-29 新增：value-drawn —— 一個數值直接決定圖形的幾何
   *
   * 選題依據：bash scripts/_gap-2026-10-29.sh（74 bundle / 85 capture）AT 組：
   *     conic-gradient(  bundle=0 / capture=53
   *   capture 側逐條展開（daisy-anchor .radial-progress、beercss progress.circle attr(value type(<number>))、
   *   vercel donut calc(var(--donut-value)*1%)、antd float-btn progress）共同形狀：
   *   「一個數字（自訂屬性或 attr）直接決定圖形的角度／長度／頂點」。
   *   node scripts/_cand-valuedraw-2026-10-29.mjs 掃 61 站：各站都只有 1～2 個元件（進度環），
   *   唯一把它當系統的是 Charts.css（chartscss.org，MIT）—— HTML <table> 每格行內 style="--size:0.4"，
   *   CSS 用 calc(100% * var(--size)) 畫長條、clip-path: polygon(... var(--start) ... var(--end)) 畫折線與面積。
   *
   * 🔴 與既有分類的分界（G-22）：
   *     data-dense 問「表格的密度與留白」—— 數字是給人讀的文字
   *     本分類 問「**數字本身就是幾何**」：同一份 <table> 資料，CSS 把它讀成長度／角度／頂點，
   *       資料仍是可讀的表格（螢幕閱讀器、列印、CSS 關掉都還在），不用 SVG／canvas／圖表 JS */
  'value-drawn':        { target: 2, desc: '一個數值直接決定圖形的幾何而非 JS 算座標：資料留在語意 HTML（table／progress／meter）裡，值以行內自訂屬性（--size／--value）或 attr() 交給 CSS，長條用 calc(100% * var(--size)) 定長度、圓環用 conic-gradient 停駐點定角度、折線與面積用 clip-path: polygon() 以前後兩點（--start／--end）定頂點；圖形外觀（方向、間距、軸線、標籤顯示）是 class 修飾子不是另一份資料；取代 SVG stroke-dasharray 手算、canvas 與圖表 JS 套件' },

  'overflow-truncated': { target: 2, desc: '內容長度不可控時由 CSS 決定怎麼收而非 JS 截字：單行用 white-space:nowrap＋overflow:hidden＋text-overflow:ellipsis（標籤、選單項、檔名）、多行用 line-clamp（摘要、卡片描述）且行數是 token 不是散落的 2／3／4、不能截的內容（網址、雜湊、長單字）用 overflow-wrap:anywhere 斷而不截；flex／grid 子項補 min-inline-size:0 讓省略號真的出現；全文留在 DOM 裡（title 或展開）而不是 str.slice()+"…"' },

  // 2026-11-02 補登記：paint-budget（10-13）開了這個分類卻沒寫進 QUOTA，
  //   於是落在「未定義分類」、配額表報「全部滿額」而實際 1/2（G-19 附帶條款再犯）。
  'render-contained':   { target: 2, desc: '渲染工作量的邊界由 CSS 宣告而非 JS：content-visibility:auto 跳過畫面外區塊且每一個都配 contain-intrinsic-size 佔位值（不配＝捲軸抽動）、content-visibility:hidden 當「不算且不可被找到」的開關、contain:layout|paint|content|strict 宣告「這塊的版面與繪製不外溢」用在自成一格的元件邊界（頁首、文章、web component 宿主）；與 @container 的分界：那是為了「能問」容器尺寸，這是為了「不算／不外溢」；取代 JS 虛擬捲動、IntersectionObserver 手動掛載、靠 overflow:hidden 意外產生的隔離' },

  /* part-exposed（2026-11-03 新增，第 1 份 redhat.com）
     量到的缺口（可重跑：bash scripts/_gap-2026-11-03.sh，79 bundle / 90 capture）：
       ::part(     bundle=1（carbon-enterprise 1 處）　capture=437
       ::slotted(  bundle=0　capture=703（ibm 701，單站）
       :defined    bundle=0　capture=23
     選站：node scripts/_cand-wc-2026-11-03.mjs 掃 40 站，redhat.com core=130、6/6 軸；
       線上（_wc-live-2026-11-03.mjs）240 個 shadow host、16 組 part、11 個未升級元素，
       135 個 <template shadowrootmode>（宣告式 shadow DOM ⇒ 離線快照也算繪得出來）。
     ⚠ 與 cascade-layered（webawesome）的分界：那份問「層的先後」，這份問「元件內外的樣式邊界」。 */
  /* fragment-cloned（2026-11-05 新增，第 1 份 polypane.app）
     量到的缺口（可重跑：bash scripts/_gap-2026-11-05.sh，81 bundle / 92 capture）：
       box-decoration-break  bundle=2（cjk-measure 一處）　capture=173（gov-uk 78、linear 48、vic-gov 12、primer 10…，排除 unset 等仍 8 站以上）
     選站（G-203：只認真瀏覽器實例）：node scripts/_bdb-live-2026-11-05.mjs 掃 52 站（390／1280），
       「clone＋真的斷行＋有可見裝飾」>0 的只有 basecamp／polypane／vic-gov 系三站／zachleat／frontendmasters；
       polypane 17 條 clone 規則、131/131 連結 focus 後皆 clone、另有一處刻意 slice。
     ⚠ 與 typeset-flow／cjk-line-breaking 的分界：那兩類問「字怎麼斷」，這類問「斷了之後，包在字上的裝飾怎麼斷」。 */
  'fragment-cloned':    { target: 2, desc: '行內裝飾跨行時每一段各自完整由 CSS 宣告而非靠「不准換行」：連結底線／螢光筆／標籤底色畫在 background（漸層或 SVG）上並配 box-decoration-break:clone，讓每一行的片段都有自己的 padding、圓角、陰影與漸層起點；不需要的地方明寫 slice 當成選擇；取代 white-space:nowrap 硬撐、display:inline-block 讓整塊掉到下一行、JS 逐行包 span' },

  'part-exposed':       { target: 2, desc: '元件內部樣式的公開介面由 Web Components 宣告而非命名約定：內部部位用 part 屬性開放、消費端只能透過 ::part() 改它（改不到沒開放的）、外觀參數走宿主上的 --元件-* 自訂屬性（token 穿透 shadow 邊界）、升級前用 :not(:defined) 給佔位尺寸與樣式（取代 JS 加 .is-ready 防 FOUC）、宣告式 shadow DOM（<template shadowrootmode>）讓伺服器輸出就帶封裝；取代 BEM「請勿覆寫內部 class」的口頭約定與 !important 覆寫戰' },
  /* silhouette-shadow（2026-11-09 新增，第 1 份 opensource.adobe.com/spectrum-css Popover）
     量到的缺口（可重跑：bash scripts/_gap-2026-11-09.sh，85 bundle / 96 capture）：
       drop-shadow(  bundle=0　capture=235（gutter-hold 69、polypane 40、gwern 14、vercel 12…）
     選站（G-203：只認真瀏覽器實例）：node scripts/_ds-live-2026-11-09.mjs 掃 31 站，
       Tailwind 的 .drop-shadow-* 在頁面上幾乎都套在矩形盒（supabase 30、mmm.page 12 全是 BOX ⇒ 等同 box-shadow）；
       「影子包住非矩形輪廓」只有 Spectrum CSS Popover（25 個，SVG 尖角）、ant.design tooltip（clip-path 箭頭）、linear（SVG）。
     ⚠ 與 spatial-depth／material-tonal 的分界：那兩類問「有幾層高度」，這類問「影子沿著哪個輪廓走」。 */
  'silhouette-shadow':  { target: 2, desc: '影子沿著元素實際畫出來的輪廓走、而非沿著盒子：浮層的盒子＋尖角（SVG 或 clip-path）由父層一道 filter: drop-shadow() 合成同一個輪廓投影，尖角與盒子之間不會出現影子斷縫；尖角的 fill 吃背景 token、stroke 吃邊框 token 並略超出底邊蓋掉盒子邊框那一段；巢狀浮層把 filter 變數歸零避免影子疊兩次；取代 box-shadow ＋ 旋轉方塊箭頭（箭頭沒有影子或影子是方的）' },
  'css-painted-icon':   { target: 2, desc: '圖示的顏色、線寬、尺寸由 CSS 從祖先決定而非寫死在 SVG 上：stroke: currentColor 讓圖示跟字色走（hover／muted／callout／forced-colors 免費跟上）、stroke-width 由自訂屬性旋鈕壓過 SVG 展示屬性（屬性只當 CSS 載不到時的退路）、尺寸變數用純數字同時算寬高與固定線寬補償 calc(sw × viewBox ÷ size)（等同 vector-effect: non-scaling-stroke 但 computed 說真話）、元件不准替圖示指定顏色；取代每個狀態一張圖示、JS 逐顆 setAttribute、sprite 換色靠 filter' },
  /* 2026-11-11 新增（G-19／G-25：配額全滿 ⇒ 量缺席維度）
     量到的缺口（bash scripts/_gap-2026-11-09.sh BT 組，87 bundle / 98 capture）：
       linear( 多停點  bundle=0　capture=34（ua-carousel 10、daisy-anchor 9、daisyui 5、nerdy-dev 3…，多半是 Open Props 帶進來的 --ease-spring-*）
     選站（G-203：只認真瀏覽器實例）：node scripts/_spring-live-2026-11-11.mjs 掃 50 站，
       可見元素 computed timing 含多停點 linear() 的：open-props 10（曲線展示夾具）、nerdy.dev 17（既有 capture 網域）、
       clerk.com 20（7 條不同曲線、全由 spring(時長,回彈) 產生、全包在 prefers-reduced-motion: no-preference 裡）、deno 9（單一 CTA）、todoist 2。
       raycast／vercel／joshwcomeau／notion 只有宣告沒有可見使用（G-203）。
     ⚠ 與 scroll-linked／view-transitioned 的分界：那兩類問「動畫的進度由什麼驅動」，這類問「從 0 走到 1 的路徑是怎麼算的」。 */
  'spring-eased':       { target: 2, desc: '動作的速度曲線由物理參數（時長＋回彈）產生、而非手挑 cubic-bezier：彈簧在建置期或 token 層取樣成 linear() 多停點，讓 CSS transition 直接跑出過衝與回落；曲線是有名字的 token（快／標準／慢、無回彈／輕回彈）而非散落的數字；回彈只給「使用者造成的位移」（按壓、展開、出現），淡入淡出用無回彈；整組包在 prefers-reduced-motion: no-preference 裡（reduce 下 transition 整個關掉，不是換成較短的曲線）；取代 JS 彈簧函式庫逐幀算 transform，與手調 cubic-bezier 近似回彈（形狀不由物理參數決定，改時長就得重調）' },
  /* stacking-ordered（2026-11-13 新增，第 1 份 getbootstrap.com/docs/6.0 → bundle seam-rank；
     2026-11-14 第 2 份 saltdesignsystem.com → bundle flyover-tier：語意名非等距、flyover 最高、元件別名只讀不宣告、token 掛 provider）
     _gap-2026-11-13.sh CC 組：`z-index: var(` bundle=2／capture=366（8 站以上），`z-index ≥1000 字面值` bundle=8／capture=424（對照：大家都在寫魔術數字）。
     _zlayer-live-2026-11-13.mjs 真瀏覽器 34 站：有層級 token 表的 13 站裡，頁面上真的吃 token 的只有 patternfly 5／linear 3／mantine 7／bootstrap 10～11；
     chakra／park-ui 只有宣告（USE 0），paste／github token 表在但元件 126／172 處字面值。
     只有 Bootstrap 的文件把「元件內 1/2/3 是做什麼的」寫成規則（layout/z-index 頁）。
     ⚠ 與 anchored-overlay 的分界：那類用 top layer「退出」z-index 比賽；這類問「留在比賽裡時，名次怎麼排」。 */
  'stacking-ordered':   { target: 2, desc: '疊層序是有名字的 token 階梯、而非散落的魔術數字：分兩段——元件內的個位數狀態層（hover < selected < valid < invalid < focus）決定相鄰元件用 margin -1px 共用的那條框線與 focus ring 歸誰；全域一段（menu／sticky／fixed／drawer／dialog／popover／tooltip／toast，同間距遞增）決定誰浮在誰上面；兩段之間留大空檔，讓元件內任何狀態都贏不了任何浮層，所以元件容器不需要也不准開堆疊脈絡（isolation／transform／opacity），否則浮層被關進元件；吃 token 的元素必須 position 非 static；取代每個元件各寫 z-index: 9999 與逐次加一的軍備競賽' },
  /* glyph-stroked（2026-11-15 新增，第 1 份 charm.land → bundle sticker-halo）
     KNOWN-ISSUES 11-13 OPEN：`-webkit-text-stroke` 在 _gap-2026-10-29.sh 被 grep 選項 bug 報 0／0、錯判「不是缺口」；正確值 bundle 0／capture 106。
     capture 那 106 筆多為 all:unset 展開的 reset ⇒ _stroke-live-2026-11-15.mjs 真瀏覽器 42 站量「可見元素 computed 描邊寬 > 0」：
       charm.land 14（膨膨字，比值固定）、astro.build 1（6% 透明裝飾）、cssshowcase 4（教學夾具）；vercel／theverge 有 token 化規則但首頁 0 元素。
     ⚠ 與 silhouette-shadow 的分界：那類用 drop-shadow 沿 alpha 輪廓投影；這類用描邊把字形本身撐胖。
     ⚠ 與 css-painted-icon 的分界：那類是 SVG stroke；這類是 HTML 文字的 -webkit-text-stroke。
     第 2 份（2026-11-16）textualist.org → bundle hairline-mark：空心細線字＋style-guide 明文「描邊遞減尺標」（3.5rem/1.5px、1.4rem/.8px、1rem/.6px）。
       本輪 _stroke-live 再掃 20 站全 HIT=0。🔴 第 1 份「寫成 em」的規則只適用光暈；細線要寫成「綁尺寸階的 px」—— desc 已改成兩種都涵蓋。 */
  'glyph-stroked':      { target: 2, desc: '文字描邊是有規則的設計手法而非裝飾效果：描邊寬的單位跟它的角色走 —— 當光暈（要跟字等比放大）寫成 em，當細線（要保持清晰、小字不被填實）寫成綁在尺寸階上的 px 並隨字級遞減（字越小描邊佔比越大、絕對值越細），元件只能選階不能自訂寬度；空心字用 color: transparent＋描邊，描邊色走 token、暗色主題降一階亮度；用描邊做「光暈／貼紙剪影」時，底層字的描邊色＝填色（字洞與字縫被撐滿），墨色由疊在原位的 0 描邊偽元素畫，等於外描邊而不吃字形；光暈色取所在底色（壓到圖上時挖出一塊底色剪影）；偽元素複製的文字必須帶空替代文字（否則朗讀兩次）；forced-colors 下描邊歸 0（系統色會把兩層塗成同色）；只用在大字短標題' },
  /* device-hairline（2026-11-17 新增，第 1 份 linear.app → bundle device-rule）
     量到的缺口（bash scripts/_gap-2026-11-13.sh CE 組，93 bundle / 104 capture）：
       0.5px 邊框 bundle=0／capture=62；@media resolution/dpr bundle=0／capture=93
     選站（G-203：只認真瀏覽器實例）：node scripts/_hair-live-2026-11-17.mjs（🔴 Chrome 啟動旗標 --force-device-scale-factor=2；
       CDP Emulation 的 deviceScaleFactor 不影響邊框進位，第一輪用 emulation 全部 HIT 0）
       linear 75（--border-hairline 1px→.5px @2dppx，var() 92 次）、clerk 4、raycast 3、glyphs 1（散落字面值）；weui 23 是 scaleY(.5) 舊 hack。
     ⚠ 與 metric-derived-spacing 的分界：那類問「間距從字型度量算出來」；這類問「線寬的單位是裝置像素」。
     ⚠ 與 css-painted-icon 的分界：那類是 SVG stroke 跟 currentColor；這類是 border／inset／box-shadow 的寬度。
     第 2 份（2026-11-18，TDesign Mobile → bundle scale-seam）：偽元素型。原站 scaleY(.5) 寫死＋中心原點，_ss-orig 實測 DPR1 243、DPR2 243 243、DPR3 249 232 249 —— 沒有一種是 1 排全深；
       desc 補「線也可以畫在偽元素上」並把「取代 scaleY(.5) hack」改成「取代寫死 .5＋中心原點的 hack」（本份就是偽元素，被取代的是寫死的係數與原點）。 */
  'device-hairline':    { target: 2, desc: '線寬以裝置像素為單位而非 CSS px：單一髮絲線 token 在 1 倍螢幕 1px、2 倍 .5px、3 倍 1/3px（resolution media query 切換），任何螢幕都剛好點亮一排實體像素；凡是拿線寬去算位置的地方（內層面板 inset、漸層環 padding、box-shadow 環 spread）只准吃 token —— 這些不像 border-width 會被瀏覽器進位到整數裝置像素，字面 .5px 會在 1 倍螢幕糊邊、在 3 倍螢幕露出縫；線重只有兩種（髮絲線＝1 裝置像素、分界線＝1 CSS px），元件不收自訂線寬；線色半透明讓同一個 token 疊在任何一層都亮一階，控制項外框另用 ≥3:1 實色；焦點不用髮絲線；forced-colors 下髮絲線回到 1px；線也可以畫在偽元素上（1px border 乘上 1/DPR 的縮放 token、transform-origin 釘在線所在的那一邊 ⇒ 可縮排、不佔版面；四邊圓角框用放大 1/scale 倍再縮回）；取代全站寫死 1px（高 DPR 螢幕線太粗）與寫死 transform: scaleY(.5)＋中心原點的偽元素 hack（1 倍螢幕半深、2 倍螢幕跨兩排各半深、3 倍 1.5 排）' },
  /* underline-coded（2026-11-19 新增，第 1 份 ux.redhat.com/foundations/interactions/links → bundle dash-inline）
     量到的缺口（bash scripts/_gap-2026-11-19.sh CG 重跑，95 bundle / 106 capture）：
       text-decoration 帶 wavy|dotted|dashed|double  bundle=2　capture=111（redhat 22、supabase 8、monocle 7、chain-brake 5、va 4…）
     選站（G-203：只認真瀏覽器實例）：node scripts/_deco-live-2026-11-19.mjs 掃 26 站（--self-test 正向控制 DEC=4 NONSOL=3 先過），
       可見元素 computed 線型非 solid 且成規則的只有 Red Hat 系（ux.redhat.com 15/15 dashed、redhat topics 28/29、blog 23/24）；
       gov.uk 78／smashing 91／css-tricks 32／MDN 40 全 solid；tailwind 文件 5 種只是示範；FT／W3C 只有 abbr dotted。
       同晚另量到但沒開的：font-variant-emoji b=0／c=54（oatly 單站 48，G-20）、:fullscreen／:modal b=0／c=46（aeon 23）、zoom b=0／c=18。
     ⚠ 與 glyph-stroked 的分界：那類是字形本身的描邊；這類是字下面那條線的規則。
     ⚠ 與 device-hairline 的分界：那類問線寬的單位；這類問底線「出現在哪、長什麼樣、狀態怎麼變」。 */
  'underline-coded':    { target: 2, desc: '底線是有規則的語意通道而非連結的預設樣式：畫不畫底線由連結出現的位置決定（夾在句子裡、旁邊有非連結文字才畫；導覽、麵包屑、卡片連結清單、帶箭頭的 CTA 不畫，且各自有不靠顏色的線索）；線型（solid／dashed／dotted／wavy／double）是有名字的角色 token，元件不收自訂線型；底線色與字色是兩個 token（預設底線低一階、作用中才跟上字色）；粗細固定、偏移用 max(固定下限, em) 隨字級長；狀態變化動的是底線（顏色、偏移），過場只列這幾個屬性、reduced-motion 關掉；只寫長寫屬性不用 text-decoration 簡寫；forced-colors 下線型差異保留（顏色被系統色抹掉時唯一的區分）；取代全站 a { text-decoration: underline } 一刀切與「hover 才出現底線」' },
  /* visually-hidden（2026-11-21 新增，第 1 份 design-system.service.gov.uk/styles/layout → bundle unseen-cue）
     量到的缺口（bash scripts/_gap-2026-11-21.sh DC 組，97 bundle / 108 capture）：
       clip: rect(  bundle=1　capture=270（linear 22、oatly 21、primer 12、ibm 10、gov-uk 10…）
     bash scripts/_vh-bundles-2026-11-21.sh：既有 60 份 bundle 的 skip link 全是 top:-60px 離屏樣板，clip 型與「聚焦還原」變體 0。
     選站（G-203：只認真瀏覽器實例）：node scripts/_vh-live-2026-11-21.mjs --self-test 掃 30 站，
       GOV.UK Design System VH=21／clip 20／nowrap 20／聚焦還原 1/1；Wikipedia 20 但新舊寫法混用；apple 40 但 nowrap 0、無聚焦還原。
     ⚠ 與 presence-driven 的分界：那類問「裝飾跟著內容有無出現」；這類問「元素在，但只給聽的人」。
     ⚠ 與 part-exposed 的分界：那類問樣式邊界；這類問無障礙樹與畫面的落差。
     第 2 份（2026-11-22，en.wikipedia.org/wiki/Typography → bundle tucked-label）：補第 1 份沒有的圖示按鈕名稱 ——
       名字寫在按鈕裡（第二個 span），父層修飾類 + `> span + span` 決定藏不藏；Codex mixin 只有 position !important、沒有 clip-path／nowrap，
       所以 desc 的「全部 !important、clip-path、nowrap」改寫成第 1 份的做法而非分類必要條件（_wh-orig-2026-11-22.mjs）。 */
  'visually-hidden':    { target: 2, desc: '看不見但念得到的字只有一種寫法、而非各元件各藏各的：全 bundle 只有一份隱藏宣告（一支工具類，或一串角色選擇器共用同一條規則；absolute＋1px＋overflow:hidden＋clip＋user-select:none，至少 position 是 !important 讓元件贏不了它）；圖示按鈕的名字寫在按鈕裡、「只剩圖示」是修飾類，名字只有一個來源（不另寫 aria-label，title 只當描述）；可聚焦的元素用另一支只在 :not(:focus):not(:active) 時隱藏的變體（skip link、回到頂端），還原出來的樣子就是焦點色、在文件流裡展開而不是浮出來，落點 tabindex=-1 不畫框；隱藏的字只補「看得到的人從版面就懂、聽的人聽不到」的那一段 —— 重複連結的上下文尾巴（十幾顆一樣的「另開新分頁」各自是哪一個）、地標的標題、搜尋框的標籤、先空著等事件才填字的 aria-live；元件不收 class／hidden 參數，要藏哪段由角色決定；取代 display:none／visibility:hidden（整個從無障礙樹拿掉）、opacity:0（仍佔版面）、top:-60px 離屏的 skip link' },
  /* direction-mirrored（2026-11-23 新增，第 1 份 apple.com/ae-ar → capture flip-axis → bundle edge-swap）
     重開 BACKLOG 10-19 X 叢集（書寫方向鏡像：當時 _cand-mirror 以 [dir] 選擇器數計分，最高分 aljazeera 是「寫兩遍」）。
     本輪改量相反的東西：_cand-rtl-2026-11-23.mjs（fetch 20 站：邏輯屬性比例、方向分支裡放的是物理複製還是翻面／位移）
     ＋ _rtl-live-2026-11-23.mjs（真瀏覽器 8 站，self-test 2/2）：只有 apple ae-ar／il 有方向 token 層（TOK 13／頁上 23 元素吃 token）；
     haaretz 邏輯比例 .89 但 atomic hash、ikea 一半物理複製、aljazeera 197 條物理分支。⚠ MIRROR（切 dir 會不會翻）全部 ≈1，分辨不出做法。
     ⚠ 與 vertical-writing 的分界：那類換座標軸（直排）；這類沿縱軸翻面。與 cjk-line-breaking：那類問斷行。
     第 2 份候選空洞：數字／型號在 RTL 句子裡的 bidi 隔離（apple 首頁 0 實例）、伺服器端翻檔（Wikipedia CSSJanus）、希伯來文（非連寫字，letter-spacing 不必歸 0）。 */
  /* 2026-11-24 第 2 份 careem.com/ar-AE → capture careem-dir → bundle turn-signal（滿額 2/2）。
     第 1 份 desc 的「token 宣告在每個帶 dir 的元素上」「元件 CSS 沒有 [dir] 分支」是 edge-swap 的做法；
     turn-signal 的方向分支是元件旁的 :dir(rtl)（偽類看元素自己的方向，孤島不必重設）⇒ desc 改寫成兩份都成立的版本：
     分類的必要條件是「方向差異只以 token 表達、分支只換 token 值」，token 放哪（全域 [dir] 或元件旁 :dir()）不是。 */
  'direction-mirrored': { target: 2, desc: '版面跟著書寫方向鏡像、而非寫死左右再為 RTL 抄一份：起點終點全寫邏輯屬性（padding-inline、inset-inline-end、text-align: start、margin-inline-start: auto），瀏覽器依 dir 自己翻；邏輯屬性碰不到的地方吃方向 token、方向分支只換 token 的值不放其他宣告 —— 位移／陰影的 X 與圖示翻面寫成「數值 × ±1」、漸層與遮罩角度（linear-gradient 沒有 to inline-start）換 90↔270deg、clip-path 多邊形每個 X 寫成 50% + (x − 50%) × ±1 用一個公式產出兩個方向的鏡像、env(safe-area-inset-*) 與 transform-origin 這類只有 left／right 的值由 start／end token 對調；token 可以集中宣告在每個帶 dir 的元素上（[dir] 屬性，孤島自己重設一次），或就近寫在元件旁的 :dir(rtl)（偽類看元素自己的方向，RTL 頁裡 dir=ltr 的孤島不必重設就不中）；元件與 JS 不收方向參數、不讀 direction（捲動位置用 Math.abs(scrollLeft)、上下一個用 scrollIntoView inline:start），同一份輸出放進 rtl 或 ltr 就是彼此的鏡像；只有指向起點／終點的圖示翻面，放大鏡、地球、關閉、播放永遠不翻；字距與字族跟語言走不跟方向走（:lang(ar) 才歸零字距、才加阿拉伯文後備）；取代 [dir=rtl] 選擇器逐條把 left 改 right 的「寫兩遍」、一條 [dir=rtl] svg { scaleX(-1) } 把所有圖示一起翻、以及 Tailwind rtl: 變體裡 [dir=rtl] * 那一支（孤島裡的子孫照中）' },
  /* height-gated（2026-11-25 新增，第 1 份 apple.com/apple-vision-pro → capture short-fold → bundle pin-yield）
     11-24 配額全滿 ⇒ _gap-2026-11-25.sh 第十三組新軸 DE～DN：@media 高度查詢 bundle 0／capture 257（多站）。
     _hq-live-2026-11-25.mjs（真瀏覽器 40 站，self-test 2/2）：只有 apple AVP（SITES 8，矮視窗 hero 放棄 sticky）、apple 首頁（:root 高度 token）、
     neumorphism.io（矮視窗壓縮）有「頁上選得到元素且 TALL／SHORT 會分支」的高度規則；patternfly 的 sticky-on-*-height 修飾類在樣式表、兩頁都沒用。
     ⚠ 與 scroll-boundary 的分界：那類問捲動邊界（overscroll／snap 停點）；這類問「視窗高度夠不夠」決定版面怎麼排。
       與 fluid-intrinsic：那類是連續縮放（clamp）；這類是門檻式分支（夠高才釘、才展開）。
     第 2 份候選空洞：高度斷點做成設計系統 token＋修飾類（PatternFly sticky-top-on-{sm…2xl}-height，要找有用的頁）、
       :root 依「寬×高」視窗類別換尺寸 token（apple 首頁 largetall／mediumtall）、矮視窗壓縮而非放棄（neumorphism.io）。 */
  /* 2026-11-26 第 2 份 patternfly.org page react-demo「Sticky section breadcrumb (with breakpoints)」→ capture room-rung → bundle headroom-rung（滿額 2/2）。
     第 1 份 desc 的「視窗高度 ≤ 地板就放棄」「門檻＝地板」是 pin-yield 的做法（單頁地板、max-height）；
     headroom-rung 是設計系統的高度尺標（sm 0／md 40rem／lg 48rem／xl 60rem／2xl 80rem）＋元件修飾類、mobile-first min-height「夠高才獲得」
     ⇒ desc 改寫成兩份都成立的版本：必要條件是「門檻看視窗高度、寫一處、分支只換 token、元件與修飾類沒有高度 @media、JS 不讀高度」，
       門檻來自頁面地板還是系統尺標、方向是放棄還是獲得，不是。 */
  /* count-adaptive（2026-11-27 新增，第 1 份 www.ikea.com/us/en/ → capture bento-count）
     11-26 配額全滿 ⇒ _gap-2026-11-27.sh DO～DT：:nth-last-child( bundle 0／capture 172、:nth-last-child(n+K) 0／26、
       :first-child:nth-last-child( 0／20、:only-child 2／292（多站）。
     _qq-live-2026-11-27.mjs（真瀏覽器 70 站，self-test 2/2；主指標 DISC＝拿掉數量偽類後同一個基底選得到更多元素 ⇒ 頁上真的依數量挑人）：
       DISC>0 且有版面屬性的只有 ikea us（bento 依 2／3／4／5 張換 grid-template-areas）、cnn（container_standard 依項數換欄）；mantine DISC 1 只換 cursor。
     ⚠ 與 presence-driven 的分界：那類問「有沒有內容」（:empty）；這類問「有幾個」。與 grid-composed：那類問格線怎麼切；這類問「誰決定用哪一種切法」。 */
  /* 2026-11-29 第 2 份 www.cnn.com .container_standard → capture standard-count → bundle tally-column（滿額 2/2）。
     第 1 份是「剛好 N」（:has(> :nth-child(N):last-child) 各一張模板）；第 2 份是「至少 N」（:has(> :nth-child(2))、(3) 門檻由小到大疊）
     ＋最後一列奇偶／餘數補滿（:last-child:nth-child(2n)／3n／3n+4）。desc 原本就寫了兩種，不改。 */
  'count-adaptive':     { target: 2, desc: '版面依兄弟元素的數量分支、而非由 JS／模板數完項目再加 class（items-3、grid-cols-${n}、is-single）：容器用 :has(> :nth-child(N):last-child)（剛好 N 個）、:has(> :nth-child(N))（至少 N 個）或子項用 :first-child:nth-last-child(N) ~ * 判斷數量，分支只換一組版面 token（grid-template-areas、欄數、卡片比例、哪一格放大）；只有一個時收掉只為「多個」存在的裝置（:only-child 的輪播點點、分隔符、上一張下一張）；清單過長時只留最後幾個（:nth-last-child(-n+K) 的麵包屑）；同一份 markup 塞 1～N 個子項都有預先設計好的樣子，沒有「第 N+1 個掉到下一行孤零零」的狀態；取代「CMS 欄位決定 layout 名稱、前端 switch(items.length)」與「每種數量各一個元件變體」' },
  'height-gated':       { target: 2, desc: '版面決策以視窗高度為門檻、而非只看寬度：釘住（sticky，釘在視窗或捲動容器）、蓋上來的捲動敘事、展開的留白或工具列只在「視窗夠高」時才給；門檻可以是這一頁構圖的地板（地板由寬度層決定，視窗高度 ≤ 地板就放棄 —— 舞台變成固定高度的一般區塊、下一段不再蓋上來、跑道歸零），也可以是設計系統的一組高度尺標（跟寬度尺標同名不同數，元件用修飾類宣告自己要哪一層，mobile-first 的 min-height 夠高才獲得釘住）；門檻數字只寫一處並與 token 同數（@media 裡不能用 var()，所以門檻與 token 互相比對）；高度分支只換 token 的值（position、top、區塊高、overlap、遮罩長度、文案間距、或每層一組 0／1 開關），元件與修飾類沒有高度 @media；釘住才有的裝飾（陰影、內距、z-index）跟同一個開關走；元件 JS 不收 height／pinned 參數也不讀 innerHeight（不在 JS 再算一次高度層）；越矮越要保住可讀性（遮罩加長、間距收緊、工具列收成一顆鈕）；取代「只有寬度斷點、在矮視窗（橫向手機、小筆電、瀏覽器開半屏）把 100vh 的 sticky 舞台或多條 sticky 列硬塞進去」與「每個元件各寫一條 height 查詢、門檻各自漂移」' },
  /* focal-framed（2026-11-30 新增，第 1 份 theme-ritual-demo.myshopify.com → capture ritual-focal → bundle subject-hold）
     11-29 配額全滿 ⇒ _gap-2026-11-30.sh：object-position b=6（relay-passage／transit-sequence 附帶）／c=198、image-set( b=0／c=17
       （10-19 _gap2 AB 組「媒體的構圖控制」量過、從沒實測）。
     _fp-live-2026-11-30.mjs（真瀏覽器 57 頁，self-test 3/3；主指標 DIST＝被裁的圖裡 object-position 相異值數）：
       新聞 20 站 FOCAL 全 0（裁切在伺服器端 <picture>，cnn PICT 333、guardian 662 ＝ 要取代的做法）；supabase／sanity DIST 1（全站一條）；
       Shopify Dawn DIST 2（banner inline）；Horizon 家族每張圖 inline --focal-point＋--ratio、樣式表 object-position: var(--focal-point) ← 選 Ritual（layered 三張各自焦點）。
     ⚠ 與 fluid-intrinsic 的分界：那類問尺寸怎麼連續縮放；這類問「框變了，圖裡要看的那一點去哪」。與 count-adaptive／grid-composed：那兩類決定框的位置與大小；這類決定框裡露出圖的哪一塊。
     第 2 份候選空洞：image-set()／srcset 的解析度選擇（本份沒收）、background-image 的焦點（background-position 讀 token，原站 swatch 有一條）、
       焦點跟著斷點換（窄層另一個焦點，<picture> 的 CSS 版）、影片 poster 與影片同焦點。
     2026-12-01 第 2 份 ashgrove.bdgr-demo.co.uk（Badger Commerce Atelier on Nova）→ capture ashgrove-focal → bundle focus-step（滿額 2/2）：
       焦點的表示法換成量化 class（fs-fx-NN fs-fy-NN，每軸 21 格，＝原站 nova-focal-x/y-NN 42 條）、背景圖也走同一對變數（讀取端兩條：
       object-position 與 background-position）、@property inherits:false 讓「class 放外框」不往下傳。desc 寫「一條規則交給 object-position」
       ⇒ 第 2 份是兩條（多一條 background-position），屬同一個維度的延伸，desc 不改。 */
  'focal-framed':       { target: 2, desc: '圖片的取景＝框的比例 × 這張圖自己的焦點，兩件事分開存、而非每個斷點各裁一張圖或元件各寫一條 object-position: top／center 猜主體在哪：框比例是版面的 token（元件只挑「用哪一個」，沒挑就退回素材自己的比例，讓還沒載入的圖與影片先佔好位置）；焦點是每張圖帶著的資料（一個百分比座標，寫在那張圖或它的框上），全系統只有一條規則把它交給 object-position（object-fit: cover），元件 CSS 不寫 object-position 也不寫死比例數字；因為 object-position 的百分比是「圖上的 p% 對齊框上的 p%」，焦點在任何框比例下都落在框的同一個百分比位置、永遠在框內 —— 同一個檔放進直式卡片、方形、超寬橫幅、會伸縮的面板，主體都在；沒設焦點的圖退回 50% 50%；元件 JS 不讀圖的固有尺寸、不算裁切、不寫 inline style；取代 <picture> 每個斷點換一張裁好的圖、CDN 依比例在伺服器端裁、以及全站一條 object-position: top' },
  /* 2026-12-02 開分類（G-19／G-25：配額全滿 ⇒ 量缺席維度）。
       _gap-2026-12-02.sh：color-gamut／display-p3 bundle=6（snap-compass 5 附帶、fluid-measure 1）／capture=1756。
       _gm-live-2026-12-02.mjs 真瀏覽器 20 站（self-test 3/3，主指標 FLIP＝srgb／p3 模擬下上色 computed 值不同的元素數）：
       resend.com FLIP 521／GATE 36／GVARS 432／GPROPS 0、radix-ui.com/colors 1460（palette 文件頁，網域已被 radix-input 用過）、
       open-props 124、nextjs 3；tailwind／shadcn／evilmartians 用 oklch 不分級（FLIP 0 或來自 DOM 變動）。第 1 份 resend.com。 */
  'gamut-graded':       { target: 2, desc: '顏色依螢幕色域分級、而非全站只寫一組 sRGB 或直接寫廣色域值讓瀏覽器自己壓：sRGB 是地板（每個色 token 先有一個 sRGB 值，任何螢幕都畫得出來）、廣色域是升級（@media (color-gamut: p3) 只重新宣告 token 的值，元件 CSS 一條都不進分級、不寫 color(display-p3)／oklch() 字面值）；升級值與地板值是同一個色的兩種表示（換回 sRGB 後差距很小；真的超出 sRGB 的集中在高彩度的強調色與狀態色，中性灰差距最小）；透明度階（a1～a12）的升級值連 alpha 一起換（不是只把 RGB 換成 P3、alpha 照抄）；@media 外面再包一層 @supports，條件是升級值的寫法（color(display-p3 …) 或 oklch(…)）（自訂屬性不在解析時驗值，不認得 color() 的瀏覽器會拿到算不出來的值、退成繼承值而不是地板）；角色 token 宣告在每個主題 class 上（var() 在宣告處就解析，只寫 :root 的話主題孤島拿到的是根上的值）；淺深主題 × 兩個色域是四組值、同一個 token 名；實心色階（-50～-950）只分級 sRGB 畫不出來的那幾階（升級值換回 sRGB 必須超出 [0,1]，否則兩種螢幕拿的是兩個色），分級寫在色盤上面的別名層、色盤（hex）私有不被元件直接讀（讀色盤的地方永遠不升級）；取代「設計稿是 P3、程式寫 hex」讓廣色域螢幕看到的比設計稿灰，與「全站寫 color(display-p3)」讓 sRGB 螢幕被瀏覽器裁切成不一致的色' },

  /* 2026-12-04 開分類（G-19／G-25：配額 52 類全滿 ⇒ 量缺席維度）。
       _gap-2026-12-04.sh：mask-composite bundle=1（device-rule 一個元件附帶）／capture=104（linear 59、resend 14、vercel 9、linear-hairline 8、primer 3）。
       _mr-live-2026-12-04.mjs 真瀏覽器 45 站（self-test 3/3，主指標 RING＝mask-composite 非 add ＋ ≥2 層 ＋ content-box／padding-box 的盒子）：
       raycast.com 40（GRAD 40／RAD 40／TOKR 0）、inngest 7、sentry 4（TOKR 16）、stripe 4、modal 4、prisma 3、linear 3（網域已用）；其餘 0。第 1 份 raycast.com（rim-cut）。
     2026-12-05 第 2 份 sentry.io → capture sentry-ring → bundle sweep-rim（滿額 2/2）：補第 1 份「顏料沒有語意」的空洞 ——
       色標 token（sunrise／dusk／gold，原站逐字）＋表面 [data-surface] 指派角色 near／far，環讀 near、主按鈕掃入讀 near、次按鈕掃入讀 far；
       漸層在讀取端組（::before／::after 自己寫 linear-gradient(角度, var(--sw-near))），不在根上組好；hover 環讓位、::after clip-path 掃入。
       仍是同一個維度（一條挖空遮罩、元件只換 token、環是獨立一層），desc 不改。 */
  'mask-ringed':        { target: 2, desc: '框不是 border，是一層遮罩合成挖出來的環：宿主的偽元素填滿顏料（漸層）、padding 當環寬、兩層遮罩（只蓋 content-box 的一層 exclude 蓋整個盒子的一層）把中央挖掉，border-radius: inherit 讓環跟著宿主的圓角走（border-image 會讓圓角失效）；全系統只有一條挖空遮罩宣告，元件只換 token —— 環寬、顏料、出現時多亮 —— 不重寫遮罩；環是獨立的一層，所以狀態變化動的是那一層的 opacity（實心框無法過場到漸層：平時實心框、hover 框變透明＋環淡入在同一位置），宿主自己有實心框時環往外蓋到框的外緣；pointer-events:none 不吃點擊；forced-colors 下環關掉、改由宿主畫系統色的框；同一套遮罩合成的另一種用法（兩條淡出取 intersect）與環分開寫；取代每個元件各寫一份 mask＋寫死漸層（同一件事寫成 padding 環與透明 border 環兩種做法）、border-image（沒有圓角）、以及兩層 div 疊出來的假邊框' },

  /* 2026-12-06 開分類（G-19／G-25：--quota 印「全部滿額」、未定義分類區只有 unclassified／neobrutalism／framer-agency（12-04 BACKLOG 已記「未定義分類無漏登記」）⇒ 量缺席維度）。
       _gap-2026-12-04.sh 重跑：text-decoration-line: line-through bundle=1（verdant-form 一個元件附帶）／capture=124（dropbox 28 全是 utility class、ashgrove-focal 10、monocle 9、bento-count 6）。
       capture 原文兩種語意：被取代的舊價（ashgrove compare-price、bento-count .listing-price--comparison、monocle jetpack price-regular）、
       不能選的選項（ashgrove .bdgr-slots__window.is-full、variant pill sold out、chain-brake disabled）。
       _lt-curl-2026-12-06.sh（文字層）：theme-dawn-demo.myshopify.com <s> 9、visually-hidden 90、sold out 7；product 頁 curl 被 429 擋。
       _ds-live-2026-12-06.mjs 真瀏覽器 4 頁：Dawn 首頁 3 條舊價、product 頁舊價＋售完 pill 3～7 個，全部配 visually-hidden 文字；
       forced-colors 下「已選取＋售完」pill 的底線被刪除線蓋掉。第 1 份 theme-dawn-demo.myshopify.com → capture dawn-strike → bundle void-mark。
     2026-12-07 第 2 份 www.w3.org/TR/webrtc/ → capture webrtc-amend → bundle amend-line（滿額 2/2）：補第 1 份的空洞（BACKLOG 12-06 第 2 份表第一列）——
       文件修訂的 <del>／<ins> 成對：curl 掃 9 個 W3C TR 頁只有 webrtc 有（del 191／ins 268、candidate correction 25／addition 16）；
       _wa-orig-2026-12-07.mjs 真瀏覽器：base.css 的 .correction del { dotted } 因標記框是內容的兄弟 ⇒ 0/459 套到；del／ins 無障礙名稱空字串；
       單一檢視時留下的一邊仍是綠字虛底線；34 組檢視切換沒有群組名。
       同一個維度（刪除線是語意、線不進無障礙名稱、意思另成文字），desc 補一句第二種用法。 */
  'strike-voided':      { target: 2, desc: '刪除線是語意、不是裝飾：一條線只說「這個值／這個選項現在不成立」—— 被取代的舊值（舊價格，<s>）與不能成交的選項（售完的規格，仍可被選取以便看到售完狀態）；全系統只有一條規則宣告 line-through，兩種作廢只差一個透明度 token，線色跟字色（currentColor）、線寬是 token 隨字級走（em，有 1px 下限）；作廢色在讀取端組（rgb(var(--fg) / var(--alpha))，不在根上組好，巢狀深色區塊自己換色），填色底上（已選取的 pill）作廢字讀底色三元組；透明度是方案（color scheme）的 token —— 中明度底與反白填色要各自拉高，逐對量對比；線只給眼睛，意思一律另寫成看不見的文字（Regular price／Variant sold out or unavailable），線不進無障礙名稱；選取與作廢不共用 text-decoration 通道（forced-colors 下選取用框，不然「已選取＋售完」的底線會被刪除線蓋掉）；作廢層不靠權重贏：元件放進 cascade layer、作廢規則不分層；按鈕「Sold out」是動作做不了、不是值作廢，不畫線；取代每個元件各寫一次 line-through＋各自寫死透明度、只靠變淡（forced-colors 下會被拉回同色）、以及只有線沒有文字的作廢；第二種用法（amend-line）：文件修訂的 del／ins 成對 —— 刪除穿過、加入在下，修訂狀態只寫在包住整個修訂的區塊上（同一個屬性決定線樣式 solid·dashed／dotted／double 與念出來的字），意思由 ::before／::after 從 token 生成（機器產生的 diff 無法逐一手寫），單一檢視時拿掉的一邊消失、留下的一邊變回普通文字' },

  /* 2026-12-08 開分類（G-19／G-25：--quota 印「全部滿額」⇒ 量缺席維度）。
       _gap-2026-12-04.sh 重跑：`list-style-type 字串` bundle=0／capture=29（bootstrap-zindex 8 多為 ""、dropbox "• "、vercel "— "／"▲"、
       planetscale-gamut 巢狀 "* "→"- "、webrtc-amend "↪ "、stroke-ink "» "）；`::marker` bundle 側只有 3 處。
       _mg-curl-2026-12-08.sh（文字層，98 站；正向對照 planetscale LSS 3＝capture 3）：多數站 0；有字串記號的 ia.net（ul "– " 全站一條）、
       ishadeed.com（.content li "—"＋::marker 色分淺深）、fluent2；blog.master.dev 有 ::marker content 但網域已用。
       第 1 份 ia.net/topics/charts-and-tables → capture ia-marker → bundle dash-hang（左邊距＝記號字串在出貨字型的寬，像素量記號左緣＝段落左緣）。
       第 2 份（2026-12-09）lea.verou.me 首頁 → capture verou-marker → bundle ebb-numeral（記號色是自己的角色 token、隨位置淡出但有 ≥4.5:1 的地板；
       _mg2-curl-2026-12-09.sh 28 站：ishadeed 的 ::marker 色只在頁尾 3 個 li，不收）。 */
  /* 2026-12-10 開分類（G-19／G-25：--quota 印「全部滿額」⇒ 量缺席維度）。
       _gap-2026-12-04.sh 重跑：還沒開的 🔴 剩三條 —— `background-blend-mode` 0/28（G-20：多為 all:unset 展開值）、
       `:fullscreen`／`:modal` 0/48（aeon 23 條全是 Tailwind group-[:fullscreen] 工具類、dads 2 條是捲動鎖）、
       `cursor: url(` bundle=0／capture=28（codedex 11 ＝ NES.css、recursive.design 11、supabase／salt-zindex 第三方元件）← 開它。
       _cd-curl-2026-12-10.sh（文字層 26 站；正向對照 recursive.design CUR 26）：多數 0；NES.css 唯一把游標當系統 token
       （2 張圖、7/7 帶退回值、6/7 帶熱點）；recursive.design 網域已用（axis-recursive）。
       第 1 份 nostalgic-css.github.io/NES.css → capture nes-cursor → bundle pixel-glove
       （_nc-orig-2026-12-10.mjs：只畫了預設／可點兩個角色，文字框＝系統 I 字、disabled 鈕＝系統 not-allowed ⇒ 一頁兩套畫風；
        可讀的字 29 個 p＋35 個標題＋12 格表格是手套 ⇒ I 字整個消失；手套沒寫熱點 ⇒ 0 0 落在透明像素）。 */
  'cursor-drawn':       { target: 2, desc: '游標是畫出來的系統 token、不是一兩張裝飾圖：一個角色一個 token（預設／可點／文字／不可用…），token 是完整的 cursor 值 —— image-set(1x, 2x) ＋ 熱點 ＋ 同角色的系統關鍵字當退回值（圖載不到或被關掉時角色仍然對，不是一律 auto）；熱點從像素算（尖端那一點），不手打、不省略（省略＝0 0，常落在透明像素）；角色由元素與狀態決定（a[href]／button／:disabled／文字欄位），全系統一處指派，元件不寫 cursor；整組游標同一套畫法（只畫兩張、其他掉回系統游標＝一頁兩套畫風）；讀得到的字保留文字角色（不要讓裝飾游標把 I 字整個蓋掉）；使用者能關掉（data 屬性＋儲存）、forced-colors 自動退回系統游標 —— 讓 OS 的放大／反白游標設定生效；2x 圖是 1x 的最近鄰放大（像素風不內插）' },
  'marker-glyphed':     { target: 2, desc: '清單記號是排版決定、不是瀏覽器預設的圓點：記號是一個字串字符（list-style-type: "– "）或 ::marker 的內容，從 token 來、全系統一處宣告；記號左緣落在段落左緣（清單的左邊距就是記號字串在出貨字型裡的寬度，跟字串放在同一個 token 檔、換字型要重量；有序清單數字靠右對齊、一位數懸到段落左緣）；記號色／字重是 token（預設＝字色，要淡一點只改 token 不改元件）；清單的角色決定記號（無序用短破折、有序用數字、導覽與卡片清單不畫記號但保留清單語意）；::marker 只能用少數屬性，做不到的（定寬、對齊）改用 counter ＋ ::before；取代每個元件各寫 list-style:none ＋ ::before 假記號、左邊距手打一個「差不多」的值（跟記號寬度無關）、以及 list-style:none 讓 Safari 丟掉清單語意卻沒補 role=list；記號色也可以是自己的角色（不跟字色）而且隨位置變（越舊越淡），但淡出要用「近端色→遠端色」混色、遠端色本身過 AA，不是透明度歸零；位置變數只掛在要用的清單上，不對整頁每個元素宣告' },
};

const argv = process.argv.slice(2);
const has = f => argv.includes('--' + f);
const val = (f, d) => { const i = argv.indexOf('--' + f); return i >= 0 && argv[i+1] ? argv[i+1] : d; };

async function readJson(p) { try { return JSON.parse(await readFile(p, 'utf8')); } catch { return null; } }

/* ---------- 掃描實際狀態 ---------- */
const slugs = existsSync(CAPTURES)
  ? (await readdir(CAPTURES, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name)
  : [];

const items = [];
for (const slug of slugs) {
  const capDir = path.join(CAPTURES, slug);
  const sysDir = path.join(SYSTEMS, slug);
  const meta = await readJson(path.join(capDir, 'meta.json'));
  const report = await readJson(path.join(sysDir, 'report.json'));
  const draft = await readJson(path.join(sysDir, 'draft.json'));

  const hasCapture = existsSync(path.join(capDir, 'computed.json'));
  const hasDraft = !!draft;
  const hasDesign = existsSync(path.join(sysDir, 'DESIGN.md'));
  const hasReport = !!report;

  /* 🔴 終止狀態要用**聲明**，不能靠推斷（2026-09-09）。

     原本 stage 只有 captured / extracted / designed / verified 四級，
     全是「做到哪一步」的推斷。於是三種**本來就不會往下走**的資產
     只能顯示成「卡在 extracted」，看起來像積壓：

       omnira-about/works/contact  omnira-home 的證據頁（四頁一起抓才驗得出間距基數）
       excalidraw/charm-cli/gumroad 實測後否決（理由寫在 meta.note 裡）
       am-btn-probe                 臨時比對用

     ⚠ 我自己就被這個騙過：讀 stage 得出「9 站待拆」，
       讀 meta.note 才發現真正待拆的只有 2 站。
       **報表的詞彙不足，會讓看的人得到錯誤結論。**

     判準用 meta.json 的 lifecycle 欄位，不從 note 猜 ——
     猜會把「真的卡住但剛好寫了理由」的站一起藏起來（G-58 同型）。 */
  const lifecycle = meta?.lifecycle ?? null;

  let stage = 'unknown';
  if (lifecycle === 'reference') stage = 'reference';
  else if (lifecycle === 'rejected') stage = 'rejected';
  else if (lifecycle === 'scratch') stage = 'scratch';
  else if (hasReport) stage = 'verified';
  else if (hasDesign) stage = 'designed';
  else if (hasDraft) stage = 'extracted';
  else if (hasCapture) stage = 'captured';

  const ageDays = meta?.capturedAt
    ? Math.floor((Date.now() - new Date(meta.capturedAt)) / 86400000) : null;

  // 驗證是否有未解問題
  const openIssues = report?.issues?.length ?? null;

  items.push({
    slug,
    style: meta?.style ?? 'unclassified',
    title: meta?.title ?? null,
    url: meta?.sourceUrl ?? null,
    stage, ageDays, openIssues,
    scores: report?.scores ?? null,
    // 拆解時的可疑訊號，curator 應該回頭看
    warnings: draft?.warnings ?? [],
    /* ⚠ 輸出端用了 lifecycleReason，這裡必須填 —— 否則永遠 undefined，
       等於白寫（今天已犯過兩次：fonts.css 沒 @import、旗標沒傳進 capture()）。
       理由取自 meta.note，那是當初否決／標記時就寫下的原文。 */
    lifecycleReason: lifecycle
      ? (meta?.note ? String(meta.note).slice(0, 96) : '（無理由，meta.note 是空的）')
      : null,
    palette: (draft?.palette ?? []).slice(0, 6).map(p => p.hex),
    themeMode: draft?.theme?.mode ?? null,
    /* 🔴 G-100 ③：量測規則的版本。沒有這個欄位 ＝ v1（2026-09-11 之前產的）。
       v1 與 v2 的 spacing.baseConfidence 意義不同：
       v1 測不到時給一個低分（0.1），v2 給 null 並標 measured:false。
       **拿兩版的數字互比會得出錯誤結論**，所以要看得見。 */
    extractorVersion: draft ? (draft.extractorVersion ?? 1) : null,
    spacingMeasured: draft?.spacing
      ? (draft.spacing.measured ?? (draft.spacing.base != null))
      : null
  });
}

/* ---------- 合成款 bundle ----------
   ⚠ 有些風格的識別度不在 CSS 裡（手繪／插畫風），拆解流程做不出來，
     改成「驗證技法 → 合成系統」。這種 bundle 沒有 captures/ 也沒有
     systems/，只有 bundles/<name>/synthetic.json 標明來源。

     不納入掃描的話，配額會永遠顯示缺口 —— 明明東西已經做出來了。 */
const BUNDLES = path.join(ROOT, 'bundles');
const bundleDirs = existsSync(BUNDLES)
  ? (await readdir(BUNDLES, { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name)
  : [];
for (const name of bundleDirs) {
  const syn = await readJson(path.join(BUNDLES, name, 'synthetic.json'));
  if (!syn) continue;
  items.push({
    slug: name,
    style: syn.style ?? 'unclassified',
    title: syn.title ?? name,
    url: null,
    stage: 'synthetic',
    ageDays: null,
    openIssues: syn.openIssues ?? 0,
    scores: null,
    warnings: syn.warnings ?? [],
    palette: syn.palette ?? [],
    themeMode: syn.themeMode ?? null,
    synthetic: true,
    basis: syn.basis ?? null
  });
}

/* ---------- 🔴 抽取器版本稽核（G-100 ③） ----------
   量測規則改版後，舊 draft 的數字意義跟新的不一樣。
   最危險的不是「版本不同」，是**沒有人知道版本不同**，
   於是拿 v1 的 baseConfidence=0.1 跟 v2 的 null 放在同一張表上比。

   ⚠️ 這裡只**報告**不阻擋 —— 舊 draft 本身沒壞，
   它只是用舊規則算的。要比較或重算時才需要知道這件事。 */
const byVersion = {};
for (const it of items) {
  if (it.extractorVersion == null) continue;      // synthetic / 無 draft
  /* ⚠️ unclassified ＝ 已否決或臨時比對（utopia-fyi / gumroad 等），
     extract.mjs --all 依規則就會跳過它們（見 extract.mjs 的三處判準）。
     它們永遠停在舊版是**正確行為**，不是分裂 —— 報進來只會製造假警報，
     而假警報會讓真警報被忽略。 */
  if (it.style === 'unclassified') continue;
  (byVersion[it.extractorVersion] ||= []).push(it.slug);
}
const versionSplit = Object.keys(byVersion).length > 1;
const extractorAudit = {
  current: 2,                                      // 與 extract.mjs 的 EXTRACTOR_VERSION 同步
  byVersion,
  split: versionSplit,
  stale: (byVersion[1] || []),
  note: versionSplit
    ? `🔴 ${(byVersion[1] || []).length} 份 draft 仍是 v1（測不到時給低分而非 null），`
      + `${(byVersion[2] || []).length} 份是 v2。`
      + `**不要把兩版的 baseConfidence 放在一起比** —— 意義不同。`
      + `要統一請重跑 extract.mjs --all（capture 不受影響）`
    : '全庫同一個抽取器版本'
};

/* ---------- 配額稽核 ---------- */
const byStyle = {};
for (const it of items) (byStyle[it.style] ||= []).push(it.slug);

const quotaRows = Object.entries(QUOTA).map(([style, q]) => {
  const have = (byStyle[style] || []).length;
  return { style, have, target: q.target, gap: Math.max(0, q.target - have), desc: q.desc, slugs: byStyle[style] || [] };
});
const unclassified = Object.entries(byStyle)
  .filter(([s]) => !(s in QUOTA))
  .map(([s, v]) => ({ style: s, slugs: v }));

/* ---------- 重複偵測：色票高度重疊 + 同主題模式 ---------- */
function paletteOverlap(a, b) {
  if (!a.length || !b.length) return 0;
  const setB = new Set(b);
  return a.filter(h => setB.has(h)).length / Math.min(a.length, b.length);
}
const dupes = [];
for (let i = 0; i < items.length; i++) {
  for (let j = i + 1; j < items.length; j++) {
    const A = items[i], B = items[j];
    if (!A.palette.length || !B.palette.length) continue;
    const ov = paletteOverlap(A.palette, B.palette);
    if (ov >= 0.6 && A.themeMode === B.themeMode) {
      dupes.push({ a: A.slug, b: B.slug, overlap: +(ov * 100).toFixed(0), note: '色票高度重疊且同明暗模式' });
    }
  }
}

/* ---------- 過期 ---------- */
const staleDays = parseInt(val('stale', '180'), 10);
const stale = items.filter(i => i.ageDays != null && i.ageDays > staleDays);

/* ---------- 交付物索引（bundle / 動作層）----------
   🔴 為什麼要放進 catalog（2026-09-09 加）：

   catalog/index.json 是 claude-design 挑主題時唯一讀得到的機器索引。
   在此之前它只有 slug/style/title/sourceUrl/stage/openIssues 六欄 ——
   **完全沒有欄位描述「這個主題有什麼交付物」**，
   於是套用主題時無從得知有沒有 bundle、有沒有動作層，
   動畫永遠要人工翻 README 才知道存在。

   ⚠ **不做 capture → bundle 的名稱對應。**
     實測 32 個 bundle 與 37 個 capture **零個同名**
     （bundle 用風格名 `doodle-frame`，capture 用來源名 `papercss`）。
     試過兩種啟發式都不可靠：
       · 抓 README 第一個網址 → aurora-glass / cli-native / geist-precision
         全部回 fonts.google.com（字型 import 排在最前面）
       · 抓「拆解自」那一行 → 32 份裡 8 份沒有這行
     模糊匹配會產生「看起來對、但不知道哪裡錯」的索引，
     而且錯了沒有訊號 —— 正是本檔案其他教訓一直在防的東西。

   **改用的做法：bundle 自己就是一筆 catalog 條目**（stage: 'bundle'），
   不掛在任何 capture 底下。bundle 才是 claude-design 真正消費的東西，
   capture 只是它的原料。這樣完全不需要對應表。

   ⚠ 這些條目**只寫進 catalog，不進 items** ——
     items 會被拿去算風格配額，混進去會讓每種風格重複計數。 */
async function deliverablesFor(name) {
  const dir = path.join(BUNDLES, name);
  if (!existsSync(dir)) return null;

  const has = p => existsSync(path.join(dir, p));
  const out = {
    styles: has('styles.css') ? 'styles.css' : null,
    components: has('components/components.css') ? 'components/components.css' : null,
    js: has('components/components.bundle.js') ? 'components/components.bundle.js' : null,
    examples: existsSync(path.join(dir, 'examples'))
      ? (await readdir(path.join(dir, 'examples'))).filter(f => f.endsWith('.html'))
      : [],
    fontsEmbedded: existsSync(path.join(dir, 'assets', 'fonts'))
  };

  /* 動作層：選配，三層降級（tokens / css / gsap）。
     缺 motion/ 目錄就是 null —— 代表這份主題沒有動作語言，
     不是「還沒做」。兩者的差別由 README 說明，不在這裡臆測。 */
  const mdir = path.join(dir, 'motion');
  if (existsSync(mdir)) {
    const mfiles = await readdir(mdir);
    const durations = {};
    /* 時長直接從 tokens 檔讀，不要在這裡寫死 ——
       寫死就會跟 CSS 分岔，而且沒有任何訊號。 */
    const tk = path.join(mdir, 'motion.tokens.css');
    if (existsSync(tk)) {
      const src = await readFile(tk, 'utf8');
      /* ⚠ 先剝註解再比對：註解裡常寫著範例值與說明文字，
         不剝的話會把說明當成真的宣告（G-29 的教訓）。 */
      const clean = src.replace(/\/\*[\s\S]*?\*\//g, '');

      /* 🔴 只讀「基準值」，必須排除 @media 覆寫區塊。
         2026-09-09 實測踩到：第一版掃整份檔案，而
         @media (prefers-reduced-motion) 裡把每個時長都覆寫成 0.01ms，
         排在後面 → 後者勝出 → catalog 寫出
         { ui: "0.01ms", enter: "0.01ms", travel: "0.01ms" }。

         值完全合法、JSON 結構正確、沒有任何錯誤訊號，
         但語意整個相反：那是「關閉動畫」的值，不是這套系統的動作規格。
         claude-design 讀到它會以為這個主題的動畫快到看不見。

         做法：切掉第一個 @media 之後的所有內容再比對。 */
      const base = clean.split(/@media/)[0];
      for (const m of base.matchAll(/--([a-z0-9-]*dur[a-z0-9-]*)\s*:\s*([^;]+);/gi)) {
        durations[m[1].replace(/^[a-z]+-dur-/, '')] = m[2].trim();
      }
    }
    out.motion = {
      tokens: mfiles.includes('motion.tokens.css') ? 'motion/motion.tokens.css' : null,
      css: mfiles.includes('motion.css') ? 'motion/motion.css' : null,
      gsap: mfiles.includes('gsap.js') ? 'motion/gsap.js' : null,
      optional: true,          /* 不載入不影響版面，這是本庫的硬性約定 */
      durations
    };
  } else {
    out.motion = null;
  }
  return out;
}

/* 從 bundle README 取一行描述。取不到就 null，不要猜。 */
async function bundleTitle(name) {
  const rp = path.join(BUNDLES, name, 'README.md');
  if (!existsSync(rp)) return null;
  const src = await readFile(rp, 'utf8');
  const h1 = src.match(/^#\s+(.+)$/m);
  return h1 ? h1[1].trim() : null;
}

/* ---------- 同步 catalog（以實際檔案為準） ---------- */
const catalog = items.map(i => ({
  slug: i.slug, style: i.style, title: i.title, sourceUrl: i.url,
  stage: i.stage, openIssues: i.openIssues
}));

for (const name of bundleDirs) {
  catalog.push({
    slug: name,
    style: null,               /* 風格由對應的 capture 記錄，這裡不重複也不猜 */
    title: await bundleTitle(name),
    sourceUrl: null,
    stage: 'bundle',
    openIssues: null,
    deliverables: await deliverablesFor(name)
  });
}
await writeFile(CATALOG, JSON.stringify(catalog, null, 2));

/* ---------- 輸出 ---------- */
if (has('json')) {
  console.log(JSON.stringify({ items, quota: quotaRows, unclassified, dupes, stale, extractor: extractorAudit }, null, 2));
  process.exit(0);
}

if (has('quota')) {
  console.log('風格配額缺口\n' + '='.repeat(56));
  quotaRows.filter(r => r.gap > 0).forEach(r =>
    console.log(`  缺 ${r.gap}  ${r.style.padEnd(20)} (${r.have}/${r.target})  ${r.desc}`));
  const done = quotaRows.filter(r => r.gap === 0);
  if (done.length) console.log('\n已滿額：' + done.map(r => `${r.style}(${r.have})`).join(', '));
  process.exit(0);
}

/* ⚠ 新增 stage 一定要同步加進這張表，否則 STAGE_LABEL[stage] 是 undefined，
   下面的 .padEnd() 會直接讓整支腳本崩潰（加 synthetic 時踩過）。

   🔴 前四個是「做到哪一步」（會往下走），後三個是終止狀態（不會往下走）。
      兩者混在同一份清單裡看，會把終止狀態誤讀成積壓。 */
const STAGE_LABEL = { captured:'已存證', extracted:'已拆token', designed:'已寫DESIGN',
                      verified:'已驗證', synthetic:'合成款',
                      reference:'證據頁', rejected:'已否決', scratch:'臨時',
                      unknown:'?' };
/* 終止狀態：不列入「待處理」統計，也不該提示下一步 */
const TERMINAL = new Set(['reference', 'rejected', 'scratch', 'verified', 'synthetic', 'bundle']);
console.log('Design Library 狀態\n' + '='.repeat(62));
console.log(`共 ${items.length} 份資產\n`);

for (const it of items.sort((a,b) => a.style.localeCompare(b.style))) {
  const flag = it.openIssues ? ` ⚠ ${it.openIssues} 個未解問題`
             : ((it.stage === 'verified' || it.stage === 'synthetic') ? ' ✓' : '');
  const label = STAGE_LABEL[it.stage] ?? it.stage;
  console.log(`  [${label.padEnd(10)}] ${it.slug.padEnd(24)} ${it.style.padEnd(19)}${flag}`);
  if (it.synthetic) console.log(`               ↳ 合成款：非拆解自單一網站`);
  /* 🔴 終止狀態不提示下一步 —— 它們不會往下走。
     舊版只排除 verified/synthetic，於是「證據頁／已否決／臨時」
     照樣被印出「下一步：寫 DESIGN.md」，看起來像積壓的待辦。 */
  if (it.lifecycleReason) {
    console.log(`               ↳ ${it.lifecycleReason}`);
  }
  if (!TERMINAL.has(it.stage)) {
    const next = { captured:'node extract.mjs ' + it.slug,
                   extracted:'寫 systems/' + it.slug + '/DESIGN.md',
                   designed:'node verify.mjs ' + it.slug }[it.stage];
    if (next) console.log(`               ↳ 下一步：${next}`);
  }
  if (it.warnings.length) it.warnings.forEach(w => console.log(`               ⚠ ${w}`));
}

const gaps = quotaRows.filter(r => r.gap > 0);
console.log('\n配額缺口 ' + '-'.repeat(50));
if (!gaps.length) console.log('  全部滿額');
else gaps.forEach(r => console.log(`  缺 ${r.gap}  ${r.style.padEnd(20)} ${r.desc}`));

if (unclassified.length) {
  console.log('\n未定義分類 ' + '-'.repeat(48));
  unclassified.forEach(u => console.log(`  ${u.style}: ${u.slugs.join(', ')}`));
}
if (dupes.length) {
  console.log('\n疑似重複 ' + '-'.repeat(50));
  dupes.forEach(d => console.log(`  ${d.a} ↔ ${d.b} 色票重疊 ${d.overlap}%（${d.note}）`));
}
if (stale.length) {
  console.log(`\n超過 ${staleDays} 天未更新 ` + '-'.repeat(40));
  stale.forEach(s => console.log(`  ${s.slug} (${s.ageDays} 天) — 建議重抓確認原站是否改版`));
}
if (extractorAudit.split) {
  console.log('\n🔴 抽取器版本分裂 ' + '-'.repeat(42));
  console.log(`  ${extractorAudit.note}`);
  const v1 = extractorAudit.stale;
  console.log(`  v1 清單（${v1.length}）: ${v1.join(', ')}`);
}
console.log('\ncatalog/index.json 已依實際檔案狀態同步');
