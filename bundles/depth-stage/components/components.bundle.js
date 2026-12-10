/**
 * Depth Stage Design System — Components Bundle
 *
 * 拆解自 animista.net（擷取 2026-09-24）。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.DepthStage
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = DepthStage.Panel({ title: '動畫庫', body: '…' });
 *
 * ============================================================
 * 🔴 設計約定一：JS 不算角度、不算距離、不監聽滑鼠位置。
 *
 *   本系統的識別度是「深度只在入場那一下出現」——
 *   perspective 開在切換容器上，元素飛進來就位後回到平面。
 *   一旦 JS 開始依滑鼠插值算 rotateX/rotateY，
 *   它就變成持續傾斜的特效層，那是 spatial-stage（cssbattle）
 *   那份的語言，不是這一份的。
 *
 * 🔴 設計約定二：切換狀態用 class，不用行內 style。
 *   所有動畫都定義在 depth.css，JS 只負責加減 class，
 *   這樣 prefers-reduced-motion 的降級才會自動生效。
 *
 * 🔴 設計約定三：不收原站的 671 個 keyframes。
 *   那是 animista 的**產品目錄**（它是動畫產生器），
 *   不是它自己的設計語言。實測只有 27 個被站內規則引用，
 *   depth.css 收的是其中「切換用」的那幾個角色。
 * ============================================================
 */
(function (global) {
  'use strict';

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  var cls = function () {
    return Array.prototype.slice.call(arguments).filter(Boolean).join(' ');
  };

  /* ── 按鈕 ──
   * variant: 'primary' | 'secondary' | 'round' | 'round-lg'
   * 🔴 primary 的白字對比實測 2.96，未達 AA —— 小字情境請用
   *    strong:true（改用 --ds-accent-strong，白字 5.62 ✓AA）。 */
  function Button(o) {
    o = o || {};
    var v = o.variant || 'primary';
    var extra = v === 'secondary' ? 'ds-btn--secondary'
      : v === 'round' ? 'ds-btn--round'
      : v === 'round-lg' ? 'ds-btn--round ds-btn--round-lg' : '';
    var style = o.strong ? ' style="background: var(--ds-accent-strong)"' : '';
    return '<button type="button" class="' + cls('ds-btn', extra, o.class) + '"'
      + (o.disabled ? ' disabled' : '') + style + '>' + esc(o.label) + '</button>';
  }

  /* ── 標籤：本系統的分層主力（全大寫＋字距）── */
  function Label(o) {
    o = o || {};
    return '<span class="' + cls('ds-label', o.mute && 'ds-label--mute', o.class) + '">'
      + esc(o.text) + '</span>';
  }

  /* ── 面板 ──
   * 🔴 原站卡片樣本實測 0 個：這個系統沒有卡片，只有整片面板。
   *    tone: 'plain' | 'alt' | 'deep' */
  function Panel(o) {
    o = o || {};
    var tone = o.tone === 'alt' ? 'ds-panel--alt' : o.tone === 'deep' ? 'ds-panel--deep' : '';
    var head = o.title ? '<h2>' + esc(o.title) + '</h2>' : '';
    var body = o.body ? '<p>' + esc(o.body) + '</p>' : '';
    return '<section class="' + cls('ds-panel', tone, o.class) + '">'
      + head + body + (o.html || '') + '</section>';
  }

  /* ── 網格單元（原站 108×108 正方形分類鈕）── */
  function GridItem(o) {
    o = o || {};
    return '<li class="' + cls('ds-grid-item', o.class) + '">'
      + Label({ text: o.label }) + '</li>';
  }

  function Grid(items) {
    return '<ul class="ds-grid">'
      + (items || []).map(function (i) {
        return typeof i === 'string' ? GridItem({ label: i }) : GridItem(i);
      }).join('') + '</ul>';
  }

  /* ── 舞台切換 ──
   * 同一時間只有一片 .ds-frame 可見；切換時舊的退到深處、新的飛進來。
   * 🔴 動畫類別加完就用 animationend 移除，避免類別堆積。 */
  function showFrame(nextEl, opts) {
    opts = opts || {};
    if (!nextEl) return;
    var shell = nextEl.closest('.ds-shell') || document;
    var current = shell.querySelector('.ds-frame:not([hidden])');
    var enter = opts.depth === 'far' ? 'ds-enter-far' : 'ds-enter-near';

    var reveal = function () {
      nextEl.hidden = false;
      nextEl.classList.add(enter);
      nextEl.addEventListener('animationend', function h() {
        nextEl.classList.remove(enter);
        nextEl.removeEventListener('animationend', h);
      });
    };

    if (current && current !== nextEl) {
      current.classList.add('ds-exit-back');
      current.addEventListener('animationend', function h() {
        current.classList.remove('ds-exit-back');
        current.hidden = true;
        current.removeEventListener('animationend', h);
        reveal();
      });
      /* 降級時 animationend 不會觸發，給一條同步的退路 */
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        current.classList.remove('ds-exit-back');
        current.hidden = true;
        reveal();
      }
    } else {
      reveal();
    }
  }

  function toggleNav(shellEl, force) {
    if (!shellEl) return;
    shellEl.classList.toggle('ds-shell--nav-open',
      typeof force === 'boolean' ? force : undefined);
  }

  global.DepthStage = {
    Button: Button,
    Label: Label,
    Panel: Panel,
    Grid: Grid,
    GridItem: GridItem,
    showFrame: showFrame,
    toggleNav: toggleNav,
  };
})(typeof window !== 'undefined' ? window : this);
