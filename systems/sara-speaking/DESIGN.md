---
version: alpha
name: Presence Slot
themeReinterpretation: false
description: '留白、外框、底色、圖示只在有內容時出現——「這裡要不要渲染」交給 UA 的 :empty 判斷，不交給模板條件或 JS。拆解自 sarasoueidan.com 的 /speaking/ 與 /newsletter/（擷取 2026-10-20），風格分類 presence-driven 的第 1 份（維度 2026-10-20 新增）。選題依據是資料不是印象：_gap-2026-10-19.sh 的 W 組 :empty 在 65 份 bundle 是 0 處、76 份 capture 是 398 處，而 10-19 那輪實測了 R/T/X/AA 四個叢集唯獨 W 沒實測。候選實測器 _cand-empty-2026-10-20.mjs（utility、第三方套件、建置 hash 三種假陽性分流，併發上限 4）掃約 120 站，核心 ≥10 且 ≥2 軸且 ≥3 元件的只有五站：gwern.net 與 daisyui 已是既有 capture、chrisburnell.com 的 16 條命中全是 th:not(:empty) 一個元件、zachleat.com 留給第 2 份（它有本份缺的 :has 軸；BACKLOG 10-04 稱它網域已被否決是誤讀，那是 webawesome 的 @layer 表），sarasoueidan.com 是第 1 份的選擇。原站四個落點用 CDP 在線上頁實測 10/10（_ps-origin-2026-10-20.mjs）：/speaking/ 的 120 個 .event__type span 裡 50 個是空的，空的寬 0 無底、有字的長成 #DDDDDD 大寫 pill——模板一律輸出兩個槽而由 :not(:empty) 決定誰長出來，取代的是模板裡的 if；/newsletter/ 預先放在 DOM 裡的 role=status 與 role=alert 平時盒高 0，注入文字後長出 padding 16 與 #D4ECD9／#F6D6D7 底與 8px 圓角，清空後回到 0，alert 才有 ::before 警示圖示而 status 被明確關掉（因為 [role=status][aria-live=assertive] 會同時命中兩組規則）；p:empty 收合成 display:none。live region 必須預先存在是無障礙的要求（螢幕閱讀器只播報既有 region 的內容變動），所以它平時一定是空的，:not(:empty) 讓它平時零佔位。本維度唯一的靜默失敗是「只有空白字元的元素不算 :empty」：在原站的 status 裡塞一個換行加兩個空格就長出 32px 高的空框，Selectors 4 曾想改成忽略空白但沒有瀏覽器實作，所以模板縮排會讓規則靜默失效——bundle 的 auditWhitespaceSlots() 專抓這個並在 ui-kit 示範。主張驗證 _ps-claims-2026-10-20.mjs 19/19 全部量 computed 與盒子尺寸且每組有負向斷言與分母哨兵，負向控制 _ps-negctl-2026-10-20.sh 五個植入（拿掉標籤的 :not(:empty)、拿掉 status 的 :not(:empty)、拿掉 p:empty、拿掉 :has 分隔符、在 components.css 偷放 :empty）每個都落在預期的那條主張，還原後逐位元相同且回到全綠。:empty 只准出現在 tokens/presence.css，這是結構性保證不是載入順序。量測器的錯要記下來：extract.mjs 報主題 dark、底色 #000000，實際原站 body 與 html 都是 transparent（畫布白），fallback 拿到的 backgrounds[0] 是頁面中段一個 .slice--black 區塊；截圖像素統計 viewport 白 90.0% 黑 6.2%。原站三個被引用的變數 --secondary-text-color、--dark-text-color、--body-background-color 與 pill 用的 --step--1 從未定義，本份一律寫成實測 computed 實際生效的值而不是補一個原站沒有的值。誠實的空洞：存在驅動的三個表面（pill、status、alert）與畫布的非文字對比只有 1.36、1.25、1.35，header 分隔線 1.74，都沒過 WCAG 1.4.11 的 3.0——那是原站的值照抄不改，處置是 forced-colors 下補 CanvasText 邊框；文字對比全部 ≥6.26。第 4 軸「父層看子層」(:has(> x:empty)) 原站沒有，本份放了最小實作並標示非原站，留給第 2 份補。字型不內嵌（.no-webfonts）：原站主字族就是系統字體堆疊，Google Fonts 那支 link 因為原站網址少了一個 & 而回 400 從未生效。'
colors:
  # 🔴 全部來自 captures/sara-speaking/presence-origin.json（線上 CDP 實測）。
  #   不是 draft.json —— 那份把頁面底判成 #000000（見 description）。
  primary: "#FF369C"
  secondary: "#F8D204"
  tertiary: "#111111"
  neutral: "#DDDDDD"
  background: "#FFFFFF"
  text: "#000000"
  ink: "#000000"
  surface: "#F0F0F0"
  heading: "#000000"
  muted: "#333333"
  link: "#000000"
  focus: "#000000"
  accent: "#FF369C"
  onPrimary: "#000000"
  tag: "#DDDDDD"
  status: "#D4ECD9"
  alert: "#F6D6D7"
  danger: "#B32221"
typography:
  # 系統字體堆疊（原站 --font-family；標題另走 system-ui 開頭的堆疊）。
  # 內文 calc(.2vw + 1.1rem)，1440 寬實測 20.48px。
  h1:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 47.776px
    fontWeight: 900
    lineHeight: 1.2
  h2:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif'
    fontSize: 39.808px
    fontWeight: 700
    lineHeight: 1.2
  h3:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 700
    lineHeight: 1.2
  p:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 400
    lineHeight: 1.6
  a:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 400
    lineHeight: 1.6
  li:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 400
    lineHeight: 1.6
  button:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 600
    lineHeight: 1.6
  body:
    fontFamily: '-apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'
    fontSize: 20.48px
    fontWeight: 400
    lineHeight: 1.6
spacing:
  xs: 10px
  sm: 12px
  base: 16px
  md: 20px
  lg: 32px
rounded:
  none: 0px
  sm: 4px
  md: 8px
---

> **留白、外框、底色、圖示只在有內容時出現。
> 「這裡要不要渲染」交給 UA 的 `:empty`，不交給模板條件或 JS。**

拆解自 [sarasoueidan.com](https://api.example.com/speaking/)，擷取 2026-10-20。
風格分類 `presence-driven` —— **第 1 份（1/2）**。

完整的選站紀錄、量測器的錯、誠實的空洞：`bundles/presence-slot/README.md`。

## 維度：它取代了什麼

```html
<!-- 本維度要取代的做法 -->
{% if event.workshop %}<span class="tag">{{ event.workshop }}</span>{% endif %}

<!-- 原站的做法：一律輸出槽，空不空讓 CSS 判斷 -->
<span data-presentation>{{ event.type }}</span>
<span data-workshop>{{ event.workshop }}</span>
```

```css
.event__type span:not(:empty) { display: inline-block; padding: .1em .5em;
  border-radius: 4px; background: #DDD; text-transform: uppercase; }
```

| 落點 | 空的時候 | 有內容時 |
|---|---|---|
| 活動類型標籤 | 寬 0、無底 | pill |
| `role=status` | **盒高 0** | padding 16、綠底、8px |
| `role=alert` | **盒高 0** | ＋ 紅底 ＋ 警示圖示 |
| `<p>` | display:none | — |

## 與既有分類的分界

- `form-stateful` 與 10-19 的 R 叢集問**輸入欄位的值**（`input` 永遠沒有子節點）
- 本維度問**一般容器的子節點** —— 沒內容時連 padding、邊框、間距都不該留
- 不是 empty-state 插畫（「這裡還沒有資料」大圖），那是內容設計

## 🔴 最大的坑：只有空白字元 ≠ `:empty`

原站實測：在 `role=status` 裡塞 `"\n  "` ⇒ `:empty` 不成立、長出 32px 高的空框。
模板縮排、`<span> </span>`、JSX 換行都會觸發，**而且完全靜默**。
`PresenceSlot.auditWhitespaceSlots()` 專抓這個。

## 互動狀態（原站逐字）

```css
/* 焦點：黑色雙線 9px ＋ 白 6px 光暈墊底 —— 白底、黑區塊、粉底上都看得到 */
:focus-visible { outline: 9px double #000; box-shadow: 0 0 0 6px #fff; }
@media (prefers-reduced-motion: no-preference) {
  :focus-visible { transition: outline-offset .15s linear; }
}
/* skip link 平時藏在 top:-30em，聚焦才落下 */
#skip-link:focus { top: 0; }
```

⚠️ 原站定義了 `--outline-color`（品牌粉），但 `var(--outline-color)` 引用 **0 處** ——
實際生效的焦點是黑色雙線，不是粉色。

## preflight／draft warning 的處置（G-3）

| warning | 查證 | 處置 |
|---|---|---|
| 按鈕樣本 2（<5） | `page.html` 只有 1 個 `<button>`（`hidden` 的選單鈕）、帶連字號自訂標籤 0 個 ⇒ **不是 Web Components，是真的少** | 按鈕照原站 `button, .btn` 宣告逐字寫（#111 底、3px 同色框、白字、500）。本份識別度不在按鈕 |
| 卡片樣本 0（<3） | `grep -c "<article"` = **60**，全是 `.event` —— 卡片**存在**，但零底色零邊框零陰影 | 🔴 是 KNOWN-ISSUES 2026-10-06「零塗裝卡片必然抓不到」的再發，不是原站沒卡片。`.ps-event` 照原站寫（padding 10、4px、透明底） |
| draft：沒抓到卡片樣本 | 同上 | 同上 |
| draft：間距基數 4 信心 0.69 | 原站是 Utopia 流體尺標（`--space-*` 在 320～1140 間插值），1440 寬單點量本來就不規則 | `tokens/scale.css` 照原站寫成 `clamp()`，不四捨五入 |
| draft：主題 dark／底 #000000 | 🔴 **extract 錯**（KNOWN-ISSUES 2026-10-20 OPEN） | 色值全改讀 `presence-origin.json` 線上實測 |
