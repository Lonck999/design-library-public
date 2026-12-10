/* ══════════════════════════════════════════════════════════════
   Hard Copy — 元件輸出 ＋ 螢幕互動
   拆解自 en.wikipedia.org，擷取 2026-10-25。print-adaptive 第 2 份（2/2）

   🔴 紙上版本**全部在 CSS**（components/print.css）。這支 JS 只做：
      ① 產生元件 HTML（連結一律分「內部 hc-wikilink」與「外部 hc-ext」—— 紙上只有外部印網址）
      ② 螢幕上的主題切換（改 <html> class）與摺疊開合（改 data-collapsed 屬性，不寫 inline style）
      ③ auditLinks()：列出「看起來是外部連結、卻沒標 hc-ext」的 <a> —— 那些紙上不會印網址

   🔴 紅線：不准用 JS 處理列印（beforeprint、window.print() 前切回淺色主題）。
      主題不上紙靠的是 token 包在 @media screen（tokens/colors.css），任何列印路徑都生效。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function arr(a) { return Array.isArray(a) ? a : []; }

  /* 內部連結：同一份文件集合裡的另一篇 —— 紙上不印網址 */
  function WikiLink(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var t = c.text || c.title || "Article";
    return '<a class="hc-wikilink" href="' + esc(c.href || "./" + String(t).replace(/ /g, "_")) + '">' + esc(t) + "</a>";
  }

  /* 外部連結：紙上印出 (網址)。free＝連結文字就是網址（紙上不重印） */
  function Ext(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var href = c.href && c.href !== "#" ? c.href : "https://example.org/";
    var free = !!c.free;
    return '<a class="hc-ext' + (free ? " hc-ext--free" : "") + '" rel="nofollow" href="' + esc(href) + '">' +
      esc(free ? href : (c.text || "External source")) + "</a>";
  }

  function Ref(o) {
    var c = typeof o === "object" && o ? opt(o) : { n: o };
    var n = c.n || 1;
    return '<sup class="hc-ref" id="cite-ref-' + esc(n) + '"><a href="#cite-note-' + esc(n) + '">[' + esc(n) + "]</a></sup>";
  }

  function Hatnote(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<div class="hc-hatnote" role="note">' + esc(c.text || "For other uses, see the disambiguation page.") + "</div>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<button type="button" class="hc-button">' + esc(c.text || "Button") + "</button>";
  }

  function Table(o) {
    var c = opt(o);
    var head = arr(c.head).length ? arr(c.head) : ["Format", "mm"];
    var rows = arr(c.rows).length ? arr(c.rows) : [["A4", "210 × 297"]];
    return '<div class="hc-table-scroll"><table class="hc-table">' +
      (c.caption ? "<caption>" + esc(c.caption) + "</caption>" : "") +
      "<thead><tr>" + head.map(function (h) { return '<th scope="col">' + esc(h) + "</th>"; }).join("") + "</tr></thead><tbody>" +
      rows.map(function (r) { return "<tr>" + arr(r).map(function (x) { return "<td>" + esc(x) + "</td>"; }).join("") + "</tr>"; }).join("") +
      "</tbody></table></div>";
  }

  function Printfooter(o) {
    var c = opt(o);
    var url = c.href || "https://example.org/w/index.php?title=Article&oldid=1";
    return '<div class="hc-printfooter">Retrieved from "<a href="' + esc(url) + '">' + esc(url) + '</a>"</div>';
  }

  var api = {
    components: ["WikiLink", "Ext", "Ref", "Hatnote", "Button", "Table", "Printfooter"],
    WikiLink: WikiLink, Ext: Ext, Ref: Ref, Hatnote: Hatnote, Button: Button, Table: Table, Printfooter: Printfooter
  };

  /* ── ② 主題切換：只改 <html> 的 class（原站 skin-theme-clientpref-*）── */
  var THEMES = ["hc-theme-day", "hc-theme-night", "hc-theme-os"];
  function setTheme(doc, name) {
    var h = doc.documentElement;
    THEMES.forEach(function (t) { h.classList.remove(t); });
    h.classList.add("hc-theme-" + name);
    doc.querySelectorAll("[data-hc-theme]").forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-hc-theme") === name ? "true" : "false");
    });
    try { window.localStorage.setItem("hc-theme", name); } catch (e) { /* 隱私模式：不記 */ }
  }

  /* ── ② 摺疊：只動 data-collapsed 與 aria-expanded —— 不寫 style，紙上規則才不必跟 inline 比 ── */
  function wire(doc) {
    if (!doc || !doc.querySelectorAll) return 0;
    var n = 0;
    doc.querySelectorAll(".hc-collapsible").forEach(function (box) {
      if (box.__hcWired) return; box.__hcWired = true; n++;
      var btn = box.querySelector(".hc-collapsible__toggle");
      if (!btn) return;
      btn.addEventListener("click", function () {
        var closed = box.hasAttribute("data-collapsed");
        if (closed) box.removeAttribute("data-collapsed"); else box.setAttribute("data-collapsed", "");
        btn.setAttribute("aria-expanded", closed ? "true" : "false");
        btn.textContent = closed ? "hide" : "show";
      });
    });
    doc.querySelectorAll("[data-hc-theme]").forEach(function (b) {
      if (b.__hcWired) return; b.__hcWired = true;
      b.addEventListener("click", function () { setTheme(doc, b.getAttribute("data-hc-theme")); });
    });
    var saved = null;
    try { saved = window.localStorage.getItem("hc-theme"); } catch (e) { saved = null; }
    if (saved) setTheme(doc, saved);
    return n;
  }

  /* ── ③ 稽核：正文裡指向別的網域、卻沒標 hc-ext 的連結 —— 紙上不會印出網址 ── */
  function auditLinks(doc) {
    var d = doc || (typeof document !== "undefined" ? document : null);
    if (!d) return [];
    var here = d.location ? d.location.host : "";
    var out = [];
    d.querySelectorAll(".hc-body a[href]").forEach(function (a) {
      if (a.closest(".hc-ref, .hc-printfooter")) return;
      var href = a.getAttribute("href");
      var external = /^(https?:)?\/\//.test(href) && (!here || href.indexOf(here) === -1);
      if (external && !a.classList.contains("hc-ext")) out.push({ el: a, href: href, why: "外部網址但沒有 .hc-ext —— 紙上不印網址" });
      if (!external && a.classList.contains("hc-ext")) out.push({ el: a, href: href, why: "標了 .hc-ext 但不是外部網址 —— 紙上會印出相對路徑" });
    });
    return out;
  }

  api.wire = wire; api.setTheme = setTheme; api.auditLinks = auditLinks;
  window.HardCopy = api;
  if (typeof document !== "undefined" && document && document.readyState) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wire(document); });
    else wire(document);
  }
})();
