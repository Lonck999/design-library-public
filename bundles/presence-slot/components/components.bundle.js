/* ══════════════════════════════════════════════════════════════
   Presence Slot — 元件行為
   拆解自 sarasoueidan.com，擷取 2026-10-20。
   風格分類 presence-driven —— 第 1 份（1/2）

   🔴 本份的機制**全部在 CSS 裡**。這支 JS 只做三件 CSS 做不到的事：

      ① 產生元件 HTML —— 而且**一律輸出全部的槽**，空的就留空
         （原站模板就是這樣：每張活動卡都輸出 data-presentation 與
          data-workshop 兩個 span，50/120 是空的，由 CSS 決定誰長成 pill）
      ② 🔴 auditWhitespaceSlots()：抓「只有空白字元、所以不算 :empty」的槽
         —— 本維度唯一的靜默失敗模式，畫面上會出現一個空 pill／空外框
      ③ announce()：往**預先存在**的 live region 寫字（不要動態建 region）

   🔴 紅線：任何函式都不准寫
        if (!text) el.hidden = true  /  {cond && '<span>…'}
      那就是本維度要取代的做法 —— 空不空讓 :empty 判斷。
      assertNoJsPresenceHacks() 會掃描並 throw。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  /* 🔴 槽的內容：null/undefined/只有空白 → 輸出**真正的空字串**，不是空格。
        `<span> </span>` 不算 :empty，會長出一個空 pill。 */
  function slot(v) { var s = v == null ? "" : String(v); return s.trim() === "" ? "" : esc(s); }

  /* ── 標籤列：固定輸出全部槽，空的留空 ── */
  function Tags(o) {
    var c = Array.isArray(o) ? { items: o } : opt(o);
    var items = Array.isArray(c.items) ? c.items : [];
    return '<p class="ps-tags">' +
      items.map(function (t) { return "<span>" + slot(t) + "</span>"; }).join("") + "</p>";
  }

  /* ── 活動卡：原站結構（type 與 workshop 兩個槽永遠都在）── */
  function EventCard(o) {
    var c = opt(o);
    return '<article class="ps-event">' +
      '<h3 class="ps-event__name">' + esc(c.title || "Event") + "</h3>" +
      '<p class="ps-event__meta">' + esc(c.meta || "") + "</p>" +
      Tags([c.type, c.workshop]) + "</article>";
  }

  /* ── 訊息區：預先放好的空 region（平時零佔位）── */
  function StatusRegion(o) {
    var c = opt(o);
    var role = c.tone === "error" ? "alert" : "status";
    return '<div role="' + role + '"' + (c.id ? ' id="' + esc(c.id) + '"' : "") + "></div>";
  }

  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<button type="' + (c.type === "submit" ? "submit" : "button") + '" class="ps-btn' +
      (c.variant === "ghost" ? " ps-btn--ghost" : "") + '">' + esc(c.text || "Button") + "</button>";
  }

  function Note(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<aside role="note" class="ps-note' + (c.variant === "update" ? " ps-note--update" : "") +
      '">' + esc(c.text || "Note") + "</aside>";
  }

  /* ── meta 列：分隔符只在 extra 有內容時出現（presence.css ④，非原站）── */
  function Meta(o) {
    var c = opt(o);
    return '<p class="ps-meta"><span>' + slot(c.date || c.text || "meta") + "</span>" +
      '<span class="ps-meta__sep" aria-hidden="true">·</span>' +
      '<span class="ps-meta__extra">' + slot(c.extra) + "</span></p>";
  }

  /* ── ③ 往既有 region 寫字 ──
     🔴 寫入前先清空再設值：同一段文字連續寫兩次，螢幕閱讀器不會重唸。
        清空後 :empty 成立 ⇒ 外框會閃掉一幀，那是預期行為不是 bug。 */
  function announce(region, msg) {
    if (!region) return;
    region.textContent = "";
    setTimeout(function () { region.textContent = msg == null ? "" : String(msg); }, 50);
  }
  function clear(region) { if (region) region.textContent = ""; }

  /* ── ② 空白字元槽稽核 ──
     回傳「看起來是空的、但 :empty 不成立」的元素。
     🔴 只檢查有 presence 規則的槽（.ps-tags > span、role=status/alert、
        aria-live、p、.ps-meta__extra），不是全頁每個元素。 */
  var SLOT_SEL = '.ps-tags > span, [role="status"], [role="alert"], ' +
    '[aria-live], p, .ps-meta__extra';
  function auditWhitespaceSlots(root) {
    var scope = root || (typeof document !== "undefined" ? document : null);
    if (!scope) return [];
    var bad = [];
    scope.querySelectorAll(SLOT_SEL).forEach(function (el) {
      if (!el.matches(":empty") && el.children.length === 0 && el.textContent.trim() === "") {
        bad.push(el);
      }
    });
    return bad;
  }

  /* ── 紅線稽核：本支 JS 不准自己判斷「空不空就藏起來」── */
  function assertNoJsPresenceHacks(src) {
    var code = String(src || "");
    var hacks = [
      /\.hidden\s*=\s*!/,                   // el.hidden = !text
      /style\.display\s*=\s*["']none/,      // el.style.display = 'none'
      /&&\s*['"]<span/,                     // cond && '<span…'
    ];
    var hit = hacks.filter(function (re) { return re.test(code); });
    if (hit.length) throw new Error("PresenceSlot：偵測到用 JS 判斷空值的寫法 " + hit.join(" "));
    return true;
  }

  window.PresenceSlot = {
    components: ["Tags", "EventCard", "StatusRegion", "Button", "Note", "Meta"],
    Tags: Tags, EventCard: EventCard, StatusRegion: StatusRegion,
    Button: Button, Note: Note, Meta: Meta,
    announce: announce, clear: clear,
    auditWhitespaceSlots: auditWhitespaceSlots,
    assertNoJsPresenceHacks: assertNoJsPresenceHacks
  };
})();
