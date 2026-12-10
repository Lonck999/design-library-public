/* ══════════════════════════════════════════════════════════════
   Headroom Rung — 元件輸出（純字串函式；不碰 document）
   拆解自 patternfly.org（PatternFly v6），擷取 2026-11-26。風格分類 height-gated 第 2 份。

   🔴 元件不知道視窗多高：不收 height／innerHeight／pinned／stuck／vh／tall／short 參數（收到直接 throw）。
      它只收「要哪一層」的名字：Section({ stickyTop: "md" }) ⇒ class hd-m-sticky-top-on-md-height。
      名字不在尺標裡（sm md lg xl 2xl）也 throw —— 不准臨時造一個 "650px" 的門檻。
   🔴 也不在 JS 裡算目前的高度層。原站 React Page 用 resize observer 在 .pf-v6-c-page 寫 pf-m-height-breakpoint-*，
      跟 CSS 的 @media 各算一次（_rr-orig：兩邊門檻一致，但 styles.css 裡 0 條規則吃那個 class）。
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
  var RUNGS = ["sm", "md", "lg", "xl", "2xl"];
  var FORBIDDEN = ["height", "innerHeight", "viewportHeight", "pinned", "stuck", "vh", "tall", "short", "threshold"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) { if (k in c) throw new Error(who + " 不收「" + k + "」參數：釘不釘只由 tokens/height.css 依視窗高度決定，元件只能指定尺標名（" + RUNGS.join("／") + "）"); });
  }
  function rung(v, who, key) {
    if (v == null || v === false) return null;
    if (RUNGS.indexOf(v) < 0) throw new Error(who + " 的「" + key + "」只能是 " + RUNGS.join("／") + "，收到 " + JSON.stringify(v));
    return v;
  }
  /* 尺標名 → 修飾類（唯一的對應處） */
  function mods(c, who) {
    var out = [];
    var t = rung(c.stickyTop, who, "stickyTop"), b = rung(c.stickyBottom, who, "stickyBottom");
    if (t && b) throw new Error(who + " 不能同時 stickyTop 與 stickyBottom");
    if (t) out.push("hd-m-sticky-top-on-" + t + "-height");
    if (b) out.push("hd-m-sticky-bottom-on-" + b + "-height");
    var v = rung(c.visibleOn, who, "visibleOn"), h = rung(c.hiddenOn, who, "hiddenOn");
    if (v === "sm" || h === "sm") throw new Error(who + "：sm＝0rem 永遠成立，visibleOn／hiddenOn 用 sm 等於不用");
    if (v) out.push("hd-m-visible-on-" + v + "-height");
    if (h) out.push("hd-m-hidden-on-" + h + "-height");
    return out;
  }
  function cls(base, extra) { return [base].concat(extra || []).filter(Boolean).join(" "); }

  function Button(o) {
    var c = opt(o); guard(c, "Button");
    var v = c.variant === "secondary" ? " hd-btn--secondary" : c.variant === "link" ? " hd-btn--link" : "";
    return '<button type="button" class="hd-btn' + v + '">' + esc(c.text || "Save") + "</button>";
  }

  function Breadcrumb(o) {
    var c = opt(o); guard(c, "Breadcrumb");
    var items = list(c.items, ["Section home", "Section title", "Section title", "Section landing"]);
    return '<nav aria-label="Breadcrumb"><ol class="hd-breadcrumb">' + items.map(function (t, i) {
      /* 原站：第一項是純文字（Section home），中間是連結，最後一項是目前頁 */
      if (i === items.length - 1) return '<li><span aria-current="page">' + esc(t) + "</span></li>";
      return i === 0 ? "<li><span>" + esc(t) + "</span></li>" : '<li><a href="#">' + esc(t) + "</a></li>";
    }).join("") + "</ol></nav>";
  }

  /* 區塊：kind = breadcrumb（釘住時多 16px 下方內距）| fill（撐滿剩餘高）| 一般 */
  function Section(o) {
    var c = opt(o); guard(c, "Section");
    var kind = c.kind === "breadcrumb" ? "hd-section--breadcrumb" : c.kind === "fill" ? "hd-section--fill" : null;
    var label = c.label ? ' aria-label="' + esc(c.label) + '"' : "";
    return '<section class="' + cls("hd-section", [kind].concat(mods(c, "Section"))) + '"' + label + ">" + (c.html ? String(c.html) : "") + "</section>";
  }

  function ToolbarItem(o) {
    var c = opt(o); guard(c, "ToolbarItem");
    return '<div class="' + cls("hd-toolbar__item", mods(c, "ToolbarItem")) + '">' + (c.html ? String(c.html) : esc(c.text || "")) + "</div>";
  }

  function Chip(o) {
    var c = opt(o); guard(c, "Chip");
    return '<span class="hd-chip">' + esc(c.text || "") + "</span>";
  }

  function Card(o) {
    var c = opt(o); guard(c, "Card");
    return '<article class="hd-card" data-comp="card"><div class="hd-card__body"><h3>' + esc(c.title || "This is a card") + "</h3>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") + "</div></article>";
  }

  function Gallery(o) {
    var c = opt(o); guard(c, "Gallery");
    var cards = list(c.cards, []);
    return '<div class="hd-gallery">' + cards.map(Card).join("") + "</div>";
  }

  function Nav(o) {
    var c = opt(o); guard(c, "Nav");
    var links = list(c.links, ["System panel", "Policy", "Authentication", "Network services", "Server"]);
    var cur = c.current == null ? 0 : c.current;
    return '<nav class="hd-sidebar" aria-label="Global"><ul class="hd-nav">' + links.map(function (t, i) {
      return '<li><a href="#"' + (i === cur ? ' aria-current="page"' : "") + ">" + esc(t) + "</a></li>";
    }).join("") + "</ul></nav>";
  }

  var api = { Button: Button, Breadcrumb: Breadcrumb, Section: Section, ToolbarItem: ToolbarItem, Chip: Chip, Card: Card, Gallery: Gallery, Nav: Nav,
    RUNGS: RUNGS.slice(), FORBIDDEN: FORBIDDEN.slice(),
    components: ["Button", "Breadcrumb", "Section", "ToolbarItem", "Chip", "Card", "Gallery", "Nav"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.HeadroomRung = api;
})();
