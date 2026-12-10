---
version: alpha
name: Chain Brake
themeReinterpretation: false
description: '捲到底之後那個手勢給誰、捲軸出現時版面會不會跳 —— 這兩件事由 CSS 宣告而不是用 JS 攔事件。本份是 scroll-boundary 的第 1 份，維度為 2026-10-10 新增。這個維度與全庫既有五份碰捲動的 bundle 都不同：snap-compass 問捲動落在哪個點、agent-reel 問動畫進度綁捲動位置、relay-passage 問換頁的連續性、transit-sequence 問多段時間軸編排、scroll-cinema 問捲動當播放頭 —— 那五份問的都是位置與進度，本維度問邊界與守恆。與 input-capability 的分界也要講清楚因為兩者都會提到 touch-action 與 scrollbar-gutter：input-capability 問使用者拿什麼在操作所以能力查詢是核心而邊界屬性只是它的配套軸，本維度問捲到邊界之後誰負責所以與輸入裝置無關 —— 滑鼠滾輪、觸控、鍵盤 PageDown 走的是同一套邊界。選題的數字修正過一次而且必須記下來：_gap2-2026-10-08.sh 報 overscroll-behavior 是 bundle=0 capture=56 我據此寫下真空缺，但那個 pattern 沒有含 -x 與 -y 與 -inline 這些長手形式，用 python3 scripts/_cb-truecount-2026-10-10.py 剝掉 CSS 註解並排除 unset 等展開值重算之後真實是其他 bundle 有 7 處（agent-reel 1、pointer-branch 3、radix-input 2、snap-compass 2），而 pointer-branch 的軸四本來就包含 touch-action 與 overscroll-behavior。更糟的是我另外手打了一行 for 迴圈去補量 _gap2 沒量的軸，那一行漏掉了排除展開值的 grep -vcE unset|initial|inherit|revert，於是 overflow-anchor 被我記成 capture=61 並寫進第一版 README 說它是最大的缺口 —— 逐站查證後有效宣告只有 5 處（patternfly 3、vercel 1、arena 1，全部是 none），其餘 56 處是 reset 樣式表的 unset；而且我把三個候選站名寫成 primer 與 gwern-net 與 daisy-anchor，那是從 _gap2 輸出看錯欄位抄來的（那一行其實是 scroll-padding 與 scroll-margin 的集中處），實查 primer 的 2 處全是 unset 而另兩站是 0 處。第三個偏差是 grep 不懂 CSS 註解所以把我在註解裡解釋屬性的說明文字也數成宣告，方向是讓註解寫得越詳細的 bundle 看起來越像在用那個屬性。三個偏差都已修並留下可重跑的工具，而修正後這個維度的立足點就從沒人用過這些屬性改成在那 7 處裡它是別的維度的配角而在這裡是主題 —— 本份是 11 個元件選擇器同一個值加上 22 處 scrollbar-gutter 加上 token 收斂，那 7 處則是每份 1 到 3 個的單點。這個理由比 bundle=0 弱但它是真的，寫弱的真話不寫強的假話。原站 heroui.com 的做法逐條實測：overscroll-behavior contain 用在 dropdown__popover 與 color-picker__popover 與 date-picker__popover 與 date-range-picker__popover 與 alert-dialog__body 與 drawer__body 與 modal__body--scroll-inside 與 combo-box__popover 與 select__popover 與 autocomplete__popover 與 overscroll-contain 這 11 個選擇器上而且全部是 contain 一處 none 都沒有，contain 截斷捲動鏈但保留瀏覽器的 overscroll 效果（Android 下拉更新與 macOS 橡皮筋）而 none 連那些一起關掉，兩者在桌機看起來一模一樣所以選錯了在開發機上完全看不出來；而且它真的有效不是裝飾性宣告 —— 在 /en/docs/react/components/drawer 開真瀏覽器量 computed 得到 .drawer__body 的 overscroll-behavior 是 contain 且 scrollHeight/clientHeight 是 2856/665 確實是可捲容器，這個區分是必要的因為 overscroll-behavior 寫在不可捲的元素上完全沒有效果（捲動鏈根本不經過它）而靜態 grep 看不出差別；scrollbar-gutter 用在 22 個相異選擇器上並收斂成 --scrollbar-thumb 與 --scrollbar-track 與 --scrollbar-width 與 --scrollbar-gutter 四個 token，元件只寫 scrollbar-gutter: var(--scrollbar-gutter) 不各自挑值所以切主題時換那四個全站跟著換，另有三個 utility 變體 data-scrollbar 的 thin 與 default 與 none；對照組 ::-webkit-scrollbar 原站只有 4 處所以它主要靠標準屬性不是舊 hack。雙主題的部分 theme-modes.json 寫 dualTheme false 而那是錯的，KNOWN-ISSUES 2026-10-02 與 10-03 已記 dualTheme false 不可當成單一主題的證據一律自己用 CDP 兩輪量 computed，而且那個檔案自己就矛盾 —— mechanism.classes 是 light 與 dark 且 prefersColorScheme 是 true 而 isDark false 卻配底色 lab(1.54…) 近黑，兩輪實測 dark 側 body bg 是 #050607 而 light 側是 #F5F5F5 且 --color-fd-* token 全部不同所以確定是雙主題，機制是 class 與屬性雙寫加上 :host() 因為它是元件庫樣式要穿進 shadow DOM，本 bundle 保留 class 與屬性而 :host() 不保留。誠實記錄三件事不藏：第一是軸二 overflow-anchor 原站 0 處而且全庫其他 72 份 capture 的有效宣告也只有 5 處全是 none，所以它其實是 G-170 警告的規格存在瀏覽器支援但生態還沒開始用的形狀，本 bundle 不假裝有這條軸而 .cb-feed 與 .cb-feed__sentinel 是自己寫的最小實作並在程式碼與 examples 裡都標示不是從原站拆下來的，它留在維度定義裡是因為它問的問題屬於本維度不是因為有人在用它；第二是 scrollbar-gutter stable 原站也沒做 —— 22 條宣告全部是 auto 而 stable 這個字在原站 916KB CSS 裡出現 0 次，所以原站只做到把捲軸外觀收斂成 token 沒有做到捲軸出現時版面不要橫跳，本 bundle 把後者做成 data-cb-scrollbar-gutter stable 而且預設不開與原站一致，它的代價是內容不滿一頁時右邊也留著那條空白所以不該是全域預設只開在內容長度會變的容器上；第三是淺色模式的主色是我調的不是原站的值 —— 原站淺色仍用 #0088F6 但白字在它上面只有 3.59 不到 AA，本 bundle 淺色改用 #0063C4（白字 5.86、底 #F5F5F5 上 5.38）而深色保留原站的 #0088F6（在 #050607 上 5.65 過 AA），深色模式的按鈕用深字壓亮藍而淺色用白字壓深藍方向相反不是疏漏是因為兩個模式的主色明度不同。本維度的失敗模式有三種而且全部是靜默的所以驗證必須量 computed 值加上該元素是否真的可捲而不是量規則存在嗎：宣告寫在不可捲的元素上則捲動鏈不經過它完全沒效果但 CSS 完全正確、@import 順序錯則規則還在 CSSOM 裡驗證器看得到但 computed 是 auto（G-121）、grid 項目沒有 min-height 0 則被內容撐開永遠不捲。二十條主張由 node scripts/_cb-claims-2026-10-10.mjs 開真瀏覽器驗過 20/20 而且每一條都有負向斷言不只正向，因為只驗一個方向的話全站都是 auto 或全站都是 contain 會整組通過：overscroll-behavior 不可以是 none、單軸容器的 overscroll-behavior-y 仍須是 auto 否則單軸是假的、auto 側與 stable 側必須不同否則 token 沒生效、稽核不可以把可捲的容器也報成 inert、紅線稽核在乾淨頁面上必須靜默而植入後必須響還原後回到靜默。驗證器自己也做了負向控制：把 .cb-scroll-contain 的 contain 改成 auto 之後 exit 1 且三條斷言轉紅還原後回到 exit 0 的 20/20，這一步不能省因為修完偵測腳本只看它變綠正是它壞掉時在做的事。流程中修了兩個自己的量測器 bug 並留在註解裡：第一個是 _cb-src 把 overflow-clip-margin 的預設值寫成 0px 但對 replaced element 的 svg 與 img 而言 UA 樣式表就是 content-box，於是 121 個 svg 與 img 全被判成非預設而輸出 121 個命中 0 個可捲 —— 那是一個關於原站的錯誤結論說它宣告一堆但全沒效果而且數字很具體所以很有說服力（G-156）；第二個是 grep -oE 的 {0,400} 在這個站的長選擇器上報 maximum repetition exceeds 255 而輸出 0 筆看起來像沒有，那是 G-71 量測沒跑會偽裝成判準不成立的典型形狀所以改寫成 Python 的 _cb-rules-2026-10-10.py。G-7 第三條要求打開 viewport.png 用眼睛看而本機沒有視覺工具，但沒工具不等於不能驗所以改成三層：_cb-shot-check-2026-10-10.py 做像素統計量中央與邊框亮度差與右下角彩度與亮度直方圖尖峰，先確認它有鑑別力 —— 對 radix-input 與 vercel 與 primer 與 gov-uk 四張已知乾淨的圖全部放行而對 chain-brake 的 mobile.png 報兩個旗標，然後用 _cb-region-2026-10-10.py 列出那兩塊區域的主色查明是什麼（右下角 #0080f0 是 HeroUI 品牌藍、中央是淺色元件預覽面板所以是第一方內容不是遮罩），最後由 _cb-src 的覆蓋物盤點確認 fixed 或 sticky 且面積大於 2% 的只有 3 個（iframe 定位殼、HeroUI Pro 促銷卡、sticky header）沒有 modal 與遮罩與聊天機器人，結論一律寫成像素統計未發現覆蓋物加上 CDP 盤點確認而不寫成我看過畫面很乾淨因為那是推論不是人眼。capture 的 sampleHealth 報已排除 2 類第三方元件 tabs__tab，查證後那是誤殺 —— 第三方排除清單的 [id*="chat"] 命中了 React Aria 產生的 id react-aria-..._-tab-chats 而那是 HeroUI 自己的 Tabs 示範（分頁標籤叫 Chats），已記進 KNOWN-ISSUES；它不污染本 bundle 因為 tabs 不是按鈕樣本而且 14 按鈕與 5 卡片的樣本數仍然健康。字型不內嵌（有 .no-webfonts 標記）用系統 UI 字體，原站唯一字族是 Inter 共 83 處且無 mono stack 授權是 OFL 可以內嵌，但 200 多個 subset 會讓 bundle 從 90KB 漲到數 MB 而本份的識別度完全不在字型上，這是刻意的取捨不是漏做。extract 說原站有 27 組自訂 CSS 動畫務必寫進特徵 CSS 但只借用其中與捲動邊界有關的兩組 scroll-shadow-start-fade 與 scroll-shadow-end-fade，其餘 25 組如 progress-bar-indeterminate 與 float-stars 與 shine 與 scrolling-banner 屬於別的維度搬進來會稀釋識別度（G-88 與 G-90），而且這裡用 mask-image 而不是疊一層漸層 div 因為疊 div 會蓋住捲軸與吃掉點擊而且在 scrollbar-gutter stable 開著時位置會對不上。G-143 已查：python3 scripts/check_prior_verdict.py https://api.example.com/ 無既有記錄且全 repo grep -ri heroui 零命中。第 2 份的方向已記進 bundles/chain-brake/README.md 最後一節：要找有 scrollbar-gutter stable 真實案例的站而且應該是應用程式不是元件庫文件站，候選是本次次選的 ant.design（core 13、擴散 12、scrollbar-gutter 6 處加 overscroll 7 處全第一方）與 ui.shadcn.com（core 7、擴散 7），而軸二不要再指望從現有 captures 裡挑必須用 _cand-scrollbound 去站外找。'
colors:
  # 🔴 實測 captures/chain-brake/（365 個 CSS 變數）。
  #   capture 抓到的是 dark 那一套（pageBackground #050607 / pageInk #FCFCFC，
  #   實測 bodyContrast 19.77）—— 那不是我挑的，是 headless Chrome 的系統偏好決定的。
  #
  # 🔴 淺色模式的主色與危險色**不是原站的值**，是我調的（理由見 description）：
  #   原站淺色仍用 #0088F6，白字在它上面只有 3.59，不到 AA。
  primary: "#0088F6"
  secondary: "#61A8FB"
  tertiary: "#9E9FA9"
  neutral: "#9E9FA9"
  background: "#050607"
  text: "#FCFCFC"
  ink: "#FCFCFC"
  surface: "#18181B"
  surfaceLift: "#27272A"
  surfaceSink: "#050607"
  border: "#45464C"
  borderStrong: "#9E9FA9"
  # 🔴 深色模式的按鈕是**深字壓亮藍**（#050607 on #0088F6 ＝ 5.65）。
  #   淺色模式相反（白字壓 #0063C4 ＝ 5.86）—— 方向相反是因為
  #   兩個模式的主色明度不同，不是疏漏。
  onPrimary: "#050607"
  onSecondary: "#050607"
  heading: "#FCFCFC"
  muted: "#9E9FA9"
  link: "#61A8FB"
  visited: "#9E9FA9"
  focus: "#0088F6"
  accent: "#0088F6"
  accentStrong: "#61A8FB"
  accentHover: "#0485F7"
  accentActive: "#27272A"
  danger: "#DF3C3D"
typography:
  # 🔴 原站唯一字族：Inter（83 處，無 mono stack）。不內嵌，理由見
  #   bundles/chain-brake/.no-webfonts。
  h1:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 48px
    fontWeight: 700
    lineHeight: 1
  h2:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  h3:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.5
  p:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.56
  a:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 1.33
  li:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.43
  button:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.43
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.5
# 🔴 實測基數 4（信心 0.89，樣本 11），尺標 [2,4,6,8,10,12,16,20,32,40]。
#   ⚠️ 2 與 6 與 10 不是 4 的倍數 —— 它們是真的量到的值
#      （HeroUI 是 Tailwind v4，--spacing 0.25rem 的半階在用）。
#      照抄而不是四捨五入成「漂亮的尺標」。
spacing:
  xs: 4px
  sm: 8px
  base: 16px
  md: 20px
  lg: 32px
# 🔴 實測基數 8（信心 0.93，樣本 7），尺標 [0,6,8,12,16,20,24] ＋ pill。
rounded:
  none: 0px
  sm: 6px
  base: 8px
  md: 12px
  lg: 16px
  full: 9999px
---

# Chain Brake

> **捲到底之後那個手勢給誰、捲軸出現時版面會不會跳 ——
> 這兩件事由 CSS 宣告，不是用 JS 攔事件。**

拆解自 [heroui.com](https://api.example.com/)（HeroUI v3 官方文件站），擷取 2026-10-10。
風格分類 `scroll-boundary` —— **第 1 份（1/2）**，維度本次新增。

完整的選站紀錄、數字修正過程、刻意偏離：`bundles/chain-brake/README.md`。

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
內容在上方插入時閱讀位置會不會跳、捲軸出現時版面要不要讓位。
那是「**邊界與守恆**」，不是「位置與進度」。

🔴 **與 `input-capability` 的分界**（兩者都會提到
`touch-action` / `scrollbar-gutter`，所以這條線必須寫清楚）：

- `input-capability` 問「**使用者拿什麼在操作**」⇒ 能力查詢是核心，
  邊界屬性只是它的配套軸④
- `scroll-boundary` 問「**捲到邊界之後誰負責**」⇒ **與輸入裝置無關**，
  滑鼠滾輪、觸控、鍵盤 PageDown 走的是同一套邊界

---

## 特徵 CSS

### ① 🔴 捲動鏈截斷（本份的識別度）

```css
/* 原站 11 個元件選擇器全部是這個值，一處 none 都沒有 */
.cb-scroll-contain,
[data-cb-boundary="contain"] {
  overflow: auto;
  overscroll-behavior: contain;
}

/* 單軸：橫向輪播只截橫向，縱向仍要能帶動整頁 */
.cb-scroll-contain-x { overflow-x: auto; overscroll-behavior-x: contain; }
.cb-scroll-contain-y { overflow-y: auto; overscroll-behavior-y: contain; }
```

🔴 **選擇器必須雙寫**（G-2 / G-168）：探針頁的元素同時帶
`class` 與 `data-*`，只寫一種會「寫了但量不到」。

⚠️ **`contain` 不是 `none`**：
`contain` 截斷捲動鏈但**保留**瀏覽器的 overscroll 效果
（Android 下拉更新、macOS 橡皮筋）；`none` 連那些一起關掉。
原站 11 處全部用 `contain`。
🔴 兩者在桌機看起來一模一樣 —— **選錯了在開發機上完全看不出來**。

### ② 捲軸算進版面（token 收斂）

```css
:root {
  --cb-scrollbar-thumb: rgb(252 252 252 / 0.15);
  --cb-scrollbar-track: transparent;
  --cb-scrollbar-width: thin;
  --cb-scrollbar-gutter: auto;      /* 🔴 原站的真實值，22 條全是 auto */
  --cb-scrollbar-color: var(--cb-scrollbar-thumb) var(--cb-scrollbar-track);
}

.cb-scrollbar,
[data-cb-scrollbar] {
  scrollbar-gutter: var(--cb-scrollbar-gutter);
  scrollbar-width: var(--cb-scrollbar-width);
  scrollbar-color: var(--cb-scrollbar-color);
}

/* 🔴 本 bundle 的延伸，原站沒做（stable 在原站出現 0 次）。預設不開。 */
[data-cb-scrollbar-gutter="stable"] { --cb-scrollbar-gutter: stable; }
```

⚠️ 它取代的是
`body.style.paddingRight = innerWidth - clientWidth` 那段 JS ——
在 overlay scrollbar 的平台（macOS 預設、行動裝置）量到的是 **0**，
所以「修好了」只在 Windows 上成立。

### ③ 閱讀位置錨定（⚠️ 原站 0 處，本 bundle 自己的最小實作）

```css
.cb-feed {
  overflow-y: auto;
  overscroll-behavior-y: contain;
  overflow-anchor: auto;
}

/* 🔴 這一行才是機制本身 */
.cb-feed__sentinel { overflow-anchor: none; }
```

🔴 **反直覺的一條：宣告 `none` 才是在使用這個功能** ——
那是在指定「我不可以當錨」。否則內容長出來時瀏覽器會死守 sentinel 的位置，
結果新內容往上推、使用者的視線被帶走。

⚠️ **這一段不是從原站拆下來的**（原站 `overflow-anchor` 0 處，
全庫其他 72 份 capture 的有效宣告也只有 5 處、全是 `none`）。
它留在維度定義裡是因為**它問的問題屬於本維度**，不是因為有人在用它。

### ④ 裁切邊界：`clip` 不是 `hidden`

```css
.cb-clip {
  overflow: clip;
  overflow-clip-margin: var(--cb-space-05);   /* ⚠️ 只有 clip 吃這個屬性 */
}
```

| | 行為 |
|---|---|
| `hidden` | 內容被裁掉，**但這個元素變成了捲動容器**（會吃掉子孫的 `scrollIntoView`） |
| `clip` | 內容被裁掉，**不建立捲動容器** |

⚠️ 兩者視覺結果一模一樣，所以選錯永遠不會被看到 ——
只會在「某個元素莫名其妙自己捲了一點」時冒出來。原站實測 `clip` 12 處。

### ⑤ 陰影與邊框（原站實測）

🔴 **選擇器必須雙寫到探針頁的固定槽位**（G-83／G-168）：
`verify.mjs` 的探針頁用的是固定 class（`.panel` / `.card` / `.btn` /
`.dialogue` / `.input`），我的 bundle 用 `.cb-*` ——
**只寫 `.cb-*` 的話「寫了但量不到」**，verify 會報
「有寫但在探針頁沒生效」。那不是 verify 誤判，是我漏了雙寫。

🔴 **而且 `var()` 必須帶字面 fallback** —— 這是本次踩到的第二層：
探針頁**只注入特徵 CSS 區塊，不載入 `tokens/`**，
所以 `border: 1px solid var(--cb-line)` 的 `var()` 無值
⇒ 整條 shorthand 在 computed-value 階段變成 invalid
⇒ `border-top-width` 退回 **0**，而 verify 量的正是 `borderTopWidth`。
⚠️ 症狀是「規則明明寫了、CSS 也沒語法錯，就是量不到」——
與 G-121 同一個形狀（規則在 CSSOM 裡但不生效）。

```css
/* 原站兩階陰影；第一階是 Tailwind 的全透明佔位 */
:root {
  --cb-shadow-none: 0 0 0 0 rgb(0 0 0 / 0);
  --cb-shadow: 0 0 5px 0 rgb(0 0 0 / 0.02),
               0 2px 10px 0 rgb(0 0 0 / 0.06),
               0 0 1px 0 rgb(0 0 0 / 0.3);
}

/* 浮層與對話框：實測原站只有這一類帶真陰影（count=2） */
.cb-popover, .panel, [data-comp="panel"],
.cb-drawer,  .dialogue, [data-comp="dialogue"] {
  box-shadow: var(--cb-shadow, 0 0 5px 0 rgb(0 0 0 / 0.02),
                               0 2px 10px 0 rgb(0 0 0 / 0.06),
                               0 0 1px 0 rgb(0 0 0 / 0.3));
  border: 1px solid var(--cb-line-strong, rgb(255 255 255 / 0.18));
}

/* 卡片與次級按鈕：1px 邊框（原站 ghost 按鈕實測 1px solid） */
.cb-card, .card, [data-comp="card"],
.cb-btn--ghost, .btn, [data-comp="button"],
.cb-table-wrap, .figure, [data-comp="figure"],
.cb-feed, .input, [data-comp="input"] {
  border: 1px solid var(--cb-line, rgb(255 255 255 / 0.1));
}

.cb-btn, .gds-button, [data-comp="button-primary"] {
  transition: color .15s cubic-bezier(0, 0, 0.2, 1),
              background-color .15s cubic-bezier(0, 0, 0.2, 1),
              box-shadow .15s cubic-bezier(0, 0, 0.2, 1),
              opacity .15s cubic-bezier(0, 0, 0.2, 1);
}
.cb-btn:hover, .btn:hover { background: color-mix(in oklab, var(--cb-surface-2, #27272A) 80%, var(--cb-ink, #FCFCFC)); }
.cb-btn:active, .btn:active { transform: translateY(1px); }
```

⚠️ **原站的 `shadows[]` 第一名是全透明的佔位**
（`rgba(0,0,0,0) 0px 0px 0px 0px` ×4，Tailwind 的 `--tw-shadow` 預設值）——
**那不是一組陰影**。真正有視覺效果的只有第二名（count=2），
用在浮層類元件上。🔴 所以本 bundle 只把陰影給浮層與對話框，
不給卡片（原站卡片實測 `boxShadow` 也是那組全透明佔位）。

原站實測 transition：`color, background-color, box-shadow, opacity | 0.15s`
與 `transform, background-color, box-shadow | 0.25s, 0.1s, 0.1s`，
緩動 `cubic-bezier(0, 0, 0.2, 1)`。

### ⑥ 捲動邊緣淡出（借用原站兩組 keyframes）

```css
@keyframes cb-scroll-shadow-start { from { mask-position: 0 -100%; } to { mask-position: 0 0; } }
@keyframes cb-scroll-shadow-end   { from { mask-position: 0 100%; }  to { mask-position: 0 0; } }

.cb-scroll-shadow {
  overflow-y: auto;
  overscroll-behavior: contain;
  mask-image: linear-gradient(to bottom, transparent 0, #000 var(--cb-space-5),
              #000 calc(100% - var(--cb-space-5)), transparent 100%);
  animation: cb-scroll-shadow-start var(--cb-dur-slow) var(--cb-ease);
}
```

⚠️ 原站有 27 組 keyframes，**只借這兩組**。
其餘 25 組（`progress-bar-indeterminate`、`float-stars`、`shine`、
`scrolling-banner`…）屬於別的維度，搬進來會稀釋識別度（G-88／G-90）。

🔴 用 `mask-image` 而不是疊一層漸層 div：疊 div 會蓋住捲軸、吃掉點擊，
而且在 `scrollbar-gutter: stable` 開著時位置會對不上。

---

## 🔴 不要做的事

```css
/* ❌ 不要在 html/body 上寫 overscroll-behavior */
body { overscroll-behavior: contain; }
```
為了修 iOS 橡皮筋而整頁加 `contain`，會連「下拉更新」一起關掉。
而且本維度講的是**容器的邊界**不是**整頁的邊界**。
原站實測 `html` 與 `body` 的 `overscroll-behavior` 都是 `auto`。

```js
// ❌ 不要用 JS 攔捲動或補償版面
el.addEventListener('wheel', e => e.preventDefault());
body.style.paddingRight = (innerWidth - clientWidth) + 'px';
body.style.overflow = 'hidden';
```
三者都是**靜默壞掉**的典型：passive listener 下 `preventDefault` 無效、
overlay scrollbar 平台量到 0、`overflow:hidden` 讓 scrollTop 歸零丟失閱讀位置。
`cb.assertNoJsScrollHacks()` 會 **throw 不是 warn**。

```css
/* ❌ grid 裡的捲動區忘了歸零 min-height */
.drawer { display: grid; grid-template-rows: auto 1fr auto; }
.drawer__body { overflow: auto; overscroll-behavior: contain; }  /* 沒有 min-height: 0 */
```
grid 項目的預設 `min-height` 是 `auto`，不歸零會被內容撐開、**永遠不捲** ——
於是 `overscroll-behavior` 寫了也沒效果。
⚠️ 這個坑完全靜默：CSS 都對、宣告都在，就是不捲。
