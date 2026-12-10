/* ══════════════════════════════════════════════════════════════
   Flyover Tier — 元件輸出（純字串函式；wire() 才碰 DOM，且只在呼叫時）
   拆解自 saltdesignsystem.com（Salt DS，Apache-2.0），擷取 2026-11-14。風格分類 stacking-ordered 第 2 份。

   🔴 紅線：元件輸出的任何元素都不帶 style="z-index…"。要覆寫單一實例，傳 zAlias: '--ft-z-xxx'，
      輸出的是 style="--ftOverlay-zIndex: var(--ft-z-xxx)" —— 只准指向既有的階，不准給數字。
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || opt(o).label || opt(o).title || d); }
  var TIERS = ["popout", "docked", "appHeader", "drawer", "modal", "notification", "dragObject", "contextMenu", "flyover"];
  function alias(name, z) {
    if (!z) return "";
    var t = String(z).replace(/^--ft-z-/, "");
    if (TIERS.indexOf(t) < 0) throw new Error("zAlias 只能指向既有的階：" + TIERS.join("／"));
    return ' style="--' + name + "-zIndex: var(--ft-z-" + t + ')"';
  }
  var seq = 0;

  /* Button({ text, variant: 'bordered'|'solid'|'transparent' }) */
  function Button(o) {
    var c = opt(o); var v = c.variant === "solid" ? " ft-btn--solid" : c.variant === "transparent" ? " ft-btn--transparent" : "";
    return '<button type="button" class="ft-btn' + v + '"' + (c.controls ? ' aria-haspopup="listbox" aria-expanded="' + (c.expanded ? "true" : "false") + '" aria-controls="' + esc(c.controls) + '"' : "") + ">" + esc(c.text || txt(o, "按鈕")) + "</button>";
  }

  /* Header({ brand, actions: [...] }) —— appHeader 階 */
  function Header(o) {
    var c = opt(o);
    return '<header class="ft-header"><span class="ft-header__bar" aria-hidden="true"></span><span class="ft-header__brand">' + esc(c.brand || "Flyover Tier") + "</span>" +
      '<span style="flex:1"></span>' + (c.actions || []).map(function (a) { return Button({ text: a, variant: "transparent" }); }).join("") + "</header>";
  }

  /* List({ items, selected, active, focus, label }) —— 段一：選取那格 z default */
  function List(o) {
    var c = opt(o); var id = c.id || "ft-list-" + (++seq);
    var items = Array.isArray(c.items) && c.items.length ? c.items : ["選項一", "選項二", "選項三"];
    return '<ul class="ft-list" role="listbox" id="' + esc(id) + '" aria-label="' + esc(c.label || "清單") + '">' + items.map(function (it, i) {
      var cls = "ft-option" + (c.active === i ? " is-active" : "") + (c.focus === i ? " is-focus-visible" : "");
      return '<li class="' + cls + '" role="option" aria-selected="' + (c.selected === i ? "true" : "false") + '">' + esc(txt(it, "選項")) + "</li>";
    }).join("") + "</ul>";
  }

  /* Overlay({ items, selected, open, id, zAlias }) —— flyover 階浮層（portal 到 provider 底下用）*/
  function Overlay(o) {
    var c = opt(o); var id = c.id || "ft-ov-" + (++seq);
    return '<div class="ft-overlay" id="' + esc(id) + '"' + alias("ftOverlay", c.zAlias) + (c.open ? "" : " hidden") + ">" +
      List({ items: c.items, selected: c.selected, active: c.active, label: c.label }) + "</div>";
  }

  /* Tooltip({ text, zAlias }) */
  function Tooltip(o) {
    var c = opt(o);
    return '<div class="ft-tooltip" role="tooltip"' + alias("ftTooltip", c.zAlias) + ">" + esc(c.text || txt(o, "提示")) + "</div>";
  }

  /* Dialog({ title, body, actions }) —— scrim（推導值）＋ dialog（modal 階）*/
  function Dialog(o) {
    var c = opt(o); var id = "ft-dlg-" + (++seq);
    return '<div class="ft-scrim" aria-hidden="true"></div>' +
      '<div class="ft-dialog" role="dialog" aria-modal="true" aria-labelledby="' + id + '"><h3 id="' + id + '">' + esc(c.title || "對話框") + "</h3>" +
      "<div>" + (c.body || "") + "</div>" +
      '<div class="ft-dialog__actions">' + Button({ text: "取消" }) + Button({ text: c.ok || "確定", variant: "solid" }) + "</div></div>";
  }

  /* Drawer({ title, body }) */
  function Drawer(o) {
    var c = opt(o);
    return '<aside class="ft-drawer" aria-label="' + esc(c.title || "抽屜") + '"><strong>' + esc(c.title || "抽屜") + "</strong><div>" + (c.body || "") + "</div></aside>";
  }

  /* Toast({ text }) —— notification 階 */
  function Toast(o) {
    return '<div class="ft-toast" role="status">' + esc(txt(o, "已儲存")) + "</div>";
  }

  /* Ladder() —— 數值由 wire() 從 computed 讀（不在 JS 裡寫死數字）*/
  var LABEL = { flyover: "選單／清單／tooltip（最高）", contextMenu: "右鍵選單", dragObject: "拖曳中", notification: "通知", modal: "對話框", drawer: "抽屜", scrim: "遮罩（drawer − 1，推導）", appHeader: "頂列", docked: "停靠面板", popout: "彈出" };
  function Ladder() {
    var rows = TIERS.slice().reverse(); rows.splice(rows.indexOf("drawer") + 1, 0, "scrim");
    return '<dl class="ft-ladder">' + rows.map(function (n) {
      return "<dt>--ft-z-" + n + '</dt><dd data-z="--ft-z-' + n + '"></dd><dd>' + esc(LABEL[n]) + '</dd><dd><span class="ft-ladder__bar" data-bar="--ft-z-' + n + '"></span></dd>';
    }).join("") + "</dl>";
  }

  /* wire(root)：Ladder 填值（含 calc 推導值）、清單選取、按鈕開合浮層 */
  function wire(root) {
    root = root || document;
    var doc = root.ownerDocument || root;
    Array.prototype.forEach.call(root.querySelectorAll(".ft-ladder"), function (l) {
      var probe = doc.createElement("i"); probe.style.position = "absolute"; l.appendChild(probe);
      var vals = {};
      Array.prototype.forEach.call(l.querySelectorAll("[data-z]"), function (dd) {
        var k = dd.getAttribute("data-z"); probe.style.zIndex = "var(" + k + ")";
        vals[k] = parseInt(getComputedStyle(probe).zIndex, 10); dd.textContent = String(vals[k]);
      });
      probe.remove();
      var lo = Math.min.apply(null, Object.keys(vals).map(function (k) { return vals[k]; }));
      var hi = Math.max.apply(null, Object.keys(vals).map(function (k) { return vals[k]; }));
      Array.prototype.forEach.call(l.querySelectorAll("[data-bar]"), function (b) {
        var v = vals[b.getAttribute("data-bar")]; b.style.inlineSize = (8 + 92 * (v - lo) / Math.max(1, hi - lo)).toFixed(1) + "%";
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll(".ft-list"), function (ul) {
      ul.addEventListener("click", function (e) {
        var li = e.target.closest(".ft-option"); if (!li) return;
        Array.prototype.forEach.call(ul.querySelectorAll(".ft-option"), function (x) { x.setAttribute("aria-selected", x === li ? "true" : "false"); });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll("[aria-controls]"), function (t) {
      var p = doc.getElementById(t.getAttribute("aria-controls")); if (!p || !p.classList.contains("ft-overlay")) return;
      t.addEventListener("click", function () { var open = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", String(open)); p.hidden = !open; });
    });
  }

  var api = { Button: Button, Header: Header, List: List, Overlay: Overlay, Tooltip: Tooltip, Dialog: Dialog, Drawer: Drawer, Toast: Toast, Ladder: Ladder, wire: wire, TIERS: TIERS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.FlyoverTier = api;
})();
