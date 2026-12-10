/* ══════════════════════════════════════════════════════════════
   Bulkhead — 元件輸出
   拆解自 infrequently.org，擷取 2026-11-02。render-contained 第 2 份（2/2）

   🔴 紅線：這支 JS **不碰 containment**。
      哪一塊是哪種艙由 class 決定（tokens/bulkhead.css），JS 只輸出結構。
      原站的 <share-button> 是 Web Component（shadow DOM），本份改成 light DOM 的
      .bh-share —— 艙宣告掛在宿主上，不必知道裡面是不是 shadow root。
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行；paint-budget 就壞在這）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function list(a) { return Array.isArray(a) ? a : []; }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var text = esc(c.text || c.label || "Read more");
    if (c.href) return '<a class="bh-btn" href="' + esc(c.href) + '">' + text + "</a>";
    return '<button type="button" class="bh-btn"' + (c.disabled ? " disabled" : "") + ">" + text + "</button>";
  }

  var ICONS = {
    share: "M12 3l4 4h-3v7h-2V7H8l4-4zM5 12h2v7h10v-7h2v9H5v-9z",
    link: "M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1 1.4 1.4 1-1a2 2 0 1 1 2.83 2.83l-3 3a2 2 0 0 1-2.83 0L10 14zm4-4a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1-1.4-1.4-1 1a2 2 0 1 1-2.83-2.83l3-3a2 2 0 0 1 2.83 0L14 10z"
  };
  /* widget 艙：每顆按鈕 hover 放大 1.7 倍，艙不含 paint 才畫得出來 */
  function Share(o) {
    var c = opt(o);
    var items = list(c.items).length ? list(c.items) : [{ icon: "share", label: "Share" }, { icon: "link", label: "Copy link" }];
    var html = '<span class="bh-share" role="group" aria-label="' + esc(c.label || "Share") + '">';
    items.forEach(function (it) {
      var x = opt(it); var d = ICONS[x.icon] || ICONS.share;
      html += '<button type="button" aria-label="' + esc(x.label || "Share") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg></button>';
    });
    return html + "</span>";
  }

  /* room 艙：一篇文章 */
  function Article(o) {
    var c = opt(o);
    var paras = list(c.paragraphs).length ? list(c.paragraphs) : [c.text || ""];
    var html = "<article>";
    html += "<header>" + Share(c.share) + "<h2>" + (c.href ? '<a class="bh-permalink" href="' + esc(c.href) + '">' + esc(c.title || "") + "</a>" : esc(c.title || "")) + "</h2>";
    if (c.meta) html += '<p class="bh-meta">' + esc(c.meta) + "</p>";
    html += "</header>";
    paras.forEach(function (p) { html += "<p>" + esc(p) + "</p>"; });
    return html + "</article>";
  }

  /* room 艙：程式碼（行號 counter 被 contain: style 關在艙裡） */
  function Code(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var lines = list(c.lines).length ? list(c.lines) : String(c.text || "").split("\n");
    return '<pre class="bh-code"><code>' + lines.map(function (l) { return '<span class="line">' + esc(l) + "</span>"; }).join("") + "</code></pre>";
  }

  /* strip 艙：寬內容不准撐開父層 */
  function Filmstrip(o) {
    var c = opt(o);
    var n = Math.max(1, Math.min(60, parseInt(c.frames, 10) || 12));
    var step = parseFloat(c.step) || 0.5;
    var html = '<div class="bh-strip" role="region" tabindex="0" aria-label="' + esc(c.label || "Filmstrip") + '"><div class="bh-filmstrip">';
    for (var i = 0; i < n; i++) html += "<figure><div></div><figcaption>" + (i * step).toFixed(1) + "s</figcaption></figure>";
    return html + "</div></div>";
  }

  function Card(o) {
    var c = opt(o);
    return '<a class="bh-card" href="' + esc(c.href || "#") + '"><h3>' + esc(c.title || "") + "</h3>" + (c.text ? "<p>" + esc(c.text) + "</p>" : "") + "</a>";
  }

  function Footnotes(o) {
    var c = opt(o);
    var html = '<p class="bh-footnotes-sep">' + esc(c.label || "notes") + '</p><section class="bh-footnotes"><ol>';
    list(c.items).forEach(function (t) { html += "<li>" + esc(t) + "</li>"; });
    return html + "</ol></section>";
  }

  var api = {
    components: ["Button", "Share", "Article", "Code", "Filmstrip", "Card", "Footnotes"],
    Button: Button, Share: Share, Article: Article, Code: Code, Filmstrip: Filmstrip, Card: Card, Footnotes: Footnotes
  };
  if (typeof window !== "undefined") window.Bulkhead = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
