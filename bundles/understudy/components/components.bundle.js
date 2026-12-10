/* ══════════════════════════════════════════════════════════════
   Understudy — 元件輸出
   拆解自 lemonde.fr，擷取 2026-10-22。metric-matched-fallback 第 1 份（1/2）

   🔴 本份的機制**全部在 CSS（@font-face）裡**。這支 JS 只做兩件 CSS 做不到的事：
      ① 產生元件 HTML
      ② auditStacks()：掃頁面上每個元素的 computed font-family，
         抓出「正式字型後面沒有緊接替身」的堆疊 —— 那種元素在字型載入前會跳

   🔴 紅線：不准用 JS 等字型（document.fonts.ready.then(加 class)）——
      那是本份要取代的舊做法（fontfaceobserver 型）。assertNoFontLoadingHacks() 會 throw。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }

  function Card(o) {
    var c = typeof o === "string" ? { title: o } : opt(o);
    var cls = "us-card" + (c.info ? " us-card--info" : "");
    var kick = c.kicker
      ? '<span class="us-card__kicker' + (c.live ? " us-card__kicker--live" : "") + '">' + esc(c.kicker) + "</span>"
      : "";
    return '<article class="' + cls + '">' + kick +
      '<h3 class="us-card__title"><a href="' + esc(c.href || "#") + '">' + esc(c.title || "Titre") + "</a></h3>" +
      (c.desc ? '<p class="us-card__desc">' + esc(c.desc) + "</p>" : "") + "</article>";
  }

  function Headline(o) {
    var c = typeof o === "string" ? { title: o } : opt(o);
    return '<header><h1 class="us-title">' + esc(c.title || "Titre") + "</h1>" +
      (c.chapo ? '<p class="us-chapo">' + esc(c.chapo) + "</p>" : "") + "</header>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var v = c.variant === "subscribe" ? " us-btn--subscribe" : c.variant === "ghost" ? " us-btn--ghost" : "";
    return '<button type="button" class="us-btn' + v + '"' + (c.disabled ? " disabled" : "") + ">" + esc(c.text || "Bouton") + "</button>";
  }

  function LiveFeed(items) {
    var list = Array.isArray(items) ? items : [];
    return '<ul class="us-live-feed">' + list.map(function (it) {
      var c = typeof it === "string" ? { text: it } : opt(it);
      return "<li><time>" + esc(c.time || "") + "</time>" + esc(c.text || "") + "</li>";
    }).join("") + "</ul>";
  }

  /* 三欄對照：同一段文字用 real / fb / raw 排三次（教學元件，非原站） */
  function Swap(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var t = esc(c.text || "Le gouvernement présente un budget sous tension.");
    var col = function (face, label) {
      return '<div class="us-swap__col"><span class="us-swap__label">' + label + "</span>" +
        '<p class="us-swap__text" data-face="' + face + '">' + t + "</p></div>";
    };
    return '<div class="us-swap' + (c.sans ? " us-swap--sans" : "") + '">' +
      col("real", "正式字型") + col("fb", "替身（override）") + col("raw", "沒有替身") + "</div>";
  }

  /* 掃描：正式字型後面沒有緊接 "… Fallback" 的元素 */
  function auditStacks(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || typeof getComputedStyle === "undefined") return [];
    var bad = [];
    scope.querySelectorAll("body *").forEach(function (el) {
      if (!el.textContent || !el.textContent.trim()) return;
      var ff = getComputedStyle(el).fontFamily.split(",").map(function (s) { return s.trim().replace(/^["']|["']$/g, ""); });
      if (/^Understudy (Serif|Sans)$/.test(ff[0]) && ff[1] !== ff[0] + " Fallback") bad.push({ el: el, stack: ff.slice(0, 3).join(", ") });
    });
    return bad;
  }

  function assertNoFontLoadingHacks(src) {
    var code = String(src || "");
    /* 🔴 用字串拼接組 regex：寫成 /FontFaceObserver/ 字面量的話，掃描 bundle.js 自己時
       會命中這一行（稽核器把自己報成違規，同 vacant-cell 的 G-189 附帶二）。 */
    var hacks = [
      new RegExp("fonts\\.ready\\s*\\.then"),
      new RegExp("Font" + "Face" + "Observer"),
      new RegExp("classList\\.add\\(\\s*['\"]fonts?-" + "loaded")
    ];
    var hit = hacks.filter(function (re) { return re.test(code); });
    if (hit.length) throw new Error("Understudy：偵測到用 JS 等字型的寫法 " + hit.join(" "));
    return true;
  }

  window.Understudy = {
    components: ["Card", "Headline", "Button", "LiveFeed", "Swap"],
    Card: Card, Headline: Headline, Button: Button, LiveFeed: LiveFeed, Swap: Swap,
    auditStacks: auditStacks,
    assertNoFontLoadingHacks: assertNoFontLoadingHacks
  };
})();
