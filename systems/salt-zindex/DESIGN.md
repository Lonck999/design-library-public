---
version: alpha
name: Flyover Tier
themeReinterpretation: false
description: '疊層序的階用「誰會從哪裡開出來」命名、間距不等：可能從任何容器裡打開的浮層（flyover：選單、清單、tooltip）是最高階，高過 modal 與 drawer；元件只讀「自己的別名，沒設就回全域階」，別名本身從不宣告；遮罩不是一階，是 calc(drawer − 1)。拆解自 J.P. Morgan Salt Design System 文件站（saltdesignsystem.com/salt/components/menu/examples，Apache-2.0），擷取 2026-11-14，強制淺色（CAPTURE_SCHEME=light），風格分類 stacking-ordered 第 2 份（補 seam-rank 的空洞：seam-rank 是等距 +10、menu 最低、不做元件別名）。選站：_zlayer-live-2026-11-14.mjs（修 G-212② 名字正則、加 ALIAS 欄）30 站，Salt TIER 10／VDECL 22／USE 18。原站實測（_salt-orig-2026-11-14.mjs）：選單面板平時 z 1500、在面板上設 --saltOverlay-zIndex:42 → 42、移除 → 1500；在 html 上改 --salt-zIndex-flyover → 不變、在最近的 provider 上改 → 7；dialog z 1300 非 :modal、scrim calc(drawer−1)=1199。'
colors:
  primary: "#1B7F9E"
  secondary: "#F5F7F8"
  tertiary: "#12647E"
  neutral: "#72777D"
  background: "#FFFFFF"
  surface: "#FFFFFF"
  surfaceAlt: "#F5F7F8"
  hover: "#DBF5F7"
  selected: "#AFE0ED"
  text: "#000000"
  ink: "#000000"
  heading: "#000000"
  muted: "#4C5157"
  border: "#B3B3B3"
  focus: "#094A60"
  action: "#1B7F9E"
  onAction: "#FFFFFF"
  success: "#00875D"
  danger: "#E52135"
typography:
  h1:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 42px
    fontWeight: 600
    lineHeight: 50.4px
  body:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 400
    lineHeight: 21px
  small:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 300
    lineHeight: 21px
  button:
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif'
    fontSize: 16px
    fontWeight: 500
    lineHeight: 21px
spacing:
  xs: 3px
  sm: 6px
  md: 12px
  lg: 24px
  xl: 72px
rounded:
  none: 0px
  sm: 4px
  md: 6px
  lg: 9px
  pill: 999px
components:
  button:
    backgroundColor: "{colors.action}"
    textColor: "{colors.onAction}"
    rounded: "{rounded.md}"
    padding: 0px 11px
    size: 36px
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.md}"
    padding: 0px 12px
    size: 36px
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.lg}"
    padding: 6px
---

# Flyover Tier

> **疊層序的階用「誰會從哪裡開出來」命名：可能從任何容器裡打開的浮層（flyover）放在最上面，高過 modal 與 drawer；元件只讀「自己的別名，沒設就回全域階」。**

拆解自 Salt Design System（saltdesignsystem.com，J.P. Morgan，Apache-2.0），擷取 2026-11-14。
風格分類 `stacking-ordered` —— **第 2 份**。bundle 名 `flyover-tier`。第 1 份是 `seam-rank`（Bootstrap v6），兩份互補，見 `bundles/flyover-tier/README.md` 對照表。

## 機制（原站 → 本份）

| 原站 | 本份 | 實測 |
|---|---|---|
| `.salt-density-*` 規則宣告 `--salt-zIndex-*` 十階（default 1／popout 1000／docked 1050／appHeader 1100／drawer 1200／modal 1300／notification 1400／dragObject 1420／contextMenu 1450／flyover 1500）| `.ft-provider` 宣告 `--ft-z-*` 同值 | ① ⑩ |
| `.saltOverlayPanel { z-index: var(--saltOverlay-zIndex, var(--salt-zIndex-flyover)) }`，別名 `--saltOverlay-zIndex` **全站沒有任何宣告** | `.ft-overlay { z-index: var(--ftOverlay-zIndex, var(--ft-z-flyover)) }`，別名同樣不宣告 | ② ⑤ |
| `.saltMenuPanel`／`.saltOptionList`／`.saltTooltip`（`--tooltip-zIndex: var(--saltTooltip-zIndex, var(--salt-zIndex-flyover))`）都在 flyover | 選單、清單、tooltip 都在 flyover | ③ ⑧ |
| `.saltDialog { z-index: var(--salt-zIndex-modal) }`（1300，`position: fixed`，**不是** `<dialog>` top layer）| `.ft-dialog` 同 | ③ |
| `.saltScrim { z-index: calc(var(--salt-zIndex-drawer) - 1) }` ＝ 1199 | `--ft-z-scrim: calc(var(--ft-z-drawer) - 1)` | ④ |
| `.saltOption[aria-selected=true] { z-index: var(--salt-zIndex-default) }` ＋三層 box-shadow 畫框 | 同（逐字）| ⑥ ⑦ |
| 主題 `data-mode="light|dark"` 掛在 provider | 同 | ⑨ |

⚠️ **為什麼 flyover 比 modal 高**：浮層被 portal 到 provider（不在 dialog 的 DOM 裡），而 dialog 裡的下拉、tooltip 也要蓋過 dialog。「可能從任何容器開出來的東西」只能高於所有容器 —— 這跟 seam-rank（Bootstrap：menu 1000 最低、dialog 1040 高於 menu）是相反的取捨。

## 特徵 CSS（探針槽位）

```css
.ft-provider {
  --ft-z-default: 1;
  --ft-z-popout: 1000; --ft-z-docked: 1050; --ft-z-appHeader: 1100; --ft-z-drawer: 1200; --ft-z-modal: 1300;
  --ft-z-notification: 1400; --ft-z-dragObject: 1420; --ft-z-contextMenu: 1450; --ft-z-flyover: 1500;
  --ft-z-scrim: calc(var(--ft-z-drawer) - 1);
}
/* 🔴 識別度：元件只讀別名，別名不宣告 ⇒ 預設永遠回全域階；要改單一實例就在實例上設別名 */
.ft-overlay { position: absolute; z-index: var(--ftOverlay-zIndex, var(--ft-z-flyover)); }
.ft-scrim { position: fixed; inset: 0; z-index: var(--ft-z-scrim); background: rgb(255 255 255 / .65); }
.ft-dialog { position: fixed; z-index: var(--ft-z-modal); }
/* 按鈕：Salt solid-accented —— 36 高、6 圓角、內距 0 11px、2px dotted focus */
.btn, [data-comp="button"] { background-color: #1B7F9E; color: #FFFFFF; border: 1px solid #1B7F9E; border-radius: 6px; padding: 0 11px; min-height: 36px; font: 500 16px/21px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
.btn:hover, [data-comp="button"]:hover { background: linear-gradient(rgb(0 0 0 / .15), rgb(0 0 0 / .15)) #1B7F9E; }
.btn:focus-visible, [data-comp="button"]:focus-visible { outline: 2px dotted #094A60; outline-offset: 0; }
.input, [data-comp="input"] { background-color: #FFFFFF; color: #000000; border: 1px solid #72777D; border-radius: 6px; padding: 0 12px; min-height: 36px; }
.input:focus-visible, [data-comp="input"]:focus-visible { outline: 2px dotted #094A60; outline-offset: 0; }
/* 卡片槽位＝浮層面板（flyover 階）*/
.card, [data-comp="card"] { position: relative; z-index: var(--ft-z-flyover); background-color: #FFFFFF; color: #000000; border: 1px solid #1B7F9E; border-radius: 9px; padding: 6px; box-shadow: 0 6px 10px 0 rgb(0 0 0 / .2); }
.link, [data-comp="link"] { color: #12647E; text-decoration: underline; }
@media (prefers-reduced-motion: no-preference) {
  .btn, [data-comp="button"] { transition: background-color .15s ease-in-out; }
}
```

## 四條紅線

1. **元件 CSS 不准寫 z-index 數字** —— 一律 `var(--ft-z-*)` 或 `var(--ft元件-zIndex, var(--ft-z-*))`（②）
2. 🔴 **別名只讀不宣告**：不可寫 `.ft-overlay { --ftOverlay-zIndex: var(--ft-z-flyover) }` —— 那樣外層設的別名會被元件自己蓋掉（⑤；植入 `aliasdecl`）
3. **flyover 必須是全頁最高階**；dialog 裡開出來的東西要蓋過 dialog（③⑧；植入 `flyoverlow`）
4. **遮罩只用推導值**：`calc(drawer − 1)`，在 appHeader 之上、drawer／modal 之下（④；植入 `scrimfixed`）

## Do / Don't

| ✅ | ❌ |
|---|---|
| 單一選單要壓到 popout：實例上設 `style="--ftOverlay-zIndex: var(--ft-z-popout)"` | 實例上設 `style="z-index: 1001"` |
| 新浮層找最接近的語意階（toast → notification）| 新增 `--ft-z-myToast: 1401` |
| 浮層 portal 到 provider | 浮層留在 dialog 的 DOM 裡、靠 dialog 的堆疊脈絡比大小 |
| 巢狀 provider 整段換主題 | 在 `:root` 改階（原站的值宣告在 provider，`:root` 改了不生效）|

## preflight／draft warning 的處置（G-3）

| 項目 | 查證 | 處置 |
|---|---|---|
| sampleHealth 按鈕 1（線索 5）| `claude -p` 讀 viewport.png：無 modal／遮罩／聊天機器人。頁上 27 顆 `.saltButton`，26 顆是透明圖示鈕（複製碼、toolbar），去重後只剩 1 筆；抽到的那筆是 `saltLink`（inline code 樣式）| 按鈕外形改由 `_salt-orig` E／`_salt-btn` 在 button 範例頁實測：solid-accented `#1B7F9E` 白字、bordered-neutral `#72777D` 框、36 高 6 圓角（medium）／28 高 4 圓角（low density）|
| CSS 變數 2 | token 宣告在 `.salt-density-*`／`.salt-theme` 上，不在 `:root`（KNOWN-ISSUES 11-09 那條：capture 只量 `:root`）| 用 `_salt-orig` 讀 provider computed 補 |
| 字型 amplitude／Open Sans／PT Mono | Amplitude 是 J.P. Morgan 授權字型 | 不收；系統堆疊，`.no-webfonts` |
| 19 組 keyframes | slide-in/out、fade、spinner、ag-grid —— 屬於 drawer／dialog／ag-grid 動畫 | 不收：本份識別度是疊層序，不是進出場 |
| 間距信心 0.61 | 文件頁雜訊；Salt 尺寸是 `--salt-spacing-*`（100＝12px）與 `--salt-size-base` 36px | 照具名值 |
| 雙主題 | `theme-modes.json` dualTheme true（`[data-mode="dark"]`）| 兩主題都做；暗色值是原站切 data-mode 後實測 |
| verify 第一輪「small 字級差 −25%」| 我第一版 small 寫 12px（憑「說明文字該小一點」的印象）；原站 `<small>` computed 16px／300，tooltip 也用 `--salt-text-fontSize` 16px | 改成 16px／300；tooltip 改吃內文字級 |
| border `rgba(0,0,0,.3)` | front matter 不收 alpha ⇒ 寫成對白底合成後的 `#B3B3B3`；CSS 裡用原值 | 註明 |
