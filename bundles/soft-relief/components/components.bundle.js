/**
 * Soft Relief Design System — Components Bundle
 *
 * 新擬態：元件與底色同色，靠光源方向相反的雙向陰影建立深度。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.SoftRelief
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = SoftRelief.Button({ label: '儲存', variant: 'primary' });
 *
 * 元件：Panel, Card, Button, Tag, Avatar, Input, Textarea, Field,
 *       Toggle, Breadcrumb, CodeBlock
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  var uid = REDACTED;
  function nextId(p) { return (p || 'sr') + '-' + (++uid); }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    var inset = o.inset ? 'sr-panel--inset' : '';
    return '<div class="' + cls('sr-panel', inset, o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';

    var tag = o.href ? 'a' : 'article';
    var interactive = o.interactive !== false ? 'sr-card--interactive' : '';
    var inset = o.inset ? 'sr-card--inset' : '';
    return '<' + tag + ' class="' + cls('sr-card', interactive, inset, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
        '<h3 class="sr-card__title">' + esc(o.title) + '</h3>' +
        (meta ? '<div class="sr-card__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="sr-card__body">' + esc(o.body) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'sr-btn--primary', outline: 'sr-btn--outline' })[o.variant] || '';
    var size = o.size === 'sm' ? 'sr-btn--sm' : '';
    var icon = o.icon ? 'sr-btn--icon' : '';
    var block = o.block ? 'sr-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('sr-btn', v, size, icon, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      (o.ariaLabel ? ' aria-label="' + esc(o.ariaLabel) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ inset: 'sr-tag--inset', solid: 'sr-tag--solid', success: 'sr-tag--success' })[o.variant] || '';
    return '<span class="' + cls('sr-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    var lg = o.size === 'lg' ? 'sr-avatar--lg' : '';
    if (o.src) {
      return '<img class="' + cls('sr-avatar', lg, o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('sr-avatar', lg, o.className) + '" role="img" aria-label="' +
      esc(o.name || 'avatar') + '"' + attrs(o.attrs) + '>' + esc(initials) + '</span>';
  }

  /* ---------- Input / Textarea ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('sr-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }

  function Textarea(o) {
    o = o || {};
    return '<textarea class="' + cls('sr-textarea', o.className) + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      ' rows="' + (o.rows || 4) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.value || '') + '</textarea>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var el = o.multiline
      ? Textarea({ id: id, name: o.name, rows: o.rows, placeholder: o.placeholder, value: o.value })
      : Input({ id: id, type: o.type, name: o.name, value: o.value,
                placeholder: o.placeholder, disabled: o.disabled });
    return '<div class="' + cls('sr-field', o.className) + '">' +
      '<label class="sr-label" for="' + id + '">' + esc(o.label) + '</label>' + el + '</div>';
  }

  /* ---------- Toggle ---------- */
  function Toggle(o) {
    o = o || {};
    return '<button class="' + cls('sr-toggle', o.className) + '" role="switch"' +
      ' aria-checked="' + (o.checked ? 'true' : 'false') + '"' +
      ' aria-label="' + esc(o.label || 'toggle') + '"' +
      attrs(o.attrs) + '><span class="sr-toggle__knob"></span></button>';
  }

  /* ---------- Breadcrumb ---------- */
  function Breadcrumb(o) {
    o = o || {};
    var items = o.items || [];
    var lis = items.map(function (it, i) {
      var last = i === items.length - 1;
      var node = (!last && it.href)
        ? '<a href="' + esc(it.href) + '">' + esc(it.label) + '</a>'
        : '<span aria-current="page">' + esc(it.label) + '</span>';
      return '<li>' + node +
        (last ? '' : ' <span class="sr-breadcrumb__sep" aria-hidden="true">/</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('sr-breadcrumb', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- CodeBlock ---------- */
  function CodeBlock(o) {
    o = o || {};
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('sr-code', o.className) + '">' +
      (o.filename ? '<div class="sr-code__bar">' + esc(o.filename) + '</div>' : '') +
      '<pre>' + body + '</pre></div>';
  }

  /* ---------- 行為：Toggle 點擊切換 ---------- */
  function bindInteractions(root) {
    root = root || document;
    root.addEventListener('click', function (e) {
      var t = e.target.closest('.sr-toggle');
      if (!t) return;
      t.setAttribute('aria-checked',
        t.getAttribute('aria-checked') === 'true' ? 'false' : 'true');
    });
  }


  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: 'sr-theme',
    modes: ['light', 'dark'],
    get: function () {
      var attr = document.documentElement.getAttribute('data-theme');
      if (attr) return attr;
      return (window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return theme.set(theme.get() === 'dark' ? 'light' : 'dark');
    },
    /* 沒存過就交給系統偏好，不要強制寫入 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return theme.set(s);
      return null;
    },
    /* 清除記憶，回到跟隨系統 */
    reset: function () {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
    }
  };

  var API = {
    version: '1.0.0',
    theme: theme,
    Panel: Panel, Card: Card, Button: Button, Tag: Tag, Avatar: Avatar,
    Input: Input, Textarea: Textarea, Field: Field, Toggle: Toggle,
    Breadcrumb: Breadcrumb, CodeBlock: CodeBlock,
    bindInteractions: bindInteractions,
    create: {}
  };

  ['Panel','Card','Button','Tag','Avatar','Input','Textarea','Field','Toggle','Breadcrumb','CodeBlock']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.SoftRelief = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
