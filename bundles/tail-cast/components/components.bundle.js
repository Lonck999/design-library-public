/* ══════════════════════════════════════════════════════════════
   Tail Cast — 元件輸出（純字串函式，無 DOM 依賴）
   拆解自 Spectrum CSS Popover（Apache-2.0，opensource.adobe.com/spectrum-css），擷取 2026-11-09。
   風格分類 silhouette-shadow 第 1 份。

   🔴 紅線：
     · Popover() 的尖角只輸出 <svg class="tc-pop__tip" viewBox="0 -0.5 16 9"><path class="tc-pop__tip-shape" d="M-1,-1 8,8 17,-1"/></svg>
       —— 不寫 fill／stroke／style，顏色全由 .tc-pop 的 token 決定
     · 尖角必須是 .tc-pop 的**直接子元素**（方位規則用 `>`）
     · 不准在 .tc-pop 上寫 box-shadow —— 影子只能是父層的 filter
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var PLACES = { top: 1, bottom: 1, start: 1, end: 1 };
  var ALIGNS = { center: 1, start: 1, end: 1 };
  /* 選單用的小圖示（18px，fill: currentColor）—— 自繪幾何，非 Spectrum Workflow Icons（那套另有授權條款）*/
  var GLYPH = {
    copy: '<path d="M6 2h8a2 2 0 0 1 2 2v8h-2V4H6z"/><rect x="2" y="6" width="10" height="10" rx="2"/>',
    edit: '<path d="M12.6 2.6a2 2 0 0 1 2.8 2.8L6 14.8 2 16l1.2-4z"/>',
    share: '<circle cx="14" cy="4" r="2.4"/><circle cx="4" cy="9" r="2.4"/><circle cx="14" cy="14" r="2.4"/><path d="M5.8 8.1 12.2 5l.6 1.3-6.4 3.1zm0 1.8 6.4 3.1-.6 1.3-6.4-3.1z"/>',
    trash: '<path d="M6 2h6l1 2h3v2H2V4h3zM4 7h10l-1 9H5z"/>'
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || d); }

  function Glyph(name) {
    var g = GLYPH[name] || GLYPH.copy;
    return '<svg viewBox="0 0 18 18" aria-hidden="true" focusable="false">' + g + "</svg>";
  }

  /* 尖角：唯一的形狀來源（原站 viewBox／d 逐字，上下方位與左右方位各一組）*/
  function Tip(side) {
    var v = side === true || side === "side";
    return '<svg class="tc-pop__tip" viewBox="' + (v ? "0 -0.5 9 16" : "0 -0.5 16 9") + '" aria-hidden="true" focusable="false">' +
      '<path class="tc-pop__tip-shape" d="' + (v ? "M-1,-1 8,8 -1,17" : "M-1,-1 8,8 17,-1") + '"></path></svg>';
  }

  /* Popover({ place: "top"|"bottom"|"start"|"end", align: "center"|"start"|"end", tip: true, content, label, open, anim, id }) */
  function Popover(o) {
    var c = opt(o);
    var place = PLACES[c.place] ? c.place : "bottom";
    var align = ALIGNS[c.align] ? c.align : "center";
    var tip = c.tip !== false;
    var content = typeof o === "string" ? o : (c.content || Menu({}));
    var cls = "tc-pop" + (tip ? " tc-pop--tip" : "") + (c.open !== false ? " is-open" : "");
    return '<div class="' + cls + '" data-place="' + place + '"' + (align !== "center" ? ' data-align="' + align + '"' : "") +
      (c.anim ? " data-anim" : "") + (c.id ? ' id="' + esc(c.id) + '"' : "") +
      ' role="dialog" aria-label="' + esc(c.label || "Popover") + '">' + content + (tip ? Tip(place === "start" || place === "end") : "") + "</div>";
  }

  /* Menu({ items: [{ text, icon, disabled }, "-", ...] }) */
  function Menu(o) {
    var c = opt(o);
    var items = Array.isArray(o) ? o : (c.items || [{ text: "Copy", icon: "copy" }, { text: "Edit", icon: "edit" }, { text: "Share", icon: "share" }, "-", { text: "Delete", icon: "trash", disabled: true }]);
    return '<ul class="tc-menu" role="menu">' + items.map(function (it) {
      if (it === "-") return '<li class="tc-menu__sep" role="separator"></li>';
      var i = typeof it === "string" ? { text: it.replace(/<[^>]*>/g, "") } : opt(it);
      return '<li class="tc-menu__item" role="menuitem" tabindex="' + (i.disabled ? "-1" : "0") + '"' + (i.disabled ? ' aria-disabled="true"' : "") + ">" +
        (i.icon ? Glyph(i.icon) : "") + "<span>" + esc(i.text || "Item") + "</span></li>";
    }).join("") + "</ul>";
  }

  /* Note({ title, text }) —— 文字型浮層的內容 */
  function Note(o) {
    var c = opt(o);
    return '<div class="tc-pop__body">' + (c.title ? "<h3>" + esc(c.title) + "</h3>" : "") +
      "<p>" + esc(txt(o, "The shadow follows the box and the tip as one outline.")) + "</p></div>";
  }

  /* Action({ text, pressed, controls }) —— 觸發點 */
  function Action(o) {
    var c = opt(o);
    return '<button type="button" class="tc-action"' + (c.pressed ? ' aria-expanded="true"' : ' aria-expanded="false"') +
      (c.controls ? ' aria-controls="' + esc(c.controls) + '"' : "") + ">" + esc(txt(o, "Actions")) + "</button>";
  }

  /* Anchor({ place, align, caption, content }) —— 觸發點＋浮層按方位排好（例頁用）*/
  function Anchor(o) {
    var c = opt(o);
    var place = PLACES[c.place] ? c.place : "bottom";
    var pop = Popover({ place: place, align: c.align, content: c.content, label: c.label, id: c.id });
    var btn = Action({ text: c.text || "Actions", pressed: true, controls: c.id });
    var row = place === "start" || place === "end";
    var inner = (place === "top" || place === "start") ? pop + btn : btn + pop;
    return '<figure class="tc-anchor' + (row ? " tc-anchor--row" : "") + '">' + inner +
      (c.caption ? "<figcaption>" + esc(c.caption) + "</figcaption>" : "") + "</figure>";
  }

  var api = {
    components: ["Popover", "Tip", "Menu", "Note", "Action", "Anchor", "Glyph"],
    Popover: Popover, Tip: Tip, Menu: Menu, Note: Note, Action: Action, Anchor: Anchor, Glyph: Glyph
  };
  if (typeof window !== "undefined") window.TailCast = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
