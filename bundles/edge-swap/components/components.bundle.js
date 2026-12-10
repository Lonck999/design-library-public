/* ══════════════════════════════════════════════════════════════
   Edge Swap — 元件輸出（純字串函式；不碰 document）
   拆解自 apple.com/ae-ar，擷取 2026-11-23。風格分類 direction-mirrored 第 1 份。

   🔴 元件不知道自己在哪個方向：不收 rtl／direction／flip／left／right 參數（收到直接 throw）。
      方向只有一個來源 —— 祖先的 dir 屬性 → tokens/direction.css 的 token。
      同一份輸出放進 <html dir="rtl"> 或 <div dir="ltr"> 就是彼此的鏡像（主張 E8）。
   🔴 圖示翻不翻由「名字」決定，不由呼叫端決定：
        有方向意義（指向起點／終點）：chevron（往終點）、back（往起點）、arrow（往終點）⇒ 自動掛 .es-icon--dir
        沒有方向意義：search、bag、close、play ⇒ 永遠不翻（播放鍵的三角形在 RTL 也指向右：它代表時間，不代表閱讀方向）
      SVG 一律畫成 LTR 的樣子（chevron 指向右），翻面交給 CSS 的 scale: var(--es-factor) 1。
   唯一收 dir 的是 LocaleBanner：它是「別的語言的孤島」，dir 與 lang 必填（原站 zh-TW 地區選擇橫幅）。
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
  var FORBIDDEN = ["rtl", "direction", "dir", "flip", "left", "right", "mirror"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) { if (k in c) throw new Error(who + " 不收「" + k + "」參數：方向只來自祖先的 dir 屬性"); });
  }
  function need(v, who, what) { if (!String(v == null ? "" : v).trim()) throw new Error(who + " 要有 " + what); return v; }

  var PATHS = {
    chevron: '<path d="M4.5 1.5 10 8l-5.5 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    back: '<path d="M11 1.5 5.5 8l5.5 6.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    arrow: '<path d="M2 8h11M9 3.5 13.5 8 9 12.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    search: '<circle cx="6.8" cy="6.8" r="4.8" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="m10.4 10.4 4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>',
    bag: '<path d="M3 5h10l-.8 9.5H3.8z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><path d="M5.5 5V4a2.5 2.5 0 0 1 5 0v1" fill="none" stroke="currentColor" stroke-width="1.4"/>',
    close: '<path d="m3.5 3.5 9 9m0-9-9 9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    play: '<path d="M5 3v10l8-5z" fill="currentColor"/>'
  };
  var DIRECTIONAL = ["chevron", "back", "arrow"];
  var ICONS = Object.keys(PATHS);

  /* Icon(name) —— 翻不翻由名字決定 */
  function Icon(name, o) {
    var c = opt(o); guard(c, "Icon");
    if (!PATHS[name]) throw new Error("icon 只能是：" + ICONS.join("／"));
    var cls = "es-icon es-icon--" + name + (DIRECTIONAL.indexOf(name) >= 0 ? " es-icon--dir" : "");
    return '<svg class="' + cls + '" viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + PATHS[name] + "</svg>";
  }

  /* MoreLink({ text, href }) —— chevron 在終點那一側（DOM 順序在文字後面，flex 依 direction 排） */
  function MoreLink(o) {
    var c = opt(o); guard(c, "MoreLink"); need(c.text, "MoreLink", "text");
    return '<a class="es-more" href="' + esc(c.href || "#") + '"><span>' + esc(c.text) + "</span>" + Icon("chevron") + "</a>";
  }

  /* Pill({ text, href, variant: "solid"|"outline" }) */
  function Pill(o) {
    var c = opt(o); guard(c, "Pill"); need(c.text, "Pill", "text");
    return '<a class="es-pill' + (c.variant === "outline" ? " es-pill--outline" : "") + '" href="' + esc(c.href || "#") + '">' + esc(c.text) + "</a>";
  }

  /* GlobalNav({ brand, items: [{ text, href, sub: [{ text, href }], backLabel }], searchLabel, bagLabel }) */
  function GlobalNav(o) {
    var c = opt(o); guard(c, "GlobalNav");
    var items = list(c.items, []);
    var lis = items.map(function (it, i) {
      it = opt(it); guard(it, "GlobalNav.item"); need(it.text, "GlobalNav.item", "text");
      if (Array.isArray(it.sub) && it.sub.length) {
        var fid = "es-flyout-" + (c.idPrefix || "") + i;
        return '<li class="es-nav__item"><button class="es-nav__link" type="button" aria-expanded="false" aria-controls="' + fid + '">' + esc(it.text) + "</button>" +
          '<ul class="es-flyout" id="' + fid + '">' +
          (it.backLabel ? '<li><button class="es-back" type="button">' + Icon("back") + "<span>" + esc(it.backLabel) + "</span></button></li>" : "") +
          it.sub.map(function (s) { s = opt(s); return '<li><a href="' + esc(s.href || "#") + '">' + esc(s.text) + "</a></li>"; }).join("") + "</ul></li>";
      }
      return '<li class="es-nav__item"><a class="es-nav__link" href="' + esc(it.href || "#") + '">' + esc(it.text) + "</a></li>";
    }).join("");
    return '<nav class="es-nav" aria-label="' + esc(need(c.label, "GlobalNav", "label")) + '"><div class="es-nav__inner"><ul class="es-nav__list">' +
      '<li class="es-nav__item"><a class="es-nav__link es-nav__brand" href="#">' + esc(c.brand || "") + "</a></li>" + lis +
      '<li class="es-nav__item"><a class="es-nav__link" href="#">' + Icon("search") + '<span class="es-sr">' + esc(need(c.searchLabel, "GlobalNav", "searchLabel")) + "</span></a></li>" +
      '<li class="es-nav__item"><a class="es-nav__link" href="#">' + Icon("bag") + '<span class="es-sr">' + esc(need(c.bagLabel, "GlobalNav", "bagLabel")) + "</span></a></li>" +
      "</ul></div></nav>";
  }

  /* Tile({ tone: "warm"|"light", headline, sub, actions: [Pill 參數], more: { text, href }, art }) */
  function Tile(o) {
    var c = opt(o); guard(c, "Tile"); need(c.headline, "Tile", "headline");
    var acts = list(c.actions, []).map(Pill).join("") + (c.more ? MoreLink(c.more) : "");
    return '<section class="es-tile' + (c.tone === "warm" ? " es-tile--warm" : "") + '">' +
      '<h2 class="es-tile__headline">' + esc(c.headline) + "</h2>" +
      (c.sub ? '<p class="es-tile__sub">' + esc(c.sub) + "</p>" : "") +
      (acts ? '<div class="es-tile__actions">' + acts + "</div>" : "") +
      (c.art ? '<div class="es-tile__art" aria-hidden="true"></div>' : "") + "</section>";
  }

  /* DotNav({ count, current, label, itemLabel }) —— itemLabel 會接序號；數字照用阿拉伯數字（不翻） */
  function DotNav(o) {
    var c = opt(o); guard(c, "DotNav");
    var n = Math.max(2, Math.min(9, Number(c.count) || 5)), cur = Math.max(0, Math.min(n - 1, Number(c.current) || 0));
    var lis = "";
    for (var i = 0; i < n; i++) {
      lis += '<li><button class="es-dotnav__dot" type="button" aria-current="' + (i === cur ? "true" : "false") + '"><span class="es-sr">' + esc(c.itemLabel || "Item") + " " + (i + 1) + "</span></button></li>";
    }
    return '<ul class="es-dotnav" aria-label="' + esc(need(c.label, "DotNav", "label")) + '">' + lis + "</ul>";
  }

  /* Footer({ note, crumbs: [文字…], cols: [{ title, links: [文字…] }], legal }) */
  function Footer(o) {
    var c = opt(o); guard(c, "Footer");
    var crumbs = list(c.crumbs, []).map(function (t, i) { return "<li>" + (i === 0 ? '<a class="es-crumbs__home" href="#">' + esc(t) + "</a>" : '<a href="#">' + esc(t) + "</a>") + "</li>"; }).join("");
    var cols = list(c.cols, []).map(function (col) { col = opt(col); return "<div><h3>" + esc(col.title) + "</h3><ul>" + list(col.links, []).map(function (l) { return '<li><a href="#">' + esc(l) + "</a></li>"; }).join("") + "</ul></div>"; }).join("");
    return '<footer class="es-footer"><div class="es-footer__inner">' +
      (c.note ? '<p class="es-footer__note">' + esc(c.note) + "</p>" : "") +
      (crumbs ? '<ol class="es-crumbs" aria-label="' + esc(c.crumbsLabel || "Breadcrumbs") + '">' + crumbs + "</ol>" : "") +
      (cols ? '<div class="es-footer__cols">' + cols + "</div>" : "") +
      (c.legal ? "<p>" + esc(c.legal) + "</p>" : "") + "</div></footer>";
  }

  /* LocaleBanner({ lang, dir, text, region, go, closeLabel }) —— 🔴 唯一收 dir 的元件：別的語言的孤島 */
  function LocaleBanner(o) {
    var c = opt(o);
    if (c.dir !== "ltr" && c.dir !== "rtl") throw new Error("LocaleBanner 要有 dir（ltr／rtl）：孤島的方向必須寫在孤島自己身上");
    need(c.lang, "LocaleBanner", "lang");
    return '<aside class="es-banner" dir="' + c.dir + '" lang="' + esc(c.lang) + '" aria-label="' + esc(c.label || c.region || "") + '"><div class="es-banner__inner">' +
      '<p class="es-banner__copy">' + esc(need(c.text, "LocaleBanner", "text")) + "</p>" +
      '<select class="es-banner__select" aria-label="' + esc(c.selectLabel || c.region || "") + '"><option>' + esc(c.region || "") + "</option></select>" +
      '<button class="es-banner__go" type="button">' + esc(c.go || "OK") + "</button>" +
      '<button class="es-banner__close" type="button">' + Icon("close") + '<span class="es-sr">' + esc(need(c.closeLabel, "LocaleBanner", "closeLabel")) + "</span></button>" +
      "</div></aside>";
  }

  function wire(root) {
    if (!root || !root.querySelectorAll) return;
    Array.prototype.slice.call(root.querySelectorAll(".es-nav__link[aria-controls]")).forEach(function (b) {
      b.addEventListener("click", function () { b.setAttribute("aria-expanded", b.getAttribute("aria-expanded") === "true" ? "false" : "true"); });
    });
    Array.prototype.slice.call(root.querySelectorAll(".es-dotnav")).forEach(function (nav) {
      var dots = Array.prototype.slice.call(nav.querySelectorAll(".es-dotnav__dot"));
      dots.forEach(function (d, i) {
        d.addEventListener("click", function () {
          var cur = dots.findIndex(function (x) { return x.getAttribute("aria-current") === "true"; });
          dots.forEach(function (x) { x.setAttribute("aria-current", x === d ? "true" : "false"); });
          nav.removeAttribute("data-shift"); void nav.offsetWidth;
          nav.setAttribute("data-shift", i > cur ? "end" : "start");
        });
      });
    });
  }

  var api = { Icon: Icon, MoreLink: MoreLink, Pill: Pill, GlobalNav: GlobalNav, Tile: Tile, DotNav: DotNav, Footer: Footer, LocaleBanner: LocaleBanner, wire: wire, ICONS: ICONS.slice(), DIRECTIONAL: DIRECTIONAL.slice() };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.EdgeSwap = api;
})();
