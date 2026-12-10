#!/usr/bin/env node
/* _salt-chain-2026-11-14.mjs — Salt 疊層序深挖：
 *   ① 所有 z-index: var(...) 規則的完整值（含 fallback 鏈）＋ selector
 *   ② :root 的 --salt-zIndex-* 全表
 *   ③ 依序點擊 selector 打開浮層，列出打開後新出現的 position 非 static 元素：computed z、吃的 class
 *   ④ 段一（元件內小數字）：z-index 字面值 1..9 的規則 selector（看是不是「狀態讓框線蓋鄰居」）
 * 用法：node scripts/_salt-chain-2026-11-14.mjs <url> [clickSel ...]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9900 + Math.floor(Math.random() * 90);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sc-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars', '--force-prefers-color-scheme=light'], { stdio: 'ignore' });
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

const RULES = `(() => {
  const vr = [], lit = [], defs = [];
  const walk = rules => { for (const r of rules) {
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules); } catch {} }
    if (r.style) {
      const z = r.style.getPropertyValue('z-index').trim();
      if (z.startsWith('var(')) vr.push((r.selectorText || '?').slice(0, 70) + '  ⇒  ' + z);
      else if (/^[1-9]$/.test(z)) lit.push((r.selectorText || '?').slice(0, 90) + '  ⇒  ' + z);
      for (let k = 0; k < r.style.length; k++) { const p = r.style[k]; if (/zIndex|z-index/i.test(p) && p.startsWith('--')) defs.push((r.selectorText || '?').slice(0, 50) + '  ' + p + ': ' + r.style.getPropertyValue(p).trim()); }
    }
    if (r.cssRules) walk(r.cssRules);
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules); } catch {} }
  const root = getComputedStyle(document.documentElement); const tier = [];
  for (let i = 0; i < root.length; i++) { const p = root[i]; if (/^--salt-zIndex/.test(p)) tier.push(p + '=' + root.getPropertyValue(p).trim()); }
  return { vr: [...new Set(vr)], lit: [...new Set(lit)], defs: [...new Set(defs)], tier };
})()`;
const POS = `(() => [...document.querySelectorAll('body *')].filter(e => { const c = getComputedStyle(e); return c.position !== 'static' && c.zIndex !== 'auto' && e.getBoundingClientRect().width > 0; }).map(e => (e.className && typeof e.className === 'string' ? e.className.split(' ').filter(c => /salt/.test(c)).slice(0, 3).join('.') : e.tagName) + ' z=' + getComputedStyle(e).zIndex + ' pos=' + getComputedStyle(e).position))()`;

await send('Page.enable'); await send('Runtime.enable');
const [url, ...clicks] = process.argv.slice(2);
await send('Page.navigate', { url });
await sleep(7000);
const r = await ev(RULES);
console.log('TIER', r.tier.join(' '));
console.log('\n== z-index: var() 規則', r.vr.length); r.vr.forEach(x => console.log('  ' + x));
console.log('\n== --*zIndex 定義', r.defs.length); r.defs.slice(0, 40).forEach(x => console.log('  ' + x));
console.log('\n== 字面 1..9', r.lit.length); r.lit.slice(0, 40).forEach(x => console.log('  ' + x));
let before = new Set(await ev(POS));
console.log('\n== rest 有 z 的定位元素', before.size); [...before].slice(0, 20).forEach(x => console.log('  ' + x));
for (const sel of clicks) {
  const ok = await ev(`(() => { const el = document.querySelector(${JSON.stringify(sel)}); if (!el) return 'missing'; el.scrollIntoView({block:'center'}); el.focus(); el.click(); return 'clicked ' + el.textContent.trim().slice(0,30); })()`);
  await sleep(1500);
  const now = await ev(POS);
  console.log(`\n== after ${sel} (${ok}) 新出現:`); now.filter(x => !before.has(x)).forEach(x => console.log('  ' + x));
  before = new Set(now);
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(600);
}
sock.close(); kill(); process.exit(0);
