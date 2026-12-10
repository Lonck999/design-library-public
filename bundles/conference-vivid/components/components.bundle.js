/**
 * Conference Vivid Design System — Components Bundle
 *
 * 活潑的研討會／活動站。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.ConferenceVivid
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = ConferenceVivid.Button({ label: '立即報名', variant: 'primary' });
 *   ConferenceVivid.initMotion();   // 啟用進場動畫與路徑描繪
 *
 * 元件：Card, Speaker, Button, Tag, Slot, Schedule, Ticket,
 *       Nav, Topbar, Sponsor, Input, Field, HeroGradient
 *
 * 動畫：initMotion() 一次搞定觸發、路徑長度計算、reduced-motion 降級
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
  function nextId(p) { return (p || 'cv') + '-' + (++uid); }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var v = o.variant === 'gradient' ? 'cv-card--gradient' : '';
    var inter = o.href || o.interactive ? 'cv-card--interactive' : '';
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';

    var tag = o.href ? 'a' : 'article';
    return '<' + tag + ' class="' + cls('cv-card', v, inter, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
        (o.title ? '<h3 class="cv-card__title">' + esc(o.title) + '</h3>' : '') +
        (meta ? '<div class="cv-card__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="cv-card__body">' + esc(o.body) + '</p>' : '') +
        (o.raw ? o.content : '') +
      '</' + tag + '>';
  }

  /* ---------- Speaker ---------- */
  function Speaker(o) {
    o = o || {};
    var photo = o.src
      ? '<img src="' + esc(o.src) + '" alt="' + esc(o.name || '') + '">'
      : esc((o.name || '?').trim().slice(0, 1).toUpperCase());
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="' + cls('cv-speaker', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      '<div class="cv-speaker__photo">' + photo + '</div>' +
      '<p class="cv-speaker__name">' + esc(o.name) + '</p>' +
      (o.title ? '<p class="cv-speaker__title">' + esc(o.title) + '</p>' : '') +
      '</' + tag + '>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'cv-btn--primary', ticket: 'cv-btn--ticket',
               ghost: 'cv-btn--ghost' })[o.variant] || '';
    var size = o.size === 'sm' ? 'cv-btn--sm' : '';
    var block = o.block ? 'cv-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('cv-btn', v, size, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ primary: 'cv-tag--primary', accent: 'cv-tag--accent',
               outline: 'cv-tag--outline' })[o.variant] || '';
    return '<span class="' + cls('cv-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Slot / Schedule ---------- */
  function Slot(o) {
    o = o || {};
    var brk = o.type === 'break' ? 'cv-slot--break' : '';
    var tags = (o.tags || []).map(function (t) {
      return typeof t === 'string' ? Tag({ label: t }) : Tag(t);
    }).join('');
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="' + cls('cv-slot', brk, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      '<span class="cv-slot__time">' + esc(o.time) + '</span>' +
      '<div class="cv-slot__main">' +
        '<p class="cv-slot__title">' + esc(o.title) + '</p>' +
        (o.speaker ? '<p class="cv-slot__speaker">' + esc(o.speaker) + '</p>' : '') +
      '</div>' +
      '<span class="cv-slot__right">' + tags + '</span>' +
      '</' + tag + '>';
  }

  function Schedule(o) {
    o = o || {};
    return '<div class="' + cls('cv-schedule', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.items || []).map(Slot).join('') + '</div>';
  }

  /* ---------- Ticket ---------- */
  function Ticket(o) {
    o = o || {};
    var feat = o.featured ? 'cv-ticket--featured' : '';
    var list = (o.features || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('');
    return '<div class="' + cls('cv-ticket', feat, o.className) + '"' + attrs(o.attrs) + '>' +
      (o.tag ? Tag({ label: o.tag, variant: o.featured ? 'outline' : 'accent' }) +
        '<div style="height:var(--space-sm)"></div>' : '') +
      '<p class="cv-ticket__name">' + esc(o.name) + '</p>' +
      '<p class="cv-ticket__price">' + esc(o.price) + '</p>' +
      (list ? '<ul class="cv-ticket__list">' + list + '</ul>' : '') +
      '<div style="margin-top:auto">' +
        Button({ label: o.cta || '選擇這張', variant: o.featured ? '' : 'primary',
                 block: true, href: o.href }) +
      '</div></div>';
  }

  /* ---------- Nav / Topbar ---------- */
  function Nav(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return '<a href="' + esc(it.href || '#') + '"' +
        (it.current ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</a>';
    }).join('');
    return '<nav class="' + cls('cv-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '"' + attrs(o.attrs) + '>' + items + '</nav>';
  }

  function Topbar(o) {
    o = o || {};
    return '<header class="' + cls('cv-topbar', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</header>';
  }

  /* ---------- Sponsor ---------- */
  function Sponsor(o) {
    o = o || {};
    var inner = o.src
      ? '<img src="' + esc(o.src) + '" alt="' + esc(o.name || '') + '">'
      : esc(o.name);
    var tag = o.href ? 'a' : 'div';
    return '<' + tag + ' class="' + cls('cv-sponsor', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '" target="_blank" rel="noopener"' : '') +
      attrs(o.attrs) + '>' + inner + '</' + tag + '>';
  }

  function Sponsors(o) {
    o = o || {};
    return '<div class="' + cls('cv-sponsors', o.className) + '">' +
      (o.items || []).map(Sponsor).join('') + '</div>';
  }

  /* ---------- Input / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('cv-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }

  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    return '<div class="' + cls('cv-field', o.className) + '">' +
      '<label class="cv-label" for="' + id + '">' + esc(o.label) + '</label>' +
      Input({ id: id, type: o.type, name: o.name, value: o.value,
              placeholder: o.placeholder, disabled: o.disabled }) + '</div>';
  }

  /* ---------- HeroGradient ---------- */
  function HeroGradient(o) {
    o = o || {};
    return '<section class="' + cls('cv-hero-gradient', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</section>';
  }

  /* ==========================================================
     動畫初始化

     做三件事：
       1. 量測 SVG 路徑長度寫進 --cv-path-len
          （寫死的 stroke-dasharray 小於實際長度會變虛線）
       2. 用 IntersectionObserver 在元素進入視窗時加 .is-started
          （避免使用者還沒看到動畫就播完了）
       3. reduced-motion 時直接標記完成，不做動畫

     ⚠ 動畫本身 100% 在 CSS，這裡只負責「什麼時候開始」。
        拿掉這支 JS，頁面仍然完整可用，只是沒有進場效果。
     ========================================================== */
  function initDrawPaths(root) {
    root = root || document;
    root.querySelectorAll('.cv-draw path').forEach(function (p) {
      try {
        var len = Math.ceil(p.getTotalLength());
        if (len > 0) p.style.setProperty('--cv-path-len', len);
      } catch (e) { /* 非 SVG path 或尚未算繪 */ }
    });
  }

  function initMotion(opts) {
    opts = opts || {};
    var root = opts.root || document;
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    initDrawPaths(root);

    var targets = root.querySelectorAll(
      '.cv-draw, .cv-float, .cv-rise, .cv-stagger, [data-cv-animate]');

    /* ⚠ 不支援 IO 或使用者要求減少動態 → 直接標記完成。
       絕對不能加 .cv-motion-ready，否則進場動畫會把內容藏起來
       （backwards + paused 停在 opacity: 0）。 */
    if (reduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach(function (el) { el.classList.add('is-started'); });
      return;
    }

    /* 確認環境支援後才啟用進場動畫的初始狀態 */
    document.documentElement.classList.add('cv-motion-ready');

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        e.target.classList.add('is-started');
        io.unobserve(e.target);   /* 只播一次 */
      });
    }, { threshold: opts.threshold || 0.25, rootMargin: opts.rootMargin || '0px 0px -10% 0px' });

    targets.forEach(function (el) { io.observe(el); });

    /* 保險：3 秒後仍未觸發的元素直接顯示。
       IO 在某些情境不會回呼（元素在捲動容器內、頁面被背景載入、
       headless 截圖工具），沒有這道保險內容會永遠隱形。 */
    setTimeout(function () {
      targets.forEach(function (el) { el.classList.add('is-started'); });
    }, opts.fallbackDelay || 3000);
  }


  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: 'cv-theme',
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
    Card: Card, Speaker: Speaker, Button: Button, Tag: Tag,
    Slot: Slot, Schedule: Schedule, Ticket: Ticket,
    Nav: Nav, Topbar: Topbar, Sponsor: Sponsor, Sponsors: Sponsors,
    Input: Input, Field: Field, HeroGradient: HeroGradient,
    initMotion: initMotion, initDrawPaths: initDrawPaths,
    create: {}
  };

  ['Card','Speaker','Button','Tag','Slot','Schedule','Ticket',
   'Nav','Topbar','Sponsor','Sponsors','Input','Field','HeroGradient']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.ConferenceVivid = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
