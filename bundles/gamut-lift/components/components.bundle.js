/* ══════════════════════════════════════════════════════════════
   Gamut Lift — 元件 JS（三件事：主題切換、語言膠囊／分頁的 aria 狀態、色域面板讀出「現在拿到哪一組值」）
   🔴 不決定任何顏色：沒有 setProperty('--…')、沒有讀 matchMedia 之後改 class 換色 ——
      色域分級完全是 CSS 的事。這支只「讀」（面板文字），不「寫」顏色。
   ══════════════════════════════════════════════════════════════ */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡載入本檔：頂層不碰 document
  function gamutPanel() {
    const p3 = window.matchMedia('(color-gamut: p3)').matches;
    const sup = window.CSS && CSS.supports('color', 'color(display-p3 1 1 1)');
    document.querySelectorAll('[data-gl-gamut-state]').forEach(el => {
      el.textContent = p3 && sup ? '這台螢幕拿到的是 P3 升級值' : '這台螢幕拿到的是 sRGB 地板值';
    });
    document.querySelectorAll('.gl-gamut li').forEach(li => {
      const chip = li.querySelector('.gl-gamut__chip'); const out = li.querySelector('code');
      if (chip && out) out.textContent = getComputedStyle(chip).backgroundColor;
    });
  }
  function boot() {
    // 主題鈕的字與色域面板跟著 <html class> 走，不跟著「誰按了鈕」走：
    //   第一版只在 click 裡更新 ⇒ 宿主頁直接改 class（或截圖腳本 classList.toggle）時，面板還寫著上一個主題的值（看圖第二意見抓到）
    const sync = () => {
      const dark = document.documentElement.classList.contains('dark');
      // 字寫「按了會怎樣」，不用 aria-pressed（字會變的鈕再加 pressed 會唸成兩種相反的意思）
      document.querySelectorAll('[data-gl-theme-toggle]').forEach(t => { t.textContent = dark ? '切到淺色' : '切到深色'; });
      gamutPanel();
    };
    document.querySelectorAll('[data-gl-theme-toggle]').forEach(b => b.addEventListener('click', () => document.documentElement.classList.toggle('dark')));
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    document.querySelectorAll('.gl-chips').forEach(list => list.addEventListener('click', e => {
      const btn = e.target.closest('.gl-chip'); if (!btn) return;
      list.querySelectorAll('.gl-chip').forEach(c => c.setAttribute('aria-pressed', String(c === btn)));
    }));
    document.querySelectorAll('.gl-code__tabs').forEach(list => list.addEventListener('click', e => {
      const btn = e.target.closest('button'); if (!btn) return;
      list.querySelectorAll('button').forEach(c => c.setAttribute('aria-selected', String(c === btn)));
    }));
    sync();
    window.matchMedia('(color-gamut: p3)').addEventListener?.('change', gamutPanel);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
