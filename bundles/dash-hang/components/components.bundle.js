/* Dash Hang — components.bundle.js
 * 只做一件事：「對齊參考線」開關 —— 按鈕切換 <body data-guide="on|off">、更新 aria-pressed。
 * 🔴 不碰任何清單記號：記號寬度、左邊距、記號字都在 tokens/marker.css，JS 不讀不寫（主張 A3）。
 */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡執行本檔
  for (const btn of document.querySelectorAll('[data-guide-toggle]')) {
    btn.addEventListener('click', () => {
      const on = document.body.dataset.guide !== 'on';
      document.body.dataset.guide = on ? 'on' : 'off';
      btn.setAttribute('aria-pressed', String(on));
    });
  }
})();
