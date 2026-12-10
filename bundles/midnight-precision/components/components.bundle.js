/**
 * Midnight Precision Design System — Components Bundle
 *
 * 暗黑科技：近黑底、1px inset 描邊分層、超緊字距的巨大標題。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.MidnightPrecision
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = MidnightPrecision.Button({ label: 'Sign up', variant: 'primary' });
 *
 * 元件：Panel, Card, Button, Tag, Avatar, Avatars, Input, Textarea, Field,
 *       Nav, Topbar, Breadcrumb, Figure, CodeBlock, List, Row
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
  function nextId(p) { return (p || 'mp') + '-' + (++uid); }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    var v = cls(o.top && 'mp-panel--top', o.size === 'lg' && 'mp-panel--lg');
    return '<div class="' + cls('mp-panel', v, o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';

    var tag = o.href ? 'a' : 'article';
    var interactive = o.interactive !== false ? 'mp-card--interactive' : '';
    return '<' + tag + ' class="' + cls('mp-card', interactive, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
        '<h3 class="mp-card__title">' + esc(o.title) + '</h3>' +
        (meta ? '<div class="mp-card__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="mp-card__body">' + esc(o.body) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'mp-btn--primary', ghost: 'mp-btn--ghost' })[o.variant] || '';
    var size = o.size === 'sm' ? 'mp-btn--sm' : '';
    var block = o.block ? 'mp-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('mp-btn', v, size, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ solid: 'mp-tag--solid', ok: 'mp-tag--ok',
               warn: 'mp-tag--warn', error: 'mp-tag--error' })[o.variant] || '';
    return '<span class="' + cls('mp-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      (o.dot ? '<span class="mp-dot"></span>' : '') + esc(o.label) + '</span>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    var lg = o.size === 'lg' ? 'mp-avatar--lg' : '';
    if (o.src) {
      return '<img class="' + cls('mp-avatar', lg, o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('mp-avatar', lg, o.className) + '" role="img" aria-label="' +
      esc(o.name || 'avatar') + '"' + attrs(o.attrs) + '>' + esc(initials) + '</span>';
  }

  /** 疊加顯示多個頭像 */
  function Avatars(o) {
    o = o || {};
    return '<span class="' + cls('mp-avatars', o.className) + '">' +
      (o.items || []).map(function (it) { return Avatar(it); }).join('') + '</span>';
  }

  /* ---------- Input / Textarea / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('mp-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }

  function Textarea(o) {
    o = o || {};
    return '<textarea class="' + cls('mp-textarea', o.className) + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      ' rows="' + (o.rows || 4) + '"' +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.value || '') + '</textarea>';
  }

  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var el = o.multiline
      ? Textarea({ id: id, name: o.name, rows: o.rows, placeholder: o.placeholder, value: o.value })
      : Input({ id: id, type: o.type, name: o.name, value: o.value,
                placeholder: o.placeholder, disabled: o.disabled });
    return '<div class="' + cls('mp-field', o.className) + '">' +
      '<label class="mp-label" for="' + id + '">' + esc(o.label) + '</label>' + el + '</div>';
  }

  /* ---------- Nav / Topbar ---------- */
  function Nav(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return '<a href="' + esc(it.href || '#') + '"' +
        (it.current ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a>';
    }).join('');
    return '<nav class="' + cls('mp-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '"' + attrs(o.attrs) + '>' + items + '</nav>';
  }

  function Topbar(o) {
    o = o || {};
    return '<header class="' + cls('mp-topbar', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</header>';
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
      return '<li>' + node + (last ? '' : '<span aria-hidden="true">/</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('mp-breadcrumb', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- Figure ---------- */
  function Figure(o) {
    o = o || {};
    return '<figure class="' + cls('mp-figure', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : (o.src ? '<img src="' + esc(o.src) + '" alt="' + esc(o.alt || '') + '">' : '')) +
      (o.caption ? '<figcaption class="mp-figure__caption">' + esc(o.caption) + '</figcaption>' : '') +
      '</figure>';
  }

  /* ---------- CodeBlock ---------- */
  function CodeBlock(o) {
    o = o || {};
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('mp-code', o.className) + '">' +
      (o.filename ? '<div class="mp-code__bar">' + esc(o.filename) + '</div>' : '') +
      '<pre>' + body + '</pre></div>';
  }

  /* ---------- List / Row（高密度資訊列） ---------- */
  function Row(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'div';
    var right = '';
    if (o.tag) right += Tag({ label: o.tag, variant: o.tagVariant, dot: o.dot });
    if (o.meta) right += '<span class="mp-row__id">' + esc(o.meta) + '</span>';
    if (o.avatar) right += Avatar({ name: o.avatar });
    return '<' + tag + ' class="' + cls('mp-row', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      (o.id ? '<span class="mp-row__id">' + esc(o.id) + '</span>' : '') +
      '<span class="mp-row__title">' + esc(o.title) + '</span>' +
      (right ? '<span class="mp-row__right">' + right + '</span>' : '') +
      '</' + tag + '>';
  }

  function List(o) {
    o = o || {};
    return '<div class="' + cls('mp-list', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.items || []).map(Row).join('') + '</div>';
  }

  /* ==========================================================
     動畫初始化

     ⚠ 進場動畫（.mp-reveal / .mp-rise / .mp-stagger）預設不掛在
        元素上。animation-fill-mode: backwards + paused 會讓元素
        永久停在 opacity: 0 或 clip-path: inset(0 100% 0 0) ——
        JS 沒載入、爬蟲抓頁面、截圖工具跑的時候內容會整段消失。

        只有這裡確認環境支援後，才加 .mp-motion-ready。

     ⚠ 動畫本身 100% 在 CSS，這裡只負責「什麼時候開始」。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var targets = root.querySelectorAll(
      '.mp-reveal, .mp-rise, .mp-stagger, [data-mp-animate]');

    if (reduced || typeof IntersectionObserver === 'undefined') {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
      return;
    }

    document.documentElement.classList.add('mp-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-started');
        io.unobserve(e.target);
      });
    }, { threshold: opts.threshold || 0.2, rootMargin: opts.rootMargin || '0px 0px -10% 0px' });

    Array.prototype.forEach.call(targets, function (el) { io.observe(el); });

    /* 保險：IO 在捲動容器內／背景分頁／headless 截圖時不一定回呼 */
    setTimeout(function () {
      Array.prototype.forEach.call(targets, function (el) {
        el.classList.add('is-started');
      });
    }, opts.fallbackDelay || 3000);
  }

  /** 產生點陣網格（避免手寫上百個 <i>） */
  function DotGrid(o) {
    o = o || {};
    var n = o.count || 96;
    var cols = o.cols || 24;
    var dots = new Array(n + 1).join('<i></i>');
    return '<div class="' + cls('mp-grid', o.className) + '" aria-hidden="true"' +
      ' style="--mp-grid-cols:' + cols + '">' + dots + '</div>';
  }


  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: 'mp-theme',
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

  /* ---------- SurfaceFx: Grain + Shine ----------
     來源：probe-interactive 2026-08-29 的兩個 looksReal: true 元件，
     並回 captures/linear/styles.css 查證確認是原站第一方樣式
     （.SPbJba_grain / .SPbJba_grainSubtle / .WS84WW_grainOverlay /
       .Fzcv4W_shine / .WS84WW_shine）。

     Grain  = 顆粒疊層（mix-blend-mode: overlay，256px 平鋪）
     Shine  = 跟著游標走的 1px 邊框高光（radial-gradient 遮罩） */
  function SurfaceFx(o) {
    o = o || {};
    var inner = o.raw ? (o.content || '') : esc(o.content || '');
    return '<div class="' + cls('mp-surface-fx', o.className) + '"' + attrs(o.attrs) + '>' +
      inner +
      (o.grain === false ? '' : '<div class="mp-grain" aria-hidden="true"></div>') +
      (o.shine === false ? '' : '<div class="mp-shine" aria-hidden="true"></div>') +
      '</div>';
  }
  /* 讓 .mp-shine 的高光跟著游標。
     ⚠ prefers-reduced-motion 時不綁，高光固定在中央（CSS 已處理）。 */
  SurfaceFx.bind = function (root) {
    if (typeof document === 'undefined') return;
    if (window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var scope = root || document;
    var hosts = scope.querySelectorAll('.mp-surface-fx');
    Array.prototype.forEach.call(hosts, function (host) {
      var shine = host.querySelector('.mp-shine');
      if (!shine) return;
      host.addEventListener('pointermove', function (e) {
        var r = host.getBoundingClientRect();
        shine.style.setProperty('--mask-x', (e.clientX - r.left) + 'px');
        shine.style.setProperty('--mask-y', (e.clientY - r.top) + 'px');
      });
      host.addEventListener('pointerleave', function () {
        shine.style.setProperty('--mask-x', '50%');
        shine.style.setProperty('--mask-y', '50%');
      });
    });
  };

  var API = {
    version: '1.2.0',
    theme: theme,
    Panel: Panel, Card: Card, Button: Button, Tag: Tag,
    Avatar: Avatar, Avatars: Avatars,
    Input: Input, Textarea: Textarea, Field: Field,
    Nav: Nav, Topbar: Topbar, Breadcrumb: Breadcrumb,
    Figure: Figure, CodeBlock: CodeBlock, List: List, Row: Row,
    DotGrid: DotGrid, SurfaceFx: SurfaceFx, initMotion: initMotion,
    create: {}
  };

  ['Panel','Card','Button','Tag','Avatar','Avatars','Input','Textarea','Field',
   'Nav','Topbar','Breadcrumb','Figure','CodeBlock','List','Row','DotGrid','SurfaceFx']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.MidnightPrecision = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
