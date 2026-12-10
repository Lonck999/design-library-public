/* ══════════════════════════════════════════════════════════════
   Tucked Label — 元件輸出（純字串函式；不碰 document）
   拆解自 en.wikipedia.org/wiki/Typography（Vector 2022 ＋ Codex），擷取 2026-11-22。風格分類 visually-hidden 第 2 份。

   🔴 IconButton 的 label 必填，而且永遠寫進 markup（第二個 <span>）：
        IconButton({ icon, label, iconOnly })  iconOnly 預設 true ⇒ 父層掛 .tl-btn--icon-only，hidden.css 用 `> span + span` 收起標籤
                                               iconOnly false ⇒ 同一份 markup、不掛修飾類 ⇒ 標籤看得到（主張 T3）
      ⇒ 名稱從內容來；🔴 不收 aria-label／ariaLabel（不准有第二個名字來源 —— 原站下拉的假按鈕就是 checkbox 的 aria-label
        ＋ label 裡的隱藏 span 兩份同字，_wh-orig G 8 顆；本份只留一份）、不收 class／hidden／style（要不要藏由 iconOnly 與角色決定）
      title 可給：它變成「描述」不是「名稱」（原站 Save：name「Save」、title「Add this page to your saved items」，主張 T5）
   其他角色：
        Toc({ sections })                 每個有子目錄的一級項目一顆 sm 展開鈕，label 由章節名產生「切換「歷史」子章節」—— 🔴 不隨展開狀態改字，狀態給 aria-expanded
        References({ items })             回連前的「跳回引用處：」（.tl-backlink__label）只給聽的人
        PageBar({ save, toolsLabel })     頁面工具列：「儲存」（有 title＝描述）、「工具」兩顆圖示按鈕
        SkipLink({ target })              未聚焦時被同一條隱藏規則收起；聚焦／按下時還原成普通連結
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）；wire(root) 要呼叫端傳 root。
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
  var FORBIDDEN = ["class", "className", "hidden", "style", "aria-label", "ariaLabel"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) { if (k in c) throw new Error(who + " 不收「" + k + "」參數：名稱寫在 label 裡、藏不藏由 iconOnly 與角色決定"); });
  }
  function need(v, who, what) { if (!String(v == null ? "" : v).trim()) throw new Error(who + " 要有 " + what); return v; }
  var ICONS = ["menu", "search", "save", "tools", "toc", "expand"];

  /* IconButton({ icon, label, iconOnly = true, size: "md"|"sm", title, href, id, controls, expanded, act }) */
  function IconButton(o) {
    var c = opt(o); guard(c, "IconButton");
    need(c.label, "IconButton", "label（看不到也要有：它就是這顆按鈕的名字）");
    if (ICONS.indexOf(c.icon) < 0) throw new Error("icon 只能是：" + ICONS.join("／"));
    var iconOnly = c.iconOnly !== false;
    var cls = "tl-btn tl-btn--quiet" + (c.size === "sm" ? " tl-btn--sm" : "") + (c.act ? " tl-" + esc(c.act) : "") + (iconOnly ? " tl-btn--icon-only" : "");
    var attrs = (c.id ? ' id="' + esc(c.id) + '"' : "") + (c.title ? ' title="' + esc(c.title) + '"' : "") +
      (c.controls ? ' aria-controls="' + esc(c.controls) + '"' : "") + (c.expanded != null ? ' aria-expanded="' + (c.expanded ? "true" : "false") + '"' : "");
    var inner = '<span class="tl-icon tl-icon--' + c.icon + '"></span><span>' + esc(c.label) + "</span>";
    return c.href
      ? '<a class="' + cls + '" href="' + esc(c.href) + '"' + attrs + ">" + inner + "</a>"
      : '<button class="' + cls + '" type="button"' + attrs + ">" + inner + "</button>";
  }

  /* SkipLink({ target, text }) —— 頁面第一個可聚焦元素 */
  function SkipLink(o) {
    var c = opt(o); guard(c, "SkipLink");
    return '<a class="tl-skip" href="#' + esc(c.target || "content") + '">' + esc(c.text || "跳到內容") + "</a>";
  }

  /* Header({ brand, tagline, menuLabel, searchLabel, placeholder }) —— 寬版：搜尋框＋看得到字的「搜尋」鈕；窄版：同名的圖示按鈕 */
  function Header(o) {
    var c = opt(o); guard(c, "Header");
    var s = c.searchLabel || "搜尋";
    return '<header class="tl-header">' +
      IconButton({ icon: "menu", label: c.menuLabel || "主選單", controls: "tl-mainmenu", expanded: false, act: "menu" }) +
      '<a class="tl-brand" href="#">' + esc(c.brand || "維基百科") + "<small>" + esc(c.tagline || "自由的百科全書") + "</small></a>" +
      '<form class="tl-search" id="tl-search" role="search" action="#">' +
        '<input class="tl-search__input" type="search" name="q" aria-label="' + esc(c.searchInputLabel || "搜尋維基百科") + '" placeholder="' + esc(c.placeholder || "搜尋維基百科") + '">' +
        '<button class="tl-btn tl-btn--framed" type="submit">' + esc(s) + "</button></form>" +
      '<div class="tl-header__end">' + IconButton({ icon: "search", label: s, href: "#tl-search", title: c.searchTitle || "搜尋維基百科", act: "search-toggle" }) + "</div>" +
      "</header>";
  }

  /* TitleBar({ title, tocLabel }) —— h1 ＋ 窄版才出現的目錄開關 */
  function TitleBar(o) {
    var c = opt(o); guard(c, "TitleBar");
    return '<div class="tl-titlebar">' +
      IconButton({ icon: "toc", label: c.tocLabel || "切換目錄", controls: "tl-toc", expanded: false, act: "toc-open" }) +
      "<h1>" + esc(need(c.title, "TitleBar", "title")) + "</h1></div>";
  }

  /* PageBar({ tabs: [ text ], current, views: [ text ], currentView, save: { label, title }, toolsLabel })
     —— 條目／討論分頁＋閱讀／編輯…＋兩顆圖示按鈕（原站 .vector-page-toolbar-container：底下一條 0 1px #C8CCD1 的陰影線） */
  function PageBar(o) {
    var c = opt(o); guard(c, "PageBar");
    var sv = opt(c.save);
    function tabs(a, cur, lab) {
      return '<nav class="tl-tabs" aria-label="' + esc(lab) + '"><ul>' + list(a, []).map(function (t, i) {
        return "<li" + (i === (cur || 0) ? ' class="is-selected"' : "") + '><a href="#"' + (i === (cur || 0) ? ' aria-current="page"' : "") + ">" + esc(t) + "</a></li>";
      }).join("") + "</ul></nav>";
    }
    return '<div class="tl-pagebar">' + tabs(c.tabs || ["條目", "討論"], c.current, c.tabsLabel || "命名空間") +
      '<div class="tl-pagebar__end">' + tabs(c.views || ["閱讀", "編輯", "檢視歷史"], c.currentView, c.viewsLabel || "檢視") +
      '<div class="tl-tools">' + IconButton({ icon: "save", label: sv.label || "儲存", title: sv.title || "加入你的已儲存項目", act: "save" }) +
      IconButton({ icon: "tools", label: c.toolsLabel || "工具", act: "tools" }) + "</div></div></div>";
  }

  /* Toc({ heading, sections: [ { id, num, title, items: [ { id, num, title } ], expanded } ] }) */
  function Toc(o) {
    var c = opt(o); guard(c, "Toc");
    return '<nav class="tl-toc" id="tl-toc" aria-labelledby="tl-toc-h"><h2 class="tl-toc__title" id="tl-toc-h">' + esc(c.heading || "目錄") + "</h2><ul>" +
      list(c.sections, []).map(function (s) {
        var k = opt(s); need(k.title, "Toc 的章節", "title");
        var sub = list(k.items, []);
        var link = '<a href="#' + esc(k.id) + '"><span class="tl-toc__num">' + esc(k.num) + "</span>" + esc(k.title) + "</a>";
        if (!sub.length) return "<li>" + link + "</li>";
        var sid = "toc-" + esc(k.id) + "-sub";
        return "<li>" + link + IconButton({ icon: "expand", size: "sm", label: "切換「" + k.title + "」子章節", controls: sid, expanded: k.expanded !== false, act: "toc-toggle" }) +
          '<ul id="' + sid + '">' + sub.map(function (t) { var q = opt(t); return '<li><a href="#' + esc(q.id) + '"><span class="tl-toc__num">' + esc(q.num) + "</span>" + esc(q.title) + "</a></li>"; }).join("") + "</ul></li>";
      }).join("") + "</ul></nav>";
  }

  /* References({ label, items: [ { id, backs: ["a","b"] | 1, text } ] }) —— 回連：看得到 ^／↑ 與字母，聽得到「跳回引用處：」 */
  function References(o) {
    var c = opt(o); guard(c, "References");
    var lab = need(c.label || "跳回引用處：", "References", "label");
    return '<ol class="tl-refs">' + list(c.items, []).map(function (it) {
      var k = opt(it); var b = k.backs;
      var links = Array.isArray(b)
        ? "^ " + b.map(function (x) { return '<a href="#cite-' + esc(k.id) + "-" + esc(x) + '"><sup>' + esc(x) + "</sup></a>"; }).join(" ")
        : '<a href="#cite-' + esc(k.id) + '">↑</a>';
      return '<li id="ref-' + esc(k.id) + '"><span class="tl-backlink"><span class="tl-backlink__label">' + esc(lab) + "</span>" + links + "</span>" + esc(k.text) + "</li>";
    }).join("") + "</ol>";
  }

  /* Footer({ links }) */
  function Footer(o) {
    var c = opt(o); guard(c, "Footer");
    return '<footer class="tl-footer"><p>' + esc(c.note || "本頁面最後修訂於 2026 年 11 月 22 日。文字依 CC BY-SA 4.0 授權。") + "</p><ul>" +
      list(c.links, ["隱私政策", "關於維基百科", "免責聲明"]).map(function (t) { return '<li><a href="#">' + esc(t) + "</a></li>"; }).join("") + "</ul></footer>";
  }

  /* wire(root) —— 展開鈕只改 aria-expanded（字不變）；窄版目錄開關同時在骨架上掛 data-toc-open */
  function wire(root) {
    Array.prototype.slice.call(root.querySelectorAll(".tl-toc-toggle, .tl-toc-open, .tl-menu")).forEach(function (b) {
      b.addEventListener("click", function () {
        var on = b.getAttribute("aria-expanded") !== "true";
        b.setAttribute("aria-expanded", on ? "true" : "false");
        if (b.classList.contains("tl-toc-open")) {
          var shell = root.querySelector(".tl-shell"); if (shell) { if (on) shell.setAttribute("data-toc-open", ""); else shell.removeAttribute("data-toc-open"); }
        }
      });
    });
  }

  var api = { IconButton: IconButton, SkipLink: SkipLink, Header: Header, TitleBar: TitleBar, PageBar: PageBar, Toc: Toc, References: References, Footer: Footer, wire: wire, ICONS: ICONS.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TuckedLabel = api;
})();
