/* ══════════════════════════════════════════════════════════════
   Chain Brake — 元件行為
   拆解自 heroui.com，擷取 2026-10-10。
   風格分類 scroll-boundary —— 第 1 份（1/2）

   🔴 這一份 bundle 的機制**全部在 CSS 裡**，所以這支 JS 很小。
      它只做三件 CSS 做不到的事：

      ① 把容器實際算出來的邊界值讀出來回報（給開發者 debug 用）
      ② 🔴 **稽核「宣告了邊界卻不可捲」的元素** —— 本 bundle 最重要的檢查
      ③ 產生示範用的 HTML 片段（check-bundles 要求的元件 API）

   🔴 **最重要的紅線：任何函式都不得用 JS 攔捲動事件或補償版面。**

      如果這支 JS 開始寫
        el.addEventListener('wheel', e => e.preventDefault())
      或
        body.style.paddingRight = (innerWidth - clientWidth) + 'px'
      這份 bundle 的主張就自相矛盾了 ——
      整份在講「這兩件事 CSS 自己做得到」，而 JS 攔事件就是把它搶回來。

      而且那兩個做法都是**靜默壞掉**的典型：
        · preventDefault 在 passive listener 下無效（iOS Safari）
          ⇒ 開發機上正常、手機上完全沒作用
        · innerWidth - clientWidth 在 overlay scrollbar 的平台量到 0
          ⇒ macOS / 行動裝置上那段補償永遠是 0，但程式碼看起來很合理

      `assertNoJsScrollHacks()` 實際掃描並 **throw 不是 warn** ——
      警告會被忽略，而這兩個錯誤在開發機上都看不出來。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var NS = "cb";

  /* ── 讀出容器實際的邊界值 ─────────────────────────────────────
     🔴 這是**唯讀**的：它回報 CSS 已經決定好的結果，
        不做任何判斷、不改任何樣式。

     🔴 回報 scrollable 是關鍵：`overscroll-behavior` 寫在**不可捲**的
        元素上完全沒有效果（捲動鏈不經過它），而靜態看 CSS 看不出來。 */
  function readBoundary(el) {
    if (!el || !el.ownerDocument) return null;
    var win = el.ownerDocument.defaultView ||
              (typeof window !== "undefined" ? window : null);
    if (!win || !win.getComputedStyle) return null;
    var cs = win.getComputedStyle(el);
    return {
      overscrollBehavior: cs.overscrollBehavior || cs.getPropertyValue("overscroll-behavior"),
      overscrollBehaviorX: cs.getPropertyValue("overscroll-behavior-x"),
      overscrollBehaviorY: cs.getPropertyValue("overscroll-behavior-y"),
      overflowAnchor: cs.getPropertyValue("overflow-anchor"),
      scrollbarGutter: cs.getPropertyValue("scrollbar-gutter"),
      scrollbarWidth: cs.getPropertyValue("scrollbar-width"),
      scrollPaddingBlockStart: cs.getPropertyValue("scroll-padding-block-start"),
      overflow: cs.overflow,
      /* 🔴 宣告有沒有效，看這兩個 */
      scrollable: {
        vertical: el.scrollHeight > el.clientHeight + 1,
        horizontal: el.scrollWidth > el.clientWidth + 1,
        scrollHeight: el.scrollHeight,
        clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth
      }
    };
  }

  /* ── 🔴 本份專屬的稽核：宣告了邊界卻不可捲 ───────────────────────
     找出所有 `overscroll-behavior` 非 auto 的元素，
     回報哪些其實**不可捲** —— 那些宣告是裝飾性的、沒有任何效果。

     ⚠️ 這不一定是 bug：一個容器可能在內容變多時才變成可捲
        （本 bundle 的 .cb-feed 就是），所以回報而不是 throw。
        🔴 但它必須**被看得見** —— 不然「寫了但沒效果」會永遠靜默。

     ⚠️ 判準刻意不含 `overflow-anchor`：
        `overflow-anchor: none` 的正確用法就是放在**不可捲的 sentinel**
        上（它是在說「我不可以當錨」），拿同一把尺量會把正確用法報成錯。 */
  function auditInertDeclarations(root) {
    var doc = (root && root.ownerDocument) || root ||
              (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.querySelectorAll) return null;
    var scope = (root && root.querySelectorAll) ? root : doc;
    var win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win || !win.getComputedStyle) return null;

    var all = scope.querySelectorAll("*");
    var declared = [];
    var inert = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      var cs = win.getComputedStyle(el);
      var ob = (cs.getPropertyValue("overscroll-behavior-y") || "").trim();
      var obx = (cs.getPropertyValue("overscroll-behavior-x") || "").trim();
      var hasDecl = (ob && ob !== "auto") || (obx && obx !== "auto");
      if (!hasDecl) continue;
      var canScroll = el.scrollHeight > el.clientHeight + 1 ||
                      el.scrollWidth > el.clientWidth + 1;
      var row = {
        selector: describe(el),
        overscrollY: ob,
        overscrollX: obx,
        scrollable: canScroll
      };
      declared.push(row);
      if (!canScroll) inert.push(row);
    }
    return {
      declaredCount: declared.length,
      inertCount: inert.length,
      declared: declared,
      inert: inert
    };
  }

  function describe(el) {
    var s = el.tagName.toLowerCase();
    if (el.id) s += "#" + el.id;
    var cls = (typeof el.className === "string" ? el.className : "").trim();
    if (cls) s += "." + cls.split(/\s+/).slice(0, 3).join(".");
    return s;
  }

  /* ── 🔴 紅線稽核：JS 不准攔捲動、不准補償版面 ─────────────────── */
  function assertNoJsScrollHacks(root) {
    var doc = (root && root.ownerDocument) || root ||
              (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.querySelectorAll) return true;
    var scope = (root && root.querySelectorAll) ? root : doc;
    var bad = [];

    /* ① inline handler 裡出現 preventDefault —— 攔手勢的典型形狀 */
    var handlers = scope.querySelectorAll(
      "[onwheel], [ontouchmove], [onscroll], [onmousewheel]");
    for (var i = 0; i < handlers.length; i++) {
      var h = handlers[i];
      var src = (h.getAttribute("onwheel") || "") +
                (h.getAttribute("ontouchmove") || "") +
                (h.getAttribute("onscroll") || "") +
                (h.getAttribute("onmousewheel") || "");
      if (/preventDefault/.test(src)) {
        bad.push(describe(h) + " 的 inline handler 呼叫了 preventDefault");
      }
    }

    /* ② body / html 上有 inline 的 padding-right 或 margin-right
          —— 那是「量捲軸寬度再補回來」的痕跡。
       🔴 要擋的是 inline style（JS 寫上去的），不是樣式表裡的值。 */
    var docEl = doc.documentElement;
    var body = doc.body;
    [docEl, body].forEach(function (el) {
      if (!el || !el.style) return;
      var pr = el.style.paddingRight || el.style.marginRight ||
               el.style.paddingInlineEnd || el.style.marginInlineEnd;
      if (pr && pr !== "0px" && pr !== "0") {
        bad.push(describe(el) + " 有 inline 的右側補償 " + pr +
                 "（捲軸寬度補償應交給 scrollbar-gutter）");
      }
    });

    /* ③ body 上有 inline 的 overflow:hidden
          —— 「開 modal 時鎖住背景捲動」的舊做法。
       ⚠️ 它會讓 body 的 scrollTop 歸零，關掉 modal 後閱讀位置整個丟失。 */
    if (body && body.style && /hidden/.test(body.style.overflow || "")) {
      bad.push("body 有 inline 的 overflow:hidden（鎖背景捲動應靠 " +
               "overscroll-behavior: contain，它不會丟失閱讀位置）");
    }

    if (bad.length) {
      throw new Error(
        "[chain-brake] 偵測到 JS 介入捲動：\n  - " + bad.join("\n  - ") +
        "\n🔴 本 bundle 的主張是「邊界由 CSS 宣告」，" +
        "這些做法在開發機上看不出問題，但在 iOS 與 overlay scrollbar 平台上失效。");
    }
    return true;
  }

  /* ════════════════════════════════════════════════════════════
     示範用的 HTML 片段
     ════════════════════════════════════════════════════════════ */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  /* ⚠️ 參數可能是字串、物件或陣列（check-bundles 三種都會試），
     所以每個元件都要能吃最寬鬆的輸入。 */
  function opt(o) {
    if (o == null) return {};
    if (typeof o === "string") return { text: o };
    if (Array.isArray(o)) return { items: o };
    if (typeof o === "object") return o;
    return { text: String(o) };
  }

  function text(v, dflt) {
    if (v == null || v === "") return dflt == null ? "" : dflt;
    if (typeof v === "object") return dflt == null ? "" : dflt;
    return esc(v);
  }

  function listOf(v, dflt) {
    if (Array.isArray(v) && v.length) return v;
    return dflt;
  }

  function Button(o) {
    o = opt(o);
    var cls = "cb-btn";
    if (o.variant === "primary") cls += " cb-btn--primary";
    if (o.variant === "ghost") cls += " cb-btn--ghost";
    if (o.variant === "danger") cls += " cb-btn--danger";
    if (o.pill) cls += " cb-btn--pill";
    return '<button type="button" class="' + cls + '">' +
      text(o.text, "Button") + "</button>";
  }

  function Tag(o) {
    o = opt(o);
    return '<span class="cb-tag' + (o.accent ? " cb-tag--accent" : "") + '">' +
      text(o.text, "Tag") + "</span>";
  }

  function Card(o) {
    o = opt(o);
    return '<article class="cb-card">' +
      '<h3 class="cb-card__title">' + text(o.title, "Title") + "</h3>" +
      '<p class="cb-card__body">' + text(o.body || o.text, "Body text") + "</p>" +
      "</article>";
  }

  function Note(o) {
    o = opt(o);
    return '<p class="cb-note' + (o.warn ? " cb-note--warn" : "") + '">' +
      text(o.text, "Note") + "</p>";
  }

  /* 🔴 捲動容器：本 bundle 的主角。
     邊界 class 由參數決定，預設是 contain（原站 11 處的那個值）。 */
  function ScrollArea(o) {
    o = opt(o);
    var items = listOf(o.items, ["One", "Two", "Three", "Four", "Five",
                                 "Six", "Seven", "Eight", "Nine", "Ten"]);
    var cls = "cb-scroll-contain cb-scrollbar";
    if (o.axis === "x") cls = "cb-scroll-contain-x cb-scrollbar";
    if (o.shadow) cls = "cb-scroll-shadow";
    var gutter = o.gutter === "stable" ? ' data-cb-scrollbar-gutter="stable"' : "";
    var rows = items.map(function (it) {
      var label = (it && typeof it === "object") ? (it.text || it.label || "Item") : it;
      return '<div class="cb-feed__item">' + text(label, "Item") + "</div>";
    }).join("");
    return '<div class="' + cls + '"' + gutter +
      ' style="max-height:200px;display:grid;gap:8px;align-content:start;padding:12px">' +
      rows + "</div>";
  }

  /* 清單浮層：原站七種 popover 都帶 contain ＋ scroll-padding */
  function ListBox(o) {
    o = opt(o);
    var items = listOf(o.items, ["Alpha", "Bravo", "Charlie", "Delta",
                                 "Echo", "Foxtrot", "Golf", "Hotel"]);
    var rows = items.map(function (it, i) {
      var label = (it && typeof it === "object") ? (it.text || it.label || "Option") : it;
      return '<li class="cb-popover__item cb-listbox__option" role="option"' +
        (i === 0 ? ' aria-selected="true"' : "") + ">" +
        text(label, "Option") + "</li>";
    }).join("");
    return '<ul class="cb-popover cb-listbox cb-scrollbar" role="listbox"' +
      ' style="list-style:none;margin:0">' + rows + "</ul>";
  }

  /* 抽屜：head / body / foot 三段，只有 body 捲 */
  function Drawer(o) {
    o = opt(o);
    var paras = listOf(o.items, [
      "捲到這個區塊的底部之後，手勢不會傳給背後的頁面。",
      "那是因為這個元素帶著 overscroll-behavior: contain。",
      "沒有任何 JS 在攔 wheel 或 touchmove 事件。",
      "鍵盤的 PageDown 也照樣能用 —— 攔事件的做法會讓它失效。",
      "捲軸的外觀來自四個 token，切換主題時一起換。"
    ]);
    var body = paras.map(function (p) {
      var s = (p && typeof p === "object") ? (p.text || "") : p;
      return "<p>" + text(s, "Paragraph") + "</p>";
    }).join("");
    return '<section class="cb-drawer">' +
      '<header class="cb-drawer__head"><h3 class="cb-card__title">' +
      text(o.title, "Drawer") + "</h3></header>" +
      '<div class="cb-drawer__body cb-scroll-contain cb-scrollbar">' + body + "</div>" +
      '<footer class="cb-drawer__foot">' +
      Button({ text: "Cancel", variant: "ghost" }) +
      Button({ text: "Confirm", variant: "primary" }) +
      "</footer></section>";
  }

  /* 動態列表：示範軸②（sentinel 不可當錨點） */
  function Feed(o) {
    o = opt(o);
    var items = listOf(o.items, ["訊息 1", "訊息 2", "訊息 3", "訊息 4", "訊息 5"]);
    var rows = items.map(function (it) {
      var label = (it && typeof it === "object") ? (it.text || "Item") : it;
      return '<li class="cb-feed__item">' + text(label, "Item") + "</li>";
    }).join("");
    return '<ul class="cb-feed cb-scrollbar" style="list-style:none">' + rows +
      '<li class="cb-feed__sentinel">載入更多…（overflow-anchor: none）</li>' +
      "</ul>";
  }

  function Table(o) {
    o = opt(o);
    var rows = listOf(o.items, [
      ["dropdown__popover", "contain", "✓"],
      ["drawer__body", "contain", "✓"],
      ["select__popover", "contain", "✓"],
      ["modal__body--scroll-inside", "contain", "✓"]
    ]);
    var body = rows.map(function (r) {
      var cells = Array.isArray(r) ? r : [r && r.text ? r.text : String(r), "", ""];
      return "<tr>" + cells.map(function (c) {
        return "<td>" + text(c, "") + "</td>";
      }).join("") + "</tr>";
    }).join("");
    return '<div class="cb-table-wrap"><div class="cb-table-scroll cb-scrollbar">' +
      '<table class="cb-table"><thead><tr><th>選擇器</th>' +
      "<th>overscroll-behavior</th><th>可捲</th></tr></thead>" +
      "<tbody>" + body + "</tbody></table></div></div>";
  }

  /* 量測面板：JS 把 computed 值填進去（唯讀） */
  function BoundaryReadout(o) {
    o = opt(o);
    return '<dl class="cb-readout" data-comp="readout">' +
      "<dt>" + text(o.obLabel, "overscroll-behavior") + '</dt><dd data-cb="ob">—</dd>' +
      "<dt>" + text(o.gutterLabel, "scrollbar-gutter") + '</dt><dd data-cb="gutter">—</dd>' +
      "<dt>" + text(o.anchorLabel, "overflow-anchor") + '</dt><dd data-cb="anchor">—</dd>' +
      "<dt>" + text(o.scrollLabel, "真的可捲") + '</dt><dd data-cb="scrollable">—</dd>' +
      "</dl>";
  }

  /* 把量測面板接上某個容器（唯讀，不改樣式） */
  function bindReadout(panel, target) {
    var b = readBoundary(target);
    if (!panel || !b) return null;
    var set = function (k, v) {
      var el = panel.querySelector('[data-cb="' + k + '"]');
      if (el) el.textContent = v;
    };
    set("ob", b.overscrollBehaviorY || b.overscrollBehavior || "auto");
    set("gutter", b.scrollbarGutter || "auto");
    set("anchor", b.overflowAnchor || "auto");
    set("scrollable", (b.scrollable.vertical || b.scrollable.horizontal)
      ? "是（" + b.scrollable.scrollHeight + "/" + b.scrollable.clientHeight + "）"
      : "🔴 否 —— 宣告沒有效果");
    return b;
  }

  var api = {
    components: ["Button", "Tag", "Card", "Note", "ScrollArea", "ListBox",
                 "Drawer", "Feed", "Table", "BoundaryReadout"],
    Button: Button,
    Tag: Tag,
    Card: Card,
    Note: Note,
    ScrollArea: ScrollArea,
    ListBox: ListBox,
    Drawer: Drawer,
    Feed: Feed,
    Table: Table,
    BoundaryReadout: BoundaryReadout,
    /* 稽核與唯讀工具 */
    readBoundary: readBoundary,
    auditInertDeclarations: auditInertDeclarations,
    assertNoJsScrollHacks: assertNoJsScrollHacks,
    bindReadout: bindReadout
  };

  if (typeof window !== "undefined") window[NS] = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
