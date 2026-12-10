/* Ebb Numeral — components.bundle.js
 * 只做一件事：「淡出」開關 —— 在文章清單的 data-markers 裡加／拿掉 "fade" 這個字、更新 aria-pressed 與按鈕字。
 * 拿掉 fade ＝ 看「不支援 sibling-index() 的瀏覽器」會看到的樣子（整串用靜態 --en-marker-ink）。
 * 🔴 不碰記號色、不算位置：顏色與位置都在 tokens/marker.css，JS 不讀不寫 style（主張 A3）。
 */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡執行本檔
  for (const btn of document.querySelectorAll('[data-fade-toggle]')) {
    const list = document.getElementById('posts');
    if (!list) continue;
    btn.addEventListener('click', () => {
      const words = new Set((list.dataset.markers || '').split(/\s+/).filter(Boolean));
      const on = !words.has('fade');
      if (on) words.add('fade'); else words.delete('fade');
      list.dataset.markers = [...words].join(' ');
      btn.setAttribute('aria-pressed', String(on));
      btn.textContent = on ? 'Fade on' : 'Fade off';
    });
  }
})();
