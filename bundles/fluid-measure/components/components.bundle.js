/**
 * Fluid Measure Design System — Components Bundle
 *
 * 內在式版面的語言：元件依「自己有多寬」決定樣子，不依視窗寬。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.FluidMeasure
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = FluidMeasure.Button({ label: '開始', variant: 'primary' });
 *
 * 元件：Button, Badge, Card, Panel, Post, Input, Dialogue, Figure,
 *       Code, Prose, Heading, Link, Grid, Sidebar, Cluster, Container,
 *       Wrapper, Advert, ScaleSpecimen
 *
 * ⚠ 拆解自 piccalil.li，2026-09-08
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
  /* 允許呼叫端傳字串、物件或陣列 —— 與 check-bundles.mjs 的三型別探測相容。
     ⚠ 沒有這層轉換就會吐出 [object Object]。 */
  function txt(v, fallback) {
    if (v == null) return fallback == null ? '' : fallback;
    if (typeof v === 'string' || typeof v === 'number') return String(v);
    if (Array.isArray(v)) return v.map(function (x) { return txt(x, ''); }).join('');
    if (typeof v === 'object') {
      var k = ['label', 'text', 'title', 'content', 'html', 'children', 'body'];
      for (var i = 0; i < k.length; i++) {
        if (v[k[i]] != null) return txt(v[k[i]], fallback);
      }
    }
    return fallback == null ? '' : fallback;
  }
  function opts(v) {
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : {};
  }
  function kids(v) {
    if (Array.isArray(v)) return v.map(function (x) { return txt(x, ''); }).join('');
    var o = opts(v);
    if (Array.isArray(o.items)) return o.items.map(function (x) { return txt(x, ''); }).join('');
    if (Array.isArray(o.children)) return o.children.map(function (x) { return txt(x, ''); }).join('');
    return txt(v, '');
  }

  /* ---------- 按鈕 ---------- */
  function Button(o) {
    var c = opts(o);
    var label = txt(o, '按鈕');
    var variant = c.variant || 'default';
    var klass = variant === 'primary' ? 'fm-button--primary'
              : variant === 'ghost' || variant === 'secondary' ? 'fm-button--ghost'
              : 'fm-button';
    var comp = variant === 'primary' ? 'button-primary'
             : (variant === 'ghost' || variant === 'secondary') ? 'button-secondary'
             : 'button';
    var tag = c.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls(klass, c.className) + '" data-comp="' + comp + '"' +
      (c.href ? ' href="' + esc(c.href) + '"' : ' type="' + esc(c.type || 'button') + '"') +
      attrs(c.attrs) + '>' + label + '</' + tag + '>';
  }

  /* ---------- 徽章 ---------- */
  function Badge(o) {
    var c = opts(o);
    return '<span class="' + cls('fm-badge', c.className) + '" data-comp="tag">' +
      txt(o, '標籤') + '</span>';
  }

  /* ---------- 卡片：預設無盒子（原站實測 bg/border/shadow 全為 0）---------- */
  function Card(o) {
    var c = opts(o);
    var inner = c.title
      ? '<h3 class="fm-h3">' + esc(c.title) + '</h3>' +
        (c.body ? '<p class="fm-prose">' + txt(c.body, '') + '</p>' : '') +
        (c.href ? '<a class="fm-link" href="' + esc(c.href) + '">' + esc(c.linkText || '閱讀更多') + '</a>' : '')
      : kids(o);
    return '<article class="' + cls('fm-card', c.ruled && 'fm-card--ruled', c.className) +
      '" data-comp="card">' + inner + '</article>';
  }

  /* ---------- 填色面板：需要實體邊界時才用 ---------- */
  function Panel(o) {
    var c = opts(o);
    return '<div class="' + cls('fm-card--filled', c.className) + '" data-comp="panel">' +
      kids(o) + '</div>';
  }

  /* ---------- 文章列：唯一有分隔線的元件 ---------- */
  function Post(o) {
    var c = opts(o);
    var inner = c.title
      ? '<h3 class="fm-h3">' + esc(c.title) + '</h3>' +
        (c.body ? '<p class="fm-prose">' + txt(c.body, '') + '</p>' : '')
      : kids(o);
    return '<article class="' + cls('fm-post', c.className) + '">' + inner + '</article>';
  }

  /* ---------- 輸入 ---------- */
  function Input(o) {
    var c = opts(o);
    var field = '<input class="' + cls('fm-input', c.className) + '" data-comp="input" type="' +
      esc(c.type || 'text') + '"' +
      (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : '') +
      (c.value != null ? ' value="' + esc(c.value) + '"' : '') + attrs(c.attrs) + '>';
    if (!c.label) return field;
    return '<label class="fm-flow" style="display:block">' +
      '<span class="fm-subtle">' + esc(c.label) + '</span>' + field + '</label>';
  }

  /* ---------- 對話框 ---------- */
  function Dialogue(o) {
    var c = opts(o);
    return '<div class="' + cls('fm-dialogue', c.className) + '" data-comp="dialogue">' +
      kids(o) + '</div>';
  }

  /* ---------- 圖說 ---------- */
  function Figure(o) {
    var c = opts(o);
    var media = c.src
      ? '<img src="' + esc(c.src) + '" alt="' + esc(c.alt || '') + '">'
      : (c.media ? txt(c.media, '') : '');
    return '<figure class="' + cls('fm-figure', c.className) + '" data-comp="figure">' + media +
      (c.caption ? '<figcaption>' + esc(c.caption) + '</figcaption>' : '') + '</figure>';
  }

  /* ---------- 程式碼 ---------- */
  function Code(o) {
    var c = opts(o);
    return '<code class="' + cls('fm-code', c.className) + '" data-comp="code">' +
      esc(txt(o, '')) + '</code>';
  }

  /* ---------- 內文：限制行長 ---------- */
  function Prose(o) {
    var c = opts(o);
    return '<div class="' + cls('fm-prose', c.lede && 'fm-lede', c.className) +
      '" data-comp="prose">' + txt(o, '') + '</div>';
  }

  /* ---------- 標題 ---------- */
  function Heading(o) {
    var c = opts(o);
    var lvl = Math.min(Math.max(parseInt(c.level, 10) || 2, 1), 3);
    return '<h' + lvl + ' class="' + cls('fm-h' + lvl, c.className) + '" data-comp="h' + lvl + '">' +
      txt(o, '標題') + '</h' + lvl + '>';
  }

  /* ---------- 連結 ---------- */
  function Link(o) {
    var c = opts(o);
    return '<a class="' + cls('fm-link', c.className) + '" data-comp="link" href="' +
      esc(c.href || '#') + '">' + txt(o, '連結') + '</a>';
  }

  /* ---------- 內在式格線：欄數由容器決定，無斷點 ---------- */
  function Grid(o) {
    var c = opts(o);
    var style = c.min ? ' style="--fm-grid-min:' + esc(c.min) + '"' : '';
    return '<div class="' + cls('fm-grid', c.variant === 'thirds' && 'fm-grid--thirds',
      c.variant === 'wide' && 'fm-grid--wide', c.className) + '"' + style + '>' +
      kids(o) + '</div>';
  }

  /* ---------- 側欄：內容決定寬度，無 media query ---------- */
  function Sidebar(o) {
    var c = opts(o);
    var style = c.sideWidth ? ' style="--fm-sidebar-width:' + esc(c.sideWidth) + '"' : '';
    return '<div class="' + cls('fm-sidebar', c.className) + '"' + style + '>' + kids(o) + '</div>';
  }

  /* ---------- 叢集 ---------- */
  function Cluster(o) {
    var c = opts(o);
    return '<div class="' + cls('fm-cluster', c.className) + '">' + kids(o) + '</div>';
  }

  /* ---------- 容器：宣告「我是可被查詢的容器」---------- */
  function Container(o) {
    var c = opts(o);
    var kind = c.name === 'advert' ? 'fm-container--advert'
             : c.name === 'summary' ? 'fm-container--summary'
             : c.name === 'media' ? 'fm-container--media'
             : 'fm-container';
    return '<div class="' + cls(kind, c.className) + '">' + kids(o) + '</div>';
  }

  /* ---------- 版心 ---------- */
  function Wrapper(o) {
    var c = opts(o);
    return '<div class="' + cls('fm-wrapper', c.region !== false && 'fm-region', c.className) +
      '">' + kids(o) + '</div>';
  }

  /* ---------- 橫幅：容器查詢的示範元件 ---------- */
  function Advert(o) {
    var c = opts(o);
    var inner = c.title
      ? '<span class="fm-badge">' + esc(c.badge || '公告') + '</span>' +
        '<p style="margin:0">' + esc(c.title) + '</p>' +
        (c.href ? Button({ label: c.action || '前往', variant: 'primary', href: c.href }) : '')
      : kids(o);
    return '<div class="' + cls('fm-container--advert', 'fm-advert', c.className) + '">' +
      '<div class="fm-advert__inner" style="display:flex;gap:var(--fm-space-s)">' +
      inner + '</div></div>';
  }

  /* ---------- 尺標樣本：展示某一階在當下視窗的實際大小 ---------- */
  function ScaleSpecimen(o) {
    var c = opts(o);
    var step = c.step != null ? String(c.step) : '0';
    var name = '--fm-step-' + step;
    return '<div class="fm-cluster">' +
      '<code class="fm-code">' + esc(name) + '</code>' +
      '<span style="font-family:var(--fm-font-display);font-size:var(' + esc(name) +
      ');font-weight:700;line-height:1.1">' + esc(txt(o, 'Aa')) + '</span></div>';
  }

  var API = {
    Button: Button, Badge: Badge, Card: Card, Panel: Panel, Post: Post,
    Input: Input, Dialogue: Dialogue, Figure: Figure, Code: Code,
    Prose: Prose, Heading: Heading, Link: Link, Grid: Grid,
    Sidebar: Sidebar, Cluster: Cluster, Container: Container,
    Wrapper: Wrapper, Advert: Advert, ScaleSpecimen: ScaleSpecimen,
    components: ['Button', 'Badge', 'Card', 'Panel', 'Post', 'Input', 'Dialogue',
      'Figure', 'Code', 'Prose', 'Heading', 'Link', 'Grid', 'Sidebar',
      'Cluster', 'Container', 'Wrapper', 'Advert', 'ScaleSpecimen'],
    version: '1.0.0'
  };

  global.FluidMeasure = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
