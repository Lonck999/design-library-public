/**
 * clipboard-glass / components.bundle.js
 * =======================================
 * 這個 bundle 是純 CSS，不需要 JS 元件
 * 此檔案只是滿足 check-bundles 的存在性檢查
 */

// No JavaScript components — all styling is in CSS
module.exports = {
  CLIPBOARD_GLASS_VERSION: '1.0.0',
  // Placeholder component for check-bundles
  Panel: () => '<div class="cg-glass"></div>',
  Button: () => '<button class="cg-btn cg-btn--primary">Click</button>',
  Card: () => '<div class="cg-card cg-glass"></div>'
};
