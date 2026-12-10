#!/usr/bin/env node
/* _zinline-live-2026-11-14.mjs — 補 _zlayer-live 的盲區：元件別名掛在 inline style（React props → style="--x-z-index: …"）時，
 * 樣式表走訪看不到。量三件事：
 *   INL    頁面上 style 屬性裡含「名字像層級」的自訂屬性的元素數，與其值（是 var(--全域) 還是字面值）
 *   CLICK  依序點擊傳入的 selector（打開浮層），再量一次 —— 浮層多半要打開才出現
 *   Z      每個打開後出現的元素 computed z-index 與它吃的變數鏈
 * 用法：node scripts/_zinline-live-2026-11-14.mjs <url> [clickSelector ...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9750 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-zi-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-prefers-color-scheme=light'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 60; i++) {
    try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {}
    await sleep(300);
  }
  throw new Error('no chrome');
}
const sock = new WebSocket(await ws());
await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };

const SCAN = `(() => {
  const NAME = /(z-?index|zindex|layer|stack|elevation-z|(^|-)z-|(^|-)index(-|$))/i;
  const out = [];
  for (const el of document.querySelectorAll('[style]')) {
    const st = el.style; const props = [];
    for (let k = 0; k < st.length; k++) { const p = st[k]; if (p.startsWith('--') && NAME.test(p)) props.push(p + ': ' + st.getPropertyValue(p).trim()); }
    const inlineZ = st.zIndex;
    if (props.length || inlineZ) out.push({ tag: el.tagName.toLowerCase(), cls: (el.className && el.className.baseVal === undefined ? el.className : '').slice(0, 60), props, inlineZ, z: getComputedStyle(el).zIndex, pos: getComputedStyle(el).position });
  }
  return out;
})()`;

await send('Page.enable'); await send('Runtime.enable');
const [url, ...clicks] = process.argv.slice(2);
await send('Page.navigate', { url });
await sleep(6000);
const show = (tag, arr) => { console.log(`${tag}: INL=${arr.length}`); for (const o of arr.slice(0, 14)) console.log(`   <${o.tag} .${o.cls}> z=${o.z} pos=${o.pos} inlineZ=${o.inlineZ || '-'}  ${o.props.join(' ; ')}`); };
show('rest', await ev(SCAN));
for (const sel of clicks) {
  const ok = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing'; el.scrollIntoView({block:'center'}); el.click(); return 'clicked'; })()`);
  await sleep(1500);
  show(`after ${sel} (${ok})`, await ev(SCAN));
}
sock.close(); kill(); process.exit(0);
