/* ══════════════════════════════════════════════════════════════
   Cutout Lift — 元件輸出（純字串函式，無 DOM 依賴）
   拆解自 dropbox.com 首頁，擷取 2026-11-10。風格分類 silhouette-shadow 第 2 份。

   🔴 紅線：
     · 影子只由 .cl-cutout 這層的 filter 產生 —— Cutout()／Stack() 輸出的任何子元素都不帶 style、不帶 shadow
     · .cl-cutout 不給 background（給了剪影就變回矩形）
     · 圖片必須是有 alpha 的去背圖；不透明的照片放進 Cutout() 等於 box-shadow，沒有意義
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
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || opt(o).title || d); }

  var ARROW = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8.7 2.3 14.4 8l-5.7 5.7-1.4-1.4L10.6 9H2V7h8.6L7.3 3.7z"/></svg>';

  /* Cutout({ src, alt, width, height, firm, content }) —— 去背媒體＋沿剪影的影子
     src 給圖；content 給任意 HTML（例如 Stack()）。firm=true 用原站分享 UI 那組 .3 */
  function Cutout(o) {
    var c = opt(o);
    var inner = c.content != null ? String(c.content)
      : (c.src ? '<img src="' + esc(c.src) + '" alt="' + esc(c.alt || "") + '"' +
          (c.width ? ' width="' + (+c.width || 0) + '"' : "") + (c.height ? ' height="' + (+c.height || 0) + '"' : "") +
          ' loading="lazy" decoding="async">' : Stack({}));
    return '<div class="cl-cutout' + (c.firm ? " cl-cutout--firm" : "") + (c.rise ? " cl-rise" : "") + '">' + inner + "</div>";
  }

  /* Stack({ title, field, people, menu }) —— 三層錯開的 UI（照片→對話框→選單），DOM 版的去背合成圖 */
  function Stack(o) {
    var c = opt(o);
    var people = Array.isArray(c.people) ? c.people : ["Lin", "Chen", "Wu"];
    var menu = Array.isArray(c.menu) ? c.menu : ["可以編輯", "可以檢視", "移除"];
    return '<div class="cl-stack" role="img" aria-label="' + esc(c.label || "分享對話框示意") + '">' +
      '<div class="cl-stack__layer cl-stack__layer--photo"></div>' +
      '<div class="cl-stack__layer cl-stack__layer--dialog"><div class="cl-fake">' +
        '<div class="cl-fake__title">' + esc(c.title || "分享「秋季提案」") + "</div>" +
        '<div class="cl-fake__field">' + esc(c.field || "輸入名稱或 email") + "</div>" +
        people.map(function (p) { return '<div class="cl-fake__row"><span class="cl-fake__dot"></span>' + esc(p) + "</div>"; }).join("") +
      "</div></div>" +
      '<div class="cl-stack__layer cl-stack__layer--menu">' +
        menu.map(function (m, i) { return '<div class="cl-fake__item"' + (i === 0 ? ' aria-current="true"' : "") + ">" + esc(m) + "</div>"; }).join("") +
      "</div></div>";
  }

  /* Button({ text, href, variant: primary|outline|nav }) */
  function Button(o) {
    var c = opt(o);
    var v = c.variant === "outline" ? " cl-btn--outline" : c.variant === "nav" ? " cl-btn--nav" : "";
    var label = esc(txt(o, "免費試用 Dropbox"));
    return c.href
      ? '<a class="cl-btn' + v + '" href="' + esc(c.href) + '">' + label + (c.variant === "nav" ? "" : ARROW) + "</a>"
      : '<button type="button" class="cl-btn' + v + '">' + label + (c.variant === "nav" ? "" : ARROW) + "</button>";
  }

  /* Plank({ eyebrow, title, text, action, media, inverse }) —— 左文右圖一段 */
  function Plank(o) {
    var c = opt(o);
    return '<section class="cl-plank' + (c.inverse ? " cl-plank--inverse" : "") + '">' +
      '<div class="cl-plank__copy">' +
        (c.eyebrow ? '<p class="cl-eyebrow">' + esc(c.eyebrow) + "</p>" : "") +
        "<h2>" + esc(c.title || "Title") + "</h2>" +
        "<p>" + esc(c.text || "") + "</p>" +
        (c.action ? Button(c.action) : "") +
      "</div>" +
      '<div class="cl-plank__media">' + (c.media != null ? String(c.media) : Cutout({})) + "</div>" +
    "</section>";
  }

  var api = {
    components: ["Cutout", "Stack", "Button", "Plank"],
    Cutout: Cutout, Stack: Stack, Button: Button, Plank: Plank
  };
  if (typeof window !== "undefined") window.CutoutLift = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
