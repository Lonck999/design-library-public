/**
 * Pixel Quest Design System — Components Bundle
 *
 * 像素字只給標題，內文交給無襯線。
 * 零相依，純 vanilla JS。掛在 window.PixelQuest
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *   <script>PixelQuest.theme.restore(); PixelQuest.initMotion();</script>
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  /* ==========================================================
     Topbar
     ========================================================== */
  function Topbar(o) {
    o = o || {};
    var brand = o.brand
      ? '<a class="pq-topbar__brand" href="' + esc(o.href || '#') + '">' + esc(o.brand) + '</a>'
      : '';
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '">' + esc(l.text) + '</a>';
    }).join('');
    var right = o.action ? Button({ text: o.action.text, href: o.action.href, size: 'sm' }) : '';
    return '<header class="pq-topbar">' + brand
      + '<nav class="pq-nav">' + links + '</nav>' + right + '</header>';
  }

  /* ==========================================================
     Button —— 像素切角 + 硬邊落影
     ========================================================== */
  function Button(o) {
    o = typeof o === 'string' ? { text: o } : (o || {});
    var label = o.text == null ? 'Button' : String(o.text);
    /* ⚠ 自動偵測中日韓字元。
       Press Start 2P 沒有這些字符，會 fallback 成系統字，
       但字寬計算仍沿用像素字規則 —— 字元會疊在一起。
       與其要求使用者記得加 class，不如自己判斷。 */
    var hasCJK = /[\u3000-\u303F\u3040-\u30FF\u4E00-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(label);
    var c = cls('pq-btn',
      o.variant === 'gold' && 'pq-btn--gold',
      o.variant === 'ghost' && 'pq-btn--ghost',
      o.size === 'sm' && 'pq-btn--sm',
      (hasCJK || o.cjk) && 'pq-btn--cjk',
      o.className);
    var tag = o.href ? 'a' : 'button';
    var attr = o.href
      ? ' href="' + esc(o.href) + '"'
      : ' type="' + esc(o.type || 'button') + '"';
    return '<' + tag + ' class="' + c + '" data-comp="button"' + attr + '>'
      + esc(label) + '</' + tag + '>';
  }

  /* ==========================================================
     Card
     ========================================================== */
  function Card(o) {
    o = o || {};
    var img = o.image
      ? '<img class="pq-card__img" src="' + esc(o.image) + '" alt="">'
      : '<div class="pq-card__img"></div>';

    /* ⚠ 不要用 `+ (cond ? 'a' + fn() : '')` ——
       三元運算子裡的 + 會先求值，字串串接被當成數值運算，畫面印出 NaN。
       先算好各段再組。 */
    var desc = o.desc
      ? '<p class="pq-card__desc">' + esc(o.desc) + '</p>' : '';
    var foot = '';
    if (o.level || o.meta) {
      var badge = o.level ? Badge({ text: o.level, level: o.level }) : '';
      var meta = o.meta
        ? '<span class="pq-label">' + esc(o.meta) + '</span>' : '';
      foot = '<div class="pq-card__foot">' + badge + meta + '</div>';
    }

    return [
      '<a class="pq-card" data-comp="card" href="' + esc(o.href || '#') + '">',
        img,
        '<div class="pq-card__body">',
          '<h3 class="pq-card__title">' + esc(o.title || '') + '</h3>',
          desc, foot,
        '</div>',
      '</a>'
    ].join('');
  }

  function Grid(items) {
    return '<div class="pq-grid pq-stagger">' + (items || []).join('') + '</div>';
  }

  /* ==========================================================
     Badge / Chip
     ========================================================== */
  function Badge(o) {
    o = typeof o === 'string' ? { text: o } : (o || {});
    var lv = String(o.level || '').toLowerCase();
    var c = cls('pq-badge',
      lv === 'beginner' && 'pq-badge--beginner',
      lv === 'intermediate' && 'pq-badge--intermediate',
      lv === 'advanced' && 'pq-badge--advanced');
    return '<span class="' + c + '">' + esc(o.text || '') + '</span>';
  }

  function Chip(o) {
    o = typeof o === 'string' ? { text: o } : (o || {});
    return '<button class="pq-chip" aria-selected="'
      + (o.selected ? 'true' : 'false') + '">' + esc(o.text || '') + '</button>';
  }
  function Chips(list) {
    return '<div class="pq-chips">' + (list || []).map(Chip).join('') + '</div>';
  }

  /* ==========================================================
     Progress —— 分段方塊（遊戲的經驗值條）
     ========================================================== */
  function Progress(o) {
    o = o || {};
    var total = o.total || 10;
    var done = Math.max(0, Math.min(total, o.value || 0));
    var on = o.variant === 'gold' ? 'pq-progress__seg pq-progress__seg--gold'
                                  : 'pq-progress__seg pq-progress__seg--on';
    var segs = '';
    for (var i = 0; i < total; i++) {
      segs += '<div class="' + (i < done ? on : 'pq-progress__seg') + '"></div>';
    }
    return '<div class="pq-progress" role="progressbar" aria-valuenow="' + done
      + '" aria-valuemin="0" aria-valuemax="' + total + '">' + segs + '</div>';
  }

  /* ==========================================================
     Stat —— 數值顯示
     ========================================================== */
  function Stat(o) {
    o = o || {};
    return '<div class="pq-stat">'
      + '<span class="pq-stat__value">' + esc(o.value == null ? '0' : o.value) + '</span>'
      + '<span class="pq-stat__label">' + esc(o.label || '') + '</span>'
      + '</div>';
  }

  /* ==========================================================
     Hero
     ========================================================== */
  function Hero(o) {
    o = o || {};
    var kicker = o.kicker
      ? '<div class="pq-label pq-rise">' + esc(o.kicker) + '</div>' : '';
    var text = o.text
      ? '<p class="pq-text pq-rise" style="margin-top:16px">' + esc(o.text) + '</p>' : '';
    var action = '';
    if (o.action) {
      action = '<div class="pq-rise" style="margin-top:32px">'
        + Button({ text: o.action.text, href: o.action.href, variant: o.action.variant })
        + '</div>';
    }
    return [
      '<section class="' + (o.sky ? 'pq-hero pq-hero--sky' : 'pq-hero') + '">',
        '<div class="pq-container">',
          kicker,
          '<h1 class="pq-display pq-rise" style="margin-top:12px">'
            + esc(o.title || '') + '</h1>',
          text, action,
        '</div>',
      '</section>'
    ].join('');
  }

  /* ==========================================================
     其餘小元件
     ========================================================== */
  function Panel(html) {
    return '<div class="pq-panel" data-comp="panel">' + (html || '') + '</div>';
  }
  function Input(o) {
    o = o || {};
    return '<input class="pq-input" data-comp="input" type="' + esc(o.type || 'text')
      + '" placeholder="' + esc(o.placeholder || '') + '">';
  }
  function Dot(o) {
    o = o || {};
    return '<span class="' + (o.white ? 'pq-dot pq-dot--white' : 'pq-dot') + '"></span>';
  }

  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定成淺色的使用者永遠看到深色版。
     ========================================================== */
  var theme = {
    KEY: 'pq-theme',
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
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return theme.set(s);
      return null;   // 交給系統偏好
    },
    reset: function () {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
    }
  };

  /* ==========================================================
     動畫初始化

     ⚠ 進場動畫預設不掛在元素上（見 tokens/motion.css）。
        backwards + paused 會讓元素永久停在 opacity: 0。
        只有這裡確認環境後才加 .pq-motion-ready。
     ========================================================== */
  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var targets = [].slice.call(root.querySelectorAll('.pq-rise, .pq-stagger'));

    if (reduced || !window.IntersectionObserver || !targets.length) {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    document.documentElement.classList.add('pq-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-visible');
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

    targets.forEach(function (el) { io.observe(el); });

    /* 保險：3 秒後仍未觸發就直接顯示 */
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('is-visible'); });
    }, 3000);
  }

  /* 篩選籤：點選切換 */
  function initChips(root) {
    (root || document).querySelectorAll('.pq-chips').forEach(function (group) {
      group.addEventListener('click', function (e) {
        var chip = e.target.closest('.pq-chip');
        if (!chip) return;
        group.querySelectorAll('.pq-chip').forEach(function (c) {
          c.setAttribute('aria-selected', String(c === chip));
        });
      });
    });
  }

  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }

  var API = {
    version: '1.0.0',
    theme: theme,
    Topbar: Topbar, Button: Button, Card: Card, Grid: Grid,
    Badge: Badge, Chip: Chip, Chips: Chips, Progress: Progress,
    Stat: Stat, Hero: Hero, Panel: Panel, Input: Input, Dot: Dot,
    initMotion: initMotion,
    initChips: initChips,
    create: {},
    components: ['Topbar','Button','Card','Grid','Badge','Chip','Chips',
                 'Progress','Stat','Hero','Panel','Input','Dot']
  };

  API.components.forEach(function (n) {
    API.create[n] = function (o) { return toNode(API[n](o)); };
  });

  global.PixelQuest = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
