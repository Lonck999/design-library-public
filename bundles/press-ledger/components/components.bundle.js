/**
 * Press Ledger Design System — Components Bundle
 *
 * 資料密集介面的設計語言，重點在**間距的三層間接**
 * （語意角色 → t-shirt 階 → 數字階）與**表格優先**的元件集。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.PressLedger
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = PressLedger.Table({
 *     columns: [{ label: 'Name' }, { label: 'Qty', numeric: true }],
 *     rows: [['Widget', '1,024'], ['Gadget', '38']]
 *   });
 *
 * 元件：Table, Toolbar, Button, ButtonGroup, Field, Input, Label,
 *       Dot, Panel, Menu, Pagination, Divider, DescList, Num, Stack
 *
 * 🔴 密度不是元件參數，是**容器 class**：
 *   <div class="pl-density-compact"> … </div>
 *   裡面所有元件自動變密。這是原站的機制，照抄。
 *
 * ⚠ 拆解自 patternfly.org（Red Hat PatternFly v6），2026-09-07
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

  /* 允許呼叫端傳字串或 {text}/{label} 物件，避免 [object Object]
     ⚠ 這支是 check-bundles.mjs 三種參數型別測試能過的關鍵。 */
  function txt(v, fallback) {
    if (v == null) return fallback == null ? '' : fallback;
    if (typeof v === 'string' || typeof v === 'number') return esc(v);
    if (typeof v === 'object') {
      if (v.text != null) return esc(v.text);
      if (v.label != null) return esc(v.label);
      if (v.title != null) return esc(v.title);
    }
    return fallback == null ? '' : fallback;
  }

  /* 把任意輸入 normalise 成陣列 */
  function list(v) {
    if (v == null) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === 'object') {
      if (Array.isArray(v.items)) return v.items;
      if (Array.isArray(v.rows)) return v.rows;
      if (Array.isArray(v.links)) return v.links;
      if (Array.isArray(v.columns)) return v.columns;
    }
    return [v];
  }

  /* 狀態名白名單 —— 避免任意字串進到 class 名 */
  var STATUSES = ['success', 'warning', 'danger', 'info', 'neutral'];
  function status(v, fallback) {
    var s = typeof v === 'string' ? v : (v && v.status);
    return STATUSES.indexOf(s) >= 0 ? s : (fallback || 'neutral');
  }

  /* ---------------------------------------------------------
     Table —— 本份的主角
     o.columns: [{label, numeric, sort}] 或 ['A','B']
     o.rows:    [[cell, cell], …] 或 [{cells:[…], status, selected}]
     o.striped / o.bordered / o.sticky / o.empty
     --------------------------------------------------------- */
  function Table(o) {
    var opt = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    var cols = list(o && o.columns ? o.columns : (Array.isArray(o) ? [] : []));
    var rows = list(o && o.rows ? o.rows : (Array.isArray(o) ? o : []));

    /* 沒給欄位時給一個佔位，避免產生空的 thead */
    if (!cols.length && rows.length) {
      var first = rows[0];
      var n = Array.isArray(first) ? first.length
        : (first && Array.isArray(first.cells) ? first.cells.length : 1);
      for (var i = 0; i < n; i++) cols.push({ label: 'Column ' + (i + 1) });
    }

    var head = cols.map(function (c) {
      var numeric = !!(c && c.numeric);
      var label = txt(c, 'Column');
      var sortable = !!(c && c.sort);
      var inner = sortable
        ? '<button type="button" class="pl-table__sort"' +
            attrs({ 'aria-sort': (c.sort === true ? 'none' : c.sort) }) + '>' +
            label + '<span class="pl-table__sort-icon" aria-hidden="true">\u21C5</span></button>'
        : label;
      return '<th scope="col" class="' +
        cls('pl-table__th', numeric && 'pl-table__th--num') + '">' + inner + '</th>';
    }).join('');

    var colCount = cols.length || 1;

    var body;
    if (!rows.length) {
      body = '<tr><td class="pl-table__empty" colspan="' + colCount + '">' +
        txt(opt.empty, 'No data') + '</td></tr>';
    } else {
      body = rows.map(function (r) {
        var cells = Array.isArray(r) ? r : list(r && r.cells);
        var selected = !!(r && !Array.isArray(r) && r.selected);
        var tds = cells.map(function (cell, idx) {
          var col = cols[idx] || {};
          var numeric = !!(col && col.numeric);
          /* cell 可以是字串或 {text, status} */
          var content;
          if (cell && typeof cell === 'object' && cell.status) {
            content = '<span class="pl-dot pl-dot--' + status(cell.status) +
              '" aria-hidden="true"></span>' + txt(cell, '');
          } else {
            content = txt(cell, '');
          }
          return '<td class="' +
            cls('pl-table__td', numeric && 'pl-table__td--num') + '">' + content + '</td>';
        }).join('');
        return '<tr' + (selected ? ' aria-selected="true"' : '') + '>' + tds + '</tr>';
      }).join('');
    }

    var tableCls = cls(
      'pl-table',
      opt.striped && 'pl-table--striped',
      opt.bordered && 'pl-table--bordered',
      opt.sticky && 'pl-table--sticky'
    );

    var table = '<table class="' + tableCls + '"' +
      attrs({ 'aria-label': opt.label ? txt(opt.label) : null }) + '>' +
      (head ? '<thead><tr>' + head + '</tr></thead>' : '') +
      '<tbody>' + body + '</tbody></table>';

    return opt.sticky ? '<div class="pl-table-scroll">' + table + '</div>' : table;
  }

  /* Toolbar：表格上方的操作列 */
  function Toolbar(o) {
    var opt = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    var left = opt.title != null ? '<strong>' + txt(opt.title) + '</strong>'
      : (typeof o === 'string' ? esc(o) : '');
    var acts = list(opt.actions);
    var right = acts.length
      ? '<div class="pl-btn-group">' + acts.map(function (a) { return Button(a); }).join('') + '</div>'
      : '';
    return '<div class="pl-toolbar">' + (left || '<span></span>') + right + '</div>';
  }

  /* Button */
  function Button(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var label = txt(o, 'Button');
    var variant = ['primary', 'secondary', 'plain', 'danger'].indexOf(opt.variant) >= 0
      ? opt.variant : 'primary';
    var tag = opt.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('pl-btn', 'pl-btn--' + variant) + '"' +
      attrs({
        href: opt.href || null,
        type: opt.href ? null : 'button',
        'aria-disabled': opt.disabled ? 'true' : null
      }) + '>' + label + '</' + tag + '>';
  }

  function ButtonGroup(v) {
    var items = list(v);
    var plain = !Array.isArray(v) && v && v.plain;
    return '<div class="' + cls('pl-btn-group', plain && 'pl-btn-group--plain') + '">' +
      items.map(function (b) { return Button(b); }).join('') + '</div>';
  }

  /* Input / Field */
  function Input(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var tag = opt.multiline ? 'textarea' : 'input';
    var a = attrs({
      type: opt.multiline ? null : (opt.type || 'text'),
      placeholder: opt.placeholder != null ? opt.placeholder : (typeof o === 'string' ? o : null),
      value: opt.multiline ? null : (opt.value != null ? opt.value : null),
      name: opt.name || null
    });
    return opt.multiline
      ? '<textarea class="pl-input"' + a + '>' + txt(opt.value, '') + '</textarea>'
      : '<' + tag + ' class="pl-input"' + a + '>';
  }

  function Field(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var label = opt.label != null ? txt(opt.label) : (typeof o === 'string' ? esc(o) : 'Label');
    var help = opt.help != null ? txt(opt.help) : '';
    return '<div class="' + cls('pl-field', opt.error && 'pl-field--error') + '">' +
      '<label class="pl-field__label">' + label + '</label>' +
      Input(opt) +
      (help ? '<span class="pl-field__help">' + help + '</span>' : '') +
      '</div>';
  }

  /* Label / Dot */
  function Label(o) {
    var s = status(o && typeof o === 'object' ? o.status : null, 'neutral');
    return '<span class="' + cls('pl-label', 'pl-label--' + s) + '">' +
      txt(o, 'Label') + '</span>';
  }

  function Dot(o) {
    var s = status(o && typeof o === 'object' ? o.status : o, 'neutral');
    var label = txt(o, '');
    return '<span class="pl-dot pl-dot--' + s + '" aria-hidden="true"></span>' + label;
  }

  /* Num：數字儲存格 —— 資料介面最常用的東西 */
  function Num(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var value = txt(o, '');
    if (typeof o === 'number') value = esc(o);
    var dir = ['up', 'down', 'flat'].indexOf(opt.direction) >= 0 ? opt.direction : null;
    var unit = opt.unit != null ? '<span class="pl-unit">' + txt(opt.unit) + '</span>' : '';
    return '<span class="' + cls('pl-num', dir && 'pl-num--' + dir) + '">' +
      value + unit + '</span>';
  }

  /* Panel */
  function Panel(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var title = opt.title != null ? txt(opt.title) : null;
    var bodyHtml = opt.body != null ? String(opt.body)
      : (typeof o === 'string' ? o : '');
    var footer = opt.footer != null ? String(opt.footer) : '';
    return '<section class="pl-panel">' +
      (title ? '<div class="pl-panel__header">' + title +
        (opt.action ? Button(opt.action) : '') + '</div>' : '') +
      '<div class="pl-panel__body">' + bodyHtml + '</div>' +
      (footer ? '<div class="pl-panel__footer">' + footer + '</div>' : '') +
      '</section>';
  }

  /* Menu */
  function Menu(v) {
    var items = list(v);
    var html = items.map(function (it) {
      if (it === '-' || (it && it.divider)) return '<hr class="pl-menu__divider">';
      var href = it && it.href;
      var tag = href ? 'a' : 'button';
      return '<' + tag + ' class="pl-menu__item"' +
        attrs({ href: href || null, type: href ? null : 'button' }) + '>' +
        txt(it, 'Item') + '</' + tag + '>';
    }).join('');
    return '<div class="pl-menu" role="menu">' + (html || '') + '</div>';
  }

  /* Pagination */
  function Pagination(o) {
    var opt = (o && typeof o === 'object') ? o : {};
    var page = Number(opt.page) || 1;
    var total = Number(opt.total) || 1;
    var info = opt.info != null ? txt(opt.info)
      : ('Page ' + page + ' of ' + total);
    return '<nav class="pl-pagination" aria-label="Pagination">' +
      '<span class="pl-pagination__info">' + info + '</span>' +
      '<span class="pl-pagination__nav">' +
        Button({ text: 'Previous', variant: 'plain', disabled: page <= 1 }) +
        Button({ text: 'Next', variant: 'plain', disabled: page >= total }) +
      '</span></nav>';
  }

  function Divider() { return '<hr class="pl-divider">'; }

  /* DescList */
  function DescList(v) {
    var items = list(v);
    var html = items.map(function (it) {
      var term = (it && it.term != null) ? txt(it.term) : txt(it, 'Term');
      var desc = (it && it.desc != null) ? txt(it.desc) : '';
      return '<dt>' + term + '</dt><dd>' + desc + '</dd>';
    }).join('');
    return '<dl class="pl-dl">' + html + '</dl>';
  }

  /* Stack：垂直堆疊，間距走 group-to-group 階 */
  function Stack(v) {
    var items = list(v).map(function (x) {
      return typeof x === 'string' ? x : txt(x, '');
    });
    return '<div class="pl-stack">' + items.join('') + '</div>';
  }

  /* mount：把 [data-pl] 宣告式節點換成元件輸出 */
  function mount(root) {
    if (typeof document === 'undefined') return;
    var scope = root || document;
    var nodes = scope.querySelectorAll('[data-pl]');
    Array.prototype.forEach.call(nodes, function (el) {
      var name = el.getAttribute('data-pl');
      if (typeof API[name] !== 'function') return;
      var props = {};
      if (el.getAttribute('data-props')) {
        try { props = JSON.parse(el.getAttribute('data-props')); } catch (e) { props = {}; }
      }
      el.innerHTML = API[name](props);
    });
  }

  var API = {
    /* ⚠ check-bundles.mjs 靠這個陣列找到 API 並逐一測試輸出。
       新增元件一定要加進來，否則它不會被驗到。 */
    components: ['Table', 'Toolbar', 'Button', 'ButtonGroup', 'Field', 'Input',
                 'Label', 'Dot', 'Num', 'Panel', 'Menu', 'Pagination',
                 'Divider', 'DescList', 'Stack'],
    Table: Table, Toolbar: Toolbar, Button: Button, ButtonGroup: ButtonGroup,
    Field: Field, Input: Input, Label: Label, Dot: Dot, Num: Num,
    Panel: Panel, Menu: Menu, Pagination: Pagination, Divider: Divider,
    DescList: DescList, Stack: Stack,
    mount: mount, toNode: toNode
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mount(); });
    } else {
      mount();
    }
  }

  global.PressLedger = API;
})(typeof window !== 'undefined' ? window : globalThis);
