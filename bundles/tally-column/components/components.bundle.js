/* ══════════════════════════════════════════════════════════════
   Tally Column — 元件輸出（純字串函式；不碰 document）
   拆解自 CNN 首頁 .container_standard，擷取 2026-11-29。風格分類 count-adaptive 第 2 份。

   🔴 元件不知道自己有幾則：不收 layout／variant／count／columns／cols／size／template／lead／single／length 參數
      （收到直接 throw），也不輸出任何跟數量或位置有關的 class（is-lead、items-3、standard--grid、is-single…）。
      哪一則是頭條、要排幾欄、最後一則要不要跨滿，全由 tokens/count.css 依「第幾個／至少幾個」決定。
   🔴 Standard 收 1～N 則都合法、不截斷；程式裡沒有任何依 stories.length 的分支。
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
  function list(a, d) { return Array.isArray(a) ? a : d; }
  var FORBIDDEN = ["layout", "variant", "count", "columns", "cols", "size", "template", "lead", "single", "length"];
  function guard(c, who) {
    FORBIDDEN.forEach(function (k) {
      if (k in c) throw new Error(who + " 不收「" + k + "」參數：排法由則數決定（tokens/count.css 的 :has(> :nth-child(N)) 門檻），元件不數、不選版型");
    });
  }
  var SCENES = ["hall", "flag", "harbor", "studio", "field", "city", "space"];

  function Button(o) {
    var c = opt(o); guard(c, "Button");
    return '<button type="button" class="tc-btn" data-comp="button">' + esc(c.text || "Sign in") + "</button>";
  }
  function Label(o) {
    var c = opt(o); guard(c, "Label");
    return '<span class="tc-label' + (c.plain ? " tc-label--plain" : "") + '">' + esc(c.text || "Live Updates") + "</span>";
  }
  /* 每一則都輸出同一份 markup（文字＋圖），頭條也一樣 —— 導言照給，顯不顯示由 count.css 的 --tc-desc 決定 */
  function Story(o, i) {
    var c = opt(o); guard(c, "Story");
    var scene = SCENES.indexOf(c.scene) >= 0 ? c.scene : SCENES[(i || 0) % SCENES.length];
    return '<li class="tc-story" data-comp="card"><div class="tc-story__text">' +
      (c.label ? Label({ text: c.label }) : "") +
      '<h3 class="tc-story__headline"><a href="' + esc(c.href || "#") + '">' + esc(c.title || "Headline") + "</a></h3>" +
      (c.desc ? '<p class="tc-story__desc">' + esc(c.desc) + "</p>" : "") +
      '</div><a class="tc-story__media" href="' + esc(c.href || "#") + '" tabindex="-1" aria-hidden="true"><span class="tc-pic tc-scene--' + scene + '"></span>' +
      (c.flag ? '<span class="tc-flag">' + esc(c.flag) + "</span>" : "") +
      '<span class="tc-credit">' + esc(c.credit || "Photo illustration") + "</span></a></li>";
  }
  /* 收幾則就輸出幾則 —— 沒有任何依 stories.length 的分支 */
  function Standard(o) {
    var c = opt(o); guard(c, "Standard");
    var stories = list(c.stories, [{ title: "Running out of options, leader offers power-sharing deal to main rival", desc: "The rival would serve first in a rotating premiership." }]);
    return '<div class="tc-standard"><ul class="tc-links">' + stories.map(function (s, i) { return Story(s, i); }).join("") + "</ul></div>";
  }
  function Title(o) {
    var c = opt(o); guard(c, "Title");
    return '<h2 class="tc-title">' + esc(c.text || "Top stories") + "</h2>";
  }
  function Masthead(o) {
    var c = opt(o); guard(c, "Masthead");
    var nav = list(c.nav, ["US", "World", "Politics", "Business", "Health", "Entertainment", "Style", "Travel", "Sports", "Science"]);
    return '<header class="tc-masthead"><span class="tc-logo" aria-label="Tally">TC</span><nav class="tc-nav" aria-label="Sections">' +
      nav.map(function (n) { return '<a href="#">' + esc(n) + "</a>"; }).join("") +
      '</nav><a class="tc-watch" href="#">Watch</a>' + Button({}) + "</header>";
  }

  var api = { Button: Button, Label: Label, Story: Story, Standard: Standard, Title: Title, Masthead: Masthead,
    FORBIDDEN: FORBIDDEN.slice(),
    components: ["Button", "Label", "Story", "Standard", "Title", "Masthead"] };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  if (typeof window !== "undefined") window.TallyColumn = api;
})();
