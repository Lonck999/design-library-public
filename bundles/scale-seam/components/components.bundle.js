/* ══════════════════════════════════════════════════════════════
   Scale Seam — 元件輸出（純字串函式；不碰 document）
   拆解自 TDesign Mobile（tdesign.tencent.com/mobile-vue），擷取 2026-11-18。風格分類 device-hairline 第 2 份。

   🔴 元件不收「線寬」「縮放係數」參數 —— 線重只有兩種（hairline／rule），由元件種類決定。
   🔴 Rule({ weight }) 只收 'hairline'（預設）／'rule'；其餘 throw（例如有人想傳 '0.5' 或 '.5px'）。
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
  function list(a, d) { return Array.isArray(a) ? a : d; }
  var WEIGHTS = ["hairline", "rule"];

  /* Navbar({ title, back, right }) —— 底線 rule（1 CSS px） */
  function Navbar(o) {
    var c = opt(o);
    return '<header class="ss-navbar" data-seam="bottom" data-seam-weight="rule">' +
      (c.back ? '<a class="ss-navbar__left" href="#">‹ ' + esc(c.back) + "</a>" : "<span></span>") +
      '<span class="ss-navbar__title">' + esc(c.title || txt(o, "Scale Seam")) + "</span>" +
      '<span class="ss-navbar__right">' + (c.right || "") + "</span></header>";
  }

  /* CellGroup({ title, cells: [{ title, note, icon, arrow }] }) —— 組上下緣整寬、列與列之間縮排 */
  function CellGroup(o) {
    var c = opt(o);
    var cells = list(c.cells, [{ title: "單行標題" }]).map(function (x) {
      var k = opt(x);
      return '<li class="ss-cell' + (k.icon ? " ss-cell--icon" : "") + '" data-seam="bottom">' +
        (k.icon ? '<span class="ss-cell__icon" aria-hidden="true">' + esc(k.icon) + "</span>" : "") +
        '<span class="ss-cell__title">' + esc(k.title || txt(x, "")) + "</span>" +
        (k.note ? '<span class="ss-cell__note">' + esc(k.note) + "</span>" : "") +
        (k.arrow ? '<span class="ss-cell__arrow" aria-hidden="true">›</span>' : "") + "</li>";
    }).join("");
    return '<section class="ss-group">' + (c.title ? '<h3 class="ss-group__title">' + esc(c.title) + "</h3>" : "") +
      '<ul class="ss-group__body" data-seam="top bottom">' + cells + "</ul></section>";
  }

  /* Form({ items: [{ id, label, placeholder, value, help }] }) */
  function Form(o) {
    var c = opt(o);
    var items = list(c.items, [{ id: "ss-name", label: "姓名" }]).map(function (x) {
      var k = opt(x); var id = esc(k.id || "ss-field");
      return '<div class="ss-form-item" data-seam="bottom"><label class="ss-form-item__label" for="' + id + '">' + esc(k.label || "欄位") + "</label>" +
        '<div class="ss-form-item__control"><input class="ss-input" id="' + id + '" placeholder="' + esc(k.placeholder || "") + '"' + (k.value ? ' value="' + esc(k.value) + '"' : "") + "></div>" +
        (k.help ? '<p class="ss-form-item__help">' + esc(k.help) + "</p>" : "") + "</div>";
    }).join("");
    return '<form class="ss-group__body" data-seam="top bottom" onsubmit="return false">' + items + "</form>";
  }

  /* Search({ id, placeholder }) —— 控制項外框：環（--ss-line-control） */
  function Search(o) {
    var c = opt(o); var id = esc(c.id || "ss-search");
    return '<div class="ss-search" data-ring role="search"><span class="ss-search__icon" aria-hidden="true">⌕</span>' +
      '<label class="ss-visually-hidden" for="' + id + '" style="position:absolute;inline-size:1px;block-size:1px;overflow:hidden;clip-path:inset(50%)">' + esc(c.label || "搜尋") + "</label>" +
      '<input class="ss-input" id="' + id + '" type="search" placeholder="' + esc(c.placeholder || "搜尋") + '"></div>';
  }

  /* Grid({ items: [[glyph, label]] }) —— 三欄格線 */
  function Grid(o) {
    var c = opt(o);
    return '<ul class="ss-grid">' + list(c.items, [["A", "項目"]]).map(function (x) {
      return '<li class="ss-grid__item" data-seam="top end"><span class="ss-grid__glyph" aria-hidden="true">' + esc(x[0]) + "</span>" + esc(x[1]) + "</li>";
    }).join("") + "</ul>";
  }

  /* TabBar({ items: [label], active }) */
  function TabBar(o) {
    var c = opt(o); var a = c.active || 0;
    return '<nav aria-label="' + esc(c.label || "分頁") + '"><ul class="ss-tabbar" data-seam="top">' + list(c.items, ["首頁", "我的"]).map(function (t, i) {
      return '<li class="ss-tabbar__item" data-seam="start"><button type="button" class="ss-tabbar__btn"' + (i === a ? ' aria-current="page"' : "") + ">" + esc(t) + "</button></li>";
    }).join("") + "</ul></nav>";
  }

  /* Dialog({ title, text, cancel, confirm }) —— 靜態呈現（例頁用）；底部 action bar 上緣髮絲線、按鈕間直線 */
  function Dialog(o) {
    var c = opt(o);
    return '<div class="ss-dialog" role="group" aria-label="' + esc(c.title || "對話框") + '"><div class="ss-dialog__body"><h3 class="ss-dialog__title">' + esc(c.title || "標題") + "</h3>" +
      '<p class="ss-dialog__text">' + esc(c.text || "") + "</p></div>" +
      '<div class="ss-actions" data-seam="top"><button type="button" class="ss-actions__btn">' + esc(c.cancel || "取消") + "</button>" +
      '<button type="button" class="ss-actions__btn ss-actions__btn--confirm" data-seam="start">' + esc(c.confirm || "確定") + "</button></div></div>";
  }

  /* Button({ text, href, variant: 'primary'|'light'|'outline', block }) */
  function Button(o) {
    var c = opt(o); var v = ["light", "outline"].indexOf(c.variant) >= 0 ? c.variant : "primary";
    var cls = "ss-btn ss-btn--" + v + (c.block ? " ss-btn--block" : ""); var t = esc(c.text || txt(o, "按鈕"));
    var ring = v === "outline" ? " data-ring" : "";
    return c.href ? '<a class="' + cls + '"' + ring + ' href="' + esc(c.href) + '">' + t + "</a>" : '<button type="button" class="' + cls + '"' + ring + ">" + t + "</button>";
  }

  /* Rule({ weight }) —— 獨立分隔線；weight 只能 hairline／rule */
  function Rule(o) {
    var c = opt(o); var w = c.weight || "hairline";
    if (WEIGHTS.indexOf(w) < 0) throw new Error("weight 只能是：" + WEIGHTS.join("／") + "（不接受自訂線寬）");
    return '<div class="ss-rule" role="separator" data-seam="bottom"' + (w === "rule" ? ' data-seam-weight="rule"' : "") + ' style="block-size:8px;--ss-seam-color:var(--ss-line-strong)"></div>';
  }

  var api = { Navbar: Navbar, CellGroup: CellGroup, Form: Form, Search: Search, Grid: Grid, TabBar: TabBar, Dialog: Dialog, Button: Button, Rule: Rule, WEIGHTS: WEIGHTS.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.ScaleSeam = api;
})();
