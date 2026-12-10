/**
 * Console Grid Design System — Components Bundle
 *
 * 雲端主控台的資料密集設計語言。核心是「兩條平行尺標」：
 *   scaled 會隨密度縮、static 永不縮。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.ConsoleGrid
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = ConsoleGrid.Table({
 *     columns: [{ label: 'Name' }, { label: 'Size', numeric: true }],
 *     rows: [['dist-a1b2', '1,024'], ['dist-c3d4', '38']]
 *   });
 *
 * 元件：Table, TableContainer, Toolbar, Button, Input, Badge,
 *       Status, Container, Panel, KeyValue, Pagination
 *
 * ⚠ 密度是容器層的事，元件不吃 density 參數：
 *     ConsoleGrid.Table(...) 產出的表格
 *     放進 <div class="cg-compact"> 就自動變密。
 *   這是刻意的 —— 見 tokens/density.css 的說明。
 *
 * 拆解自 cloudscape.design（AWS Cloudscape），2026-09-08
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ConsoleGrid = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---------- 工具 ---------- */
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
    return Object.keys(o).filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }

  /* ==========================================================
     Table
     opts:
       columns: [{ label, numeric?, sortable?, sorted?: 'asc'|'desc', shaded? }]
       rows:    [[cell, ...], ...]   cell 可以是字串或 { html }
       selectedIndexes: [0, 3]
       stickyHeader: bool
     ========================================================== */
  function Table(opts) {
    opts = opts || {};
    var cols = opts.columns || [];
    var rows = opts.rows || [];
    var sel = opts.selectedIndexes || [];

    var thead = '<thead' + (opts.stickyHeader ? ' class="cg-sticky"' : '') + '><tr>' +
      cols.map(function (c) {
        var arrow = '';
        if (c.sorted === 'asc') arrow = '<span class="cg-sort-icon" aria-hidden="true">&#9650;</span>';
        else if (c.sorted === 'desc') arrow = '<span class="cg-sort-icon" aria-hidden="true">&#9660;</span>';
        return '<th' +
          attrs({
            scope: 'col',
            class: cls(c.sortable && 'cg-th-sortable', c.numeric && 'cg-num', c.shaded && 'cg-cell-shaded'),
            tabindex: c.sortable ? '0' : null,
            'aria-sort': c.sorted ? (c.sorted === 'asc' ? 'ascending' : 'descending') : null
          }) + '>' + esc(c.label) + arrow + '</th>';
      }).join('') + '</tr></thead>';

    var tbody = '<tbody>' + rows.map(function (r, i) {
      var isSel = sel.indexOf(i) !== -1;
      return '<tr' + attrs({ 'aria-selected': isSel ? 'true' : null }) + '>' +
        r.map(function (cell, j) {
          var c = cols[j] || {};
          var html = (cell && typeof cell === 'object' && 'html' in cell) ? cell.html : esc(cell);
          return '<td' + attrs({
            class: cls(c.numeric && 'cg-num', c.shaded && 'cg-cell-shaded')
          }) + '>' + html + '</td>';
        }).join('') + '</tr>';
    }).join('') + '</tbody>';

    return '<table class="cg-table">' + thead + tbody + '</table>';
  }

  /* Table 外殼：標題列 + 筆數 + 動作 */
  function TableContainer(opts) {
    opts = opts || {};
    var head = '';
    if (opts.title || opts.count != null || opts.actions) {
      head = '<div class="cg-table-header">' +
        '<div>' +
          (opts.title ? '<h2>' + esc(opts.title) + '</h2>' : '') +
          (opts.count != null
            ? ' <span class="cg-table-header-count">(' + esc(opts.count) + ')</span>'
            : '') +
        '</div>' +
        (opts.actions ? '<div class="cg-toolbar" style="padding:0;border:none">' + opts.actions + '</div>' : '') +
      '</div>';
    }
    return '<div class="cg-table-container">' + head +
      (opts.toolbar || '') + (opts.body || '') + (opts.footer || '') + '</div>';
  }

  /* ==========================================================
     Button
     variant: 'normal' | 'primary' | 'link'
     ========================================================== */
  function Button(opts) {
    opts = opts || {};
    var v = opts.variant || 'normal';
    return '<button' + attrs({
      type: 'button',
      class: cls('cg-btn', v === 'primary' && 'cg-btn--primary', v === 'link' && 'cg-btn--link', opts.class),
      disabled: opts.disabled ? 'disabled' : null,
      'aria-disabled': opts.disabled ? 'true' : null
    }) + '>' + (opts.icon ? '<span aria-hidden="true">' + opts.icon + '</span>' : '') +
      esc(opts.label) + '</button>';
  }

  function Toolbar(opts) {
    opts = opts || {};
    var left = (opts.left || []).join('');
    var right = (opts.right || []).join('');
    return '<div class="cg-toolbar">' + left +
      (right ? '<span class="cg-toolbar-spacer"></span>' + right : '') + '</div>';
  }

  function Input(opts) {
    opts = opts || {};
    return '<input' + attrs({
      type: opts.type || 'text',
      class: cls('cg-input', opts.class),
      placeholder: opts.placeholder,
      value: opts.value,
      'aria-label': opts.ariaLabel || opts.placeholder
    }) + '>';
  }

  /* ==========================================================
     Badge / Status
     ⚠ Status 前面有圓點：只靠顏色分辨狀態對色盲使用者無效。
     ========================================================== */
  function Badge(opts) {
    opts = opts || {};
    var t = opts.tone || 'neutral';
    return '<span class="' + cls('cg-badge', 'cg-badge--' + t) + '">' + esc(opts.label) + '</span>';
  }

  function Status(opts) {
    opts = opts || {};
    var t = opts.tone || 'inactive';
    return '<span class="' + cls('cg-status', 'cg-status--' + t) + '">' + esc(opts.label) + '</span>';
  }

  function Container(opts) {
    opts = opts || {};
    return '<div class="' + cls('cg-container', opts.class) + '">' +
      (opts.title ? '<h3>' + esc(opts.title) + '</h3>' : '') + (opts.body || '') + '</div>';
  }

  function Panel(opts) {
    opts = opts || {};
    return '<div class="' + cls('cg-panel', opts.class) + '">' +
      (opts.title ? '<h3>' + esc(opts.title) + '</h3>' : '') + (opts.body || '') + '</div>';
  }

  /* items: [{ term, desc }] */
  function KeyValue(items) {
    return '<dl class="cg-kv">' + (items || []).map(function (it) {
      return '<dt>' + esc(it.term) + '</dt><dd>' + esc(it.desc) + '</dd>';
    }).join('') + '</dl>';
  }

  function Pagination(opts) {
    opts = opts || {};
    var total = opts.total || 1;
    var cur = opts.current || 1;
    var btns = [];
    btns.push('<button type="button" class="cg-page-btn" aria-label="Previous page">&#8249;</button>');
    for (var i = 1; i <= total; i++) {
      btns.push('<button type="button" class="cg-page-btn"' +
        (i === cur ? ' aria-current="page"' : '') + '>' + i + '</button>');
    }
    btns.push('<button type="button" class="cg-page-btn" aria-label="Next page">&#8250;</button>');
    return '<div class="cg-pagination">' + btns.join('') + '</div>';
  }

  return {
    Table: Table,
    TableContainer: TableContainer,
    Toolbar: Toolbar,
    Button: Button,
    Input: Input,
    Badge: Badge,
    Status: Status,
    Container: Container,
    Panel: Panel,
    KeyValue: KeyValue,
    Pagination: Pagination
  };
}));
