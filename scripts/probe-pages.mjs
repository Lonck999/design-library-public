#!/usr/bin/env node
/**
 * probe-pages.mjs — 抓同一站的多個頁面，找出「版面模式」
 *
 * 為什麼需要這支：
 *   一站只抓首頁，等於只看到「行銷頁」。但 design system 要用在
 *   內頁：文章頁、列表頁、表單頁、文件頁。這些頁面的版面規則
 *   跟首頁完全不同 —— 首頁是 hero + 大字，內頁是內容欄 + 側欄。
 *
 * 做兩件事：
 *   1. 從首頁的連結挑出「代表性內頁」（依 URL 樣式分類，同類只取一個）
 *   2. 抓每一頁的版面骨架，找出跨頁一致的規則
 *
 * ⚠ 這支會實際連網抓頁面，不是分析已存的 capture。
 *
 * 用法：node probe-pages.mjs <slug> [--max 4]
 */

import { readFile, writeFile, mkdir } from 'node:fs/promises';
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
  for (let i = 0; i < 60; i++) {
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
      }, 45000);
    });
  };
}

/**
 * 把 URL 歸類成「版面類型」。
 * ⚠ 目的不是精確分類，是「避免抓五個長得一樣的頁面」。
 *   /blog/a、/blog/b 是同一種版面，抓一個就夠。
 */
function urlPattern(u, origin) {
  try {
    const url = new URL(u, origin);
    if (url.origin !== new URL(origin).origin) return null;      // 外站
    if (/\.(pdf|zip|png|jpe?g|svg|mp4|xml|json|css|js|ico|woff2?)$/i.test(url.pathname)) return null;
    /* 靜態資源與功能性路徑：不是版面樣本 */
    if (/^\/(assets|static|_next|_nuxt|dist|build|cdn|media|images?|fonts?)\//i.test(url.pathname)) return null;
    const segs = url.pathname.split('/').filter(Boolean);
    if (!segs.length) return null;                                // 首頁本身
    if (segs.length > 4) return null;                             // 太深，通常是細節頁
    /* 把最後一段換成 * ：/blog/hello → /blog/* */
    const pat = segs.length === 1 ? `/${segs[0]}` : `/${segs.slice(0, -1).join('/')}/*`;
    return { pattern: pat, url: url.href };
  } catch { return null; }
}

/* 版面骨架量測 */
const LAYOUT_FN = `(() => {
  const vw = document.documentElement.clientWidth;
  const box = el => { if (!el) return null; const r = el.getBoundingClientRect();
    return { w:Math.round(r.width), h:Math.round(r.height), x:Math.round(r.left) }; };
  const S = el => el ? getComputedStyle(el) : null;

  const main = document.querySelector('main, [role="main"], #main, #content, .content') || document.body;
  const mainBox = box(main);

  /* 內容欄寬度：找出「文字最多、寬度受限」的容器 —— 這是排版最重要的數字 */
  let measure = null;
  {
    const ps = [...document.querySelectorAll('p')].filter(p => p.textContent.trim().length > 80);
    if (ps.length) {
      const widths = ps.map(p => Math.round(p.getBoundingClientRect().width)).filter(w => w > 100);
      widths.sort((a,b) => a-b);
      measure = widths[Math.floor(widths.length/2)];   // 中位數，避開離群值
    }
  }

  /* 版面骨架：header / nav / aside / footer 在不在、多寬 */
  const parts = {};
  for (const [k, sel] of Object.entries({
    header: 'header, [role="banner"]',
    nav: 'nav, [role="navigation"]',
    aside: 'aside, [role="complementary"], .sidebar',
    footer: 'footer, [role="contentinfo"]'
  })) {
    const el = document.querySelector(sel);
    parts[k] = el ? { ...box(el), position: S(el).position } : null;
  }

  /* 有沒有側欄：main 的直接子層裡有沒有並排的兩塊 */
  const twoCol = (() => {
    const kids = [...main.children].filter(k => {
      const r = k.getBoundingClientRect(); return r.width > 100 && r.height > 100;
    });
    for (const k of kids) {
      const s = getComputedStyle(k);
      if (s.display === 'grid' && /\\S+\\s+\\S+/.test(s.gridTemplateColumns)) {
        return { via:'grid', cols: s.gridTemplateColumns };
      }
      if (s.display === 'flex' && s.flexDirection === 'row' && k.children.length >= 2) {
        const ws = [...k.children].map(c => Math.round(c.getBoundingClientRect().width));
        if (ws.filter(w => w > 150).length >= 2) return { via:'flex', widths: ws.slice(0,3) };
      }
    }
    return null;
  })();

  /* 標題階層：實際用到哪幾級、各幾個 */
  const headings = {};
  for (const t of ['h1','h2','h3','h4']) {
    const els = [...document.querySelectorAll(t)].filter(e => e.getBoundingClientRect().width > 0);
    if (els.length) headings[t] = {
      count: els.length,
      size: Math.round(parseFloat(getComputedStyle(els[0]).fontSize))
    };
  }

  return JSON.stringify({
    title: document.title.slice(0, 70),
    vw, mainW: mainBox ? mainBox.w : null,
    mainRatio: mainBox ? Math.round(mainBox.w / vw * 100) : null,
    measure, parts, twoCol, headings,
    textLen: (document.body.innerText || '').length
  });
})()`;

async function grab(send, sid, url) {
  await send('Page.navigate', { url }, sid);
  await sleep(3500);
  const { result } = await send('Runtime.evaluate',
    { expression: LAYOUT_FN, returnByValue: true }, sid);
  return JSON.parse(result.value);
}

async function run(slug, maxPages) {
  const dir = path.join(CAPTURES, slug);
  const metaPath = path.join(dir, 'meta.json');
  log(`\n${C.b}【${slug}】${C.x}`);
  if (!existsSync(metaPath)) { log(`  ${C.y}⚠ 沒有 meta.json${C.x}`); return null; }

  const meta = JSON.parse(await readFile(metaPath, 'utf8'));
  /* ⚠ meta.json 的欄位是 finalUrl / sourceUrl，不是 url。
     寫成 meta.url 會拿到 undefined，所有連結都被當成外站濾掉。 */
  const origin = meta.finalUrl || meta.sourceUrl;
  if (!origin) { log(`  ${C.y}⚠ meta.json 沒有 finalUrl/sourceUrl${C.x}`); return null; }
  const html = await readFile(path.join(dir, 'page.html'), 'utf8');

  /* 從首頁 HTML 挑內頁 */
  const seen = new Map();
  for (const m of html.matchAll(/href=["']([^"'#]+)["']/g)) {
    const r = urlPattern(m[1], origin);
    if (!r) continue;
    if (!seen.has(r.pattern)) seen.set(r.pattern, r.url);
  }
  const picks = [...seen.entries()].slice(0, maxPages);
  if (!picks.length) {
    /* 🔴 「跑過但沒東西」也要寫檔（2026-08-29）

       這是同一個病的第四次（前三次：probe-interactive 的兩處、
       design_bundle_push 的日期判斷）。不寫檔的話
       probe-all --check 會永遠說這站缺，**永遠補不完**，
       而且分不出「沒跑過」與「真的沒有內頁」。

       單頁式網站（css-glass、neumorphism-io）與本機單檔
       （snes-devlog）本來就沒有內頁 —— 那是有效結果，不是失敗。 */
    log(`  ${C.y}⚠ 首頁沒有可用的內頁連結${C.x}`);
    await writeJSONAtomic(path.join(dir, 'page-patterns.json'), { slug, url: origin, pages: [], probedAt: new Date().toISOString(),
        note: '已探測，首頁沒有可用的內頁連結（單頁式網站／本機單檔／全站外連）' });
    return { slug, pages: [] };
  }

  log(`  ${C.d}挑出 ${picks.length} 種版面：${picks.map(p=>p[0]).join('  ')}${C.x}`);

  const port = 9800 + Math.floor(Math.random() * 100);
  const userDir = `/tmp/pp-${slug}-${Date.now()}`;
  const chrome = spawn(CHROME, [
    '--headless=new','--disable-gpu','--no-sandbox','--hide-scrollbars',
    `--remote-debugging-port=${port}`, `--user-data-dir=${userDir}`,
    '--no-first-run','--disable-extensions','--window-size=1440,900','about:blank'
  ], { stdio: 'ignore' });

  const pages = [];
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
    await send('Emulation.setDeviceMetricsOverride',
      { width:1440, height:900, deviceScaleFactor:1, mobile:false }, sessionId);

    /* 先抓首頁當基準 */
    try {
      const home = await grab(send, sessionId, origin);
      pages.push({ pattern:'/', ...home });
    } catch (e) { log(`  ${C.r}✗ 首頁: ${e.message}${C.x}`); }

    for (const [pattern, url] of picks) {
      try {
        const d = await grab(send, sessionId, url);
        pages.push({ pattern, url, ...d });
        log(`  ${C.g}✓${C.x} ${pattern.padEnd(18)} ${C.d}${d.title}${C.x}`);
      } catch (e) {
        log(`  ${C.r}✗${C.x} ${pattern} ${C.d}${e.message}${C.x}`);
      }
    }

    ws.close();
    await send('Target.closeTarget', { targetId }).catch(()=>{});
  } catch (e) {
    log(`  ${C.r}✗ ${e.message}${C.x}`);
  } finally {
    chrome.kill('SIGKILL');
  }

  if (pages.length < 2) return null;

  /* --- 找跨頁一致的規則 --- */
  log(`  ${C.b}跨頁版面規則：${C.x}`);

  const measures = pages.map(p => p.measure).filter(Boolean);
  if (measures.length >= 2) {
    const min = Math.min(...measures), max = Math.max(...measures);
    log(max - min <= 60
      ? `    ${C.g}內容欄寬一致${C.x} ${C.d}約 ${Math.round((min+max)/2)}px（${min}-${max}）${C.x}`
      : `    ${C.y}內容欄寬不一致${C.x} ${C.d}${min}-${max}px，依頁面類型調整${C.x}`);
  }

  const ratios = pages.map(p => p.mainRatio).filter(x => x != null);
  if (ratios.length >= 2) {
    const min = Math.min(...ratios), max = Math.max(...ratios);
    log(`    ${C.d}主容器佔比 ${min}%-${max}%${C.x}`);
  }

  for (const part of ['header','nav','footer','aside']) {
    const has = pages.filter(p => p.parts[part]).length;
    if (has === 0) continue;
    const label = has === pages.length ? `${C.g}每頁都有${C.x}` : `${C.y}${has}/${pages.length} 頁有${C.x}`;
    const heights = pages.filter(p => p.parts[part]).map(p => p.parts[part].h);
    const same = Math.max(...heights) - Math.min(...heights) <= 8;
    log(`    ${part.padEnd(7)} ${label} ${C.d}高度 ${same ? heights[0]+'px 固定' : heights.join('/')+'px'}${C.x}`);
  }

  const withSidebar = pages.filter(p => p.twoCol);
  if (withSidebar.length)
    log(`    ${C.d}雙欄版面：${withSidebar.map(p=>p.pattern).join(', ')}${C.x}`);

  /* h1 字級：行銷頁 vs 內頁常常差很多 */
  const h1s = pages.filter(p => p.headings.h1).map(p => ({ pat:p.pattern, size:p.headings.h1.size }));
  if (h1s.length >= 2) {
    const sizes = h1s.map(x => x.size);
    const spread = Math.max(...sizes) - Math.min(...sizes);
    log(spread > 12
      ? `    ${C.y}h1 字級依頁面變動${C.x} ${C.d}${h1s.map(x=>`${x.pat}=${x.size}px`).join('  ')}${C.x}`
      : `    ${C.g}h1 字級一致${C.x} ${C.d}${sizes[0]}px${C.x}`);
  }

  const out = { slug, origin, pages, probedAt: new Date().toISOString() };
  await writeJSONAtomic(path.join(dir, 'page-patterns.json'), out);
  return out;
}

/* ---------- main ---------- */
const args = process.argv.slice(2);
const maxIdx = args.indexOf('--max');
const maxPages = maxIdx >= 0 ? +args[maxIdx+1] : 4;
const slugs = args.filter((a,i) => !a.startsWith('--') && (maxIdx < 0 || i !== maxIdx+1));

if (!slugs.length) {
  log('用法：node probe-pages.mjs <slug> [--max 4]');
  process.exit(1);
}

log(`${C.b}probe-pages${C.x} ${C.d}— ${slugs.length} 站，每站最多 ${maxPages} 個內頁${C.x}`);
for (const s of slugs) await run(s, maxPages);
log(`\n${C.d}結果寫入 captures/<slug>/page-patterns.json${C.x}`);
