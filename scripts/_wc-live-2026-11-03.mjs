#!/usr/bin/env node
/* _wc-live-2026-11-03.mjs — G-27：Web Components 站線上真的升級、有 shadow root、有 part（從 _vw-live 複製改寫）
 * 開真瀏覽器，量 computed writing-mode / text-orientation / ruby，
 * 並量元素的 box 方向（直排元素應該是「窄而高」）。
 * 用法：node scripts/_vw-live-2026-09-28.mjs <url> [...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(path.join(os.tmpdir(), 'wclive-'));

const chrome = spawn(CHROME, [
  `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--no-default-browser-check',
  '--window-size=1280,900', '--hide-scrollbars',
], { stdio: 'ignore' });

/* 🔴 55 支 .mjs 都漏了這個：node 被殺時 finally 不跑 → 永生瀏覽器 */
const kill = () => { try { chrome.kill('SIGKILL'); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

async function ws() {
  for (let i = 0; i < 60; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      return (await r.json()).webSocketDebuggerUrl;
    } catch { await new Promise(r => setTimeout(r, 250)); }
  }
  throw new Error('Chrome 沒起來');
}

const EVAL = `(() => {
  const all = []; const walk = (root) => { for (const el of root.querySelectorAll('*')) { all.push(el); if (el.shadowRoot) walk(el.shadowRoot); } };
  walk(document);
  const custom = all.filter(e => e.tagName.includes('-'));
  const hosts = custom.filter(e => e.shadowRoot);
  const undefinedEls = [...document.querySelectorAll(':not(:defined)')].map(e=>e.tagName.toLowerCase());
  const parts = new Map();
  for (const h of hosts) for (const p of h.shadowRoot.querySelectorAll('[part]')) { const k = h.tagName.toLowerCase()+'::'+p.getAttribute('part'); parts.set(k,(parts.get(k)||0)+1); }
  const tags = new Map(); for (const e of custom) { const t=e.tagName.toLowerCase(); tags.set(t,(tags.get(t)||0)+1); }
  const adopted = hosts.filter(h => h.shadowRoot.adoptedStyleSheets && h.shadowRoot.adoptedStyleSheets.length).length;
  const overlays = [...document.querySelectorAll('body *')].filter(e => { const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); return (cs.position==='fixed') && r.width*r.height > innerWidth*innerHeight*0.25 && cs.display!=='none' && cs.visibility!=='hidden'; }).map(e=>e.tagName.toLowerCase()+'.'+String(e.className).slice(0,40)+'#'+e.id);
  return JSON.stringify({ total: all.length, custom: custom.length, hosts: hosts.length, adopted, undefinedCount: undefinedEls.length, undefinedTags: [...new Set(undefinedEls)].slice(0,10), tagTop: [...tags].sort((a,b)=>b[1]-a[1]).slice(0,20), partTop: [...parts].slice(0,30), overlays });
})()`;

const url0 = await ws();
const { default: WS } = await import('ws').catch(() => ({ default: null }));

/* 不依賴 ws 套件：用 CDP HTTP + WebSocket（node 22 內建 WebSocket） */
function connect(u) {
  return new Promise((res, rej) => {
    const s = new (globalThis.WebSocket || WS)(u);
    s.onopen = () => res(s); s.onerror = e => rej(new Error('ws fail'));
  });
}
const sock = await connect(url0);
let id = 0;
const pending = new Map();
sock.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); }
};
const send = (method, params = {}, sessionId) => new Promise((res) => {
  const myId = ++id;
  pending.set(myId, res);
  sock.send(JSON.stringify({ id: myId, method, params, ...(sessionId ? { sessionId } : {}) }));
});

for (const url of process.argv.slice(2)) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Runtime.enable', {}, sessionId);
  await send('Page.navigate', { url }, sessionId);
  await new Promise(r => setTimeout(r, 6000));
  const r = await send('Runtime.evaluate', { expression: EVAL, returnByValue: true }, sessionId);
  console.log(`\n### ${url}`);
  console.log(r.result?.result?.value ? JSON.stringify(JSON.parse(r.result.result.value),null,1) : JSON.stringify(r).slice(0,300));
  await send('Target.closeTarget', { targetId });
}
sock.close();
kill();
