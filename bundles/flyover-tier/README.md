# Flyover Tier

> **疊層序的階用「誰會從哪裡開出來」命名：可能從任何容器裡打開的浮層（flyover）放在最上面，高過 modal 與 drawer；元件只讀「自己的別名，沒設就回全域階」，別名本身從不宣告。**

拆解自 [Salt Design System](https://api.example.com/salt/components/menu/examples)（J.P. Morgan，Apache-2.0），擷取 **2026-11-14**（強制淺色）。
風格分類 `stacking-ordered` —— **第 2 份**。第 1 份是 [`seam-rank`](../seam-rank/README.md)（Bootstrap v6），**兩份要一起讀**（對照表在下面）。

| | |
|---|---|
| 主題檔 | `systems/salt-zindex/DESIGN.md` |
| 擷取存檔 | `captures/salt-zindex/`（3831 元素／1077KB CSS／按鈕 1（見 G-3 表）／卡片 10／四支 probe 齊，**dualTheme true**（`[data-mode="dark"]`），`CAPTURE_SCHEME=light`）|
| 選站（真瀏覽器）| `node scripts/_zlayer-live-2026-11-14.mjs <url>...`（11-13 版＋修 G-212② 名字正則＋新增 ALIAS 欄；30 站）|
| 別名盲區補量 | `node scripts/_zinline-live-2026-11-14.mjs <url> [clickSel]`（inline style 上的別名，Mantine 用）|
| 原站實測 | `node scripts/_salt-chain-2026-11-14.mjs`（全部 `z-index: var()` 規則與字面 1～9）、`_salt-orig-2026-11-14.mjs`（別名反事實、provider vs html、dialog／scrim、兩主題色）→ `captures/salt-zindex/_salt-orig.json`；`_salt-btn-2026-11-14.mjs`（按鈕兩主題）→ `_salt-btn.json` |
| 例頁產生 | `node scripts/_ft-kit-2026-11-14.mjs`（元件 markup 由 `components.bundle.js` 產；標記重複 exit 1）|
| 主張驗證 | `node scripts/_ft-claims-2026-11-14.mjs` → **12/12** |
| 負向控制 | `code_freeze_guard.py --watch . -- bash scripts/_ft-negctl-2026-11-14.sh` → **15/15**（14 個植入各紅在預期那條＋baseline 全綠）|
| 通用驗證 | verify 無問題（主色 3/3、排版 4/4、特徵 CSS 3/3）／verify-fonts（`.no-webfonts`）／audit-render 三輪 lowContrast none／verify-forced-colors 1/1（按鈕 11/11、焦點 8/8）／design.md lint 0 error（12 warning 皆「未被元件引用」，seam-rank 同）|
| 預覽圖 | `node scripts/shoot-bundle.mjs flyover-tier --force` → `assets/preview-ui-kit.png` |

---

## 用法

```html
<link rel="stylesheet" href="bundles/flyover-tier/styles.css">
<body class="ft-provider ft-page" data-mode="light">   <!-- 🔴 token 在 provider 上，不在 :root -->
<script src="bundles/flyover-tier/components/components.bundle.js"></script>
<script>FlyoverTier.wire(document)</script>
```

```css
/* 自己的浮層：只讀別名，不宣告別名 */
.my-popup { position: absolute; z-index: var(--myPopup-zIndex, var(--ft-z-flyover)); }
/* 某一區的浮層要壓低一階：在那一區（或那個實例）設別名，指向既有的階 */
.sidebar { --myPopup-zIndex: var(--ft-z-popout); }
```

| token | 值 | 原站 | 用途 |
|---|---|---|---|
| `--ft-z-flyover` | 1500 | `flyover` | 🔴 **最高**：選單、清單、tooltip、toggletip |
| `--ft-z-contextMenu` | 1450 | `contextMenu` | 右鍵選單 |
| `--ft-z-dragObject` | 1420 | `dragObject` | 拖曳中 |
| `--ft-z-notification` | 1400 | `notification` | toast |
| `--ft-z-modal` | 1300 | `modal` | 對話框（`position: fixed`，不是 top layer）|
| `--ft-z-drawer` | 1200 | `drawer` | 抽屜 |
| `--ft-z-scrim` | **calc(drawer − 1)** ＝ 1199 | `.saltScrim` | 遮罩（推導值，不是一階）|
| `--ft-z-appHeader` | 1100 | `appHeader` | 全域頂列 |
| `--ft-z-docked` | 1050 | `docked` | 停靠面板 |
| `--ft-z-popout` | 1000 | `popout` | 版面內彈出 |
| `--ft-z-default` | 1 | `default` | 元件內：選取格、focus 中的頁碼 |

元件（`window.FlyoverTier`）：`Button`、`Header`、`List`、`Overlay`、`Tooltip`、`Dialog`（含 scrim）、`Drawer`、`Toast`、`Ladder`、`wire`。
`Overlay({ zAlias: 'popout' })` 輸出 `style="--ftOverlay-zIndex: var(--ft-z-popout)"`；**給數字或不存在的階會 throw**。

---

## 跟 seam-rank 的對照（G-153：第 2 份補第 1 份的空洞）

| | `seam-rank`（Bootstrap v6）| `flyover-tier`（Salt）|
|---|---|---|
| 段二命名 | 元件名（menu／sticky／…／toast）| **語意**（popout／docked／appHeader／…／flyover）|
| 間距 | 等距 +10 | **不等**（50／50／100／100／100／20／30／50）|
| 選單在哪 | **最低**（1000 < dialog 1040）| **最高**（1500 > modal 1300）|
| 為什麼 | 選單長在元件旁，dialog 打開時選單該被蓋住 | 浮層 portal 到 provider，dialog 裡開的下拉也要蓋過 dialog |
| 元件別名 | 偏離 #3 刻意不做（原站有 `--bs-menu-zindex: var(--bs-z-menu)`，**會宣告**）| 🔴 **只讀不宣告**：`var(--saltOverlay-zIndex, var(--salt-zIndex-flyover))`，別名全站零宣告 |
| 段一 | 五階（hover < selected < valid < invalid < focus），共用框線歸誰 | **一個值**（default 1，加推導 default + 1）|
| 遮罩 | 無 | `calc(drawer − 1)` 推導 |
| token 掛在 | `:root` | **provider class**（`.salt-density-*`）—— 巢狀 provider 可整段改寫 |
| 主題 | 只淺色 | 兩主題（`data-mode`）|

⚠️ **「宣告別名」與「只讀別名」差在哪**：Bootstrap 寫 `.menu { --bs-menu-zindex: var(--bs-z-menu); z-index: var(--bs-menu-zindex) }`，
要覆寫就得寫比 `.menu` 更具體的選擇器或改實例 —— **祖先設的別名進不來**（被元件自己的宣告擋掉）。
Salt 寫 `z-index: var(--saltOverlay-zIndex, var(--salt-zIndex-flyover))`，別名沒有任何宣告，**祖先設了就繼承下來**。
主張 ⑤ 量的就是這件事；植入 `aliasdecl`（在 `.ft-overlay` 上宣告別名）必紅。

---

## 選站紀錄

### 為什麼是這個方向

`seam-rank` 的 README「偏離 #3」自己寫了「不做別名」，BACKLOG 11-13 列了三個空洞方向：①元件別名層 ②語意名＋非等距 ③元件包自己宣告。
本份一次補 ①②，並帶出 Bootstrap 沒有的「flyover 最高」取捨。

### 先修量測器（BACKLOG 11-13：「第 2 份選站前先修」）

`_zlayer-live-2026-11-13` 的名字正則 `--z-` 只中開頭（G-212②）。11-14 版改成 `(^|-)z-|(^|-)index(-|$)`，
用有前綴的真名字試過：`--bs-z-menu`／`--mantine-z-index-app`／`--pf-t--global--z-index--md`／`--el-index-popper`／`--rpl-layer-x` 全中、`--size-zone` 不中。
**回歸**：getbootstrap.com TIER 從 0 → **13**（11-13 手動讀到的也是 13）。
新增 **ALIAS** 欄：非 `:root` 規則裡「名字像層級、值是 `var(--…)`」的自訂屬性數。

### 30 站實測（`_zlayer-live-2026-11-14`）

| 站 | TIER | VDECL | LDECL | USE | ALIAS | 判 |
|---|---|---|---|---|---|---|
| **saltdesignsystem.com** | 10（1…1500，語意名、非等距）| 22 | **2** | **18** | 2（tooltip 的 fallback 鏈）| ✅ token 表、使用、字面值少、別名 fallback 鏈 |
| arcgis calcite | 49（`--calcite-z-index-*` ＋ `--z-*` 兩套重複）| 14 | 10 | 8 | 1 | 兩套名字並存，同值不同名 |
| nordhealth | 18（`--n-index-*` ＋ `--n-z-index-*` 互為別名）| 11 | 1 | **1** | 6（全在 `:host, :root`，是改名不是元件別名）| 頁面上幾乎沒人用 |
| ark-ui | 13（Chakra 同款 `--z-index-*`）| 26 | 4 | 7 | 1 | iso 47（大量 isolation），與 Chakra 同源 |
| element-plus | 14（`--el-index-*` ＋ VitePress `--vp-z-index-*` 混）| 16 | 29 | 24 | 2 | 文件站框架的層級混在元件層級裡 |
| mantine.dev | 5 | 24 | 23 | 7 | **0** | 🔴 別名在 inline style（見下）|
| excalidraw | 21 | 28 | 9 | 6 | 0 | 🔴 `check_prior_verdict` 有否決（G-14，2026-09-03），不收 |
| vic-gov | 5（`--rpl-layer-1..5`）| 13 | 9 | 3 | 0 | 已是 `print-adaptive` 來源網域 |
| shoelace | 5 | 2 | 6 | **0** | 0 | 只宣告 |
| bulma | 0 | 8 | 7 | 9 | 0 | 元件變數，沒有全域表 |
| telekom scale | 7（等距 10…70）| 0 | 8 | 0 | 0 | 只宣告 |
| clarity | 0 | 0 | 41 | 0 | 32 | ALIAS 32 全是 `--clr-stack-view-*`（色彩）——「stack」誤中，見下 |
| naiveui、vuetify、quasar、primevue、shadcn、react-aria、tdesign、arco、uikit、flowbite、foundation、porsche、kobalte、ariakit、atlassian、lightning、open-props | 0～6 | 0～3 | 0～86 | 0～1 | 0～1 | 沒有層級 token 或沒人用 |

⚠️ **ALIAS 欄兩個盲區（今晚實測發現）**：
- **Mantine 報 0，但它其實到處都是別名** —— 別名是 React 寫在 inline `style="--notifications-z-index: 400"`（`_zinline-live` 量到 13～33 個元素），樣式表走訪看不到。而且那些 inline 值是**字面數字**，不是 `var(--mantine-z-index-*)`：別名層存在，但不指回全域階
- **clarity ALIAS 32 全是假陽性**：`stack` 這個字中了 `--clr-stack-view-border-color`（stack-view 是元件名）

`check_prior_verdict.py saltdesignsystem.com` → captures 裡沒有這個網域。授權 Apache-2.0（GitHub API `jpmorganchase/salt-ds`）。

### 原站實測（`_salt-orig`／`_salt-chain`，強制淺色）

| 量 | 結果 |
|---|---|
| token 宣告位置 | `.salt-density-high, .salt-density-low, …` 規則；`<html>` 與每個 `.salt-provider` 都有 class |
| 別名反事實 | 選單面板（`.saltOverlayPanel`）平時 z **1500**、`--saltOverlay-zIndex` **未設**；在面板上設 42 → **42**；移除 → **1500** |
| provider vs html | 在 `<html>` 上設 `--salt-zIndex-flyover: 7` → 面板仍 **1500**；在最近的 `.salt-provider` 上設 → **7**（值被最近的 provider 重新宣告，html 上的改不到）|
| 22 條 `z-index: var()` | flyover：MenuPanel／OptionList／OverlayPanel／Tooltip／Toggletip／TabOverflow／ToolbarOverflow／Breadcrumbs disclosure；modal：Dialog；drawer：Drawer；appHeader：文件站頂列；default：Option selected、MenuItem blurActive、PageButton focus、TreeNode selected、Checkbox／Radio／Switch input、Badge、progress |
| dialog | `.saltDialog` z **1300**、`position: fixed`、`:modal` **false**（不是 `<dialog>.showModal()`）|
| scrim | `.saltScrim { z-index: calc(var(--salt-zIndex-drawer) - 1) }` ＝ **1199**；淺色背景 `rgba(255,255,255,.65)`（白霧不是黑幕）|
| 段一字面值 | 33 條 1～9 的字面值裡 26 條是 **ag-grid**（第三方表格的主題），Salt 自己只有 7 條（DrawerResizeHandle、OverlayPanelCloseButton、RatingItem input、SliderThumb 2…）|
| 按鈕 | solid-accented `#1B7F9E`／白字（4.59）、bordered-neutral 框 `#72777D`、36 高 6 圓角 11px 內距（medium）；28 高 4 圓角（low density）；focus `2px dotted #094A60` |

---

## 偏離

| # | 原站 | 本份 | 理由 |
|---|---|---|---|
| 1 | 字型 Amplitude（標題）＋ Open Sans（內文）| 系統堆疊 | Amplitude 是 J.P. Morgan 授權字型；`.no-webfonts` |
| 2 | 浮層用 floating-ui 算位置、portal 到 provider | 例頁用 `position: absolute` 放在舞台裡 | 本份示範疊層序，不示範定位；舞台 `.ft-stage` 只有 `position: relative`，**不開堆疊脈絡**（否則對照就沒意義）|
| 3 | dialog／scrim／header 是 `position: fixed` | 例頁舞台內改 `absolute` | 不讓例頁整頁被遮罩；z-index 照樣吃同一個 token |
| 4 | 段一：TreeNode selected＋focus 用 `calc(default + 1)` | 只做 token `--ft-z-default-up`，例頁沒有樹 | 範圍 |
| 5 | 原站 dialog 內的選單是 portal 到 provider | 例頁選單是舞台的子元素（與 dialog 平級）| 等價：兩者都不在 dialog 的 DOM 裡 |

---

## 主張（`_ft-claims-2026-11-14.mjs`，12 條）

| # | 主張（量「壞掉長什麼樣」）| 負向控制 |
|---|---|---|
| ① | 十階等於原站、flyover 是段二最高、相異間距 ≥ 3 種 | `flyoverlow` |
| ② | 元件 CSS 每個 z-index 都是 `var(--ft-z-*)` 或 `var(--ft*-zIndex, var(--ft-z-*))` | `literal` |
| ③ | 左格：選單 1500 ＞ dialog 1300 ＞ scrim ＞ header；`elementFromPoint` 在選單∩dialog、選單越過 dialog 下緣兩處都拿到選單 | `modalhigh`、`staticov` |
| ④ | scrim ＝ drawer − 1，且 appHeader < scrim < drawer < modal | `scrimfixed` |
| ⑤ | 右格選單 ＝ popout（命中 dialog）；實例設別名 42 → 42；**祖先設別名 → 繼承**；移除 → flyover | `aliasdecl` |
| ⑥ | **像素**：選取格下緣外 1px 左欄是 accent（距 0）、右欄（default＝auto）是 hover 底（距 accent 242）| `noselz` |
| ⑦ | 放大區兩欄 computed 真的不同（1／auto）| `zoomsame` |
| ⑧ | tooltip 1500 ＞ toast 1400，重疊 ≥ 200px² 且重疊處命中 tooltip | `ttlow` |
| ⑨ | 巢狀暗色 provider：`--ft-bg` 不同、flyover 相同；暗色實心鈕／清單字對比 ≥ 4.5 | `darkfg` |
| ⑩ | `:root` 讀不到 `--ft-z-flyover`；html 上設 7 → 不變、provider 上設 7 → 7（同原站）| `onroot` |
| ⑪ | 元件輸出無 inline z-index；非法 zAlias（數字／不存在的階）throw 3/3 | `inlinez`、`aliasany` |
| ⑫ | 淺色實心鈕白字 ≥ 4.5 | `lowcontrast` |

---

## 抓到並修掉的

| # | 現象 | 實查 |
|---|---|---|
| ① | 負向控制第一輪 14/15：`aliasdecl`（元件自己宣告別名）**全綠** | 主張 ⑤ 只在**實例**上設別名 —— inline style 本來就贏 class 規則，元件宣告不宣告量出來一樣。紅線 2 真正防的是「**祖先**設的別名被擋掉」，⑤ 加量祖先那一條後紅在 ⑤（G-213①）|
| ② | Claude 讀預覽圖：左格選單貼在舞台左上角、不在按鈕下 | 我寫了 `.ft-stage .demo-ov { … }`，但 `Overlay()` 輸出的 class 是 `ft-overlay`，**那條規則從來沒有命中任何元素**。改成 `.ft-stage .ft-overlay`（G-213②）|
| ③ | Claude 讀預覽圖：階梯的條比文字低一列 | 條放在第三欄 `<dd>` 裡、文字後面，grid 只有三欄 ⇒ 換行。拆成第四欄 |
| ④ | Claude 讀預覽圖：tooltip 與 toast 沒重疊，說明卻寫「tooltip 蓋過 toast」 | 改位置讓兩者重疊；主張 ⑧ 加「重疊面積 ≥ 200px² 且命中 tooltip」—— 第一版只比 z 值，沒重疊也會綠 |
| ⑤ | Claude 讀預覽圖：說明寫「條長按數值比例畫」，實際是 1000～1500 區間正規化 | 改說明文字 |
| ⑥ | verify 第一輪「small 字級差 −25%」 | 我寫了 12px（「說明文字該小一點」的印象）；原站 `<small>` 16px／300、tooltip 也用 16px。改成照原站 |
| ⑦ | capture sampleHealth 按鈕 1 | 見 DESIGN.md G-3 表：27 顆 `.saltButton` 26 顆是透明圖示鈕，去重後塌成 1 筆；不是污染 |

---

## 已知限制

- 只示範 popout／appHeader／scrim／modal／notification／flyover 六階的實物；docked／drawer／dragObject／contextMenu 只有 token（drawer 有元件函式，例頁沒擺）
- 不做定位（floating-ui）：浮層位置在例頁是寫死的
- 段一只有 `default` 一個值 —— 原站就是這樣，**共用框線那套多階狀態請看 `seam-rank`**
- `audit-render` 的主題切換只對 `<html>` 設屬性，本份 `data-mode` 掛在 `<body>`（provider）上，所以三輪底色相同、暗色沒被它量到（KNOWN-ISSUES 11-14）；暗色對比由主張 ⑨ 量（巢狀 provider）
