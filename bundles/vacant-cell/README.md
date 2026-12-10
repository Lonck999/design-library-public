# Vacant Cell

> **空不一定要藏。同一個「空」，原站給了三種處置 ——
> 換外觀、收掉整塊、只拿掉跟內容綁定的那段間距。**

拆解自 [zachleat.com](https://api.example.com/web/firefox-list-all-tabs/)（文章頁與 `/web/` 列表），擷取 **2026-10-21**。
風格分類 `presence-driven` —— **第 2 份（2/2）**，第 1 份是 [`presence-slot`](../presence-slot/README.md)。

主題檔：[`systems/zachleat-post/DESIGN.md`](../../systems/zachleat-post/DESIGN.md)
（capture slug 是 `zachleat-post`，bundle 名是 `vacant-cell`）

---

## 為什麼是這站（選站紀錄）

`presence-slot` README 文末在 2026-10-20 寫好了第 2 份要補什麼，並點名首選：

- 🔴 **父層看子層**（`:has(> x:empty)`）的真實案例 —— 第 1 份只有標示非原站的最小實作
- 🔴 **空狀態換外觀而不是藏起來** —— 第 1 份四個落點全是「空就零佔位」
- 首選 `zachleat.com`（候選器 core 14、3/4 軸、7 元件）；
  ⚠️ BACKLOG 10-04 那句「網域已有否決記錄」已於 10-20 校正為誤讀

今晚重查：

| 查什麼 | 結果 |
|---|---|
| `python3 scripts/check_prior_verdict.py zachleat.com` | ✅ captures/ 無既有記錄 |
| 候選器 `V=1 N=40 node scripts/_cand-empty-2026-10-20.mjs https://api.example.com/` | core 14、7 條命中（全部第一方、util/3rd/hash 皆 0） |
| 🔴 規則在真實頁面上有沒有東西可量 | `curl` 4 篇文章：**最新一篇 `firefox-list-all-tabs` 的 Newer `dd` 是空字串**、其他 3 篇兩格都有；`/web/` 列表 480 個標籤槽 62 個空 |

⇒ capture 文章頁選**最新那一篇**，因為只有它的 `dd:empty` 是自然出現的。

⚠️ **候選器的 7 條裡有 1 條本份沒收**：`.sub em:empty { display:none }` ——
`/web/` 與文章頁 `curl` 都找不到 `.sub`（0 處），量不到就不寫。

---

## 三種處置（原站線上 CDP 實測 15/15）

```bash
node scripts/_zp-origin-2026-10-21.mjs   # 結果存 captures/zachleat-post/presence-origin.json
```

| # | 落點 | 空的時候 | 有內容時 | 為什麼不是直接藏 |
|---|---|---|---|---|
| ① | `dl.nextprev dd:empty` | **332×175 格子留著**、`rgb(36,39,42)`、`not-allowed`、圓角 10.89px | 透明、`auto`、0 | 兩欄 grid 藏掉一格另一格會跑位；「沒有下一篇」本身就是資訊 |
| ② | `table-of-contents:has(.top5:last-child, ol:empty) > *` | 標題＋ol 全 `none`、元件盒高 **0** | 盒高 156 | 空的是 ol，該消失的是**連同標題**的整塊 |
| ③ | `.tags:empty`＋`:not(:empty)::before` | 1440 寬：**不藏**，點線照樣拉到 517px，只有 `margin-right` 是 **0** | `margin-right` 9.5～10px（0.5em） | 點線屬於「標題 …… 標籤」這一列，不屬於標籤 |
| ③′ | 同上，390 寬 | `display:none` | — | 窄版不是一行，點線沒意義 |

另外驗過：

- 🔴 **空白字元坑在原站也成立**：空 `dd` 塞 `"\n  "` ⇒ 停用外觀消失、`cursor: auto`
- 雙主題：原站是 `@media (prefers-color-scheme)`＋`[data-theme]` 手動覆寫兩條路；切 `data-theme` 兩輪，11 個 `--z-color-*` 有 9 個變；**兩個主題下空格都 ≠ 頁面底**（`#F4F4F4` vs `#FFF`、`#24272A` vs `#1D1D1D`）
- 擷取衛生（cron 沒有目視，改 DOM 探測）：遮罩 0、dialog 0、popover 0、可見 iframe 0、body 未鎖捲動

### ⚠️ 誠實的空洞：② 在原站沒有自然出現

兩篇實測頁（`firefox-list-all-tabs` 1 個 h2、`table-of-contents` 5 個）**都有標題**，
`:has` 都不成立。②的「空 ⇒ 收掉」是我**把 `ol` 清空**才觸發的（量完立刻還原）。
⇒ 它證明的是「**規則在原站真的有效**」，不是「原站常常出現空目錄」。
窄於 61.25em 時原站整條規則不適用（元件 `display: inline`）。

---

## 與 presence-slot 的分界

| | presence-slot | **vacant-cell** |
|---|---|---|
| 誰判斷空不空 | 元素看**自己** | ① 自己 ② **父層看子層** ③ 自己 |
| 空了之後 | 一律零佔位 | ① **換外觀，格子留著** ② 收整塊（含兄弟） ③ **只少一段間距** |
| 主題 | 單一淺色 | 雙主題（media ＋ `data-theme`） |

---

## 檔案

```
styles.css                   單一入口（@import 五支，順序寫在檔頭）
tokens/colors.css            雙主題色彩（原站 :root、prefers-color-scheme:dark 與 [data-theme=dark] 逐字）
tokens/scale.css             字級與間距（em 連鎖，不發明 4/8/16 階）
tokens/presence.css          🔴 本份識別度全在這支；:empty 只准出現在這裡
components/layout.css        基礎元素與版面
components/components.css    nextprev / toc / posts / tag / btn
components/components.bundle.js
examples/home.html           文章頁：Newer 格停用、目錄零佔位、2 個空標籤槽
examples/ui-kit.html         三種處置並排 ＋ 空白字元坑 ＋ 主題切換
.no-webfonts                 刻意不內嵌字型（理由在檔內）
```

### 用法

```html
<link rel="stylesheet" href="styles.css">

<!-- 兩格永遠都輸出；沒有那一篇就留「真正的空字串」 -->
<dl class="vc-nextprev">
  <dt class="vc-np-next"><span>&lt; Older</span></dt><dd class="vc-np-next"><a href="…">…</a></dd>
  <dt class="vc-np-prev"><span>Newer &gt;</span></dt><dd class="vc-np-prev"></dd>
</dl>

<!-- 目錄：SSR 輸出標題＋空 ol，由 buildToc 填；填不到就整塊消失 -->
<nav class="vc-toc"><div class="vc-toc__title">On this Page</div><ol></ol></nav>
<script>VacantCell.buildToc(document.querySelector('.vc-toc'));</script>
```

### 🔴 三條紅線

1. **不要用 JS 判斷空不空**（`el.hidden = !x`、`cond && '<dd…'`）—— `assertNoJsPresenceHacks()` 會 throw
2. **槽裡不可以有空白字元** —— 模板縮排會讓 ① 的停用外觀靜默消失；用 `auditWhitespaceSlots()` 掃
3. **不要因為「空」就把 `dd` 拿掉** —— ① 的整個重點是格子留著

---

## 驗證（全部可重跑）

| 指令 | 結果 |
|---|---|
| `node scripts/_zp-origin-2026-10-21.mjs` | **原站** 15/15 |
| `node scripts/_vc-claims-2026-10-21.mjs` | **bundle** 22/22（每組分母哨兵＋負向斷言） |
| `bash scripts/_vc-negctl-2026-10-21.sh` | 負向控制 **6/6** 落在預期主張；還原 md5 逐位元相同、還原後全綠 |
| `node scripts/verify.mjs zachleat-post` | 色彩 2/2、主色覆蓋 5/5、排版 7/7、圓角通過、特徵 CSS 4/4 |

### 我自己在這份踩的坑（都在交付前抓回）

1. **主張驗證第一版 2 條紅**，兩條都是我寫死了數字而不是寫關係：
   - 空格底色寫死 `#F4F4F4` —— headless 系統偏好深色，預設主題是 dark（`#24272A`）。
     改成「＝ 當下 `--zp-bg-alt` 解出的值」，主題各自的值交給 ⑤ 驗
   - 間距寫死 `8px` —— `0.5em` 跟著 li 字級 18.4px 解出 9.2px（原站同理量到 9.5～10px）。
     改成「＝ 0.5 × 該元素 font-size 且 ≠ 0」
   - 🔴 **沒有降低門檻讓它變綠**：兩條改完的鑑別力都比原本高（負向控制 ①④⑤ 證明）
2. 原站實測腳本第一版有一條 `… || true` 的斷言（量窄版目錄）—— **永遠會綠**。
   寫完立刻改成「只記錄不斷言」，因為我沒有那個狀態的可靠判準
3. `verify.mjs` 第一輪報「4 個原站主色沒對應」—— **它是對的**：那是標籤槽裡的
   社群徽章（view／like／reply 底色）與 about 區的 `color-mix` 底。已補進 token 與元件，
   不是把 verify 調鬆
4. 卡片縮圖的底色我第一版寫了 `linear-gradient(primary, bg-alt)` —— 原站那裡是 OG 截圖，
   漸層是我發明的。改成 primary 實色並標「非原站」

### 偏離原站（逐條）

| 偏離 | 理由 |
|---|---|
| `:has(ol:empty)` 拿掉 `@media (width >= 61.25em)` 與 `.rail-toc` 前綴 | 讓元件自己成立；要不要放側欄交給 layout |
| 焦點環推廣到全域 `:focus-visible` | 原站只有 `select[data-filter-key]` 有寫，其他靠 UA 預設 |
| nextprev 卡片用 primary 實色 | 原站是 OG 截圖（`screenshot.11ty.app`），不可內嵌 |
| 標題 `clamp()` | 原站靠 em 連鎖縮；本份沒有那條連鎖，所以給明確的上下限 |
| 字型不內嵌 | Hex Franklin Tight 授權查不到（見 `.no-webfonts`） |

### 量測器的錯（KNOWN-ISSUES 候選）

- `theme-modes.json` 報 `changedVars: []`，light 那組 vars 也是深色值 ——
  🔴 **KNOWN-ISSUES 2026-10-14 OPEN 再發**（probe-theme 兩次量測共用同一份 CSSOM）。
  第二個站確認 ⇒ 「對所有站都回空」的可能性更高。`bg`／`ink` 兩欄是對的。
  ⚠️ 我第一版這裡寫「`<html>` 被 JS 標上 `data-theme=dark`、media 切不動、是第三種形狀」——
  **那是推測**。實測（`setEmulatedMedia` 兩輪）：`<html>` 兩輪都沒有 `data-theme`、
  `localStorage.theme` 是 null、`--z-color-bg` 照樣 `#fff → #1d1d1d`。見 AGENT-LESSONS G-190
- 候選器的 `rules=1206` 正則拆不出 nesting 的父選擇器（10-20 已預警）；
  本次改讀 `captures/zachleat-post/styles.css`（capture 已展開成 `& …` 的巢狀形式）逐條對上下文
