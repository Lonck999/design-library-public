#!/usr/bin/env node
/* _hg-live-2026-11-04.mjs — va.gov 各元件 shadow part 的 computed；NOJS=1 量升級前（Stencil 的 visibility:hidden 閘門）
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
    return {tag:el.tagName.toLowerCase(),vis:c.visibility,disp:c.display,bg:c.backgroundColor,color:c.color,bd:c.borderTopWidth+' '+c.borderTopStyle+' '+c.borderTopColor,pad:c.paddingTop+' '+c.paddingRight+' '+c.paddingBottom+' '+c.paddingLeft,r:c.borderRadius,ff:c.fontFamily.slice(0,40),fs:c.fontSize,fw:c.fontWeight,lh:c.lineHeight,td:c.textDecorationLine+' '+c.textDecorationThickness,shadow:c.boxShadow,outline:c.outlineWidth+' '+c.outlineStyle+' '+c.outlineColor+' off '+c.outlineOffset,minh:c.minHeight,w:Math.round(r.width),h:Math.round(r.height),y:Math.round(r.y+scrollY)}; };
  const sr=(el,sel)=>el&&el.shadowRoot?el.shadowRoot.querySelector(sel):null;
  const out={defined:!!customElements.get('va-button'), htmlClass:document.documentElement.className, hydratedCount:document.querySelectorAll('.hydrated').length};
  const b=document.querySelector('va-button[data-testid=ctaButton]'); out.btnPrimary={host:pick(b), part:pick(sr(b,'[part=button]')), partNames:b&&b.shadowRoot?[...b.shadowRoot.querySelectorAll('[part]')].map(e=>e.getAttribute('part')):null, attrs:b?[...b.attributes].map(a=>a.name+'='+a.value).join(' '):null};
  const b2=document.querySelector('va-button[secondary]'); out.btnSecondary={host:pick(b2), part:pick(sr(b2,'[part=button]'))};
  const la=document.querySelector('va-link-action[type=secondary]'); out.linkAction={host:pick(la), inner:la&&la.shadowRoot?[...la.shadowRoot.querySelectorAll('*')].slice(0,8).map(e=>({p:e.getAttribute('part'),c:e.className&&e.className.baseVal===undefined?e.className:'svg',s:pick(e)})):null};
  const lr=document.querySelector('va-link-action[type=reverse]'); out.linkReverse={host:pick(lr), a:pick(sr(lr,'a'))};
  const l=document.querySelector('va-link'); out.link={host:pick(l), anchor:pick(sr(l,'[part=anchor]')), partsAll:l&&l.shadowRoot?[...l.shadowRoot.querySelectorAll('[part]')].map(e=>e.getAttribute('part')):null};
  const n=document.querySelector('va-header-navigation'); out.nav={host:pick(n), nav:pick(sr(n,'[part~=nav]')), parts:n&&n.shadowRoot?[...n.shadowRoot.querySelectorAll('[part]')].map(e=>e.getAttribute('part')):null};
  const ti=document.querySelector('va-text-input'); out.input={host:pick(ti), input:pick(sr(ti,'[part=input],input')), label:pick(sr(ti,'[part=label],label')), fh:pick(sr(ti,'[part=form-header]'))};
  const ic=document.querySelector('va-icon.vads-u-background-color--hub-health-care'); out.icon={host:pick(ic)};
  const s=document.querySelector('va-search-input'); out.search={host:pick(s), btn:pick(sr(s,'button')), input:pick(sr(s,'input'))};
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
