/* ══════════════════════════════════════════════════════════════
   Spring Ladder — 元件輸出（純字串函式；wire() 才碰 DOM，且只在呼叫時）
   拆解自 airbnb.com，擷取 2026-11-12。風格分類 spring-eased 第 2 份。

   🔴 紅線：
     · 元件輸出的任何元素都不帶 style="transition…" —— 曲線只能來自 tokens/spring.css
     · 選取塊只寫 --sl-pick-l／--sl-pick-r 兩個「位置」變數與 data-dir（方向），不寫動作參數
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
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || opt(o).label || opt(o).title || d); }

  var SEARCH_ICON = '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle cx="7" cy="7" r="5"/><path d="m11 11 3.5 3.5"/></svg>';

  /* SearchBar({ segments: [{ label, text }], action }) —— 分段膠囊；點一段，白色選取塊滑過去（兩條邊不同曲線）*/
  function SearchBar(o) {
    var c = opt(o);
    var segs = Array.isArray(c.segments) && c.segments.length ? c.segments
      : [{ label: "地點", text: "搜尋目的地" }, { label: "時間", text: "新增日期" }, { label: "客人", text: "新增人數" }];
    return '<div class="sl-search" role="search" style="--sl-segs:' + segs.length + '">' +
      '<span class="sl-search__pick" aria-hidden="true"></span>' +
      segs.map(function (s, i) {
        var so = opt(s);
        return '<button type="button" class="sl-search__seg" aria-pressed="false" data-i="' + i + '"><b>' + esc(so.label || txt(s, "Label")) + "</b><span>" + esc(so.text || "") + "</span></button>";
      }).join("") +
      '<button type="button" class="sl-search__go" aria-label="' + esc(c.action || "搜尋") + '">' + SEARCH_ICON + "</button>" +
    "</div>";
  }

  /* Marker({ price, label, pressed }) —— 地圖價格標記：平常只有圓點，hover／focus／選取時價格長出來（slow-bounce）*/
  function Marker(o) {
    var c = opt(o);
    var pressed = c.pressed === true;
    var price = esc(c.price || txt(o, "$2,480"));
    var w = Math.max(3, String(c.price || txt(o, "$2,480")).length) + 0.5;
    return '<button type="button" class="sl-marker" aria-pressed="' + pressed + '" aria-label="' + esc(c.label || "房源") + "，" + price + '" style="--sl-price-w:' + w + 'ch">' +
      '<span class="sl-marker__dot" aria-hidden="true"></span><span class="sl-marker__price" aria-hidden="true">' + price + "</span></button>";
  }

  /* Switch({ label, checked }) —— 切換開關：圓鈕位移 medium-bounce、勾勾淡入 linear */
  function Switch(o) {
    var c = opt(o);
    var on = c.checked === true;
    return '<button type="button" class="sl-switch" role="switch" aria-checked="' + on + '">' +
      '<span class="sl-switch__track" aria-hidden="true"><span class="sl-switch__thumb"><svg class="sl-switch__check" viewBox="0 0 12 12"><path d="m2 6.5 2.5 2.5L10 3.5"/></svg></span></span>' +
      "<span>" + esc(txt(o, "Label")) + "</span></button>";
  }

  /* Header({ brand, tabs }) —— 頁首：data-compact="true" 時字級、間距縮小（fast，無回彈）*/
  function Header(o) {
    var c = opt(o);
    var tabs = Array.isArray(c.tabs) && c.tabs.length ? c.tabs : ["房源", "體驗", "服務"];
    return '<header class="sl-head" data-compact="false">' +
      '<span class="sl-head__logo"><svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M8 1.5c-.9 0-1.5.7-2.2 2.2L2.3 11c-.7 1.6.3 3.5 2 3.5 1.1 0 2.2-.8 3.7-2.6 1.5 1.8 2.6 2.6 3.7 2.6 1.7 0 2.7-1.9 2-3.5L10.2 3.7C9.5 2.2 8.9 1.5 8 1.5Zm0 9.4c-.9-1.2-1.5-2.3-1.5-3.1a1.5 1.5 0 0 1 3 0c0 .8-.6 1.9-1.5 3.1Z"/></svg>' + esc(c.brand || "Brand") + "</span>" +
      '<nav class="sl-head__tabs" aria-label="分類">' + tabs.map(function (t, i) { return '<a href="#"' + (i === 0 ? ' aria-current="page"' : "") + ">" + esc(txt(t, "Tab")) + "</a>"; }).join("") + "</nav>" +
    "</header>";
  }

  /* wire(root) —— 掛上點擊行為（只有呼叫時才碰 DOM）
     · .sl-search：點一段 → 算那段的 left／right 寫進 --sl-pick-l／--sl-pick-r；往前（索引變小）掛 data-dir="back"
     · .sl-marker：切 aria-pressed
     · .sl-switch：切 aria-checked */
  function wire(root) {
    var r = root || (typeof document !== "undefined" ? document : null);
    if (!r) return;
    r.querySelectorAll(".sl-search").forEach(function (bar) {
      var cur = -1;
      bar.querySelectorAll(".sl-search__seg").forEach(function (seg) {
        seg.addEventListener("click", function () {
          var i = Number(seg.dataset.i);
          var bb = bar.getBoundingClientRect(), sb = seg.getBoundingClientRect();
          var rtl = getComputedStyle(bar).direction === "rtl";
          /* absolute 的 inset 以 padding box 為準 ⇒ 扣掉膠囊 1px 邊框（不扣的話選取塊整體偏 1px —— 主張 ⑤ 抓到）*/
          var bw = bar.clientLeft;
          var start = (rtl ? bb.right - sb.right : sb.left - bb.left) - bw;
          var end = (rtl ? sb.left - bb.left : bb.right - sb.right) - bw;
          if (cur >= 0 && i < cur) bar.dataset.dir = "back"; else delete bar.dataset.dir;
          bar.style.setProperty("--sl-pick-l", Math.round(start) + "px");
          bar.style.setProperty("--sl-pick-r", Math.round(end) + "px");
          if (cur < 0) { bar.dataset.active = ""; }
          bar.querySelectorAll(".sl-search__seg").forEach(function (s) { s.setAttribute("aria-pressed", String(s === seg)); });
          cur = i;
        });
      });
    });
    r.querySelectorAll(".sl-marker").forEach(function (m) {
      m.addEventListener("click", function () { m.setAttribute("aria-pressed", String(m.getAttribute("aria-pressed") !== "true")); });
    });
    r.querySelectorAll(".sl-switch").forEach(function (s) {
      s.addEventListener("click", function () { s.setAttribute("aria-checked", String(s.getAttribute("aria-checked") !== "true")); });
    });
  }

  var api = {
    components: ["SearchBar", "Marker", "Switch", "Header"],
    SearchBar: SearchBar, Marker: Marker, Switch: Switch, Header: Header, wire: wire
  };
  if (typeof window !== "undefined") window.SpringLadder = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
