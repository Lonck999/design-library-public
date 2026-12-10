#!/usr/bin/env node
/**
 * probe-responsive.mjs — 抽出網站的響應式斷點規則
 *
 * 為什麼需要這支：
 *   capture.mjs 只存 1440 和 390 兩張截圖，等於「知道兩個尺寸長怎樣」，
 *   但不知道「在哪裡換版、換版時改了什麼」。
 *   做 design system 時真正需要的是後者 —— 斷點值和變化規則。
 *
 * 做兩件事：
 *   1. 靜態分析：掃 stylesheet 的 @media，統計哪些斷點被用得最多
 *   2. 動態量測：在每個斷點前後各量一次關鍵元素，找出真正改變的屬性
 *
 * ⚠ 靜態分析會抓到大量框架預設斷點（Tailwind 的 640/768/1024/1280/1536），
 *   規則數少的通常是雜訊。用「規則數」排序才看得出這個站真正在乎哪幾個。
 *
 * 用法：node probe-responsive.mjs <slug> [...]｜--all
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

/* ---------- CDP（沿用 verify-fonts 的極簡客戶端） ---------- */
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

/* ---------- 1. 靜態分析：掃 @media / @container ---------- */
function analyzeMediaQueries(css) {
  const stats = new Map();   // 斷點值 → { type, rules, queries:Set }

  /* 逐一找 @media / @container，用括號配對抓出完整區塊
     🔴 2026-09-19：原本只找 @media，於是純容器查詢的站（webawesome 36 個
     @container、0 個舊式 min/max-width）被判成「完全沒有 RWD」。
     容器查詢是換版規則的一部分，只是尺度從視窗換成容器。 */
  const re = /@(media|container)([^{]+)\{/g;
  let m;
  while ((m = re.exec(css))) {
    const atRule = m[1];
    const cond = m[2].trim();
    /* 算這個 @media 裡有幾條規則（大略：數 { 的數量） */
    let depth = 1, i = m.index + m[0].length, rules = 0;
    while (i < css.length && depth > 0) {
      if (css[i] === '{') { depth++; rules++; }
      else if (css[i] === '}') depth--;
      i++;
    }

    /* 抽出所有 min-width / max-width 值
       🔴 2026-09-19：只認舊式 `min-width:`／`max-width:` 會漏掉兩種現代寫法，
       webawesome.com 實測因此被誤判為 no-media-query（實際 14 個 @media
       ＋36 個 @container）：
         ① range 語法 `(width < 30rem)`／`(width >= 48em)`（CSS MQ Level 4）
         ② 容器查詢 `@container (width <= 50rem)`／`(inline-size <= 80ch)`
       range 語法要把方向翻譯成 min/max：`width <` ＝ 上界（max）、
       `width >` ＝ 下界（min）。`<=`／`>=` 差 1px 不影響斷點識別，不細分。 */
    const widths = [...cond.matchAll(/(min|max)-width:\s*([\d.]+)(px|rem|em)/g)]
      .map(m => ({ type: m[1], num: +m[2], unit: m[3] }));

    // ① range 語法：width < 30rem / width >= 48em / 30rem <= width
    for (const m of cond.matchAll(/width\s*(<=?|>=?)\s*([\d.]+)(px|rem|em)/g)) {
      widths.push({ type: m[1][0] === '<' ? 'max' : 'min', num: +m[2], unit: m[3] });
    }
    for (const m of cond.matchAll(/([\d.]+)(px|rem|em)\s*(<=?|>=?)\s*width/g)) {
      // 反向寫法：30rem <= width 等同 width >= 30rem
      widths.push({ type: m[3][0] === '<' ? 'min' : 'max', num: +m[1], unit: m[2] });
    }
    // ② 容器查詢的 inline-size 等同於寬度軸
    for (const m of cond.matchAll(/inline-size\s*(<=?|>=?)\s*([\d.]+)(px|rem|em)/g)) {
      widths.push({ type: m[1][0] === '<' ? 'max' : 'min', num: +m[2], unit: m[3] });
    }
    for (const m of cond.matchAll(/(min|max)-inline-size:\s*([\d.]+)(px|rem|em)/g)) {
      widths.push({ type: m[1], num: +m[2], unit: m[3] });
    }

    const isContainer = atRule === 'container' || cond.includes('inline-size');
    for (const w of widths) {
      const { type, num, unit } = w;
      const px = unit === 'px' ? +num : Math.round(+num * 16);
      const key = `${type}-${px}${isContainer ? '-c' : ''}`;
      if (!stats.has(key)) {
        stats.set(key, { type, px, rules: 0, queries: new Set(), container: isContainer });
      }
      const s = stats.get(key);
      s.rules += rules;
      s.queries.add(cond.slice(0, 80));
    }
  }

  return [...stats.values()].sort((a, b) => b.rules - a.rules);
}

/* ---------- 2. 動態量測 ----------

   ⚠ 量測要避開兩種假訊號：
     1. 容器寬會隨視窗連續變化，±2px 的差是必然的，不是斷點造成的
        → 只在「比例關係改變」時才算數（例如從 100% 變成固定寬）
     2. 本機 file:// 載入的頁面常有殘留的絕對定位元素造成溢出
        → 溢出要看比例，超過 5% 才算真的有問題
*/
const MEASURE_FN = `(() => {
  const box = (el) => {
    if (!el) return null;
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return {
      w: Math.round(r.width), h: Math.round(r.height),
      display: s.display, flexDirection: s.flexDirection,
      gridCols: s.gridTemplateColumns,
      fontSize: parseFloat(s.fontSize) || 0,
      padTop: parseFloat(s.paddingTop) || 0,
      padLeft: parseFloat(s.paddingLeft) || 0,
      gap: s.gap,
      visible: s.display !== 'none' && s.visibility !== 'hidden' && r.width > 0
    };
  };

  const vw = document.documentElement.clientWidth;
  let main = document.querySelector('main, [role="main"], #main, .main') || document.body;

  /* 一行放幾個：掃所有 grid/flex 容器，取「最多元素共用同一 top」的那個。
     ⚠ 之前的版本用 tops[0] 精確比對，但子元素常有 1px 的位移差，
        所以全部落空回傳 0。改成容差 4px 分組。 */
  const colInfo = (() => {
    const cands = [...document.querySelectorAll('*')].filter(el => {
      const s = getComputedStyle(el);
      if (s.display !== 'grid' && s.display !== 'flex') return false;
      if (el.children.length < 2) return false;
      const r = el.getBoundingClientRect();
      return r.width > vw * 0.4 && r.height > 40;   // 只看夠大的版面容器
    });

    let best = { cols: 0, total: 0, sel: '' };
    for (const c of cands) {
      const kids = [...c.children].filter(k => {
        const kr = k.getBoundingClientRect();
        return kr.width > 0 && kr.height > 0;
      });
      if (kids.length < 2) continue;
      const tops = kids.map(k => k.getBoundingClientRect().top);
      const first = tops[0];
      const sameRow = tops.filter(t => Math.abs(t - first) < 4).length;
      /* 全部同一列（純橫向 flex）或全部不同列（純直向）都不算欄數 */
      if (sameRow > best.cols && kids.length > sameRow) {
        best = { cols: sameRow, total: kids.length, sel: c.tagName.toLowerCase() +
                 (c.className && typeof c.className === 'string'
                   ? '.' + c.className.trim().split(/\\s+/)[0] : '') };
      }
    }
    return best;
  })();

  /* 主容器佔視窗的比例 —— 這個比「絕對寬度」有意義：
     斷點常見的行為是「從滿版變成固定最大寬」，比例會明顯跳動 */
  const mainW = Math.round(main.getBoundingClientRect().width);
  const mainRatio = Math.round(mainW / vw * 100);

  /* 溢出：看超出多少比例，避開零星絕對定位元素造成的 1-2px */
  const sw = document.documentElement.scrollWidth;
  const overflowPct = Math.round((sw - vw) / vw * 100);

  return JSON.stringify({
    vw, mainW, mainRatio,
    cols: colInfo.cols, colsTotal: colInfo.total, colsSel: colInfo.sel,
    h1: box(document.querySelector('h1')),
    nav: box(document.querySelector('nav, header nav, [role="navigation"]')),
    overflowPct
  });
})()`;

async function measureAt(send, sid, width) {
  /* 🔴 CDP 的 width 只吃整數。
     斷點值可能是小數（Framer 站實測 `max-width: 809.98px`），
     bp±1 之後仍是小數 → Emulation.setDeviceMetricsOverride 直接回
     "Invalid parameters"，而外層 exit code 仍是 0，
     於是 probe-all 顯示「✗ (exit 0)」，responsive.json 寫出空結果。
     2026-09-09 omnira-* 四站全中。 */
  const w = Math.round(width);
  await send('Emulation.setDeviceMetricsOverride',
    { width: w, height: 900, deviceScaleFactor: 1, mobile: w < 768 }, sid);
  await sleep(350);
  const { result } = await send('Runtime.evaluate',
    { expression: MEASURE_FN, returnByValue: true }, sid);
  return JSON.parse(result.value);
}

/**
 * 比對兩個量測結果，只回報「真正的版面改變」。
 * ⚠ 容器絕對寬度會隨視窗連續變化，不能當訊號；
 *   要看比例、欄數、顯示與否這些離散的東西。
 */
function diff(a, b) {
  const out = [];

  /* 主容器佔比：變動 3% 以上才算（避開四捨五入） */
  if (Math.abs(a.mainRatio - b.mainRatio) >= 3)
    out.push(`容器佔比 ${a.mainRatio}% → ${b.mainRatio}%`);

  if (a.cols !== b.cols && (a.cols || b.cols))
    out.push(`一行欄數 ${a.cols} → ${b.cols}${b.colsSel ? ` (${b.colsSel})` : ''}`);

  if (a.h1 && b.h1) {
    if (Math.abs(a.h1.fontSize - b.h1.fontSize) >= 1)
      out.push(`h1 字級 ${a.h1.fontSize}px → ${b.h1.fontSize}px`);
    if (a.h1.padLeft !== b.h1.padLeft)
      out.push(`h1 左內距 ${a.h1.padLeft}px → ${b.h1.padLeft}px`);
  }

  if (a.nav && b.nav) {
    if (a.nav.visible !== b.nav.visible)
      out.push(`nav ${a.nav.visible ? '顯示 → 隱藏' : '隱藏 → 顯示'}`);
    if (a.nav.flexDirection !== b.nav.flexDirection)
      out.push(`nav 方向 ${a.nav.flexDirection} → ${b.nav.flexDirection}`);
    if (a.nav.display !== b.nav.display)
      out.push(`nav display ${a.nav.display} → ${b.nav.display}`);
  }

  return out;
}

async function probe(slug, port) {
  const dir = path.join(CAPTURES, slug);
  const pagePath = path.join(dir, 'page.html');
  const cssPath = path.join(dir, 'styles.css');

  log(`\n${C.b}【${slug}】${C.x}`);
  if (!existsSync(pagePath)) { log(`  ${C.y}⚠ 沒有 page.html，先跑 capture${C.x}`); return null; }

  /* --- 靜態 --- */
  const css = existsSync(cssPath) ? await readFile(cssPath, 'utf8') : '';
  const mq = analyzeMediaQueries(css);
  const top = mq.filter(x => x.rules >= 3).slice(0, 8);

  if (!top.length) {
    log(`  ${C.d}沒有找到 @media 斷點（可能全用 clamp / grid auto-fit）${C.x}`);
  } else {
    log(`  ${C.d}@media 斷點（依規則數排序）：${C.x}`);
    top.forEach(s => log(`    ${s.type}-width: ${s.px}px  ${C.d}${s.rules} 條規則${C.x}`));
  }

  /* --- 動態 --- */
  const candidates = [...new Set(top.map(s => s.px))].filter(p => p >= 320 && p <= 1600).sort((a,b)=>a-b);
  /* 沒抓到斷點時用常見值兜底 */
  const testPoints = candidates.length ? candidates : [640, 768, 1024, 1280];

  const userDir = `/tmp/pr-${slug}-${Date.now()}`;
  const chrome = spawn(CHROME, [
    '--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    '--no-first-run','--disable-extensions','--allow-file-access-from-files',
    'about:blank'
  ], { stdio: 'ignore' });

  const changes = [];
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

    await send('Page.navigate', { url:`file://${pagePath}` }, sessionId);
    await sleep(2500);

    /* ⚠ 存下來的 page.html 不一定帶得到樣式：
         gov-uk  → 0 個 <style>、0 個外部 CSS（樣式全在外部檔案，抓不回來）
         vercel  → 有 <style> 但版面靠外部 CSS，本機溢出 600%
       所以要把 capture 存的 styles.css 注入進去，量測才有意義。 */
    if (css) {
      await send('Runtime.evaluate', {
        expression: `(() => {
          const s = document.createElement('style');
          s.id = '__probe_injected__';
          s.textContent = ${JSON.stringify(css)};
          document.head.appendChild(s);
          return true;
        })()`,
        returnByValue: true
      }, sessionId);
      await sleep(800);   // 等重排
    }

    /* 在每個斷點的前後各量一次（-1px / +1px） */
    for (const bp of testPoints) {
      const before = await measureAt(send, sessionId, Math.max(320, bp - 1));
      const after  = await measureAt(send, sessionId, bp + 1);
      const d = diff(before, after);
      if (d.length) changes.push({ bp, changes: d });
    }

    /* 額外量三個常用尺寸的實際狀態 */
    const snapshot = {};
    for (const w of [390, 768, 1440]) snapshot[w] = await measureAt(send, sessionId, w);

    ws.close();
    await send('Target.closeTarget', { targetId }).catch(()=>{});

    /* 輸出 */
    if (changes.length) {
      log(`  ${C.g}實測有效斷點：${C.x}`);
      changes.forEach(c => {
        log(`    ${C.b}${c.bp}px${C.x}`);
        c.changes.forEach(x => log(`      ${C.d}${x}${C.x}`));
      });
    } else {
      log(`  ${C.y}⚠ 這些斷點在首屏沒造成可量測的變化${C.x}`);
      log(`    ${C.d}可能是：流體排版（clamp / auto-fit）、或變化在首屏以外${C.x}`);
    }

    log(`  ${C.d}一行欄數：390px=${snapshot[390].cols}  768px=${snapshot[768].cols}  1440px=${snapshot[1440].cols}${C.x}`);

    /* ⚠ 溢出用比例判斷。本機 file:// 常有殘留的絕對定位元素造成 1-2px，
       那不是版面問題。超過 5% 才是真的裝不下。 */
    const of = [390,768,1440].filter(w => snapshot[w].overflowPct > 5);
    if (of.length) {
      log(`  ${C.r}✗ 橫向溢出：${of.map(w => `${w}px(+${snapshot[w].overflowPct}%)`).join(', ')}${C.x}`);
    } else {
      const minor = [390,768,1440].filter(w => snapshot[w].overflowPct > 0);
      log(minor.length
        ? `  ${C.g}✓ 無明顯溢出${C.x} ${C.d}(輕微: ${minor.map(w=>`${w}px+${snapshot[w].overflowPct}%`).join(', ')})${C.x}`
        : `  ${C.g}✓ 三個尺寸都無橫向溢出${C.x}`);
    }

    /* 🔴 G-9：「跑過但沒東西」是有效結果，但必須看得出來是哪一種。
       舊版寫出的 responsive.json 沒有任何欄位能區分：
         (a) 這個站真的沒有斷點變化（流體排版）
         (b) 量測失敗、寫了一份空殼
       兩者在檔案裡長得一模一樣，而 probe-all 只檢查「檔案存在」，
       於是空殼會被永遠當成「已跑過」，再也不會被重跑。
       2026-09-09：omnira-* 因此差點帶著空的 RWD 資料進 bundle。 */
    const status = changes.length ? 'ok'
      : top.length ? 'no-effective-breakpoint'
      : 'no-media-query';
    const note = {
      'ok': null,
      'no-effective-breakpoint':
        `找到 ${top.length} 組 @media 但首屏無可量測變化 —— ` +
        `可能是流體排版（clamp / auto-fit），或變化在首屏以外。這是有效結果，不是失敗。`,
      'no-media-query':
        `styles.css 裡沒有任何寬度查詢（已含舊式 min/max-width、` +
        `range 語法 (width < X)、@container 與 inline-size）。` +
        `可能是純流體排版，或 CSS 未被 capture 到（先確認 styles.css 大小）。`
    }[status];

    const out = { slug, status, note, mediaQueries: top, effectiveBreakpoints: changes, snapshot,
      probedAt: new Date().toISOString() };
    await writeJSONAtomic(path.join(dir, 'responsive.json'), out);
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

  /* 🔴 --all 要跳過 style=unclassified 的 capture（2026-09-09）。
     那些是被否決或臨時比對用的擷取（am-btn-probe / charm-cli / excalidraw），
     不會往下寫 DESIGN.md，替它們產 responsive.json 只會製造
     「看起來擷取完整、實際上不該存在」的檔案。
     ⚠ preflight.mjs 已有同一條規則 —— 兩處判準必須一致，
       否則 preflight 說「略過」但 probe 照跑，狀態會互相矛盾。 */
  const kept = [];
  for (const s of slugs) {
    try {
      const meta = JSON.parse(await readFile(path.join(CAPTURES, s, 'meta.json'), 'utf8'));
      if (meta.style === 'unclassified') continue;
    } catch { /* 沒有 meta.json 的照舊處理，讓既有的檢查去報 */ }
    kept.push(s);
  }
  const skipped = slugs.length - kept.length;
  if (skipped) log(`${C.d}  （略過 ${skipped} 份 style=unclassified 的擷取）${C.x}`);
  slugs = kept;
}

log(`${C.b}probe-responsive${C.x} ${C.d}— ${slugs.length} 份${C.x}`);
let port = 9600;
/* 🔴 exit code 必須反映結果。
   舊版無論成功失敗都自然結束（exit 0），於是 probe-all 印出
   「✗ (exit 0)」這種自相矛盾的訊息，而任何以 exit code 判斷成敗的
   上游（cron、handoff、CI）都會把失敗當成功。
   2026-09-09：omnira-* 四站的 RWD 全數失敗卻無人察覺。 */
let failed = 0;
for (const s of slugs) {
  const r = await probe(s, port++);
  if (r === null) failed++;
}
log(`\n${C.d}結果寫入 captures/<slug>/responsive.json${C.x}`);
if (failed) {
  log(`${C.r}✗ ${failed}/${slugs.length} 份失敗${C.x}`);
  process.exit(1);
}
