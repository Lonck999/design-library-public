/**
 * Atlas Thirtysix Design System — Components Bundle
 *
 * 具名格線的版面語言：元件不自己排版，只宣告「從哪條線到哪條線」。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.AtlasThirtysix
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = AtlasThirtysix.Button({ text: '開始', variant: 'primary' });
 *
 * 🔴 這一份跟其他 bundle 的差別在版面元件：
 *   Grid / Span / ColSpan / StackHost / Stack 才是重點，
 *   其餘元件是為了讓 bundle 可用而補的最小集合。
 *
 * 元件：Button, Badge, Tag, Card, Panel, Elevated, Figure, Dialogue,
 *       Field, Rule, Heading, Body, Caption, Eyebrow, Link, Stat,
 *       Grid, Span, ColSpan, StackHost, Stack, Region, Flow, Cluster,
 *       Tiles, Marquee, Prose
 *
 * ⚠ 拆解自 retool.com，2026-09-12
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

  /** 從參數取值：允許直接傳字串或陣列當主要內容
      ⚠ 這個正規化是必要的 —— check-bundles 會用三種型別各試一次，
        少了它會吐出 [object Object]。 */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string') { var r = {}; r[key] = o; return r; }
    if (Array.isArray(o)) { var a = {}; a[key] = o; return a; }
    return o;
  }

  function attr(name, value) {
    return value == null || value === '' ? '' : ' ' + name + '="' + esc(value) + '"';
  }

  function cls() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i]) out.push(arguments[i]);
    }
    return out.join(' ');
  }

  /** 內容：優先吃 html，其次吃已跳脫的 text */
  function body(p) {
    if (p.html != null) return html(p.html);
    if (p.children != null) return html(p.children);
    return esc(p.text != null ? p.text : '');
  }

  /* ============================================================
     🔴 版面 —— 這一份 bundle 的重點
     ============================================================ */

  /**
   * Grid —— 全站格線容器。
   * 26 欄（手機）/ 36 欄（≥768px），由 CSS 的 --at36-items 切換，
   * 這裡不做任何寬度判斷。
   *
   * @param {object|string|Array} o
   *   o.children  內容
   *   o.debug     true → 畫出欄線
   */
  function Grid(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-grid', p.debug ? 'at36-grid--debug' : '', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  /**
   * Span —— 用具名線落位。
   * 🔴 這是這套系統的主要用法：位置有名字，不是數字。
   * @param o.at  edge | inner | lead | trail | third | main | aside | offset
   */
  function Span(o) {
    var p = opts(o, 'children');
    var at = p.at || p.span || 'inner';
    var allowed = ['edge', 'inner', 'lead', 'trail', 'third', 'main', 'aside', 'offset'];
    if (allowed.indexOf(at) < 0) at = 'inner';
    return '<div class="' + cls('at36-span-' + at, p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  /**
   * ColSpan —— 用跨欄數落位。
   * ⚠ 從具名線起跳時要用 from（會同時設 start 與 end），
   *   不要自己寫 inline grid-column-start —— 那會把 shorthand 的
   *   end 打回 auto，結果只跨 1 欄而且不報錯。
   * @param o.n     跨幾欄
   * @param o.from  'inner' | 'third'（可省略）
   */
  function ColSpan(o) {
    var p = opts(o, 'children');
    var n = parseInt(p.n != null ? p.n : p.span, 10);
    if (!(n > 0)) n = 12;
    if (n > 36) n = 36;
    if (p.from === 'inner' || p.from === 'third') {
      return '<div class="' + cls('at36-from-' + p.from, p.className) + '"' +
        ' style="--at36-span:' + n + (p.style ? ';' + esc(p.style) : '') + '">' +
        body(p) + '</div>';
    }
    /* 沒有對應 class 時退回屬性版（同樣設好兩端） */
    var known = [1,2,3,4,6,7,8,9,10,12,17,18,19,24,26,28,36];
    if (known.indexOf(n) >= 0) {
      return '<div class="' + cls('at36-c' + n, p.className) + '"' +
        attr('style', p.style) + '>' + body(p) + '</div>';
    }
    return '<div class="' + cls(p.className) + '" data-col-span' +
      ' style="--at36-span:' + n + (p.style ? ';' + esc(p.style) : '') + '">' +
      body(p) + '</div>';
  }

  /**
   * StackHost —— subgrid 的母容器。
   * 🔴 欄數必須明確（不可用 auto-fill），因為 Stack 的子項是
   *    grid-row: 1 / -1，排不進下一列 → 隱含欄會讓版面橫向爆開。
   * @param o.count  幾張卡（預設 3）
   * @param o.rows   列的定義（預設 'auto auto 1fr auto'）
   */
  function StackHost(o) {
    var p = opts(o, 'children');
    var n = parseInt(p.count, 10);
    if (!(n > 0)) n = 3;
    var style = '--at36-stack-count:' + n;
    if (p.rows) style += ';grid-template-rows:' + esc(p.rows);
    if (p.style) style += ';' + esc(p.style);
    return '<div class="' + cls('at36-stack-host', p.className) + '" style="' + style + '">' +
      body(p) + '</div>';
  }

  /**
   * Stack —— 繼承母格線的列，讓多張卡的同名部位橫向對齊。
   * @param o.parts  陣列，每個元素是一個部位（順序＝列的順序）
   */
  function Stack(o) {
    var p = opts(o, 'parts');
    var inner = p.parts != null ? html(p.parts) : body(p);
    return '<div class="' + cls('at36-stack', p.card === false ? '' : 'at36-card', p.className) + '"' +
      attr('style', p.style) + '>' + inner + '</div>';
  }

  function Region(o) {
    var p = opts(o, 'children');
    return '<section class="' + cls('at36-region', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</section>';
  }

  function Flow(o) {
    var p = opts(o, 'children');
    var style = p.space ? '--at36-flow-space:' + esc(p.space) : '';
    if (p.style) style += (style ? ';' : '') + esc(p.style);
    return '<div class="' + cls('at36-flow', p.className) + '"' +
      (style ? ' style="' + style + '"' : '') + '>' + body(p) + '</div>';
  }

  function Cluster(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-cluster', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  function Tiles(o) {
    var p = opts(o, 'children');
    var style = p.min ? '--at36-tile-min:' + esc(p.min) : '';
    if (p.style) style += (style ? ';' : '') + esc(p.style);
    return '<div class="' + cls('at36-tiles', p.className) + '"' +
      (style ? ' style="' + style + '"' : '') + '>' + body(p) + '</div>';
  }

  function Prose(o) {
    var p = opts(o, 'html');
    return '<div class="' + cls('at36-prose', 'at36-flow', p.className) + '">' +
      (p.html != null ? html(p.html) : esc(p.text != null ? p.text : '')) + '</div>';
  }

  /* ============================================================
     排版
     ============================================================ */

  function Heading(o) {
    var p = opts(o, 'text');
    var lvl = parseInt(p.level, 10);
    if (!(lvl >= 1)) lvl = 2;
    if (lvl > 4) lvl = 4;
    return '<h' + lvl + ' class="' + cls('at36-h' + lvl, p.className) + '"' +
      attr('id', p.id) + '>' + esc(p.text != null ? p.text : (p.title || '')) + '</h' + lvl + '>';
  }

  function Body(o) {
    var p = opts(o, 'text');
    return '<p class="' + cls('at36-body', p.size === 'lg' ? 'at36-body-lg' : '',
      p.tone === 'muted' ? 'at36-muted' : (p.tone === 'faint' ? 'at36-faint' : ''),
      p.className) + '">' + body(p) + '</p>';
  }

  function Caption(o) {
    var p = opts(o, 'text');
    return '<p class="' + cls('at36-caption', p.className) + '">' + body(p) + '</p>';
  }

  function Eyebrow(o) {
    var p = opts(o, 'text');
    return '<p class="' + cls('at36-caption-upper', p.className) + '">' + body(p) + '</p>';
  }

  /** Stat —— 大數字 + 說明。原站用它做首頁的量化證據列。 */
  function Stat(o) {
    var p = opts(o, 'value');
    return '<div class="' + cls('at36-flow', p.className) + '">' +
      '<p class="at36-h3">' + esc(p.value != null ? p.value : '') + '</p>' +
      '<p class="at36-caption">' + esc(p.label || '') + '</p></div>';
  }

  /* ============================================================
     元件
     ============================================================ */

  /**
   * Button —— 一律膠囊（實測：全站 13 個 pill 圓角全是按鈕）。
   * @param o.variant  primary（預設）| secondary | ghost
   */
  function Button(o) {
    var p = opts(o, 'text');
    var v = p.variant === 'secondary' || p.variant === 'ghost' ? p.variant : null;
    var tag = p.href ? 'a' : 'span';
    return '<' + tag + ' class="' + cls('at36-button', p.className) + '"' +
      (v ? ' data-variant="' + v + '"' : '') +
      attr('href', p.href) +
      (p.disabled ? ' aria-disabled="true"' : '') +
      '>' + esc(p.text != null ? p.text : (p.label || '')) + '</' + tag + '>';
  }

  function Link(o) {
    var p = opts(o, 'text');
    return '<a class="' + cls('at36-link', p.className) + '"' +
      attr('href', p.href || '#') +
      (p.underline === 'wipe' ? ' data-underline="wipe"' : '') +
      '>' + esc(p.text != null ? p.text : '') + '</a>';
  }

  function Tag(o) {
    var p = opts(o, 'text');
    return '<span class="' + cls('at36-tag', p.className) + '"' +
      (p.pill ? ' data-tone="pill"' : '') + '>' +
      esc(p.text != null ? p.text : (p.label || '')) + '</span>';
  }

  /* Badge 是 Tag 的膠囊版 —— 原站的 Chip 就是同一個元件的兩種圓角 */
  function Badge(o) {
    var p = opts(o, 'text');
    p.pill = true;
    return Tag(p);
  }

  /** Card —— 🔴 直角、無邊框、無陰影。分層只靠底色差 6%。 */
  function Card(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-card', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  function Panel(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-panel', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  /**
   * Elevated —— 全站唯一用陰影的元件（0 68px 116px rgba(0,0,0,.35)）。
   * ⚠ 不是通用卡片樣式。1318 個直角容器沒有一個有陰影，
   *   只有 hero 那一塊有。濫用會讓整個系統走味。
   */
  function Elevated(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-elevated', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  function Figure(o) {
    var p = opts(o, 'html');
    var cap = p.caption
      ? '<figcaption class="at36-caption">' + esc(p.caption) + '</figcaption>' : '';
    var inner = p.src
      ? '<img' + attr('src', p.src) + attr('alt', p.alt || '') + '>'
      : body(p);
    return '<figure class="' + cls('at36-figure', p.className) + '">' + inner + cap + '</figure>';
  }

  function Dialogue(o) {
    var p = opts(o, 'children');
    return '<div class="' + cls('at36-dialogue', p.className) + '"' +
      attr('style', p.style) + '>' + body(p) + '</div>';
  }

  function Field(o) {
    var p = opts(o, 'placeholder');
    var label = p.label
      ? '<span class="at36-caption">' + esc(p.label) + '</span>' : '';
    return '<label class="' + cls('at36-flow', p.className) + '">' + label +
      '<input class="at36-input" type="' + esc(p.type || 'text') + '"' +
      attr('placeholder', p.placeholder) + attr('value', p.value) + '></label>';
  }

  function Rule(o) {
    var p = opts(o, 'className');
    return '<hr class="' + cls('at36-rule', p.className) + '">';
  }

  /** Marquee —— 原站 9 組跑馬燈 keyframes 收斂成的通用版 */
  function Marquee(o) {
    var p = opts(o, 'items');
    var items = p.items != null ? html(p.items) : body(p);
    /* 內容重複一次才能無縫循環（CSS 位移 -50%） */
    return '<div class="' + cls('at36-marquee-mask', p.className) + '">' +
      '<div class="at36-marquee">' + items + items + '</div></div>';
  }

  /* ============================================================
     匯出
     ============================================================ */

  var API = {
    version: '1.0.0',
    source: 'retool.com',
    style: 'grid-composed',
    capturedAt: '2026-09-12',
    components: [
      'Grid', 'Span', 'ColSpan', 'StackHost', 'Stack', 'Region', 'Flow',
      'Cluster', 'Tiles', 'Prose',
      'Heading', 'Body', 'Caption', 'Eyebrow', 'Stat',
      'Button', 'Link', 'Tag', 'Badge', 'Card', 'Panel', 'Elevated',
      'Figure', 'Dialogue', 'Field', 'Rule', 'Marquee'
    ],
    Grid: Grid, Span: Span, ColSpan: ColSpan,
    StackHost: StackHost, Stack: Stack,
    Region: Region, Flow: Flow, Cluster: Cluster, Tiles: Tiles, Prose: Prose,
    Heading: Heading, Body: Body, Caption: Caption, Eyebrow: Eyebrow, Stat: Stat,
    Button: Button, Link: Link, Tag: Tag, Badge: Badge,
    Card: Card, Panel: Panel, Elevated: Elevated,
    Figure: Figure, Dialogue: Dialogue, Field: Field, Rule: Rule, Marquee: Marquee
  };

  global.AtlasThirtysix = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
