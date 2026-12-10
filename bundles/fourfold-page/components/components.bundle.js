/**
 * Fourfold Page Design System — Components Bundle
 *
 * 版面語言：全站單一具名格線（full ⊃ content ⊃ wide ⊃ page），
 * 元件只宣告自己落在哪條線之間，斷點只改欄寬不改落位規則。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.FourfoldPage
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = FourfoldPage.Button({ label: 'Get in touch' });
 *
 * 元件：PageGrid, Block, Button, Card, Grid, Field, Tag, Banner,
 *       Dropdown, Rule, Flash, ThemeToggle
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
  var uid = REDACTED;
  function nextId(p) { return (p || 'ff') + '-' + (++uid); }

  /* 內容可能是已經組好的 HTML（元件巢狀）或純文字。
     ⚠ 刻意分開：content 走原樣輸出、text 走跳脫。
        混在一起的話，巢狀元件會被跳脫成字面 HTML。 */
  function body(o) {
    if (o.content != null) return String(o.content);
    return esc(o.text);
  }

  /* ---------- PageGrid ----------
     🔴 這是本系統的入口元件。任何要參與全站對齊的容器都套它，
        子元素靠 --column 決定落在 page / wide / content / full。 */
  function PageGrid(o) {
    o = o || {};
    return '<div class="' + cls('ff-page-grid', o.className) + '"' +
      attrs(o.attrs) + '>' + (o.content || '') + '</div>';
  }

  /* ---------- Block ----------
     一個落在具名區間上的區塊。column 只接受四個具名值 —— 
     ⚠ 刻意不接受數字：一旦允許 grid-column: 3 / 7，
       這套系統就退化成普通的 12 欄網格，跨頁對齊保證會漂掉。 */
  var COLUMNS = { page: 1, wide: 1, content: 1, full: 1 };

  function Block(o) {
    o = o || {};
    var col = COLUMNS[o.column] ? o.column : 'page';
    var tag = o.tag || 'div';
    var style = '--column: ' + col + ';' + (o.style ? ' ' + o.style : '');
    return '<' + tag + ' class="' + cls('ff-block', o.tight && 'ff-block--tight',
      o.flush && 'ff-block--flush', o.rotate && 'ff-rotate',
      o.rotate === 'lg' && 'ff-rotate-lg', o.clip && ('ff-clip-' + o.clip),
      o.className) + '" style="' + esc(style) + '"' + attrs(o.attrs) + '>' +
      body(o) + '</' + tag + '>';
  }

  /* ---------- Subgrid ----------
     巢狀層繼承母格線，讓子元素跟遠處的區塊對齊。 */
  function Subgrid(o) {
    o = o || {};
    var col = COLUMNS[o.column] ? o.column : 'content';
    return '<div class="' + cls('ff-subgrid', o.className) + '" style="--column: ' +
      esc(col) + ';"' + attrs(o.attrs) + '>' + (o.content || '') + '</div>';
  }

  /* ---------- Button ----------
     🔴 修飾子走 data-btn 的空白分隔值（原站做法），不是 class。
        variant 與 size 會被組成同一個屬性值，例如
        data-btn="ghost small"。 */
  var VARIANTS = { ghost: 1, outline: 1, cool: 1 };
  var SIZES = { small: 1, xsmall: 1 };

  function Button(o) {
    o = o || {};
    var parts = [];
    if (VARIANTS[o.variant]) parts.push(o.variant);
    if (SIZES[o.size]) parts.push(o.size);
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' data-btn="' + esc(parts.join(' ')) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? (o.href ? ' aria-disabled="true"' : ' disabled') : '') +
      (o.className ? ' class="' + esc(o.className) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Card ----------
     內部用具名格線（post / type 兩組線），所以角落標籤
     用 grid-area: type 落位，不需要 position: absolute。 */
  function Card(o) {
    o = o || {};
    var flag = o.flag
      ? '<span class="ff-card__flag">' + esc(o.flag) + '</span>' : '';
    var title = o.title
      ? '<h3>' + (o.href
          ? '<a href="' + esc(o.href) + '">' + esc(o.title) + '</a>'
          : esc(o.title)) + '</h3>'
      : '';
    var dek = o.dek ? '<p>' + esc(o.dek) + '</p>' : '';
    var meta = o.meta
      ? '<p class="ff-xsmall">' + esc(o.meta) + '</p>' : '';
    return '<article class="' + cls('ff-card', o.className) + '"' + attrs(o.attrs) + '>' +
      flag +
      '<div class="ff-card__body">' + title + dek + meta + (o.content || '') + '</div>' +
      '</article>';
  }

  /* ---------- Grid ----------
     auto-fit 卡片列。⚠ 沒有欄數參數 —— 欄數由可用寬度決定，
     這是原站的做法，也是它不需要 media query 的原因。 */
  function Grid(o) {
    o = o || {};
    var mods = [];
    if (o.narrow) mods.push('narrow');
    if (o.wide) mods.push('wide');
    if (o.cards !== false) mods.push('cards');
    var items = (o.items || []).map(function (it) {
      return '<li>' + (typeof it === 'string' ? it : Card(it)) + '</li>';
    }).join('');
    return '<ul data-grid="' + esc(mods.join(' ')) + '"' +
      (o.className ? ' class="' + esc(o.className) + '"' : '') +
      attrs(o.attrs) + '>' + items + '</ul>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('ff-field');
    var hintId = id + '-hint';
    var isArea = o.type === 'textarea';
    var control = isArea
      ? '<textarea class="ff-field__input" id="' + esc(id) + '"' +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        (o.hint ? ' aria-describedby="' + esc(hintId) + '"' : '') +
        ' rows="' + esc(o.rows || 4) + '"></textarea>'
      : '<input class="ff-field__input" id="' + esc(id) + '" type="' +
        esc(o.type || 'text') + '"' +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        (o.hint ? ' aria-describedby="' + esc(hintId) + '"' : '') +
        (o.value != null ? ' value="' + esc(o.value) + '"' : '') + '>';
    return '<div class="' + cls('ff-field', o.className) + '">' +
      '<label class="ff-field__label" for="' + esc(id) + '">' + esc(o.label) + '</label>' +
      control +
      (o.hint ? '<span class="ff-field__hint" id="' + esc(hintId) + '">' + esc(o.hint) + '</span>' : '') +
      '</div>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var mod = o.variant === 'accent' ? 'ff-tag--accent'
            : o.variant === 'action' ? 'ff-tag--action' : '';
    return '<span class="' + cls('ff-tag', mod, o.className) + '"' +
      attrs(o.attrs) + '>' + esc(o.text) + '</span>';
  }

  /* ---------- Banner ---------- */
  function Banner(o) {
    o = o || {};
    var menu = (o.menu || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '">' + esc(l.text) + '</a>';
    }).join('');
    var nav = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '">' + esc(l.text) + '</a>';
    }).join('');
    return '<header class="ff-banner"><div class="ff-banner__inner">' +
      '<a class="ff-banner__logo" href="' + esc(o.href || '#') + '">' + esc(o.brand) + '</a>' +
      (menu ? '<div class="ff-banner__menu">' + menu + '</div>' : '') +
      (nav ? '<nav class="ff-banner__nav" aria-label="' + esc(o.navLabel || 'Main') + '">' + nav + '</nav>' : '') +
      '</div></header>';
  }

  /* ---------- Dropdown ----------
     實測原站是 popover 型導覽面板（3px 實框 + 直角）。
     這裡用 button + aria-expanded，不依賴 popover API。 */
  function Dropdown(o) {
    o = o || {};
    var id = o.id || nextId('ff-dd');
    var items = (o.items || []).map(function (it) {
      return '<li class="ff-dropdown__item"><a href="' + esc(it.href || '#') + '">' +
        esc(it.text) + '</a></li>';
    }).join('');
    return '<div class="ff-dropdown-wrap" style="position: relative;">' +
      '<button data-btn="ghost small" aria-expanded="false" aria-controls="' + esc(id) + '" ' +
      'data-ff-dropdown="' + esc(id) + '">' + esc(o.label) + '</button>' +
      '<ul class="ff-dropdown" id="' + esc(id) + '" hidden>' + items + '</ul>' +
      '</div>';
  }

  /* ---------- Rule / Flash ---------- */
  function Rule(o) {
    o = o || {};
    return '<hr class="' + cls('ff-rule', o.className) + '">';
  }

  function Flash(o) {
    o = o || {};
    return '<div class="' + cls('ff-flash', o.className) + '" role="status">' +
      body(o) + '</div>';
  }

  /* ---------- ThemeToggle ----------
     原站機制是 prefers-color-scheme + [data-theme="dark"] 手動覆蓋。
     ⚠ 這裡只切 data-theme，不寫 localStorage —— bundle 不該
       替使用專案決定持久化方式。 */
  function ThemeToggle(o) {
    o = o || {};
    return '<button data-btn="outline small" data-ff-theme-toggle>' +
      esc(o.label || 'Theme') + '</button>';
  }

  /* ---------- 行為（漸進增強，沒有 JS 也不會壞） ---------- */
  function init(root) {
    root = root || document;

    root.addEventListener('click', function (ev) {
      var trigger = ev.target.closest && ev.target.closest('[data-ff-dropdown]');
      if (trigger) {
        var panel = root.getElementById
          ? root.getElementById(trigger.getAttribute('data-ff-dropdown'))
          : document.getElementById(trigger.getAttribute('data-ff-dropdown'));
        if (panel) {
          var open = trigger.getAttribute('aria-expanded') === 'true';
          trigger.setAttribute('aria-expanded', String(!open));
          panel.hidden = open;
        }
        return;
      }

      var toggle = ev.target.closest && ev.target.closest('[data-ff-theme-toggle]');
      if (toggle) {
        var el = document.documentElement;
        var now = el.getAttribute('data-theme');
        /* 沒設過時，先讀系統偏好再反轉 —— 否則第一次點會沒反應 */
        if (!now) {
          now = window.matchMedia &&
            window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
        }
        el.setAttribute('data-theme', now === 'dark' ? 'light' : 'dark');
      }
    });

    /* Esc 關閉所有展開的面板 */
    root.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var opened = document.querySelectorAll('[data-ff-dropdown][aria-expanded="true"]');
      Array.prototype.forEach.call(opened, function (t) {
        t.setAttribute('aria-expanded', 'false');
        var p = document.getElementById(t.getAttribute('data-ff-dropdown'));
        if (p) p.hidden = true;
      });
    });
  }

  global.FourfoldPage = {
    PageGrid: PageGrid, Block: Block, Subgrid: Subgrid,
    Button: Button, Card: Card, Grid: Grid, Field: Field, Tag: Tag,
    Banner: Banner, Dropdown: Dropdown, Rule: Rule, Flash: Flash,
    ThemeToggle: ThemeToggle, init: init
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { init(document); });
    } else {
      init(document);
    }
  }
})(typeof window !== 'undefined' ? window : this);
