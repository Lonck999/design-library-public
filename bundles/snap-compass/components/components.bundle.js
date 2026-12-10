/* Snap Compass — 元件庫
 * 拆解自 chrome.dev/carousel（擷取 2026-10-05）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 本份的主張是「『現在在第幾張』由每一張自己回答」。
 *    所以這個檔案的紅線比一般 bundle 嚴格：
 *
 *    ❌ 不得監聽 scroll 事件
 *    ❌ 不得讀 scrollLeft / scrollWidth / clientWidth 判斷能不能捲
 *    ❌ 不得產生 prev/next 按鈕的 DOM
 *    ❌ 不得用 IntersectionObserver 判斷「現在是第幾張」
 *    ❌ 不得維護 currentIndex / activeIndex 這類變數
 *    ❌ 不得在項目上加 .is-active / .is-current
 *
 *    上面六件事**正是 CSS 已經在做的事**：
 *      ::scroll-button(*):disabled          ← 能不能往那個方向捲
 *      ::scroll-marker:target-current       ← 哪一個標記是當前的
 *      @container scroll-state(snapped)     ← 我這張是不是被吸附住的
 *
 *    在 JS 裡再做一次，就是把唯一真相複製成兩份 ——
 *    而副本會在視窗縮放、字型載入後重排、項目增減時過期，
 *    🔴 過期不會報錯，只會留下一顆按了沒反應的按鈕。
 *
 * 🔴 `assertNoShadowState()` 在載入時掃描本檔原始碼並 **throw**
 *    （不是 warn —— 警告會被忽略，而這個錯誤在功能正常時看不出來：
 *    複製狀態的版本「跑起來是對的」，只在邊界條件才分岔）。
 *
 * ✅ 那這個檔案還剩什麼工作？三件 CSS 做不到的事：
 *    1. 產生帶正確結構的 DOM —— 偽元素需要宿主，
 *       而宿主必須有正確的溢出條件（項目太少就不該有控件，那是對的）
 *    2. 把 data-label 掛上去 —— ::scroll-marker 的無障礙名稱
 *       來自 attr(data-label)，那個值只能由資料提供
 *    3. 開關 <dialog> —— showModal() 是動作不是狀態
 *       （關閉交給 closedby="any"，那才是狀態）
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function cls() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) if (arguments[i]) out.push(arguments[i]);
    return out.join(' ');
  }

  /* ---------- 1. Reel（機制①③④的宿主）----------
   * 🔴 這個函式**不產生任何按鈕，也不產生任何圓點**。
   *    它只產生一個會溢出的捲動容器 —— 控件由瀏覽器長出來。
   *
   * ⚠️ items 少於 2 個時不會有控件，那**不是 bug**：
   *    沒有溢出就不該有「下一張」。UA 的判斷是對的。
   *
   * 🔴 每一項都帶 data-label，因為 ::scroll-marker 的
   *    content 是 "" / attr(data-label) —— 少了它，圓點會沒有名字。
   */
  function Reel(o) {
    o = o || {};
    var items = Array.isArray(o.items) ? o.items : [];
    var dots = o.dots !== false;      // 預設給圓點
    var html = '';

    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var label = it.label || it.title || ('第 ' + (i + 1) + ' 張');
      var fig = '';
      if (it.image) {
        fig += '<img src="' + esc(it.image) + '" alt="' + esc(it.alt || '') + '">';
      }
      fig += '<figcaption>' +
        (it.title ? '<h3 class="sc-h3">' + esc(it.title) + '</h3>' : '') +
        (it.body ? '<p>' + esc(it.body) + '</p>' : '') +
        '</figcaption>';

      /* data-label 掛在 .sc-slide 上 —— scroll-marker 是它的偽元素 */
      html += '<div class="sc-slide" data-label="' + esc(label) + '">' +
        '<article class="sc-card"><figure>' + fig + '</figure></article>' +
        '</div>';
    }

    /* 🔴 降級導覽：不支援 ::scroll-marker 時才顯示（CSS 控制），
       但 DOM 必須先在 —— @supports 沒辦法生出元素。 */
    var fallback = '<nav class="sc-fallback-nav" aria-label="投影片導覽">';
    for (var j = 0; j < items.length; j++) {
      var fl = (items[j] || {}).label || (items[j] || {}).title || ('第 ' + (j + 1) + ' 張');
      fallback += '<a href="#' + esc((o.id || 'reel') + '-' + j) + '">' + esc(fl) + '</a>';
    }
    fallback += '</nav>';

    return '<div class="sc-reel-wrap">' +
      '<div class="' + cls('sc-reel', dots && 'sc-reel--dots') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.label ? ' aria-label="' + esc(o.label) + '"' : '') +
      ' tabindex="0" role="group">' + html + '</div>' +
      fallback +
      '</div>';
  }

  /* ---------- 2. Toc（機制⑤：:target-current）----------
   * 🔴 不標記哪一項是作用中 —— 那是 UA 的工作。
   */
  function Toc(o) {
    o = o || {};
    var items = Array.isArray(o.items) ? o.items : [];
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      var href = typeof it === 'string' ? '#' + it : (it.href || '#');
      var text = typeof it === 'string' ? it : (it.text || it.title || href);
      html += '<a href="' + esc(href) + '">' + esc(text) + '</a>';
    }
    return '<nav class="sc-toc" aria-label="' + esc(o.label || '目錄') + '">' + html + '</nav>';
  }

  function Card(o) {
    o = o || {};
    return '<article class="sc-card"><figure>' +
      (o.image ? '<img src="' + esc(o.image) + '" alt="' + esc(o.alt || '') + '">' : '') +
      '<figcaption>' +
      (o.title ? '<h3 class="sc-h3">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<p>' + esc(o.body) + '</p>' : '') +
      '</figcaption></figure></article>';
  }

  function Button(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' + cls('sc-btn', o.ghost && 'sc-btn--ghost') + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      '>' + esc(o.text || '按鈕') + '</' + tag + '>';
  }

  function Badge(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    return '<span class="sc-badge">' + esc(o.text || '') + '</span>';
  }

  function Panel(o) {
    if (typeof o === 'string') o = { body: o };
    o = o || {};
    return '<div class="sc-panel">' +
      (o.title ? '<h3 class="sc-h3">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<div>' + o.body + '</div>' : '') + '</div>';
  }

  function Note(o) {
    if (typeof o === 'string') o = { body: o };
    o = o || {};
    return '<div class="sc-note">' + (o.body || '') + '</div>';
  }

  function Prose(html) {
    if (html && typeof html === 'object') html = html.body || '';
    return '<div class="sc-prose">' + (html || '') + '</div>';
  }

  /* ---------- 3. Sidebar / Dialog ----------
   * 🔴 只負責「開」。關閉交給 closedby="any"（UA 管：點背景或 Esc）。
   */
  function Sidebar(o) {
    o = o || {};
    return '<aside class="sc-sidebar">' + (o.body || '') + '</aside>' +
      '<button class="sc-menu-btn" aria-label="開啟導覽" ' +
      'onclick="document.getElementById(\'' + esc(o.dialogId || 'sc-nav') + '\').showModal()">' +
      '\u2261</button>' +
      '<dialog class="sc-dialog" id="' + esc(o.dialogId || 'sc-nav') + '" closedby="any">' +
      '<aside>' + (o.body || '') + '</aside></dialog>';
  }

  /* ---------- 4. SupportPanel ----------
   * CSS 能用 @supports 換樣式，但沒辦法把結果寫成文字給人看。
   * 🔴 這是唯讀的能力偵測，不是狀態複製。
   */
  var MECHANISMS = [
    { id: 'scroll-button', label: '方向鍵由瀏覽器生成',
      test: function () { return CSS.supports('selector(::scroll-button(right))'); } },
    { id: 'scroll-marker', label: '捲動標記（圓點）',
      test: function () { return CSS.supports('selector(::scroll-marker)'); } },
    { id: 'target-current', label: '作用中項目由 :target-current 判定',
      test: function () { return CSS.supports('selector(:target-current)'); } },
    { id: 'scroll-state', label: '每一項自己知道有沒有被 snap 住',
      test: function () { return CSS.supports('container-type', 'scroll-state'); } },
    { id: 'anchor', label: '圓點帶由錨定關係定位',
      test: function () { return CSS.supports('anchor-name', '--x'); } },
    { id: 'light-dark', label: '淺深由 UA 解析 light-dark()',
      test: function () { return CSS.supports('color', 'light-dark(white, black)'); } }
  ];

  function SupportPanel() {
    var rows = '';
    for (var i = 0; i < MECHANISMS.length; i++) {
      var m = MECHANISMS[i];
      var ok = false;
      try { ok = !!m.test(); } catch (e) { ok = false; }
      rows += '<li><span class="sc-badge">' + (ok ? '\u2713' : '\u2014') + '</span> ' +
        esc(m.label) + '</li>';
    }
    return '<ul class="sc-support">' + rows + '</ul>';
  }

  /* ══════════════════════════════════════════════════════════
     🔴 自我稽核：掃本檔原始碼，違反主張就 throw
     ⚠️ 負向控制：把任何一個禁用寫法加進某個函式，
        載入 bundle 時就會立刻 throw（已實測）。
     ══════════════════════════════════════════════════════════ */
  var FORBIDDEN = [
    [/addEventListener\(\s*['"]scroll['"]/, '監聽 scroll 事件（UA 已經在算了）'],
    [/\.\s*scrollLeft\b/, '讀 scrollLeft 判斷捲動位置（::scroll-button:disabled 已經是答案）'],
    [/\.\s*scrollWidth\b/, '讀 scrollWidth 判斷能不能捲'],
    [/\.\s*clientWidth\b/, '讀 clientWidth 算溢出'],
    [/IntersectionObserver/, '用 IntersectionObserver 判斷當前項目（:target-current 已經是答案）'],
    [/currentIndex|activeIndex/, '維護 currentIndex（「第幾張」不該存在於 JS）'],
    [/is-active|is-current/, '加 .is-active / .is-current（:target-current 已經是答案）']
  ];

  function assertNoShadowState() {
    var sources = [Reel, Toc, Card, Button, Badge, Panel, Note, Prose,
                   Sidebar, SupportPanel, assertNoShadowState]
      .map(function (f) { return f.toString(); }).join('\n');
    var bad = [];
    for (var i = 0; i < FORBIDDEN.length; i++) {
      if (FORBIDDEN[i][0].test(sources)) bad.push(FORBIDDEN[i][1]);
    }
    if (bad.length) {
      throw new Error('Snap Compass 違反自己的主張：' + bad.join('；') +
        ' —— 這些狀態瀏覽器已經有了，複製一份就會有兩個真相。');
    }
    return true;
  }

  /* 🔴 載入時就跑，不等人呼叫 */
  assertNoShadowState();

  global.SnapCompass = {
    components: ['Reel', 'Toc', 'Card', 'Button', 'Badge', 'Panel', 'Note',
                 'Prose', 'Sidebar', 'SupportPanel'],
    Reel: Reel, Toc: Toc, Card: Card, Button: Button, Badge: Badge,
    Panel: Panel, Note: Note, Prose: Prose, Sidebar: Sidebar,
    SupportPanel: SupportPanel,
    MECHANISMS: MECHANISMS,
    assertNoShadowState: assertNoShadowState
  };
})(typeof window !== 'undefined' ? window : globalThis);
