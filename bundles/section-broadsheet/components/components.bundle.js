/**
 * Section Broadsheet Design System — Components Bundle
 *
 * 長文散文雜誌的設計語言：分類色驅動整頁、襯線大標行高 1.0、
 * 等寬字專供後設資訊、零圓角零陰影。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.SectionBroadsheet
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = SectionBroadsheet.Button({ label: 'Subscribe' });
 *
 * 元件：Button, Card, Meta, Tag, Field, Checkbox, Nav, Rule, Grid, Section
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
  function nextId(p) { return (p || 'sb') + '-' + (++uid); }

  /* 五個分類。用於 Section() 與各元件的 section 參數。 */
  var SECTIONS = ['society', 'psychology', 'philosophy', 'science', 'culture'];
  function sectionClass(s) {
    return SECTIONS.indexOf(s) >= 0 ? 'section-' + s : '';
  }

  /* ---------- Button ----------
     實測自原站 Subscribe 鈕：
       background rgb(157,29,32) = #9D1D20（品牌紅，也是 --color-section fallback）
       color #FFF、border-radius 0px、padding 12px 20px、
       font-size 16px、letter-spacing 0.4px、min-width 128px
     次要鈕實測自「MORE」：
       background #ECECEC、color #666、mono 12px、
       letter-spacing 1.2px、padding 12px 24px、border-radius 0px

     🔴 主要鈕的底色用 var(--color-section)，
        所以它會**跟著文章分類換色** —— 那正是這個系統的重點。 */
  function Button(o) {
    o = o || {};
    var variant = ({
      secondary: 'sb-btn--secondary',
      ghost: 'sb-btn--ghost'
    })[o.variant] || '';
    var block = o.block ? 'sb-btn--block' : '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('sb-btn', variant, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? (o.href ? ' aria-disabled="true"' : ' disabled') : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Card ----------
     ⚠ 原站**沒有盒子型卡片**。capture 的卡片樣本是 0，
        而且已查證那是真的：page.html 裡 <article> 0 個、
        shadow-* 工具類 0 個，30 個文章連結全部是
        「滿版圖 + 絕對定位的透明 <a> 覆蓋層」。

        所以這裡忠於原站：無框、無底色、無陰影、無圓角。
        圖片上方壓一層分類標籤，靠留白與 1px 細線分隔。

     ⚠ 原站用一個絕對定位的空 <a> 蓋住整塊。那個做法對螢幕閱讀器
        很差（連結沒有可讀文字）。本 bundle 改用「標題是真連結 +
        ::after 擴大點擊區」，視覺相同但可及性正確。 */
  function Card(o) {
    o = o || {};
    var media = o.image
      ? '<div class="sb-card__media"><img src="' + esc(o.image) +
        '" alt="' + esc(o.imageAlt || '') + '" loading="lazy"></div>'
      : '';
    var section = o.section
      ? '<span class="sb-meta sb-meta--section">' + esc(o.section) + '</span>'
      : '';
    var meta = o.meta ? '<span class="sb-meta">' + esc(o.meta) + '</span>' : '';
    var metaRow = (section || meta)
      ? '<div class="sb-card__meta">' + section + meta + '</div>' : '';
    var title = o.href
      ? '<a class="sb-card__link" href="' + esc(o.href) + '">' + esc(o.title) + '</a>'
      : esc(o.title);
    return '<article class="' +
      cls('sb-card', o.ruled ? 'sb-card--ruled' : '', sectionClass(o.sectionKey), o.className) +
      '"' + attrs(o.attrs) + '>' +
        media + metaRow +
        (o.title ? '<h3 class="sb-card__title">' + title + '</h3>' : '') +
        (o.body ? '<p class="sb-card__body">' + esc(o.body) + '</p>' : '') +
      '</article>';
  }

  /* ---------- Meta ----------
     🔴 本系統獨有。等寬字 + 1.2px 字距，
        專門用於「這是資料不是內文」的短文字：
        分類、字數、日期、閱讀時間。
        原站等寬 stack 出現 62 次，與無襯線幾乎平起平坐。 */
  function Meta(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    var items = o.items || (o.text ? [o.text] : []);
    var inner = items.map(function (it) {
      if (it && typeof it === 'object') {
        return '<span class="' + cls('sb-meta', it.section ? 'sb-meta--section' : '') +
          '">' + esc(it.text) + '</span>';
      }
      return '<span class="sb-meta">' + esc(it) + '</span>';
    }).join('');
    return '<div class="' + cls('sb-metarow', o.className) + '"' + attrs(o.attrs) + '>' +
      inner + '</div>';
  }

  /* ---------- Tag ----------
     實測圓角：全站 625 個 0px、pill 只有 10 個。
     預設直角；pill 版留給頭像／圓形標籤（原站那 10 個的用途）。 */
  function Tag(o) {
    if (typeof o === 'string') o = { label: o };
    o = o || {};
    return '<span class="' +
      cls('sb-tag', o.pill ? 'sb-tag--pill' : '', o.section ? 'sb-tag--section' : '', o.className) +
      '"' + attrs(o.attrs) + '>' + esc(o.label) + '</span>';
  }

  /* ---------- Field ---------- */
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var hintId = id + '-hint';
    var hint = o.hint ? '<p class="sb-hint" id="' + hintId + '">' + esc(o.hint) + '</p>' : '';
    return '<div class="' + cls('sb-field', o.className) + '">' +
      '<label class="sb-label" for="' + id + '">' + esc(o.label) + '</label>' +
      hint +
      '<input class="sb-input" id="' + id + '"' +
        ' type="' + esc(o.type || 'text') + '"' +
        (o.name ? ' name="' + esc(o.name) + '"' : '') +
        (o.value ? ' value="' + esc(o.value) + '"' : '') +
        (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
        (o.hint ? ' aria-describedby="' + hintId + '"' : '') +
        (o.disabled ? ' disabled' : '') +
        attrs(o.attrs) + '>' +
      '</div>';
  }

  /* ---------- Checkbox ---------- */
  function Checkbox(o) {
    o = o || {};
    var id = o.id || nextId('check');
    return '<label class="' + cls('sb-check', o.className) + '" for="' + id + '">' +
      '<input type="checkbox" id="' + id + '"' +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.checked ? ' checked' : '') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) + '>' +
      '<span>' + esc(o.label) + '</span></label>';
  }

  /* ---------- Nav ----------
     ⚠ page-patterns 實測 header 是 static、footer 是 relative ——
        **原站沒有 sticky 導覽**。長文站刻意不佔垂直空間。
        因此這裡不提供 sticky 變體。 */
  function Nav(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '"' +
        (l.current ? ' aria-current="page"' : '') +
        (l.section ? ' class="sb-nav__link--' + esc(l.section) + '"' : '') +
        '>' + esc(l.text) + '</a>';
    }).join('');
    return '<nav class="' + cls('sb-nav', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Main') + '"' + attrs(o.attrs) + '>' + links + '</nav>';
  }

  /* ---------- Rule ---------- */
  function Rule(o) {
    o = o || {};
    return '<hr class="' + cls('sb-rule', o.section ? 'sb-rule--section' : '', o.className) +
      '"' + attrs(o.attrs) + '>';
  }

  /* ---------- Grid ----------
     實測 360px 720px 360px，<960px 塌成單欄。
     ⚠ 這裡不 esc —— 參數本來就是已組好的 HTML 片段。
        呼叫端要自己確保內容安全。 */
  function Grid(o) {
    var items, className = '', extra = '';
    if (Array.isArray(o)) { items = o; }
    else { o = o || {}; items = o.items || []; className = o.className || ''; extra = attrs(o.attrs); }
    var inner = items.map(function (it) {
      if (it && typeof it === 'object' && !Array.isArray(it)) {
        var span = it.span ? ' sb-col-' + String(it.span) : '';
        return '<div class="' + cls('sb-grid__cell' + span) + '">' +
          String(it.html == null ? '' : it.html) + '</div>';
      }
      return String(it == null ? '' : it);
    }).join('');
    return '<div class="' + cls('sb-grid', className) + '"' + extra + '>' + inner + '</div>';
  }

  /* ---------- Section ----------
     🔴 本系統的核心 API。

     把 .section-* 掛在 <main> 上，整頁（含 header）自動換色 ——
     header 靠 CSS 的 :has(~ main.section-*) 反向讀取，不需要 JS。

     SectionBroadsheet.Section({ key: 'philosophy', html: '…' })
       → <main class="section-philosophy">…</main>

     ⚠ 不 esc html，同 Grid。 */
  function Section(o) {
    o = o || {};
    var key = SECTIONS.indexOf(o.key) >= 0 ? o.key : null;
    if (o.key && !key && global.console) {
      console.warn('[SectionBroadsheet] 未知的分類「' + o.key +
        '」，將退回品牌紅。可用分類：' + SECTIONS.join(', '));
    }
    var tag = o.tag || 'main';
    return '<' + tag + ' class="' + cls(key ? 'section-' + key : '', o.className) + '"' +
      attrs(o.attrs) + '>' + String(o.html == null ? '' : o.html) + '</' + tag + '>';
  }

  /* 讓呼叫端能拿到分類清單，不必自己硬寫字串。 */
  Section.list = SECTIONS.slice();

  /* ---------- 主題 ----------
     ⚠ 原站**沒有**深色模式（probe-theme 實測 dualTheme: false，
        mechanism 四項全空）。這裡的深色是本 bundle 補的。 */
  var theme = {
    get: function () {
      return document.documentElement.getAttribute('data-theme') ||
        (global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    },
    set: function (m) {
      document.documentElement.setAttribute('data-theme', m);
      try { localStorage.setItem('sb-theme', m); } catch (e) {}
      return m;
    },
    toggle: function () { return this.set(this.get() === 'light' ? 'dark' : 'light'); },
    /* ⚠ 沒存過偏好時不要硬寫 data-theme —— 那會蓋掉
       @media (prefers-color-scheme)，系統設定相反的人永遠看不到對應版本。
       （KNOWN-ISSUES #11 的同型問題） */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('sb-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;
    }
  };

  var API = {
    version: '1.0.0',
    components: ['Button', 'Card', 'Meta', 'Tag', 'Field', 'Checkbox', 'Nav', 'Rule', 'Grid', 'Section'],
    sections: SECTIONS.slice(),
    Button: Button, Card: Card, Meta: Meta, Tag: Tag, Field: Field,
    Checkbox: Checkbox, Nav: Nav, Rule: Rule, Grid: Grid, Section: Section,
    theme: theme,
    create: {}
  };

  API.components.forEach(function (n) {
    API.create[n] = function (o) { return toNode(API[n](o)); };
  });

  global.SectionBroadsheet = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
