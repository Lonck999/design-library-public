---
version: alpha
name: Pin Yield
themeReinterpretation: false
description: '釘住是用視窗高度買的。舞台（hero）以 position: sticky 釘在產品導覽（52px）下面、舞台本身是 100svh ＋ 一個視窗的跑道、下一段用負的 margin-block-start（−100svh）從底下蓋上來 —— 前提是舞台的構圖塞得進一個視窗。視窗高度 ≤ 這一層的地板就放棄釘住：舞台變成一般會捲走的區塊，高度固定在「地板 − 全站導覽」，下一段的 overlap 歸 0、正常接在後面。地板由寬度層決定（≥1069px：725、735–1068px：680、≤734px：560，原站 --hero-min-height），高度門檻＝同一層的地板值（每層一條 @media，門檻數字與 --py-floor 同數；原站平板與桌機共用一條 725 的門檻而平板地板是 680，本份拆開）。高度分支只換 token 的值（--py-pin sticky↔relative、--py-stage-h、--py-pin-h、--py-overlap、遮罩長度與不透明度、文案間距），元件 CSS 沒有任何高度 @media。手機直向不放棄釘住（原站只有橫向那條），≤600px 時把文案間距收緊（padding-bottom 38→25、tagline 下距 26→12）。越矮遮罩越長：視窗 ≤959px 時白色漸層遮罩從 45%／.65 加長到 75%／.85（裁切後文案壓住的照片面積變大）。產品導覽永遠釘住（52px 很便宜，不吃高度預算），全站導覽不釘。視覺沿用 Apple 淺色：#F5F5F7 舞台底、#1D1D1F 實心膠囊與線框膠囊（980px、11px 21px、17px／-0.374px）、56/60 600 標題、28px 600 tagline、21/29 600 lede（原站 #86868B 在 #FBFBFD 上 3.4 —— 21px 600 不算 WCAG 大字，本份改 #6E6E73）、20／36px tile 圓角、半透明導覽 rgba(250,250,252,.8)＋saturate(180%) blur(20px)、焦點環 0 0 0 3px #FFF, 0 0 0 5px #0071E3。拆解自 apple.com/apple-vision-pro（擷取 2026-11-25，只做淺色），風格分類 height-gated 第 1 份。'
colors:
  primary: "#1D1D1F"
  secondary: "#0071E3"
  tertiary: "#F5F5F7"
  neutral: "#86868B"
  background: "#FFFFFF"
  surface: "#F5F5F7"
  surfaceAlt: "#FBFBFD"
  text: "#1D1D1F"
  ink: "#1D1D1F"
  heading: "#1D1D1F"
  muted: "#6E6E73"
  line: "#D2D2D7"
  focus: "#0071E3"
  action: "#1D1D1F"
  onAction: "#FFFFFF"
  link: "#0066CC"
  navSurface: "#FAFAFC"
typography:
  h1:
    fontFamily: '"SF Pro Display", "SF Pro Icons", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 56px
    fontWeight: 600
    lineHeight: 60px
  h2:
    fontFamily: '"SF Pro Display", "SF Pro Icons", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 56px
    fontWeight: 600
    lineHeight: 60px
  h3:
    fontFamily: '"SF Pro Display", "SF Pro Icons", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 36px
  body:
    fontFamily: '"SF Pro Text", "SF Pro Icons", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 25px
  button:
    fontFamily: '"SF Pro Text", "SF Pro Icons", "Helvetica Neue", Helvetica, Arial, sans-serif'
    fontSize: 17px
    fontWeight: 400
    lineHeight: 20px
spacing:
  xs: 4px
  sm: 16px
  md: 20px
  lg: 44px
rounded:
  none: 0px
  sm: 8px
  md: 20px
  lg: 36px
  full: 980px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.full}"
    padding: 11px 21px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 32px
---

# Pin Yield

> **釘住是用視窗高度買的。構圖塞得進一個視窗，舞台就釘在產品導覽下面、讓下一段蓋上來；視窗高度 ≤ 這一層的地板就放棄釘住，舞台固定成「地板 − 導覽」的一般區塊。門檻＝地板值，分支只換 token。**

拆解自 [apple.com/apple-vision-pro](https://www.apple.com/apple-vision-pro/)，擷取 2026-11-25（淺色）。風格分類 `height-gated` —— **第 1 份**（新分類）。bundle 名 `pin-yield`。

## 為什麼開這個分類、為什麼選這站

11-24 `direction-mirrored` 2/2 後配額全滿；「未定義分類」只有 `unclassified`／`neobrutalism`／`framer-agency`（後兩者 11-03 查過是刻意不入配額 ⇒ 沒有漏登記，G-201）。

1. `bash scripts/_gap-2026-11-25.sh`（第十三組新軸 DE～DN，先用 `grep -ho '^row "[^"]*"' scripts/_gap*.sh scripts/_cand*.sh | sort -u` 373 列比對過沒量過）：

| 軸 | bundle | capture | 判 |
|---|---|---|---|
| **DE `@media` 高度查詢** | **0** | **257**（flip-axis 84、airbnb 39、patternfly 30、retool 19、neumorphism-io 11、primer 10、radix-input 7、nerdy-dev 6）| 🔴 多站分散 ← 選它 |
| DH `::picker(`／`base-select` | 0 | 13（daisy-anchor 9、dads 4）| 量太小（2 站）|
| DM `:only-child`／`:only-of-type` | 2 | 281 | 缺口，但是選擇器技巧不是設計語言（未開）|
| DN `line-through` | 1 | 101（dropbox 28）| 缺口，多為價格刪除線（未開）|
| DF `(monochrome` | 0 | 0 | — |
| DG `* + *`、DI `content: attr(`、DJ `position: sticky`、DK `outline … transparent` | 20～42 | — | 不是缺口 |
| DL `@media aspect-ratio` | 0 | 5 | 量太小 |

2. `node scripts/_hq-live-2026-11-25.mjs --self-test <40 站>`（真瀏覽器，G-203；self-test 兩組照預期：min-height 分支 ⇒ LIVE_T 1／LIVE_S 0／FLIPS 1；只有 min-width ⇒ RULES 0）。量 TALL 1280×900 與 SHORT 1280×560：

| 站 | 高度規則 | 頁上選得到可見元素的規則 | TALL／SHORT 選中元素 | 分支元素 | 判 |
|---|---|---|---|---|---|
| **apple.com/apple-vision-pro** | 9 | **8** | 0／3 | 3 | ← 選它：`.section-hero`＋`.sticky-container` 在矮視窗放棄 sticky |
| apple.com（首頁）| 570 | 4 | 10／0 | 10 | `:root{--hero-content-height}`、tile padding 只在 tall 給；其餘 566 條是 `largetall-*` 格線工具類，頁上 0 用 ⇒ 第 2 份候選 |
| neumorphism.io | 16 | 14 | 5／10 | 14 | 矮視窗壓縮標題與間距（body、.title）；已是 `neumorphism` 分類來源 |
| airbnb.com | 1534 | 23 | 2／2 | 0 | atomic class（G-143），TALL／SHORT 沒有分支 |
| vercel.com | 3 | 1 | 1／0 | 1 | Tailwind 任意變體一條 `-mb-16`，量太小 |
| patternfly.org（首頁／page html-demos）| 46 | 0 | 0／0 | 0 | `pf-m-sticky-top-on-{sm…2xl}-height` 修飾類＋高度斷點 token（40／48／60／80rem…）都在樣式表裡，**兩頁都沒用** ⇒ 第 2 份候選（要找有用的頁）|
| github.com/features/copilot | 43 | 0 | 0 | 0 | primer RiverStoryScroll，這頁沒用 |
| retool.com | 0 | — | — | — | capture 有 19 條，今天 live 0（改版或樣式表跨網域，未查）|
| apple iphone／airpods／mac／watch、stripe、linear、figma、notion、tailwind、gov.uk、MDN、spotify、slack、duolingo、carbon、atlassian、polaris、spectrum、fluent2、gitlab、SLDS、m3、booking、webflow、framer、docusaurus、react.dev、raycast、arc、nytimes | 0～24 | 0 | — | — | ⚠ 其中 carbon 14、polaris 31、booking 33、spotify 16、duolingo 9 個樣式表 `blocked`（跨網域讀不到）—— **這些 0 不是「沒有」，是沒量到** |

## 原站實測（`node scripts/_sf-orig-2026-11-25.mjs` → `captures/short-fold/_sf-orig.json`）

捲 400px 後 `.sticky-container` 的 rect.top ＝ computed top 才算「釘住」（🔴 第一版判準寫成「捲前捲後 top 不變」，舞台起點在地區橫幅＋localnav 下方 114px、不是 sticky top 52px ⇒ 全部判 false；對照組 900／726 也是 false 才抓到）。

| 視窗 | 釘住 | hero 高 | margin-bottom | `--hero-min-height` | 遮罩 | 文案 pb／gap |
|---|---|---|---|---|---|---|
| 1440×900 | ✓ | 1800（200svh）| −944 | 725 | 45%／.65 | 58／0 |
| 1440×726 | ✓ | 1452 | −770 | 725 | 75%／.85 | 58／0 |
| **1440×725** | **✗** | **681**（725−44）| 0 | 725 | 75%／.85 | 58／0 |
| 1440×600 | ✗ | 681 | 0 | 725 | 77% | 58／0 |
| 1024×900 | ✓ | 1800 | −594 | 680 | 81% | 58／0 |
| **1024×700** | **✗** | 636（680−44）| 0 | **680** | 46% | 58／0 |
| 390×844 | ✓ | 1688 | −672 | 560 | 82% | 38／26 |
| 390×600 | ✓ | 1200 | −428 | 560 | 46% | **25／12** |
| 844×390（橫向，走平板層）| ✗ | 636 | 0 | 680 | 46% | 58／0 |
| 667×375（橫向手機）| ✗ | 512（560−48）| 0 | 560 | 46% | 25／12 |

高度條件下的規則（CSSOM，9 條）：`.section-hero`／`.sticky-container` 在 `(min-width:735px) and (max-height:725px)` 與 `(max-width:734px) and (orientation:landscape) and (max-height:560px)`；`.hero-gradient` 在 `(min-width:1069px) and (max-height:850px)`（75%／.85）與 `(max-width:1068px) and (min-height:726px) and (max-height:959px)`（80%）；`.hero-copy`／`.copy-wrap` 在 `(max-width:734px) and (max-height:600px)`。

⚠ **門檻與地板只在桌機同數**：平板地板 680、門檻仍是 725 ⇒ 1024×700 構圖塞得下也放棄釘住。⚠ 遮罩在 ≤1068 寬只有 726～959 那段加長 ⇒ 390×600、1024×700 這些更矮的視窗反而回到 45%。本份兩處都改（見下）。

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| 一條 `(min-width:735px) and (max-height:725px)` 給平板＋桌機 | 每層一條：`(min-width:1069px) and (max-height:725px)`、`(735–1068px) and (max-height:680px)`、橫向手機 560 | 門檻＝該層地板（P2 逐條比對 computed `--py-floor`）|
| 分支裡寫 `position: relative; height: 100%; top: 0`、`margin-bottom: 0`、`height: calc(…)` | 分支只換 `--py-pin`、`--py-stage-h`、`--py-pin-h`、`--py-overlap` | 元件沒有高度 @media（P1、P3）|
| hero `height: 200svh`、`margin-bottom: calc(-100svh - …)` | `--py-stage-h: calc(100svh + var(--py-runway))`、`--py-overlap: calc(-1 * var(--py-runway))` | 跑道寫成 token（＝下一段蓋上來的距離）|
| 遮罩：桌機 ≤850 → 75%／.85；≤1068 寬 726～959 → 80% | 任何寬度 ≤959 → 75%／.85 | 單調：越矮越長 |
| 手機直向 ≤600：`.hero-copy` pb 25、`.copy-wrap` mb 12 | 同（token） | — |
| hero `margin-top: calc(var(--padding-top) * -1)`（鑽到半透明 localnav 底下）| `.py-stage { margin-block-start: calc(-1 * var(--py-top)) }` | 同；這一行讓「放棄釘住時舞台底＝地板」成立（P16）|
| 放棄分支 `.sticky-container { position: relative; top: 0 }` | `--py-pin: relative; --py-pin-top: 0px` | 🔴 本份第一版漏了 top 歸 0 ⇒ relative 被 top 52 往下推、留一條 52px 灰帶（看圖抓到，P16 補量）|
| `--locale-switcher-offset` 350／220（地區橫幅出現時補位）| 不收 | 地區橫幅不是本頁設計 |

## 特徵 CSS（探針槽位）

探針頁沒有「舞台」槽位。`.btn` 對應實心膠囊、`.link` 對應連結、`.card` 對應 tile、`.panel` 對應舞台底色區塊。原站整頁 `box-shadow` 0 組（computed shadows `[]`）⇒ 特徵 CSS 不寫陰影。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; background-color: #1D1D1F; color: #FFFFFF; border: 1px solid transparent; border-radius: 980px; padding: 11px 21px; font-size: 17px; font-weight: 400; letter-spacing: -0.374px; transition: background-color .24s cubic-bezier(.4, 0, .6, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #272729; }
.link, [data-comp="link"] { color: #0066CC; text-decoration: none; }
.link:hover, [data-comp="link"]:hover { text-decoration: underline; }
.card, [data-comp="card"] { background-color: #F5F5F7; color: #1D1D1F; border-radius: 20px; padding: 32px; }
.panel, [data-comp="panel"] { background-color: #F5F5F7; color: #1D1D1F; border-radius: 0; padding: 32px; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #1D1D1F; border: 1px solid #D2D2D7; border-radius: 11px; padding-inline: 14px; }
:root { --py-floor: 725px; --py-pin: sticky; --py-stage-h: calc(100svh + 100svh); --py-overlap: -100svh; }
@media (min-width: 1069px) and (max-height: 725px) { :root { --py-pin: relative; --py-stage-h: calc(var(--py-floor) - 44px); --py-overlap: 0px; } }
.py-stage__pin { position: var(--py-pin); inset-block-start: 52px; }
```

## 六條紅線

1. **門檻＝地板**：每個寬度層一條「放棄釘住」@media，`max-height` 的數字就是那一層的 `--py-floor`（P2）；改地板就要改兩處
2. **分支只換 token**：高度 @media 只在 `tokens/height.css`、裡面只有自訂屬性（P1、P3）
3. **放棄釘住＝四件事一起**：舞台高＝地板 − 導覽、pin 高 100%、pin 的 top 歸 0、下一段 overlap 歸 0（P4、P5、P6、P16）—— 只改 position 會留下 200svh 的空跑道與蓋到舞台上的下一段；`position: relative` 本身在 pin 高＝100% 時是冗餘的（負向控制 `nopinswitch` 只紅 P2：容器一樣高的 sticky 黏不住），保留它是跟原站一致
4. **手機直向不放棄**，只收文案間距（P8）；釘住時文案整塊要在 pin 裡（P9）
5. **越矮遮罩越長**（P7）；產品導覽永遠釘、全站導覽不釘
6. **門檻那一刻剛好一個視窗**：舞台鑽到產品導覽底下（margin −top），所以視窗高＝地板時，全站導覽＋舞台＝地板，CTA 在視窗內（P16）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `@media (min-width:735px) and (max-width:1068px) and (max-height:680px)` 配 `--py-floor: 680px` | 平板與桌機共用 725 的門檻，平板地板卻是 680 |
| 分支寫 `:root { --py-pin: relative; … }` | 在元件旁邊寫 `@media (max-height:725px) { .stage__pin { position: relative } }` |
| 放棄釘住時 `--py-overlap: 0px` | 只把 sticky 改 relative，下一段仍 −100svh 蓋在不再釘住的舞台上 |
| 釘住區塊的高用 `100svh − top` | 用 `100vh`（手機網址列收合時多出一截 —— ⚠ 通則，本機沒有真手機、未量）|
| 遮罩跟著視窗變矮而加長 | 矮視窗遮罩回到最短（原站 ≤1068 寬 <726）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| draft 按鈕前兩名（#FAFAFC「台灣」、#1D1D1F「繼續」）| `ac-ls-*`＝zh-TW 地區選擇橫幅（KNOWN-ISSUES 11-23 OPEN，capture 第三方排除不認它）| 不當主色；主按鈕取 `.button-neutral`（#1D1D1F）|
| 卡片樣本 0 | 本頁 tile 是影片／圖片區塊，capture 的卡片判準沒中 | card token 取 computed radii（20px × 48、36px × 18）|
| 間距基數 4 信心 .51 | 樣本 11 個 | spacing 只列量到的值，不造基數 |
| 24 組 keyframes | globalnav 子選單／搜尋／字幕選單／影片 loading | 不在本份範圍 |
| canvas／video 0/26 | 產品影片 | 不收；舞台照片用漸層佔位（自訂色）|
| 1 個按鈕對比 < 4.5 | 地區橫幅 | 不收 |
| 字型 | SF Pro 專有 | 不內嵌（`.no-webfonts`）|
| draft「hover/active 有位移或縮放」→ verify 特徵 CSS 2/3「缺互動位移 transform」| grep 原站 `:hover`／`:active` 帶 transform 的規則：globalnav 子選單 chevron `scaleY(-1)`、影片控制列 `.play-pause-button:active { scale(.95) }`、進度條／音量滑桿 thumb `scale(…)` —— **膠囊按鈕本身沒有按壓位移**（`.button-neutral:active` 只換底色 #18181A）| 本份沒有影片控制列與子選單 ⇒ **不適用、不補，verify 這一項留紅**（同 bunshun／stroke-ink 處置）。⚠ 寫 `top:` 就會轉綠（檢查是 `/transform|translate|top:/`，而本份釘住正好有 top）—— 特徵 CSS 刻意寫 `inset-block-start`，不湊 regex |
