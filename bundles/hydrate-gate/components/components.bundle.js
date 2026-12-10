/* ══════════════════════════════════════════════════════════════
   Hydrate Gate — 元件（Web Components ＋ 字串輸出兩用）
   拆解自 www.va.gov（VA Design System，Stencil 編譯的 va-* 元件），擷取 2026-11-04。
   風格分類 part-exposed —— 第 2 份（2/2）。

   🔴 本份的識別度：「升級閘門」不是畫一個長得一樣的佔位，而是**整批藏起來、保留位置、升級才放行**
     ① 閘門        —— tokens/gate.css：所有 hg-* 標籤 visibility:hidden，`.hydrated` 才 inherit
                      （原站 <style data-styles> 逐字：va-accordion,…,va-textarea{visibility:hidden}.hydrated{visibility:inherit}）
     ② 文字在屬性裡 —— <hg-button text="Create account">，**沒有 slot**。字畫在 shadow 裡，
                      所以消費端 `a { color }` 這類全域規則碰不到（part-seam 的 G-202 問題在這裡不成立）
     ③ ::part       —— 消費端只能透過 part 改：hg-button::part(button)、hg-link::part(anchor)、
                      hg-text-input::part(form-header|label|input)
   原站對照（線上 CDP 實測，scripts/_hg-live-2026-11-04.mjs）：
     va-button   shadow：<button class="usa-button" part="button">，#005EA2、白字 700、9.6px 20px、4px 圓角、高 38
     va-button[secondary]  白底、box-shadow inset 0 0 0 2px #005EA2、字 #005EA2
     va-link     shadow：<a part="anchor">，#005EA2 底線
     va-link-action[type=secondary]  <a> 粗體藍字底線 ＋ 24px 圓形 va-icon（#005EA2 底白箭頭）
     va-text-input  parts：form-header(h2 22.08px/700 —— 這是首頁用 ::part 改過的值)／label／input(1px #565C65、8px、0 圓角、高 40)
     關 JS（NOJS=1）：上面每一個宿主 0×0 —— 文字在屬性裡，升級前沒有任何東西可畫

   ⚠️ 不可在頂層碰 document／HTMLElement（check-bundles 在無 DOM 沙箱裡執行）——
      類別定義全部包在 define() 裡，由頁面自己呼叫。
   ══════════════════════════════════════════════════════════════ */
(function () {
  "use strict";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function opt(o) { return o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
  function list(a) { return Array.isArray(a) ? a : []; }

  /* 焦點環：原站 #FACE00 2px、offset 2px（按鈕 4px）—— 寫在 shadow 裡，因為 :focus 的是 shadow 內的元素 */
  var FOCUS = "outline:var(--hg-focus-width,2px) solid var(--hg-focus,#face00);outline-offset:var(--hg-focus-offset,2px)";

  /* ── shadow 內的樣式（每個元件一份，所有實例共用同一張 adopted 表） ──
     🔴 每個值都是 var(--hg-<元件>-*, var(--hg-系統token, 字面 fallback))：
        variant（secondary／reverse）只在宿主上換 --hg-<元件>-* 的值，shadow 裡沒有 variant 選擇器。 */
  var SHADOW = {
    button:
      ":host{display:inline-block}" +
      ":host([hidden]){display:none}" +
      "[part=button]{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;margin:0;cursor:pointer;" +
        "padding:var(--hg-button-padding,.6em 1.25em);border:0;border-radius:var(--hg-radius-md,4px);" +
        "background-color:var(--hg-button-bg,#005ea2);color:var(--hg-button-ink,#fff);" +
        "box-shadow:var(--hg-button-ring,none);" +
        "font-family:var(--hg-font-sans,'Public Sans',sans-serif);font-size:var(--hg-text-md,1rem);font-weight:700;line-height:1.2;" +
        "text-decoration:none;-webkit-font-smoothing:antialiased}" +
      "[part=button]:hover{background-color:var(--hg-button-bg-hover,#1a4480);color:var(--hg-button-ink-hover,var(--hg-button-ink,#fff));box-shadow:var(--hg-button-ring-hover,none)}" +
      "[part=button]:active{background-color:var(--hg-button-bg-active,#162e51);box-shadow:var(--hg-button-ring-active,none)}" +
      "[part=button]:focus-visible{" + FOCUS + ";outline-offset:var(--hg-button-focus-offset,4px)}" +
      "@media (forced-colors:active){[part=button]{border:2px solid ButtonText}}",
    link:
      ":host{display:inline}" +
      "[part=anchor]{color:var(--hg-link-ink,#005ea2);text-decoration:underline;text-underline-offset:.15em;" +
        "font-weight:var(--hg-link-weight,inherit);border-radius:2px}" +   /* 原站 va-link shadow 沒寫字重、繼承宿主；寫死 400 會讓 h3 裡的連結升級後變細、寬度縮 8px（_hg-claims ⑦）*/
      "[part=anchor]:visited{color:var(--hg-link-visited,#54278f)}" +
      "[part=anchor]:hover{background-color:var(--hg-link-bg-hover,rgba(0,0,0,.05));color:var(--hg-link-ink-hover,var(--hg-link-ink,#005ea2))}" +
      "[part=anchor]:focus-visible{" + FOCUS + "}",
    action:
      ":host{display:inline-flex}" +
      "[part=anchor]{display:flex;align-items:center;gap:var(--hg-space-1,8px);padding:var(--hg-space-1,8px) 0;" +
        "color:var(--hg-action-ink,#005ea2);font-weight:700;line-height:1.6;text-decoration:none;" +
        "transition:color .2s ease-in-out}" +
      "[part=anchor] .text{text-decoration:underline;text-underline-offset:.15em}" +
      "[part=icon]{display:inline-flex;align-items:center;justify-content:center;flex:none;" +
        "inline-size:24px;block-size:24px;border-radius:50%;" +
        "background-color:var(--hg-action-icon-bg,#005ea2);color:var(--hg-action-icon-ink,#fff);transition:background-color .2s ease-in-out}" +
      "[part=icon] svg{inline-size:16px;block-size:16px;fill:currentColor}" +
      "[part=anchor]:hover{color:var(--hg-action-ink-hover,var(--hg-action-ink,#005ea2))}" +
      "[part=anchor]:hover [part=icon]{background-color:var(--hg-action-icon-bg-hover,var(--hg-action-icon-bg,#005ea2))}" +
      "[part=anchor]:focus-visible{" + FOCUS + "}" +
      "@media (prefers-reduced-motion:reduce){[part=anchor],[part=icon]{transition:none}}",
    icon:
      ":host{display:inline-flex;align-items:center;justify-content:center;flex:none;" +
        "inline-size:var(--hg-icon-size,40px);block-size:var(--hg-icon-size,40px);border-radius:50%;" +
        "background-color:var(--hg-icon-bg,#162e51);color:var(--hg-icon-ink,#fff)}" +
      "svg{inline-size:60%;block-size:60%;fill:currentColor}",
    input:
      ":host{display:block}" +
      "[part=form-header]{margin:0 0 var(--hg-space-2,16px);font-family:var(--hg-font-sans,'Public Sans',sans-serif);" +
        "font-size:var(--hg-heading-form,1.06rem);font-weight:700;line-height:1.2;color:var(--hg-ink,#1b1b1b)}" +
      "[part=label]{display:block;margin-block-end:var(--hg-space-1,8px);font-size:var(--hg-text-md,1rem);line-height:1.4;color:var(--hg-ink,#1b1b1b)}" +
      "[part=label] .req{color:var(--hg-error,#b50909)}" +
      "[part=input]{display:block;box-sizing:border-box;inline-size:100%;max-inline-size:var(--hg-input-max,30rem);block-size:2.5rem;" +
        "margin:0;padding:var(--hg-space-1,8px);border:1px solid var(--hg-input-border,#565c65);border-radius:0;" +
        "background:var(--hg-surface,#fff);color:var(--hg-ink,#1b1b1b);font:inherit;font-size:var(--hg-text-md,1rem);line-height:1.4}" +
      "[part=input]:focus-visible{" + FOCUS + ";outline-offset:0}"
  };

  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 4l-1.41 1.41L16.17 11H4v2h12.17l-5.58 5.59L12 20l8-8z"/></svg>';
  /* 福利入口圖示：原站每個 hub 一個 USWDS icon（SVG sprite）；本份不搬 sprite，改用 6 個自繪的簡單幾何形（tone 屬性選） */
  function svg(d) { return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="' + d + '"/></svg>'; }
  var GLYPHS = {
    health: svg("M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"),
    disability: svg("M12 2l8 3v6c0 5-3.5 9.5-8 11-4.5-1.5-8-6-8-11V5z"),
    education: svg("M4 5h7v14H4zM13 5h7v14h-7z"),
    careers: svg("M20 6h-4V4c0-1.1-.9-2-2-2h-4c-1.1 0-2 .9-2 2v2H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2zM10 4h4v2h-4V4z"),
    pension: svg("M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm-1 5h2v2h2v2h-4v1h3a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v2h-2v-2H9v-2h4v-1h-3a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1z"),
    housing: svg("M12 3L2 12h3v8h5v-6h4v6h5v-8h3z")
  };

  /* ── 字串輸出（給不跑 JS 的地方也能產出正確的宿主標記） ──
     🔴 輸出的是「宿主＋屬性」，不是展開後的 HTML —— 跟原站一樣，文字在屬性裡 */
  function Button(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return "<hg-button" + (c.variant === "secondary" ? " secondary" : "") + ' text="' + esc(c.text || "Continue") + '"></hg-button>';
  }
  function Link(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return '<hg-link href="' + esc(c.href || "#") + '" text="' + esc(c.text || "Learn more") + '"' + (c.reverse ? " reverse" : "") + "></hg-link>";
  }
  function LinkAction(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var t = c.type === "reverse" ? "reverse" : "secondary";
    return '<hg-link-action type="' + t + '" href="' + esc(c.href || "#") + '" text="' + esc(c.text || "Get started") + '"></hg-link-action>';
  }
  function Card(o) {
    var c = opt(o);
    return '<article class="hg-hub">' +
      '<h3 class="hg-hub__title"><hg-icon tone="' + esc(c.tone || "health") + '"></hg-icon>' + Link({ text: c.title || "Health care", href: c.href }) + "</h3>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") + "</article>";
  }
  function Input(o) {
    var c = opt(o);
    return '<hg-text-input label="' + esc(c.label || "Email address") + '"' +
      (c.heading ? ' form-heading="' + esc(c.heading) + '"' : "") + (c.required ? " required" : "") + "></hg-text-input>";
  }
  function ActionList(o) {
    return "<ul class=\"hg-actions\">" + list(opt(o).items).map(function (it) { return "<li>" + LinkAction(it) + "</li>"; }).join("") + "</ul>";
  }

  /* ── 註冊（頁面呼叫 HydrateGate.define()；重複呼叫無害） ── */
  function define() {
    if (typeof window === "undefined" || !window.customElements || !window.HTMLElement) return false;
    var CE = window.customElements;
    var SHEETS = {};
    function sheetFor(key) {
      /* 原站 57 個 host 中 56 個用 adoptedStyleSheets —— 同一元件的實例共用同一張表 */
      if (SHEETS[key]) return SHEETS[key];
      try { var s = new CSSStyleSheet(); s.replaceSync(SHADOW[key]); SHEETS[key] = { sheet: s }; }
      catch (e) { SHEETS[key] = { text: SHADOW[key] }; }
      return SHEETS[key];
    }
    function root(el, key) {
      var r = el.shadowRoot || el.attachShadow({ mode: "open", delegatesFocus: key !== "icon" });
      var s = sheetFor(key);
      if (s.sheet) r.adoptedStyleSheets = [s.sheet];
      return { r: r, style: s.text ? "<style>" + s.text + "</style>" : "" };
    }
    /* 🔴 Stencil 的放行訊號：畫完 shadow 之後才在宿主加 .hydrated（不是 :defined）——
          :defined 在 define() 那一刻就成立，那時 shadow 還是空的；.hydrated 才代表「畫好了」 */
    function hydrate(el) { el.classList.add("hydrated"); }

    function make(key, render, attrs) {
      return class extends window.HTMLElement {
        static get observedAttributes() { return attrs; }
        connectedCallback() { this._render(); hydrate(this); }
        attributeChangedCallback() { if (this.shadowRoot) this._render(); }
        _render() { var x = root(this, key); x.r.innerHTML = x.style + render(this); }
      };
    }
    var A = function (el, n, d) { return esc(el.getAttribute(n) == null ? d : el.getAttribute(n)); };

    if (!CE.get("hg-button")) CE.define("hg-button", make("button", function (el) {
      return '<button type="' + A(el, "type", "button") + '" part="button">' + A(el, "text", "") + "</button>";
    }, ["text", "secondary"]));
    if (!CE.get("hg-link")) CE.define("hg-link", make("link", function (el) {
      return '<a part="anchor" href="' + A(el, "href", "#") + '">' + A(el, "text", "") + "</a>";
    }, ["text", "href", "reverse"]));
    if (!CE.get("hg-link-action")) CE.define("hg-link-action", make("action", function (el) {
      return '<a part="anchor" href="' + A(el, "href", "#") + '"><span part="icon">' + ARROW + '</span><span class="text">' + A(el, "text", "") + "</span></a>";
    }, ["text", "href", "type"]));
    if (!CE.get("hg-icon")) CE.define("hg-icon", make("icon", function (el) { return GLYPHS[el.getAttribute("tone")] || GLYPHS.health; }, ["tone"]));
    if (!CE.get("hg-text-input")) CE.define("hg-text-input", make("input", function (el) {
      var h = el.getAttribute("form-heading");
      var req = el.hasAttribute("required");
      return (h ? '<h2 part="form-header">' + esc(h) + "</h2>" : "") +
        '<label part="label" for="i">' + A(el, "label", "") + (req ? ' <span class="req">(*Required)</span>' : "") + "</label>" +
        '<input part="input" id="i" type="' + A(el, "type", "text") + '"' + (req ? " required" : "") + ">";
    }, ["label", "form-heading", "required", "type"]));
    return true;
  }

  var api = {
    components: ["Button", "Link", "LinkAction", "Card", "Input", "ActionList"],
    Button: Button, Link: Link, LinkAction: LinkAction, Card: Card, Input: Input, ActionList: ActionList,
    define: define, SHADOW: SHADOW
  };
  if (typeof window !== "undefined") window.HydrateGate = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
