/* Relay Passage — 元件庫
 * 拆解自 una.im（擷取 2026-09-26）
 *
 * 🔴 這份 bundle 只需要 JS 做兩件事，其餘全是 CSS：
 *
 *   1. names(slug) —— 產生跨頁配對用的 view-transition-name。
 *      這是**單一來源**。清單頁與內頁必須用同一套規則產生名字，
 *      兩邊各寫一次字串拼接早晚會不一致，
 *      而不一致的症狀是「轉場就是沒發生」，沒有任何錯誤訊息。
 *
 *   2. swap() —— 同文件（SPA 式）轉場的封裝，含能力偵測。
 *
 * ⚠ 跨文件轉場（MPA）**完全不需要 JS** —— 由 @view-transition 自動接管。
 *   所以本檔在停用 JS 的環境下，接力轉場照樣會發生。
 */
(function (global) {
  'use strict';

  /* ---------- 名字規則（單一來源）----------
   * 🔴 必須是有效的 CSS 自訂識別字：不可以數字開頭、不可含空白或多數符號。
   *   slug 通常來自檔名／URL，多半已經安全，但不保證 —— 所以這裡做正規化。
   *   ⚠ 正規化必須是**幂等且雙向一致**的：兩個頁面丟同一個 slug 進來
   *     一定要得到同一個名字，否則配對失敗（而且靜默）。 */
  function safeIdent(slug) {
    var s = String(slug == null ? '' : slug)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')   /* 非法字元一律收斂成連字號 */
      .replace(/^-+|-+$/g, '')
      .replace(/-{2,}/g, '-');
    if (!s) s = 'item';
    /* 數字開頭的識別字在 CSS 裡無效 → 前綴一個字母。
     * 🔴 不是「加了比較保險」，是不加就整組失效。 */
    if (/^[0-9]/.test(s)) s = 'n' + s;
    return s;
  }

  function names(slug) {
    var id = safeIdent(slug);
    return {
      id: id,
      headline: id + '-title',
      figure: id + '-img'
    };
  }

  /* ---------- 把名字掛到元素上 ----------
   * 🔴 只能用 inline style：view-transition-name 的值來自資料，
   *   CSS 裡寫不出來（attr() 目前不能用於這個屬性）。
   *   ⚠ 所以 class 負責「分類與參數」（見 transitions.css），
   *     inline style 負責「身分」。兩者分工，不重疊。 */
  function tag(el, name) {
    if (!el || !name) return;
    el.style.viewTransitionName = name;
  }

  /* 一次掛好一組（卡片或內頁）。
   * 用法：RelayPassage.link(cardEl, 'contrast-color')
   *   會找 .rp-card-headline / .rp-card-figure img
   *   或 .rp-post-headline  / .rp-post-figure img */
  function link(root, slug) {
    if (!root) return null;
    var n = names(slug);
    var headline = root.querySelector('.rp-card-headline, .rp-post-headline');
    var figure = root.querySelector('.rp-card-figure img, .rp-post-figure img');
    /* 🔴 內頁的標題與圖不一定共用同一個祖先（原站就是分開的）——
     *   所以 root 本身也可能就是其中一個。 */
    if (!headline && root.matches && root.matches('.rp-card-headline, .rp-post-headline')) {
      headline = root;
    }
    if (!figure && root.matches && root.matches('img')) figure = root;
    tag(headline, n.headline);
    tag(figure, n.figure);
    return n;
  }

  /* 掛整頁：任何帶 data-rp-slug 的元素都處理。
   * 🔴 重複的 slug 會產生撞名 → 整個轉場被放棄（靜默）。
   *   所以這裡主動偵測並在 console 警告 —— 不修正，因為修正會
   *   讓錯誤的那一邊配到錯的對象，比不轉場更糟。 */
  function autoLink(scope) {
    var root = scope || document;
    var nodes = root.querySelectorAll('[data-rp-slug]');
    var seen = Object.create(null);
    var dupes = [];
    for (var i = 0; i < nodes.length; i++) {
      var slug = nodes[i].getAttribute('data-rp-slug');
      var id = safeIdent(slug);
      if (seen[id]) { dupes.push(id); } else { seen[id] = true; }
      link(nodes[i], slug);
    }
    if (dupes.length) {
      console.warn(
        '[RelayPassage] view-transition-name 撞名，整個轉場會被瀏覽器放棄：' +
        dupes.join(', ') +
        ' —— 同一頁內每個 data-rp-slug 必須唯一。'
      );
    }
    return nodes.length;
  }

  /* ---------- 同文件轉場 ----------
   * 🔴 不支援時**直接執行 DOM 變更**，不是不做。
   *   降級後的狀態是「換得比較突然」，不是「功能壞掉」。 */
  function swap(mutate) {
    if (typeof mutate !== 'function') return Promise.resolve();
    var reduce = global.matchMedia &&
      global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !document.startViewTransition) {
      mutate();
      return Promise.resolve();
    }
    var t = document.startViewTransition(mutate);
    return t.finished.catch(function () { /* 轉場被打斷不是錯誤 */ });
  }

  /* ==========================================================
     HTML 字串元件（伺服器端／靜態產生器可用）
     ----------------------------------------------------------
     🔴 這些函式回傳字串、不碰 DOM，所以在 Node 裡也能跑
        —— `check-bundles.mjs` 的元件健檢就是在沒有 document 的
        沙箱裡呼叫它們。
     🔴 卡片一定要帶 data-rp-slug：那是跨頁配對的身分來源。
        缺了它 → 轉場不會發生，而且靜默。所以這裡**不允許省略**，
        沒給 slug 就從 href 推，兩者都沒有才回退到 'item'。
     ========================================================== */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  /* 🔴 取值時一律過濾 null/undefined，否則會渲染出字面的 "undefined"
   *   —— check-bundles 把那個當成髒輸出（它是對的：那會直接出現在畫面上）。 */
  function pick(o, k, dflt) {
    var v = o && typeof o === 'object' ? o[k] : undefined;
    return (v === undefined || v === null || v === '') ? (dflt || '') : v;
  }

  function slugFrom(o) {
    var s = o && typeof o === 'object' ? (o.slug || o.id) : null;
    if (!s && o && typeof o === 'object' && o.href) {
      s = String(o.href).replace(/[#?].*$/, '').replace(/\/+$/, '').split('/').pop();
    }
    return safeIdent(s || 'item');
  }

  function Card(o) {
    o = (o && typeof o === 'object') ? o : {};
    var slug = slugFrom(o);
    var href = esc(pick(o, 'href', '#'));
    var title = esc(pick(o, 'title', pick(o, 'text', 'Untitled')));
    var summary = esc(pick(o, 'dek', pick(o, 'caption', '')));
    var date = esc(pick(o, 'meta', ''));
    var img = pick(o, 'image', '');
    /* 🔴 沒有圖時**整個 figure 不輸出** —— 空的 <figure> 會佔掉
     *   grid 的第一欄，卡片看起來像縮排了。 */
    var fig = img
      ? '<figure class="rp-card-figure"><img src="' + esc(img) + '" alt=""></figure>'
      : '';
    return '<a class="rp-card" href="' + href + '" data-rp-slug="' + slug + '">' +
      fig +
      '<div class="rp-card-body">' +
      (date ? '<time class="rp-card-date">' + date + '</time>' : '') +
      '<h3 class="rp-card-headline">' + title + '</h3>' +
      (summary ? '<p class="rp-card-summary">' + summary + '</p>' : '') +
      '</div></a>';
  }

  function CardList(items) {
    var arr = Array.isArray(items) ? items
      : (items && typeof items === 'object' && Array.isArray(items.items) ? items.items : []);
    var inner = arr.map(function (it) {
      return '<li>' + (typeof it === 'string' ? it : Card(it)) + '</li>';
    }).join('');
    return '<ul class="rp-card-list">' + inner + '</ul>';
  }

  function Button(o) {
    if (typeof o === 'string') o = { text: o };
    o = (o && typeof o === 'object') ? o : {};
    var text = esc(pick(o, 'text', pick(o, 'label', 'Button')));
    var href = pick(o, 'href', '');
    return href
      ? '<a class="rp-button" href="' + esc(href) + '">' + text + '</a>'
      : '<button class="rp-button" type="button">' + text + '</button>';
  }

  function Tag(o) {
    var text = typeof o === 'string' ? o : esc(pick(o, 'text', pick(o, 'label', 'tag')));
    return '<span class="rp-tag">' + esc(text) + '</span>';
  }

  function Search(o) {
    o = (o && typeof o === 'object') ? o : {};
    var ph = esc(pick(o, 'placeholder', '搜尋…'));
    var label = esc(pick(o, 'label', '搜尋'));
    return '<input class="rp-search" type="search" placeholder="' + ph +
      '" aria-label="' + label + '">';
  }

  function Nav(o) {
    var links = Array.isArray(o) ? o
      : (o && typeof o === 'object' && Array.isArray(o.links) ? o.links : []);
    var inner = links.map(function (l) {
      if (typeof l === 'string') return '<a href="#">' + esc(l) + '</a>';
      return '<a href="' + esc(pick(l, 'href', '#')) + '">' +
        esc(pick(l, 'text', pick(l, 'label', 'link'))) + '</a>';
    }).join('');
    return '<nav class="rp-nav" aria-label="主導覽">' + inner + '</nav>';
  }

  function Header(o) {
    o = (o && typeof o === 'object') ? o : {};
    var brand = esc(pick(o, 'brand', pick(o, 'title', 'Site')));
    return '<header class="rp-header">' +
      '<div class="rp-header-left"><a class="rp-brand" href="/">' + brand + '</a></div>' +
      '<div class="rp-header-right">' + Search(o) + Nav(o) + '</div>' +
      '</header>';
  }

  function Footer(o) {
    if (typeof o === 'string') o = { text: o };
    o = (o && typeof o === 'object') ? o : {};
    var text = esc(pick(o, 'text', pick(o, 'byline', '')));
    return '<footer class="rp-footer"><p>' + text + '</p></footer>';
  }

  function Panel(o) {
    if (typeof o === 'string') o = { text: o };
    o = (o && typeof o === 'object') ? o : {};
    /* 兩種厚邊框，實測原站各用在不同區塊（10px solid / 4px double） */
    var cls = pick(o, 'variant', 'thick') === 'double'
      ? 'rp-panel-double' : 'rp-panel-thick';
    var text = esc(pick(o, 'text', pick(o, 'title', '')));
    return '<div class="' + cls + '"><p>' + text + '</p></div>';
  }

  /* 內頁的頭圖 ＋ 標題（配對的另一半）。
   * 🔴 兩者都要帶同一個 slug，否則只有一邊配得起來 → 走淡入淡出。 */
  function PostHead(o) {
    o = (o && typeof o === 'object') ? o : {};
    var slug = slugFrom(o);
    var title = esc(pick(o, 'title', pick(o, 'text', 'Untitled')));
    var img = pick(o, 'image', '');
    var fig = img
      ? '<figure class="rp-post-figure" data-rp-slug="' + slug + '">' +
        '<img src="' + esc(img) + '" alt=""></figure>'
      : '';
    return fig +
      '<h1 class="rp-post-headline" data-rp-slug="' + slug + '">' + title + '</h1>';
  }

  /* ==========================================================
     主題切換 API
     ----------------------------------------------------------
     🔴 為什麼要有：colors.css 已經支援 `[data-theme]`（那是原站的
        第二條腿），但如果 JS 不提供設定它的方法，那條腿等於做了一半
        —— 使用者切不動。這是 scripts/add-theme-api.mjs 的檔頭指出的
        同一個問題（本 bundle 不在那支腳本的 CONFIG 清單裡，所以在這裡實作）。

     ⚠ restore() 在「沒存過偏好」時什麼都不做 ——
        硬寫 data-theme 會蓋掉 @media (prefers-color-scheme)，
        系統設定相反的使用者永遠看不到對應版本。

     🔴 原站本身有主題切換鈕（button.theme-toggle-btn，實測 28×28），
        所以提供這個 API 是照抄原站行為，不是多做。
     ========================================================== */
  var theme = {
    KEY: 'rp-theme',
    modes: ['light', 'dark'],
    get: function () {
      if (typeof document === 'undefined') return 'light';
      var attr = document.documentElement.getAttribute('data-theme');
      if (attr) return attr;
      return (global.matchMedia &&
        global.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    },
    set: function (mode) {
      if (typeof document === 'undefined') return mode;
      document.documentElement.setAttribute('data-theme', mode);
      try { localStorage.setItem(theme.KEY, mode); } catch (e) {}
      return mode;
    },
    toggle: function () {
      return theme.set(theme.get() === 'dark' ? 'light' : 'dark');
    },
    /* 沒存過就交給系統偏好，不要強制寫入 */
    restore: function () {
      var s = null;
      try { s = localStorage.getItem(theme.KEY); } catch (e) {}
      if (s === 'light' || s === 'dark') return theme.set(s);
      return null;
    },
    /* 清除記憶，回到跟隨系統 */
    reset: function () {
      if (typeof document !== 'undefined') {
        document.documentElement.removeAttribute('data-theme');
      }
      try { localStorage.removeItem(theme.KEY); } catch (e) {}
      return theme.get();
    }
  };

  global.RelayPassage = {
    names: names,
    safeIdent: safeIdent,
    tag: tag,
    link: link,
    autoLink: autoLink,
    swap: swap,
    theme: theme,
    /* 能力偵測攤開給使用端，不要自己猜。
     * ⚠ 兩層支援度不同：同文件已 Baseline，跨文件仍 Limited。
     * 🔴 用 typeof 檢查 document —— 這支檔案也要能在 Node 裡被載入
     *   （check-bundles.mjs 的沙箱沒有 document）。 */
    supports: {
      sameDocument: typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function',
      crossDocument: typeof CSSViewTransitionRule !== 'undefined'
    },
    /* HTML 字串元件 */
    components: ['Card', 'CardList', 'Button', 'Tag', 'Search',
                 'Nav', 'Header', 'Footer', 'Panel', 'PostHead'],
    Card: Card,
    CardList: CardList,
    Button: Button,
    Tag: Tag,
    Search: Search,
    Nav: Nav,
    Header: Header,
    Footer: Footer,
    Panel: Panel,
    PostHead: PostHead
  };

  /* 自動掛載：DOM 就緒後處理整頁。
   * ⚠ 跨文件轉場需要「離開頁面前名字就已經在元素上」——
   *   所以要在載入時就掛，不能等到使用者點擊才掛。
   * 🔴 必須先確認有 document：這支檔案會被 Node 端載入
   *   （check-bundles.mjs 在沒有 document 的沙箱裡跑它），
   *   少了這個守衛會在載入時就丟 `document is not defined`。 */
  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { autoLink(); theme.restore(); });
    } else {
      autoLink();
      theme.restore();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
