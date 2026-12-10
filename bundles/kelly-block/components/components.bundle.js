/* ==========================================================
   Kelly Block — 元件 JS bundle
   命名空間：window.KellyBlock
   零相依、ES5 語法、回傳 HTML 字串。

   ⚠ 字串串接一律「先算好各段，再用陣列 join」。
     不要寫成 '' + '<div>' + (cond ? a + b : '') + '</div>'
     —— 三元運算子裡的 + 會被當成數值運算，畫面上印出 NaN，
     而 node --check 與 lint 都抓不到。
   ========================================================== */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function attr(name, val) {
    if (val == null || val === '') return '';
    return ' ' + name + '="' + esc(val) + '"';
  }

  function cls() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i]) out.push(arguments[i]);
    }
    return out.join(' ');
  }

  /* ---------- Button ----------
     variant: 'text'（預設，靜止像文字）| 'primary' | 'secondary'
     有 href 繪成 <a>，沒有繪成 <button>。 */
  function Button(o) {
    o = o || {};
    var variant = o.variant || 'text';
    var text = esc(o.text || '');
    var disabled = o.disabled === true;

    var classes = cls('kb-btn',
      variant === 'primary' ? 'kb-btn--primary' : '',
      variant === 'secondary' ? 'kb-btn--secondary' : '',
      o.className);

    var comp = 'button';
    if (variant === 'primary') comp = 'button-primary';
    if (variant === 'secondary') comp = 'button-secondary';

    var inner = '<span class="kb-btn__text">' + text + '</span>';
    if (o.arrow) inner = inner + '<span aria-hidden="true"> &rarr;</span>';

    var common = attr('class', classes) + attr('data-comp', comp);
    if (disabled) common = common + ' aria-disabled="true"';

    if (o.href && !disabled) {
      return ['<a', common, attr('href', o.href), '>', inner, '</a>'].join('');
    }
    var type = attr('type', o.type || 'button');
    var dis = disabled ? ' disabled' : '';
    return ['<button', common, type, dis, '>', inner, '</button>'].join('');
  }

  /* ---------- IconButton ---------- */
  function IconButton(o) {
    o = o || {};
    var label = esc(o.label || '');
    var glyph = esc(o.glyph || '+');
    return ['<button class="kb-icon-btn" data-comp="icon-button" type="button"',
      attr('aria-label', label), '>',
      '<span aria-hidden="true">', glyph, '</span>',
      '</button>'].join('');
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    var classes = cls('kb-tag', o.variant === 'outline' ? 'kb-tag--outline' : '', o.className);
    return ['<span', attr('class', classes), ' data-comp="tag">',
      esc(o.text || ''), '</span>'].join('');
  }

  /* ---------- Row ---------- */
  function Row(o) {
    o = o || {};
    var title = '<span class="kb-row__title">' + esc(o.title || '') + '</span>';
    var meta = '';
    if (o.meta) {
      var lines = [].concat(o.meta);
      var parts = [];
      for (var i = 0; i < lines.length; i++) {
        parts.push('<span>' + esc(lines[i]) + '</span>');
      }
      meta = '<span class="kb-row__meta">' + parts.join('<br>') + '</span>';
    }
    var body = title + meta;
    if (o.href) {
      return ['<a class="kb-row" data-comp="row"', attr('href', o.href), '>',
        body, '</a>'].join('');
    }
    return ['<div class="kb-row" data-comp="row">', body, '</div>'].join('');
  }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    var body = '';
    if (o.body) body = '<p class="kb-panel__body">' + esc(o.body) + '</p>';

    var rows = '';
    if (o.rows && o.rows.length) {
      var acc = [];
      for (var i = 0; i < o.rows.length; i++) acc.push(Row(o.rows[i]));
      rows = acc.join('');
    }

    var actions = '';
    if (o.actions && o.actions.length) {
      var av = [];
      for (var j = 0; j < o.actions.length; j++) av.push(Button(o.actions[j]));
      actions = '<div class="kb-panel__actions">' + av.join('') + '</div>';
    }

    return ['<div class="kb-panel" data-comp="panel">',
      body, rows, actions, '</div>'].join('');
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || ('kb-f-' + Math.random().toString(36).slice(2, 8));
    var label = '<label class="kb-field__label"' + attr('for', id) + '>' +
      esc(o.label || '') + '</label>';

    var describedBy = '';
    var err = '';
    if (o.error) {
      err = '<span class="kb-field__error" id="' + esc(id) + '-err">' +
        esc(o.error) + '</span>';
      describedBy = attr('aria-describedby', id + '-err');
    }

    var input = ['<input class="kb-field__input"',
      attr('id', id),
      attr('type', o.type || 'text'),
      attr('name', o.name || id),
      attr('placeholder', o.placeholder),
      attr('value', o.value),
      describedBy,
      (o.error ? ' aria-invalid="true"' : ''),
      '>'].join('');

    return ['<div class="kb-field" data-comp="field">',
      label, input, err, '</div>'].join('');
  }

  /* ---------- Block ----------
     scheme: 'kelly' | 'black' | 'white' */
  function Block(o) {
    o = o || {};
    var scheme = o.scheme || 'black';
    var classes = cls('kb-block', o.flow ? 'kb-block--flow' : '', o.className);
    var comp = scheme === 'kelly' ? 'block-kelly' : 'block-black';

    var inner = o.html || '';
    if (o.content) inner = esc(o.content);

    return ['<section', attr('class', classes),
      attr('data-scheme', scheme), attr('data-comp', comp), '>',
      '<div class="kb-container">', inner, '</div>',
      '</section>'].join('');
  }

  /* ---------- Marquee ---------- */
  function Marquee(o) {
    if (typeof o === 'string') o = { items: [o] };
    if (Array.isArray(o)) o = { items: o };
    o = o || {};
    var items = o.items || [];
    var acc = [];
    for (var i = 0; i < items.length; i++) {
      acc.push('<span>' + esc(items[i]) + '</span>');
    }
    /* 內容重複兩份，配合 translateX(-50%) 做無縫循環 */
    var run = acc.join('');
    return ['<div class="kb-marquee" data-comp="marquee" aria-hidden="true">',
      '<div class="kb-marquee__track">', run, run, '</div>',
      '</div>'].join('');
  }

  /* ---------- 主題 API ----------
     ⚠ 沒存過偏好時什麼都不做，交給 @media (prefers-color-scheme)。
        硬套 'dark' 會讓設定成淺色的使用者永遠看到深色。 */
  var THEME_KEY = 'kelly-block-theme';

  var theme = {
    set: function (v) {
      if (v !== 'light' && v !== 'dark') return null;
      document.documentElement.setAttribute('data-theme', v);
      try { localStorage.setItem(THEME_KEY, v); } catch (e) {}
      return v;
    },
    get: function () {
      return document.documentElement.getAttribute('data-theme');
    },
    toggle: function () {
      var cur = this.get();
      if (!cur) {
        var prefersDark = window.matchMedia &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        cur = prefersDark ? 'dark' : 'light';
      }
      return this.set(cur === 'dark' ? 'light' : 'dark');
    },
    clear: function () {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(THEME_KEY); } catch (e) {}
      return null;
    },
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(THEME_KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;
    }
  };

  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }

  var API = {
    version: '1.0.0',
    Button: Button,
    IconButton: IconButton,
    Tag: Tag,
    Row: Row,
    Panel: Panel,
    Field: Field,
    Block: Block,
    Marquee: Marquee,
    theme: theme,
    escape: esc,
    create: {}
  };

  var names = ['Button', 'IconButton', 'Tag', 'Row', 'Panel', 'Field', 'Block', 'Marquee'];
  for (var k = 0; k < names.length; k++) {
    (function (n) {
      API.create[n] = function (o) { return toNode(API[n](o)); };
    })(names[k]);
  }

  global.KellyBlock = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
