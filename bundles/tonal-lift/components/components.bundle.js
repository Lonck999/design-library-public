/**
 * Tonal Lift Design System — Components Bundle
 *
 * M3 色調層級的設計語言：層級靠「表面色調階 + 陰影階」兩個機制
 * 同時表達，形狀走六階尺標，按鈕是膠囊形。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.TonalLift
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = TonalLift.Button({ label: 'Get started', variant: 'filled' });
 *
 * 元件：Button, Fab, Card, Chip, Field, Dialog, Snackbar, Badge,
 *       List, Progress, Tabs, Grid, Row
 *
 * ⚠ 拆解自 beercss.com（Beer CSS 5.0.3），2026-09-05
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
    if (typeof document === 'undefined') return null;
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  /* 允許呼叫端傳字串或 {text} 物件，避免 [object Object] */
  function txt(v, fallback) {
    if (v == null) return fallback == null ? '' : fallback;
    if (typeof v === 'string' || typeof v === 'number') return esc(v);
    if (typeof v === 'object' && v.text != null) return esc(v.text);
    return fallback == null ? '' : fallback;
  }

  /* ---------- Button ----------
     variant: filled | tonal | outlined | text | elevated
     🔴 預設 filled。一頁只該有一個 filled（主要動作）。 */
  var BTN_VARIANTS = ['filled', 'tonal', 'outlined', 'text', 'elevated'];
  function Button(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    var v = BTN_VARIANTS.indexOf(o.variant) >= 0 ? o.variant : 'filled';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + attrs({
      class: cls('tl-btn', 'tl-btn--' + v, 'tl-state', o.class),
      href: o.href || null,
      type: o.href ? null : (o.type || 'button'),
      disabled: o.disabled || null,
      'aria-label': o.ariaLabel || null
    }) + '>' + txt(o.label || o.text, 'Button') + '</' + tag + '>';
  }

  /* ---------- Fab ----------
     浮動動作按鈕：elevate3，是頁面上層級最高的持續性元件。 */
  function Fab(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    return '<button' + attrs({
      class: cls('tl-fab', 'tl-state', o.class),
      type: 'button',
      'aria-label': o.ariaLabel || o.label || 'action'
    }) + '>' + txt(o.label || o.text, '+') + '</button>';
  }

  /* ---------- Card ----------
     🔴 色調 + 陰影 + 圓角三件事都在 .tl-card 裡，不要只留其中一項。
     variant: elevated（預設）| outlined */
  function Card(o) {
    if (typeof o === 'string') o = { body: o };
    o = o || {};
    var head = o.title ? '<h3 class="tl-card__title">' + txt(o.title) + '</h3>' : '';
    var body = o.body != null
      ? '<p class="tl-card__body">' + txt(o.body) + '</p>'
      : (o.html ? String(o.html) : '');
    var acts = '';
    if (o.actions && o.actions.length) {
      acts = '<div class="tl-card__actions">' + o.actions.map(function (a) {
        return Button(typeof a === 'string' ? { label: a, variant: 'text' }
                                            : { label: a.text || a.label, href: a.href,
                                                variant: a.variant || 'text' });
      }).join('') + '</div>';
    }
    return '<div' + attrs({
      class: cls('tl-card',
                 o.variant === 'outlined' && 'tl-card--outlined',
                 o.interactive && 'tl-card--interactive',
                 o.interactive && 'tl-state',
                 o.class)
    }) + '>' + head + body + acts + '</div>';
  }

  /* ---------- Chip ---------- */
  function Chip(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    return '<button' + attrs({
      class: cls('tl-chip', o.selected && 'tl-chip--selected', 'tl-state', o.class),
      type: 'button',
      'aria-pressed': o.selected ? 'true' : 'false'
    }) + '>' + txt(o.label || o.text, 'Chip') + '</button>';
  }

  /* ---------- Field ----------
     M3 filled 輸入框：上兩角圓、底線一條，focus 時底線加粗變主色。 */
  var fieldSeq = 0;
  function Field(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    var id = o.id || ('tl-field-' + (++fieldSeq));
    var label = o.label ? '<label class="tl-field__label"' + attrs({ for: id }) + '>' +
                          txt(o.label) + '</label>' : '';
    var help = o.help ? '<span class="tl-field__help">' + txt(o.help) + '</span>' : '';
    var input = '<input' + attrs({
      class: 'tl-field__input',
      id: id,
      type: o.type || 'text',
      placeholder: o.placeholder || null,
      value: o.value != null ? String(o.value) : null,
      disabled: o.disabled || null
    }) + '>';
    return '<div' + attrs({
      class: cls('tl-field', o.error && 'tl-field--error', o.class)
    }) + '>' + label + input + help + '</div>';
  }

  /* ---------- Dialog ----------
     surface-container-high + elevate2 + 28px 圓角（M3 固定值）。 */
  function Dialog(o) {
    if (typeof o === 'string') o = { body: o };
    o = o || {};
    var acts = '';
    if (o.actions && o.actions.length) {
      acts = '<div class="tl-dialog__actions">' + o.actions.map(function (a) {
        return Button(typeof a === 'string' ? { label: a, variant: 'text' }
                                            : { label: a.text || a.label,
                                                variant: a.variant || 'text' });
      }).join('') + '</div>';
    }
    return '<div' + attrs({ class: cls('tl-dialog', o.class), role: 'dialog', 'aria-modal': 'true' }) + '>' +
      (o.title ? '<h2 class="tl-dialog__title">' + txt(o.title) + '</h2>' : '') +
      (o.body != null ? '<p class="tl-card__body">' + txt(o.body) + '</p>' : (o.html ? String(o.html) : '')) +
      acts + '</div>';
  }

  /* ---------- Snackbar ----------
     ⚠ 唯一用 inverse 色的元件（見 components.css）。 */
  function Snackbar(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    var action = o.action
      ? '<button class="tl-snackbar__action" type="button">' +
        txt(o.action, 'OK') + '</button>'
      : '';
    return '<div' + attrs({ class: cls('tl-snackbar', o.class), role: 'status' }) + '>' +
      '<span>' + txt(o.text || o.label, 'Message') + '</span>' + action + '</div>';
  }

  /* ---------- Badge ---------- */
  function Badge(o) {
    if (typeof o === 'string' || typeof o === 'number') o = { value: o };
    o = o || {};
    var v = o.value != null ? o.value : (o.text != null ? o.text : '');
    return '<span' + attrs({ class: cls('tl-badge', o.class) }) + '>' + txt(v) + '</span>';
  }

  /* ---------- List ---------- */
  function List(o) {
    if (Array.isArray(o)) o = { items: o };
    o = o || {};
    var items = (o.items || []).map(function (it) {
      if (typeof it === 'string') it = { text: it };
      var sup = it.supporting
        ? '<span class="tl-list__supporting">' + txt(it.supporting) + '</span>' : '';
      return '<li' + attrs({
        class: cls('tl-list__item', it.active && 'tl-list__item--active', 'tl-state')
      }) + '><span>' + txt(it.text || it.label) + '</span>' + sup + '</li>';
    }).join('');
    return '<ul' + attrs({ class: cls('tl-list', o.class) }) + '>' + items + '</ul>';
  }

  /* ---------- Progress ---------- */
  function Progress(o) {
    if (typeof o === 'number') o = { value: o };
    o = o || {};
    var v = Math.max(0, Math.min(100, Number(o.value) || 0));
    return '<div' + attrs({
      class: cls('tl-progress', o.class),
      role: 'progressbar',
      'aria-valuenow': v, 'aria-valuemin': 0, 'aria-valuemax': 100,
      'aria-label': o.label || null
    }) + '><span class="tl-progress__bar" style="inline-size:' + v + '%;width:' + v + '%"></span></div>';
  }

  /* ---------- Tabs ---------- */
  function Tabs(o) {
    if (Array.isArray(o)) o = { items: o };
    o = o || {};
    var items = (o.items || []).map(function (it, i) {
      if (typeof it === 'string') it = { text: it };
      var active = o.active != null ? (o.active === i) : !!it.active;
      return '<button' + attrs({
        class: cls('tl-tab', active && 'tl-tab--active'),
        type: 'button',
        role: 'tab',
        'aria-selected': active ? 'true' : 'false'
      }) + '>' + txt(it.text || it.label) + '</button>';
    }).join('');
    return '<div' + attrs({ class: cls('tl-tabs', o.class), role: 'tablist' }) + '>' + items + '</div>';
  }

  /* ---------- Grid / Row ---------- */
  function Grid(o) {
    if (Array.isArray(o)) o = { children: o };
    if (typeof o === 'string') o = { children: [o] };
    o = o || {};
    var kids = (o.children || []).map(function (c) {
      return typeof c === 'string' ? c : '';
    }).join('');
    return '<div' + attrs({ class: cls('tl-grid', o.class) }) + '>' + kids + '</div>';
  }
  function Row(o) {
    if (Array.isArray(o)) o = { children: o };
    if (typeof o === 'string') o = { children: [o] };
    o = o || {};
    var kids = (o.children || []).map(function (c) {
      return typeof c === 'string' ? c : '';
    }).join('');
    return '<div' + attrs({ class: cls('tl-row', o.class) }) + '>' + kids + '</div>';
  }

  /* ---------- 行為掛載 ----------
     只做兩件事：分頁切換、chip 選取。其餘全部是純 CSS。 */
  function mount(root) {
    if (typeof document === 'undefined') return;
    root = root || document;
    root.querySelectorAll('.tl-tabs').forEach(function (group) {
      if (group.dataset.tlBound) return;
      group.dataset.tlBound = '1';
      group.addEventListener('click', function (e) {
        var btn = e.target.closest('.tl-tab');
        if (!btn || !group.contains(btn)) return;
        group.querySelectorAll('.tl-tab').forEach(function (b) {
          b.classList.remove('tl-tab--active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('tl-tab--active');
        btn.setAttribute('aria-selected', 'true');
      });
    });
    root.querySelectorAll('.tl-chip').forEach(function (chip) {
      if (chip.dataset.tlBound) return;
      chip.dataset.tlBound = '1';
      chip.addEventListener('click', function () {
        var on = chip.classList.toggle('tl-chip--selected');
        chip.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    });
  }

  /* ---------- 深淺模式 ----------
     ⚠ 原站機制是 body 上的 .dark class（不是 prefers-color-scheme），
       theme-modes.json 實測 prefersColorScheme: false。 */
  function toggleTheme(force) {
    if (typeof document === 'undefined') return null;
    var on = force == null
      ? !document.body.classList.contains('dark')
      : !!force;
    document.body.classList.toggle('dark', on);
    return on ? 'dark' : 'light';
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mount(); });
    } else {
      mount();
    }
  }

  global.TonalLift = {
    /* ⚠ check-bundles.mjs 靠這個陣列找到 API 並逐一測試輸出。
       新增元件一定要加進來，否則它不會被驗到。 */
    components: ['Button', 'Fab', 'Card', 'Chip', 'Field', 'Dialog',
                 'Snackbar', 'Badge', 'List', 'Progress', 'Tabs', 'Grid', 'Row'],
    Button: Button, Fab: Fab, Card: Card, Chip: Chip, Field: Field,
    Dialog: Dialog, Snackbar: Snackbar, Badge: Badge, List: List,
    Progress: Progress, Tabs: Tabs, Grid: Grid, Row: Row,
    mount: mount, toNode: toNode, toggleTheme: toggleTheme
  };
})(typeof window !== 'undefined' ? window : globalThis);
