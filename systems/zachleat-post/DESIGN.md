---
version: alpha
name: Vacant Cell
themeReinterpretation: false
description: '空不一定要藏。同一個「空」，zachleat.com 給了三種處置：①換外觀——最新一篇沒有「Newer」時 dl.nextprev 的 dd 照樣輸出、照樣佔 332×175 的格子，dd:empty 把它畫成 bg-alt＋cursor:not-allowed＋0.5em 圓角的停用格，因為兩欄 grid 藏掉一格另一格會跑位，而「這裡沒有下一篇」本身就是資訊；②收掉整塊——table-of-contents:has(.top5:last-child, ol:empty) > * 是父層看子層，空的是 ol 但該消失的是連同「On this Page」標題的整個元件；③只拿掉跟內容綁定的間距——/web/ 列表寬版的空 .tags 不藏，::before 點線引導照樣拉到底，只有 :not(:empty)::before 的 0.5em margin-right 跟著標籤出現，窄版才 .tags:empty{display:none}。拆解自 /web/firefox-list-all-tabs/ 與 /web/（擷取 2026-10-21），presence-driven 第 2 份（2/2），補第 1 份 presence-slot 文末點名缺的「父層看子層」與「空狀態換外觀而非藏起來」。原站線上 CDP 實測 node scripts/_zp-origin-2026-10-21.mjs 15/15（每組分母哨兵＋負向斷言）。⚠ 目錄的空狀態在原站兩篇實測頁都沒有自然出現（兩篇都有 h2），只有把 ol 清空才觸發，所以②是「規則真的有效」而不是「原站常見」。⚠ YAML 色值是深色那套：capture 時 headless 的系統偏好是 dark（prefers-color-scheme 生效，<html> 並沒有 data-theme）。theme-modes.json 報 changedVars:[] 是 KNOWN-ISSUES 2026-10-14 OPEN 的探針 bug 再發，不是原站問題；雙主題改由 CDP 切 data-theme 兩輪量，11 個 --z-color-* 有 9 個真的變。'
colors:
  # 🔴 深色那套（對得上 capture 的 computed.json）；淺色見 bundles/vacant-cell/tokens/colors.css
  primary: "#3C603C"
  secondary: "#8FD08F"
  tertiary: "#FFB84D"
  neutral: "#24272A"
  background: "#1D1D1D"
  text: "#F2F2F2"
  ink: "#F2F2F2"
  body: "#C7C9CB"
  surface: "#24272A"
  heading: "#F2F2F2"
  muted: "#9A9EA1"
  border: "#3A3D40"
  link: "#8FD08F"
  focus: "#6EE06E"
  accent: "#8FD08F"
  vacant: "#24272A"
  fireBg: "#4A3216"
  fireText: "#FFB84D"
  boostBg: "#1A3D1A"
  likeBg: "#3D1414"
  viewBg: "#0C2F45"
  replyBg: "#2E1F45"
  aboutBg: "#2A372A"
typography:
  h1:
    fontFamily: '"Hex Franklin Tight", system-ui, sans-serif'
    fontSize: 80px
    fontWeight: 900
    lineHeight: 1
  h2:
    fontFamily: '"Hex Franklin Tight", system-ui, sans-serif'
    fontSize: 53.2632px
    fontWeight: 900
    lineHeight: 1.4
  p:
    fontFamily: 'Lato, Numero, system-ui, sans-serif'
    fontSize: 20.125px
    fontWeight: 400
    lineHeight: 1.65
  a:
    fontFamily: 'Lato, Numero, system-ui, sans-serif'
    fontSize: 18.4px
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: 'Lato, Numero, system-ui, sans-serif'
    fontSize: 18.4px
    fontWeight: 400
    lineHeight: 1.65
  button:
    fontFamily: 'Lato, Numero, system-ui, sans-serif'
    fontSize: 19px
    fontWeight: 600
    lineHeight: 1.2
  body:
    fontFamily: 'Lato, Numero, system-ui, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.4
spacing:
  # extract 報「間距基數未測得」是對的：原站間距全是 em 乘出來的，不填 base
  tag-gap: 4px
  leader-gap: 8px
  np-row: 8px
  page-gutter: 16px
rounded:
  none: 0px
  sm: 4px
  md: 8px
---

> **空不一定要藏。同一個「空」，三種處置：換外觀、收掉整塊、只拿掉跟內容綁定的間距。**

拆解自 [zachleat.com](https://api.example.com/web/firefox-list-all-tabs/)，擷取 2026-10-21。
風格分類 `presence-driven` —— **第 2 份（2/2）**。第 1 份是 `presence-slot`（sarasoueidan.com）。

完整選站紀錄、量測、偏離與誠實的空洞：`bundles/vacant-cell/README.md`。

## 三種處置（原站逐字）

```css
/* ① 換外觀：格子留著，畫成停用 */
dl.nextprev dd:empty { background-color: var(--z-color-bg-alt); cursor: not-allowed; border-radius: .5em; }

/* ② 父層看子層：ol 空 → 整個元件（含標題）收掉 */
.rail-toc table-of-contents:has(.top5:last-child, ol:empty) > * { display: none; }

/* ③ 只有跟內容綁定的那段間距跟著內容出現 */
.posts li:not(.subhed) .tags { flex-grow: 999;
  &:empty { display: inherit; }
  &::before { content: ""; border-bottom: 1px dotted var(--z-color-border); flex-grow: 999; min-width: .75em; }
  &:not(:empty)::before { margin-right: .5em; } }
.tags:empty { display: none; }   /* ≥45em 的上面那條 display:inherit 蓋掉它 */
```

| 落點 | 空的時候（實測） | 有內容時 |
|---|---|---|
| `dd` | 332×175、`rgb(36,39,42)`、not-allowed、圓角 10.89px | 透明、auto、0 |
| 目錄 | 子元素全 none、盒高 0 | 盒高 156 |
| `.tags`（1440） | flex、寬 517、點線、margin-right **0** | margin-right 9.5～10px |
| `.tags`（390） | **display:none** | — |

## 與 presence-slot 的分界

presence-slot 四個落點全是「元素看自己空不空 ⇒ 空就零佔位」。本份三個落點**沒有一個是單純零佔位**：
① 空了反而要有外觀；② 判斷的是子層、隱藏的是兄弟；③ 空了只少一段間距、主體留著。

## 🔴 同一個坑：只有空白字元 ≠ `:empty`

原站實測：在空 `dd` 塞 `"\n  "` ⇒ 停用外觀消失、變回透明。模板縮排就會觸發，而且靜默。

## 元件外框與互動狀態（原站逐字）

```css
/* 標籤：1px 實線外框、0.5em 圓角（探針槽位 button） */
.tags a[href].tag:not(.tag-borderless), .btn, [data-comp="button"] { border: 1px solid var(--z-color-border, #3A3D40); }
.tags .tag, .btn, [data-comp="button"] { color: var(--z-color-text-secondary, #9A9EA1); border-radius: .5em; padding: .25em .5em; }
/* 社群徽章：各自一組底／字，兩個主題都 ≥ 6.59（python 實算） */
.tag-social--view { color: var(--z-color-badge-view-text); background-color: var(--z-color-badge-view-bg); }
/* 上／下一篇的縮圖：1px 外框＋唯一一組外陰影；未 hover 時 0.85 透明（探針槽位 card） */
dl.nextprev .project_img, .card, [data-comp="card"] { border: 1px solid var(--z-color-border, #3A3D40); box-shadow: rgba(0,0,0,.2) 0 2px 12px; }
dl.nextprev a[href]:not(:active, :focus) .project_img:not(:hover) { opacity: .85; }
/* 留言頭像：用 inset 1px 當外框（不是內凹立體）（探針槽位 figure） */
.static-comments-mention, .figure, [data-comp="figure"] { box-shadow: inset 0 0 0 1px var(--z-color-text-tertiary, #8A8D90); }
/* 連結與焦點 */
:link:active, :link:hover, :link:focus, :visited:hover { color: var(--z-color-link-active); }
select[data-filter-key]:focus-visible { outline: 2px solid var(--z-color-link-active); outline-offset: 2px; }
```

⚠️ 本份把 `select` 那條焦點推廣到 `:focus-visible` 全域（原站其他元素靠瀏覽器預設），理由：
空格是 `cursor: not-allowed` 但仍在 tab 順序之外，有內容那格的連結必須看得到焦點。

## preflight／draft warning 的處置（G-3）

| warning | 查證 | 處置 |
|---|---|---|
| 間距基數未測得（0.32） | 觀測值全是 em 乘出來（.25em／.5em × 不同字級） | 不填 base，只列原站用到的值 |
| 特徵：inset 陰影 | 22 處 `0 0 0 1px inset` 全是 `.static-comments-mention`（留言區頭像的 1px 內框），另 1 處是 `<progress>` 軌道 —— 兩者都是當外框用，不是內凹立體 | 不提供 inset token |
| theme-modes `changedVars: []` | 🔴 KNOWN-ISSUES 2026-10-14 OPEN 再發（兩次量測共用同一份 CSSOM）；原站 media 切換實測正常 | 改用 CDP 切 `data-theme` 兩輪量 computed，9/11 變 |
| 按鈕 9 | 有一半是 `.tag`（徽章）不是按鈕 | 按鈕不是本份識別度，`.vc-btn` 依 `.tag` 外框語言最小寫 |
