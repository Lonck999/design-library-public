/* ══════════════════════════════════════════════════════════════
   Pointer Branch — 元件行為
   拆解自 base-ui.com，擷取 2026-10-09。
   風格分類 input-capability —— 第 2 份（2/2）

   🔴 這一份 bundle 的機制**全部在 CSS 裡**，所以這支 JS 很小。
      它只做三件 CSS 做不到的事：

      ① 把當下偵測到的能力值讀出來回報（給開發者 debug 用）
      ② 🔴 **稽核「每一條 hover 規則是不是都有成對的 active 分支」**
         —— 這是本份與第 1 份最大的差別，見下方 assertPairedBranches
      ③ 產生示範用的 HTML 片段（check-bundles 要求的元件 API）

   🔴 **最重要的紅線：任何函式都不得用 JS 判斷裝置能力然後改樣式。**

      如果 JS 開始寫 `if ('ontouchstart' in window) el.classList.add('touch')`，
      這份 bundle 的主張就自相矛盾了 —— 整份在講
      「這件事 CSS 自己知道」，而 JS 判斷就是把它搶回來。

      而且那個判斷**在混合裝置上永遠是錯的一半**：
      「有觸控能力」不等於「現在正在用觸控」。
      筆電接觸控螢幕時 `ontouchstart` 是 true，
      但使用者此刻可能正在用滑鼠 —— 於是 hover 效果被白白拿掉。

      `assertNoJsInputDetection()` 實際掃描 DOM 並 **throw 不是 warn** ——
      警告會被忽略，而這個錯誤在正常瀏覽下看不出來
      （桌機測起來一切正常，壞的是觸控與混合裝置）。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var NS = "pb";

  /* ── 讀出當下的能力狀態 ──────────────────────────────────────
     🔴 這是**唯讀**的：它回報 CSS 已經決定好的結果，
        不做任何判斷、不改任何樣式。
     用途是讓開發者在 console 裡確認「我現在被判成什麼裝置」。 */
  function readCapabilities(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (!doc) return null;
    var win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win || !win.getComputedStyle) return null;
    var cs = win.getComputedStyle(doc.documentElement);
    var mq = function (q) { return win.matchMedia ? win.matchMedia(q).matches : null; };
    return {
      /* 瀏覽器回答的能力 */
      canHover: mq("(hover: hover)"),
      /* 🔴 notHover 不等於 !canHover —— `not (hover: hover)` 在瀏覽器
            不認識 hover 特性時也成立。兩個都回報才看得出差別。 */
      notHover: mq("not (hover: hover)"),
      pointer: mq("(pointer: fine)") ? "fine"
             : mq("(pointer: coarse)") ? "coarse"
             : mq("(pointer: none)") ? "none" : "unknown",
      anyPointer: mq("(any-pointer: fine)") ? "fine"
                : mq("(any-pointer: coarse)") ? "coarse" : "unknown",
      /* CSS 依能力寫進 :root 的結果（唯讀，證明 CSS 自己知道） */
      capHover: cs.getPropertyValue("--pb-cap-hover").trim(),
      capPointer: cs.getPropertyValue("--pb-cap-pointer").trim(),
      capAny: cs.getPropertyValue("--pb-cap-any").trim(),
      /* ⚠️ 視窗寬度一起回報 —— 讓人看到它與上面那些值無關 */
      viewportWidth: win.innerWidth
    };
  }

  /* ── 🔴 本份專屬的稽核：hover 規則必須成對 ─────────────────────
     走訪 CSSOM（遞迴進 @import，G-47），找出
     「包在 (hover: hover) 裡的 :hover 規則」與
     「包在 not (hover: hover) / (hover: none) 裡的 :active 規則」，
     回報哪些選擇器只有前者沒有後者。

     🔴 為什麼這支一定要有：本份的失敗模式是**少一條路徑**，
        而那在桌機上完全看不出來（桌機走的就是 hover 那條）。
        使用者加了新元件、只寫了 hover 分支 ⇒ 觸控上沒有回饋，
        而他要拿真的觸控裝置才會發現。

     ⚠️ 它回報而不 throw：使用者可能刻意只給 hover
        （例如純裝飾的游標跟隨效果，觸控上本來就不該有）。
        🔴 但 assertNoJsInputDetection 是 throw —— 那一條沒有合理例外。 */
  function auditPairedBranches(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.styleSheets) return null;

    var hoverSide = {}, pressSide = {}, sheets = 0, errs = [];

    function base(sel) {
      /* 把 `:hover` / `:active` / `::before` / `:not(...)` 剝掉，只留元件選擇器，
         這樣兩側才對得起來。 */
      return String(sel || "")
        .split(",")
        .map(function (s) {
          return s.replace(/::?[a-z-]+(\([^)]*\))?/gi, "").trim();
        })
        .filter(Boolean)
        .join(",");
    }

    function walkRules(list, depth, cond) {
      for (var i = 0; i < list.length; i++) {
        var r = list[i];
        if (r.styleSheet) { walkSheet(r.styleSheet, depth + 1, cond); continue; }
        var c = r.conditionText || (r.media && r.media.mediaText) || "";
        var next = c ? (cond ? cond + " && " + c : c) : cond;
        if (r.selectorText && next) {
          var sel = r.selectorText;
          /* 🔴 `not (hover: hover)` 與 `(hover: none)` 都算「不能 hover 側」 */
          var isNo = /not\s*\(\s*hover\s*:\s*hover\s*\)/i.test(next) ||
                     /\(\s*hover\s*:\s*none\s*\)/i.test(next);
          var isYes = !isNo && /\(\s*hover\s*:\s*hover\s*\)/i.test(next);
          if (isYes && /:hover\b/.test(sel)) hoverSide[base(sel)] = true;
          /* 🔴 「不能 hover 側」的替代路徑有**兩種形狀**，只認 `:active`
                會把第二種誤報成缺口：

                ① `:active` 取代 hover —— 按鈕、圖示鈕、列表項走這條
                ② 🔴 **無偽類的基礎規則** —— 連結走這條：
                   它在 `not (hover: hover)` 裡**永久顯示底線**，
                   因為 hover 的底線是「這是可點的」這個資訊的載體，
                   而觸控裝置沒有機會在點之前得到它
                   ⇒ 只在 `:active` 給等於「點了才知道可以點」

             ⚠️ 本份第一版只認 `:active`，於是實測回報
                `hoverOnlySelectors: ['.pb-link,[data-comp="link"]']` ——
                那是**誤報**（把對的報成錯的，同 G-16 的方向）。
                🔴 照它「修」會讓連結在觸控上失去可點性的訊號，
                   而那正好與本份的設計立場相反。*/
          if (isNo && (/:active\b/.test(sel) || !/::?[a-z-]/i.test(sel))) {
            pressSide[base(sel)] = true;
          }
        }
        if (r.cssRules) walkRules(r.cssRules, depth, next);
      }
    }

    function walkSheet(sheet, depth, cond) {
      if (depth > 6) return;
      sheets++;
      var rules;
      /* cssRules 跨來源會擲 SecurityError，吞掉就變成「這張表沒有規則」（G-98） */
      try { rules = sheet.cssRules; }
      catch (e) { errs.push((sheet.href || "(inline)") + ": " + e.name); return; }
      if (rules) walkRules(rules, depth, cond);
    }

    for (var i = 0; i < doc.styleSheets.length; i++) walkSheet(doc.styleSheets[i], 0, "");

    var unpaired = Object.keys(hoverSide).filter(function (k) { return !pressSide[k]; });

    return {
      sheets: sheets,
      errors: errs,
      /* 🔴 前置判準：走訪不到樣式表時，`unpaired: []` 是「沒數到」不是「沒問題」。
            呼叫端必須看這個欄位（G-71 / G-47）。 */
      trustworthy: sheets >= 5 && errs.length === 0,
      hoverOnlySelectors: unpaired,
      pairedCount: Object.keys(pressSide).length,
      hoverCount: Object.keys(hoverSide).length
    };
  }

  /* ── 🔴 紅線稽核：不得用 JS 判斷裝置能力 ──────────────────────
     throw 不是 warn —— 警告會被忽略，而這個錯誤在桌機上看不出來。 */
  function assertNoJsInputDetection(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (!doc) return true;
    var bad = [];

    /* ① 掛了「依裝置而定」的 class ＝ 有人用 JS 判斷過 */
    var SMELLS = ["touch", "no-touch", "touchevents", "no-touchevents",
                  "is-mobile", "is-touch", "can-hover", "no-hover",
                  "pointer-coarse", "pointer-fine", "is-desktop"];
    var nodes = [doc.documentElement];
    if (doc.body) nodes.push(doc.body);
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el || !el.classList) continue;
      for (var j = 0; j < SMELLS.length; j++) {
        if (el.classList.contains(SMELLS[j])) {
          bad.push("<" + el.tagName.toLowerCase() + "> 掛著 ." + SMELLS[j]);
        }
      }
    }

    /* ② 把能力寫進 data 屬性也算（只是換個欄位放同一個判斷） */
    var DATA = ["data-touch", "data-pointer", "data-hover", "data-device"];
    for (var k = 0; k < nodes.length; k++) {
      var e2 = nodes[k];
      if (!e2 || !e2.getAttribute) continue;
      for (var m = 0; m < DATA.length; m++) {
        if (e2.getAttribute(DATA[m]) !== null) {
          bad.push("<" + e2.tagName.toLowerCase() + "> 帶著 " + DATA[m]);
        }
      }
    }

    if (bad.length) {
      throw new Error(
        "[pointer-branch] 偵測到 JS 在判斷輸入裝置：" + bad.join("、") +
        "。這與本主題矛盾 —— 能力查詢由 CSS 回答，而「有觸控能力」不等於" +
        "「現在正在用觸控」（筆電接觸控螢幕時用 JS 判斷會錯一半）。" +
        "請改用 @media (hover:) / (pointer:) / (any-pointer:)。"
      );
    }
    return true;
  }

  /* ══ 元件 ══════════════════════════════════════════════════
     ⚠️ 全部只輸出字串，不碰 DOM、不做能力判斷。
        能力相關的一切由 CSS 的六個分支決定（tokens/input.css）。 */

  function attrs(o) {
    var out = "";
    for (var k in o) {
      if (!Object.prototype.hasOwnProperty.call(o, k)) continue;
      var v = o[k];
      if (v === null || v === undefined || v === false || v === "") continue;
      out += " " + k + '="' + String(v).replace(/"/g, "&quot;") + '"';
    }
    return out;
  }

  function text(v, fb) {
    if (v === null || v === undefined) return fb || "";
    return String(v);
  }

  function Button(o) {
    o = o && typeof o === "object" ? o : { text: text(o, "Button") };
    var solid = !!o.solid;
    return '<button type="button" class="pb-btn' + (solid ? " pb-btn--solid" : "") +
      '" data-comp="' + (solid ? "button-solid" : "button") + '"' +
      attrs({ disabled: o.disabled ? "disabled" : null, "aria-label": o.ariaLabel }) +
      ">" + text(o.text, "Button") + "</button>";
  }

  function IconButton(o) {
    o = o && typeof o === "object" ? o : { ariaLabel: text(o, "Action") };
    return '<button type="button" class="pb-icon-btn" data-comp="icon-button"' +
      attrs({ "aria-label": text(o.ariaLabel, "Action"), disabled: o.disabled ? "disabled" : null }) +
      '>' + text(o.svg, '<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" ' +
      'stroke-width="1.5" aria-hidden="true"><circle cx="6" cy="6" r="2.5"/></svg>') +
      "</button>";
  }

  /* 🔴 列表項是五欄 grid —— 欄數不可改，格線值由 pointer 分支決定。
        少給欄會讓 grid-template-columns 的重分配對不上內容。 */
  function Item(o) {
    o = o && typeof o === "object" ? o : { text: text(o, "Item") };
    return '<a class="pb-item" data-comp="item" href="' + text(o.href, "#") + '"' +
      attrs({ "aria-selected": o.selected ? "true" : null }) + ">" +
      "<span aria-hidden=\"true\">" + text(o.mark, o.selected ? "✓" : "") + "</span>" +
      "<span></span><span></span>" +
      "<span>" + text(o.text, "Item") + "</span>" +
      "<span>" + text(o.hint, "") + "</span>" +
      "</a>";
  }

  function Field(o) {
    o = o && typeof o === "object" ? o : { placeholder: text(o, "") };
    var id = text(o.id, "pb-field-" + Math.random().toString(36).slice(2, 8));
    return '<label for="' + id + '">' +
      '<span class="pb-visually-hidden">' + text(o.label, "輸入欄") + "</span>" +
      '<input class="pb-field" data-comp="field" type="' + text(o.type, "text") + '"' +
      attrs({ id: id, placeholder: o.placeholder, value: o.value, disabled: o.disabled ? "disabled" : null }) +
      "></label>";
  }

  function Link(o) {
    o = o && typeof o === "object" ? o : { text: text(o, "link") };
    return '<a class="pb-link" data-comp="link" href="' + text(o.href, "#") + '">' +
      text(o.text, "link") + "</a>";
  }

  function Panel(o) {
    o = o && typeof o === "object" ? o : { html: text(o, "") };
    return '<div class="pb-panel" data-comp="panel">' + text(o.html, text(o.text, "")) + "</div>";
  }

  function Popup(o) {
    o = o && typeof o === "object" ? o : { html: text(o, "") };
    return '<div class="pb-popup" data-comp="popup">' + text(o.html, text(o.text, "")) + "</div>";
  }

  /* 捲動容器：axis 只接受 x / y —— 這就是「分軸授權」的 API 形狀。
     ⚠️ 刻意**不提供** axis: "both" 或 "none"：
        前者等於不分軸，後者等於整個攔掉（本份反對的做法）。 */
  function ScrollArea(o) {
    o = o && typeof o === "object" ? o : { html: text(o, "") };
    var axis = o.axis === "x" ? "x" : "y";
    return '<div class="pb-scroll-' + axis + '" data-comp="scroll-' + axis + '">' +
      text(o.html, text(o.text, "")) + "</div>";
  }

  /* 🔴 能力顯示器：三個值由 CSS 的 content 填，這裡只給骨架。
        ⚠️ 刻意不在這裡讀 matchMedia 填值 —— 那會變成
           「JS 偵測得到」而不是「CSS 自己就知道」。 */
  function CapabilityPanel(o) {
    o = o && typeof o === "object" ? o : {};
    return '<dl class="pb-cap" data-comp="cap">' +
      "<dt>" + text(o.hoverLabel, "hover 能力") + '</dt><dd data-cap="hover"></dd>' +
      "<dt>" + text(o.pointerLabel, "主要指標精度") + '</dt><dd data-cap="pointer"></dd>' +
      "<dt>" + text(o.anyLabel, "任一指標精度") + '</dt><dd data-cap="any"></dd>' +
      "</dl>";
  }

  var api = {
    components: ["Button", "IconButton", "Item", "Field", "Link",
                 "Panel", "Popup", "ScrollArea", "CapabilityPanel"],
    Button: Button,
    IconButton: IconButton,
    Item: Item,
    Field: Field,
    Link: Link,
    Panel: Panel,
    Popup: Popup,
    ScrollArea: ScrollArea,
    CapabilityPanel: CapabilityPanel,
    /* 稽核與唯讀工具 */
    readCapabilities: readCapabilities,
    auditPairedBranches: auditPairedBranches,
    assertNoJsInputDetection: assertNoJsInputDetection
  };

  if (typeof window !== "undefined") window[NS] = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
