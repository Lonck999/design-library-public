/* ══════════════════════════════════════════════════════════════
   Genko Cell — 元件輸出
   拆解自 www.bunshun.co.jp（文藝春秋），擷取 2026-11-01。vertical-writing 第 2 份（2/2）

   🔴 紅線：這支 JS **不量字、不插空白、不算格子**。
      字落在格子裡是 CSS 的事（字距＝格高 − 1em、行距＝格寬，同一個 em）。
      JS 只負責輸出結構；縦中横只在呼叫端明確給 { tcy: "12" } 時包 <span class="gc-tcy">，
      不自動掃數字 —— 3 位以上合成會擠扁，該打全形還是合成是寫稿的人決定的。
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
    var v = c.variant === "black" ? " gc-btn--black" : c.variant === "corner" ? " gc-btn--corner" : "";
    var text = esc(c.text || c.label || "READ MORE");
    if (c.href) return '<a class="gc-btn' + v + '" href="' + esc(c.href) + '">' + text + "</a>";
    return '<button type="button" class="gc-btn' + v + '"' + (c.disabled ? " disabled" : "") + ">" + text + "</button>";
  }

  /* 段落片段：字串照原樣；{ tcy: "12" } → 縦中横；{ dash: true } → 兩格的「――」 */
  function frag(x) {
    if (typeof x === "string") return esc(x);
    var c = opt(x);
    if (c.tcy != null) return '<span class="gc-tcy">' + esc(c.tcy) + "</span>";
    if (c.dash) return '<span class="gc-dash">――</span>';
    return esc(c.text || "");
  }
  function para(p, i) {
    var parts = Array.isArray(p) ? p : [p];
    var indent = i > 0 ? ' class="gc-indent"' : "";
    return "<p" + indent + ">" + parts.map(frag).join("") + "</p>";
  }

  /* 原稿用紙：直排島 ＋ 引文 ＋ 格子本文。rows ＝ 一行幾格（預設 22 ＝ 原站 33em） */
  function Genko(o) {
    var c = opt(o);
    var paras = list(c.items).length ? list(c.items) : [c.text || ""];
    var rows = Math.max(4, Math.min(40, parseInt(c.rows, 10) || 22));
    var html = '<section class="gc-stage"' + (c.label ? ' aria-label="' + esc(c.label) + '"' : "") + '><div class="gc-island" style="--gc-rows: ' + rows + '">';
    if (c.quote) html += '<h2 class="gc-quote">' + esc(c.quote) + "</h2>";
    html += '<div class="gc-genko">';   /* --gc-rows 寫在島上：島與本文共用同一個行長（引文才不會比本文長）*/
    for (var i = 0; i < paras.length; i++) html += para(paras[i], i);
    return html + "</div></div></section>";
  }

  function Heading(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<h2 class="gc-h2' + (c.center ? " gc-center" : "") + '">' + esc(c.text || "") + (c.sub ? "<span>" + esc(c.sub) + "</span>" : "") + "</h2>";
  }

  function Card(o) {
    var c = opt(o);
    return '<a class="gc-card" href="' + esc(c.href || "#") + '"><div class="gc-card__fig">' +
      (c.num ? '<span class="gc-card__num">' + esc(c.num) + "</span>" : "") + "</div>" +
      '<p class="gc-card__title">' + esc(c.title || "") + (c.en ? '<span class="gc-card__en">' + esc(c.en) + "</span>" : "") + "</p></a>";
  }

  function News(o) {
    var c = opt(o);
    var html = '<ul class="gc-news">';
    list(c.items).forEach(function (n) {
      var x = opt(n);
      html += "<li><time" + (x.datetime ? ' datetime="' + esc(x.datetime) + '"' : "") + ">" + esc(x.date || "") + "</time>" +
        (x.tag ? '<span class="gc-tag">' + esc(x.tag) + "</span>" : "") +
        '<a href="' + esc(x.href || "#") + '">' + esc(x.title || "") + "</a></li>";
    });
    return html + "</ul>";
  }

  var api = {
    components: ["Button", "Genko", "Heading", "Card", "News"],
    Button: Button, Genko: Genko, Heading: Heading, Card: Card, News: News
  };
  if (typeof window !== "undefined") window.GenkoCell = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
