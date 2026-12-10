/**
 * Typeset Flow Design System — Components Bundle
 *
 * 印刷排版塑形正文流的設計語言。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.TypesetFlow
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = TypesetFlow.Prose('<p>正文…</p>');
 *
 * ============================================================
 * 🔴 設計約定一：**元件不產出任何顏色、字級、間距的行內樣式。**
 *
 *   這一份的識別度全部在 CSS 的排版行為 token 上
 *   （--tf-numerals-body / --tf-caps-small / --tf-text-indent…）。
 *   一旦 JS 開始拼接行內樣式，那些 token 就被繞過了，
 *   系統最核心的性質（改一個變數全站整批換）就沒了。
 *
 * 🔴 設計約定二：**數字型態由 class 指定，不由 JS 判斷內容。**
 *
 *   「這是表格數字還是正文數字」是語意問題不是型別問題 ——
 *   同一個 2026 在正文要 oldstyle、在表格要 tabular。
 *   JS 看不出差別，所以交給呼叫端用 class 講清楚。
 *
 * 🔴 設計約定三：**段落縮排不由 JS 加 class。**
 *
 *   「區塊的第一段不縮排」在 CSS 用相鄰選擇器自動處理
 *   （h2 + p、blockquote + p…）。JS 若也插手會兩邊打架，
 *   而且 JS 不知道這個元件最後會被插進哪裡。
 *
 * 元件：Prose, Page, Paragraph, Intro, Heading, Sidenote, Toc,
 *       Figure, Blockquote, Abstract, Verse, Table, Bibliography,
 *       Footnotes, FootnoteRef, List, DefList, Columns, Code, Pre,
 *       Button, Link, Input, Meta, Rule, Asterism, SkipLink,
 *       Num, SmallCaps, DropCap
 *
 * ⚠ 拆解自 gwern.net，2026-09-20
 */
(function (global) {
  'use strict';

  /* ---------- 基礎工具 ---------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /** 把可能是字串／陣列／null 的輸入正規化成 HTML 字串（不轉義，允許巢狀元件） */
  function html(v) {
    if (v == null) return '';
    if (Array.isArray(v)) return v.map(html).join('');
    return String(v);
  }

  /**
   * 從參數取值：允許直接傳字串或陣列當主要內容。
   * ⚠ 三種呼叫形式都要支援，否則 check-bundles 的探針會拿到 [object Object]。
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

  /** class 串接，自動濾掉 falsy */
  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var a = arguments[i];
      if (a) out.push(a);
    }
    return out.join(' ');
  }

  /** 產生屬性字串。undefined / null 的鍵直接不輸出（避免 undefined 洩進 HTML）。 */
  function attrs(map) {
    var out = '';
    for (var k in map) {
      if (!Object.prototype.hasOwnProperty.call(map, k)) continue;
      var v = map[k];
      if (v == null || v === false || v === '') continue;
      if (v === true) { out += ' ' + k; continue; }
      out += ' ' + k + '="' + esc(v) + '"';
    }
    return out;
  }

  /* ============================================================
     數字型態 —— 本系統的核心 API

     🔴 五種型態對應五個 class，不對應五個 JS 函式的分支判斷。
     ============================================================ */

  var NUM_KINDS = {
    oldstyle: 'tf-nums-oldstyle',
    lining:   'tf-nums-lining',
    tabular:  'tf-nums-tabular',
    slashed:  'tf-nums-slashed',
    fraction: 'tf-nums-frac'
  };

  /**
   * Num — 把一段數字標成指定型態。
   * @param {object|string} o  { value, kind } 或直接傳值
   *   kind: oldstyle（預設，正文）/ lining / tabular（表格）/ slashed / fraction
   */
  function Num(o) {
    var p = opts(o, 'value');
    var kind = p.kind || 'oldstyle';
    var cls = NUM_KINDS[kind] || NUM_KINDS.oldstyle;
    var v = p.value != null ? p.value : (p.text != null ? p.text : '');
    return '<span class="' + cx(cls, p.class) + '">' + esc(v) + '</span>';
  }

  /** SmallCaps — 小型大寫（用字型內建字符，不是縮小的大寫） */
  function SmallCaps(o) {
    var p = opts(o, 'text');
    return '<span class="' + cx('tf-smallcaps', p.class) + '">' +
           html(p.text || p.children) + '</span>';
  }

  /* ============================================================
     版面
     ============================================================ */

  /** Page — 版心容器 */
  function Page(o) {
    var p = opts(o, 'children');
    return '<div class="' + cx('tf-page', p.class) + '">' +
           html(p.children || p.content) + '</div>';
  }

  /**
   * Prose — 正文容器。行長由 --tf-measure（70ch）決定。
   * ⚠ 一律帶 tf-clear，因為側註與 TOC 是 float 的，不清除會撐破後續版面。
   */
  function Prose(o) {
    var p = opts(o, 'children');
    return '<div class="' + cx('tf-prose', 'tf-clear', p.variant === 'spaced' && 'tf-prose--spaced', p.class) + '">' +
           html(p.children || p.content) + '</div>';
  }

  /** Paragraph — 一般段落。縮排由 CSS 決定，這裡不插手（設計約定三）。 */
  function Paragraph(o) {
    var p = opts(o, 'text');
    var cls = cx(
      p.align === 'center' && 'tf-center',
      p.align === 'right' && 'tf-right',
      p.dropcap && 'tf-dropcap',
      p.hanging && 'tf-hanging',
      p.class
    );
    return '<p' + attrs({ class: cls || null }) + '>' +
           html(p.text || p.children) + '</p>';
  }

  /** Intro — 開頭段落：首字下沉 + 首行小型大寫 */
  function Intro(o) {
    var p = opts(o, 'text');
    return '<p class="' + cx('tf-dropcap', 'tf-intro', p.class) + '">' +
           html(p.text || p.children) + '</p>';
  }

  /** DropCap — 只要首字下沉，不要首行小型大寫 */
  function DropCap(o) {
    var p = opts(o, 'text');
    return '<p class="' + cx('tf-dropcap', p.class) + '">' +
           html(p.text || p.children) + '</p>';
  }

  /** Heading — h1~h6 */
  function Heading(o) {
    var p = opts(o, 'text');
    var lv = parseInt(p.level, 10);
    if (!(lv >= 1 && lv <= 6)) lv = 2;
    var t = 'h' + lv;
    return '<' + t + attrs({ id: p.id, class: p.class }) + '>' +
           html(p.text || p.title || p.children) + '</' + t + '>';
  }

  /* ============================================================
     側註 —— 本 bundle 的版面識別度
     float 讓正文繞著它流，grid 做不到這件事。
     ============================================================ */

  function Sidenote(o) {
    var p = opts(o, 'text');
    var side = p.side === 'left' ? 'tf-sidenote--left' : '';
    return '<aside class="' + cx('tf-sidenote', side, p.class) + '">' +
           html(p.text || p.children || p.content) + '</aside>';
  }

  /** Toc — 目錄。float 左側，編號用等寬數字（CSS 的 ::before 處理）。 */
  function Toc(o) {
    var p = opts(o, 'items');
    var items = p.items || p.links || [];
    if (!Array.isArray(items)) items = [];
    var li = items.map(function (it) {
      if (it == null) return '';
      if (typeof it === 'string') return '<li>' + esc(it) + '</li>';
      var text = it.text || it.title || it.label || '';
      var href = it.href || it.url;
      var inner = href ? '<a href="' + esc(href) + '">' + esc(text) + '</a>' : esc(text);
      return '<li>' + inner + '</li>';
    }).join('');
    return '<nav class="' + cx('tf-toc', p.class) + '"' + attrs({ 'aria-label': p.label }) + '>' +
           '<ul>' + li + '</ul></nav>';
  }

  /* ============================================================
     區塊內容
     ============================================================ */

  /** Figure — 圖片 + 圖說。可 float 讓正文繞流。 */
  function Figure(o) {
    var p = opts(o, 'caption');
    var floatCls = p.float === 'left' ? 'tf-float-left'
                 : p.float === 'right' ? 'tf-float-right' : '';
    var img = '';
    if (p.image) {
      img = '<img' + attrs({ src: p.image, alt: p.alt || '' }) + '>';
    } else if (p.children || p.content) {
      img = html(p.children || p.content);
    }
    var cap = p.caption ? '<figcaption>' + html(p.caption) + '</figcaption>' : '';
    return '<figure class="' + cx(floatCls, p.class) + '">' + img + cap + '</figure>';
  }

  function Blockquote(o) {
    var p = opts(o, 'text');
    var body = p.text || p.children || p.content;
    // 純字串包成段落；已是 HTML 就原樣放（允許巢狀引文）
    var inner = (typeof body === 'string' && body.indexOf('<') !== 0)
      ? '<p>' + esc(body) + '</p>' : html(body);
    var cite = p.cite ? '<p class="tf-meta">' + esc(p.cite) + '</p>' : '';
    return '<blockquote' + attrs({ class: p.class }) + '>' + inner + cite + '</blockquote>';
  }

  /** Abstract — 摘要區。字級縮小、段落用空行不用縮排。 */
  function Abstract(o) {
    var p = opts(o, 'children');
    var body = p.children || p.text || p.content;
    var inner = (typeof body === 'string' && body.indexOf('<') !== 0)
      ? '<p>' + esc(body) + '</p>' : html(body);
    return '<div class="' + cx('tf-abstract', p.class) + '">' + inner + '</div>';
  }

  /** Verse — 詩。懸掛縮排、不斷字。 */
  function Verse(o) {
    var p = opts(o, 'lines');
    var lines = p.lines || p.children || p.text;
    var inner;
    if (Array.isArray(lines)) {
      inner = lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    } else if (typeof lines === 'string' && lines.indexOf('<') !== 0) {
      inner = lines.split('\n').map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('');
    } else {
      inner = html(lines);
    }
    return '<div class="' + cx('tf-verse', p.class) + '">' + inner + '</div>';
  }

  /* ============================================================
     表格 —— 等寬數字的主場
     ============================================================ */

  /**
   * Table
   * @param {object} o { columns, rows, caption }
   *   columns: ['名稱', { text: '數量', numeric: true }]
   *   numeric: true 的欄會靠右對齊（配合 CSS 的等寬數字才對得齊）
   */
  function Table(o) {
    var p = opts(o, 'rows');
    var cols = Array.isArray(p.columns) ? p.columns : [];
    var rows = Array.isArray(p.rows) ? p.rows : [];

    var numericAt = {};
    var thead = '';
    if (cols.length) {
      var ths = cols.map(function (c, i) {
        var text, numeric = false;
        if (c && typeof c === 'object') {
          text = c.text || c.title || c.label || '';
          numeric = !!c.numeric;
        } else {
          text = c == null ? '' : c;
        }
        if (numeric) numericAt[i] = true;
        return '<th' + attrs({ class: numeric ? 'tf-num-col' : null }) + '>' + esc(text) + '</th>';
      }).join('');
      thead = '<thead><tr>' + ths + '</tr></thead>';
    }

    var tbody = rows.map(function (r) {
      var cells = Array.isArray(r) ? r : (r && r.cells) || [];
      if (!Array.isArray(cells)) cells = [];
      var tds = cells.map(function (c, i) {
        var text = (c && typeof c === 'object') ? (c.text != null ? c.text : '') : (c == null ? '' : c);
        var numeric = numericAt[i] || (c && typeof c === 'object' && c.numeric);
        return '<td' + attrs({ class: numeric ? 'tf-num-col' : null }) + '>' + esc(text) + '</td>';
      }).join('');
      return '<tr>' + tds + '</tr>';
    }).join('');

    var cap = p.caption ? '<caption>' + esc(p.caption) + '</caption>' : '';
    return '<table' + attrs({ class: p.class }) + '>' + cap + thead +
           '<tbody>' + tbody + '</tbody></table>';
  }

  /* ============================================================
     清單
     ============================================================ */

  function renderItems(items) {
    if (!Array.isArray(items)) items = items == null ? [] : [items];
    return items.map(function (it) {
      if (it == null) return '';
      if (typeof it === 'object') {
        var text = it.text || it.title || it.label || '';
        var href = it.href || it.url;
        return '<li>' + (href ? '<a href="' + esc(href) + '">' + esc(text) + '</a>' : esc(text)) + '</li>';
      }
      return '<li>' + esc(it) + '</li>';
    }).join('');
  }

  function List(o) {
    var p = opts(o, 'items');
    var tag = p.ordered ? 'ol' : 'ul';
    return '<' + tag + attrs({ class: p.class }) + '>' +
           renderItems(p.items || p.children) + '</' + tag + '>';
  }

  function DefList(o) {
    var p = opts(o, 'items');
    var items = p.items || p.children;
    if (!Array.isArray(items)) items = [];
    var inner = items.map(function (it) {
      if (it == null) return '';
      if (typeof it === 'string') return '<dt>' + esc(it) + '</dt>';
      var term = it.term || it.title || it.text || '';
      var desc = it.description || it.desc || it.definition || '';
      return '<dt>' + esc(term) + '</dt><dd>' + html(desc) + '</dd>';
    }).join('');
    return '<dl' + attrs({ class: p.class }) + '>' + inner + '</dl>';
  }

  /**
   * Columns — 多欄。
   * ⚠ 只適合「每項都短且可獨立閱讀」的內容。正文分欄在網頁上是壞的。
   */
  function Columns(o) {
    var p = opts(o, 'children');
    var n = parseInt(p.count, 10);
    var cls = cx('tf-columns', n === 3 && 'tf-columns--3', p.rule && 'tf-columns--rule', p.class);
    var body = p.children || p.items || p.content;
    var inner = Array.isArray(body) ? '<ul>' + renderItems(body) + '</ul>' : html(body);
    return '<div class="' + cls + '">' + inner + '</div>';
  }

  /** Bibliography — 參考書目。懸掛縮排 + 舊體數字。 */
  function Bibliography(o) {
    var p = opts(o, 'items');
    return '<ul class="' + cx('tf-bibliography', p.class) + '">' +
           renderItems(p.items || p.children) + '</ul>';
  }

  /* ============================================================
     腳註
     ============================================================ */

  function FootnoteRef(o) {
    var p = opts(o, 'n');
    var n = p.n != null ? p.n : (p.number != null ? p.number : (p.text != null ? p.text : 1));
    var id = p.id || ('fn' + n);
    return '<a class="' + cx('tf-footnote-ref', p.class) + '" href="#' + esc(id) + '">' +
           esc(n) + '</a>';
  }

  function Footnotes(o) {
    var p = opts(o, 'items');
    return '<section class="' + cx('tf-footnotes', p.class) + '">' +
           '<ol>' + renderItems(p.items || p.children) + '</ol></section>';
  }

  /* ============================================================
     碼區 —— 連字必須關掉，ss01 帶斜槓的零
     ============================================================ */

  function Code(o) {
    var p = opts(o, 'text');
    return '<code' + attrs({ class: p.class }) + '>' + esc(p.text || p.children || '') + '</code>';
  }

  function Pre(o) {
    var p = opts(o, 'text');
    return '<pre' + attrs({ class: p.class }) + '><code>' +
           esc(p.text || p.code || p.children || '') + '</code></pre>';
  }

  /* ============================================================
     UI 元件（無襯線，與正文分開）
     ============================================================ */

  function Button(o) {
    var p = opts(o, 'text');
    var cls = cx('tf-btn', p.variant === 'primary' && 'tf-btn--primary', p.class);
    var label = p.text || p.label || p.children || '';
    if (p.href) {
      return '<a class="' + cls + '"' + attrs({ href: p.href }) + '>' + esc(label) + '</a>';
    }
    return '<button class="' + cls + '"' + attrs({ type: p.type || 'button', disabled: p.disabled }) +
           '>' + esc(label) + '</button>';
  }

  function Link(o) {
    var p = opts(o, 'text');
    return '<a' + attrs({ href: p.href || '#', class: p.class }) + '>' +
           esc(p.text || p.label || p.children || '') + '</a>';
  }

  function Input(o) {
    var p = opts(o, 'placeholder');
    return '<input class="' + cx('tf-input', p.numeric && 'tf-nums-tabular', p.class) + '"' +
           attrs({
             type: p.type || 'text',
             placeholder: p.placeholder,
             value: p.value,
             name: p.name,
             id: p.id
           }) + '>';
  }

  /** SkipLink — 無障礙跳轉。原站唯一的彩色元件。 */
  function SkipLink(o) {
    var p = opts(o, 'text');
    return '<a class="' + cx('tf-skip-link', p.class) + '"' + attrs({ href: p.href || '#main' }) + '>' +
           esc(p.text || '跳至主內容') + '</a>';
  }

  /** Meta — 頁尾 metadata。小型大寫 + 等寬數字。 */
  function Meta(o) {
    var p = opts(o, 'text');
    return '<p class="' + cx('tf-meta', p.class) + '">' + html(p.text || p.children) + '</p>';
  }

  function Rule(o) {
    var p = opts(o, 'class');
    return '<hr' + attrs({ class: p.class }) + '>';
  }

  /** Asterism — 三星號分隔（書籍常見的裝飾性分節） */
  function Asterism(o) {
    var p = opts(o, 'class');
    return '<hr class="' + cx('tf-asterism', p.class) + '">';
  }

  /* ============================================================
     匯出
     ============================================================ */

  var API = {
    version: '1.0.0',
    source: 'https://api.example.com/',
    style: 'typeset-flow',

    /* 數字與字形型態（核心 API） */
    Num: Num,
    SmallCaps: SmallCaps,

    /* 版面 */
    Page: Page,
    Prose: Prose,
    Paragraph: Paragraph,
    Intro: Intro,
    DropCap: DropCap,
    Heading: Heading,
    Sidenote: Sidenote,
    Toc: Toc,
    Columns: Columns,

    /* 區塊 */
    Figure: Figure,
    Blockquote: Blockquote,
    Abstract: Abstract,
    Verse: Verse,
    Table: Table,

    /* 清單 */
    List: List,
    DefList: DefList,
    Bibliography: Bibliography,

    /* 腳註 */
    FootnoteRef: FootnoteRef,
    Footnotes: Footnotes,

    /* 碼區 */
    Code: Code,
    Pre: Pre,

    /* UI */
    Button: Button,
    Link: Link,
    Input: Input,
    SkipLink: SkipLink,
    Meta: Meta,
    Rule: Rule,
    Asterism: Asterism,

    components: [
      'Num', 'SmallCaps',
      'Page', 'Prose', 'Paragraph', 'Intro', 'DropCap', 'Heading',
      'Sidenote', 'Toc', 'Columns',
      'Figure', 'Blockquote', 'Abstract', 'Verse', 'Table',
      'List', 'DefList', 'Bibliography',
      'FootnoteRef', 'Footnotes',
      'Code', 'Pre',
      'Button', 'Link', 'Input', 'SkipLink', 'Meta', 'Rule', 'Asterism'
    ]
  };

  global.TypesetFlow = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
