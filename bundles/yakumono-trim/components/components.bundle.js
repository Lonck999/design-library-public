/* ══════════════════════════════════════════════════════════════
   Yakumono Trim — 元件輸出
   拆解自 design.digital.go.jp/dads/，擷取 2026-10-31。cjk-line-breaking 第 2 份（2/2）

   🔴 紅線：這支 JS **不碰標點**。不包 <span>、不插空白、不量行首。
      擠標點是 CSS（text-spacing-trim）＋ 字型（halt）的事 —— JS 插的節點會跑進複製、搜尋、螢幕閱讀器。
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
    var cls = "ym-btn" + (c.variant === "outline" ? " ym-btn--outline" : "");
    var text = esc(c.text || c.label || "検索");
    if (c.href) return '<a class="' + cls + '" href="' + esc(c.href) + '">' + text + "</a>";
    return '<button type="button" class="' + cls + '"' + (c.disabled ? " disabled" : "") + ">" + text + "</button>";
  }

  /* 卡片：整張是一個連結（原站 .card__link）；摘要吃 trim-start */
  function Card(o) {
    var c = opt(o);
    return '<a class="ym-card" href="' + esc(c.href || "#") + '">' +
      '<h3 class="ym-card__title">' + esc(c.title || "") + "</h3>" +
      (c.text || c.dek ? '<p class="ym-card__body">' + esc(c.text || c.dek) + "</p>" : "") +
      "</a>";
  }

  /* 長文容器：段落陣列 → .ym-prose。lang 可指定（ja／zh-Hant），字型與可擠的標點跟著換 */
  function Prose(o) {
    var c = opt(o);
    var paras = list(c.items).length ? list(c.items) : [c.text || ""];
    var lang = c.lang ? ' lang="' + esc(c.lang) + '"' : "";
    var html = '<div class="ym-prose"' + lang + ">";
    if (c.title) html += "<h2>" + esc(c.title) + "</h2>";
    for (var i = 0; i < paras.length; i++) html += "<p>" + esc(typeof paras[i] === "string" ? paras[i] : opt(paras[i]).text) + "</p>";
    return html + "</div>";
  }

  function Note(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<aside class="ym-note ym-prose">' + (c.title ? "<strong>" + esc(c.title) + "</strong><br>" : "") + esc(c.text || "") + "</aside>";
  }

  /* 並排對照：同一段文字，左邊關掉（.ym-raw）、右邊照本份規則 */
  function Compare(o) {
    var c = opt(o);
    var t = esc(c.text || "「行政手続」の「デジタル化」について。");
    var lang = c.lang ? ' lang="' + esc(c.lang) + '"' : "";
    return '<div class="ym-compare"' + lang + ">" +
      '<figure><figcaption>' + esc(c.offLabel || "space-all（關掉）") + '</figcaption><p class="ym-prose ym-raw">' + t + "</p></figure>" +
      '<figure><figcaption>' + esc(c.onLabel || "trim-start（本份）") + '</figcaption><p class="ym-prose">' + t + "</p></figure>" +
      "</div>";
  }

  var api = {
    components: ["Button", "Card", "Prose", "Note", "Compare"],
    Button: Button, Card: Card, Prose: Prose, Note: Note, Compare: Compare
  };
  if (typeof window !== "undefined") window.YakumonoTrim = api;
})();
