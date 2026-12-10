/* Pixel Glove — components.bundle.js
 * 只做一件事：「畫的游標」開關 —— 使用者可以關掉整組像素游標、改回系統游標（OS 的放大／反白游標設定才會生效）。
 *   寫 <html data-cursor="system">（關）／拿掉（開），記在 localStorage['pg-cursor']，按鈕 aria-pressed 同步。
 * 🔴 JS 不寫任何 cursor 值、不讀游標 token：關掉的效果全在 tokens/cursor.css 的 :root[data-cursor="system"]（主張 A3）。
 */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡執行本檔
  const KEY = 'pg-cursor';
  const root = document.documentElement;
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  const write = v => { try { v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch {} };
  const apply = mode => {
    if (mode === 'system') root.dataset.cursor = 'system'; else delete root.dataset.cursor;
    for (const b of document.querySelectorAll('[data-cursor-toggle]')) b.setAttribute('aria-pressed', String(mode !== 'system'));
  };
  apply(read());
  for (const btn of document.querySelectorAll('[data-cursor-toggle]')) {
    btn.addEventListener('click', () => {
      const next = root.dataset.cursor === 'system' ? null : 'system';
      write(next); apply(next);
    });
  }
})();
