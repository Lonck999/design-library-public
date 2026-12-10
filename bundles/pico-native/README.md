# Pico Native

> **元件的狀態寫在「屬性」上，顏色畫在「瀏覽器自己的零件」上。**
> CSS 不重造那些零件，只告訴瀏覽器要用什麼顏色畫。

拆解自 [picocss.com](https://api.example.com/)（Pico CSS v2 官方站，**MIT**），
擷取 2026-10-14。風格分類 `form-stateful` —— **第 2 份（2/2）**。

完整拆解報告在 `systems/pico-native/DESIGN.md`。

---

## 一分鐘看懂差在哪

```html
<!-- ❌ 一般做法 -->
<input class="field" id="mail">
<script>
  // 伺服器說這個 email 已被註冊
  mail.classList.add('is-invalid');       // 🔴 螢幕閱讀器完全不知道
</script>
```

```html
<!-- ✅ 這一份 -->
<input class="pn-field" type="email" id="mail">
<script>
  mail.setAttribute('aria-invalid', 'true');   // 看得見，也聽得到
</script>
```

```css
.pn-field[aria-invalid="true"]  { border-color: var(--pn-invalid-border); }
.pn-field[aria-invalid="false"] { border-color: var(--pn-valid-border); }
/* 沒有屬性時 → 中性，代表「還沒驗過」 */
```

**`class` 從頭到尾都是 `pn-field`，一個字都沒變。**
（這一點有實測斷言，見下面的驗證段。）

---

## 這份與第 1 份（`verdant-form`）差在哪

同一個分類的第 2 份最大的風險是「同一套規範再做一次」。
分界是**用數字劃的**（`python3 scripts/_pn-gap-2026-10-14.py`）：

| 軸 | `verdant-form`（第 1 份） | **本份** |
|---|---|---|
| 狀態來源 | `:user-invalid`（**瀏覽器判斷**） | `[aria-invalid]`（**作者宣告**） |
| 全庫用量 | 第 1 份有 9 ＋ 8 次 | 🔴 **全庫 0 次**／原站 53 次 |
| 原生零件 | `meter` 三階 | 🔴 `::-webkit-calendar-picker-indicator`（**全庫 0**）、`<progress>` 不定態 |
| 焦點 | 元件各自畫 | `:has()` 把環畫在**容器**上 |

### 🔴 為什麼「屬性驅動」不是退步

| | 誰定規則 | 進無障礙樹？ | 蓋得到伺服器端驗證？ |
|---|---|---|---|
| `:user-invalid` | **瀏覽器** | ✅ | 🔴 **不行** |
| `.is-invalid`（JS 加 class） | 作者 | 🔴 **不行** | ✅ |
| **`[aria-invalid]`** | 作者 | ✅ | ✅ |

**「這個 email 已經被註冊了」瀏覽器不可能知道。**
`:user-invalid` 只看 `type="email"` 的格式規則，
而 `taken@example.com` 的格式**完全正確** ——
第 1 份的機制在這個場景下是沉默的。

⇒ 三條路各有適用場景，`aria-invalid` 是唯一同時顧到視覺與語意的。

---

## 開始用

```html
<link rel="stylesheet" href="styles.css">
```

沒有建置步驟、沒有相依套件、**零 web font**
（`@font-face` 實測 0 個，`document.fonts.size === 0`）。

```html
<label class="pn-label">
  <span>電子郵件</span>
  <input class="pn-field" type="email" required
         aria-describedby="mail-help">
  <small class="pn-help" id="mail-help">必填</small>
</label>
```

星號是從 `required` 推導的，不是打上去的。

### 三個範例頁

| 檔案 | 看什麼 |
|---|---|
| `examples/states.html` | **狀態光譜** —— 三態並列、真的可以送出表單 |
| `examples/ui-kit.html` | 所有元件 × 兩種主題（有切換鈕） |
| `examples/settings.html` | 版面：三個斷點換的是「有幾欄」不是「字多大」 |

---

## 五個設計決策（拿掉就不像這個站）

### 1. 🔴 三態不是兩態

```
沒有 aria-invalid 屬性   →  #2A3140  還沒驗過
aria-invalid="false"     →  #2A7B6F  驗過了，通過
aria-invalid="true"      →  #954A50  驗過了，沒通過
```

少了中間那態，使用者分不出「還沒檢查」與「檢查通過」。

⚠️ **也因此不能用 `:not([aria-invalid="true"])` 一刀切** ——
那會把「還沒驗」畫成「通過」。

而且 `setValidity(el, null)` 要能**把屬性移除**回到中性
（重設表單時需要），所以 API 收三種值而不是布林。

### 2. 狀態只改邊框，不改底色

表單元件靜止態的底色（`#1C212C`）與頁面底色（`#13171F`）
**只差 4%** —— 邊框才是載資訊的那一層。

這樣「有顏色」永遠只代表一件事：**有狀態**。
靜止就有明顯底色的話，驗證態只能再加深一階，於是
「有底色」同時代表兩件事，狀態語言就糊了。

⚠️ 驗證態還分「靜止」與「聚焦」兩階
（`--pn-invalid-border` → `--pn-invalid-active`），
因為聚焦時邊框要壓過 2px 的焦點環；靜止時就用高彩度值的話，
整張表單會變成一片紅綠燈。

### 3. 原生零件一行上色，不自刻

```css
:root { accent-color: var(--pn-primary-bg); }
```

checkbox 的勾、radio 的點、range 的滑軌把手、progress 的進度條
**全部**由瀏覽器畫。

🔴 **所以 checkbox / radio / range 刻意沒有 `appearance: none`** ——
寫了就等於把那些零件丟掉，`accent-color` 跟著失效。

**代價講清楚**：失去細部控制（勾的粗細、把手形狀都不能改）。
換到的是鍵盤操作、觸控手勢、`forced-colors`、螢幕閱讀器
全部免費且正確。

⚠️ 本庫另有兩份走相反的路（`axis-recursive` / `optical-index`
自刻 `::-webkit-slider-thumb`），那是因為它們需要非標準視覺。
**不是誰對誰錯，是取捨點不同。**

### 4. 🔴 瀏覽器自己的 picker 零件也要上色

`<input type="date">` 右邊那個小日曆圖示是**瀏覽器畫的**，預設深色。
放進深色主題裡它會變成一塊幾乎看不見的黑方塊 ——

**而因為欄位的邊框、底色、文字都正常，
這種壞法不會觸發任何驗證器，只有真的打開畫面才看得到。**

全庫 48 份 bundle 對 `::-webkit-calendar-picker-indicator`
的宣告數是 **0**，原站有 5 次。

```css
.pn-field[type="date"]::-webkit-calendar-picker-indicator {
  filter: invert(0.75);
}
[data-theme="light"] .pn-field::-webkit-calendar-picker-indicator {
  filter: none;    /* 🔴 忘記關的話，亮底上的圖示會變黑 */
}
```

⚠️ 用 `filter` 翻亮而**不是換掉它** —— 換掉就要自備 SVG，
而那個 SVG 不會跟著系統的高對比設定變。

### 5. 焦點環畫在容器上

原站 `[role="group"]` 有 49 次，做「輸入框 + 按鈕」黏成一體。

難的不是黏在一起，是**聚焦時的焦點環**：兩個元件各自畫環，
中間會出現兩條線貼在一起；而使用者感知上那是**一個**控制項。

```css
.pn-group:has(> .pn-field:focus) { box-shadow: 0 0 0 2px …; }
/* 🔴 裡面的元件自己不畫 —— 不寫這行就會有兩個環 */
.pn-group > .pn-field:focus { box-shadow: none; }
```

沒有 `:has()` 的話，這件事要靠 JS 的 `focusin`/`focusout` 記狀態。

### 附帶：不定態與 `value="0"` 是兩件事

`<progress>` 沒有 `value` 屬性時語意是「**在跑，不知道多久**」，
`value="0"` 是「**還沒開始**」。前者有動畫、後者沒有。

`Progress()` 不給參數就**不輸出 `value` 屬性**，不是輸出 `value="0"`。

---

## JS 的角色：只設屬性，並稽核違規

```js
PicoNative.setValidity(el, true,  '這個 email 已經被註冊了');  // → aria-invalid="true"
PicoNative.setValidity(el, false, '可以用');                   // → aria-invalid="false"
PicoNative.setValidity(el, null);                              // → 移除屬性（還沒驗過）
```

🔴 **兩條紅線，`assertNoClassStateHacks()` 會 `throw` 而不是 `warn`：**

| 違規 | 為什麼必須擋 |
|---|---|
| 用 class 表達驗證狀態 | 畫面上紅框照樣出現，但螢幕閱讀器完全不播報 ⇒ **用眼睛測永遠測不出來** |
| 對原生零件設 `appearance: none` | `accent-color` 失效，鍵盤與觸控行為要自己重寫 |

warn 會被忽略，而這兩個錯誤在開發機上都看不出來。

---

## 驗證

```bash
node scripts/_pn-claims-2026-10-14.mjs      # 46/46　真瀏覽器、computed 值與像素
node scripts/_pn-js-verify-2026-10-14.mjs   # 32/32　元件 API 與稽核函式
bash  scripts/_pn-negctl-2026-10-14.sh      #  9/9 　負向控制（植入 bug 必須變紅）
```

最關鍵的兩條斷言：

```
✓ 🔴 狀態切換時 class 完全沒變（直接證據）
✓    而邊框確實變了（證明不是沒生效）
```

第二行是必要的**反向佐證** —— 只有第一行的話，
「class 沒變」也可能是因為**整段 CSS 根本沒生效**。

🔴 **46/46 全綠不代表測試有鑑別力**，所以另外跑九個植入：
三態塌成兩態、狀態改動 background、拿掉 `accent-color`、
給 checkbox 加 `appearance:none`、light 忘記關 filter、
忘記拿掉子元素焦點環、拿掉不定態動畫、
用 `!important` 破壞載入順序、h2 改用 h1 的顏色。
**九個全部被抓到。**

### ⚠️ 兩個已知的紅字，都查證過，刻意留著

| 項目 | 狀態 | 為什麼不「修」 |
|---|---|---|
| `verify.mjs` 特徵CSS **3/4**（box-shadow） | 🔴 留紅 | 原站那筆「陰影」是 `rgba(0,0,0,0) 0 0 0 0` —— alpha 0、尺寸全 0，**與 `none` 不可分辨**。補一個實心陰影就是做出原站沒有的東西 |
| `audit-render` 報 `aria-current` 白字 **4.38:1** | ⚠️ 留著 | `#017FC0` 是原站 dark 主題真實的 hover token，而靜止態 `#0172AD` 的 5.23 是合格的。改掉會讓 hover 比靜止態更暗，互動方向反過來 |

兩者的完整查證過程都在 `systems/pico-native/DESIGN.md`。

### `verify-forced-colors` 剩下的兩筆，都不是 bundle 的問題

```
✗ ui-kit.html：1/9 顆按鈕沒有可見邊界 —— div.btn-row
✗ ui-kit.html：12 處行內顏色 —— i. → background ×12
```

| 筆 | 查證 | 結論 |
|---|---|---|
| `div.btn-row` | 它是**示範頁的版面容器**（`display:flex` 排按鈕），不是按鈕。被抓到是因為驗證器用 `[class*="btn"]` 比對 | 🔴 **驗證器的誤判**，與 KNOWN-ISSUES 2026-10-10「`[class*="card"]` 把 BEM 子元素當卡片本體」同型，這是第二個實例 |
| 12 處行內色 | 全部是**色票展示方塊**（`<i style="background:var(--pn-primary)">`），它們存在的唯一目的就是顯示 token 的顏色 | ✅ 被 forced-colors 接管是**正確行為** —— 色票在高對比模式下本來就不該保留原色 |

🔴 **真正的那個洞已經修掉了**：初版三頁各報
「5/8 個元素在 forced-colors 下沒有焦點環」，
根因是我用 `color-mix()` 的 `box-shadow` 畫環，
而 **`box-shadow` 在 forced-colors 下會被整個丟掉**。
改用 `outline: 3px solid Highlight` 後三頁都是 **8/8**。

⚠️ 這個洞特別隱蔽：一般模式下環畫得好好的，
而 forced-colors 是**使用者端**的設定，開發機上不會開 ——
「鍵盤使用者在高對比模式下看不到焦點在哪」不會有任何訊號。

---

## 檔案結構

```
styles.css                      單一入口（@import 五個檔，順序有意義）
tokens/colors.css               色彩：驗證態四個 token、雙主題成對值
tokens/scale.css                尺標 / 圓角 / 字體 / 動態
tokens/state.css                🔴 識別度在這裡 —— 必須最後載入
components/layout.css           基礎元素與版面（不碰狀態）
components/components.css       元件靜止態（不碰狀態）
components/components.bundle.js 10 個元件 ＋ setValidity ＋ 兩支稽核
```

🔴 **`state.css` 放最後的理由**：它寫的是元件選擇器上的狀態規則，
同特異性之下若被 `components.css` 蓋掉，
**規則還在 CSSOM 裡但不生效** —— 驗證器看得到它、畫面上看不出來。
（負向控制第⑧項就是在測這件事。）

---

## ⚠️ 原站已停止維護

首頁橫幅寫著「Pico CSS is no longer maintained」。

這不影響收錄 —— 庫收的是**某個時間點的設計**，
而這套做法本身沒有過期（`aria-invalid`、`accent-color`、
`::file-selector-button` 都是現行規範）。
它反而意味著**這個站之後不會再改版**，
所以 capture 凍結在 2026-10-14 是穩定的。
