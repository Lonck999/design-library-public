/* ══════════════════════════════════════════════════════════════
   Kinsoku Clamp — 元件輸出 ＋「真的被截了嗎」
   拆解自 zenn.dev，擷取 2026-10-27。overflow-truncated 第 2 份（2/2）

   🔴 截斷全部在 CSS（components/truncate.css）。這支 JS 只做 CSS 做不到的兩件事：
      ① 量「現在真的溢出了嗎」—— 多行設 data-clamped（讓「展開」出現）、單行補 title
      ② 展開／收合：只切 data-expanded 與 aria-expanded
   🔴 紅線：不准在這裡截字。CJK 下字數與寬度無關（全形、半形、emoji 混排寬度可差一倍）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var cls = "kc-btn" + (c.variant === "ghost" ? " kc-btn--ghost" : "");
    if (c.href) return '<a class="' + cls + '" href="' + esc(c.href) + '">' + esc(c.text || "ログイン") + "</a>";
    return '<button type="button" class="' + cls + '">' + esc(c.text || "ログイン") + "</button>";
  }

  /* 文章卡：title 3 行（容器 < 15rem 時 4 行）、使用者列名字讓步、日期讚數不讓步 */
  function Card(o) {
    var c = opt(o);
    return '<article class="kc-card">' +
      '<a class="kc-card__emoji" href="' + esc(c.href || "#") + '" aria-hidden="true" tabindex="-1">' + esc(c.emoji || "📝") + "</a>" +
      '<div class="kc-card__body">' +
      '<a class="kc-card__link" href="' + esc(c.href || "#") + '"><h3 class="kc-card__title kc-title kc-clamp">' + esc(c.title || "") + "</h3></a>" +
      '<div class="kc-user"><span class="kc-user__avatar" aria-hidden="true"></span><div class="kc-user__info">' +
      '<span class="kc-user__name kc-ellipsis">' + esc(c.user || "") + "</span>" +
      (c.pub ? '<span class="kc-user__sep" aria-hidden="true">in</span><span class="kc-user__pub kc-ellipsis">' + esc(c.pub) + "</span>" : "") +
      '<span class="kc-user__meta">' + esc(c.meta || "") + "</span>" +
      "</div></div></div></article>";
  }

  function Tile(o) {
    var c = opt(o);
    return '<article class="kc-card kc-tile">' +
      '<span class="kc-card__emoji" aria-hidden="true">' + esc(c.emoji || "💡") + "</span>" +
      '<div class="kc-card__body"><a class="kc-card__link" href="' + esc(c.href || "#") + '"><h3 class="kc-card__title kc-title kc-clamp">' + esc(c.title || "") + "</h3></a></div></article>";
  }

  function Book(o) {
    var c = opt(o);
    return '<a class="kc-book" href="' + esc(c.href || "#") + '">' +
      '<span class="kc-book__cover" aria-hidden="true"><span class="kc-book__cover-img">' + esc(c.cover || "📘") + "</span></span>" +
      '<span class="kc-book__main"><span class="kc-book__title kc-title kc-clamp">' + esc(c.title || "") + "</span>" +
      '<span class="kc-book__summary kc-clamp">' + esc(c.summary || "") + "</span>" +
      '<span class="kc-book__price">' + esc(c.price || "") + "</span></span></a>";
  }

  /* ── ① 量溢出 ── */
  function measure(root) {
    var d = root || (typeof document !== "undefined" ? document : null);
    if (!d || !d.querySelectorAll) return { clamped: 0, ellipsed: 0 };
    var n = { clamped: 0, ellipsed: 0 };
    d.querySelectorAll(".kc-clamp").forEach(function (el) {
      if (el.getAttribute("data-expanded") === "true") return;
      var cut = el.scrollHeight > el.clientHeight + 1;
      el.setAttribute("data-clamped", cut ? "true" : "false");
      if (cut) n.clamped++;
    });
    d.querySelectorAll(".kc-ellipsis").forEach(function (el) {
      var cut = el.scrollWidth > el.clientWidth + 1;
      if (cut) { el.setAttribute("title", el.textContent.trim()); el.setAttribute("data-ellipsed", "true"); n.ellipsed++; }
      else if (el.getAttribute("data-ellipsed") === "true") { el.removeAttribute("title"); el.removeAttribute("data-ellipsed"); }
    });
    return n;
  }

  /* ── ② 展開／收合 ── */
  function wire(root) {
    var d = root || (typeof document !== "undefined" ? document : null);
    if (!d || !d.addEventListener) return;
    d.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest(".kc-more");
      if (!b) return;
      var t = d.getElementById(b.getAttribute("aria-controls"));
      if (!t) return;
      var open = t.getAttribute("data-expanded") === "true";
      t.setAttribute("data-expanded", open ? "false" : "true");
      b.setAttribute("aria-expanded", open ? "false" : "true");
      b.textContent = open ? (b.getAttribute("data-more") || "続きを読む") : (b.getAttribute("data-less") || "閉じる");
      if (open) measure(d);
    });
    measure(d);
    if (typeof ResizeObserver !== "undefined" && d.body) {
      var raf = 0;
      new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { measure(d); }); }).observe(d.body);
    }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { measure(d); });
  }

  var api = {
    components: ["Button", "Card", "Tile", "Book"],
    Button: Button, Card: Card, Tile: Tile, Book: Book,
    measure: measure, wire: wire
  };
  if (typeof window !== "undefined") window.KinsokuClamp = api;
  if (typeof document !== "undefined" && document && document.readyState) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wire(document); });
    else wire(document);
  }
})();
