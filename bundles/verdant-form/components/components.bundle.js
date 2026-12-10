/* Verdant Form — 元件庫
 * 拆解自 matcha.mizu.sh（擷取 2026-09-27）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「狀態由瀏覽器決定，不是 JS 加的 class」，
 *    所以這個檔案**刻意什麼樣式都不碰** ——
 *    它不加 class、不寫 style、不讀也不寫任何視覺狀態。
 *
 *    ⚠ 那不是「這個檔案沒用」，而是它的職責被嚴格限制在
 *      **CSS 表達不了的那三件事**：
 *
 *      1. indeterminate —— 只存在於 DOM property，沒有 HTML 屬性可寫。
 *         設完之後樣式仍由 CSS 的 :indeterminate 決定。
 *      2. 自訂驗證訊息 —— setCustomValidity() 是唯一能讓
 *         :user-invalid 對「業務規則」（而非格式）成立的方式。
 *      3. 送出時把焦點移到第一個錯誤欄位 —— 那是行為不是樣式。
 *
 * 🔴 每一個函式都有一條紅線：**回傳前不得改動任何元素的 class 或 style。**
 *    `_assertNoStyling()` 在開發模式下會實際檢查這件事
 *    （見檔尾，它是這份 bundle 主張的自我防線）。
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  /* ---------- 1. 三態勾選框 ----------
   * 🔴 indeterminate 不能寫在 HTML 上（`<input indeterminate>` 無效），
   *   只能用 JS 設 DOM property。這是本檔存在的第一個理由。
   *
   * ⚠ 常見錯誤是「順手」在這裡加一個 .is-indeterminate class 來上色 ——
   *   那就退回成「JS 控 class」了。樣式一律交給 CSS 的 :indeterminate。 */
  function setTriState(el, state) {
    if (!el) return;
    if (state === 'mixed') {
      el.indeterminate = true;
      /* checked 維持原值：indeterminate 是**疊加**在 checked 之上的顯示態，
         不是第三個 checked 值。清掉 checked 會讓送出的資料跟著變。 */
    } else {
      el.indeterminate = false;
      el.checked = state === true || state === 'true';
    }
    /* 無障礙：視覺上的第三態要讓螢幕閱讀器也知道 */
    el.setAttribute('aria-checked', el.indeterminate ? 'mixed' : String(el.checked));
  }

  /* 一個「全選」勾選框 + 一組子項的同步。
   * 🔴 兩個方向都要：父 → 子（全選／全不選）、子 → 父（可能變成 mixed）。
   *   只做單向的話，使用者手動取消一個子項時父框會停在「全選」，
   *   而那是一個**說謊的介面**。 */
  function linkGroup(parent, children) {
    if (!parent || !children || !children.length) return;

    function syncDown() {
      for (var i = 0; i < children.length; i++) children[i].checked = parent.checked;
      setTriState(parent, parent.checked);
    }
    function syncUp() {
      var on = 0;
      for (var i = 0; i < children.length; i++) if (children[i].checked) on++;
      if (on === 0) setTriState(parent, false);
      else if (on === children.length) setTriState(parent, true);
      else setTriState(parent, 'mixed');
    }

    parent.addEventListener('change', syncDown);
    for (var i = 0; i < children.length; i++)
      children[i].addEventListener('change', syncUp);
    syncUp();   /* 初始狀態也要算一次，不要假設 HTML 寫對了 */
    return { syncUp: syncUp, syncDown: syncDown };
  }

  /* ---------- 2. 業務規則的驗證 ----------
   * 🔴 setCustomValidity() 是讓 :user-invalid 對「格式以外的錯」成立的
   *   唯一方式 —— 例如「這個帳號已經有人用了」。
   *   用它的好處：那個錯誤跟格式錯誤走**同一條顯示路徑**，
   *   不需要另外做一套「伺服器錯誤」的樣式。
   *
   * ⚠ 訊息設完一定要在下次 input 時清掉，否則欄位會永遠是無效的
   *   —— 這是最常見的坑，而且症狀是「改對了還是紅的」。 */
  function setBusinessError(el, message) {
    if (!el) return;
    el.setCustomValidity(message || '');
    if (message && !el.__vfClearBound) {
      el.__vfClearBound = true;
      el.addEventListener('input', function () {
        el.setCustomValidity('');
      });
    }
  }

  /* 非同步檢查（例如問伺服器「這個帳號能用嗎」）。
   * 🔴 回傳 Promise，不自己畫任何 loading 樣式 ——
   *   呼叫端要顯示忙碌狀態的話，用 CSS 的 :disabled 或
   *   自己加 aria-busy，不要來這裡加 class。 */
  function checkAsync(el, fn) {
    if (!el || typeof fn !== 'function') return Promise.resolve(true);
    return Promise.resolve(fn(el.value)).then(function (msgOrTrue) {
      setBusinessError(el, msgOrTrue === true ? '' : String(msgOrTrue || ''));
      return msgOrTrue === true;
    });
  }

  /* ---------- 3. 送出時聚焦第一個錯誤 ----------
   * 🔴 這是行為不是樣式。沒有它，長表單送出失敗時使用者
   *   要自己捲動去找哪一欄紅了。
   *
   * ⚠ 用 :invalid 而不是 :user-invalid —— 送出的那一刻，
   *   使用者「沒碰過」的必填欄位也必須被算進來。
   *   兩個偽類的用途不同：顯示用 :user-invalid、送出檢查用 :invalid。
   *   （這個區別正是整份 bundle 的立論基礎，不要為了統一而混用。） */
  function focusFirstInvalid(form) {
    if (!form) return null;
    var bad = form.querySelector(':invalid');
    if (!bad) return null;
    if (typeof bad.reportValidity === 'function') bad.reportValidity();
    bad.focus({ preventScroll: false });
    return bad;
  }

  function guardSubmit(form) {
    if (!form) return;
    form.addEventListener('submit', function (e) {
      if (!form.checkValidity()) {
        e.preventDefault();
        focusFirstInvalid(form);
      }
    });
  }

  /* ---------- 4. 主題切換 ----------
   * 🔴 只寫 data-color-scheme 屬性，顏色完全由 CSS 決定
   *   （tokens/colors.css 的兩條腿）。
   *   ⚠ 不要在這裡讀寫任何顏色值 —— 那會讓主題邏輯散成兩份。 */
  function toggleTheme(root) {
    var el = root || document.documentElement;
    var now = el.dataset.colorScheme ||
      (global.matchMedia &&
       global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    el.dataset.colorScheme = now === 'dark' ? 'light' : 'dark';
    return el.dataset.colorScheme;
  }

  /* ---------- 自我防線 ----------
   * 🔴 這份 bundle 的主張是「JS 不碰樣式」。主張要有東西在守，
   *   否則下一個人（包括未來的我）會在上面某個函式裡順手加一行 classList。
   *
   * 用法：VerdantForm.assertNoStyling(() => { …你的程式… })
   *   它會在執行前後比對 DOM 的 class 與 inline style 快照，
   *   有差異就丟例外。⚠ 只在開發時用，不是執行期防護。 */
  function assertNoStyling(fn, root) {
    var scope = root || document.body;
    function snap() {
      var out = [];
      var all = scope.querySelectorAll('*');
      for (var i = 0; i < all.length; i++)
        out.push(all[i].className + '\u0000' + (all[i].getAttribute('style') || ''));
      return out.join('\u0001');
    }
    var before = snap();
    var r = fn();
    var after = snap();
    if (before !== after)
      throw new Error(
        'VerdantForm: 有程式改動了 class 或 inline style —— ' +
        '本 bundle 的主張是狀態由 CSS 偽類決定，不由 JS 標記。');
    return r;
  }

  global.VerdantForm = {
    setTriState: setTriState,
    linkGroup: linkGroup,
    setBusinessError: setBusinessError,
    checkAsync: checkAsync,
    focusFirstInvalid: focusFirstInvalid,
    guardSubmit: guardSubmit,
    toggleTheme: toggleTheme,
    assertNoStyling: assertNoStyling
  };
})(typeof window !== 'undefined' ? window : this);
