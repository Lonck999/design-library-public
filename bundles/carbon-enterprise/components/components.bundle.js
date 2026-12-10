/**
 * Carbon Enterprise Design System — Components Bundle
 *
 * 企業中性：純白畫布、全 0px 直角、單一電光藍，
 * 層次靠 1px 髮絲線與底色分階，完全不用陰影。
 *
 * 零相依，純 vanilla JS。掛在全域命名空間 window.CarbonEnterprise
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = CarbonEnterprise.Button({ label: 'Get started', variant: 'primary' });
 *   el.appendChild(CarbonEnterprise.create.Card({ title: '...' }));
 *
 * ⚠ 所有字串拼接一律走 esc()，它會把 null/undefined 轉成空字串。
 *   直接 '' + o.foo 在缺欄位時會印出 undefined —— check-bundles.mjs 專抓這個。
 */
(function (global) {
  'use strict';

  /* ---------- 工具 ---------- */
  function esc(s) {
    if (s == null) return '';
    if (typeof s === 'object') return '';   /* ⚠ 擋 [object Object] */
    return String(s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }
  function attrs(o) {
    if (!o || typeof o !== 'object') return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false && typeof o[k] !== 'object'; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  function opts(o) {
    /* 元件可能收到字串或陣列（check-bundles 會三種型別都試），
       統一正規化成物件，缺的欄位就是 undefined，由 esc() 吃掉。 */
    if (o == null) return {};
    if (typeof o === 'string') return { label: o, text: o, content: o, title: o };
    if (Array.isArray(o)) return { items: o, links: o };
    return o;
  }
  function pick(o) {
    /* 依序取第一個有值的欄位 */
    for (var i = 1; i < arguments.length; i++) {
      if (o[arguments[i]] != null && typeof o[arguments[i]] !== 'object') return o[arguments[i]];
    }
    return '';
  }
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }

  /* ==========================================================
     Button

     ⚠ 預設 variant 是 tertiary（透明底藍框）而不是 primary。
       Carbon 的主要按鈕在一個畫面上通常只有一顆 —— 讓
       Button() 不帶參數就吐出 primary 會鼓勵誤用。
     ========================================================== */
  var BTN_VARIANTS = {
    primary:   'ce-btn--primary',
    secondary: 'ce-btn--secondary',
    tertiary:  'ce-btn--tertiary',
    ghost:     'ce-btn--ghost',
    danger:    'ce-btn--danger'
  };
  var BTN_SIZES = { sm: 'ce-btn--sm', md: 'ce-btn--md', lg: '', xl: 'ce-btn--xl' };

  function Button(raw) {
    var o = opts(raw);
    var variant = BTN_VARIANTS[o.variant] || BTN_VARIANTS.tertiary;
    var size = BTN_SIZES[o.size] || '';
    var compact = o.compact ? 'ce-btn--compact' : '';
    var tag = o.href ? 'a' : 'button';
    var label = esc(pick(o, 'label', 'text', 'title'));
    var icon = o.icon ? '<span class="ce-btn__icon" aria-hidden="true">' + esc(o.icon) + '</span>' : '';

    return '<' + tag +
      ' class="' + cls('ce-btn', variant, size, compact, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' + label + icon +
      '</' + tag + '>';
  }

  /* ---------- ButtonSet：相鄰按鈕之間自動長出髮絲分隔線 ---------- */
  function ButtonSet(raw) {
    var o = opts(raw);
    var list = Array.isArray(o.items) ? o.items : (Array.isArray(o.buttons) ? o.buttons : []);
    var inner = list.map(function (b) {
      return Button(typeof b === 'string' ? { label: b } : b);
    }).join('');
    return '<div class="' + cls('ce-btn-set', o.className) + '">' + inner + '</div>';
  }

  /* ==========================================================
     Card / Panel / Tile —— 三個層級
     ========================================================== */
  function Card(raw) {
    var o = opts(raw);
    var title = pick(o, 'title', 'label');
    var body = pick(o, 'body', 'text', 'dek');
    return '<article class="' + cls('ce-card', o.className) + '"' + attrs(o.attrs) + '>' +
      (title ? '<h3 class="ce-card__title">' + esc(title) + '</h3>' : '') +
      (body ? '<p class="ce-card__body">' + esc(body) + '</p>' : '') +
      (o.raw && typeof o.raw === 'string' ? o.raw : '') +
      '</article>';
  }

  function Panel(raw) {
    var o = opts(raw);
    var content = (o.raw && typeof o.raw === 'string') ? o.raw : esc(pick(o, 'content', 'text', 'body'));
    return '<div class="' + cls('ce-panel', o.className) + '"' + attrs(o.attrs) + '>' +
      content + '</div>';
  }

  function Tile(raw) {
    var o = opts(raw);
    var tag = o.href ? 'a' : 'div';
    var title = pick(o, 'title', 'label');
    var body = pick(o, 'body', 'text', 'dek');
    return '<' + tag + ' class="' + cls('ce-tile', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      (title ? '<h3 class="ce-tile__title">' + esc(title) + '</h3>' : '') +
      (body ? '<p class="ce-tile__body">' + esc(body) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ==========================================================
     Input / Field
     ========================================================== */
  var idSeq = 0;
  function nextId(prefix) { idSeq += 1; return (prefix || 'ce') + '-' + idSeq; }

  function Input(raw) {
    var o = opts(raw);
    var multiline = !!o.multiline;
    var tag = multiline ? 'textarea' : 'input';
    var invalid = o.invalid ? 'ce-input--invalid' : '';
    var common = ' class="' + cls('ce-input', invalid, o.className) + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') +
      (o.invalid ? ' aria-invalid="true"' : '') +
      attrs(o.attrs);

    if (multiline) {
      return '<textarea' + common + ' rows="' + esc(o.rows || 4) + '">' +
        esc(pick(o, 'value', 'text')) + '</textarea>';
    }
    return '<input type="' + esc(o.type || 'text') + '"' + common +
      (o.value != null && typeof o.value !== 'object' ? ' value="' + esc(o.value) + '"' : '') + '>';
  }

  function Field(raw) {
    var o = opts(raw);
    var id = o.id || nextId('field');
    var label = pick(o, 'label', 'title', 'text');
    var help = pick(o, 'help', 'meta', 'caption');
    var error = pick(o, 'error');
    var inputOpts = {};
    for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) inputOpts[k] = o[k];
    inputOpts.id = id;
    inputOpts.className = null;
    inputOpts.invalid = !!error || !!o.invalid;

    return '<div class="' + cls('ce-field', o.className) + '">' +
      (label ? '<label class="ce-field__label" for="' + esc(id) + '">' + esc(label) + '</label>' : '') +
      Input(inputOpts) +
      (error ? '<span class="ce-field__error">' + esc(error) + '</span>' :
        (help ? '<span class="ce-field__help">' + esc(help) + '</span>' : '')) +
      '</div>';
  }

  /* ==========================================================
     Tag
     ========================================================== */
  var TAG_VARIANTS = { gray: 'ce-tag--gray', green: 'ce-tag--green', red: 'ce-tag--red', yellow: 'ce-tag--yellow' };
  function Tag(raw) {
    var o = opts(raw);
    var v = TAG_VARIANTS[o.variant] || '';
    return '<span class="' + cls('ce-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(pick(o, 'label', 'text', 'title')) + '</span>';
  }

  /* ==========================================================
     Header / Nav
     ========================================================== */
  function Nav(raw) {
    var o = opts(raw);
    var list = Array.isArray(o.links) ? o.links : (Array.isArray(o.items) ? o.items : []);
    var inner = list.map(function (l) {
      var item = (typeof l === 'string') ? { text: l, href: '#' } : (l || {});
      var current = item.current ? ' aria-current="page"' : '';
      return '<a href="' + esc(item.href || '#') + '"' + current + '>' +
        esc(pick(item, 'text', 'label', 'title')) + '</a>';
    }).join('');
    return '<nav class="' + cls('ce-nav', o.className) + '"' +
      ' aria-label="' + esc(o.ariaLabel || 'Main') + '">' + inner + '</nav>';
  }

  function Header(raw) {
    var o = opts(raw);
    var brand = pick(o, 'brand', 'title', 'text');
    var cta = (o.action && typeof o.action === 'object')
      ? Button({ label: pick(o.action, 'text', 'label'), href: o.action.href, variant: 'primary', size: 'md' })
      : '';
    return '<header class="' + cls('ce-header', o.className) + '">' +
      (brand ? '<a class="ce-header__brand" href="' + esc(o.href || '#') + '">' + esc(brand) + '</a>' : '') +
      Nav(o) +
      (cta ? '<div style="margin-inline-start:auto">' + cta + '</div>' : '') +
      '</header>';
  }

  /* ==========================================================
     Breadcrumb
     ========================================================== */
  function Breadcrumb(raw) {
    var o = opts(raw);
    var list = Array.isArray(o.items) ? o.items : (Array.isArray(o.links) ? o.links : []);
    var inner = list.map(function (c, i) {
      var item = (typeof c === 'string') ? { text: c } : (c || {});
      var last = i === list.length - 1;
      var label = esc(pick(item, 'text', 'label', 'title'));
      return '<li>' + (last || !item.href
        ? '<span aria-current="page">' + label + '</span>'
        : '<a href="' + esc(item.href) + '">' + label + '</a>') + '</li>';
    }).join('');
    return '<ol class="' + cls('ce-crumbs', o.className) + '" aria-label="Breadcrumb">' + inner + '</ol>';
  }

  /* ==========================================================
     DataTable —— 企業中性風格的主場
     ========================================================== */
  function DataTable(raw) {
    var o = opts(raw);
    var cols = Array.isArray(o.columns) ? o.columns : [];
    var rows = Array.isArray(o.rows) ? o.rows : [];
    if (!cols.length && rows.length && Array.isArray(rows[0])) {
      cols = rows[0].map(function (_, i) { return 'Column ' + (i + 1); });
    }
    var head = cols.length
      ? '<thead><tr>' + cols.map(function (c) {
          return '<th>' + esc(typeof c === 'string' ? c : pick(c || {}, 'text', 'label', 'title')) + '</th>';
        }).join('') + '</tr></thead>'
      : '';
    var body = '<tbody>' + rows.map(function (r) {
      var cells = Array.isArray(r) ? r : [r];
      return '<tr>' + cells.map(function (c) {
        return '<td>' + (typeof c === 'string' && /^</.test(c) ? c : esc(c)) + '</td>';
      }).join('') + '</tr>';
    }).join('') + '</tbody>';
    return '<table class="' + cls('ce-table', o.className) + '">' + head + body + '</table>';
  }

  /* ==========================================================
     Notification
     ========================================================== */
  var NOTE_VARIANTS = {
    success: 'ce-notification--success',
    warning: 'ce-notification--warning',
    error:   'ce-notification--error',
    info:    ''
  };
  function Notification(raw) {
    var o = opts(raw);
    var v = NOTE_VARIANTS[o.variant] || '';
    var title = pick(o, 'title', 'label');
    var body = pick(o, 'body', 'text', 'dek', 'content');
    return '<div class="' + cls('ce-notification', v, o.className) + '" role="status">' +
      '<div>' +
        (title ? '<p class="ce-notification__title">' + esc(title) + '</p>' : '') +
        (body ? '<p class="ce-notification__body">' + esc(body) + '</p>' : '') +
      '</div></div>';
  }

  /* ==========================================================
     Swatch —— UI Kit 用
     ========================================================== */
  function Swatch(raw) {
    var o = opts(raw);
    var hex = pick(o, 'hex', 'value', 'color');
    var name = pick(o, 'name', 'label', 'title', 'text');
    return '<div class="' + cls('ce-swatch', o.className) + '">' +
      '<div class="ce-swatch__chip" style="background:' + esc(hex || 'transparent') + '"></div>' +
      '<div class="ce-swatch__meta">' +
        '<span class="ce-swatch__name">' + esc(name) + '</span>' +
        '<span class="ce-swatch__hex">' + esc(hex) + '</span>' +
      '</div></div>';
  }

  /* ==========================================================
     Skeleton
     ========================================================== */
  function Skeleton(raw) {
    var o = opts(raw);
    var w = pick(o, 'width') || '100%';
    var h = pick(o, 'height') || '1rem';
    return '<div class="' + cls('ce-skeleton', o.className) + '"' +
      ' style="width:' + esc(w) + ';height:' + esc(h) + '" aria-hidden="true"></div>';
  }

  /* ==========================================================
     主題

     ⚠ 沒存過偏好時什麼都不寫，交給 media query
       （KNOWN-ISSUES #11：無條件寫 data-theme 會鎖死系統偏好）。
     ========================================================== */
  var theme = {
    KEY: 'ce-theme',
    current: function () {
      if (typeof document === 'undefined') return 'light';
      var attr = document.documentElement.getAttribute('data-theme');
      if (attr === 'light' || attr === 'dark') return attr;
      return (typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    },
    set: function (mode) {
      if (typeof document === 'undefined') return mode;
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return theme.set(theme.current() === 'dark' ? 'light' : 'dark');
    },
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return theme.set(s);
      return null;   /* ⚠ 沒存過就不寫，讓 media query 生效 */
    },
    reset: function () {
      if (typeof document === 'undefined') return;
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
    }
  };

  /* ==========================================================
     動效啟用

     ⚠ 預設不掛動畫（KNOWN-ISSUES #5：backwards + paused 會讓
       元素永久停在 opacity 0）。這裡確認環境後才加 class，
       另加 3 秒保險，即使 IntersectionObserver 沒觸發也會顯示。
     ========================================================== */
  function initMotion() {
    if (typeof document === 'undefined') return;
    if (typeof window !== 'undefined' && window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    document.documentElement.classList.add('ce-motion-ready');
    var targets = document.querySelectorAll('.ce-rise, .ce-stagger');
    var start = function (el) { el.classList.add('is-started'); };

    if (typeof IntersectionObserver === 'function') {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) { start(e.target); io.unobserve(e.target); }
        });
      }, { rootMargin: '0px 0px -10% 0px' });
      Array.prototype.forEach.call(targets, function (el) { io.observe(el); });
    } else {
      Array.prototype.forEach.call(targets, start);
    }

    /* 保險：3 秒後不管有沒有進視窗都放行 */
    setTimeout(function () { Array.prototype.forEach.call(targets, start); }, 3000);
  }

  /* ==========================================================
     API
     ========================================================== */
  var NAMES = ['Button', 'ButtonSet', 'Card', 'Panel', 'Tile', 'Input', 'Field',
               'Tag', 'Nav', 'Header', 'Breadcrumb', 'DataTable', 'Notification',
               'Swatch', 'Skeleton'];

  var API = {
    version: '1.0.0',
    components: NAMES,
    theme: theme,
    initMotion: initMotion,
    Button: Button, ButtonSet: ButtonSet, Card: Card, Panel: Panel, Tile: Tile,
    Input: Input, Field: Field, Tag: Tag, Nav: Nav, Header: Header,
    Breadcrumb: Breadcrumb, DataTable: DataTable, Notification: Notification,
    Swatch: Swatch, Skeleton: Skeleton,
    create: {}
  };

  NAMES.forEach(function (n) {
    API.create[n] = function (o) { return toNode(API[n](o)); };
  });

  global.CarbonEnterprise = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
