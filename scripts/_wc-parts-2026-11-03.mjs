#!/usr/bin/env node
/* _wc-parts-2026-11-03.mjs — redhat 各元件 part 的 computed；NOJS=1 量升級前（:not(:defined)）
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
  const pick=(el)=>{ if(!el) return null; const c=getComputedStyle(el); const r=el.getBoundingClientRect();
    return {bg:c.backgroundColor,color:c.color,bd:c.borderTopWidth+' '+c.borderTopStyle+' '+c.borderTopColor,bdl:c.borderLeftWidth+' '+c.borderLeftColor,pad:c.paddingTop+' '+c.paddingRight+' '+c.paddingBottom+' '+c.paddingLeft,r:c.borderRadius,ff:c.fontFamily.slice(0,30),fs:c.fontSize,fw:c.fontWeight,lh:c.lineHeight,shadow:c.boxShadow,w:Math.round(r.width),h:Math.round(r.height),x:Math.round(r.x),y:Math.round(r.y+scrollY)}; };
  const out={defined:!!customElements.get('rh-cta'), ctas:[], card:null, tab:null, tag:[]};
  for (const v of ['primary','secondary','']) { const el=document.querySelector(v?'rh-cta[variant='+v+']':'rh-cta:not([variant])'); if(!el) continue;
    out.ctas.push({v, text:el.textContent.trim().slice(0,30), host:pick(el), container:pick(el.shadowRoot&&el.shadowRoot.querySelector('[part=container]')), a:pick(el.querySelector('a'))}); }
  const card=document.querySelector('rh-card'); if(card){ const sr=card.shadowRoot; out.card={host:pick(card)}; if(sr) for(const p of ['container','header','body','footer','image']) out.card[p]=pick(sr.querySelector('[part='+p+']')); }
  const tab=document.querySelector('rh-tab[aria-selected=true], rh-tab[active], rh-tab'); if(tab){ const sr=tab.shadowRoot; out.tab={host:pick(tab), attrs:[...tab.attributes].map(a=>a.name+'='+a.value).join(' '), button: sr?pick(sr.querySelector('[part=button]')):null};
    const b=sr&&sr.querySelector('[part=button]'); if(b){ const bc=getComputedStyle(b,'::before'); const ac=getComputedStyle(b,'::after'); out.tab.before={bg:bc.backgroundColor,w:bc.width,h:bc.height,inset:bc.inset,bl:bc.borderInlineStartWidth+' '+bc.borderInlineStartColor,content:bc.content}; out.tab.after={bg:ac.backgroundColor,w:ac.width,h:ac.height,inset:ac.inset,content:ac.content}; } }
  for (const t of document.querySelectorAll('rh-tag')) { if(out.tag.length>=2) break; out.tag.push({variant:t.getAttribute('variant'),color:t.getAttribute('color'),host:pick(t), container:pick(t.shadowRoot&&t.shadowRoot.querySelector('#container,[part=container],span'))}); }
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
  if (process.env.NOJS==='1') await send('Emulation.setScriptExecutionDisabled', { value: true }, sessionId);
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
