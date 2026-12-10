/**
 * Aurora Glass Design System — Components Bundle
 *
 * 玻璃擬態：彩色漸層打底，半透明模糊層浮在上面。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.AuroraGlass
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = AuroraGlass.Button({ label: 'Get started', variant: 'primary' });
 *   el.appendChild(AuroraGlass.create.Card({ title: '...' }));
 *
 * 元件：Panel, Card, Button, Tag, Avatar, Input, Field, Nav, Breadcrumb, CodeBlock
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
  function nextId(p) { return (p || 'ag') + '-' + (++uid); }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    return '<div class="' + cls('ag-panel', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';
    if (o.readTime) meta += '<span>·</span><span>' + esc(o.readTime) + '</span>';

    var tag = o.href ? 'a' : 'article';
    var interactive = o.interactive !== false ? 'ag-card--interactive' : '';
    return '<' + tag + ' class="' + cls('ag-card', interactive, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
        '<h3 class="ag-card__title">' + esc(o.title) + '</h3>' +
        (meta ? '<div class="ag-card__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="ag-card__body">' + esc(o.body) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'ag-btn--primary', ghost: 'ag-btn--ghost' })[o.variant] || '';
    var size = o.size === 'sm' ? 'ag-btn--sm' : '';
    var block = o.block ? 'ag-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('ag-btn', v, size, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ success: 'ag-tag--success', solid: 'ag-tag--solid' })[o.variant] || '';
    return '<span class="' + cls('ag-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    var lg = o.size === 'lg' ? 'ag-avatar--lg' : '';
    if (o.src) {
      return '<img class="' + cls('ag-avatar', lg, o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('ag-avatar', lg, o.className) + '" role="img" aria-label="' +
      esc(o.name || 'avatar') + '"' + attrs(o.attrs) + '>' + esc(initials) + '</span>';
  }

  /* ---------- Input ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('ag-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>';
  }

  /* ---------- Field（label + input） ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    return '<div class="' + cls('ag-field', o.className) + '">' +
      '<label class="ag-label" for="' + id + '">' + esc(o.label) + '</label>' +
      Input({ id: id, type: o.type, name: o.name, value: o.value,
              placeholder: o.placeholder, disabled: o.disabled }) +
      '</div>';
  }

  /* ---------- Nav ---------- */
  function Nav(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return '<a href="' + esc(it.href || '#') + '"' +
        (it.current ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a>';
    }).join('');
    return '<nav class="' + cls('ag-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '"' + attrs(o.attrs) + '>' + items + '</nav>';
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
        (last ? '' : ' <span class="ag-breadcrumb__sep" aria-hidden="true">/</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('ag-breadcrumb', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- CodeBlock ---------- */
  function CodeBlock(o) {
    o = o || {};
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('ag-code', o.className) + '">' +
      (o.filename ? '<div class="ag-code__bar">' + esc(o.filename) + '</div>' : '') +
      '<pre>' + body + '</pre></div>';
  }

  /* ==========================================================
     動畫初始化

     ⚠ 進場動畫預設不掛在元素上。backwards + paused 會讓元素
        永久停在 opacity: 0 —— JS 沒載入時內容會整段消失。
        只有這裡確認環境支援後，才加 .ag-motion-ready。

     ⚠ 這套系統的動畫刻意極少：玻璃擬態的視覺已經很重，
        再加動態會變吵。絕對不要對 backdrop-filter 做動畫。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var targets = root.querySelectorAll('.ag-rise, .ag-stagger, [data-ag-animate]');

    if (reduced || typeof IntersectionObserver === 'undefined') {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
      return;
    }

    document.documentElement.classList.add('ag-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-started');
        io.unobserve(e.target);
      });
    }, { threshold: opts.threshold || 0.2, rootMargin: opts.rootMargin || '0px 0px -10% 0px' });

    Array.prototype.forEach.call(targets, function (el) { io.observe(el); });

    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
    }, opts.fallbackDelay || 3000);
  }


  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: 'ag-theme',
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
    version: '1.1.0',
    theme: theme,
    Panel: Panel, Card: Card, Button: Button, Tag: Tag, Avatar: Avatar,
    Input: Input, Field: Field, Nav: Nav, Breadcrumb: Breadcrumb, CodeBlock: CodeBlock,
    initMotion: initMotion,
    create: {}
  };

  ['Panel','Card','Button','Tag','Avatar','Input','Field','Nav','Breadcrumb','CodeBlock']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.AuroraGlass = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
