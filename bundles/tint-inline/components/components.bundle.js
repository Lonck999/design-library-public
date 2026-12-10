/* ══════════════════════════════════════════════════════════════
   Tint Inline — 元件輸出（純字串函式；不碰 document）
   拆解自 blog.master.dev 文章頁，擷取 2026-11-20。風格分類 underline-coded 第 2 份。

   🔴 元件不收「底線色」「線型」「粗細」「偏移」參數 —— 底線長怎樣由「連結出現在哪裡」決定：
      散文裡 → Link()（字色混出來的底線）；致謝行 → Credits()（Link role 'credit'）；
      站頭／tag／文章卡／按鈕 → 各自的元件（無底線、有非顏色線索）。
   🔴 Link({ role }) 只收 'inline'（預設）／'credit'；其餘 throw（例如有人想傳 'dotted' 或 color）。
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
  var ROLE_NAMES = ["inline", "credit"];

  /* Link({ text, href, role }) */
  function Link(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var r = c.role || "inline";
    if (ROLE_NAMES.indexOf(r) < 0) throw new Error("role 只能是：" + ROLE_NAMES.join("／") + "（底線由位置決定，不接受自訂）");
    var cls = r === "credit" ? "ti-link--credit" : "ti-link";
    return '<a class="' + cls + '" href="' + esc(c.href || "#") + '">' + esc(c.text || "連結") + "</a>";
  }

  function inlineRun(parts, role) {
    return list(parts, []).map(function (x) {
      if (typeof x === "string") return esc(x);
      var k = opt(x);
      if (k.link) return Link({ text: k.link, href: k.href, role: role });
      if (k.code) return "<code>" + esc(k.code) + "</code>";
      return "";
    }).join("");
  }

  /* Prose({ blocks: [ { h2 } | { p: [ "字串", { link, href }, … ] } | { ul: [ [ … ], … ] } ], size, id, byline }) */
  function Prose(o) {
    var c = opt(o);
    var body = list(c.blocks, [{ p: ["段落"] }]).map(function (b) {
      var k = opt(b);
      if (k.h2) return "<h2>" + esc(k.h2) + "</h2>";
      if (k.code) return Code({ code: k.code });
      if (k.ul) return "<ul>" + list(k.ul, []).map(function (li) { return "<li>" + inlineRun(li) + "</li>"; }).join("") + "</ul>";
      return "<p>" + inlineRun(k.p) + "</p>";
    }).join("");
    var by = c.byline ? '<p class="ti-byline">' + inlineRun(c.byline) + "</p>" : "";
    var st = c.size ? ' style="font-size:' + Number(c.size) + 'px"' : "";
    return '<article class="ti-prose"' + (c.id ? ' id="' + esc(c.id) + '"' : "") + st + ">" + by + body + "</article>";
  }

  /* Credits({ parts: [ "字串", { link, href }, … ] }) —— 頁尾致謝行：字是正文色，底線借品牌色 */
  function Credits(o) {
    var c = opt(o);
    return '<footer class="ti-credits"><p>' + inlineRun(list(c.parts, ["感謝 ", { link: "贊助者" }, "。"]), "credit") + "</p></footer>";
  }

  /* Header({ brand, accent, items: [ text ] }) —— 站頭：深色條、連結無底線、hover 才有 */
  function Header(o) {
    var c = opt(o);
    return '<header class="ti-header"><span class="ti-header__brand">' + esc(c.brand || "Master.dev") + (c.accent ? " <span>" + esc(c.accent) + "</span>" : "") + "</span>" +
      list(c.items, ["文章"]).map(function (t) { return '<a class="ti-header__link" href="#">' + esc(t) + "</a>"; }).join("") + "</header>";
  }

  /* Tags({ items: [ text ] }) —— 有框的 tag，不畫底線 */
  function Tags(o) {
    var c = opt(o);
    return '<ul class="ti-tags" aria-label="' + esc(c.label || "標籤") + '">' + list(c.items, ["CSS"]).map(function (t) {
      return '<li><a class="ti-tag" href="#">' + esc(t) + "</a></li>";
    }).join("") + "</ul>";
  }

  /* Cards({ items: [ { title, meta } ] }) —— 文章卡：標題連結無底線，hover 才有 */
  function Cards(o) {
    var c = opt(o);
    return '<div class="ti-cards">' + list(c.items, [{ title: "文章" }]).map(function (it) {
      var k = opt(it);
      return '<section class="ti-card"><h3 class="ti-card__title"><a class="ti-card__link" href="#">' + esc(k.title || "文章") + "</a></h3>" +
        (k.meta ? '<p class="ti-card__meta">' + esc(k.meta) + "</p>" : "") + "</section>";
    }).join("") + "</div>";
  }

  /* Button({ text, href }) —— 框就是可點線索 */
  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<a class="ti-button" href="' + esc(c.href || "#") + '">' + esc(c.text || "了解更多") + "</a>";
  }

  /* Code({ code }) —— 程式碼框（漸層框＋陰影）；裡面的字不是連結，不畫底線 */
  function Code(o) {
    var c = typeof o === "string" ? { code: o } : opt(o);
    return '<div class="ti-code"><pre><code>' + esc(c.code || "") + "</code></pre></div>";
  }

  var api = { Link: Link, Prose: Prose, Credits: Credits, Header: Header, Tags: Tags, Cards: Cards, Button: Button, Code: Code, ROLES: ROLE_NAMES.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TintInline = api;
})();
