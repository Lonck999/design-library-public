/**
 * Intrinsic Cube Design System — Components Bundle
 *
 * 內在式版面的語言：元件依「自己的容器有多寬」決定樣子，不依視窗寬。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.IntrinsicCube
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = IntrinsicCube.Button({ text: '開始', variant: 'primary' });
 *
 * 元件：Button, Badge, Card, WorkCard, Quote, Field, Rule, Heading,
 *       Lede, Prose, Meta, Eyebrow, Link, Grid, Switcher, Sidebar,
 *       Cluster, Repel, Wrapper, Region, Flow, Breakout, ScaleSpecimen
 *
 * ⚠ 拆解自 set.studio，2026-09-11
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

  /** 從參數取值：允許直接傳字串當主要內容 */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string') { var r = {}; r[key] = o; return r; }
    if (Array.isArray(o)) { var a = {}; a[key] = o; return a; }
    return o;
  }

  function attr(name, value) {
    return value == null || value === '' ? '' : ' ' + name + '="' + esc(value) + '"';
  }

  /* ---------------- 文字 ---------------- */

  function Heading(o) {
    var p = opts(o, 'text');
    var lvl = p.level || 2;
    if (lvl < 1) lvl = 1;
    if (lvl > 4) lvl = 4;
    var cls = 'ic-h' + lvl + (p.className ? ' ' + p.className : '');
    return '<h' + lvl + ' class="' + cls + '"' + attr('id', p.id) + '>' +
      esc(p.text || p.title || '') + '</h' + lvl + '>';
  }

  function Lede(o) {
    var p = opts(o, 'text');
    return '<p class="ic-lede">' + esc(p.text || p.dek || '') + '</p>';
  }

  function Prose(o) {
    var p = opts(o, 'html');
    return '<div class="ic-prose-text ic-flow">' + html(p.html || p.text || '') + '</div>';
  }

  function Meta(o) {
    var p = opts(o, 'text');
    return '<p class="ic-meta">' + esc(p.text || p.meta || '') + '</p>';
  }

  function Eyebrow(o) {
    var p = opts(o, 'text');
    return '<span class="ic-eyebrow">' + esc(p.text || p.kicker || '') + '</span>';
  }

  function Link(o) {
    var p = opts(o, 'text');
    return '<a class="ic-link"' + attr('href', p.href || '#') + '>' +
      esc(p.text || p.label || '') + '</a>';
  }

  /* ---------------- 互動 ---------------- */

  function Button(o) {
    var p = opts(o, 'text');
    var label = p.text || p.label || '';
    var variant = p.variant && p.variant !== 'primary' ? p.variant : null;
    var tag = p.href ? 'a' : 'button';
    return '<' + tag + ' class="ic-button"' +
      attr('data-variant', variant) +
      attr('href', p.href) +
      (p.disabled ? ' disabled' : '') +
      (tag === 'button' ? ' type="' + esc(p.type || 'button') + '"' : '') +
      '>' + esc(label) + '</' + tag + '>';
  }

  function Badge(o) {
    var p = opts(o, 'text');
    return '<span class="ic-badge"' + attr('data-variant', p.variant) + '>' +
      esc(p.text || p.label || '') + '</span>';
  }

  function Field(o) {
    var p = opts(o, 'label');
    var id = p.id || ('ic-field-' + Math.random().toString(36).slice(2, 8));
    return '<div class="ic-field">' +
      '<label class="ic-label" for="' + esc(id) + '">' + esc(p.label || '') + '</label>' +
      '<input class="ic-input" id="' + esc(id) + '"' +
        attr('type', p.type || 'text') +
        attr('placeholder', p.placeholder) +
        attr('value', p.value) + '>' +
      '</div>';
  }

  function Rule(o) {
    var p = opts(o, 'weight');
    return '<hr class="ic-rule"' + attr('data-weight', p.weight) + '>';
  }

  /* ---------------- 容器型元件 ---------------- */

  function Card(o) {
    var p = opts(o, 'title');
    var out = '<article class="ic-card">';
    if (p.image) out += '<img class="ic-card__media"' + attr('src', p.image) +
      attr('alt', p.imageAlt || '') + '>';
    if (p.kicker) out += Eyebrow({ text: p.kicker });
    if (p.title) out += '<h3 class="ic-card__title">' + esc(p.title) + '</h3>';
    if (p.text || p.body) out += '<p class="ic-card__body">' + esc(p.text || p.body) + '</p>';
    if (p.meta) out += '<p class="ic-card__meta">' + esc(p.meta) + '</p>';
    if (p.action && p.action.text) out += Button(p.action);
    out += '</article>';
    return out;
  }

  function WorkCard(o) {
    var p = opts(o, 'statement');
    var out = '<article class="ic-work-card">';
    if (p.client) out += '<span class="ic-work-card__client">' + esc(p.client) + '</span>';
    if (p.statement || p.title) {
      out += '<p class="ic-work-card__statement">' + esc(p.statement || p.title) + '</p>';
    }
    if (p.impact) out += '<p class="ic-work-card__impact">' + esc(p.impact) + '</p>';
    out += '</article>';
    return out;
  }

  function Quote(o) {
    var p = opts(o, 'text');
    var out = '<blockquote class="ic-quote">' + esc(p.text || p.quote || '');
    if (p.cite || p.byline) {
      out += '<cite class="ic-quote__cite">' + esc(p.cite || p.byline) + '</cite>';
    }
    return out + '</blockquote>';
  }

  /* ---------------- 版面基元 ----------------
     這些都吃 children（陣列或 HTML 字串），
     回傳套好基元 class 的容器。 */

  function box(layoutClass, o, extra) {
    var p = opts(o, 'children');
    var children = html(p.children || p.items || p.content || '');
    var style = '';
    if (extra) {
      for (var k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k) && p[k] != null) {
          style += extra[k] + ':' + String(p[k]).replace(/[";]/g, '') + ';';
        }
      }
    }
    return '<div class="' + layoutClass + (p.className ? ' ' + p.className : '') + '"' +
      attr('data-cols', p.cols) +
      attr('data-scheme', p.scheme) +
      attr('data-flush', p.flush) +
      (style ? ' style="' + style + '"' : '') +
      '>' + children + '</div>';
  }

  function Flow(o)     { return box('ic-flow', o, { space: '--ic-flow-space' }); }
  function Wrapper(o)  { return box('ic-wrapper', o); }
  function Region(o)   { return box('ic-region', o); }
  function Cluster(o)  { return box('ic-cluster', o, { gutter: '--ic-cluster-gutter' }); }
  function Repel(o)    { return box('ic-repel', o); }
  function Switcher(o) { return box('ic-switcher', o, { basis: '--ic-switcher-basis' }); }
  function Sidebar(o)  { return box('ic-sidebar', o, { width: '--ic-sidebar-width' }); }
  function Grid(o)     { return box('ic-grid', o, { min: '--ic-grid-min' }); }
  function Breakout(o) { return box('ic-breakout', o); }

  /* ---------------- 尺標樣本 ----------------
     把流體間距尺標畫成長條 —— 縮放視窗時每條會連續改變長度。 */

  var SPACE_STEPS = ['3xs', '2xs', 'xs', 's', 'm', 'l', 'xl', '2xl', '3xl'];

  function ScaleSpecimen(o) {
    var p = opts(o, 'steps');
    var steps = Array.isArray(p.steps) ? p.steps : SPACE_STEPS;
    var rows = '';
    for (var i = 0; i < steps.length; i++) {
      var name = String(steps[i]);
      rows += '<div class="ic-specimen__row">' +
        '<span class="ic-specimen__bar" style="inline-size:var(--ic-space-' + esc(name) + ')"></span>' +
        '<span class="ic-specimen__label">--ic-space-' + esc(name) + '</span>' +
        '</div>';
    }
    return '<div class="ic-specimen">' + rows + '</div>';
  }

  var API = {
    Heading: Heading, Lede: Lede, Prose: Prose, Meta: Meta,
    Eyebrow: Eyebrow, Link: Link, Button: Button, Badge: Badge,
    Field: Field, Rule: Rule, Card: Card, WorkCard: WorkCard,
    Quote: Quote, Flow: Flow, Wrapper: Wrapper, Region: Region,
    Cluster: Cluster, Repel: Repel, Switcher: Switcher, Sidebar: Sidebar,
    Grid: Grid, Breakout: Breakout, ScaleSpecimen: ScaleSpecimen,
    components: ['Heading', 'Lede', 'Prose', 'Meta', 'Eyebrow', 'Link',
      'Button', 'Badge', 'Field', 'Rule', 'Card', 'WorkCard', 'Quote',
      'Flow', 'Wrapper', 'Region', 'Cluster', 'Repel', 'Switcher',
      'Sidebar', 'Grid', 'Breakout', 'ScaleSpecimen'],
    version: '1.0.0'
  };

  global.IntrinsicCube = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
