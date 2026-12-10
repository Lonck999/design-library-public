/* ══════════════════════════════════════════════════════════════
   Dash Inline — 元件輸出（純字串函式；不碰 document）
   拆解自 Red Hat Design System（ux.redhat.com/foundations/interactions/links），擷取 2026-11-19。風格分類 underline-coded 第 1 份。

   🔴 元件不收「線型」「底線粗細」「偏移」參數 —— 底線長怎樣由「連結出現在哪裡」決定：
      散文裡 → Link()（虛線底線）；導覽／麵包屑／卡片連結清單／CTA → 各自的元件（無底線、有非顏色線索）。
   🔴 Link({ role }) 只收 'inline'（預設）；其餘 throw（例如有人想傳 'dotted' 或 'solid'）。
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
  function list(a, d) { return Array.isArray(a) ? a : d; }
  var ROLES = ["inline"];

  /* Link({ text, href, role }) —— 行內連結（只該出現在句子裡）*/
  function Link(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var r = c.role || "inline";
    if (ROLES.indexOf(r) < 0) throw new Error("role 只能是：" + ROLES.join("／") + "（線型由位置決定，不接受自訂）");
    return '<a class="di-link" href="' + esc(c.href || "#") + '">' + esc(c.text || "連結") + "</a>";
  }

  /* Prose({ blocks: [ { h2 } | { h3 } | { p: [ "字串", { link, href }, … ] } | { ul: [ [ … ], … ] } ], size })
     size：字級（px），給例頁量 offset 隨字級長；預設吃 --di-prose */
  function inlineRun(parts) {
    return list(parts, []).map(function (x) {
      if (typeof x === "string") return esc(x);
      var k = opt(x);
      if (k.link) return Link({ text: k.link, href: k.href });
      if (k.code) return "<code>" + esc(k.code) + "</code>";
      if (k.kbd) return '<kbd class="di-kbd">' + esc(k.kbd) + "</kbd>";
      return "";
    }).join("");
  }
  function Prose(o) {
    var c = opt(o);
    var body = list(c.blocks, [{ p: ["段落"] }]).map(function (b) {
      var k = opt(b);
      if (k.h2) return "<h2>" + esc(k.h2) + "</h2>";
      if (k.h3) return "<h3>" + esc(k.h3) + "</h3>";
      if (k.ul) return "<ul>" + list(k.ul, []).map(function (li) { return "<li>" + inlineRun(li) + "</li>"; }).join("") + "</ul>";
      return "<p>" + inlineRun(k.p) + "</p>";
    }).join("");
    var st = c.size ? ' style="font-size:' + Number(c.size) + 'px"' : "";
    return '<div class="di-prose"' + (c.id ? ' id="' + esc(c.id) + '"' : "") + st + ">" + body + "</div>";
  }

  /* Nav({ label, items: [ text ], current }) —— 側欄導覽：無底線、目前頁有指示條 */
  function Nav(o) {
    var c = opt(o); var cur = c.current || 0;
    return '<nav class="di-nav" aria-label="' + esc(c.label || "章節") + '"><ul class="di-nav__list">' +
      list(c.items, ["總覽"]).map(function (t, i) {
        return '<li><a class="di-nav__link" href="#"' + (i === cur ? ' aria-current="page"' : "") + ">" + esc(t) + "</a></li>";
      }).join("") + "</ul></nav>";
  }

  /* Breadcrumb({ items: [ text ] }) —— 最後一項是目前頁（不是連結）*/
  function Breadcrumb(o) {
    var c = opt(o); var items = list(c.items, ["首頁", "目前頁"]);
    return '<nav class="di-crumbs" aria-label="' + esc(c.label || "麵包屑") + '"><ol>' + items.map(function (t, i) {
      return i === items.length - 1 ? '<li><span aria-current="page">' + esc(t) + "</span></li>"
        : '<li><a class="di-crumb__link" href="#">' + esc(t) + "</a></li>";
    }).join("") + "</ol></nav>";
  }

  /* LinkCard({ title, items: [ text ] }) —— 卡片裡的連結清單：不與非連結文字同行 ⇒ 不畫底線，每列一個箭頭 */
  function LinkCard(o) {
    var c = opt(o);
    return '<section class="di-card"><h3 class="di-card__title">' + esc(c.title || "相關資源") + '</h3><ul class="di-linklist">' +
      list(c.items, ["連結"]).map(function (t) {
        return '<li><a class="di-linklist__link" href="#">' + esc(t) + '<span class="di-linklist__arrow" aria-hidden="true">→</span></a></li>';
      }).join("") + "</ul></section>";
  }

  /* Cta({ text, href }) —— 帶箭頭的行動連結：箭頭就是可點線索 ⇒ 不畫底線 */
  function Cta(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<a class="di-cta" href="' + esc(c.href || "#") + '">' + esc(c.text || "了解更多") + '<span class="di-cta__arrow" aria-hidden="true">→</span></a>';
  }

  var api = { Link: Link, Prose: Prose, Nav: Nav, Breadcrumb: Breadcrumb, LinkCard: LinkCard, Cta: Cta, ROLES: ROLES.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.DashInline = api;
})();
