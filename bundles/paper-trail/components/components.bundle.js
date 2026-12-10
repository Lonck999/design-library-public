/* ══════════════════════════════════════════════════════════════
   Paper Trail — 元件輸出 ＋ 摺疊行為
   拆解自 vic.gov.au，擷取 2026-10-24。print-adaptive 第 1 份（1/2）

   🔴 本份的機制**全部在 CSS（components/print.css）裡**。這支 JS 只做 CSS 做不到的事：
      ① 產生元件 HTML
      ② 摺疊的開合（螢幕上）—— 用 hidden 屬性，所以紙上的 [hidden] 規則接得住
      ③ auditPrintGaps()：找出「螢幕上藏起來、但沒有任何列印規則會把它攤開」的東西

   🔴 紅線：不准用 JS 處理列印（window.onbeforeprint 展開摺疊、window.print() 前加 class）。
      那是本份要取代的做法：Ctrl+P、瀏覽器選單列印、「另存 PDF」不一定觸發同一個事件，
      而 @media print 對所有路徑都生效。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function arr(a) { return Array.isArray(a) ? a : []; }
  var uid = REDACTED;

  function Link(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<a class="pt-link" href="' + esc(c.href || "#") + '">' + esc(c.text || "Link") + "</a>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var cls = "pt-btn" + (c.variant === "elevated" ? " pt-btn--elevated" : "");
    /* 有 href ⇒ <a>（紙上會印網址）；沒有 ⇒ <button>（紙上隱藏，因為沒有目的地可印） */
    if (c.href) return '<a class="' + cls + '" href="' + esc(c.href) + '">' + esc(c.text || "Continue") + '<span class="pt-btn__icon" aria-hidden="true">→</span></a>';
    return '<button type="button" class="' + cls + '">' + esc(c.text || "Continue") + "</button>";
  }

  function Card(o) {
    var c = opt(o);
    return '<article class="pt-card">' +
      (c.meta ? '<p class="pt-card__meta">' + esc(c.meta) + "</p>" : "") +
      '<h3 class="pt-card__title"><a href="' + esc(c.href || "#") + '">' + esc(c.title || "Title") + "</a></h3>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
      "</article>";
  }

  function Callout(o) {
    var c = opt(o);
    return '<aside class="pt-callout' + (c.variant === "warning" ? " pt-callout--warning" : "") + '">' +
      (c.title ? '<h4 class="pt-callout__title">' + esc(c.title) + "</h4>" : "") +
      "<p>" + esc(c.text || "") + "</p></aside>";
  }

  function Accordion(o) {
    var c = opt(o);
    var items = arr(c.items).length ? arr(c.items) : [{ title: c.title || "Section", text: c.text || "" }];
    var id = "pt-acc-" + (++uid);
    return '<div class="pt-accordion" data-pt-accordion>' +
      '<div class="pt-accordion__bar pt-screen-only"><button type="button" class="pt-linkbtn" data-pt-toggle-all>Open all</button></div>' +
      items.map(function (it, i) {
        var it2 = opt(it);
        return '<div class="pt-accordion__item"><h3 style="margin:0">' +
          '<button type="button" class="pt-accordion__toggle" aria-expanded="false" aria-controls="' + id + "-" + i + '">' +
          esc(it2.title || "Section") + '<span class="pt-accordion__icon" aria-hidden="true"></span></button></h3>' +
          '<div class="pt-accordion__panel" id="' + id + "-" + i + '" hidden>' + (it2.html || "<p>" + esc(it2.text || "") + "</p>") + "</div></div>";
      }).join("") + "</div>";
  }

  function Doc(o) {
    var c = opt(o);
    return '<li><a class="pt-doc" href="' + esc(c.href || "/files/report.pdf") + '" target="_blank">' +
      '<span class="pt-doc__icon" aria-hidden="true"></span><span><span class="pt-doc__name">' + esc(c.title || "Document") +
      '</span><span class="pt-doc__info">' + esc(c.info || "PDF") + "</span></span></a></li>";
  }

  /* ── ② 摺疊開合（螢幕）—— 只動 hidden 與 aria-expanded，不碰 style ── */
  function setItem(btn, open) {
    var panel = btn.ownerDocument.getElementById(btn.getAttribute("aria-controls"));
    btn.setAttribute("aria-expanded", open ? "true" : "false");
    if (panel) panel.hidden = !open;
  }
  function wire(root) {
    if (!root || !root.querySelectorAll) return 0;
    var n = 0;
    root.querySelectorAll("[data-pt-accordion]").forEach(function (acc) {
      if (acc.__ptWired) return; acc.__ptWired = true; n++;
      acc.addEventListener("click", function (e) {
        var t = e.target.closest("button");
        if (!t || !acc.contains(t)) return;
        if (t.hasAttribute("data-pt-toggle-all")) {
          var btns = acc.querySelectorAll(".pt-accordion__toggle");
          var anyClosed = [].some.call(btns, function (b) { return b.getAttribute("aria-expanded") !== "true"; });
          btns.forEach(function (b) { setItem(b, anyClosed); });
          t.textContent = anyClosed ? "Close all" : "Open all";
        } else if (t.classList.contains("pt-accordion__toggle")) {
          setItem(t, t.getAttribute("aria-expanded") !== "true");
        }
      });
    });
    return n;
  }

  /* ── ③ 稽核：螢幕上不可見、而且不在 .pt-screen-only 底下的東西 ──
     這些在紙上**不會**被 print.css 攤開（除非它是 [hidden] 摺疊面板或 <details>），
     等於紙上也看不到 —— 那是有意的（刻意只給螢幕）還是漏了，要人判斷。 */
  function auditPrintGaps(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d) return [];
    var out = [];
    d.querySelectorAll("body *").forEach(function (el) {
      if (el.closest(".pt-screen-only, .pt-print-only, script, style, template")) return;
      if (el.matches(".pt-accordion__panel[hidden]")) return;          /* print.css ① 會攤開 */
      if (el.closest("details:not([open])")) return;                    /* print.css ②b 會攤開（Chrome 131+） */
      var cs = getComputedStyle(el);
      var hiddenHere = cs.display === "none" && !el.parentElement.closest("[hidden]");
      if (hiddenHere && el.textContent.trim()) out.push({ el: el, why: "螢幕上 display:none、不在 .pt-screen-only 底下" });
    });
    return out;
  }

  var api = {
    components: ["Link", "Button", "Card", "Callout", "Accordion", "Doc"],
    Link: Link, Button: Button, Card: Card, Callout: Callout, Accordion: Accordion, Doc: Doc,
    wire: wire, auditPrintGaps: auditPrintGaps
  };
  window.PaperTrail = api;
  if (typeof document !== "undefined" && document && document.readyState) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wire(document); });
    else wire(document);
  }
})();
