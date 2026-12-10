/**
 * Press Block Design System — Components Bundle
 *
 * neo-brutalism 的設計語言：2px 純黑框、4px 4px 0 硬邊陰影、
 * hover 時位移剛好一個陰影的量並收掉陰影（像實體按鍵被按下去）。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.PressBlock
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = PressBlock.Button({ label: 'Get started' });
 *
 * 元件：Button, Card, Field, Checkbox, Badge, Nav, Accordion, Alert,
 *       Marquee, Grid, ThemeToggle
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
  function nextId(p) { return (p || 'pb') + '-' + (++uid); }

  /* 實測被當按鈕底色使用的彩色變體。
     🔴 全部搭黑字 —— 實測 14 顆按鈕沒有一顆在彩色底上用白字。 */
  var TONES = ['main', 'orange', 'green', 'purple'];
  function toneClass(t) {
    return TONES.indexOf(t) >= 0 ? 'pb-btn--' + t : '';
  }

  /* ---------- Button ----------
     實測自原站主按鈕：
       border 2px solid oklch(0 0 0)、border-radius 5px、
       padding 8px 16px、font-size 16px、font-weight 700、
       box-shadow oklch(0 0 0) 4px 4px 0px 0px

     🔴 hover 位移量與陰影偏移量共用 --box-shadow-x/y，
        改 4px 要四個變數一起改，否則按下去會露出殘影。 */
  function Button(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    return '<' + tag +
      attrs({
        class: cls('pb-btn', toneClass(o.tone), o.bare && 'pb-btn--bare', o.class),
        href: o.href || null,
        type: o.href ? null : (o.type || 'button'),
        disabled: !o.href && o.disabled ? 'disabled' : null,
        'aria-disabled': o.href && o.disabled ? 'true' : null
      }) + '>' + esc(o.label || '') + '</' + tag + '>';
  }

  /* ---------- Card ----------
     ⚠ 預設不套 hover 位移 —— 實測原站只有可點擊的卡片才會動。
       傳 clickable:true 才加上 .press。 */
  function Card(o) {
    o = o || {};
    return '<div' + attrs({
      class: cls('pb-card', o.tone === 'main' && 'pb-card--main',
                 o.clickable && 'press', o.class)
    }) + '>' +
      (o.title ? '<h3 class="pb-card__title">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<p class="pb-card__body">' + esc(o.body) + '</p>' : '') +
      (o.html || '') +
    '</div>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var control = o.multiline
      ? '<textarea' + attrs({ class: 'pb-textarea', id: id, name: o.name || id,
          placeholder: o.placeholder || null, rows: o.rows || null }) + '></textarea>'
      : '<input' + attrs({ class: 'pb-input', id: id, name: o.name || id,
          type: o.type || 'text', placeholder: o.placeholder || null }) + '>';
    return '<div class="pb-field">' +
      (o.label ? '<label class="pb-label"' + attrs({ for: id }) + '>' + esc(o.label) + '</label>' : '') +
      control + '</div>';
  }

  /* ---------- Checkbox ---------- */
  function Checkbox(o) {
    o = o || {};
    var id = o.id || nextId('cb');
    return '<div style="display:flex;align-items:center;gap:var(--space-3)">' +
      '<input' + attrs({ class: 'pb-checkbox', type: 'checkbox', id: id,
        name: o.name || id, checked: o.checked ? 'checked' : null }) + '>' +
      (o.label ? '<label class="pb-label"' + attrs({ for: id }) +
        ' style="font-weight:var(--base-font-weight)">' + esc(o.label) + '</label>' : '') +
    '</div>';
  }

  /* ---------- Badge ----------
     實測原站有「5.3k」計數徽章：透明底、2px 框、padding 0 6px。 */
  function Badge(o) {
    o = o || {};
    return '<span' + attrs({
      class: cls('pb-badge', o.pill && 'pb-badge--pill', o.tone === 'main' && 'pb-badge--main', o.class)
    }) + '>' + esc(o.label || '') + '</span>';
  }

  /* ---------- Nav ----------
     page-patterns.json 實測：nav 高 70px、position:fixed、滿版寬。 */
  function Nav(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return '<a' + attrs({ href: it.href || '#', class: 'pb-btn pb-btn--bare' }) + '>' +
        esc(it.label) + '</a>';
    }).join('');
    return '<nav class="pb-nav">' +
      (o.brand ? '<strong style="font-size:var(--text-h3)">' + esc(o.brand) + '</strong>' : '') +
      '<div style="display:flex;gap:var(--space-3);margin-left:auto">' + items + '</div>' +
    '</nav>';
  }

  /* ---------- Accordion ----------
     interactive.json 實測到真實手風琴（linkedToTrigger:true、role="region"）。
     ⚠ 面板用 aria-controls 與觸發器關聯 —— 這是原站的做法，
       也是 probe 判定「這是真元件」而非「頁面既有區塊」的依據。 */
  function Accordion(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      var pid = nextId('acc');
      var open = !!it.open;
      return '<div>' +
        '<button' + attrs({ class: 'pb-accordion__trigger', type: 'button',
          'aria-expanded': open ? 'true' : 'false', 'aria-controls': pid }) + '>' +
          '<span>' + esc(it.q) + '</span><span aria-hidden="true">' + (open ? '−' : '+') + '</span>' +
        '</button>' +
        '<div' + attrs({ class: 'pb-accordion__panel', id: pid, role: 'region',
          hidden: open ? null : 'hidden' }) + '>' + esc(it.a) + '</div>' +
      '</div>';
    }).join('');
    return '<div class="pb-accordion">' + items + '</div>';
  }

  /* 讓 Accordion 可以真的開合。冪等，重複呼叫不會重複綁定。 */
  function initAccordions(root) {
    (root || document).querySelectorAll('.pb-accordion__trigger').forEach(function (btn) {
      if (btn.dataset.pbBound) return;
      btn.dataset.pbBound = '1';
      btn.addEventListener('click', function () {
        var open = btn.getAttribute('aria-expanded') === 'true';
        var panel = document.getElementById(btn.getAttribute('aria-controls'));
        btn.setAttribute('aria-expanded', open ? 'false' : 'true');
        if (panel) panel.hidden = open;
        var icon = btn.lastElementChild;
        if (icon) icon.textContent = open ? '+' : '−';
      });
    });
  }

  /* ---------- Alert ---------- */
  function Alert(o) {
    o = o || {};
    return '<div' + attrs({
      class: cls('pb-alert', o.tone === 'main' && 'pb-alert--main', o.class),
      role: 'note'
    }) + '>' + (o.icon ? '<strong>' + esc(o.icon) + '</strong>' : '') +
      '<div>' + esc(o.text || '') + '</div></div>';
  }

  /* ---------- Marquee ----------
     原站原文 keyframes marquee / marquee2 的成對捲動。 */
  function Marquee(o) {
    o = o || {};
    var t = esc(o.text || '');
    return '<div class="pb-marquee"><span>' + t + '</span><span>' + t + '</span></div>';
  }

  /* ---------- Grid ---------- */
  function Grid(o) {
    o = o || {};
    return '<div' + attrs({ class: cls('pb-grid', o.cols === 3 && 'pb-grid-3', o.class) }) + '>' +
      (o.html || '') + '</div>';
  }

  /* ---------- ThemeToggle ----------
     theme-modes.json 實測原站機制：class="dark" 掛在根元素，
     並用 localStorage key "theme" 記住選擇（storageKeys: ["theme"]）。
     ⚠ 實測 prefersColorScheme:false —— 原站**不跟隨系統**，只認 class。
       本 bundle 照做，才會與原站行為一致。 */
  function ThemeToggle(o) {
    o = o || {};
    return Button({ label: o.label || 'Toggle theme', class: 'pb-theme-toggle' });
  }

  function initTheme(root) {
    var saved = null;
    try { saved = localStorage.getItem('theme'); } catch (e) {}
    if (saved === 'dark') document.documentElement.classList.add('dark');

    (root || document).querySelectorAll('.pb-theme-toggle').forEach(function (btn) {
      if (btn.dataset.pbBound) return;
      btn.dataset.pbBound = '1';
      btn.addEventListener('click', function () {
        var dark = document.documentElement.classList.toggle('dark');
        try { localStorage.setItem('theme', dark ? 'dark' : 'light'); } catch (e) {}
      });
    });
  }

  function init(root) { initAccordions(root); initTheme(root); }

  global.PressBlock = {
    Button: Button, Card: Card, Field: Field, Checkbox: Checkbox,
    Badge: Badge, Nav: Nav, Accordion: Accordion, Alert: Alert,
    Marquee: Marquee, Grid: Grid, ThemeToggle: ThemeToggle,
    init: init, initAccordions: initAccordions, initTheme: initTheme,
    toNode: toNode
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(); });
    } else { init(); }
  }
})(typeof window !== 'undefined' ? window : this);
