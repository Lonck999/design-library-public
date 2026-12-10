/**
 * Campus Bulletin Design System — Components Bundle
 *
 * 來源：Yale School of Art（captures/yale-art/）
 * 零相依，純 vanilla JS。掛在全域命名空間 window.CampusBulletin
 *
 * ⚠ 元件刻意很少。probe-interactive 實測原站有 0 個互動元件
 *   （無下拉、無 modal、無手風琴）—— 這不是資料缺漏，
 *   是這個站的主張：所有內容都攤在頁面上。
 *   不要為了湊數而發明元件。
 *
 * 元件：Link, Button, Tag, Card, BulletinList, Figure, Field, Marquee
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

  /* ---------- Link ----------
     藍色 + 底線。原站 32 個元素用 .text-blue，
     整站沒有「拿掉底線的連結」，所以不提供那個選項。 */
  function Link(o) {
    o = o || {};
    return '<a class="' + cls('cb-link', o.className) + '" href="' + esc(o.href || '#') + '"' +
      attrs(o.attrs) + '>' + esc(o.text || '') + '</a>';
  }

  /* ---------- Button ----------
     灰色平塗方塊，無邊框無圓角無陰影。
     variant: 'default' | 'primary' */
  function Button(o) {
    o = o || {};
    var variant = o.variant === 'primary' ? 'cb-btn--primary' : 'cb-btn';
    var tag = o.href ? 'a' : 'button';
    var extra = o.href ? ' href="' + esc(o.href) + '"'
                       : ' type="' + esc(o.type || 'button') + '"';
    return '<' + tag + ' class="' + cls(variant, o.className) + '"' + extra +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' +
      esc(o.text || '') + '</' + tag + '>';
  }

  /* ---------- Tag ----------
     🔴 顏色即分類，不是配色。
     kind: 'default' | 'notice'（黃・公告）| 'urgent'（紅・緊急）| 'link'（藍） */
  function Tag(o) {
    o = o || {};
    var kinds = { notice: 'cb-tag--notice', urgent: 'cb-tag--urgent', link: 'cb-tag--link' };
    return '<span class="' + cls('cb-tag', kinds[o.kind], o.className) + '"' +
      attrs(o.attrs) + '>' + esc(o.text || '') + '</span>';
  }

  /* ---------- Card ----------
     ⚠ padding 上下不對稱（0.75rem / 0.3rem）是原站實測值，
       不要「修正」成對稱 —— 那個緊下緣正是條目感的來源。
     kind: 'default' | 'strong' | 'notice' | 'urgent' */
  function Card(o) {
    o = o || {};
    var kinds = { strong: 'cb-card--strong', notice: 'cb-card--notice', urgent: 'cb-card--urgent' };
    var head = o.title
      ? '<h3>' + esc(o.title) + '</h3>'
      : '';
    var meta = o.meta
      ? '<div class="cb-list__meta">' + esc(o.meta) + '</div>'
      : '';
    var body = o.body ? '<p>' + esc(o.body) + '</p>' : '';
    return '<div class="' + cls('cb-card', kinds[o.kind], o.className) + '"' +
      attrs(o.attrs) + '>' + head + meta + body + (o.html || '') + '</div>';
  }

  /* ---------- BulletinList ----------
     items: [{ title, meta, href }] */
  function BulletinList(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      var t = it.href
        ? '<a class="cb-link" href="' + esc(it.href) + '">' + esc(it.title || '') + '</a>'
        : esc(it.title || '');
      return '<li><h3>' + t + '</h3>' +
        (it.meta ? '<div class="cb-list__meta">' + esc(it.meta) + '</div>' : '') +
        '</li>';
    }).join('');
    return '<ul class="' + cls('cb-list', o.className) + '"' + attrs(o.attrs) + '>' +
      items + '</ul>';
  }

  /* ---------- Figure ---------- */
  function Figure(o) {
    o = o || {};
    return '<figure class="' + cls('cb-figure', o.className) + '"' + attrs(o.attrs) + '>' +
      '<img src="' + esc(o.src || '') + '" alt="' + esc(o.alt || '') + '">' +
      (o.caption ? '<figcaption>' + esc(o.caption) + '</figcaption>' : '') +
      '</figure>';
  }

  /* ---------- Field ---------- */
  var fieldId = 0;
  function Field(o) {
    o = o || {};
    var id = o.id || ('cb-field-' + (++fieldId));
    return '<div class="cb-field">' +
      '<label for="' + esc(id) + '" style="display:block;font-family:var(--font-sans);' +
        'font-size:var(--text-ui);text-transform:uppercase;' +
        'letter-spacing:var(--tracking-heading);padding-bottom:var(--space-xs)">' +
        esc(o.label || '') + '</label>' +
      '<input class="cb-input" id="' + esc(id) + '" type="' + esc(o.type || 'text') + '"' +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        attrs(o.attrs) + '>' +
      '</div>';
  }

  /**
   * ---------- Marquee ----------
   * 🔴 原站招牌元件。@keyframes 用 translate(-50%)，
   *    所以內容**必須複製一份**才能無縫循環。
   *
   * ⚠ 複製的那份加 aria-hidden="true"，否則螢幕閱讀器會念兩次。
   * ⚠ prefers-reduced-motion 下動畫停住並改成可捲動（見 components.css）。
   */
  function Marquee(o) {
    o = o || {};
    var items = (o.items || []).map(function (t) {
      return '<span class="cb-marquee__item">' + esc(t) + '</span>';
    }).join('');
    return '<div class="' + cls('cb-marquee', o.className) + '"' + attrs(o.attrs) + '>' +
      '<div class="cb-marquee__track">' +
        items +
        '<span aria-hidden="true" style="display:contents">' + items + '</span>' +
      '</div></div>';
  }

  var API = {
    version: '1.0.0',
    Link: Link, Button: Button, Tag: Tag, Card: Card,
    BulletinList: BulletinList, Figure: Figure, Field: Field, Marquee: Marquee,
    create: {}
  };

  ['Link', 'Button', 'Tag', 'Card', 'BulletinList', 'Figure', 'Field', 'Marquee']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.CampusBulletin = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
