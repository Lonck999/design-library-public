/* CJK Measure — 元件庫
 * 拆解自 ics.media（擷取 2026-10-05，報告日 2026-10-06）
 *
 * ══════════════════════════════════════════════════════════════
 * 🔴 這份 bundle 的主張是「斷行交給 UA，作者不插手」，
 *    所以這個檔案最大的責任是**不要插手斷行**。
 *
 *    ⚠ 這是一個會反覆出現的誘惑：既然要「好的斷行」，
 *      寫一支 JS 去量文字寬度、插 <wbr>、或呼叫斷詞 API
 *      看起來是最直接的作法 —— **而那正是這份 bundle 要取代的東西**。
 *      JS 斷詞的問題：① 內容一改就要重跑 ② 換語言失效
 *      ③ 使用者改字級時全部錯位 ④ 螢幕閱讀器會讀到插進去的標記。
 *
 * 🔴 所以這裡只做 CSS 表達不了的三件事：
 *
 *    1. **lang 屬性缺失的偵測** ——
 *       整套規則靠 :lang() 分派，沒有 lang 就全部靜默失效，
 *       而且畫面不壞、不報錯。CSS 選不到「缺少某個屬性的祖先」。
 *    2. **auto-phrase 不支援時的降級告知** ——
 *       @supports 能做樣式降級，但不能告訴開發者「你以為開著的功能沒開」。
 *    3. **行寬量測輔助** ——
 *       「一行幾個全角字」要讀 computed 的 font-size 與容器寬度才算得出來，
 *       CSS 沒有辦法把這個數字顯示給人看。
 *
 * 🔴 每一個函式的紅線：**不得改動任何元素的 word-break / line-break /
 *    text-wrap / overflow-wrap，也不得插入 <wbr>、&shy; 或零寬字元。**
 *    斷行由 CSS 與 UA 決定，JS 只做偵測與回報。
 *    `assertNoLineBreakMutation()` 在檔尾實際檢查這件事。
 *
 * ⚠ 為什麼這條紅線重要：如果 JS 可以設 word-break，
 *   那麼「這段文字怎麼斷」就有兩個真相來源（CSS 的 :lang() 分派與 JS），
 *   而換語言時 CSS 那條會變、JS 設的行內樣式不會變 ——
 *   於是日文規則留在英文段落上，而且不報錯。
 * ══════════════════════════════════════════════════════════════
 */
(function (global) {
  'use strict';

  /* 本 bundle 會碰到的斷行相關屬性 —— 紅線檢查用 */
  var LINE_BREAK_PROPS = [
    'wordBreak', 'lineBreak', 'textWrap', 'textWrapStyle',
    'overflowWrap', 'wordWrap', 'hyphens', 'textSpacingTrim', 'textAutospace'
  ];

  /* ---------- 0. 小工具 ---------- */

  function toArray(x) {
    return Array.prototype.slice.call(x || []);
  }

  /* 往上找最近一個有 lang 的祖先（含自己）。
     ⚠ 不可用 el.lang —— 那只讀自己身上的屬性，
       而 :lang() 是**繼承**的，寫在 <html> 上整頁都算。 */
  function effectiveLang(el) {
    var node = el;
    while (node && node.nodeType === 1) {
      var v = node.getAttribute && node.getAttribute('lang');
      if (v) return { lang: v, from: node };
      node = node.parentElement;
    }
    return { lang: null, from: null };
  }

  /* ---------- 1. lang 屬性缺失偵測 ----------
   * 🔴 這是本 bundle 唯一真正的「靜默失效」點。
   *    .cm-phrase 沒有生效時畫面完全正常，只是斷行退回 UA 預設 ——
   *    而那個差別要並排比對才看得出來。
   *
   * 回傳有問題的元素清單，不自動修 ——
   * ⚠ 自動補 lang 是錯的：我不知道那段文字是什麼語言，
   *   猜錯會讓 UA 用錯誤的語言規則去斷行，比沒有 lang 更糟。
   */
  function auditLang(root) {
    root = root || document;
    var scoped = toArray(root.querySelectorAll(
      '.cm-root, .cm-phrase, .cm-article, [class*="cm-"]'
    ));
    var problems = [];

    scoped.forEach(function (el) {
      var r = effectiveLang(el);
      if (!r.lang) {
        problems.push({
          el: el,
          reason: 'no-lang',
          message: '這個元素與它的所有祖先都沒有 lang 屬性 —— ' +
                   ':lang() 分派的規則（auto-phrase / palt / pretty）全部不會生效。'
        });
      }
    });

    /* 🔴 另一種形狀：有 lang 但值不是本 bundle 處理的語言。
       不算錯誤，但要讓人知道「日文那套不會套上去」。*/
    var unknown = [];
    scoped.forEach(function (el) {
      var r = effectiveLang(el);
      if (!r.lang) return;
      var base = String(r.lang).toLowerCase().split('-')[0];
      if (base !== 'ja' && base !== 'en') {
        unknown.push({ el: el, lang: r.lang });
      }
    });

    return { problems: problems, unknownLang: unknown, scanned: scoped.length };
  }

  /* ---------- 2. 支援度回報 ----------
   * @supports 能做樣式降級，但不能告訴開發者
   * 「你以為開著的功能在這個瀏覽器上沒開」。
   *
   * 🔴 每一項都用 CSS.supports 實問，不查 UA 字串 ——
   *    UA 嗅探會在下一版瀏覽器上靜默失準。
   */
  function supportReport() {
    var has = function (prop, value) {
      try { return global.CSS && CSS.supports(prop, value); }
      catch (e) { return false; }
    };
    return {
      autoPhrase:      has('word-break', 'auto-phrase'),
      lineBreakStrict: has('line-break', 'strict'),
      textWrapPretty:  has('text-wrap', 'pretty'),
      textSpacingTrim: has('text-spacing-trim', 'trim-start'),
      textAutospace:   has('text-autospace', 'normal'),
      lightDark:       has('color', 'light-dark(#000, #fff)'),
      /* 對照組：一定是 true。若這個都 false 代表 CSS.supports 本身不能用，
         上面那些 false 就不代表「不支援」而是「問不到」。 */
      _control:        has('display', 'grid')
    };
  }

  /* ---------- 3. 行寬量測（一行幾個全角字）----------
   * 🔴 日文排版在意的是「一行幾個字」不是「幾個 px」。
   *    這個數字要讀 computed 的 font-size 與容器內容寬度才算得出來。
   *
   * ⚠ 用實際量測而不是「字級 ÷ 2」：
   *   全角字的字身不一定剛好等於 font-size（palt 會改變實際推進量），
   *   所以用一個離屏的全角字去量真實寬度。
   */
  function measureChars(el) {
    if (!el) return null;
    var cs = global.getComputedStyle(el);
    var probe = document.createElement('span');
    probe.textContent = '日';
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText =
      'position:absolute;left:-9999px;top:0;white-space:pre;' +
      'font-family:' + cs.fontFamily + ';' +
      'font-size:' + cs.fontSize + ';' +
      'font-weight:' + cs.fontWeight + ';' +
      'letter-spacing:' + cs.letterSpacing + ';' +
      'font-feature-settings:' + cs.fontFeatureSettings + ';';
    document.body.appendChild(probe);
    var charW = probe.getBoundingClientRect().width;
    probe.parentNode.removeChild(probe);

    var box = el.getBoundingClientRect();
    var inner = box.width
      - parseFloat(cs.paddingLeft || 0) - parseFloat(cs.paddingRight || 0)
      - parseFloat(cs.borderLeftWidth || 0) - parseFloat(cs.borderRightWidth || 0);

    return {
      charWidth: Math.round(charW * 100) / 100,
      contentWidth: Math.round(inner * 100) / 100,
      charsPerLine: charW > 0 ? Math.floor(inner / charW) : null,
      /* 日本語の組版では一行 20〜45 字が読みやすいとされる */
      withinComfortRange: charW > 0
        ? (Math.floor(inner / charW) >= 20 && Math.floor(inner / charW) <= 45)
        : null
    };
  }

  /* ---------- 4. 診斷報告（把上面三個合起來）----------
   * 給開發者在 console 看的，不改動任何 DOM 樣式。
   */
  function diagnose(root) {
    root = root || document;
    var langAudit = auditLang(root);
    var support = supportReport();
    var measureTargets = toArray(root.querySelectorAll('.cm-measure, .cm-measure-narrow, .cm-article'));

    return {
      lang: langAudit,
      support: support,
      measures: measureTargets.map(function (el) {
        return { el: el, metrics: measureChars(el) };
      }),
      /* 🔴 最重要的一行：主張到底有沒有生效 */
      claimActive: langAudit.problems.length === 0 && support.autoPhrase === true
    };
  }

  /* ---------- 5. 🔴 紅線檢查：這個檔案有沒有動過斷行 ----------
   * 在真實頁面上跑，確認本模組沒有在任何元素上留下
   * 行內的斷行樣式，也沒有插入斷行用的標記字元。
   *
   * ⚠ 判準是「行內樣式」與「標記字元」兩件事都要查 ——
   *   只查 style 的話，插 <wbr> 的作法會整個溜過去。
   */
  function assertNoLineBreakMutation(root) {
    root = root || document;
    var violations = [];

    toArray(root.querySelectorAll('[style]')).forEach(function (el) {
      LINE_BREAK_PROPS.forEach(function (prop) {
        if (el.style[prop]) {
          violations.push({
            el: el, kind: 'inline-style', prop: prop, value: el.style[prop]
          });
        }
      });
    });

    /* 插入式斷行標記：<wbr>、軟連字號、零寬空格 */
    if (root.querySelectorAll('wbr').length) {
      violations.push({
        el: root.querySelector('wbr'), kind: 'wbr',
        count: root.querySelectorAll('wbr').length
      });
    }
    var html = (root.body || root).innerHTML || '';
    ['\u00AD', '\u200B'].forEach(function (ch) {
      if (html.indexOf(ch) >= 0) {
        violations.push({
          kind: 'invisible-break-char',
          char: ch === '\u00AD' ? 'U+00AD soft hyphen' : 'U+200B zero-width space'
        });
      }
    });

    return { ok: violations.length === 0, violations: violations };
  }

  /* ---------- 匯出 ---------- */
  var CjkMeasure = {
    version: '0.1.0',
    effectiveLang: effectiveLang,
    auditLang: auditLang,
    supportReport: supportReport,
    measureChars: measureChars,
    diagnose: diagnose,
    assertNoLineBreakMutation: assertNoLineBreakMutation
  };

  if (typeof module === 'object' && module.exports) module.exports = CjkMeasure;
  else global.CjkMeasure = CjkMeasure;

})(typeof window !== 'undefined' ? window : globalThis);
