/**
 * GDS Civic Design System — Components Bundle
 *
 * 資訊優先、可及性凌駕美感。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.GDSCivic
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = GDSCivic.Button({ label: 'Continue' });
 *
 * 元件：Button, Tag, Avatar, Card, Breadcrumb, Field, Banner,
 *       InsetText, Details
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
  function nextId(p) { return (p || 'gds') + '-' + (++uid); }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ secondary: 'gds-btn--secondary', warning: 'gds-btn--warning', outline: 'gds-btn--outline' })[o.variant] || '';
    var block = o.block ? 'gds-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('gds-btn', v, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ green: 'gds-tag--green', red: 'gds-tag--red', grey: 'gds-tag--grey' })[o.variant] || '';
    return '<strong class="' + cls('gds-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</strong>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    var lg = o.size === 'lg' ? 'gds-avatar--lg' : '';
    if (o.src) {
      return '<img class="' + cls('gds-avatar', lg, o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('gds-avatar', lg, o.className) + '" role="img" aria-label="' +
      esc(o.name || 'avatar') + '"' + attrs(o.attrs) + '>' + esc(initials) + '</span>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';

    var title = o.href
      ? '<a href="' + esc(o.href) + '">' + esc(o.title) + '</a>'
      : esc(o.title);

    return '<article class="' + cls('gds-card', o.bar ? 'gds-card--bar' : '', o.className) + '"' +
      attrs(o.attrs) + '>' +
        '<h3 class="gds-card__title">' + title + '</h3>' +
        (meta ? '<div class="gds-card__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="gds-card__body">' + esc(o.body) + '</p>' : '') +
      '</article>';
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
      return '<li>' + node + (last ? '' : ' <span class="gds-breadcrumb__sep" aria-hidden="true">›</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('gds-breadcrumb', o.className) +
      '" aria-label="' + esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- Field ----------
     label + hint + input 三件組。
     GDS 規範：placeholder 不能取代 label。 */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var hintId = id + '-hint';
    var hint = o.hint ? '<p class="gds-hint" id="' + hintId + '">' + esc(o.hint) + '</p>' : '';
    return '<div class="' + cls('gds-field', o.className) + '">' +
      '<label class="gds-label" for="' + id + '">' + esc(o.label) + '</label>' +
      hint +
      '<input class="' + cls('gds-input', o.error ? 'gds-input--error' : '') + '"' +
        ' id="' + id + '"' +
        ' type="' + esc(o.type || 'text') + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : '') +
        (o.value ? ' value="' + esc(o.value) + '"' : '') +
        (o.hint ? ' aria-describedby="' + hintId + '"' : '') +
        (o.disabled ? ' disabled' : '') +
        attrs(o.attrs) + '>' +
      '</div>';
  }

  /* ---------- Banner ---------- */
  function Banner(o) {
    o = o || {};
    var v = ({ success: 'gds-banner--success', error: 'gds-banner--error' })[o.variant] || '';
    return '<div class="' + cls('gds-banner', v, o.className) + '"' +
      ' role="' + (o.variant === 'error' ? 'alert' : 'region') + '"' +
      ' aria-label="' + esc(o.title || 'Notice') + '"' + attrs(o.attrs) + '>' +
      '<div class="gds-banner__header">' + esc(o.title || 'Important') + '</div>' +
      '<div class="gds-banner__body">' + esc(o.body) + '</div></div>';
  }

  /* ---------- InsetText ---------- */
  function InsetText(o) {
    o = o || {};
    return '<div class="' + cls('gds-inset', o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.text) + '</div>';
  }

  /* ---------- Details（用原生 <details>，不用 JS 控制） ---------- */
  function Details(o) {
    o = o || {};
    return '<details class="' + cls('gds-details', o.className) + '"' +
      (o.open ? ' open' : '') + attrs(o.attrs) + '>' +
      '<summary>' + esc(o.summary) + '</summary>' +
      '<div class="gds-details__body">' + (o.raw ? o.body : esc(o.body)) + '</div>' +
      '</details>';
  }

  /* ---------- 主題 ----------
     ⚠ GOV.UK 本身沒有深色模式。
        若要忠於原系統，不要呼叫這些方法。 */
  var theme = {
    get: function () { return document.documentElement.getAttribute('data-theme') || 'light'; },
    set: function (m) {
      document.documentElement.setAttribute('data-theme', m);
      try { localStorage.setItem('gds-theme', m); } catch (e) {}
      return m;
    },
    toggle: function () { return this.set(this.get() === 'light' ? 'dark' : 'light'); },
    /* ⚠ 沒存過偏好時不要硬套預設值。
       強制寫入 data-theme 會蓋掉 @media (prefers-color-scheme)，
       系統設定相反的使用者永遠看不到對應版本。
       沒存過就什麼都不做，交給 CSS 的媒體查詢決定。 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('gds-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;   // 交給系統偏好
    }
  };

  var API = {
    version: '1.0.0',
    Button: Button, Tag: Tag, Avatar: Avatar, Card: Card,
    Breadcrumb: Breadcrumb, Field: Field, Banner: Banner,
    InsetText: InsetText, Details: Details,
    theme: theme,
    create: {}
  };

  ['Button','Tag','Avatar','Card','Breadcrumb','Field','Banner','InsetText','Details']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.GDSCivic = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
