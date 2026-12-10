/**
 * Transit Sequence Design System — Components Bundle
 *
 * 換頁不是兩張畫面互換，是同一批東西換了位置。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.TransitSequence
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = TransitSequence.Cell({
 *     title: '關於這個站',
 *     meta: '2026-09-25',
 *     body: '一段說明文字'
 *   });
 *
 * ============================================================
 * 🔴 設計約定一：JS 不算任何位移、不算任何時間。
 *
 *   這份系統的全部識別度在於「位移是瀏覽器推導出來的」——
 *   我們只宣告哪些元素在兩個頁面之間是同一個東西，
 *   剩下的交給 View Transition API。
 *   JS 一旦開始用 getBoundingClientRect 量位置、
 *   用 requestAnimationFrame 插值，這份 bundle 就變成
 *   又一個 FLIP 動畫函式庫，而那正是這個 API 要取代的東西。
 *
 *   → 元件只負責掛上正確的 name / class，位移交給瀏覽器。
 *
 * 🔴 設計約定二：`view-transition-name` 在同一頁必須唯一。
 *
 *   撞名的話**整個轉場會被放棄**，而且不報錯 ——
 *   畫面只是變回一般換頁，你不會知道為什麼。
 *   所以 named() 會在 DEV 模式下主動檢查重複並 console.warn。
 *   ⚠ 這是這個 API 最容易踩且最難察覺的坑。
 *
 * 🔴 設計約定三：不支援時要「照常做事」，不是「不做事」。
 *
 *   swap() 在沒有 startViewTransition 的瀏覽器上
 *   **直接執行 DOM 變更**。降級是無動畫，不是無功能。
 *   ⚠ 同理，不要為了「一致性」在支援的瀏覽器上也關掉轉場。
 *
 * 🔴 設計約定四：不產出顏色／字級／陰影的行內樣式。
 *
 *   所有視覺值都在 tokens/。元件只吐結構與 class。
 */
(function (global) {
  'use strict';

  /* ---------- 小工具 ---------- */
  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var cls = function () {
    return Array.prototype.filter.call(arguments, Boolean).join(' ');
  };
  var attr = function (name, value) {
    return value ? ' ' + name + '="' + esc(value) + '"' : '';
  };

  /* ============================================================
   * 能力偵測
   * 🔴 兩層要分開問 —— 它們的支援度不一樣（見 transitions.css 的
   *   MDN 引述：同文件是 Baseline 2025，跨文件仍是 Limited）。
   * ============================================================ */
  var supports = {
    sameDocument: typeof document !== 'undefined'
      && typeof document.startViewTransition === 'function',
    crossDocument: typeof CSSRule !== 'undefined'
      && 'startViewTransition' in (global.document || {})
      && CSS.supports('view-transition-name', 'none')
      // @view-transition at-rule 的存在無法用 CSS.supports 問，
      // 只能問 CSSViewTransitionRule 這個介面在不在。
      && typeof global.CSSViewTransitionRule !== 'undefined',
    reducedMotion: typeof matchMedia === 'function'
      && matchMedia('(prefers-reduced-motion: reduce)').matches,
  };

  /* ============================================================
   * swap(updateFn, options)
   * ------------------------------------------------------------
   * 同文件轉場的唯一入口。
   *
   *   TransitSequence.swap(function () {
   *     list.innerHTML = renderNewItems();
   *   });
   *
   * 回傳一個 Promise，在轉場結束後 resolve。
   * 🔴 不支援 / 使用者要求減少動態時，直接跑 updateFn 並 resolve ——
   *   呼叫端不需要寫兩套程式碼。
   *
   * ⚠ updateFn 裡面**只能改 DOM，不要做網路請求** ——
   *   舊畫面的快照在這段期間是凍結的，等越久畫面卡越久。
   *   要抓資料的話先抓完再呼叫 swap。
   * ============================================================ */
  function swap(updateFn, options) {
    options = options || {};
    var fn = typeof updateFn === 'function' ? updateFn : function () {};

    if (!supports.sameDocument || supports.reducedMotion || options.skip) {
      var r = fn();
      return Promise.resolve(r);
    }
    var transition = document.startViewTransition(fn);
    return transition.finished;
  }

  /* ============================================================
   * named(el, name)
   * ------------------------------------------------------------
   * 給元素一個跨頁身分。
   * 🔴 會檢查同一頁是否已有同名元素 —— 撞名會讓整個轉場靜默放棄。
   * ============================================================ */
  var _namesInUse = new Map();

  function named(el, name) {
    if (!el || !name) return el;
    var prev = _namesInUse.get(name);
    if (prev && prev !== el && prev.isConnected) {
      console.warn(
        '[TransitSequence] view-transition-name 撞名：「' + name + '」' +
        '已經用在另一個元素上。整個轉場會被靜默放棄 —— 請改成唯一的名字。',
        { existing: prev, incoming: el }
      );
    }
    _namesInUse.set(name, el);
    el.style.viewTransitionName = name;
    return el;
  }

  /* 清掉身分（元素要移除前呼叫，否則名字會一直佔著） */
  function unname(el) {
    if (!el) return el;
    var n = el.style.viewTransitionName;
    if (n && _namesInUse.get(n) === el) _namesInUse.delete(n);
    el.style.viewTransitionName = '';
    return el;
  }

  /* ============================================================
   * 元件
   * ============================================================ */

  /** 卡片。grid 裡的每一格。 */
  function Cell(o) {
    o = o || {};
    var inner = '';
    if (o.meta) inner += '<p class="ts-meta">' + esc(o.meta) + '</p>';
    if (o.title) {
      inner += '<h2>' + (o.href
        ? '<a href="' + esc(o.href) + '">' + esc(o.title) + '</a>'
        : esc(o.title)) + '</h2>';
    }
    if (o.body) inner += '<p>' + esc(o.body) + '</p>';
    if (o.html) inner += o.html;
    return '<article class="' + cls('ts-cell', o.class) + '"'
      + attr('style', o.name ? 'view-transition-name:' + o.name : '')
      + '>' + inner + '</article>';
  }

  /** 格線容器。裡面每個直接子元素都會拿到 ts-grid-cell 的轉場分類。 */
  function Grid(o) {
    o = o || {};
    var items = (o.items || []).map(function (it) {
      return typeof it === 'string' ? it : Cell(it);
    }).join('\n');
    return '<main class="' + cls('ts-grid', o.class) + '">' + items + '</main>';
  }

  /** 按鈕。 */
  function Button(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('ts-button', o.class) + '"'
      + (o.href ? attr('href', o.href) : ' type="' + esc(o.type || 'button') + '"')
      + attr('aria-label', o.label)
      + '>' + esc(o.text || '') + '</' + tag + '>';
  }

  /**
   * 分裂按鈕：主動作 ＋ 更多選項。
   * 選單用原生 popover，不需要 JS 開關。
   * 🔴 這顆有 view-transition-name —— 它在每一頁都存在，
   *   所以換頁時它是滑過去的，不是重畫的。
   */
  function SplitButton(o) {
    o = o || {};
    var id = o.id || ('ts-menu-' + Math.random().toString(36).slice(2, 8));
    var items = (o.items || []).map(function (it) {
      return it.href
        ? '<a class="ts-split__item" role="menuitem" href="' + esc(it.href) + '">'
            + esc(it.text) + '</a>'
        : '<button class="ts-split__item" role="menuitem" type="button">'
            + esc(it.text) + '</button>';
    }).join('');

    return '<div class="' + cls('ts-split', o.class) + '">'
      + '<button type="button" class="ts-button ts-split__main">'
        + esc(o.text || '') + '</button>'
      + '<button type="button" class="ts-button ts-split__toggle"'
        + ' popovertarget="' + esc(id) + '"'
        + ' aria-haspopup="menu"'
        + attr('aria-label', o.menuLabel || 'More options')
        + '>▾</button>'
      + '<div popover id="' + esc(id) + '" role="menu" class="ts-split__menu">'
        + items + '</div>'
      + '</div>';
  }

  /** 頁首。站名帶 view-transition-name，是整份系統的示範元件。 */
  function Header(o) {
    o = o || {};
    return '<header class="' + cls('ts-header', o.class) + '">'
      + '<div class="ts-title">'
        + '<a class="ts-site-title" href="' + esc(o.href || '/') + '">'
          + esc(o.brand || '') + '</a>'
        + (o.action ? SplitButton(o.action) : '')
      + '</div>'
      + '</header>';
  }

  /** 引文。等寬字、縮小 —— 角色是「原文照錄」不是「金句」。 */
  function Quote(o) {
    o = o || {};
    return '<blockquote class="' + cls('ts-quote', o.class) + '">'
      + '<p>' + esc(o.text || '') + '</p>'
      + (o.cite ? '<cite>' + esc(o.cite) + '</cite>' : '')
      + '</blockquote>';
  }

  /** 搜尋框。放大鏡平常藏著，focus 時彈進來。 */
  function Search(o) {
    o = o || {};
    return '<search class="' + cls('ts-search', o.class) + '">'
      + '<label class="ts-visually-hidden" for="ts-search-input">'
        + esc(o.label || 'Search') + '</label>'
      + '<input class="ts-search__input" id="ts-search-input" type="search"'
        + attr('placeholder', o.placeholder) + '>'
      + '<button class="ts-search__icon" type="submit"'
        + ' aria-label="' + esc(o.label || 'Search') + '">&#128269;</button>'
      + '</search>';
  }

  /** 對話框。用原生 <dialog> ＋ allow-discrete 過渡。 */
  function Dialog(o) {
    o = o || {};
    var id = o.id || ('ts-dialog-' + Math.random().toString(36).slice(2, 8));
    return '<dialog class="' + cls('ts-dialog', o.class) + '" id="' + esc(id) + '">'
      + (o.title ? '<h2 class="ts-dialog__title">' + esc(o.title) + '</h2>' : '')
      + '<button class="ts-dialog__close" type="button"'
        + ' aria-label="Close" data-ts-close>&#10005;</button>'
      + (o.body ? '<p>' + esc(o.body) + '</p>' : '')
      + (o.html || '')
      + '</dialog>';
  }

  /** 頁尾。捲到才翻進來（由捲動位置驅動，不是計時器）。 */
  function Footer(o) {
    o = o || {};
    return '<footer class="' + cls('ts-footer', o.class) + '">'
      + (o.html || '<p>' + esc(o.text || '') + '</p>')
      + (o.legal ? '<p class="ts-legal">' + esc(o.legal) + '</p>' : '')
      + '</footer>';
  }

  /* ============================================================
   * 自動接線（選用）
   * ------------------------------------------------------------
   * 只做兩件事，兩件都不牽涉動畫計算：
   *   1. [data-ts-close] 關掉它所在的 dialog
   *   2. [data-ts-dialog="id"] 打開對應 dialog
   * ============================================================ */
  function enhance(root) {
    root = root || document;
    root.addEventListener('click', function (e) {
      var closer = e.target.closest && e.target.closest('[data-ts-close]');
      if (closer) {
        var dlg = closer.closest('dialog');
        if (dlg) dlg.close();
        return;
      }
      var opener = e.target.closest && e.target.closest('[data-ts-dialog]');
      if (opener) {
        var target = document.getElementById(opener.getAttribute('data-ts-dialog'));
        if (target && target.showModal) target.showModal();
      }
    });
  }

  global.TransitSequence = {
    // 轉場
    swap: swap,
    named: named,
    unname: unname,
    supports: supports,
    // 元件
    Cell: Cell,
    Grid: Grid,
    Button: Button,
    SplitButton: SplitButton,
    Header: Header,
    Quote: Quote,
    Search: Search,
    Dialog: Dialog,
    Footer: Footer,
    // 接線
    enhance: enhance,
  };
})(typeof window !== 'undefined' ? window : globalThis);
