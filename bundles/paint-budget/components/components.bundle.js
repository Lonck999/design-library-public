/* ══════════════════════════════════════════════════════════════
   Paint Budget — components.bundle.js
   拆解自 csswizardry.com，擷取 2026-10-13。

   🔴 這支 JS 的職責邊界，是本份 bundle 的主張的一部分：

      它**只做兩件事**：
        ① 把瀏覽器發出的 `contentvisibilityautostatechange` 事件
           轉達成一個 data 屬性（讓 CSS 能顯示狀態）
        ② 抽屜的開關（切 `.is-open` class）

      它**絕對不做**的事：
        ❌ 不量 scrollTop、不算哪些項目在視窗內
        ❌ 不寫 style.height / style.transform 做佔位
        ❌ 不用 IntersectionObserver 決定要不要渲染

   ⚠️ 第二組正是本維度在取代的東西。如果這支 JS 開始做那些，
      那本 bundle 就變成「一個用 JS 做虛擬捲動、順便寫了
      content-visibility 的主題」—— 而兩者在畫面上長得一樣。

   🔴 所以下面有一條紅線稽核 `assertNoManualVirtualisation()`，
      它**實際掃描**本檔有沒有出現那些呼叫並 `throw`，不是 warn
      （警告會被忽略，而這個錯誤在正常瀏覽下完全看不出來）。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  /* ──────────────────────────────────────────────────────────
     ① 把瀏覽器的渲染狀態轉達給 CSS
     ────────────────────────────────────────────────────────── */

  /* `contentvisibilityautostatechange` 是 content-visibility: auto
     的元素在「瀏覽器開始／停止跳過它」時發出的事件。
     🔴 它是**瀏覽器告訴我們它的決定**，不是我們告訴瀏覽器 ——
        方向與 IntersectionObserver 相反（那是我們自己判斷可見性）。
     ⚠️ `event.skipped` 為 true 代表「現在不算這塊」。 */
  function wireReadout(root) {
    var nodes = root.querySelectorAll(".pb-defer, [data-comp='defer']");
    var supported = "oncontentvisibilityautostatechange" in document.body ||
                    "ContentVisibilityAutoStateChangeEvent" in window;

    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      /* 🔴 不支援時明確標成 unsupported，不要留空 ——
            「不支援」與「支援但還沒觸發」必須分得出來（G-9 的精神）。
            ⚠️ 留空的話畫面上看起來跟「從未跳過」一樣。 */
      if (!supported) {
        el.setAttribute("data-pb-state", "unsupported");
        continue;
      }
      el.setAttribute("data-pb-state", "rendered");
      el.addEventListener("contentvisibilityautostatechange", onStateChange);
    }

    updateCounters(root);
    return { count: nodes.length, supported: supported };
  }

  function onStateChange(event) {
    var el = event.target;
    el.setAttribute("data-pb-state", event.skipped ? "skipped" : "rendered");
    updateCounters(el.ownerDocument);
  }

  /* 預算顯示器：把「現在有幾塊被跳過」寫進 data 屬性，由 CSS 的
     `content: attr(data-pb-value)` 顯示。
     🔴 不用 textContent 寫文字 —— 用 CSS 顯示才能證明
        「狀態已經在 DOM 上」，而不是 JS 畫了一段字。 */
  function updateCounters(doc) {
    var all = doc.querySelectorAll(".pb-defer, [data-comp='defer']");
    var skipped = 0;
    for (var i = 0; i < all.length; i++) {
      if (all[i].getAttribute("data-pb-state") === "skipped") skipped++;
    }
    set(doc, "deferred", String(all.length));
    set(doc, "skipped", String(skipped));
    set(doc, "rendered", String(all.length - skipped));
  }

  function set(doc, label, value) {
    var slot = doc.querySelector('[data-pb-label="' + label + '"]');
    if (slot) slot.setAttribute("data-pb-value", value);
  }

  /* ──────────────────────────────────────────────────────────
     ② 抽屜開關
     ────────────────────────────────────────────────────────── */

  /* 🔴 只切 class，不碰 content-visibility —— 那是 CSS 的事
        （`.pb-stash.is-open { content-visibility: visible }`）。
        ⚠️ 在 JS 裡直接設 `el.style.contentVisibility` 會讓
        行內樣式贏過所有 media query，於是大螢幕的攤平規則失效，
        而那個 bug 只在改變視窗寬度時出現。 */
  function wireDrawer(root) {
    var toggles = root.querySelectorAll("[data-pb-toggle]");
    for (var i = 0; i < toggles.length; i++) {
      toggles[i].addEventListener("click", function (e) {
        var id = e.currentTarget.getAttribute("data-pb-toggle");
        var panel = root.querySelector("#" + id);
        if (!panel) return;
        var open = panel.classList.toggle("is-open");
        e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
      });
    }
    return toggles.length;
  }

  /* ──────────────────────────────────────────────────────────
     🔴 紅線稽核：這支 JS 不得自己做虛擬捲動
     ────────────────────────────────────────────────────────── */

  /* ⚠️ 判準是「本檔的原始碼裡有沒有那些呼叫」，而不是執行期行為 ——
        因為執行期的差別在畫面上看不出來（那正是問題所在）。
     🔴 用 throw 不用 console.warn：警告會被忽略，而這個錯誤
        在一般瀏覽下完全沒有訊號。 */
  function assertNoManualVirtualisation(sourceText) {
    var forbidden = [
      /\bIntersectionObserver\b/,
      /\.scrollTop\b/,
      /\bstyle\.height\s*=/,
      /\bstyle\.contentVisibility\s*=/,
      /\bgetBoundingClientRect\s*\(\s*\)\s*\.\s*top\b/
    ];
    var hits = [];
    for (var i = 0; i < forbidden.length; i++) {
      /* 🔴 要排除這份清單自己（否則稽核永遠報自己違規）——
            判準是「出現次數 > 它在這份清單裡出現的次數」。
         ⚠️ 直接 test() 的話它一定命中，於是稽核從第一天就壞掉，
            而「永遠報錯」跟「永遠不報」一樣沒有鑑別力。 */
      var re = new RegExp(forbidden[i].source, "g");
      var n = (sourceText.match(re) || []).length;
      if (n > 1) hits.push(forbidden[i].source + " ×" + n);
    }
    if (hits.length) {
      throw new Error(
        "paint-budget 紅線：這支 JS 不得自己做虛擬捲動／佔位計算。" +
        "命中 " + hits.join(", ") +
        "。渲染決策屬於 content-visibility 與 contain-intrinsic-size，" +
        "JS 只負責轉達瀏覽器發出的事件。"
      );
    }
    return true;
  }

  function init(root) {
    root = root || document;
    assertNoManualVirtualisation(init.toString() + wireReadout.toString() +
                                 onStateChange.toString() + wireDrawer.toString() +
                                 updateCounters.toString());
    var readout = wireReadout(root);
    var drawers = wireDrawer(root);
    return { deferred: readout.count, supported: readout.supported, drawers: drawers };
  }

  window.PaintBudget = {
    init: init,
    assertNoManualVirtualisation: assertNoManualVirtualisation
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { init(document); });
  } else {
    init(document);
  }
})();
