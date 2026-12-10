# NHS Forced

> **同一個形狀，換一支筆畫。**

拆解自 [nhsuk.github.io/nhsuk-frontend](https://api.example.com/nhsuk-frontend/components/button/)（NHS.UK frontend），擷取 2026-09-30。
風格分類 `preference-adaptive` —— **第 2 份（2/2，補滿）**。

---

## 這一份在講什麼

NHS 的按鈕有一條 4px 的厚度，一般模式用 `box-shadow` 畫。

🔴 **`box-shadow` 在 `forced-colors: active` 下會被整個移除**（規格要求，陰影屬裝飾性顏色）。
厚度會消失，按鈕塌成一塊平面 —— 而且不會有任何錯誤訊息。

多數系統的做法是「高對比模式下改用另一套視覺語言」。
那需要維護兩套規則，而**第二套沒有人在看**（沒有人在高對比模式下開發）。

NHS 的做法相反：**一般模式下就先把幾何建好，只是不上色。**

```css
.nhsuk-button::after,
.nhsuk-button::before { content:""; position:absolute; inset:-2px; }
.nhsuk-button::before { bottom:-6px; border: 2px solid transparent; }
                                                  /*   ^^^^^^^^^^^ 透明 */

@media (forced-colors: active) {
  .nhsuk-button,
  .nhsuk-button::before { border-color: ButtonBorder; }
}
```

那 4px 的厚度**一直都在**。一般模式由陰影畫，高對比模式由邊框畫。
兩種畫法的幾何完全相同，只是換了一支筆。

> 🔴 **一個容易講過頭的地方（用負向控制實測釐清）：**
> Chrome 在 forced-colors 下會把**透明邊框也一併換成系統色**。
> 把 `@media` 裡的 `border-color: ButtonBorder` 整行刪掉，
> 邊框照樣可見（實測仍是 2px 白）。
> **作者真正不可取代的貢獻是 `border-width: 2px` 這個幾何，不是那行顏色。**
> 把透明邊框整條刪掉（`border: none`）才會真的出事。
> ⚠️ 那行顏色仍然保留 —— 它讓意圖可讀，而且不依賴
> 「瀏覽器會自動處理」這個實作細節。

|  | 一般模式 | `forced-colors: active` |
|---|---|---|
| 厚度 | `box-shadow` 4px | `::before` 的 border（同一個位置） |
| 邊界 | 背景色的落差 | `border-color: ButtonBorder` |
| 焦點 | 黃底 `#FFEB3B` | `outline-color: Highlight` |
| hover | 底色加深 | `border-color: Highlight` |

---

## 與第 1 份（contrast-yield）的分工

兩份都在講「顏色的決定權交給使用者」，但**解法完全相反** ——
放在一起才看得出這個維度有兩種做法：

| | 手法 | 一句話 |
|---|---|---|
| **contrast-yield**（USWDS） | 把靠顏色表達的意思**搬到別的通道**（形狀／粗細／位置／文字） | 顏色沒了，我用別的說 |
| **nhs-forced**（本份） | 把**同一個形狀**改用另一種畫法畫出來 | 顏色沒了，我還是畫那個形狀 |

---

## 🔴 這份 bundle 的識別度在一般模式下完全看不見

截圖比對、目視瀏覽、`check-bundles` **全部抓不到**（G-6 同型）。
唯一驗得到的方式是**開真瀏覽器、強制 forced-colors、量 computed**。

驗證腳本：`node scripts/_nf-claims-2026-09-30.mjs`（**6/6 成立**）

| # | 主張 | 量到的數字 |
|---|---|---|
| ① | 厚度是 box-shadow，forced-colors 會移除它 | normal `rgb(0,64,30) 0px 4px 0px 0px` → forced `none` |
| ② | 偽元素預先存在，一般模式 border 透明 | `content=""` `border=2px` `a=0.00` |
| ③ | forced-colors 下偽元素 border 被上色 | `border=2px` `a=1.00` |
| ④ | 兩模式幾何完全相同 | 皆為 `-2px / -2px / -6px / -2px` |
| ⑤ | focus 從黃底換成系統 Highlight 的 outline | `#FFEB3B` → `4px solid rgb(0,230,255)` |
| ⑥ | **負向控制**：控制站沒有這個做法 | `::before content=none` `border=0px` |

另有 `node scripts/_pa-matched-2026-09-30.mjs`（CDP `getMatchedStylesForNode`）：

```
nhsuk-frontend/components/button/   命中 36/48 節點、19 條規則
                                    ButtonText×66 ButtonFace×42
                                    ButtonBorder×24 LinkText×40
lightningdesignsystem（控制）        命中  0/25 節點、 0 條規則
```

---

## 🔴 既有三關對這份 bundle 的核心主張沒有鑑別力（新發現）

`bash scripts/_nf-negative-2026-09-30.sh` —— 對 bundle CSS 植入三個
「一般模式下沒有任何視覺變化」的真 bug，既有三關
（`audit-render` / `verify` / `check-bundles`）**全部綠燈**：

| 植入 | 高對比模式下的後果 | 既有三關 |
|---|---|---|
| 拿掉按鈕的透明邊框 | 按鈕失去外框 | 🔴 全綠 |
| 焦點環改用 `box-shadow` | 焦點完全消失（鍵盤使用者唯一的訊號） | 🔴 全綠 |
| 卡片拿掉隱形邊框 | 卡片整個消失 | 🔴 全綠 |
| **文字改淺灰（對照組）** | 對比不足 | ✅ 被抓到 |

對照組證明關卡本身沒壞 —— **是它們在結構上就看不到這類問題。**

→ 因此新增 `scripts/verify-forced-colors.mjs`：
開真瀏覽器、CDP 強制 forced-colors、量 computed，檢查四件事
（按鈕邊界／卡片邊界／焦點環活著／無行內顏色）。

`bash scripts/_nf-negative2-2026-09-30.sh` 驗它有鑑別力：
**三個既有三關漏掉的 bug 全部抓到，還原後回到通過。**

⚠️ 順帶抓到我自己寫的一個誤報：`disabled` 按鈕在規格上**不能取得焦點**，
`el.focus()` 不會有效果 → outline 必為 0。WCAG 明文豁免（G-6 已記）。
已加入**很窄**的排除條件，並回報被排除的數量
（避免「全部都被排除」看起來像全通過）。

---

## ⚠️ 今晚踩到的三個坑（都寫進 AGENT-LESSONS）

### 1. 「forced-colors 下 computed 變了」是假訊號

第一版的選站判準是「強制模式下 computed 有沒有改變」，
結果**四個候選站全部通過**。那個綠是假的 ——
**forced-colors 是瀏覽器強制接管顏色，網站一行 CSS 都沒寫也會整組變。**
量到的是瀏覽器的行為，不是作者的設計。

→ 改用 CDP `getMatchedStylesForNode` 直接問「這個元素命中了哪些
`@media forced-colors` 規則」。**那是觀察，不是推論。**

### 2. canvas 正規化顏色時沒有 `clearRect`

主張②一度被誤判成失敗，報出「normal `::before` border = `rgb(255,255,255) a=1.00`」。
實際上那個白色是**前一顆按鈕殘留的像素** ——
canvas 預設 `source-over`，用 `transparent` 去 `fillRect` **不會覆蓋**前一次的內容。

→ 加上 `clearRect(0,0,1,1)` 後主張②立刻成立。
🔴 **尺壞掉時，錯的數字看起來跟真的一模一樣。**

### 3. iframe 不是 shadow DOM，`deepQueryAll` 穿不過去

初選的 `service-manual.nhs.uk/design-system/components/buttons`
按鈕樣本抽到 **0 顆**（原始碼有 47 個線索）—— G-7 的紅線當場觸發。
不猜原因，寫 `_pa-btn-why-2026-09-30.mjs` 開真瀏覽器逐關印出卡在哪：
**頂層文件裡唯一可見的按鈕是 cookie banner（正確被排除），
真元件全部在 `<iframe src="/design-example/...">` 裡。**

→ 改用官方預覽站 `nhsuk.github.io/nhsuk-frontend`（iframe=0，頂層真元件），
樣本變成 **10 按鈕 / 10 卡片 / 76 CSS 變數，零警告**，
且 forced-colors 規則命中數（36/48）**比原頁還高**。

---

## 選站經過

`status.mjs --quota` 顯示 4 格缺 1，但其中三格**都不是「還沒找」**：

| 缺口 | 狀態 |
|---|---|
| `anchored-overlay` | 09-23 實測 44 站判定找不到誠實的第 2 份（G-124），09-25/27/28/29 四度維持 |
| `form-stateful` | 09-28 實測 8 個 classless 框架，picocss 用作者手設的 `aria-invalid` 屬性控狀態＝把 class 換成屬性，定義明文排除 |
| `vertical-writing` | 09-28 實測 30 個日文站，只有 iwanami 真的渲染直排 |
| **`preference-adaptive`** | ✅ **本次補滿** |

`preference-adaptive` 昨晚只取了第 1 名（USWDS），第 2 名 carbondesignsystem
因為「就是已收錄的 ibm」被排除，所以這一格是**真的還沒找完**。

本次掃第二批 30 站（政府 + 企業設計系統，`bash scripts/_cand-pref3-2026-09-30.sh`）：

```
service-manual.nhs.uk   forced=198  sysColor=190  fca=38   ← 第 1 名
design.gitlab.com       forced= 55  sysColor= 35  fca= 1
designsystem.gov.scot   forced= 61  sysColor=  1  fca= 0
developer.microsoft.com forced= 20  sysColor=182  fca= 8
lightningdesignsystem   forced=  0  sysColor=  0  fca= 0   ← 負向控制
```

🔴 **G-121 教訓（站在用 ≠ 站在跑）**：NHS 的 198 個區塊先用括號配對重數一次
（確認不是 regex 重複計數），再逐區塊看改了什麼屬性 ——
22 個區塊有結構性改變（`border-color: ButtonBorder`、`outline-color: Highlight`、
`forced-color-adjust`），不是只改 color/background 那種「寫了等於沒寫」的。

---

## 不做的事

- **深色主題**：`dualTheme: false`，mechanism 四項全空。
  另用 CDP 強制 `prefers-color-scheme` 兩輪比對，欄位 0 個不同 ——
  是真的單一主題，不是 KNOWN-ISSUES 2026-09-25 那型假陰性。
- **NHS 識別元素與 Frutiger 字型本體**：機關識別 + Monotype 商用授權字型。
  🔴 **本 bundle 零載入 web font**（見 `.no-webfonts`）——
  NHS 與 Monotype 的授權合約公開在 UK Contracts Finder，
  Monotype 官方實作指引明文禁止把字型檔放上公開 CDN 或讓未授權第三方取用。
  本 repo 有版控且會推上 GitHub，內嵌等於再散布。
  ⚠️ 但**堆疊完整保留** `"Frutiger W01", arial, helvetica, sans-serif` ——
  把它拿掉會讓有授權的環境也用不到（那是改掉原站資料，G-14 同型）。
- **JS 行為**：原站的 `data-module="nhsuk-button"` 只做「空白鍵觸發連結按鈕」。
  `probe-interactive.json` 的 `found: []` 是**誠實的空結果**，不是探測失敗。

## 🔴 三件事是原站沒有而本份加的（不可講成實測值）

1. **`prefers-contrast: more` 區塊** —— 原站 CSS 0 處、線上實測 0 欄位改變。
   寫它的理由是立場延伸（forced-colors 是極端版、prefers-contrast 是中間版）。
   **驗證腳本不對它做任何主張。**
2. **`.nf-alert` 的四種邊框線型** —— 原站警示元件不在本次擷取頁上，
   線型分角色是依「顏色被拿走後意思還在嗎」推導的。
3. **`.nf-skip` 未聚焦狀態的顏色** —— 原站有這個元件，
   但本份把未聚焦色明確寫出來（G-6 的 `.ce-skip` 對比 1 與 `.ds-skip` 復發，同坑兩次）。

---

## 不要做什麼

- ❌ **不要拿掉按鈕的 `border: 2px solid transparent`。**
  一般模式下拿掉**沒有任何視覺變化**，所以它極容易在「清理沒用的 CSS」時被刪。
  刪掉之後高對比模式下按鈕會失去外框，**且沒有任何訊號**。
- ❌ **不要用 `box-shadow` 畫焦點環。**
  那在 forced-colors 下會被整個移除 → 鍵盤使用者完全看不到焦點。
- ❌ **不要用 JS 設任何顏色。**
  JS 設的行內顏色不會被系統色盤接管 → 高對比下出現一塊讀不了的區域，而且不報錯。
  `assertNoInlineColor()` 會 throw（不是 warn —— 警告會被忽略）。
- ❌ **按鈕文字不要寫「確定／取消」。**
  五種變體在 forced-colors 下長得一模一樣，角色差異只剩文字承擔。
  要寫「儲存並繼續」「刪除這筆疫苗紀錄」這種完整動作。
- ❌ **不要在 forced-colors 區塊裡新增 margin / padding / display。**
  那代表上面的幾何沒建好，應該回去修上面。

## 該做什麼

- ✅ 每個靠**背景色落差**畫出邊界的東西（卡片、面板、深色帶），
  都加一條同色的隱形邊框，讓 forced-colors 有東西可以上色。
- ✅ 語意角色至少要有**兩個通道**：顏色 + 形狀（線型／字重／位置），
  外加 `role` / `aria-live`（顏色與形狀都拿不走的第三通道）。
- ✅ 互動盡量用**幾何**表達（`:active` 的 `top: 4px` 真位移），
  那在任何偏好模式下都成立。
- ✅ 停用態用 `GrayText`，不要只靠 `opacity` ——
  `GrayText` 是系統色盤裡唯一保證「弱但看得見」的值。

---

## 檔案

```
nhs-forced/
├─ styles.css                    基底 + 匯入
├─ .no-webfonts                  🔴 刻意零載入（Frutiger 授權）
├─ tokens/
│  ├─ colors.css                 70 個第一方變數 + forced-colors 系統色對映
│  ├─ scale.css                  間距／字級／厚度尺標
│  └─ fonts.css                  堆疊（不內嵌）
├─ components/
│  ├─ layout.css                 版面／深色帶／跳過連結
│  ├─ components.css             🔴 核心：厚度的兩種畫法
│  └─ components.bundle.js       7 個元件 + 兩個會 throw 的紅線檢查
└─ examples/
   ├─ ui-kit.html                元件總覽 + 偏好面板
   └─ service.html               一般使用情境（識別度在這裡看不見）
```
