#!/usr/bin/env node
/**
 * _una-atrule-probe.mjs — 觀察，不猜（G-11 第 1 條）。2026-09-26
 *
 * _una-vt-live.mjs 的第①項報「@view-transition 規則 = 0」，
 * 但 curl 下來的第一方 CSS 裡確實有 @view-transition{navigation: auto;}
 * （scripts/_cand-2026-09-26.sh 量到 @vt=1）。
 *
 * G-128 的教訓：這種情形先假設**尺壞了**，不是被量的東西壞了。
 * transit-sequence 那次的根因是漏了 CSSImportRule 的子規則。
 *
 * 本腳本印出真相：每一張 stylesheet 的 href、規則數、能不能讀、
 * 以及所有「不是 CSSStyleRule」的規則的 constructor 名稱與 cssText 開頭。
 */
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';

const URL = 'https://api.example.com/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9414;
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

const userDir = `/tmp/una-atrule-${Date.now()}`;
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
  const out = { chromeSupportsRule: typeof CSSViewTransitionRule !== 'undefined',
                sheets: [], nonStyleRules: [], rawHits: [] };
  const walk = (rules, depth, srcLabel) => {
    for (const r of rules) {
      const cn = r.constructor ? r.constructor.name : '?';
      const txt = (r.cssText || '').slice(0, 120);
      if (cn !== 'CSSStyleRule') out.nonStyleRules.push({ src: srcLabel, depth, cn, txt });
      if (/view-transition/i.test(txt)) out.rawHits.push({ src: srcLabel, cn, txt });
      if (r.cssRules) walk(r.cssRules, depth + 1, srcLabel);
      if (r.styleSheet && r.styleSheet.cssRules) walk(r.styleSheet.cssRules, depth + 1, srcLabel + '(import)');
    }
  };
  let i = 0;
  for (const ss of document.styleSheets) {
    i++;
    const label = ss.href ? ss.href.split('/').pop() : ('inline#' + i);
    let n = -1, err = null;
    try { n = ss.cssRules.length; } catch (e) { err = String(e).slice(0, 80); }
    out.sheets.push({ label, href: ss.href, rules: n, err, disabled: ss.disabled, media: String(ss.media) });
    if (n >= 0) { try { walk(ss.cssRules, 0, label); } catch (e) {} }
  }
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

  console.log('Chrome 有 CSSViewTransitionRule 這個介面嗎：', d.chromeSupportsRule);
  console.log('\n=== stylesheets ===');
  for (const s of d.sheets) console.log('  ' + JSON.stringify(s));
  console.log('\n=== 非 CSSStyleRule 的規則（前 40 條）===');
  for (const x of d.nonStyleRules.slice(0, 40)) console.log('  ' + JSON.stringify(x));
  console.log('\n=== cssText 含 view-transition 的規則 ===');
  if (!d.rawHits.length) console.log('  （無）');
  for (const x of d.rawHits) console.log('  ' + JSON.stringify(x));
} finally {
  try { ws?.close(); } catch {}
  cleanup();
}
