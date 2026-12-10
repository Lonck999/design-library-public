/* Turn Signal — 元件（字串輸出）＋橫向軌道行為
 * 🔴 沒有任何元件收 dir／rtl／flip 參數：同一個呼叫的輸出放進 dir="rtl" 或 dir="ltr" 就是彼此的鏡像，
 *    方向全由 CSS 的 :dir(rtl) 換元件 token 決定（_tsg-claims T4／T6／T8／T15）。
 *    island 的 lang 參數是語言（決定字族），不是方向；dir="ltr" 是內容本身的書寫方向。
 */
/* 橫向軌道（.ts-rail）的行為
 * 🔴 不收方向參數、不讀 dir：
 *   - 「下一個／上一個」用 scrollIntoView({ inline: 'start' })，inline 是邏輯軸，RTL 自己往左走
 *   - 起點／終點判斷用 Math.abs(scrollLeft)：Chrome／Firefox／Safari 的 RTL scrollLeft 從 0 往負走，
 *     LTR 從 0 往正走 —— 取絕對值後兩個方向同一套算式（不用 scrollLeft > 0 這種只在 LTR 成立的寫法）
 *   - 淡出端由 data-fade-start／data-fade-end 決定，CSS 再用 :dir(rtl) 的角度 token 把「起點」放到對的那一側
 */
(function () {
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var txt = function (o, k, d) { return o && typeof o === 'object' && !Array.isArray(o) && o[k] != null && typeof o[k] !== 'object' ? o[k] : d; };
  var ARROW = '<svg class="ts-arrow" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14.47 5.47a.75.75 0 0 1 1.06 0l6 6a.75.75 0 0 1 0 1.06l-6 6a.75.75 0 1 1-1.06-1.06l4.72-4.72H3a.75.75 0 0 1 0-1.5h16.19l-4.72-4.72a.75.75 0 0 1 0-1.06Z"/></svg>';
  function Card(o) { return '<a class="ts-card" href="' + esc(txt(o, 'href', '#')) + '"><div><h3 class="ts-card__title">' + esc(txt(o, 'title', '')) + '</h3><p class="ts-card__desc">' + esc(txt(o, 'text', '')) + '</p></div><span class="ts-card__cta"><span>' + esc(txt(o, 'label', '')) + '</span>' + ARROW + '</span></a>'; }
  function Chip(o) { return '<a class="ts-chip" href="' + esc(txt(o, 'href', '#')) + '"><span>' + esc(txt(o, 'label', txt(o, 'text', ''))) + '</span>' + ARROW + '</a>'; }
  function Chevron(o) { return '<div class="ts-split"><div class="ts-chevron"><h2 class="ts-chevron__title">' + esc(txt(o, 'title', '')) + '</h2><p class="ts-chevron__sub">' + esc(txt(o, 'text', '')) + '</p></div><div class="ts-split__art" aria-hidden="true"></div></div>'; }
  function Promo(o) { return '<div class="ts-promo"><div class="ts-promo__copy"><h2 class="ts-promo__title">' + esc(txt(o, 'title', '')) + '</h2><p class="ts-promo__text">' + esc(txt(o, 'text', '')) + '</p></div><a class="ts-btn ts-btn--primary" href="' + esc(txt(o, 'href', '#')) + '">' + esc(txt(o, 'label', '')) + '</a></div>'; }
  function Island(o) { return '<figure class="ts-quote" dir="ltr" lang="' + esc(txt(o, 'lang', 'en')) + '"><blockquote class="ts-quote__text">' + esc(txt(o, 'text', '')) + '</blockquote><figcaption class="ts-quote__src">' + esc(txt(o, 'meta', '')) + '</figcaption><a class="ts-quote__link" href="' + esc(txt(o, 'href', '#')) + '"><span>' + esc(txt(o, 'label', '')) + '</span>' + ARROW + '</a></figure>'; }
  function wire(root) {
    root.querySelectorAll('.ts-rail').forEach(function (rail) {
      var track = rail.querySelector('.ts-rail__track');
      var prev = rail.querySelector('.ts-rail__btn--prev');
      var next = rail.querySelector('.ts-rail__btn--next');
      if (!track) return;
      var items = Array.prototype.slice.call(track.children);
      function pos() { return Math.abs(track.scrollLeft); }
      function max() { return track.scrollWidth - track.clientWidth; }
      function sync() {
        var p = pos(), m = max();
        track.toggleAttribute('data-fade-start', p > 1);
        track.toggleAttribute('data-fade-end', p < m - 1);
        if (prev) prev.disabled = p <= 1;
        if (next) next.disabled = p >= m - 1;
      }
      function current() {
        // DOM 順序就是邏輯順序：第一個「整個在軌道裡」的項目就是目前那張 —— 不比 left／right，不讀 direction
        var tr = track.getBoundingClientRect();
        for (var i = 0; i < items.length; i++) {
          var r = items[i].getBoundingClientRect();
          if (r.left >= tr.left - 1 && r.right <= tr.right + 1) return i;
        }
        return 0;
      }
      function go(step) {
        var i = Math.max(0, Math.min(items.length - 1, current() + step));
        items[i].scrollIntoView({ inline: 'start', block: 'nearest', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
      if (prev) prev.addEventListener('click', function () { go(-1); });
      if (next) next.addEventListener('click', function () { go(1); });
      track.addEventListener('scroll', sync, { passive: true });
      addEventListener('resize', sync);
      sync();
    });
  }
  window.TurnSignal = { components: ['Card', 'Chip', 'Chevron', 'Promo', 'Island'], Card: Card, Chip: Chip, Chevron: Chevron, Promo: Promo, Island: Island, wire: wire };
})();
