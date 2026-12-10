/**
 * Anchor Follow Design System — Components Bundle
 *
 * 浮層位置由「兩軸格子座標 × 錨定關係」算出的設計語言。
 * 零相依，純 vanilla JS。掛在全域命名空間 window.AnchorFollow
 *
 * 用法：
 *   <link rel="stylesheet" href="styles.css">
 *   <script src="components/components.bundle.js"></script>
 *
 *   el.innerHTML = AnchorFollow.Dropdown({
 *     anchor: '--my-menu',
 *     trigger: '選單 ▾',
 *     side: 'bottom', align: 'start',
 *     items: [{ text: '重新命名', shortcut: '⌘R' }]
 *   });
 *
 * ============================================================
 * 🔴 設計約定一：JS 不算任何座標
 *
 *   這份系統的識別度就在「位置由 CSS 的錨定關係算出來」。
 *   JS 一旦開始算 top/left，它就退化成庫裡其他 bundle
 *   （position:absolute + z-index 硬排）的又一份。
 *
 *   實測原站也是這樣：頁面上 floating-ui / popper / tippy 命中數 = 0，
 *   而捲動 120px 時浮層位移 (0,-120) 與錨點位移 (0,-120) 完全相等。
 *
 *   → 元件只負責產出「成對的 anchor-name / position-anchor」
 *     與「兩個軸變數」，位置交給瀏覽器。
 *
 * 🔴 設計約定二：方向用兩個軸變數，不是 12 個 case
 *
 *   原站只有一條定位宣告：
 *     position-area: var(--anchor-v, block-end) var(--anchor-h, span-inline-end)
 *   所有方向都是改那兩個變數。
 *
 *   → 本元件的 side/align 參數會被映射成 `af-dropdown-*` 類別，
 *     **不會**產出任何 `position-area` 的行內樣式。
 *   ⚠ 想加新方向就在 CSS 加一個類別（給兩個變數值），
 *     不要在這裡算。
 *
 * 🔴 設計約定三：anchor-name 一定成對輸出
 *
 *   觸發器要 `--af-anchor-name`，浮層要 `--af-anchor-target`，兩者同值。
 *   只有一邊時瀏覽器**不報錯**，浮層安靜地退回一般定位 ——
 *   實測原站同一頁上就有一個這樣的元素（#navbar-item-5，
 *   position-anchor 是 normal 卻宣告著 position-area，捲動時位移 (0,0)）。
 *   → 所以「成對」由元件保證，不交給使用者記得。
 *
 * 🔴 設計約定四：開關由原生 popover 屬性驅動，不寫事件處理
 *
 *   `popovertarget` 是 HTML 原生屬性，瀏覽器自己處理開關、
 *   Esc 關閉、點外面關閉、焦點管理、top layer 進出。
 *   自己 addEventListener 只會做得比較差而且少掉可近用性。
 *
 * 🔴 設計約定五：不產出顏色／字級／陰影的行內樣式
 *
 *   那些全部在 token 與 components CSS 裡。
 *   元件只產出結構與**錨點名字**這兩種行內 custom property。
 *
 * ============================================================
 * ⚠ 唯一的例外：id 自動生成
 *
 *   popover 需要 id 才能被 popovertarget 指到。沒給 id 時自動生成，
 *   但**錨點名字仍然必須由呼叫端給**（或從 id 推導）——
 *   因為錨點名字會出現在 CSS 裡，自動生成的名字會讓人無法覆寫樣式。
 */
(function (global) {
  'use strict';

  /* ---- 工具 ---------------------------------------------------- */

  let uid = REDACTED;
  const nextId = (prefix) => `${prefix}-${++uid}`;

  /* HTML 轉義：元件接受純文字，不接受 HTML 片段。
     🔴 這不是「防 XSS 的裝飾」—— items 的文字常常來自資料，
        不轉義的話一個 & 就會壞掉。 */
  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

  /* 🔴 錨點名字必須是合法的 dashed-ident（CSS 要求 -- 開頭）。
     少了 -- 的話 anchor-name 整個宣告無效 —— 而且不報錯。 */
  function normalizeAnchor(name, fallbackSeed) {
    let n = String(name || '').trim();
    if (!n) n = `--af-${fallbackSeed}`;
    if (!n.startsWith('--')) n = '--' + n.replace(/^-+/, '');
    /* 只留合法字元，避免行內 style 被截斷 */
    n = n.replace(/[^a-zA-Z0-9_-]/g, '-');
    return n;
  }

  /* side / align → 類別名。
     🔴 這裡**只做查表**，不組 position-area 字串。
        兩軸的實際值寫在 components/anchor.css，
        改方向語意要改那裡，不是改這裡。 */
  const SIDE_CLASS = {
    bottom: 'af-dropdown-bottom',
    top: 'af-dropdown-top',
    left: 'af-dropdown-left',
    right: 'af-dropdown-right',
  };
  const ALIGN_CLASS = {
    start: 'af-dropdown-start',
    end: 'af-dropdown-end',
    center: 'af-dropdown-center',
  };

  function positionClasses(side, align) {
    const out = [];
    if (side) {
      const c = SIDE_CLASS[side];
      if (!c) throw new Error(
        `AnchorFollow: side 只能是 ${Object.keys(SIDE_CLASS).join('/')}，收到 "${side}"`);
      out.push(c);
    }
    if (align) {
      const c = ALIGN_CLASS[align];
      if (!c) throw new Error(
        `AnchorFollow: align 只能是 ${Object.keys(ALIGN_CLASS).join('/')}，收到 "${align}"`);
      out.push(c);
    }
    return out;
  }

  /* ---- Menu 內容（兩種路徑共用）--------------------------------- */

  /* menu item 用 grid 三欄（圖示／文字／尾端），由 CSS 負責。
     這裡只保證「尾端那欄存在」—— 沒有 shortcut 時也要輸出空的 span，
     否則三欄塌成兩欄，有徽章與沒徽章的列會對不齊。 */
  function menuItems(items) {
    return (items || []).map(function (it) {
      if (it === '-' || it === 'divider' || (it && it.divider)) {
        return '<li role="separator"><hr class="af-menu-divider"></li>';
      }
      if (it && it.title) {
        return `<li class="af-menu-title">${esc(it.title)}</li>`;
      }
      const o = typeof it === 'string' ? { text: it } : (it || {});
      const tag = o.href ? 'a' : 'button';
      const attrs = [
        o.href ? `href="${esc(o.href)}"` : 'type="button"',
        o.active ? 'class="af-menu-active" aria-current="true"' : '',
        o.disabled ? 'disabled aria-disabled="true"' : '',
      ].filter(Boolean).join(' ');
      const icon = o.icon ? `<span class="af-menu-icon">${esc(o.icon)}</span>` : '<span></span>';
      const tail = o.shortcut
        ? `<kbd class="af-badge">${esc(o.shortcut)}</kbd>`
        : (o.badge ? `<span class="af-badge">${esc(o.badge)}</span>` : '<span></span>');
      return `<li>
      <${tag} ${attrs}>${icon}<span>${esc(o.text)}</span>${tail}</${tag}>
    </li>`;
    }).join('\n');
  }

  /* ---- Dropdown：popover 路徑（主要）--------------------------- */

  /**
   * 產出「觸發器 ＋ 錨定浮層」。
   *
   * @param {object} o
   * @param {string} o.anchor   錨點名字（`--xxx`）。🔴 建議明確給，
   *                            它會出現在 CSS 裡，自動生成的名字無法覆寫。
   * @param {string} o.trigger  觸發器文字
   * @param {Array}  o.items    選單項
   * @param {string} [o.side]   bottom|top|left|right
   * @param {string} [o.align]  start|end|center
   * @param {string} [o.id]     浮層 id（沒給則自動生成）
   * @param {string} [o.triggerClass]  觸發器的額外類別
   */
  function Dropdown(o) {
    o = o || {};
    const id = o.id || nextId('af-pop');
    const anchor = normalizeAnchor(o.anchor, id);
    const cls = ['af-dropdown', 'af-menu'].concat(positionClasses(o.side, o.align));
    const trigCls = ['af-btn'].concat(o.triggerClass ? [o.triggerClass] : []).concat(['af-anchor']);

    /* 🔴 成對輸出：觸發器 --af-anchor-name、浮層 --af-anchor-target，同一個值。
       少任一邊浮層會安靜地退回一般定位。 */
    return `<span class="af-anchor-scope">
  <button class="${trigCls.join(' ')}" type="button"
          style="--af-anchor-name: ${anchor}"
          popovertarget="${esc(id)}"
          aria-haspopup="menu">${esc(o.trigger || '開啟')}</button>
  <ul popover id="${esc(id)}" class="${cls.join(' ')}" role="menu"
      style="--af-anchor-target: ${anchor}">
${menuItems(o.items)}
  </ul>
</span>`;
  }

  /* ---- Disclosure：details 路徑（零 JS、不進 top layer）-------- */

  /**
   * 🔴 這條路徑**不走錨定**。
   *    實測原站 details 版的內容 computed `position-area` 是 `none`，
   *    它靠父層 `.af-dropdown { position: relative }` 當定位脈絡，
   *    所以**捲動時不會跟隨**（父層跟著文件流走才是對的行為）。
   *
   * ⚠ 不要給它 side/align —— 那些類別只改兩軸變數，
   *   而這條路徑的內容沒在讀 position-area，給了不會有效果
   *   但會讓讀的人以為有。所以這裡直接不收那兩個參數。
   */
  function Disclosure(o) {
    o = o || {};
    return `<details class="af-dropdown">
  <summary class="af-btn">${esc(o.trigger || '開啟')}</summary>
  <ul class="af-dropdown-content af-menu" role="menu">
${menuItems(o.items)}
  </ul>
</details>`;
  }

  /* ---- 按鈕 ----------------------------------------------------- */

  const BTN_VARIANT = {
    default: '',
    primary: 'af-btn-primary',
    ghost: 'af-btn-ghost',
    outline: 'af-btn-outline',
  };

  function Button(o) {
    o = o || {};
    if (typeof o === 'string') o = { text: o };
    const v = BTN_VARIANT[o.variant || 'default'];
    if (v === undefined) throw new Error(
      `AnchorFollow: variant 只能是 ${Object.keys(BTN_VARIANT).join('/')}`);
    const cls = ['af-btn', v, o.size === 'sm' ? 'af-btn-sm' : ''].filter(Boolean);
    const tag = o.href ? 'a' : 'button';
    const attrs = [
      o.href ? `href="${esc(o.href)}"` : 'type="button"',
      o.disabled ? 'disabled aria-disabled="true"' : '',
    ].filter(Boolean).join(' ');
    return `<${tag} class="${cls.join(' ')}" ${attrs}>${esc(o.text || '')}</${tag}>`;
  }

  /* ---- 徽章 ----------------------------------------------------- */

  function Badge(o) {
    if (typeof o === 'string') o = { text: o };
    o = o || {};
    const cls = ['af-badge', o.pill ? 'af-badge-pill' : ''].filter(Boolean);
    return `<span class="${cls.join(' ')}">${esc(o.text || '')}</span>`;
  }

  /* ---- 表面 ----------------------------------------------------- */

  function Surface(o) {
    o = o || {};
    return `<div class="af-surface">${o.html || esc(o.text || '')}</div>`;
  }

  /* ---- 自我檢查（開發期用）------------------------------------- */

  /**
   * 🔴 掃整個文件，找「只寫一半」的錨定 —— 這份系統最容易出錯
   *    而且最難發現的錯。實測原站自己就有一個。
   *
   * 回傳 { ok, orphanConsumers, unusedProducers, details }
   * ⚠ 必須在瀏覽器裡跑（讀 computed style）。
   */
  function audit(root) {
    if (typeof document === 'undefined') {
      throw new Error('AnchorFollow.audit 需要瀏覽器環境');
    }
    const scope = root || document;
    const producers = new Map();   /* name → [元素] */
    const consumers = [];
    scope.querySelectorAll('*').forEach(function (el) {
      const cs = getComputedStyle(el);
      const an = cs.getPropertyValue('anchor-name').trim();
      const pa = cs.getPropertyValue('position-anchor').trim();
      const ar = cs.getPropertyValue('position-area').trim();
      if (an && an !== 'none') {
        if (!producers.has(an)) producers.set(an, []);
        producers.get(an).push(el);
      }
      /* 🔴 `normal` 與 `auto`/`implicit` 都代表「沒有具名錨點」。
         少判 normal 的話，`#navbar-item-5` 那種錯會被漏掉。 */
      const hasAnchor = pa && !['auto', 'implicit', 'normal', ''].includes(pa);
      const hasArea = ar && ar !== 'none' && ar !== '';
      if (hasArea || hasAnchor) consumers.push({ el: el, anchor: pa, area: ar, hasAnchor: hasAnchor });
    });

    const orphanConsumers = consumers.filter(function (c) {
      /* 宣告了 position-area 卻沒有可解析的錨點 → 整條 area 失效 */
      return !c.hasAnchor || !producers.has(c.anchor);
    });
    const usedNames = new Set(consumers.filter(c => c.hasAnchor).map(c => c.anchor));
    const unusedProducers = [...producers.keys()].filter(n => !usedNames.has(n));

    return {
      ok: orphanConsumers.length === 0,
      producerCount: producers.size,
      consumerCount: consumers.length,
      orphanConsumers: orphanConsumers.map(function (c) {
        return { tag: c.el.tagName.toLowerCase(), id: c.el.id || null,
                 cls: (c.el.className || '').toString().slice(0, 60),
                 positionAnchor: c.anchor, positionArea: c.area };
      }),
      unusedProducers: unusedProducers,
    };
  }

  global.AnchorFollow = {
    Dropdown: Dropdown,
    Disclosure: Disclosure,
    Button: Button,
    Badge: Badge,
    Surface: Surface,
    audit: audit,
    /* 讓呼叫端可以列出有哪些方向，而不是去猜 */
    sides: Object.keys(SIDE_CLASS),
    aligns: Object.keys(ALIGN_CLASS),
    variants: Object.keys(BTN_VARIANT),
  };
})(typeof window !== 'undefined' ? window : globalThis);
