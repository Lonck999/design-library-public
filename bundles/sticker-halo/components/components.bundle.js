/* ══════════════════════════════════════════════════════════════
   Sticker Halo — 元件輸出（純字串函式；不碰 document）
   拆解自 charm.land，擷取 2026-11-15。風格分類 glyph-stroked 第 1 份。

   🔴 Puffy 的 data-text 必須與可見文字逐字相同（::before 就是讀它畫墨色層，差一個字就錯位）。
      所以 data-text 由這裡從同一個字串產生，不接受外部另給。
   🔴 ink 只收 'violet'（預設）／'deep'／'night' —— 其餘 throw（原站的粉墨 #FF7BF5 對奶油光暈 2.19:1，不收）。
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
  var INKS = ["violet", "deep", "night"];
  var LEVELS = ["h2", "h3", "h4", "p", "span"];

  /* Puffy({ text, level: 'h3', size: 'puffy'|'puff', ink, halo }) */
  function Puffy(o) {
    var c = opt(o); var t = String(c.text || txt(o, "Puffy"));
    var ink = c.ink || "violet";
    if (INKS.indexOf(ink) < 0) throw new Error("ink 只能是：" + INKS.join("／"));
    var lv = LEVELS.indexOf(c.level) >= 0 ? c.level : "h3";
    var cls = "sh-puffy" + (c.size === "puff" ? " sh-puffy--puff" : "");
    var halo = c.halo === "off" || c.halo === "naive" ? ' data-halo="' + c.halo + '"' : "";
    return "<" + lv + ' class="' + cls + '" data-text="' + esc(t) + '"' + (ink !== "violet" ? ' data-ink="' + ink + '"' : "") + halo + ">" + esc(t) + "</" + lv + ">";
  }

  /* Badges([[k, v], ...]) */
  function Badges(list) {
    return '<ul class="sh-badges">' + (Array.isArray(list) ? list : []).map(function (p) {
      return "<li><span>" + esc(p[0]) + "</span><span>" + esc(p[1]) + "</span></li>";
    }).join("") + "</ul>";
  }

  /* Card({ title, badges, text, href, ink, halo }) —— 光暈＝卡片底，標題壓到圖上 */
  function Card(o) {
    var c = opt(o);
    return '<a class="sh-card" href="' + esc(c.href || "#") + '"><div class="sh-card__art" aria-hidden="true"></div><div class="sh-card__info">' +
      Puffy({ text: c.title || txt(o, "Card"), ink: c.ink, halo: c.halo }) + Badges(c.badges || []) +
      "<p>" + esc(c.text || "") + "</p></div></a>";
  }

  /* Button({ text, href }) */
  function Button(o) {
    var c = opt(o); var t = esc(c.text || txt(o, "Button"));
    return c.href ? '<a class="sh-btn" href="' + esc(c.href) + '">' + t + "</a>" : '<button type="button" class="sh-btn">' + t + "</button>";
  }

  var api = { Puffy: Puffy, Badges: Badges, Card: Card, Button: Button, INKS: INKS.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.StickerHalo = api;
})();
