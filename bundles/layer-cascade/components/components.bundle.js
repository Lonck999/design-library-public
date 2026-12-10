/**
 * Layer Cascade Design System — Components Bundle
 *
 * 具名層決定覆蓋權的設計語言：誰蓋掉誰由「在第幾層」決定，
 * 不由「選擇器寫得多精確」決定。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.LayerCascade
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = LayerCascade.Button({ text: '開始', variant: 'primary' });
 *
 * 🔴 設計約定一：**元件只產出 class，不產出 style 屬性。**
 *   因為行內樣式會跳過整個層系統（它比任何層都強），
 *   一旦用了，這份系統最核心的性質就沒了。
 *   要改外觀請覆蓋 CSS 變數或新增一層，不要靠行內樣式。
 *
 * 🔴 設計約定二：**變體只切換 class，不拼接樣式字串。**
 *   `.lc-btn-primary` 在 CSS 裡只設兩個變數
 *   （--lc-btn-bg / --lc-btn-fg），其餘由 color-mix 推導，
 *   所以 JS 這邊完全不需要知道任何顏色值。
 *
 * 元件：Button, Link, Badge, Card, CardBody, Alert, Input, Textarea,
 *       Select, Label, Field, Checkbox, Radio, Table, Progress,
 *       Skeleton, Dropdown, Toast, ThemeController, Container,
 *       Stack, Cluster, Grid, Split, Section, Divider
 *
 * ⚠ 拆解自 daisyui.com，2026-09-18
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 把可能是字串／陣列／物件的輸入正規化成 HTML 字串 */
  function html(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(html).join('');
    return String(v);
  }

  /** 從參數取值：允許直接傳字串或陣列當主要內容 */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string') { var r = {}; r[key] = o; return r; }
    if (Array.isArray(o)) { var a = {}; a[key] = o; return a; }
    return o;
  }

  function attr(name, value) {
    return value == null || value === '' ? '' : ' ' + name + '="' + esc(value) + '"';
  }

  /** 組 class 字串：過濾掉 falsy，避免出現 "lc-btn  undefined" */
  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (a) out.push(a);
    }
    return out.join(' ');
  }

  /* 允許的語意角色 —— 白名單避免把任意字串拼進 class */
  var ROLES = ['primary', 'secondary', 'accent', 'neutral',
    'info', 'success', 'warning', 'error'];

  function roleClass(prefix, variant) {
    if (!variant) return '';
    return ROLES.indexOf(String(variant)) === -1 ? '' : prefix + '-' + variant;
  }

  /* ============================================================
     按鈕
     變體只影響兩個 CSS 變數，size / shape 各自獨立，
     所以它們可以自由組合而不會互相打架。
     ============================================================ */
  function Button(o) {
    o = opts(o, 'text');
    var cls = cx(
      'lc-btn',
      roleClass('lc-btn', o.variant),
      o.size === 'sm' ? 'lc-btn-sm' : (o.size === 'lg' ? 'lc-btn-lg' : ''),
      o.outline ? 'lc-btn-outline' : '',
      o.ghost ? 'lc-btn-ghost' : '',
      o.pill ? 'lc-btn-pill' : '',
      o.wide ? 'lc-btn-wide' : '',
      o.class
    );
    var content = html(o.children) || esc(o.text || '');
    if (o.href) {
      return '<a class="' + cls + '"' + attr('href', o.href) +
        (o.disabled ? ' aria-disabled="true"' : '') + '>' + content + '</a>';
    }
    return '<button class="' + cls + '"' +
      attr('type', o.type || 'button') +
      (o.disabled ? ' disabled' : '') + '>' + content + '</button>';
  }

  function Link(o) {
    o = opts(o, 'text');
    return '<a class="' + cx('lc-link', o.class) + '"' +
      attr('href', o.href || '#') + '>' +
      (html(o.children) || esc(o.text || '')) + '</a>';
  }

  function Badge(o) {
    o = opts(o, 'text');
    return '<span class="' + cx('lc-badge', roleClass('lc-badge', o.variant), o.class) + '">' +
      (html(o.children) || esc(o.text || '')) + '</span>';
  }

  /* ============================================================
     卡片
     ============================================================ */
  function CardBody(o) {
    o = opts(o, 'children');
    var parts = '';
    if (o.title) parts += '<h3 class="lc-card-title">' + esc(o.title) + '</h3>';
    parts += html(o.children);
    return '<div class="' + cx('lc-card-body', o.class) + '">' + parts + '</div>';
  }

  function Card(o) {
    o = opts(o, 'children');
    var cls = cx('lc-card',
      o.bare ? 'lc-card-bare' : '',
      o.raised ? 'lc-card-raised' : '',
      o.class);
    var inner = o.body === false
      ? html(o.children)
      : CardBody({ title: o.title, children: o.children });
    return '<div class="' + cls + '"' +
      attr('data-depth', o.depth) + '>' + inner + '</div>';
  }

  function Alert(o) {
    o = opts(o, 'text');
    return '<div class="' + cx('lc-alert', roleClass('lc-alert', o.variant), o.class) +
      '" role="alert"><span>' +
      (html(o.children) || esc(o.text || '')) + '</span></div>';
  }

  /* ============================================================
     表單
     ============================================================ */
  function Label(o) {
    o = opts(o, 'text');
    return '<label class="' + cx('lc-label', o.class) + '"' +
      attr('for', o.for) + '>' + esc(o.text || '') + '</label>';
  }

  function Input(o) {
    o = opts(o, 'placeholder');
    return '<input class="' + cx('lc-input', o.class) + '"' +
      attr('type', o.type || 'text') +
      attr('id', o.id) + attr('name', o.name) +
      attr('placeholder', o.placeholder) + attr('value', o.value) +
      (o.disabled ? ' disabled' : '') + (o.required ? ' required' : '') + '>';
  }

  function Textarea(o) {
    o = opts(o, 'placeholder');
    return '<textarea class="' + cx('lc-textarea', o.class) + '"' +
      attr('id', o.id) + attr('name', o.name) +
      attr('placeholder', o.placeholder) +
      (o.disabled ? ' disabled' : '') + '>' + esc(o.value || '') + '</textarea>';
  }

  function Select(o) {
    o = opts(o, 'items');
    var items = o.items || [];
    var body = items.map(function (it) {
      var v = (it && typeof it === 'object') ? it.value : it;
      var t = (it && typeof it === 'object') ? (it.text || it.value) : it;
      return '<option' + attr('value', v) + '>' + esc(t) + '</option>';
    }).join('');
    return '<select class="' + cx('lc-select', o.class) + '"' +
      attr('id', o.id) + attr('name', o.name) +
      (o.disabled ? ' disabled' : '') + '>' + body + '</select>';
  }

  function Checkbox(o) {
    o = opts(o, 'label');
    var input = '<input class="lc-checkbox" type="checkbox"' +
      attr('id', o.id) + attr('name', o.name) +
      (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '>';
    if (!o.label) return input;
    return '<label class="lc-cluster">' + input + ' ' + esc(o.label) + '</label>';
  }

  function Radio(o) {
    o = opts(o, 'label');
    var input = '<input class="lc-radio" type="radio"' +
      attr('id', o.id) + attr('name', o.name) + attr('value', o.value) +
      (o.checked ? ' checked' : '') + (o.disabled ? ' disabled' : '') + '>';
    if (!o.label) return input;
    return '<label class="lc-cluster">' + input + ' ' + esc(o.label) + '</label>';
  }

  /** 標籤 + 控制項的組合 */
  function Field(o) {
    o = opts(o, 'label');
    var id = o.id || ('lc-f-' + Math.random().toString(36).slice(2, 8));
    var control = o.control || Input({ id: id, placeholder: o.placeholder,
      type: o.type, name: o.name, value: o.value, disabled: o.disabled });
    return '<div class="' + cx(o.class) + '">' +
      Label({ text: o.label, for: id }) + control + '</div>';
  }

  /* ============================================================
     表格
     ============================================================ */
  function Table(o) {
    o = opts(o, 'rows');
    var head = '';
    if (o.head && o.head.length) {
      head = '<thead><tr>' + o.head.map(function (h) {
        return '<th>' + esc(h) + '</th>';
      }).join('') + '</tr></thead>';
    }
    var rows = (o.rows || []).map(function (r) {
      var cells = Array.isArray(r) ? r : [r];
      return '<tr>' + cells.map(function (c) {
        return '<td>' + html(c) + '</td>';
      }).join('') + '</tr>';
    }).join('');
    return '<table class="' + cx('lc-table', o.class) + '">' +
      head + '<tbody>' + rows + '</tbody></table>';
  }

  /* ============================================================
     動態元件
     這些的動畫全部是時間驅動（duration + easing），
     這份系統的識別度在層序不在動態。
     ============================================================ */
  function Progress(o) {
    o = opts(o, 'value');
    /* value 為 null/undefined 時不輸出 value 屬性 → indeterminate */
    var hasValue = o.value != null && o.value !== '';
    return '<progress class="' + cx('lc-progress', o.class) + '"' +
      (hasValue ? attr('value', o.value) : '') +
      attr('max', o.max == null ? 100 : o.max) + '></progress>';
  }

  function Skeleton(o) {
    o = opts(o, 'class');
    return '<div class="' + cx('lc-skeleton', o.class) + '" aria-hidden="true"></div>';
  }

  function Dropdown(o) {
    o = opts(o, 'children');
    var id = o.id || ('lc-dd-' + Math.random().toString(36).slice(2, 8));
    var trigger = Button({
      text: o.trigger || 'Open', variant: o.variant,
      class: o.triggerClass,
    }).replace('<button ', '<button popovertarget="' + esc(id) + '" ');
    return trigger +
      '<div class="' + cx('lc-dropdown', o.class) + '" popover' +
      attr('id', id) + '>' + html(o.children) + '</div>';
  }

  function Toast(o) {
    o = opts(o, 'children');
    return '<div class="' + cx('lc-toast', o.class) + '" role="status" aria-live="polite">' +
      html(o.children) + '</div>';
  }

  /**
   * 主題切換器（JS-free）
   * 🔴 它靠 CSS 的 :has() 讓根元素回頭看這個 input 有沒有被勾選，
   * 所以這個元件產出的 HTML 不需要任何事件處理器。
   */
  function ThemeController(o) {
    o = opts(o, 'value');
    return '<input type="checkbox" class="' + cx('lc-theme-controller', o.class) + '"' +
      attr('value', o.value || 'dark') +
      attr('aria-label', o.label || '切換深色主題') +
      (o.checked ? ' checked' : '') + '>';
  }

  /* ============================================================
     版面
     ============================================================ */
  function wrap(cls) {
    return function (o) {
      o = opts(o, 'children');
      return '<div class="' + cx(cls, o.class) + '"' +
        attr('data-depth', o.depth) + '>' + html(o.children) + '</div>';
    };
  }

  var Container = wrap('lc-container');
  var Stack = wrap('lc-stack');
  var Cluster = wrap('lc-cluster');
  var Grid = wrap('lc-grid');
  var Split = wrap('lc-split');

  function Section(o) {
    o = opts(o, 'children');
    return '<section class="' + cx('lc-section', o.class) + '">' +
      html(o.children) + '</section>';
  }

  function Divider(o) {
    o = opts(o, 'class');
    return '<hr class="' + cx('lc-divider', o.class) + '">';
  }

  global.LayerCascade = {
    Button: Button, Link: Link, Badge: Badge,
    Card: Card, CardBody: CardBody, Alert: Alert,
    Label: Label, Input: Input, Textarea: Textarea, Select: Select,
    Checkbox: Checkbox, Radio: Radio, Field: Field,
    Table: Table,
    Progress: Progress, Skeleton: Skeleton,
    Dropdown: Dropdown, Toast: Toast, ThemeController: ThemeController,
    Container: Container, Stack: Stack, Cluster: Cluster,
    Grid: Grid, Split: Split, Section: Section, Divider: Divider,
    /** 白名單，供外部檢查用 */
    roles: ROLES.slice(),
  };
})(typeof window !== 'undefined' ? window : globalThis);
