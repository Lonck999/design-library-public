/* Agent Reel — 元件庫
 * 拆解自 utilitybend.com（擷取 2026-10-02）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「控件不是寫出來的，是溢出的東西長出來的」。
 *    所以這個檔案的紅線**比其他 bundle 嚴格得多**：
 *
 *    ❌ 不得監聽 scroll 事件
 *    ❌ 不得讀 scrollLeft / scrollWidth / clientWidth 來判斷能不能捲
 *    ❌ 不得產生 prev/next 按鈕的 DOM
 *    ❌ 不得用 IntersectionObserver 判斷「現在讀到哪一節」
 *    ❌ 不得量 scrollHeight 來做展開動畫
 *    ❌ 不得讀 matchMedia('(prefers-color-scheme: dark)') 來切主題
 *
 *    上面六件事**正是 CSS 已經在做的那六件事**。
 *    在 JS 裡再做一次，就是把「唯一真相」複製成兩份 ——
 *    而那是本 bundle 從頭到尾在反對的事。
 *
 * 🔴 `assertNoShadowState()` 在檔尾實際掃描本檔原始碼並 throw
 *    （不是 warn —— 警告會被忽略，而這個錯誤在功能正常時看不出來：
 *    複製一份狀態的版本「跑起來是對的」，只有在邊界條件才會分岔）。
 *
 * ✅ 那這個檔案還剩什麼工作？兩件 CSS 做不到的事：
 *    1. 產生帶正確結構的 DOM（偽元素需要宿主，宿主要有正確的 class
 *       與正確的溢出條件 —— 子項太少就不會有控件，那是對的）
 *    2. 把「哪些機制在這個瀏覽器上真的支援」讀出來給人看 ——
 *       CSS 能用 @supports 換樣式，但沒辦法把結果寫成文字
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

  /* ---------- 1. Reel（機制 ①）----------
   * 🔴 這個函式**不產生任何按鈕**。
   *    它只產生一個會溢出的捲動容器 —— 控件由瀏覽器長出來。
   *
   * ⚠ `items` 少於 2 個時不會有控件，那**不是 bug**：
   *   沒有溢出就不該有「下一張」。UA 的判斷是對的。
   */
  function Reel(o) {
    o = o || {};
    var items = Array.isArray(o.items) ? o.items : [];
    var dots = !!o.dots;        // ⚠ ::scroll-marker 是本份補寫的，原站沒有
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      html += '<article class="ar-card' + (i % 2 ? ' ar-card--mirror' : '') + '">' +
        (it.title ? '<h3 class="ar-h3">' + esc(it.title) + '</h3>' : '') +
        (it.body ? '<p class="ar-prose">' + esc(it.body) + '</p>' : '') +
        (it.meta ? '<span class="ar-badge">' + esc(it.meta) + '</span>' : '') +
        '</article>';
    }
    return '<div class="ar-relative">' +
      '<div class="' + cls('ar-reel', dots && 'ar-reel--dots') + '" data-comp="reel"' +
      (o.label ? ' aria-label="' + esc(o.label) + '"' : '') +
      ' tabindex="0" role="group">' + html + '</div>' +
      /* 邊緣遮罩是實體元素，但它的「該不該出現」由 @container scroll-state 決定 */
      '<div class="ar-fade-start" aria-hidden="true"></div>' +
      '<div class="ar-fade-end" aria-hidden="true"></div>' +
      '<p class="ar-reel-fallback-hint" data-comp="reel-hint">' +
      '這個瀏覽器還沒有 ::scroll-button —— 請用捲軸或方向鍵瀏覽。</p>' +
      '</div>';
  }

  /* ---------- 2. Nav（機制 ②）----------
   * 🔴 `current` 只決定哪一項帶 `.is-current` class。
   *    膠囊的位置**不在這裡算** —— CSS 用 anchor() 貼過去。
   *    這個函式不知道、也不需要知道每一項多寬。
   */
  function Nav(o) {
    o = o || {};
    var items = Array.isArray(o.items) ? o.items : [];
    var current = o.current == null ? 0 : o.current;
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      html += '<a class="' + cls('ar-nav-link', i === current && 'is-current') + '"' +
        ' data-comp="nav-link" href="' + esc(it.href || '#') + '"' +
        (i === current ? ' aria-current="page"' : '') + '>' +
        esc(it.text || '') + '</a>';
    }
    return '<nav class="ar-nav" data-comp="nav"' +
      (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '>' + html + '</nav>';
  }

  /* ---------- 3. Toc（機制 ③）----------
   * 🔴 這個函式**不標記哪一節是作用中的**。
   *    `:target-current` 由瀏覽器依 scroll-target-group 判定。
   *    ⚠ 所以 items 不需要、也不應該帶 `active` 旗標 ——
   *      帶了就等於把判斷權拿回來，那是本份在反對的事。
   */
  function Toc(o) {
    o = o || {};
    var items = Array.isArray(o.items) ? o.items : [];
    var html = '';
    for (var i = 0; i < items.length; i++) {
      var it = items[i] || {};
      html += '<li><a href="' + esc(it.href || '#') + '">' + esc(it.text || '') + '</a></li>';
    }
    return '<nav class="ar-toc" data-comp="toc"' +
      (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '>' +
      (o.title ? '<p class="ar-badge">' + esc(o.title) + '</p>' : '') +
      '<div class="ar-toc-scroll">' +
      '<div class="ar-toc-fade-top" aria-hidden="true"></div>' +
      '<ol>' + html + '</ol>' +
      '<div class="ar-toc-fade-bottom" aria-hidden="true"></div>' +
      '</div></nav>';
  }

  /* ---------- 4. Disclosure（機制 ④）----------
   * 🔴 用原生 <details>。高度動畫由 ::details-content ＋ interpolate-size 做。
   *    這裡**不量 scrollHeight、不設 max-height、不監聽 toggle**。
   */
  function Disclosure(o) {
    o = o || {};
    return '<details class="ar-disclosure" data-comp="disclosure"' +
      (o.open ? ' open' : '') + '>' +
      '<summary>' + esc(o.summary || '展開') + '</summary>' +
      '<div class="ar-prose">' + (o.html != null ? o.html : esc(o.body || '')) + '</div>' +
      '</details>';
  }

  /* ---------- 5. Sticky（機制 ⑤）---------- */
  function Sticky(o) {
    o = o || {};
    return '<header class="ar-sticky" data-comp="sticky">' +
      '<div class="ar-sticky-inner ar-container" data-comp="sticky-inner">' +
      (o.html != null ? o.html : '') + '</div></header>';
  }

  /* ---------- 一般元件 ---------- */
  var BTN_VARIANTS = ['default', 'primary', 'outline'];
  function Button(o) {
    o = o || {};
    var v = BTN_VARIANTS.indexOf(o.variant) >= 0 ? o.variant : 'default';
    var tag = o.href ? 'a' : 'button';
    var c = cls('ar-btn', v === 'primary' && 'ar-btn-primary', v === 'outline' && 'ar-btn-outline');
    var comp = v === 'primary' ? 'button-primary' : (v === 'outline' ? 'button-outline' : 'button');
    return '<' + tag + ' class="' + c + '" data-comp="' + comp + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled && !o.href ? ' disabled' : '') + '>' +
      esc(o.text || 'Button') + '</' + tag + '>';
  }

  function Card(o) {
    o = o || {};
    return '<article class="' + cls('ar-card', o.mirror && 'ar-card--mirror') +
      '" data-comp="card">' +
      (o.title ? '<h3 class="ar-h3">' + esc(o.title) + '</h3>' : '') +
      (o.body ? '<p class="ar-prose">' + esc(o.body) + '</p>' : '') + '</article>';
  }

  function Panel(o) {
    o = o || {};
    return '<section class="ar-panel" data-comp="panel">' +
      (o.html != null ? o.html : esc(o.body || '')) + '</section>';
  }

  function Alert(o) {
    o = o || {};
    var mod = o.variant === 'warning' ? ' ar-alert--warning'
            : o.variant === 'error' ? ' ar-alert--error' : '';
    return '<div class="ar-alert' + mod + '" data-comp="alert" role="' +
      (o.variant === 'error' ? 'alert' : 'status') + '">' +
      esc(o.text || '') + '</div>';
  }

  function Field(o) {
    o = o || {};
    var id = o.id || ('ar-f-' + Math.random().toString(36).slice(2, 8));
    return '<p><label for="' + esc(id) + '">' + esc(o.label || '') + '</label>' +
      '<input class="ar-field" data-comp="input" id="' + esc(id) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.required ? ' required' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') + '></p>';
  }

  function Link(o) {
    o = o || {};
    return '<a class="ar-link" data-comp="link" href="' + esc(o.href || '#') + '">' +
      esc(o.text || 'link') + '</a>';
  }

  /* ══════════════════════════════════════════════════════════════
     支援度面板
     ══════════════════════════════════════════════════════════════
     ✅ 這是本檔**唯一正當**的「讀瀏覽器狀態」用途：
        把 @supports 的結果寫成文字給人看。CSS 做不到這件事。

     ⚠ 「不支援」與「支援但這個頁面沒用到」是兩件事 ——
       所以每一列印的是 CSS.supports() 的回答，不是「有沒有看到效果」。
   */
  var MECHANISMS = [
    ['① 捲動控件由溢出生成', 'selector(::scroll-button(inline-end))',
     '沒有控件，但容器仍可用捲軸／方向鍵捲動'],
    ['② 錨定膠囊', '(anchor-name: --a)',
     '作用中項目改成自己上底色'],
    ['③ 讀到哪一節由 UA 判定', '(scroll-target-group: auto)',
     '要自己加 .is-current（本 bundle 有退路樣式）'],
    ['④ auto 高度可內插', '(interpolate-size: allow-keywords)',
     '原生的瞬間展開，沒有動畫'],
    ['⑤ 捲動狀態容器查詢', '(container-type: scroll-state)',
     '黏頭沒有陰影、邊緣遮罩不出現'],
    ['⑥ UA 解析淺／深', '(color: light-dark(#000, #fff))',
     '只會拿到第一個值（淺色）'],
    ['＋ 缺角形狀的曲率', '(corner-shape: squircle)',
     '正常圓角，不是壞掉的形狀']
  ];

  function SupportPanel() {
    var rows = '';
    for (var i = 0; i < MECHANISMS.length; i++) {
      var m = MECHANISMS[i], ok = false;
      try { ok = global.CSS && CSS.supports ? CSS.supports(m[1]) : false; } catch (e) { ok = false; }
      rows += '<tr><td>' + esc(m[0]) + '</td>' +
        '<td><code>' + esc(m[1]) + '</code></td>' +
        '<td>' + (ok ? '✅ 支援' : '—') + '</td>' +
        '<td>' + (ok ? '' : esc(m[2])) + '</td></tr>';
    }
    return '<table class="ar-support"><thead><tr>' +
      '<th>機制</th><th>偵測式</th><th>這個瀏覽器</th><th>不支援時拿到什麼</th>' +
      '</tr></thead><tbody>' + rows + '</tbody></table>';
  }

  /* ══════════════════════════════════════════════════════════════
     🔴 紅線檢查：本檔不得把瀏覽器已經擁有的狀態複製一份
     ══════════════════════════════════════════════════════════════
     為什麼要 throw 而不是 warn：
     複製一份狀態的版本**跑起來是對的** —— 只有在邊界條件
     （快速連續捲動、容器寬度中途改變、內容非同步載入）才會分岔。
     那種 bug 不會在示範頁上出現，所以警告一定會被忽略。

     ⚠ 檢查的是**本檔自己的原始碼**，不是使用者的程式 ——
       使用者要怎麼寫是他的事，但這個 bundle 不可以自己違反自己的主張
       （AGENT-LESSONS「bundle 自己不可違反自己寫的限制」）。
   */
  var FORBIDDEN = [
    [/addEventListener\s*\(\s*['"]scroll['"]/, '監聽 scroll 事件（機制 ①⑤ 的工作）'],
    [/\.scrollLeft\b/, '讀 scrollLeft（UA 已經用它算 :disabled）'],
    [/\.scrollWidth\b/, '讀 scrollWidth（同上）'],
    [/\.scrollHeight\b/, '讀 scrollHeight（機制 ④ 的工作）'],
    [/IntersectionObserver/, '用 IntersectionObserver（機制 ③ 的工作）'],
    [/prefers-color-scheme/, '讀 prefers-color-scheme（機制 ⑥ 的工作）'],
    [/matchMedia/, '用 matchMedia 判斷偏好（機制 ⑥ 的工作）'],
    [/\.disabled\s*=/, '用 JS 設 disabled（UA 自己算 ::scroll-button 的）'],
    [/maxHeight|max-height\s*:/, '用 max-height 做展開動畫（機制 ④ 的工作）']
  ];

  function assertNoShadowState() {
    /* 把本檔的函式原始碼串起來檢查。
       ⚠ 不檢查 FORBIDDEN 自己那個陣列（它裡面當然有這些字串）——
         所以只取實際的函式，不取整個 IIFE。 */
    var sources = [Reel, Nav, Toc, Disclosure, Sticky,
                   Button, Card, Panel, Alert, Field, Link, SupportPanel]
      .map(function (f) { return f.toString(); }).join('\n');
    var bad = [];
    for (var i = 0; i < FORBIDDEN.length; i++) {
      if (FORBIDDEN[i][0].test(sources)) bad.push(FORBIDDEN[i][1]);
    }
    if (bad.length) {
      throw new Error('Agent Reel 違反自己的主張：' + bad.join('；') +
        ' —— 這些狀態瀏覽器已經有了，複製一份就會有兩個真相。');
    }
    return true;
  }

  /* 🔴 載入時就跑，不等人呼叫。
     ⚠ 負向控制：把任何一個上面的禁用寫法加進某個函式，
       這一行會在載入 bundle 時立刻 throw（實測過）。 */
  assertNoShadowState();

  global.AgentReel = {
    Reel: Reel, Nav: Nav, Toc: Toc, Disclosure: Disclosure, Sticky: Sticky,
    Button: Button, Card: Card, Panel: Panel, Alert: Alert,
    Field: Field, Link: Link,
    SupportPanel: SupportPanel,
    MECHANISMS: MECHANISMS,
    assertNoShadowState: assertNoShadowState
  };
})(typeof window !== 'undefined' ? window : globalThis);
