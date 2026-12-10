/**
 * LaTeX Manuscript Design System — Components Bundle
 *
 * LaTeX 文稿排版慣例的設計語言。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.LatexManuscript
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = LatexManuscript.Prose('<p>正文…</p>');
 *
 * ============================================================
 * 🔴 設計約定一：元件不產出任何顏色、字級、間距的行內樣式。
 *
 *   這一份的識別度全部在 CSS 的排版行為 token 上
 *   （--lx-justify / --lx-hyphens / --lx-indent / --lx-measure）。
 *   JS 一旦拼接行內樣式，那些 token 就被繞過了。
 *
 * 🔴 設計約定二：段落縮排不由 JS 加 class。
 *
 *   「區塊的第一段不縮排」在 CSS 用相鄰選擇器自動處理
 *   （h2 + p、blockquote + p…）。JS 若插手會兩邊打架，
 *   而且 JS 不知道這個元件最後會被插進哪裡。
 *
 * 🔴 設計約定三：編號由 CSS counter 產生，不由 JS 計數。
 *
 *   定理、定義、圖、表、目錄的編號全部是 counter + ::before。
 *   理由：插入一個新定理時，後面的編號要自動全部往後移。
 *   JS 計數的話，動態插入就要重算一遍，而且伺服器端算不了。
 *
 * 🔴 設計約定四：側註的折疊是純 CSS（checkbox + :checked）。
 *
 *   不需要 JS。Sidenote() 產出 label + 隱藏 checkbox + aside 三件一組，
 *   窄螢幕（<1050px）由 @media 接手展開。
 *
 * 元件：Page, Prose, Paragraph, Title, Author, DateLine, Abstract,
 *       Heading, Toc, Sidenote, SidenoteRef, Theorem, Lemma,
 *       Definition, Proof, Display, Quote, Figure, Table, Columns,
 *       List, DefList, Bibliography, Footnotes, FootnoteRef,
 *       Code, Pre, Kbd, Button, Link, Input, Meta, Rule, Asterism,
 *       SkipLink, SmallCaps, Num
 *
 * 拆解自 latex.vercel.app（LaTeX.css）
 */
(function (global) {
  'use strict';

  /* ---------- 基礎工具 ---------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 把字串／陣列／null 正規化成 HTML 字串（不轉義，允許巢狀元件） */
  function html(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(html).join('');
    return String(v);
  }

  /**
   * 從參數取值：允許直接傳字串或陣列當主要內容。
   * 三種呼叫形式都要支援，否則 check-bundles 的探針會拿到 [object Object]。
   */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string' || Array.isArray(o)) {
      var r = {};
      r[key] = o;
      return r;
    }
    if (typeof o !== 'object') {
      var r2 = {};
      r2[key] = String(o);
      return r2;
    }
    return o;
  }

  /** 組 class 字串 */
  function cls() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (a) out.push(String(a));
    }
    return out.join(' ');
  }

  /** 組屬性字串 */
  function attrs(o) {
    if (!o) return '';
    var out = '';
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var v = o[k];
      if (v == null || v === false) continue;
      if (v === true) { out += ' ' + k; continue; }
      out += ' ' + k + '="' + esc(v) + '"';
    }
    return out;
  }

  /** 側註的唯一 id（折疊用的 label for= 要指到 checkbox）*/
  var sideSeq = 0;
  function nextSideId() {
    sideSeq += 1;
    return 'lx-sn-' + sideSeq;
  }

  /* ============================================================
     版面
     ============================================================ */

  /**
   * 整頁容器。版心 80ch、計數器歸零都在這裡。
   * @param o.children 內容
   * @param o.theme    'light' | 'dark' | 'auto'
   */
  function Page(o) {
    o = opts(o, 'children');
    var themeCls = o.theme === 'dark' ? 'lx-dark'
      : o.theme === 'auto' ? 'lx-dark-auto' : '';
    return '<div class="' + cls('lx-page', themeCls, o.class) + '"' +
      attrs(o.attrs) + '>' + html(o.children) + '</div>';
  }

  /**
   * 正文容器。justify + hyphens + 數字型態都在這一層生效。
   * @param o.indent false = 關掉首行縮排，改用段距
   */
  function Prose(o) {
    o = opts(o, 'children');
    var indentCls = o.indent === false ? '' : 'lx-indent-pars';
    return '<div class="' + cls('lx-prose', indentCls, o.class) + '"' +
      attrs(o.attrs) + '>' + html(o.children) + '</div>';
  }

  function Paragraph(o) {
    o = opts(o, 'children');
    /* noIndent 用 class 不用行內 style —— 見設計約定一 */
    return '<p class="' + cls(o.noIndent ? 'lx-no-indent' : '', o.class) + '">' +
      html(o.children) + '</p>';
  }

  function Title(o) {
    o = opts(o, 'text');
    return '<h1 class="' + cls('lx-title', o.class) + '">' + esc(o.text) + '</h1>';
  }

  /** 作者名：小型大寫。需要字型有 smcp，見 tokens/fonts.css */
  function Author(o) {
    o = opts(o, 'text');
    return '<p class="' + cls('lx-author', o.class) + '">' + esc(o.text) + '</p>';
  }

  function DateLine(o) {
    o = opts(o, 'text');
    return '<p class="' + cls('lx-date', o.class) + '">' + esc(o.text) + '</p>';
  }

  function Abstract(o) {
    o = opts(o, 'children');
    var head = o.title === false ? '' :
      '<h2>' + esc(o.title || 'Abstract') + '</h2>';
    return '<section class="' + cls('lx-abstract', o.class) + '">' +
      head + html(o.children) + '</section>';
  }

  function Heading(o) {
    o = opts(o, 'text');
    var lvl = Math.min(4, Math.max(1, parseInt(o.level, 10) || 2));
    return '<h' + lvl + attrs(o.id ? { id: o.id } : null) +
      (o.class ? ' class="' + esc(o.class) + '"' : '') + '>' +
      esc(o.text) + '</h' + lvl + '>';
  }

  /* ============================================================
     側註（本 bundle 的招牌元件）
     ============================================================ */

  /**
   * 側註。三件一組：可點的編號 label + 隱藏 checkbox + aside。
   * 寬螢幕 float 到版心外；窄螢幕折成可展開的行內註。
   * 折疊完全由 CSS 處理，這裡不掛任何事件。
   */
  function Sidenote(o) {
    o = opts(o, 'children');
    var id = o.id || nextSideId();
    var side = o.left ? ' lx-left' : '';
    return '<label class="lx-sidenote-toggle-label" for="' + esc(id) + '">&#8226;</label>' +
      '<input type="checkbox" id="' + esc(id) + '" class="lx-sidenote-toggle">' +
      '<aside class="' + cls('lx-sidenote' + side, o.class) + '" id="' + esc(id) + '-note">' +
      html(o.children) + '</aside>';
  }

  /** 側註編號（上標數字，由 CSS counter 產生內容）*/
  function SidenoteRef(o) {
    o = opts(o, 'href');
    return '<a class="lx-sidenote-ref" href="' + esc(o.href || '#') + '"></a>';
  }

  /* ============================================================
     文稿環境（定理／引理／定義／證明）
     ============================================================ */

  function makeEnv(klass) {
    return function (o) {
      o = opts(o, 'children');
      return '<div class="' + cls(klass, o.class) + '"' +
        attrs(o.title ? { title: o.title } : null) + '>' +
        html(o.children) + '</div>';
    };
  }

  var Theorem = makeEnv('lx-theorem');
  var Lemma = makeEnv('lx-lemma');
  var Definition = makeEnv('lx-definition');
  var Proof = makeEnv('lx-proof');

  /** 展示型公式：置中、等高數字 */
  function Display(o) {
    o = opts(o, 'children');
    return '<div class="' + cls('lx-display', o.class) + '">' +
      html(o.children) + '</div>';
  }

  /* ============================================================
     引文、圖、表
     ============================================================ */

  function Quote(o) {
    o = opts(o, 'children');
    var c = o.cite ? '<cite>' + esc(o.cite) + '</cite>' : '';
    return '<blockquote class="' + cls('lx-quote', o.class) + '">' +
      html(o.children) + c + '</blockquote>';
  }

  function Figure(o) {
    o = opts(o, 'children');
    var cap = o.caption
      ? '<figcaption class="lx-figcaption">' + esc(o.caption) + '</figcaption>' : '';
    return '<figure class="' + cls('lx-figure', o.class) + '">' +
      html(o.children) + cap + '</figure>';
  }

  /**
   * booktabs 表格：只有橫線，沒有直線。
   * @param o.head    表頭陣列
   * @param o.rows    二維陣列
   * @param o.caption 表說明（編號由 counter 產生）
   * @param o.numCols 哪幾欄是數字（0-based），套 .lx-num 靠右對齊
   */
  function Table(o) {
    o = opts(o, 'rows');
    var numCols = o.numCols || [];
    function isNum(i) {
      for (var k = 0; k < numCols.length; k++) if (numCols[k] === i) return true;
      return false;
    }
    var out = '<table class="' + cls('lx-table', o.class) + '">';
    if (o.caption) out += '<caption class="lx-caption">' + esc(o.caption) + '</caption>';
    if (o.head && o.head.length) {
      out += '<thead><tr>';
      for (var i = 0; i < o.head.length; i++) {
        out += '<th scope="col"' + (isNum(i) ? ' class="lx-num"' : '') + '>' +
          esc(o.head[i]) + '</th>';
      }
      out += '</tr></thead>';
    }
    var rows = o.rows || [];
    out += '<tbody>';
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r];
      if (!Array.isArray(row)) row = [row];
      out += '<tr>';
      for (var c = 0; c < row.length; c++) {
        out += '<td' + (isNum(c) ? ' class="lx-num"' : '') + '>' + esc(row[c]) + '</td>';
      }
      out += '</tr>';
    }
    out += '</tbody></table>';
    return out;
  }

  function Columns(o) {
    o = opts(o, 'children');
    return '<div class="' + cls('lx-columns', o.class) + '">' +
      html(o.children) + '</div>';
  }

  /* ============================================================
     清單
     ============================================================ */

  function List(o) {
    o = opts(o, 'items');
    var tag = o.ordered ? 'ol' : 'ul';
    var items = o.items || [];
    if (!Array.isArray(items)) items = [items];
    var out = '<' + tag + (o.class ? ' class="' + esc(o.class) + '"' : '') + '>';
    for (var i = 0; i < items.length; i++) out += '<li>' + html(items[i]) + '</li>';
    return out + '</' + tag + '>';
  }

  function DefList(o) {
    o = opts(o, 'items');
    var items = o.items || [];
    if (!Array.isArray(items)) items = [items];
    var out = '<dl class="' + cls('lx-deflist', o.class) + '">';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      if (typeof it === 'string') it = { term: it, desc: '' };
      out += '<dt>' + esc(it.term) + '</dt><dd>' + html(it.desc) + '</dd>';
    }
    return out + '</dl>';
  }

  /** 參考文獻：懸掛縮排 */
  function Bibliography(o) {
    o = opts(o, 'items');
    var items = o.items || [];
    if (!Array.isArray(items)) items = [items];
    var out = '<ol class="' + cls('lx-bibliography', o.class) + '">';
    for (var i = 0; i < items.length; i++) out += '<li>' + html(items[i]) + '</li>';
    return out + '</ol>';
  }

  /** 目錄：階層編號由 counters() 產生（1 / 1.1 / 1.1.1）*/
  function Toc(o) {
    o = opts(o, 'items');
    function build(items) {
      if (!items || !items.length) return '';
      var out = '<ol>';
      for (var i = 0; i < items.length; i++) {
        var it = items[i];
        if (typeof it === 'string') it = { text: it };
        out += '<li>';
        out += it.href
          ? '<a class="lx-link" href="' + esc(it.href) + '">' + esc(it.text) + '</a>'
          : esc(it.text);
        if (it.children && it.children.length) out += build(it.children);
        out += '</li>';
      }
      return out + '</ol>';
    }
    var items = o.items || [];
    if (!Array.isArray(items)) items = [items];
    return '<nav class="' + cls('lx-toc', o.class) + '"' +
      attrs({ 'aria-label': o.label || 'Table of contents' }) + '>' +
      build(items) + '</nav>';
  }

  /* ============================================================
     腳註
     ============================================================ */

  function FootnoteRef(o) {
    o = opts(o, 'n');
    var n = o.n == null ? '' : o.n;
    return '<a class="lx-sidenote-ref" href="#fn-' + esc(n) + '" id="fnref-' + esc(n) +
      '"><sup>' + esc(n) + '</sup></a>';
  }

  function Footnotes(o) {
    o = opts(o, 'items');
    var items = o.items || [];
    if (!Array.isArray(items)) items = [items];
    var out = '<section class="' + cls('lx-footnotes', o.class) + '"><ol>';
    for (var i = 0; i < items.length; i++) {
      out += '<li id="fn-' + (i + 1) + '">' + html(items[i]) + '</li>';
    }
    return out + '</ol></section>';
  }

  /* ============================================================
     碼區與 UI
     ============================================================ */

  function Code(o) {
    o = opts(o, 'text');
    return '<code class="' + cls('lx-code', o.class) + '">' + esc(o.text) + '</code>';
  }

  function Pre(o) {
    o = opts(o, 'text');
    return '<pre class="' + cls('lx-pre', o.class) + '"><code class="lx-code">' +
      esc(o.text) + '</code></pre>';
  }

  function Kbd(o) {
    o = opts(o, 'text');
    return '<kbd class="' + cls('lx-kbd', o.class) + '">' + esc(o.text) + '</kbd>';
  }

  function Button(o) {
    o = opts(o, 'text');
    var variant = o.variant === 'primary' ? 'lx-button-primary' : '';
    return '<button type="' + esc(o.type || 'button') + '" class="' +
      cls('lx-button', variant, o.class) + '"' + attrs(o.attrs) + '>' +
      esc(o.text) + '</button>';
  }

  function Link(o) {
    o = opts(o, 'text');
    return '<a class="' + cls('lx-link', o.class) + '" href="' +
      esc(o.href || '#') + '"' + attrs(o.attrs) + '>' + esc(o.text) + '</a>';
  }

  function Input(o) {
    o = opts(o, 'placeholder');
    return '<input class="' + cls('lx-input', o.class) + '" type="' +
      esc(o.type || 'text') + '"' +
      attrs({ placeholder: o.placeholder, name: o.name, value: o.value }) + '>';
  }

  function Meta(o) {
    o = opts(o, 'text');
    return '<p class="' + cls('lx-meta', o.class) + '">' + esc(o.text) + '</p>';
  }

  function Rule(o) {
    o = opts(o, 'class');
    return '<hr class="' + cls('lx-rule', o.class) + '">';
  }

  /** 星號三連：分節但不換頁（印刷品的做法）*/
  function Asterism(o) {
    o = opts(o, 'class');
    return '<hr class="' + cls('lx-asterism', o.class) + '">';
  }

  function SkipLink(o) {
    o = opts(o, 'text');
    return '<a class="' + cls('lx-skip', o.class) + '" href="' +
      esc(o.href || '#main') + '">' + esc(o.text || 'Skip to content') + '</a>';
  }

  /* ---------- 行內排版工具 ---------- */

  /** 小型大寫。需要字型有 smcp，否則瀏覽器會合成假的 */
  function SmallCaps(o) {
    o = opts(o, 'text');
    return '<span class="' + cls('lx-smallcaps', o.class) + '">' + esc(o.text) + '</span>';
  }

  /**
   * 數字型態切換。
   * @param o.variant 'table'（等高等寬，表格用）| 'body'（舊體，正文用）
   * 由呼叫端指定，JS 不猜 —— 同一個 2026 在正文與表格要不同型態，
   * 那是語意問題不是型別問題。
   */
  function Num(o) {
    o = opts(o, 'text');
    var k = o.variant === 'table' ? 'lx-num-table' : 'lx-num-body';
    return '<span class="' + cls(k, o.class) + '">' + esc(o.text) + '</span>';
  }

  /* ============================================================
     API
     ============================================================ */

  var API = {
    Page: Page,
    Prose: Prose,
    Paragraph: Paragraph,
    Title: Title,
    Author: Author,
    DateLine: DateLine,
    Abstract: Abstract,
    Heading: Heading,

    Sidenote: Sidenote,
    SidenoteRef: SidenoteRef,

    Theorem: Theorem,
    Lemma: Lemma,
    Definition: Definition,
    Proof: Proof,
    Display: Display,

    Quote: Quote,
    Figure: Figure,
    Table: Table,
    Columns: Columns,

    List: List,
    DefList: DefList,
    Bibliography: Bibliography,
    Toc: Toc,

    FootnoteRef: FootnoteRef,
    Footnotes: Footnotes,

    Code: Code,
    Pre: Pre,
    Kbd: Kbd,

    Button: Button,
    Link: Link,
    Input: Input,
    Meta: Meta,
    Rule: Rule,
    Asterism: Asterism,
    SkipLink: SkipLink,

    SmallCaps: SmallCaps,
    Num: Num,

    components: [
      'Page', 'Prose', 'Paragraph', 'Title', 'Author', 'DateLine',
      'Abstract', 'Heading',
      'Sidenote', 'SidenoteRef',
      'Theorem', 'Lemma', 'Definition', 'Proof', 'Display',
      'Quote', 'Figure', 'Table', 'Columns',
      'List', 'DefList', 'Bibliography', 'Toc',
      'FootnoteRef', 'Footnotes',
      'Code', 'Pre', 'Kbd',
      'Button', 'Link', 'Input', 'Meta', 'Rule', 'Asterism', 'SkipLink',
      'SmallCaps', 'Num'
    ]
  };

  global.LatexManuscript = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
