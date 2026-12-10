/* ══════════════════════════════════════════════════════════════
   Unseen Cue — 元件輸出（純字串函式；不碰 document）
   拆解自 design-system.service.gov.uk/styles/layout/，擷取 2026-11-21。風格分類 visually-hidden 第 1 份。

   🔴 元件不收 class／hidden／style 參數 —— 哪段字要藏，由「它是哪個角色」決定，元件自己掛 .uc-vh：
        ContextLink({ text, context })   連結尾巴：看得到 text，聽得到 text＋context（原站 16 顆「Open this example in a new tab」）
        Example({ name })                範例框工具列那顆連結＝ContextLink；🔴 name 必填（不填＝十幾顆同名連結）
        SubNav({ heading })              地標的隱藏標題（原站 h2 "Pages in this section"）
        Footer({ heading })              同上（原站 h2 "Support links"）
        Header({ searchLabel })          搜尋框的隱藏 <label>（原站 "Search Design system"）
        Example 的複製鈕                  旁邊一個空的 aria-live="assertive" 隱藏區，wireCopy() 按下時才填字（原站 16 個，全空）
        SkipLink({ target })             .uc-vh-focusable：聚焦／按下才還原
   🔴 隱藏文字不可是空字串（live region 除外）—— 空的 .uc-vh 什麼都不補，只是多一個節點。
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）；wireCopy(root) 要呼叫端傳 root 進來。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function list(a, d) { return Array.isArray(a) ? a : d; }
  var FORBIDDEN = ["class", "className", "hidden", "style"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) { if (k in c) throw new Error(who + " 不收「" + k + "」參數：要藏哪段字由角色決定，不由呼叫端指定"); });
  }
  /* 唯一產生 .uc-vh 的地方 */
  function vh(text, live, tag, attrs) {
    if (!live && !String(text == null ? "" : text).trim()) throw new Error("隱藏文字不可是空的（只有 live region 可以先空著）");
    var t = tag || "span";
    return "<" + t + ' class="uc-vh"' + (attrs || "") + (live ? ' aria-live="' + live + '"' : "") + ">" + esc(text || "") + "</" + t + ">";
  }

  /* SkipLink({ target, text }) —— 頁面第一個可聚焦元素；聚焦／按下時還原成整條焦點色 */
  function SkipLink(o) {
    var c = opt(o); guard(c, "SkipLink");
    return '<a class="uc-skip uc-vh-focusable" href="#' + esc(c.target || "main") + '">' + esc(c.text || "略過導覽，跳到主要內容") + "</a>";
  }

  /* ContextLink({ text, context, href }) —— 看得到的字＋只給聽的人的尾巴 */
  function ContextLink(o) {
    var c = opt(o); guard(c, "ContextLink");
    if (!c.context) throw new Error("ContextLink 要有 context（不需要尾巴就用一般連結）");
    return '<a class="uc-link" href="' + esc(c.href || "#") + '"' + (c.newTab ? ' target="_blank"' : "") + ">" + esc(c.text || "連結") + vh(c.context) + "</a>";
  }

  /* Header({ brand, product, searchLabel, placeholder, id }) */
  function Header(o) {
    var c = opt(o); guard(c, "Header");
    var sid = (c.id || "uc-search") + "-input";
    return '<header class="uc-header"><div class="uc-header__inner">' +
      '<a class="uc-header__brand" href="#">' + esc(c.brand || "GOV.UK") + " <span>" + esc(c.product || "設計系統") + "</span></a>" +
      '<form class="uc-search" role="search" action="#">' + vh(c.searchLabel || "搜尋設計系統", null, "label", ' for="' + esc(sid) + '"') +
      '<input class="uc-search__input" id="' + esc(sid) + '" type="search" placeholder="' + esc(c.placeholder || "搜尋") + '"></form>' +
      "</div></header>";
  }

  /* ServiceNav({ items: [ text ], current }) */
  function ServiceNav(o) {
    var c = opt(o); guard(c, "ServiceNav");
    return '<nav class="uc-servicenav" aria-label="' + esc(c.label || "主選單") + '"><ul>' + list(c.items, ["開始使用"]).map(function (t, i) {
      return "<li" + (i === (c.current || 0) ? ' aria-current="true"' : "") + '><a href="#">' + esc(t) + "</a></li>";
    }).join("") + "</ul></nav>";
  }

  /* SubNav({ heading, sections: [ { title, items: [ text ], current } ] }) —— 側欄；標題只給聽的人（看的人從版面位置就懂） */
  function SubNav(o) {
    var c = opt(o); guard(c, "SubNav");
    return '<nav class="uc-subnav" aria-labelledby="uc-subnav-h">' + vh(c.heading || "本區頁面", null, "h2", ' id="uc-subnav-h"') +
      list(c.sections, [{ title: "版面", items: ["版面"] }]).map(function (s) {
        var k = opt(s);
        return '<p class="uc-subnav__title">' + esc(k.title) + "</p><ul>" + list(k.items, []).map(function (t, i) {
          return "<li" + (i === k.current ? ' aria-current="page"' : "") + '><a href="#">' + esc(t) + "</a></li>";
        }).join("") + "</ul>";
      }).join("") + "</nav>";
  }

  var COLS = ["2-1", "1-1", "3-1"];
  /* Example({ name, cols, code, id }) —— 範例框：工具列連結＋網格＋程式碼＋複製鈕（含空的 live region） */
  function Example(o) {
    var c = opt(o); guard(c, "Example");
    if (!c.name) throw new Error("Example 要有 name：工具列那顆「另開新分頁檢視範例」靠它區分（原站 16 顆同字、名稱各不同）");
    var cols = c.cols || "2-1";
    if (COLS.indexOf(cols) < 0) throw new Error("cols 只能是：" + COLS.join("／"));
    var cells = cols.split("-").map(function (n) { return "<div>" + n + " 份</div>"; }).join("");
    return '<div class="uc-example"' + (c.id ? ' id="' + esc(c.id) + '"' : "") + ">" +
      '<div class="uc-example__toolbar">' + ContextLink({ text: "另開新分頁檢視範例", context: "：" + c.name, newTab: true }) + "</div>" +
      '<div class="uc-example__body"><div class="uc-grid" data-cols="' + cols + '">' + cells + "</div></div>" +
      '<div class="uc-code"><button class="uc-copy" type="button" data-uc-copy>複製程式碼</button>' + vh("", "assertive") +
      "<pre><code>" + esc(c.code || '<div class="uc-grid" data-cols="' + cols + '">…</div>') + "</code></pre></div></div>";
  }

  /* Footer({ heading, links: [ text ] }) */
  function Footer(o) {
    var c = opt(o); guard(c, "Footer");
    return '<footer class="uc-footer"><div class="uc-footer__inner">' + vh(c.heading || "支援連結", null, "h2") + "<ul>" +
      list(c.links, ["無障礙聲明"]).map(function (t) { return '<li><a href="#">' + esc(t) + "</a></li>"; }).join("") +
      "</ul><p>內容依開放政府授權 v3.0 提供。</p></div></footer>";
  }

  /* wireCopy(root, { done }) —— 複製鈕：寫進剪貼簿後，把「已複製程式碼」填進旁邊那個隱藏的 live region（讀屏器會念） */
  function wireCopy(root, o) {
    var c = opt(o); var msg = c.done || "已複製程式碼";
    list(Array.prototype.slice.call(root.querySelectorAll("[data-uc-copy]")), []).forEach(function (btn) {
      btn.addEventListener("click", function () {
        var box = btn.parentNode; var code = box.querySelector("code"); var live = box.querySelector(".uc-vh[aria-live]");
        var nav = root.defaultView ? root.defaultView.navigator : (root.ownerDocument && root.ownerDocument.defaultView.navigator);
        try { if (nav && nav.clipboard) nav.clipboard.writeText(code ? code.textContent : ""); } catch (e) { /* 剪貼簿權限被拒時仍要播報按下了 */ }
        btn.textContent = "已複製"; if (live) live.textContent = msg;
      });
    });
  }

  var api = { SkipLink: SkipLink, ContextLink: ContextLink, Header: Header, ServiceNav: ServiceNav, SubNav: SubNav, Example: Example, Footer: Footer, wireCopy: wireCopy, COLS: COLS.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.UnseenCue = api;
})();
