/* ══════════════════════════════════════════════════════════════
   Rim Cut — 元件 JS（兩件事：分段切換的 aria 狀態、命令面板方向鍵移動選中列）
   🔴 不碰環：沒有 setProperty('--rc-rim-…')、沒有寫 mask —— 環的出現／消失全由 CSS（:hover、:focus-visible、[aria-selected="true"]）；這支只寫 aria-selected。
   ══════════════════════════════════════════════════════════════ */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡載入本檔：頂層不碰 document
  function boot() {
    document.querySelectorAll('.rc-seg').forEach(box => {
      const tabs = [...box.querySelectorAll('[role="tab"]')];
      const pick = t => tabs.forEach(x => {
        const on = x === t;
        x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
        const p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on;
      });
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => pick(t));
        t.addEventListener('keydown', e => {
          const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
          const n = tabs[(i + d + tabs.length) % tabs.length]; pick(n); n.focus(); e.preventDefault();
        });
      });
    });
    document.querySelectorAll('.rc-surface__list[role="listbox"]').forEach(list => {
      const opts = [...list.querySelectorAll('[role="option"]')];
      const sel = o => opts.forEach(x => {
        const on = x === o;
        x.setAttribute('aria-selected', String(on));
      });
      list.addEventListener('keydown', e => {
        const i = opts.findIndex(x => x.getAttribute('aria-selected') === 'true');
        const d = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0; if (!d) return;
        const n = opts[(i + d + opts.length) % opts.length]; sel(n); list.setAttribute('aria-activedescendant', n.id); e.preventDefault();
      });
      opts.forEach(o => o.addEventListener('mouseenter', () => sel(o)));
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
