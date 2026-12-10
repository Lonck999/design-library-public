/**
 * Emerald Terminal Design System — Components Bundle
 *
 * 帶綠味的近黑介面：雙色分行標題、1px 漸層外框卡片、翡翠綠 CTA。
 * 零相依，純 vanilla JS。掛在全域 window.EmeraldTerminal
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <link rel="stylesheet" href="components/components.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = EmeraldTerminal.Button({ label: 'Start', variant: 'primary' });
 *
 * 元件：Headline, Card, Panel, Button, Tag, Tabs, Input, Textarea, Field,
 *       CodeBlock, Topbar, Footer, Skeleton, ThemeToggle
 */
(function (global) {
  'use strict';

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function cls() { return Array.prototype.filter.call(arguments, Boolean).join(' '); }
  function attrs(o) {
    if (!o) return '';
    return Object.keys(o)
      .filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return ' ' + k + '="' + esc(o[k]) + '"'; }).join('');
  }
  var uid = REDACTED;
  function nextId(p) { return (p || 'et') + '-' + (++uid); }

  /* ---------- Headline ----------
     雙色分行標題。lead = 前提（暗），main = 結論（亮）。
     variant:'brand' 讓第二行用品牌綠。

     ⚠ 只有 lead 存在時才輸出 span，否則就是普通標題。
        單行標題不要硬拆成兩行。 */
  function Headline(o) {
    o = o || {};
    var level = o.level || 2;
    var tag = 'h' + (level >= 1 && level <= 4 ? level : 2);
    var brand = o.variant === 'brand';
    var inner = '';
    if (o.lead) inner += '<span class="lead">' + esc(o.lead) + '</span>';
    inner += brand
      ? '<span class="accent">' + esc(o.main) + '</span>'
      : esc(o.main);
    return '<' + tag + ' class="' +
      cls('ds-headline', brand && 'ds-headline--brand', o.className) + '"' +
      attrs(o.attrs) + '>' + inner + '</' + tag + '>';
  }

  /* ---------- Card ---------- */
  function Card(o) {
    o = o || {};
    var tag = o.href ? 'a' : 'article';
    var meta = '';
    if (o.tag)  meta += Tag({ label: o.tag, variant: o.tagVariant });
    if (o.meta) meta += '<span>' + esc(o.meta) + '</span>';
    var interactive = (o.interactive !== false) ? 'et-card--interactive' : '';
    return '<' + tag + ' class="' + cls('et-card', interactive, o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : '') + attrs(o.attrs) + '>' +
      (o.title ? '<h3 class="et-card__title">' + esc(o.title) + '</h3>' : '') +
      (meta ? '<div class="et-card__meta">' + meta + '</div>' : '') +
      (o.body ? '<p class="et-card__body">' + esc(o.body) + '</p>' : '') +
      (o.raw ? o.raw : '') +
      '</' + tag + '>';
  }

  /* ---------- Panel ---------- */
  function Panel(o) {
    o = o || {};
    return '<div class="' + cls('et-panel', o.top && 'et-panel--top', o.className) + '"' +
      attrs(o.attrs) + '>' + (o.raw ? o.content : esc(o.content || '')) + '</div>';
  }

  /* ---------- Button ---------- */
  function Button(o) {
    o = o || {};
    var v = ({ primary: 'et-btn--primary', ghost: 'et-btn--ghost' })[o.variant] || '';
    var tag = o.href ? 'a' : 'button';
    return '<' + tag + ' class="' +
      cls('et-btn', v, o.size === 'sm' && 'et-btn--sm', o.block && 'et-btn--block', o.className) + '"' +
      (o.href ? ' href="' + esc(o.href) + '"' : ' type="' + esc(o.type || 'button') + '"') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' + esc(o.label) + '</' + tag + '>';
  }

  /* ---------- Tag ---------- */
  function Tag(o) {
    o = o || {};
    return '<span class="' + cls('et-tag', o.variant === 'brand' && 'et-tag--brand', o.className) + '"' +
      attrs(o.attrs) + '>' + (o.dot ? '<span class="et-dot"></span>' : '') +
      esc(o.label) + '</span>';
  }

  /* ---------- Tabs ----------
     回傳 HTML 字串；用 Tabs.bind(root) 掛上點擊切換。 */
  function Tabs(o) {
    o = o || {};
    var items = o.items || [];
    var active = o.active || (items[0] && (items[0].id || items[0].label));
    return '<div class="' + cls('et-tabs', o.className) + '" role="tablist"' + attrs(o.attrs) + '>' +
      items.map(function (it) {
        var id = it.id || it.label;
        return '<button class="et-tab" role="tab" data-tab="' + esc(id) + '"' +
          ' aria-selected="' + (id === active ? 'true' : 'false') + '">' +
          esc(it.label) + '</button>';
      }).join('') + '</div>';
  }
  Tabs.bind = function (root, onChange) {
    if (!root) return;
    root.addEventListener('click', function (e) {
      var btn = e.target.closest('.et-tab');
      if (!btn || !root.contains(btn)) return;
      root.querySelectorAll('.et-tab').forEach(function (b) {
        b.setAttribute('aria-selected', String(b === btn));
      });
      if (typeof onChange === 'function') onChange(btn.getAttribute('data-tab'), btn);
    });
  };

  /* ---------- Menu ----------
     下拉／彈出選單面板。

     ⚠ 樣式來源：probe-interactive 2026-08-29 的「Toggle theme」下拉
        （role="menu"、radius 6px、padding 4px、z-index 50、
         shadow 0 4px 6px -1px + 0 2px 4px -2px、animation enter .15s ease）。
        該筆 looksReal 為 false 且未經人工複驗，**只採用幾何值，顏色吃 token**。 */
  function Menu(o) {
    o = o || {};
    var items = o.items || [];
    var id = o.id || nextId('et-menu');
    return '<div class="' + cls('et-menu', o.className) + '" role="menu" id="' + esc(id) + '"' +
      ' data-state="' + esc(o.open === false ? 'closed' : 'open') + '"' + attrs(o.attrs) + '>' +
      items.map(function (it) {
        var tag = it.href ? 'a' : 'button';
        return '<' + tag + ' class="et-menu__item" role="menuitem"' +
          (it.href ? ' href="' + esc(it.href) + '"' : ' type="button"') +
          (it.selected ? ' aria-selected="true"' : '') +
          (it.value != null ? ' data-value="' + esc(it.value) + '"' : '') +
          '>' + esc(it.label) + '</' + tag + '>';
      }).join('') + '</div>';
  }

  /* ---------- Input / Textarea / Field ---------- */
  function Input(o) {
    o = o || {};
    return '<input class="' + cls('et-input', o.className) + '"' +
      ' type="' + esc(o.type || 'text') + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.value ? ' value="' + esc(o.value) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>';
  }
  function Textarea(o) {
    o = o || {};
    return '<textarea class="' + cls('et-textarea', o.className) + '"' +
      (o.id ? ' id="' + esc(o.id) + '"' : '') +
      (o.name ? ' name="' + esc(o.name) + '"' : '') +
      (o.placeholder ? ' placeholder="' + esc(o.placeholder) + '"' : '') +
      (o.rows ? ' rows="' + esc(o.rows) + '"' : '') +
      (o.disabled ? ' disabled' : '') + attrs(o.attrs) + '>' +
      esc(o.value || '') + '</textarea>';
  }
  function Field(o) {
    o = o || {};
    var id = o.id || nextId('field');
    var control = o.multiline
      ? Textarea(Object.assign({}, o, { id: id }))
      : Input(Object.assign({}, o, { id: id }));
    return '<div class="' + cls('et-field', o.className) + '">' +
      (o.label ? '<label class="et-label" for="' + esc(id) + '">' + esc(o.label) + '</label>' : '') +
      control + '</div>';
  }

  /* ---------- CodeBlock ----------
     ⚠ code 一律經過 esc()，語法高亮靠 tokens 參數指定，
        不要讓呼叫端直接塞 HTML 進來。 */
  function CodeBlock(o) {
    o = o || {};
    var code = esc(o.code || '');
    (o.tokens || []).forEach(function (t) {
      if (!t.text) return;
      var safe = esc(t.text);
      code = code.split(safe).join('<span class="tok-' + esc(t.type || 'string') + '">' + safe + '</span>');
    });
    return '<div class="' + cls('et-code', o.className) + '"' + attrs(o.attrs) + '>' +
      '<pre>' + code + '</pre></div>';
  }

  /* ---------- Topbar ---------- */
  function Topbar(o) {
    o = o || {};
    var links = (o.links || []).map(function (l) {
      return '<a href="' + esc(l.href || '#') + '">' + esc(l.text) + '</a>';
    }).join('');
    var action = o.action ? Button({ label: o.action.text, href: o.action.href, variant: 'primary', size: 'sm' }) : '';
    return '<header class="' + cls('et-topbar', o.className) + '"><div class="et-topbar__inner">' +
      '<a class="et-brand" href="' + esc(o.href || '#') + '">' +
      '<span class="et-brand__mark"></span>' + esc(o.brand || '') + '</a>' +
      '<nav class="et-nav">' + links + action + '</nav>' +
      '</div></header>';
  }

  /* ---------- Footer ---------- */
  function Footer(o) {
    o = o || {};
    return '<footer class="' + cls('et-footer', o.className) + '"><div class="ds-container">' +
      esc(o.text || '') + '</div></footer>';
  }

  /* ---------- Skeleton ---------- */
  function Skeleton(o) {
    o = o || {};
    return '<div class="' + cls('et-skeleton', o.className) + '" style="height:' +
      esc(o.height || '16px') + ';width:' + esc(o.width || '100%') + '"></div>';
  }

  /* ---------- ThemeToggle ----------
     ⚠ 深色是這套系統的預設，但「預設」不等於「鎖死」。

        initTheme() 原本無條件寫上 data-theme="dark"，
        結果 CSS 裡的 @media (prefers-color-scheme: light) 永遠命中不了 ——
        使用者系統設定淺色，第一次進站還是被強制深色。
        （shoot-themes 實測抓到：深淺兩張截圖一模一樣。）

        現在改成：只有使用者**自己按過切換鈕**才寫 data-theme。
        沒存過偏好就不設，交給 CSS media query 決定。

     ⚠ 切換時要同時設 data-theme 與 color-scheme，
        少設後者捲軸與原生表單控制項不會跟著換。 */
  var THEME_KEY = 'et-theme';
  function applyTheme(mode) {
    var h = document.documentElement;
    h.setAttribute('data-theme', mode);
    h.style.colorScheme = mode;
    try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
  }
  /** 目前實際生效的主題（含 media query 的結果） */
  function currentTheme() {
    var attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'light' || attr === 'dark') return attr;
    return (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches)
      ? 'light' : 'dark';
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    if (saved === 'light' || saved === 'dark') applyTheme(saved);
    /* 沒存過就什麼都不做 —— 讓 CSS 的 media query 生效 */
  }
  function ThemeToggle(o) {
    o = o || {};
    /* ⚠ 不要用 ghost variant。ghost 沒有底色，浮在內容上時
       看起來就像一段散落的文字（實測截圖抓到）。固定位置的
       控制項一定要有自己的底與邊框。 */
    return Button({ label: o.label || '切換主題', className: cls('et-theme-toggle', o.className),
      size: 'sm', attrs: { 'data-et-theme-toggle': '1' } });
  }
  ThemeToggle.bind = function (root) {
    (root || document).addEventListener('click', function (e) {
      var b = e.target.closest('[data-et-theme-toggle]');
      if (!b) return;
      applyTheme(currentTheme() === 'light' ? 'dark' : 'light');
    });
  };

  /* ---------- 動效啟用 ----------
     ⚠ 一定要等 JS 跑到才加 class。CSS 預設不掛動畫，
        否則 JS 失敗時 opacity:0 會讓內容整段消失。 */
  function enableMotion() {
    document.documentElement.classList.add('et-motion-ready');
  }

  var API = {
    Headline: Headline, Card: Card, Panel: Panel, Button: Button, Tag: Tag,
    Tabs: Tabs, Menu: Menu, Input: Input, Textarea: Textarea, Field: Field,
    CodeBlock: CodeBlock, Topbar: Topbar, Footer: Footer, Skeleton: Skeleton,
    ThemeToggle: ThemeToggle, applyTheme: applyTheme, initTheme: initTheme,
    enableMotion: enableMotion
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  global.EmeraldTerminal = API;

  if (typeof document !== 'undefined') {
    initTheme();
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { enableMotion(); ThemeToggle.bind(); });
    } else { enableMotion(); ThemeToggle.bind(); }
  }
})(typeof window !== 'undefined' ? window : this);
