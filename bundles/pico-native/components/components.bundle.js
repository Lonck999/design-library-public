/* ══════════════════════════════════════════════════════════════
   Pico Native — 元件行為
   拆解自 picocss.com（Pico CSS v2，MIT），擷取 2026-10-14。
   風格分類 form-stateful —— 第 2 份（2/2）

   🔴 這份 bundle 的機制**幾乎全部在 CSS 裡**，所以這支 JS 很小。
      它只做三件 CSS 做不到的事：

      ① `setValidity()` —— 設屬性，**只設屬性**
      ② 🔴 稽核「用 class 表達狀態」與「自刻原生零件」兩種違規
      ③ 產生示範用的 HTML 片段（check-bundles 要求的元件 API）

   ══════════════════════════════════════════════════════════════
   🔴 最重要的紅線：任何函式都不得用 class 表達驗證狀態
   ══════════════════════════════════════════════════════════════

   如果這支 JS 開始寫
     el.classList.add('is-invalid')
   這份 bundle 的主張就自相矛盾了 ——
   整份在講「狀態寫在屬性上，因為 class 不進無障礙樹」，
   而加 class 就是把它搶回來。

   而且那是**靜默壞掉**的典型：
     · 畫面上紅框照樣出現（只要 CSS 有對應的 .is-invalid 規則）
     · 但螢幕閱讀器完全不會播報「這個欄位無效」
     ⇒ 用眼睛測永遠測不出來，而且開發機上看起來完全正常

   同理第二條紅線：**不得對 checkbox / radio / range 設
   `appearance: none`**。那會丟掉瀏覽器畫的零件，
   `accent-color` 跟著失效，鍵盤與觸控行為要自己重寫。

   `assertNoClassStateHacks()` 實際掃描並 **throw 不是 warn** ——
   警告會被忽略，而這兩個錯誤在開發機上都看不出來。
   ══════════════════════════════════════════════════════════════ */

(function () {
  "use strict";

  var NS = "pn";

  /* ════════════════════════════════════════════════════════════
     ① 設驗證狀態 —— 只設屬性
     ════════════════════════════════════════════════════════════

     🔴 三態不是兩態，所以 valid 參數收三種值：
          true   → aria-invalid="true"    驗過了，沒通過
          false  → aria-invalid="false"   驗過了，通過
          null   → 移除屬性               還沒驗過（回到中性）

     ⚠ 不可用 `valid ? 'false' : 'true'` 之類的兩態寫法 ——
       那樣就沒有「還沒驗過」這個態，而重設表單時需要它。 */
  function setValidity(el, invalid, message) {
    if (!el || !el.setAttribute) return null;

    if (invalid === null || invalid === undefined) {
      el.removeAttribute("aria-invalid");
    } else {
      el.setAttribute("aria-invalid", invalid ? "true" : "false");
    }

    /* 訊息掛在 aria-describedby 指到的那個節點上。
       🔴 不自己造節點 —— 作者已經寫好 <small id="..."> 的話，
          多造一個會讓螢幕閱讀器讀到兩份。 */
    if (typeof message === "string" && el.getAttribute) {
      var id = el.getAttribute("aria-describedby");
      var doc = el.ownerDocument;
      if (id && doc) {
        var target = doc.getElementById(id);
        if (target) target.textContent = message;
      }
    }

    return {
      ariaInvalid: el.getAttribute ? el.getAttribute("aria-invalid") : null,
      /* 🔴 回報 className 是刻意的：呼叫端可以斷言「它沒變」。
         這是本 bundle 主張的直接證據。 */
      className: el.className,
    };
  }

  /* 讀出一個欄位現在是哪一態（唯讀，不改任何東西） */
  function readValidity(el) {
    if (!el || !el.getAttribute) return null;
    var raw = el.getAttribute("aria-invalid");
    return {
      /* "unverified" / "valid" / "invalid" —— 三態 */
      state: raw === null ? "unverified" : (raw === "true" ? "invalid" : "valid"),
      ariaInvalid: raw,
      className: el.className,
    };
  }

  /* ════════════════════════════════════════════════════════════
     ② 稽核：兩種會讓這份 bundle 自相矛盾的寫法
     ════════════════════════════════════════════════════════════ */

  var CLASS_STATE_PATTERNS = [
    "is-invalid", "is-valid", "has-error", "has-success",
    "error", "invalid", "valid", "is-error",
  ];

  /* 🔴 掃描「用 class 表達驗證狀態」。
     判準是「這個 class 名字看起來在講驗證狀態」，
     而不是「有沒有 aria-invalid」—— 因為兩者可能同時存在，
     而同時存在就是最糟的情況（兩個真相來源會不一致）。 */
  function auditClassState(root) {
    var out = { violations: [], scanned: 0 };
    if (!root || !root.querySelectorAll) return out;

    var fields = root.querySelectorAll("input, select, textarea");
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      out.scanned++;
      var cls = String(el.className || "").toLowerCase();
      if (!cls) continue;
      var parts = cls.split(/\s+/);
      for (var j = 0; j < parts.length; j++) {
        if (CLASS_STATE_PATTERNS.indexOf(parts[j]) !== -1) {
          out.violations.push({
            kind: "class-state",
            cls: parts[j],
            why: "驗證狀態寫在 class 上 —— class 不進無障礙樹，"
               + "螢幕閱讀器讀不到。改用 aria-invalid 屬性。",
          });
        }
      }
    }
    return out;
  }

  /* 🔴 掃描「自刻原生零件」。
     checkbox / radio / range 上出現 appearance: none
     ⇒ accent-color 失效，瀏覽器畫的零件被丟掉。 */
  function auditNativeWidgets(root) {
    var out = { violations: [], scanned: 0 };
    if (!root || !root.querySelectorAll) return out;
    var doc = root.ownerDocument || root;
    var win = doc.defaultView || (typeof window !== "undefined" ? window : null);
    if (!win || !win.getComputedStyle) return out;

    var els = root.querySelectorAll(
      'input[type="checkbox"], input[type="radio"], input[type="range"]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      out.scanned++;
      var cs = win.getComputedStyle(el);
      var ap = cs.appearance || cs.getPropertyValue("-webkit-appearance");
      if (String(ap) === "none") {
        out.violations.push({
          kind: "self-drawn-widget",
          type: el.type,
          why: "appearance: none 丟掉了瀏覽器畫的零件 ⇒ accent-color 失效，"
             + "鍵盤操作、觸控手勢、forced-colors 都要自己重寫。",
        });
      }
    }
    return out;
  }

  /* 🔴 throw 不是 warn —— 這兩個錯誤在開發機上都看不出來，
     而 warn 會被忽略。 */
  function assertNoClassStateHacks(root) {
    var a = auditClassState(root);
    var b = auditNativeWidgets(root);
    var all = a.violations.concat(b.violations);
    if (all.length) {
      var lines = all.map(function (v) {
        return "  · [" + v.kind + "] " + (v.cls || v.type) + " —— " + v.why;
      });
      throw new Error(
        "pico-native 紅線違規 " + all.length + " 筆：\n" + lines.join("\n"));
    }
    return { ok: true, scannedFields: a.scanned, scannedWidgets: b.scanned };
  }

  /* ════════════════════════════════════════════════════════════
     ③ 示範用的 HTML 片段
     ════════════════════════════════════════════════════════════
     ⚠ 參數型別：多數吃 options 物件，少數吃字串。
       取值一律給預設，避免輸出 undefined / NaN / [object Object]。 */

  function opt(o, key, fallback) {
    if (o === null || o === undefined) return fallback;
    if (typeof o === "string" || typeof o === "number") {
      /* 單一字串/數字 → 當成主要文字 */
      return key === "text" || key === "label" ? String(o) : fallback;
    }
    if (Array.isArray(o)) return fallback;
    var v = o[key];
    if (v === null || v === undefined || v !== v) return fallback;  // v!==v 擋 NaN
    return typeof v === "object" ? fallback : v;
  }

  function esc(s) {
    return String(s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  /* 🔴 Field 的 state 參數對應三態，預設是 "unverified"
     —— 不給狀態時**不輸出 aria-invalid 屬性**，而不是輸出 "false"。 */
  function Field(o) {
    var label = esc(opt(o, "label", "欄位"));
    var type = esc(opt(o, "type", "text"));
    var name = esc(opt(o, "name", "field"));
    var value = esc(opt(o, "value", ""));
    var help = opt(o, "help", "");
    var state = String(opt(o, "state", "unverified"));
    var required = opt(o, "required", false) ? " required" : "";

    var aria = "";
    if (state === "invalid") aria = ' aria-invalid="true"';
    else if (state === "valid") aria = ' aria-invalid="false"';

    var helpId = name + "-help";
    var describedBy = help ? ' aria-describedby="' + helpId + '"' : "";
    var helpHtml = help
      ? '\n  <small class="pn-help" id="' + helpId + '">' + esc(help) + "</small>"
      : "";

    return '<label class="pn-label">\n'
      + "  <span>" + label + "</span>\n"
      + '  <input class="pn-field" type="' + type + '" name="' + name + '"'
      + ' value="' + value + '"' + required + aria + describedBy + ">"
      + helpHtml + "\n</label>";
  }

  function Button(o) {
    var text = esc(opt(o, "text", "按鈕"));
    var variant = String(opt(o, "variant", ""));
    var type = esc(opt(o, "type", "button"));
    var cls = "pn-btn" + (variant ? " " + esc(variant) : "");
    var current = opt(o, "current", false) ? ' aria-current="page"' : "";
    var disabled = opt(o, "disabled", false) ? " disabled" : "";
    return '<button class="' + cls + '" type="' + type + '"'
      + current + disabled + ">" + text + "</button>";
  }

  /* 🔴 輸入框 + 按鈕黏成一體 —— 焦點環由容器畫（見 tokens/state.css 軸④） */
  function Group(o) {
    var placeholder = esc(opt(o, "placeholder", "搜尋…"));
    var buttonText = esc(opt(o, "buttonText", "搜尋"));
    var label = esc(opt(o, "label", buttonText));
    var state = String(opt(o, "state", "unverified"));
    var aria = state === "invalid" ? ' aria-invalid="true"'
             : state === "valid" ? ' aria-invalid="false"' : "";
    return '<div class="pn-group">\n'
      + '  <input class="pn-field" type="search" placeholder="' + placeholder + '"'
      + ' aria-label="' + label + '"' + aria + ">\n"
      + '  <button class="pn-btn" type="button">' + buttonText + "</button>\n"
      + "</div>";
  }

  function Check(o) {
    var label = esc(opt(o, "label", "選項"));
    var type = String(opt(o, "type", "checkbox"));
    if (type !== "checkbox" && type !== "radio") type = "checkbox";
    var name = esc(opt(o, "name", type === "radio" ? "radio-group" : "check"));
    var checked = opt(o, "checked", false) ? " checked" : "";
    var disabled = opt(o, "disabled", false) ? " disabled" : "";
    return '<label class="pn-check">'
      + '<input type="' + type + '" name="' + name + '"' + checked + disabled + "> "
      + label + "</label>";
  }

  /* 🔴 不定態：不給 value 就**不輸出 value 屬性**。
     輸出 value="0" 是另一件事（「還沒開始」），兩者不可混。 */
  function Progress(o) {
    var hasValue = o !== null && o !== undefined
      && typeof o === "object" && !Array.isArray(o)
      && o.value !== null && o.value !== undefined && o.value === o.value;
    if (!hasValue) return '<progress class="pn-progress"></progress>';
    var max = opt(o, "max", 100);
    return '<progress class="pn-progress" value="' + esc(o.value)
      + '" max="' + esc(max) + '"></progress>';
  }

  function Card(o) {
    var title = esc(opt(o, "title", "標題"));
    var body = opt(o, "body", "");
    var busy = opt(o, "busy", false) ? ' aria-busy="true"' : "";
    var inner = typeof body === "string" && body
      ? "\n  <p>" + esc(body) + "</p>" : "";
    return '<article class="pn-card"' + busy + ">\n  <h3>" + title + "</h3>"
      + inner + "\n</article>";
  }

  function Details(o) {
    var summary = esc(opt(o, "summary", "展開"));
    var body = opt(o, "body", "");
    var open = opt(o, "open", false) ? " open" : "";
    var inner = typeof body === "string" && body
      ? "\n  <p>" + esc(body) + "</p>" : "";
    return '<details class="pn-details"' + open + ">\n  <summary>"
      + summary + "</summary>" + inner + "\n</details>";
  }

  function Prose(html) {
    var s = (typeof html === "string" && html) ? html : "<p>內文</p>";
    return '<div class="pn-prose">' + s + "</div>";
  }

  function Tag(text) {
    var s = (typeof text === "string" || typeof text === "number")
      ? String(text) : esc(opt(text, "text", "標籤"));
    return '<span class="pn-tag">' + esc(s) + "</span>";
  }

  function Grid(items) {
    var list = Array.isArray(items) ? items : [];
    if (!list.length) list = ['<div class="pn-card">a</div>'];
    var inner = list.map(function (x) {
      return "  " + (typeof x === "string" ? x : esc(String(opt(x, "text", ""))));
    }).join("\n");
    return '<div class="pn-grid">\n' + inner + "\n</div>";
  }

  var API = {
    name: "PicoNative",
    namespace: NS,
    components: [
      "Field", "Button", "Group", "Check", "Progress",
      "Card", "Details", "Prose", "Tag", "Grid",
    ],

    Field: Field,
    Button: Button,
    Group: Group,
    Check: Check,
    Progress: Progress,
    Card: Card,
    Details: Details,
    Prose: Prose,
    Tag: Tag,
    Grid: Grid,

    /* 行為（不產生 HTML） */
    setValidity: setValidity,
    readValidity: readValidity,
    auditClassState: auditClassState,
    auditNativeWidgets: auditNativeWidgets,
    assertNoClassStateHacks: assertNoClassStateHacks,
  };

  if (typeof window !== "undefined") window.PicoNative = API;
  if (typeof module !== "undefined" && module.exports) module.exports = API;
})();
