/* ══════════════════════════════════════════════════════════════
   Subject Hold — 元件 JS（只有層疊輪播的「哪一張展開」）
   🔴 不讀、不算、不寫取景：沒有 naturalWidth／getBoundingClientRect／objectPosition／--focal／--ratio（主張 F9 掃原始碼）。
   框比例由 CSS 的容器寬 × 區塊高決定，焦點由 markup 上的 --focal 決定 —— JS 換的只有 aria-current。
   原站 layered-slideshow 的 grid-template-columns 讀 var(--active-tab)，點 tab 後由元件改寫
   （_rf-orig 量到 1328px 56px 56px → 56px 1328px 56px）；本份改 flex，
   作用中那張 flex: 1 1 0、其他固定 56px，所以 JS 不必知道有幾張、也不寫任何尺寸。
   ══════════════════════════════════════════════════════════════ */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡載入本檔：頂層不碰 document
  function activate(root, panel) {
    for (const p of root.querySelectorAll('.sh-layered__panel')) {
      const on = p === panel;
      p.setAttribute('aria-current', on ? 'true' : 'false');
      const content = p.querySelector('.sh-layered__content');
      if (content) content.inert = !on;
    }
  }
  function init(root) {
    if (root.dataset.shReady) return;
    root.dataset.shReady = '1';
    const panels = [...root.querySelectorAll('.sh-layered__panel')];
    const current = panels.find(p => p.getAttribute('aria-current') === 'true') || panels[0];
    if (current) activate(root, current);
    root.addEventListener('click', e => {
      const tab = e.target.closest('.sh-layered__tab');
      if (!tab || !root.contains(tab)) return;
      activate(root, tab.closest('.sh-layered__panel'));
    });
  }
  const boot = () => document.querySelectorAll('.sh-layered').forEach(init);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
  window.SubjectHold = { boot };
})();
