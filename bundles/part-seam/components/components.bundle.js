/* ══════════════════════════════════════════════════════════════
   Part Seam — 元件（Web Components ＋ 字串輸出兩用）
   拆解自 www.redhat.com，擷取 2026-11-03。part-exposed 第 1 份。

   🔴 本份的識別度：元件的「樣式公開介面」只有三條縫，其餘一律封住
     ① part 屬性        —— 消費端用 ::part(container) 改外框；沒開 part 的內部改不到
     ② --ps-<元件>-* 自訂屬性 —— 參數從宿主灌進 shadow（自訂屬性會繼承穿過邊界）
     ③ :not(:defined)   —— 升級前由 light DOM 樣式先畫出同尺寸的樣子（tokens/predefined.css）
   原站對照（線上 CDP 實測，scripts/_wc-parts-2026-11-03.mjs）：
     rh-cta  shadow 內 <span part="container"> 才是那顆紅色藥丸（#EE0000、16px 32px、64px 圓角）
     rh-card part = container／header／image／body／footer
     rh-tab  part = button／icon／text，作用中那條紅線是 [part=button]::after（3px #EE0000）
     rh-tag  part = icon；外框在 shadow 內 #container（**沒開 part** ⇒ 消費端改不到外框）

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

  /* ── shadow 內的樣式（每個元件一份；只讀 --ps-* 與自己的 --ps-<元件>-*） ──
     🔴 每個值都是 var(--公開參數, var(--系統 token, 字面 fallback))：
        字面 fallback 讓元件在沒載 tokens 的頁面也能畫（G-184 同理）。 */
  var SHADOW = {
    cta:
      ":host{display:inline-flex;vertical-align:middle;border-radius:var(--ps-cta-radius,var(--ps-radius-pill,64px))}" +
      ":host([hidden]){display:none}" +
      "[part=container]{display:inline-flex;align-items:center;gap:var(--ps-space-md,8px);box-sizing:border-box;" +
        "padding:var(--ps-cta-padding,var(--ps-space-lg,16px) var(--ps-space-2xl,32px));" +
        "border:var(--ps-border-sm,1px) solid var(--ps-cta-border,transparent);" +
        "border-radius:var(--ps-cta-radius,var(--ps-radius-pill,64px));" +
        "background-color:var(--ps-cta-bg,transparent);color:var(--ps-cta-ink,var(--ps-link,#0066cc));" +
        "font-family:var(--ps-font-display,'Red Hat Display',Helvetica,Arial,sans-serif);" +
        "font-size:var(--ps-text-md,1rem);font-weight:700;line-height:1.5;" +
        "transition:background-color .2s ease,color .2s ease,border-color .2s ease}" +
      ":host(:hover) [part=container]{background-color:var(--ps-cta-bg-hover,var(--ps-cta-bg,transparent));" +
        "border-color:var(--ps-cta-border-hover,var(--ps-cta-border,transparent));color:var(--ps-cta-ink-hover,var(--ps-cta-ink,currentColor))}" +
      ":host(:focus-within) [part=container]{outline:var(--ps-border-md,2px) solid var(--ps-focus,#0066cc);outline-offset:2px}" +
      "::slotted(a),::slotted(button){all:unset;cursor:pointer}" +
      ".arrow{display:var(--ps-cta-arrow,none);transition:translate .2s ease}" +
      ":host(:hover) .arrow{translate:4px 0}" +
      "@media (prefers-reduced-motion:reduce){[part=container],.arrow{transition:none}}",
    card:
      ":host{display:block;contain:content}" +
      "[part=container]{display:grid;grid-template-rows:auto 1fr auto;gap:var(--ps-space-lg,16px);height:100%;box-sizing:border-box;" +
        "padding:var(--ps-card-padding,var(--ps-space-xl,24px));" +
        "background-color:var(--ps-card-bg,var(--ps-surface,#fff));color:var(--ps-text,#151515);" +
        "border:var(--ps-border-sm,1px) solid var(--ps-card-border,var(--ps-border-subtle,#c7c7c7));" +
        "border-radius:var(--ps-card-radius,var(--ps-radius-lg,16px))}" +
      "[part=header]{font-family:var(--ps-font-display,'Red Hat Display',sans-serif);font-size:var(--ps-heading-sm,1.25rem);font-weight:500;line-height:1.5}" +
      "[part=body]{font-family:var(--ps-font-text,'Red Hat Text',sans-serif);font-size:var(--ps-text-md,1rem);line-height:1.5;color:var(--ps-text-secondary,#4d4d4d)}" +
      "[part=footer]:empty{display:none}",
    tag:
      ":host{display:inline-flex}" +
      /* 🔴 刻意不開 part（原站 rh-tag 的外框 #container 也沒開）—— 外框只能用參數改 */
      "#container{display:inline-flex;align-items:center;gap:var(--ps-space-xs,4px);" +
        "padding:var(--ps-space-xs,4px) var(--ps-space-md,8px);border-radius:var(--ps-radius-pill,64px);" +
        "font-family:var(--ps-font-text,'Red Hat Text',sans-serif);font-size:var(--ps-text-sm,.875rem);line-height:1.5;" +
        "color:var(--ps-tag-ink,#3d2785);background-color:var(--ps-tag-bg,transparent);" +
        "border:var(--ps-border-sm,1px) solid var(--ps-tag-border,currentColor)}" +
      ":host([variant=filled]) #container{background-color:var(--ps-tag-bg,var(--ps-surface-raised,#f2f2f2));border-color:transparent;color:var(--ps-text,#151515)}" +
      "[part=icon]:empty,slot[name=icon]:not(:has(*)){display:contents}",
    tab:
      ":host{display:block}" +
      "[part=button]{position:relative;display:flex;align-items:center;gap:var(--ps-space-md,8px);box-sizing:border-box;" +
        "padding:var(--ps-space-md,8px) var(--ps-space-lg,16px);cursor:pointer;" +
        "font-family:var(--ps-font-text,'Red Hat Text',sans-serif);font-size:var(--ps-text-md,1rem);color:var(--ps-text-secondary,#4d4d4d)}" +
      /* 原站 rh-tab：[part=button]::after 是 3px 寬、整高的紅線，貼 inline-start */
      "[part=button]::after{content:'';position:absolute;inset-block:0;inset-inline-start:0;inline-size:var(--ps-tab-indicator,3px);" +
        "background-color:var(--ps-border-subtle,#c7c7c7)}" +
      ":host([active]) [part=button]{color:var(--ps-text,#151515)}" +
      ":host([active]) [part=button]::after{background-color:var(--ps-tab-active,var(--ps-brand,#ee0000))}" +
      ":host(:hover) [part=button]{color:var(--ps-text,#151515)}" +
      ":host(:focus-visible){outline:none}" +
      ":host(:focus-visible) [part=button]{outline:var(--ps-border-md,2px) solid var(--ps-focus,#0066cc);outline-offset:-2px}"
  };

  var TEMPLATES = {
    cta: '<span part="container"><slot></slot><span class="arrow" aria-hidden="true">→</span></span>',
    card: '<div part="container"><div part="header"><slot name="header"></slot></div><div part="body"><slot></slot></div><div part="footer"><slot name="footer"></slot></div></div>',
    tag: '<span id="container"><span part="icon"><slot name="icon"></slot></span><slot></slot></span>',
    tab: '<div part="button"><span part="text"><slot></slot></span></div>'
  };

  /* ── 字串輸出（給不跑 JS 的地方也能產出正確的 light DOM） ── */
  function Cta(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    var v = c.variant ? ' variant="' + esc(c.variant) + '"' : "";
    return "<ps-cta" + v + '><a href="' + esc(c.href || "#") + '">' + esc(c.text || "Learn more") + "</a></ps-cta>";
  }
  function Button(o) { var c = typeof o === "string" ? { text: o } : opt(o); c.variant = c.variant || "primary"; return Cta(c); }
  function Card(o) {
    var c = opt(o);
    return '<ps-card><h3 slot="header">' + esc(c.title || "") + "</h3>" +
      (c.text ? "<p>" + esc(c.text) + "</p>" : "") +
      (c.action ? '<span slot="footer">' + Cta({ text: opt(c.action).text, href: opt(c.action).href }) + "</span>" : "") +
      "</ps-card>";
  }
  function Tag(o) {
    var c = typeof o === "string" ? { text: o } : opt(o);
    return "<ps-tag" + (c.variant ? ' variant="' + esc(c.variant) + '"' : "") + ">" + esc(c.text || "Tag") + "</ps-tag>";
  }
  function Tabs(o) {
    var c = opt(o);
    var items = list(c.items).length ? list(c.items) : [{ label: "Overview", content: "" }];
    var html = '<ps-tabs aria-label="' + esc(c.label || "Topics") + '">';
    items.forEach(function (it, i) {
      var x = typeof it === "string" ? { label: it } : opt(it);
      html += "<ps-tab" + (i === 0 ? " active" : "") + ">" + esc(x.label || "") + "</ps-tab>";
    });
    items.forEach(function (it, i) {
      var x = typeof it === "string" ? { label: it } : opt(it);
      html += "<ps-tab-panel" + (i === 0 ? "" : " hidden") + ">" + esc(x.content || "") + "</ps-tab-panel>";
    });
    return html + "</ps-tabs>";
  }

  /* ── 註冊（頁面呼叫 PartSeam.define()；重複呼叫無害） ── */
  function define() {
    if (typeof window === "undefined" || !window.customElements || !window.HTMLElement) return false;
    var CE = window.customElements;

    var SHEETS = {};
    function sheetFor(key) {
      /* adoptedStyleSheets：同一份樣式表被所有實例共用（原站 105/240 個 host 用這個）
         🔴 2026-11-03 _ps-claims ④ 抓到：第一版每個實例 new 一張，註解說共用但實際沒有 ⇒ 快取 */
      if (SHEETS[key]) return SHEETS[key];
      try { var s = new CSSStyleSheet(); s.replaceSync(SHADOW[key]); SHEETS[key] = { sheet: s }; }
      catch (e) { SHEETS[key] = { text: SHADOW[key] }; }
      return SHEETS[key];
    }
    function attach(el, key) {
      if (el.shadowRoot) return el.shadowRoot;   /* 宣告式 shadow DOM 已經在了就不重建 */
      var root = el.attachShadow({ mode: "open", delegatesFocus: key === "cta" });
      var s = sheetFor(key);
      if (s.sheet) root.adoptedStyleSheets = [s.sheet];
      root.innerHTML = (s.text ? "<style>" + s.text + "</style>" : "") + TEMPLATES[key];
      return root;
    }
    function make(key) {
      return class extends window.HTMLElement {
        connectedCallback() { attach(this, key); }
      };
    }
    if (!CE.get("ps-cta")) CE.define("ps-cta", make("cta"));
    if (!CE.get("ps-card")) CE.define("ps-card", make("card"));
    if (!CE.get("ps-tag")) CE.define("ps-tag", make("tag"));
    if (!CE.get("ps-tab")) {
      CE.define("ps-tab", class extends window.HTMLElement {
        connectedCallback() {
          attach(this, "tab");
          this.setAttribute("role", "tab");
          this.setAttribute("aria-selected", this.hasAttribute("active") ? "true" : "false");
          this.tabIndex = this.hasAttribute("active") ? 0 : -1;
        }
      });
    }
    if (!CE.get("ps-tab-panel")) {
      CE.define("ps-tab-panel", class extends window.HTMLElement {
        connectedCallback() { this.setAttribute("role", "tabpanel"); }
      });
    }
    if (!CE.get("ps-tabs")) {
      CE.define("ps-tabs", class extends window.HTMLElement {
        connectedCallback() {
          var self = this;
          if (!this.shadowRoot) {
            var r = this.attachShadow({ mode: "open" });
            r.innerHTML = "<style>:host{display:grid;grid-template-columns:minmax(10rem,max-content) 1fr;gap:var(--ps-space-2xl,32px)}" +
              "[part=tabs]{display:flex;flex-direction:column}" +
              "@container (max-width:40rem){:host{grid-template-columns:1fr}[part=tabs]{flex-direction:row;overflow-x:auto}}" +
              "</style><div part=\"tabs\" role=\"tablist\" aria-orientation=\"vertical\"><slot name=\"tab\"></slot></div><div part=\"panels\"><slot></slot></div>";
          }
          Array.prototype.forEach.call(this.querySelectorAll(":scope > ps-tab"), function (t) { t.slot = "tab"; });
          this.addEventListener("click", function (e) {
            var t = e.target.closest && e.target.closest("ps-tab");
            if (t && t.parentElement === self) self.select(t);
          });
          this.addEventListener("keydown", function (e) {
            if (["ArrowDown", "ArrowUp", "ArrowRight", "ArrowLeft"].indexOf(e.key) < 0) return;
            var tabs = Array.prototype.slice.call(self.querySelectorAll(":scope > ps-tab"));
            var i = tabs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault();
            var n = tabs[(i + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length];
            self.select(n); n.focus();
          });
        }
        select(tab) {
          var tabs = Array.prototype.slice.call(this.querySelectorAll(":scope > ps-tab"));
          var panels = Array.prototype.slice.call(this.querySelectorAll(":scope > ps-tab-panel"));
          tabs.forEach(function (t, i) {
            var on = t === tab;
            t.toggleAttribute("active", on);
            t.setAttribute("aria-selected", on ? "true" : "false");
            t.tabIndex = on ? 0 : -1;
            if (panels[i]) panels[i].hidden = !on;
          });
        }
      });
    }
    return true;
  }

  var api = {
    components: ["Button", "Cta", "Card", "Tag", "Tabs"],
    Button: Button, Cta: Cta, Card: Card, Tag: Tag, Tabs: Tabs,
    define: define, SHADOW: SHADOW, TEMPLATES: TEMPLATES
  };
  if (typeof window !== "undefined") window.PartSeam = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})();
