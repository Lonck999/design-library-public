/* ══════════════════════════════════════════════════════════════
   Gutter Hold — 元件行為
   拆解自 ant.design，擷取 2026-10-16。
   風格分類 scroll-boundary —— 第 2 份（2/2）

   🔴 這份 bundle 的機制**全部在 CSS 裡**，所以這支 JS 很小。
      它只做四件 CSS 做不到的事：

      ① 把容器實際算出來的邊界值讀出來回報（給開發者 debug 用）
      ② 🔴 稽核「宣告了邊界卻不可捲」的元素 —— 本維度的失敗模式 ①
      ③ 🔴 稽核「捲軸槽預留卻量不到效果」—— 本份專屬的檢查
      ④ 產生示範用的 HTML 片段（check-bundles 要求的元件 API）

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

   ⚠️ 與第 1 份（chain-brake）的 JS 高度相似是刻意的：
      同一個維度的稽核問題一樣，沒有理由各寫一套。
      🔴 但 ③ 是本份新增的 —— chain-brake 的原站沒有 stable，驗不到那件事。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var NS = "gh";

  /* ── 讀出容器實際的邊界值 ─────────────────────────────────────
     🔴 這是**唯讀**的：它回報 CSS 已經決定好的結果，
        不做任何判斷、不改任何樣式。

     ⚠️ 兩軸分開回報，不合併成一個值 ——
        本份的識別度正是「單軸」，合併就看不出來了
        （我自己在量測時踩過：只看 y 軸拿到 auto，差點判定沒生效）。 */
  function readBoundary(el) {
    if (!el) return null;
    var cs = getComputedStyle(el);
    var scrollableY = el.scrollHeight > el.clientHeight + 1;
    var scrollableX = el.scrollWidth > el.clientWidth + 1;
    return {
      overscrollX: cs.getPropertyValue("overscroll-behavior-x").trim(),
      overscrollY: cs.getPropertyValue("overscroll-behavior-y").trim(),
      scrollbarGutter: cs.getPropertyValue("scrollbar-gutter").trim(),
      scrollbarWidth: cs.getPropertyValue("scrollbar-width").trim(),
      scrollbarColor: cs.getPropertyValue("scrollbar-color").trim(),
      overflowAnchor: cs.getPropertyValue("overflow-anchor").trim(),
      overflowX: cs.overflowX,
      overflowY: cs.overflowY,
      scrollableX: scrollableX,
      scrollableY: scrollableY,
      /* 🔴 「宣告有效」的判準：那一軸真的可捲，宣告才有意義 */
      effectiveX: scrollableX && cs.getPropertyValue("overscroll-behavior-x").trim() !== "auto",
      effectiveY: scrollableY && cs.getPropertyValue("overscroll-behavior-y").trim() !== "auto",
      metrics: {
        scrollHeight: el.scrollHeight, clientHeight: el.clientHeight,
        scrollWidth: el.scrollWidth, clientWidth: el.clientWidth
      }
    };
  }

  function describe(el) {
    if (!el) return "(null)";
    var t = el.tagName.toLowerCase();
    var c = (el.className || "").toString().trim().split(/\s+/).slice(0, 2).join(".");
    return c ? t + "." + c : t;
  }

  /* ── ② 稽核「宣告了邊界卻不可捲」─────────────────────────────
     🔴 本維度的失敗模式 ①：`overscroll-behavior` 寫在不可捲的元素上
        **完全沒有效果**（捲動鏈根本不經過它），
        而 CSS 完全正確、畫面完全正常、沒有任何錯誤訊息。

     ⚠️ 回報而不 throw：「現在不可捲」可能只是內容暫時不夠長
        （本份 examples 的清單就是這樣），那不是錯誤。
        ⇒ 它是 debug 工具，判斷留給人。 */
  function auditInertDeclarations(root) {
    var scope = root || document;
    var inert = [];
    var ok = [];
    var nodes = scope.querySelectorAll(
      "[class*='" + NS + "-scroll'], [class*='" + NS + "-listbox']," +
      "[class*='" + NS + "-table-scroll'], [class*='" + NS + "-code-scroll']," +
      "[class*='" + NS + "-toast-layer'], [data-" + NS + "-gutter]"
    );
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var b = readBoundary(el);
      var declared =
        b.overscrollX !== "auto" || b.overscrollY !== "auto" ||
        b.scrollbarGutter !== "auto";
      if (!declared) continue;
      if (b.scrollableX || b.scrollableY) {
        ok.push({ el: describe(el), boundary: b });
      } else {
        inert.push({
          el: describe(el),
          why: "宣告了邊界（overscroll " + b.overscrollX + "/" + b.overscrollY +
               "、gutter " + b.scrollbarGutter + "）但此刻不可捲 " +
               "(" + b.metrics.scrollHeight + "/" + b.metrics.clientHeight + ")",
          boundary: b
        });
      }
    }
    return {
      total: nodes.length,
      effective: ok.length,
      inert: inert,
      /* 🔴 不要拿這個數字當「壞掉幾個」—— 內容不夠長也會進來 */
      note: inert.length
        ? "有 " + inert.length + " 個宣告此刻沒有作用對象。先確認是內容不夠長，" +
          "還是真的寫錯了元素（例如寫在 overflow:visible 的包裝層上）。"
        : "所有邊界宣告都落在真的可捲的元素上。"
    };
  }

  /* ── ③ 稽核「捲軸槽預留卻量不到效果」（本份專屬）───────────────
     🔴 `scrollbar-gutter: stable` 的 computed 值是 stable，
        不代表它真的有作用 —— 它只對**建立捲動容器**的元素有意義。
        寫在 `overflow: visible` 上時 computed 照樣是 stable，而效果是 0。

     ⚠️ 另一種量不到的情況是平台本身沒有實體捲軸
        （macOS 預設的 overlay scrollbar，寬度 0）——
        那時 stable 與 auto 的版面**完全相同**，
        🔴 而那不是壞掉，是這個平台不需要它。
        兩種情況必須分開回報，否則會把環境誤判成 bug。 */
  function auditGutter(root) {
    var scope = root || document;
    var probe = document.createElement("div");
    probe.style.cssText =
      "position:absolute;visibility:hidden;width:120px;height:60px;overflow-y:scroll";
    var inner = document.createElement("div");
    inner.style.height = "200px";
    probe.appendChild(inner);
    (scope.body || document.body).appendChild(probe);
    var physicalWidth = probe.offsetWidth - probe.clientWidth;
    probe.remove();

    var rows = [];
    var nodes = scope.querySelectorAll("[data-" + NS + "-gutter], [class*='" + NS + "-table-scroll']," +
      "[class*='" + NS + "-code-scroll'], [class*='" + NS + "-listbox']");
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var cs = getComputedStyle(el);
      var g = cs.getPropertyValue("scrollbar-gutter").trim();
      if (g === "auto") continue;
      var isScrollContainer = cs.overflowX !== "visible" || cs.overflowY !== "visible";
      rows.push({
        el: describe(el),
        gutter: g,
        isScrollContainer: isScrollContainer,
        /* 🔴 有效的條件：是捲動容器 **且** 平台有實體捲軸 */
        effective: isScrollContainer && physicalWidth > 0,
        why: !isScrollContainer
          ? "🔴 它不是捲動容器（overflow 兩軸都是 visible）⇒ gutter 沒有作用"
          : physicalWidth === 0
            ? "⚠️ 這個平台是 overlay scrollbar（實體寬度 0）⇒ stable 與 auto " +
              "的版面相同。這不是壞掉，是這裡不需要它。"
            : "有效（預留 " + physicalWidth + "px）"
      });
    }
    return {
      physicalScrollbarWidth: physicalWidth,
      overlayPlatform: physicalWidth === 0,
      declarations: rows,
      note: physicalWidth === 0
        ? "🔴 本平台的捲軸實體寬度是 0（overlay）—— 要驗 stable 的效果，" +
          "必須在有實體捲軸的環境量，或啟動瀏覽器時關掉 overlay scrollbar。"
        : "捲軸實體寬度 " + physicalWidth + "px，stable 的效果量得到。"
    };
  }

  /* ── 🔴 紅線稽核：throw 不是 warn ─────────────────────────────
     這份 bundle 的主張是「邊界由 CSS 宣告」。
     只要有人在這個頁面上用 JS 攔捲動或補償捲軸寬度，主張就自相矛盾。
     ⚠️ 用 throw 的理由：那兩個錯誤在開發機上都看不出來，
        警告會被忽略而測試照樣綠。 */
  function assertNoJsScrollHacks(root) {
    var scope = root || document;
    var found = [];

    var scripts = scope.querySelectorAll("script:not([src])");
    for (var i = 0; i < scripts.length; i++) {
      var src = scripts[i].textContent || "";
      if (/addEventListener\s*\(\s*["'](?:wheel|touchmove|mousewheel)["']/.test(src) &&
          /preventDefault/.test(src)) {
        found.push("用 JS 攔 wheel/touchmove 並 preventDefault —— " +
                   "iOS 的 passive listener 下無效，而且會卡住鍵盤捲動。" +
                   "改用 overscroll-behavior。");
      }
      if (/(?:innerWidth|outerWidth)\s*-\s*\w*\.?clientWidth/.test(src) ||
          /paddingRight\s*=\s*.*clientWidth/.test(src)) {
        found.push("用 innerWidth - clientWidth 量捲軸寬再補 padding —— " +
                   "overlay scrollbar 的平台量到 0，所以那段補償永遠是 0。" +
                   "改用 scrollbar-gutter: stable。");
      }
    }

    /* inline style 上的手動補償也算（它更難被發現） */
    var padded = scope.querySelectorAll("[style*='padding-right']");
    for (var j = 0; j < padded.length; j++) {
      var el = padded[j];
      if (el === document.body || el === document.documentElement) {
        found.push("body/html 的 inline style 有 padding-right —— " +
                   "那是手動捲軸補償的指紋。改用 scrollbar-gutter。");
      }
    }

    if (found.length) {
      throw new Error(
        "[gutter-hold] 偵測到 JS 捲動 hack，與本 bundle 的主張衝突：\n  · " +
        found.join("\n  · ")
      );
    }
    return { ok: true, checked: scripts.length + padded.length };
  }

  /* ── ④ 示範片段（check-bundles 要求的元件 API）──────────────── */

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) {
    if (o == null) return {};
    if (typeof o === "string") return { text: o };
    if (Array.isArray(o)) return { items: o };
    if (typeof o === "object") return o;
    return { text: String(o) };
  }
  function text(v, dflt) {
    return esc(v == null || v === "" ? dflt : v);
  }
  function listOf(v, dflt) {
    var a = Array.isArray(v) && v.length ? v : dflt;
    return a.map(function (x) { return esc(x); });
  }

  function Button(o) {
    var c = opt(o);
    var variant = c.variant === "primary" ? " gh-btn--primary"
      : c.variant === "danger" ? " gh-btn--danger" : " gh-btn--default";
    var size = c.size === "lg" ? " gh-btn--lg" : c.size === "sm" ? " gh-btn--sm" : "";
    var pill = c.pill ? " gh-btn--pill" : "";
    return '<button type="button" class="gh-btn' + variant + size + pill + '"' +
      (c.disabled ? " disabled" : "") + ">" + text(c.text, "Button") + "</button>";
  }

  function Card(o) {
    var c = opt(o);
    return '<article class="gh-card">' +
      '<h3 class="gh-ct">' + text(c.title, "標題") + "</h3>" +
      '<p class="gh-cb">' + text(c.body, "內容") + "</p>" +
      "</article>";
  }

  /* 🔴 本份的主角：預留捲軸槽的表格 */
  function TableScroll(o) {
    var c = opt(o);
    var head = listOf(c.columns, ["欄 A", "欄 B", "欄 C"]);
    var rows = Array.isArray(c.rows) && c.rows.length ? c.rows : [["1", "2", "3"]];
    var th = head.map(function (h) { return "<th>" + h + "</th>"; }).join("");
    var tr = rows.map(function (r) {
      return "<tr>" + listOf(r, []).map(function (d) { return "<td>" + d + "</td>"; }).join("") + "</tr>";
    }).join("");
    /* 🔴 scrollbar-gutter 與 overscroll-behavior-x 都在 .gh-table-scroll 上
          （見 tokens/boundary.css）—— 這裡不重複寫，單一來源。 */
    return '<div class="gh-table-scroll"><table class="gh-table">' +
      "<thead><tr>" + th + "</tr></thead><tbody>" + tr + "</tbody></table></div>";
  }

  function CodeScroll(o) {
    var c = opt(o);
    return '<pre class="gh-pre gh-code-scroll">' + text(c.code, "// code") + "</pre>";
  }

  function ListBox(o) {
    var c = opt(o);
    var items = listOf(c.items, ["Option 1", "Option 2", "Option 3"]);
    var sel = typeof c.selected === "number" ? c.selected : 0;
    var opts = items.map(function (t, i) {
      return '<button type="button" class="gh-option" role="option" ' +
        'aria-selected="' + (i === sel ? "true" : "false") + '">' + t + "</button>";
    }).join("");
    return '<div class="gh-dropdown"><div class="gh-listbox" role="listbox"' +
      (c.label ? ' aria-label="' + esc(c.label) + '"' : ' aria-label="選項"') +
      ">" + opts + "</div></div>";
  }

  /* 🔴 覆蓋層：pointer-events 兩段式在 CSS 裡，這裡只產生結構。
        少了 `.gh-toast-layer > * { pointer-events: auto }` 的話
        toast 上的東西點不到 —— 那條在 boundary.css。 */
  function ToastLayer(o) {
    var c = opt(o);
    var items = Array.isArray(c.items) ? c.items : [];
    var li = items.map(function (it) {
      var t = opt(it);
      var tone = t.tone === "success" ? " gh-toast--success"
        : t.tone === "error" ? " gh-toast--error" : "";
      return '<li class="gh-toast' + tone + '">' +
        '<span class="gh-toast__dot"></span>' + text(t.text, "訊息") + "</li>";
    }).join("");
    return '<ul class="gh-toast-layer" aria-live="polite">' + li + "</ul>";
  }

  /* 把 readBoundary 的結果印成可讀的面板（debug 用） */
  function BoundaryReadout(o) {
    var c = opt(o);
    return '<div class="gh-card" data-' + NS + '-readout' +
      (c.target ? '="' + esc(c.target) + '"' : "") + ">" +
      '<h3 class="gh-ct">邊界實測</h3>' +
      '<pre class="gh-pre gh-code-scroll" style="max-height:200px">（等待綁定）</pre></div>';
  }

  function bindReadout(panel, target) {
    if (!panel || !target) return;
    var pre = panel.querySelector("pre");
    var render = function () {
      var b = readBoundary(target);
      pre.textContent =
        "overscroll-x : " + b.overscrollX + (b.effectiveX ? "  ✅有效" : "") + "\n" +
        "overscroll-y : " + b.overscrollY + (b.effectiveY ? "  ✅有效" : "") + "\n" +
        "gutter       : " + b.scrollbarGutter + "\n" +
        "scrollbar    : " + b.scrollbarWidth + " / " + b.scrollbarColor + "\n" +
        "overflow     : " + b.overflowX + " / " + b.overflowY + "\n" +
        "可捲 (X/Y)   : " + b.scrollableX + " / " + b.scrollableY + "\n" +
        "尺寸         : 橫 " + b.metrics.scrollWidth + "/" + b.metrics.clientWidth +
        "  縱 " + b.metrics.scrollHeight + "/" + b.metrics.clientHeight;
    };
    render();
    target.addEventListener("scroll", render, { passive: true });
    if (typeof ResizeObserver === "function") new ResizeObserver(render).observe(target);
  }

  window.GutterHold = {
    readBoundary: readBoundary,
    auditInertDeclarations: auditInertDeclarations,
    auditGutter: auditGutter,
    assertNoJsScrollHacks: assertNoJsScrollHacks,
    Button: Button,
    Card: Card,
    TableScroll: TableScroll,
    CodeScroll: CodeScroll,
    ListBox: ListBox,
    ToastLayer: ToastLayer,
    BoundaryReadout: BoundaryReadout,
    bindReadout: bindReadout
  };
})();
