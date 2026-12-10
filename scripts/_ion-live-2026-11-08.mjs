#!/usr/bin/env node
/* _ion-live-2026-11-08.mjs — css-painted-icon 第 2 份候選實測：ionicons 的 sprite <use> 圖示，
 * 顏色／線寬是不是 CSS 決定（穿過 <use> 的 shadow tree 繼承）。
 * 用法：node scripts/_ion-live-2026-11-08.mjs <url>
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9800 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-ion-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`,
  '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const s of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(s, () => { kill(); process.exit(1); });

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() {
  for (let i = 0; i < 50; i++) {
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

await send('Page.enable');
await send('Page.navigate', { url: process.argv[2] || 'https://api.example.com/ionicons' });
await sleep(7000);
const out = await ev(`(async () => {
  const svgs = [...document.querySelectorAll('svg')].filter(s => { const b = s.getBoundingClientRect(); return b.width > 0 && b.height > 0; });
  const uses = svgs.filter(s => s.querySelector('use'));
  const one = uses[0];
  const info = s => { const cs = getComputedStyle(s); const u = s.querySelector('use');
    return { cls: s.getAttribute('class'), attrs: [...s.attributes].map(a => a.name + '=' + a.value.slice(0, 60)).join(' '),
      color: cs.color, fill: cs.fill, stroke: cs.stroke, sw: cs.strokeWidth, w: s.getBoundingClientRect().width,
      href: u && (u.getAttribute('href') || u.getAttribute('xlink:href')), parent: s.parentElement.className + '' }; };
  // 找出 sprite 本體（被 href 指到的 symbol）
  const href = one && (one.querySelector('use').getAttribute('href') || one.querySelector('use').getAttribute('xlink:href'));
  let sym = null; try { sym = href && href.startsWith('#') ? document.querySelector(href) : null; } catch {}
  // 樣式表中跟 ionicon / fill / stroke 有關的規則
  const rules = [];
  const walk = list => { for (const r of list) { try { if (r.cssRules) walk(r.cssRules); if (r.styleSheet) walk(r.styleSheet.cssRules); } catch {}
    const t = r.cssText || ''; if (/ionicon|fill:|stroke|currentcolor/i.test(t) && t.length < 400) rules.push(t); } };
  for (const sh of document.styleSheets) { try { walk(sh.cssRules); } catch (e) { rules.push('BLOCKED ' + sh.href); } }
  return { nSvg: svgs.length, nUse: uses.length, sample: uses.slice(0, 3).map(info), others: svgs.filter(s => !s.querySelector('use')).slice(0, 4).map(info),
    symbol: sym ? sym.outerHTML.slice(0, 600) : ('href=' + href), rules: rules.slice(0, 60),
    ionIcon: document.querySelectorAll('ion-icon').length };
})()`);
console.log(JSON.stringify(out, null, 1));
// 像素：sprite 圖示真的畫成 currentColor 嗎？把第 1 個 cell 的 color 改成純綠，截圖數綠像素
if (process.env.PIX) {
  const box = await ev(`(() => { const c = document.querySelector('.icon-results__cell svg'); c.scrollIntoView({block:'center'}); const b = c.getBoundingClientRect(); return {x:b.x,y:b.y,w:b.width,h:b.height, color: getComputedStyle(c).color}; })()`);
  await sleep(500);
  const b2 = await ev(`(() => { const b = document.querySelector('.icon-results__cell svg').getBoundingClientRect(); return {x:b.x+scrollX,y:b.y+scrollY,w:b.width,h:b.height}; })()`);
  const shot = async () => (await send('Page.captureScreenshot', { format: 'png', clip: { x: b2.x, y: b2.y, width: b2.w, height: b2.h, scale: 1 } })).result.data;
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/_ion-before.png', Buffer.from(await shot(), 'base64'));
  await ev(`document.querySelector('.icon-results__cell svg').style.color = '#00ff00'`);
  await sleep(300);
  writeFileSync('/tmp/_ion-green.png', Buffer.from(await shot(), 'base64'));
  await ev(`document.querySelector('.icon-results__cell svg').style.color = ''; document.querySelector('.icon-results__cell svg').style.strokeWidth = '64px'`);
  await sleep(300);
  writeFileSync('/tmp/_ion-sw64.png', Buffer.from(await shot(), 'base64'));
  console.log('box', JSON.stringify(box));
}
if (process.env.CLICK) {
  await ev(`(() => { const c = document.querySelector('.icon-results__cell'); c.scrollIntoView({block:'center'}); c.click(); })()`);
  await sleep(1500);
  const r = await ev(`(() => { const vis = [...document.querySelectorAll('body *')].filter(e => { const cs = getComputedStyle(e); return (cs.position === 'fixed' || cs.position === 'sticky') && e.getBoundingClientRect().height > 40; });
    const act = document.querySelector('.icon-results__cell.active');
    return { fixed: vis.map(e => e.tagName.toLowerCase() + '.' + (e.className+'').slice(0,40) + ' h=' + Math.round(e.getBoundingClientRect().height) + ' bg=' + getComputedStyle(e).backgroundColor).slice(0, 10),
      active: act && { bg: getComputedStyle(act).backgroundColor, shadow: getComputedStyle(act).boxShadow },
      detail: (document.querySelector('toast-bar') || {}).innerText?.slice(0, 400),
      toastHTML: (document.querySelector('toast-bar') || {}).outerHTML?.slice(0, 1500) }; })()`);
  console.log(JSON.stringify(r, null, 1));
  const { writeFileSync } = await import('node:fs');
  writeFileSync('/tmp/_ion-click.png', Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
  // sprite 的 symbol 數、filled/sharp 的 path 長什麼樣
  console.log(JSON.stringify(await ev(`(() => { const s = [...document.querySelectorAll('symbol')]; const pick = id => (document.getElementById(id)||{}).outerHTML?.slice(0,400);
    return { symbols: s.length, ids: s.slice(0,6).map(x=>x.id), filled: pick('airplane'), sharp: pick('airplane-sharp'), outline: pick('airplane-outline'),
      classes: [...new Set(s.flatMap(x => [...x.querySelectorAll('*')].map(p => p.getAttribute('class')||'(none)')))],
      attrsOnShapes: [...new Set(s.flatMap(x => [...x.querySelectorAll('*')].flatMap(p => [...p.attributes].map(a=>a.name))))] }; })()`), null, 1));
}
kill(); process.exit(0);
