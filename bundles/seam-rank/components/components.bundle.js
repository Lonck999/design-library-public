/* ══════════════════════════════════════════════════════════════
   Seam Rank — 元件輸出（純字串函式；wire() 才碰 DOM，且只在呼叫時）
   拆解自 getbootstrap.com/docs/6.0，擷取 2026-11-13。風格分類 stacking-ordered 第 1 份。

   🔴 紅線：元件輸出的任何元素都不帶 style="z-index…" —— 疊層序只能來自 tokens/stack.css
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

  /* InputGroup({ prefix, placeholder, value, state: 'valid'|'invalid', action, label })
     附加文字＋輸入框＋按鈕，三者共用框線；狀態決定接縫那 1px 歸誰 */
  function InputGroup(o) {
    var c = opt(o);
    var st = c.state === "valid" ? " is-valid" : c.state === "invalid" ? " is-invalid" : "";
    var label = c.label || txt(o, "輸入");
    return '<div class="sr-ig">' +
      (c.prefix ? '<span class="sr-addon">' + esc(c.prefix) + "</span>" : "") +
      '<input class="sr-control' + st + '" type="text" aria-label="' + esc(label) + '"' +
        (c.placeholder ? ' placeholder="' + esc(c.placeholder) + '"' : "") +
        (c.value ? ' value="' + esc(c.value) + '"' : "") +
        (c.state === "invalid" ? ' aria-invalid="true"' : "") + ">" +
      (c.action ? '<button type="button" class="sr-btn">' + esc(c.action) + "</button>" : "") +
    "</div>";
  }

  /* ButtonGroup({ items: ['日','週','月'], pressed: 1, variant: 'solid'|'outline', label }) */
  function ButtonGroup(o) {
    var c = opt(o);
    var items = Array.isArray(c.items) && c.items.length ? c.items : ["Left", "Middle", "Right"];
    var solid = c.variant === "solid";
    return '<div class="sr-bg' + (solid ? "" : " sr-bg--outline") + '" role="group" aria-label="' + esc(c.label || "選項") + '">' +
      items.map(function (it, i) {
        var on = c.pressed === i;
        return '<button type="button" class="sr-btn' + (solid ? " sr-btn--solid" : "") + '" aria-pressed="' + (on ? "true" : "false") + '">' + esc(txt(it, "Item")) + "</button>";
      }).join("") +
    "</div>";
  }

  /* Pager({ pages: 5, current: 2, label }) */
  function Pager(o) {
    var c = opt(o);
    var n = Math.max(1, Math.min(12, parseInt(c.pages, 10) || 5));
    var cur = Math.max(1, Math.min(n, parseInt(c.current, 10) || 1));
    var lis = ['<li><a class="sr-pager__link" href="#" aria-label="上一頁">‹</a></li>'];
    for (var i = 1; i <= n; i++) lis.push('<li><a class="sr-pager__link" href="#"' + (i === cur ? ' aria-current="page"' : "") + ">" + i + "</a></li>");
    lis.push('<li><a class="sr-pager__link" href="#" aria-label="下一頁">›</a></li>');
    return '<nav aria-label="' + esc(c.label || "分頁") + '"><ul class="sr-pager">' + lis.join("") + "</ul></nav>";
  }

  /* Dropdown({ text, items, open, current }) —— 段二浮層：選單必須蓋過「下一排」的任何元件狀態 */
  var ddSeq = 0;
  function Dropdown(o) {
    var c = opt(o);
    var id = "sr-dd-" + (++ddSeq);
    var items = Array.isArray(c.items) && c.items.length ? c.items : ["Action", "Another action", "Something else"];
    return '<div class="sr-dd">' +
      '<button type="button" class="sr-btn" aria-haspopup="true" aria-expanded="' + (c.open ? "true" : "false") + '" aria-controls="' + id + '">' + esc(c.text || txt(o, "選單")) + " ▾</button>" +
      '<ul class="sr-menu" id="' + id + '"' + (c.open ? "" : " hidden") + ">" +
        items.map(function (it, i) {
          return '<li><button type="button" class="sr-menu__item"' + (c.current === i ? ' aria-current="true"' : "") + ">" + esc(txt(it, "Item")) + "</button></li>";
        }).join("") +
      "</ul>" +
    "</div>";
  }

  /* Toast({ text, open }) */
  function Toast(o) {
    var c = opt(o);
    return '<div class="sr-toast" role="status"' + (c.open ? "" : " hidden") + ">" + esc(c.text || txt(o, "已儲存")) + "</div>";
  }

  /* Ladder() —— 階梯圖：直接讀 token 名，數值由 wire() 從 computed 填（不在 JS 裡寫死數字）*/
  var LADDER = [
    ["toast", "通知"], ["tooltip", "提示"], ["popover", "氣泡"], ["dialog", "對話框"], ["drawer", "抽屜"],
    ["fixed", "固定列"], ["sticky", "黏著列"], ["menu", "選單"],
    null,
    ["focus", "焦點（框線與 ring 歸它）"], ["invalid", "驗證失敗"], ["valid", "驗證通過"], ["selected", "選取／平時的按鈕"], ["hover", "懸停"], ["rest", "平時"]
  ];
  function Ladder() {
    return '<dl class="sr-ladder">' + LADDER.map(function (r) {
      if (!r) return '<div class="sr-ladder__gap">6 ～ 999：空檔 —— 元件內任何狀態都贏不了任何浮層</div>';
      return "<dt>--sr-z-" + r[0] + '</dt><dd data-z="--sr-z-' + r[0] + '"></dd><dd>' + esc(r[1]) + "</dd>";
    }).join("") + "</dl>";
  }

  /* wire(root)：按鈕組切換 aria-pressed、選單開合、Ladder 填值 */
  function wire(root) {
    root = root || document;
    Array.prototype.forEach.call(root.querySelectorAll(".sr-bg"), function (g) {
      g.addEventListener("click", function (e) {
        var b = e.target.closest(".sr-btn"); if (!b || !g.contains(b)) return;
        Array.prototype.forEach.call(g.querySelectorAll(".sr-btn"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });
    Array.prototype.forEach.call(root.querySelectorAll(".sr-dd"), function (d) {
      var t = d.querySelector("[aria-haspopup]"), m = d.querySelector(".sr-menu");
      if (!t || !m) return;
      t.addEventListener("click", function () { var open = t.getAttribute("aria-expanded") !== "true"; t.setAttribute("aria-expanded", String(open)); m.hidden = !open; });
      d.addEventListener("keydown", function (e) { if (e.key === "Escape") { t.setAttribute("aria-expanded", "false"); m.hidden = true; t.focus(); } });
    });
    var cs = getComputedStyle(root.documentElement || document.documentElement);
    Array.prototype.forEach.call(root.querySelectorAll(".sr-ladder [data-z]"), function (dd) { dd.textContent = cs.getPropertyValue(dd.getAttribute("data-z")).trim(); });
  }

  var api = { InputGroup: InputGroup, ButtonGroup: ButtonGroup, Pager: Pager, Dropdown: Dropdown, Toast: Toast, Ladder: Ladder, wire: wire };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.SeamRank = api;
})();
