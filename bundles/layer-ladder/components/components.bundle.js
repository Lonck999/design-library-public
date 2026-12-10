/**
 * Layer Ladder Design System — Components Bundle
 *
 * 語意 × 角色 × 強度 的三軸 token 網格，
 * 覆蓋權由八層具名層的先後順序決定。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.LayerLadder
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = LayerLadder.Button({ text: '開始', semantic: 'brand', intensity: 'loud' });
 *
 * 🔴 設計約定一：**元件只產出 class，不產出 style 屬性。**
 *   行內樣式會跳過整個層系統（它比任何層都強），
 *   一旦用了，這份系統最核心的性質就沒了。
 *   要改外觀請覆蓋 CSS 變數或新增一層。
 *
 * 🔴 設計約定二：**語意與強度是兩個獨立的參數，不是一個組合名。**
 *   其他系統寫 `.btn-danger-outline`（變體爆炸：語意 × 強度 種類）；
 *   這裡是 `ll-danger` + `ll-outline` 兩個 class 各管一件事。
 *   所以新增一個語意只要在 CSS 加一組轉接變數，JS 完全不必改。
 *
 * 🔴 設計約定三：**JS 不知道任何顏色值。**
 *   `.ll-danger` 在 CSS 裡只把 --ll-color-neutral-* 重新指向
 *   --ll-color-danger-*，所有實際色值都在 token 層。
 *
 * 元件：Button, Link, Badge, Card, Callout, Input, Field, Label,
 *       Table, Stack, Cluster, Split, Grid, Shell, Prose, Divider,
 *       ThemeToggle, ScaleWrapper
 *
 * ⚠ 拆解自 webawesome.com，2026-09-19
 */
(function (global) {
  'use strict';

  var SEMANTICS = ['brand', 'neutral', 'success', 'warning', 'danger'];
  var INTENSITIES = ['quiet', 'normal', 'loud', 'outline'];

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

  /** 從參數取值：允許直接傳字串或陣列當主要內容 */
  function opts(o, key) {
    if (o == null) return {};
    if (typeof o === 'string') { var r = {}; r[key] = o; return r; }
    if (Array.isArray(o)) { var a = {}; a[key] = o; return a; }
    return o;
  }

  function attr(name, value) {
    return value == null || value === '' ? '' : ' ' + name + '="' + esc(value) + '"';
  }

  /** 組 class 字串：過濾掉 falsy，避免出現 "ll-btn  undefined" */
  function cx() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var v = arguments[i];
      if (!v) continue;
      out.push(String(v).trim());
    }
    return out.join(' ');
  }

  /**
   * 🔴 語意／強度轉 class —— 這個函式是整份 bundle 的核心。
   * 它刻意**不接受組合字串**（如 'danger-loud'），
   * 因為那會把 CSS 裡兩個獨立的軸在 JS 這邊又黏回去。
   */
  function axisClasses(o) {
    var sem = o.semantic;
    var inten = o.intensity;
    var cls = [];
    if (sem) {
      if (SEMANTICS.indexOf(sem) === -1) {
        // 不靜默忽略：打錯字會變成沒有語意色，而畫面上看起來只是「比較淡」
        console.warn('[LayerLadder] 未知的 semantic：' + sem +
          '（可用：' + SEMANTICS.join(', ') + '）');
      } else if (sem !== 'neutral') {
        // neutral 是預設值，不需要 class
        cls.push('ll-' + sem);
      }
    }
    if (inten) {
      if (INTENSITIES.indexOf(inten) === -1) {
        console.warn('[LayerLadder] 未知的 intensity：' + inten +
          '（可用：' + INTENSITIES.join(', ') + '）');
      } else if (inten !== 'normal') {
        cls.push('ll-' + inten);
      }
    }
    return cls.join(' ');
  }

  var LL = {};

  LL.SEMANTICS = SEMANTICS.slice();
  LL.INTENSITIES = INTENSITIES.slice();

  /** 八層層序，供除錯時對照 */
  LL.LAYERS = ['ll.native', 'll.base', 'll.utilities', 'll.color-palette',
    'll.color-variant', 'll.theme', 'll.theme-dimension', 'll.theme-overrides'];

  /* ---------------- 按鈕 ---------------- */
  LL.Button = function (o) {
    o = opts(o, 'text');
    var size = o.size === 's' ? 'll-btn-s' : o.size === 'l' ? 'll-btn-l' : '';
    var tag = o.href ? 'a' : 'button';
    var extra = o.href ? attr('href', o.href) : attr('type', o.type || 'button');
    return '<' + tag +
      attr('class', cx('ll-btn', size, axisClasses(o), o.pill ? 'll-u-pill' : '', o.class)) +
      extra +
      (o.disabled ? (o.href ? ' aria-disabled="true"' : ' disabled') : '') +
      attr('id', o.id) +
      '>' + (o.html ? html(o.html) : esc(o.text)) + '</' + tag + '>';
  };

  /* ---------------- 連結 ---------------- */
  LL.Link = function (o) {
    o = opts(o, 'text');
    return '<a' + attr('class', cx(o.class)) + attr('href', o.href || '#') + '>' +
      (o.html ? html(o.html) : esc(o.text)) + '</a>';
  };

  /* ---------------- 徽章 ---------------- */
  LL.Badge = function (o) {
    o = opts(o, 'text');
    return '<span' +
      attr('class', cx('ll-badge', axisClasses(o), o.square ? 'll-u-square' : '', o.class)) +
      attr('id', o.id) +
      '>' + (o.html ? html(o.html) : esc(o.text)) + '</span>';
  };

  /* ---------------- 卡片 ---------------- */
  LL.Card = function (o) {
    o = opts(o, 'body');
    var parts = [];
    if (o.title) {
      parts.push('<h3' + attr('class', cx('ll-card-title', o.titleClass)) + '>' +
        esc(o.title) + '</h3>');
    }
    if (o.body) {
      parts.push('<p class="ll-card-body">' + html(o.body) + '</p>');
    }
    if (o.footer) parts.push(html(o.footer));
    return '<article' +
      attr('class', cx('ll-card', axisClasses(o),
        o.flat ? 'll-u-flat' : '', o.square ? 'll-u-square' : '', o.class)) +
      '>' + parts.join('') + '</article>';
  };

  /* ---------------- 提示條 ---------------- */
  LL.Callout = function (o) {
    o = opts(o, 'body');
    return '<div' + attr('class', cx('ll-callout', axisClasses(o), o.class)) +
      (o.role ? attr('role', o.role) : '') +
      '><div>' + html(o.body) + '</div></div>';
  };

  /* ---------------- 表單 ---------------- */
  LL.Label = function (o) {
    o = opts(o, 'text');
    return '<label' + attr('class', cx('ll-field-label', o.class)) +
      attr('for', o.for) + '>' + esc(o.text) + '</label>';
  };

  LL.Input = function (o) {
    o = opts(o, 'placeholder');
    return '<input' + attr('class', cx('ll-input', o.class)) +
      attr('type', o.type || 'text') +
      attr('id', o.id) + attr('name', o.name) +
      attr('placeholder', o.placeholder) + attr('value', o.value) +
      (o.disabled ? ' disabled' : '') + '>';
  };

  LL.Field = function (o) {
    o = opts(o, 'label');
    var id = o.id || ('ll-f-' + Math.random().toString(36).slice(2, 8));
    var parts = [];
    if (o.label) parts.push(LL.Label({ text: o.label, for: id }));
    parts.push(LL.Input({
      id: id, type: o.type, name: o.name,
      placeholder: o.placeholder, value: o.value, disabled: o.disabled,
    }));
    if (o.hint) parts.push('<span class="ll-field-hint">' + esc(o.hint) + '</span>');
    return '<div' + attr('class', cx('ll-field', o.class)) + '>' + parts.join('') + '</div>';
  };

  /* ---------------- 表格 ---------------- */
  LL.Table = function (o) {
    o = o || {};
    var head = (o.head || []).map(function (h) {
      return '<th>' + esc(h) + '</th>';
    }).join('');
    var rows = (o.rows || []).map(function (r) {
      return '<tr>' + r.map(function (c) { return '<td>' + html(c) + '</td>'; }).join('') + '</tr>';
    }).join('');
    return '<table' + attr('class', cx('ll-table', o.class)) + '>' +
      (head ? '<thead><tr>' + head + '</tr></thead>' : '') +
      '<tbody>' + rows + '</tbody></table>';
  };

  /* ---------------- 版面 ---------------- */
  function box(cls) {
    return function (o) {
      o = opts(o, 'children');
      return '<div' + attr('class', cx(cls, o.class)) + attr('id', o.id) + '>' +
        html(o.children) + '</div>';
    };
  }

  LL.Stack = box('ll-stack');
  LL.Cluster = box('ll-cluster');
  LL.Split = box('ll-split');
  LL.Grid = box('ll-grid');
  LL.Shell = box('ll-shell');
  LL.Prose = box('ll-prose');
  LL.Page = box('ll-page');
  LL.Main = box('ll-main');

  LL.WithSidebar = function (o) {
    o = o || {};
    return '<div' + attr('class', cx('ll-with-sidebar', o.class)) + '>' +
      '<nav class="ll-sidebar">' + html(o.sidebar) + '</nav>' +
      '<div class="ll-main">' + html(o.main) + '</div>' +
      '</div>';
  };

  LL.Divider = function () {
    return '<hr class="ll-divider">';
  };

  /**
   * 🔴 尺度包裝：示範「一個旋鈕縮放整組」。
   * 只加 class，不寫行內樣式 —— 倍率值定義在 tokens/scale.css。
   */
  LL.ScaleWrapper = function (o) {
    o = opts(o, 'children');
    var preset = o.preset === 'compact' ? 'll-compact'
      : o.preset === 'comfortable' ? 'll-comfortable'
      : o.preset === 'squared' ? 'll-squared' : '';
    if (o.preset && !preset) {
      console.warn('[LayerLadder] 未知的 scale preset：' + o.preset +
        '（可用：compact, comfortable, squared）');
    }
    return '<div' + attr('class', cx(preset, o.class)) + '>' + html(o.children) + '</div>';
  };

  /**
   * 主題切換：加／移除 .ll-light
   * 🔴 注意方向 —— 這份系統**預設是深色**（與原站一致），
   * .ll-light 是覆蓋而不是預設。
   */
  LL.ThemeToggle = function (o) {
    o = opts(o, 'text');
    var id = o.id || 'll-theme-toggle';
    return LL.Button({
      id: id, text: o.text || '切換深淺',
      size: o.size || 's', intensity: o.intensity || 'quiet',
      class: o.class,
    });
  };

  /** 綁定主題切換（需在 DOM 就緒後呼叫） */
  LL.bindThemeToggle = function (selector, target) {
    var btn = typeof selector === 'string'
      ? document.querySelector(selector) : selector;
    if (!btn) {
      console.warn('[LayerLadder] bindThemeToggle 找不到元素：' + selector);
      return null;
    }
    var root = target || document.body;
    var handler = function () { root.classList.toggle('ll-light'); };
    btn.addEventListener('click', handler);
    return function off() { btn.removeEventListener('click', handler); };
  };

  /**
   * 播一次進場／脈衝動畫。
   * 🔴 動效在 CSS 裡包在 prefers-reduced-motion: no-preference，
   * 所以使用者選了減少動態時，這個函式加了 class 也不會動 ——
   * 這是刻意的：紀律放在 CSS，JS 不必重複判斷。
   */
  LL.play = function (el, kind) {
    var node = typeof el === 'string' ? document.querySelector(el) : el;
    if (!node) return;
    var cls = kind === 'pulse' ? 'll-is-pulsing' : 'll-is-revealing';
    node.classList.remove(cls);
    void node.offsetWidth;           // 強制 reflow，讓動畫可以重播
    node.classList.add(cls);
    var clear = function () {
      node.classList.remove(cls);
      node.removeEventListener('animationend', clear);
    };
    node.addEventListener('animationend', clear);
  };

  global.LayerLadder = LL;

  if (typeof module !== 'undefined' && module.exports) module.exports = LL;
})(typeof window !== 'undefined' ? window : globalThis);
