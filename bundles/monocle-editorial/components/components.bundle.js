/**
 * Monocle Editorial — Components Bundle
 * UMD 格式，零相依，ES5 語法
 */
(function (global) {
  'use strict';

  var VERSION = '1.0.0';

  // HTML 跳脫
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
    var div = document.createElement('div');
    div.innerHTML = html.trim();
    return div.firstChild;
  }

  // ========================================
  // Button
  // ========================================
  function Button(opt) {
    var o = opt || {};
    var text = esc(o.text || 'Button');
    var variant = o.variant || 'primary';
    var href = o.href;
    var cls = 'me-btn me-btn--' + variant;
    
    if (href) {
      return '<a href="' + esc(href) + '" class="' + cls + '">' + text + '</a>';
    }
    return '<button type="button" class="' + cls + '">' + text + '</button>';
  }

  // ========================================
  // Label
  // ========================================
  function Label(opt) {
    var o = opt || {};
    var text = esc(o.text || 'LABEL');
    return '<span class="me-label">' + text + '</span>';
  }

  // ========================================
  // Tag
  // ========================================
  function Tag(opt) {
    var o = opt || {};
    var text = esc(o.text || 'TAG');
    return '<span class="me-tag">' + text + '</span>';
  }

  // ========================================
  // Avatar
  // ========================================
  function Avatar(opt) {
    var o = opt || {};
    var src = o.src || '';
    var alt = esc(o.alt || '');
    var size = o.size || 'md';
    var cls = 'me-avatar';
    if (size !== 'md') cls += ' me-avatar--' + size;
    
    if (src) {
      return '<div class="' + cls + '"><img src="' + esc(src) + '" alt="' + alt + '"></div>';
    }
    return '<div class="' + cls + '"></div>';
  }

  // ========================================
  // Byline
  // ========================================
  function Byline(opt) {
    var o = opt || {};
    var parts = [];
    
    parts.push('<div class="me-byline">');
    if (o.avatar) {
      parts.push(Avatar({ src: o.avatar, alt: o.name, size: 'sm' }));
    }
    parts.push('<div class="me-byline__text">');
    if (o.name) {
      parts.push('<span class="me-byline__name">' + esc(o.name) + '</span>');
    }
    if (o.meta) {
      parts.push('<span class="me-byline__meta">' + esc(o.meta) + '</span>');
    }
    parts.push('</div>');
    parts.push('</div>');
    
    return parts.join('');
  }

  // ========================================
  // Card
  // ========================================
  function Card(opt) {
    var o = opt || {};
    var parts = [];
    var tag = o.href ? 'a' : 'article';
    
    parts.push('<' + tag + ' class="me-card"');
    if (o.href) parts.push(' href="' + esc(o.href) + '"');
    parts.push('>');
    
    // Image
    if (o.image) {
      parts.push('<div class="me-card__image">');
      parts.push('<img src="' + esc(o.image) + '" alt="' + esc(o.title || '') + '">');
      parts.push('</div>');
    }
    
    parts.push('<div class="me-card__body">');
    
    // Label
    if (o.label) {
      parts.push('<div class="me-card__label">' + Label({ text: o.label }) + '</div>');
    }
    
    // Title
    if (o.title) {
      parts.push('<h3 class="me-card__title">' + esc(o.title) + '</h3>');
    }
    
    // Excerpt
    if (o.excerpt) {
      parts.push('<p class="me-card__excerpt">' + esc(o.excerpt) + '</p>');
    }
    
    // Meta
    if (o.meta) {
      parts.push('<div class="me-card__meta">' + esc(o.meta) + '</div>');
    }
    
    parts.push('</div>');
    parts.push('</' + tag + '>');
    
    return parts.join('');
  }

  // ========================================
  // Theme API
  // ========================================
  var theme = {
    set: function (mode) {
      if (mode === 'light' || mode === 'dark') {
        document.documentElement.setAttribute('data-theme', mode);
        try { localStorage.setItem('me-theme', mode); } catch (e) {}
      } else {
        document.documentElement.removeAttribute('data-theme');
        try { localStorage.removeItem('me-theme'); } catch (e) {}
      }
      return mode;
    },
    
    get: function () {
      return document.documentElement.getAttribute('data-theme');
    },
    
    toggle: function () {
      var current = this.get();
      if (current === 'dark') return this.set('light');
      if (current === 'light') return this.set('dark');
      // 沒有設定時，看系統偏好
      var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
      return this.set(prefersDark ? 'light' : 'dark');
    },
    
    restore: function () {
      var saved = null;
      try { saved = localStorage.getItem('me-theme'); } catch (e) {}
      if (saved === 'light' || saved === 'dark') {
        return this.set(saved);
      }
      // 沒存過就不設定，讓 @media (prefers-color-scheme) 接管
      return null;
    }
  };

  // ========================================
  // Public API
  // ========================================
  var API = {
    version: VERSION,
    Button: Button,
    Label: Label,
    Tag: Tag,
    Avatar: Avatar,
    Byline: Byline,
    Card: Card,
    theme: theme,
    create: {}
  };

  // DOM 版本
  ['Button', 'Label', 'Tag', 'Avatar', 'Byline', 'Card'].forEach(function (name) {
    API.create[name] = function (opt) {
      return toNode(API[name](opt));
    };
  });

  // 掛載到全域
  global.MonocleEditorial = API;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }

})(typeof window !== 'undefined' ? window : this);
