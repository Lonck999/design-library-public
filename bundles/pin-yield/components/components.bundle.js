/* ══════════════════════════════════════════════════════════════
   Pin Yield — 元件輸出（純字串函式；不碰 document）
   拆解自 apple.com/apple-vision-pro，擷取 2026-11-25。風格分類 height-gated 第 1 份。

   🔴 元件不知道視窗多高：不收 pinned／sticky／height／floor／short／tall 參數（收到直接 throw）。
      釘不釘只有一個來源 —— tokens/height.css 依視窗高度換的 token。
      同一份 Stage() 輸出，放在 1440×900 會釘住、放在 1440×725 會變成 681px 的一般區塊（_py-claims P4／P5）。
   🔴 也不要用 JS 讀 innerHeight 來決定釘不釘：那會跟 CSS 的門檻各算一次，必然漂移。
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
  var FORBIDDEN = ["pinned", "sticky", "height", "floor", "short", "tall", "vh", "viewport"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) { if (k in c) throw new Error(who + " 不收「" + k + "」參數：釘不釘只由 tokens/height.css 依視窗高度決定"); });
  }

  /* 膠囊：variant = neutral（實心 #1D1D1F）| tertiary（線框）| action（#0071E3，產品導覽的 Buy） */
  function Pill(o) {
    var c = opt(o); guard(c, "Pill");
    var v = c.variant === "tertiary" ? " py-btn--tertiary" : c.variant === "action" ? " py-btn--action" : "";
    var sz = c.size === "sm" ? " py-btn--sm" : "";
    return '<a class="py-btn' + v + sz + '" href="' + esc(c.href || "#") + '">' + esc(c.text || "Buy") + "</a>";
  }

  function GlobalNav(o) {
    var c = opt(o); guard(c, "GlobalNav");
    var links = list(c.links, ["Store", "Mac", "iPad", "iPhone", "Watch", "Vision", "Support"]);
    return '<nav class="py-globalnav" aria-label="' + esc(c.label || "Global") + '">' +
      links.map(function (t) { return '<a href="#">' + esc(t) + "</a>"; }).join("") + "</nav>";
  }

  /* 產品導覽：永遠釘住（52px 不吃高度預算） */
  function LocalNav(o) {
    var c = opt(o); guard(c, "LocalNav");
    var links = list(c.links, ["Overview", "Tech Specs"]);
    return '<nav class="py-localnav" aria-label="' + esc(c.label || "Product") + '"><span class="py-localnav__title">' + esc(c.title || "Pin Yield") + "</span>" +
      links.map(function (t) { return '<a class="py-localnav__link" href="#">' + esc(t) + "</a>"; }).join("") +
      Pill({ text: c.secondary || "Book a demo", variant: "tertiary", size: "sm" }) + Pill({ text: c.primary || "Buy", variant: "action", size: "sm" }) + "</nav>";
  }

  /* 舞台：釘住的那一塊。照片由呼叫端給（photoHtml），沒給就用漸層佔位 */
  function Stage(o) {
    var c = opt(o); guard(c, "Stage");
    var id = esc(c.id || "py-mark");
    var ctas = list(c.ctas, [{ text: "Book a demo", variant: "tertiary" }, { text: "Buy" }]);
    return '<section class="py-stage" data-comp="stage" aria-labelledby="' + id + '"><div class="py-stage__pin">' +
      (c.photoHtml ? String(c.photoHtml) : '<div class="py-stage__photo" role="img" aria-label="' + esc(c.photoLabel || "Product photo placeholder") + '"></div>') +
      '<div class="py-stage__scrim"></div><div class="py-stage__copy"><div>' +
      '<h1 class="py-stage__mark" id="' + id + '">' + esc(c.mark || "Pin Yield") + "</h1>" +
      '<p class="py-stage__tagline">' + esc(c.tagline || "") + "</p></div>" +
      '<ul class="py-stage__ctas">' + ctas.map(function (x) { return "<li>" + Pill(x) + "</li>"; }).join("") + "</ul>" +
      "</div></div></section>";
  }

  /* 下一段：釘住期間從底下蓋上來（overlap 由 token 決定，元件不知道） */
  function Cover(o) {
    var c = opt(o); guard(c, "Cover");
    var id = esc(c.id || "py-cover-h");
    return '<section class="py-cover" aria-labelledby="' + id + '"><div class="py-cover__inner">' +
      '<h2 class="py-h2" id="' + id + '">' + esc(c.title || "") + "</h2>" +
      (c.lede ? '<p class="py-lede">' + esc(c.lede) + "</p>" : "") + (c.html ? String(c.html) : "") + "</div></section>";
  }

  function Tile(o) {
    var c = opt(o); guard(c, "Tile");
    return '<article class="py-tile' + (c.large ? " py-tile--lg" : "") + '" data-comp="card"><h3>' + esc(c.title || "") + "</h3><p>" + esc(c.text || "") + "</p></article>";
  }

  function Footer(o) {
    var c = opt(o); guard(c, "Footer");
    return '<footer class="py-footer">' + esc(c.text || "Pin Yield — design-library bundle.") + "</footer>";
  }

  var api = { Pill: Pill, GlobalNav: GlobalNav, LocalNav: LocalNav, Stage: Stage, Cover: Cover, Tile: Tile, Footer: Footer, FORBIDDEN: FORBIDDEN.slice(),
    components: ["Pill", "GlobalNav", "LocalNav", "Stage", "Cover", "Tile", "Footer"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.PinYield = api;
})();
