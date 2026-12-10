/* ══════════════════════════════════════════════════════════════
   Body Double — 元件輸出
   拆解自 astro.build，擷取 2026-10-23。metric-matched-fallback 第 2 份（2/2）

   🔴 本份的機制**全部在 CSS（@font-face）裡**。這支 JS 只做 CSS 做不到的事：
      ① 產生元件 HTML
      ② auditStacks()：掃頁面上每個元素的 computed font-family，
         抓出「正式字型後面沒有緊接替身」的堆疊 —— 那種元素在字型載入前會跳
      ③ 🔴 auditStretch()：抓出「font-stretch 拉寬了，替身卻還是內文那組」的元素 ——
         本份同一個正式字型有兩個寬度，只改 font-stretch 不換堆疊，
         字型到之前就會拿 Arial 排一段寬 25% 的字（understudy 沒有這個坑）

   🔴 紅線：不准用 JS 等字型（document.fonts.ready.then(加 class)）。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var v = c.variant === "primary" ? " bd-btn--primary" : c.variant === "light" ? " bd-btn--light" : "";
    var s = c.small ? " bd-btn--small" : "";
    return '<button type="button" class="bd-btn' + v + s + '"' + (c.disabled ? " disabled" : "") + ">" + (v === " bd-btn--light" ? "<span>" + esc(c.text || "Get Started") + "</span>" : esc(c.text || "Get Started")) + "</button>";
  }

  function Card(o) {
    var c = typeof o === "string" ? { title: o } : opt(o);
    return '<article class="bd-card"><h3 class="bd-card__title">' + esc(c.title || "Title") + "</h3>" +
      (c.desc ? '<p class="bd-card__desc">' + esc(c.desc) + "</p>" : "") + "</article>";
  }

  function Badge(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<span class="bd-badge">' + (c.label ? "<b>" + esc(c.label) + "</b>" : "") + esc(c.text || "") + "</span>";
  }

  function Command(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<code class="bd-cmd">' + esc(c.text || "npm create astro@latest") + "</code>";
  }

  /* 三欄對照：同一段文字用 real / fb / raw 排三次（教學元件，非原站）
     kind = display | sans | mono；omitted = 這組替身省掉的描述子（字串陣列） */
  function Swap(o) {
    var c = opt(o);
    var kind = c.kind === "mono" || c.kind === "display" ? c.kind : "sans";
    var t = esc(c.text || "The web framework for content-driven websites");
    var col = function (face, label) {
      return '<div class="bd-swap__col"><span class="bd-swap__label">' + label + "</span>" +
        '<p class="bd-swap__text" data-face="' + face + '">' + t + "</p></div>";
    };
    var om = Array.isArray(c.omitted) && c.omitted.length
      ? '<p class="bd-swap__omitted">省略：' + c.omitted.map(function (x) { return "<code>" + esc(x) + "</code>"; }).join("、") + "</p>"
      : "";
    return '<div class="bd-swap bd-swap--' + kind + '">' + col("real", "正式字型") + col("fb", "替身") + col("raw", "沒有替身") + "</div>" + om;
  }

  function norm(s) { return s.trim().replace(/^["']|["']$/g, ""); }
  function stack(el) { return getComputedStyle(el).fontFamily.split(",").map(norm); }
  function textEls(scope) {
    return [].filter.call(scope.querySelectorAll("body *"), function (el) {
      return [].some.call(el.childNodes, function (n) { return n.nodeType === 3 && n.textContent.trim(); });
    });
  }

  /* 掃描：正式字型後面沒有緊接 "Body Double … Fallback" 的元素 */
  function auditStacks(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || typeof getComputedStyle === "undefined") return [];
    var bad = [];
    textEls(scope).forEach(function (el) {
      var ff = stack(el);
      if (/^Body Double (Sans|Mono)$/.test(ff[0]) && !/^Body Double .+ Fallback$/.test(ff[1] || "")) bad.push({ el: el, stack: ff.slice(0, 3).join(", ") });
    });
    return bad;
  }

  /* 掃描：拉寬的字（font-stretch > 100%）卻用了內文替身，或沒拉寬卻用了展示替身 */
  function auditStretch(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope || typeof getComputedStyle === "undefined") return [];
    var bad = [];
    textEls(scope).forEach(function (el) {
      var ff = stack(el);
      if (ff[0] !== "Body Double Sans") return;
      var wide = parseFloat(getComputedStyle(el).fontStretch) > 100;
      var fb = ff[1] || "";
      if (wide && fb !== "Body Double Display Fallback") bad.push({ el: el, why: "拉寬但替身是 " + fb });
      if (!wide && fb === "Body Double Display Fallback") bad.push({ el: el, why: "沒拉寬卻用展示替身" });
    });
    return bad;
  }

  function assertNoFontLoadingHacks(src) {
    var code = String(src || "");
    /* 🔴 用字串拼接組 regex：寫成字面量的話，掃描 bundle.js 自己時會命中這一行（G-189 附帶二） */
    var hacks = [
      new RegExp("fonts\\.ready\\s*\\.then"),
      new RegExp("Font" + "Face" + "Observer"),
      new RegExp("classList\\.add\\(\\s*['\"]fonts?-" + "loaded")
    ];
    var hit = hacks.filter(function (re) { return re.test(code); });
    if (hit.length) throw new Error("BodyDouble：偵測到用 JS 等字型的寫法 " + hit.join(" "));
    return true;
  }

  window.BodyDouble = {
    components: ["Button", "Card", "Badge", "Command", "Swap"],
    Button: Button, Card: Card, Badge: Badge, Command: Command, Swap: Swap,
    auditStacks: auditStacks,
    auditStretch: auditStretch,
    assertNoFontLoadingHacks: assertNoFontLoadingHacks
  };
})();
