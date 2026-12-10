/* NHS Forced — 元件庫
 * 拆解自 nhsuk.github.io/nhsuk-frontend（擷取 2026-09-30）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「同一個形狀，換一支筆畫」。
 *    形狀的部分**全部由 CSS 負責** —— 所以這個檔案的職責被限制在
 *    兩件 CSS 表達不了的事：
 *
 *    1. 產生帶正確幾何的 DOM（::before/::after 需要 position: relative
 *       的宿主，而宿主要有正確的 class）。
 *    2. 把「當下哪些偏好生效」讀出來給人看 ——
 *       CSS 能換樣式，但沒辦法把「forced-colors 現在是 active」寫成文字。
 *
 * 🔴 紅線一：**任何函式都不得設定顏色。**
 *    顏色一律由 CSS 決定，因為只有 CSS 會被 forced-colors 接管。
 *    JS 設的行內顏色**不會**被系統色盤換掉 —— 高對比模式下會出現
 *    一塊完全不隨系統色變化的區域，而且不報錯。
 *    `assertNoInlineColor()` 在檔尾實際掃描 DOM 並 throw（不是 warn，
 *    警告會被忽略，而這個錯誤在正常模式下看不出來）。
 *
 * 🔴 紅線二：**不得用 JS 移除或改寫 ::before/::after 的宿主 class。**
 *    那兩個偽元素是厚度在高對比模式下的唯一載體。
 *    一般模式下拿掉它們**沒有任何視覺變化** ——
 *    這正是它最危險的地方（G-6 沉默失敗同型）。
 *    `assertPseudoHost()` 檢查這件事。
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function cls() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i]) out.push(arguments[i]);
    }
    return out.join(' ');
  }

  /* ---------- 1. 按鈕 ----------
   * 變體：primary（預設）／secondary／reverse／warning／login
   * 🔴 變體只決定顏色。在 forced-colors 下五種**長得一樣** ——
   *    那是對的：系統色盤沒有「綠色按鈕」這個概念。
   *    角色差異改由**文字內容**承擔（所以 text 不可以是「確定／取消」
   *    這種沒有資訊的詞，見 README 的「不要做什麼」）。
   */
  var BTN_VARIANTS = ['primary', 'secondary', 'reverse', 'warning', 'login'];

  function Button(o) {
    o = o || {};
    var variant = BTN_VARIANTS.indexOf(o.variant) >= 0 ? o.variant : 'primary';
    var text = o.text != null ? o.text : 'Save and continue';
    var tag = o.href ? 'a' : 'button';
    var c = cls(
      'nf-btn',
      variant !== 'primary' ? 'nf-btn--' + variant : '',
      o.small ? 'nf-btn--small' : '',
      o.className
    );
    var attrs = ' class="' + esc(c) + '" data-comp="button"';
    if (o.href) attrs += ' href="' + esc(o.href) + '" role="button"';
    else attrs += ' type="' + esc(o.type || 'button') + '"';
    if (o.disabled) attrs += ' disabled aria-disabled="true"';
    return '<' + tag + attrs + '>' + esc(text) + '</' + tag + '>';
  }

  /* ---------- 2. 卡片 ----------
   * 🔴 卡片的邊界在一般模式下由背景色落差畫出（淺灰頁 + 白卡），
   *    forced-colors 下兩者塌成同一個 Canvas ——
   *    所以 CSS 的 .nf-card 有一條 `border: 1px solid transparent`。
   *    這裡不加任何行內樣式，讓那條規則負責。
   */
  function Card(o) {
    o = o || {};
    var title = o.title != null ? o.title : 'Card title';
    var body = o.body != null ? o.body : 'Card body text.';
    var head = o.href
      ? '<a class="nf-link" href="' + esc(o.href) + '">' + esc(title) + '</a>'
      : esc(title);
    return '<div class="' + esc(cls('nf-card', o.className)) + '" data-comp="card">' +
      '<h3 class="nf-h3">' + head + '</h3>' +
      '<p class="nf-p">' + esc(body) + '</p>' +
      '</div>';
  }

  function Panel(o) {
    o = o || {};
    return '<div class="' + esc(cls('nf-panel', o.className)) + '" data-comp="panel">' +
      (o.title ? '<h3 class="nf-h3">' + esc(o.title) + '</h3>' : '') +
      '<p class="nf-p">' + esc(o.body != null ? o.body : 'Panel body.') + '</p>' +
      '</div>';
  }

  /* ---------- 3. 警示 ----------
   * 🔴 四種角色在一般模式下靠顏色區分，forced-colors 下顏色全部塌成
   *    CanvasText。所以 CSS 用**左邊框的線型**（solid / double /
   *    dashed / dotted）當第二通道 —— 線型不會被系統色盤接管。
   * ⚠ 這裡另外指派 role 與 aria-live：那是顏色與形狀都拿不走的通道。
   */
  var ALERT_ROLES = {
    info:    { style: 'solid',  role: 'status', live: 'polite',    label: '資訊' },
    success: { style: 'double', role: 'status', live: 'polite',    label: '成功' },
    warning: { style: 'dashed', role: 'alert',  live: 'assertive', label: '警告' },
    error:   { style: 'dotted', role: 'alert',  live: 'assertive', label: '錯誤' }
  };

  function Alert(o) {
    o = o || {};
    var kind = ALERT_ROLES[o.kind] ? o.kind : 'info';
    var meta = ALERT_ROLES[kind];
    var text = o.text != null ? o.text : 'Alert message.';
    return '<div class="' + esc(cls('nf-alert', 'nf-alert--' + kind, o.className)) + '"' +
      ' data-comp="alert" data-kind="' + esc(kind) + '"' +
      ' role="' + meta.role + '" aria-live="' + meta.live + '">' +
      '<strong>' + esc(meta.label) + '：</strong>' + esc(text) +
      '</div>';
  }

  /* ---------- 4. 連結與輸入框 ---------- */
  function Link(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    return '<a class="' + esc(cls('nf-link', o.className)) + '" data-comp="link"' +
      ' href="' + esc(o.href || '#') + '">' + esc(o.text != null ? o.text : 'Link text') + '</a>';
  }

  function Input(o) {
    o = o || {};
    var id = o.id || 'nf-input';
    return '<label class="nf-p" for="' + esc(id) + '">' +
      esc(o.label != null ? o.label : 'Label') + '</label>' +
      '<input class="' + esc(cls('nf-input', o.className)) + '" data-comp="input"' +
      ' id="' + esc(id) + '" type="' + esc(o.type || 'text') + '"' +
      ' placeholder="' + esc(o.placeholder || '') + '">';
  }

  /* ---------- 5. 偏好面板 ----------
   * 🔴 只寫文字與 data 屬性，不寫任何樣式。
   * ⚠ `matchMedia(q).matches === false` 有兩種意思：
   *      ① 使用者沒有那個偏好
   *      ② 瀏覽器不支援那個查詢
   *    兩者完全不同 —— 第二種情況下我們的 CSS 根本不會生效，
   *    但畫面看起來跟「使用者沒設定」一模一樣。
   *    用「q 與 not q 同時為 false 即不支援」這個不靠版本號的判準分開。
   */
  var PREFS = [
    { key: 'forced-colors',    query: '(forced-colors: active)',          label: '強制色彩' },
    { key: 'prefers-contrast', query: '(prefers-contrast: more)',         label: '對比偏好' },
    { key: 'reduced-motion',   query: '(prefers-reduced-motion: reduce)', label: '減少動態' },
    { key: 'color-scheme',     query: '(prefers-color-scheme: dark)',     label: '色彩方案' }
  ];

  function querySupported(query) {
    if (!global.matchMedia) return false;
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
      out.push({
        key: p.key, label: p.label, query: p.query,
        supported: supported, active: active,
        value: !supported ? 'unsupported' : (active ? 'active' : 'no-preference')
      });
    }
    return out;
  }

  function PrefPanel(o) {
    o = o || {};
    var rows = detect().map(function (p) {
      return '<li class="nf-p" data-pref="' + esc(p.key) + '"' +
        ' data-state="' + esc(p.value) + '">' +
        '<strong>' + esc(p.label) + '</strong>：' + esc(p.value) +
        ' <code>' + esc(p.query) + '</code></li>';
    }).join('');
    return '<div class="' + esc(cls('nf-panel', o.className)) + '" data-comp="pref-panel">' +
      '<h3 class="nf-h3">' + esc(o.title != null ? o.title : '目前生效的偏好') + '</h3>' +
      '<ul class="nf-stack">' + rows + '</ul>' +
      '</div>';
  }

  /* ---------- 6. 紅線檢查 ----------
   * 🔴 這兩個函式是給使用者在真瀏覽器裡跑的，不是測試用的裝飾。
   *    它們 throw 而不是 warn —— 警告會被忽略，
   *    而這兩個錯誤在正常模式下都**看不出來**。
   */
  var COLOR_PROPS = ['color', 'background', 'backgroundColor', 'borderColor',
                     'outlineColor', 'boxShadow', 'fill', 'stroke'];

  function assertNoInlineColor(root) {
    if (typeof document === 'undefined') return true;   /* 沙箱環境跳過 */
    var scope = root || document.body;
    if (!scope || !scope.querySelectorAll) return true;
    var all = [scope].concat(Array.prototype.slice.call(scope.querySelectorAll('*')));
    var bad = [];
    for (var i = 0; i < all.length; i++) {
      var st = all[i].style;
      if (!st) continue;
      for (var j = 0; j < COLOR_PROPS.length; j++) {
        if (st[COLOR_PROPS[j]]) {
          bad.push(all[i].tagName + '.' + (all[i].className || '') + ' → ' + COLOR_PROPS[j]);
          break;
        }
      }
    }
    if (bad.length) {
      throw new Error('行內顏色會繞過 forced-colors，共 ' + bad.length + ' 處：' + bad.slice(0, 5).join(' | '));
    }
    return true;
  }

  function assertPseudoHost(root) {
    if (typeof document === 'undefined') return true;
    var scope = root || document.body;
    if (!scope || !scope.querySelectorAll) return true;
    var btns = scope.querySelectorAll('[data-comp="button"], .nf-btn');
    var bad = [];
    for (var i = 0; i < btns.length; i++) {
      var cs = global.getComputedStyle ? global.getComputedStyle(btns[i]) : null;
      if (!cs) continue;
      /* position 必須是 relative/absolute，否則 ::before 的 inset 會跑到頁面上 */
      if (cs.position === 'static') bad.push('position:static');
      /* 透明邊框是高對比模式下唯一可上色的載體，寬度為 0 等於沒有 */
      if (parseFloat(cs.borderTopWidth) === 0) bad.push('border-width:0');
    }
    if (bad.length) {
      throw new Error('按鈕失去高對比模式的厚度載體（' + bad.join(', ') +
        '）—— 一般模式下看不出來，但 forced-colors 下厚度會整個消失');
    }
    return true;
  }

  var API = {
    components: ['Button', 'Card', 'Panel', 'Alert', 'Link', 'Input', 'PrefPanel'],
    Button: Button, Card: Card, Panel: Panel, Alert: Alert,
    Link: Link, Input: Input, PrefPanel: PrefPanel,
    detect: detect,
    assertNoInlineColor: assertNoInlineColor,
    assertPseudoHost: assertPseudoHost
  };

  global.NHSForced = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
