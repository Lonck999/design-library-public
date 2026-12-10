/**
 * Marginalia Design System — Components Bundle
 *
 * 手繪／紙本風：歪邊、抖動線、紙紋、手寫字、便利貼。
 * 零相依，純 vanilla JS。掛在全域 window.Marginalia
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = Marginalia.Button({ label: '開始', variant: 'primary' });
 *
 * ⚠ 這支腳本會在載入時自動注入一段 SVG <defs>（抖動 filter 與手繪線）。
 *   沒有它，.m-btn--primary 的 filter: url(#m-wobble) 會無效 ——
 *   而且是**靜默失效**：按鈕還在，只是不抖，很難發現。
 *
 * 元件：Card, Panel, Button, Tag, Sticky, Quote, Input, Textarea, Field,
 *       Note, Underline, Divider, Topbar, Footer, Skeleton, ThemeToggle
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
  var uid = REDACTED;
  function nextId(p) { return (p || 'm') + '-' + (++uid); }

  /* ==========================================================
     SVG defs 注入 —— 抖動 filter

     ⚠ 必須真的存在於 DOM，CSS 的 filter: url(#id) 才找得到。
        用 position:absolute + width/height 0 藏起來，
        不要用 display:none（那會讓 filter 失效）。
     ========================================================== */
  var DEFS_ID = '__marginalia_defs';
  function injectDefs() {
    if (document.getElementById(DEFS_ID)) return;
    var svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('id', DEFS_ID);
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
    svg.innerHTML =
      '<defs>' +
      /* 溫和抖動：按鈕、小元件 */
      '<filter id="m-wobble">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.018" numOctaves="3" seed="7" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="3" ' +
          'xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>' +
      /* 強烈抖動：大面積裝飾用。⚠ 別套在有文字的小元件上，字會糊 */
      '<filter id="m-wobble-strong">' +
        '<feTurbulence type="fractalNoise" baseFrequency="0.024" numOctaves="4" seed="3" result="n"/>' +
        '<feDisplacementMap in="SourceGraphic" in2="n" scale="6" ' +
          'xChannelSelector="R" yChannelSelector="G"/>' +
      '</filter>' +
      '</defs>';
    document.body.appendChild(svg);
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'article';
    var meta = '';
    if (o.tag)  meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.meta) meta += '<span>' + esc(o.meta) + '</span>';
    var interactive = (o.interactive !== false) ? 'm-card--interactive' : '';
    return '<' + tag + ' class="' + cls('m-card', interactive, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      (meta ? '<div class="m-card__meta">' + meta + '</div>' : '') +
      (o.title ? '<h3 class="m-card__title">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<p class="m-card__body">' + esc(o.body) + '</p>' : '') +
      (o.raw ? o.raw : '') +
      '</' + tag + '>';
  }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    return '<div class="' + cls('m-panel', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'm-btn--primary', ghost: 'm-btn--ghost' })[o.variant] || '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' +
      cls('m-btn', v, o.size === 'sm' && 'm-btn--sm', o.block && 'm-btn--block', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ sage: 'm-tag--sage', dusty: 'm-tag--dusty',
               terra: 'm-tag--terra' })[o.variant] || '';
    return '<span class="' + cls('m-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Sticky（便利貼） ---------- */
  function Sticky(o) {
    o = o || {};
    var v = ({ sage: 'm-sticky--sage', pink: 'm-sticky--pink' })[o.variant] || '';
    return '<div class="' + cls('m-sticky', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.text) + '</div>';
  }

  /* ---------- Quote ---------- */
  function Quote(o) {
    o = o || {};
    return '<blockquote class="' + cls('m-quote', o.className) + '"' + attrs(o.attrs) + '>' +
      '<p>' + esc(o.text) + '</p>' +
      (o.cite ? '<p class="ds-small">— ' + esc(o.cite) + '</p>' : '') +
      '</blockquote>';
  }

  /* ---------- Note（旁批） ---------- */
  function Note(o) {
    o = o || {};
    return '<span class="' + cls('m-note', o.right && 'm-note--right', o.className) + '"' +
      attrs(o.attrs) + '>' + esc(o.text) + '</span>';
  }

  /* ---------- Underline（手繪底線）----------
     ⚠ SVG path 直接生成，不是圖檔。seed 讓每次的波形略有不同。 */
  function Underline(o) {
    o = o || {};
    /* ⚠ 預設用 -ink 版本。底線是「畫在紙上的線」，跟文字同一個可讀性標準。 */
    var color = o.color || 'var(--color-accent-ink)';
    var seed = (o.seed == null ? 0 : o.seed);
    /* 用 seed 微調控制點，避免整頁底線一模一樣 */
    var a = 3 + (seed % 3), b = 9 - (seed % 3), c = 5 + (seed % 2);
    var d = 'M2,' + (a + 4) + ' C40,' + a + ' 70,' + b + ' 105,' + c +
            ' S165,' + a + ' 198,' + (c + 2);
    return '<span class="m-underline" style="display:inline-block;position:relative">' +
      esc(o.text) +
      '<svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden="true" ' +
        'style="position:absolute;left:-3%;bottom:-9px;width:106%;height:12px">' +
        '<path d="' + d + '" stroke="' + color + '" stroke-width="3" fill="none" ' +
          'stroke-linecap="round"/>' +
      '</svg></span>';
  }

  /* ---------- Divider ---------- */
  function Divider() { return '<hr>'; }

  /* ---------- Input / Textarea / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('m-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }
  function Textarea(o) {
    o = o || {};
    return '<textarea class="' + cls('m-textarea', o.className) + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.rows ? ' rows="' + esc(o.rows) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' +
      esc(o.value || '') + '</textarea>';
  }
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var control = o.multiline
      ? Textarea(Object.assign({}, o, { id: id }))
      : Input(Object.assign({}, o, { id: id }));
    return '<div class="' + cls('m-field', o.className) + '">' +
      (o.label ? '<label class="m-label" for="' + esc(id) + '">' + esc(o.label) + '</label>' : '') +
      control + '</div>';
  }

  /* ---------- Topbar / Footer ---------- */
  function Topbar(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '">' + esc(l.text) + '</a>';
    }).join('');
    var action = o.action
      ? Button({ label: o.action.text, href: o.action.href, variant: 'primary', size: 'sm' })
      : '';
    return '<header class="' + cls('m-topbar', o.className) + '"><div class="m-topbar__inner">' +
      '<a class="m-brand" href="' + esc(o.href || '#') + '">' + esc(o.brand || '') + '</a>' +
      '<nav class="m-nav">' + links + action + '</nav>' +
      '</div></header>';
  }
  function Footer(o) {
    o = o || {};
    return '<footer class="' + cls('m-footer', o.className) + '"><div class="ds-container">' +
      esc(o.text || '') + '</div></footer>';
  }

  /* ---------- Skeleton ---------- */
  function Skeleton(o) {
    o = o || {};
    return '<div class="' + cls('m-skeleton', o.className) + '" style="height:' +
      esc(o.height || '18px') + ';width:' + esc(o.width || '100%') + '"></div>';
  }

  /* ---------- ThemeToggle ----------
     ⚠ 沒存過偏好就不寫 data-theme，交給 CSS 的 media query。
        無條件寫死會讓系統偏好深色的使用者永遠看到淺色。 */
  var THEME_KEY = 'marginalia-theme';
  function applyTheme(mode) {
    var h = document.documentElement;
    h.setAttribute('data-theme', mode);
    h.style.colorScheme = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
  }
  function currentTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches)
      ? 'dark' : 'light';
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
  }
  function ThemeToggle(o) {
    o = o || {};
    /* ⚠ 不要用 ghost variant。ghost 沒有底色，浮在內容上時
       看起來像散落的文字。固定位置的控制項一定要有底與框。 */
    return Button({ label: o.label || '紙 / 黑板',
      className: cls('m-theme-toggle', o.className),
      size: 'sm', attrs: { 'data-m-theme-toggle': '1' } });
  }
  ThemeToggle.bind = function (root) {
    (root || document).addEventListener('click', function (e) {
      var b = e.target.closest('[data-m-theme-toggle]');
      if (!b) return;
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
  };

  /* ⚠ reduced-motion 時不加 .m-motion-ready。
     CSS 的 @media (prefers-reduced-motion) 有 `animation: none !important`
     擋著，所以就算加了也不會動 —— 但那是「靠 !important 兜住」。
     在來源就不加才是對的：任何人日後拿掉那條 !important 也不會出事。 */
  function enableMotion() {
    var reduced = window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    document.documentElement.classList.add('m-motion-ready');
  }

  var API = {
    Card: Card, Panel: Panel, Button: Button, Tag: Tag, Sticky: Sticky,
    Quote: Quote, Note: Note, Underline: Underline, Divider: Divider,
    Input: Input, Textarea: Textarea, Field: Field,
    Topbar: Topbar, Footer: Footer, Skeleton: Skeleton,
    ThemeToggle: ThemeToggle, applyTheme: applyTheme, currentTheme: currentTheme,
    initTheme: initTheme, enableMotion: enableMotion, injectDefs: injectDefs
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.Marginalia = API;

  if (typeof document !== 'undefined') {
    initTheme();
    var boot = function () { injectDefs(); enableMotion(); ThemeToggle.bind(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else { boot(); }
  }
})(typeof window !== 'undefined' ? window : this);
