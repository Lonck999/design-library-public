/**
 * Typing Mono — Component Bundle
 * 
 * 純 JS 元件，無相依。用於快速原型或 HTML 頁面。
 */

const TypingMono = {
  /* ───────────────────────────────────────────────────────────────
     Theme Management
     ─────────────────────────────────────────────────────────────── */
  theme: {
    current: 'dark',
    
    set(mode) {
      this.current = mode;
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem('tm-theme', mode); } catch {}
    },
    
    toggle() {
      // Monkeytype 是純深色站，這裡只是備用
      this.set(this.current === 'dark' ? 'light' : 'dark');
    },
    
    restore() {
      try {
        const saved = localStorage.getItem('tm-theme');
        if (saved) this.set(saved);
      } catch {}
    }
  },

  /* ───────────────────────────────────────────────────────────────
     Button
     ─────────────────────────────────────────────────────────────── */
  Button({ text, icon, active = false, onClick }) {
    const activeClass = active ? 'tm-btn--active' : '';
    const iconHtml = icon ? `<span class="tm-btn-icon">${icon}</span>` : '';
    return `
      <button class="tm-btn ${activeClass}" data-comp="button" onclick="${onClick || ''}">
        ${iconHtml}
        <span>${text}</span>
      </button>
    `.trim();
  },

  /* ───────────────────────────────────────────────────────────────
     Tag
     ─────────────────────────────────────────────────────────────── */
  Tag({ text, active = false }) {
    const activeClass = active ? 'tm-tag--active' : '';
    return `<span class="tm-tag ${activeClass}">${text}</span>`;
  },

  /* ───────────────────────────────────────────────────────────────
     Panel
     ─────────────────────────────────────────────────────────────── */
  Panel({ children, className = '' }) {
    return `
      <div class="tm-panel ${className}" data-comp="panel">
        ${children}
      </div>
    `.trim();
  },

  /* ───────────────────────────────────────────────────────────────
     Input
     ─────────────────────────────────────────────────────────────── */
  Input({ placeholder = '', type = 'text', id = '' }) {
    return `
      <input 
        type="${type}" 
        class="tm-input" 
        data-comp="input"
        placeholder="${placeholder}"
        ${id ? `id="${id}"` : ''}
      >
    `.trim();
  },

  /* ───────────────────────────────────────────────────────────────
     Typing Area — 核心元件
     ─────────────────────────────────────────────────────────────── */
  TypingArea({ text, typed = 0, errors = [] }) {
    const chars = text.split('');
    const html = chars.map((char, i) => {
      let cls = '';
      if (i < typed) {
        cls = errors.includes(i) ? 'error' : 'typed';
      }
      return `<span class="${cls}">${char}</span>`;
    }).join('');
    
    return `
      <div class="tm-typing-area" data-comp="typing-area">
        ${html}
        <span class="tm-caret"></span>
      </div>
    `.trim();
  },

  /* ───────────────────────────────────────────────────────────────
     Caret — 閃爍游標
     ─────────────────────────────────────────────────────────────── */
  Caret({ style = 'smooth' }) {
    const cls = style === 'hard' ? 'tm-caret tm-caret--hard' : 'tm-caret';
    return `<span class="${cls}"></span>`;
  },

  /* ───────────────────────────────────────────────────────────────
     Loader
     ─────────────────────────────────────────────────────────────── */
  Loader() {
    return `<div class="tm-loader"></div>`;
  },

  /* ───────────────────────────────────────────────────────────────
     Mode Selector — 模式選擇器（time/words/quote/zen）
     ─────────────────────────────────────────────────────────────── */
  ModeSelector({ modes, active }) {
    const buttons = modes.map(m => 
      this.Button({ text: m.label, icon: m.icon, active: m.id === active })
    ).join('');
    
    return `
      <div class="tm-mode-selector" data-comp="mode-selector">
        ${buttons}
      </div>
    `.trim();
  },

  /* ───────────────────────────────────────────────────────────────
     Stats Row — 統計列
     ─────────────────────────────────────────────────────────────── */
  Stats({ wpm, accuracy, time }) {
    return `
      <div class="tm-stats" data-comp="stats">
        ${wpm !== undefined ? `<div class="tm-stat"><span class="tm-stat-value tm-text-accent">${wpm}</span><span class="tm-stat-label tm-text-dim">wpm</span></div>` : ''}
        ${accuracy !== undefined ? `<div class="tm-stat"><span class="tm-stat-value tm-text-accent">${accuracy}%</span><span class="tm-stat-label tm-text-dim">acc</span></div>` : ''}
        ${time !== undefined ? `<div class="tm-stat"><span class="tm-stat-value tm-text-accent">${time}s</span><span class="tm-stat-label tm-text-dim">time</span></div>` : ''}
      </div>
    `.trim();
  }
};

// UMD export
if (typeof module !== 'undefined' && module.exports) {
  module.exports = TypingMono;
} else if (typeof window !== 'undefined') {
  window.TypingMono = TypingMono;
}
