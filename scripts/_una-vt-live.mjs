#!/usr/bin/env node
/**
 * _una-vt-live.mjs — 量 una.im 的跨文件檢視轉場「使用者看不看得出來」。
 *
 * 🔴 G-128（transit-sequence 學到的）：
 *    「機制有沒有啟動」與「使用者看不看得出來」是兩件事。
 *    前者全綠、偽元素真的建出來，畫面上仍可能什麼都沒發生 ——
 *    如果配對的兩個元素在兩頁的幾何位置一模一樣。
 *    任何「A 會變成 B」的主張，都要同時驗 A ≠ B。
 *
 * 🔴 G-121：CSS 裡有 ≠ 線上渲染得出來。所以這裡開真瀏覽器量 computed。
 *
 * 量六件事：
 *   1. @view-transition 規則真的被解析（含 CSSImportRule 的子規則，G-128 的尺壞掉那條）
 *   2. 首頁與內頁都有具名元素
 *   3. 同一頁內無撞名（撞名會讓轉場整組放棄）
 *   4. 配對成立：同一個 name 在兩頁各出現一次
 *   5. 🔴 兩頁的幾何位置確實不同（總位移 > 0）—— 這是 G-128 的核心
 *   6. 轉場實跑並建立 ::view-transition 偽元素
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const HOME = 'https://api.example.com/';
const POST = 'https://api.example.com/contrast-color';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9413;
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function waitCDP(port) {
  for (let i = 0; i < 50; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/version`); if (r.ok) return (await r.json()).webSocketDebuggerUrl; } catch {}
    await sleep(200);
  }
  throw new Error('Chrome CDP 沒開起來');
}
function makeClient(ws) {
  let id = 0; const pending = new Map();
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { resolve, reject } = pending.get(m.id); pending.delete(m.id);
      m.error ? reject(new Error(m.error.message)) : resolve(m.result); }
  });
  return (method, params = {}, sessionId) => {
    const mid = ++id;
    return new Promise((resolve, reject) => {
      pending.set(mid, { resolve, reject });
      ws.send(JSON.stringify({ id: mid, method, params, sessionId }));
      setTimeout(() => { if (pending.has(mid)) { pending.delete(mid); reject(new Error(`${method} 逾時`)); } }, 30000);
    });
  };
}

const userDir = `/tmp/una-vt-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(userDir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

/* 掃具名元素 + @view-transition 規則。
   🔴 CSSImportRule 沒有 .cssRules —— 子規則掛在 .styleSheet.cssRules（G-128 的尺壞掉那條）。
   🔴 2026-09-26 新坑：那個「守衛」自己就會丟例外。
      una.im 的 _slug_.css 第 0 條是 @import fonts.googleapis.com（跨網域），
      讀它的 .styleSheet.cssRules 會丟 SecurityError ——
      而例外是在 `if (...)` 的條件式裡丟的，守衛守不住自己，
      整張表的走訪就此中止，於是 @view-transition 明明存在卻報 0。
      必須把「取子規則」本身包進 try。*/
const SCAN = `(() => {
  let atRules = 0, navValues = [];
  const walk = rules => {
    for (const r of rules) {
      if (r.constructor?.name === 'CSSViewTransitionRule' || /^@view-transition/.test(r.cssText || '')) {
        atRules++;
        const m = (r.cssText || '').match(/navigation\\s*:\\s*([a-z-]+)/);
        if (m) navValues.push(m[1]);
      }
      if (r.cssRules) walk(r.cssRules);
      /* 🔴 讀跨網域 @import 的子規則會丟 SecurityError，且是在取值時丟 */
      let sub = null;
      try { sub = r.styleSheet ? r.styleSheet.cssRules : null; } catch { sub = null; }
      if (sub) walk(sub);
    }
  };
  for (const ss of document.styleSheets) { try { walk(ss.cssRules); } catch {} }

  const named = [];
  for (const el of document.querySelectorAll('*')) {
    const s = getComputedStyle(el);
    const n = s.viewTransitionName;
    if (!n || n === 'none' || n === 'auto') continue;
    const r = el.getBoundingClientRect();
    named.push({ name: n, tag: el.tagName.toLowerCase(), cls: String(el.className).slice(0, 40),
      x: Math.round(r.x), y: Math.round(r.y + window.scrollY),
      w: Math.round(r.width), h: Math.round(r.height),
      fontSize: s.fontSize, vtClass: s.viewTransitionClass || '(none)' });
  }
  return { atRules, navValues, named, url: location.href };
})()`;

let ws, fails = 0, checks = 0;
const ok = (label, pass, extra = '') => { checks++; if (!pass) fails++; console.log(`${pass ? '✓' : '✗'} ${label}${extra ? ' — ' + extra : ''}`); };

try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime', 'Log']) await send(d + '.enable', {}, sessionId);

  const scan = async url => {
    await send('Page.navigate', { url }, sessionId);
    await sleep(3500);
    const r = await send('Runtime.evaluate', { expression: SCAN, returnByValue: true }, sessionId);
    if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 300));
    return r.result.value;
  };

  const home = await scan(HOME);
  const post = await scan(POST);

  console.log('=== 首頁 ===', home.url);
  console.log('  @view-transition 規則:', home.atRules, home.navValues);
  for (const n of home.named) console.log('   ', JSON.stringify(n));
  console.log('=== 內頁 ===', post.url);
  console.log('  @view-transition 規則:', post.atRules, post.navValues);
  for (const n of post.named) console.log('   ', JSON.stringify(n));
  console.log('\n---- 判定 ----');

  ok('① @view-transition 被解析且 navigation 非 none',
     home.atRules > 0 && post.atRules > 0 && home.navValues.every(v => v !== 'none'),
     `home=${home.atRules} post=${post.atRules} nav=${[...new Set([...home.navValues, ...post.navValues])].join(',')}`);

  ok('② 兩頁都有具名元素', home.named.length > 0 && post.named.length > 0,
     `home=${home.named.length} post=${post.named.length}`);

  const dup = d => { const c = {}; for (const n of d.named) c[n.name] = (c[n.name] || 0) + 1;
    return Object.entries(c).filter(([, v]) => v > 1); };
  const dupHome = dup(home), dupPost = dup(post);
  ok('③ 同頁內無撞名', dupHome.length === 0 && dupPost.length === 0,
     dupHome.length || dupPost.length ? JSON.stringify([dupHome, dupPost]) : '無');

  const pairs = home.named.filter(h => post.named.some(p => p.name === h.name))
    .map(h => ({ name: h.name, home: h, post: post.named.find(p => p.name === h.name) }));
  ok('④ 配對成立（同名在兩頁各有一個）', pairs.length > 0, `配對 ${pairs.length} 組: ` + pairs.map(p => p.name).join(', '));

  /* 🔴 G-128 核心：配對的元素在兩頁幾何必須不同，否則畫面上看不出任何變化 */
  let totalShift = 0;
  for (const p of pairs) {
    const dx = Math.abs(p.home.x - p.post.x), dy = Math.abs(p.home.y - p.post.y);
    const dw = Math.abs(p.home.w - p.post.w), dh = Math.abs(p.home.h - p.post.h);
    totalShift += dx + dy + dw + dh;
    console.log(`     ${p.name}: Δx=${dx} Δy=${dy} Δw=${dw} Δh=${dh}` +
      `  字級 ${p.home.fontSize} → ${p.post.fontSize}`);
  }
  ok('⑤ 🔴 配對元素兩頁幾何確實不同（否則使用者看不出來）', totalShift > 0, `總位移 ${totalShift}px`);

  /* ⑥ 真的觸發一次轉場，看偽元素有沒有建出來 */
  await send('Page.navigate', { url: HOME }, sessionId);
  await sleep(3000);
  const trig = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true,
    expression: `(async () => {
      if (!document.startViewTransition) return { supported: false };
      const names = [];
      const t = document.startViewTransition(() => {});
      await t.ready.catch(() => {});
      /* 偽元素不在 DOM 裡，改用 getAnimations() 看它們的 effect target */
      for (const a of document.getAnimations()) {
        const tgt = a.effect && a.effect.target;
        const pe = a.effect && a.effect.pseudoElement;
        if (pe && /view-transition/.test(pe)) names.push(pe);
      }
      await t.finished.catch(() => {});
      return { supported: true, pseudos: names };
    })()`
  }, sessionId);
  const t = trig.result.value;
  const pseudoCount = t.supported ? new Set(t.pseudos).size : 0;
  ok('⑥ 轉場實跑並建立 ::view-transition 偽元素', t.supported && pseudoCount > 0,
     t.supported ? `${pseudoCount} 種: ` + [...new Set(t.pseudos)].slice(0, 6).join(' ') : '瀏覽器不支援');

  console.log(`\n${fails === 0 ? '✅ 全部通過' : '🔴 ' + fails + ' 項未通過'} (${checks - fails}/${checks})`);
  process.exitCode = fails === 0 ? 0 : 1;
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
