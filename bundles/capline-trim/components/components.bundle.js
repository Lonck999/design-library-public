/* ══════════════════════════════════════════════════════════════
   Capline Trim — 元件行為
   拆解自 glyphsapp.com，擷取 2026-10-04。

   🔴 這一份 bundle 的機制**幾乎全部在 CSS 裡**，所以這支 JS 很小。
      它只做兩件 CSS 做不到的事：

      ① 把四種度量單位的實際解析值讀出來顯示（.ct-ruler 的數字標籤）
         —— CSS 可以「用」1cap，但沒辦法「印出 1cap 是幾 px」
      ② 不支援 text-box-trim 時明講
         —— 否則 trim-demo 的兩格會一樣高而使用者不知道為什麼

   🔴 紅線：任何函式都不得設定留白。
      如果 JS 開始算 margin，這份 bundle 的主張就自相矛盾了
      （整份在講「把留白交給瀏覽器算」，而 JS 算就是把它搶回來）。
      assertNoInlineSpacing() 實際掃描 DOM 並 throw 不是 warn ——
      警告會被忽略，而這個錯誤在正常瀏覽下看不出來。
      （做法學自 contrast-yield 的 assertNoInlineColor。）
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  /* ── 量一個單位在某個元素上解析成幾 px ────────────────────────
     做法：建一個離屏元素、複製目標元素的字型相關屬性、
           把 height 設成 `1<unit>`，再讀 getBoundingClientRect。
     🔴 必須複製 fontFamily / fontSize / lineHeight 三者 ——
        cap/ex/ch 取決於前兩個，lh 取決於後兩個。
        少複製任何一個，量到的就是 body 的值而不是目標的值。 */
  function measureUnit(host, unit) {
    var cs = getComputedStyle(host);
    var probe = document.createElement("div");
    probe.style.cssText =
      "position:absolute;left:-9999px;top:0;visibility:hidden;padding:0;border:0";
    probe.style.fontFamily = cs.fontFamily;
    probe.style.fontSize = cs.fontSize;
    probe.style.lineHeight = cs.lineHeight;
    document.body.appendChild(probe);
    probe.style.height = "1" + unit;
    var px = probe.getBoundingClientRect().height;
    probe.parentNode.removeChild(probe);
    return px;
  }

  /* ── ① 給 .ct-ruler 的每一條標上實際 px ─────────────────────── */
  var UNITS = ["cap", "ex", "ch", "lh", "em", "rem"];

  function labelRulers(root) {
    var rulers = (root || document).querySelectorAll(".ct-ruler");
    for (var i = 0; i < rulers.length; i++) {
      var ruler = rulers[i];
      for (var u = 0; u < UNITS.length; u++) {
        var unit = UNITS[u];
        var bar = ruler.querySelector(".ct-ruler__bar--" + unit);
        if (!bar) continue;
        var px = measureUnit(ruler, unit);
        /* 🔴 寫進 data 屬性與 aria-label，不寫進 style ——
           見本檔頂端的紅線（JS 不得設定留白／尺寸）。 */
        bar.setAttribute("data-px", px.toFixed(3));
        bar.setAttribute("aria-label", "1" + unit + " = " + px.toFixed(2) + "px");
        var row = bar.closest(".ct-ruler__row");
        if (row && !row.querySelector(".ct-ruler__px")) {
          var span = document.createElement("span");
          span.className = "ct-ruler__px";
          span.textContent = px.toFixed(2) + "px";
          row.appendChild(span);
        }
      }
    }
  }

  /* ── ② text-box-trim 支援度：不支援時明講 ─────────────────────
     🔴 G-9 同型：「跑過但沒東西」必須留訊號。
        不支援時 trim-demo 的兩格會一樣高 ——
        若不說明，使用者會以為 bundle 壞了或以為 trim 沒作用。

     ⚠️ 判準用 CSS.supports 的**兩個方向**都問，不靠版本號：
        q 與 not q 同時為 false ⇒ 這個引擎連這個屬性名都不認識。
        （做法學自 contrast-yield 對 prefers-contrast 的判法。） */
  function trimSupport() {
    if (typeof CSS === "undefined" || !CSS.supports) return "unknown";
    var yes = CSS.supports("text-box-trim", "trim-both");
    var no = CSS.supports("text-box-trim", "nonsense-value-xyz");
    if (yes) return "supported";
    if (!yes && !no) return "unsupported";
    return "unknown";
  }

  function markTrimSupport(root) {
    var state = trimSupport();
    (root || document).documentElement.setAttribute("data-ct-trim", state);
    return state;
  }

  /* ── ③ 🔴 紅線檢查：掃描 DOM，任何行內留白都 throw ────────────
     為什麼 throw 不 warn：這份 bundle 的主張是「留白由瀏覽器算」，
     而行內 style 設的 margin/padding 在正常瀏覽下**看不出有什麼不對**
     —— 它只是一個寫死的數字，換字型時靜默變錯。
     ⚠️ 警告會被忽略；而這個錯誤沒有其他訊號。

     ⚠️ 只掃 .ct-* 前綴的元素（這份 bundle 自己的元件）。
        示範頁的骨架樣式不在管轄範圍內 —— 把別人的 HTML 一起管
        會讓這個檢查無法使用，於是它會被關掉，那等於沒有。 */
  var SPACING_PROPS = [
    "margin", "marginTop", "marginBottom", "marginBlock",
    "marginBlockStart", "marginBlockEnd",
    "padding", "paddingTop", "paddingBottom", "paddingBlock",
    "paddingBlockStart", "paddingBlockEnd",
    "lineHeight", "rowGap", "gap",
  ];

  function assertNoInlineSpacing(root) {
    var scope = root || document;
    var els = scope.querySelectorAll('[class*="ct-"]');
    var offenders = [];
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.style || !el.style.length) continue;
      for (var p = 0; p < SPACING_PROPS.length; p++) {
        var prop = SPACING_PROPS[p];
        var v = el.style[prop];
        if (!v) continue;
        /* 🔴 用字型相對單位的行內值是允許的 —— 紅線是「寫死的數字」，
           不是「行內樣式」本身。cap/ex/ch/lh/em 都在允許清單裡。 */
        if (/\d\s*(cap|ex|ch|lh|em)\b/.test(v)) continue;
        /* 也允許引用本 bundle 的 token（它們自己是字型相對的）*/
        if (/var\(\s*--ct-(flow|gap|cap)/.test(v)) continue;
        offenders.push({
          el: el,
          cls: String(el.className).slice(0, 60),
          prop: prop,
          value: v,
        });
      }
    }
    if (offenders.length) {
      var lines = offenders.map(function (o) {
        return "  ." + o.cls + " { " + o.prop + ": " + o.value + " }";
      });
      throw new Error(
        "Capline Trim 紅線違反：" + offenders.length + " 處行內留白用了寫死的數字。\n" +
        "這份 bundle 的主張是『留白由字型度量算出』——\n" +
        "寫死的 px/rem 在換字型時會靜默變錯，而正常瀏覽下看不出來。\n" +
        lines.join("\n") + "\n" +
        "允許的單位：cap / ex / ch / lh / em，或 var(--ct-flow-*) / var(--ct-gap-*)。"
      );
    }
    return true;
  }

  /* ── ④ trim 對照：把兩格的實際高度差算出來 ───────────────────
     🔴 這是本 bundle 唯一「識別度看得見」的地方的數字版 ——
        目視能看到高度不同，但看不出差幾 px。 */
  function measureTrimDelta(demo) {
    var off = demo.querySelector(".ct-trim-demo__case--off .ct-trim-demo__text");
    var on = demo.querySelector(".ct-trim-demo__case--on .ct-trim-demo__text");
    if (!off || !on) return null;
    var hOff = off.getBoundingClientRect().height;
    var hOn = on.getBoundingClientRect().height;
    return {
      none: +hOff.toFixed(3),
      trimBoth: +hOn.toFixed(3),
      delta: +(hOff - hOn).toFixed(3),
      /* 幾何真的變了嗎 —— 這就是主張② */
      geometryChanged: hOff - hOn > 1,
    };
  }

  function labelTrimDemos(root) {
    var demos = (root || document).querySelectorAll(".ct-trim-demo");
    for (var i = 0; i < demos.length; i++) {
      var m = measureTrimDelta(demos[i]);
      if (!m) continue;
      demos[i].setAttribute("data-trim-delta", m.delta);
      demos[i].setAttribute("data-geometry-changed", String(m.geometryChanged));
    }
  }

  /* ── 初始化 ──────────────────────────────────────────────────
     🔴 等 document.fonts.ready —— 字型載入前 1cap / 1ex / 1ch 量到的是
        fallback 字型的值，而那是完全不同的數字。
        ⚠️ 這個坑在本地開發時幾乎碰不到（字型已在快取），
           只在冷啟動的真實使用者身上發生。 */
  function init(root) {
    var state = markTrimSupport(root);
    var run = function () {
      labelRulers(root);
      labelTrimDemos(root);
    };
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(run);
    } else {
      run();
    }
    /* 視窗縮放時 clamp() 的字級會變 ⇒ 所有度量單位跟著變 ⇒ 重量 */
    var t;
    window.addEventListener("resize", function () {
      clearTimeout(t);
      t = setTimeout(run, 150);
    });
    return state;
  }

  var api = {
    measureUnit: measureUnit,
    trimSupport: trimSupport,
    measureTrimDelta: measureTrimDelta,
    assertNoInlineSpacing: assertNoInlineSpacing,
    init: init,
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else window.CaplineTrim = api;

  if (typeof document !== "undefined") {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", function () { init(document); });
    else init(document);
  }
})();
