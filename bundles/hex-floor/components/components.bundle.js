/* ══════════════════════════════════════════════════════════════
   Hex Floor — 元件 JS（三件事：主題切換、分頁的 aria 狀態、色域面板讀出「現在拿到哪一組值」）
   🔴 不決定任何顏色：沒有 setProperty('--…')、沒有讀 matchMedia 之後改 class 換色 ——
      色域分級完全是 CSS 的事。這支只「讀」（面板文字），不「寫」顏色。
   ══════════════════════════════════════════════════════════════ */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡載入本檔：頂層不碰 document
  function gamutPanel() {
    const p3 = window.matchMedia('(color-gamut: p3)').matches;
    const sup = window.CSS && CSS.supports('color', 'oklch(0% 0 0)');
    document.querySelectorAll('[data-hf-gamut-state]').forEach(el => {
      el.textContent = p3 && sup ? '這台螢幕拿到的是 P3 升級值（oklch）' : '這台螢幕拿到的是 sRGB 地板值（hex）';
    });
    document.querySelectorAll('.hf-gamut li').forEach(li => {
      const chip = li.querySelector('.hf-gamut__chip'); const out = li.querySelector('code');
      if (chip && out) out.textContent = getComputedStyle(chip).backgroundColor;
    });
  }
  function boot() {
    // 主題鈕的字與面板跟著 <html class> 走，不跟著「誰按了鈕」走（gamut-lift 看圖第二意見抓到的同一個坑）
    const sync = () => {
      const dark = document.documentElement.classList.contains('dark');
      document.querySelectorAll('[data-hf-theme]').forEach(t => { t.textContent = dark ? '切到淺色' : '切到深色'; });
      gamutPanel();
    };
    document.querySelectorAll('[data-hf-theme]').forEach(b => b.addEventListener('click', () => {
      const h = document.documentElement; const dark = h.classList.contains('dark');
      h.classList.toggle('dark', !dark); h.classList.toggle('light', dark);
    }));
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('.hf-tabs').forEach(box => {
      const tabs = [...box.querySelectorAll('[role="tab"]')];
      const pick = t => tabs.forEach(x => {
        const on = x === t; x.setAttribute('aria-selected', String(on)); x.tabIndex = on ? 0 : -1;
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
    sync();
    window.matchMedia('(color-gamut: p3)').addEventListener?.('change', gamutPanel);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
