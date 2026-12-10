/* Sweep Rim — 換表面示範（只寫 data-surface 與 aria-checked；不碰環、不碰顏料） */
(function () {
  if (typeof document === 'undefined') return;
  function init() {
    var toggles = document.querySelectorAll('[data-sw-swap]');
    for (var i = 0; i < toggles.length; i++) {
      (function (btn) {
        var target = document.getElementById(btn.getAttribute('data-sw-swap'));
        if (!target) return;
        btn.addEventListener('click', function () {
          var light = target.getAttribute('data-surface') !== 'light';
          target.setAttribute('data-surface', light ? 'light' : 'dark');
          btn.setAttribute('aria-checked', light ? 'true' : 'false');
        });
      })(toggles[i]);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
