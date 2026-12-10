/**
 * Scroll Cinema Design System — Components Bundle
 *
 * 捲動驅動動畫的設計語言：動態由「捲到哪裡」決定，不由「過了多久」決定。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.ScrollCinema
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = ScrollCinema.Button({ text: '開始', variant: 'primary' });
 *
 * 🔴 設計約定：所有元件產出的都是**靜態可用**的 HTML。
 *   捲動動畫是 CSS 類別（.sc-reveal / .sc-stack__item …）加上去的效果，
 *   不是元件的前提 —— 拿掉 motion.css，整組元件仍然完整可讀可操作。
 *
 * 元件：Button, Link, Tag, Heading, Prose, Card, Grid, Section,
 *       Container, Progress, Reveal, Stack, StackItem, HScroll,
 *       Scroller, Carousel, Marker, Header, RangeSpecimen
 *
 * ⚠ 拆解自 scroll-driven-animations.style，2026-09-16
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 把可能是字串／陣列／物件的輸入正規化成 HTML 字串 */
  function html(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(html).join('');
    return String(v);
  }

  /** 從參數取值：允許直接傳字串或陣列當主要內容 */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string') { var r = {}; r[key] = o; return r; }
    if (Array.isArray(o)) { var a = {}; a[key] = o; return a; }
    return o;
  }

  function attr(name, value) {
    return value == null || value === '' ? '' : ' ' + name + '="' + esc(value) + '"';
  }

  function cls(base, extra) {
    return extra ? base + ' ' + extra : base;
  }

  /* ⚠ 只接受有限的數字，避免 undefined 混進 calc() 變成 NaN。
     這正是 check-bundles.mjs 在找的那種 bug。 */
  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }

  /* ---------------- 文字 ---------------- */

  function Heading(o) {
    var p = opts(o, 'text');
    var lvl = num(p.level, 2);
    if (lvl < 1) lvl = 1;
    if (lvl > 3) lvl = 3;
    return '<h' + lvl + ' class="' + cls('sc-h' + lvl, p.className) + '"' +
      attr('id', p.id) + '>' + esc(p.text || p.title || '') + '</h' + lvl + '>';
  }

  function Prose(o) {
    var p = opts(o, 'content');
    var body = html(p.content || p.text || p.html);
    if (body && body.indexOf('<') !== 0) body = '<p>' + body + '</p>';
    return '<div class="' + cls('sc-prose', p.className) + '">' + body + '</div>';
  }

  function Link(o) {
    var p = opts(o, 'text');
    return '<a class="' + cls('sc-link', p.className) + '"' +
      attr('href', p.href || '#') + '>' + esc(p.text || p.label || '') + '</a>';
  }

  function Tag(o) {
    var p = opts(o, 'text');
    return '<span class="' + cls('sc-tag', p.className) + '">' +
      esc(p.text || p.label || '') + '</span>';
  }

  /* ---------------- 互動 ---------------- */

  var BTN_VARIANTS = { primary: 'sc-btn--primary', special: 'sc-btn--special', muted: 'sc-btn--muted' };

  function Button(o) {
    var p = opts(o, 'text');
    var variant = BTN_VARIANTS[p.variant] || '';
    var klass = cls(cls('sc-btn', variant), p.className);
    var label = esc(p.text || p.label || '');
    var disabled = p.disabled ? ' disabled' : '';
    if (p.href) {
      return '<a class="' + klass + '"' + attr('href', p.href) + '>' + label + '</a>';
    }
    return '<button type="button" class="' + klass + '"' + disabled + '>' + label + '</button>';
  }

  /* ---------------- 卡片與版面 ---------------- */

  function Card(o) {
    var p = opts(o, 'title');
    var acts = Array.isArray(p.links) ? p.links : [];
    var single = acts.length <= 1;
    var cover = p.image
      ? '<img class="sc-card__cover" src="' + esc(p.image) + '"' +
        attr('alt', p.imageAlt || '') + ' loading="lazy">'
      : '';
    var body = p.body || p.text || p.dek || p.description;
    var a1 = acts[0] ? '<div class="sc-card__act-1">' + Button(acts[0]) + '</div>' : '';
    var a2 = acts[1] ? '<div class="sc-card__act-2">' + Button(acts[1]) + '</div>' : '';
    return '<article class="' + cls('sc-card' + (single ? ' sc-card--single' : ''), p.className) + '"' +
      attr('id', p.id) + '>' +
      '<h3 class="sc-card__title">' + esc(p.title || p.text || '') + '</h3>' +
      cover +
      (body ? '<p class="sc-card__body">' + esc(body) + '</p>' : '') +
      a1 + a2 +
      '</article>';
  }

  function Grid(o) {
    var p = opts(o, 'items');
    var items = Array.isArray(p.items) ? p.items : [];
    return '<div class="' + cls('sc-grid', p.className) + '">' +
      items.map(html).join('') + '</div>';
  }

  function Container(o) {
    var p = opts(o, 'content');
    return '<div class="' + cls('sc-container', p.className) + '">' +
      html(p.content || p.items) + '</div>';
  }

  function Section(o) {
    var p = opts(o, 'content');
    return '<section class="' + cls('sc-section', p.className) + '"' + attr('id', p.id) + '>' +
      html(p.content || p.items) + '</section>';
  }

  /* ---------------- 捲動驅動元件 ----------------
     這一組產出的 HTML 帶著 motion.css 需要的類別與自訂屬性。
     🔴 每一個都在「動畫完全沒生效」時仍是合理的版面。 */

  /** 頁面捲動進度條。放在 <body> 最前面。 */
  function Progress(o) {
    var p = opts(o, 'className');
    return '<div class="' + cls('sc-progress', p.className) + '" role="presentation"></div>';
  }

  /** 進場揭露包裝。variant: 'image' 用晚收區間。 */
  function Reveal(o) {
    var p = opts(o, 'content');
    var variant = p.variant === 'image' ? ' sc-reveal--image' : '';
    return '<div class="' + cls('sc-reveal' + variant, p.className) + '">' +
      html(p.content || p.items) + '</div>';
  }

  /**
   * 堆疊卡片容器。
   * ⚠ --sc-count 必須等於實際子項數，否則每張卡分到的 range 切片會錯位
   *   （切太細會全部擠在前段跑完，切太粗會有卡片永遠不動）。
   *   所以這裡由 items.length 自己算，不讓呼叫端傳。
   */
  function Stack(o) {
    var p = opts(o, 'items');
    var items = Array.isArray(p.items) ? p.items : [];
    var inner = '';
    for (var i = 0; i < items.length; i++) {
      inner += StackItem({ content: items[i], index: i + 1 });
    }
    return '<div class="' + cls('sc-stack', p.className) + '"' +
      ' style="--sc-count:' + items.length + '">' + inner + '</div>';
  }

  function StackItem(o) {
    var p = opts(o, 'content');
    var idx = num(p.index, 1);
    return '<div class="sc-stack__item" style="--sc-index:' + idx + '">' +
      html(p.content) + '</div>';
  }

  /** 橫向區段：縱向捲動驅動橫向位移。 */
  function HScroll(o) {
    var p = opts(o, 'items');
    var items = Array.isArray(p.items) ? p.items : (p.content ? [p.content] : []);
    return '<div class="' + cls('sc-hscroll', p.className) + '">' +
      '<div class="sc-hscroll__sticky">' +
      '<div class="sc-hscroll__track">' + items.map(html).join('') + '</div>' +
      '</div></div>';
  }

  /** 可捲動容器，邊緣捲動陰影由 CSS 自動偵測。 */
  function Scroller(o) {
    var p = opts(o, 'content');
    return '<div class="' + cls('sc-scroller', p.className) + '" tabindex="0">' +
      html(p.content || p.items) + '</div>';
  }

  function Marker(o) {
    var p = opts(o, 'index');
    var i = num(p.index, 1);
    return '<li><a class="sc-marker" style="--sc-i:' + i + '"' +
      attr('href', p.href || '#') + attr('aria-label', p.label || ('第 ' + i + ' 項')) +
      '></a></li>';
  }

  /**
   * 輪播 + 標記點。
   * ⚠ 同 Stack：--sc-count 由 items.length 決定，不接受呼叫端覆寫。
   */
  function Carousel(o) {
    var p = opts(o, 'items');
    var items = Array.isArray(p.items) ? p.items : [];
    var markers = '';
    for (var i = 0; i < items.length; i++) {
      markers += Marker({ index: i + 1, href: '#' + (p.id || 'sc-carousel') + '-' + (i + 1) });
    }
    return '<div class="' + cls('sc-carousel', p.className) + '"' + attr('id', p.id) +
      ' style="--sc-count:' + items.length + '">' +
      '<div class="sc-carousel__track">' + items.map(html).join('') + '</div>' +
      '<ul class="sc-carousel__markers">' + markers + '</ul>' +
      '</div>';
  }

  /** 捲動時收合的頁首。 */
  function Header(o) {
    var p = opts(o, 'title');
    var actions = Array.isArray(p.links) ? p.links.map(Button).join('') : '';
    return '<header class="' + cls('sc-header--shrink', p.className) + '">' +
      '<div class="sc-header__bar">' +
      '<h2 class="sc-header__title">' + esc(p.title || p.brand || '') + '</h2>' +
      actions +
      '</div></header>';
  }

  /* ---------------- 說明用 ---------------- */

  var RANGE_STEPS = [
    'enter', 'enter-early', 'enter-late', 'exit', 'exit-cross',
    'cover', 'contain', 'head', 'edge-in', 'edge-out'
  ];

  /** 列出所有 range token，給 ui-kit 頁做樣本表。 */
  function RangeSpecimen(o) {
    var p = opts(o, 'steps');
    var steps = Array.isArray(p.steps) && p.steps.length ? p.steps : RANGE_STEPS;
    var rows = '';
    for (var i = 0; i < steps.length; i++) {
      var name = String(steps[i]);
      rows += '<tr>' +
        '<td><code>--sc-range-' + esc(name) + '</code></td>' +
        '<td class="sc-specimen__val" data-token="--sc-range-' + esc(name) + '"></td>' +
        '</tr>';
    }
    return '<table class="sc-specimen"><thead><tr>' +
      '<th>token</th><th>animation-range 值</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  var API = {
    Heading: Heading, Prose: Prose, Link: Link, Tag: Tag, Button: Button,
    Card: Card, Grid: Grid, Container: Container, Section: Section,
    Progress: Progress, Reveal: Reveal, Stack: Stack, StackItem: StackItem,
    HScroll: HScroll, Scroller: Scroller, Carousel: Carousel, Marker: Marker,
    Header: Header, RangeSpecimen: RangeSpecimen,
    components: ['Heading', 'Prose', 'Link', 'Tag', 'Button', 'Card', 'Grid',
      'Container', 'Section', 'Progress', 'Reveal', 'Stack', 'StackItem',
      'HScroll', 'Scroller', 'Carousel', 'Marker', 'Header', 'RangeSpecimen'],
    version: '1.0.0'
  };

  global.ScrollCinema = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
