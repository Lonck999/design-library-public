/**
 * Geist Precision Design System — Components Bundle
 *
 * 黑白極簡的工程美學。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.GeistPrecision
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = GeistPrecision.Button({ label: 'Deploy', variant: 'primary' });
 *   el.appendChild(GeistPrecision.create.Card({ title: '...' }));
 *
 * 元件：Button, Tag, Avatar, Card, Breadcrumb, Input, CodeBlock, Divider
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

  function attrs(obj) {
    if (!obj) return '';
    return Object.keys(obj)
      .filter(function (k) { return obj[k] != null && obj[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(obj[k]) + '"'; })
      .join('');
  }

  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var variant = ({
      primary: 'gp-btn--primary',
      ghost:   'gp-btn--ghost'
    })[o.variant] || '';
    var size = o.size === 'sm' ? 'gp-btn--sm' : '';
    var block = o.block ? 'gp-btn--block' : '';
    var tag = o.href ? 'a' : 'button';

    return '<' + tag + ' class="' + cls('gp-btn', variant, size, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({
      solid:   'gp-tag--solid',
      success: 'gp-tag--success',
      warning: 'gp-tag--warning'
    })[o.variant] || '';
    return '<span class="' + cls('gp-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    var lg = o.size === 'lg' ? 'gp-avatar--lg' : '';
    if (o.src) {
      return '<img class="' + cls('gp-avatar', lg, o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    // 無圖時用首字母
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('gp-avatar', lg, o.className) + '"' +
      ' role="img" aria-label="' + esc(o.name || 'avatar') + '"' +
      attrs(o.attrs) + '>' + esc(initials) + '</span>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';
    if (o.readTime) meta += '<span>·</span><span>' + esc(o.readTime) + '</span>';

    var media = o.image
      ? '<div class="gp-card__media"><img src="' + esc(o.image) + '" alt=""></div>'
      : '';

    var tag = o.href ? 'a' : 'article';
    return '<' + tag + ' class="' + cls('gp-card', o.interactive !== false ? 'gp-card--interactive' : '', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') +
      attrs(o.attrs) + '>' +
        media +
        '<h3 class="gp-card__title">' + esc(o.title) + '</h3>' +
        (meta ? '<div class="gp-card__meta">' + meta + '</div>' : '') +
        (o.excerpt ? '<p class="gp-card__excerpt">' + esc(o.excerpt) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ---------- Breadcrumb ---------- */
  function Breadcrumb(o) {
    o = o || {};
    var items = o.items || [];
    var html = items.map(function (it, i) {
      var last = i === items.length - 1;
      var node = (!last && it.href)
        ? '<a href="' + esc(it.href) + '">' + esc(it.label) + '</a>'
        : '<span>' + esc(it.label) + '</span>';
      return node + (last ? '' : '<span class="gp-breadcrumb__sep">/</span>');
    }).join('');
    return '<nav class="' + cls('gp-breadcrumb', o.className) +
      '" aria-label="' + esc(o.ariaLabel || 'Breadcrumb') + '">' + html + '</nav>';
  }

  /* ---------- Input ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('gp-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>';
  }

  /* ---------- CodeBlock ---------- */
  function CodeBlock(o) {
    o = o || {};
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('gp-code', o.className) + '">' +
      (o.filename ? '<div class="gp-code__bar">' + esc(o.filename) + '</div>' : '') +
      '<pre>' + body + '</pre></div>';
  }

  /* ---------- Divider ---------- */
  function Divider(o) {
    o = o || {};
    return '<hr class="' + cls('gp-divider', o.className) + '">';
  }

  /* ---------- 主題 ---------- */
  var theme = {
    get: function () { return document.documentElement.getAttribute('data-theme') || 'dark'; },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem('gp-theme', mode); } catch (e) {}
      return mode;
    },
    toggle: function () { return this.set(this.get() === 'dark' ? 'light' : 'dark'); },
    /* ⚠ 沒存過偏好時不要硬套預設值。
       強制寫入 data-theme 會蓋掉 @media (prefers-color-scheme)，
       系統設定相反的使用者永遠看不到對應版本。
       沒存過就什麼都不做，交給 CSS 的媒體查詢決定。 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('gp-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;   // 交給系統偏好
    }
  };

  /* ==========================================================
     動畫初始化

     ⚠ 進場動畫預設不掛在元素上（見 tokens/motion.css）。
        animation-fill-mode: backwards + paused 會讓元素永久停在
        opacity: 0 —— JS 沒載入、爬蟲抓頁面、截圖工具跑的時候，
        內容會整段消失。

        所以只有這裡確認環境支援後，才加 .gp-motion-ready
        讓元素進入「等待進場」狀態。

     ⚠ 動畫本身 100% 在 CSS，這裡只負責「什麼時候開始」。
        拿掉這支 JS，頁面仍然完整可用，只是沒有進場效果。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var targets = root.querySelectorAll('.gp-rise, .gp-stagger, [data-gp-animate]');

    /* 減少動態 或 不支援 IO → 直接標記完成，絕不加 motion-ready */
    if (reduced || typeof IntersectionObserver === 'undefined') {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
      return;
    }

    document.documentElement.classList.add('gp-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-started');
        io.unobserve(e.target);
      });
    }, { threshold: opts.threshold || 0.2, rootMargin: opts.rootMargin || '0px 0px -10% 0px' });

    Array.prototype.forEach.call(targets, function (el) { io.observe(el); });

    /* 保險：IO 在某些情境不會回呼（捲動容器內、背景分頁、
       headless 截圖），沒有這道保險內容會永遠隱形 */
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
    }, opts.fallbackDelay || 3000);
  }

  var API = {
    version: '1.1.0',
    Button: Button, Tag: Tag, Avatar: Avatar, Card: Card,
    Breadcrumb: Breadcrumb, Input: Input, CodeBlock: CodeBlock, Divider: Divider,
    theme: theme,
    initMotion: initMotion,
    create: {}
  };

  ['Button','Tag','Avatar','Card','Breadcrumb','Input','CodeBlock','Divider']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.GeistPrecision = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
