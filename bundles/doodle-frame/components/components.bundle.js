/**
 * Doodle Frame Design System — Components Bundle
 *
 * 手繪／紙本風的設計語言：2px 墨色框、四角各異的橢圓歪邊、
 * hover 時紙被按進桌面（位移 2px、陰影收緊變濃）。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.DoodleFrame
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = DoodleFrame.Button({ label: 'Get PaperCSS' });
 *
 * 元件：Button, Card, Paper, Field, Check, Badge, Alert, Nav,
 *       Collapsible, Table, Quote, Row
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  var uid = REDACTED;
  function nextId(p) { return (p || 'df') + '-' + (++uid); }

  /* 實測原站提供的語意變體。
     🔴 全部是「-light 底 + -text 字 + 主階框」三件套，
        沒有任何一個是飽和底配白字（見 components.css 的說明）。 */
  var TONES = ['primary', 'secondary', 'success', 'warning', 'danger', 'muted'];
  function toneClass(prefix, t) {
    return TONES.indexOf(t) >= 0 ? prefix + '--' + t : '';
  }

  /* 歪邊 1~6。不給就用 CSS 預設（wobble-1）。
     🔴 一組同類元件建議改用容器 .df-hand-drawn 自動輪替，
        而不是手動一個一個指定 —— 手動很容易全部指到同一組，
        那就退回「圓角比較怪的一般 UI」。 */
  function wobbleClass(n) {
    return (n >= 1 && n <= 6) ? 'df-wobble-' + n : '';
  }

  /* ---------- Button ----------
     實測自原站 .paper-btn：
       border 2px solid #41403E、border-radius 255px 15px 225px /
       15px 225px 15px 255px、padding 1rem、font-size 1rem、
       box-shadow rgba(0,0,0,.2) 15px 28px 25px -18px

     🔴 hover 是「下沉」不是「彈起」：translate3d(0, 2px, 0)
        同時陰影從 15px/28px/25px/-18px 收成 2px/8px/8px/-5px。
        位移方向與陰影收縮必須同時發生，只做其中一個會很怪。 */
  function Button(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    return '<' + tag +
      attrs({
        class: cls('df-btn', toneClass('df-btn', o.tone),
                   o.size === 'lg' ? 'df-btn--lg' : (o.size === 'sm' ? 'df-btn--sm' : ''),
                   o.block && 'df-btn--block', wobbleClass(o.wobble), o.class),
        href: o.href || null,
        type: o.href ? null : (o.type || 'button'),
        'data-comp': 'button',
        disabled: !o.href && o.disabled ? 'disabled' : null,
        'aria-disabled': o.href && o.disabled ? 'true' : null
      }) + '>' + esc(o.label || '') + '</' + tag + '>';
  }

  /* ---------- Card ----------
     ⚠ 原站首頁沒有渲染出任何 .card（capture 抓到 0 個卡片樣本），
       本元件依 styles.css 的 .card 規則還原，不是憑空設計。 */
  function Card(o) {
    o = o || {};
    var parts = '';
    if (o.header) parts += '<div class="df-card__header">' + esc(o.header) + '</div>';
    parts += '<div class="df-card__body">' +
      (o.title    ? '<h3 class="df-card__title">' + esc(o.title) + '</h3>' : '') +
      (o.subtitle ? '<p class="df-card__subtitle">' + esc(o.subtitle) + '</p>' : '') +
      (o.text     ? '<p class="df-card__text">' + esc(o.text) + '</p>' : '') +
      (o.html || '') +
      (o.action   ? Button({ label: o.action.text, href: o.action.href, tone: o.action.tone }) : '') +
      '</div>';
    if (o.footer) parts += '<div class="df-card__footer">' + esc(o.footer) + '</div>';

    return '<article' + attrs({
      class: cls('df-card', wobbleClass(o.wobble), o.class),
      'data-comp': 'card'
    }) + '>' + parts + '</article>';
  }

  /* ---------- Paper ----------
     🔴 直角、1px 淡框、大範圍柔影 —— 刻意不套歪邊。
        紙的邊是裁出來的直邊；歪的是畫在紙上的東西。 */
  function Paper(o) {
    o = o || {};
    return '<div' + attrs({ class: cls('df-paper', o.class) }) + '>' +
      (o.title ? '<h3>' + esc(o.title) + '</h3>' : '') +
      (o.text ? '<p>' + esc(o.text) + '</p>' : '') +
      (o.html || '') + '</div>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('df-field');
    var tag = o.type === 'textarea' ? 'textarea' : (o.type === 'select' ? 'select' : 'input');
    var control;
    if (tag === 'textarea') {
      control = '<textarea' + attrs({
        class: cls('df-textarea', wobbleClass(o.wobble)), id: id,
        placeholder: o.placeholder || null, rows: o.rows || 4,
        disabled: o.disabled ? 'disabled' : null, 'data-comp': 'input'
      }) + '>' + esc(o.value || '') + '</textarea>';
    } else if (tag === 'select') {
      var opts = (o.options || []).map(function (op) {
        var v = typeof op === 'string' ? op : op.value;
        var t = typeof op === 'string' ? op : op.text;
        return '<option value="' + esc(v) + '">' + esc(t) + '</option>';
      }).join('');
      control = '<select' + attrs({
        class: cls('df-select', wobbleClass(o.wobble)), id: id,
        disabled: o.disabled ? 'disabled' : null, 'data-comp': 'input'
      }) + '>' + opts + '</select>';
    } else {
      control = '<input' + attrs({
        class: cls('df-input', wobbleClass(o.wobble)), id: id,
        type: o.type || 'text', placeholder: o.placeholder || null,
        value: o.value || null, disabled: o.disabled ? 'disabled' : null,
        'data-comp': 'input'
      }) + '>';
    }
    return '<div' + attrs({ class: cls('df-field', o.class) }) + '>' +
      (o.label ? '<label class="df-field__label" for="' + esc(id) + '">' + esc(o.label) + '</label>' : '') +
      control + '</div>';
  }

  /* ---------- Check ----------
     🔴 用 --df-wobble-sm，不是一般的 wobble。
        255px 的半徑套在 1rem 方塊上會被縮放成接近正圓，
        四角差異被抹平 = 歪邊消失。 */
  function Check(o) {
    o = o || {};
    var isRadio = o.type === 'radio';
    return '<label' + attrs({ class: cls('df-check', isRadio && 'df-check--radio', o.class) }) + '>' +
      '<input' + attrs({
        type: isRadio ? 'radio' : 'checkbox',
        name: o.name || null,
        checked: o.checked ? 'checked' : null,
        disabled: o.disabled ? 'disabled' : null
      }) + '>' +
      '<span>' + esc(o.label || '') + '</span></label>';
  }

  /* ---------- Badge ---------- */
  function Badge(o) {
    o = o || {};
    return '<span' + attrs({
      class: cls('df-badge', toneClass('df-badge', o.tone), o.class),
      'data-comp': 'badge'
    }) + '>' + esc(o.label || '') + '</span>';
  }

  /* ---------- Alert ---------- */
  function Alert(o) {
    o = o || {};
    var close = o.dismissible
      ? '<button type="button" class="df-alert__close" aria-label="關閉">&times;</button>' : '';
    return '<div' + attrs({
      class: cls('df-alert', toneClass('df-alert', o.tone),
                 o.dismissible && 'df-alert--dismissible', o.class),
      role: 'status',
      'data-comp': 'alert'
    }) + '><div>' + esc(o.text || '') + '</div>' + close + '</div>';
  }

  /* ---------- Nav ---------- */
  function Nav(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a' + attrs({
        class: 'df-nav__link', href: l.href || '#',
        'aria-current': l.current ? 'page' : null
      }) + '>' + esc(l.text) + '</a>';
    }).join('');
    return '<nav' + attrs({ class: cls('df-nav', o.class) }) + '>' +
      (o.brand ? '<a class="df-nav__brand" href="' + esc(o.brandHref || '#') + '">' + esc(o.brand) + '</a>' : '') +
      '<div class="df-nav__links">' + links + '</div></nav>';
  }

  /* ---------- Collapsible ----------
     純 CSS（checkbox + ~ 選擇器），不需要 JS 就能展開。
     ⚠ 原站 probe-interactive 找不到任何互動觸發器（found: []），
       所以這裡的行為來自 CSS 規則還原，不是互動觀察。 */
  function Collapsible(o) {
    o = o || {};
    var id = o.id || nextId('df-collapse');
    return '<div' + attrs({ class: cls('df-collapsible', o.class) }) + '>' +
      '<input class="df-collapsible__toggle" type="checkbox" id="' + esc(id) + '"' +
        (o.open ? ' checked' : '') + '>' +
      '<label class="df-collapsible__header" for="' + esc(id) + '">' + esc(o.title || '') + '</label>' +
      '<div class="df-collapsible__body">' + (o.html || esc(o.text || '')) + '</div>' +
      '</div>';
  }

  /* ---------- Table ---------- */
  function Table(o) {
    o = o || {};
    var head = (o.columns || []).map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('');
    var body = (o.rows || []).map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<table' + attrs({
      class: cls('df-table', o.hover && 'df-table--hover',
                 o.alternating && 'df-table--alternating', o.class)
    }) + '><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table>';
  }

  /* ---------- Quote ---------- */
  function Quote(o) {
    o = o || {};
    return '<blockquote' + attrs({ class: cls('df-quote', o.class) }) + '>' +
      '<p>' + esc(o.text || '') + '</p>' +
      (o.cite ? '<footer>— <cite>' + esc(o.cite) + '</cite></footer>' : '') +
      '</blockquote>';
  }

  /* ---------- Progress ----------
     🔴 striped 的斜紋刻意不加 animation ——
        那是「色鉛筆來回塗滿一格」的筆觸，不是流動的光澤。 */
  function Progress(o) {
    o = o || {};
    var v = Math.max(0, Math.min(100, o.value == null ? 0 : o.value));
    return '<div' + attrs({
      class: cls('df-progress', o.class),
      role: 'progressbar',
      'aria-valuenow': v, 'aria-valuemin': 0, 'aria-valuemax': 100,
      'aria-label': o.label || null
    }) + '><div' + attrs({
      class: cls('df-progress__bar', toneClass('df-progress__bar', o.tone),
                 o.striped && 'df-progress__bar--striped'),
      style: 'width:' + v + '%'
    }) + '>' + (o.showValue ? v + '%' : '') + '</div></div>';
  }

  /* ---------- Row ----------
     🔴 預設帶 .df-hand-drawn，讓子元素自動輪替六組歪邊。
        這是原站 .child-borders 的行為，也是這套風格
        「每一筆都不一樣」的關鍵。 */
  function Row(o) {
    o = o || {};
    var cols = (o.cols || []).map(function (c) {
      return '<div class="' + cls('df-col', o.span ? 'df-col--' + o.span : 'df-col--fill') + '">' +
        (typeof c === 'string' ? c : '') + '</div>';
    }).join('');
    return '<div' + attrs({
      class: cls('df-row', o.handDrawn !== false && 'df-hand-drawn', o.class)
    }) + '>' + cols + '</div>';
  }

  /* ---------- 行為掛載 ----------
     只做一件事：讓 Alert 的關閉鍵真的能關。
     其餘元件全部是純 CSS。 */
  function mount(root) {
    root = root || document;
    root.querySelectorAll('.df-alert__close').forEach(function (btn) {
      if (btn.dataset.dfBound) return;
      btn.dataset.dfBound = '1';
      btn.addEventListener('click', function () {
        var a = btn.closest('.df-alert');
        if (a) a.remove();
      });
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mount(); });
    } else {
      mount();
    }
  }

  global.DoodleFrame = {
    Button: Button, Card: Card, Paper: Paper, Field: Field, Check: Check,
    Badge: Badge, Alert: Alert, Nav: Nav, Collapsible: Collapsible,
    Table: Table, Quote: Quote, Progress: Progress, Row: Row,
    mount: mount, toNode: toNode
  };
})(typeof window !== 'undefined' ? window : globalThis);
