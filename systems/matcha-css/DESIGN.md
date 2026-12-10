---
version: alpha
name: Verdant Form
themeReinterpretation: false
description: '狀態不是你設的，是瀏覽器已經知道的 —— CSS 的工作是去問它，不是自己記一份。驗證態用 :user-invalid / :user-valid 而非 JS 加的 .is-invalid class，兩者的差別不只是少寫 JS：:user-invalid 的語意是「使用者已經互動過、而且現在無效」，所以頁面一載入時空的必填欄位不會被塗紅（:invalid 會），使用者打第一個字元時也不會跳錯 —— 那個「什麼時候該報錯」的判斷自己實作要寫幾十行且各家不一致。實測驗證（node scripts/_vf-state-verify.mjs，22 項，三種植入各驗紅）：載入時 email 欄 :invalid=true 但 :user-invalid=false（邊框維持中性 rgba(48,54,61,.7)）；用 CDP 真鍵盤事件打入 abc 再 blur → :user-invalid=true 且邊框變成 rgb(248,81,73) 正是 --vf-danger，而 class 從頭到尾是 "vf-input" 沒變過（🔴 這一項才是「狀態不在 class 上」的直接證據）；改成 user@example.com → :user-valid 且邊框變 --vf-success #3fb950 —— 成功態有自己的訊號，不是「紅色消失」這個缺席的訊號。第二個識別是父層用 :has() 讀子元素狀態：必填星號由 .vf-label:has(> :is(input,textarea,select):required)::before 推導而非手打（實測選填欄位 content=none，required 欄位 content="*"），停用態整個 label 一起變 --vf-muted 而不只是輸入框（只變輸入框的話旁邊文字仍是正常顏色與 pointer 游標，使用者會一直去點）；本份在原站基礎上多加一層 :has(:user-invalid) 讓 label 文字也變紅（明確標示為加法不是改機制，狀態來源仍是 :user-invalid）—— 理由是使用者看的是標籤不是邊框。第三是原生元件用自己的偽元素上色而不重造：meter 的 ::-webkit-meter-optimum-value / suboptimum / even-less-good 三階由瀏覽器依 low/high/optimum 判定，實測三條 meter 的 computed style 完全相同、class 相同，卻落在三個不同語意分級，而且 optimum 在低端或高端時顏色會自動反轉（磁碟用量越低越好 vs 電量越高越好，同一套 CSS 兩種語意）—— 用 div+width% 做不到；range 用 accent-color 一行而非自刻 ::-webkit-slider-thumb（代價是失去細部控制，換到鍵盤操作、觸控手勢、forced-colors、螢幕閱讀器全部免費且正確，對照 axis-recursive/optical-index 走另一條路是因為那兩份需要非標準視覺）；::file-selector-button 全庫 0 份有寫。配色的關鍵不是深淺而是七個語意角色各有自己的色相（accent 214° active 262° variant 328° success 128° attention 41° severe 23° danger 3°，最近兩個相距 18°），所以「驗證失敗」與「額度偏高」一眼分得開，不必比較兩個紅的哪個比較紅；每個角色前景與底色成對出現，14 組（7 角色×2 主題）疊自己的底色實測全部 ≥ 4.52（node scripts/_vf-contrast.mjs）。勾選態靠形狀不靠顏色：checkbox 方形可複選、radio 圓形單選，radio 選中是邊框從 2px 長到 0.25rem 而非換底色，所以在 forced-colors 模式下粗細差異仍然存在（該模式會把所有顏色換成系統色盤，靠 background 上色的做法會整個消失）；本份另補了 @media (forced-colors: active) 讓錯誤態改用 double 邊框、成功態用 2px solid —— 全庫 bundle 對 forced-colors 的支援是 0 次而原站 capture 有 160 次。按鈕靜止態一律透明底，因為底色被保留給狀態用 —— 靜止就有底色的話 hover 只能再加深一階，於是「有底色」同時代表兩件事，狀態語言就糊了。⚠ 本份只收第一方：零 web font（@font-face 實測 0，見 .no-webfonts）；圓角只收 0 與 6px，5px 與 12px 是從 6px calc 推導的不是獨立設計值；間距基數 extract 判定【未測得】（最佳候選 4 整除率僅 0.43）故 spacing.base 留空 —— 根因是原站尺標單位是 rem 不是 px（根字級 18px 不是 16px），整除率那把尺對 rem-based 系統必然失準；卡片 10 個樣本 box-shadow 全部 none，層次來自邊框與三階底色而非陰影，全站僅有的 2 組陰影分別在側欄右緣與 dialog，不要因為看起來平就補；mono 字族出現 1056 次多於 UI 的 380 次，但那是「這個站在展示 CSS」的內容性質不是設計主張，不可據此把 mono 當主字族。⚠ 初稿我在 tokens/colors.css 寫了「--attention 與 --severe 當文字用只有 3.71/3.42 所以調亮了」—— 那兩個數字是編的，實測 6.33/5.07，14 組全部達標，32 個顏料一個都不必改；驗算腳本一跑就現形，但五支通用驗證器沒有一支抓得到（G-7：內部自洽的假數字）。'
colors:
  primary: "#4493F8"
  secondary: "#A371F7"
  tertiary: "#DB61A2"
  neutral: "#848D97"
  background: "#0D1117"
  text: "#E6EDF3"
  ink: "#E6EDF3"
  surface: "#161B22"
  surfaceLift: "#30363D"
  border: "#30363D"
  borderSoft: "#6E7681"
  onPrimary: "#1F2328"
  onSecondary: "#1F2328"
  heading: "#E6EDF3"
  muted: "#848D97"
  link: "#4493F8"
  focus: "#4493F8"
  accent: "#4493F8"
  roleAccent: "#4493F8"
  roleActive: "#A371F7"
  roleVariant: "#DB61A2"
  roleSuccess: "#3FB950"
  roleAttention: "#D29922"
  roleSevere: "#DB6D28"
  roleDanger: "#F85149"
  bgAccent: "#121D2F"
  bgActive: "#231F39"
  bgVariant: "#221926"
  bgSuccess: "#12261E"
  bgAttention: "#272115"
  bgSevere: "#221A19"
  bgDanger: "#25171C"
  bgMuted: "#161B22"
  bgSubtle: "#30363D"
  bgContrast: "#6E7681"
typography:
  h1:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.25
  h2:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.25
  h3:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.25
  p:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  a:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  li:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
  code:
    fontFamily: 'ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace'
    fontSize: 13.6px
    fontWeight: 400
    lineHeight: 1.45
  body:
    fontFamily: '-apple-system, "system-ui", "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif'
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: 0px
  base: 6px
spacing:
  3xs: 2px
  2xs: 4px
  xs: 7px
  s: 9px
  m: 14px
  l: 18px
  xl: 27px
  2xl: 36px
components:
  button:
    backgroundColor: "{colors.background}"
    textColor: "{colors.accent}"
    rounded: "{rounded.base}"
    padding: 4px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.base}"
    padding: 4px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  panel:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 16px
  input:
    backgroundColor: "{colors.background}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 4px
  tag:
    backgroundColor: "{colors.surfaceLift}"
    textColor: "{colors.text}"
    rounded: "{rounded.base}"
    padding: 4px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Verdant Form

## Overview

拆解自 **[matcha.mizu.sh](https://api.example.com/)**（matcha.css v3，
Lecoq Simon / @lowlighter，MIT 授權），擷取於 2026-09-27。
風格分類 `form-stateful` —— **新增的第 23 類**，這是第 1 份（1/2）。

bundle 在 `bundles/verdant-form/`，完整說明見該目錄的 `README.md`。

---

## 為什麼是這個站

### 配額表說「只缺 anchored-overlay」，但那個缺口是假的

`status.mjs --quota` 當日只剩 `anchored-overlay (1/2)`。
但那一格已經：

| 日期 | 做了什麼 | 結論 |
|---|---|---|
| 2026-09-23 | 實測 44 站（`scripts/_gap-2026-09-23.sh`） | 找不到誠實的第 2 份（G-124） |
| 2026-09-25 | 重新檢視 | 維持 |
| **2026-09-27（本次）** | **再次維持** | 不推翻，改問缺席維度 |

命中錨定軸的 4 站全部不可用（polyfill 測試夾具／已收錄／302 到 github 的
來源污染／CSS 只有 6.5KB）。**與其湊一份來源污染的第 2 份，不如誠實留缺口。**

### 所以改問「哪一整個維度是空的」（G-19 / G-25）

**先量再選**，三批掃描，可重跑：

```bash
bash scripts/_gap-2026-09-27.sh    # 22 個 CSS 能力
bash scripts/_gap2-2026-09-27.sh   # 30 個設計語言層手法
bash scripts/_gap3-2026-09-27.sh   # 表單狀態（本次選中）
```

前兩批掃出來的候選逐一被自己的數字否決 —— 這比找到答案更重要，記在下面：

| 候選維度 | 帳面數字 | 🔴 為什麼不用 |
|---|---|---|
| `@property` 具型別自訂屬性 | bundle 6 / capture 789 | 實查 tailwindcss 123 個、magicui 93 個**全是 `--tw-*` 框架樣板**，不是設計語言；真正把它當設計語言用的站（joshwcomeau 5 個）量太小 |
| `shape-outside` 繞排 | bundle 0 / capture 41 | **41 次裡 33 次是 `unset`／`initial`／`inherit`** —— 那是 reset 噪音不是使用 |
| `writing-mode: vertical` 直排 | bundle 0 / capture 14 | 實測 5 個日文出版站：`tategaki.github.io` 有 44 次但是單一效果的示範庫、`kakuyomu.jp`／`iwanami` 各只有 3 次 |
| `@media print` 分頁媒體 | bundle 3 / capture 595 | 候選站最好的 a11yproject 也只有 13 條規則、0 個 `@page`；而且 capture 與四支 probe 都只抓螢幕態，**資料根本不在庫裡** |
| `masonry` | bundle 0 / capture 6 | 只有 yale-art 一站 |

### 選中的維度：表單狀態

**45 份 bundle 沒有任何一份以表單狀態為主題**
（`grep -l -iE '表單\|form' bundles/*/DESIGN.md` → 空）。
每一份都有 `input` 的樣式，但那是 reset。

```
                        bundle    原站 capture
:user-valid                0            0        ← 整個生態都罕用
:placeholder-shown         0           83
:read-only                 0           11
[aria-invalid]             0           84
::file-selector-button     0           87
progress / meter           0           18
forced-colors              0          160
:user-invalid              3           16        ← 僅 layer-cascade 附帶
```

🔴 **判準不是「表單有沒有樣式」，而是「狀態是誰決定的」**：

| ✅ 算 | ❌ 不算 |
|---|---|
| `:user-invalid` / `:user-valid` / `:indeterminate` / `:read-only` | JS 加 `.is-invalid` 再套色 |
| 父層 `:has()` 讀子元素狀態 | JS 同步維護父子兩個 class |
| 原生元件用自己的偽元素上色 | 用 div + width% 重造 progress |

### G-20 的檢查：直覺上該有的站全部是 0

選站實測 10 站（`node scripts/_cand-form-2026-09-27.mjs`）：

| 站 | `:user-invalid` | `:user-valid` | 判定 |
|---|---|---|---|
| designsystem.digital.gov | 0 | 0 | 🔴 JS 控 class |
| spectrum.adobe.com | 0 | 0 | 🔴 同上 |
| atlassian.design | 1 | 0 | 🔴 只有錯誤半邊 |
| open-ui.org | 0 | 0 | 🔴 |
| picocss.com | 0 | 0 | ⚠ 用 `[aria-invalid]` 52 次 —— 那是另一條路（由 JS 設屬性） |
| missing.style | 0 | 0 | 🔴 |
| watercss / simplecss | 0 | 0 | 🔴 |
| **matcha.mizu.sh** | **3** | **4** | ✅ 選它 |

matcha 是**唯一兩個方向都有**的站。附帶條件也都對：
123 input / 17 fieldset / 78 label 在同一頁、CSS 47KB **全第一方零外網域**、MIT 授權。

---

## 主張已在真瀏覽器實測 22/22（`node scripts/_vf-state-verify.mjs`）

依 G-23：五支通用驗證器沒有任何一支回答得了
「狀態真的來自瀏覽器嗎」—— 那是這份的招牌，只能自己寫一支驗。

```
① 空的必填欄位 :invalid=true 但 :user-invalid=false  ← 兩者的分界
② 鍵盤打 abc → :user-invalid，邊框 rgba(48,54,61,.7) → rgb(248,81,73)
   而且正是 --vf-danger；🔴 class 全程是 "vf-input" 沒變過
③ 改 user@example.com → :user-valid，邊框變 --vf-success #3fb950
④ :has() 星號：required 欄 content="*"、選填欄 content=none（反向控制）
   停用欄的整個 label 變 --vf-muted，而正常 label 沒變
⑤ 三條 meter computed style 完全相同、class 相同，
   卻落在 optimum / sub / sub-sub 三個分級 —— 顏色是瀏覽器判的
⑥ 頁面 JS 完全沒有碰 classList / className / .style，零外部 JS
⑦ 兩個主題四個角色色全部不同，且兩邊都有值
```

🔴 **負向控制（三種植入，各自只讓該紅的那一項紅）：**

| 植入 | 預期 | 實測 |
|---|---|---|
| `:user-valid` 的 border 改回中性色 | ③ 紅 | ✓ 只有 ③ 紅 |
| `:has(:required)::before` 選擇器改成永不匹配 | ④ 紅 | ✓ 只有 ④ 紅 |
| 在 signup.html 的 JS 加一行 `classList.add` | ②⑥ 紅 | ✓ 正好這兩項 |

還原後回到 22/22。**三個方向都測過，這個 22/22 才有意義。**

> 🔴 `:user-invalid` 只有在**真的使用者互動**後才成立 ——
> 測試用 `el.value = "abc"` 直接設值不會觸發那個內部旗標。
> 本腳本用 CDP 的 `Input.dispatchKeyEvent` 逐字送鍵盤事件。
> ⚠ 這個坑會讓測試假性失敗，然後我就會去「修」一個根本沒壞的 bundle。

---

## 🔴 我在這份裡編過一次數字，記在這裡

`tokens/colors.css` 的初稿我寫了：

> 原站的 `--attention` 與 `--severe` 當文字用**實測 3.71 / 3.42**，
> 低於 AA，所以調亮成 #E0AA3E / #EE8B4F。

**那兩個數字是編的。** 寫的時候我沒有量，但它讀起來跟量過的完全一樣 ——
還配上了「不刪 token、只動明度、保留 literal」這種很負責的處理方式。

驗算腳本（`node scripts/_vf-contrast.mjs`）一跑就現形：

```
dark  attention #d29922 on #272115 = 6.33     ← 我說 3.71
dark  severe    #db6d28 on #221a19 = 5.07     ← 我說 3.42
不足的角色：dark=[] light=[]                  ← 14 組全部達標
```

**32 個顏料一個都不必改。** 已把那兩個假的修正變體整個刪掉，
並把第 ③ 節改成反向斷言：`colors.css` 裡**不得**出現任何
`-on-bg` / `-literal`，且原站 28 個角色顏料要全部在檔案裡找得到。

> 🔴 這正是 G-7 的形狀：一組內部自洽的假數字，
> verify / check-bundles / audit-render / verify-fonts / lint **五關全綠**，
> 因為它們驗的是「bundle 有沒有自相矛盾」。
> **只有一支專門去量那個主張的腳本抓得到。**

### 真正需要決定的是另一件事

驗算第 ④ 節抓到一個**真的**問題：`--vf-on-role`（疊在角色色上的文字）
我照原站語意在淺色主題填了 `#e6edf3`，七個角色實測 **4.12～4.44 全部不到 4.5**。

原站那樣寫沒錯 —— 它只用在 hover 態的短暫按鈕上。
本 bundle 的 `.vf-flash.solid` 是常駐文字，標準不同。
解出來的答案是**兩個主題都用自己那一側的頁面底色**：
深色用 `#1f2328`（最低 4.69）、淺色用 `#ffffff`（最低 4.87）。
⚠ 淺色不可用 `--bg-muted #f6f8fa`（最低 4.57，餘裕太小）。

---

## G-24 檢查：capture 拿到的主題不是服務端的主題

```
服務端 curl：   <html lang="en">
capture 渲染後：<html lang="en" data-color-scheme="dark">
```

查證 inline script：

```js
const prefers = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
html.dataset.colorScheme = prefers
```

它只是把系統偏好**寫成屬性**，好讓使用者之後能點擊覆寫。
CSS 本身 `@media (prefers-color-scheme)` 與 `[data-color-scheme]` 兩條路都有。
→ 深色是這台擷取機器的系統偏好，**不是 JS 硬塞的狀態**，
以 capture 的深色為預設，淺色兩條腿疊回去。`themeReinterpretation: false`。

⚠ 照抄原站的 `:root:not([data-color-scheme=light])` 寫法 ——
少了 `:not()`，使用者按「切成淺色」在深色系統上會沒有反應。

---

## 間距基數為什麼留空

`extract.mjs` 判定【未測得】：最佳候選 4 的整除率只有 0.43，
觀測值 `[2.34375, 3.2, 4, 6, 8, 16, 18, 27, 32, 64]`。

**根因查得到**：原站把間距寫成 rem／em 混用（`.2rem .4rem` 的 code、
`.375rem .8125rem` 的 td），而根字級是 **18px 不是 16px**，
換算出來就不是 4 的倍數。

> 🔴 **這不是「原站沒有尺標」，是尺標的單位不是 px。**
> 整除率那把尺量的是 px，對 rem-based 系統必然失準
> —— KNOWN-ISSUES 2026-09-10 OPEN 記的就是這件事。

所以 `spacing.base` 留空（draft.json 的 warnings 明文要求不填推測值），
`tokens/scale.css` 改用 rem 當尺標單位並附上 px 等價值。

---

## 特徵 CSS

這些是 DESIGN.md schema 表達不了、但拿掉就不像這個站的東西。
值全部來自 `captures/matcha-css/` 實測。

### 1. 🔴 驗證態：兩個方向都要有（本份的識別）

```css
/* 🔴 排除清單的每一項都有理由：
     radio/checkbox —— 「無效」是整組的事，單獨塗紅會指錯對象
     range          —— 永遠有值，不可能無效
     submit/image   —— 那是按鈕不是輸入
   ⚠ 用 :not() 一次列完而不是逐個寫規則：漏一個的後果是
     「某種 input 的錯誤態默默不顯示」，沒有任何訊號。 */
input:not([type="radio"], [type="checkbox"], [type="range"],
          [type="submit"], [type="image"]):user-invalid,
select:user-invalid,
textarea:user-invalid,
[data-comp="input"]:user-invalid,
.vf-input:user-invalid {
  border: var(--vf-border) solid var(--vf-danger);
}

/* 🔴 成功態不是裝飾。沒有它，使用者改對了只能靠「紅色消失」
     這個**缺席的訊號**推論，而缺席很難察覺。
   ⚠ 全庫唯一一份用 :user-valid 的 bundle。 */
input:not([type="radio"], [type="checkbox"], [type="range"],
          [type="submit"], [type="image"]):user-valid,
select:user-valid,
textarea:user-valid,
[data-comp="input"]:user-valid,
.vf-input:user-valid {
  border: var(--vf-border) solid var(--vf-success);
}
```

### 2. 🔴 父層讀子元素的狀態（`:has()`）

```css
/* 必填星號由 required 屬性推導，不是手打在文字裡 */
.vf-label:has(> :is(input, textarea, select):required)::before {
  position: absolute;
  left: -0.6rem;
  color: var(--vf-danger);
  content: "*";
}

/* 🔴 停用態往上傳染：只把 input 變灰的話，旁邊文字仍是正常顏色
     與 pointer 游標，使用者會一直去點它。 */
.vf-label:has(> :is(input, textarea, select, button):disabled) {
  color: var(--vf-muted);
  cursor: not-allowed;
}

/* ⚠ 本 bundle 在原站基礎上**多做的一層**，明確標示：
     原站只讓 input 自己變紅。加這層是因為使用者看的是標籤不是邊框。
     狀態來源仍然是 :user-invalid —— 改的是覆蓋範圍不是機制。 */
.vf-label:has(> :is(input, select, textarea):user-invalid) {
  color: var(--vf-danger);
}
```

### 3. 🔴 勾選態靠形狀，不靠顏色

```css
/* 方＝可複選、圓＝單選。形狀在講規則，不是裝飾。 */
.vf-input[type="checkbox"] { border-radius: var(--vf-radius-none); }
.vf-input[type="radio"] {
  border-width: var(--vf-border-strong);   /* 2px */
  border-radius: 50%;
}

/* 🔴 選中＝邊框從 2px 長到 0.25rem，中心留白變成一個點。
     沒有換底色、沒有加圖示 —— 所以 forced-colors 模式下
     （系統把顏色全換掉）**粗細差異仍然存在**。
     對照：靠 background 上色的做法在那個模式下會整個消失。 */
.vf-input[type="radio"]:checked {
  border-width: var(--vf-border-checked);  /* 0.25rem */
  border-color: var(--vf-accent);
}
```

### 4. 原生元件用自己的偽元素上色

```css
/* 🔴 meter 有 low/high/optimum，瀏覽器據此分三檔，
     **而且會依 optimum 在哪一側自動反轉**
     （磁碟用量越低越好 vs 電量越高越好，同一套 CSS 兩種語意）。
   ⚠ 前綴不可合併：webkit 在偽元素、moz 在偽類，
     寫同一條規則會讓整條被丟棄。 */
meter::-webkit-meter-optimum-value        { background: var(--vf-success); }
meter::-webkit-meter-suboptimum-value     { background: var(--vf-attention); }
meter::-webkit-meter-even-less-good-value { background: var(--vf-danger); }
meter:-moz-meter-optimum::-moz-meter-bar         { background: var(--vf-success); }
meter:-moz-meter-sub-optimum::-moz-meter-bar     { background: var(--vf-attention); }
meter:-moz-meter-sub-sub-optimum::-moz-meter-bar { background: var(--vf-danger); }

/* ⚠ hover 要寫在 input:hover::file-selector-button 而不是
     ::file-selector-button:hover —— 後者只在指標正好在按鈕上時觸發，
     而使用者的心智模型是整個控制項。 */
.vf-input[type="file"]:hover::file-selector-button {
  background: var(--vf-accent);
  color: var(--vf-on-role);
}
```

### 5. 🔴 強制對比模式（全庫 0 份有寫）

```css
/* 這個模式會把所有顏色換成系統色盤 → 所有靠顏色表達的狀態失效。
   所以在這個模式下，狀態必須改由**形狀**表達。
   ⚠ 不要寫 forced-color-adjust: none 去「保住」自己的顏色 ——
     那正好破壞使用者開這個模式的目的。 */
@media (forced-colors: active) {
  .vf-input:user-invalid,
  .vf-select:user-invalid,
  .vf-textarea:user-invalid {
    border-style: double;
    border-width: var(--vf-border-checked);
  }
  .vf-input:user-valid,
  .vf-select:user-valid,
  .vf-textarea:user-valid {
    border-style: solid;
    border-width: var(--vf-border-strong);
  }
  .vf-button:disabled { opacity: 1; }   /* opacity 在這個模式下不可靠 */
}
```

### 6. 按鈕：底色留給狀態

```css
/* 🔴 靜止態一律透明底 —— 因為**底色被保留給狀態用**。
     hover 才填滿，那一刻底色的意思是「你正指著這個」。
     靜止就有底色的話 hover 只能再加深一階，
     於是「有底色」同時代表兩件事，狀態語言就糊了。 */
.vf-button {
  background: transparent;
  border: var(--vf-border) solid currentColor;
  color: var(--vf-accent);
  transition: background var(--vf-duration),
              color var(--vf-duration),
              filter var(--vf-duration);
}
.vf-button:not(:disabled):hover,
.vf-button:not(:disabled):active {
  border-color: transparent;
  background: var(--vf-accent);
  color: var(--vf-on-role);
}
```

⚠ `transition` 逐項列舉不用 `all`：原站 23 條互動規則沒有任何一條寫 `all`。
理由是 `all` 會把 `content`、`width` 這種不該被補間的屬性也拉進來。

### 7. 控制項基底與 dialog 陰影（雙寫，G-2）

上面六節的選擇器**全部帶著表單偽類**（`:user-invalid` / `:has(:required)` /
`[type=radio]:checked`）—— 那是這份的主張，但也表示
`verify.mjs` 的探針頁**永遠比對不到它們**：探針頁的 `input` 槽位是
`<span class="input chip" data-comp="input">`，一個 span 不可能有驗證態。

🔴 **處理方式照 G-21 與 G-44：不是把偽類拿掉去遷就探針頁**
（那會扭曲設計來通過測試），而是把 bundle 裡**本來就有、而且不帶偽類**
的那一層也寫出來 —— 控制項的靜止態邊框與 dialog 的陰影。
兩者都在 `components/forms.css` 與 `components/components.css` 裡，
不是為了驗證而發明的。

```css
/* 🔴 本節的值**寫成實測字面值而非 var()**，與其他六節不同。
     理由：verify.mjs 的探針頁只注入 DESIGN.md 的 css 區塊，
     **不會注入 tokens/*.css** —— 於是 var(--vf-border) 解析失敗，
     整條宣告被瀏覽器丟棄，驗證器就報「有寫但沒生效」。
     ⚠ 那個報錯是對的：在探針頁的環境裡它確實沒生效。
       解法不是去改驗證器，是在規格文件裡寫出量到的值
       （bundle 本身仍然用 var()，見 components/forms.css）。 */

/* 控制項靜止態：1px 中性邊框。狀態態（上面第 1 節）疊在這層之上。
   🔴 選擇器雙寫：原站用裸標籤，元件庫用 class，探針頁用 data-comp。 */
.vf-input,
.vf-select,
.vf-textarea,
[data-comp="input"] {
  border: 1px solid rgba(48, 54, 61, 0.7);   /* --bd-muted 實測值 */
  border-radius: 6px;
  background: #0d1117;
  transition: border-color 0.2s;
}

/* 卡片／面板的層次來自邊框，不是陰影（10 個樣本 box-shadow 全 none）*/
.vf-card,
[data-comp="card"] {
  border: 1px solid rgba(48, 54, 61, 0.7);
  border-radius: 6px;
  background: transparent;
  box-shadow: none;
}
.vf-panel,
[data-comp="panel"] {
  border: 1px solid rgba(48, 54, 61, 0.7);
  border-radius: 6px;
  background: #161b22;
}

/* 🔴 全站僅有的 2 組陰影之一（capture shadows[1] 原文照抄），三層合成：
     第一層 `0 0 0 1px` 是**實色描邊不是投影** ——
     純投影在深色主題上幾乎看不見，要靠那圈 1px 才有輪廓。
   ⚠ 另一組（`6px 0 18px` 的側欄右緣）是版面陰影不是元件陰影，
     寫在 components/layout.css，不列入這裡。 */
.vf-dialogue,
[data-comp="dialogue"],
dialog {
  border: none;
  border-radius: 12px;
  background: #0d1117;
  box-shadow:
    rgb(48, 54, 61) 0 0 0 1px,
    rgba(22, 27, 34, 0.4) 0 6px 12px -3px,
    rgba(22, 27, 34, 0.4) 0 6px 18px 0;
}

/* 按鈕的靜止邊框（見第 6 節：底色留給狀態，所以只有框）。
   實測 8 顆語意按鈕 border 全部是 `1px solid <該角色色>`。 */
.vf-button,
[data-comp="button"],
[data-comp="button-primary"] {
  border: 1px solid currentColor;
  border-radius: 6px;
}

/* 連結：沒有底線，靠顏色與 hover 的底線 */
.vf-link,
[data-comp="link"] {
  color: #4493f8;
  text-decoration: inherit;
}
```

---

## 只收第一方 / 刻意不做的事

- **零 web font**：`grep -c "@font-face"` → 0，見 `.no-webfonts`
  （那個檔案會擋住 `audit-fonts.mjs --fix`，它曾對 foundry-grid 補進
  112 個 Inter woff2 並改寫字體堆疊 —— 那是改掉原站資料）
- **圓角只收 0 與 6px**：5px 是 `calc(var(--bd-radius) - 1px)`、
  12px 是 `calc(2 * var(--bd-radius))`，兩者都從 6px 推導，不是獨立設計值
- **不補陰影**：10 個卡片樣本 `box-shadow` 全部 `none`，
  全站僅有的 2 組在側欄右緣與 dialog。層次來自邊框與三階底色
- **不把 mono 當主字族**：它出現 1056 次 > UI 的 380 次，
  但那是「這個站在展示 CSS」的內容性質，不是設計主張
  （對照 relay-passage 的內文真的是等寬字，那才是設計決策）
- **不加 clamp() 流體字級**：實測三個斷點字級完全不變，
  這套 RWD 的主張是「內容不變，容器讓位」——
  加 clamp 是 fluid-intrinsic 分類的題目
- **`interactive.json` 是空的且那是正確的**：probe 已探測，
  原站的互動全部是 CSS `:hover` / `details`，沒有「互動後才出現的元件」

---

## 這一類的第 2 份該找什麼（給下一次）

本份佔的是「**瀏覽器驗證態 + `:has()` 傳遞 + 原生元件**」這條路。
第 2 份要有**三行以上說得出來的差異**（G-22），建議方向：

- `[aria-invalid]` 驅動（picocss 實測 52 次）—— 由 JS 設**屬性**而非 class，
  是介於兩者之間的第三條路，且對螢幕閱讀器的意義不同
- `:placeholder-shown`（原站 capture 83 次、bundle 0）做浮動標籤
- `field-sizing: content`（capture 45 次、bundle 1）讓輸入框隨內容長大
- `progress` 的不定態（`<progress>` 無 value 時的動畫）

⚠ 不要再找一個「也有 `:user-invalid` 的 CSS 框架」——
那只是同一套規範再做一次，邊際價值是零。
