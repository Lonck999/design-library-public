/* ══════════════════════════════════════════════════════════════
   xheight-tie — 元件輸出 ＋ 主題切換
   拆解自 clagnut.com，擷取 2026-10-28。metric-derived-spacing 第 2 份（2/2）

   🔴 x-height、段距、icon 位移全部在 CSS。這支 JS 只做兩件 CSS 做不到的事：
      ① 主題切換：radio → <html data-color-scheme>，記在 localStorage
      ② 元件 HTML 產生器（Article／Icon／CodeBlock），class 對到 components.css
   🔴 紅線：不准在這裡量字型、算 x-height、寫 inline font-size。
      那正是 font-size-adjust 取代掉的東西。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }

  function Article(o) {
    var c = opt(o);
    return '<li><article>' +
      '<h3><a href="' + esc(c.href || "#") + '">' + esc(c.title || "Untitled") + "</a></h3>" +
      (c.summary ? '<p class="xt-summary">' + esc(c.summary) + "</p>" : "") +
      (c.date ? '<p class="xt-date"><time datetime="' + esc(c.datetime || "") + '">' + esc(c.date) + "</time></p>" : "") +
      "</article></li>";
  }

  /* svg 由呼叫端給（已信任的字串）；大小與位移交給 .xt-icon */
  function Icon(o) {
    var c = opt(o);
    return '<li class="xt-icon"><a href="' + esc(c.href || "#") + '">' + (c.svg || "") + esc(c.label || "") + "</a></li>";
  }

  function CodeBlock(o) {
    var c = typeof o === "string" ? { code: o } : opt(o);
    return '<div class="xt-code" role="region" aria-label="Code example" tabindex="0">' +
      '<button class="xt-code__btn" type="button">' + esc(c.button || "Copy") + "</button>" +
      "<pre><code>" + esc(c.code || "") + "</code></pre></div>";
  }

  var KEY = "xt-color-scheme";
  function applyScheme(v) {
    var root = typeof document !== "undefined" && document.documentElement;
    if (!root) return;
    if (v === "light" || v === "dark") root.setAttribute("data-color-scheme", v);
    else root.removeAttribute("data-color-scheme");
  }
  function initTheme() {
    if (typeof document === "undefined") return;
    var saved = null;
    try { saved = localStorage.getItem(KEY); } catch (e) {}
    applyScheme(saved);
    var radios = document.querySelectorAll('.xt-theme input[name="scheme"]');
    for (var i = 0; i < radios.length; i++) {
      if (radios[i].value === (saved || "system")) radios[i].checked = true;
      radios[i].addEventListener("change", function (e) {
        var v = e.target.value;
        try { v === "system" ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, v); } catch (err) {}
        applyScheme(v);
      });
    }
    var btns = document.querySelectorAll(".xt-code__btn");
    for (var j = 0; j < btns.length; j++) {
      btns[j].addEventListener("click", function (e) {
        var b = e.currentTarget, code = b.parentNode.querySelector("code");
        if (!code || !navigator.clipboard) return;
        navigator.clipboard.writeText(code.textContent).then(function () {
          b.textContent = "Copied";
          setTimeout(function () { b.textContent = "Copy"; }, 1500);
        }, function () {});
      });
    }
  }

  var api = { Article: Article, Icon: Icon, CodeBlock: CodeBlock, applyScheme: applyScheme };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.XheightTie = api;
  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", initTheme);
    else initTheme();
  }
})();
