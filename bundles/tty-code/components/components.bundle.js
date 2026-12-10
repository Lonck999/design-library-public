/**
 * TTY Code — 元件 Bundle
 * 
 * 零相依的 vanilla JS 元件庫。
 * 所有元件回傳 HTML 字串，可直接 innerHTML。
 * 
 * 命名空間：TTYCode
 * 
 * @example
 * document.body.innerHTML = TTYCode.Terminal({
 *   lines: [
 *     { type: 'comment', text: 'Welcome to the terminal' },
 *     { type: 'command', text: 'ssh server.example.com' }
 *   ]
 * });
 */
(function (global) {
  'use strict';

  // ==========================================
  // 工具函式
  // ==========================================

  /**
   * HTML 跳脫
   */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * 字串轉 DOM 節點
   */
  function toNode(html) {
    var tpl = document.createElement('template');
    tpl.innerHTML = html.trim();
    return tpl.content.firstChild;
  }

  /**
   * 合併 class
   */
  function cls() {
    var result = [];
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i]) result.push(arguments[i]);
    }
    return result.join(' ');
  }

  // ==========================================
  // Line — 帶行號的文字行
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {number} o.number - 行號
   * @param {string} o.text - 內容
   * @param {string} [o.type] - 類型：comment | command | output
   * @param {boolean} [o.current] - 是否為當前行
   * @returns {string} HTML
   */
  function Line(o) {
    var num = o.number != null ? o.number : '';
    var text = esc(o.text || '');
    var type = o.type || '';
    var current = o.current ? ' tc-line--current' : '';
    
    var contentClass = '';
    if (type === 'comment') contentClass = ' tc-comment';
    if (type === 'command') contentClass = ' tc-command';
    
    return [
      '<div class="tc-line' + current + '" data-comp="line">',
        '<span class="tc-line-number" data-comp="line-number">' + num + '</span>',
        '<span class="tc-line-content' + contentClass + '" data-comp="line-content">' + text + '</span>',
      '</div>'
    ].join('');
  }

  // ==========================================
  // Input — 輸入框（帶游標）
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} [o.placeholder] - 佔位文字
   * @param {string} [o.value] - 初始值
   * @param {string} [o.name] - input name
   * @param {string} [o.type] - input type，預設 text
   * @param {boolean} [o.showCursor] - 是否顯示游標動畫
   * @returns {string} HTML
   */
  function Input(o) {
    var placeholder = o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '';
    var value = o.value ? ' value="' + esc(o.value) + '"' : '';
    var name = o.name ? ' name="' + esc(o.name) + '"' : '';
    var type = o.type || 'text';
    var cursor = o.showCursor ? '<span class="tc-cursor"></span>' : '';
    
    return [
      '<div class="tc-input" data-comp="input">',
        '<input type="' + type + '"' + name + value + placeholder + '>',
        cursor,
      '</div>'
    ].join('');
  }

  // ==========================================
  // Output — 輸出區塊
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} o.text - 輸出內容
   * @param {boolean} [o.highlight] - 是否啟用語法高亮（需要額外處理）
   * @returns {string} HTML
   */
  function Output(o) {
    var text = esc(o.text || '');
    
    return '<pre class="tc-output" data-comp="output">' + text + '</pre>';
  }

  // ==========================================
  // Nav — 導覽列
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} [o.brand] - 品牌名稱
   * @param {string} [o.brandHref] - 品牌連結
   * @param {Array<{text: string, href: string, active?: boolean}>} o.links - 連結列表
   * @returns {string} HTML
   */
  function Nav(o) {
    var brand = '';
    if (o.brand) {
      var brandHref = o.brandHref || '/';
      brand = '<a class="tc-nav-brand" data-comp="nav-brand" href="' + esc(brandHref) + '">' + esc(o.brand) + '</a>';
      /* aria-hidden：分隔符是視覺裝飾，螢幕閱讀器不該念「豎線」。
         ⚠ 它同時是「這個節點有資格用 border 級低對比色」的前提 ——
           components.css 的 .tc-nav-sep 用 --color-border（1.27/1.46），
           唯有標了 aria-hidden 才成立。兩者是一組，不可只改一邊。 */
      brand += '<span class="tc-nav-sep" data-comp="nav-sep" aria-hidden="true">|</span>';
    }
    
    var links = (o.links || []).map(function (link) {
      var activeClass = link.active ? ' tc-nav-link--active is-active' : '';
      return '<a class="tc-nav-link' + activeClass + '" data-comp="nav-link" href="' + esc(link.href || '#') + '">' + esc(link.text) + '</a>';
    }).join('');
    
    return [
      '<nav class="tc-nav" data-comp="nav">',
        brand,
        links,
      '</nav>'
    ].join('');
  }

  // ==========================================
  // Link — 連結
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} o.text - 連結文字
   * @param {string} o.href - 連結目標
   * @param {boolean} [o.external] - 是否為外部連結
   * @returns {string} HTML
   */
  function Link(o) {
    var external = o.external ? ' target="_blank" rel="noopener noreferrer"' : '';
    return '<a class="tc-link" data-comp="link" href="' + esc(o.href || '#') + '"' + external + '>' + esc(o.text) + '</a>';
  }

  // ==========================================
  // Status — 狀態指示
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} o.text - 狀態文字
   * @param {string} [o.type] - 類型：success | error | warning
   * @returns {string} HTML
   */
  function Status(o) {
    var type = o.type ? ' tc-status--' + o.type : '';
    return [
      '<span class="tc-status' + type + '" data-comp="status">',
        '<span class="tc-status-dot"></span>',
        '<span>' + esc(o.text) + '</span>',
      '</span>'
    ].join('');
  }

  // ==========================================
  // Prompt — 命令提示符
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {boolean} [o.root] - 是否為 root（顯示 # 而非 $）
   * @param {string} [o.path] - 路徑（可選）
   * @returns {string} HTML
   */
  function Prompt(o) {
    var rootClass = o.root ? ' tc-prompt--root' : '';
    var path = o.path ? '<span class="tc-prompt-path">' + esc(o.path) + '</span> ' : '';
    return '<span class="tc-prompt' + rootClass + '" data-comp="prompt">' + path + '</span>';
  }

  // ==========================================
  // Terminal — 完整終端機介面
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {Array<{type: string, text: string}>} o.lines - 行內容
   * @param {boolean} [o.showCursor] - 是否在最後顯示游標
   * @param {number} [o.startLine] - 起始行號，預設 1
   * @returns {string} HTML
   */
  function Terminal(o) {
    var lines = o.lines || [];
    var start = o.startLine != null ? o.startLine : 1;
    var showCursor = o.showCursor !== false;
    
    var content = lines.map(function (line, i) {
      return Line({
        number: start + i,
        text: line.text,
        type: line.type,
        current: showCursor && i === lines.length - 1
      });
    }).join('');
    
    // 最後一行加游標
    if (showCursor) {
      content += Line({
        number: start + lines.length,
        text: '',
        current: true
      });
      // 用 JS 在最後一行插入游標（這裡簡化處理，直接在 HTML 裡做）
      content = content.replace(
        /(<div class="tc-line tc-line--current"[^>]*>.*?<span class="tc-line-content[^"]*" data-comp="line-content">)(<\/span>)/,
        '$1<span class="tc-cursor"></span>$2'
      );
    }
    
    return [
      '<div class="tc-terminal" data-comp="terminal">',
        '<div class="tc-container">',
          content,
        '</div>',
      '</div>'
    ].join('');
  }

  // ==========================================
  // Code — 行內程式碼
  // ==========================================
  
  /**
   * @param {Object} o
   * @param {string} o.text - 程式碼內容
   * @returns {string} HTML
   */
  function Code(o) {
    return '<code class="tc-code" data-comp="code">' + esc(o.text || '') + '</code>';
  }

  // ==========================================
  // 主題切換
  // ==========================================
  
  var theme = {
    /**
     * 取得當前主題
     * @returns {string|null} 'light' | 'dark' | null
     */
    get: function () {
      return document.documentElement.getAttribute('data-theme');
    },
    
    /**
     * 設定主題
     * @param {string} value - 'light' | 'dark'
     */
    set: function (value) {
      document.documentElement.setAttribute('data-theme', value);
      try {
        localStorage.setItem('ttycode-theme', value);
      } catch (e) {}
      return value;
    },
    
    /**
     * 切換主題
     * @returns {string} 新的主題
     */
    toggle: function () {
      var current = this.get();
      var next = current === 'dark' ? 'light' : 'dark';
      return this.set(next);
    },
    
    /**
     * 從 localStorage 還原主題
     * @returns {string|null}
     */
    restore: function () {
      var saved = null;
      try {
        saved = localStorage.getItem('ttycode-theme');
      } catch (e) {}
      if (saved === 'light' || saved === 'dark') {
        return this.set(saved);
      }
      return null;
    }
  };

  // ==========================================
  // 匯出
  // ==========================================

  var API = {
    version: '1.0.0',
    
    // 元件
    Line: Line,
    Input: Input,
    Output: Output,
    Nav: Nav,
    Link: Link,
    Status: Status,
    Prompt: Prompt,
    Terminal: Terminal,
    Code: Code,
    
    // 工具
    esc: esc,
    theme: theme,
    
    // 建立 DOM 節點版本
    create: {}
  };

  // 為每個元件建立 DOM 版本
  ['Line', 'Input', 'Output', 'Nav', 'Link', 'Status', 'Prompt', 'Terminal', 'Code'].forEach(function (name) {
    API.create[name] = function (o) {
      return toNode(API[name](o));
    };
  });

  // 掛載到全域
  global.TTYCode = API;
  
  // CommonJS 支援
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = API;
  }

})(typeof window !== 'undefined' ? window : this);
