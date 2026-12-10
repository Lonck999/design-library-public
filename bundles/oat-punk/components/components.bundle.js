/**
 * Oat Punk Design System — Components Bundle
 *
 * 手繪粗體字配方格紙：全站零圓角、硬邊落影、米白底。
 * 零相依，純 vanilla JS。掛在全域 window.OatPunk
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = OatPunk.Button({ label: 'BUY NOW', variant: 'primary' });
 *
 * 元件：Card, Panel, Button, Tag, Badge, Input, Textarea, Field,
 *       Topbar, Footer, Skeleton, Bar, ThemeToggle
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
  function nextId(p) { return (p || 'op') + '-' + (++uid); }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'article';
    var meta = '';
    if (o.tag)  meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.meta) meta += '<span class="ds-caps">' + esc(o.meta) + '</span>';
    var interactive = (o.interactive !== false) ? 'op-card--interactive' : '';
    return '<' + tag + ' class="' +
      cls('op-card', interactive, o.selected && 'op-card--selected', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      (meta ? '<div class="op-card__meta">' + meta + '</div>' : '') +
      (o.title ? '<h3 class="op-card__title">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<p class="op-card__body">' + esc(o.body) + '</p>' : '') +
      (o.raw ? o.raw : '') +
      '</' + tag + '>';
  }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    return '<div class="' + cls('op-panel', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'op-btn--primary', nav: 'op-btn--nav' })[o.variant] || '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' +
      cls('op-btn', v, o.size === 'sm' && 'op-btn--sm',
          o.block && 'op-btn--block', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag / Badge ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ peach: 'op-tag--peach', plain: 'op-tag--plain' })[o.variant] || '';
    return '<span class="' + cls('op-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }
  function Badge(o) {
    o = o || {};
    return '<span class="' + cls('op-badge', o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Input / Textarea / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('op-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }
  function Textarea(o) {
    o = o || {};
    return '<textarea class="' + cls('op-textarea', o.className) + '"' +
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
    return '<div class="' + cls('op-field', o.className) + '">' +
      (o.label ? '<label class="op-label" for="' + esc(id) + '">' + esc(o.label) + '</label>' : '') +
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
    return '<header class="' + cls('op-topbar', o.className) + '"><div class="op-topbar__inner">' +
      '<a class="op-brand" href="' + esc(o.href || '#') + '">' + esc(o.brand || '') + '</a>' +
      '<nav class="op-nav">' + links + action + '</nav>' +
      '</div></header>';
  }
  function Footer(o) {
    o = o || {};
    return '<footer class="' + cls('op-footer', o.className) + '"><div class="ds-container">' +
      esc(o.text || '') + '</div></footer>';
  }

  /* ---------- Skeleton / Bar ---------- */
  function Skeleton(o) {
    o = o || {};
    return '<div class="' + cls('op-skeleton', o.className) + '" style="height:' +
      esc(o.height || '18px') + ';width:' + esc(o.width || '100%') + '"></div>';
  }
  /** 長條圖的一根柱子（帶呼吸動畫） */
  function Bar(o) {
    o = o || {};
    return '<div class="' + cls('op-bar', o.className) + '" style="height:' +
      esc(o.height || '80px') + ';width:' + esc(o.width || '40px') +
      ';background:' + esc(o.color || 'var(--color-peach)') +
      ';border:1px solid var(--color-line)"></div>';
  }

  /* ---------- ThemeToggle ----------
     ⚠ 沒存過偏好就不寫 data-theme，交給 CSS 的 media query。
        無條件寫死會讓系統偏好深色的使用者永遠看到淺色。 */
  var THEME_KEY = 'oatpunk-theme';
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
    return Button({ label: o.label || 'PAPER / NEGATIVE',
      className: cls('op-theme-toggle', o.className),
      size: 'sm', attrs: { 'data-op-theme-toggle': '1' } });
  }
  ThemeToggle.bind = function (root) {
    (root || document).addEventListener('click', function (e) {
      var b = e.target.closest('[data-op-theme-toggle]');
      if (!b) return;
      applyTheme(currentTheme() === 'dark' ? 'light' : 'dark');
    });
  };

  function enableMotion() {
    document.documentElement.classList.add('op-motion-ready');
  }

  var API = {
    Card: Card, Panel: Panel, Button: Button, Tag: Tag, Badge: Badge,
    Input: Input, Textarea: Textarea, Field: Field,
    Topbar: Topbar, Footer: Footer, Skeleton: Skeleton, Bar: Bar,
    ThemeToggle: ThemeToggle, applyTheme: applyTheme, currentTheme: currentTheme,
    initTheme: initTheme, enableMotion: enableMotion
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.OatPunk = API;

  if (typeof document !== 'undefined') {
    initTheme();
    var boot = function () { enableMotion(); ThemeToggle.bind(); };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', boot);
    } else { boot(); }
  }
})(typeof window !== 'undefined' ? window : this);
