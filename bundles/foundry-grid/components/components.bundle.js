/**
 * Foundry Grid Design System — Components Bundle
 *
 * 字體鑄造廠的設計語言：14 欄網格、語意標題全部 16px、
 * 展示字用 vw、純中性色、零陰影。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.FoundryGrid
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = FoundryGrid.Button({ label: 'Download trial fonts' });
 *
 * 元件：Button, Card, Specimen, Field, Checkbox, Tag, Nav, Rule, Grid
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  var uid = REDACTED;
  function nextId(p) { return (p || 'fg') + '-' + (++uid); }

  /* ---------- Button ----------
     實測自原站 `.button, button`：白底、1px #A0A0A0 框、5px 圓角、
     40px 高、左右 20px 內距。 */
  function Button(o) {
    o = o || {};
    var variant = ({ primary: 'fg-btn--primary' })[o.variant] || '';
    var block = o.block ? 'fg-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('fg-btn', variant, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? (o.href ? ' aria-disabled="true"' : ' disabled') : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Card ----------
     ⚠ 原站沒有「盒子型」卡片（capture 卡片樣本 0 個，已查證是
        真的沒有）。這裡忠於原站的做法：圖片 + 文字，無框無底色。 */
  function Card(o) {
    o = o || {};
    var media = o.image
      ? '<div class="fg-card__media"><img src="' + esc(o.image) +
        '" alt="' + esc(o.imageAlt || '') + '"></div>'
      : '';
    var title = o.href
      ? '<a href="' + esc(o.href) + '">' + esc(o.title) + '</a>'
      : esc(o.title);
    var meta = o.meta ? '<div class="fg-card__meta">' + esc(o.meta) + '</div>' : '';
    var body = o.body ? '<p class="fg-card__title">' + esc(o.body) + '</p>' : '';
    return '<article class="' + cls('fg-card', o.ruled ? 'fg-card--ruled' : '', o.className) + '"' +
      attrs(o.attrs) + '>' +
        media +
        (o.title ? '<h3 class="fg-card__title">' + title + '</h3>' : '') +
        body + meta +
      '</article>';
  }

  /* ---------- Specimen（字體樣張） ----------
     這套系統獨有的元件。size: 'l' | 'xl' | 'xxl' */
  function Specimen(o) {
    /* 允許直接傳字串：Specimen('Aa Bb Cc') */
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    var size = ({ xl: 'fg-specimen--xl', xxl: 'fg-specimen--xxl' })[o.size] || '';
    var trim = o.trim ? 'fg-specimen--trim' : '';
    return '<div class="' + cls('fg-specimen', size, trim, o.className) + '"' +
      (o.lang ? ' lang="' + esc(o.lang) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.text) + '</div>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var hintId = id + '-hint';
    var hint = o.hint ? '<p class="fg-hint" id="' + hintId + '">' + esc(o.hint) + '</p>' : '';
    return '<div class="' + cls('fg-field', o.className) + '">' +
      '<label class="fg-label" for="' + id + '">' + esc(o.label) + '</label>' +
      hint +
      '<input class="fg-input" id="' + id + '"' +
        ' type="' + esc(o.type || 'text') + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : '') +
        (o.value ? ' value="' + esc(o.value) + '"' : '') +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        (o.hint ? ' aria-describedby="' + hintId + '"' : '') +
        (o.disabled ? ' disabled' : '') +
        attrs(o.attrs) + '>' +
      '</div>';
  }

  /* ---------- Checkbox ---------- */
  function Checkbox(o) {
    o = o || {};
    var id = o.id || nextId('check');
    return '<label class="' + cls('fg-check', o.className) + '" for="' + id + '">' +
      '<input type="checkbox" id="' + id + '"' +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.checked ? ' checked' : '') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' +
      '<span>' + esc(o.label) + '</span></label>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    return '<span class="' + cls('fg-tag', o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Nav ---------- */
  function Nav(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '"' +
        (l.current ? ' aria-current="page"' : '') + '>' + esc(l.text) + '</a>';
    }).join('');
    return '<nav class="' + cls('fg-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '"' + attrs(o.attrs) + '>' + links + '</nav>';
  }

  /* ---------- Rule ---------- */
  function Rule(o) {
    o = o || {};
    return '<hr class="' + cls('fg-rule', o.className) + '"' + attrs(o.attrs) + '>';
  }

  /* ---------- Grid ----------
     14 欄網格容器。接受 HTML 字串陣列，或 {items: [...]}。
     ⚠ 這裡不 esc —— 參數本來就是已組好的 HTML 片段。
        呼叫端要自己確保內容安全。 */
  function Grid(o) {
    var items, className = '', extra = '';
    if (Array.isArray(o)) { items = o; }
    else { o = o || {}; items = o.items || []; className = o.className || ''; extra = attrs(o.attrs); }
    var inner = items.map(function (it) {
      if (it && typeof it === 'object' && !Array.isArray(it)) {
        var span = it.span ? ' fg-col-' + String(it.span) : '';
        return '<div class="' + cls('fg-grid__cell' + span) + '">' + String(it.html == null ? '' : it.html) + '</div>';
      }
      return String(it == null ? '' : it);
    }).join('');
    return '<div class="' + cls('fg-grid', className) + '"' + extra + '>' + inner + '</div>';
  }

  /* ---------- 主題 ----------
     ⚠ 原站**沒有**深色模式（probe-theme 實測 dualTheme: false，
        機制四項全空）。這裡的深色是本 bundle 補的。 */
  var theme = {
    get: function () {
      return document.documentElement.getAttribute('data-theme') ||
        (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    },
    set: function (m) {
      document.documentElement.setAttribute('data-theme', m);
      try { localStorage.setItem('fg-theme', m); } catch (e) {}
      return m;
    },
    toggle: function () { return this.set(this.get() === 'light' ? 'dark' : 'light'); },
    /* ⚠ 沒存過偏好時不要硬寫 data-theme —— 那會蓋掉
       @media (prefers-color-scheme)，系統設定相反的人永遠看不到對應版本。
       （KNOWN-ISSUES #11 的同型問題） */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('fg-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;
    }
  };

  var API = {
    version: '1.0.0',
    components: ['Button', 'Card', 'Specimen', 'Field', 'Checkbox', 'Tag', 'Nav', 'Rule', 'Grid'],
    Button: Button, Card: Card, Specimen: Specimen, Field: Field,
    Checkbox: Checkbox, Tag: Tag, Nav: Nav, Rule: Rule, Grid: Grid,
    theme: theme,
    create: {}
  };

  API.components.forEach(function (n) {
    API.create[n] = function (o) { return toNode(API[n](o)); };
  });

  global.FoundryGrid = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
