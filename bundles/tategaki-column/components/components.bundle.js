/* Tategaki Column — 元件庫
 * 拆解自 www.iwanami.co.jp（擷取 2026-09-28）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「直排是一套座標系，不是旋轉效果」，
 *    所以這個檔案的職責被限制在 **CSS 表達不了的三件事**：
 *
 *    1. 縦中横（tate-chu-yoko）的自動判定 ——
 *       CSS 的 text-combine-upright 要作用在一個元素上，
 *       但「文字裡哪幾個數字該合成」是內容問題，選擇器選不到。
 *    2. ルビ的標記產生 —— 「親字（よみ）」這種寫法要拆成
 *       <ruby>親字<rt>よみ</rt></ruby>，那是 DOM 結構不是樣式。
 *    3. 直排容器的捲動方向 —— 直排時滑鼠滾輪的垂直滾動要映射到
 *       水平捲軸，否則使用者滾輪一轉頁面不動（瀏覽器沒有自動處理）。
 *
 * 🔴 每一個函式的紅線：**不得改動任何元素的 writing-mode。**
 *    書寫方向由 CSS 決定（class 或 media query），JS 只處理內容與行為。
 *    `assertNoWritingModeChange()` 在檔尾實際檢查這件事。
 *
 * ⚠ 為什麼這條紅線重要：如果 JS 可以設 writing-mode，
 *   那麼「這個區塊是直排還是橫排」就有兩個真相來源（CSS 與 JS），
 *   而窄螢幕的 media query 切回橫排時 JS 設的那個會贏 ——
 *   於是手機上出現一個橫向捲不動的直排區塊，而且不報錯。
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  /* ---------- 0. 小工具 ---------- */
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  /* ---------- 1. 縦中横（tate-chu-yoko）----------
   * 直排裡連續的半角數字如果不處理，會變成「一個數字一行」：
   *   2 0 2 6   ← 四行
   * 合成後變成一團橫排的「2026」佔一個字身的位置。
   *
   * 🔴 規格上限是實務上的 4 個字 —— 超過會擠到看不清。
   *   所以 5 位以上的數字**不合成**，讓它側躺（sideways）反而好讀。
   *   ⚠ 這個 4 不是我訂的門檻，是 text-combine-upright: all 在
   *     主流引擎上的可讀極限；規格本身沒有上限（digits <n> 那個
   *     語法上限是 4，剛好一致）。
   *
   * 回傳 HTML 字串，不直接改 DOM —— 呼叫端決定要塞哪裡。 */
  function tcy(text, opts) {
    var max = (opts && opts.max) || 4;
    var out = '';
    var s = String(text == null ? '' : text);
    var re = /[0-9]+/g;
    var last = 0;
    var m;
    while ((m = re.exec(s)) !== null) {
      out += esc(s.slice(last, m.index));
      if (m[0].length <= max) {
        out += '<span class="tc-tcy">' + esc(m[0]) + '</span>';
      } else {
        /* 太長就整段側躺，不合成 */
        out += '<span class="tc-sideways">' + esc(m[0]) + '</span>';
      }
      last = m.index + m[0].length;
    }
    out += esc(s.slice(last));
    return out;
  }

  /* ---------- 2. ルビ ----------
   * 把「親字（よみ）」的寫法轉成真正的 ruby 標記。
   *
   * 🔴 用全角括號（）而非半角 () —— 日文文本裡半角括號是真的括號，
   *   拿它當標記語法會把正常的括號內容也吃掉。
   *   ⚠ 這是我選的約定，不是規格；README 有寫清楚，
   *     使用者可以用 opts.pattern 換掉。
   *
   * 🔴 產生 <rp> 後備括號：不支援 ruby 的環境（純文字輸出、
   *   舊版閱讀器、複製貼上）會顯示「親字(よみ)」而不是「親字よみ」
   *   —— 少了它，複製出來的文字會把注音混進本文。 */
  function ruby(text, opts) {
    var re = (opts && opts.pattern) || /([\u3040-\u30ff\u4e00-\u9fff]+)（([^）]+)）/g;
    var s = String(text == null ? '' : text);
    var out = '';
    var last = 0;
    var m;
    while ((m = re.exec(s)) !== null) {
      out += esc(s.slice(last, m.index));
      out += '<ruby>' + esc(m[1]) +
             '<rp>(</rp><rt>' + esc(m[2]) + '</rt><rp>)</rp>' +
             '</ruby>';
      last = m.index + m[0].length;
    }
    out += esc(s.slice(last));
    return out;
  }

  /* ---------- 2b. 內容層的組合 ----------
   * 🔴 不可以寫成 `tcy(ruby(s))` —— ruby() 回傳的是 HTML，
   *   再丟給 tcy() 會被 esc() 逃脫成 &lt;ruby&gt;，
   *   畫面上直接出現標籤原文。
   *   ⚠ 初稿的 columnPage() 就是這樣寫的，語法檢查與 lint 全過，
   *     只有真的呼叫元件才看得到（正是 check-bundles.mjs 存在的理由）。
   *
   * 正解：**一次掃描，兩種標記一起產生** ——
   * 先用 ruby 的規則切出區段，非 ruby 的區段才跑 tcy。
   * 這樣每個字元只被 esc() 一次。 */
  function inline(text, opts) {
    var re = (opts && opts.pattern) || /([\u3040-\u30ff\u4e00-\u9fff]+)（([^）]+)）/g;
    var s = String(text == null ? '' : text);
    var out = '';
    var last = 0;
    var m;
    re.lastIndex = 0;
    while ((m = re.exec(s)) !== null) {
      /* ruby 之外的部分才做縦中横 */
      out += tcy(s.slice(last, m.index), opts);
      out += '<ruby>' + esc(m[1]) +
             '<rp>(</rp><rt>' + esc(m[2]) + '</rt><rp>)</rp>' +
             '</ruby>';
      last = m.index + m[0].length;
    }
    out += tcy(s.slice(last), opts);
    return out;
  }

  /* ---------- 3. 傍点 ----------
   * 把指定字串包成傍点標記。
   * 🔴 用 <span> 不用 <em>：<em> 的語意是「語氣強調」，
   *   而傍点在日文裡也用於「專有名詞」「引用」等非強調用途。
   *   要語氣強調時呼叫端自己用 <em class="tc-em">。 */
  function emphasize(text, target, variant) {
    var cls = 'tc-em';
    if (variant === 'open') cls = 'tc-em tc-em--open';
    else if (variant === 'term') cls = 'tc-em tc-em--term';
    var s = String(text == null ? '' : text);
    if (!target) return esc(s);
    var i = s.indexOf(target);
    if (i < 0) return esc(s);
    return esc(s.slice(0, i)) +
           '<span class="' + cls + '">' + esc(target) + '</span>' +
           esc(s.slice(i + target.length));
  }

  /* ---------- 4. 直排容器的滾輪映射 ----------
   * 🔴 直排區塊的溢出是**水平**的（overflow-x），
   *   但使用者的滾輪是垂直的。瀏覽器不會自動映射，
   *   所以不處理的話：滾輪一轉，整個頁面往下滾，直排內容不動。
   *
   * ⚠ 這是行為不是樣式，所以歸 JS。但它**不改 writing-mode**。
   *
   * 🔴 必須尊重 prefers-reduced-motion：那個偏好的其中一個理由是
   *   前庭系統敏感，而「滾輪往下、畫面往左」正是會誘發不適的映射。
   *   所以偏好開啟時直接不接管，讓瀏覽器原生行為走。 */
  function enableWheelScroll(el) {
    if (!el) return function () {};
    if (global.matchMedia &&
        global.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return function () {};
    }
    function onWheel(e) {
      /* 已經是橫排了就不接管 —— 書寫方向的真相在 CSS，這裡只讀不寫 */
      var wm = global.getComputedStyle(el).writingMode;
      if (!wm || wm.indexOf('vertical') !== 0) return;
      /* 使用者本來就在做水平捲動（觸控板兩指橫滑）→ 不干擾 */
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      /* 🔴 vertical-rl 的閱讀方向是右→左，所以「往下滾」＝往左＝
         scrollLeft 減少。這個正負號如果寫反，滾輪會把使用者
         推向已經讀過的內容，而且不報錯。 */
      var before = el.scrollLeft;
      el.scrollLeft -= e.deltaY;
      /* 只有真的捲動了才吃掉事件 —— 到底了要讓頁面接手，
         否則使用者卡在區塊裡滾不出去。 */
      if (el.scrollLeft !== before) e.preventDefault();
    }
    el.addEventListener('wheel', onWheel, { passive: false });
    return function () { el.removeEventListener('wheel', onWheel); };
  }

  /* ---------- 5. 元件：書籍卡 ----------
   * 🔴 書脊色用 `--tc-spine` 這個獨立變數，**不要**用
   *   `style="--tc-series-bun: var(--tc-series-jr)"` 去影子覆蓋 ——
   *   那會讓「bun」這個名字在某些卡片上指向別的色，
   *   於是變數名不再代表它的語意，除錯時完全看不出來。 */
  function card(o) {
    o = o || {};
    var series = String(o.series || 'bun');
    /* 只允許白名單內的叢書名 —— 否則字串會被塞進 style 屬性 */
    if (!/^[a-z]+$/.test(series)) series = 'bun';
    var inkTag = o.tagInk ? ' tc-tag--ink' : '';
    if (o.tagOutline) inkTag = ' tc-tag--outline';
    var h = '<article class="tc-card' + (o.spine === false ? '' : ' tc-card--spine') + '"' +
            ' style="--tc-spine: var(--tc-series-' + series + ');' +
            ' --tc-tag-bg: var(--tc-series-' + series + ')">';
    if (o.tag) {
      h += '<span class="tc-tag' + inkTag + '">' + esc(o.tag) + '</span>';
    }
    h += '<h3 class="tc-card__title">' + inline(o.title || '') + '</h3>';
    if (o.meta) h += '<p class="tc-card__meta">' + inline(o.meta) + '</p>';
    h += '</article>';
    return h;
  }

  /* ---------- 6. 元件：直排區塊標題 ----------
   * 對應原站 #specialSite / #seriesSite / #webmagazine 的 h2 + p。 */
  function sectionTitle(o) {
    o = o || {};
    var h = '<div class="tc-section">';
    h += '<h2 class="tc-section-title">' + esc(o.title || '') + '</h2>';
    if (o.sub) h += '<p class="tc-section-sub">' + inline(o.sub) + '</p>';
    h += '</div>';
    return h;
  }

  /* ---------- 7. 元件：直排欄文 ----------
   * 段落陣列 → 直排的多欄頁面。
   * 🔴 每段都跑過 ruby() 與 tcy() —— 那是這份 bundle 的內容層語言，
   *   漏掉的話使用者拿到的直排裡數字會一個一行。 */
  function columnPage(paragraphs, o) {
    o = o || {};
    var h = '<div class="tc-column-page"' +
            (o.id ? ' id="' + esc(o.id) + '"' : '') + '>';
    var list = paragraphs || [];
    for (var i = 0; i < list.length; i++) {
      h += '<p' + (i === 0 ? '' : ' class="tc-indent"') + '>' +
           inline(list[i]) + '</p>';
    }
    h += '</div>';
    return h;
  }

  /* ---------- 8. 自我防線 ----------
   * 🔴 這份 bundle 的主張是「書寫方向的真相只在 CSS」。
   *   這個函式把它變成可執行的斷言，而不是註解裡的承諾。
   *
   * ⚠ 它檢查的是 **inline style 上的 writing-mode**，
   *   因為那是 JS 唯一能繞過 CSS 的途徑。 */
  function assertNoWritingModeChange(fn, root) {
    var scope = root || (global.document && global.document.body);
    function snap() {
      if (!scope) return '';
      var all = scope.querySelectorAll('*');
      var out = [];
      for (var i = 0; i < all.length; i++) {
        out.push(all[i].style ? (all[i].style.writingMode || '') : '');
      }
      return out.join('\u0001');
    }
    var before = snap();
    var r = fn();
    var after = snap();
    if (before !== after) {
      throw new Error(
        'TategakiColumn: 有程式用 inline style 改了 writing-mode —— ' +
        '本 bundle 的主張是書寫方向只由 CSS 決定，' +
        '兩個真相來源會讓窄螢幕的 media query 失效。');
    }
    return r;
  }

  global.TategakiColumn = {
    tcy: tcy,
    ruby: ruby,
    inline: inline,
    emphasize: emphasize,
    enableWheelScroll: enableWheelScroll,
    card: card,
    sectionTitle: sectionTitle,
    columnPage: columnPage,
    assertNoWritingModeChange: assertNoWritingModeChange
  };
})(typeof window !== 'undefined' ? window : this);
