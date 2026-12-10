/**
 * CLI Native Design System — Components Bundle
 *
 * 終端機介面語言。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.CLINative
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = CLINative.Command({ text: 'ssh terminal.shop' });
 *   CLINative.bindInteractions();   // 啟用複製按鈕
 *
 * ⚠ 這個風格的元件刻意很少。原站 0 按鈕 0 卡片，
 *    下面的元件都是「終端機語彙的延伸」——分頁、行號、游標列、指令。
 *    不要為了湊數加圓角卡片。
 *
 * 元件：Line, Panel, Tabs, Button, Command, Tag, Input, Field,
 *       Breadcrumb, CodeBlock, Output, Caret
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }
  var uid = REDACTED;
  function nextId(p) { return (p || 'cli') + '-' + (++uid); }

  /* ---------- Line（行號欄） ---------- */
  function Line(o) {
    o = o || {};
    return '<div class="' + cls('cli-line', o.active && 'cli-line--active', o.className) + '"' +
      attrs(o.attrs) + '>' +
      '<span class="cli-line__num">' + esc(o.num == null ? '' : o.num) + '</span>' +
      '<div class="cli-line__body">' + (o.raw ? o.content : esc(o.content || '')) + '</div>' +
      '</div>';
  }

  /** 把多行文字轉成帶行號的區塊 */
  function Lines(o) {
    o = o || {};
    var start = o.start || 1;
    var lines = Array.isArray(o.lines) ? o.lines : String(o.text || '').split('\n');
    return lines.map(function (ln, i) {
      var isObj = ln && typeof ln === 'object';
      return Line({
        num: start + i,
        content: isObj ? ln.content : ln,
        raw: isObj ? ln.raw : o.raw,
        active: isObj ? ln.active : (o.activeLine === start + i)
      });
    }).join('');
  }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    var v = ({ outlined: 'cli-panel--outlined', cursor: 'cli-panel--cursor' })[o.variant] || '';
    var meta = '';
    if (o.tag) meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';

    var tag = o.href ? 'a' : 'div';
    var inner = o.title
      ? '<div class="cli-panel__title">' + esc(o.title) + '</div>' +
        (meta ? '<div class="cli-panel__meta">' + meta + '</div>' : '') +
        (o.body ? '<p class="cli-panel__body">' + esc(o.body) + '</p>' : '')
      : (o.raw ? o.content : esc(o.content || ''));

    return '<' + tag + ' class="' + cls('cli-panel', v, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      inner + '</' + tag + '>';
  }

  /* ---------- Tabs ---------- */
  function Tabs(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      var tag = it.href ? 'a' : 'button';
      return '<' + tag + ' class="cli-tab"' +
        (it.href ? ' href="' + esc(it.href) + '"' : ' type="button"') +
        (it.current ? ' aria-current="page"' : '') + '>' + esc(it.label) + '</' + tag + '>';
    }).join('');
    return '<nav class="' + cls('cli-tabs', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Sections') + '"' + attrs(o.attrs) + '>' + items + '</nav>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'cli-btn--primary', ghost: 'cli-btn--ghost' })[o.variant] || '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('cli-btn', v, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Command（可複製指令列） ---------- */
  function Command(o) {
    o = o || {};
    var id = o.id || nextId('cmd');
    return '<div class="' + cls('cli-cmd', o.className) + '"' + attrs(o.attrs) + '>' +
      '<span class="cli-cmd__sigil">' + esc(o.sigil || '$') + '</span>' +
      '<span class="cli-cmd__text" id="' + id + '">' + esc(o.text) + '</span>' +
      (o.copy === false ? '' :
        '<button class="cli-cmd__copy" type="button" data-copy-target="' + id +
        '" aria-label="複製指令">copy</button>') +
      '</div>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    var v = ({ ok: 'cli-tag--ok', warn: 'cli-tag--warn',
               error: 'cli-tag--error', info: 'cli-tag--info' })[o.variant] || '';
    return '<span class="' + cls('cli-tag', v, o.className) + '"' + attrs(o.attrs) + '>' +
      esc(o.label) + '</span>';
  }

  /* ---------- Input / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('cli-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }

  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    return '<div class="' + cls('cli-field', o.className) + '">' +
      '<label class="cli-label" for="' + id + '">' + esc(o.label) + '</label>' +
      Input({ id: id, type: o.type, name: o.name, value: o.value,
              placeholder: o.placeholder, disabled: o.disabled }) + '</div>';
  }

  /* ---------- Breadcrumb ---------- */
  function Breadcrumb(o) {
    o = o || {};
    var items = o.items || [];
    var lis = items.map(function (it, i) {
      var last = i === items.length - 1;
      var node = (!last && it.href)
        ? '<a href="' + esc(it.href) + '">' + esc(it.label) + '</a>'
        : '<span aria-current="page">' + esc(it.label) + '</span>';
      return '<li>' + node +
        /* aria-hidden：分隔符是視覺裝飾，螢幕閱讀器不該念「斜線」。
           ⚠ 它同時是「這個節點有資格用低對比色」的前提 ——
             components.css 的 .cli-breadcrumb__sep 用 -dimmer（對比 2.3），
             唯有標了 aria-hidden 才成立。兩者是一組，不可只改一邊。 */
        (last ? '' : '<span class="cli-breadcrumb__sep" aria-hidden="true">/</span>') + '</li>';
    }).join('');
    return '<nav class="' + cls('cli-breadcrumb', o.className) + '" aria-label="' +
      esc(o.ariaLabel || 'Breadcrumb') + '"><ol>' + lis + '</ol></nav>';
  }

  /* ---------- CodeBlock ---------- */
  function CodeBlock(o) {
    o = o || {};
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('cli-code', o.className) + '">' +
      (o.filename ? '<div class="cli-code__bar">' + esc(o.filename) + '</div>' : '') +
      '<pre>' + body + '</pre></div>';
  }

  /* ---------- Output（指令輸出） ---------- */
  function Output(o) {
    o = o || {};
    var v = ({ error: 'cli-output--error', ok: 'cli-output--ok' })[o.variant] || '';
    return '<div class="' + cls('cli-output', v, o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.text : esc(o.text)) + '</div>';
  }

  /* ---------- Caret（閃爍游標） ---------- */
  function Caret() { return '<span class="cli-caret" aria-hidden="true"></span>'; }

  /* ---------- 行為：複製指令 ---------- */
  function bindInteractions(root) {
    root = root || document;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-copy-target]');
      if (!btn) return;
      var target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (!target) return;
      var text = target.textContent;
      var done = function () {
        var old = btn.textContent;
        btn.textContent = 'ok';
        setTimeout(function () { btn.textContent = old; }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, function () {});
      } else {
        var ta = document.createElement('textarea');
        ta.value = text; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (err) {}
        document.body.removeChild(ta);
      }
    });
  }


  /* ==========================================================
     主題切換

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。
     ========================================================== */
  var theme = {
    KEY: 'cn-theme',
    modes: ['light', 'dark'],
    get: function () {
      var attr = document.documentElement.getAttribute('data-theme');
      if (attr) return attr;
      return (window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return theme.set(theme.get() === 'dark' ? 'light' : 'dark');
    },
    /* 沒存過就交給系統偏好，不要強制寫入 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return theme.set(s);
      return null;
    },
    /* 清除記憶，回到跟隨系統 */
    reset: function () {
      document.documentElement.removeAttribute('data-theme');
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
    }
  };

  var API = {
    version: '1.0.0',
    theme: theme,
    Line: Line, Lines: Lines, Panel: Panel, Tabs: Tabs, Button: Button,
    Command: Command, Tag: Tag, Input: Input, Field: Field,
    Breadcrumb: Breadcrumb, CodeBlock: CodeBlock, Output: Output, Caret: Caret,
    bindInteractions: bindInteractions,
    create: {}
  };

  ['Line','Panel','Tabs','Button','Command','Tag','Input','Field',
   'Breadcrumb','CodeBlock','Output']
    .forEach(function (n) { API.create[n] = function (o) { return toNode(API[n](o)); }; });

  global.CLINative = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
