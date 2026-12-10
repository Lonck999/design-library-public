/**
 * SFC Console Design System — Components Bundle
 *
 * 超任 16-bit 風格元件庫。零相依，純 vanilla JS。
 * 掛在全域命名空間 window.SFCConsole
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   // 產生 HTML 字串
 *   el.innerHTML = SFCConsole.Button({ label: '開始', variant: 'gold' });
 *
 *   // 或直接建立 DOM 節點
 *   el.appendChild(SFCConsole.create.Button({ label: '開始' }));
 *
 *   // 音效（預設關閉，需使用者互動後才能啟用）
 *   SFCConsole.sfx.enable();
 *
 * 元件：Button, Tag, Avatar, Card, Breadcrumb, Dialogue, Meter, CodeBlock
 */
(function (global) {
  'use strict';

  /* ========================================================
     內部工具
     ======================================================== */

  // 防 XSS：所有使用者內容都要過這關
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function cls() {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  }

  function attrs(obj) {
    if (!obj) return '';
    return Object.keys(obj)
      .filter(function (k) { return obj[k] != null && obj[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(obj[k]) + '"'; })
      .join('');
  }

  // 把 HTML 字串轉成真正的 DOM 節點
  function toNode(html) {
    var t = document.createElement('template');
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  /* ========================================================
     Button
     ======================================================== */
  function Button(o) {
    o = o || {};
    var variant = o.variant === 'gold' ? 'sfc-btn--gold' : '';
    var size = o.size === 'sm' ? 'sfc-btn--sm' : '';
    var block = o.block ? 'sfc-btn--block' : '';
    var tag = o.href ? 'a' : 'button';

    return '<' + tag +
      ' class="' + cls('sfc-btn', variant, size, block, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.current ? ' aria-current="true"' : '') +
      (o.disabled ? ' disabled' : '') +
      attrs(o.attrs) +
      '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ========================================================
     Tag
     ======================================================== */
  function Tag(o) {
    o = o || {};
    var v = ({
      primary: 'sfc-tag--primary',
      success: 'sfc-tag--success',
      accent:  'sfc-tag--accent',
      gold:    'sfc-tag--gold'
    })[o.variant] || 'sfc-tag--primary';

    return '<span class="' + cls('sfc-tag', v, o.className) + '"' +
      (o.value ? ' data-tag="' + esc(o.value) + '"' : '') +
      attrs(o.attrs) + '>' + esc(o.label) + '</span>';
  }

  /* ========================================================
     Avatar
     ======================================================== */
  function Avatar(o) {
    o = o || {};
    if (o.src) {
      return '<img class="' + cls('sfc-avatar-img', o.className) + '"' +
        ' src="' + esc(o.src) + '"' +
        ' alt="' + esc(o.alt || '') + '"' + attrs(o.attrs) + '>';
    }
    var lg = o.size === 'lg' ? 'sfc-avatar--lg' : '';
    return '<span class="' + cls('sfc-avatar', lg, o.className) + '"' +
      ' role="img" aria-label="' + esc(o.alt || 'avatar') + '"' +
      attrs(o.attrs) + '></span>';
  }

  /* ========================================================
     Card — 文章卡片
     ======================================================== */
  function Card(o) {
    o = o || {};
    var meta = '';

    if (o.tag) {
      meta += Tag({ label: o.tag, variant: o.tagVariant || 'primary', value: o.tag });
    }
    if (o.date) meta += '<span>' + esc(o.date) + '</span>';
    if (o.readTime) meta += '<span>・</span><span>' + esc(o.readTime) + '</span>';

    return '<article class="' + cls('sfc-card', o.className) + '"' +
      ' tabindex="0"' + attrs(o.attrs) + '>' +
        '<h3 class="sfc-card__title">' + esc(o.title) + '</h3>' +
        (meta ? '<div class="sfc-card__meta">' + meta + '</div>' : '') +
        (o.excerpt ? '<p class="sfc-card__excerpt">' + esc(o.excerpt) + '</p>' : '') +
      '</article>';
  }

  /* ========================================================
     Breadcrumb
     ======================================================== */
  function Breadcrumb(o) {
    o = o || {};
    var items = o.items || [];
    var html = items.map(function (it, i) {
      var last = i === items.length - 1;
      var node = (!last && (it.href || it.onClick))
        ? '<a' + (it.href ? ' href="' + esc(it.href) + '"' : '') +
          (it.value ? ' data-nav="' + esc(it.value) + '"' : '') +
          '>' + esc(it.label) + '</a>'
        : '<span>' + esc(it.label) + '</span>';
      return node + (last ? '' : '<span class="sfc-breadcrumb__sep">／</span>');
    }).join('');

    return '<nav class="' + cls('sfc-breadcrumb', o.className) +
      '" aria-label="' + esc(o.ariaLabel || '麵包屑') + '">' + html + '</nav>';
  }

  /* ========================================================
     Dialogue — RPG 對話框
     ======================================================== */
  function Dialogue(o) {
    o = o || {};
    var lines = Array.isArray(o.text) ? o.text : [o.text];
    return '<div class="' + cls('sfc-dialogue', o.className) + '"' + attrs(o.attrs) + '>' +
      lines.map(function (l) { return esc(l); }).join('<br>') +
      '</div>';
  }

  /* ========================================================
     Meter — HP/MP 狀態條
     ======================================================== */
  function Meter(o) {
    o = o || {};
    var pct = Math.max(0, Math.min(100, Number(o.value) || 0));
    var kind = o.variant === 'mp' ? 'sfc-meter__fill--mp' : 'sfc-meter__fill--hp';
    return '<span class="' + cls('sfc-meter', o.className) + '">' +
      (o.label ? esc(o.label) : '') +
      '<span class="sfc-meter__track" role="meter" aria-valuenow="' + pct +
        '" aria-valuemin="0" aria-valuemax="100">' +
        '<span class="' + cls('sfc-meter__fill', kind) + '" style="width:' + pct + '%"></span>' +
      '</span>' +
      (o.text ? esc(o.text) : '') +
      '</span>';
  }

  /* ========================================================
     CodeBlock
     ======================================================== */
  function CodeBlock(o) {
    o = o || {};
    // code 若已含語法高亮 span，用 raw；否則跳脫
    var body = o.raw ? o.code : esc(o.code);
    return '<div class="' + cls('sfc-code', o.className) + '">' +
        '<div class="sfc-code__bar">' +
          '<span class="sfc-code__dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
          (o.filename ? '<span class="sfc-code__name">' + esc(o.filename) + '</span>' : '') +
        '</div>' +
        '<pre>' + body + '</pre>' +
      '</div>';
  }

  /* ========================================================
     Panel — 通用容器
     ======================================================== */
  function Panel(o) {
    o = o || {};
    return '<div class="' + cls('sfc-panel', o.className) + '"' + attrs(o.attrs) + '>' +
      (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ========================================================
     音效：Web Audio 即時合成 16-bit 音色

     三角波打底 + 方波泛音 + 低通濾波，
     比純方波的 8-bit 嗶聲柔和飽滿。
     預設關閉（瀏覽器政策也要求使用者互動後才能播放）。
     ======================================================== */
  var sfx = (function () {
    var ctx = null, enabled = false, lastHover = 0;

    function ensure() {
      if (!ctx) {
        var AC = global.AudioContext || global.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }

    function note(type, freq, dur, vol, delay, glideTo) {
      var c = ensure();
      if (!c) return;
      var t0 = c.currentTime + (delay || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      var filter = c.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t0 + dur);

      // 低通濾波讓音色圓潤 —— 這是 16-bit 相對 8-bit 的關鍵
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200, t0);
      filter.Q.value = 0.8;

      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(filter); filter.connect(gain); gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
    }

    return {
      isEnabled: function () { return enabled; },
      enable:  function () { enabled = true; ensure(); },
      disable: function () { enabled = false; },
      toggle:  function () { enabled = !enabled; if (enabled) ensure(); return enabled; },

      hover: function () {
        if (!enabled) return;
        var now = Date.now();
        if (now - lastHover < 60) return;   // 節流，避免掃過去炸掉
        lastHover = now;
        note('triangle', 880, 0.07, 0.055, 0);
        note('square', 1760, 0.05, 0.014, 0);
      },
      click: function () {
        if (!enabled) return;
        note('triangle', 659.25, 0.09, 0.10, 0);      // E5
        note('square',   659.25, 0.07, 0.025, 0);
        note('triangle', 987.77, 0.16, 0.10, 0.075);  // B5
        note('square',   987.77, 0.12, 0.025, 0.075);
      },
      swoosh: function () {
        if (!enabled) return;
        note('triangle', 392, 0.22, 0.07, 0, 784);
      }
    };
  })();

  /* ========================================================
     行為綁定：音效 + 鍵盤按壓感
     呼叫一次即可，會用事件委派處理整頁
     ======================================================== */
  function bindInteractions(root) {
    root = root || document;

    root.addEventListener('mouseover', function (e) {
      if (e.target.closest('.sfc-btn, .sfc-card, .sfc-breadcrumb a')) sfx.hover();
    });

    root.addEventListener('click', function (e) {
      if (e.target.closest('.sfc-btn, .sfc-card, .sfc-breadcrumb a')) sfx.click();
    });

    // 鍵盤操作也要有下沉感
    root.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') &&
          e.target.classList && e.target.classList.contains('sfc-btn')) {
        e.target.classList.add('is-pressed');
      }
    });
    root.addEventListener('keyup', function (e) {
      if (e.target.classList && e.target.classList.contains('sfc-btn')) {
        e.target.classList.remove('is-pressed');
      }
    });
  }

  /* ========================================================
     主題切換
     ======================================================== */
  var theme = {
    get: function () {
      return document.documentElement.getAttribute('data-theme') || 'dark';
    },
    set: function (mode) {
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem('sfc-theme', mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return this.set(this.get() === 'dark' ? 'light' : 'dark');
    },
    /* ⚠ 沒存過偏好時不要硬套預設值。
       強制寫入 data-theme 會蓋掉 @media (prefers-color-scheme)，
       系統設定相反的使用者永遠看不到對應版本。
       沒存過就什麼都不做，交給 CSS 的媒體查詢決定。 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem('sfc-theme'); } catch (e) {}
      if (s === 'light' || s === 'dark') return this.set(s);
      return null;   // 交給系統偏好
    }
  };

  /* ========================================================
     匯出
     ======================================================== */
  var API = {
    version: '1.0.0',
    Button: Button,
    Tag: Tag,
    Avatar: Avatar,
    Card: Card,
    Breadcrumb: Breadcrumb,
    Dialogue: Dialogue,
    Meter: Meter,
    CodeBlock: CodeBlock,
    Panel: Panel,
    sfx: sfx,
    theme: theme,
    bindInteractions: bindInteractions,
    // 直接產生 DOM 節點的版本
    create: {}
  };

  ['Button','Tag','Avatar','Card','Breadcrumb','Dialogue','Meter','CodeBlock','Panel']
    .forEach(function (name) {
      API.create[name] = function (o) { return toNode(API[name](o)); };
    });

  global.SFCConsole = API;

  // 相容 CommonJS / ESM 打包工具
  if (typeof module !== 'undefined' && module.exports) module.exports = API;

})(typeof window !== 'undefined' ? window : this);
