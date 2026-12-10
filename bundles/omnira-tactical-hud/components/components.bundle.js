/**
 * Omnira Tactical HUD Design System — Components Bundle
 *
 * 軍武抬頭顯示器風格元件庫。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.OmniraHUD
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   // 產生 HTML 字串
 *   el.innerHTML = OmniraHUD.Button({ label: 'VIEW WORKS' });
 *
 *   // 或直接建立 DOM 節點
 *   el.appendChild(OmniraHUD.create.Button({ label: 'LET\u2019S TALK', variant: 'outline' }));
 *
 *   // 選配動作層（需另外載入 motion/motion.css）
 *   OmniraHUD.motion.observe();   // 捲到才進場
 *
 * 元件：Button, Tag, Panel, Card, Input, Brackets, StatusDot, Nav, Grid
 *
 * 🔴 這套系統的識別在「切角」——所有元件都帶 clip-path 八邊形。
 *    切角尺寸隨高度縮放（實測 height / 7.3）：44px 高切 6px、36px 高切 4px。
 */
(function (global) {
  'use strict';

  /* ---------- 工具 ---------- */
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

  /* 實測原站提供的按鈕變體。
     🔴 只有三種，不要自行擴充成七八種語意色 ——
        這套系統只有一個彩色，多出來的變體無色可用。 */
  var VARIANTS = ['primary', 'outline', 'ghost'];
  function variantClass(v) {
    return VARIANTS.indexOf(v) >= 0 && v !== 'primary' ? 'om-btn--' + v : '';
  }

  /* ---------- Button ----------
     實測三種尺寸：
       nav   103x36  padding 6px 16px   （導覽列 CTA，四頁一致）
       md    138x44  padding 10px 20px  （預設）
       lg    492x48  padding 10px 20px  （頁尾 CTA，可加 notched）    */
  function Button(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    return '<' + tag +
      attrs({
        'class': cls('om-btn', variantClass(o.variant),
                     o.size === 'nav' ? 'om-btn--nav' : '',
                     o.notched ? 'om-chamfer--notched' : '', o.className),
        'data-comp': o.variant === 'outline' ? 'button-secondary'
                   : o.variant === 'ghost'   ? 'button-ghost' : 'button',
        href: o.href,
        type: o.href ? null : (o.type || 'button'),
        disabled: o.disabled
      }) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag / 篩選膠囊 ---------- */
  function Tag(o) {
    o = o || {};
    return '<span' + attrs({
      'class': cls('om-tag', o.active ? 'om-tag--active' : '', o.className),
      'data-comp': o.active ? 'tag-active' : 'tag'
    }) + '>' + esc(o.label) + '</span>';
  }

  /* ---------- Panel / Card ----------
     ⚠ 原站沒有卡片（<article> 0 個、shadow-* 0 個，已查證）。
       Panel 與 Card 在本系統是同一個東西，只是語意別名。 */
  function Panel(o) {
    o = o || {};
    return '<div' + attrs({
      'class': cls('om-panel', o.scan ? 'om-scan' : '', o.className),
      'data-comp': 'panel'
    }) + '>' +
      (o.title ? '<h3>' + esc(o.title) + '</h3>' : '') +
      (o.html || esc(o.body || '')) +
      '</div>';
  }
  function Card(o) {
    o = o || {};
    var out = Panel(o);
    return out.replace('data-comp="panel"', 'data-comp="card"')
              .replace('om-panel', 'om-card');
  }

  /* ---------- Input ---------- */
  function Input(o) {
    o = o || {};
    var label = o.label
      ? '<label class="om-label" for="' + esc(o.id || '') + '">' + esc(o.label) + '</label>'
      : '';
    var field = o.multiline
      ? '<textarea' + attrs({ 'class': 'om-input', 'data-comp': 'input',
          id: o.id, name: o.name, placeholder: o.placeholder, rows: o.rows || 4 }) + '></textarea>'
      : '<input' + attrs({ 'class': 'om-input', 'data-comp': 'input',
          id: o.id, name: o.name, type: o.type || 'text', placeholder: o.placeholder }) + '>';
    return label + field;
  }

  /* ---------- Brackets ----------
     四角括號：HUD 的核心視覺語言，用來代替完整邊框。 */
  function Brackets(o) {
    o = o || {};
    return '<span' + attrs({ 'class': cls('om-brackets', o.className) }) +
      '>' + esc(o.label) + '</span>';
  }

  /* ---------- StatusDot ----------
     唯一允許圓角、也是唯一用綠色的元件。 */
  function StatusDot(o) {
    o = o || {};
    var dot = '<span' + attrs({ 'class': 'om-status-dot', 'data-comp': 'status-dot' }) + '></span>';
    return o.label
      ? '<span class="om-label">' + dot + ' ' + esc(o.label) + '</span>'
      : dot;
  }

  /* ---------- Nav ---------- */
  function Nav(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a' + attrs({ href: l.href || '#' }) + '>' + esc(l.label) + '</a>';
    }).join('');
    return '<nav class="om-nav">' +
      '<div class="om-label">' + esc(o.brand || '') + '</div>' +
      '<div>' + links + '</div>' +
      (o.cta ? Button({ label: o.cta.label, href: o.cta.href,
                        variant: 'outline', size: 'nav' }) : '') +
      '</nav>';
  }

  /* ---------- Grid ---------- */
  function Grid(o) {
    o = o || {};
    return '<div class="om-grid">' + (o.items || []).join('') + '</div>';
  }

  /* ==========================================================
     動作層掛鉤（選配）

     ⚠ 這裡只負責「加 class」，動畫本身全在 motion.css 裡。
       沒載入 motion.css 時呼叫這些函式不會出錯，只是沒有效果。
       這是三層降級的關鍵：JS 不持有任何動畫參數。
     ========================================================== */
  var motion = {
    /* 捲進視窗才進場。零相依，用瀏覽器內建 IntersectionObserver。 */
    observe: function (selector, opts) {
      selector = selector || '.om-enter, [data-motion="enter"], .om-draw';
      if (!('IntersectionObserver' in global)) {
        /* 不支援就直接顯示終點狀態，不要讓內容永遠停在 opacity:0 */
        Array.prototype.forEach.call(document.querySelectorAll(selector),
          function (el) { el.classList.add('is-in'); });
        return null;
      }
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          e.target.classList.add('is-in');
          io.unobserve(e.target);   /* 進場只做一次 */
        });
      }, { threshold: (opts && opts.threshold) || 0.15 });
      Array.prototype.forEach.call(document.querySelectorAll(selector),
        function (el) { io.observe(el); });
      return io;
    },
    /* 立即進場（首屏元素用，不必等捲動）*/
    reveal: function (selector) {
      Array.prototype.forEach.call(
        document.querySelectorAll(selector || '.om-enter'),
        function (el) { el.classList.add('is-in'); });
    }
  };

  /* ---------- 匯出 ---------- */
  var api = {
    Button: Button, Tag: Tag, Panel: Panel, Card: Card,
    Input: Input, Brackets: Brackets, StatusDot: StatusDot,
    Nav: Nav, Grid: Grid,
    motion: motion,
    create: {}
  };
  ['Button', 'Tag', 'Panel', 'Card', 'Input', 'Brackets', 'StatusDot', 'Nav', 'Grid']
    .forEach(function (name) {
      api.create[name] = function (o) { return toNode(api[name](o)); };
    });

  global.OmniraHUD = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : this);
