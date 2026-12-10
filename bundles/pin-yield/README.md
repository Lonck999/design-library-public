# Pin Yield

> **釘住是用視窗高度買的。構圖塞得進一個視窗，舞台就釘在產品導覽下面、下一段從底下蓋上來；視窗高度 ≤ 這一層的地板就放棄釘住 —— 舞台變成「地板 − 全站導覽」高的一般區塊、跟著捲走，下一段正常接在後面。高度門檻＝地板值（每個寬度層一條），高度分支只換 token，元件沒有高度 @media、元件 JS 不收高度參數。**

拆解自 [apple.com/apple-vision-pro](https://www.apple.com/apple-vision-pro/)，擷取 2026-11-25（只做淺色）。
風格分類 `height-gated` —— **第 1 份**（新分類）。capture slug `short-fold`，DESIGN.md 在 `systems/short-fold/`。

## 看圖

| 檔 | 視窗 | 看什麼 |
|---|---|---|
| `assets/preview-tall-0.png` | 1440×900，捲 0 | 舞台釘在產品導覽下、照片從半透明導覽後面透出來 |
| `assets/preview-tall-450.png` | 1440×900，捲 450 | 舞台還釘著、下一段從底下蓋上來（舞台下半的文案與 CTA 被蓋住 —— 原站同樣行為）|
| `assets/preview-short-0.png` | 1440×700，捲 0 | 放棄釘住：舞台 681px，從全站導覽下緣開始 |
| `assets/preview-short-450.png` | 1440×700，捲 450 | 舞台跟著捲走、下一段接在後面 |
| `assets/preview-ui-kit.png` | 整頁（shoot-bundle）| ⚠ `captureBeyondViewport` 整頁截圖，釘住／蓋上來的行為在這張看不出來 |

## 高度 token（`tokens/height.css`，全 bundle 唯一有高度 @media 的檔）

| token | 釘住 | 放棄 | 原站對應 |
|---|---|---|---|
| `--py-floor` | ≥1069：725／735–1068：680／≤734：560 | 同 | `--hero-min-height` |
| `--py-pin` | sticky | relative | `.sticky-container { position }` |
| `--py-pin-top` | `var(--py-top)`（52／手機 48）| 0 | `.sticky-container { top }` |
| `--py-stage-h` | `calc(100svh + var(--py-runway))` | `calc(var(--py-floor) - var(--py-nav))` | `.section-hero { height: 200svh }` → `calc(var(--hero-min-height) - var(--r-globalnav-height))` |
| `--py-pin-h` | `calc(100svh - var(--py-top))` | 100% | `.sticky-container { height }` |
| `--py-overlap` | `calc(-1 * var(--py-runway))` | 0 | `.section-hero { margin-bottom: calc(-100svh - …) }` |
| `--py-scrim-h`／`-a` | 視窗 >959：45%／.65；≤959：75%／.85 | 同 | `.hero-gradient` |
| `--py-copy-pb`／`-gap` | 桌機 58／0；手機 38／26；手機 ≤600：25／12 | 同 | `.hero-copy` padding-bottom、`.copy-wrap` margin-bottom |

放棄門檻（三條，數字＝該層 `--py-floor`）：

```css
@media (min-width: 1069px) and (max-height: 725px) { … }
@media (min-width: 735px) and (max-width: 1068px) and (max-height: 680px) { … }
@media (max-width: 734px) and (orientation: landscape) and (max-height: 560px) { … }
```

## 原站實測（`scripts/_sf-orig-2026-11-25.mjs` → `captures/short-fold/_sf-orig.json`）

| 量什麼 | 結果 |
|---|---|
| 門檻 | 1440×726 釘、1440×725 放（對照組：900／726 都釘）|
| 放棄後 hero 高 | 1440：681（725−44）、1024：636（680−44）、667×375：512（560−48）|
| ⚠ 平板 | 1024×700 已放棄 —— 門檻是共用的 725，而平板地板是 680 |
| 遮罩 | 1440×≤850：75%／.85；≤1068 寬只有 726～959 那段 80%；390×600、1024×700 回到 45% |
| 手機直向 | 390×600 仍釘；文案 padding 25、tagline 下距 12 |
| CTA | 從台灣連線時頂端多一條地區選擇橫幅（`ac-ls-*`），各視窗 CTA 都在首屏外 —— 橫幅不是本頁設計，這個數字沒拿來下結論 |

## 機制（原站 → 本份）

| 原站 | 本份 | 差異 |
|---|---|---|
| 一條 `(min-width:735px) and (max-height:725px)` 給平板＋桌機 | 每層一條，門檻＝地板 | 1024×681～725 本份仍釘（P14）|
| 分支裡直接寫 `position`／`height`／`top`／`margin-bottom` | 分支只換 token（P3）| 元件沒有高度 @media（P1）|
| 遮罩：桌機 ≤850、平板手機 726～959 | 任何寬度 ≤959 | 單調：越矮越長 |
| hero `margin-top: −localnav` | `.py-stage { margin-block-start: calc(-1 * var(--py-top)) }` | 同；讓「視窗＝地板時構圖剛好一個視窗」成立（P16）|
| `--locale-switcher-offset` | 不收 | 地區橫幅不是本頁設計 |
| 舞台裡是影片／照片 | 漸層佔位（自訂色）| — |

## 主張（`scripts/_py-claims-2026-11-25.mjs`，16/16）與負向控制（`scripts/_py-negctl-2026-11-25.sh`，22/22）

負向控制**植入在 scratch 的 bundle 副本上**（`cp -R` 後改副本、把副本路徑傳給主張腳本），repo 裡的受測檔整段沒動（跑前跑後 md5 相同）——
所以不需要 `code_freeze_guard`（它對未追蹤目錄失明，KNOWN-ISSUES 11-22）。每個植入先檢查「恰好命中一次」與「副本≠原檔」，避免 G-208 那種植入沒到受測物的假綠。

| 那一行 | 植入 → 紅 |
|---|---|
| 門檻＝地板 | 平板門檻改 725 → P2（＋P4 P6 P11 P14）；桌機門檻改成 `min-width:735`（一條蓋兩層）→ P2 P14；平板地板改 640 → P2 P5 P16 |
| 元件沒有高度 @media | layout.css 加一條 `@media (max-height:725px)` → P1 |
| 分支只換 token | 分支裡加 `.py-stage__scrim { opacity }` → P3 |
| 放棄＝舞台高 | 拿掉 `--py-stage-h` → P5 P16 |
| 放棄＝pin top 歸 0 | 拿掉 `--py-pin-top: 0px` → P16 |
| 放棄＝overlap 歸 0 | 拿掉 → P6 |
| 舞台鑽到導覽底下 | 刪 margin −top → P16 |
| 越矮遮罩越長 | 75% 改 45% → P7；alpha 寫死 .65 → P7 |
| 手機直向只壓縮 | 拿掉壓縮 → P8；直向也放棄 → P2 P4 P6 P11 |
| 文案在 pin 裡 | 文案上推 420px → P9 |
| 下一段蓋上來 | z-index −1 → P11 |
| 390 寬不溢出 | 全站導覽間距回 36px → P10（＋P6：mobile 模擬下溢出讓 innerWidth 變 413）|
| 對比 | lede 回原站 #86868B → P12 |
| reduced-motion | 刪 → P13 |
| JS 不收高度參數 | FORBIDDEN 拿掉 pinned／height／floor → P15；Stage 拿掉 guard → P15；Stage 輸出 class 改名 → P15 |
| `position: relative` | 改回 sticky → **只紅 P2**：pin 高＝舞台 100% 時 sticky 黏不住，這一行在行為上是冗餘的（G-205③）；P2 紅是因為它用 `--py-pin: relative` 認放棄分支。保留是跟原站一致 |

## 本輪抓到的錯（順序照發現）

1. `_sf-orig` 第一版「釘住」判準寫成「捲前捲後 top 不變」，舞台起點在橫幅＋導覽下 114px ⇒ 全判 false；**對照組（900／726 也是 false）抓到**
2. P10 第一版量 `scrollWidth − innerWidth`：mobile 模擬下內容超寬時 innerWidth 自己長成 413 ⇒ 差永遠 0。**P6 印出 vw=413 才抓到**，改成跟模擬寬度比後真的紅（全站導覽 7 連結＋36px 間距溢出 23px）→ 修
3. P12 第一版給 lede「21px 600＝大字、3:1 就好」的寬限 —— WCAG 大字的粗體是 700，600 不算。改成一律 4.5，lede 從 #86868B（3.4）改 #6E6E73
4. 🔴 **bundle 真的錯**：放棄分支只把 position 換成 relative，`top: 52px` 還在 ⇒ 舞台被往下推 52px，留一條灰帶、標題被視窗底切掉。**16 條主張全綠，是 `claude -p` 看 `preview-short-0.png` 抓到**（「導覽列下方那條 52px 灰帶是空洞」）。補 `--py-pin-top`、補舞台鑽到導覽底下、補 P16
5. 負向控制第一輪 17/20 綠：`onethreshold` 不紅 P2（P2 只在一個代表寬度量 → 改量寬度兩端）、`nopinswitch` 不紅 P4（那行冗餘，見上表）、`tabletfloor` 不紅 P14（P14 量門檻不量地板，預期寫錯）

## 看圖第二意見（`claude -p`，第一版 4 張）

| 她說 | 處置 |
|---|---|
| short-0：導覽下 52px 灰帶、標題被切 | **真 bug**，見上 4 → 修 |
| tall-450：文案與 Buy 被蓋住 | 設計如此（下一段蓋上來），原站同；CTA 在捲 0 時可及 —— 不改 |
| short-450：照片從釘住的導覽後面透出來 | 導覽是半透明＋blur（原站 rgba(250,250,252,.8)＋saturate(180%) blur(20px)）—— 不改 |
| hero 文字左緣 90、下一段左緣 230 | 原站 hero-copy 寬 87.5%、內容區 980 置中 —— 不改 |
| 表頭四欄不均 | 例頁加 colgroup、`table-layout: fixed` → 修 |
| 副標與按鈕基線不同 | 原站也是底對齊（`align-self: flex-end`）—— 未改 |
| lede 灰字最難讀 | 已是 4.91（改過色）；原站 Apple 的黑粗體＋灰字句型 —— 不改 |

## 沒量的（G-220：理由來源三選一）

- 「用 `100vh` 手機網址列收合時多出一截」：通則，**本機沒有真手機、未量**；本份用 svh 是照原站
- 鍵盤彈出（visual viewport 變矮、layout viewport 不變）時高度查詢會不會觸發：**未量**
- 原站 1440×600 這種「比地板矮很多」的視窗：舞台固定 681，CTA 在首屏外 —— 判斷為可接受（舞台會捲走、沒有被困住），**沒有量使用者行為**
- 地區橫幅出現時原站用 `--locale-switcher-offset` 補位：不收

## 驗證紀錄（2026-11-25）

| 工具 | 結果 |
|---|---|
| `verify.mjs short-fold` | 色彩 2/2、主色覆蓋 5/5、排版 4/4、圓角通過、特徵 CSS **2/3**（互動位移留紅，理由見 DESIGN.md G-3 表）|
| `design.md lint` | 0 errors（10 warnings 全是 orphaned-tokens）|
| `check-bundles` | 1/1（元件 7 個，命名空間 PinYield）|
| `verify-fonts` | 通過（`.no-webfonts`）|
| `audit-render` | lowContrast none、dirty none、edgeBleed none（單一主題）|
| `verify-forced-colors` | 按鈕 5/5、卡片 3/3、焦點 8/8 |
| `_py-claims` | 第一輪 13/14（P6：mobile 模擬的 innerWidth 413 → 揭露 P10 量法錯 → 改量後 P10 也紅 → 修導覽）→ 14/14 → 加 P15、P16（P16 為看圖抓到的灰帶補）→ **16/16** |
| `_py-negctl` | 第一輪 17/20（三個是判準或預期寫錯，見「本輪抓到的錯」5）→ **22/22**；跑前跑後受測檔 md5 相同 |
| 看圖（`claude -p`）| 第一版：short-0 52px 灰帶＋標題被切（真 bug）→ 修；第二版：三張無裁切／重疊／出界，剩照片佔位的垂直空白（佔位圖是自訂漸層，原站是照片）|
