/* ══════════════════════════════════════════════════════════════
   Quorum Grid — 元件輸出（純字串函式；不碰 document）
   拆解自 IKEA us/en 首頁，擷取 2026-11-27。風格分類 count-adaptive 第 1 份。

   🔴 元件不知道自己有幾個：不收 layout／variant／count／columns／cols／size／template 參數（收到直接 throw），
      也不輸出任何跟數量有關的 class（items-3、bento--5、is-single…）。版面由 tokens/count.css 依子元素數量決定。
      原站的 CMS 已經不這樣做了（.hri-bento-box 沒有數量 class）—— 本份把這條寫成會擋的規則，不是慣例。
   🔴 Bento 收 1～N 張都合法；不做上限截斷（原站寫到 5 張，第 6 張起疊在一起 —— 本份的預設就是 6+ 的版面）。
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
  function list(a, d) { return Array.isArray(a) ? a : d; }
  var FORBIDDEN = ["layout", "variant", "count", "columns", "cols", "size", "template", "single", "length"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) {
      if (k in c) throw new Error(who + " 不收「" + k + "」參數：版面由子元素數量決定（tokens/count.css 的 :has(> :nth-child(N):last-child)），元件不數、不選模板");
    });
  }
  var SCENES = ["sofa", "bed", "lamp", "shelf", "plant"];
  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M13.3 5.3 12 6.6l4.4 4.4H4v2h12.4L12 17.4l1.3 1.3 6.7-6.7Z"/></svg>';

  function Button(o) {
    var c = opt(o); guard(c, "Button");
    var tone = c.tone === "blue" ? " qg-btn--blue" : c.tone === "ghost" ? " qg-btn--ghost" : "";
    return '<a class="qg-btn' + tone + (c.large ? " qg-btn--lg" : "") + '" data-comp="button" href="' + esc(c.href || "#") + '">' + esc(c.text || "Shop now") + "</a>";
  }
  function Chip(o) {
    var c = opt(o); guard(c, "Chip");
    return '<button type="button" class="qg-chip" aria-pressed="' + (c.selected ? "true" : "false") + '">' + esc(c.text || "Deals") + "</button>";
  }
  function Family(o) {
    var c = opt(o); guard(c, "Family");
    return '<span class="qg-family">' + esc(c.text || "IKEA Family price") + "</span>";
  }
  function Tile(o) {
    var c = opt(o); guard(c, "Tile");
    if (c.promo) {
      return '<a class="qg-tile qg-tile--promo" data-comp="card" href="' + esc(c.href || "#") + '"><div class="qg-tile__body">' +
        '<h3 class="qg-tile__headline">' + esc(c.title || "Save up to $100") + "</h3>" +
        (c.text ? '<p class="qg-tile__text">' + esc(c.text) + "</p>" : "") +
        '</div><span class="qg-round" aria-hidden="true">' + ARROW + "</span></a>";
    }
    var scene = SCENES.indexOf(c.scene) >= 0 ? c.scene : "sofa";
    return '<a class="qg-tile" data-comp="card" href="' + esc(c.href || "#") + '"><span class="qg-tile__scene qg-scene--' + scene + '" aria-hidden="true"></span>' +
      '<div class="qg-tile__body">' + (c.family ? Family({}) : "") + '<h3 class="qg-tile__title">' + esc(c.title || "Spend and save on comfy sofas") + "</h3></div></a>";
  }
  /* 收幾張就輸出幾張 —— 沒有任何依 tiles.length 的分支 */
  function Bento(o) {
    var c = opt(o); guard(c, "Bento");
    var tiles = list(c.tiles, [{ promo: true }, { scene: "sofa", family: true }, { scene: "bed" }]);
    return '<div class="qg-bento">' + tiles.map(function (t) { return Tile(t); }).join("") + "</div>";
  }
  function Rail(o) {
    var c = opt(o); guard(c, "Rail");
    var slides = list(c.slides, ["Glow up with holiday lighting", "Deck your halls", "Less for your dining table"]);
    var label = esc(c.label || "Holiday ideas");
    return '<section class="qg-rail" aria-label="' + label + '"><ul class="qg-rail__track">' + slides.map(function (s, i) {
      return '<li><a class="qg-rail__card" href="#"><span class="qg-tile__scene qg-scene--' + SCENES[i % SCENES.length] + '" aria-hidden="true"></span><p>' + esc(s) + "</p></a></li>";
    }).join("") + '</ul><div class="qg-rail__nav"><span class="qg-rail__bar" aria-hidden="true"></span>' +
      '<button type="button" class="qg-rail__btn" aria-label="Previous" aria-disabled="true"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m10 2 1.4 1.4L6.8 8l4.6 4.6L10 14 4 8Z"/></svg></button>' +
      '<button type="button" class="qg-rail__btn" aria-label="Next"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 2 4.6 3.4 9.2 8l-4.6 4.6L6 14l6-6Z"/></svg></button></div></section>';
  }
  /* 全部層級都輸出，誰顯示由 count.css 依位置與數量決定（原站窄層靠 server 加 --expandable class） */
  function Crumbs(o) {
    var c = opt(o); guard(c, "Crumbs");
    var items = list(c.items, ["Products", "Sofas & armchairs", "Sofas & sectionals"]);
    return '<nav aria-label="Breadcrumb"><ol class="qg-crumbs">' + items.map(function (t, i) {
      var last = i === items.length - 1;
      return "<li>" + (last ? '<span aria-current="page">' + esc(t) + "</span>" : '<a href="#">' + esc(t) + "</a>") + "</li>";
    }).join("") + "</ol></nav>";
  }

  var api = { Button: Button, Chip: Chip, Family: Family, Tile: Tile, Bento: Bento, Rail: Rail, Crumbs: Crumbs,
    FORBIDDEN: FORBIDDEN.slice(),
    components: ["Button", "Chip", "Family", "Tile", "Bento", "Rail", "Crumbs"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.QuorumGrid = api;
})();
