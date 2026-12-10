/* ══════════════════════════════════════════════════════════════
   Hairline Wrap — 元件輸出（純字串函式，無 DOM 依賴）
   拆解自 joshwcomeau.com，擷取 2026-11-06。fragment-cloned 第 2 份（2/2）

   🔴 紅線：這支 JS **不處理換行**。
      不量寬度、不逐行包 span、不加 white-space: nowrap。
      斷行後每一段長什麼樣，全由 tokens/fragment.css 的 box-decoration-break 決定。
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function txt(o, d) { return typeof o === "string" ? o : (opt(o).text || opt(o).label || d); }

  function Link(o) {
    var c = opt(o);
    return '<a class="hw-link" href="' + esc(c.href || "#") + '">' + esc(txt(o, "very good browser support")) + "</a>";
  }
  function Code(o) { return '<code class="hw-code">' + esc(txt(o, "margin-inline: auto")) + "</code>"; }
  /* 連結包著 code：底線移到晶片底邊（fragment.css ③）*/
  function CodeLink(o) {
    var c = opt(o);
    return '<a class="hw-link" href="' + esc(c.href || "#") + '"><code class="hw-code">' + esc(txt(o, "fit-content")) + "</code></a>";
  }
  function Hit(o) { return '<mark class="hw-hit">' + esc(txt(o, "search match")) + "</mark>"; }
  function Kbd(o) { return '<kbd class="hw-kbd">' + esc(txt(o, "Ctrl")) + "</kbd>"; }
  function Callout(o) {
    var c = opt(o);
    var tone = c.tone === "warning" ? "warning" : c.tone === "success" ? "success" : "info";
    var body = c.html != null ? String(c.html) : "<p>" + esc(c.text || "Callouts re-point --hw-primary; links inside pick up the new underline colour.") + "</p>";
    return '<aside class="hw-callout hw-callout--' + tone + ' hw-prose">' + body + "</aside>";
  }
  function Button(o) {
    var c = opt(o);
    var t = esc(txt(o, "Submit"));
    if (c.href) return '<a class="hw-btn" href="' + esc(c.href) + '">' + t + "</a>";
    return '<button type="button" class="hw-btn"' + (c.disabled ? " disabled" : "") + ">" + t + "</button>";
  }
  function Card(o) {
    var c = opt(o);
    var body = c.html != null ? String(c.html) : "<p>" + esc(c.text || "Card body") + "</p>";
    return '<article class="hw-card"><h3 class="hw-h3 hw-course-title">' + esc(c.title || "Course") + '</h3><div class="hw-prose">' + body + "</div></article>";
  }

  var api = {
    components: ["Link", "Code", "CodeLink", "Hit", "Kbd", "Callout", "Button", "Card"],
    Link: Link, Code: Code, CodeLink: CodeLink, Hit: Hit, Kbd: Kbd, Callout: Callout, Button: Button, Card: Card
  };
  if (typeof window !== "undefined") window.HairlineWrap = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
