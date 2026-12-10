/* ══════════════════════════════════════════════════════════════
   Hairline Mark — 元件輸出（純字串函式；不碰 document）
   拆解自 textualist.org，擷取 2026-11-16。風格分類 glyph-stroked 第 2 份。

   🔴 Mark 的 size 只收 'display'／'entry'／'ornament' —— 描邊寬由階決定，不接受自訂寬度（其餘 throw）
   🔴 星號一律 aria-hidden（原站 hero 的無障礙名稱是「textualist*」，條目前每個都念一次「*」）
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
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || opt(o).title || opt(o).label || d); }
  var SIZES = ["display", "entry", "ornament"];
  var LEVELS = ["h1", "h2", "p", "div", "span"];

  function star(size) {
    return '<span class="hm-star' + (size ? " hm-mark hm-mark--" + size : "") + '" aria-hidden="true">*</span>';
  }

  /* Mark({ text, size: 'display', level: 'h1', star: true })
     size='display' ⇒ 空心字＋星號；'entry'／'ornament' ⇒ 只有星號（text 忽略） */
  function Mark(o) {
    var c = opt(o);
    var size = c.size || "display";
    if (SIZES.indexOf(size) < 0) throw new Error("size 只能是：" + SIZES.join("／"));
    if (size !== "display") return star(size);
    var lv = LEVELS.indexOf(c.level) >= 0 ? c.level : "h1";
    var t = esc(c.text || txt(o, "textualist"));
    return "<" + lv + ' class="hm-mark hm-mark--display">' + t + (c.star === false ? "" : star()) + "</" + lv + ">";
  }

  /* Brand({ text, href }) —— 實心導覽標記 */
  function Brand(o) {
    var c = opt(o);
    return '<a class="hm-brand" href="' + esc(c.href || "./") + '">' + esc(c.text || txt(o, "text")) +
      '<span class="hm-brand__star" aria-hidden="true">*</span></a>';
  }

  /* Nav({ brand, links: [[label, href], ...] }) */
  function Nav(o) {
    var c = opt(o);
    var links = Array.isArray(c.links) ? c.links : [["projects", "#projects"], ["about", "#about"]];
    return '<nav class="hm-nav">' + Brand(c.brand || {}) + '<div class="hm-nav__links">' +
      links.map(function (l) { return '<a href="' + esc(l[1]) + '">' + esc(l[0]) + "</a>"; }).join("") + "</div></nav>";
  }

  /* Hero({ title, tagline }) */
  function Hero(o) {
    var c = opt(o);
    return '<section class="hm-hero">' + Mark({ text: c.title || txt(o, "textualist") }) +
      (c.tagline ? '<p class="hm-tagline">' + esc(c.tagline) + "</p>" : "") + "</section>";
  }

  /* Entry({ title, href, tag, desc, soon }) */
  function Entry(o) {
    var c = opt(o);
    var title = esc(c.title || txt(o, "Entry"));
    var head = c.href ? '<a class="hm-entry__title" href="' + esc(c.href) + '">' + title + "</a>" : '<span class="hm-entry__title">' + title + "</span>";
    return '<div class="hm-entry">' + Mark({ size: "entry" }) + '<div class="hm-entry__body"><div class="hm-entry__row">' + head +
      (c.tag ? '<span class="hm-entry__tag">' + esc(c.tag) + "</span>" : "") +
      (c.soon ? '<span class="hm-entry__soon">Coming soon</span>' : "") + "</div>" +
      (c.desc ? '<p class="hm-entry__desc">' + esc(c.desc) + "</p>" : "") + "</div></div>";
  }

  /* Footer({ copy, links: [[label, href], ...] }) */
  function Footer(o) {
    var c = opt(o);
    var links = Array.isArray(c.links) ? c.links : [["github", "#"], ["contact", "#"]];
    return '<div class="hm-footer-wrap"><footer class="hm-footer"><span>' + esc(c.copy || "textualist © 2026") + "</span>" +
      Mark({ size: "ornament" }) + '<span class="hm-footer__links">' +
      links.map(function (l) { return '<a class="hm-link" href="' + esc(l[1]) + '">' + esc(l[0]) + "</a>"; }).join("") + "</span></footer></div>";
  }

  var api = { Mark: Mark, Brand: Brand, Nav: Nav, Hero: Hero, Entry: Entry, Footer: Footer, SIZES: SIZES.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.HairlineMark = api;
})();
