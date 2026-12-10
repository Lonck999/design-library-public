---
version: alpha
name: Anchor Follow
description: '浮層位置由「兩軸格子座標 × 錨定關係」算出的系統，而且錨定**真的在線上跑**。核心是一條宣告撐起整個座標系：`.dropdown { position-area: var(--anchor-v, block-end) var(--anchor-h, span-inline-end) }`，然後 12 個方向修飾類別只改那兩個變數、一行定位都不再寫（.dropdown-top 只給 --anchor-v: block-start；.dropdown-left 給 --anchor-h: left ＋ --anchor-v: span-bottom —— 換軸時兩個都要給，只改 -h 會讓浮層卡在左下角而不是正左方）。實測線上 position-area 的 29 個真值正好是兩軸的笛卡兒乘積：end span-end 10 / end span-start 7 / end center 3 / start 系 3 / left 與 right × span-bottom·center·span-top 各 1。🔴 第二個特徵也是本份收錄的理由：錨定不是只寫在 CSS 裡，而是真的在算位置 —— 打開 popover 後捲動 120px，#changelog 浮層位移 (0,-32) 與錨點位移 (0,-32) 完全相等、#popover-1 的 (0,-120) 同樣相等，頁面上 floating-ui/popper/tippy 命中數為 0。這與同分類第 1 份（primer）互補：那份線上 anchor-name producers 實測為 0、錨定路徑被屬性開關擋著，但它有 6 個具名 @position-try 退路；本份相反 —— 錨定真的跑，退路卻完全沒有（computedWithFallbacks 0、cssHasPositionTryAtRule false，而 CSS.supports 回 true 表示瀏覽器支援、是原站沒寫），所以 bundle 補了 4 個具名退路 ＋ flip-*，並在 CSS 裡標明那是加的不是拆的。第三個特徵是圓角按**角色**而非尺標命名：--radius-selector（徽章/checkbox）、--radius-field（按鈕/輸入/選單項）、--radius-box（卡片/浮層/modal）三個變數可在不同主題各走各的，壓成單一尺標會失去「膠囊徽章＋小圓角按鈕＋中圓角浮層」並存的味道。第四個是浮層與頁面**同底色**（都是 base-200），靠 1px 邊界線＋淡投影分層，拿掉 border 浮層就與頁面融在一起。按鈕陰影是三層疊加且第一層是 inset 高光（0 .5px 0 .5px oklch(1 0 0 / .06) inset）—— 那是「厚度」的來源，拿掉只會變平貼而不報錯；按鈕上下 padding 為 0、高度靠 min-height，字重實測 6/6 顆都是 600。轉場清單必須含 display 與 overlay ＋ transition-behavior: allow-discrete，少了它們浮層關閉時會瞬間消失；@starting-style 不寫則進場動畫整段不播而退場照播。主題走 [data-theme] 屬性整組換 token，全站顏色都是 oklch 原生、沒有一個 hex，且 primary 在深色下不是把淺色調亮（L 45%→58% 而 C .24→.233 微降，照同色調亮會得到過飽和的紫）。⚠ 本份拆的是原站浮層那組機制，不是 daisyUI 全部 60+ 元件；.af-* 是為讀懂做法而重寫的，不是 daisyUI 的子集。'
colors:
  primary: "#422AD5"
  secondary: "#F43098"
  tertiary: "#00D3BB"
  neutral: "#09090B"
  background: "#F8F8F8"
  text: "#18181B"
  ink: "#18181B"
  surface: "#FFFFFF"
  border: "#EEEEEE"
  onPrimary: "#E0E7FF"
  onSecondary: "#FFFFFF"
  overlayBg: "#F8F8F8"
  overlayBorder: "#EEEEEE"
  backdropBg: "#000000"
  muted: "#F8F8F8"
  textMuted: "#59595F"
  link: "#422AD5"
  focus: "#422AD5"
  neutralContent: "#E4E4E7"
  info: "#00BAFE"
  success: "#00D390"
  warning: "#FCB700"
  error: "#FF637D"
  darkBackground: "#191E24"
  darkSurface: "#1D232A"
  darkBorder: "#15191E"
  darkText: "#ECF9FF"
  darkOverlayBg: "#191E24"
  darkPrimary: "#605DFF"
typography:
  h1:
    fontFamily: 'Outfit, "Noto Sans JP", "Noto Sans", sans-serif'
    fontSize: 36px
    fontWeight: 800
    lineHeight: 1.11
  h2:
    fontFamily: 'Outfit, "Noto Sans JP", "Noto Sans", sans-serif'
    fontSize: 24px
    fontWeight: 700
    lineHeight: 1.33
  h3:
    fontFamily: 'Outfit, "Noto Sans JP", "Noto Sans", sans-serif'
    fontSize: 20px
    fontWeight: 700
    lineHeight: 1.4
  p:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  a:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 1
  body:
    fontFamily: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.6
rounded:
  none: 0px
  s: 2px
  m: 4px
  l: 6px
  xl: 8px
spacing:
  3xs: 2px
  2xs: 4px
  xs: 6px
  s: 8px
  m: 12px
  l: 16px
  xl: 24px
  2xl: 40px
  3xl: 48px
components:
  button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 16px
    height: 40px
    typography: "{typography.button}"
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onPrimary}"
    rounded: "{rounded.m}"
    padding: 16px
    height: 40px
    typography: "{typography.button}"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 16px
  panel:
    backgroundColor: "{colors.overlayBg}"
    textColor: "{colors.text}"
    rounded: "{rounded.xl}"
    padding: 8px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.m}"
    padding: 12px
    height: 40px
  tag:
    backgroundColor: "{colors.border}"
    textColor: "{colors.text}"
    rounded: "{rounded.s}"
    padding: 8px
  link:
    textColor: "{colors.link}"
    typography: "{typography.a}"
---

# Anchor Follow

## Overview

拆解自 **[daisyui.com/components/dropdown](https://api.example.com/components/dropdown/)**
（daisyUI 5.7.47），擷取於 2026-10-03。
風格分類 `anchored-overlay` —— 這個分類的第 **2** 份（配額補滿 2/2）。

bundle 在 `bundles/anchor-follow/`，完整說明見該目錄的 `README.md`。
🔴 **動手改之前先讀 `components/anchor.css`**，那是本份的核心。

---

## 為什麼收這一份（G-19 / G-25：先量再選）

`status.mjs --quota` 顯示 `anchored-overlay` 缺 1（1/2）。
20+ 個候選站實測（`scripts/_cand-anchor-2026-10-03.mjs`，
判準沿用 G-7 第一方 / G-17 識別度在 CSS / G-20 排除 `unset` 展開）：

| 候選 | anchor 維度合計 | 判定 |
|---|---|---|
| **daisyui.com/components/dropdown/** | **42** | ✅ 本份 |
| nerdy.dev | 21 | △ 已抓過（`scroll-linked`）|
| chrome.dev/carousel-configurator | 8 | △ 偏 `ua-generated-ui` |
| developer.chrome.com/blog/anchor-positioning-api | 11 | ❌ CSS 99% 來自 gstatic（非第一方）|
| anchor-tool.com | 6 | ❌ 6KB CSS，無產品 UI |
| m3.material.io / spectrum.adobe.com / atlassian.design | 0 | ❌ |
| polaris / radix / ark-ui / flowbite / shoelace | 0 ~ 2 | ❌ 且 flowbite 有 185 處 JS 定位庫 |
| open-ui.org / una.im / caniuse / chromestatus / wpt.fyi | 0 | ❌ 講這個題目的站自己沒用（G-20 同型）|

> ⚠️ **「最像會用這個技術的站」跟「真的用了的站」是兩回事** ——
> 這次又驗證一次：`open-ui.org`（popover/anchor 規格的官方推廣站）
> 與 `developer.chrome.com` 的 anchor positioning 文章，
> 第一方 CSS 命中都是 0。

G-143 已查：`check_prior_verdict.py daisyui.com` → **exit 0，無否決記錄**
（既有 capture 是 `cascade-layered`，不同維度、不同頁面）。

CSS 第一方 169 條規則 / offsite 0 條（只有 fonts.googleapis.com 的字型）。

---

## 🔴 最重要的理由：它補的是第 1 份的空洞

`anchored-overlay`（primer）那份的 README 自己明寫：
「拆的是 Primer **出貨 CSS 裡**那道階梯，不是『線上就是這樣飛的』」——
實測 5 個元件頁、所有觸發器點過一輪，`anchor-name` producers **仍是 0**。

| | #1 primer | #2 本份 daisyUI |
|---|---|---|
| 錨定線上在跑 | ❌ producers 0 / consumers 0 | ✅ **4 / 4 / orphan 0** |
| 退路 | ✅ `@position-try` 6 個具名 | ❌ **0**（bundle 補上）|
| 方向表達 | 具名 fallback 清單 | **兩軸變數乘積** |
| 浮層尺寸 | 具名尺標 `medium × small` | 寬度工具類 |

> 🔴 **兩份合起來才是完整的 anchored-overlay。**
> 單看任一份都會得到偏掉的印象：
> 只看 #1 會以為「這技術還沒人真的用」，
> 只看 #2 會以為「這流派不需要退路」。

---

## 錨定追隨的實測（本份的核心主張）

打開 popover → 捲動 120px → 量浮層與錨點各自位移
（`scripts/_da-claims-2026-10-03.mjs`，CDP computed 非原始碼）：

| 浮層 | 錨點 | 浮層位移 | 錨點位移 | 跟上 |
|---|---|---|---|---|
| `#changelog` | `--changelog` | (0, −32) | (0, −32) | ✅ |
| `#popover-1` | `--anchor-1` | (0, −120) | (0, −120) | ✅ |

**位移完全相等** ⇒ 位置由錨定關係算出。JS 定位庫命中 **0**。

### ⚠ 同一頁上的反例（「只寫一半」的實物）

`#navbar-item-5` 的 computed `position-anchor` 是 **`normal`**（沒有錨點），
卻照樣宣告著 `position-area: end center` —— 捲動時位移 **(0, 0)**。

> 🔴 `position-area` 有、錨點沒有 ⇒ **整條失效，而畫面上看不出錯。**

---

## 兩個工具的假陰性／誤報（都已查證，不要重複回報）

### ① `extract` 的 contrast warning 是量法誤報

報「1 個按鈕文字對比低於 AA」，指的是 contrast **1.07** 的 "More details"
（`btn-outline`，`backgroundColor: rgba(0,0,0,0)`、`contrastBasis: page-background`）。

實測往上層找有效底色（`scripts/_af-contrast-2026-10-03.mjs`）：
它躺在 `div.card`（`oklch(0.546 0.245 262.881)` = `#155DFC` 藍）上，
且自帶 `data-theme="dark"` ⇒ **真實對比 4.89，通過 AA**。

→ 原站沒做錯，**bundle 不因此改設計**（G-8）。
⚠ 根因同 KNOWN-ISSUES 2026-09-25 那條：
**底色透明時往上層找有效背景，`extract.mjs` 沒有做。** 已另記一條。

### ② `probe-theme` 的 `dualTheme: false` 是假陰性

CDP 切 `data-theme="dark"` 後 **8 個欄位真的變**：

```
htmlColorScheme  light → dark
base100   oklch(100% 0 0)         → oklch(25.33% .016 252.42)   #FFFFFF → #1D232A
base200   oklch(98% 0 0)          → oklch(23.26% .014 253.1)    #F8F8F8 → #191E24
baseContent oklch(21% .006 285.885) → oklch(97.807% .029 256.847) #18181B → #ECF9FF
primary   oklch(45% .24 277.023)  → oklch(58% .233 277.117)     #422AD5 → #605DFF
```

這是 `dualTheme: false` 的**第三條**假陰性路徑
（前兩條：2026-09-25 OS 驅動無切換器、2026-10-02 `light-dark()`）。

---

## 🔴 寫進 bundle 時刻意偏離原站的三處

| # | 偏離 | 理由 |
|---|---|---|
| ① | **補上退路**（4 個 `@position-try` ＋ `flip-*`）| 原站 0 個而瀏覽器支援 ⇒ 是缺口不是流派特徵 |
| ② | outline 按鈕改用 `currentColor` | 原站近白文字成立是因為躺在深藍卡片上；寫死在淺色底會變真缺陷 |
| ③ | 停用狀態不用半透明文字 | 改不透明混色維持可讀；停用靠游標／`aria-disabled` 表達 |

---

## 驗證

庫內五關之外，另補兩支針對「**真的能用**」的腳本：

```bash
node scripts/_af-usable-2026-10-03.mjs    # 26 項 × 2 頁
bash scripts/_af-negctl-2026-10-03.sh     # 負向控制 9/9
```

負向控制植入六個真的會犯的 bug，**每個都必須讓測試變紅、還原後回到全綠**：
拿掉 `position-anchor`（孤兒錨點）、刪掉退路、token 名字拼錯、
拿掉兩軸那條 `position-area`、刪掉深色主題、刪掉 `@font-face`。

### ⚠ 寫驗證時自己踩的三個坑（都是「斷言安靜地量錯目標」）

1. **擠壓測試報 1136px 溢出**，看起來像 CSS 壞了。
   實際是測試先 `scrollTo(0,0)` 再開浮層，而該錨點在 y=1644 ——
   浮層**正確地**跟著畫面外的錨點走（`1514+122−500=1136`，數字完全對得上）。
   → 正解：先 `scrollIntoView` 把錨點捲進視野，且只對錨點可見者斷言。

2. **植入後用 `grep -q '屬性名'` 驗「植入生效了嗎」會誤判** ——
   這些 CSS 的註解裡也寫著同一個屬性名（`anchor.css` 開頭就在解釋
   `position-try`），於是「刪掉了但註解還在」被讀成「植入沒生效」。
   → 正解：數**宣告**（行首縮排 ＋ 屬性 ＋ 冒號），不數字串出現次數。

3. 🔴 **`document.fonts.check()` 不能用來驗字型載到了沒** ——
   把 `@font-face` 整段刪掉後它**仍然回 true**（它問的是
   「這個請求能不能被滿足」，系統字可以滿足）。
   → 正解：要求 `document.fonts` 裡真有 `status === "loaded"` 的
   Outfit FontFace，**並且**比對「用 Outfit」與「用系統字」的算繪寬度不同。

## 特徵 CSS

🔴 **token 只給顏色尺寸，識別度在這裡**（G-83 的固定槽位）。
下面每一條都對得上原站的實測值，不是為了讓 `verify` 變綠而湊的
（G-67：不要扭曲設計去遷就工具）。

對應關係：

| 這裡的宣告 | 原站實測來源 | bundle 裡的對應檔 |
|---|---|---|
| 按鈕三層陰影（第一層 `inset`）| `draft.signature.css.shadows[0]`，6 顆按鈕一致 | `components/components.css` `.af-btn` |
| 透明的 1px 邊框 | `border: 1px solid rgba(0,0,0,0)`（ghost 按鈕）| 同上 `.af-btn-ghost` |
| 斜紋漸層 | `repeating-linear-gradient(-45deg, …)` | 原站用在示範區底紋 |
| hover 換底色 ＋ active 位移 1px | 轉場清單含 `transform`，實測 0.15s | 同上 |
| 浮層同底色靠邊界線分層 | 浮層與頁面都是 `base-200` | `components/anchor.css` |

```css
/* ── 按鈕：三層疊加，第一層 inset 是「厚度」的來源 ──
   🔴 拿掉第一層只會變平貼，不報任何錯（所以寫在這裡而不是靠 token）*/
.btn, .gds-button, [data-comp="button"], [data-comp="button-primary"] {
  border: 1px solid #EEEEEE;
  box-shadow:
    0 0.5px 0 0.5px rgba(255, 255, 255, 0.06) inset,
    0 3px 2px -2px rgba(248, 248, 248, 0.3),
    0 4px 3px -2px rgba(248, 248, 248, 0.3);
  font-weight: 600;
  transition: color .2s cubic-bezier(0, 0, .2, 1),
              background-color .2s cubic-bezier(0, 0, .2, 1),
              border-color .2s cubic-bezier(0, 0, .2, 1),
              box-shadow .2s cubic-bezier(0, 0, .2, 1),
              transform .15s cubic-bezier(.4, 0, .2, 1);
}
.btn:hover, [data-comp="button"]:hover { background-color: #F8F8F8; }
/* 🔴 按下只位移 1px，不動陰影 */
.btn:active, [data-comp="button"]:active { transform: translateY(1px); }
.btn:focus-visible, [data-comp="button"]:focus-visible {
  outline: 2px solid #422AD5;
  outline-offset: 2px;
}

/* ── 浮層／面板：與頁面同底色，靠 1px 邊界線＋淡投影分層 ──
   🔴 拿掉 border 浮層就與頁面融在一起（兩者都是 #F8F8F8）*/
.panel, [data-comp="panel"], .dialogue, [data-comp="dialogue"] {
  background-color: #F8F8F8;
  border: 1px solid #EEEEEE;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .1), 0 1px 2px -1px rgba(0, 0, 0, .1);
}

/* ── 卡片：表面比頁面亮一階（#FFFFFF on #F8F8F8）＋邊界線 ── */
.card, [data-comp="card"], .figure, [data-comp="figure"] {
  background-color: #FFFFFF;
  border: 1px solid #EEEEEE;
  box-shadow: 0 1px 3px rgba(0, 0, 0, .1), 0 1px 2px -1px rgba(0, 0, 0, .1);
}

/* ── 斜紋漸層：原站用在示範區底紋 ──
   實測 repeating-linear-gradient(-45deg, oklch(1 0 0), oklch(1 0 0) 13px,
   oklch(.98 0 0) 13px, oklch(.98 0 0) 14px) —— 13px/14px 是刻意的窄間距 */
.figure, [data-comp="figure"] {
  background-image: repeating-linear-gradient(
    -45deg, #FFFFFF, #FFFFFF 13px, #F8F8F8 13px, #F8F8F8 14px);
}

/* ── 輸入框 ── */
.input, [data-comp="input"] {
  background-color: #FFFFFF;
  border: 1px solid #EEEEEE;
  box-shadow: 0 0.5px 0 0.5px rgba(255, 255, 255, 0.06) inset;
}
.input:focus-visible, [data-comp="input"]:focus-visible {
  outline: 2px solid #422AD5;
  outline-offset: 2px;
  border-color: #422AD5;
}

/* ── 連結 ── */
.link, [data-comp="link"] {
  color: #422AD5;
  border-bottom: 1px solid rgba(66, 42, 213, 0.3);
  text-decoration: none;
  transition: border-color .2s cubic-bezier(0, 0, .2, 1);
}
.link:hover, [data-comp="link"]:hover { border-bottom-color: #422AD5; }
```

---

## 🔴 不在特徵 CSS 裡、但才是本份真正核心的那部分

上面那段是 `verify` 看得懂的槽位。
**但本份的識別度其實在 `components/anchor.css`** ——
`position-area` 的兩軸座標系、錨定追隨、退路階梯，
那些無法用「按鈕/卡片/輸入框」的槽位表達，
`verify` 也驗不到（它只比對 token 值與這幾個槽位的樣式）。

> ⚠️ 這正是 G-7 的形狀：**五關全綠不代表這份拆對了。**
> 所以另外補了 `_af-usable` 與 `_af-negctl` 兩支，
> 專門驗「錨定真的在算位置」這個主張。

---

### ⚠ 還有一個「我自己講錯又自己抓到」的

初版 `anchor.css` 我寫「`inset: auto` 不能省，`position-area` 要生效的前提是
四邊 inset 都是 auto」，並引 G-122 當理由。
負向控制植入後實測：改成 `inset: 0` 浮層座標**一個像素都沒變**
（`ov1 [45,328,208,156]` 等四個全部與基準相同）。

> 🔴 **那是推測冒充實測。** 原因是 popover 的 UA 預設本來就是
> `inset: 0; margin: auto`，而 `position-area` 是先把元素放進格子區域、
> inset/margin 再在該區域內作用 —— 原站 `.dropdown[popover] { margin: auto }`
> 走的正是這條路。已把正確說明寫回 `anchor.css`，
> 並把那個植入換成真正會壞的「拿掉 `position-area`」。
