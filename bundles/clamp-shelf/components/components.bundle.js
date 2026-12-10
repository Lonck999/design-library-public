/* ══════════════════════════════════════════════════════════════
   Clamp Shelf — 元件輸出 ＋ 「真的被截了嗎」
   拆解自 todoist.com，擷取 2026-10-26。overflow-truncated 第 1 份（1/2）

   🔴 截斷**全部在 CSS**（components/truncate.css）。這支 JS 只做 CSS 做不到的兩件事：
      ① 量「這個元素現在真的溢出了嗎」—— CSS 沒有 :overflowing 選擇器
         → 多行：設 data-clamped，讓「展開」按鈕出現
         → 單行：補 title（全文），只在真的被截時補（沒截的補了只是多一個重複提示）
      ② 展開／收合：只切 data-expanded 與 aria-expanded，不碰 line-clamp 數字

   🔴 紅線：不准在這裡截字（textContent.slice、clamp.js）。全文永遠留在 DOM。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function arr(a) { return Array.isArray(a) ? a : []; }
  var uid = REDACTED;

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var cls = "cs-btn" + (c.variant === "ghost" ? " cs-btn--ghost" : "");
    if (c.href) return '<a class="' + cls + '" href="' + esc(c.href) + '">' + esc(c.text || "Start for free") + "</a>";
    return '<button type="button" class="' + cls + '">' + esc(c.text || "Start for free") + "</button>";
  }

  /* role：blurb（2 行）／summary（3 行）／feature（4 行）—— 對應 tokens/scale.css 的 --cs-lines-* */
  function Card(o) {
    var c = opt(o);
    var role = /^(blurb|summary|feature)$/.test(c.role) ? c.role : "blurb";
    var tone = c.tone === "soft" ? " cs-card--soft" : c.tone === "mint" ? " cs-card--mint" : "";
    var title = esc(c.title || "Title");
    var head = c.href
      ? '<a class="cs-card__link" href="' + esc(c.href) + '">' + title + "</a>"
      : title;
    return '<article class="cs-card cs-card--' + role + tone + '">' +
      (c.meta ? '<p class="cs-card__meta">' + esc(c.meta) + "</p>" : "") +
      '<h3 class="cs-card__title cs-ellipsis">' + head + "</h3>" +
      '<p class="cs-card__body cs-clamp cs-clamp--reserve">' + esc(c.text || "") + "</p>" +
      "</article>";
  }

  function IconCard(o) {
    var c = opt(o);
    return '<a class="cs-icard" href="' + esc(c.href || "#") + '">' +
      '<span class="cs-icard__icon" aria-hidden="true">' + esc(c.icon || (c.name || "?").charAt(0)) + "</span>" +
      '<span class="cs-icard__body">' +
      '<span class="cs-icard__name cs-ellipsis">' + esc(c.name || "Integration") + "</span>" +
      '<span class="cs-icard__desc cs-ellipsis">' + esc(c.text || "") + "</span>" +
      "</span></a>";
  }

  function Task(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<li class="cs-task">' +
      '<span class="cs-task__check" aria-hidden="true"></span>' +
      '<span class="cs-task__body">' +
      '<span class="cs-task__name cs-ellipsis">' + esc(c.text || "Task") + "</span>" +
      (c.project ? '<span class="cs-task__project cs-ellipsis"># ' + esc(c.project) + "</span>" : "") +
      "</span>" +
      (c.date ? '<span class="cs-task__date">' + esc(c.date) + "</span>" : "") +
      "</li>";
  }

  function TaskList(o) {
    var c = opt(o);
    return '<ul class="cs-tasks" style="list-style:none;margin:0;padding:0">' + arr(c.items).map(Task).join("") + "</ul>";
  }

  function Excerpt(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var id = "cs-ex-" + (++uid);
    return '<div><p class="cs-excerpt cs-clamp" id="' + id + '">' + esc(c.text || "") + "</p>" +
      '<button type="button" class="cs-more" aria-controls="' + id + '" aria-expanded="false">' + esc(c.more || "Show more") + "</button></div>";
  }

  /* 網址／雜湊：斷而不截 */
  function Ref(o) {
    var c = opt(o);
    return '<dl class="cs-ref">' + arr(c.rows).map(function (r) {
      var v = opt(r);
      return "<dt>" + esc(v.k) + '</dt><dd class="cs-breakable"><code>' + esc(v.v) + "</code></dd>";
    }).join("") + "</dl>";
  }

  function Menu(o) {
    var c = opt(o);
    return '<ul class="cs-menu">' + arr(c.items).map(function (it) {
      var v = typeof it === "string" ? { text: it } : opt(it);
      return '<li><a href="' + esc(v.href || "#") + '"><span class="cs-ellipsis">' + esc(v.text) + "</span>" +
        (v.count != null ? '<span class="cs-menu__count">' + esc(v.count) + "</span>" : "") + "</a></li>";
    }).join("") + "</ul>";
  }

  /* ── ① 量溢出（CSS 做不到的那一件）─────────────────────── */
  function measure(root) {
    var d = root || (typeof document !== "undefined" ? document : null);
    if (!d || !d.querySelectorAll) return { clamped: 0, ellipsed: 0 };
    var n = { clamped: 0, ellipsed: 0 };
    d.querySelectorAll(".cs-clamp").forEach(function (el) {
      if (el.getAttribute("data-expanded") === "true") return;
      var cut = el.scrollHeight > el.clientHeight + 1;
      el.setAttribute("data-clamped", cut ? "true" : "false");
      if (cut) n.clamped++;
    });
    d.querySelectorAll(".cs-ellipsis").forEach(function (el) {
      var cut = el.scrollWidth > el.clientWidth + 1;
      /* 只在真的被截時補 title；之前補過、現在沒截了（視窗變寬）就拿掉 */
      if (cut) { el.setAttribute("title", el.textContent.trim()); el.setAttribute("data-ellipsed", "true"); n.ellipsed++; }
      else if (el.getAttribute("data-ellipsed") === "true") { el.removeAttribute("title"); el.removeAttribute("data-ellipsed"); }
    });
    return n;
  }

  /* ── ② 展開／收合 ──────────────────────────────────────── */
  function wire(root) {
    var d = root || (typeof document !== "undefined" ? document : null);
    if (!d || !d.addEventListener) return;
    d.addEventListener("click", function (e) {
      var b = e.target && e.target.closest && e.target.closest(".cs-more");
      if (!b) return;
      var t = d.getElementById(b.getAttribute("aria-controls"));
      if (!t) return;
      var open = t.getAttribute("data-expanded") === "true";
      t.setAttribute("data-expanded", open ? "false" : "true");
      b.setAttribute("aria-expanded", open ? "false" : "true");
      b.textContent = open ? (b.getAttribute("data-more") || "Show more") : (b.getAttribute("data-less") || "Show less");
      if (open) measure(d);
    });
    measure(d);
    /* 欄寬變了截斷量就變：ResizeObserver 看 body 寬度（字型載入完也會觸發一次 reflow → 再量） */
    if (typeof ResizeObserver !== "undefined" && d.body) {
      var raf = 0;
      new ResizeObserver(function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(function () { measure(d); }); }).observe(d.body);
    }
    if (d.fonts && d.fonts.ready) d.fonts.ready.then(function () { measure(d); });
  }

  var api = {
    components: ["Button", "Card", "IconCard", "Task", "TaskList", "Excerpt", "Ref", "Menu"],
    Button: Button, Card: Card, IconCard: IconCard, Task: Task, TaskList: TaskList,
    Excerpt: Excerpt, Ref: Ref, Menu: Menu,
    measure: measure, wire: wire
  };
  window.ClampShelf = api;
  if (typeof document !== "undefined" && document && document.readyState) {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { wire(document); });
    else wire(document);
  }
})();
