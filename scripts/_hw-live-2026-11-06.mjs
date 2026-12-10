#!/usr/bin/env node
/* _hw-live-2026-11-06.mjs — hairline-wrap 原站線上實測（joshwcomeau.com 文章頁）
 *
 * 量什麼（390 寬，mobile 模式；light / dark 各一輪，用 Emulation.setEmulatedMedia 強制 prefers-color-scheme）：
 *   ① html 根元素的 data-color-mode 與 --color-* 解析值（原站把主題寫在 html 的 inline style）
 *   ② 正文連結 .a1tdgj4y：computed box-shadow / color / box-decoration-break / getClientRects 數
 *   ③ 同一顆斷行連結，當場切 slice：每段左右緣畫不畫陰影（看 rect 數是否不變 ＋ 第二段 x）
 *   ④ inline code .i165vvr1：bg、padding、radius、mix-blend-mode；斷行的那一顆 rect 寬度 clone vs slice
 *   ⑤ callout（.i6el1g6 info / .wcnkszl warning / .shfe3ke success）內的 code 底色與 link 陰影色
 *   ⑥ a:has(> code) 的 box-shadow 與 a code 的 border-bottom
 *
 * 用法：node scripts/_hw-live-2026-11-06.mjs [url]
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const URL = process.argv[2] || 'https://api.example.com/css/center-a-div/';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 9400 + Math.floor(Math.random() * 400);
const W = Number(process.env.W || 390);
const profile = mkdtempSync(path.join(os.tmpdir(), 'hwlive-'));
const chrome = spawn(CHROME, [`--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--no-default-browser-check', `--window-size=${W},900`, '--hide-scrollbars'], { stdio: 'ignore' });
let closed = false;
const kill = () => { if (closed) return; closed = true; try { chrome.kill('SIGKILL'); } catch {} try { rmSync(profile, { recursive: true, force: true }); } catch {} };
process.on('exit', kill);
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { kill(); process.exit(1); });

let wsUrl;
for (let i = 0; i < 100 && !wsUrl; i++) { try { wsUrl = (await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json()).webSocketDebuggerUrl; } catch { await new Promise(r => setTimeout(r, 250)); } }
if (!wsUrl) { console.error('Chrome 沒起來'); process.exit(2); }
const sock = new WebSocket(wsUrl); await new Promise((r, j) => { sock.onopen = r; sock.onerror = j; });
let id = 0; const P = new Map();
sock.onmessage = (e) => { const m = JSON.parse(e.data); if (P.has(m.id)) { P.get(m.id)(m); P.delete(m.id); } };
const send = (method, params = {}, sessionId) => new Promise(r => { const i = ++id; P.set(i, r); sock.send(JSON.stringify({ id: i, method, params, ...(sessionId ? { sessionId } : {}) })); });

const EVAL = `(() => {
  const html = document.documentElement, hcs = getComputedStyle(html);
  const vars = {}; for (const k of ['--color-text','--color-background','--color-primary','--color-code-bg','--color-warning-700','--color-info-200','--color-warning-200','--color-success-200','--color-gray-700','--color-gray-300','--color-secondary','--color-tertiary','--color-sky-subtle','--color-decorative','--color-action','--color-info-100','--color-warning-100','--color-success-100','--color-warning-500','--color-success-500','--color-info-500','--color-gray-100','--color-gray-500','--color-gray-900','--color-info-700','--color-success-700','--kbd-background-color','--kbd-border-color','--color-gray-400']) vars[k] = hcs.getPropertyValue(k).trim();
  const bdb = (cs) => cs.boxDecorationBreak || cs.webkitBoxDecorationBreak;
  const rectsOf = (el) => [...el.getClientRects()].map(r => [Math.round(r.x*10)/10, Math.round(r.width*10)/10]);
  const pickWrapped = (sel) => [...document.querySelectorAll(sel)].find(e => e.getClientRects().length > 1 && e.closest('main, article, [class]'));
  const out = { mode: html.dataset.colorMode, scheme: hcs.colorScheme, bodyBg: getComputedStyle(document.body).backgroundColor, htmlBg: hcs.backgroundColor, vars };
  const links = [...document.querySelectorAll('.a1tdgj4y')];
  out.linkCount = links.length;
  const L = pickWrapped('.a1tdgj4y');
  if (L) {
    const cs = getComputedStyle(L);
    out.link = { txt: L.textContent.trim().slice(0,50), color: cs.color, shadow: cs.boxShadow, bdb: bdb(cs), weight: cs.fontWeight, deco: cs.textDecorationLine, transition: cs.transition, clone: rectsOf(L) };
    L.style.setProperty('box-decoration-break','slice'); L.style.setProperty('-webkit-box-decoration-break','slice');
    out.link.slice = rectsOf(L); L.style.removeProperty('box-decoration-break'); L.style.removeProperty('-webkit-box-decoration-break');
  }
  const C = pickWrapped(':not(pre) > .i165vvr1, p .i165vvr1, li .i165vvr1');
  const anyC = document.querySelector('p .i165vvr1');
  if (anyC) { const cs = getComputedStyle(anyC); out.code = { bg: cs.backgroundColor, pad: cs.padding, margin: cs.margin, radius: cs.borderRadius, blend: cs.mixBlendMode, font: cs.fontFamily, size: cs.fontSize, ls: cs.letterSpacing, color: cs.color, bdb: bdb(cs) }; }
  if (C) { out.codeWrapped = { txt: C.textContent.slice(0,40), clone: rectsOf(C) }; C.style.setProperty('box-decoration-break','slice'); C.style.setProperty('-webkit-box-decoration-break','slice'); out.codeWrapped.slice = rectsOf(C); C.style.removeProperty('box-decoration-break'); C.style.removeProperty('-webkit-box-decoration-break'); }
  out.callouts = {};
  for (const [k, sel] of [['info','.i6el1g6'],['warning','.wcnkszl'],['success','.shfe3ke']]) {
    const box = document.querySelector(sel); if (!box) { out.callouts[k] = null; continue; }
    const bcs = getComputedStyle(box);
    const code = box.querySelector('.i165vvr1'); const a = box.querySelector('.a1tdgj4y');
    out.callouts[k] = { bg: bcs.backgroundColor, border: bcs.borderLeft || bcs.border, radius: bcs.borderRadius, pad: bcs.padding, code: code ? getComputedStyle(code).backgroundColor : null, linkShadow: a ? getComputedStyle(a).boxShadow : null, n: document.querySelectorAll(sel).length };
  }
  const ac = [...document.querySelectorAll('.a1tdgj4y')].find(a => a.querySelector(':scope > code'));
  if (ac) out.linkWithCode = { shadow: getComputedStyle(ac).boxShadow, codeBorder: getComputedStyle(ac.querySelector('code')).borderBottom, codeRadius: getComputedStyle(ac.querySelector('code')).borderRadius };
  const art = document.querySelector('main') || document.body; out.mainBg = getComputedStyle(art).backgroundColor; let pe = document.querySelector('main p, article p'); const chain=[]; for (let e=pe; e; e=e.parentElement){ const b=getComputedStyle(e).backgroundColor; if (b!=='rgba(0, 0, 0, 0)'){ chain.push(e.tagName+'.'+e.className+':'+b); break; } } out.proseBg = chain; out.calloutBorderL = (() => { const b=document.querySelector('.i6el1g6'); if(!b) return null; const cs=getComputedStyle(b); return [cs.borderLeftWidth, cs.borderLeftStyle, cs.borderLeftColor, cs.borderRadius]; })();
  out.comp = {}; for (const [k, sel] of [['card','.cl7u8o0'],['submit','.b1i6gnav'],['skip','.t1v2vbab'],['callout','.i6el1g6'],['kbd','kbd'],['h2','main h2, article h2'],['h3','main h3, article h3']]) { const e = document.querySelector(sel); if (!e) { out.comp[k] = null; continue; } const cs = getComputedStyle(e); out.comp[k] = { bg: cs.backgroundColor, color: cs.color, radius: cs.borderRadius, pad: cs.padding, border: cs.borderTop + ' | ' + cs.borderBottom, shadow: cs.boxShadow.slice(0, 120), font: cs.fontSize + '/' + cs.lineHeight + ' ' + cs.fontWeight, display: cs.display }; }
  const h1 = document.querySelector('h1'); const p = document.querySelector('main p, article p');
  out.type = { h1: h1 && [getComputedStyle(h1).fontSize, getComputedStyle(h1).fontWeight, getComputedStyle(h1).lineHeight, getComputedStyle(h1).color], p: p && [getComputedStyle(p).fontSize, getComputedStyle(p).lineHeight, getComputedStyle(p).color, getComputedStyle(p).fontFamily] };
  return JSON.stringify(out);
})()`;

for (const scheme of ['light', 'dark']) {
  const { result: { targetId } } = await send('Target.createTarget', { url: 'about:blank' });
  const { result: { sessionId } } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: 900, deviceScaleFactor: 1, mobile: W < 600 }, sessionId);
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);
  await send('Page.navigate', { url: URL }, sessionId);
  await new Promise(r => setTimeout(r, 8000));
  const r = await send('Runtime.evaluate', { expression: EVAL, returnByValue: true }, sessionId);
  const v = r.result?.result?.value;
  console.log(`### prefers-color-scheme=${scheme}`);
  console.log(v ? JSON.stringify(JSON.parse(v), null, 1) : JSON.stringify(r).slice(0, 300));
  await send('Target.closeTarget', { targetId });
}
sock.close(); kill();
