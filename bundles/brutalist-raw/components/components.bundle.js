/**
 * Brutalist Raw Design System — Components Bundle
 *
 * 內容忠於自身構造。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.BrutalistRaw
 *
 * ⚠ 這個風格的元件刻意很少。
 *    原站全站互動元素只有「加底線的連結」和「原生表單元素」。
 *    不要為了湊數而發明元件。
 *
 * 元件：Link, Button, Tag, Avatar, Card, Breadcrumb, Figure, Field, Nav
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
  function nextId(p) { return (p || 'br') + '-' + (++uid); }

  /* ---------- Link ----------
     底線是不可協商的，所以這個元件不提供「拿掉底線」的選項 */
  function Link(o) {
    o = o || {};
    return '<a class="' + cls('br-link', o.className) + '" href="' + esc(o.href || '#') + '"' +
      attrs(o.attrs) + '>' + esc(o.label) + '</a>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = o.variant === 'outline' ? 'br-btn--outline' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('br-btn', v, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = o.variant === 'solid' ? 'br-tag--solid' : '';
    return '<span class="' + cls('br-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Avatar ---------- */
  function Avatar(o) {
    o = o || {};
    if (o.src) {
      return '<img class="' + cls('br-avatar', o.className) + '" src="' + esc(o.src) +
        '" alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var initials = (o.name || '?').trim().slice(0, 2).toUpperCase();
    return '<span class="' + cls('br-avatar', o.className) + '" role="img" aria-label="' +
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

    return '<article class="' + cls('br-card', o.className) + '"' + attrs(o.attrs) + '>' +
      '<h3 class="ds-h3" style="margin-top:0">' + title + '</h3>' +
      (meta ? '<div class="br-card__meta">' + meta + '</div>' : '') +
      (o.body ? '<p>' + esc(o.body) + '</p>' : '') +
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
      return '<li>' + node +
        (last ? '' : ' <span class="br-breadcrumb__sep" aria-hidden="true">/</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('br-breadcrumb', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- Figure ---------- */
  function Figure(o) {
    o = o || {};
    return '<figure class="' + cls('br-figure', o.className) + '" tabindex="0"' + attrs(o.attrs) + '>' +
      '<img src="' + esc(o.src) + '" alt="' + esc(o.alt || '') + '">' +
      (o.caption ? '<figcaption>' + esc(o.caption) + '</figcaption>' : '') +
      '</figure>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var el = o.multiline
      ? '<textarea class="br-textarea" id="' + id + '" rows="' + (o.rows || 4) + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : '') + attrs(o.attrs) + '>' +
        esc(o.value || '') + '</textarea>'
      : '<input class="br-input" id="' + id + '" type="' + esc(o.type || 'text') + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : '') +
        (o.value ? ' value="' + esc(o.value) + '"' : '') + attrs(o.attrs) + '>';
    return '<div class="' + cls('br-field', o.className) + '">' +
      '<label class="br-label" for="' + id + '">' + esc(o.label) + '</label>' + el + '</div>';
  }

  /* ---------- Nav ---------- */
  function Nav(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return '<a href="' + esc(it.href || '#') + '">' + esc(it.label) + '</a>';
    }).join('');
    return '<nav class="' + cls('br-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '">' + items + '</nav>';
  }

  /* ---------- 主題 ---------- */
  var theme = {
    get: function () { return document.documentElement.getAttribute('data-theme') || 'dark'; },
    set: function (m) {
      document.documentElement.setAttribute('data-theme', m);
      try { localStorage.setItem('br-theme', m); } catch (e) {}
      return m;
    },
    toggle: function () { return this.set(this.get() === 'dark' ? 'light' : 'dark'); },
    /* ⚠ 沒存過偏好時不要硬套 'dark'。
       強制寫入 data-theme 會蓋掉 @media (prefers-color-scheme)，
       系統設定成淺色的使用者永遠看到深色版。
       沒存過就什麼都不做，交給 CSS 的媒體查詢決定。 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('br-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;   // 交給系統偏好
    }
  };

  var API = {
    version: '1.0.0',
    Link: Link, Button: Button, Tag: Tag, Avatar: Avatar, Card: Card,
    Breadcrumb: Breadcrumb, Figure: Figure, Field: Field, Nav: Nav,
    theme: theme,
    create: {}
  };

  ['Link','Button','Tag','Avatar','Card','Breadcrumb','Figure','Field','Nav']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.BrutalistRaw = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
