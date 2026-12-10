#!/usr/bin/env node
/**
 * _una-atrule-probe2.mjs — 2026-09-26，接續 probe 的第二輪觀察。
 *
 * 第一輪結論：瀏覽器端 0 條規則的 cssText 含 view-transition，
 * 但 curl 下來的 _slug_.B9qqzX4S.css 明明有：
 *
 *   @media not (prefers-reduced-motion: reduce){ @view-transition{navigation: auto;} }
 *
 * 兩個待證假設：
 *   H1  headless Chrome 預設 prefers-reduced-motion: reduce
 *       → 那條 @media 不匹配。（但不匹配的規則仍應在 cssRules 裡，故不足以解釋 0）
 *   H2  第一輪的 walk 被靜默的 try/catch 吃掉了例外（我自己寫的坑），
 *       或 slice(0,40) 讓我誤以為沒有。
 *
 * 本輪：① 印 matchMedia 實際值
 *       ② 逐條列出 _slug_ 那張表的頂層規則（不 slice、不吞例外）
 *       ③ 用 CSS.supports 與 CSSViewTransitionRule 確認引擎能力
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9415;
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

const userDir = `/tmp/una-atrule2-${Date.now()}`;
const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--hide-scrollbars',
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${userDir}`,
  '--no-first-run', '--disable-extensions', '--window-size=1440,900', 'about:blank',
], { stdio: 'ignore' });
const cleanup = () => { try { chrome.kill('SIGKILL'); } catch {} try { rmSync(userDir, { recursive: true, force: true }); } catch {} };
process.on('exit', cleanup);
process.on('SIGINT', () => { cleanup(); process.exit(1); });
process.on('SIGTERM', () => { cleanup(); process.exit(1); });

const PROBE = `(() => {
  const out = {
    prefersReducedMotionReduce: matchMedia('(prefers-reduced-motion: reduce)').matches,
    prefersReducedMotionNoPref: matchMedia('(prefers-reduced-motion: no-preference)').matches,
    notReduceMatches: matchMedia('not (prefers-reduced-motion: reduce)').matches,
    hasVTRule: typeof CSSViewTransitionRule !== 'undefined',
    hasStartVT: typeof document.startViewTransition === 'function',
    slugTop: [], walkError: null, deepHits: []
  };
  const sheet = [...document.styleSheets].find(s => (s.href || '').includes('_slug_'));
  if (!sheet) { out.walkError = '找不到 _slug_ 那張表'; return out; }
  const rules = sheet.cssRules;
  for (let i = 0; i < rules.length; i++) {
    const r = rules[i];
    out.slugTop.push({ i, cn: r.constructor ? r.constructor.name : '?', txt: (r.cssText || '').slice(0, 100) });
  }
  // 不吞例外的深走訪
  try {
    const walk = (rs, path) => {
      for (const r of rs) {
        const txt = r.cssText || '';
        if (/view-transition/i.test(txt)) out.deepHits.push({ path, cn: r.constructor?.name, txt: txt.slice(0, 160) });
        if (r.cssRules) walk(r.cssRules, path + '>' + (r.constructor?.name || '?'));
      }
    };
    walk(rules, '_slug_');
  } catch (e) { out.walkError = String(e).slice(0, 200); }
  return out;
})()`;

let ws;
try {
  const wsUrl = await waitCDP(PORT);
  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error('WS 失敗')); });
  const send = makeClient(ws);
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  for (const d of ['Page', 'Runtime', 'Log']) await send(d + '.enable', {}, sessionId);
  await send('Page.navigate', { url: URL }, sessionId);
  await sleep(4000);

  const r = await send('Runtime.evaluate', { expression: PROBE, returnByValue: true }, sessionId);
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  const d = r.result.value;

  console.log('prefers-reduced-motion: reduce  →', d.prefersReducedMotionReduce);
  console.log('prefers-reduced-motion: no-preference →', d.prefersReducedMotionNoPref);
  console.log('not (prefers-reduced-motion: reduce) →', d.notReduceMatches);
  console.log('CSSViewTransitionRule 存在 →', d.hasVTRule, ' startViewTransition →', d.hasStartVT);
  console.log('walkError:', d.walkError);
  console.log(`\n=== _slug_ 那張表的頂層規則（${d.slugTop.length} 條，全列）===`);
  for (const x of d.slugTop) console.log('  ' + JSON.stringify(x));
  console.log('\n=== 深走訪命中 view-transition 的規則 ===');
  if (!d.deepHits.length) console.log('  （無）');
  for (const x of d.deepHits) console.log('  ' + JSON.stringify(x));
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
