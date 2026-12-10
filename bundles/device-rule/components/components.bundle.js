/* ══════════════════════════════════════════════════════════════
   Device Rule — 元件輸出（純字串函式；不碰 document）
   拆解自 linear.app，擷取 2026-11-17。風格分類 device-hairline 第 1 份。

   🔴 元件不收「線寬」參數 —— 線寬只有兩種（hairline／rule），由元件種類決定，不由呼叫端決定。
   🔴 weight 只收 'hairline'（預設）／'rule'；其餘 throw（例如有人想傳 '0.5px'）。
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
  var WEIGHTS = ["hairline", "rule"];

  /* Header({ brand, links: [[text, href]] }) */
  function Header(o) {
    var c = opt(o);
    var links = (Array.isArray(c.links) ? c.links : [["Product", "#"], ["Pricing", "#"]]).map(function (l) {
      return '<a href="' + esc(l[1] || "#") + '">' + esc(l[0]) + "</a>";
    }).join("");
    return '<header class="dr-header"><span class="dr-header__brand">' + esc(c.brand || "Device Rule") + '</span><nav class="dr-header__nav" aria-label="主要">' + links + "</nav></header>";
  }

  /* Card({ title, text, level: 'h3' }) */
  function Card(o) {
    var c = opt(o); var lv = /^h[2-4]$/.test(c.level) ? c.level : "h3";
    return '<article class="dr-card" data-line="hairline"><' + lv + ' class="dr-card__title">' + esc(c.title || txt(o, "Card")) + "</" + lv + '><p class="dr-card__text">' + esc(c.text || "") + "</p></article>";
  }

  /* Frame({ title, body }) —— body 是已轉義的 HTML（通常是 List() 的輸出） */
  function Frame(o) {
    var c = opt(o);
    return '<section class="dr-frame" data-line="frame">' + (c.title ? '<h3 class="dr-card__title">' + esc(c.title) + "</h3>" : "") + (c.body || "") + "</section>";
  }

  /* List([[id, title, meta, avatar]]) */
  function List(rows) {
    return '<ul class="dr-list">' + (Array.isArray(rows) ? rows : []).map(function (r) {
      return '<li class="dr-list__row" data-line="hairline"><span class="dr-list__id">' + esc(r[0]) + "</span><span>" + esc(r[1]) + '</span><span class="dr-list__meta">' + esc(r[2] || "") + "</span>" + (r[3] ? Avatar({ initials: r[3] }) : "") + "</li>";
    }).join("") + "</ul>";
  }

  /* Avatar({ initials, label }) */
  function Avatar(o) {
    var c = opt(o); var t = String(c.initials || txt(o, "DR")).slice(0, 2);
    return '<span class="dr-avatar" data-line="shadow" role="img" aria-label="' + esc(c.label || t) + '">' + esc(t) + "</span>";
  }

  /* Badge({ text, ring: true }) */
  function Badge(o) {
    var c = opt(o);
    return '<span class="dr-badge' + (c.ring ? " dr-badge--ring" : "") + '"' + (c.ring ? ' data-line="ring"' : "") + ">" + esc(c.text || txt(o, "Badge")) + "</span>";
  }

  /* Button({ text, href, variant: 'primary'|'secondary' }) */
  function Button(o) {
    var c = opt(o); var v = c.variant === "secondary" ? "secondary" : "primary";
    var cls = "dr-btn dr-btn--" + v; var t = esc(c.text || txt(o, "Button"));
    return c.href ? '<a class="' + cls + '" data-line="hairline" href="' + esc(c.href) + '">' + t + "</a>" : '<button type="button" class="' + cls + '" data-line="hairline">' + t + "</button>";
  }

  /* Input({ id, label, placeholder }) */
  function Input(o) {
    var c = opt(o); var id = esc(c.id || "dr-input");
    return '<label class="dr-field" for="' + id + '">' + esc(c.label || "Title") + '<input class="dr-input" data-line="hairline" id="' + id + '" placeholder="' + esc(c.placeholder || "") + '"></label>';
  }

  /* Rule({ weight }) —— 獨立分隔線；weight 只能 hairline／rule */
  function Rule(o) {
    var c = opt(o); var w = c.weight || "hairline";
    if (WEIGHTS.indexOf(w) < 0) throw new Error("weight 只能是：" + WEIGHTS.join("／") + "（不接受自訂線寬）");
    return '<hr class="dr-rule" data-line="' + w + '" style="border:0;border-top:var(--dr-' + w + ') solid var(--dr-line-strong);margin:0">';
  }

  var api = { Header: Header, Card: Card, Frame: Frame, List: List, Avatar: Avatar, Badge: Badge, Button: Button, Input: Input, Rule: Rule, WEIGHTS: WEIGHTS.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.DeviceRule = api;
})();
