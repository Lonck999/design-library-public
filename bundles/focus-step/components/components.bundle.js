/* ══════════════════════════════════════════════════════════════
   Focus Step — 元件 JS（只有輪播的「哪一張在前面」）
   🔴 不讀、不算、不寫取景：沒有 naturalWidth／getBoundingClientRect／objectPosition／backgroundPosition／
   style.setProperty／--fs-fx／--fs-fy／classList 裡的 fs-fx-*（主張 Q9 掃原始碼）。
   焦點是 markup 上的 class，框是 CSS 的高 —— JS 換的只有 aria-hidden／inert／aria-current。
   原站 nova-carousel 每 6 秒自動換；本份不自動播放（WCAG 2.2.2：會動超過 5 秒的內容要能暫停，原站沒有暫停鈕）。
   ══════════════════════════════════════════════════════════════ */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡載入本檔：頂層不碰 document
  function show(root, n) {
    const slides = [...root.querySelectorAll('.fs-slide')];
    const dots = [...root.querySelectorAll('.fs-dots button')];
    const i = (n + slides.length) % slides.length;
    slides.forEach((s, k) => { s.setAttribute('aria-hidden', k === i ? 'false' : 'true'); s.inert = k !== i; });
    dots.forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
    root.dataset.fsIndex = String(i);
  }
  function init(root) {
    if (root.dataset.fsReady) return;
    root.dataset.fsReady = '1';
    show(root, 0);
    root.addEventListener('click', e => {
      const cur = +root.dataset.fsIndex || 0;
      if (e.target.closest('.fs-ctl--prev')) show(root, cur - 1);
      else if (e.target.closest('.fs-ctl--next')) show(root, cur + 1);
      else { const d = e.target.closest('.fs-dots button'); if (d) show(root, [...root.querySelectorAll('.fs-dots button')].indexOf(d)); }
    });
  }
  const boot = () => document.querySelectorAll('.fs-carousel').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.FocusStep = { boot, show };
})();
