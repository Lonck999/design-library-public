/**
 * Clay Kit — Components Bundle
 * 新擬態風格 UI 元件
 * 
 * 用法：
 *   <script src="components/components.bundle.js"></script>
 *   <script>
 *     document.body.innerHTML += ClayKit.Button({ text: '按鈕' });
 *   </script>
 */
(function (global) {
  'use strict';

  // 版本號
  var VERSION = '1.0.0';

  // HTML 跳脫（防 XSS）
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // 字串轉 DOM 節點
  function toNode(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstChild;
  }

  // 類名組合
  function cx(base, mods) {
    var cls = [base];
    if (mods) {
      for (var k in mods) {
        if (mods[k]) cls.push(base + '--' + k);
      }
    }
    return cls.join(' ');
  }

  /* ============================================================
     Button
     ============================================================ */
  function Button(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    var cls = cx('ck-btn', {
      primary: o.variant === 'primary',
      success: o.variant === 'success',
      danger: o.variant === 'danger',
      sm: o.size === 'sm',
      lg: o.size === 'lg',
      pill: o.pill,
      pressed: o.pressed
    });
    
    var attrs = 'class="' + cls + '"';
    if (o.href) attrs += ' href="' + esc(o.href) + '"';
    if (o.disabled) attrs += ' disabled';
    if (o.id) attrs += ' id="' + esc(o.id) + '"';
    
    var icon = o.icon ? '<span class="ck-btn__icon">' + o.icon + '</span>' : '';
    var text = o.text ? '<span>' + esc(o.text) + '</span>' : '';
    
    return '<' + tag + ' ' + attrs + '>' + icon + text + '</' + tag + '>';
  }

  /* ============================================================
     Card
     ============================================================ */
  function Card(o) {
    o = o || {};
    var cls = 'ck-card';
    if (o.class) cls += ' ' + o.class;
    
    var header = '';
    if (o.title || o.subtitle) {
      header = '<div class="ck-card__header">';
      if (o.title) header += '<h3 class="ck-card__title">' + esc(o.title) + '</h3>';
      if (o.subtitle) header += '<p class="ck-card__subtitle">' + esc(o.subtitle) + '</p>';
      header += '</div>';
    }
    
    var body = o.body ? '<div class="ck-card__body">' + o.body + '</div>' : '';
    var footer = o.footer ? '<div class="ck-card__footer">' + o.footer + '</div>' : '';
    
    return '<div class="' + cls + '">' + header + body + footer + '</div>';
  }

  /* ============================================================
     Input
     ============================================================ */
  function Input(o) {
    o = o || {};
    var type = o.type || 'text';
    var cls = 'ck-input';
    if (o.class) cls += ' ' + o.class;
    
    var attrs = 'type="' + esc(type) + '" class="' + cls + '"';
    if (o.id) attrs += ' id="' + esc(o.id) + '"';
    if (o.name) attrs += ' name="' + esc(o.name) + '"';
    if (o.placeholder) attrs += ' placeholder="' + esc(o.placeholder) + '"';
    if (o.value) attrs += ' value="' + esc(o.value) + '"';
    if (o.disabled) attrs += ' disabled';
    if (o.required) attrs += ' required';
    
    var label = o.label ? '<label class="ck-label" for="' + esc(o.id || o.name) + '">' + esc(o.label) + '</label>' : '';
    
    return label + '<input ' + attrs + '>';
  }

  /* ============================================================
     Toggle / Switch
     ============================================================ */
  function Toggle(o) {
    o = o || {};
    var cls = cx('ck-toggle', { on: o.checked });
    var attrs = 'class="' + cls + '" role="switch" tabindex="0"';
    if (o.checked) attrs += ' aria-checked="true"';
    else attrs += ' aria-checked="false"';
    if (o.id) attrs += ' id="' + esc(o.id) + '"';
    
    return '<div ' + attrs + '></div>';
  }

  /* ============================================================
     Avatar
     ============================================================ */
  function Avatar(o) {
    o = o || {};
    var cls = cx('ck-avatar', {
      sm: o.size === 'sm',
      lg: o.size === 'lg'
    });
    
    var content = '';
    if (o.src) {
      content = '<img src="' + esc(o.src) + '" alt="' + esc(o.alt || '') + '">';
    } else if (o.initials) {
      content = esc(o.initials);
    }
    
    return '<div class="' + cls + '">' + content + '</div>';
  }

  /* ============================================================
     Badge
     ============================================================ */
  function Badge(o) {
    o = o || {};
    var cls = cx('ck-badge', {
      primary: o.variant === 'primary',
      success: o.variant === 'success',
      danger: o.variant === 'danger'
    });
    
    return '<span class="' + cls + '">' + esc(o.text || '') + '</span>';
  }

  /* ============================================================
     Progress
     ============================================================ */
  function Progress(o) {
    o = o || {};
    var value = Math.min(100, Math.max(0, o.value || 0));
    
    return '<div class="ck-progress" role="progressbar" aria-valuenow="' + value + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="ck-progress__bar" style="width: ' + value + '%"></div>' +
    '</div>';
  }

  /* ============================================================
     IconCircle
     ============================================================ */
  function IconCircle(o) {
    o = o || {};
    var cls = cx('ck-icon-circle', {
      sm: o.size === 'sm',
      lg: o.size === 'lg'
    });
    
    return '<div class="' + cls + '">' + (o.icon || '') + '</div>';
  }

  /* ============================================================
     主題切換
     ============================================================ */
  var theme = {
    current: function () {
      return document.documentElement.getAttribute('data-theme') || 'light';
    },
    set: function (mode) {
      if (mode !== 'light' && mode !== 'dark') return null;
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem('ck-theme', mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return this.set(this.current() === 'dark' ? 'light' : 'dark');
    },
    restore: function () {
      var saved = null;
      try { saved = localStorage.getItem('ck-theme'); } catch (e) {}
      if (saved === 'light' || saved === 'dark') return this.set(saved);
      return null;
    }
  };

  /* ============================================================
     API 匯出
     ============================================================ */
  var API = {
    version: VERSION,
    
    // 元件（回傳 HTML 字串）
    Button: Button,
    Card: Card,
    Input: Input,
    Toggle: Toggle,
    Avatar: Avatar,
    Badge: Badge,
    Progress: Progress,
    IconCircle: IconCircle,
    
    // 主題
    theme: theme,
    
    // 建立 DOM 節點版本
    create: {}
  };

  // 為每個元件建立 DOM 版本
  ['Button', 'Card', 'Input', 'Toggle', 'Avatar', 'Badge', 'Progress', 'IconCircle'].forEach(function (name) {
    API.create[name] = function (o) {
      return toNode(API[name](o));
    };
  });

  // 掛載到全域
  global.ClayKit = API;

  // CommonJS 支援
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }

})(typeof window !== 'undefined' ? window : this);
