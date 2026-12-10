/* ══════════════════════════════════════════════════════════════
   Vacant Cell — 元件行為
   拆解自 zachleat.com，擷取 2026-10-21。presence-driven 第 2 份（2/2）

   🔴 本份的機制**全部在 CSS 裡**。這支 JS 只做 CSS 做不到的事：
      ① 產生元件 HTML —— **一律輸出全部的槽**，空的就留**真正的空字串**
         （原站 11ty 模板：最新一篇的 <dd class="nextprev-prev"></dd> 照樣輸出）
      ② buildToc()：照原站 <table-of-contents selector="main :is(h2, h3)"> 的行為，
         把頁面標題收進 ol —— 收不到就讓 ol 保持空的，由 :has(ol:empty) 收掉整塊
      ③ 🔴 auditWhitespaceSlots()：抓「只有空白字元、所以不算 :empty」的槽

   🔴 紅線：不准用 JS 判斷「空就藏」（el.hidden = !x、style.display='none'、cond && '<dd'）。
      assertNoJsPresenceHacks() 會掃描並 throw。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }

  /* ── 上／下一篇：兩格永遠都在 ──
     🔴 沒有那一篇時，dd 內容是 "" —— 不是 null、不是空格、不是換行。 */
  function cell(post) {
    var p = opt(post);
    if (!p.href || !p.title) return "";
    return '<a href="' + esc(p.href) + '"><span class="vc-np-card">' + esc(p.title) + "</span></a>";
  }
  function NextPrev(o) {
    var c = opt(o);
    return '<dl class="vc-nextprev">' +
      '<dt class="vc-np-next"><span>&lt; Older</span></dt>' +
      '<dd class="vc-np-next">' + cell(c.older) + "</dd>" +
      '<dt class="vc-np-prev"><span>Newer &gt;</span></dt>' +
      '<dd class="vc-np-prev">' + cell(c.newer) + "</dd></dl>";
  }

  /* ── 目錄：標題由 SSR 輸出，ol 由 buildToc 填 ── */
  function Toc(o) {
    var c = opt(o);
    return '<nav class="vc-toc" aria-labelledby="' + esc(c.id || "toc-title") + '">' +
      '<div class="vc-toc__title" id="' + esc(c.id || "toc-title") + '">' + esc(c.title || "On this Page") + "</div>" +
      (c.ssrOnly ? "" : "<ol></ol>") + "</nav>";
  }
  function buildToc(toc, scope, selector) {
    if (!toc) return 0;
    var ol = toc.querySelector("ol");
    if (!ol) return 0;
    var root = scope || document;
    var hs = root.querySelectorAll(selector || "main :is(h2, h3)");
    var html = "";
    hs.forEach(function (h, i) {
      if (!h.id) h.id = "h-" + i;
      html += '<li><a href="#' + esc(h.id) + '">' + esc(h.textContent.trim()) + "</a></li>";
    });
    ol.innerHTML = html;   /* 沒有標題 ⇒ ""，:has(ol:empty) 接手 */
    return hs.length;
  }

  /* ── 列表一列：標籤槽永遠都在 ── */
  function Tag(t) {
    var c = typeof t === "string" ? { text: t } : opt(t);
    if (!c.text) return "";
    return '<a class="vc-tag' + (c.fire ? " vc-tag--fire" : "") + '" href="' + esc(c.href || "#") + '">' + esc(c.text) + "</a>";
  }
  function PostRow(o) {
    var c = opt(o);
    var tags = (Array.isArray(c.tags) ? c.tags : []).map(Tag).join("");
    return '<li class="vc-post"><a class="vc-post__link" href="' + esc(c.href || "#") + '">' + esc(c.title || "Post") +
      '</a><span class="vc-tags">' + tags + "</span></li>";
  }
  function PostList(rows) {
    return '<ul class="vc-posts">' + (Array.isArray(rows) ? rows : []).map(PostRow).join("") + "</ul>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<button type="button" class="vc-btn"' + (c.disabled ? " disabled" : "") + ">" + esc(c.text || "Button") + "</button>";
  }

  /* ── 空白字元槽稽核 ── */
  var SLOT_SEL = ".vc-nextprev dd, .vc-toc ol, .vc-tags";
  function auditWhitespaceSlots(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope) return [];
    var bad = [];
    scope.querySelectorAll(SLOT_SEL).forEach(function (el) {
      if (!el.matches(":empty") && el.children.length === 0 && el.textContent.trim() === "") bad.push(el);
    });
    return bad;
  }

  function assertNoJsPresenceHacks(src) {
    var code = String(src || "");
    var hacks = [
      /\.hidden\s*=\s*!/,
      /style\.display\s*=\s*["']none/,
      /&&\s*['"]<(dd|li|span|ol)/
    ];
    var hit = hacks.filter(function (re) { return re.test(code); });
    if (hit.length) throw new Error("VacantCell：偵測到用 JS 判斷空值的寫法 " + hit.join(" "));
    return true;
  }

  window.VacantCell = {
    components: ["NextPrev", "Toc", "PostList", "PostRow", "Tag", "Button"],
    NextPrev: NextPrev, Toc: Toc, PostList: PostList, PostRow: PostRow, Tag: Tag, Button: Button,
    buildToc: buildToc,
    auditWhitespaceSlots: auditWhitespaceSlots,
    assertNoJsPresenceHacks: assertNoJsPresenceHacks
  };
})();
