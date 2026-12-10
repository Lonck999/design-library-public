/* ══════════════════════════════════════════════════════════════
   plot-cell — 元件輸出
   拆解自 chartscss.org，擷取 2026-10-29。value-drawn 第 1 份（1/2）

   🔴 這支 JS 只做兩件事：
      ① 把資料陣列寫成 <table>（每格 td：行內 --value、可讀的值文字）
      ② 圓餅的 --start：前面各片的累計比例 —— CSS 無法加總兄弟的值，這是唯一要上游算的數
   🔴 紅線：不准在這裡量 DOM、算像素、寫 width/height。
      長度、角度、頂點全部交給 plot.css 的 calc(var(--value) / var(--max))。
      想換一份資料，只改 --value，不重畫。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function rows(o) {
    if (Array.isArray(o)) return o;
    var c = opt(o);
    return Array.isArray(c.data) ? c.data : (Array.isArray(c.items) ? c.items : []);
  }
  function fmt(c) { return typeof c.format === "function" ? c.format : function (v) { return String(v); }; }
  /* 數字寫進 style 前一律轉成純數字字串，避免 "1e+21"、"NaN" 進 CSS */
  function cssNum(v) { var n = num(v); return String(Math.round(n * 10000) / 10000); }

  function maxOf(list, c) {
    if (c.max != null) return num(c.max) || 1;
    var m = 0;
    for (var i = 0; i < list.length; i++) m = Math.max(m, num(list[i].value));
    return m || 1;
  }

  function table(kind, o, cellFn) {
    var c = opt(o), list = rows(o), max = maxOf(list, c), f = fmt(c), body = "";
    for (var i = 0; i < list.length; i++) {
      var d = opt(list[i]);
      body += '<tr><th scope="row">' + esc(d.label) + "</th>" + cellFn(d, i, list, max, f) + "</tr>";
    }
    var mods = (Array.isArray(c.mods) ? c.mods : []).map(function (m) { return " pc-chart--" + esc(m); }).join("");
    return '<table class="pc-chart pc-chart--' + kind + mods + '" style="--max:' + cssNum(max) + '">' +
      "<caption>" + esc(c.caption || c.title || "Chart") + "</caption>" +
      '<thead><tr><th scope="col">' + esc(c.labelHeading || "項目") + '</th><th scope="col">' + esc(c.valueHeading || "數值") + "</th></tr></thead>" +
      "<tbody>" + body + "</tbody></table>";
  }

  function valueCell(d, i, list, max, f) {
    return '<td style="--value:' + cssNum(d.value) + '">' + esc(f(num(d.value))) + "</td>";
  }

  function Bar(o) { return table("bar", o, valueCell); }
  function Column(o) { return table("column", o, valueCell); }

  /* 面積：每格是一段梯形，左端 --from ＝ 前一格的值 */
  function Area(o) {
    return table("area", o, function (d, i, list, max, f) {
      var prev = i > 0 ? num(opt(list[i - 1]).value) : num(d.value);
      return '<td style="--from:' + cssNum(prev) + ";--value:" + cssNum(d.value) + '">' + esc(f(num(d.value))) + "</td>";
    });
  }

  /* 圓餅：--start／--end 是 0～1 的累計比例（唯一要上游算的數） */
  function Pie(o) {
    var c = opt(o), list = rows(o), total = 0, acc = 0, f = fmt(c), body = "";
    for (var i = 0; i < list.length; i++) total += Math.max(0, num(opt(list[i]).value));
    total = total || 1;
    for (var j = 0; j < list.length; j++) {
      var d = opt(list[j]), v = Math.max(0, num(d.value)), s = acc / total;
      acc += v;
      body += '<tr><th scope="row">' + esc(d.label) + '</th><td style="--start:' + cssNum(s) + ";--end:" + cssNum(acc / total) + '">' +
        esc(f(v)) + "</td></tr>";
    }
    return '<table class="pc-chart pc-chart--pie">' +
      "<caption>" + esc(c.caption || c.title || "Chart") + "</caption>" +
      '<thead><tr><th scope="col">' + esc(c.labelHeading || "項目") + '</th><th scope="col">' + esc(c.valueHeading || "數值") + "</th></tr></thead>" +
      "<tbody>" + body + "</tbody></table>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<button class="pc-btn' + (c.ghost ? " pc-btn--ghost" : "") + '" type="button">' + esc(c.text || "Button") + "</button>";
  }
  function Card(o) {
    var c = typeof o === "string" ? { title: o } : opt(o);
    return '<article class="pc-card">' + (c.title ? "<h3>" + esc(c.title) + "</h3>" : "") +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") + (c.html || "") + "</article>";
  }
  function Kpi(o) {
    var c = opt(o);
    return '<div class="pc-kpi"><span class="pc-kpi__label">' + esc(c.label || "") + '</span><span class="pc-kpi__value">' + esc(c.value == null ? "—" : c.value) + "</span></div>";
  }

  /* 換資料：只改 --value／--from，不重建 DOM（@property 註冊過 ⇒ 會補間） */
  function update(tableEl, values) {
    if (!tableEl || !Array.isArray(values)) return;
    var tds = tableEl.querySelectorAll("tbody td"), max = 0, i;
    for (i = 0; i < values.length; i++) max = Math.max(max, num(values[i]));
    tableEl.style.setProperty("--max", cssNum(max || 1));
    for (i = 0; i < tds.length && i < values.length; i++) {
      tds[i].style.setProperty("--value", cssNum(values[i]));
      if (tds[i].style.getPropertyValue("--from") !== "") tds[i].style.setProperty("--from", cssNum(i > 0 ? values[i - 1] : values[i]));
      tds[i].textContent = String(values[i]);
    }
  }

  var api = {
    components: ["Bar", "Column", "Area", "Pie", "Button", "Card", "Kpi"],
    Bar: Bar, Column: Column, Area: Area, Pie: Pie, Button: Button, Card: Card, Kpi: Kpi, update: update
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.PlotCell = api;
})();
