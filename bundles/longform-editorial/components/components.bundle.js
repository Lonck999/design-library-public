/**
 * Longform Editorial Design System — Components Bundle
 *
 * 雜誌式長文排版。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.LongformEditorial
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *   <script>
 *     document.querySelector('#app').innerHTML =
 *       LongformEditorial.Button({ text: 'Help Us Fund More Stories' });
 *     LongformEditorial.initMotion();
 *   </script>
 */
(function (global) {
  'use strict';

  /* ---------- 小工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; })
      .join('');
  }

  /* ==========================================================
     Nav — 斜體襯線導覽
     ========================================================== */
  function Nav(o) {
    o = o || {};
    var brand = o.brand ? '<a class="le-nav__brand" href="' + esc(o.href || '#') + '">'
      + esc(o.brand) + '</a>' : '';
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '" data-comp="nav-link">' + esc(l.text) + '</a>';
    }).join('');
    var action = o.action
      ? Button({ text: o.action.text, href: o.action.href, size: 'sm' })
      : '';
    return '<nav class="le-nav">' + brand + links + action + '</nav>';
  }

  /* ==========================================================
     Button — 紅底白字，斜體襯線
     ========================================================== */
  function Button(o) {
    o = o || {};
    var c = cls('le-btn',
      o.variant === 'ghost' && 'le-btn--ghost',
      o.size === 'sm' && 'le-btn--sm',
      o.className);
    var tag = o.href ? 'a' : 'button';
    var extra = o.href ? { href: o.href } : { type: o.type || 'button' };
    return '<' + tag + ' class="' + c + '" data-comp="button"' + attrs(extra) + '>'
      + esc(o.text || 'Button') + '</' + tag + '>';
  }

  /* ==========================================================
     Hero — 純黑底，一頁最多一處
     ========================================================== */
  function Hero(o) {
    o = o || {};
    var media = o.image
      ? '<img class="le-img" src="' + esc(o.image) + '" alt="' + esc(o.imageAlt || '') + '">'
      : '<div style="aspect-ratio:4/3;background:#222"></div>';

    /* ⚠ 不要用 `+ (cond ? 'a' + fn() : '')` 這種寫法。
       三元運算子裡的 + 會先被求值，'<div…>' + Button() 在某些串接
       順序下會被當成數值運算，畫面上就出現 NaN。
       改成先算好各段字串再組。 */
    var kicker = o.kicker
      ? '<div class="le-card__kicker">' + esc(o.kicker) + '</div>' : '';
    var dek = o.dek
      ? '<p class="le-dek le-fade" style="margin-top:20px">' + esc(o.dek) + '</p>' : '';
    var byline = o.byline
      ? '<p class="le-byline" style="margin-top:12px">' + esc(o.byline) + '</p>' : '';
    var action = '';
    if (o.action) {
      action = '<div style="margin-top:32px">'
        + Button({ text: o.action.text, href: o.action.href })
        + '</div>';
    }

    return [
      '<section class="le-hero" data-comp="card">',
        '<div class="le-container">',
          '<div class="le-hero__grid">',
            '<div>',
              kicker,
              '<h1 class="le-display le-fade">' + esc(o.title || '') + '</h1>',
              dek, byline, action,
            '</div>',
            '<div>' + media + '</div>',
          '</div>',
        '</div>',
      '</section>'
    ].join('');
  }

  /* ==========================================================
     Card — 文章卡，沒有邊框與陰影
     ========================================================== */
  function Card(o) {
    o = o || {};
    var img = o.image
      ? '<img class="le-card__img" src="' + esc(o.image) + '" alt="">'
      : '<div class="le-card__img"></div>';
    return ''
      + '<a class="le-card le-fade" href="' + esc(o.href || '#') + '">'
      +   img
      +   (o.kicker ? '<div class="le-card__kicker">' + esc(o.kicker) + '</div>' : '')
      +   '<h3 class="le-card__title">' + esc(o.title || '') + '</h3>'
      +   (o.dek ? '<p class="le-dek" style="font-size:16px;margin:0 0 8px">' + esc(o.dek) + '</p>' : '')
      +   (o.meta ? '<div class="le-card__meta">' + esc(o.meta) + '</div>' : '')
      + '</a>';
  }

  function Grid(items) {
    return '<div class="le-grid">' + (items || []).join('') + '</div>';
  }

  /* ==========================================================
     Prose — 內文容器（20px / 1.6 / 40rem）
     ========================================================== */
  function Prose(html) {
    return '<div class="le-prose" data-comp="panel">' + (html || '') + '</div>';
  }

  function PullQuote(text, cite) {
    return '<blockquote class="le-pullquote">' + esc(text)
      + (cite ? '<footer class="le-byline" style="margin-top:12px">— ' + esc(cite) + '</footer>' : '')
      + '</blockquote>';
  }

  function Tag(o) {
    o = typeof o === 'string' ? { text: o } : (o || {});
    return '<a class="le-tag" href="' + esc(o.href || '#') + '">' + esc(o.text) + '</a>';
  }

  function Input(o) {
    o = o || {};
    return '<input class="le-input" data-comp="input" type="' + esc(o.type || 'text')
      + '" placeholder="' + esc(o.placeholder || '') + '"'
      + (o.value ? ' value="' + esc(o.value) + '"' : '') + '>';
  }

  function Rule() { return '<hr class="le-rule">'; }

  /* ==========================================================
     主題切換

     ⚠ 原站沒有深色模式，這是 bundle 補的。
        **文字用的**紅在深色模式提亮到 #FF6B6B（#121212 上 6.75 ✓AA），
        但**底色用的**紅（--color-primary-surface）維持 #CC0000 不變 ——
        提亮後當按鈕底配白字只剩 3.41，不到 AA。
     ========================================================== */
  var theme = {
    KEY: 'le-theme',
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
        backwards + paused 會讓元素永久停在 opacity: 0 ——
        JS 沒載入時內容整段消失。
        只有這裡確認環境支援後，才加上 .le-motion-ready。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targets = [].slice.call(root.querySelectorAll('.le-fade'));

    /* 不支援或使用者要求減少動態 → 直接顯示，絕不加 motion-ready */
    if (reduced || !window.IntersectionObserver || !targets.length) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    document.documentElement.classList.add('le-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { io.observe(el); });

    /* 保險：3 秒後仍未觸發就直接顯示 —— 不讓內容被動畫困住 */
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
    }, 3000);
  }

  /* 圖片載入後淡入 */
  function initImages(root) {
    var imgs = [].slice.call((root || document).querySelectorAll('.le-img'));
    imgs.forEach(function (img) {
      if (img.complete) { img.dataset.loaded = 'true'; return; }
      img.addEventListener('load', function () { img.dataset.loaded = 'true'; }, { once: true });
    });
  }

  /* ==========================================================
     Search — 就地展開，不是浮層

     ⚠ 這是複驗過的真實行為（見 components.css 第 10 節）：
        原站的搜尋是 `visibility` 切換的就地表單，
        `probe-interactive` 抓到的「Tooltip」是誤判。

     ⚠⚠ 字串一律先算好各段再用陣列 join。
        AGENT-LESSONS 第 17 條：`'<div>' + (cond ? 'x' + fn() : '')`
        會讓串接被當成數值運算，畫面上印出 NaN。
     ========================================================== */
  function Search(o) {
    o = o || {};
    var open = o.open ? ' is-open' : '';
    var label = esc(o.label || 'Search');
    var placeholder = esc(o.placeholder || 'Search Longreads');
    var action = esc(o.action || '/');
    return [
      '<div class="le-search' + open + '" data-comp="search">',
        '<button type="button" class="le-search__toggle" aria-expanded="'
          + (o.open ? 'true' : 'false') + '" aria-label="' + label + '">',
          label,
        '</button>',
        '<form class="le-search__form" role="search" action="' + action + '" method="get">',
          '<input type="search" name="s" placeholder="' + placeholder + '" aria-label="'
            + label + '">',
          '<button type="submit" aria-label="' + label + '">&#9906;</button>',
        '</form>',
      '</div>'
    ].join('');
  }

  /* Lightbox — 全站唯一用陰影的地方 */
  function Lightbox(o) {
    o = o || {};
    var open = o.open ? ' is-open' : '';
    var title = '';
    if (o.title) {
      title = '<h2 class="le-h3" style="margin-bottom:16px">' + esc(o.title) + '</h2>';
    }
    var body = o.html || '';
    return [
      '<div class="le-lightbox' + open + '" data-comp="panel" aria-hidden="'
        + (o.open ? 'false' : 'true') + '">',
        '<div class="le-lightbox__panel">',
          title,
          body,
        '</div>',
      '</div>'
    ].join('');
  }

  var API = {
    version: '1.0.0',
    Nav: Nav, Button: Button, Hero: Hero, Card: Card, Grid: Grid,
    Prose: Prose, PullQuote: PullQuote, Tag: Tag, Input: Input, Rule: Rule,
    Search: Search, Lightbox: Lightbox,
    theme: theme,
    initMotion: initMotion,
    initImages: initImages,
    create: function (name, opts) {
      if (typeof API[name] === 'function') return API[name](opts);
      throw new Error('LongformEditorial: 沒有元件 ' + name);
    },
    components: ['Nav','Button','Hero','Card','Grid','Prose','PullQuote','Tag','Input','Rule','Search','Lightbox']
  };

  global.LongformEditorial = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
