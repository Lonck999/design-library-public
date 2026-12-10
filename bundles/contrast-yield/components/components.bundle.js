/* Contrast Yield — 元件庫
 * 拆解自 designsystem.digital.gov（擷取 2026-09-29）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「顏色是借來的」，所以這個檔案的職責
 *    被限制在 **CSS 表達不了的兩件事**：
 *
 *    1. 把當下生效的偏好**讀出來給人看**（CSS 能換樣式，
 *       但沒辦法把「forced-colors 現在是 active」寫成文字）。
 *    2. Alert 的 aria 角色指派 —— `role="alert"` 與 `aria-live`
 *       要對應語意等級，那是 DOM 屬性不是樣式。
 *
 * 🔴 每一個函式的紅線：**不得設定任何元素的顏色。**
 *    顏色一律由 CSS 決定（因為只有 CSS 會被 forced-colors 接管）。
 *    JS 設的行內顏色**不會**被系統色盤換掉 ——
 *    那正是高對比模式下最常見的破洞：畫面上有一塊區域
 *    完全不隨系統色變化，而且不報錯。
 *    `assertNoInlineColor()` 在檔尾實際檢查這件事。
 *
 * ⚠ 為什麼這條紅線重要：如果 JS 可以設顏色，
 *   那麼「這個元素是什麼顏色」就有兩個真相來源（CSS 與 JS），
 *   而 forced-colors 只會接管 CSS 那一個 ——
 *   於是高對比模式下出現一塊讀不了的區域，而且沒有任何訊號。
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 1. 偏好偵測 ----------
   * 🔴 這裡回傳的是**瀏覽器實際回答的值**，不是我假設的預設值。
   *    `matchMedia(q).matches` 為 false 有兩種可能：
   *      ① 使用者沒有那個偏好
   *      ② 瀏覽器不支援那個查詢
   *    這兩件事完全不同 —— 第二種情況下我們的 CSS 根本不會生效，
   *    但畫面看起來跟「使用者沒設定」一模一樣。
   *    所以 `supported` 欄位分開回報，用 `matchMedia` 對一個
   *    **一定為真**的查詢做對照（不支援的查詢會回 not all）。
   */
  var PREFS = [
    { key: 'forced-colors',      query: '(forced-colors: active)',            label: '強制色彩' },
    { key: 'prefers-contrast',   query: '(prefers-contrast: more)',           label: '對比偏好' },
    { key: 'reduced-motion',     query: '(prefers-reduced-motion: reduce)',   label: '減少動態' },
    { key: 'color-scheme',       query: '(prefers-color-scheme: dark)',       label: '色彩方案' },
    { key: 'reduced-data',       query: '(prefers-reduced-data: reduce)',     label: '減少流量' },
    { key: 'reduced-transparency', query: '(prefers-reduced-transparency: reduce)', label: '減少透明' }
  ];

  function querySupported(query) {
    if (!global.matchMedia) return false;
    /* 不支援的 media feature 會讓整個查詢變成 `not all`，
       而 `not all` 與其否定式**同時為 false**。
       支援的查詢則必有一真。這是唯一不靠版本號的判準。 */
    var a = global.matchMedia(query).matches;
    var b = global.matchMedia('not ' + query).matches;
    return a || b;
  }

  function detect() {
    var out = [];
    for (var i = 0; i < PREFS.length; i++) {
      var p = PREFS[i];
      var supported = querySupported(p.query);
      var active = supported && global.matchMedia(p.query).matches;
      var value = 'no-preference';
      if (!supported) value = 'unsupported';
      else if (active) value = p.query.replace(/^.*:\s*/, '').replace(/\)$/, '');
      out.push({ key: p.key, label: p.label, query: p.query, supported: supported, active: active, value: value });
    }
    return out;
  }

  /* ---------- 2. 偏好面板 ----------
   * 🔴 這個函式**只寫文字與 data 屬性，不寫任何樣式**。
   *    圓點的顏色、邊框粗細全部來自 components.css 的 @media 規則 ——
   *    所以在 forced-colors 下它們會跟著系統色走。
   *    如果這裡用 el.style.background 設圓點顏色，那個圓點
   *    在高對比模式下會是唯一一個不變色的東西。
   */
  function renderPrefs(mount) {
    var el = typeof mount === 'string' ? document.querySelector(mount) : mount;
    if (!el) return null;
    var list = detect();
    var html = '<div class="cy-prefs" role="list">';
    for (var i = 0; i < list.length; i++) {
      var p = list[i];
      html += '<div class="cy-pref" role="listitem" data-pref="' + esc(p.key) + '"' +
              ' data-supported="' + (p.supported ? 'yes' : 'no') + '">' +
                '<span class="cy-pref__dot" aria-hidden="true"></span>' +
                '<span class="cy-pref__name">' + esc(p.label) + '</span>' +
                '<span class="cy-pref__value">' + (p.supported ? '' : '（此瀏覽器不支援）') + '</span>' +
              '</div>';
    }
    html += '</div>';
    el.innerHTML = html;

    /* 偏好會在使用者切換系統設定時即時改變 —— 要監聽，不是只讀一次。
       ⚠ 不重繪整個面板（那會讓焦點跑掉），只更新 data 屬性。 */
    for (var j = 0; j < PREFS.length; j++) {
      (function (p) {
        if (!querySupported(p.query)) return;
        var mq = global.matchMedia(p.query);
        var on = function () {
          var node = el.querySelector('[data-pref="' + p.key + '"]');
          if (node) node.setAttribute('data-active', mq.matches ? 'yes' : 'no');
        };
        if (mq.addEventListener) mq.addEventListener('change', on);
        else if (mq.addListener) mq.addListener(on);
        on();
      })(PREFS[j]);
    }
    return el;
  }

  /* ---------- 3. Alert 的 aria 角色 ----------
   * 語意等級決定螢幕閱讀器怎麼播報：
   *   error   → role="alert"（打斷當前朗讀）
   *   warning → role="status" + aria-live="polite"
   *   info/success → role="status"
   * 🔴 這不能寫在 CSS 裡，而且**不寫的話完全沒有訊號** ——
   *    視覺上的紅框對螢幕閱讀器使用者不存在。
   */
  function upgradeAlerts(root) {
    var scope = root || document;
    var nodes = scope.querySelectorAll('.cy-alert');
    for (var i = 0; i < nodes.length; i++) {
      var n = nodes[i];
      if (n.hasAttribute('role')) continue;       // 已由作者指定就不覆蓋
      if (n.classList.contains('cy-alert--error')) {
        n.setAttribute('role', 'alert');
      } else {
        n.setAttribute('role', 'status');
        n.setAttribute('aria-live', 'polite');
      }
    }
    return nodes.length;
  }

  /* ---------- 4. 紅線自檢 ----------
   * 🔴 檢查這個檔案有沒有在任何元素上留下行內顏色。
   *    失敗時 **throw**，不是 console.warn ——
   *    警告會被忽略，而這個錯誤的症狀（高對比下一塊區域不變色）
   *    在正常模式下完全看不出來。
   */
  var COLOR_PROPS = ['color', 'background', 'backgroundColor', 'borderColor',
                     'outlineColor', 'fill', 'stroke'];

  function assertNoInlineColor(root) {
    var scope = root || document;
    var offenders = [];
    var all = scope.querySelectorAll('[style]');
    for (var i = 0; i < all.length; i++) {
      var st = all[i].getAttribute('style') || '';
      for (var j = 0; j < COLOR_PROPS.length; j++) {
        var prop = COLOR_PROPS[j].replace(/[A-Z]/g, function (m) { return '-' + m.toLowerCase(); });
        if (new RegExp('(^|;)\\s*' + prop + '\\s*:', 'i').test(st)) {
          offenders.push({ el: all[i], prop: prop, style: st });
          break;
        }
      }
    }
    if (offenders.length) {
      throw new Error(
        'ContrastYield 紅線違反：' + offenders.length + ' 個元素帶有行內顏色。\n' +
        '行內顏色不會被 forced-colors 接管 —— 高對比模式下那些元素會變成\n' +
        '唯一不隨系統色變化的區域，而且不報錯。\n' +
        '第一個：<' + offenders[0].el.tagName.toLowerCase() + ' style="' + offenders[0].style + '">'
      );
    }
    return true;
  }

  global.ContrastYield = {
    detect: detect,
    renderPrefs: renderPrefs,
    upgradeAlerts: upgradeAlerts,
    assertNoInlineColor: assertNoInlineColor
  };
})(typeof window !== 'undefined' ? window : this);
