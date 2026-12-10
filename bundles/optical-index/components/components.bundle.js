/**
 * Optical Index Design System — Components Bundle
 *
 * 設計語言：階層由 opsz + wght 兩個連續軸表達，不是離散字重。
 * 🔴 元件只改 font-variation-settings，永遠不寫 font-weight、不換 font-family。
 * 零相依，純 vanilla JS。掛在全域 window.OpticalIndex
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = OpticalIndex.Button({ text: 'Load more' });
 *
 * 元件：Page, Header, Nav, Button, AxisSlider, AxisPanel, Field,
 *       Tag, Tags, Entry, Note, Specimen, OpszScale, WghtScale, Footer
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

  /** 把任意輸入正規化成 options 物件 —— 字串／陣列也接受 */
  function opt(o) {
    if (o == null) return {};
    if (typeof o === 'string') return { text: o };
    if (Array.isArray(o)) return { items: o };
    return o;
  }

  /* ----------------------------------------------------------
     軸定義 —— Roboto Flex 實際具備的兩個主軸
     ⚠ min/max 來自 Google Fonts 的 css2 API 宣告
       （opsz 8..144、wght 100..1000），不是猜的。
     ---------------------------------------------------------- */
  var AXES = {
    opsz: { tag: 'opsz', label: 'Optical', min: 8, max: 144, step: 1, value: 20 },
    wght: { tag: 'wght', label: 'Weight', min: 100, max: 1000, step: 1, value: 320 }
  };

  /** 把軸物件組成 font-variation-settings 字串 */
  function fvs(axes) {
    var parts = [];
    for (var k in axes) {
      if (!Object.prototype.hasOwnProperty.call(axes, k)) continue;
      var v = axes[k];
      if (v == null || v === 'auto') continue;
      parts.push("'" + k + "' " + v);
    }
    return parts.join(', ');
  }

  function Page(o) {
    o = opt(o);
    return '<div class="' + cls('oi-page', o.class) + '">' +
      (o.children || o.text ? esc(o.text || '') : '') + (o.children || '') +
      '</div>';
  }

  function Header(o) {
    o = opt(o);
    return '<header class="' + cls('oi-header', o.class) + '">' +
      '<h1 class="oi-h1">' + esc(o.title || o.text || '') + '</h1>' +
      (o.dek ? '<p class="oi-caption-sm">' + esc(o.dek) + '</p>' : '') +
      (o.badge ? '<span class="oi-badge">' + esc(o.badge) + '</span>' : '') +
      '</header>';
  }

  function Nav(o) {
    o = opt(o);
    var links = o.links || o.items || [];
    var lis = '';
    for (var i = 0; i < links.length; i++) {
      var l = links[i];
      var text = typeof l === 'string' ? l : (l.text || '');
      var href = typeof l === 'string' ? '#' : (l.href || '#');
      lis += '<li><a href="' + esc(href) + '">' + esc(text) + '</a></li>';
    }
    return '<nav class="' + cls('oi-nav', o.class) + '"><ul>' + lis + '</ul></nav>';
  }

  function Button(o) {
    o = opt(o);
    var label = o.text || o.label || '';
    var variant = o.quiet ? 'oi-btn--quiet' : null;
    var inline = o.inline ? 'oi-btn--inline' : null;
    var klass = cls('oi-btn', variant, inline, o.class);
    if (o.href) {
      return '<a class="' + klass + '" href="' + esc(o.href) + '">' + esc(label) + '</a>';
    }
    return '<button type="button" class="' + klass + '">' + esc(label) + '</button>';
  }

  /** 單一軸的滑桿列。id 供 bindAxes 連動。 */
  function AxisSlider(o) {
    o = opt(o);
    var tag = o.tag || 'wght';
    var def = AXES[tag] || { tag: tag, label: tag, min: 0, max: 100, step: 1, value: 50 };
    var min = o.min == null ? def.min : o.min;
    var max = o.max == null ? def.max : o.max;
    var val = o.value == null ? def.value : o.value;
    var id = o.id || ('oi-axis-' + tag);
    return '<div class="' + cls('oi-axis-row', o.class) + '" data-axis="' + esc(tag) + '">' +
      '<label class="oi-axis-row__tag" for="' + esc(id) + '">' + esc(def.label) + '</label>' +
      '<input class="oi-slider" type="range" id="' + esc(id) + '"' +
        ' min="' + min + '" max="' + max + '" step="' + (o.step || def.step) + '"' +
        ' value="' + val + '" data-axis-tag="' + esc(tag) + '">' +
      '<output class="oi-axis-row__val" for="' + esc(id) + '">' + val + '</output>' +
      '</div>';
  }

  /** 完整的軸控制面板 + 即時預覽（原站的核心互動）。 */
  function AxisPanel(o) {
    o = opt(o);
    var tags = o.axes || ['opsz', 'wght'];
    var rows = '';
    for (var i = 0; i < tags.length; i++) {
      rows += AxisSlider({ tag: tags[i] });
    }
    var sample = esc(o.sample || o.text || 'Optical Index');
    return '<section class="' + cls('oi-axis-panel', o.class) + '" data-oi-axes>' +
      '<p class="oi-specimen" data-oi-preview>' + sample + '</p>' +
      rows +
      '</section>';
  }

  function Field(o) {
    o = opt(o);
    var id = o.id || ('oi-field-' + Math.random().toString(36).slice(2, 8));
    return '<label class="' + cls('oi-field', o.class) + '" for="' + esc(id) + '">' +
      '<span class="oi-field__label">' + esc(o.label || o.text || '') + '</span>' +
      '<input class="oi-field__input" id="' + esc(id) + '" type="' + esc(o.type || 'text') + '"' +
        ' placeholder="' + esc(o.placeholder || '') + '">' +
      '</label>';
  }

  function Tag(o) {
    o = opt(o);
    return '<a class="' + cls('oi-tag', o.class) + '" href="' + esc(o.href || '#') + '">' +
      esc(o.text || o.label || '') + '</a>';
  }

  function Tags(o) {
    o = opt(o);
    var items = o.items || o.tags || [];
    var out = '';
    for (var i = 0; i < items.length; i++) out += Tag(items[i]);
    return '<div class="' + cls('oi-tags', o.class) + '">' + out + '</div>';
  }

  /** 條目（原站 article.typeface）。刻意沒有卡片外觀。 */
  function Entry(o) {
    o = opt(o);
    var meta = o.meta;
    var metaHtml = '';
    if (Array.isArray(meta)) {
      for (var i = 0; i < meta.length; i++) metaHtml += '<span>' + esc(meta[i]) + '</span>';
    } else if (meta) {
      metaHtml = '<span>' + esc(meta) + '</span>';
    }
    return '<article class="' + cls('oi-entry', o.class) + '">' +
      '<h3 class="oi-entry__title">' + esc(o.title || o.text || '') + '</h3>' +
      (metaHtml ? '<div class="oi-entry__meta">' + metaHtml + '</div>' : '') +
      (o.sample ? '<p class="oi-specimen">' + esc(o.sample) + '</p>' : '') +
      (o.children || '') +
      '</article>';
  }

  function Note(o) {
    o = opt(o);
    return '<div class="' + cls('oi-note', o.class) + '">' +
      '<p>' + esc(o.text || '') + '</p>' + (o.children || '') + '</div>';
  }

  /** 字樣展示。axes 可傳 { opsz: 96, wght: 800, wdth: 65 }。 */
  function Specimen(o) {
    o = opt(o);
    var style = o.axes ? ' style="font-variation-settings: ' + esc(fvs(o.axes)) + '"' : '';
    return '<p class="' + cls('oi-specimen', o.animate ? 'oi-sweep' : null, o.class) + '"' +
      style + '>' + esc(o.text || o.word || 'Optical Index') + '</p>';
  }

  /** 🔴 opsz 對照表 —— 同字級、同字重，只差光學尺寸。 */
  function OpszScale(o) {
    o = opt(o);
    var steps = o.steps || [8, 14, 20, 72, 144];
    var word = esc(o.text || 'Hamburgefonstiv');
    var out = '';
    for (var i = 0; i < steps.length; i++) {
      out += '<div class="oi-axis-row">' +
        '<span class="oi-axis-row__tag">opsz ' + steps[i] + '</span>' +
        '<p class="oi-opsz-demo" style="font-variation-settings: \'opsz\' ' +
          steps[i] + ', \'wght\' 400">' + word + '</p>' +
        '</div>';
    }
    return '<section class="' + cls('oi-scale', o.class) + '">' + out + '</section>';
  }

  /** 🔴 wght 連續刻度 —— 含 320/360/650 這三個離散系統寫不出來的值。 */
  function WghtScale(o) {
    o = opt(o);
    var steps = o.steps || [200, 250, 320, 360, 500, 650, 800];
    var word = esc(o.text || 'Continuous, not discrete');
    var out = '';
    for (var i = 0; i < steps.length; i++) {
      out += '<div class="oi-axis-row">' +
        '<span class="oi-axis-row__tag">wght ' + steps[i] + '</span>' +
        '<p class="oi-wght-demo" style="font-variation-settings: \'wght\' ' +
          steps[i] + '">' + word + '</p>' +
        '</div>';
    }
    return '<section class="' + cls('oi-scale', o.class) + '">' + out + '</section>';
  }

  function Footer(o) {
    o = opt(o);
    return '<footer class="' + cls('oi-footer', o.class) + '">' +
      esc(o.text || '') + (o.children || '') + '</footer>';
  }

  /* ----------------------------------------------------------
     互動：把面板裡的滑桿接上預覽元素
     ---------------------------------------------------------- */
  function bindAxes(root) {
    if (typeof document === 'undefined') return;
    root = root || document;
    var panels = root.querySelectorAll('[data-oi-axes]');
    for (var i = 0; i < panels.length; i++) {
      (function (panel) {
        var preview = panel.querySelector('[data-oi-preview]');
        var inputs = panel.querySelectorAll('input[data-axis-tag]');
        function apply() {
          var axes = {};
          for (var j = 0; j < inputs.length; j++) {
            axes[inputs[j].getAttribute('data-axis-tag')] = inputs[j].value;
            var out = panel.querySelector('output[for="' + inputs[j].id + '"]');
            if (out) out.textContent = inputs[j].value;
          }
          if (preview) preview.style.fontVariationSettings = fvs(axes);
        }
        for (var k = 0; k < inputs.length; k++) {
          inputs[k].addEventListener('input', apply);
        }
        apply();
      })(panels[i]);
    }
  }

  var API = {
    AXES: AXES,
    fvs: fvs,
    bindAxes: bindAxes,
    Page: Page, Header: Header, Nav: Nav, Button: Button,
    AxisSlider: AxisSlider, AxisPanel: AxisPanel, Field: Field,
    Tag: Tag, Tags: Tags, Entry: Entry, Note: Note,
    Specimen: Specimen, OpszScale: OpszScale, WghtScale: WghtScale,
    Footer: Footer,
    /* check-bundles.mjs 靠這個清單逐一呼叫元件做健檢。
       🔴 新增元件時一定要同步加進來，否則它永遠不會被檢查到。 */
    components: ['Page', 'Header', 'Nav', 'Button', 'AxisSlider', 'AxisPanel',
      'Field', 'Tag', 'Tags', 'Entry', 'Note', 'Specimen',
      'OpszScale', 'WghtScale', 'Footer']
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.OpticalIndex = API;

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { bindAxes(document); });
    } else {
      bindAxes(document);
    }
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
