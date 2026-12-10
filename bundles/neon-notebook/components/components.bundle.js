/**
 * Neon Notebook Design System — Components Bundle
 *
 * 捲動驅動動畫用在**內容網站**的設計語言。
 * 拆解自 nerdy.dev（Adam Argyle），擷取於 2026-09-17 CST。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.NeonNotebook
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = NeonNotebook.Card({ title: '標題', body: '<p>內文</p>' });
 *
 * 🔴 設計約定：所有元件產出的都是**靜態可用**的 HTML。
 *   捲動動畫是 CSS 類別（.nn-reveal / .nn-exit / .nn-toc__item …）加上去的，
 *   不是元件的前提 —— 拿掉 motion.css，整組元件仍然完整可讀可操作。
 *
 * 🔴 與 scroll-cinema 的差異：那份的元件是「效果的載體」（Stack / HScroll /
 *   Carousel 本身就是捲動效果）。本份的元件是「內容網站的零件」
 *   （Card / Prose / Toc / PostItem），捲動效果是套在它們身上的修飾。
 *   TocList 是本份獨有的：純 CSS 捲動追蹤目錄（timeline-scope）。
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

  /** 從參數取值：允許直接傳字串或陣列當主要內容。
      ⚠ check-bundles.mjs 會用三種型別各試一次，三種都要能產出乾淨字串。 */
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

  /* ⚠ 只接受有限的數字，避免 undefined 混進來變成 NaN。 */
  function num(v, fallback) {
    var n = Number(v);
    return isFinite(n) ? n : fallback;
  }

  /* 取文字內容：物件可能用 text / title / label 任一個鍵 */
  function pick(o) {
    for (var i = 1; i < arguments.length; i++) {
      var v = o[arguments[i]];
      if (v != null && v !== '') return v;
    }
    return '';
  }

  /* ---------------------------------------------------------------
     排版
     --------------------------------------------------------------- */

  function Heading(o) {
    o = opts(o, 'text');
    var lvl = num(o.level, 2);
    if (lvl < 1) lvl = 1;
    if (lvl > 6) lvl = 6;
    var t = 'h' + lvl;
    var k = lvl === 1 ? 'nn-h1' : lvl === 2 ? 'nn-h2' : 'nn-h3';
    var text = pick(o, 'text', 'title', 'label');
    /* id 讓它能被目錄連結；.nn-anchor 讓它能具名時間軸 */
    var extra = o.anchor === false ? o.class : cls('nn-anchor', o.class);
    return '<' + t + ' class="' + cls(k, extra) + '"' + attr('id', o.id) + '>' +
      esc(text) + '</' + t + '>';
  }

  function Prose(o) {
    o = opts(o, 'body');
    var body = o.body != null ? o.body : (o.html != null ? o.html : o.text);
    if (body == null || body === '') body = '';
    var inner = html(body);
    /* 傳純文字時自動包 <p>，傳 HTML 時原樣輸出 */
    if (inner && inner.indexOf('<') !== 0) inner = '<p>' + esc(body) + '</p>';
    return '<div class="' + cls('nn-prose', o.class) + '">' + inner + '</div>';
  }

  function Small(o) {
    o = opts(o, 'text');
    return '<small class="' + cls('nn-small', o.class) + '">' +
      esc(pick(o, 'text', 'meta', 'label')) + '</small>';
  }

  function Quote(o) {
    o = opts(o, 'text');
    var t = pick(o, 'text', 'body', 'title');
    return '<blockquote class="' + cls('nn-quote', o.class) + '">' +
      (String(t).indexOf('<') === 0 ? html(t) : '<p>' + esc(t) + '</p>') +
      '</blockquote>';
  }

  function Code(o) {
    o = opts(o, 'text');
    var t = pick(o, 'text', 'code', 'body');
    if (o.block) {
      return '<pre class="nn-code"><code>' + esc(t) + '</code></pre>';
    }
    return '<code class="' + cls('nn-code', o.class) + '">' + esc(t) + '</code>';
  }

  function Link(o) {
    o = opts(o, 'text');
    var t = pick(o, 'text', 'label', 'title');
    return '<a class="' + cls('nn-link', o.class) + '"' +
      attr('href', o.href || '#') + '>' + esc(t) + '</a>';
  }

  function Tag(o) {
    o = opts(o, 'text');
    var t = pick(o, 'text', 'label', 'title');
    if (o.href) {
      return '<a class="' + cls('nn-tag', o.class) + '"' + attr('href', o.href) +
        '>' + esc(t) + '</a>';
    }
    return '<span class="' + cls('nn-tag', o.class) + '">' + esc(t) + '</span>';
  }

  function Tags(list) {
    var items = Array.isArray(list) ? list : (list && list.items) || [];
    var out = '';
    for (var i = 0; i < items.length; i++) out += Tag(items[i]);
    return '<div class="nn-tags">' + out + '</div>';
  }

  /* ---------------------------------------------------------------
     按鈕
     --------------------------------------------------------------- */

  function Button(o) {
    o = opts(o, 'text');
    var t = pick(o, 'text', 'label', 'title') || 'Button';
    var tag = o.href ? 'a' : 'button';
    var typeAttr = o.href ? attr('href', o.href) : ' type="button"';
    return '<' + tag + ' class="' + cls('nn-btn', o.class) + '"' + typeAttr + '>' +
      esc(t) + '</' + tag + '>';
  }

  /**
   * 實心「喜歡」鈕 —— 本份唯一的實心按鈕。
   * 🔴 底色 --nn-accent 上的字色是 --nn-accent-ink（深色），不是淺灰。
   *    原站那組是 2.43:1（不合格），本份 5.61:1。見 scripts/_nn-contrast.mjs。
   */
  function LikeButton(o) {
    o = opts(o, 'count');
    var c = num(pick(o, 'count', 'total', 'text'), 0);
    var label = o.label || '喜歡';
    return '<button type="button" class="' + cls('nn-like', o.class) + '"' +
      attr('aria-label', label) + '>' +
      '<span aria-hidden="true">♥</span><span>' + esc(String(c)) + '</span>' +
      '</button>';
  }

  /**
   * 圓形圖示鈕。原站的主要按鈕形態。
   * ⚠ 一排並列時會自動發不同顏色的光（CSS nth-of-type，不需要逐顆指定）。
   */
  function IconButton(o) {
    o = opts(o, 'label');
    var label = pick(o, 'label', 'text', 'title') || 'action';
    var glyph = o.glyph || '●';
    var tag = o.href ? 'a' : 'button';
    var typeAttr = o.href ? attr('href', o.href) : ' type="button"';
    return '<' + tag + ' class="' + cls('nn-icon-btn', o.class) + '"' + typeAttr +
      attr('aria-label', label) + '><span aria-hidden="true">' + esc(glyph) +
      '</span></' + tag + '>';
  }

  function ThemeSwitch(o) {
    o = opts(o, 'label');
    var label = pick(o, 'label', 'text') || '切換主題';
    return '<button type="button" class="' + cls('nn-theme-switch', o.class) + '"' +
      attr('aria-label', label) + '><span aria-hidden="true">◑</span></button>';
  }

  function Field(o) {
    o = opts(o, 'placeholder');
    return '<input class="' + cls('nn-field', o.class) + '"' +
      attr('type', o.type || 'text') +
      attr('placeholder', pick(o, 'placeholder', 'text', 'label')) +
      attr('aria-label', o.label || o.placeholder || 'input') + '>';
  }

  /* ---------------------------------------------------------------
     容器
     --------------------------------------------------------------- */

  function Card(o) {
    o = opts(o, 'body');
    var title = pick(o, 'title', 'label');
    var body = o.body != null ? o.body : o.text;
    var out = '';
    if (o.kicker) out += Small({ text: o.kicker });
    if (title) out += '<h3 class="nn-h3">' + esc(title) + '</h3>';
    if (body != null && body !== '') {
      out += String(body).indexOf('<') === 0 ? html(body) : '<p>' + esc(body) + '</p>';
    }
    if (o.meta) out += Small({ text: o.meta });
    return '<article class="' + cls('nn-card', o.class) + '">' + out + '</article>';
  }

  /** 貼文列表項目：原站 .PostItem 的角色。預設掛上 .nn-reveal（進場揭露）*/
  function PostItem(o) {
    o = opts(o, 'title');
    var title = pick(o, 'title', 'text', 'label') || 'Untitled';
    var href = o.href || '#';
    var out = '<h2 class="nn-h2"><a class="nn-link" href="' + esc(href) + '">' +
      esc(title) + '</a></h2>';
    if (o.dek) out += '<p class="nn-prose">' + esc(o.dek) + '</p>';
    if (o.meta) out += Small({ text: o.meta });
    var k = o.reveal === false ? 'nn-card' : 'nn-card nn-reveal';
    return '<article class="' + cls(k, o.class) + '">' + out + '</article>';
  }

  function List(items) {
    var arr = Array.isArray(items) ? items : (items && items.items) || [];
    var out = '';
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      out += '<li>' + (typeof v === 'string' ? v : PostItem(v)) + '</li>';
    }
    return '<ul class="nn-list">' + out + '</ul>';
  }

  function Figure(o) {
    o = opts(o, 'caption');
    var src = o.image || o.src;
    var out = '';
    if (src) out += '<img' + attr('src', src) + attr('alt', o.alt || '') + '>';
    var cap = pick(o, 'caption', 'text', 'label');
    if (cap) out += '<figcaption>' + esc(cap) + '</figcaption>';
    return '<figure class="' + cls('nn-figure', o.class) + '">' + out + '</figure>';
  }

  function Divider(o) {
    o = opts(o, 'class');
    return '<hr class="' + cls('nn-divider', typeof o === 'string' ? o : o.class) + '">';
  }

  /* ---------------------------------------------------------------
     捲動驅動的結構元件
     --------------------------------------------------------------- */

  /**
   * 閱讀進度條。
   * 🔴 它是 position: fixed，沒有可捲的祖先 —— 匿名 scroll() 會找不到東西。
   *    所以 variant 'article' 會綁具名軸 --nn-article，
   *    對應的容器要加 class="nn-progress-host"。
   */
  function Progress(o) {
    o = opts(o, 'variant');
    var v = pick(o, 'variant', 'text');
    var k = v === 'article' ? 'nn-progress nn-progress--article' : 'nn-progress';
    return '<div class="' + cls(k, o.class) + '" role="presentation"></div>';
  }

  /** 把內容包成具名捲動容器，供 Progress('article') 引用 */
  function ProgressHost(o) {
    o = opts(o, 'body');
    var body = o.body != null ? o.body : o.text;
    return '<div class="' + cls('nn-progress-host', o.class) + '">' +
      html(body) + '</div>';
  }

  /** 進場揭露包裝：variant = '' | 'side' | 'zoom' */
  function Reveal(o) {
    o = opts(o, 'body');
    var v = pick(o, 'variant');
    var k = 'nn-reveal' + (v ? ' nn-reveal--' + esc(v) : '');
    var body = o.body != null ? o.body : o.text;
    return '<div class="' + cls(k, o.class) + '">' + html(body) + '</div>';
  }

  /** 離場包裝：variant = '' | 'wide' */
  function Exit(o) {
    o = opts(o, 'body');
    var v = pick(o, 'variant');
    var k = 'nn-exit' + (v === 'wide' ? ' nn-exit--wide' : '');
    var body = o.body != null ? o.body : o.text;
    return '<div class="' + cls(k, o.class) + '">' + html(body) + '</div>';
  }

  /**
   * 🔴 純 CSS 捲動追蹤目錄 —— 本份最有價值的元件。
   *
   * 產出的 .nn-toc-host 會宣告 timeline-scope，把 12 個具名軸提升到共同祖先，
   * 文章裡的 .nn-anchor 標題各自 view-timeline-name，目錄項目再引用回去。
   * 一行 JS 都不需要（這個函式只是產 HTML，不綁任何事件）。
   *
   * ⚠ 超過 12 個標題的部分不會被追蹤 —— 不會壞，只是沒有游標。
   *    要更多就自己擴充 motion.css 的 timeline-scope 清單。
   */
  function TocList(items) {
    var arr = Array.isArray(items) ? items : (items && items.items) || [];
    var out = '';
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      var text = typeof v === 'string' ? v : pick(v, 'text', 'title', 'label');
      var href = typeof v === 'string' ? '#' : (v.href || '#');
      var sub = typeof v === 'object' && v.level && num(v.level, 2) > 2;
      out += '<a class="nn-toc__item' + (sub ? ' nn-toc__item--sub' : '') + '"' +
        attr('href', href) + '>' + esc(text) + '</a>';
    }
    return '<nav class="nn-toc" aria-label="目錄">' + out + '</nav>';
  }

  /** 文章外框：宣告 timeline-scope 的那一層 */
  function Article(o) {
    o = opts(o, 'body');
    var body = o.body != null ? o.body : o.text;
    return '<div class="' + cls('nn-article nn-toc-host', o.class) + '">' +
      html(body) + '</div>';
  }

  /** 收合式頁首 */
  function Header(o) {
    o = opts(o, 'links');
    var links = o.links || [];
    var out = '';
    if (o.brand) out += '<a class="nn-link" href="' + esc(o.href || '#') + '">' +
      esc(o.brand) + '</a>';
    for (var i = 0; i < links.length; i++) out += Link(links[i]);
    return '<nav class="' + cls('nn-nav nn-head', o.class) + '">' + out + '</nav>';
  }

  /** 尾端淡出包裝 */
  function Tail(o) {
    o = opts(o, 'body');
    var v = pick(o, 'variant');
    var k = 'nn-tail' + (v === 'late' ? ' nn-tail--late' : '');
    var body = o.body != null ? o.body : o.text;
    return '<div class="' + cls(k, o.class) + '">' + html(body) + '</div>';
  }

  /** 橫向時間軸（窄螢幕 scroll-snap，寬螢幕轉直向） */
  function Timeline(items) {
    var arr = Array.isArray(items) ? items : (items && items.items) || [];
    var out = '';
    for (var i = 0; i < arr.length; i++) {
      var v = arr[i];
      var text = typeof v === 'string' ? v : pick(v, 'text', 'label', 'title');
      out += '<li>' + esc(text) + '</li>';
    }
    return '<ul class="nn-timeline">' + out + '</ul>';
  }

  function Footer(o) {
    o = opts(o, 'body');
    var body = o.body != null ? o.body : o.text;
    return '<footer class="' + cls('nn-footer', o.class) + '">' + html(body) + '</footer>';
  }

  /**
   * range token 展示表。
   * ⚠ 值的欄位留空由 CSS/JS 在頁面上填，避免把 token 值寫死兩份
   *   （G-8：同一個值寫在兩個地方，改一邊另一邊不會有訊號）。
   */
  function RangeSpecimen(list) {
    var names = Array.isArray(list) && list.length ? list
      : ['enter', 'enter-late', 'exit', 'exit-wide', 'tail', 'tail-late', 'early', 'head'];
    var rows = '';
    for (var i = 0; i < names.length; i++) {
      var n = typeof names[i] === 'string' ? names[i] : pick(names[i], 'text', 'label');
      rows += '<tr><td><code class="nn-code">--nn-range-' + esc(n) + '</code></td>' +
        '<td class="nn-specimen__val" data-token="--nn-range-' + esc(n) + '"></td></tr>';
    }
    return '<table class="nn-specimen"><thead><tr><th>token</th>' +
      '<th>animation-range 值</th></tr></thead><tbody>' + rows + '</tbody></table>';
  }

  var API = {
    Heading: Heading, Prose: Prose, Small: Small, Quote: Quote, Code: Code,
    Link: Link, Tag: Tag, Tags: Tags,
    Button: Button, LikeButton: LikeButton, IconButton: IconButton,
    ThemeSwitch: ThemeSwitch, Field: Field,
    Card: Card, PostItem: PostItem, List: List, Figure: Figure, Divider: Divider,
    Progress: Progress, ProgressHost: ProgressHost,
    Reveal: Reveal, Exit: Exit, Tail: Tail,
    TocList: TocList, Article: Article, Header: Header,
    Timeline: Timeline, Footer: Footer, RangeSpecimen: RangeSpecimen,
    components: ['Heading', 'Prose', 'Small', 'Quote', 'Code', 'Link', 'Tag', 'Tags',
      'Button', 'LikeButton', 'IconButton', 'ThemeSwitch', 'Field',
      'Card', 'PostItem', 'List', 'Figure', 'Divider',
      'Progress', 'ProgressHost', 'Reveal', 'Exit', 'Tail',
      'TocList', 'Article', 'Header', 'Timeline', 'Footer', 'RangeSpecimen'],
    version: '1.0.0'
  };

  global.NeonNotebook = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
