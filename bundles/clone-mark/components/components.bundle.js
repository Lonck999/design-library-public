/* ══════════════════════════════════════════════════════════════
   Clone Mark — 元件輸出（純字串函式，無 DOM 依賴）
   拆解自 polypane.app，擷取 2026-11-05。fragment-cloned 第 1 份（1/2）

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
    return '<a class="cm-link" href="' + esc(c.href || "#") + '">' + esc(txt(o, "Read the docs")) + "</a>";
  }
  function Punch(o) {
    var c = opt(o);
    var tone = c.tone === "gold" ? " cm-punch--gold" : c.tone === "teal" ? " cm-punch--teal" : "";
    return '<span class="cm-punch' + tone + '">' + esc(txt(o, "while you build")) + "</span>";
  }
  function Mark(o) {
    var c = opt(o);
    return '<mark class="cm-mark' + (c.strong ? " cm-mark--strong" : "") + '">' + esc(txt(o, "highlighted")) + "</mark>";
  }
  function Code(o) { return '<code class="cm-code">' + esc(txt(o, "box-decoration-break")) + "</code>"; }
  function Flow(o) { return '<span class="cm-flow">' + esc(txt(o, "one ribbon across the sentence")) + "</span>"; }
  function Tag(o) {
    var c = opt(o);
    return '<a class="cm-tag" href="' + esc(c.href || "#") + '">' + esc(txt(o, "Tag")) + "</a>";
  }
  function Button(o) {
    var c = opt(o);
    var cls = "cm-btn" + (c.ghost ? " cm-btn--ghost" : "");
    var t = esc(txt(o, "Start Free Trial"));
    if (c.href) return '<a class="' + cls + '" href="' + esc(c.href) + '">' + t + "</a>";
    return '<button type="button" class="' + cls + '"' + (c.disabled ? " disabled" : "") + ">" + t + "</button>";
  }
  /* 一張卡：標題＋一段可含行內裝飾的文字（html 由呼叫端組，已 esc 的元件字串可直接放）*/
  function Card(o) {
    var c = opt(o);
    var body = c.html != null ? String(c.html) : "<p>" + esc(c.text || c.dek || "Card body") + "</p>";
    return '<article class="cm-card"><h4 class="cm-h4">' + esc(c.title || "Title") + '</h4><div class="cm-prose">' + body + "</div></article>";
  }
  function Heading(o) {
    var c = opt(o);
    var lead = esc(c.lead != null ? c.lead : "See every screen, device & user preference, ");
    return '<h1 class="cm-h1">' + lead + Punch({ text: c.punch || c.text || "while you build", tone: c.tone }) + ".</h1>";
  }

  var api = {
    components: ["Link", "Punch", "Mark", "Code", "Flow", "Tag", "Button", "Card", "Heading"],
    Link: Link, Punch: Punch, Mark: Mark, Code: Code, Flow: Flow, Tag: Tag, Button: Button, Card: Card, Heading: Heading
  };
  if (typeof window !== "undefined") window.CloneMark = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
