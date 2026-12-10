/* ══════════════════════════════════════════════════════════════
   tally-strip — 元件輸出
   拆解自 2024.stateofcss.com，擷取 2026-10-30。value-drawn 第 2 份（2/2）

   🔴 這支 JS 只做兩件事：
      ① 把資料寫成語意清單（<ol> 列 → <ol> 組 → <li> 段），每段：行內 --value ＋ 可讀的值與名稱
      ② 每組的 --part ＝ 組內各段加總 —— CSS 無法加總兄弟，這是唯一要上游算的數（--total 是軸的刻度，預設 100）
   🔴 紅線：不准寫 --offset、不准算像素、不准寫 width／left。
      原站每段要上游給 --offset（起點）並把 0.3／2 的縫算進去；本份起點交給 flex、縫交給 inset 陰影。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function num(v) { var n = Number(v); return isFinite(n) && n > 0 ? n : 0; }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function list(o, key) {
    if (Array.isArray(o)) return o;
    var c = opt(o);
    return Array.isArray(c[key]) ? c[key] : (Array.isArray(c.items) ? c.items : []);
  }
  /* 數字寫進 style 前一律轉成純數字字串，避免 "1e+21"、"NaN" 進 CSS */
  function cssNum(v) { return String(Math.round(num(v) * 1000) / 1000); }
  function pct(v) { return (Math.round(num(v) * 10) / 10) + "%"; }

  var KIND = { used: "Used it", heard: "Heard of it", never: "Never heard" };
  var SENT = { pos: "positive", neu: "neutral", neg: "negative" };
  function partOf(g) { var s = 0, segs = list(g, "segs"); for (var i = 0; i < segs.length; i++) s += num(opt(segs[i]).value); return s; }

  function Seg(o, groupName) {
    var d = opt(o), sent = SENT[d.sentiment] ? d.sentiment : "neu";
    var name = (d.name || ((groupName || "") + " · " + SENT[sent]));
    return '<li class="ts-seg ts-seg--' + sent + '" style="--value:' + cssNum(d.value) + '">' +
      '<span class="ts-seg__val">' + esc(d.label || pct(d.value)) + "</span>" +
      '<span class="ts-seg__name">' + esc(name) + "</span></li>";
  }

  function Group(o) {
    var g = opt(o), kind = KIND[g.kind] ? g.kind : "used", name = g.name || KIND[kind], segs = list(g, "segs"), part = partOf(g), body = "";
    for (var i = 0; i < segs.length; i++) body += Seg(segs[i], name);
    return '<li class="ts-group ts-group--' + kind + '" style="--part:' + cssNum(part) + '">' +
      '<ol class="ts-group__segs">' + body + "</ol>" +
      '<div class="ts-group__total"><span><span class="ts-group__name">' + esc(name) + " </span>" + esc(pct(part)) + "</span></div></li>";
  }

  /* --total 是「軸的刻度」，不是各段加總：所有列與刻度共用同一把尺（預設 100）。
     加總不到 100 的列（有人沒作答）會在尾端留空 —— 那段空白就是資料，不拉伸補滿。 */
  function Row(o, i, scale) {
    var r = opt(o), groups = list(r, "groups"), total = num(scale) || 100, body = "";
    for (var j = 0; j < groups.length; j++) body += Group(groups[j]);
    return '<li class="ts-row">' +
      '<h3 class="ts-row__head"><span class="ts-row__rank">' + esc(r.rank != null ? r.rank : (i || 0) + 1) + "</span>" + esc(r.label || "") + "</h3>" +
      '<ol class="ts-strip" style="--total:' + cssNum(total) + '" aria-label="' + esc(r.label || "") + '">' + body + "</ol>" +
      '<p class="ts-row__meta">' + esc(r.meta != null ? r.meta : "") + "</p></li>";
  }

  function Axis(o) {
    var c = opt(o), scale = num(c.scale) || 100, ticks = Array.isArray(c.ticks) ? c.ticks : [0, .2, .4, .6, .8, 1].map(function (k) { return k * scale; }), t = "", g = "";
    for (var i = 0; i < ticks.length; i++) {
      t += '<span class="ts-tick" style="--tick:' + cssNum(ticks[i]) + '">' + esc(ticks[i] + "%") + "</span>";
      g += '<i style="--tick:' + cssNum(ticks[i]) + '"></i>';
    }
    return '<li class="ts-axis" aria-hidden="true"><div class="ts-axis__track">' + t + "</div></li>" +
      '<li class="ts-gridlines" aria-hidden="true">' + g + "</li>";
  }

  function Strip(o) {
    var c = opt(o), rows = list(o, "rows"), scale = num(c.scale) || 100, body = Axis(c);
    for (var i = 0; i < rows.length; i++) body += Row(rows[i], i, scale);
    return '<figure class="ts-figure"><ol class="ts-chart" style="--total:' + cssNum(scale) + '" aria-label="' + esc(c.title || "Chart") + '">' + body + "</ol></figure>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<button class="ts-btn' + (c.solid ? " ts-btn--solid" : "") + '" type="button">' + esc(c.text || "Button") + "</button>";
  }
  function Legend(o) {
    var items = list(o, "items"), c = opt(o), out = "";
    for (var i = 0; i < items.length; i++) { var d = opt(items[i]); out += '<li><i style="--c:' + esc(d.color || "currentColor") + '"></i>' + esc(d.text || "") + "</li>"; }
    return '<ul class="ts-legend' + (c.line ? " ts-legend--line" : "") + '">' + out + "</ul>";
  }
  function Card(o) {
    var c = typeof o === "string" ? { title: o } : opt(o);
    return '<article class="ts-card">' + (c.title ? "<h3>" + esc(c.title) + "</h3>" : "") + (c.text ? "<p>" + esc(c.text) + "</p>" : "") + "</article>";
  }
  function Kpi(o) {
    var c = opt(o);
    return '<div class="ts-kpi"><span class="ts-kpi__label">' + esc(c.label || "") + '</span><span class="ts-kpi__value">' + esc(c.value == null ? "—" : c.value) + "</span></div>";
  }

  /* 換資料：只改每段 --value（以及上游加總出的 --part／--total），不重建 DOM、不碰起點 */
  function update(stripEl, values) {
    if (!stripEl || !Array.isArray(values)) return;
    var segs = stripEl.querySelectorAll(".ts-seg"), i;
    for (i = 0; i < segs.length && i < values.length; i++) {
      segs[i].style.setProperty("--value", cssNum(values[i]));
      var v = segs[i].querySelector(".ts-seg__val"); if (v) v.textContent = pct(values[i]);
    }
    var groups = stripEl.querySelectorAll(".ts-group");
    for (i = 0; i < groups.length; i++) {
      var p = 0, ss = groups[i].querySelectorAll(".ts-seg");
      for (var k = 0; k < ss.length; k++) p += num(ss[k].style.getPropertyValue("--value"));
      groups[i].style.setProperty("--part", cssNum(p));
      var t = groups[i].querySelector(".ts-group__total > span");
      if (t && t.lastChild) t.lastChild.nodeValue = pct(p);
    }
    /* --total（軸刻度）不動：換資料不換尺 */
  }

  var api = {
    components: ["Strip", "Button", "Legend", "Card", "Kpi"],
    Strip: Strip, Row: Row, Group: Group, Button: Button, Legend: Legend, Card: Card, Kpi: Kpi, update: update
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TallyStrip = api;
})();
