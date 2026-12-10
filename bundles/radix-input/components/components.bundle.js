/* ══════════════════════════════════════════════════════════════
   Radix Input — 元件行為
   拆解自 www.radix-ui.com，擷取 2026-10-08。

   🔴 這一份 bundle 的機制**幾乎全部在 CSS 裡**，所以這支 JS 很小。
      它只做三件 CSS 做不到的事：

      ① 把當下偵測到的能力值讀出來回報（給開發者 debug 用）
         —— CSS 可以「依能力改樣式」，但沒辦法把 --ri-hit-min 的值
            交給 JS 做斷言
      ② 偵測不支援 any-pointer 的環境並明講
         —— 否則混合裝置的規則整組失效而使用者不知道為什麼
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
      做法學自 capline-trim 的 assertNoInlineSpacing
      與 contrast-yield 的 assertNoInlineColor。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var NS = "ri";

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
    var mq = function (q) {
      return win.matchMedia ? win.matchMedia(q).matches : null;
    };
    return {
      /* 瀏覽器回答的能力 */
      canHover: mq("(hover: hover)"),
      pointer: mq("(pointer: fine)") ? "fine"
             : mq("(pointer: coarse)") ? "coarse"
             : mq("(pointer: none)") ? "none" : "unknown",
      anyPointerCoarse: mq("(any-pointer: coarse)"),
      anyHover: mq("(any-hover: hover)"),
      /* CSS 依能力算出來的數值（唯讀，不是 JS 算的） */
      hitMin: cs.getPropertyValue("--ri-hit-min").trim() || null,
      hoverLift: cs.getPropertyValue("--ri-hover-lift").trim() || null,
      pressHalo: cs.getPropertyValue("--ri-press-halo-width").trim() || null,
      mixedInput: cs.getPropertyValue("--ri-mixed-input").trim() === "1",
      /* 偏好層（與能力層正交，見主張 6） */
      reducedMotion: mq("(prefers-reduced-motion: reduce)"),
      forcedColors: mq("(forced-colors: active)")
    };
  }

  /* ── 支援度偵測：不支援時明講，但**不做 fallback** ────────────
     ⚠️ 不支援的環境會落到 tokens/input.css 的「最保守預設」
        （44px 命中區、無 hover 效果），那是**正確的降級**，不需要 JS 補。
     這個函式只負責讓它看得見，而不是修它。 */
  function featureSupport(win) {
    var w = win || (typeof window !== "undefined" ? window : null);
    var can = function (q) {
      try { return !!(w && w.matchMedia && w.matchMedia(q).media === q); }
      catch (e) { return false; }
    };
    var supportsCss = typeof CSS !== "undefined" && CSS.supports;
    var s = {
      hoverQuery: can("(hover: hover)"),
      pointerQuery: can("(pointer: coarse)"),
      anyPointerQuery: can("(any-pointer: coarse)"),
      scrollbarGutter: supportsCss ? CSS.supports("scrollbar-gutter", "stable") : null,
      touchAction: supportsCss ? CSS.supports("touch-action", "pan-y") : null
    };
    s.ok = !!(s.hoverQuery && s.pointerQuery);
    s.mixedDeviceDetectable = !!s.anyPointerQuery;
    return s;
  }

  /* 把支援度標在 html 上，讓 CSS 與 DevTools 都看得到。
     🔴 標的是「瀏覽器支不支援這個查詢」，不是「這是什麼裝置」——
        兩者的差別正是本 bundle 與「JS 偵測裝置」的差別。 */
  function markSupport(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.documentElement) return null;
    var s = featureSupport(doc.defaultView);
    var el = doc.documentElement;
    el.setAttribute("data-" + NS + "-caps-supported", s.ok ? "true" : "false");
    el.setAttribute("data-" + NS + "-anypointer-supported",
      s.mixedDeviceDetectable ? "true" : "false");
    if (!s.ok && typeof console !== "undefined" && console.warn) {
      console.warn(
        "[radix-input] 這個環境不支援 (hover:) / (pointer:) 媒體查詢。\n" +
        "            介面已落到最保守的預設（44px 命中區、無 hover 效果），\n" +
        "            那是刻意的降級，不需要修。"
      );
    }
    return s;
  }

  /* ── 🔴 紅線：掃出「用 JS 判斷裝置然後改樣式」的痕跡 ─────────
     throw 不是 warn —— 這個錯誤在正常瀏覽下看不出來。 */
  function assertNoJsInputDetection(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== "undefined" ? document : null);
    if (!doc) return true;
    var bad = [];

    /* ① 掛了「依裝置而定」的 class ＝ 有人用 JS 判斷過 */
    var SMELLS = ["touch", "no-touch", "touchevents", "no-touchevents",
                  "is-mobile", "is-touch", "can-hover", "no-hover",
                  "pointer-coarse", "pointer-fine"];
    var nodes = [doc.documentElement];
    if (doc.querySelectorAll) {
      nodes = nodes.concat(Array.prototype.slice.call(doc.querySelectorAll("body, [class]")));
    }
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i]) continue;
      var cls = nodes[i].className;
      if (typeof cls !== "string" || !cls) continue;
      for (var j = 0; j < SMELLS.length; j++) {
        /* 用 class 邊界比對，避免 "untouched" 這類誤判 */
        if (new RegExp("(^|\\s)" + SMELLS[j] + "(\\s|$)").test(cls)) {
          bad.push("「" + SMELLS[j] + "」class 出現在 <" +
                   nodes[i].tagName.toLowerCase() + ">");
        }
      }
    }

    /* ② 行內樣式直接寫了命中區或 hover 位移 ＝ 繞過 token 層 */
    if (doc.querySelectorAll) {
      var inline = doc.querySelectorAll("[style]");
      for (var k = 0; k < inline.length; k++) {
        var st = inline[k].getAttribute("style") || "";
        if (/min-height\s*:\s*\d+px/.test(st) ||
            /--ri-(hit-min|hover-lift)\s*:/.test(st)) {
          bad.push("行內樣式寫死了命中區／hover 位移：<" +
                   inline[k].tagName.toLowerCase() + ' style="' + st.slice(0, 60) + '">');
        }
      }
    }

    if (bad.length) {
      throw new Error(
        "[radix-input] 偵測到「用 JS 判斷裝置能力」的痕跡 —— " +
        "這與本 bundle 的主張直接矛盾（詳見 README 的那張對照表）：\n  " +
        bad.join("\n  ") +
        "\n\n正確做法：讓 CSS 的 @media (hover:) / (pointer:) 決定，" +
        "元件只讀 var(--ri-hit-min) 這類 token。\n" +
        "理由：JS 的 'ontouchstart' in window 在混合裝置上永遠是錯的一半 —— " +
        "「有觸控能力」不等於「現在正在用觸控」。"
      );
    }
    return true;
  }

  /* ── 示範用的 HTML 片段（check-bundles 的元件 API）────────────
     ⚠️ 這些只是方便拼出範例頁，**不含任何裝置判斷邏輯**。
        每一個都接受 options 物件、字串、或不給參數。 */
  var esc = function (s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  };
  /* 🔴 參數型別一律自己扛（check-bundles 會餵物件／字串／陣列三種）——
        吐出 [object Object] 或 undefined 就算失敗。 */
  var pick = function (o, key, fallback) {
    if (o == null) return fallback;
    if (typeof o === "string") return o;
    if (Array.isArray(o)) return o.length ? String(o[0]) : fallback;
    return o[key] != null ? String(o[key]) : fallback;
  };
  var pickHtml = function (o, key, fallback) {
    if (o == null) return fallback;
    if (typeof o === "string") return o;
    if (Array.isArray(o)) return o.join("");
    return o[key] != null ? String(o[key]) : fallback;
  };

  function Button(o) {
    var label = pick(o, "text", "Button");
    var variant = (o && !Array.isArray(o) && typeof o === "object" && o.variant) || "solid";
    return '<button class="ri-btn ri-btn--' + esc(variant) + '">' + esc(label) + "</button>";
  }

  function Card(o) {
    var title = pick(o, "title", "Card");
    var body = pick(o, "body", "卡片內容");
    var href = (o && !Array.isArray(o) && typeof o === "object" && o.href) || null;
    var tag = href ? "a" : "div";
    var attr = href ? ' href="' + esc(href) + '" class="ri-card ri-card--link"'
                    : ' class="ri-card"';
    return "<" + tag + attr + ">" +
           '<h3 class="ri-card__title">' + esc(title) + "</h3>" +
           '<p class="ri-card__body">' + esc(body) + "</p>" +
           "</" + tag + ">";
  }

  function Field(o) {
    var label = pick(o, "label", "欄位");
    var id = pick(o, "id", "ri-field-" + Math.random().toString(36).slice(2, 8));
    var type = pick(o, "type", "text");
    return '<div class="ri-field">' +
           '<label class="ri-label" for="' + esc(id) + '">' + esc(label) + "</label>" +
           '<input class="ri-input" id="' + esc(id) + '" type="' + esc(type) + '">' +
           "</div>";
  }

  function Badge(o) {
    var label = pick(o, "text", "Badge");
    var accent = (o && !Array.isArray(o) && typeof o === "object" && o.accent)
      ? " ri-badge--accent" : "";
    return '<span class="ri-badge' + accent + '">' + esc(label) + "</span>";
  }

  function Tab(o) {
    var label = pick(o, "text", "Tab");
    var selected = (o && !Array.isArray(o) && typeof o === "object" && o.selected)
      ? ' aria-selected="true"' : "";
    return '<button class="ri-tab"' + selected + ">" + esc(label) + "</button>";
  }

  /* 🔴 能力顯示器：本 bundle 唯一「看得見」的元件。
        它的值由 CSS 的 content 填（見 components.css），這裡只產生骨架 ——
        用 JS 填值會削弱主張（那就變成「JS 偵測得到」）。 */
  function CapabilityPanel() {
    var rows = [
      ["ri-cap-hover", "@media (hover:)"],
      ["ri-cap-point", "@media (pointer:)"],
      ["ri-cap-any", "any-pointer 判定"],
      ["ri-cap-hit", "--ri-hit-min"]
    ];
    var html = '<div class="ri-capability">';
    for (var i = 0; i < rows.length; i++) {
      html += '<div class="ri-capability__row ' + rows[i][0] + '">' +
              '<span class="ri-capability__key">' + esc(rows[i][1]) + "</span>" +
              '<span class="ri-capability__val"></span></div>';
    }
    return html + "</div>";
  }

  function ScrollArea(o) {
    return '<div class="ri-scroll-area">' +
           pickHtml(o, "body", "<p>可捲動內容</p>") + "</div>";
  }

  function PanArea(o) {
    return '<div class="ri-pan-area">' +
           pickHtml(o, "body", "<p>可橫向拖曳</p>") + "</div>";
  }

  /* ── 初始化 ─────────────────────────────────────────────────
     🔴 刻意**不**做任何「依裝置套 class」的事。
        唯一的動作是標記「瀏覽器支不支援這些查詢」，
        以及在本機開發時跑紅線斷言。 */
  function init(root) {
    var support = markSupport(root);
    /* ⚠️ 斷言只在本機 throw —— 生產環境改成 console.error，
       因為讓整頁壞掉不是使用者的問題。但訊息必須夠大聲。 */
    try {
      assertNoJsInputDetection(root);
    } catch (e) {
      var isLocal = typeof location !== "undefined" && location.hostname &&
        /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
      if (isLocal) throw e;
      if (typeof console !== "undefined" && console.error) console.error(e.message);
    }
    return { support: support, capabilities: readCapabilities(root) };
  }

  var api = {
    components: ["Button", "Card", "Field", "Badge", "Tab",
                 "CapabilityPanel", "ScrollArea", "PanArea"],
    Button: Button,
    Card: Card,
    Field: Field,
    Badge: Badge,
    Tab: Tab,
    CapabilityPanel: CapabilityPanel,
    ScrollArea: ScrollArea,
    PanArea: PanArea,
    /* 工具（唯讀／斷言，不改樣式） */
    readCapabilities: readCapabilities,
    featureSupport: featureSupport,
    assertNoJsInputDetection: assertNoJsInputDetection,
    init: init
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else if (typeof window !== "undefined") window.RadixInput = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", function () { init(document); });
    else init(document);
  }
})();
