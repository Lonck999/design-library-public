#!/usr/bin/env node
/* _spring-detail-2026-11-11.mjs — 單站展開：列出每一條 linear( 多停點宣告的「選擇器 / 屬性 / 曲線 / 來源樣式表」，
 * 以及可見元素實際用到的曲線與 transition-property、duration。用來判第一方 vs 套件、token vs 散寫。
 * 用法：node scripts/_spring-detail-2026-11-11.mjs <url> [--hover]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os'; import path from 'node:path';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9600 + Math.floor(Math.random() * 150);
const profile = mkdtempSync(path.join(os.tmpdir(), '_tmp-sprd-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--window-size=1280,900', '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill); for (const s of ['SIGINT','SIGTERM','SIGHUP']) process.on(s, () => { kill(); process.exit(1); });
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function ws() { for (let i = 0; i < 60; i++) { try { const l = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) return p.webSocketDebuggerUrl; } catch {} await sleep(300); } throw new Error('no chrome'); }
const sock = new WebSocket(await ws()); await new Promise(r => sock.addEventListener('open', r));
let id = 0; const pend = new Map();
sock.addEventListener('message', e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); sock.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); return r.result?.result?.value ?? r.result; };
await send('Page.enable');
const url = process.argv[2];
await send('Page.navigate', { url }); await sleep(7000);
for (let i = 1; i <= 6; i++) { await ev(`scrollTo(0, innerHeight*${i})`); await sleep(400); } await ev('scrollTo(0,0)'); await sleep(500);
const r = await ev(`(() => {
  const RX = /linear\\(([^()]*(?:\\([^()]*\\)[^()]*)*)\\)/g;
  const multi = s => (s.match(RX) || []).filter(x => x.split(',').length >= 3);
  const decls = [];
  const walk = (rules, href, ctx) => { for (const r of rules) {
    if (r.styleSheet) { try { walk(r.styleSheet.cssRules, r.styleSheet.href, ctx); } catch {} }
    if (r.style) for (let i = 0; i < r.style.length; i++) { const p = r.style[i]; const v = r.style.getPropertyValue(p); if (multi(v).length) decls.push({ sel: (r.selectorText || '').slice(0, 90), p, v: v.slice(0, 160), href: (href || 'inline').split('/').pop().slice(0, 40), ctx }); }
    if (r.cssRules) walk(r.cssRules, href, ctx + (r.media ? ' @media ' + r.media.mediaText : r.name !== undefined ? ' @layer ' + r.name : r.conditionText ? ' @' + r.conditionText : ''));
  } };
  for (const s of document.styleSheets) { try { walk(s.cssRules, s.href, ''); } catch {} }
  const use = [];
  for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); const t = cs.transitionTimingFunction; if (!multi(t).length) continue;
    const b = el.getBoundingClientRect(); if (b.width < 2 || b.height < 2) continue;
    use.push({ tag: el.tagName.toLowerCase(), cls: (el.getAttribute('class') || '').slice(0, 110), prop: cs.transitionProperty.slice(0, 60), dur: cs.transitionDuration.slice(0, 40), curve: multi(t)[0].slice(0, 70), y: Math.round(b.top + scrollY), w: Math.round(b.width), h: Math.round(b.height), txt: el.textContent.trim().slice(0, 30) }); }
  return { decls, use, rm: [...document.styleSheets].length };
})()`);
console.log('=== 宣告（' + r.decls.length + '）');
for (const d of r.decls) console.log(`  [${d.href}${d.ctx}] ${d.sel} { ${d.p}: ${d.v} }`);
console.log('\n=== 可見元素在用（' + r.use.length + '）');
for (const u of r.use) console.log(`  ${u.tag}.${u.cls}\n      prop=${u.prop} dur=${u.dur} y=${u.y} ${u.w}x${u.h} 「${u.txt}」\n      ${u.curve}`);
kill(); process.exit(0);
