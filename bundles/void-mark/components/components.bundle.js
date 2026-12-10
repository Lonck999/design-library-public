/* Void Mark — components.bundle.js
 * 只做一件事：規格 pill 改變時，更新「這個組合能不能買」的文字狀態。
 *   - legend 裡的 <output>（選了什麼）
 *   - 送出鈕：可買 ⇒ 「Add to cart」可按；售完 ⇒ 「Sold out」disabled（原站同一顆鈕換字）
 *   - 「Sold out」徽章顯示／隱藏、role=status 念一句
 * 🔴 不碰任何刪除線：作廢是資料（label 上的 .vm-void--unavailable class，伺服端給），不是 JS 狀態。
 *    原站同：pill 的 .disabled 是 Liquid 依 value.available 輸出的 class。
 */
(() => {
  if (typeof document === 'undefined') return;   // check-bundles 在 node 裡執行本檔
  for (const form of document.querySelectorAll('[data-variant-form]')) {
    const submit = form.querySelector('[data-submit]');
    const badge = form.querySelector('[data-soldout-badge]');
    const status = form.querySelector('[data-status]');
    const update = (announce) => {
      const picked = [...form.querySelectorAll('.vm-pill-input:checked')];
      for (const p of picked) {
        const out = p.closest('fieldset')?.querySelector('[data-picked]');
        if (out) out.textContent = p.value;
      }
      const available = picked.every(p => p.dataset.available === 'true');
      submit.disabled = !available;
      submit.textContent = available ? 'Add to cart' : 'Sold out';
      submit.classList.toggle('vm-button--secondary', !available);
      if (badge) badge.hidden = available;
      if (announce && status) status.textContent = picked.map(p => p.value).join(' / ') + (available ? ' — available' : ' — sold out');
    };
    form.addEventListener('change', () => update(true));
    update(false);
  }
})();
