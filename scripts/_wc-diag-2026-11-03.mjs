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
  const out=[];
  for (const t of ['rh-cta','rh-button','rh-tab','rh-tag']) {
    const els=[...document.querySelectorAll(t)];
    const seen=new Set();
    for (const el of els) {
      const v=el.getAttribute('variant')||'';
      if (seen.has(v)) continue; seen.add(v);
      const hs=getComputedStyle(el); const hr=el.getBoundingClientRect();
      const c=el.shadowRoot && el.shadowRoot.querySelector('[part]');
      const cs=c?getComputedStyle(c):null; const cr=c?c.getBoundingClientRect():null;
      const a=el.querySelector('a,button');
      const as=a?getComputedStyle(a):null; const ar=a?a.getBoundingClientRect():null;
      out.push({t,variant:v,text:(el.textContent||'').trim().slice(0,30),
        host:{disp:hs.display,bg:hs.backgroundColor,bd:hs.borderTopWidth+' '+hs.borderTopStyle+' '+hs.borderTopColor,pad:hs.paddingTop+' '+hs.paddingLeft,r:hs.borderRadius,size:Math.round(hr.width)+'x'+Math.round(hr.height)},
        part:c?{name:c.getAttribute('part'),tag:c.tagName,bg:cs.backgroundColor,bd:cs.borderTopWidth+' '+cs.borderTopStyle+' '+cs.borderTopColor,pad:cs.paddingTop+' '+cs.paddingLeft,r:cs.borderRadius,size:Math.round(cr.width)+'x'+Math.round(cr.height)}:null,
        slotted:a?{tag:a.tagName,bg:as.backgroundColor,bd:as.borderTopWidth+' '+as.borderTopStyle+' '+as.borderTopColor,pad:as.paddingTop+' '+as.paddingLeft,r:as.borderRadius,color:as.color,size:Math.round(ar.width)+'x'+Math.round(ar.height)}:null});
    }
  }
  return JSON.stringify(out);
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
