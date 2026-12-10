/**
 * Umbra Ladder Design System — Components Bundle
 *
 * M3 的層級語言，重點在**六階三層合成陰影**（umbra/penumbra/ambient）
 * 與**七階形狀尺標的方向性變體**。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.UmbraLadder
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = UmbraLadder.Button({ label: 'Get started', variant: 'filled' });
 *
 * 元件：Button, Fab, Card, Chip, Field, Panel, Sheet, Tooltip,
 *       Segmented, List, Divider, Grid, Row, ElevationScale
 *
 * ⚠ 拆解自 material.angular.dev（Angular Material M3），2026-09-05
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
    if (typeof document === 'undefined') return null;
    var t = document.createElement('template');
    t.innerHTML = String(html).trim();
    return t.content.firstElementChild;
  }
  /* 允許呼叫端傳字串或 {text} 物件，避免 [object Object]
     ⚠ 這支是 check-bundles.mjs 三種參數型別測試能過的關鍵。 */
  function txt(v, fallback) {
    if (v == null) return fallback == null ? '' : fallback;
    if (typeof v === 'string' || typeof v === 'number') return esc(v);
    if (typeof v === 'object' && v.text != null) return esc(v.text);
    if (typeof v === 'object' && v.label != null) return esc(v.label);
    return fallback == null ? '' : fallback;
  }
  /* 把任意輸入normalise成陣列，Grid/List/Segmented 用 */
  function list(v) {
    if (v == null) return [];
    if (Array.isArray(v)) return v;
    if (typeof v === 'object' && Array.isArray(v.items)) return v.items;
    if (typeof v === 'object' && Array.isArray(v.links)) return v.links;
    return [v];
  }
  /* 層級數字夾在 0-5，非數字回退 0 —— 避免 NaN 進到 class 名 */
  function lvl(v, dflt) {
    var n = parseInt(v, 10);
    if (isNaN(n)) n = dflt == null ? 0 : dflt;
    return Math.max(0, Math.min(5, n));
  }

  /* ---------- Button ----------
     variant: filled | tonal | outlined | text | elevated
     🔴 五種變體形狀完全相同（膠囊、padding 0 24px），只差底色與陰影。
        一頁只該有一個 filled。 */
  var BTN_VARIANTS = ['filled', 'tonal', 'outlined', 'text', 'elevated'];
  function Button(o) {
    if (typeof o === 'string') o = { label: o };
    if (Array.isArray(o)) o = { label: o[0] };
    o = o || {};
    var v = BTN_VARIANTS.indexOf(o.variant) >= 0 ? o.variant : 'filled';
    var tag = o.href ? 'a' : 'button';
    var label = txt(o.label != null ? o.label : (o.text != null ? o.text : o.action), 'Button');
    return '<' + tag + attrs({
      class: cls('ul-btn', 'ul-btn--' + v, o.class),
      href: o.href || null,
      type: o.href ? null : (o.type || 'button'),
      'aria-label': o.ariaLabel || null,
      disabled: o.disabled || null
    }) + '>' + label + '</' + tag + '>';
  }

  /* ---------- Fab ----------
     🔴 唯一不是膠囊的按鈕：large(16px)，mini 用 medium(12px)。
        實測帶 level3 陰影。 */
  function Fab(o) {
    if (typeof o === 'string') o = { icon: o };
    if (Array.isArray(o)) o = { icon: o[0] };
    o = o || {};
    var icon = txt(o.icon != null ? o.icon : o.label, '+');
    return '<button' + attrs({
      class: cls('ul-fab', o.mini ? 'ul-fab--mini' : null, o.class),
      type: 'button',
      'aria-label': o.ariaLabel || o.label || 'action'
    }) + '>' + icon + '</button>';
  }

  /* ---------- Card ----------
     variant: outlined（預設，實測原站首頁用這個）| elevated
     ⚠ outlined 用 level0 + 1px 邊框分界；
       elevated 才是「色調升階 + 陰影升階」同時作用。 */
  function Card(o) {
    if (typeof o === 'string') o = { body: o };
    if (Array.isArray(o)) o = { body: o.join('') };
    o = o || {};
    var elevated = o.variant === 'elevated' || o.elevated === true;
    var parts = [];
    if (o.kicker != null) parts.push('<div class="ul-card__kicker ul-label-md">' + txt(o.kicker) + '</div>');
    if (o.title != null)  parts.push('<h3 class="ul-card__title ul-title-lg">' + txt(o.title) + '</h3>');
    if (o.dek != null)    parts.push('<p class="ul-card__dek ul-body-md">' + txt(o.dek) + '</p>');
    if (o.body != null)   parts.push('<div class="ul-card__body">' + (typeof o.body === 'string' ? o.body : txt(o.body)) + '</div>');
    if (o.meta != null)   parts.push('<div class="ul-card__meta ul-body-sm">' + txt(o.meta) + '</div>');
    if (o.action != null) parts.push('<div class="ul-card__actions">' + Button(o.action) + '</div>');
    if (!parts.length)    parts.push('<div class="ul-card__body"></div>');
    return '<div' + attrs({
      class: cls('ul-card', elevated ? 'ul-card--elevated' : null, o.class)
    }) + '>' + parts.join('') + '</div>';
  }

  /* ---------- Chip / Tag ---------- */
  function Chip(o) {
    if (typeof o === 'string') o = { label: o };
    if (Array.isArray(o)) o = { label: o[0] };
    o = o || {};
    return '<span' + attrs({ class: cls('ul-tag', o.class) }) + '>'
      + txt(o.label != null ? o.label : o.text, 'Tag') + '</span>';
  }

  /* ---------- Field ----------
     M3 filled 型輸入框：surface-variant 底、只圓上兩角、底線一條。
     🔴 那個「只圓上兩角」用的就是 --ul-corner-xs-top 方向性變體。 */
  function Field(o) {
    if (typeof o === 'string') o = { label: o };
    if (Array.isArray(o)) o = { label: o[0] };
    o = o || {};
    var id = o.id || ('ul-f-' + Math.random().toString(36).slice(2, 8));
    var out = '<div class="ul-field">';
    if (o.label != null) {
      out += '<label class="ul-field__label ul-label-md"' + attrs({ for: id }) + '>'
           + txt(o.label) + '</label>';
    }
    out += '<input' + attrs({
      class: 'ul-input',
      id: id,
      type: o.type || 'text',
      placeholder: o.placeholder != null ? txt(o.placeholder) : null,
      value: o.value != null ? txt(o.value) : null
    }) + '>';
    if (o.hint != null) {
      out += '<div class="ul-field__hint ul-body-sm">' + txt(o.hint) + '</div>';
    }
    return out + '</div>';
  }

  /* ---------- Panel（對話框層）----------
     最高層：extra-large 圓角 + level5 + surface-container-high */
  function Panel(o) {
    if (typeof o === 'string') o = { body: o };
    if (Array.isArray(o)) o = { body: o.join('') };
    o = o || {};
    var out = '<div' + attrs({ class: cls('ul-panel', o.class) }) + '>';
    if (o.title != null) out += '<h3 class="ul-title-lg">' + txt(o.title) + '</h3>';
    if (o.body != null)  out += '<div>' + (typeof o.body === 'string' ? o.body : txt(o.body)) + '</div>';
    if (o.action != null) out += '<div class="ul-card__actions">' + Button(o.action) + '</div>';
    return out + '</div>';
  }

  /* ---------- Sheet（bottom sheet）----------
     🔴 --ul-corner-xl-top 的實際用途：上圓下平。 */
  function Sheet(o) {
    if (typeof o === 'string') o = { body: o };
    if (Array.isArray(o)) o = { body: o.join('') };
    o = o || {};
    var out = '<div' + attrs({ class: cls('ul-sheet', o.class) }) + '>';
    if (o.title != null) out += '<h4 class="ul-title-md">' + txt(o.title) + '</h4>';
    if (o.body != null)  out += '<div>' + (typeof o.body === 'string' ? o.body : txt(o.body)) + '</div>';
    return out + '</div>';
  }

  /* ---------- Tooltip ----------
     實測原站 tooltip：inverse-surface #2F3033 底、4px 圓角。 */
  function Tooltip(o) {
    if (typeof o === 'string') o = { text: o };
    if (Array.isArray(o)) o = { text: o[0] };
    o = o || {};
    return '<span' + attrs({ class: cls('ul-tooltip', o.class), role: 'tooltip' }) + '>'
      + txt(o.text != null ? o.text : o.label, 'Tooltip') + '</span>';
  }

  /* ---------- Segmented ----------
     🔴 corner-lg-start / corner-lg-end 的實際用途。 */
  function Segmented(v) {
    var items = list(v && v.items ? v.items : v);
    if (!items.length) items = ['One', 'Two'];
    var inner = items.map(function (it) {
      return Button({
        label: txt(it, 'Item'),
        variant: 'outlined'
      });
    }).join('');
    return '<div class="ul-segmented" role="group">' + inner + '</div>';
  }

  /* ---------- List ---------- */
  function List(v) {
    var items = list(v && v.items ? v.items : v);
    if (!items.length) items = ['Item one', 'Item two'];
    return '<ul class="ul-list">' + items.map(function (it) {
      if (it && typeof it === 'object' && it.href) {
        return '<li class="ul-list__item"><a' + attrs({ href: it.href }) + '>'
             + txt(it, 'Link') + '</a></li>';
      }
      return '<li class="ul-list__item">' + txt(it, 'Item') + '</li>';
    }).join('') + '</ul>';
  }

  /* ---------- Divider ---------- */
  function Divider() { return '<hr class="ul-divider">'; }

  /* ---------- Grid / Row ---------- */
  function Grid(v) {
    var items = list(v && v.items ? v.items : v);
    var inner = items.map(function (it) {
      return typeof it === 'string' ? it : Card(it);
    }).join('');
    return '<div class="ul-grid">' + inner + '</div>';
  }
  function Row(v) {
    var items = list(v && v.items ? v.items : v);
    var inner = items.map(function (it) {
      return typeof it === 'string' ? it : Card(it);
    }).join('');
    return '<div class="ul-row">' + inner + '</div>';
  }

  /* ---------- ElevationScale ----------
     這套系統的招牌展示：把六階陰影並排，讓人看見
     「不透明度不變、只有位移與模糊在長大」。 */
  function ElevationScale(o) {
    o = (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
    var from = lvl(o.from, 0);
    var to = lvl(o.to == null ? 5 : o.to, 5);
    var out = '<div class="ul-elev-scale">';
    for (var i = from; i <= to; i++) {
      out += '<div class="ul-elev-scale__item ul-level-' + i + ' ul-surface-0">'
           + '<span class="ul-label-md">level' + i + '</span></div>';
    }
    return out + '</div>';
  }

  /* ---------- mount ----------
     掃描 [data-ul] 並就地渲染，讓範例頁可以純 HTML 宣告。 */
  function mount(root) {
    if (typeof document === 'undefined') return 0;
    var scope = root || document;
    var nodes = scope.querySelectorAll('[data-ul]');
    var n = 0;
    Array.prototype.forEach.call(nodes, function (el) {
      var name = el.getAttribute('data-ul');
      var fn = API[name];
      if (typeof fn !== 'function') return;
      var opts = {};
      var raw = el.getAttribute('data-ul-opts');
      if (raw) { try { opts = JSON.parse(raw); } catch (e) { opts = {}; } }
      el.innerHTML = fn(opts);
      n++;
    });
    return n;
  }

  var API = {
    /* ⚠ check-bundles.mjs 靠這個陣列找到 API 並逐一測試輸出。
       新增元件一定要加進來，否則它不會被驗到。 */
    components: ['Button', 'Fab', 'Card', 'Chip', 'Field', 'Panel', 'Sheet',
                 'Tooltip', 'Segmented', 'List', 'Divider', 'Grid', 'Row',
                 'ElevationScale'],
    Button: Button, Fab: Fab, Card: Card, Chip: Chip, Field: Field,
    Panel: Panel, Sheet: Sheet, Tooltip: Tooltip, Segmented: Segmented,
    List: List, Divider: Divider, Grid: Grid, Row: Row,
    ElevationScale: ElevationScale,
    mount: mount, toNode: toNode
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { mount(); });
    } else {
      mount();
    }
  }

  global.UmbraLadder = API;
})(typeof window !== 'undefined' ? window : globalThis);
