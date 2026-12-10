#!/usr/bin/env node
/* _ds-ant-2026-11-09.mjs — ant.design Tooltip／Popover：泡泡＋箭頭共用一道 filter: drop-shadow 的實測。
 * 讀 computed（filter、箭頭的 clip-path/形狀、box-shadow），並截圖比較：
 *   A 原樣  B 把 filter 換成 box-shadow（同參數）  C 拿掉 filter
 * 用法：node scripts/_ds-ant-2026-11-09.mjs [url]   （預設 /components/popover）
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9450 + Math.floor(Math.random() * 100);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-dsant-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-device-scale-factor=2'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

await send('Page.enable');
const url = process.argv[2] || 'https://ant.design/components/popover';
await send('Page.navigate', { url });
await sleep(7000);
const SEL = process.env.SEL || '.ant-popover, .ant-tooltip';
const info = await ev(`(() => {
  const els = [...document.querySelectorAll(${JSON.stringify(SEL)})].filter(e => e.getBoundingClientRect().width > 2);
  const d = el => { const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
    return { cls: (el.className+'').slice(0, 90), w: Math.round(b.width), h: Math.round(b.height), filter: cs.filter, boxShadow: cs.boxShadow, bg: cs.backgroundColor, radius: cs.borderRadius, clip: cs.clipPath, pos: cs.position }; };
  const pe = (el, p) => { const cs = getComputedStyle(el, p); return cs.content === 'none' ? null : { w: cs.width, h: cs.height, clip: cs.clipPath, bg: cs.backgroundColor, bgImg: cs.backgroundImage.slice(0, 80), shadow: cs.boxShadow, transform: cs.transform, mask: cs.maskImage.slice(0, 80), radius: cs.borderRadius, inset: [cs.top, cs.left, cs.bottom].join(' ') }; };
  return els.slice(0, 3).map(el => ({ self: d(el),
    kids: [...el.querySelectorAll('*')].slice(0, 12).map(k => ({ ...d(k), before: pe(k, '::before'), after: pe(k, '::after') })) }));
})()`);
console.log(JSON.stringify(info, null, 1));
if (process.env.SHOT) {
  const box = await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(SEL)})].find(e => e.getBoundingClientRect().width > 2); el.scrollIntoView({block:'center'}); const b = el.getBoundingClientRect(); return {x:b.x+scrollX-30,y:b.y+scrollY-30,width:b.width+60,height:b.height+60,scale:1}; })()`);
  await sleep(400);
  const shot = async n => writeFileSync(`/tmp/_ds-ant-${n}.png`, Buffer.from((await send('Page.captureScreenshot', { format: 'png', clip: box })).result.data, 'base64'));
  await shot('A');
  await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(SEL)})].find(e => e.getBoundingClientRect().width > 2); const f = getComputedStyle(el).filter; el.dataset.f = f;
    const sh = [...f.matchAll(/drop-shadow\\(([^()]*\\([^()]*\\)[^()]*)\\)/g)].map(m => m[1]).join(', '); el.style.filter = 'none'; el.style.boxShadow = sh; return sh; })()`);
  await sleep(200); await shot('B');
  await ev(`(() => { const el = [...document.querySelectorAll(${JSON.stringify(SEL)})].find(e => e.getBoundingClientRect().width > 2); el.style.boxShadow = 'none'; })()`);
  await sleep(200); await shot('C');
  console.log('shots /tmp/_ds-ant-{A,B,C}.png', JSON.stringify(box));
}
kill(); process.exit(0);
