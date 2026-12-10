/* Amend Line — 檢視切換與目錄收合
 * 🔴 只寫屬性：修訂區塊的 data-amend-view、目錄的 data-collapsed、按鈕的 aria-expanded／文字。
 *    不碰 del／ins（不設 hidden、不改 style、不加 class）—— 記號怎麼顯示全由 tokens/amend.css 依屬性決定。
 * 原站 diff.js：modify 型把 del／ins 逐一設 hidden；append 型設整個區塊或 ins 的 hidden。
 */
(function () {
  function init(root) {
    root.querySelectorAll('.al-amend').forEach(function (amend) {
      var views = amend.querySelector('.al-views');
      if (!views) return;
      views.addEventListener('change', function (e) {
        if (e.target && e.target.name && e.target.checked) amend.setAttribute('data-amend-view', e.target.value);
      });
    });
    var btn = root.querySelector('.al-toc-toggle');
    var toc = root.querySelector('.al-toc');
    if (btn && toc) {
      btn.addEventListener('click', function () {
        var collapsed = toc.toggleAttribute('data-collapsed');
        btn.setAttribute('aria-expanded', String(!collapsed));
        btn.textContent = collapsed ? '→ Pop Out Sidebar' : '← Collapse Sidebar';
      });
    }
  }
  if (typeof document === 'undefined') return;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(document); });
  else init(document);
})();
