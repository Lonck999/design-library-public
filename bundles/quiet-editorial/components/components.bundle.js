/**
 * Quiet Editorial Design System — Components Bundle
 *
 * 減法美學：四套襯線字撐起整個階層，留白比內容多。
 * 零相依，純 vanilla JS。掛在 window.QuietEditorial
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *   <script>QuietEditorial.initMotion();</script>
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  /* ==========================================================
     Nav
     ========================================================== */
  function Nav(o) {
    o = o || {};
    var brand = o.brand
      ? '<a class="qe-nav__brand" href="' + esc(o.href || '#') + '">' + esc(o.brand) + '</a>'
      : '';
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '" data-comp="nav-link">' + esc(l.text) + '</a>';
    }).join('');
    return '<nav class="qe-nav">' + brand + links + '</nav>';
  }

  /* ==========================================================
     Button — 描邊，hover 只降透明度
     ========================================================== */
  function Button(o) {
    o = o || {};
    var c = cls('qe-btn',
      o.variant === 'invert' && 'qe-btn--invert',
      o.variant === 'solid' && 'qe-btn--solid',
      o.className);
    var tag = o.href ? 'a' : 'button';
    var extra = o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"';
    return '<' + tag + ' class="' + c + '" data-comp="button"' + extra + '>'
      + esc(o.text || 'Button') + '</' + tag + '>';
  }

  /* ==========================================================
     Card — 直式圖片，沒有容器
     ========================================================== */
  function Card(o) {
    o = o || {};
    var img = o.image
      ? '<div class="qe-img-zoom"><img class="qe-card__img" src="' + esc(o.image) + '" alt=""></div>'
      : '<div class="qe-card__img"></div>';
    return ''
      + '<a class="qe-card" href="' + esc(o.href || '#') + '">'
      +   img
      +   (o.kicker ? '<div class="qe-card__kicker">' + esc(o.kicker) + '</div>' : '')
      +   '<h3 class="qe-card__title">' + esc(o.title || '') + '</h3>'
      +   (o.meta ? '<div class="qe-card__meta">' + esc(o.meta) + '</div>' : '')
      + '</a>';
  }

  function Grid(items, wide) {
    return '<div class="' + (wide ? 'qe-grid qe-grid--2' : 'qe-grid') + ' qe-stagger">'
      + (items || []).join('') + '</div>';
  }

  /* ==========================================================
     Hero — 大標 + 留白
     ========================================================== */
  function Hero(o) {
    o = o || {};

    /* ⚠ 不要用 `+ (cond ? 'a' + fn() : '')`。
       三元運算子裡的 + 會先求值，'<div…>' + Button() 在某些串接順序下
       會被當成數值運算，畫面上就出現 NaN。先算好各段字串再組。 */
    var kicker = o.kicker
      ? '<div class="qe-card__kicker qe-fade">' + esc(o.kicker) + '</div>' : '';
    var text = o.text
      ? '<div class="qe-text qe-fade" style="margin-top:30px"><p>' + esc(o.text) + '</p></div>' : '';
    var action = '';
    if (o.action) {
      action = '<div class="qe-fade" style="margin-top:40px">'
        + Button({ text: o.action.text, href: o.action.href })
        + '</div>';
    }

    return [
      '<section class="qe-section--loose">',
        '<div class="qe-container">',
          kicker,
          '<h1 class="qe-display qe-fade" style="max-width:' + esc(o.width || '20ch') + '">',
            esc(o.title || ''),
          '</h1>',
          text, action,
        '</div>',
      '</section>'
    ].join('');
  }

  /* ==========================================================
     其餘小元件
     ========================================================== */
  function Prose(html, longform) {
    return '<div class="qe-prose' + (longform ? ' qe-longform' : '') + '" data-comp="panel">'
      + (html || '') + '</div>';
  }

  function Quote(text, cite) {
    return '<blockquote class="qe-quote qe-fade">' + esc(text)
      + (cite ? '<footer>' + esc(cite) + '</footer>' : '') + '</blockquote>';
  }

  function Figure(o) {
    o = o || {};
    return '<figure class="qe-figure qe-fade">'
      + (o.image ? '<img src="' + esc(o.image) + '" alt="' + esc(o.alt || '') + '">'
                 : '<div style="aspect-ratio:16/9;background:var(--color-surface-2)"></div>')
      + (o.caption ? '<figcaption>' + esc(o.caption) + '</figcaption>' : '')
      + '</figure>';
  }

  function Tag(o) {
    o = typeof o === 'string' ? { text: o } : (o || {});
    return '<a class="qe-tag" href="' + esc(o.href || '#') + '">' + esc(o.text) + '</a>';
  }
  function Tags(list) {
    return '<div class="qe-tags">' + (list || []).map(Tag).join('') + '</div>';
  }

  function Input(o) {
    o = o || {};
    return '<input class="qe-input" data-comp="input" type="' + esc(o.type || 'text')
      + '" placeholder="' + esc(o.placeholder || '') + '">';
  }

  function Rule() { return '<hr class="qe-rule">'; }

  /* ==========================================================
     Drawer — 這套系統唯一的浮層語彙

     ⚠ 樣式來源是原站第一方 CSS 的 .MiniCart / .MiniCart--overlay
        （516px 寬、右側固定、z-50、白底、translateX 推出畫面外），
        不是 interactive.json（那筆已判定為誤判）。

     ⚠⚠ 字串一律先算好各段再用陣列 join。
        不要寫 `'<div>' + (cond ? 'x' + fn() : '')` ——
        AGENT-LESSONS 第 17 條：三元運算子裡的 + 會讓串接被當成
        數值運算，畫面上印出 NaN。
     ========================================================== */
  function Drawer(o) {
    o = o || {};
    var open = o.open ? ' is-open' : '';
    var head = '';
    if (o.title) {
      head = '<div class="qe-drawer__head"><span class="qe-label">'
        + esc(o.title) + '</span></div>';
    }
    var body = '<div class="qe-drawer__body">' + (o.html || '') + '</div>';
    return [
      '<div class="qe-drawer-overlay' + open + '" data-comp="drawer-overlay"></div>',
      '<aside class="qe-drawer' + open + '" data-comp="drawer" aria-hidden="'
        + (o.open ? 'false' : 'true') + '">',
        head,
        body,
      '</aside>'
    ].join('');
  }

  /* 導覽面板：從上方滑入的滿版底色（實測 .SiteNav__background #F2F2F2）*/
  function NavPanel(o) {
    o = o || {};
    var open = o.open ? ' is-open' : '';
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '" data-comp="nav-link">'
        + esc(l.text) + '</a>';
    }).join('');
    return [
      '<div class="qe-navpanel' + open + '" data-comp="navpanel" aria-hidden="'
        + (o.open ? 'false' : 'true') + '">',
        '<div class="qe-container qe-navpanel__inner">',
          links,
        '</div>',
      '</div>'
    ].join('');
  }

  /* ==========================================================
     主題切換

     ⚠ 原站沒有深色模式，這是 bundle 補的。
        這套系統的深色模式特別難做 —— 它的識別來自大量留白，
        而黑底不會給人「空」的感覺。所以底色用 #16161A 而非純黑。
     ========================================================== */
  var theme = {
    KEY: 'qe-theme',
    get: function () {
      return document.documentElement.getAttribute('data-theme')
        || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches
            ? 'dark' : 'light');
    },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
    },
    toggle: function () { theme.set(theme.get() === 'dark' ? 'light' : 'dark'); },
    restore: function () {
      var saved;
      try { saved = localStorage.getItem(theme.KEY); } catch (e) {}
      if (saved) document.documentElement.setAttribute('data-theme', saved);
    }
  };

  /* ==========================================================
     動畫初始化

     ⚠ 進場動畫預設不掛在元素上（見 tokens/motion.css）。
        backwards + paused 會讓元素永久停在 opacity: 0。
        只有這裡確認環境後才加 .qe-motion-ready。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targets = [].slice.call(root.querySelectorAll('.qe-fade, .qe-stagger'));

    if (reduced || !window.IntersectionObserver || !targets.length) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    document.documentElement.classList.add('qe-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { io.observe(el); });

    /* 保險：3 秒後仍未觸發就直接顯示 */
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
    }, 3000);
  }

  var API = {
    version: '1.0.0',
    Nav: Nav, Button: Button, Card: Card, Grid: Grid, Hero: Hero,
    Prose: Prose, Quote: Quote, Figure: Figure,
    Tag: Tag, Tags: Tags, Input: Input, Rule: Rule,
    Drawer: Drawer, NavPanel: NavPanel,
    theme: theme,
    initMotion: initMotion,
    create: function (name, opts) {
      if (typeof API[name] === 'function') return API[name](opts);
      throw new Error('QuietEditorial: 沒有元件 ' + name);
    },
    components: ['Nav','Button','Card','Grid','Hero','Prose','Quote','Figure','Tag','Tags','Input','Rule','Drawer','NavPanel']
  };

  global.QuietEditorial = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
