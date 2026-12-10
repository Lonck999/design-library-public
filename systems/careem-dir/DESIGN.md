---
version: alpha
name: Turn Signal
themeReinterpretation: false
description: '起點終點全寫邏輯屬性（padding-inline、inset-inline、text-align: start、margin-inline-start: auto 把動作群推到終點），方向分支只用 :dir(rtl) 偽類、整份沒有任何 [dir] 屬性選擇器 —— :dir() 依元素自己的方向判斷，所以 RTL 頁裡 dir="ltr" 的孤島（英文引言卡、語言切換連結）不必重設任何東西就不中；原站 Tailwind 的 rtl: 變體編譯成 :where(:dir(rtl), [dir=rtl], [dir=rtl] *)，後兩支會選中孤島裡的子孫（本機實測孤島裡的箭頭被翻）。每條 :dir(rtl) 規則只改該元件自己的一個 token，不放其他宣告（同原站手寫的 .edge-fade:dir(rtl) { --edge-fade-angle: 270deg }）：遮罩／漸層角度 90↔270deg（linear-gradient 沒有 to inline-start）、箭頭 --ts-arrow-x ±1（scale）、clip-path 多邊形每個 X 寫成 50% + (x − 50%) × ±1，一個公式產出兩個方向的鏡像。只有指向終點的箭頭翻；地球、關閉不翻。字族跟 :lang() 走不跟方向走（:lang(ar) 才加 SF Arabic／Geeza Pro 後備），而且每個帶 lang 的元素要自己再套一次 font-family —— body 的 font 簡寫會在 body 那層把 var() 算成字串往下繼承。軌道 JS 不讀方向：上一個／下一個用 scrollIntoView({ inline: start })、起點終點用 Math.abs(scrollLeft)。視覺沿用 careem：76px 近黑半透明 header、8px 圓角 lozenge 按鈕（#00342C 底 #00E784 字／白底 #D4D6D6 框）、白底 1px #E8EBEA 16px 圓角服務卡、40/48 700 標題、#002923 頁尾。拆解自 careem.com/ar-AE（＋/rides/ 的箭頭面板），擷取 2026-11-24，只做淺色，風格分類 direction-mirrored 第 2 份。'
colors:
  primary: "#00342C"
  secondary: "#00E784"
  tertiary: "#FFFFFF"
  neutral: "#474747"
  background: "#F7FAFC"
  surface: "#FFFFFF"
  text: "#000000"
  ink: "#232424"
  heading: "#232424"
  muted: "#474747"
  line: "#E8EBEA"
  focus: "#008470"
  action: "#00342C"
  onAction: "#00E784"
  accent: "#008470"
  night: "#081411"
  footer: "#002923"
typography:
  h2:
    fontFamily: '"Careem Sans", Inter, "SF Arabic", "Geeza Pro", "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif'
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
  h3:
    fontFamily: '"Careem Sans", Inter, "SF Arabic", "Geeza Pro", "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif'
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
  body:
    fontFamily: '"Careem Sans", Inter, "SF Arabic", "Geeza Pro", "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
  button:
    fontFamily: '"Careem Sans", Inter, "SF Arabic", "Geeza Pro", "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif'
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
  small:
    fontFamily: '"Careem Sans", Inter, "SF Arabic", "Geeza Pro", "Segoe UI", Tahoma, "Noto Sans Arabic", sans-serif'
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 32px
  xl: 48px
rounded:
  none: 0px
  sm: 8px
  md: 16px
  full: 9999px
components:
  button:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.sm}"
    padding: 8px 12px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 28px 32px
---

# Turn Signal

> **起點終點全寫邏輯屬性；方向分支只用 `:dir(rtl)`、沒有任何 `[dir]` 選擇器，所以孤島不必重設就不中。每條 `:dir(rtl)` 只改該元件自己的一個 token：角度 90↔270、箭頭 ±1、clip-path 多邊形 X 的 ±1。字族跟 `:lang()` 走。**

拆解自 [careem.com/ar-AE](https://api.example.com/ar-AE/)（＋[/rides/](https://api.example.com/ar-ae/rides/) 的箭頭面板），擷取 2026-11-24（淺色）。風格分類 `direction-mirrored` —— **第 2 份**（滿額 2/2）。bundle 名 `turn-signal`。

## 為什麼選這站（以及推翻 11-23 的「量太小」）

11-23 第 1 份 `edge-swap` 的 DESIGN.md 把 careem 判「量太小」（fetch 初篩只看到 1 條手寫 `:dir(rtl)`）。今晚補第 2 份時照 BACKLOG 第 2 份表的第 4 列（「`:dir()` 偽類取代屬性選擇器｜第 1 份 token 掛 `[dir]`」）回頭量，發現當時只數了手寫規則：

| 量什麼（`scripts/_cd-orig-2026-11-24.mjs`、`_cd-chevron-2026-11-24.mjs`） | 結果 |
|---|---|
| 樣式表 `:dir(` 規則 | 5 條：手寫 `.edge-fade:dir(rtl) { --edge-fade-angle: 270deg }` ＋ Tailwind `rtl:` 變體 4 條（`-scale-x-100`、`rotate-180`、兩條 `clip-path`）|
| 首頁翻面 | 6 個，全是服務卡 CTA 的 → 箭頭（`rtl:-scale-x-100`）|
| /rides/ | `rtl:rotate-180` 4 個（chevron）、箭頭面板 `sm:[clip-path:…] sm:rtl:[clip-path:…]` |
| 頁上邏輯 utility | `ps-*` 5、`pe-*` 5、`text-start`、`lg:start-*`、`lg:end-*`、`border-s`；物理只有 `left-1/2 -translate-x-1/2`（對稱置中，本來就不分方向）|
| 字族 | `:lang(ar) { --font-family-brand: "Careem Sans", "Inter", "SF Arabic", "Geeza Pro", … }`；英文頁 `"Careem Sans"`／`"Careem Sans", Inter` |
| live DOM 的 `[dir]` | 只有 `<html dir=rtl>`；`a lang=en` 2 個（語言切換）|
| `.edge-fade` 頁上實例 | **0**（首頁＋11 個服務頁 fetch 都是 0）—— 規則照收，README 標明「只在樣式表」|

⚠ `_rtl-live-2026-11-23` 量到的 **BIDI=117 不是 bidi 隔離**：ar 與 en 兩頁一模一樣（section 5、div 77、p 19…），是 Chrome UA 樣式表給 div／p 等區塊元素的 `unicode-bidi: isolate`（本份 T13 驗：div／p＝isolate、span＝normal）。那支的 BIDI 欄對「站有沒有做 bidi」沒有鑑別力。

## 原站的兩個破口（本份修掉）

| 破口 | 實測 | 本份 |
|---|---|---|
| Tailwind `rtl:` 變體 ＝ `:where(:dir(rtl), [dir=rtl], [dir=rtl] *)` | 後兩支是屬性選擇器，RTL 頁裡 `dir="ltr"` 孤島的子孫照中；T5 在孤島裡插原寫法 ⇒ `scale: -1 1`（翻了），插純 `:dir(rtl)` ⇒ 不翻 | 只寫 `:dir(rtl)` |
| /rides/ 箭頭面板：clip-path 寫兩遍、內距寫物理 `sm:pr-[88px] sm:pl-11` | ar 頁 `padding-left 44／padding-right 88`、多邊形尖端在左 ⇒ **尖端那側只剩 44、起點那側 88**（en 頁反過來才是設計意圖）；兩個多邊形不是鏡像（LTR 尖端削 10%＝57px、RTL 14%＝80px）| `padding-inline: 44px 88px`；一個多邊形公式 × `--ts-chev-f` |

## 特徵 CSS（探針槽位）

探針頁沒有方向槽位。`.btn`＝lozenge 主按鈕、`.card`＝服務卡、`.link`＝卡片 CTA、`.panel`＝下載推廣卡（原站 cards[7]：120deg 綠→近黑漸層、24px、56px 64px）、`.input` 沿用 tertiary 按鈕框色。

```css
.btn, [data-comp="button"] { display: inline-flex; align-items: center; gap: 4px; background-color: #00342C; color: #00E784; border: 1px solid #00342C; border-radius: 8px; padding: 8px 12px; font-size: 14px; font-weight: 600; line-height: 20px; transition: background-color .15s cubic-bezier(.4, 0, .2, 1); }
.btn:hover, [data-comp="button"]:hover { background-color: #00493E; }
.card, [data-comp="card"] { background-color: #FFFFFF; color: #232424; border: 1px solid #E8EBEA; border-radius: 16px; padding: 28px 32px; text-align: start; }
.link, [data-comp="link"] { color: #008470; font-weight: 600; text-decoration: none; }
.panel, [data-comp="panel"] { --ts-promo-f: 1; color: #FFFFFF; border: 1px solid rgba(255, 255, 255, .08); border-radius: 24px; padding: 56px 64px; background-image: radial-gradient(90% 130% at calc(50% - 38% * var(--ts-promo-f)) 10%, rgba(0, 231, 132, .13), transparent 55%), linear-gradient(calc(180deg + 60deg * var(--ts-promo-f)), #00E784 0%, #081411 72%); }
.panel:dir(rtl), [data-comp="panel"]:dir(rtl) { --ts-promo-f: -1; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #232424; border: 1px solid #D4D6D6; border-radius: 8px; padding-inline: 12px; }
```

## 四條紅線（`scripts/_tsg-claims-2026-11-24.mjs`）

1. **起點終點只寫邏輯屬性**（T2、T12）
2. **方向分支只用 `:dir(rtl)`，沒有 `[dir]`**（T1；為什麼：T5）
3. **每條 `:dir(rtl)` 只改該元件自己的 token**（T1）—— 分支裡沒有 `scale:`、`clip-path:`、`padding-*:`，只有 `--ts-*`
4. **邏輯屬性碰不到的三件事吃元件 token**：角度（T8）、箭頭（T4）、多邊形 X（T6、T7）

## Do / Don't

| ✅ | ❌ |
|---|---|
| `.ts-arrow { scale: var(--ts-arrow-x) 1 }` ＋ `.ts-arrow:dir(rtl) { --ts-arrow-x: -1 }` | `[dir=rtl] .ts-arrow { transform: scaleX(-1) }`（孤島裡也翻）|
| `.ts-fade:dir(rtl) { --ts-fade-angle: 270deg }` | `[dir=rtl] .ts-fade { mask-image: linear-gradient(270deg, …) }` 整串重抄 |
| `padding-inline: 44px 88px` ＋ 多邊形 × `--ts-chev-f` | `padding-right: 88px; padding-left: 44px` ＋ RTL 再寫一個手算的多邊形 |
| `:lang(ar) { --ts-font: … "Geeza Pro" … }` ＋ `[lang] { font-family: var(--ts-font) }` | 字族掛在 `[dir=rtl]` 上（希伯來文也 RTL，但不需要阿拉伯文後備）|
| JS `Math.abs(track.scrollLeft)`、`scrollIntoView({ inline: 'start' })` | `scrollLeft > 0` 判斷是否離開起點（RTL 時永遠 ≤ 0）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| draft 按鈕前兩名（تخصيص、قبول الكل）| cookie 同意卡（viewport.png 左下、mobile 底部）| 主按鈕取 header／hero 的 `.lozenge-button--primary／--tertiary`（`_cd-look`）|
| 按鈕樣本 4（<5）| 原始碼線索 8、數量吻合 | 小站；按鈕只有 lozenge 一種，兩個變體都收 |
| 12 組 keyframes | hero 輪播／縮放、搜尋浮層、進度條 | 只收 `cueBob`（往下滑提示，垂直、不分方向）；其餘不在本份範圍 |
| 卡片 CTA #008470 | 白底 4.63、#F7FAFC 底 4.42 | 只放在白底（卡片、chip）|
| 字型 | Careem Sans 專有 | 不內嵌（`.no-webfonts`）|
