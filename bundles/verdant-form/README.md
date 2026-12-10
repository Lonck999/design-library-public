# Verdant Form

> **狀態不是你設的，是瀏覽器已經知道的。**
> CSS 的工作是去問它，不是自己記一份。

拆解自 **[matcha.mizu.sh](https://api.example.com/)**（matcha.css v3，
Lecoq Simon / [@lowlighter](https://github.com/lowlighter)，**MIT**），
擷取於 2026-09-27。風格分類 `form-stateful` —— **新增的第 23 類**，第 1 份。

完整拆解報告在 `systems/matcha-css/DESIGN.md`。

---

## 一分鐘看懂差在哪

```html
<!-- ❌ 一般做法 -->
<input class="field is-invalid">
<script>
  input.addEventListener('blur', () => {
    if (!isEmail(input.value)) input.classList.add('is-invalid');
    else input.classList.remove('is-invalid');
  });
</script>
```

```html
<!-- ✅ 這一份 -->
<input class="vf-input" type="email" required>
<!-- 沒有 script。 -->
```

```css
.vf-input:user-invalid { border-color: var(--vf-danger); }
.vf-input:user-valid   { border-color: var(--vf-success); }
```

差別**不只是少寫 JS**：

| | `:invalid` | 手寫 `.is-invalid` | **`:user-invalid`** |
|---|---|---|---|
| 頁面剛載入、欄位還空著 | 🔴 立刻全部標紅 | 看你怎麼寫 | ✅ 不標 |
| 使用者打第一個字元 | 🔴 立刻跳錯 | 看你怎麼寫 | ✅ 不跳 |
| 離開欄位、值不合法 | ✅ | ✅ | ✅ 標紅 |
| 「什麼時候該報錯」的規則 | — | **你要自己定義，而且每個專案都不一樣** | 瀏覽器定義好了 |

---

## 開始用

```html
<link rel="stylesheet" href="styles.css">
```

沒有建置步驟、沒有相依套件、**零 web font**（`@font-face` 實測 0 個）。

```html
<form class="vf-form">
  <fieldset class="vf-fieldset">
    <legend>帳號</legend>

    <label class="vf-label">
      電子郵件
      <input class="vf-input" type="email" required>
      <small>必填 —— 星號是從 required 推導的，不是打上去的</small>
    </label>
  </fieldset>
  <button class="vf-button accent">送出</button>
</form>
```

三個範例頁：

| 檔案 | 看什麼 |
|---|---|
| `examples/signup.html` | **狀態光譜** —— 照著上面的提示框操作就能看到六種態 |
| `examples/ui-kit.html` | 所有元件 × 兩種主題（有切換鈕） |
| `examples/settings.html` | 版面：三個斷點換的是「有幾欄」不是「字多大」 |

---

## 四個設計決策（拿掉就不像這個站）

### 1. 驗證態兩個方向都要有

`:user-invalid` 之外**一定要有 `:user-valid`**。
沒有它，使用者改對了只能靠「紅色消失」推論 ——
而**缺席的訊號很難察覺**。

全庫 48 份 bundle 裡，`:user-valid` 出現 **0 次**。

### 2. 父層用 `:has()` 讀子元素的狀態

```css
/* 必填星號：從 required 屬性推導 */
.vf-label:has(> :is(input, textarea, select):required)::before { content: "*"; }

/* 停用時「整個標籤」變灰，不只是輸入框 */
.vf-label:has(> :is(input, textarea, select, button):disabled) {
  color: var(--vf-muted);
  cursor: not-allowed;
}
```

只把 input 變灰的話，旁邊的文字仍是正常顏色與 pointer 游標，
使用者會一直去點它。

### 3. 原生元件用自己的偽元素上色，不重造

```html
<meter min="0" max="100" low="60" high="85" optimum="20" value="34">
<meter min="0" max="100" low="60" high="85" optimum="20" value="72">
<meter min="0" max="100" low="60" high="85" optimum="20" value="94">
```

三條的 **CSS 完全一樣**，綠／黃／紅是瀏覽器依 `low`/`high`/`optimum` 判的。
而且 `optimum` 在低端或高端時**顏色會自動反過來**
（磁碟用量越低越好 vs 電量越高越好，同一套 CSS 兩種語意）。

用 `div + width%` 做不到這件事。

### 4. 七個語意角色各有自己的色相

```
accent 214°   active 262°   variant 328°   success 128°
attention 41°   severe 23°   danger 3°        （最近兩個相距 18°）
```

不是同一個色的深淺 —— 所以「驗證失敗」與「額度偏高」一眼分得開，
不必去比較兩個紅的哪個比較紅。

每個角色**前景與底色成對**（`--vf-danger` / `--vf-bg-danger`），
14 組（7 × 2 主題）疊自己的底色實測全部 ≥ 4.52。

---

## 形狀也在講話（不只顏色）

| | 形狀 | 為什麼 |
|---|---|---|
| checkbox | 方形、圓角 0 | 可複選 |
| radio | 圓形、2px 環 | 單選 |
| radio 選中 | **環長到 0.25rem**，不換底色 | 顏色在高對比模式會被系統換掉，**粗細不會** |
| `<output>` | 虛線框 | 「這格你不能改」 |
| 卡片 | 只有邊框，**零陰影** | 層次來自邊框與三階底色 |

本份另外補了 `@media (forced-colors: active)`，
讓錯誤態改用 `double` 邊框、成功態用 2px `solid` ——
**全庫 bundle 對 forced-colors 的支援是 0 次**（原站 capture 有 160 次）。

---

## JS 只做三件 CSS 做不到的事

`components/components.bundle.js` **不加 class、不寫 style**：

| 函式 | 為什麼非 JS 不可 |
|---|---|
| `setTriState` / `linkGroup` | `indeterminate` 只存在於 DOM property，HTML 寫不了 |
| `setBusinessError` / `checkAsync` | `setCustomValidity()` 是讓 `:user-invalid` 對「業務規則」成立的唯一方式 |
| `focusFirstInvalid` / `guardSubmit` | 送出時把焦點移到第一個錯誤 —— 那是行為不是樣式 |

還附了一個自我防線：

```js
VerdantForm.assertNoStyling(() => {
  /* 這段程式如果動到任何 class 或 inline style 就丟例外 */
});
```

> 🔴 主張要有東西在守，否則下一個人會在某個函式裡順手加一行 `classList`。

⚠ `setBusinessError` 設完訊息會自動在下次 `input` 時清掉 ——
不清的話欄位會永遠無效，而症狀是「改對了還是紅的」。

⚠ `focusFirstInvalid` 用 `:invalid` **不是** `:user-invalid`：
送出的那一刻，使用者沒碰過的必填欄位也必須算進來。
**顯示用 `:user-invalid`、送出檢查用 `:invalid`** —— 兩者用途不同，不要統一。

---

## 檔案

```
verdant-form/
├── styles.css                    入口（@import 其餘檔案）
├── .no-webfonts                  🔴 擋住 audit-fonts.mjs 補字型
├── tokens/
│   ├── colors.css                顏料層 + 角色層，雙主題兩條腿
│   ├── scale.css                 間距（rem）、圓角、邊框、動效
│   └── fonts.css                 兩個系統字堆疊
├── components/
│   ├── forms.css                 🔴 識別在這裡
│   ├── components.css            訊息框、卡片、表格、dialog
│   ├── layout.css                grid-areas 版面、三個斷點
│   └── components.bundle.js      三件 CSS 做不到的事
└── examples/
    ├── signup.html   settings.html   ui-kit.html
```

---

## 驗證

```bash
node scripts/verify.mjs matcha-css        # 色彩 2/2、主色 3/3、排版 9/9、特徵 4/4
node scripts/_vf-state-verify.mjs         # 🔴 22 項，真瀏覽器 + 真鍵盤事件
node scripts/_vf-contrast.mjs             # 22 項對比與色相驗算
```

`_vf-state-verify.mjs` 是**為這份寫的**，因為五支通用驗證器
沒有任何一支回答得了「狀態真的來自瀏覽器嗎」——
那是這份的招牌，而招牌只能自己驗。

它用 CDP 的 `Input.dispatchKeyEvent` 送**真的鍵盤事件**，
不是 `el.value = "..."` —— 直接設值不會觸發「使用者已互動」的內部旗標，
`:user-invalid` 就不會成立。

負向控制三種植入（成功態改回中性色／`:has` 星號選擇器改成永不匹配／
在頁面 JS 加一行 `classList.add`），各自只讓該紅的那一項紅，還原後回到 22/22。

---

## 這一類的第 2 份該找什麼

本份佔的是「瀏覽器驗證態 + `:has()` 傳遞 + 原生元件」這條路。
第 2 份要有**三行以上說得出來的差異**，建議：

- `[aria-invalid]` 驅動（picocss 實測 52 次）—— 由 JS 設**屬性**而非 class，
  是第三條路，且對螢幕閱讀器的意義不同
- `:placeholder-shown` 做浮動標籤（原站 capture 83 次、bundle 0）
- `field-sizing: content` 讓輸入框隨內容長大
- `<progress>` 的不定態

⚠ 不要再找一個「也有 `:user-invalid` 的 CSS 框架」——
那只是同一套規範再做一次，邊際價值是零。

---

## 授權

原站 matcha.css 為 **MIT**（`Copyright © Lecoq Simon (@lowlighter)`，
CSS 檔頭 banner 自述）。本 bundle 是**重寫的拆解產物**，
不是原始檔案的複製 —— 沒有夾帶原站的任何檔案。
