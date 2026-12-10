/* ══════════════════════════════════════════════════════════════
   Settle Curve — 元件輸出（純字串函式；wire() 才碰 DOM，且只在呼叫時）
   拆解自 clerk.com 首頁，擷取 2026-11-11。風格分類 spring-eased 第 1 份。

   🔴 紅線：
     · 元件輸出的任何元素都不帶 style="transition…" —— 曲線只能來自 tokens/spring.css
       （泡泡的 --i 是位置序號，不是動作參數）
     · 按壓的縮放走 --se-press（@property 註冊的 <number>），不要改成直接寫 scale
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
  /* 標題類取 title 優先、內文類取 text 優先 —— 同一個 txt() 兩邊共用會讓 Card({title,text}) 標題變成內文（預覽圖抓到）*/
  function txt(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).text || opt(o).title || opt(o).label || d); }
  function head(o, d) { return typeof o === "string" ? o.replace(/<[^>]*>/g, "") : (opt(o).title || opt(o).label || opt(o).text || d); }

  /* Bubbles({ people: ["LW","CH",…] }) —— 頭像泡泡疊；hover／focus 時散開（std-bounce）
     ⚠ 不放字：泡泡互相壓住 1/3，縮寫會被下一顆切掉（預覽圖看到「:H」「/T」）。原站是頭像圖；本份用灰階色塊，名字只進 title */
  function Bubbles(o) {
    var c = opt(o);
    var people = Array.isArray(c.people) && c.people.length ? c.people : Array.isArray(o) && o.length ? o : ["LW", "CH", "YT", "MK"];
    return '<span class="se-bubbles" aria-hidden="true">' +
      people.slice(0, 4).map(function (p, i) {
        return '<span class="se-bubble--' + (i % 4) + '" style="--i:' + i + ";z-index:" + (6 - i) + '" title="' + esc(p) + '"></span>';
      }).join("") + "</span>";
  }

  /* Prompt({ text, action, done, people }) —— 玻璃膠囊：按下回彈（press）、點了交換標籤（fade）*/
  function Prompt(o) {
    var c = opt(o);
    var label = esc(txt(o, "把 Clerk 驗證加進我的 app"));
    return '<button type="button" class="se-prompt" data-copied="false" aria-label="' + esc(c.action || "複製提示詞") + '">' +
      Bubbles({ people: c.people }) +
      '<span class="se-prompt__text">' + label + "</span>" +
      '<span class="se-prompt__action"><span class="se-prompt__idle">' + esc(c.action || "複製提示詞") + '</span>' +
      '<span class="se-prompt__done" aria-hidden="true">' + esc(c.done || "已複製") + "</span></span>" +
    "</button>";
  }

  /* 四個線稿圖示（自繪，非原站素材）：Card({ icon: "user"|"team"|"card"|"hook" }) */
  var ICONS = {
    user: '<circle cx="8" cy="5.5" r="2.5"/><path d="M3 13.5c.8-2.4 2.7-3.5 5-3.5s4.2 1.1 5 3.5"/>',
    team: '<circle cx="5.5" cy="6" r="2"/><circle cx="11" cy="6" r="2"/><path d="M2 13c.5-2 1.8-3 3.5-3s3 1 3.5 3M8.5 13c.4-1.6 1.3-2.6 2.5-2.6s2.4 1 2.8 2.6"/>',
    card: '<rect x="2" y="4" width="12" height="8.5" rx="1.5"/><path d="M2 7h12M4.5 10h3"/>',
    hook: '<path d="M6 3.5v4a3 3 0 0 0 6 0V6M12 6l-1.5 1.5M12 6l1.5 1.5"/><circle cx="6" cy="12" r="1.5"/>'
  };
  function icon(n) { return '<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false">' + (ICONS[n] || ICONS.user) + "</svg>"; }

  /* Card({ title, text, href }) —— hover 時圖示跳一下（quick-bounce，延遲 80ms）*/
  function Card(o) {
    var c = opt(o);
    var title = esc(head(o, "Title"));
    var tag = c.href ? "a" : "div";
    return "<" + tag + ' class="se-card"' + (c.href ? ' href="' + esc(c.href) + '"' : "") + ">" +
      '<span class="se-card__icon">' + icon(c.icon) + "</span>" +
      "<h3>" + title + "</h3>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
    "</" + tag + ">";
  }

  var CHEV = '<svg class="se-disc__chev" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="m4 6 4 4 4-4"/></svg>';
  var uid = REDACTED;

  /* Disclosure({ title, text, open }) —— 手風琴：高度用 slow（grid-template-rows 0fr→1fr）*/
  function Disclosure(o) {
    var c = opt(o);
    var id = "se-disc-" + (++uid);
    var open = c.open === true;
    return '<div class="se-disc" data-expanded="' + open + '">' +
      '<button type="button" class="se-disc__head" aria-expanded="' + open + '" aria-controls="' + id + '">' +
        "<span>" + esc(head(o, "Title")) + "</span>" + CHEV + "</button>" +
      '<div class="se-disc__body" id="' + id + '"' + (open ? "" : " inert") + "><div><p>" + esc(c.text || "") + "</p></div></div>" +
    "</div>";
  }

  /* Badge({ text, hidden }) —— 短訊息：出現用 quick */
  function Badge(o) {
    var c = opt(o);
    return '<span class="se-badge" role="status"' + (c.hidden ? " hidden" : "") + ">" + esc(txt(o, "已儲存")) + "</span>";
  }

  /* wire(root) —— 掛上點擊行為（只有呼叫時才碰 DOM）。
     · .se-prompt：點了 data-copied=true，1.6 秒後回 false
     · .se-disc__head：切 aria-expanded／data-expanded，收合時 body 加 inert */
  function wire(root) {
    var r = root || (typeof document !== "undefined" ? document : null);
    if (!r) return;
    r.querySelectorAll(".se-prompt").forEach(function (b) {
      b.addEventListener("click", function () {
        b.dataset.copied = "true";
        clearTimeout(b._seT);
        b._seT = setTimeout(function () { b.dataset.copied = "false"; }, 1600);
      });
    });
    r.querySelectorAll(".se-disc__head").forEach(function (h) {
      h.addEventListener("click", function () {
        var d = h.closest(".se-disc"); var open = d.dataset.expanded !== "true";
        d.dataset.expanded = String(open); h.setAttribute("aria-expanded", String(open));
        var body = d.querySelector(".se-disc__body"); if (open) body.removeAttribute("inert"); else body.setAttribute("inert", "");
      });
    });
  }

  var api = {
    components: ["Prompt", "Bubbles", "Card", "Disclosure", "Badge"],
    Prompt: Prompt, Bubbles: Bubbles, Card: Card, Disclosure: Disclosure, Badge: Badge, wire: wire
  };
  if (typeof window !== "undefined") window.SettleCurve = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
