/**
 * Axis Recursive Design System — Components Bundle
 *
 * 設計語言：字體階層由「連續軸值」表達，不是離散字重名。
 * 五個軸（MONO / CASL / wght / slnt / CRSV）是 CSS 變數，
 * 元件透過改變數換個性，永遠不換 font-family。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.AxisRecursive
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = AxisRecursive.Button({ label: 'Get Recursive' });
 *
 * 元件：Page, Button, AxisSlider, AxisPanel, Field, Tag, Nav,
 *       Card, Specimen, Code, Quote, Rule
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

  /* 五個軸的定義 —— 單一真相來源，UI 與 CSS 變數都從這裡長出來 */
  var AXES = [
    { tag: 'MONO', varName: '--ar-mono', min: 0,    max: 1,    step: 0.01, def: 0,
      label: 'Mono',   hint: '0 比例 → 1 等寬' },
    { tag: 'CASL', varName: '--ar-casl', min: 0,    max: 1,    step: 0.01, def: 0,
      label: 'Casual', hint: '0 直立 → 1 手寫感' },
    { tag: 'wght', varName: '--ar-wght', min: 300,  max: 1000, step: 1,    def: 400,
      label: 'Weight', hint: '300 → 1000 連續' },
    { tag: 'slnt', varName: '--ar-slnt', min: -15,  max: 0,    step: 1,    def: 0,
      label: 'Slant',  hint: '0 → -15 度' },
    { tag: 'CRSV', varName: '--ar-crsv', min: 0,    max: 1,    step: 0.5,  def: 0.5,
      label: 'Cursive',hint: '0 / 0.5 自動 / 1 連筆' }
  ];

  /* ---------- 版面 ---------- */
  function Page(opts) {
    opts = opts || {};
    return '<div class="' + cls('ar-page', opts.class) + '">' +
      (opts.children || '') + '</div>';
  }

  function Rule() { return '<hr>'; }

  /* ---------- 按鈕 ---------- */
  function Button(opts) {
    opts = opts || {};
    var tag = opts.href ? 'a' : 'button';
    var attrs = opts.href ? ' href="' + esc(opts.href) + '"' : ' type="' + esc(opts.type || 'button') + '"';
    if (opts.disabled) attrs += ' disabled';
    return '<' + tag + ' class="' +
      cls('ar-btn',
          opts.variant === 'ghost' ? 'ar-btn--ghost' : null,
          opts.mono ? 'ar-btn--mono' : null,
          opts.class) +
      '"' + attrs + '>' + esc(opts.label || 'Button') + '</' + tag + '>';
  }

  /* ---------- 軸值滑桿 ----------
     這站的招牌元件：拖動 = 直接改 CSS 變數 = 整頁字體連續變形。 */
  function AxisSlider(opts) {
    opts = opts || {};
    var axis = null;
    for (var i = 0; i < AXES.length; i++) {
      if (AXES[i].tag === opts.axis) { axis = AXES[i]; break; }
    }
    if (!axis) throw new Error('AxisSlider: 未知的軸 "' + opts.axis + '"，可用：' +
      AXES.map(function (a) { return a.tag; }).join(', '));

    var val = opts.value == null ? axis.def : opts.value;
    var id = 'ar-axis-' + axis.tag + '-' + Math.random().toString(36).slice(2, 7);

    return '<div class="' + cls('ar-slider', opts.class) + '" data-axis="' + axis.tag + '">' +
      '<label class="ar-slider__label" for="' + id + '" title="' + esc(axis.hint) + '">' +
        esc(axis.label) + '</label>' +
      '<input type="range" id="' + id + '"' +
        ' min="' + axis.min + '" max="' + axis.max + '" step="' + axis.step + '"' +
        ' value="' + val + '"' +
        ' data-axis-var="' + axis.varName + '"' +
        ' aria-label="' + esc(axis.label + ' ' + axis.hint) + '">' +
      '<output class="ar-slider__value">' + val + '</output>' +
    '</div>';
  }

  /* 五軸控制面板 */
  function AxisPanel(opts) {
    opts = opts || {};
    var only = opts.axes || AXES.map(function (a) { return a.tag; });
    var rows = only.map(function (t) { return AxisSlider({ axis: t }); }).join('');
    return '<div class="' + cls('ar-axis-panel', opts.class) + '"' +
      ' data-axis-target="' + esc(opts.target || ':root') + '">' + rows + '</div>';
  }

  /**
   * 讓面板真的驅動軸值。
   * @param {Element|Document} root 掃描範圍
   * 在 root 內找所有 [data-axis-var] 的 range input，
   * 綁 input 事件 → 寫到目標元素的 style 上。
   */
  function bindAxes(root) {
    root = root || document;
    var inputs = root.querySelectorAll('input[type="range"][data-axis-var]');
    Array.prototype.forEach.call(inputs, function (input) {
      var panel = input.closest('[data-axis-target]');
      var sel = panel ? panel.getAttribute('data-axis-target') : ':root';
      var target = sel === ':root'
        ? document.documentElement
        : (root.querySelector ? root.querySelector(sel) : null) || document.documentElement;
      var out = input.parentNode.querySelector('.ar-slider__value');
      var varName = input.getAttribute('data-axis-var');

      function apply() {
        target.style.setProperty(varName, input.value);
        if (out) out.textContent = input.value;
      }
      input.addEventListener('input', apply);
      apply();
    });
    return inputs.length;
  }

  /* ---------- 欄位 ---------- */
  function Field(opts) {
    opts = opts || {};
    var id = 'ar-f-' + Math.random().toString(36).slice(2, 7);
    return '<div class="' + cls('ar-field', opts.class) + '">' +
      '<label class="ar-field__label" for="' + id + '">' + esc(opts.label || '') + '</label>' +
      '<input class="' + cls('ar-input', opts.mono ? 'ar-input--mono' : null) + '"' +
        ' id="' + id + '" type="' + esc(opts.type || 'text') + '"' +
        ' placeholder="' + esc(opts.placeholder || '') + '"' +
        (opts.value ? ' value="' + esc(opts.value) + '"' : '') + '>' +
    '</div>';
  }

  function Tag(opts) {
    opts = opts || {};
    return '<span class="' + cls('ar-tag', opts.accent ? 'ar-tag--accent' : null, opts.class) + '">' +
      esc(opts.label || '') + '</span>';
  }

  /* ---------- 導覽 ---------- */
  function Nav(opts) {
    opts = opts || {};
    var links = (opts.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '"' +
        (l.current ? ' aria-current="page"' : '') + '>' + esc(l.label) + '</a>';
    }).join('');
    return '<nav class="' + cls('ar-nav', opts.class) + '">' +
      '<span class="ar-nav__brand">' + esc(opts.brand || 'Recursive') + '</span>' +
      '<span class="ar-nav__links">' + links +
        (opts.action ? Button({ label: opts.action, href: '#' }) : '') +
      '</span>' +
    '</nav>';
  }

  /* ---------- 內容 ---------- */
  function Card(opts) {
    opts = opts || {};
    return '<div class="' + cls('ar-card', opts.class) + '">' +
      (opts.title ? '<h3 class="ar-card__title">' + esc(opts.title) + '</h3>' : '') +
      (opts.body ? '<p>' + esc(opts.body) + '</p>' : '') +
      (opts.children || '') +
    '</div>';
  }

  /** 字樣展示區。animate:true 會跑軸值補間動畫。 */
  function Specimen(opts) {
    opts = opts || {};
    return '<section class="' + cls('ar-specimen', opts.class) + '"' +
      (opts.invert ? ' data-scheme="invert"' : '') + '>' +
      '<p class="' + cls('ar-specimen__word', opts.animate ? 'ar-axis-anim' : null) + '">' +
        esc(opts.word || 'Recursive') + '</p>' +
      (opts.note ? '<p class="ar-caption">' + esc(opts.note) + '</p>' : '') +
    '</section>';
  }

  function Code(opts) {
    opts = opts || {};
    if (opts.inline) return '<code>' + esc(opts.code || '') + '</code>';
    return '<pre><code>' + esc(opts.code || '') + '</code></pre>';
  }

  function Quote(opts) {
    opts = opts || {};
    return '<blockquote>' + esc(opts.text || '') + '</blockquote>';
  }

  var API = {
    AXES: AXES,
    Page: Page, Rule: Rule, Button: Button,
    AxisSlider: AxisSlider, AxisPanel: AxisPanel, bindAxes: bindAxes,
    Field: Field, Tag: Tag, Nav: Nav,
    Card: Card, Specimen: Specimen, Code: Code, Quote: Quote
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.AxisRecursive = API;

  /* 自動綁定：DOM ready 後掃一次面板 */
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { bindAxes(document); });
    } else {
      bindAxes(document);
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
