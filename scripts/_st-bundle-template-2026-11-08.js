/* ══════════════════════════════════════════════════════════════
   Sprite Tint — 元件輸出（純字串函式，無 DOM 依賴）
   拆解自 ionic.io/ionicons，擷取 2026-11-08。css-painted-icon 第 2 份

   圖示：Ionicons 8.0.13（MIT License, Copyright (c) 2015-present Ionic），
   <symbol> 逐字取自 captures/ionicons/page.html（scripts/_st-build-sprite-2026-11-08.py 產生）。
   授權全文見 ../assets/IONICONS-LICENSE.txt。

   🔴 紅線：Icon() 只輸出 <svg class="st-icon"><use href="#name"/></svg>。
      · 不寫 fill／stroke／color／style —— 顏色從外層 color 繼承進 <use> 的複本
      · 換 outline／filled／sharp ＝ 換 href 後綴
      · sprite 要先放進頁面一次（Sprite() 回傳那段字串）
   ⚠️ 不可在頂層碰 document（check-bundles 在無 DOM 沙箱裡執行）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  var SPRITE = "__SPRITE__";
  var VARIANTS = { filled: "", outline: "-outline", sharp: "-sharp" };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || d); }
  function has(id) { return SPRITE.indexOf('<symbol id="' + id + '"') !== -1; }

  /* Icon("heart") / Icon({ name, variant: "outline"|"filled"|"sharp", size: 16|20|32|48, label }) */
  function Icon(o) {
    var c = typeof o === "string" ? { name: o } : opt(o);
    var v = VARIANTS[c.variant] != null ? VARIANTS[c.variant] : "-outline";
    var id = (c.name || "heart") + v;
    if (!has(id)) id = "heart-outline";
    var size = c.size ? " st-icon--" + Number(c.size) : "";
    var a11y = c.label ? ' role="img" aria-label="' + esc(c.label) + '"' : ' aria-hidden="true"';
    return '<svg class="st-icon' + size + '"' + a11y + ' focusable="false"><use href="#' + esc(id) + '"></use></svg>';
  }
  function Sprite() { return SPRITE; }

  function Button(o) {
    var c = opt(o);
    var inner = (c.icon ? Icon({ name: c.icon, variant: c.variant || "outline" }) : "") + esc(txt(o, "Designer pack"));
    if (c.href) return '<a class="st-btn" href="' + esc(c.href) + '">' + inner + "</a>";
    return '<button type="button" class="st-btn"' + (c.disabled ? " disabled" : "") + ">" + inner + "</button>";
  }
  function Search(o) {
    var c = opt(o);
    return '<label class="st-search">' + Icon({ name: "search", size: 20 }) +
      '<input type="search" placeholder="' + esc(c.placeholder || "Search icons...") + '" aria-label="' + esc(c.label || "Search icons") + '"></label>';
  }
  /* Cell({ name, variant, pressed }) —— 圖示格；顏色只寫在 .st-cell 的 color 上 */
  function Cell(o) {
    var c = typeof o === "string" ? { name: o } : opt(o);
    var name = c.name || "heart";
    return '<li><button type="button" class="st-cell" aria-pressed="' + (c.pressed ? "true" : "false") + '" data-name="' + esc(name) + '" aria-label="' + esc(name) + '">' +
      Icon({ name: name, variant: c.variant || "outline" }) + "</button></li>";
  }
  function Grid(o) {
    var list = Array.isArray(o) ? o.filter(function (x) { return typeof x === "string" && x.indexOf("<") === -1; }) : [];
    if (!list.length) list = ["heart", "airplane", "alarm", "bookmark", "camera", "home"];
    return '<ul class="st-grid">' + list.map(function (n) { return Cell({ name: n }); }).join("") + "</ul>";
  }
  function Toggle(o) {
    var cur = opt(o).variant || "outline";
    return '<ul class="st-toggle" aria-label="Icon style">' + ["outline", "filled", "sharp"].map(function (k) {
      return '<li><button type="button" data-variant="' + k + '" aria-pressed="' + (k === cur ? "true" : "false") + '">' + k.charAt(0).toUpperCase() + k.slice(1) + "</button></li>";
    }).join("") + "</ul>";
  }
  function Toast(o) {
    var c = opt(o);
    var name = c.name || "heart-outline";
    return '<div class="st-toast" data-open="' + (c.open ? "true" : "false") + '" role="status"><div class="st-container"><div class="st-toast__inner">' +
      '<h4 class="st-toast__name">' + Icon({ name: name.replace(/-(outline|sharp)$/, ""), variant: /-sharp$/.test(name) ? "sharp" : /-outline$/.test(name) ? "outline" : "filled" }) + esc(name) + "</h4>" +
      "<code>&lt;ion-icon name=&quot;" + esc(name) + "&quot;&gt;&lt;/ion-icon&gt;</code>" +
      '<button type="button" class="st-btn">' + Icon("copy") + "Copy</button></div></div></div>";
  }
  function Note(o) {
    var c = opt(o);
    return '<p class="st-note' + (c.warn ? " st-note--warn" : "") + '">' + Icon({ name: c.icon || "warning", variant: "outline" }) + " " +
      esc(txt(o, "The icon takes the colour of this sentence.")) + "</p>";
  }

  var api = {
    components: ["Icon", "Sprite", "Button", "Search", "Cell", "Grid", "Toggle", "Toast", "Note"],
    icons: (SPRITE.match(/<symbol id="([^"]+)"/g) || []).map(function (s) { return s.slice(12, -1); }),
    Icon: Icon, Sprite: Sprite, Button: Button, Search: Search, Cell: Cell, Grid: Grid, Toggle: Toggle, Toast: Toast, Note: Note
  };
  if (typeof window !== "undefined") window.SpriteTint = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
