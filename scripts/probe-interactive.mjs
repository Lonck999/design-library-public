#!/usr/bin/env node
/**
 * probe-interactive.mjs — 抓「互動後才出現」的 UI
 *
 * 為什麼需要這支：
 *   capture.mjs 只從 stylesheet 讀 :hover / :focus 規則，
 *   從來沒有真的去點過任何東西。所以下拉選單、Modal、Tooltip、
 *   手風琴這些「點了才長出來」的元件，完全不在資料裡。
 *
 *   而這些正是 design system 最需要定義的 —— 一個 Button 誰都會寫，
 *   一個 Dropdown 的陰影、圓角、進場動畫、z-index、箭頭位置才是難的。
 *
 * 做法：
 *   1. 記錄 DOM 快照
 *   2. 點擊候選觸發器（有 aria-haspopup / aria-expanded / 常見 class）
 *   3. 比對快照，找出「新出現或從隱藏變顯示」的元素
 *   4. 抓那些元素的完整樣式
 *   5. 按 Escape 或點空白處還原，換下一個
 *
 * ⚠ 這支會實際連網並點擊頁面。可能觸發：
 *     送出表單、跳轉頁面、開啟新分頁、發送分析事件
 *   已做的防護：
 *     - 攔截 form submit 與 window.open
 *     - 跳轉後自動回到原頁
 *     - 只點「看起來是開關」的元素，不點連結與 submit 按鈕
 *
 * 用法：node probe-interactive.mjs <slug> [--max 8]
 */

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeJSONAtomic } from './_write-json.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CAPTURES = path.resolve(__dirname, '..', 'captures');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}

function makeClient(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve, reject } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result);
    }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => {
        if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); }
      }, 30000);
    });
  };
}

/* ============================================================
   注入到頁面的工具函式
   ============================================================ */

/** 防護：擋掉會離開頁面或送出資料的行為 */
const GUARD_FN = `(() => {
  if (window.__probeGuard) return 'already';
  window.__probeGuard = true;

  /* 擋表單送出 —— 不要真的送出使用者資料 */
  document.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); }, true);

  /* 擋開新視窗 */
  window.open = () => null;

  /* 擋 target=_blank 與 href 跳轉（保留 # 錨點，那通常是選單） */
  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    const h = a.getAttribute('href');
    if (h && h !== '#' && !h.startsWith('#')) { e.preventDefault(); e.stopPropagation(); }
  }, true);

  /* 擋 beforeunload 對話框 */
  window.onbeforeunload = null;
  return 'ok';
})()`;

/** 找出「點了可能會開東西」的候選觸發器 */
const FIND_TRIGGERS_FN = `(() => {
  const vw = innerWidth, vh = innerHeight;
  const seen = new Set();
  const out = [];

  const label = (el) => (el.getAttribute('aria-label') || el.textContent || '')
    .trim().replace(/\\s+/g, ' ').slice(0, 30) || el.tagName.toLowerCase();

  const push = (el, why, hover = false) => {
    if (!el || seen.has(el)) return;
    const r = el.getBoundingClientRect();
    /* 必須可見且點得到 */
    if (r.width < 8 || r.height < 8) return;
    /* ⚠ 只檢查「在目前視窗內」，不檢查「在首屏」——
       外層會捲動頁面後重複呼叫本函式，把整頁的觸發器都收齊。
       2026-08-29 之前這裡寫死首屏，導致首屏以下的手風琴、FAQ、
       tab、code block 複製鈕全部抓不到，每站只找到 1-2 個元件。

       ⚠⚠ 判定要用「元素有沒有跟視窗重疊」，不是「頂端在不在範圍內」。
       同日踩到：ibm 有個 340×160 的手風琴在 @y889（視窗高 900），
       頂端剛好卡在 vh-10 的邊界被濾掉 —— 舊版抓得到、新版抓不到。
       改成重疊判定後就穩定了。 */
    if (r.bottom < 4 || r.top > vh - 4) return;      // 完全在視窗外
    if (r.right < 0 || r.left > vw - 4) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return;

    /* ⚠ 不點會送出資料或離開頁面的東西 */
    if (el.matches('a[href]:not([href="#"]):not([href^="#"])')) return;
    if (el.matches('[type="submit"], button[type="submit"]')) return;
    if (/送出|submit|購買|buy|checkout|結帳|刪除|delete|登出|logout/i.test(label(el))) return;

    seen.add(el);
    out.push({
      idx: out.length,
      why,
      hover,          // true = 用滑鼠移入觸發，不是點擊（見 hover:tooltip 那段）
      label: label(el),
      tag: el.tagName.toLowerCase(),
      /* ⚠ 同時記錄「視窗座標」與「文件座標」：
         點擊要用視窗座標，但捲動後視窗座標會失效 ——
         外層先捲回 docY 對應的位置，再用 x/y 點。 */
      x: Math.round(r.left + r.width / 2),
      y: Math.round(r.top + r.height / 2),
      docY: Math.round(r.top + window.scrollY + r.height / 2),
      scrollY: Math.round(window.scrollY),
      /* ⚠ 去重需要知道這顆按鈕是不是「跟著畫面走」的（sticky/fixed 導覽列）。
         2026-08-29 兩次踩坑：
           第一版用 docY 去重 → sticky 導覽在每屏的 docY 都不同，同一顆
             Product 按鈕被算成 4 個。
           第二版改用 tag|label → 太粗，桌機版/手機版/footer 同名的按鈕
             被誤判成同一顆，候選從 40 掉到 10、實際抓到從 8 掉到 2。
         正解：sticky/fixed 的用「視窗座標」當身分（它本來就固定在那），
               一般元素用「文件座標」（它在文件裡的位置才是它的身分）。 */
      sticky: (() => {
        let n = el;
        for (let i = 0; i < 6 && n; i++) {
          const p = getComputedStyle(n).position;
          if (p === 'fixed' || p === 'sticky') return true;
          n = n.parentElement;
        }
        return false;
      })()
    });
  };

  /* 依「可信度」排序：ARIA 屬性最可靠，class 名稱次之 */
  document.querySelectorAll('[aria-haspopup]').forEach(el => push(el, 'aria-haspopup'));
  document.querySelectorAll('[aria-expanded]').forEach(el => push(el, 'aria-expanded'));
  document.querySelectorAll('[aria-controls]').forEach(el => push(el, 'aria-controls'));
  document.querySelectorAll('summary').forEach(el => push(el, '<summary>'));
  document.querySelectorAll(
    '[class*="dropdown" i],[class*="menu-toggle" i],[class*="accordion" i],' +
    '[class*="tab" i],[class*="modal-trigger" i],[class*="hamburger" i],' +
    '[data-toggle],[data-modal],[data-dropdown]'
  ).forEach(el => push(el, 'class/data 名稱'));
  /* 沒有明確標記時，退而求其次點 header 裡的 button */
  document.querySelectorAll('header button, nav button').forEach(el => push(el, 'header/nav button'));

  /* 🔴 Tab 逐個切（2026-08-29 新增）

     舊版只點到第一個 tab，切換後的內容樣式（選中態、面板背景、
     底線指示器）抓不到。這裡把整組 tab 都收進來 ——
     [role="tab"] 是標準做法，[class*="tab"] 補沒加 ARIA 的站。

     ⚠ 每個 tab 都是獨立候選，會各自被點一次並比對前後差異。 */
  document.querySelectorAll('[role="tab"],[role="tablist"] > *,[class*="tab-item" i],[class*="tab-link" i]')
    .forEach(el => push(el, 'tab 逐個切'));

  /* 🔴 hover 觸發的候選（2026-08-29 新增，補 Tooltip）

     Tooltip 幾乎都是 hover 觸發，不是 click —— 舊版只點不 hover，
     所以 15 站裡幾乎沒抓到任何 tooltip。

     這些候選會被標成 hover=true，外層改用滑鼠移入而不是點擊。 */
  document.querySelectorAll(
    '[title]:not([title=""]),[data-tooltip],[data-tip],[aria-describedby],' +
    '[class*="tooltip" i],[class*="has-tip" i],[role="tooltip"]'
  ).forEach(el => push(el, 'hover:tooltip 標記', true));

  return JSON.stringify(out);
})()`;

/** 🔴 第二層：在「已開啟的面板」範圍內，找可以再點的東西（2026-08-29 新增）
 *
 *  為什麼需要：舊版點開下拉就結束了 —— 下拉裡的次選單、選中態、
 *  tab 切換後的內容，全部沒被記錄。而那些正是 design system 最難的部分
 *  （一個 Button 誰都會寫，一個 Dropdown 的次選單陰影/縮排/箭頭才是難的）。
 *
 *  參數是第一層開出來的面板矩形，只在那個範圍內找，避免又跑去點整頁的東西。
 */
const FIND_INNER_FN = (box) => `(() => {
  const R = ${JSON.stringify(box)};
  const out = [];
  const seen = new Set();
  const inPanel = (r) =>
    r.left >= R.x - 4 && r.top >= R.y - 4 &&
    r.right <= R.x + R.w + 4 && r.bottom <= R.y + R.h + 4 &&
    r.width > 8 && r.height > 8;

  const label = (el) => (el.getAttribute('aria-label') || el.textContent || '')
    .trim().replace(/\\\\s+/g, ' ').slice(0, 26) || el.tagName.toLowerCase();

  /* 面板內「還能再互動」的東西：次選單觸發器、tab、選項 */
  const sel = '[aria-haspopup],[aria-expanded],[role="tab"],[role="menuitem"],' +
              '[role="option"],summary,button,[class*="submenu" i],[class*="tab" i]';
  document.querySelectorAll(sel).forEach(el => {
    if (seen.has(el)) return;
    const r = el.getBoundingClientRect();
    if (!inPanel(r)) return;
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity === 0) return;
    /* 一樣不碰會送出資料或離開頁面的 */
    if (el.matches('a[href]:not([href="#"]):not([href^="#"])')) return;
    if (el.matches('[type="submit"], button[type="submit"]')) return;
    seen.add(el);
    out.push({
      label: label(el),
      role: el.getAttribute('role') || el.tagName.toLowerCase(),
      x: Math.round(r.left + r.width / 2),
      y: Math.round(r.top + r.height / 2)
    });
  });
  return JSON.stringify(out.slice(0, 6));
})()`;

/** DOM 快照：記錄每個元素的可見性，用來比對「多了什麼」 */
const SNAPSHOT_FN = `(() => {
  const vis = [];
  document.querySelectorAll('body *').forEach((el, i) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const shown = s.display !== 'none' && s.visibility !== 'hidden' &&
                  +s.opacity > 0.01 && r.width > 0 && r.height > 0;
    if (shown) vis.push(i);
  });
  return JSON.stringify({ total: document.querySelectorAll('body *').length, visible: vis });
})()`;

/** 比對快照後，抓出新顯示元素的完整樣式。
 *  需要點擊座標，用來排除「觸發器自己的狀態變化」。 */
const CAPTURE_NEW_FN = (beforeJson, tx, ty) => `(() => {
  const before = new Set(${beforeJson}.visible);
  const all = [...document.querySelectorAll('body *')];
  const fresh = [];

  all.forEach((el, i) => {
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const shown = s.display !== 'none' && s.visibility !== 'hidden' &&
                  +s.opacity > 0.01 && r.width > 0 && r.height > 0;
    if (!shown || before.has(i)) return;
    /* 太小的不算（多半是圖示或分隔線） */
    if (r.width < 40 || r.height < 20) return;
    /* ⚠ 太大的也不算：超過視窗高度的通常是整頁容器或 body wrapper，
       不是彈出面板。Linear 抓到 1344×1024 就是這種假陽性。 */
    if (r.height > innerHeight * 1.1) return;
    /* ⚠ 必須真的在視窗裡看得到。
       點擊會改變版面高度，頁面下方本來就存在的區塊會因此「變可見」，
       被誤判成新出現的浮層（Supabase 抓到 y=3229 / y=4938 就是這樣）。
       真正的下拉／Modal 一定出現在使用者眼前。 */
    if (r.bottom < 0 || r.top > innerHeight) return;
    fresh.push({ el, r, s });
  });

  if (!fresh.length) return JSON.stringify({ found: 0 });

  /* 只取最外層的容器 —— 一個下拉選單會讓幾十個子元素同時變可見，
     我們要的是那個「面板」，不是裡面每一個 li */
  let outer = fresh.filter(f => !fresh.some(o => o !== f && o.el.contains(f.el)));

  /* ⚠ 最外層往往是「沒有樣式的定位殼」。
     Kinfolk / Linear / Longreads 都抓到 1440×900 transparent 無邊框無陰影 ——
     那是 portal 容器或全螢幕定位層，真正畫得出東西的面板在它裡面。

     所以：外層沒有任何可見樣式時，往下找「最大的、有樣式的」後代取代它。
     找不到就保留外層，但後面會被 looksReal 標成不可信。 */
  const styled = (s) => {
    const bg = s.backgroundColor;
    const m = String(bg).match(/rgba?\\(([^)]+)\\)/);
    const hasBg = m ? !(m[1].split(',').length > 3 && parseFloat(m[1].split(',')[3]) < 0.05) : bg !== 'transparent';
    const hasBorder = s.borderTopWidth !== '0px' || s.borderBottomWidth !== '0px';
    const hasShadow = s.boxShadow && s.boxShadow !== 'none' &&
                      !/^rgba?\\([^)]*,\\s*0\\)\\s+0px 0px 0px 0px$/.test(s.boxShadow);
    const hasBackdrop = s.backdropFilter && s.backdropFilter !== 'none';
    const hasBgImage = s.backgroundImage && s.backgroundImage !== 'none';
    return hasBg || hasBorder || hasShadow || hasBackdrop || hasBgImage;
  };

  outer = outer.map(f => {
    if (styled(f.s)) return f;
    let best = null;
    f.el.querySelectorAll('*').forEach(d => {
      const ds = getComputedStyle(d);
      const dr = d.getBoundingClientRect();
      if (dr.width < 40 || dr.height < 20) return;
      if (dr.bottom < 0 || dr.top > innerHeight) return;
      if (!styled(ds)) return;
      if (!best || dr.width * dr.height > best.r.width * best.r.height)
        best = { el: d, r: dr, s: ds, promotedFrom: f.el.tagName.toLowerCase() };
    });
    return best || f;
  });

  /* ⚠ 排除「觸發器自己」。
     很多元件 hover 時會顯示一層背景或底線，那層跟觸發器一樣大、
     位置也重疊 —— 抓到它等於什麼都沒抓到（Linear 的 72×32 就是這樣）。
     判斷方式：位置與尺寸都跟點擊座標的元素高度重疊。 */
  const trigEl = document.elementFromPoint(${tx}, ${ty});
  /* ⚠ trigEl 後面的 looksReal 判定也要用（檢查 aria-controls 關聯），
     所以宣告在這層，不要縮進 if 裡面。 */
  if (trigEl) {
    const tr = trigEl.getBoundingClientRect();
    outer = outer.filter(f => {
      const overlapW = Math.min(f.r.right, tr.right) - Math.max(f.r.left, tr.left);
      const overlapH = Math.min(f.r.bottom, tr.bottom) - Math.max(f.r.top, tr.top);
      if (overlapW <= 0 || overlapH <= 0) return true;             // 不重疊，保留
      const overlapArea = overlapW * overlapH;
      const fArea = f.r.width * f.r.height;
      /* 新元素幾乎完全落在觸發器範圍內，而且沒有大多少 → 是觸發器自己的狀態變化 */
      return !(overlapArea / fArea > 0.8 && fArea < tr.width * tr.height * 2.5);
    });
  }

  /* 面積大的排前面 —— 真正的面板通常比裝飾層大 */
  outer.sort((a, b) => (b.r.width * b.r.height) - (a.r.width * a.r.height));

  if (!outer.length) return JSON.stringify({ found: 0 });

  const hex = c => {
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return c;
    const p = m[1].split(',').map(v => parseFloat(v));
    if (p.length > 3 && p[3] === 0) return 'transparent';
    const h = '#' + p.slice(0,3).map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
    return (p.length > 3 && p[3] < 1) ? h + ' @' + p[3] : h;
  };

  /* 陰影可能是多層疊加，其中有些是「佔位用」的無效層
     （rgba(0,0,0,0) 0px 0px 0px 0px —— 常見於 Tailwind 的 ring 機制）。
     全部印出來很吵，只留真正畫得出東西的層。 */
  const cleanShadow = (v) => {
    if (!v || v === 'none') return null;
    const layers = v.split(/,(?![^(]*\\))/).map(s => s.trim());
    const real = layers.filter(l => {
      if (/rgba?\\([^)]*,\\s*0\\s*\\)/.test(l)) return false;      // 全透明
      const nums = l.match(/-?[\\d.]+px/g) || [];
      return nums.some(n => parseFloat(n) !== 0);                // 全 0 偏移也不算
    });
    return real.length ? real.join(', ').slice(0, 180) : null;
  };

  const desc = outer.slice(0, 3).map(f => {
    const { el, r, s } = f;
    const shadow = cleanShadow(s.boxShadow);
    const border = s.borderTopWidth !== '0px' ? \`\${s.borderTopWidth} \${s.borderTopStyle} \${hex(s.borderTopColor)}\` : null;
    const bg = hex(s.backgroundColor);
    const bgImage = s.backgroundImage !== 'none' ? s.backgroundImage.slice(0,120) : null;
    const backdrop = s.backdropFilter !== 'none' ? s.backdropFilter : null;

    /* ⚠ 可信度判定 —— 不要讓「樣式全空」或「無關的頁面區塊」混進 DESIGN.md。

       這裡不能只看 position。GOV.UK 的導覽選單是**文件流內展開**的
       真手風琴（position: static + 實色底 #F4F8FB），
       用「必須 absolute/fixed」判會誤殺它。

       正確的兩道關卡：
         1. 畫得出東西嗎（底色／邊框／陰影／backdrop 至少一個）
         2. 跟觸發器有關係嗎（浮層看 position，文件流看 aria-controls 關聯）

       文件流內 + 有樣式 + 但跟觸發器毫無關聯 = 點擊改變版面後
       湊巧進入視窗的既有區塊（Linear 的 frameBackground 就是）。 */
    const hasPaint = (bg !== 'transparent') || !!border || !!shadow || !!backdrop || !!bgImage;
    const floats = s.position === 'absolute' || s.position === 'fixed';

    /* 關聯性：面板是不是觸發器 aria-controls 指到的東西
       （或包含它／被它包含）。這是手風琴唯一可靠的證據。 */
    let linked = false;
    if (trigEl) {
      const ctrlId = trigEl.getAttribute && trigEl.getAttribute('aria-controls');
      const ctrlEl = ctrlId ? document.getElementById(ctrlId) : null;
      if (ctrlEl && (ctrlEl === el || ctrlEl.contains(el) || el.contains(ctrlEl))) linked = true;
    }

    const reasons = [];
    if (!hasPaint) reasons.push('沒有任何可見樣式（底色/邊框/陰影全無）');
    if (!floats && !linked)
      reasons.push(\`position: \${s.position} 且與觸發器無 aria-controls 關聯，可能是頁面既有區塊\`);
    if (r.width >= innerWidth * 0.98 && r.height >= innerHeight * 0.95 && !hasPaint)
      reasons.push('尺寸剛好等於視窗，像是定位殼不是面板');

    return {
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute('role') || null,
      cls: (typeof el.className === 'string' ? el.className : '').trim().split(/\\s+/).slice(0,3).join(' '),
      childCount: el.querySelectorAll('*').length,
      promotedFrom: f.promotedFrom || null,
      linkedToTrigger: linked,
      looksReal: reasons.length === 0,
      rejectReasons: reasons,
      box: { w: Math.round(r.width), h: Math.round(r.height),
             x: Math.round(r.left), y: Math.round(r.top) },
      style: {
        position: s.position,
        zIndex: s.zIndex,
        background: bg,
        backgroundImage: bgImage,
        border,
        radius: s.borderRadius,
        shadow,
        backdropFilter: backdrop,
        padding: s.padding,
        transform: s.transform !== 'none' ? s.transform : null,
        transition: s.transition !== 'all 0s ease 0s' ? s.transition.slice(0,120) : null,
        animation: s.animationName !== 'none' ? \`\${s.animationName} \${s.animationDuration} \${s.animationTimingFunction}\` : null,
        opacity: s.opacity
      }
    };
  });

  return JSON.stringify({ found: outer.length, items: desc });
})()`;

/** 🔴 移除擋住點擊的覆蓋層（2026-08-29 新增）
 *
 *  踩到什麼：ibm 從舊版抓到 1 個變成 0 個，連查四輪（排序、截斷、
 *  可見性邊界、sticky 捲動）全部猜錯。最後改用**觀察**——
 *  在點擊座標上跑 document.elementFromPoint()，印出真正被點到的東西：
 *
 *      hitCls: "truste_overlay"    ← TrustArc 的 cookie 同意遮罩
 *      haspopup: null              ← 不是我們選的那顆
 *      sameEl: true                ← 點到的就是遮罩本身
 *
 *  **每一次點擊都打在遮罩上，打不到底下的元素。**
 *
 *  ⚠ 這跟 capture.mjs 昨天的按鈕污染是同一個病，只是遮罩擋的不是
 *    「看得到」而是「點得到」。capture.mjs 有移除覆蓋層的邏輯，
 *    **probe-interactive 完全沒有** —— 能力沒有跨檔案傳遞。
 *
 *  ⚠ TrustArc 的 class 是 `truste_`，不含 cookie/consent/onetrust 字樣，
 *    所以泛用的 cookie 關鍵字抓不到它。這裡改用**行為特徵**：
 *    只要是「固定定位 + 蓋住畫面大半 + 擋得住點擊」就移除，不猜名字。
 */
const KILL_OVERLAY_FN = `(() => {
  const killed = [];
  const vw = innerWidth, vh = innerHeight;

  /* 1. 先試著按正規途徑關掉同意橫幅 */
  const acceptWords = /accept|agree|allow|同意|接受|got it|understand|close|關閉/i;
  document.querySelectorAll('button,[role=button],a').forEach(b => {
    const t = (b.textContent || '').trim();
    if (t.length < 40 && acceptWords.test(t)) { try { b.click(); } catch {} }
  });

  /* 2. 用行為特徵找出擋點擊的覆蓋層並移除 —— 不靠 class 名稱 */
  document.querySelectorAll('body *').forEach(el => {
    const s = getComputedStyle(el);
    if (s.position !== 'fixed' && s.position !== 'absolute') return;
    if (s.pointerEvents === 'none') return;          // 不擋點擊的不用管
    const r = el.getBoundingClientRect();
    const coversMost = r.width >= vw * 0.6 && r.height >= vh * 0.5;
    const highZ = (+s.zIndex || 0) >= 100;
    if (!coversMost && !highZ) return;
    /* 中心點打得到自己 = 它真的擋在最上層 */
    const cx = Math.min(vw - 2, Math.max(2, r.left + r.width / 2));
    const cy = Math.min(vh - 2, Math.max(2, r.top + r.height / 2));
    const hit = document.elementFromPoint(cx, cy);
    if (!hit) return;
    if (hit === el || el.contains(hit)) {
      killed.push(String(el.className || el.id || el.tagName).slice(0, 40));
      el.style.setProperty('display', 'none', 'important');
      el.style.setProperty('pointer-events', 'none', 'important');
    }
  });
  return JSON.stringify(killed.slice(0, 8));
})()`;

/** 關掉開啟的東西：Escape → 點空白處 */
const DISMISS_FN = `(() => {
  document.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', code:'Escape', keyCode:27, bubbles:true }));
  document.body.click();
  /* details/summary 要手動收起來 */
  document.querySelectorAll('details[open]').forEach(d => d.open = false);
  return true;
})()`;

/* ============================================================
   主流程
   ============================================================ */
async function probe(slug, maxTriggers) {
  const dir = path.join(CAPTURES, slug);
  const metaPath = path.join(dir, 'meta.json');
  log(`\n${C.b}【${slug}】${C.x}`);
  if (!existsSync(metaPath)) { log(`  ${C.y}⚠ 沒有 meta.json${C.x}`); return null; }

  const meta = JSON.parse(await readFile(metaPath, 'utf8'));
  const url = meta.finalUrl || meta.sourceUrl;
  if (!url) { log(`  ${C.y}⚠ meta 沒有 URL${C.x}`); return null; }

  const port = 9900 + Math.floor(Math.random() * 90);
  const userDir = `/tmp/pi-${slug}-${Date.now()}`;
  const chrome = spawn(CHROME, [
    '--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    '--no-first-run','--disable-extensions','--mute-audio',
    '--window-size=1440,900','about:blank'
  ], { stdio: 'ignore' });

  const found = [];
  const seenPanels = new Set();   // 面板指紋，避免同一個面板重複記錄
  try {
    const wsUrl = await waitCDP(port);
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once:true });
      ws.addEventListener('error', rej, { once:true });
    });
    const send = makeClient(ws);
    const { targetId } = await send('Target.createTarget', { url:'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten:true });

    await send('Page.enable', {}, sessionId);
    await send('Runtime.enable', {}, sessionId);
    await send('Emulation.setDeviceMetricsOverride',
      { width:1440, height:900, deviceScaleFactor:1, mobile:false }, sessionId);

    const goHome = async () => {
      await send('Page.navigate', { url }, sessionId);
      await sleep(3500);
      await send('Runtime.evaluate', { expression: GUARD_FN, returnByValue: true }, sessionId);
      /* 🔴 移除擋點擊的覆蓋層（見 KILL_OVERLAY_FN 的說明）
         沒有這步，TrustArc 這類全頁遮罩會讓每一次點擊都打空。 */
      const { result: k } = await send('Runtime.evaluate',
        { expression: KILL_OVERLAY_FN, returnByValue: true }, sessionId);
      try {
        const killed = JSON.parse(k.value || '[]');
        if (killed.length) log(`  ${C.d}移除 ${killed.length} 個擋點擊的覆蓋層：${killed.slice(0,3).join('、')}${C.x}`);
      } catch {}
      await sleep(500);
    };
    await goHome();

    /* 找候選。
       ⚠ 現代網站的導覽常由 JS 建立，3.5 秒不一定夠 —— Vercel 就時好時壞。
         沒找到就多等幾秒重試，避免把「載入慢」誤判成「沒有互動元件」。

       🔴 捲動全頁收集（2026-08-29 新增）：
         舊版只找首屏，每站只抓到 1-2 個元件 —— 首屏以下的手風琴、FAQ、
         tab、code block 複製鈕全部看不到。現在一屏一屏往下捲，
         每捲一次就收一次，最後回到頂端。 */
    const collectAll = async () => {
      const all = new Map();          // label+tag+docY → trigger（跨屏去重）
      const { result: h } = await send('Runtime.evaluate',
        { expression: 'Math.max(document.body.scrollHeight, document.documentElement.scrollHeight)',
          returnByValue: true }, sessionId);
      const pageH = Math.min(h.value || 900, 40000);   // 上限防禦：無限捲動的站
      const step = 700;                                 // 略小於視窗高，讓相鄰屏有重疊
      const maxScreens = 12;                            // 上限：避免超長頁面跑太久

      for (let i = 0; i < maxScreens; i++) {
        const y = i * step;
        if (i > 0 && y > pageH) break;
        await send('Runtime.evaluate',
          { expression: `window.scrollTo(0, ${y})`, returnByValue: true }, sessionId);
        await sleep(500);            // 等 lazy-load 與進場動畫
        const { result: tr } = await send('Runtime.evaluate',
          { expression: FIND_TRIGGERS_FN, returnByValue: true }, sessionId);
        let found = [];
        try { found = JSON.parse(tr.value); } catch { found = []; }
        for (const t of found) {
          /* 見 push() 裡 sticky 欄位的說明：
             sticky/fixed 用視窗座標當身分，一般元素用文件座標。 */
          const key = t.sticky
            ? `S|${t.tag}|${t.label}|${t.x},${t.y}`
            : `D|${t.tag}|${t.label}|${t.docY}`;
          if (!all.has(key)) all.set(key, t);
        }
      }
      await send('Runtime.evaluate', { expression: 'window.scrollTo(0,0)', returnByValue: true }, sessionId);
      await sleep(300);
      return [...all.values()];
    };

    let triggers = [];
    for (let attempt = 0; attempt < 3; attempt++) {
      triggers = await collectAll();
      if (triggers.length) break;
      await sleep(2500);
    }
    const totalFound = triggers.length;

    /* 🔴 依「可信度」排序後才截斷（2026-08-29）

       踩到什麼：加了 tab／hover 候選之後，ibm 的候選數從 4 暴增到 19，
       但實際抓到的元件**從 1 掉到 0** —— 新加的候選插在前面，
       把原本唯一會成功的那個推到 --max 18 之外。

       **候選變多不等於結果變好；順序決定了誰會被截掉。**
       ARIA 標記是最可靠的訊號，class 名稱次之，
       header/nav button 是猜的、tab/hover 是補充，放最後。 */
    const RANK = {
      'aria-haspopup': 0, 'aria-expanded': 1, 'aria-controls': 2, '<summary>': 3,
      'class/data 名稱': 4, 'tab 逐個切': 5,
      'hover:tooltip 標記': 6, 'header/nav button': 7,
    };
    triggers.sort((a, b) => (RANK[a.why] ?? 9) - (RANK[b.why] ?? 9));
    triggers = triggers.slice(0, maxTriggers);

    if (!triggers.length) {
      /* 同上：找不到觸發器也是有效結果，要寫檔（見下方 !found.length 的說明） */
      log(`  ${C.y}⚠ 找不到互動觸發器${C.x}`);
      await writeJSONAtomic(path.join(dir, 'interactive.json'), { slug, url, found: [], probedAt: new Date().toISOString(),
          note: '已探測，全頁掃描找不到任何互動觸發器（無 aria 標記／無下拉手風琴類 class）' });
      ws.close();
      await send('Target.closeTarget', { targetId }).catch(()=>{});
      return { slug, found: [] };
    }
    log(`  ${C.d}全頁掃到 ${totalFound} 個候選觸發器，取前 ${triggers.length} 個${C.x}`);

    for (const t of triggers) {
      /* 每次都從乾淨狀態開始 —— 上一次的點擊可能改變了頁面 */
      await send('Runtime.evaluate', { expression: DISMISS_FN, returnByValue: true }, sessionId);
      await sleep(400);

      /* 🔴 捲回這個觸發器所在的位置（2026-08-29）
         t.x/t.y 是「當初收集時的視窗座標」，只有在同一個捲動位置才有效。
         先捲到 t.scrollY，座標才對得上，否則會點到別的東西。

         ⚠⚠ sticky/fixed 元素要捲回**頂端**，不是收集時的位置：
         它的座標本來就不隨捲動改變，但頁面狀態會 ——
         ibm 的頂端導覽 aria-haspopup 在非頂端位置點下去沒反應
         （導覽列在捲動後會變成另一種樣子），捲回 0 就正常開啟。 */
      const targetScroll = t.sticky ? 0 : (t.scrollY || 0);
      await send('Runtime.evaluate',
        { expression: `window.scrollTo(0, ${targetScroll})`, returnByValue: true }, sessionId);
      await sleep(450);

      const { result: b } = await send('Runtime.evaluate',
        { expression: SNAPSHOT_FN, returnByValue: true }, sessionId);
      const before = b.value;

      /* 觸發：hover 或點擊。
         用真實滑鼠事件 —— 比 el.click() 更接近使用者行為，
         有些元件只監聽 mousedown 或 pointerdown。

         🔴 hover 分支（2026-08-29）：Tooltip 幾乎都是 hover 出現，
            舊版只點不 hover，所以 15 站幾乎沒抓到 tooltip。
            hover 只送 mouseMoved，不按下 —— 按下反而會讓某些 tooltip 消失。 */
      try {
        if (t.hover) {
          // 先移到別處，確保待會的移入是一次真正的 mouseenter
          await send('Input.dispatchMouseEvent',
            { type: 'mouseMoved', x: 5, y: 5, button: 'none' }, sessionId);
          await sleep(150);
          await send('Input.dispatchMouseEvent',
            { type: 'mouseMoved', x: t.x, y: t.y, button: 'none' }, sessionId);
          await sleep(200);
          // 再送一次：有些實作要滑鼠在元素內移動才觸發
          await send('Input.dispatchMouseEvent',
            { type: 'mouseMoved', x: t.x + 1, y: t.y + 1, button: 'none' }, sessionId);
        } else {
          for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
            await send('Input.dispatchMouseEvent', {
              type, x: t.x, y: t.y, button: 'left',
              clickCount: type === 'mouseMoved' ? 0 : 1
            }, sessionId);
          }
        }
      } catch { continue; }
      await sleep(t.hover ? 900 : 700);   // tooltip 常有延遲出現，等久一點

      /* 🔴 座標點擊失敗時，退回用「元素本身」派送事件（2026-08-30）

         ibm 那顆 aria-haspopup 卡了四輪，根因不是任何一個過濾條件 ——
         實測（不是推測）：
           el.click()                  → aria-expanded 變 true、面板出現 ✅
           elementFromPoint().click()  → 點到的是另一個 DIV，沒反應 ❌
         它是 Web Component（outerHTML 帶 part="earth-l0-icon"），
         **CDP 用座標派送會被 shadow DOM 內的子元素攔截**。

         前四輪都在猜「哪個條件擋住了它」，方向從一開始就錯了。
         這裡不改任何過濾條件，只在座標點擊沒造成變化時補一次
         元素層級的觸發 —— 兩種方式都試過才算真的沒反應。 */
      if (!t.hover) {
        const { result: chk } = await send('Runtime.evaluate', {
          expression: `(() => {
            const el = document.elementFromPoint(${t.x}, ${t.y});
            return JSON.stringify({ n: document.querySelectorAll('*').length,
                                    exp: document.querySelectorAll('[aria-expanded="true"]').length });
          })()`, returnByValue: true }, sessionId);
        let unchanged = false;
        try {
          const c = JSON.parse(chk.value);
          unchanged = c.exp === 0;
        } catch {}
        if (unchanged) {
          await send('Runtime.evaluate', {
            expression: `(() => {
              /* 依收集時的座標找回那顆元素：優先用 aria/role 特徵比對，
                 因為 elementFromPoint 拿到的可能是它的子元素。 */
              let el = document.elementFromPoint(${t.x}, ${t.y});
              if (!el) return 'no-el';
              const trig = el.closest('[aria-haspopup],[aria-expanded],[aria-controls],[role="button"],button,summary') || el;
              for (const ev of ['pointerdown','mousedown','pointerup','mouseup','click']) {
                trig.dispatchEvent(new MouseEvent(ev, { bubbles: true, cancelable: true, composed: true }));
              }
              if (typeof trig.click === 'function') trig.click();
              return 'retried';
            })()`, returnByValue: true }, sessionId).catch(() => {});
          await sleep(700);
        }
      }

      const { result: n } = await send('Runtime.evaluate',
        { expression: CAPTURE_NEW_FN(before, t.x, t.y), returnByValue: true }, sessionId);
      const res = JSON.parse(n.value);

      if (res.found > 0 && res.items.length) {
        const it = res.items[0];
        /* 判斷類型。
           ⚠ 不能只看寬度：Vercel 的導覽下拉是「滿版」的（1440 寬），
             但它貼在 header 下方，不是 Modal。

           🔴 也不能用「相對於視窗的 y」（2026-08-29 修）：
             改成全頁捲動後，同一個面板在不同捲動位置量到的 box.y 不同
             （@y485 / @y-215），`nearTop = box.y < 200` 因此翻面，
             同一個面板被判成兩種 kind → 指紋不同 → 逃過去重、重複輸出。

             **位置從 kind 這條路徑滲回了指紋**，是同一個 bug 的第三種形狀
             （前兩種：指紋直接含 y、去重鍵含 docY）。

           **正解：用「相對於觸發器」的位置。**
           面板貼在按鈕下方這件事，跟頁面捲到哪裡無關 —— 那才是它的身分。 */
        const kind = (() => {
          const vh = 900, vw = 1440;
          const tallRatio = it.box.h / vh;
          /* 面板頂端與觸發器的垂直距離：小 = 貼著觸發器 = 下拉／popover */
          const dyFromTrigger = Math.abs(it.box.y - t.y);
          const nearTrigger = dyFromTrigger < 260;

          if (it.style.position === 'fixed' && tallRatio > 0.6) return 'Modal / 全螢幕覆蓋';
          if (it.style.position === 'fixed' && it.box.x < 40 && it.box.w > vw * 0.9 && !nearTrigger)
            return 'Drawer / 底部面板';
          if (it.box.h < 60 && it.box.w < 320) return 'Tooltip';
          /* 貼著觸發器 + 高度不高 = 導覽下拉，即使滿版也是 */
          if (nearTrigger && tallRatio < 0.5) return 'Dropdown / 導覽面板';
          if (it.style.position === 'absolute' || it.style.position === 'fixed')
            return 'Dropdown / Popover';
          return '展開內容（手風琴）';
        })();

        /* ⚠ 去重：同一個面板可能被多個觸發器開啟（Linear 的 Product / Resources
           共用同一個下拉容器）。

           ⚠⚠ 指紋**不能含位置**（2026-08-29 實測）：
           改成全頁捲動後，同一個下拉在不同捲動位置的 box.y 不同
           （@y824 / @y-374 / @y-173…），舊指紋含 y 就逃過去重。
           **同一個面板的身分是「長什麼樣」，不是「當時在畫面哪裡」。**
           ⚠⚠⚠ 指紋也**不能太細**：一度把 background/radius/shadow 全放進去，
           那些值在不同捲動位置量到時有微小差異，指紋越詳細越容易漏。
           **最終：尺寸 + 類型就夠了，樣式細節是雜訊不是身分。**

           🔴🔴 **最後一個坑：log 印在去重之前**（同日第四次修，也是最蠢的一次）
           前面三次修完後畫面上「還是重複」，我又去改 kind 的判斷邏輯 ——
           但實際上**去重一直是對的**，只是輸出印在判斷之前，
           被擋掉的項目也照印。加了 DEBUG_FP 印出 seen=true/false 才發現。

           **教訓：畫面上看到的重複，不代表資料重複。
           修之前先確認「壞的是資料還是顯示」，否則會修一個不存在的 bug。** */
        const fp = `${kind}|${it.box.w}x${it.box.h}`;
        if (process.env.DEBUG_FP) console.log(`      [fp] ${fp} seen=${seenPanels.has(fp)}`);
        if (seenPanels.has(fp)) continue;    // 重複的直接跳過，連 log 都不印
        seenPanels.add(fp);

        log(`  ${C.g}✓${C.x} ${t.label.padEnd(20)} ${C.b}${kind}${C.x} ${C.d}${it.box.w}×${it.box.h} @y${it.box.y}${C.x}`);
        const s = it.style;
        const bits = [];
        if (s.background !== 'transparent') bits.push(`底 ${s.background}`);
        if (s.radius && s.radius !== '0px') bits.push(`圓角 ${s.radius}`);
        if (s.shadow) bits.push(`陰影 ${s.shadow}`);
        if (s.border) bits.push(`邊框 ${s.border}`);
        if (s.backdropFilter) bits.push(`backdrop ${s.backdropFilter}`);
        if (s.zIndex !== 'auto') bits.push(`z ${s.zIndex}`);
        if (s.animation) bits.push(`動畫 ${s.animation}`);
        if (bits.length) log(`      ${C.d}${bits.join('  ')}${C.x}`);

        found.push({ trigger: t.label, why: t.why, kind, ...it });

        /* 🔴 第二層互動（2026-08-29 新增，見 FIND_INNER_FN 的說明）
           面板還開著的此刻，在它範圍內找可以再點的東西並點下去。
           抓次選單、tab 切換後的內容、選中態 —— 舊版點開一層就結束了。

           ⚠ 只做一層（第二層），不遞迴：
             再往下的收益遞減，而每多一層時間就翻倍。 */
        try {
          const { result: inner } = await send('Runtime.evaluate',
            { expression: FIND_INNER_FN(it.box), returnByValue: true }, sessionId);
          const innerTriggers = JSON.parse(inner.value || '[]');
          if (innerTriggers.length) {
            log(`      ${C.d}↳ 面板內找到 ${innerTriggers.length} 個可再點的${C.x}`);
          }
          for (const inn of innerTriggers.slice(0, 3)) {
            const { result: b2 } = await send('Runtime.evaluate',
              { expression: SNAPSHOT_FN, returnByValue: true }, sessionId);
            for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) {
              await send('Input.dispatchMouseEvent', {
                type, x: inn.x, y: inn.y, button: 'left',
                clickCount: type === 'mouseMoved' ? 0 : 1
              }, sessionId);
            }
            await sleep(600);
            const { result: n2 } = await send('Runtime.evaluate',
              { expression: CAPTURE_NEW_FN(b2.value, inn.x, inn.y), returnByValue: true }, sessionId);
            const r2 = JSON.parse(n2.value);
            if (!r2.found || !r2.items.length) continue;
            const i2 = r2.items[0];
            const kind2 = inn.role === 'tab' ? 'Tab 切換內容'
                        : i2.box.h < 60 && i2.box.w < 320 ? 'Tooltip（第二層）'
                        : '次選單 / 面板內展開';
            const fp2 = `L2|${kind2}|${i2.box.w}x${i2.box.h}`;
            if (seenPanels.has(fp2)) continue;
            seenPanels.add(fp2);
            log(`      ${C.g}↳✓${C.x} ${inn.label.padEnd(18)} ${C.b}${kind2}${C.x} ${C.d}${i2.box.w}×${i2.box.h}${C.x}`);
            found.push({ trigger: `${t.label} › ${inn.label}`, why: `L2:${inn.role}`,
                         kind: kind2, level: 2, ...i2 });
          }
        } catch { /* 第二層失敗不影響第一層的結果 */ }
      }

      /* 頁面被導走就回來 */
      const { result: cur } = await send('Runtime.evaluate',
        { expression: 'location.href', returnByValue: true }, sessionId);
      if (cur.value !== url && !cur.value.startsWith(url + '#')) await goHome();
    }

    ws.close();
    await send('Target.closeTarget', { targetId }).catch(()=>{});
  } catch (e) {
    log(`  ${C.r}✗ ${e.message}${C.x}`);
  } finally {
    chrome.kill('SIGKILL');
  }

  /* 🔴 「跑過但沒東西」也要寫檔（2026-08-29）

     舊版在「找不到觸發器」或「沒抓到元件」時直接 return null，不寫檔 ——
     結果 probe-all --check 每次都說這些站缺 interactive.json，
     **永遠補不完，而且看不出到底是沒跑過還是真的沒有。**

     「跑過但沒東西」是有效結果，不是失敗。寫進去並標明原因。 */
  if (!found.length) {
    log(`  ${C.y}沒有抓到互動後才出現的元件${C.x}`);
    log(`    ${C.d}可能是：純靜態頁、元件用 CSS :hover 實作、或需要更複雜的觸發${C.x}`);
    await writeJSONAtomic(path.join(dir, 'interactive.json'), { slug, url, found: [], probedAt: new Date().toISOString(),
        note: '已探測，未發現互動後才出現的元件（純靜態頁／CSS :hover 實作／需更複雜觸發）' });
    return { slug, found: [] };
  }

  /* 彙整 */
  const kinds = {};
  found.forEach(f => { kinds[f.kind] = (kinds[f.kind] || 0) + 1; });
  log(`  ${C.b}共 ${found.length} 個：${C.x}${Object.entries(kinds).map(([k,v]) => `${k}×${v}`).join('  ')}`);

  await writeJSONAtomic(path.join(dir, 'interactive.json'),
    { slug, url, found, probedAt: new Date().toISOString() });
  return { slug, found };
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
const mi = args.indexOf('--max');
/* ⚠ 2026-08-29 從 8 提高到 18：改成全頁捲動收集後，候選數量大增，
   維持 8 會把首屏以下新找到的元件全部截掉，等於白改。 */
const maxTriggers = mi >= 0 ? +args[mi+1] : 18;
const slugs = args.filter((a, i) => !a.startsWith('--') && (mi < 0 || i !== mi + 1));

if (!slugs.length) {
  log('用法：node probe-interactive.mjs <slug> [--max 8]');
  log('⚠ 這支會實際連網並點擊頁面元素');
  process.exit(1);
}

log(`${C.b}probe-interactive${C.x} ${C.d}— ${slugs.length} 站，每站最多點 ${maxTriggers} 個${C.x}`);
for (const s of slugs) await probe(s, maxTriggers);
log(`\n${C.d}結果寫入 captures/<slug>/interactive.json${C.x}`);
