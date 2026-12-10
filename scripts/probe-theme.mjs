#!/usr/bin/env node
/**
 * probe-theme.mjs — 抓出網站的深色/淺色雙主題
 *
 * 為什麼需要這支：
 *   capture.mjs 只抓「當下那一套」配色。但很多站有雙主題，
 *   而 design system 需要兩套色票才完整 —— 少了一套，
 *   做出來的 bundle 只能用在單一情境。
 *
 * 三種切換機制，依序嘗試：
 *   1. prefers-color-scheme  → CDP Emulation.setEmulatedMedia 直接切
 *   2. [data-theme] / .dark  → 找出頁面實際用的屬性再切
 *   3. localStorage 旗標     → 設定後重載
 *
 * ⚠ 「有沒有雙主題」不能只看有沒有 @media (prefers-color-scheme)。
 *   很多站宣告了但兩套值一樣（框架預設帶進來的空殼）。
 *   要實際切換後比對色值才算數。
 *
 * 用法：node probe-theme.mjs <slug> [...]｜--all
 */

import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeJSONAtomic } from './_write-json.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CAPTURES = path.join(ROOT, 'captures');
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const C = { g:'\x1b[32m', y:'\x1b[33m', r:'\x1b[31m', d:'\x1b[2m', b:'\x1b[1m', x:'\x1b[0m' };
const log = (...a) => console.log(...a);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (r.ok) return (await r.json()).webSocketDebuggerUrl;
    } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}

function client(ws) {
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

/* ---------- 靜態偵測：頁面用哪種切換機制 ---------- */
function detectMechanism(css, html) {
  const out = { prefersColorScheme: false, attrs: [], classes: [], storageKeys: [] };

  out.prefersColorScheme = /@media[^{]*prefers-color-scheme\s*:\s*dark/.test(css);

  /* [data-theme="dark"] / [data-mode="dark"] / [data-color-scheme] 之類 */
  for (const m of css.matchAll(/\[([\w-]*(?:theme|mode|scheme|appearance)[\w-]*)\s*[~^|*$]?=\s*["']?(dark|night|black)["']?\]/gi)) {
    const entry = `${m[1]}="${m[2]}"`;
    if (!out.attrs.includes(entry)) out.attrs.push(entry);
  }

  /* .dark / .dark-theme / .theme-dark / .night 這類 class
     ⚠ 命名變體很多，實測遇過：
       .dark          Tailwind 預設
       .dark-theme    Vercel（後綴式）
       .theme-dark    前綴式
     所以前後綴都要接受。也順便收 light 版，因為有些站是
     「淺色才加 class、深色是預設」的相反寫法。 */
  for (const m of css.matchAll(
      /(?:^|[\s,{}>+~(])\.((?:theme-)?(?:dark|light|night)(?:-theme|-mode)?)(?![\w-])/gi)) {
    const c = m[1];
    if (!out.classes.includes(c)) out.classes.push(c);
  }

  /* html 標籤上現有的 class，也可能就是主題旗標 */
  const htmlTag = (html.match(/<html[^>]*>/i) || [''])[0];
  for (const m of htmlTag.matchAll(/([\w-]*(?:dark|light|night)[\w-]*)/gi)) {
    const c = m[1];
    if (/theme|mode|dark|light|night/i.test(c) && !out.classes.includes(c) && c.length < 24)
      out.classes.push(c);
  }

  /* localStorage 旗標（從 inline script 找） */
  for (const m of html.matchAll(/localStorage\.(?:getItem|setItem)\(\s*['"]([\w-]*(?:theme|mode|scheme)[\w-]*)['"]/gi)) {
    if (!out.storageKeys.includes(m[1])) out.storageKeys.push(m[1]);
  }

  return out;
}

/* ---------- 取樣：目前這一套配色長什麼樣 ---------- */
const SAMPLE_FN = `(() => {
  /* 🔴 2026-11-20（masterdev-links）：computed 色值可能是 oklch()／lab()／color(srgb …)，
     下面兩支只認 rgb() ⇒ lum 回 null、lumDelta 恆 0 ⇒ 用 light-dark() 的雙主題站被判成單一主題。
     G-39：非 rgb 的先交給瀏覽器（canvas 畫一個像素讀回）轉成 rgba() 再走原本的路。rgb() 原樣不動（既有結果不變）。 */
  const _cv = document.createElement('canvas'); _cv.width = _cv.height = 1;
  const _cx = _cv.getContext('2d', { willReadFrequently: true });
  const norm = (c) => {
    const s = String(c).trim();
    if (!s || /^rgba?\\(/i.test(s) || s === 'transparent') return s;
    if (!/^(oklch|oklab|lab|lch|color|hsl|hwb)\\(/i.test(s)) return s;
    _cx.clearRect(0, 0, 1, 1); _cx.fillStyle = 'rgba(0,0,0,0)'; _cx.fillStyle = s; _cx.fillRect(0, 0, 1, 1);
    const d = _cx.getImageData(0, 0, 1, 1).data;
    return 'rgba(' + d[0] + ', ' + d[1] + ', ' + d[2] + ', ' + (Math.round(d[3] / 255 * 1000) / 1000) + ')';
  };
  const hex = (c0) => {
    const c = norm(c0);
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return c;
    const p = m[1].split(',').map(s => parseFloat(s));
    if (p.length > 3 && p[3] === 0) return 'transparent';
    return '#' + p.slice(0,3).map(v => Math.round(v).toString(16).padStart(2,'0')).join('').toUpperCase();
  };
  const lum = (c0) => {
    const c = norm(c0);
    const m = String(c).match(/rgba?\\(([^)]+)\\)/);
    if (!m) return null;
    const [r,g,b] = m[1].split(',').map(s => parseFloat(s)/255);
    const f = v => v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4);
    return .2126*f(r) + .7152*f(g) + .0722*f(b);
  };

  /* 真正的視覺底色：body 可能透明或被子層蓋住。
     ⚠ terminal.shop 的 body 和 html 都是 transparent，
        底色其實畫在覆蓋滿版的子層 div 上。
        只看 body/html 會回傳 'transparent'，對比算不出來。 */
  const bodyS = getComputedStyle(document.body);
  const alpha0 = (c) => {
    const s = String(c).trim();
    if (s === 'transparent' || !s) return true;
    if (s.slice(0,5).toLowerCase() === 'rgba(') {
      const parts = s.slice(5, s.indexOf(')')).split(',');
      return parts.length >= 4 && parseFloat(parts[3]) === 0;
    }
    return false;
  };

  let bg = bodyS.backgroundColor, from = 'body';
  if (alpha0(bg)) {
    const hs = getComputedStyle(document.documentElement);
    if (!alpha0(hs.backgroundColor)) { bg = hs.backgroundColor; from = 'html'; }
  }
  /* 還是透明 → 找覆蓋視窗 55% 以上、且真的畫了背景的最外層元素。
     ⚠ 必須排除「存在但看不見」的滿版元素，跟 capture.mjs 同一套規則：
       kinfolk  div.MiniCart--overlay  購物車遮罩（關閉狀態）
       mailchimp div.iaNav__overlay    導覽遮罩 rgba(0,0,0,0.3)
     漏掉任何一道都會算出「白底黑字對比 1」的假數字。 */
  if (alpha0(bg)) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const pageH = Math.max(
      document.documentElement.scrollHeight, document.body.scrollHeight, vh);
    let best = null, bestDepth = Infinity;
    for (const el of document.querySelectorAll('body *')) {
      const s2 = getComputedStyle(el);
      if (s2.display === 'none' || s2.visibility === 'hidden') continue;
      if (parseFloat(s2.opacity) < 0.95) continue;
      /* ⚠ 滿版 hero ≠ 頁面底色（跟 capture.mjs 同一套規則）。
         codedex 首屏是整片像素天空，覆蓋 100% 視窗但只是 hero。
         高度不到整頁 25% 的就是 section，不是頁面的底。 */
      if (pageH > vh * 1.5 && s2.position !== 'fixed' && s2.position !== 'sticky') {
        if (el.getBoundingClientRect().height < pageH * 0.25) continue;
      }
      const c = s2.backgroundColor;
      if (alpha0(c)) continue;
      /* 半透明背景色不能當底色（元素 opacity 是 1，上面那條擋不掉） */
      const cs = String(c).trim();
      if (cs.slice(0,5).toLowerCase() === 'rgba(') {
        const parts = cs.slice(5, cs.indexOf(')')).split(',');
        if (parts.length >= 4 && parseFloat(parts[3]) < 0.95) continue;
      }
      /* 被 transform 移出畫面的抽屜／側欄 */
      if (s2.transform && s2.transform.indexOf('matrix') === 0) {
        const inner = s2.transform.slice(s2.transform.indexOf('(') + 1, s2.transform.indexOf(')'));
        const m = inner.split(',').map(v => parseFloat(v.trim()));
        if (m.length >= 6 && (Math.abs(m[4]) > vw * 0.5 || Math.abs(m[5]) > vh * 0.5)) continue;
      }
      const r = el.getBoundingClientRect();
      if (r.width * r.height < vw * vh * 0.55) continue;
      let d = 0, n = el;
      while ((n = n.parentElement)) d++;
      if (d < bestDepth) { bestDepth = d; best = { c, el }; }
    }
    if (best) { bg = best.c; from = 'child-layer'; }
  }

  /* 🔴 2026-09-19：還是透明 → 直接問「使用者那一點看到什麼顏色」。
     webawesome.com 的底色畫在自訂元素 <wa-page> 上，前面那輪
     面積／高度門檻擋掉它，於是回傳 transparent、雙主題判定整個失效
     （capture.mjs 用另一套 depth walk 抓到 rgb(16,18,25)，能力沒跨過來＝G-12）。
     elementFromPoint 沿祖先鏈往上找第一個不透明背景，是最貼近實際觀感的量法。 */
  if (alpha0(bg)) {
    const vw = window.innerWidth, vh = window.innerHeight;
    const pts = [[vw*0.5, vh*0.5], [vw*0.15, vh*0.75], [vw*0.85, vh*0.75],
                 [vw*0.5, vh*0.9], [vw*0.5, vh*0.2]];
    const tally = new Map();
    for (const [x, y] of pts) {
      let el = document.elementFromPoint(x, y);
      while (el) {
        const c = getComputedStyle(el).backgroundColor;
        if (!alpha0(c)) {
          const cs = String(c).trim();
          let semi = false;
          if (cs.slice(0,5).toLowerCase() === 'rgba(') {
            const parts = cs.slice(5, cs.indexOf(')')).split(',');
            semi = parts.length >= 4 && parseFloat(parts[3]) < 0.95;
          }
          if (!semi) { tally.set(c, (tally.get(c) || 0) + 1); break; }
        }
        el = el.parentElement;
      }
    }
    const win = [...tally.entries()].sort((a,b) => b[1]-a[1])[0];
    if (win) { bg = win[0]; from = 'point-sample'; }
  }

  /* 面積前幾大的背景色 */
  const area = new Map();
  for (const el of document.querySelectorAll('body *')) {
    const r = el.getBoundingClientRect();
    if (r.width < 40 || r.height < 20) continue;
    const c = getComputedStyle(el).backgroundColor;
    if (alpha0(c)) continue;
    area.set(c, (area.get(c) || 0) + r.width * r.height);
  }
  const tops = [...area.entries()].sort((a,b) => b[1]-a[1]).slice(0,5).map(e => hex(e[0]));

  /* 文字色：body 的 color 常常是沒被用到的繼承值。
     ⚠ terminal.shop 是黑底，body.color 也是黑 —— 實際文字都畫在子元素上。
        和底色幾乎相同時，改用「實際有文字的元素」統計出的主要文字色。 */
  let ink = bodyS.color;
  const sameAsBg = hex(ink) === hex(bg);
  if (sameAsBg) {
    const tally = new Map();
    for (const el of document.querySelectorAll('p,span,a,li,h1,h2,h3,h4,td,label,button')) {
      const t = el.textContent;
      if (!t || !t.trim() || t.trim().length < 2) continue;
      if (el.children.length) continue;              // 只看葉節點，避免重複計數
      const r = el.getBoundingClientRect();
      if (r.width < 8 || r.height < 6) continue;
      const c = getComputedStyle(el).color;
      if (alpha0(c)) continue;
      tally.set(c, (tally.get(c) || 0) + t.trim().length);
    }
    const best = [...tally.entries()].sort((a,b) => b[1]-a[1])[0];
    if (best && hex(best[0]) !== hex(bg)) ink = best[0];
  }

  /* CSS 變數裡的色值（雙主題通常靠變數切換）
     🔴 2026-09-19：這裡與 capture.mjs 犯同一個錯（G-12）——
     ① 不遞迴 @layer / @media，② 選擇器判準接不住 :where(:root)。
     webawesome 因此 varCount: 0，而雙主題正是靠這些變數切換，
     於是「有沒有換主題」失去了最主要的證據來源。 */
  const rootVars = {};
  try {
    const ROOT_SEL = /(^|[\\s,])(:root\\b|html\\b|body\\b)|:where\\s*\\(\\s*:root|\\[data-theme|\\[data-scheme|\\.dark\\b|\\.light\\b|\\.wa-(light|dark|invert)\\b/;
    const walk = (rules, depth) => {
      if (!rules || depth > 6) return;
      for (const r of rules) {
        let inner = null; try { inner = r.cssRules; } catch {}
        if (inner && inner.length) walk(inner, depth + 1);
        if (!r.style || !r.selectorText) continue;
        if (!ROOT_SEL.test(r.selectorText)) continue;
        for (const p of r.style) {
          if (p.startsWith('--') && /#|rgb|hsl|oklch|oklab|color-mix|light-dark/.test(r.style.getPropertyValue(p)))
            rootVars[p] = r.style.getPropertyValue(p).trim();
        }
      }
    };
    for (const sheet of document.styleSheets) {
      let rules; try { rules = sheet.cssRules; } catch { continue; }
      walk(rules, 0);
    }
  } catch {}

  return JSON.stringify({
    bg: hex(bg), bgFrom: from,
    ink: hex(ink),
    lum: lum(bg),
    isDark: lum(bg) != null && lum(bg) < 0.4,
    topBackgrounds: tops,
    varCount: Object.keys(rootVars).length,
    vars: rootVars
  });
})()`;

async function sample(send, sid) {
  const { result } = await send('Runtime.evaluate',
    { expression: SAMPLE_FN, returnByValue: true }, sid);
  return JSON.parse(result.value);
}

/** 兩套配色差多少 */
function themeDiff(a, b) {
  if (!a || !b) return null;
  const bgChanged = a.bg !== b.bg;
  const inkChanged = a.ink !== b.ink;
  const lumDelta = (a.lum != null && b.lum != null) ? Math.abs(a.lum - b.lum) : 0;
  const varsChanged = Object.keys(a.vars).filter(k => a.vars[k] !== b.vars[k]);
  return {
    bgChanged, inkChanged, lumDelta: +lumDelta.toFixed(3),
    varsChanged: varsChanged.length,
    /* 亮度差 0.2 以上 = 真的是兩套主題，不是微調 */
    real: lumDelta >= 0.2 || (bgChanged && varsChanged.length >= 3)
  };
}

async function probe(slug, port) {
  const dir = path.join(CAPTURES, slug);
  const pagePath = path.join(dir, 'page.html');
  const cssPath = path.join(dir, 'styles.css');

  log(`\n${C.b}【${slug}】${C.x}`);
  if (!existsSync(pagePath)) { log(`  ${C.y}⚠ 沒有 page.html${C.x}`); return null; }

  const css = existsSync(cssPath) ? await readFile(cssPath, 'utf8') : '';
  const html = await readFile(pagePath, 'utf8');
  const mech = detectMechanism(css, html);

  const hints = [];
  if (mech.prefersColorScheme) hints.push('prefers-color-scheme');
  if (mech.attrs.length) hints.push(`屬性 ${mech.attrs.slice(0,3).join(' / ')}`);
  if (mech.classes.length) hints.push(`class .${mech.classes.slice(0,3).join(' .')}`);
  if (mech.storageKeys.length) hints.push(`localStorage ${mech.storageKeys.join(', ')}`);

  log(hints.length ? `  ${C.d}偵測到：${hints.join('｜')}${C.x}`
                   : `  ${C.d}沒有偵測到主題切換機制${C.x}`);

  const userDir = `/tmp/pt-${slug}-${Date.now()}`;
  const chrome = spawn(CHROME, [
    '--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    '--no-first-run','--disable-extensions','--allow-file-access-from-files',
    '--window-size=1280,900','about:blank'
  ], { stdio: 'ignore' });

  try {
    const wsUrl = await waitCDP(port);
    const ws = new WebSocket(wsUrl);
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once:true });
      ws.addEventListener('error', rej, { once:true });
    });
    const send = client(ws);
    const { targetId } = await send('Target.createTarget', { url:'about:blank' });
    const { sessionId } = await send('Target.attachToTarget', { targetId, flatten:true });

    await send('Page.enable', {}, sessionId);

    /* 🔴 只擋「會掛住頁面」的第三方，不要一律擋全部（2026-09-09）。

       起因：monocle 有 187 個外部 script（Cookiebot / Klaviyo / GTM），
       以 file:// 開啟時瀏覽器仍會去連它們，頁面永遠不 ready，
       Runtime.evaluate 一律逾時 —— 看起來像「量測太慢」，實際是
       「從來沒載完」，調大 timeout 沒有用。

       🔴 但第一版寫成擋 http://* 與 https://* 全部，**造成回歸**：
       omnira-home 的外部資源是 framerusercontent 的**字型與資產**，
       擋掉後字型 fallback、行高改變，1440px 的欄數從 3 變 2，
       有效斷點整個消失（status: ok → no-effective-breakpoint）。
       ⚠ 這是回歸不是改善 —— 靠全庫比對才抓到（G-16 附帶條款）。

       判準：**擋追蹤與同意管理，不擋字型與圖片。**
       前者只會拖慢與掛住，後者會改變版面量測結果。 */
    const BLOCKED_HOSTS = [
      '*cookiebot.com*', '*cookielaw.org*', '*onetrust.com*', '*trustarc.com*',
      '*klaviyo.com*', '*googletagmanager.com*', '*google-analytics.com*',
      '*doubleclick.net*', '*facebook.net*', '*hotjar.com*', '*segment.*',
      '*cxense.com*', '*sentry.io*', '*intercom.*', '*hubspot.com*',
      '*.wp.com*'
    ];
    await send('Network.enable', {}, sessionId);
    await send('Network.setBlockedURLs', { urls: BLOCKED_HOSTS }, sessionId);

    await send('Emulation.setDeviceMetricsOverride',
      { width:1280, height:900, deviceScaleFactor:1, mobile:false }, sessionId);
    await send('Page.navigate', { url:`file://${pagePath}` }, sessionId);
    await sleep(2500);

    /* 注入 styles.css（page.html 常常沒帶樣式） */
    if (css) {
      await send('Runtime.evaluate', {
        expression: `(() => { const s=document.createElement('style');
          s.textContent=${JSON.stringify(css)}; document.head.appendChild(s); })()`,
        returnByValue: true
      }, sessionId);
      await sleep(600);
    }

    const results = {};

    /* --- 方法 1：prefers-color-scheme --- */
    for (const scheme of ['light', 'dark']) {
      await send('Emulation.setEmulatedMedia',
        { features: [{ name:'prefers-color-scheme', value: scheme }] }, sessionId);
      await sleep(500);
      results[`media-${scheme}`] = await sample(send, sessionId);
    }
    let d = themeDiff(results['media-light'], results['media-dark']);
    let method = null, light = null, dark = null;
    if (d && d.real) {
      method = 'prefers-color-scheme';
      light = results['media-light']; dark = results['media-dark'];
    }

    /* --- 方法 2：屬性 / class ---

       ⚠ 關鍵：頁面抓取當下可能「已經」是深色（vercel、linear 都是）。
         這時只會「加」屬性是切不動的 —— 值本來就在那裡。
         必須先讀出 html 上現有的狀態，兩個方向都試：
           已有 data-theme="dark" → 改成 "light" 或整個移除
           什麼都沒有            → 加上 "dark"
    */
    if (!method && (mech.attrs.length || mech.classes.length)) {
      await send('Emulation.setEmulatedMedia', { features: [] }, sessionId);
      await sleep(300);
      const base = await sample(send, sessionId);

      /* 讀出 html 目前的屬性與 class */
      const { result: cur } = await send('Runtime.evaluate', {
        expression: `JSON.stringify({
          attrs: Object.fromEntries([...document.documentElement.attributes].map(a => [a.name, a.value])),
          classes: [...document.documentElement.classList]
        })`, returnByValue: true
      }, sessionId);
      const state = JSON.parse(cur.value);

      /* 產生候選操作：每個都是 (設定, 還原) 的 JS 片段 */
      const ops = [];
      for (const attr of mech.attrs) {
        const [k, raw] = attr.split('=');
        const darkVal = raw.replace(/"/g, '');
        const existing = state.attrs[k];
        if (existing === darkVal) {
          /* 目前是深色 → 試著切淺色，以及整個拿掉 */
          ops.push({ label:`[${k}="light"]`,
            set:`document.documentElement.setAttribute(${JSON.stringify(k)},'light')`,
            undo:`document.documentElement.setAttribute(${JSON.stringify(k)},${JSON.stringify(darkVal)})` });
          ops.push({ label:`移除 [${k}]`,
            set:`document.documentElement.removeAttribute(${JSON.stringify(k)})`,
            undo:`document.documentElement.setAttribute(${JSON.stringify(k)},${JSON.stringify(darkVal)})` });
        } else {
          ops.push({ label:`[${attr}]`,
            set:`document.documentElement.setAttribute(${JSON.stringify(k)},${JSON.stringify(darkVal)})`,
            undo:existing == null
              ? `document.documentElement.removeAttribute(${JSON.stringify(k)})`
              : `document.documentElement.setAttribute(${JSON.stringify(k)},${JSON.stringify(existing)})` });
        }
      }
      for (const cls of mech.classes) {
        const has = state.classes.includes(cls);
        ops.push({ label: has ? `移除 .${cls}` : `加上 .${cls}`,
          set:`document.documentElement.classList.${has?'remove':'add'}(${JSON.stringify(cls)})`,
          undo:`document.documentElement.classList.${has?'add':'remove'}(${JSON.stringify(cls)})` });
      }

      for (const op of ops) {
        await send('Runtime.evaluate', { expression: op.set, returnByValue: true }, sessionId);
        await sleep(450);
        const after = await sample(send, sessionId);
        const dd = themeDiff(base, after);
        if (dd && dd.real) {
          method = op.label;
          light = base.isDark ? after : base;
          dark  = base.isDark ? base : after;
          break;
        }
        await send('Runtime.evaluate', { expression: op.undo, returnByValue: true }, sessionId);
        await sleep(200);
      }
    }

    ws.close();
    await send('Target.closeTarget', { targetId }).catch(()=>{});

    /* --- 輸出 --- */
    if (!method) {
      const only = results['media-light'];
      log(`  ${C.y}單一主題${C.x} ${C.d}底色 ${only.bg}／文字 ${only.ink}${C.x}`);
      if (mech.prefersColorScheme)
        log(`    ${C.d}⚠ CSS 有 prefers-color-scheme 宣告，但實測兩套值相同${C.x}`);
      const out = { slug, dualTheme:false, mechanism:mech, theme:only,
        probedAt: new Date().toISOString() };
      await writeJSONAtomic(path.join(dir,'theme-modes.json'), out);
      return out;
    }

    log(`  ${C.g}✓ 雙主題${C.x} ${C.d}（切換方式：${method}）${C.x}`);
    log(`    淺色  底 ${light.bg}  文字 ${light.ink}`);
    log(`    深色  底 ${dark.bg}  文字 ${dark.ink}`);
    const changed = Object.keys(light.vars).filter(k => light.vars[k] !== dark.vars[k]);
    if (changed.length) {
      log(`    ${C.d}${changed.length} 個 CSS 變數跟著換，前幾個：${C.x}`);
      changed.slice(0,5).forEach(k =>
        log(`      ${C.d}${k}: ${light.vars[k]} → ${dark.vars[k]}${C.x}`));
    }

    const out = { slug, dualTheme:true, method, mechanism:mech, light, dark,
                  changedVars: changed.map(k => ({ name:k, light:light.vars[k], dark:dark.vars[k] })),
                  probedAt: new Date().toISOString() };
    await writeJSONAtomic(path.join(dir,'theme-modes.json'), out);
    return out;

  } catch (e) {
    log(`  ${C.r}✗ ${e.message}${C.x}`);
    return null;
  } finally {
    chrome.kill('SIGKILL');
  }
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
let slugs = args.filter(a => !a.startsWith('--'));
if (args.includes('--all') || !slugs.length) {
  const d = await readdir(CAPTURES, { withFileTypes: true });
  slugs = d.filter(x => x.isDirectory()).map(x => x.name).sort();
}

log(`${C.b}probe-theme${C.x} ${C.d}— ${slugs.length} 份${C.x}`);
let port = 9700, dual = 0;
for (const s of slugs) {
  const r = await probe(s, port++);
  if (r && r.dualTheme) dual++;
}
log(`\n${C.b}${dual}/${slugs.length}${C.x} 有雙主題`);
log(`${C.d}結果寫入 captures/<slug>/theme-modes.json${C.x}`);
